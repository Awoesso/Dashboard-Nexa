import { Bell, CheckCheck, Clock3, RefreshCw, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "@/hooks/useNotifications";
import { getNotificationOrderId } from "@/services/notifications.service";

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
      navigate(`/dashboard/orders/${orderId}`);
    }
  };

  return (
    <main className="mx-auto w-full max-w-5xl space-y-5 p-4 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Notifications</h1>
          <p className="mt-1 text-sm text-gray-600">
            {unreadCount} notification{unreadCount === 1 ? "" : "s"} non lue{unreadCount === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Actualiser
          </button>
          <button
            type="button"
            onClick={() => void markAllAsRead()}
            disabled={!unreadCount || loading}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            <CheckCheck size={15} aria-hidden="true" />
            Tout marquer comme lu
          </button>
          <button
            type="button"
            onClick={() => void removeReadNotifications()}
            disabled={!notifications.some((item) => item.is_read) || loading}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            <Trash2 size={15} aria-hidden="true" />
            Supprimer les lues
          </button>
        </div>
      </header>

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white" aria-label="Liste des notifications">
        {loading && notifications.length === 0 ? (
          <p className="p-6 text-sm text-gray-500">Chargement des notifications…</p>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-10 text-center">
            <Bell size={24} className="text-gray-400" aria-hidden="true" />
            <p className="font-medium text-gray-800">Aucune notification</p>
            <p className="text-sm text-gray-500">Vos nouvelles notifications apparaîtront ici.</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {notifications.map((notification) => (
              <li key={notification.id} className={`flex items-start gap-3 p-4 ${notification.is_read ? "" : "bg-blue-50/40"}`}>
                <button
                  type="button"
                  onClick={() => openNotification(notification.id, notification)}
                  className="min-w-0 flex-1 text-left"
                >
                  <span className="flex items-center gap-2">
                    {!notification.is_read && <span className="h-2 w-2 rounded-full bg-blue-600" aria-label="Non lue" />}
                    <span className="truncate text-sm font-semibold text-gray-900">{notification.title}</span>
                  </span>
                  <span className="mt-1 block text-sm leading-5 text-gray-600">{notification.message}</span>
                  <span className="mt-2 inline-flex items-center gap-1 text-xs text-gray-500">
                    <Clock3 size={12} aria-hidden="true" />
                    {formatDate(notification.created_at)}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void removeNotification(notification.id)}
                  aria-label={`Supprimer la notification : ${notification.title}`}
                  className="rounded-md p-2 text-gray-400 hover:bg-red-50 hover:text-red-600"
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
