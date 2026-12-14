import {
  Bell,
  Shield,
  User,
} from "lucide-react";

import type { SettingsTab } from "./Settings";

type SettingsTabsProps = {
  activeTab: SettingsTab;
  onChange: (tab: SettingsTab) => void;
};

const tabs = [
  {
    id: "general" as SettingsTab,
    label: "Général",
    icon: User,
  },
  {
    id: "notifications" as SettingsTab,
    label: "Notifications",
    icon: Bell,
  },
  {
    id: "security" as SettingsTab,
    label: "Sécurité",
    icon: Shield,
  },
];

/**
 * Survoler un onglet télécharge son contenu : le passage d'un onglet à
 * l'autre devient immédiat, sans attendre la fin du clic.
 */
const prefetchTab = (tab: SettingsTab) => {
  if (tab === "notifications") {
    void import("./NotificationSettings").catch(() => {});
  }
  if (tab === "security") {
    void import("./SecuritySettings").catch(() => {});
  }
};

const SettingsTabs = ({
  activeTab,
  onChange,
}: SettingsTabsProps) => {
  return (
    <div className="w-full! overflow-x-auto! mb-[var(--vs-space-3)] border-b! border-[color:var(--vs-color-border-default)]!">
      <nav
        className="flex! min-w-max! items-center! gap-[var(--vs-spacing-tab-gap)]!"
        aria-label="Navigation des paramètres"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              onMouseEnter={() => prefetchTab(tab.id)}
              onFocus={() => prefetchTab(tab.id)}
              className={`
                relative!
                inline-flex!
                h-[var(--vs-control-height-large)]!
                shrink-0!
                items-center!
                gap-[var(--vs-space-1-5)]!
                border-b-2!
                app-button-text
                transition-colors!
                duration-150!
                ${
                  active
                    ? "border-[color:var(--vs-color-primary-600)]! text-[color:var(--vs-color-action-link-text)]!"
                    : "border-transparent! text-[color:var(--vs-color-text-secondary)]! hover:text-[color:var(--vs-color-text-primary)]!"
                }
              `}
            >
              <Icon
                size={14}
                strokeWidth={1.8}
              />

              {tab.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default SettingsTabs;