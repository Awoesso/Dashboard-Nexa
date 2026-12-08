import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Clock3,
  CreditCard,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  ShoppingBag,
  User,
} from "lucide-react";
import Button from "@/components/ui/Button";

import {
  getOrderByStoreOrderId,
  getOrderItems,
  updateOrderStatus,
  type Order,
  type OrderItem,
  type OrderStatus,
} from "@/services/orders.service";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const formatAmount = (
  amount: number | string,
  currency = "XOF"
): string => {
  const value = Number(amount);

  if (Number.isNaN(value)) {
    return `0 ${currency}`;
  }

  return `${new Intl.NumberFormat("fr-FR").format(value)} ${currency}`;
};

const formatDate = (date: string): string => {
  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "Date inconnue";
  }

  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
};

const STATUS_LABELS: Record<string, string> = {
  pending: "En attente",
  confirmed: "Confirmée",
  processing: "En préparation",
  shipped: "Expédiée",
  delivered: "Livrée",
  cancelled: "Annulée",
  returned: "Retour reçu",
};

const PAYMENT_LABELS: Record<string, string> = {
  pending: "En attente",
  paid: "Payé",
  failed: "Échec",
  refunded: "Remboursé",
};

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-[color:var(--vs-color-palette-amber-50)] text-[color:var(--vs-color-palette-amber-700)] border-[color:var(--vs-color-palette-amber-200)]",
  confirmed: "bg-[color:var(--vs-color-status-info-surface)] text-[color:var(--vs-color-action-link-text-hover)] border-[color:var(--vs-color-status-info-border)]",
  processing: "bg-[color:var(--vs-color-palette-violet-50)] text-[color:var(--vs-color-palette-violet-700)] border-[color:var(--vs-color-palette-violet-200)]",
  shipped: "bg-[color:var(--vs-color-palette-indigo-50)] text-[color:var(--vs-color-palette-indigo-700)] border-[color:var(--vs-color-palette-indigo-200)]",
  delivered: "bg-[color:var(--vs-color-palette-emerald-50)] text-[color:var(--vs-color-palette-emerald-700)] border-[color:var(--vs-color-palette-emerald-200)]",
  cancelled: "bg-[color:var(--vs-color-palette-rose-50)] text-[color:var(--vs-color-palette-rose-700)] border-[color:var(--vs-color-palette-rose-200)]",
  returned: "bg-[color:var(--vs-color-palette-violet-50)] text-[color:var(--vs-color-palette-violet-700)] border-[color:var(--vs-color-palette-violet-200)]",
};

const NEXT_ORDER_STATUSES: Record<string, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: ["returned"],
};

const PAYMENT_STYLES: Record<string, string> = {
  pending: "bg-[color:var(--vs-color-palette-amber-50)] text-[color:var(--vs-color-palette-amber-700)] border-[color:var(--vs-color-palette-amber-200)]",
  paid: "bg-[color:var(--vs-color-palette-emerald-50)] text-[color:var(--vs-color-palette-emerald-700)] border-[color:var(--vs-color-palette-emerald-200)]",
  failed: "bg-[color:var(--vs-color-palette-rose-50)] text-[color:var(--vs-color-palette-rose-700)] border-[color:var(--vs-color-palette-rose-200)]",
  refunded: "bg-[color:var(--vs-color-palette-violet-50)] text-[color:var(--vs-color-palette-violet-700)] border-[color:var(--vs-color-palette-violet-200)]",
};

/* -------------------------------------------------------------------------- */
/* Skeleton                                                                   */
/* -------------------------------------------------------------------------- */

