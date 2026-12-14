import StatCard from "./StatCard";
import type { DashboardStats } from "@/services/dashboard.service";
import { t } from "@/lib/locale.fr-TG";

type GlobalStatCardProps = {
  stats: DashboardStats | null;
  period?: string;
};

const GlobalStatCard = ({ stats, period }: GlobalStatCardProps) => {
  if (!stats) {
    return null;
  }

  const metrics = [
    {
      id: "earnings",
      label: t("stats.earnings"),
      value: stats.totalEarnings,
      change: stats.earningsChange,
      currency: stats.currency,
      period,
      emptyHint: t("stats.earningsEmpty"),
    },
    {
      id: "orders",
      label: t("stats.orders"),
      value: stats.totalOrders,
      change: stats.ordersChange,
      currency: "",
      period,
      emptyHint: t("stats.ordersEmpty"),
    },
    {
      id: "products",
      label: t("stats.products"),
      value: stats.products,
      change: stats.productsChange,
      currency: "",
      period,
      emptyHint: t("stats.productsEmpty"),
    },
    {
      id: "sales",
      label: t("stats.sales"),
      value: stats.totalSales,
      change: stats.salesChange,
      period,
      emptyHint: t("stats.salesEmpty"),
    },
  ];

  return (
    <div
      className="
        mt-[var(--vs-space-4)]
        grid
        min-w-0
        grid-cols-2
        gap-[var(--vs-space-3)]
        sm:grid-cols-2
        xl:grid-cols-4
      "
    >
      {metrics.map((metric) => (
        <StatCard
          key={metric.id}
          title={metric.label}
          value={metric.value}
          change={metric.change}
          currency={metric.currency || undefined}
          period={metric.period}
          emptyHint={metric.emptyHint}
        />
      ))}
    </div>
  );
};

export default GlobalStatCard;