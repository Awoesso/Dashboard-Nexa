/**
 * Types de la page Finances.
 *
 * Les signatures RPC vivent dans src/types/database.ts ; ces interfaces
 * décrivent uniquement la forme du JSON renvoyé par finance_overview().
 */

export interface FinanceSparklines {
  revenue: number[];
  orders: number[];
  basket: number[];
  views: number[];
  conversion: number[];
}

export interface FinanceKpis {
  revenue_month: number;
  revenue_prev_month: number;
  revenue_change: number | null;

  orders_paid_month: number;
  orders_paid_prev_month: number;
  orders_cancelled_month: number;
  cancelled_amount_month: number;

  displayed_month: number;
  orders_created_month: number;

  average_basket_month: number;
  average_basket_prev_month: number;

  views_month: number;
  conversion_month: number | null;

  spark: FinanceSparklines;
}

export interface FinanceDailyPoint {
  date: string;
  revenue: number;
  orders: number;
}

export interface FinanceProductRevenue {
  id: string;
  name: string;
  quantity: number;
  revenue: number;
  stock: number;
  cost: number | null;
}

export interface FinanceProductMargin {
  id: string;
  name: string;
  quantity: number;
  revenue: number;
  margin: number;
}

export interface FinanceMissingCostProduct {
  id: string;
  name: string;
  revenue: number;
}

export interface FinanceDeadStockProduct {
  id: string;
  name: string;
  stock: number;
}

export interface FinanceProducts {
  by_revenue: FinanceProductRevenue[];
  by_margin: FinanceProductMargin[];
  missing_cost: number;
  missing_cost_products: FinanceMissingCostProduct[];
  dead_stock: FinanceDeadStockProduct[];
  dead_stock_count: number;
}

export type FinanceChannelKey = "mobile_money" | "cash_on_delivery" | "other";

export interface FinanceChannelBucket {
  key: FinanceChannelKey;
  orders: number;
  displayed: number;
  collected: number;
  cancelled: number;
  pending: number;
}

export interface FinanceMobileDetail {
  method: string;
  orders: number;
  displayed: number;
  collected: number;
}

export interface FinanceChannels {
  buckets: FinanceChannelBucket[];
  mobile_detail: FinanceMobileDetail[];
  totals: {
    orders: number;
    displayed: number;
    collected: number;
    cancelled: number;
    pending: number;
  };
}

export interface FinanceTransaction {
  store_order_id: string;
  order_id: string;
  order_number: string;
  customer_label: string;
  amount: number;
  currency: string;
  status: string;
  payment_method: string;
  payment_status: string;
  created_at: string;
}

export interface FinancePendingAlert {
  count: number;
  amount: number;
  oldest_at: string | null;
}

export interface FinanceOutOfStockProduct {
  id: string;
  name: string;
  sold: number;
}

export interface FinanceRevenueAlert {
  current: number;
  previous: number;
  change: number | null;
  orders_change: number | null;
  basket_change: number | null;
  cancelled_change: number | null;
}

export interface FinanceWatchlist {
  pending_48h: FinancePendingAlert;
  refunds: { count: number; amount: number };
  out_of_stock: { count: number; products: FinanceOutOfStockProduct[] };
  revenue: FinanceRevenueAlert;
}

export interface FinanceOverview {
  currency: string;
  generated_at: string;
  period_days: number;
  kpis: FinanceKpis;
  daily: FinanceDailyPoint[];
  products: FinanceProducts;
  channels: FinanceChannels;
  transactions: FinanceTransaction[];
  watchlist: FinanceWatchlist;
}

export type FinancePeriodDays = 7 | 30 | 90;
