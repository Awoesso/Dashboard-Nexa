import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Package,
  Search,
  AlertCircle,
} from "lucide-react";

export interface LeaderboardOrder {
  store_order_id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  city: string;
  total_amount: number;
  currency: string;
  payment_status: string;
  order_status: string;
  created_at: string;
}

interface LeaderboardOrdersProps {
  orders?: LeaderboardOrder[];
  loading?: boolean;
  error?: string | null;
  onOrderClick?: (storeOrderId: string) => void;
}

type StatusFilter =
  | "all"
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "returned";

const STATUS_LABELS: Record<string, string> = {
  pending: "En attente",
  confirmed: "Confirmée",
  processing: "En préparation",
  shipped: "Expédiée",
  delivered: "Livrée",
  cancelled: "Annulée",
  returned: "Retour reçu",
};

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-[color:var(--vs-color-palette-amber-50)] text-[color:var(--vs-color-palette-amber-700)]",
  confirmed: "bg-[color:var(--vs-color-status-info-surface)] text-[color:var(--vs-color-action-link-text-hover)]",
  processing: "bg-[color:var(--vs-color-palette-violet-50)] text-[color:var(--vs-color-palette-violet-700)]",
  shipped: "bg-[color:var(--vs-color-palette-indigo-50)] text-[color:var(--vs-color-palette-indigo-700)]",
  delivered: "bg-[color:var(--vs-color-palette-emerald-50)] text-[color:var(--vs-color-palette-emerald-700)]",
  cancelled: "bg-[color:var(--vs-color-palette-rose-50)] text-[color:var(--vs-color-palette-rose-700)]",
  returned: "bg-[color:var(--vs-color-palette-violet-50)] text-[color:var(--vs-color-palette-violet-700)]",
};

const ITEMS_PER_PAGE = 6;

const formatAmount = (amount: number, currency: string) => {
  return `${new Intl.NumberFormat("fr-FR").format(amount)} ${currency}`;
};

const formatDate = (date: string) => {
  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "Date inconnue";
  }

  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(value);
};

