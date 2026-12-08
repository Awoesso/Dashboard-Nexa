import {
  Bell,
  ChevronRight,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import useNotifications from "@/hooks/useNotifications";
import {
  getNotificationOrderId,
  type Notification,
} from "@/services/notifications.service";

const formatNotificationDate = (
  dateString: string
): string => {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const now = Date.now();
  const diff = Math.max(0, now - date.getTime());

  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return "À l'instant";
  if (minutes < 60) return `Il y a ${minutes} min`;
  if (hours < 24) return `Il y a ${hours} h`;
  if (days === 1) return "Hier";
  if (days < 7) return `Il y a ${days} j`;

  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
  });
};

type NotificationItemProps = {
  notification: Notification;
  onClick: (notification: Notification) => void;
  onDelete: (notificationId: string) => void;
};

const NotificationItem = ({
  notification,
  onClick,
  onDelete,
}: NotificationItemProps) => {
  // Déterminer les initiales si pas d'image
  const initials = notification.title
    ? notification.title.substring(0, 2).toUpperCase()
    : "NT";

  return (
    <div
      className={`
        group relative flex items-start gap-[var(--vs-space-3)] border-b border-[color:var(--vs-color-border-subtle)]/70 px-[var(--vs-space-4)] py-[var(--vs-space-3-5)]
        transition-colors hover:bg-[color:var(--vs-color-surface-subtle)]/80
        ${!notification.is_read ? "bg-[color:var(--vs-color-state-selected-surface)]/20" : "bg-[color:var(--vs-color-surface-card)]"}
      `}
    >
      {/* AVATAR / ICON WITH STATUS BADGE */}
      <div className="relative shrink-0">
        <div className="flex h-9 w-9 items-center justify-center rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-neutral-100)] text-xs font-semibold text-[color:var(--vs-color-neutral-700)]">
          {initials}
        </div>

        {/* Status dot badge on avatar */}
        <span
          className={`
            absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-[var(--vs-radius-full)] border-2 border-[color:var(--vs-color-neutral-0)]
            ${!notification.is_read ? "bg-[color:var(--vs-color-palette-emerald-500)]" : "bg-[color:var(--vs-color-primary-500)]"}
          `}
        />
      </div>

      {/* CONTENT */}
      <button
        type="button"
        onClick={() => onClick(notification)}
        className="min-w-0 flex-1 text-left outline-none"
      >
        <div className="flex items-baseline justify-between gap-[var(--vs-space-2)]">
          <p className="truncate text-xs font-semibold text-[color:var(--vs-color-text-primary)]!">
            {notification.title}
          </p>
          <span className="shrink-0 text-[length:var(--vs-font-size-10)]! font-normal text-[color:var(--vs-color-text-muted)]!">
            {formatNotificationDate(notification.created_at)}
          </span>
        </div>

        <p className="mt-0.5 line-clamp-2 text-[length:var(--vs-font-size-11)]! leading-relaxed text-[color:var(--vs-color-text-secondary)]">
          {notification.message}
        </p>
      </button>

      {/* UNREAD BLUE DOT OR DELETE BUTTON */}
      <div className="flex shrink-0 items-center justify-center self-center pl-[var(--vs-space-1)]">
        {!notification.is_read ? (
          <span className="h-2 w-2 rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-action-primary-background)] group-hover:hidden" />
        ) : null}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(notification.id);
          }}
          className={`
            rounded-[var(--vs-radius-md)] p-[var(--vs-space-1)] text-[color:var(--vs-color-text-secondary)] transition-all hover:bg-[color:var(--vs-color-palette-gray-200)]/60 hover:text-[color:var(--vs-color-neutral-600)]
            ${!notification.is_read ? "hidden group-hover:block" : "opacity-0 group-hover:opacity-100"}
          `}
          aria-label="Supprimer la notification"
        >
          <X size={13} />
        </button>
      </div>
    </div>
  );
};

