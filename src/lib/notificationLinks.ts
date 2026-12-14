/** Source unique des liens de notification de commande. */
export const ORDER_DETAILS_PATH = "/dashboard/leaderboard/orders";

export const orderDetailsPath = (orderId: string): string =>
  `${ORDER_DETAILS_PATH}/${encodeURIComponent(orderId)}`;

type NotificationMetadata = {
  order_id?: unknown;
  orderId?: unknown;
} | null | undefined;

/** Extrait l'identifiant de commande d'un `metadata` de notification. */
export const getOrderIdFromMetadata = (
  metadata: NotificationMetadata,
): string | null => {
  const candidate = metadata?.order_id ?? metadata?.orderId;
  return typeof candidate === "string" && candidate.length > 0 ? candidate : null;
};
