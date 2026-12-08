import { useState } from "react";
import {
  Check,
  CreditCard,
  Bell,
  Package,
  ShieldCheck,
  ShoppingCart,
} from "lucide-react";
import usePushNotifications from "@/hooks/usePushNotifications";
import Button from "@/components/ui/Button";
import { APP_NAME } from "@/lib/appConfig";

type NotificationPreferences = {
  orders: boolean;
  payments: boolean;
  products: boolean;
  security: boolean;
};

const DEFAULT_SETTINGS: NotificationPreferences = {
  orders: true,
  payments: true,
  products: false,
  security: true,
};

const STORAGE_KEY = `${APP_NAME.toLowerCase()}-notification-settings`;

const NotificationSettings = () => {
  const {
    supported,
    permission,
    enabled,
    loading: pushLoading,
    error: pushError,
    enable,
    disable,
  } = usePushNotifications();

  const [settings, setSettings] =
    useState<NotificationPreferences>(() => {
      const saved =
        localStorage.getItem(STORAGE_KEY);

      if (!saved) {
        return DEFAULT_SETTINGS;
      }

      try {
        const parsed = JSON.parse(saved);

        return {
          ...DEFAULT_SETTINGS,
          ...parsed,
        };
      } catch {
        return DEFAULT_SETTINGS;
      }
    });

  const [saved, setSaved] = useState(false);

  const updateSetting = (
    key: keyof NotificationPreferences,
  ) => {
    setSettings((current) => ({
      ...current,
      [key]: !current[key],
    }));

    setSaved(false);
  };

  const handleSave = () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(settings),
    );

    setSaved(true);

    window.setTimeout(() => {
      setSaved(false);
    }, 2500);
  };

  return (
    <section className="w-full! min-w-0!">
      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="mb-[var(--vs-space-5)]!">
        <div className="flex! items-center! gap-[var(--vs-space-2-5)]!">
        

          <h2 className="app-section-title text-[color:var(--vs-color-text-primary)]!">
            Notifications
          </h2>
        </div>

        <p className="mt-[var(--vs-space-1)]! max-w-xl! text-[length:var(--vs-font-size-10)]! font-medium! leading-relaxed! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-11)]!">
          Choisissez les activités pour lesquelles vous souhaitez recevoir des notifications.
        </p>
      </div>

      {/* =====================================================
          SETTINGS LIST
      ===================================================== */}

      <div className="divide-y! divide-[color:var(--vs-color-border-default)]! border-y! border-[color:var(--vs-color-border-default)]!">
        <NotificationItem
          icon={
            <ShoppingCart
              size={15}
              strokeWidth={1.8}
            />
          }
          title="Nouvelles commandes"
          description="Recevez une notification à chaque nouvelle commande."
          checked={settings.orders}
          onChange={() =>
            updateSetting("orders")
          }
        />

        <NotificationItem
          icon={
            <CreditCard
              size={15}
              strokeWidth={1.8}
            />
          }
          title="Paiements"
          description="Recevez une alerte lorsque le paiement d’une commande aboutit ou échoue."
          checked={settings.payments}
          onChange={() =>
            updateSetting("payments")
          }
        />

        <NotificationItem
          icon={
            <Package
              size={15}
              strokeWidth={1.8}
            />
          }
          title="Activité des produits"
          description="Recevez des informations sur les changements importants concernant vos produits."
          checked={settings.products}
          onChange={() =>
            updateSetting("products")
          }
        />

        <NotificationItem
          icon={
            <ShieldCheck
              size={15}
              strokeWidth={1.8}
            />
          }
          title="Alertes de sécurité"
          description="Recevez les notifications importantes concernant votre compte et sa sécurité."
          checked={settings.security}
          onChange={() =>
            updateSetting("security")
          }
        />
      </div>

      <div className="flex! min-w-0! items-center! justify-between! gap-[var(--vs-space-4)]! border-b! border-[color:var(--vs-color-border-default)]! py-[var(--vs-space-4)]!">
        <div className="flex! min-w-0! items-start! gap-[var(--vs-space-3)]!">
          <div className="flex! h-8! w-8! shrink-0! items-center! justify-center! rounded-[var(--vs-radius-xl)]! bg-[color:var(--vs-color-status-info-surface)]! text-[color:var(--vs-color-action-link-text)]!">
            <Bell size={15} strokeWidth={1.8} />
          </div>
          <div className="min-w-0!">
            <p className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-text-primary)]! sm:text-xs!">
              Notifications push du navigateur
            </p>
            <p className="mt-0.5! max-w-xl! text-[length:var(--vs-font-size-9)]! font-medium! leading-relaxed! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-10)]!">
              {permission === "denied"
                ? "Les notifications sont bloquées dans les paramètres de votre navigateur."
                : enabled
                  ? "Les notifications push sont activées pour ce navigateur."
                  : "Autorisez ce navigateur à vous envoyer des notifications push."}
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Notifications push du navigateur"
          onClick={() => void (enabled ? disable() : enable())}
          disabled={!supported || permission === "denied" || pushLoading}
          className={`
            relative! h-6! w-11! shrink-0! rounded-[var(--vs-radius-full)]! transition-colors!
            focus:outline-none! focus:ring-1! focus:ring-[color:var(--vs-color-focus-ring)]/20!
            disabled:cursor-not-allowed! disabled:opacity-50!
            ${enabled ? "bg-[color:var(--vs-color-action-primary-background)]!" : "bg-[color:var(--vs-color-neutral-300)]!"}
          `}
        >
          <span
            className={`
              absolute! top-1! h-4! w-4! rounded-[var(--vs-radius-full)]! bg-[color:var(--vs-color-surface-card)]! shadow-[var(--vs-shadow-utility-sm)]!
              transition-transform! duration-200!
              ${enabled ? "translate-x-6!" : "translate-x-1!"}
            `}
          />
        </button>
      </div>

      {pushError && (
        <p role="alert" className="mt-[var(--vs-space-2)]! text-[length:var(--vs-font-size-10)]! text-[color:var(--vs-color-danger-600)]!">
          {pushError}
        </p>
      )}

      {/* =====================================================
          FEEDBACK
      ===================================================== */}

      {saved && (
        <div className="mt-[var(--vs-space-4)]! flex! items-center! gap-[var(--vs-space-2)]! text-[color:var(--vs-color-success-600)]!">
          <Check
            size={14}
            strokeWidth={2.2}
          />

          <p className="text-[length:var(--vs-font-size-10)]! font-semibold! sm:text-[length:var(--vs-font-size-11)]!">
            Notification preferences saved.
          </p>
        </div>
      )}

      {/* =====================================================
          ACTIONS
      ===================================================== */}

      <div className="mt-[var(--vs-space-5)]! flex! justify-end!">
        <Button
          variant="primary"
          type="button"
          onClick={handleSave}
          className="w-full! sm:w-auto!"
        >
          <Check
            size={13}
            strokeWidth={2.1}
          />

          Save preferences
        </Button>
      </div>
    </section>
  );
};

