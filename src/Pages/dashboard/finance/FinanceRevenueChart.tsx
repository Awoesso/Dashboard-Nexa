import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  formatAmount,
  formatDayLabel,
  formatLongDate,
} from "@/lib/financeFormat";
import type { FinanceDailyPoint, FinancePeriodDays } from "@/types/finance";

interface FinanceRevenueChartProps {
  data: FinanceDailyPoint[];
  currency: string;
  period: FinancePeriodDays;
  monthlyGoal: number;
}

type ChartTooltipProps = {
  active?: boolean;
  currency: string;
  payload?: { payload: FinanceDailyPoint }[];
};

const ChartTooltip = ({ active, currency, payload }: ChartTooltipProps) => {
  if (!active || !payload?.length) return null;

  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div
      className="
        min-w-[150px]
        rounded-[var(--vs-radius-xl)]
        border border-[color:var(--vs-color-border-default)]
        bg-[color:var(--vs-color-surface-card)]
        px-[var(--vs-space-3)] py-[var(--vs-space-2)]
        shadow-md
      "
    >
      <p className="text-[length:var(--vs-font-size-11)] font-medium text-[color:var(--vs-color-text-secondary)]">
        {formatLongDate(point.date)}
      </p>
      <p className="mt-[var(--vs-space-1)] font-mono text-[length:var(--vs-font-size-14)] font-semibold text-[color:var(--vs-color-text-primary)]">
        {formatAmount(point.revenue, currency)}
      </p>
      <p className="mt-0.5 text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-text-secondary)]">
        {point.orders} commande{point.orders > 1 ? "s" : ""} encaissée
        {point.orders > 1 ? "s" : ""}
      </p>
    </div>
  );
};

const compactTick = (value: number): string =>
  new Intl.NumberFormat("fr-FR", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);

const FinanceRevenueChart = ({
  data,
  currency,
  period,
  monthlyGoal,
}: FinanceRevenueChartProps) => {
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dailyGoal = monthlyGoal > 0 ? monthlyGoal / daysInMonth : 0;

  return (
    <div className="h-[200px] w-full min-w-0 sm:h-[260px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 4, bottom: 0, left: -22 }}
          barCategoryGap={period === 7 ? "24%" : "12%"}
        >
          <CartesianGrid
            vertical={false}
            stroke="var(--vs-color-chart-grid)"
            strokeDasharray="3 3"
          />
          <XAxis
            dataKey="date"
            tickFormatter={formatDayLabel}
            tick={{ fontSize: 10, fill: "var(--vs-color-chart-axis-tick-text)" }}
            axisLine={false}
            tickLine={false}
            minTickGap={26}
            tickMargin={6}
          />
          <YAxis
            tickFormatter={compactTick}
            tick={{ fontSize: 10, fill: "var(--vs-color-chart-axis-tick-text)" }}
            axisLine={false}
            tickLine={false}
            width={48}
          />
          <Tooltip
            content={<ChartTooltip currency={currency} />}
            cursor={{ fill: "var(--vs-color-chart-cursor)" }}
          />
          {dailyGoal > 0 && (
            <ReferenceLine
              y={dailyGoal}
              stroke="var(--vs-color-chart-series-2)"
              strokeDasharray="4 4"
              ifOverflow="extendDomain"
            />
          )}
          <Bar
            dataKey="revenue"
            fill="var(--vs-color-chart-series-1)"
            radius={[2, 2, 0, 0]}
            maxBarSize={period === 7 ? 34 : 16}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default FinanceRevenueChart;