const NotificationCenter = () => {
  const navigate = useNavigate();

  const {
    notifications,
    unreadCount,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    removeNotification,
  } = useNotifications();

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | "unread">("all");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        !containerRef.current?.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleNotificationClick = async (notification: Notification) => {
    if (!notification.is_read) {
      await markAsRead(notification.id);
    }

    setIsOpen(false);

    const orderId = getNotificationOrderId(notification);

    if (notification.type === "order" && orderId) {
      navigate(`/dashboard/leaderboard/orders/${orderId}`);
    }
  };

  // Filtrage selon l'onglet
  const displayedNotifications =
    activeTab === "unread"
      ? notifications.filter((n) => !n.is_read)
      : notifications;

  return (
    <div ref={containerRef} className="relative shrink-0">
      {/* BELL BUTTON */}
      <button
        type="button"
        onClick={() => setIsOpen((val) => !val)}
        className="
          relative flex h-9 w-9 items-center justify-center rounded-[var(--vs-radius-full)]
          bg-[color:var(--vs-color-surface-subtle)] text-[color:var(--vs-color-neutral-700)] transition hover:bg-[color:var(--vs-color-neutral-100)] hover:text-[color:var(--vs-color-text-primary)]
          focus:outline-none
        "
        aria-label="Ouvrir les notifications"
        aria-expanded={isOpen}
      >
        <Bell size={17} />

        {unreadCount > 0 && (
          <span
            className="
              absolute right-1 top-1 flex h-2 w-2 items-center justify-center
              rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-action-primary-background)] ring-2 ring-[color:var(--vs-color-neutral-0)]
            "
          />
        )}
      </button>

      {/* PANEL */}
      {isOpen && (
        <div
          className="
            absolute right-0 top-12 z-50 w-[min(380px,calc(100vw-24px))]
            overflow-hidden rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-subtle)] bg-[color:var(--vs-color-surface-card)]
            shadow-[var(--vs-shadow-utility-2xl)] shadow-[color:var(--vs-color-palette-gray-900)]/10
          "
        >
          {/* TOP HEADER */}
          <div className="flex items-center justify-between px-[var(--vs-space-5)] pt-[var(--vs-space-4)] pb-[var(--vs-space-2)]">
            <h3 className="text-base font-semibold text-[color:var(--vs-color-text-primary)]">
              Notifications
            </h3>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllAsRead()}
                className="text-xs font-medium text-[color:var(--vs-color-action-link-text)] transition hover:text-[color:var(--vs-color-action-link-text-hover)]"
              >
                Tout marquer comme lu
              </button>
            )}
          </div>

          {/* TABS & FILTER BAR */}
          <div className="flex items-center justify-between border-b border-[color:var(--vs-color-border-subtle)] px-[var(--vs-space-5)]">
            <div className="flex gap-[var(--vs-space-6)]">
              <button
                type="button"
                onClick={() => setActiveTab("all")}
                className={`
                  relative pb-[var(--vs-space-2-5)] text-xs! font-semibold transition-colors
                  ${
                    activeTab === "all"
                      ? "text-[color:var(--vs-color-neutral-800)]"
                      : "text-[color:var(--vs-color-text-muted)] hover:text-[color:var(--vs-color-neutral-600)]"
                  }
                `}
              >
                Toutes les notifications
                {activeTab === "all" && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-neutral-800)]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("unread")}
                className={`
                  relative pb-[var(--vs-space-2-5)] text-xs! font-semibold transition-colors
                  ${
                    activeTab === "unread"
                      ? "text-[color:var(--vs-color-neutral-800)]"
                      : "text-[color:var(--vs-color-text-muted)] hover:text-[color:var(--vs-color-neutral-600)]"
                  }
                `}
              >
                Non lues ({unreadCount})
                {activeTab === "unread" && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-neutral-800)]" />
                )}
              </button>
            </div>

            <button
              type="button"
              className="mb-[var(--vs-space-2)] text-[color:var(--vs-color-text-muted)] transition hover:text-[color:var(--vs-color-neutral-600)]"
              aria-label="Filtrer"
            >
              <SlidersHorizontal size={14} />
            </button>
          </div>

          {/* ERROR ALERT */}
          {error && (
            <div className="bg-[color:var(--vs-color-status-error-surface)] px-[var(--vs-space-5)] py-[var(--vs-space-2-5)]">
              <p className="text-[length:var(--vs-font-size-10)]! font-medium text-[color:var(--vs-color-danger-600)]">{error}</p>
            </div>
          )}

          {/* NOTIFICATIONS LIST */}
          <div className="max-h-[380px] overflow-y-auto">
            {loading ? (
              <div className="space-y-[var(--vs-space-4)] p-[var(--vs-space-5)]">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="flex items-center gap-[var(--vs-space-3)]">
                    <div className="skeleton h-9 w-9 rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-neutral-200)] shrink-0" />
                    <div className="flex-1 space-y-[var(--vs-space-2)]">
                      <div className="skeleton h-3 w-28 rounded-[var(--vs-radius-sm)] bg-[color:var(--vs-color-neutral-200)]" />
                      <div className="skeleton h-2.5 w-full rounded-[var(--vs-radius-sm)] bg-[color:var(--vs-color-neutral-200)]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : displayedNotifications.length === 0 ? (
              <div className="flex min-h-[180px] items-center justify-center px-[var(--vs-space-6)] text-center">
                <div>
                  <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-neutral-100)] text-[color:var(--vs-color-text-muted)]">
                    <Bell size={18} />
                  </div>
                  <p className="mt-[var(--vs-space-2-5)] text-xs! font-semibold text-[color:var(--vs-color-neutral-700)]!">
                    Aucune notification
                  </p>
                  <p className="mt-0.5 text-[length:var(--vs-font-size-10)]! text-[color:var(--vs-color-text-muted)]!">
                    Vous êtes à jour !
                  </p>
                </div>
              </div>
            ) : (
              displayedNotifications.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  onClick={handleNotificationClick}
                  onDelete={(id) => void removeNotification(id)}
                />
              ))
            )}
          </div>

          {/* FOOTER */}
          {!loading && notifications.length > 0 && (
            <div className="border-t border-[color:var(--vs-color-border-subtle)] p-[var(--vs-space-2)] text-center">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  navigate("/dashboard/notifications");
                }}
                className="
                  flex w-full items-center justify-center gap-[var(--vs-space-1-5)] rounded-[var(--vs-radius-lg)] py-[var(--vs-space-2)]
                  text-xs! font-semibold text-[color:var(--vs-color-neutral-600)] transition hover:bg-[color:var(--vs-color-surface-subtle)] hover:text-[color:var(--vs-color-text-primary)]
                "
              >
                Voir toutes les notifications
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationCenter;