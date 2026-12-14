import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getDashboardAnalytics } from "@/services/dashboard.service";
import { ChartNoAxesColumn } from "lucide-react";
import Button from "@/components/ui/Button";
import { formatMoney } from "@/lib/display";
import { t } from "@/lib/locale.fr-TG";
import { formControlClassName } from "@/components/ui/formControlStyles";

import type {
  DashboardAnalytics,
  DashboardPeriod,
  DashboardPeriodOption,
} from "@/services/dashboard.service";

interface DashChartProps {
  analytics: DashboardAnalytics | null;
  periodOptions: DashboardPeriodOption[];
  refreshKey: number;
  storeId: string | null;
  storeCreatedAt: string | null;
}

type TooltipProps = {
  active?: boolean;
  currency: string;
  payload?: {
    payload: {
      label: string;
      earnings: number;
      orders: number;
    };
  }[];
};

const CustomTooltip = ({
  active,
  payload,
  currency,
}: TooltipProps) => {
  if (!active || !payload?.length) {
    return null;
  }

  const data = payload[0].payload;

  return (
    <div
      className="
        min-w-[145px]
        rounded-[var(--vs-radius-xl)]
        border border-[color:var(--vs-color-border-default)]
        bg-[color:var(--vs-color-surface-card)]
        px-[var(--vs-space-3)] py-[var(--vs-space-2-5)]
        shadow-[var(--vs-shadow-utility-lg)]
      "
    >
      {/* Label */}

      <p className="app-caption mb-[var(--vs-space-2)] font-semibold! text-[color:var(--vs-color-text-primary)]!">
        {data.label}
      </p>

      {/* Metrics */}

      <div className="space-y-[var(--vs-space-1-5)]">

        {/* Earnings */}

        <div className="flex items-center justify-between gap-[var(--vs-space-4)]">
          <span className="text-[length:var(--vs-font-size-9)]! font-normal text-[color:var(--vs-color-text-secondary)]">
            {t("chart.legendRevenue")}
          </span>

          <span className="font-mono text-[length:var(--vs-font-size-9)]! font-medium text-[color:var(--vs-color-text-primary)]">
            {formatMoney(data.earnings, currency)}
          </span>
        </div>

        {/* Orders */}

        <div className="flex items-center justify-between gap-[var(--vs-space-4)]">
          <span className="text-[length:var(--vs-font-size-9)]! font-normal text-[color:var(--vs-color-text-secondary)]">
            {t("chart.legendOrders")}
          </span>

          <span className="font-mono text-[length:var(--vs-font-size-9)]! font-medium text-[color:var(--vs-color-text-primary)]">
            {data.orders.toLocaleString("fr-FR")}
          </span>
        </div>

      </div>
    </div>
  );
};

const DashChart = ({
  analytics,
  periodOptions,
  refreshKey,
  storeId,
  storeCreatedAt,
}: DashChartProps) => {
  const initialPeriod = analytics?.period ?? "30d";
  const [selectedPeriod, setSelectedPeriod] =
    useState<DashboardPeriod>(initialPeriod);
  const [chartState, setChartState] = useState<{
    period: DashboardPeriod;
    data: DashboardAnalytics | null;
    error: string | null;
  }>({ period: initialPeriod, data: analytics, error: null });
  const [retryVersion, setRetryVersion] = useState(0);
  const requestIdRef = useRef(0);
  const lastLoadedRef = useRef({
    period: analytics?.period ?? null,
    refreshKey: 0,
    storeId,
  });

  const period = useMemo(() => {
    if (periodOptions.some((option) => option.key === selectedPeriod)) {
      return selectedPeriod;
    }

    return (
      [...periodOptions].reverse().find((option) => option.days !== null)?.key ??
      "all"
    );
  }, [periodOptions, selectedPeriod]);
  const chartLoading =
    Boolean(storeId) &&
    chartState.period !== period &&
    chartState.error === null;
  const chartData = storeId ? chartState.data?.points ?? [] : [];
  const chartIsEmpty = chartData.length === 0 && !chartState.error;

  useEffect(() => {
    if (!storeId) {
      lastLoadedRef.current = { period, refreshKey, storeId: null };
      return;
    }

    if (
      lastLoadedRef.current.period === period &&
      lastLoadedRef.current.refreshKey === refreshKey &&
      lastLoadedRef.current.storeId === storeId
    ) {
      return;
    }

    const requestId = ++requestIdRef.current;
    void getDashboardAnalytics(period, storeId, storeCreatedAt)
      .then((result) => {
        if (requestId !== requestIdRef.current) return;
        lastLoadedRef.current = { period, refreshKey, storeId };
        setChartState({ period, data: result, error: null });
      })
      .catch((loadError: unknown) => {
        if (requestId !== requestIdRef.current) return;
        setChartState((current) => ({
          ...current,
          error:
            loadError instanceof Error
              ? loadError.message
              : t("chart.error"),
        }));
      });

    return () => {
      requestIdRef.current += 1;
    };
  }, [period, refreshKey, retryVersion, storeCreatedAt, storeId]);

  const chartCurrency = storeId
    ? chartState.data?.currency ?? analytics?.currency ?? null
    : null;

  return (
    <section
      className="
        w-full
        min-w-0
        overflow-hidden
        rounded-[var(--vs-radius-2xl)]
        border border-[color:var(--vs-color-border-default)]
        bg-[color:var(--vs-color-surface-card)]
        p-[var(--vs-space-3-5)]
        sm:p-[var(--vs-space-4)]
      "
    >

      {/* ================= HEADER ================= */}

      <div
        className="
          flex
          min-w-0
          flex-col
          gap-[var(--vs-space-3)]
          sm:flex-row
          sm:items-start
          sm:justify-between
        "
      >

        {/* Title */}

        <div className="min-w-0">

          <h2 className="app-section-title truncate text-[color:var(--vs-color-text-primary)]">
            {t("chart.title")}
          </h2>

          <p className="app-section-description mt-0.5 text-[color:var(--vs-color-text-secondary)]">
            {t("chart.description")}
          </p>

        </div>

        {/* Period */}

        <label
          className="
            w-fit shrink-0
          "
        >
          <span className="sr-only">{t("chart.periodLabel")}</span>
          <select
            aria-label={t("chart.periodLabel")}
            value={period}
            onChange={(event) => {
              setChartState((current) => ({ ...current, error: null }));
              setSelectedPeriod(event.target.value as DashboardPeriod);
            }}
            className={`${formControlClassName} w-auto! py-[var(--vs-space-1-5)] font-medium`}
          >
            {periodOptions.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

      </div>

      {/* ================= LEGEND ================= */}

      <div className="mt-[var(--vs-space-4)] flex items-center gap-[var(--vs-space-4)] sm:gap-[var(--vs-space-5)]">

        <div className="flex items-center gap-[var(--vs-space-2)]">

          <span className="h-2 w-2 shrink-0 rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-palette-blue-600)]" />

          <span className="text-[length:var(--vs-font-size-10)]! font-medium text-[color:var(--vs-color-neutral-600)]">
            {t("chart.legendRevenue")}
          </span>

        </div>

      </div>

      {/* ================= CHART ================= */}

      <div
        className={[
          "mt-[var(--vs-space-3)] w-full min-w-0 sm:mt-[var(--vs-space-4)]",
          chartIsEmpty ? "h-[190px]" : "h-[210px] sm:h-[240px]",
        ].join(" ")}
      >

        {chartState.error ? (
          <div className="flex h-full flex-col items-center justify-center gap-[var(--vs-space-2)]">
            <p role="alert" className="app-body-copy text-center font-medium! text-[color:var(--vs-color-danger-600)]!">
              {chartState.error}
            </p>
            <Button
              variant="secondary"
              type="button"
              onClick={() => setRetryVersion((version) => version + 1)}
            >
              {t("dashboard.retry")}
            </Button>
          </div>
        ) : chartIsEmpty && !chartLoading ? (
          <div className="flex h-full flex-col items-center justify-center gap-[var(--vs-space-2)] border border-dashed border-[color:var(--vs-color-border-default)] px-[var(--vs-space-4)] text-center">
            <ChartNoAxesColumn
              aria-hidden="true"
              size={22}
              strokeWidth={1.6}
              className="text-[color:var(--vs-color-text-muted)]"
            />
            <p className="app-section-description max-w-xs">
              {t("chart.emptyTitle")}
            </p>
            <Link
              to="/dashboard/store"
              className="text-[length:var(--vs-font-size-11)] font-semibold text-[color:var(--vs-color-primary-700)] underline-offset-4 hover:underline"
            >
              {t("chart.emptyAction")}
            </Link>
          </div>
        ) : (
          <ResponsiveContainer
            width="100%"
            height="100%"
          >
            <BarChart
              data={chartData}
              margin={{
                top: 10,
                right: 5,
                left: -18,
                bottom: 0,
              }}
              barCategoryGap="12%"
            >

              {/* ================= GRADIENT ================= */}

              <defs>

                <linearGradient
                  id="earningsGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >

                  <stop
                    offset="0%"
                    stopColor="var(--vs-color-chart-gradient-top)"
                  />

                  <stop
                    offset="55%"
                    stopColor="var(--vs-color-chart-gradient-middle)"
                  />

                  <stop
                    offset="100%"
                    stopColor="var(--vs-color-chart-gradient-bottom)"
                  />

                </linearGradient>

              </defs>

              {/* ================= GRID ================= */}

              <CartesianGrid
                vertical={false}
                stroke="var(--vs-color-chart-grid)"
                strokeDasharray="3 3"
              />

              {/* ================= X AXIS ================= */}

              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{
                  fontSize: 9,
                  fill: "var(--vs-color-chart-axis-tick-text)",
                }}
                dy={7}
                interval="preserveStartEnd"
              />

              {/* ================= Y AXIS ================= */}

              <YAxis
                axisLine={false}
                tickLine={false}
                width={35}
                tick={{
                  fontSize: 8,
                  fill: "var(--vs-color-chart-axis-subtle-text)",
                }}
                tickFormatter={(value: number) =>
                  value >= 1000
                    ? `${value / 1000}k`
                    : `${value}`
                }
              />

              {/* ================= TOOLTIP ================= */}

              <Tooltip
                cursor={{
                  fill: "var(--vs-color-chart-cursor)",
                }}
                content={<CustomTooltip currency={chartCurrency} />}
              />

              {/* ================= BAR ================= */}

              <Bar
                dataKey="earnings"
                fill="url(#earningsGradient)"
                radius={[6, 6, 2, 2]}
                maxBarSize={52}
                animationBegin={100}
                animationDuration={800}
                animationEasing="ease-out"
                activeBar={false}
                className="outline-none"
              />

            </BarChart>
          </ResponsiveContainer>
        )}
        {chartLoading && (
          <p role="status" className="app-caption mt-[var(--vs-space-1)] text-center">
            {t("chart.loading")}
          </p>
        )}

      </div>

    </section>
  );
};

export default DashChart;