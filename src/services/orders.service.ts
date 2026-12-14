import { supabase } from "@/lib/supabase";
import type { Json } from "@/types/database";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "returned";

export type PaymentStatus =
  | "pending"
  | "paid"
  | "failed"
  | "refunded";

export interface Order {
  store_order_id: string;
  order_id: string;
  store_id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  shipping_address: string;
  city: string;
  total_amount: number;
  currency: string;
  payment_method: string;
  payment_status: PaymentStatus | string;
  order_status: OrderStatus | string;
  notes: string | null;
  created_at: string;
}

export interface UpdateOrderStatusInput {
  storeOrderId: string;
  storeId: string;
  status: OrderStatus;
}

export interface UpdatePaymentStatusInput {
  orderId: string;
  status: PaymentStatus;
}

export interface OrderItem {
  id: string;
  order_id: string;
  store_id: string | null;
  product_id: string | null;
  product_name: string;
  unit_price: number;
  quantity: number;
  selected_variant: string | null;
  created_at: string;
}

export async function getOrderItems(
  orderId: string,
  storeId: string
): Promise<OrderItem[]> {
  if (!orderId || !storeId) {
    throw new Error("Les identifiants de la commande et de la boutique sont requis.");
  }

  const { data, error } = await supabase
    .from("order_items")
    .select(`
      id,
      order_id,
      store_id,
      product_id,
      product_name,
      unit_price,
      quantity,
      selected_variant,
      created_at
    `)
    .eq("order_id", orderId)
    .eq("store_id", storeId)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Erreur récupération articles :", error);
    throw new Error(
      `Impossible de récupérer les articles : ${error.message}`
    );
  }

  return (data ?? []) as OrderItem[];
}
/* -------------------------------------------------------------------------- */
/* Constantes                                                                 */
/* -------------------------------------------------------------------------- */

const ORDER_COLUMNS = `
  store_order_id,
  order_id,
  store_id,
  store_total,
  store_currency,
  store_order_created_at,
  order_number,
  customer_name,
  customer_phone,
  shipping_address,
  city,
  payment_method,
  payment_status,
  order_status,
  notes
`;

interface VendorOrderRow {
  store_order_id: string;
  order_id: string;
  store_id: string;
  store_total: number | string;
  store_currency: string;
  store_order_created_at: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  shipping_address: string;
  city: string;
  payment_method: string;
  payment_status: PaymentStatus | string;
  order_status: OrderStatus | string;
  notes: string | null;
}

const mapVendorOrder = (row: VendorOrderRow): Order => ({
  store_order_id: row.store_order_id,
  order_id: row.order_id,
  store_id: row.store_id,
  order_number: row.order_number,
  customer_name: row.customer_name,
  customer_phone: row.customer_phone,
  shipping_address: row.shipping_address,
  city: row.city,
  total_amount: Number(row.store_total),
  currency: row.store_currency,
  payment_method: row.payment_method,
  payment_status: row.payment_status,
  order_status: row.order_status,
  notes: row.notes,
  created_at: row.store_order_created_at,
});

/* -------------------------------------------------------------------------- */
/* Récupérer toutes les commandes                         A                    */
/* -------------------------------------------------------------------------- */

export async function getOrders(storeId: string | null): Promise<Order[]> {
  if (!storeId) return [];

  const { data, error } = await supabase
    .from("vendor_orders")
    .select(ORDER_COLUMNS)
    .eq("store_id", storeId)
    .order("store_order_created_at", { ascending: false });

  if (error) {
    console.error("Erreur récupération commandes :", error);
    throw new Error(
      `Impossible de récupérer les commandes : ${error.message}`
    );
  }

  return ((data ?? []) as VendorOrderRow[]).map(mapVendorOrder);
}

/* -------------------------------------------------------------------------- */
/* Récupérer une commande                                                     */
/* -------------------------------------------------------------------------- */