const OrderPageSkeleton = () => {
  return (
    <div className="min-h-screen bg-[color:var(--vs-color-surface-canvas)] px-[var(--vs-space-3)] py-[var(--vs-space-4)] sm:px-[var(--vs-space-4)] sm:py-[var(--vs-space-5)] lg:px-[var(--vs-space-6)] lg:py-[var(--vs-space-6)]">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-[var(--vs-space-3)]">
          <div className="flex items-center gap-[var(--vs-space-3)]">
            <div className="skeleton h-9 w-9 rounded-[var(--vs-radius-full)]" />

            <div>
              <div className="skeleton h-4 w-32" />
              <div className="skeleton mt-[var(--vs-space-2)] h-3 w-24" />
            </div>
          </div>

          <div className="skeleton h-8 w-24 rounded-[var(--vs-radius-full)]" />
        </div>

        {/* Summary */}
        <div className="mt-[var(--vs-space-5)] grid gap-[var(--vs-space-3)] sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)]"
            >
              <div className="skeleton h-3 w-24" />
              <div className="skeleton mt-[var(--vs-space-3)] h-6 w-32" />
              <div className="skeleton mt-[var(--vs-space-2)] h-3 w-20" />
            </div>
          ))}
        </div>

        {/* Main */}
        <div className="mt-[var(--vs-space-4)] grid gap-[var(--vs-space-4)] lg:grid-cols-[1.5fr_1fr]">
          <div className="rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] sm:p-[var(--vs-space-5)]">
            <div className="skeleton h-4 w-40" />

            <div className="mt-[var(--vs-space-5)] space-y-[var(--vs-space-4)]">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-[var(--vs-space-3)] border-b border-[color:var(--vs-color-border-subtle)] pb-[var(--vs-space-4)]"
                >
                  <div className="skeleton h-12 w-12 rounded-[var(--vs-radius-xl)]" />

                  <div className="flex-1">
                    <div className="skeleton h-3 w-32" />
                    <div className="skeleton mt-[var(--vs-space-2)] h-3 w-20" />
                  </div>

                  <div className="skeleton h-4 w-20" />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-[var(--vs-space-4)]">
            <div className="rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] sm:p-[var(--vs-space-5)]">
              <div className="skeleton h-4 w-28" />

              <div className="mt-[var(--vs-space-5)] space-y-[var(--vs-space-4)]">
                <div className="skeleton h-4 w-40" />
                <div className="skeleton h-4 w-32" />
                <div className="skeleton h-4 w-48" />
              </div>
            </div>

            <div className="rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] sm:p-[var(--vs-space-5)]">
              <div className="skeleton h-4 w-32" />
              <div className="skeleton mt-[var(--vs-space-4)] h-10 w-full rounded-[var(--vs-radius-xl)]" />
              <div className="skeleton mt-[var(--vs-space-3)] h-10 w-full rounded-[var(--vs-radius-xl)]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

