import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";

import Button from "@/components/ui/Button";
import { formControlClassName } from "@/components/ui/formControlStyles";
import { useFinanceAnalytics } from "@/hooks/useFinanceAnalytics";
import { useStore } from "@/hooks/useStore";
import {
  currencyLabel,
  formatAmount,
  formatClock,
  formatCompactAmount,
  formatPercentPlain,
} from "@/lib/financeFormat";
import type { FinancePeriodDays } from "@/types/finance";
import FinanceChannels from "./finance/FinanceChannels";
import FinanceKpiCard from "./finance/FinanceKpiCard";
import FinanceProducts from "./finance/FinanceProducts";
import FinanceSkeleton from "./finance/FinanceSkeleton";
import FinanceTransactions from "./finance/FinanceTransactions";
import FinanceWatchlist from "./finance/FinanceWatchlist";

const FinanceRevenueChart = lazy(() => import("./finance/FinanceRevenueChart"));

const GOAL_STORAGE_KEY = "vendorshell:finance:monthly-goal";
const PERIOD_OPTIONS: { value: FinancePeriodDays; label: string }[] = [
  { value: 7, label: "7 j" },
  { value: 30, label: "30 j" },
  { value: 90, label: "90 j" },
];

const readGoal = (): number => {
  try {
    const stored = window.localStorage.getItem(GOAL_STORAGE_KEY);
    const parsed = Number(stored);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
};

const FinancePage = () => {
  const { store, loading: storeLoading, error: storeError } = useStore();
  const storeId = store?.id ?? null;

  const [period, setPeriod] = useState<FinancePeriodDays>(30);
  const [goalInput, setGoalInput] = useState(() => {
    const goal = readGoal();
    return goal > 0 ? String(goal) : "";
  });

  const {
    data,
    loading,
    refreshing,
    error,
    errorCode,
    updatedAt,
    refresh,
  } = useFinanceAnalytics(storeId, period);

  const monthlyGoal = useMemo(() => {
    const parsed = Number(goalInput);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }, [goalInput]);

  useEffect(() => {
    try {
      window.localStorage.setItem(GOAL_STORAGE_KEY, String(monthlyGoal));
    } catch {
      // Objectif mémorisé localement seulement : un stockage plein ne casse rien.
    }
  }, [monthlyGoal]);

  const currency = store?.currency ?? data?.currency ?? "";
  const isInitialLoading = storeLoading || (loading && !data);
  const displayError = error ?? storeError;

  const periodTotals = useMemo(() => {
    if (!data) return { revenue: 0, orders: 0 };
    return data.daily.reduce(
      (accumulator, point) => ({
        revenue: accumulator.revenue + point.revenue,
        orders: accumulator.orders + point.orders,
      }),
      { revenue: 0, orders: 0 },
    );
  }, [data]);

  const goalProgress =
    data && monthlyGoal > 0
      ? Math.min(999, Math.round((data.kpis.revenue_month / monthlyGoal) * 100))
      : null;

  const ordersChange = useMemo(() => {
    if (!data) return null;
    const previous = data.kpis.orders_paid_prev_month;
    if (previous <= 0) return null;
    return (
      ((data.kpis.orders_paid_month - previous) / previous) * 100
    );
  }, [data]);

  const basketChange = useMemo(() => {
    if (!data) return null;
    const previous = data.kpis.average_basket_prev_month;
    if (previous <= 0) return null;
    return (
      ((data.kpis.average_basket_month - previous) / previous) * 100
    );
  }, [data]);

  const conversionAvailable = Boolean(
    data && data.kpis.conversion_month !== null && data.kpis.views_month >= 20,
  );

  if (isInitialLoading) {
    return <FinanceSkeleton />;
  }

  return (
    <div
      className="min-h-screen space-y-[var(--vs-space-4)] bg-[color:var(--vs-color-surface-canvas)] px-[var(--vs-spacing-page-inline)] py-[var(--vs-spacing-page-block)]"
      aria-busy={refreshing}
    >
      <header className="flex flex-col gap-[var(--vs-space-2)] sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="app-page-title text-[color:var(--vs-color-text-primary)]">
            Finances
          </h1>
          <div className="mt-[var(--vs-space-1)]">
            <p className="app-page-description text-[color:var(--vs-color-text-secondary)]">
              Ce que vous avez encaissé, ce qui se vend, où part l’argent.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-[var(--vs-space-2)] sm:justify-end sm:pt-[var(--vs-space-1)]">
          <p
            className="text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-text-secondary)]"
            title="Rafraîchissement automatique toutes les 5 minutes."
            aria-live="polite"
          >
            {updatedAt ? `Actualisé à ${formatClock(updatedAt)}` : "Chargement…"}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0"
            disabled={!storeId || refreshing}
            onClick={refresh}
          >
            <RefreshCw
              aria-hidden="true"
              size={14}
              className={refreshing ? "animate-spin" : undefined}
            />
            Actualiser
          </Button>
        </div>
      </header>

      {errorCode === "migration_required" && (
        <div
          role="alert"
          className="rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-status-warning-border)] bg-[color:var(--vs-color-status-warning-surface)] p-[var(--vs-space-3-5)]"
        >
          <p className="app-section-title">
            La page Finances n’est pas encore activée sur cette base
          </p>
          <p className="mt-[var(--vs-space-1)] text-[length:var(--vs-font-size-12)] leading-5 text-[color:var(--vs-color-text-secondary)]">
            La fonction <code className="font-mono">finance_overview</code> est absente.
            Appliquez la migration{" "}
            <code className="font-mono">20261212000000_finance_analytics.sql</code> sur
            votre projet Supabase, puis rechargez la page.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-[var(--vs-space-2)]"
            onClick={refresh}
          >
            J’ai appliqué la migration
          </Button>
        </div>
      )}

      {displayError && errorCode !== "migration_required" && (
        <div
          role="alert"
          className="flex flex-col gap-[var(--vs-space-2)] rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-status-error-border)] bg-[color:var(--vs-color-status-error-surface)] p-[var(--vs-space-3-5)] sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-[length:var(--vs-font-size-13)] text-[color:var(--vs-color-status-error-text)]">
            {displayError}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0"
            onClick={refresh}
          >
            Réessayer
          </Button>
        </div>
      )}

      {data && (
        <>
          <section className="min-w-0 rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] sm:p-[var(--vs-space-6)]">
            <div className="flex items-center justify-between gap-[var(--vs-space-3)]">
              <div className="flex min-w-0 items-center gap-[var(--vs-space-2)]">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-surface-inverse)] text-[color:var(--vs-color-text-inverse)]">
                  <span className="text-[length:var(--vs-font-size-10)]">✦</span>
                </div>
                <span className="app-section-title truncate text-[color:var(--vs-color-text-primary)]">
                  Résumé du mois
                </span>
              </div>
            </div>

            <div className="mt-[var(--vs-space-3)] grid min-w-0 grid-cols-2 gap-[var(--vs-space-3)] xl:grid-cols-4">
              <FinanceKpiCard
                label="Encaissé ce mois"
                value={formatCompactAmount(data.kpis.revenue_month, currency)}
                valueTitle={formatAmount(data.kpis.revenue_month, currency)}
                hint={`${data.kpis.orders_paid_month} commande${data.kpis.orders_paid_month > 1 ? "s" : ""} payée${data.kpis.orders_paid_month > 1 ? "s" : ""}`}
                variation={data.kpis.revenue_change}
                spark={data.kpis.spark.revenue}
              />

              <FinanceKpiCard
                label="Commandes"
                value={String(data.kpis.orders_paid_month)}
                valueTitle={`${data.kpis.orders_paid_month} payées, ${data.kpis.orders_cancelled_month} annulées`}
                hint={`${data.kpis.orders_cancelled_month} annulée${data.kpis.orders_cancelled_month > 1 ? "s" : ""}`}
                variation={ordersChange}
                spark={data.kpis.spark.orders}
              />

              <FinanceKpiCard
                label="Panier moyen"
                value={formatCompactAmount(data.kpis.average_basket_month, currency)}
                valueTitle={formatAmount(data.kpis.average_basket_month, currency)}
                hint="par commande encaissée"
                variation={basketChange}
                spark={data.kpis.spark.basket}
              />

              <FinanceKpiCard
                label="Visites → commandes"
                value={
                  conversionAvailable && data.kpis.conversion_month !== null
                    ? formatPercentPlain(data.kpis.conversion_month)
                    : "—"
                }
                hint={
                  data.kpis.views_month === 0
                    ? "visites produit non suivies"
                    : data.kpis.views_month < 20
                      ? `${data.kpis.views_month} visites · recul insuffisant`
                      : `${data.kpis.views_month} visites ce mois`
                }
                variation={undefined}
                spark={data.kpis.spark.conversion}
                sparkAvailable={conversionAvailable}
              />
            </div>
          </section>

          <section
            aria-labelledby="finance-revenue-title"
            className="min-w-0 rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] sm:p-[var(--vs-space-6)]"
          >
            <header className="flex flex-col gap-[var(--vs-space-2)] sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h2 id="finance-revenue-title" className="app-section-title">
                  Revenus encaissés
                </h2>
                <p className="mt-0.5 text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-text-secondary)]">
                  {formatAmount(periodTotals.revenue, currency)} sur {period} jours ·{" "}
                  {periodTotals.orders} commande{periodTotals.orders > 1 ? "s" : ""}
                </p>
              </div>

              <div
                role="group"
                aria-label="Période du graphique"
                className="flex shrink-0 items-center gap-0.5 self-start rounded-[var(--vs-radius-full)] border border-[color:var(--vs-color-border-default)] p-0.5"
              >
                {PERIOD_OPTIONS.map((option) => (
                  <Button
                    key={option.value}
                    type="button"
                    size="sm"
                    variant={period === option.value ? "default" : "ghost"}
                    aria-pressed={period === option.value}
                    className="rounded-[var(--vs-radius-full)] px-[var(--vs-space-2)]"
                    onClick={() => setPeriod(option.value)}
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
            </header>

            <div className="mt-[var(--vs-space-2)]">
              <Suspense
                fallback={
                  <div className="relative h-[200px] overflow-hidden rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-subtle)]/40 sm:h-[260px]">
                    <div className="absolute inset-x-3 bottom-3 top-3 flex flex-col justify-between">
                      {[0, 1, 2, 3].map((line) => (
                        <div key={line} className="skeleton h-px w-full" />
                      ))}
                    </div>
                  </div>
                }
              >
                <FinanceRevenueChart
                  data={data.daily}
                  currency={currency}
                  period={period}
                  monthlyGoal={monthlyGoal}
                />
              </Suspense>
            </div>

            <footer className="mt-[var(--vs-space-2)] flex flex-col gap-[var(--vs-space-2)] border-t border-[color:var(--vs-color-border-subtle)] pt-[var(--vs-space-2)] sm:flex-row sm:items-end sm:justify-between">
              <label className="flex min-w-0 items-center gap-[var(--vs-space-2)] text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-text-secondary)]">
                <span className="shrink-0">Objectif mensuel</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={500}
                  placeholder="0"
                  value={goalInput}
                  onChange={(event) => setGoalInput(event.target.value)}
                  className={`${formControlClassName} h-8! w-28! text-[length:var(--vs-font-size-12)]!`}
                />
                <span className="shrink-0">{currencyLabel(currency)}</span>
              </label>

              <p className="text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-secondary)] sm:text-right">
                {monthlyGoal > 0
                  ? `Ligne pointillée = objectif quotidien. ${goalProgress ?? 0} % de l’objectif atteint.`
                  : "Fixez un objectif pour afficher la ligne de rythme mensuel."}
              </p>
            </footer>
          </section>

          <FinanceProducts
            products={data.products}
            currency={currency}
            onCostSaved={refresh}
          />

          <FinanceChannels channels={data.channels} currency={currency} />

          <FinanceTransactions
            transactions={data.transactions}
            currency={currency}
          />

          <FinanceWatchlist watchlist={data.watchlist} currency={currency} />
        </>
      )}

      {!data && !displayError && (
        <div className="rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-6)] text-center">
          <p className="app-section-title">Aucune donnée financière</p>
          <p className="app-body-copy mt-[var(--vs-space-1)] text-[color:var(--vs-color-text-secondary)]">
            Publiez vos premiers produits pour voir vos revenus ici.
          </p>
        </div>
      )}
    </div>
  );
};

export default FinancePage;