export async function getOrderByStoreOrderId(
  storeOrderId: string,
  storeId: string | null,
): Promise<Order | null> {
  if (!storeOrderId || !storeId) {
    return null;
  }

  const { data, error } = await supabase
    .from("vendor_orders")
    .select(ORDER_COLUMNS)
    .eq("store_order_id", storeOrderId)
    .eq("store_id", storeId)
    .maybeSingle();

  if (error) {
    console.error("Erreur récupération commande :", error);
    throw new Error(
      `Impossible de récupérer la commande : ${error.message}`
    );
  }

  return data ? mapVendorOrder(data as VendorOrderRow) : null;
}

/* -------------------------------------------------------------------------- */
/* Modifier le statut de la commande                                          */
/* -------------------------------------------------------------------------- */

export async function updateOrderStatus({
  storeOrderId,
  storeId,
  status,
}: UpdateOrderStatusInput): Promise<Order> {
  if (!storeOrderId || !storeId) {
    throw new Error("Les identifiants de la sous-commande et de la boutique sont requis.");
  }

  const { data, error } = await supabase
    .from("store_orders")
    .update({
      order_status: status,
    })
    .eq("id", storeOrderId)
    .eq("store_id", storeId)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Erreur modification statut commande :", error);
    throw new Error(
      `Impossible de modifier le statut : ${error.message}`
    );
  }

  if (!data) {
    throw new Error("Sous-commande introuvable ou non accessible pour cette boutique.");
  }

  const order = await getOrderByStoreOrderId(storeOrderId, storeId);

  if (!order) {
    throw new Error("Commande introuvable.");
  }

  return order;
}

export async function updatePaymentStatus({
  orderId,
}: UpdatePaymentStatusInput): Promise<Order> {
  if (!orderId) {
    throw new Error("L'identifiant de la commande est requis.");
  }

  throw new Error("Le statut du paiement doit être modifié par le backend de paiement.");
}

/* -------------------------------------------------------------------------- */
/* Realtime : commandes                                                       */
/* -------------------------------------------------------------------------- */