const LeaderboardOrders: React.FC<LeaderboardOrdersProps> = ({
  orders = [],
  loading = false,
  error = null,
  onOrderClick,
}) => {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Filtrage des commandes
  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesSearch =
        !query ||
        order.order_number.toLowerCase().includes(query) ||
        order.customer_name.toLowerCase().includes(query) ||
        order.customer_phone.toLowerCase().includes(query);

      const matchesStatus =
        status === "all" || order.order_status === status;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, status]);

  // Recalcul des pages
  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / ITEMS_PER_PAGE));

  // Réinitialisation de la page si recherche ou filtre
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setCurrentPage(1);
  };

  const handleStatusChange = (newStatus: StatusFilter) => {
    setStatus(newStatus);
    setFilterOpen(false);
    setCurrentPage(1);
  };

  // Découpage pour la pagination
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredOrders.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredOrders, currentPage]);

  return (
    <section className="mt-[var(--vs-space-4)] min-w-0 rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)]">
      {/* Header */}
      <div className="border-b border-[color:var(--vs-color-border-subtle)] p-[var(--vs-space-3)] sm:p-[var(--vs-space-4)]">
        <div className="flex flex-col gap-[var(--vs-space-3)] sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="mt-[var(--vs-space-1)] text-xs font-semibold text-[color:var(--vs-color-neutral-700)]!">
              Consultez et gérez les commandes de votre boutique.
            </p>
          </div>

          <span className="shrink-0 text-xs text-[color:var(--vs-color-text-muted)]">
            {filteredOrders.length} commande{filteredOrders.length > 1 ? "s" : ""}
          </span>
        </div>

        {/* Search + filter */}
        <div className="mt-[var(--vs-space-4)] flex flex-col gap-[var(--vs-space-2)] sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[color:var(--vs-color-text-muted)]"
            />

            <input
              type="text"
              value={search}
              onChange={handleSearchChange}
              placeholder="Rechercher une commande ou un client..."
              className="
                h-9
                w-full
                rounded-[var(--vs-radius-full)]
                border border-[color:var(--vs-color-border-default)]
                bg-[color:var(--vs-color-surface-subtle)]
                pl-9 pr-[var(--vs-space-3)]
                text-xs
                text-[color:var(--vs-color-text-primary)]
                outline-none
                transition
                placeholder:text-[color:var(--vs-color-text-muted)]
                focus:border-[color:var(--vs-color-border-strong)]
                focus:bg-[color:var(--vs-color-surface-card)]
              "
            />
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setFilterOpen((value) => !value)}
              className="
                flex
                h-9
                w-full
                items-center
                justify-between
                gap-[var(--vs-space-2)]
                rounded-[var(--vs-radius-lg)]
                border border-[color:var(--vs-color-border-default)]
                bg-[color:var(--vs-color-surface-card)]
                px-[var(--vs-space-3)]
                text-xs
                font-medium
                text-[color:var(--vs-color-neutral-700)]
                transition
                hover:bg-[color:var(--vs-color-surface-subtle)]
                sm:w-auto
              "
            >
              <span>
                {status === "all"
                  ? "Tous les statuts"
                  : STATUS_LABELS[status]}
              </span>

              <ChevronDown
                size={14}
                className={`transition-transform ${
                  filterOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {filterOpen && (
              <div
                className="
                  absolute
                  right-0
                  top-11
                  z-20
                  min-w-42.5
                  rounded-[var(--vs-radius-xl)]
                  border border-[color:var(--vs-color-border-default)]
                  bg-[color:var(--vs-color-surface-card)]
                  p-[var(--vs-space-1)]
                  shadow-[var(--vs-shadow-utility-lg)]
                "
              >
                <button
                  type="button"
                  onClick={() => handleStatusChange("all")}
                  className="w-full rounded-[var(--vs-radius-lg)] px-[var(--vs-space-3)] py-[var(--vs-space-2)] text-left text-xs hover:bg-[color:var(--vs-color-surface-subtle)]"
                >
                  Tous les statuts
                </button>

                {Object.entries(STATUS_LABELS).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => handleStatusChange(value as StatusFilter)}
                    className="w-full rounded-[var(--vs-radius-lg)] px-[var(--vs-space-3)] py-[var(--vs-space-2)] text-left text-xs hover:bg-[color:var(--vs-color-surface-subtle)]"
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="min-w-0">
        {loading ? (
          <div
            className="space-y-[var(--vs-space-2)] p-[var(--vs-space-3)] sm:p-[var(--vs-space-4)]"
            role="status"
            aria-label="Chargement des commandes"
          >
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div
                key={item}
                className="h-17 motion-safe:animate-pulse rounded-[var(--vs-radius-xl)] bg-[color:var(--vs-color-surface-subtle)]"
              />
            ))}
          </div>
        ) : error ? (
          <div className="flex min-h-55 flex-col items-center justify-center px-[var(--vs-space-4)] text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-palette-rose-50)]">
              <AlertCircle size={18} className="text-[color:var(--vs-color-palette-rose-500)]" />
            </div>
            <p className="mt-[var(--vs-space-3)] text-sm font-semibold text-[color:var(--vs-color-text-primary)]">
              Erreur de chargement
            </p>
            <p className="mt-[var(--vs-space-1)] max-w-sm text-xs text-[color:var(--vs-color-text-secondary)]">{error}</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="flex min-h-55 flex-col items-center justify-center px-[var(--vs-space-4)] text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-surface-subtle)]">
              <Package size={18} className="text-[color:var(--vs-color-text-muted)]" />
            </div>

            <p className="mt-[var(--vs-space-3)] text-sm font-semibold text-[color:var(--vs-color-text-primary)]">
              Aucune commande
            </p>

            <p className="mt-[var(--vs-space-1)] max-w-sm text-xs text-[color:var(--vs-color-text-secondary)]">
              {search
                ? "Aucune commande ne correspond à votre recherche."
                : "Les nouvelles commandes apparaîtront ici."}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop header */}
            <div
              className="
                hidden
                grid-cols-[1.2fr_1.5fr_1fr_1fr_32px]
                gap-[var(--vs-space-4)]
                border-b border-[color:var(--vs-color-border-subtle)]
                px-[var(--vs-space-4)] py-[var(--vs-space-2-5)]
                text-[length:var(--vs-font-size-10)]
                font-semibold
                uppercase
                tracking-wide
                text-[color:var(--vs-color-neutral-800)]
                md:grid
              "
            >
              <span>Commande</span>
              <span>Client</span>
              <span>Montant</span>
              <span>Statut</span>
              <span />
            </div>

            <div className="divide-y divide-[color:var(--vs-color-border-subtle)]">
              {paginatedOrders.map((order) => (
                <button
                  key={order.store_order_id}
                  type="button"
                  onClick={() => onOrderClick?.(order.store_order_id)}
                  className="
                    group
                    w-full
                    text-left
                    transition
                    hover:bg-[color:var(--vs-color-surface-subtle)]
                    focus:outline-none
                    focus:bg-[color:var(--vs-color-surface-subtle)]
                  "
                >
                  <div
                    className="
                      grid
                      grid-cols-1
                      gap-[var(--vs-space-3)]
                      px-[var(--vs-space-3)] py-[var(--vs-space-3-5)]
                      sm:px-[var(--vs-space-4)]
                      md:grid-cols-[1.2fr_1.5fr_1fr_1fr_32px]
                      md:items-center
                      md:gap-[var(--vs-space-4)]
                    "
                  >
                    {/* Order */}
                    <div className="min-w-0">
                      <div className="flex items-center gap-[var(--vs-space-2)]">
                        <span className="truncate text-xs font-semibold text-[color:var(--vs-color-text-primary)]">
                          #{order.order_number}
                        </span>

                        <span className="flex items-center gap-[var(--vs-space-1)] text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-muted)] md:hidden">
                          <Clock3 size={11} />
                          {formatDate(order.created_at)}
                        </span>
                      </div>

                      <p className="mt-[var(--vs-space-1)] text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-muted)] md:text-xs">
                        {formatDate(order.created_at)}
                      </p>
                    </div>

                    {/* Customer */}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-[color:var(--vs-color-text-primary)]">
                        {order.customer_name}
                      </p>

                      <p className="mt-[var(--vs-space-1)] truncate text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-muted)]">
                        {order.customer_phone} · {order.city}
                      </p>
                    </div>

                    {/* Amount */}
                    <div>
                      <p className="text-xs font-semibold text-[color:var(--vs-color-text-primary)]">
                        {formatAmount(
                          order.total_amount,
                          order.currency
                        )}
                      </p>

                      <p className="mt-[var(--vs-space-1)] text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-muted)]">
                        Paiement :{" "}
                        {order.payment_status === "paid"
                          ? "Payé"
                          : "En attente"}
                      </p>
                    </div>

                    {/* Status */}
                    <div>
                      <span
                        className={`
                          inline-flex
                          rounded-[var(--vs-radius-full)]
                          px-[var(--vs-space-2)] py-[var(--vs-space-1)]
                          text-[length:var(--vs-font-size-10)]
                          font-medium
                          ${
                            STATUS_STYLES[order.order_status] ??
                            "bg-[color:var(--vs-color-surface-subtle)] text-[color:var(--vs-color-neutral-600)]"
                          }
                        `}
                      >
                        {STATUS_LABELS[order.order_status] ??
                          order.order_status}
                      </span>
                    </div>

                    {/* Arrow */}
                    <div className="hidden justify-end md:flex">
                      <ChevronRight
                        size={16}
                        className="
                          text-[color:var(--vs-color-neutral-300)]
                          transition-transform
                          group-hover:translate-x-0.5
                          group-hover:text-[color:var(--vs-color-text-secondary)]
                        "
                      />
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex flex-col gap-[var(--vs-space-3)] border-t border-[color:var(--vs-color-border-subtle)] p-[var(--vs-space-3)] sm:flex-row sm:items-center sm:justify-between sm:p-[var(--vs-space-4)]">
                <span className="text-xs text-[color:var(--vs-color-text-secondary)]">
                  Page <span className="font-medium text-[color:var(--vs-color-text-primary)]">{currentPage}</span> sur{" "}
                  <span className="font-medium text-[color:var(--vs-color-text-primary)]">{totalPages}</span>
                </span>

                <div className="flex items-center gap-[var(--vs-space-1)] sm:gap-[var(--vs-space-2)]">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                    className="
                      flex h-8 w-8 items-center justify-center rounded-[var(--vs-radius-lg)] border border-[color:var(--vs-color-border-default)] text-[color:var(--vs-color-neutral-600)] transition hover:bg-[color:var(--vs-color-surface-subtle)] disabled:opacity-40 disabled:hover:bg-transparent
                    "
                  >
                    <ChevronLeft size={16} />
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      className={`
                        h-8 min-w-8 rounded-[var(--vs-radius-lg)] px-[var(--vs-space-2-5)] text-xs font-medium transition
                        ${
                          currentPage === page
                            ? "bg-[color:var(--vs-color-neutral-900)] text-[color:var(--vs-color-neutral-0)]"
                            : "border border-[color:var(--vs-color-border-default)] text-[color:var(--vs-color-neutral-600)] hover:bg-[color:var(--vs-color-surface-subtle)]"
                        }
                      `}
                    >
                      {page}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                    className="
                      flex h-8 w-8 items-center justify-center rounded-[var(--vs-radius-lg)] border border-[color:var(--vs-color-border-default)] text-[color:var(--vs-color-neutral-600)] transition hover:bg-[color:var(--vs-color-surface-subtle)] disabled:opacity-40 disabled:hover:bg-transparent
                    "
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};

export default LeaderboardOrders;