interface NotificationItemProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onChange: () => void;
}

const NotificationItem = ({
  icon,
  title,
  description,
  checked,
  onChange,
}: NotificationItemProps) => {
  return (
    <div className="flex! min-w-0! items-center! justify-between! gap-[var(--vs-space-4)]! py-[var(--vs-space-4)]!">
      <div className="flex! min-w-0! flex-1! items-start! gap-[var(--vs-space-3)]!">
        {/* ICON */}

        <div
          className={`
            flex!
            h-8!
            w-8!
            shrink-0!
            items-center!
            justify-center!
            rounded-[var(--vs-radius-xl)]!
            ${
              checked
                ? "bg-[color:var(--vs-color-status-info-surface)]! text-[color:var(--vs-color-action-link-text)]!"
                : "bg-[color:var(--vs-color-surface-subtle)]! text-[color:var(--vs-color-text-secondary)]!"
            }
          `}
        >
          {icon}
        </div>

        {/* TEXT */}

        <div className="min-w-0!">
          <p className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-text-primary)]! sm:text-xs!">
            {title}
          </p>

          <p className="mt-0.5! max-w-xl! text-[length:var(--vs-font-size-9)]! font-medium! leading-relaxed! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-10)]!">
            {description}
          </p>
        </div>
      </div>

      {/* SWITCH */}

    <button
  type="button"
  role="switch"
  aria-checked={checked}
  aria-label={`Toggle ${title}`}
  onClick={onChange}
  className={`
    relative!
    h-6!
    w-11!
    shrink-0!
    rounded-[var(--vs-radius-full)]!
    transition-colors!
    duration-200!
    focus:outline-none!
    focus:ring-1!
    focus:ring-[color:var(--vs-color-focus-ring)]/20!
    ${
      checked
        ? "bg-[color:var(--vs-color-action-primary-background)]!"
        : "bg-[color:var(--vs-color-neutral-300)]!"
    }
  `}
>
  <span
    className={`
      absolute!
      left-0!
      top-1!
      h-4!
      w-4!
      rounded-[var(--vs-radius-full)]!
      bg-[color:var(--vs-color-surface-card)]!
      shadow-[var(--vs-shadow-utility-sm)]!
      transition-transform!
      duration-200!
      ${
        checked
          ? "translate-x-6!"
          : "translate-x-1!"
      }
    `}
  />
</button>
    </div>
  );
};

export default NotificationSettings;