export function subscribeToOrders(
  storeId: string | null,
  onInsert: (order: Order) => void,
  onUpdate?: (order: Order) => void,
  onDelete?: (storeOrderId: string) => void
) {
  if (!storeId) return () => {};

  const channel = supabase
    .channel(`VendorShell-orders-${crypto.randomUUID()}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "store_orders",
        filter: `store_id=eq.${storeId}`,
      },
      (payload) => {
        const storeOrderId = payload.new.id;
        if (typeof storeOrderId === "string") {
          void getOrderByStoreOrderId(storeOrderId, storeId).then((order) => {
            if (order) onInsert(order);
          });
        }
      }
    )
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "store_orders",
        filter: `store_id=eq.${storeId}`,
      },
      (payload) => {
        const storeOrderId = payload.new.id;
        if (typeof storeOrderId === "string") {
          void getOrderByStoreOrderId(storeOrderId, storeId).then((order) => {
            if (order) onUpdate?.(order);
          });
        }
      }
    )
    .on(
      "postgres_changes",
      {
        event: "DELETE",
        schema: "public",
        table: "store_orders",
        filter: `store_id=eq.${storeId}`,
      },
      (payload) => {
        const storeOrderId = payload.old.id;
        if (typeof storeOrderId === "string") onDelete?.(storeOrderId);
      }
    )
    .subscribe((status) => {
      console.log("Realtime orders :", status);
    });

  return () => {
    void supabase.removeChannel(channel);
  };
}




/* -------------------------------------------------------------------------- */
/* Wallet / résumé financier basé sur les commandes                          */
/* -------------------------------------------------------------------------- */

export interface WalletSummary {
  balances: { currency: string; amount: number }[];
  lastActivity: string | null;
}

export async function getWalletSummary(
  storeId: string | null,
): Promise<WalletSummary> {
  if (!storeId) {
    return { balances: [], lastActivity: null };
  }

  const { data, error } = await supabase
    .from("vendor_orders")
    .select(`
      store_total,
      store_currency,
      payment_status,
      order_status,
      store_order_created_at
    `)
    .eq("store_id", storeId)
    .order("store_order_created_at", { ascending: false });

  if (error) {
    console.error("Erreur récupération wallet :", error);

    throw new Error(
      `Impossible de récupérer les données du wallet : ${error.message}`
    );
  }

  const orders = data ?? [];

  /*
   * Le solde correspond uniquement aux commandes réellement payées.
   * Les commandes annulées, échouées ou remboursées ne sont pas comptées.
   */
  const validPaidOrders = orders.filter(
    (order) =>
      order.payment_status === "paid" &&
      order.order_status !== "cancelled"
  );

  const balancesByCurrency = new Map<string, number>();
  for (const order of validPaidOrders) {
    const currency = order.store_currency || "XOF";
    const amount = Number(order.store_total || 0);
    if (Number.isFinite(amount)) {
      balancesByCurrency.set(
        currency,
        (balancesByCurrency.get(currency) ?? 0) + amount,
      );
    }
  }

  const lastActivity = orders[0]?.store_order_created_at ?? null;

  return {
    balances: [...balancesByCurrency].map(([currency, amount]) => ({
      currency,
      amount,
    })),
    lastActivity,
  };
}
/* -------------------------------------------------------------------------- */
/* Checkout public (RPC idempotente)                                          */
/* -------------------------------------------------------------------------- */

export interface CheckoutItemInput {
  product_id: string;
  quantity: number;
  selected_variant?: string | null;
}

export interface CreateMultivendorOrderInput {
  customerName: string;
  customerPhone: string;
  shippingAddress: string;
  items: CheckoutItemInput[];
  city?: string;
  notes?: string | null;
  /**
   * Clé d'idempotence à réutiliser pour toutes les tentatives du même panier
   * (double clic, retry réseau). Générée automatiquement si absente.
   */
  idempotencyKey?: string;
}

export interface CreatedOrder {
  orderId: string;
  /** À conserver tant que la commande n'a pas été confirmée auprès du client. */
  idempotencyKey: string;
}

const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Génère une clé d'idempotence UUID v4 (avec repli sans `crypto.randomUUID`). */
export const createIdempotencyKey = (): string => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
};

const CHECKOUT_RATE_LIMIT_CODE = "53400";

/**
 * Crée une commande multi-vendeurs.
 *
 * La RPC est idempotente : réutiliser la même `idempotencyKey` renvoie la
 * commande existante au lieu d'en créer une seconde. Le serveur limite aussi
 * à 5 créations par minute et par IP.
 */
export async function createMultivendorOrder(
  input: CreateMultivendorOrderInput
): Promise<CreatedOrder> {
  if (input.items.length === 0) {
    throw new Error("Le panier est vide.");
  }

  const idempotencyKey =
    input.idempotencyKey && UUID_V4_PATTERN.test(input.idempotencyKey)
      ? input.idempotencyKey
      : createIdempotencyKey();

  const { data, error } = await supabase.rpc("create_multivendor_order", {
    p_customer_name: input.customerName.trim(),
    p_customer_phone: input.customerPhone.trim(),
    p_shipping_address: input.shippingAddress.trim(),
    p_items: input.items as unknown as Json,
    p_city: input.city?.trim() || undefined,
    p_notes: input.notes?.trim() || undefined,
    p_idempotency_key: idempotencyKey,
  });

  if (error) {
    if (error.code === CHECKOUT_RATE_LIMIT_CODE) {
      throw new Error(
        "Trop de tentatives de commande. Patientez une minute avant de réessayer."
      );
    }

    console.error("Erreur création commande :", error);
    throw new Error(`Impossible de créer la commande : ${error.message}`);
  }

  if (typeof data !== "string" || data.length === 0) {
    throw new Error("La commande n'a pas pu être créée (réponse invalide).");
  }

  return { orderId: data, idempotencyKey };
}
