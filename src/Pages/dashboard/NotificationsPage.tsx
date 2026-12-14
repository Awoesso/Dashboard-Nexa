import { Bell, CheckCheck, Clock3, RefreshCw, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "@/hooks/useNotifications";
import { orderDetailsPath } from "@/lib/notificationLinks";
import { getNotificationOrderId } from "@/services/notifications.service";
import Button from "@/components/ui/Button";

const formatDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date inconnue"
    : new Intl.DateTimeFormat("fr-FR", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
};

const NotificationsPage = () => {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    loading,
    error,
    refresh,
    markAsRead,
    markAllAsRead,
    removeNotification,
    removeReadNotifications,
  } = useNotifications();

  const openNotification = (id: string, metadata: Parameters<typeof getNotificationOrderId>[0]) => {
    void markAsRead(id);
    const orderId = getNotificationOrderId(metadata);
    if (orderId) {
      navigate(orderDetailsPath(orderId));
    }
  };

  return (
    <main className="mx-auto w-full max-w-5xl space-y-[var(--vs-space-5)] p-[var(--vs-space-4)] sm:p-[var(--vs-space-6)]">
      <header className="flex flex-wrap items-start justify-between gap-[var(--vs-space-4)]">
        <div>
          <h1 className="app-page-title">Notifications</h1>
          <p className="app-page-description mt-[var(--vs-space-1)]">
            {unreadCount} notification{unreadCount === 1 ? "" : "s"} non lue{unreadCount === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex flex-wrap gap-[var(--vs-space-2)]">
          <Button
            variant="secondary"
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
          >
            <RefreshCw size={15} aria-hidden="true" />
            Actualiser
          </Button>
          <Button
            variant="secondary"
            type="button"
            onClick={() => void markAllAsRead()}
            disabled={!unreadCount || loading}
          >
            <CheckCheck size={15} aria-hidden="true" />
            Tout marquer comme lu
          </Button>
          <Button
            variant="danger"
            type="button"
            onClick={() => void removeReadNotifications()}
            disabled={!notifications.some((item) => item.is_read) || loading}
          >
            <Trash2 size={15} aria-hidden="true" />
            Supprimer les lues
          </Button>
        </div>
      </header>

      {error && (
        <p className="app-body-copy rounded-[var(--vs-radius-lg)] border border-[color:var(--vs-color-status-error-border)] bg-[color:var(--vs-color-status-error-surface)] p-[var(--vs-space-3)] text-[color:var(--vs-color-status-error-text)]!" role="alert">
          {error}
        </p>
      )}

      <section className="overflow-hidden rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)]" aria-label="Liste des notifications">
        {loading && notifications.length === 0 ? (
          <p className="app-body-copy p-[var(--vs-space-6)]">Chargement des notifications…</p>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center gap-[var(--vs-space-2)] p-[var(--vs-space-10)] text-center">
            <Bell size={24} className="text-[color:var(--vs-color-text-muted)]" aria-hidden="true" />
            <p className="app-subsection-title">Aucune notification</p>
            <p className="app-section-description">Vos nouvelles notifications apparaîtront ici.</p>
          </div>
        ) : (
          <ul className="divide-y divide-[color:var(--vs-color-border-subtle)]">
            {notifications.map((notification) => (
              <li key={notification.id} className={`flex items-start gap-[var(--vs-space-3)] p-[var(--vs-space-4)] ${notification.is_read ? "" : "bg-[color:var(--vs-color-state-selected-surface)]/40"}`}>
                <button
                  type="button"
                  onClick={() => openNotification(notification.id, notification)}
                  className="min-w-0 flex-1 text-left"
                >
                  <span className="flex items-center gap-[var(--vs-space-2)]">
                    {!notification.is_read && <span className="h-2 w-2 rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-status-info-icon)]" aria-label="Non lue" />}
                    <span className="app-subsection-title truncate">{notification.title}</span>
                  </span>
                  <span className="app-body-copy mt-[var(--vs-space-1)] block">{notification.message}</span>
                  <span className="app-caption mt-[var(--vs-space-2)] inline-flex items-center gap-[var(--vs-space-1)]">
                    <Clock3 size={12} aria-hidden="true" />
                    {formatDate(notification.created_at)}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void removeNotification(notification.id)}
                  aria-label={`Supprimer la notification : ${notification.title}`}
                  className="rounded-[var(--vs-radius-md)] p-[var(--vs-space-2)] text-[color:var(--vs-color-text-muted)] hover:bg-[color:var(--vs-color-status-error-surface)] hover:text-[color:var(--vs-color-danger-600)]"
                >
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
};

export default NotificationsPage;
