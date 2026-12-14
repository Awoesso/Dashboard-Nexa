import { useCallback, useEffect, useRef, useState } from "react";
import {
  Wallet,
  Clock,
  ChevronRight,
} from "lucide-react";
import { Link } from "react-router-dom";

import {
  getWalletSummary,
  type WalletSummary,
} from "@/services/orders.service";
import Button from "@/components/ui/Button";
import { useStore } from "@/hooks/useStore";
import { formatMoney } from "@/lib/display";
import { t } from "@/lib/locale.fr-TG";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */



const formatRelativeTime = (
  date: string | null
): string => {
  if (!date) {
    return "—";
  }

  const createdAt = new Date(date);

  if (Number.isNaN(createdAt.getTime())) {
    return "Date inconnue";
  }

  const now = new Date();

  const difference =
    now.getTime() - createdAt.getTime();

  const seconds = Math.floor(difference / 1000);

  if (seconds < 60) {
    return "À l'instant";
  }

  const minutes = Math.floor(seconds / 60);

  if (minutes < 60) {
    return `Il y a ${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `Il y a ${hours} h`;
  }

  const days = Math.floor(hours / 24);

  if (days === 1) {
    return "Hier";
  }

  if (days < 30) {
    return `Il y a ${days} jours`;
  }

  const months = Math.floor(days / 30);

  if (months < 12) {
    return `Il y a ${months} mois`;
  }

  const years = Math.floor(months / 12);

  return `Il y a ${years} an${years > 1 ? "s" : ""}`;
};

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

const DahWallet = () => {
  const { store, loading: storeLoading, error: storeError } = useStore();
  const storeId = store?.id ?? null;
  const [wallet, setWallet] =
    useState<WalletSummary | null>(null);

  const [loading, setLoading] =
    useState<boolean>(true);

  const [error, setError] =
    useState<string | null>(null);
  const mountedRef = useRef(false);

  const loadWallet = useCallback(async () => {
    if (storeLoading || !storeId) return;

    try {
      setLoading(true);
      const data = await getWalletSummary(storeId);
      if (mountedRef.current) {
        setWallet(data);
        setError(null);
      }
    } catch (loadError: unknown) {
      console.error("Erreur chargement wallet :", loadError);
      if (mountedRef.current) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Impossible de charger les revenus encaissés.",
        );
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [storeId, storeLoading]);

  /* ------------------------------------------------------------------------ */
  /* Chargement                                                               */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    mountedRef.current = true;
    if (storeLoading || !storeId) return () => {
      mountedRef.current = false;
    };

    queueMicrotask(() => void loadWallet());

    return () => {
      mountedRef.current = false;
    };
  }, [loadWallet, storeId, storeLoading]);

  const retryWallet = () => {
    setLoading(true);
    setError(null);
    void loadWallet();
  };

  /* ------------------------------------------------------------------------ */
  /* Données affichées                                                        */
  /* ------------------------------------------------------------------------ */

  const lastActivity = wallet?.lastActivity
    ? formatRelativeTime(wallet.lastActivity)
    : null;
  const walletLoading = storeLoading || Boolean(storeId && loading);
  const walletError = storeId ? error : storeError;
  const walletData = storeId
    ? wallet
    : { balances: [], lastActivity: null };

  return (
    <section className="rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] sm:p-[var(--vs-space-5)]">

      {/* ================= HEADER ================= */}

      <div className="flex items-center justify-between gap-[var(--vs-space-3)]">

        <div className="flex min-w-0 items-center gap-[var(--vs-space-2)]">

          <Wallet
            size={19}
            strokeWidth={1.8}
            className="shrink-0 text-[color:var(--vs-color-text-secondary)]"
          />

          <span className="truncate text-[length:var(--vs-font-size-14)]! font-semibold text-[color:var(--vs-color-text-primary)]">
            {t("wallet.title")}
          </span>

        </div>

      </div>

      {/* ================= BALANCE ================= */}

      <div
        className="
          mt-[var(--vs-space-4)]
          rounded-[var(--vs-radius-2xl)]
          border
          border-[color:var(--vs-color-border-default)]
          bg-[color:var(--vs-color-surface-canvas)]
          p-[var(--vs-space-4)]
          sm:p-[var(--vs-space-5)]
        "
      >

        <div className="text-center">

          <p className="app-section-description">
            {t("wallet.totalLabel")}
          </p>

          {walletLoading ? (
            <p className="mt-[var(--vs-space-1)] text-[length:var(--vs-font-size-20)]! font-semibold tracking-tight text-[color:var(--vs-color-text-primary)] sm:text-[length:var(--vs-font-size-22)]!">
              —
            </p>
          ) : walletError ? (
            <p className="app-body-copy mt-[var(--vs-space-1)] font-medium! text-[color:var(--vs-color-danger-600)]!">
              {t("wallet.error")}
            </p>
          ) : walletData?.balances.length ? (
            <ul className="mt-[var(--vs-space-2)] space-y-[var(--vs-space-1)]">
              {walletData.balances.map(({ currency, amount }) => (
                <li
                  key={currency}
                  className="text-[length:var(--vs-font-size-20)] font-semibold tracking-tight text-[color:var(--vs-color-text-primary)] sm:text-[length:var(--vs-font-size-22)]"
                >
                  {formatMoney(amount, currency)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-[var(--vs-space-1)] text-[length:var(--vs-font-size-20)]! font-semibold tracking-tight text-[color:var(--vs-color-text-primary)] sm:text-[length:var(--vs-font-size-22)]!">
              {formatMoney(0, store?.currency)}
            </p>
          )}

        </div>

        <Link
          to="/dashboard/leaderboard"
          className="
            mt-[var(--vs-space-4)]
            inline-flex
            h-9
            min-h-9
            w-full
            cursor-pointer
            items-center
            justify-center
            gap-[var(--vs-space-1-5)]
            rounded-[var(--vs-radius-full)]
            bg-[color:var(--vs-color-action-primary-background)]
            px-[var(--vs-space-3-5)]
            text-[length:var(--vs-font-size-10)]!
            font-semibold
            leading-none
            text-[color:var(--vs-color-action-primary-text)]
            transition-all
            duration-150
            ease-in-out
            hover:bg-[color:var(--vs-color-action-primary-background-hover)]
            active:scale-[0.99]
            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-[color:var(--vs-color-focus-ring)]
            focus-visible:ring-offset-2
            sm:text-[length:var(--vs-font-size-11)]!
          "
        >
          {t("wallet.ordersAction")}
          <ChevronRight size={16} />
        </Link>
        {error && storeId && (
          <Button
            variant="secondary"
            type="button"
            onClick={retryWallet}
            disabled={loading}
            className="mt-[var(--vs-space-3)]! w-full!"
          >
            {loading ? t("wallet.refreshing") : t("wallet.retry")}
          </Button>
        )}

      </div>

      {/* ================= DÉTAILS ================= */}

      <div className="mt-[var(--vs-space-4)] border-t border-[color:var(--vs-color-border-subtle)] pt-[var(--vs-space-3)]">

        {loading ? (
          <p className="text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-text-muted)]">
            {t("wallet.pending")}
          </p>
        ) : lastActivity ? (
          <div className="flex items-center justify-between gap-[var(--vs-space-4)]">

            <div className="flex min-w-0 items-center gap-[var(--vs-space-2)]">
              <Clock
                size={12}
                strokeWidth={1.8}
                className="shrink-0 text-[color:var(--vs-color-neutral-600)]"
              />
              <span className="truncate text-[length:var(--vs-font-size-12)]! font-medium text-[color:var(--vs-color-text-secondary)]">
                {t("wallet.lastPayment")}
              </span>
            </div>

            <span className="shrink-0 text-[length:var(--vs-font-size-11)]! font-semibold text-[color:var(--vs-color-neutral-700)]">
              {lastActivity}
            </span>

          </div>
        ) : (
          <p className="text-[length:var(--vs-font-size-11)] leading-5 text-[color:var(--vs-color-text-secondary)]">
            {t("wallet.emptyHint")}
          </p>
        )}

      </div>

    </section>
  );
};

export default DahWallet;