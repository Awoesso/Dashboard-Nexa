type StatCardProps = {
  title: string;
  value: number;
  change: number | null;
  currency?: string;
  period?: string;
};

const StatCard = ({
  title,
  value,
  change,
  currency,
  period,
}: StatCardProps) => {
  const isComparable = change !== null;
  const isPositive = isComparable && change >= 0;
  const formattedValue = value.toLocaleString();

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
        shadow-xs
        transition-colors
        duration-150
        hover:border-[color:var(--vs-color-border-strong)]
        sm:px-[var(--vs-space-4)]
      "
    >

      {/* Header */}

      <div className="flex min-w-0 items-center justify-between gap-[var(--vs-space-2)]">

        <p className="min-w-0 truncate text-xs! font-semibold text-[color:var(--vs-color-neutral-700)]">
          {title}
        </p>

        {period && (
          <span className="shrink-0 text-[length:var(--vs-font-size-10)]! font-normal text-[color:var(--vs-color-text-muted)]">
            {period}
          </span>
        )}

      </div>

      {/* Value + Change */}

      <div className="mt-[var(--vs-space-2)] flex min-w-0 items-end gap-[var(--vs-space-2)]">

        <p className="min-w-0 truncate font-mono text-sm! font-semibold tracking-tight text-[color:var(--vs-color-text-primary)] sm:text-[length:var(--vs-font-size-20)]!">
 
          {currency && (
            <span className="mr-[var(--vs-space-1)] font-sans text-sm! font-medium text-[color:var(--vs-color-neutral-600)]">
              {currency}
            </span>
          )}
  {formattedValue}
       

        </p>

        {/* Change */}

        <span
          title={isComparable ? "Évolution par rapport à la période précédente" : "Comparaison indisponible"}
          className={`mb-0.5 shrink-0 rounded-[var(--vs-radius-full)] px-[var(--vs-space-1-5)] py-0.5 text-[length:var(--vs-font-size-10)]! font-medium ${
            !isComparable
              ? "bg-[color:var(--vs-color-state-active-surface)] text-[color:var(--vs-color-text-secondary)]"
              : isPositive
                ? "bg-[color:var(--vs-color-success-100)] text-[color:var(--vs-color-status-success-text)]"
                : "bg-[color:var(--vs-color-danger-100)] text-[color:var(--vs-color-status-error-text)]"
          }`}
        >
          {isComparable ? `${isPositive ? "+" : ""}${change.toFixed(1)}%` : "N/A"}
        </span>

      </div>

    </div>
  );
};

export default StatCard;