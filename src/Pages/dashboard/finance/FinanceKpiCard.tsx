import { Minus, TrendingDown, TrendingUp } from "lucide-react";

import { formatPercent } from "@/lib/financeFormat";

interface FinanceKpiCardProps {
  label: string;
  value: string;
  hint: string;
  /** null = pas de comparaison possible. undefined = indicateur non mesuré. */
  variation: number | null | undefined;
  spark: number[];
  sparkAvailable?: boolean;
  valueTitle?: string;
}

const Sparkline = ({
  values,
  available,
}: {
  values: number[];
  available: boolean;
}) => {
  const width = 100;
  const height = 28;

  if (!available || values.length < 2) {
    return (
      <div
        aria-hidden="true"
        className="mt-[var(--vs-space-2)] flex h-7 w-full items-center"
      >
        <div className="h-px w-full border-t border-dashed border-[color:var(--vs-color-border-strong)]" />
      </div>
    );
  }

  const max = Math.max(...values);
  const min = Math.min(...values, 0);
  const range = max - min || 1;

  const points = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * width;
      const y = height - 2 - ((value - min) / range) * (height - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="mt-[var(--vs-space-2)] h-7 w-full"
    >
      <polyline
        points={points}
        fill="none"
        stroke="var(--vs-color-chart-series-1)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
};

const FinanceKpiCard = ({
  label,
  value,
  hint,
  variation,
  spark,
  sparkAvailable = true,
  valueTitle,
}: FinanceKpiCardProps) => {
  const isMeasured = variation !== undefined;
  const isComparable = isMeasured && variation !== null;
  const isPositive = isComparable && variation >= 0;

  const pillClassName = !isMeasured
    ? "bg-[color:var(--vs-color-state-active-surface)] text-[color:var(--vs-color-text-secondary)]"
    : !isComparable
      ? "bg-[color:var(--vs-color-state-active-surface)] text-[color:var(--vs-color-text-secondary)]"
      : isPositive
        ? "bg-[color:var(--vs-color-success-100)] text-[color:var(--vs-color-status-success-text)]"
        : "bg-[color:var(--vs-color-danger-100)] text-[color:var(--vs-color-status-error-text)]";

  const VariationIcon = !isComparable
    ? Minus
    : isPositive
      ? TrendingUp
      : TrendingDown;

  return (
    <div
      className="
        flex min-w-0 flex-col justify-between
        rounded-[var(--vs-radius-xl)]
        border border-[color:var(--vs-color-border-default)]
        bg-[color:var(--vs-color-surface-card)]
        p-[var(--vs-space-4)]
        transition-colors duration-150
        hover:border-[color:var(--vs-color-border-strong)]
        sm:p-[var(--vs-space-6)]
      "
    >
      <div className="flex min-w-0 items-start justify-between gap-[var(--vs-space-1-5)]">
        <p className="app-subsection-title min-w-0 leading-tight">{label}</p>

        <span
          title={
            isMeasured
              ? "Évolution par rapport au mois précédent"
              : "Indicateur non mesuré pour le moment"
          }
          className={`flex shrink-0 items-center gap-0.5 rounded-[var(--vs-radius-full)] px-[var(--vs-space-1)] py-0.5 text-[length:var(--vs-font-size-10)] font-medium ${pillClassName}`}
        >
          <VariationIcon aria-hidden="true" size={10} />
          {isMeasured ? formatPercent(variation ?? null) : "—"}
        </span>
      </div>

      <p
        title={valueTitle ?? value}
        className="mt-[var(--vs-space-2)] min-w-0 truncate font-mono text-[length:var(--vs-font-size-14)] font-semibold tracking-tight text-[color:var(--vs-color-text-primary)] sm:text-[length:var(--vs-font-size-20)]"
      >
        {value}
      </p>

      <Sparkline values={spark} available={sparkAvailable} />

      <p className="mt-[var(--vs-space-1)] truncate text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-secondary)]">
        {hint}
      </p>
    </div>
  );
};

export default FinanceKpiCard;
