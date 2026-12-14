import { lazy, Suspense, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import GeneralSettings from "./GeneralSettings";

import SettingsTabs from "./SettingsTabs";

/*
 * Seul l'onglet Général est dans le lot initial. Notifications et Sécurité
 * représentent l'essentiel du poids de la page : les charger au clic sur
 * l'onglet évite de télécharger le tout avant d'afficher quoi que ce soit.
 */
const NotificationSettings = lazy(() => import("./NotificationSettings"));
const SecuritySettings = lazy(() => import("./SecuritySettings"));

const TabFallback = () => (
  <div
    className="animate-pulse! space-y-[var(--vs-space-3)]! p-[var(--vs-space-5)]!"
    role="status"
    aria-busy="true"
  >
    <span className="sr-only">Chargement de l’onglet…</span>
    <div className="h-5! w-40! rounded-[var(--vs-radius-md)]! bg-[color:var(--vs-color-surface-subtle)]!" />
    <div className="h-10! w-full! rounded-[var(--vs-radius-lg)]! bg-[color:var(--vs-color-surface-subtle)]!" />
    <div className="h-10! w-full! rounded-[var(--vs-radius-lg)]! bg-[color:var(--vs-color-surface-subtle)]!" />
  </div>
);
import SettingsHeader from "./SettingsHeader";

export type SettingsTab =
  | "general"
  | "notifications"
  | "security";

const Settings = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isLegacyStoreTab = searchParams.get("tab") === "store";
  const [activeTab, setActiveTab] =
    useState<SettingsTab>("general");

  useEffect(() => {
    if (isLegacyStoreTab) {
      navigate("/dashboard/store", { replace: true });
    }
  }, [isLegacyStoreTab, navigate]);

  const renderContent = () => {
    switch (activeTab) {
      case "general":
        return <GeneralSettings />;

      case "notifications":
        return (
          <Suspense fallback={<TabFallback />}>
            <NotificationSettings />
          </Suspense>
        );

      case "security":
        return (
          <Suspense fallback={<TabFallback />}>
            <SecuritySettings />
          </Suspense>
        );

      default:
        return <GeneralSettings />;
    }
  };

  return (
    <div className="min-h-screen! bg-[color:var(--vs-color-surface-canvas)] px-[var(--vs-spacing-page-inline)]! py-[var(--vs-spacing-page-block)]!">
      <div className="mx-auto! w-full! max-w-[var(--vs-size-settings-content-max-width)]!">
        <SettingsHeader />

        <div className="mt-[var(--vs-space-5)]! rounded-[var(--vs-radius-2xl)]! shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <SettingsTabs
            activeTab={activeTab}
            onChange={setActiveTab}
          />

          <main className="min-w-0!">
            {renderContent()}
          </main>
        </div>
      </div>
    </div>
  );
};

export default Settings;