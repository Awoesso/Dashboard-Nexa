import {
  Banknote,
  Coins,
  Smartphone,
  Wallet,
} from "lucide-react";

import {
  collectedShare,
  formatAmount,
  formatCompactAmount,
  paymentMethodLabel,
} from "@/lib/financeFormat";
import type { FinanceChannels as FinanceChannelsData } from "@/types/finance";

interface FinanceChannelsProps {
  channels: FinanceChannelsData;
  currency: string;
}

const BUCKET_META: Record<
  string,
  { label: string; icon: typeof Wallet }
> = {
  mobile_money: { label: "Mobile Money", icon: Smartphone },
  cash_on_delivery: { label: "Espèces à la livraison", icon: Banknote },
  other: { label: "Autre", icon: Coins },
};

const SummaryCell = ({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: string;
  tone?: "neutral" | "success" | "warning" | "danger";
}) => {
  const toneClass =
    tone === "success"
      ? "text-[color:var(--vs-color-status-success-text)]"
      : tone === "warning"
        ? "text-[color:var(--vs-color-status-warning-text)]"
        : tone === "danger"
          ? "text-[color:var(--vs-color-status-error-text)]"
          : "text-[color:var(--vs-color-text-primary)]";

  return (
    <div className="min-w-0">
      <p className="text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-secondary)]">
        {label}
      </p>
      <p className={`mt-0.5 truncate font-mono text-[length:var(--vs-font-size-12)] font-semibold ${toneClass}`}>
        {value}
      </p>
    </div>
  );
};

const FinanceChannels = ({ channels, currency }: FinanceChannelsProps) => {
  const { totals, buckets, mobile_detail } = channels;

  return (
    <section
      aria-labelledby="finance-channels-title"
      className="min-w-0 rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] sm:p-[var(--vs-space-6)]"
    >
      <header>
        <h2 id="finance-channels-title" className="app-section-title">
          Où part l’argent
        </h2>
        <p className="app-section-description mt-0.5 text-[color:var(--vs-color-text-secondary)]">
          30 derniers jours · ce qui est affiché n’est pas toujours encaissé.
        </p>
      </header>

      <div className="mt-[var(--vs-space-3)] grid grid-cols-2 gap-[var(--vs-space-2)] rounded-[var(--vs-radius-lg)] bg-[color:var(--vs-color-surface-subtle)] p-[var(--vs-space-3)] sm:grid-cols-4">
        <SummaryCell
          label="CA affiché"
          value={formatCompactAmount(totals.displayed, currency)}
        />
        <SummaryCell
          label="Encaissé"
          value={formatCompactAmount(totals.collected, currency)}
          tone="success"
        />
        <SummaryCell
          label="En attente"
          value={formatCompactAmount(totals.pending, currency)}
          tone="warning"
        />
        <SummaryCell
          label="Annulé / retour"
          value={formatCompactAmount(totals.cancelled, currency)}
          tone="danger"
        />
      </div>

      <ul className="mt-[var(--vs-space-3)] space-y-[var(--vs-space-3)]">
        {buckets.map((bucket) => {
          const meta = BUCKET_META[bucket.key] ?? BUCKET_META.other;
          const Icon = meta.icon;
          const share = collectedShare(bucket.collected, bucket.displayed);

          return (
            <li key={bucket.key} className="min-w-0">
              <div className="flex min-w-0 items-center justify-between gap-[var(--vs-space-2)]">
                <span className="flex min-w-0 items-center gap-[var(--vs-space-1-5)]">
                  <Icon
                    aria-hidden="true"
                    size={14}
                    className="shrink-0 text-[color:var(--vs-color-text-secondary)]"
                  />
                  <span className="truncate text-[length:var(--vs-font-size-13)] font-medium text-[color:var(--vs-color-text-primary)]">
                    {meta.label}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-[length:var(--vs-font-size-12)] font-semibold text-[color:var(--vs-color-text-primary)]">
                  {formatCompactAmount(bucket.collected, currency)}
                </span>
              </div>

              <div
                className="mt-[var(--vs-space-1)] h-1.5 w-full overflow-hidden rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-state-active-surface)]"
                role="img"
                aria-label={`${share} % du montant affiché encaissé`}
              >
                <div
                  className="h-full rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-chart-series-1)]"
                  style={{ width: `${share}%` }}
                />
              </div>

              <p className="mt-[var(--vs-space-1)] flex min-w-0 flex-wrap gap-x-[var(--vs-space-2)] text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-secondary)]">
                <span>
                  {share} % encaissé sur {formatCompactAmount(bucket.displayed, currency)}
                </span>
                <span>{bucket.orders} commande{bucket.orders > 1 ? "s" : ""}</span>
                {bucket.pending > 0 && (
                  <span>{formatAmount(bucket.pending, currency)} en attente</span>
                )}
                {bucket.cancelled > 0 && (
                  <span className="text-[color:var(--vs-color-status-error-text)]">
                    {formatAmount(bucket.cancelled, currency)} annulé
                  </span>
                )}
              </p>
            </li>
          );
        })}
      </ul>

      {mobile_detail.length > 0 && (
        <p className="mt-[var(--vs-space-3)] border-t border-[color:var(--vs-color-border-subtle)] pt-[var(--vs-space-2)] text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-text-secondary)]">
          Mobile Money :{" "}
          {mobile_detail
            .map(
              (entry) =>
                `${paymentMethodLabel(entry.method)} ${formatCompactAmount(entry.collected, currency)}`,
            )
            .join(" · ")}
        </p>
      )}

      {totals.orders === 0 && (
        <p className="mt-[var(--vs-space-3)] text-[length:var(--vs-font-size-13)] text-[color:var(--vs-color-text-secondary)]">
          Aucune commande sur les 30 derniers jours.
        </p>
      )}

      <p className="mt-[var(--vs-space-3)] rounded-[var(--vs-radius-lg)] bg-[color:var(--vs-color-surface-subtle)] p-[var(--vs-space-2-5)] text-[length:var(--vs-font-size-10)] leading-4 text-[color:var(--vs-color-text-secondary)]">
        Encaissé = commande livrée ou paiement marqué payé. Une commande annulée ou
        retournée n’est jamais comptée comme revenu. Le cash à la livraison n’est acquis
        qu’à la remise du colis.
      </p>
    </section>
  );
};

export default FinanceChannels;
