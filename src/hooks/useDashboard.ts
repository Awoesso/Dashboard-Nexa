import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  getDashboardData,
  subscribeToDashboard,
  type DashboardData,
} from "@/services/dashboard.service";
import { useStore } from "@/hooks/useStore";

/* ============================================================================
   TYPES
============================================================================ */

interface UseDashboardReturn {
  data: DashboardData | null;
  storeId: string | null;

  loading: boolean;
  error: string | null;
  refreshKey: number;

  periodOptions: DashboardData["availablePeriods"];

  stats: DashboardData["stats"] | null;
  analytics: DashboardData["analytics"] | null;
  topProducts: DashboardData["topProducts"];
  activities: DashboardData["activities"];

  refresh: () => Promise<void>;

}

/* ============================================================================
   HOOK
============================================================================ */

export const useDashboard =
  (): UseDashboardReturn => {
    const {
      store,
      loading: storeLoading,
      error: storeError,
    } = useStore();
    const storeId = store?.id ?? null;
    const [dataState, setDataState] = useState<{
      storeId: string;
      data: DashboardData;
    } | null>(null);
    const [errorState, setErrorState] = useState<{
      storeId: string;
      error: string;
    } | null>(null);
    const data =
      storeId && dataState?.storeId === storeId
        ? dataState.data
        : null;
    const error =
      storeId
        ? errorState?.storeId === storeId
          ? errorState.error
          : null
        : storeError;

    const [refreshVersion, setRefreshVersion] = useState(0);

    const mountedRef = useRef(true);
    const requestIdRef = useRef(0);

    const refreshTimerRef =
      useRef<ReturnType<typeof setTimeout> | null>(
        null
      );

    /* ------------------------------------------------------------------------
       Chargement
    ------------------------------------------------------------------------ */

    const refresh = useCallback((): Promise<void> => {
      requestIdRef.current += 1;
      setErrorState(null);
      setRefreshVersion((version) => version + 1);
      return Promise.resolve();
    }, []);

    /* ------------------------------------------------------------------------
       Realtime
    ------------------------------------------------------------------------ */

    useEffect(() => {
      const scheduleRefresh = (): void => {
        if (refreshTimerRef.current) {
          clearTimeout(refreshTimerRef.current);
        }

        /*
         * Petit regroupement des événements Realtime.
         * Exemple :
         * orders INSERT
         * + order_items INSERT
         *
         * => un seul refresh au lieu de deux.
         */
        refreshTimerRef.current = setTimeout(() => {
          if (mountedRef.current) {
            void refresh();
          }
        }, 200);
      };

      const unsubscribe =
        storeLoading || !storeId
          ? () => {}
          : subscribeToDashboard(storeId, scheduleRefresh);

      return () => {
        unsubscribe();

        if (refreshTimerRef.current) {
          clearTimeout(
            refreshTimerRef.current
          );

          refreshTimerRef.current = null;
        }
      };
    }, [refresh, storeId, storeLoading]);

    /* ------------------------------------------------------------------------
       Initialisation et actualisation des cartes
    ------------------------------------------------------------------------ */

    useEffect(() => {
      if (storeLoading || !storeId) return;

      mountedRef.current = true;
      const requestId = ++requestIdRef.current;

      void getDashboardData("30d", storeId, store?.created_at ?? null)
        .then((nextData) => {
          if (mountedRef.current && requestId === requestIdRef.current) {
            setDataState({ storeId, data: nextData });
            setErrorState(null);
          }
        })
        .catch((loadError: unknown) => {
          if (!mountedRef.current || requestId !== requestIdRef.current) {
            return;
          }
          console.error("Erreur chargement dashboard :", loadError);
          setErrorState({
            storeId,
            error: loadError instanceof Error
              ? loadError.message
              : "Impossible de charger le dashboard.",
          });
        });

      return () => {
        mountedRef.current = false;
        requestIdRef.current += 1;
      };
    }, [refreshVersion, store, storeId, storeLoading]);

    /* ------------------------------------------------------------------------
       Données exposées
    ------------------------------------------------------------------------ */

    return {
      data,
      storeId,

      loading:
        storeLoading ||
        (Boolean(storeId) && data === null && error === null),
      error,
      refreshKey: refreshVersion,

      periodOptions: data?.availablePeriods ?? [],

      stats: data?.stats ?? null,
      analytics:
        data?.analytics ?? null,

      topProducts:
        data?.topProducts ?? [],

      activities:
        data?.activities ?? [],

      refresh,
    };
  };

export default useDashboard;