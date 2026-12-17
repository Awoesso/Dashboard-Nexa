import { supabase } from "@/lib/supabase";
import type {
  FinanceChannelBucket,
  FinanceDailyPoint,
  FinanceDeadStockProduct,
  FinanceMobileDetail,
  FinanceOverview,
  FinanceProductMargin,
  FinanceProductRevenue,
  FinanceTransaction,
} from "@/types/finance";

/* ============================================================================
   NORMALISATION
   Le JSON vient de Postgres : on le type et on écarte les valeurs inattendues
   plutôt que de faire confiance à la forme reçue.
============================================================================ */

const asRecord = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const asNumber = (value: unknown, fallback = 0): number => {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const asNullableNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const asString = (value: unknown, fallback = ""): string =>
  typeof value === "string" ? value : fallback;

const asNumberArray = (value: unknown): number[] =>
  asArray(value).map((entry) => asNumber(entry));

const mapArray = <T>(value: unknown, mapper: (entry: Record<string, unknown>) => T): T[] =>
  asArray(value).map((entry) => mapper(asRecord(entry)));

/* ============================================================================
   ERREURS
   Un message générique cache la vraie cause. On distingue les trois cas qui
   demandent une action différente du vendeur ou de l'exploitant.
============================================================================ */

export type FinanceErrorCode =
  /** La migration finance_analytics n'est pas appliquée sur la base. */
  | "migration_required"
  /** Une étape MFA récente est requise avant d'accéder aux finances. */
  | "mfa_required"
  /** Le vendeur n'est pas propriétaire de la boutique. */
  | "forbidden"
  /** Réseau, session expirée ou erreur serveur. */
  | "unavailable";

export class FinanceServiceError extends Error {
  readonly code: FinanceErrorCode;

  constructor(code: FinanceErrorCode, message: string) {
    super(message);
    this.name = "FinanceServiceError";
    this.code = code;
  }
}

const isMissingDatabaseObject = (code: string | undefined, message: string): boolean =>
  code === "PGRST202" ||
  code === "PGRST205" ||
  code === "42883" ||
  code === "42P01" ||
  code === "42703" ||
  /could not find the function|could not find the table|schema cache|does not exist/i.test(
    message,
  );

/* ============================================================================
   SERVICE
============================================================================ */

export const getFinanceOverview = async (
  storeId: string,
  days: number,
): Promise<FinanceOverview> => {
  const { data, error } = await supabase.rpc("finance_overview", {
    p_store_id: storeId,
    p_days: days,
  });

  if (error) {
    if (error.code === "42501") {
      if (/authentification multifacteur requise/i.test(error.message ?? "")) {
        throw new FinanceServiceError(
          "mfa_required",
          "Une authentification multifacteur récente est requise pour consulter les finances.",
        );
      }

      throw new FinanceServiceError(
        "forbidden",
        "Vous n’avez pas accès aux finances de cette boutique.",
      );
    }

    if (isMissingDatabaseObject(error.code, error.message ?? "")) {
      throw new FinanceServiceError(
        "migration_required",
        "La base de données n’est pas à jour : la migration finance_analytics doit être appliquée.",
      );
    }

    throw new FinanceServiceError(
      "unavailable",
      "Impossible de charger vos finances pour le moment.",
    );
  }

  const root = asRecord(data);
  const kpis = asRecord(root.kpis);
  const spark = asRecord(kpis.spark);
  const products = asRecord(root.products);
  const channels = asRecord(root.channels);
  const totals = asRecord(channels.totals);
  const watchlist = asRecord(root.watchlist);
  const pending = asRecord(watchlist.pending_48h);
  const refunds = asRecord(watchlist.refunds);
  const outOfStock = asRecord(watchlist.out_of_stock);
  const revenue = asRecord(watchlist.revenue);

  return {
    currency: asString(root.currency, "XOF"),
    generated_at: asString(root.generated_at),
    period_days: asNumber(root.period_days, days),

    kpis: {
      revenue_month: asNumber(kpis.revenue_month),
      revenue_prev_month: asNumber(kpis.revenue_prev_month),
      revenue_change: asNullableNumber(kpis.revenue_change),

      orders_paid_month: asNumber(kpis.orders_paid_month),
      orders_paid_prev_month: asNumber(kpis.orders_paid_prev_month),
      orders_cancelled_month: asNumber(kpis.orders_cancelled_month),
      cancelled_amount_month: asNumber(kpis.cancelled_amount_month),

      displayed_month: asNumber(kpis.displayed_month),
      orders_created_month: asNumber(kpis.orders_created_month),

      average_basket_month: asNumber(kpis.average_basket_month),
      average_basket_prev_month: asNumber(kpis.average_basket_prev_month),

      views_month: asNumber(kpis.views_month),
      conversion_month: asNullableNumber(kpis.conversion_month),

      spark: {
        revenue: asNumberArray(spark.revenue),
        orders: asNumberArray(spark.orders),
        basket: asNumberArray(spark.basket),
        views: asNumberArray(spark.views),
        conversion: asNumberArray(spark.conversion),
      },
    },

    daily: mapArray<FinanceDailyPoint>(root.daily, (entry) => ({
      date: asString(entry.date),
      revenue: asNumber(entry.revenue),
      orders: asNumber(entry.orders),
    })),

    products: {
      by_revenue: mapArray<FinanceProductRevenue>(products.by_revenue, (entry) => ({
        id: asString(entry.id),
        name: asString(entry.name, "Produit supprimé"),
        quantity: asNumber(entry.quantity),
        revenue: asNumber(entry.revenue),
        stock: asNumber(entry.stock),
        cost: asNullableNumber(entry.cost),
      })),
      by_margin: mapArray<FinanceProductMargin>(products.by_margin, (entry) => ({
        id: asString(entry.id),
        name: asString(entry.name, "Produit supprimé"),
        quantity: asNumber(entry.quantity),
        revenue: asNumber(entry.revenue),
        margin: asNumber(entry.margin),
      })),
      missing_cost: asNumber(products.missing_cost),
      missing_cost_products: mapArray(products.missing_cost_products, (entry) => ({
        id: asString(entry.id),
        name: asString(entry.name, "Produit supprimé"),
        revenue: asNumber(entry.revenue),
      })),
      dead_stock: mapArray<FinanceDeadStockProduct>(products.dead_stock, (entry) => ({
        id: asString(entry.id),
        name: asString(entry.name, "Produit supprimé"),
        stock: asNumber(entry.stock),
      })),
      dead_stock_count: asNumber(products.dead_stock_count),
    },

    channels: {
      buckets: mapArray<FinanceChannelBucket>(channels.buckets, (entry) => {
        const key = asString(entry.key);
        return {
          key:
            key === "mobile_money" || key === "cash_on_delivery" || key === "other"
              ? key
              : "other",
          orders: asNumber(entry.orders),
          displayed: asNumber(entry.displayed),
          collected: asNumber(entry.collected),
          cancelled: asNumber(entry.cancelled),
          pending: asNumber(entry.pending),
        };
      }),
      mobile_detail: mapArray<FinanceMobileDetail>(channels.mobile_detail, (entry) => ({
        method: asString(entry.method),
        orders: asNumber(entry.orders),
        displayed: asNumber(entry.displayed),
        collected: asNumber(entry.collected),
      })),
      totals: {
        orders: asNumber(totals.orders),
        displayed: asNumber(totals.displayed),
        collected: asNumber(totals.collected),
        cancelled: asNumber(totals.cancelled),
        pending: asNumber(totals.pending),
      },
    },

    transactions: mapArray<FinanceTransaction>(root.transactions, (entry) => ({
      store_order_id: asString(entry.store_order_id),
      order_id: asString(entry.order_id),
      order_number: asString(entry.order_number),
      customer_label: asString(entry.customer_label, "Client"),
      amount: asNumber(entry.amount),
      currency: asString(entry.currency, "XOF"),
      status: asString(entry.status, "pending"),
      payment_method: asString(entry.payment_method, "other"),
      payment_status: asString(entry.payment_status, "pending"),
      created_at: asString(entry.created_at),
    })),

    watchlist: {
      pending_48h: {
        count: asNumber(pending.count),
        amount: asNumber(pending.amount),
        oldest_at: typeof pending.oldest_at === "string" ? pending.oldest_at : null,
      },
      refunds: {
        count: asNumber(refunds.count),
        amount: asNumber(refunds.amount),
      },
      out_of_stock: {
        count: asNumber(outOfStock.count),
        products: mapArray(outOfStock.products, (entry) => ({
          id: asString(entry.id),
          name: asString(entry.name, "Produit supprimé"),
          sold: asNumber(entry.sold),
        })),
      },
      revenue: {
        current: asNumber(revenue.current),
        previous: asNumber(revenue.previous),
        change: asNullableNumber(revenue.change),
        orders_change: asNullableNumber(revenue.orders_change),
        basket_change: asNullableNumber(revenue.basket_change),
        cancelled_change: asNullableNumber(revenue.cancelled_change),
      },
    },
  };
};

/** Incrémente le compteur horaire de vues, plafonné côté serveur. */
export const recordProductView = async (productId: string): Promise<void> => {
  try {
    await supabase.rpc("record_product_view", { p_product_id: productId });
  } catch {
    // Le suivi de visite ne doit jamais gêner l'affichage produit.
  }
};

/** Saisit ou efface le coût d'achat d'un produit. */
export const setProductCostPrice = async (
  productId: string,
  costPrice: number | null,
): Promise<number | null> => {
  const { data, error } = await supabase.rpc("set_product_cost_price", {
    p_product_id: productId,
    p_cost_price: costPrice,
  });

  if (error) {
    if (error.code === "42501") {
      if (/authentification multifacteur requise/i.test(error.message ?? "")) {
        throw new FinanceServiceError(
          "mfa_required",
          "Une authentification multifacteur récente est requise pour modifier ce coût.",
        );
      }

      throw new FinanceServiceError("forbidden", "Vous n’avez pas accès à ce produit.");
    }

    if (isMissingDatabaseObject(error.code, error.message ?? "")) {
      throw new FinanceServiceError(
        "migration_required",
        "La base de données n’est pas à jour : le coût d’achat ne peut pas être enregistré.",
      );
    }

    throw new FinanceServiceError(
      "unavailable",
      "Le coût d’achat n’a pas pu être enregistré.",
    );
  }

  return asNullableNumber(data);
};
