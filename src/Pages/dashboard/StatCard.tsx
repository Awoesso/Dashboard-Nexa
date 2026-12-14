import { formatMoney, formatVariation } from "@/lib/display";
import { t } from "@/lib/locale.fr-TG";

type StatCardProps = {
  title: string;
  value: number;
  change: number | null;
  currency?: string;
  period?: string;
  /** Phrase affichée quand la carte est à zéro (état vide rassurant). */
  emptyHint?: string;
};

const StatCard = ({
  title,
  value,
  change,
  currency,
  period,
  emptyHint,
}: StatCardProps) => {
  const isComparable = change !== null;
  const isPositive = isComparable && change >= 0;
  const isEmpty = value === 0;

  return (
    <div
      className="
        flex
        min-w-0
        flex-1
        flex-col
        justify-between
        rounded-[var(--vs-radius-xl)]
        border border-[color:var(--vs-color-border-default)]
        bg-[color:var(--vs-color-surface-card)]
        px-[var(--vs-space-3-5)] py-[var(--vs-space-3)]
        transition-colors
        duration-150
        hover:border-[color:var(--vs-color-border-strong)]
        sm:px-[var(--vs-space-4)]
      "
    >
      {/* Header */}

      <div className="flex min-w-0 items-center justify-between gap-[var(--vs-space-2)]">
        <p className="app-subsection-title min-w-0 truncate">{title}</p>

        {period && (
          <span className="shrink-0 text-[length:var(--vs-font-size-10)]! font-normal text-[color:var(--vs-color-text-muted)]">
            {period}
          </span>
        )}
      </div>

      {/* Value + Change */}

      <div className="mt-[var(--vs-space-2)] flex min-w-0 items-end gap-[var(--vs-space-2)]">
        <p className="min-w-0 truncate font-mono text-sm! font-semibold tracking-tight text-[color:var(--vs-color-text-primary)] sm:text-[length:var(--vs-font-size-20)]!">
          {formatMoney(value, currency)}
        </p>

        {!isEmpty && (
          <span
            title={
              isComparable ? t("stats.changeTitle") : t("stats.changeUnavailable")
            }
            className={`mb-0.5 shrink-0 rounded-[var(--vs-radius-full)] px-[var(--vs-space-1-5)] py-0.5 text-[length:var(--vs-font-size-10)]! font-medium ${
              !isComparable
                ? "bg-[color:var(--vs-color-state-active-surface)] text-[color:var(--vs-color-text-secondary)]"
                : isPositive
                  ? "bg-[color:var(--vs-color-success-100)] text-[color:var(--vs-color-status-success-text)]"
                  : "bg-[color:var(--vs-color-danger-100)] text-[color:var(--vs-color-status-error-text)]"
            }`}
          >
            {formatVariation(change)}
          </span>
        )}
      </div>

      {isEmpty && emptyHint && (
        <p className="mt-[var(--vs-space-1)] truncate text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-muted)]">
          {emptyHint}
        </p>
      )}
    </div>
  );
};

export default StatCard;
