/**
 * Libellés de statut de commande, partagés par les vues vendeur.
 * Repris de LeaderboardOrders pour rester identique au reste de l'application.
 */

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending: "En attente",
  confirmed: "Confirmée",
  processing: "En préparation",
  shipped: "Expédiée",
  delivered: "Livrée",
  cancelled: "Annulée",
  returned: "Retour reçu",
};

export const ORDER_STATUS_STYLES: Record<string, string> = {
  pending:
    "bg-[color:var(--vs-color-palette-amber-50)] text-[color:var(--vs-color-palette-amber-700)]",
  confirmed:
    "bg-[color:var(--vs-color-status-info-surface)] text-[color:var(--vs-color-action-link-text-hover)]",
  processing:
    "bg-[color:var(--vs-color-palette-violet-50)] text-[color:var(--vs-color-palette-violet-700)]",
  shipped:
    "bg-[color:var(--vs-color-palette-indigo-50)] text-[color:var(--vs-color-palette-indigo-700)]",
  delivered:
    "bg-[color:var(--vs-color-palette-emerald-50)] text-[color:var(--vs-color-palette-emerald-700)]",
  cancelled:
    "bg-[color:var(--vs-color-palette-rose-50)] text-[color:var(--vs-color-palette-rose-700)]",
  returned:
    "bg-[color:var(--vs-color-palette-violet-50)] text-[color:var(--vs-color-palette-violet-700)]",
};

export const ORDER_STATUS_FILTER_OPTIONS = [
  { value: "all", label: "Tous les statuts" },
  { value: "pending", label: "En attente" },
  { value: "confirmed", label: "Confirmée" },
  { value: "processing", label: "En préparation" },
  { value: "shipped", label: "Expédiée" },
  { value: "delivered", label: "Livrée" },
  { value: "cancelled", label: "Annulée" },
  { value: "returned", label: "Retour reçu" },
] as const;

export const orderStatusLabel = (status: string): string =>
  ORDER_STATUS_LABELS[status] ?? status;

export const orderStatusStyle = (status: string): string =>
  ORDER_STATUS_STYLES[status] ??
  "bg-[color:var(--vs-color-state-active-surface)] text-[color:var(--vs-color-text-secondary)]";