const OrderPage = () => {
  const navigate = useNavigate();
  const { storeOrderId } = useParams<{ storeOrderId: string }>();

  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [updatingOrder, setUpdatingOrder] = useState(false);

  const [showOrderStatus, setShowOrderStatus] = useState(false);

  /* ------------------------------------------------------------------------ */
  /* Chargement                                                               */
  /* ------------------------------------------------------------------------ */

  const loadOrder = useCallback(async () => {
    if (!storeOrderId) {
      setError("Commande introuvable.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const orderData = await getOrderByStoreOrderId(storeOrderId);

      if (!orderData) {
        setError("Cette commande n'existe pas.");
        setOrder(null);
        setItems([]);
        return;
      }

      const itemsData = await getOrderItems(
        orderData.order_id,
        orderData.store_id
      );

      setOrder(orderData);
      setItems(itemsData);
    } catch (err) {
      console.error("Erreur chargement commande :", err);

      setError(
        err instanceof Error
          ? err.message
          : "Impossible de charger la commande."
      );
    } finally {
      setLoading(false);
    }
  }, [storeOrderId]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadOrder();
    });
  }, [loadOrder]);

  /* ------------------------------------------------------------------------ */
  /* Totaux                                                                   */
  /* ------------------------------------------------------------------------ */

  const itemsTotal = useMemo(() => {
    return items.reduce((total, item) => {
      return total + Number(item.unit_price) * item.quantity;
    }, 0);
  }, [items]);

  const totalQuantity = useMemo(() => {
    return items.reduce((total, item) => {
      return total + item.quantity;
    }, 0);
  }, [items]);

  /* ------------------------------------------------------------------------ */
  /* Statut commande                                                          */
  /* ------------------------------------------------------------------------ */

  const handleOrderStatus = async (status: OrderStatus) => {
    if (!order || updatingOrder) return;

    try {
      setUpdatingOrder(true);
      setShowOrderStatus(false);

      const updated = await updateOrderStatus({
        storeOrderId: order.store_order_id,
        storeId: order.store_id,
        status,
      });

      setOrder(updated);
    } catch (err) {
      console.error(err);

      setError(
        err instanceof Error
          ? err.message
          : "Impossible de modifier le statut."
      );
    } finally {
      setUpdatingOrder(false);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Loading                                                                  */
  /* ------------------------------------------------------------------------ */

  if (loading) {
    return <OrderPageSkeleton />;
  }

  /* ------------------------------------------------------------------------ */
  /* Error                                                                    */
  /* ------------------------------------------------------------------------ */

  if (error || !order) {
    return (
      <section className="min-h-screen bg-[color:var(--vs-color-surface-canvas)] px-[var(--vs-space-3)] py-[var(--vs-space-4)] sm:px-[var(--vs-space-4)] sm:py-[var(--vs-space-5)] lg:px-[var(--vs-space-6)] lg:py-[var(--vs-space-6)]">
        <div className="mx-auto max-w-2xl">
          <Button
            variant="secondary"
            onClick={() => navigate(-1)}
            className="mb-[var(--vs-space-5)]!"
          >
            <ArrowLeft size={15} />
            Retour aux commandes
          </Button>

          <div className="rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-6)] text-center sm:p-[var(--vs-space-8)]">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-palette-rose-50)] text-[color:var(--vs-color-palette-rose-600)]">
              !
            </div>

            <h1 className="mt-[var(--vs-space-4)] text-sm font-semibold text-[color:var(--vs-color-text-primary)]">
              Impossible d'afficher la commande
            </h1>

            <p className="mx-auto mt-[var(--vs-space-2)] max-w-md text-xs leading-5 text-[color:var(--vs-color-text-secondary)]">
              {error ?? "Cette commande est introuvable."}
            </p>

            <div className="mt-[var(--vs-space-5)] flex flex-wrap justify-center gap-[var(--vs-space-2)]">
              <Button
                variant="primary"
                type="button"
                onClick={() => void loadOrder()}
              >
                <RefreshCw size={14} />
                Réessayer
              </Button>

              <Button
                variant="secondary"
                type="button"
                onClick={() => navigate(-1)}
              >
                Retour
              </Button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* Render                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <section className="min-h-screen bg-[color:var(--vs-color-surface-canvas)] px-[var(--vs-space-3)] py-[var(--vs-space-4)] sm:px-[var(--vs-space-4)] sm:py-[var(--vs-space-5)] lg:px-[var(--vs-space-6)] lg:py-[var(--vs-space-6)]">
      <div className="mx-auto max-w-7xl">
        {/* ---------------------------------------------------------------- */}
        {/* HEADER                                                            */}
        {/* ---------------------------------------------------------------- */}

        <header className="flex flex-wrap items-center justify-between gap-[var(--vs-space-3)]">
          <div className="flex min-w-0 items-center gap-[var(--vs-space-3)]">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Retour"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--vs-radius-full)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] text-[color:var(--vs-color-neutral-600)] transition hover:bg-[color:var(--vs-color-surface-subtle)] hover:text-[color:var(--vs-color-text-primary)]"
            >
              <ArrowLeft size={16} />
            </button>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-[var(--vs-space-2)]">
                <h1 className="truncate text-sm font-semibold text-[color:var(--vs-color-text-primary)] sm:text-base">
                  Commande #{order.order_number}
                </h1>

                <span
                  className={`
                    inline-flex
                    rounded-[var(--vs-radius-full)]
                    border
                    px-[var(--vs-space-2)] py-[var(--vs-space-1)]
                    text-[length:var(--vs-font-size-10)]
                    font-medium
                    ${STATUS_STYLES[order.order_status] ?? "border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-subtle)] text-[color:var(--vs-color-neutral-600)]"}
                  `}
                >
                  {STATUS_LABELS[order.order_status] ??
                    order.order_status}
                </span>
              </div>

              <p className="mt-[var(--vs-space-1)] flex items-center gap-[var(--vs-space-1-5)] text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-muted)] sm:text-xs">
                <Clock3 size={11} />
                {formatDate(order.created_at)}
              </p>
            </div>
          </div>

          <Button
            variant="secondary"
            type="button"
            onClick={() => void loadOrder()}
            disabled={loading}
            className="shrink-0!"
          >
            <RefreshCw size={13} />
            Actualiser
          </Button>
        </header>

        {/* ---------------------------------------------------------------- */}
        {/* ERROR INLINE                                                      */}
        {/* ---------------------------------------------------------------- */}

        {error && (
          <div className="mt-[var(--vs-space-4)] flex items-center justify-between gap-[var(--vs-space-3)] rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-palette-rose-200)] bg-[color:var(--vs-color-palette-rose-50)] px-[var(--vs-space-3)] py-[var(--vs-space-2-5)] text-xs text-[color:var(--vs-color-palette-rose-700)]">
            <span className="min-w-0">{error}</span>

            <Button
              variant="secondary"
              type="button"
              onClick={() => setError(null)}
              className="shrink-0!"
            >
              Fermer
            </Button>
          </div>
        )}

        {/* ---------------------------------------------------------------- */}
        {/* SUMMARY                                                           */}
        {/* ---------------------------------------------------------------- */}

        <section className="mt-[var(--vs-space-5)] grid min-w-0 grid-cols-1 gap-[var(--vs-space-3)] sm:grid-cols-3">
          {/* Total */}
          <div className="flex min-w-0 flex-col justify-between rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] px-[var(--vs-space-3-5)] py-[var(--vs-space-3)] shadow-xs sm:px-[var(--vs-space-4)]">
            <div className="flex items-center justify-between gap-[var(--vs-space-2)]">
              <p className="text-xs font-semibold text-[color:var(--vs-color-neutral-700)]">
                Total commande
              </p>

              <CreditCard
                size={14}
                className="text-[color:var(--vs-color-text-muted)]"
              />
            </div>

            <p className="mt-[var(--vs-space-2)] truncate font-mono text-lg font-semibold tracking-tight text-[color:var(--vs-color-text-primary)] sm:text-xl">
              {formatAmount(
                order.total_amount,
                order.currency
              )}
            </p>
          </div>

          {/* Articles */}
          <div className="flex min-w-0 flex-col justify-between rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] px-[var(--vs-space-3-5)] py-[var(--vs-space-3)] shadow-xs sm:px-[var(--vs-space-4)]">
            <div className="flex items-center justify-between gap-[var(--vs-space-2)]">
              <p className="text-xs font-semibold text-[color:var(--vs-color-neutral-700)]">
                Articles
              </p>

              <ShoppingBag
                size={14}
                className="text-[color:var(--vs-color-text-muted)]"
              />
            </div>

            <p className="mt-[var(--vs-space-2)] font-mono text-lg font-semibold tracking-tight text-[color:var(--vs-color-text-primary)] sm:text-xl">
              {totalQuantity}
            </p>

            <p className="mt-[var(--vs-space-1)] text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-muted)]">
              {items.length} produit
              {items.length > 1 ? "s" : ""}
            </p>
          </div>

          {/* Paiement */}
          <div className="flex min-w-0 flex-col justify-between rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] px-[var(--vs-space-3-5)] py-[var(--vs-space-3)] shadow-xs sm:px-[var(--vs-space-4)]">
            <div className="flex items-center justify-between gap-[var(--vs-space-2)]">
              <p className="text-xs font-semibold text-[color:var(--vs-color-neutral-700)]">
                Paiement
              </p>

              <span
                className={`
                  inline-flex
                  rounded-[var(--vs-radius-full)]
                  border
                  px-[var(--vs-space-2)] py-[var(--vs-space-1)]
                  text-[length:var(--vs-font-size-10)]
                  font-medium
                  ${PAYMENT_STYLES[order.payment_status] ?? "border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-subtle)] text-[color:var(--vs-color-neutral-600)]"}
                `}
              >
                {PAYMENT_LABELS[order.payment_status] ??
                  order.payment_status}
              </span>
            </div>

            <p className="mt-[var(--vs-space-2)] truncate text-sm font-semibold text-[color:var(--vs-color-text-primary)]">
              {order.payment_method}
            </p>
          </div>
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* MAIN                                                              */}
        {/* ---------------------------------------------------------------- */}

        <div className="mt-[var(--vs-space-4)] grid min-w-0 gap-[var(--vs-space-4)] lg:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
          {/* ============================================================ */}
          {/* LEFT                                                           */}
          {/* ============================================================ */}

          <div className="min-w-0 space-y-[var(--vs-space-4)]">
            {/* Articles */}
            <section className="overflow-hidden rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)]">
              <div className="flex items-center justify-between gap-[var(--vs-space-3)] border-b border-[color:var(--vs-color-border-subtle)] px-[var(--vs-space-4)] py-[var(--vs-space-3-5)] sm:px-[var(--vs-space-5)]">
                <div>
                  <h2 className="text-xs font-semibold text-[color:var(--vs-color-text-primary)] sm:text-sm">
                    Articles commandés
                  </h2>

                  <p className="mt-[var(--vs-space-1)] text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-muted)]">
                    Détail des produits de cette commande
                  </p>
                </div>

                <Package
                  size={16}
                  className="shrink-0 text-[color:var(--vs-color-text-muted)]"
                />
              </div>

              {items.length === 0 ? (
                <div className="px-[var(--vs-space-4)] py-[var(--vs-space-10)] text-center">
                  <ShoppingBag
                    size={22}
                    className="mx-auto text-[color:var(--vs-color-neutral-300)]"
                  />

                  <p className="mt-[var(--vs-space-3)] text-xs font-medium text-[color:var(--vs-color-neutral-600)]">
                    Aucun article trouvé
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[color:var(--vs-color-border-subtle)]">
                  {items.map((item) => {
                    const subtotal =
                      Number(item.unit_price) * item.quantity;

                    return (
                      <div
                        key={item.id}
                        className="flex min-w-0 flex-col gap-[var(--vs-space-3)] px-[var(--vs-space-4)] py-[var(--vs-space-4)] sm:flex-row sm:items-center sm:px-[var(--vs-space-5)]"
                      >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--vs-radius-xl)] bg-[color:var(--vs-color-neutral-100)]">
                          <Package
                            size={17}
                            className="text-[color:var(--vs-color-text-secondary)]"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-[color:var(--vs-color-text-primary)] sm:text-sm">
                            {item.product_name}
                          </p>

                          {item.selected_variant && (
                            <p className="mt-[var(--vs-space-1)] truncate text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-muted)]">
                              Variante :{" "}
                              {item.selected_variant}
                            </p>
                          )}

                          <p className="mt-[var(--vs-space-1)] text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-muted)]">
                            {formatAmount(
                              item.unit_price,
                              order.currency
                            )}{" "}
                            × {item.quantity}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-[var(--vs-space-4)] sm:block sm:text-right">
                          <span className="text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-muted)] sm:hidden">
                            Sous-total
                          </span>

                          <p className="font-mono text-xs font-semibold text-[color:var(--vs-color-text-primary)]">
                            {formatAmount(
                              subtotal,
                              order.currency
                            )}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Total */}
              <div className="border-t border-[color:var(--vs-color-border-subtle)] bg-[color:var(--vs-color-surface-subtle)]/60 px-[var(--vs-space-4)] py-[var(--vs-space-4)] sm:px-[var(--vs-space-5)]">
                <div className="flex items-center justify-between gap-[var(--vs-space-4)]">
                  <span className="text-xs font-medium text-[color:var(--vs-color-text-secondary)]">
                    Total
                  </span>

                  <span className="font-mono text-sm font-semibold text-[color:var(--vs-color-text-primary)]">
                    {formatAmount(
                      order.total_amount,
                      order.currency
                    )}
                  </span>
                </div>

                {itemsTotal !== Number(order.total_amount) && (
                  <p className="mt-[var(--vs-space-2)] text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-muted)]">
                    Le total des articles est de{" "}
                    {formatAmount(
                      itemsTotal,
                      order.currency
                    )}
                    .
                  </p>
                )}
              </div>
            </section>

            {/* Notes */}
            {order.notes && (
              <section className="rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] sm:p-[var(--vs-space-5)]">
                <h2 className="text-xs font-semibold text-[color:var(--vs-color-text-primary)] sm:text-sm">
                  Notes
                </h2>

                <p className="mt-[var(--vs-space-3)] whitespace-pre-wrap text-xs leading-5 text-[color:var(--vs-color-neutral-600)]">
                  {order.notes}
                </p>
              </section>
            )}
          </div>

          {/* ============================================================ */}
          {/* RIGHT                                                          */}
          {/* ============================================================ */}

          <div className="min-w-0 space-y-[var(--vs-space-4)]">
            {/* Client */}
            <section className="rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] sm:p-[var(--vs-space-5)]">
              <div className="flex items-center gap-[var(--vs-space-2)]">
                <div className="flex h-7 w-7 items-center justify-center rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-neutral-900)] text-[color:var(--vs-color-neutral-0)]">
                  <User size={13} />
                </div>

                <h2 className="text-xs font-semibold text-[color:var(--vs-color-text-primary)] sm:text-sm">
                  Informations client
                </h2>
              </div>

              <div className="mt-[var(--vs-space-5)] space-y-[var(--vs-space-4)]">
                <div className="flex gap-[var(--vs-space-3)]">
                  <User
                    size={15}
                    className="mt-0.5 shrink-0 text-[color:var(--vs-color-text-muted)]"
                  />

                  <div className="min-w-0">
                    <p className="text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-muted)]">
                      Client
                    </p>

                    <p className="mt-[var(--vs-space-1)] truncate text-xs font-medium text-[color:var(--vs-color-text-primary)]">
                      {order.customer_name}
                    </p>
                  </div>
                </div>

                <div className="flex gap-[var(--vs-space-3)]">
                  <Phone
                    size={15}
                    className="mt-0.5 shrink-0 text-[color:var(--vs-color-text-muted)]"
                  />

                  <div className="min-w-0">
                    <p className="text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-muted)]">
                      Téléphone
                    </p>

                    <p className="mt-[var(--vs-space-1)] truncate text-xs font-medium text-[color:var(--vs-color-text-primary)]">
                      {order.customer_phone}
                    </p>
                  </div>
                </div>

                <div className="flex gap-[var(--vs-space-3)]">
                  <MapPin
                    size={15}
                    className="mt-0.5 shrink-0 text-[color:var(--vs-color-text-muted)]"
                  />

                  <div className="min-w-0">
                    <p className="text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-muted)]">
                      Adresse
                    </p>

                    <p className="mt-[var(--vs-space-1)] text-xs font-medium leading-5 text-[color:var(--vs-color-text-primary)]">
                      {order.shipping_address}
                    </p>

                    <p className="mt-[var(--vs-space-1)] text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-muted)]">
                      {order.city}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Statut commande */}
            <section className="rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] sm:p-[var(--vs-space-5)]">
              <h2 className="text-xs font-semibold text-[color:var(--vs-color-text-primary)] sm:text-sm">
                Gestion de la commande
              </h2>

              <p className="mt-[var(--vs-space-1)] text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-muted)]">
                Modifie le statut directement depuis cette page.
              </p>

              <div className="relative mt-[var(--vs-space-4)]">
                <button
                  type="button"
                  disabled={updatingOrder}
                  onClick={() =>
                    setShowOrderStatus(
                      (current) => !current
                    )
                  }
                  className="flex min-h-10 w-full items-center justify-between gap-[var(--vs-space-3)] rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] px-[var(--vs-space-3)] text-xs font-medium text-[color:var(--vs-color-neutral-800)] transition hover:bg-[color:var(--vs-color-surface-subtle)] disabled:opacity-60"
                >
                  <span className="flex items-center gap-[var(--vs-space-2)]">
                    <span
                      className={`
                        h-2 w-2 rounded-[var(--vs-radius-full)]
                        ${
                          order.order_status ===
                          "cancelled"
                            ? "bg-[color:var(--vs-color-palette-rose-500)]"
                            : order.order_status ===
                                "delivered"
                              ? "bg-[color:var(--vs-color-palette-emerald-500)]"
                              : "bg-[color:var(--vs-color-palette-amber-500)]"
                        }
                      `}
                    />

                    {updatingOrder
                      ? "Modification..."
                      : STATUS_LABELS[
                          order.order_status
                        ] ?? order.order_status}
                  </span>

                  <ChevronDown
                    size={14}
                    className={`transition-transform ${
                      showOrderStatus
                        ? "rotate-180"
                        : ""
                    }`}
                  />
                </button>

                {showOrderStatus && (
                  <div className="absolute z-20 mt-[var(--vs-space-2)] w-full overflow-hidden rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-1)] shadow-[var(--vs-shadow-utility-lg)]">
                    {(NEXT_ORDER_STATUSES[order.order_status] ?? []).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() =>
                          void handleOrderStatus(
                            status
                          )
                        }
                        className="flex w-full items-center justify-between rounded-[var(--vs-radius-lg)] px-[var(--vs-space-3)] py-[var(--vs-space-2-5)] text-left text-xs text-[color:var(--vs-color-neutral-700)] transition hover:bg-[color:var(--vs-color-surface-subtle)]"
                      >
                        {STATUS_LABELS[status]}

                        {order.order_status ===
                          status && (
                          <Check
                            size={14}
                            className="text-[color:var(--vs-color-text-primary)]"
                          />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Paiement */}
            <section className="rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] sm:p-[var(--vs-space-5)]">
              <h2 className="text-xs font-semibold text-[color:var(--vs-color-text-primary)] sm:text-sm">
                Paiement
              </h2>

              <div className="mt-[var(--vs-space-4)]">
                <div className="flex items-center justify-between gap-[var(--vs-space-3)]">
                  <span className="text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-muted)]">
                    Méthode
                  </span>

                  <span className="text-xs font-medium text-[color:var(--vs-color-text-primary)]">
                    {order.payment_method}
                  </span>
                </div>

                <div className="mt-[var(--vs-space-3)] flex items-center justify-between gap-[var(--vs-space-3)]">
                  <span className="text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-muted)]">
                    Statut
                  </span>

                  <span
                    className={`
                      rounded-[var(--vs-radius-full)]
                      border
                      px-[var(--vs-space-2)] py-[var(--vs-space-1)]
                      text-[length:var(--vs-font-size-10)]
                      font-medium
                      ${
                        PAYMENT_STYLES[
                          order.payment_status
                        ] ??
                        "border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-subtle)] text-[color:var(--vs-color-neutral-600)]"
                      }
                    `}
                  >
                    {PAYMENT_LABELS[
                      order.payment_status
                    ] ?? order.payment_status}
                  </span>
                </div>
              </div>

            </section>
          </div>
        </div>
      </div>
    </section>
  );
};

export default OrderPage;