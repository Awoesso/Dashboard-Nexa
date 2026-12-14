import { useCallback, useEffect, useRef, useState } from "react";

import {
  getFinanceOverview,
  FinanceServiceError,
  type FinanceErrorCode,
} from "@/services/finance.service";
import type { FinanceOverview } from "@/types/finance";
import {
  createQueryCache,
  isFresh,
  registerCacheReset,
  type QueryCache,
} from "@/lib/queryCache";

/** Pas de temps réel : un rafraîchissement suffit toutes les 5 minutes. */
const REFRESH_INTERVAL_MS = 5 * 60 * 1000;
/** Évite de recharger à chaque aller-retour d'onglet. */
const FOCUS_REFRESH_MIN_MS = 60 * 1000;
/**
 * En dessous de cette durée, revenir sur Finances réaffiche la dernière
 * réponse sans aucune requête : c'est ce qui rend l'aller-retour instantané.
 */
const FINANCE_CACHE_TTL_MS = 60 * 1000;

/**
 * Un cache par couple (boutique, période). Il survit au démontage de la page,
 * donc quitter Finances puis y revenir ne relance pas le RPC `finance_overview`.
 */
const overviewCaches = new Map<string, QueryCache<FinanceOverview>>();

registerCacheReset(() => overviewCaches.clear());

const getOverviewCache = (
  storeId: string,
  days: number,
): QueryCache<FinanceOverview> => {
  const key = `${storeId}:${days}`;
  let cache = overviewCaches.get(key);
  if (!cache) {
    cache = createQueryCache(() => getFinanceOverview(storeId, days));
    overviewCaches.set(key, cache);
  }
  return cache;
};

interface UseFinanceAnalyticsReturn {
  data: FinanceOverview | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  errorCode: FinanceErrorCode | null;
  updatedAt: Date | null;
  refresh: () => void;
}

type LoadResult = {
  storeId: string;
  days: number;
  data: FinanceOverview | null;
  message: string | null;
  code: FinanceErrorCode | null;
} | null;

export const useFinanceAnalytics = (
  storeId: string | null,
  days: number,
): UseFinanceAnalyticsReturn => {
  const [state, setState] = useState<{
    storeId: string;
    days: number;
    data: FinanceOverview;
  } | null>(null);
  const [errorState, setErrorState] = useState<{
    storeId: string;
    days: number;
    message: string;
    code: FinanceErrorCode;
  } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const sequence = useRef(0);
  const lastLoadedAt = useRef(0);

  /*
   * fetchOverview ne touche jamais à l'état React : il renvoie un résultat.
   * L'application de l'état se fait dans les callbacks, jamais pendant le
   * montage, ce qui évite les rendus en cascade.
   */
  const fetchOverview = useCallback(async (): Promise<LoadResult> => {
    if (!storeId) return null;

    try {
      const data = await getOverviewCache(storeId, days).load();
      return { storeId, days, data, message: null, code: null };
    } catch (error) {
      return {
        storeId,
        days,
        data: null,
        message:
          error instanceof FinanceServiceError
            ? error.message
            : "Impossible de charger vos finances pour le moment.",
        code: error instanceof FinanceServiceError ? error.code : "unavailable",
      };
    }
  }, [storeId, days]);

  const applyResult = useCallback((result: LoadResult, requestId: number) => {
    if (!result || requestId !== sequence.current) return;

    if (!result.data) {
      setErrorState({
        storeId: result.storeId,
        days: result.days,
        message: result.message ?? "Impossible de charger vos finances pour le moment.",
        code: result.code ?? "unavailable",
      });
      setRefreshing(false);
      return;
    }

    setState({ storeId: result.storeId, days: result.days, data: result.data });
    setErrorState(null);
    setUpdatedAt(new Date());
    lastLoadedAt.current = Date.now();
    setRefreshing(false);
  }, []);

  const runLoad = useCallback(() => {
    const requestId = ++sequence.current;
    void fetchOverview().then((result) => applyResult(result, requestId));
  }, [fetchOverview, applyResult]);

  useEffect(() => {
    if (!storeId) return;

    const cached = getOverviewCache(storeId, days).get();

    /* Donnée récente : rien à demander, la page peinte est définitive. */
    if (isFresh(cached, FINANCE_CACHE_TTL_MS)) {
      lastLoadedAt.current = cached?.at ?? Date.now();
      return;
    }

    const requestId = ++sequence.current;
    void fetchOverview().then((result) => applyResult(result, requestId));
  }, [storeId, days, fetchOverview, applyResult]);

  useEffect(() => {
    if (!storeId) return;

    const timer = window.setInterval(() => {
      runLoad();
    }, REFRESH_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastLoadedAt.current < FOCUS_REFRESH_MIN_MS) return;
      runLoad();
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [storeId, runLoad]);

  const isCurrent = Boolean(
    storeId && state && state.storeId === storeId && state.days === days,
  );

  /* Pendant le rendu qui suit l'arrivée de `storeId`, le cache évite un squelette. */
  const cachedEntry = storeId ? getOverviewCache(storeId, days).get() : null;

  const isCurrentError = Boolean(
    errorState && errorState.storeId === storeId && errorState.days === days,
  );

  const error = isCurrentError ? errorState?.message ?? null : null;
  const errorCode = isCurrentError ? errorState?.code ?? null : null;

  /* Le cache porte l'heure du dernier chargement même quand l'état est vide. */
  const effectiveUpdatedAt = isCurrent
    ? updatedAt
    : cachedEntry
      ? new Date(cachedEntry.at)
      : null;

  /*
   * Une valeur périmée s'affiche quand même : l'indicateur « Actualisation »
   * prévient qu'un rafraîchissement silencieux est en cours.
   */
  const isRefreshing =
    refreshing ||
    Boolean(
      !error &&
        cachedEntry &&
        !isFresh(cachedEntry, FINANCE_CACHE_TTL_MS) &&
        !isCurrent,
    );

  return {
    data: isCurrent ? state?.data ?? null : cachedEntry?.data ?? null,
    loading: Boolean(storeId) && !isCurrent && !cachedEntry && !error,
    refreshing: isRefreshing,
    error,
    errorCode,
    updatedAt: effectiveUpdatedAt,
    refresh: () => {
      setRefreshing(true);
      runLoad();
    },
  };
};
