import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Clock3,
  PackageX,
  RotateCcw,
  TrendingDown,
} from "lucide-react";

import { formatAmount, formatDayAndMonth } from "@/lib/financeFormat";
import type { FinanceWatchlist as FinanceWatchlistData } from "@/types/finance";

interface FinanceWatchlistProps {
  watchlist: FinanceWatchlistData;
  currency: string;
}

interface AlertItem {
  id: string;
  icon: typeof Clock3;
  tone: "warning" | "danger" | "info";
  title: string;
  detail: string;
  link?: { to: string; label: string };
}

const TONE_STYLES: Record<AlertItem["tone"], { box: string; icon: string }> = {
  warning: {
    box: "border-[color:var(--vs-color-status-warning-border)] bg-[color:var(--vs-color-status-warning-surface)]",
    icon: "text-[color:var(--vs-color-status-warning-text)]",
  },
  danger: {
    box: "border-[color:var(--vs-color-status-error-border)] bg-[color:var(--vs-color-status-error-surface)]",
    icon: "text-[color:var(--vs-color-status-error-text)]",
  },
  info: {
    box: "border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-subtle)]",
    icon: "text-[color:var(--vs-color-text-secondary)]",
  },
};

const revenueDropCause = (revenue: FinanceWatchlistData["revenue"]): string => {
  if ((revenue.cancelled_change ?? 0) > 15) {
    return "cause probable : plus d’annulations ou de retours";
  }

  if (revenue.orders_change !== null && revenue.basket_change !== null) {
    return revenue.orders_change <= revenue.basket_change
      ? "cause probable : moins de commandes encaissées"
      : "cause probable : panier moyen plus faible";
  }

  if (revenue.orders_change !== null) {
    return revenue.orders_change < 0
      ? "cause probable : moins de commandes encaissées"
      : "cause probable : panier moyen plus faible";
  }

  return "comparaison au mois précédent incomplète";
};

const FinanceWatchlist = ({ watchlist, currency }: FinanceWatchlistProps) => {
  const items: AlertItem[] = [];

  if (watchlist.pending_48h.count > 0) {
    items.push({
      id: "pending",
      icon: Clock3,
      tone: "warning",
      title: `${watchlist.pending_48h.count} commande${watchlist.pending_48h.count > 1 ? "s" : ""} en attente depuis plus de 48 h`,
      detail: `${formatAmount(watchlist.pending_48h.amount, currency)} à confirmer${
        watchlist.pending_48h.oldest_at
          ? ` · la plus ancienne date du ${formatDayAndMonth(watchlist.pending_48h.oldest_at)}`
          : ""
      }.`,
      link: { to: "/dashboard/leaderboard", label: "Voir les commandes" },
    });
  }

  if (watchlist.refunds.count > 0) {
    items.push({
      id: "refunds",
      icon: RotateCcw,
      tone: "danger",
      title: `${watchlist.refunds.count} annulation${watchlist.refunds.count > 1 ? "s" : ""} ou retour${watchlist.refunds.count > 1 ? "s" : ""} ce mois`,
      detail: `${formatAmount(watchlist.refunds.amount, currency)} sortis du revenu encaissé.`,
    });
  }

  if (watchlist.out_of_stock.count > 0) {
    const names = watchlist.out_of_stock.products
      .map((product) => product.name)
      .join(", ");

    items.push({
      id: "stock",
      icon: PackageX,
      tone: "danger",
      title: `${watchlist.out_of_stock.count} produit${watchlist.out_of_stock.count > 1 ? "s" : ""} en rupture qui se vendai${watchlist.out_of_stock.count > 1 ? "ent" : "t"}`,
      detail: `${names}${watchlist.out_of_stock.count > watchlist.out_of_stock.products.length ? "…" : ""} — réapprovisionnez pour ne pas perdre de ventes.`,
      link: { to: "/dashboard/products/new", label: "Gérer les produits" },
    });
  }

  if (watchlist.revenue.change !== null && watchlist.revenue.change <= -5) {
    items.push({
      id: "revenue",
      icon: TrendingDown,
      tone: "danger",
      title: `Revenu en baisse de ${Math.abs(watchlist.revenue.change).toFixed(1).replace(".", ",")} % vs le mois dernier`,
      detail: `${formatAmount(watchlist.revenue.current, currency)} encaissés contre ${formatAmount(watchlist.revenue.previous, currency)} — ${revenueDropCause(watchlist.revenue)}.`,
    });
  }

  return (
    <section
      aria-labelledby="finance-watchlist-title"
      className="min-w-0 rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] sm:p-[var(--vs-space-6)]"
    >
      <header>
        <h2 id="finance-watchlist-title" className="app-section-title">
          À surveiller
        </h2>
        <p className="app-section-description mt-0.5 text-[color:var(--vs-color-text-secondary)]">
          Les points qui coûtent de l’argent s’ils restent sans réponse.
        </p>
      </header>

      {items.length === 0 ? (
        <div className="mt-[var(--vs-space-3)] flex items-center gap-[var(--vs-space-2)] rounded-[var(--vs-radius-lg)] bg-[color:var(--vs-color-surface-subtle)] p-[var(--vs-space-3)]">
          <CheckCircle2
            aria-hidden="true"
            size={16}
            className="shrink-0 text-[color:var(--vs-color-status-success-text)]"
          />
          <p className="text-[length:var(--vs-font-size-13)] text-[color:var(--vs-color-text-secondary)]">
            Rien à surveiller pour le moment.
          </p>
        </div>
      ) : (
        <ul className="mt-[var(--vs-space-3)] space-y-[var(--vs-space-2)]">
          {items.map((item) => {
            const Icon = item.icon;
            const tone = TONE_STYLES[item.tone];

            return (
              <li
                key={item.id}
                className={`flex min-w-0 gap-[var(--vs-space-2)] rounded-[var(--vs-radius-lg)] border p-[var(--vs-space-2-5)] ${tone.box}`}
              >
                <Icon
                  aria-hidden="true"
                  size={16}
                  className={`mt-0.5 shrink-0 ${tone.icon}`}
                />
                <div className="min-w-0">
                  <p className="text-[length:var(--vs-font-size-12)] font-semibold leading-5 text-[color:var(--vs-color-text-primary)]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-[length:var(--vs-font-size-11)] leading-4 text-[color:var(--vs-color-text-secondary)]">
                    {item.detail}
                  </p>
                  {item.link && (
                    <Link
                      to={item.link.to}
                      className="mt-[var(--vs-space-1)] inline-block text-[length:var(--vs-font-size-11)] font-medium text-[color:var(--vs-color-action-link-text)] underline-offset-2 hover:underline"
                    >
                      {item.link.label}
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default FinanceWatchlist;
