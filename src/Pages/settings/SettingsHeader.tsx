import {
  Settings2,
} from "lucide-react";

const SettingsHeader = () => {
  return (
    <header className="w-full! min-w-0!">
      <div className="flex! min-w-0! flex-col! gap-[var(--vs-space-3)]! sm:flex-row! sm:items-center! sm:justify-between!">
        {/* =====================================================
            TITLE
        ===================================================== */}

        <div className="min-w-0!">
          <div className="flex! min-w-0! items-center! gap-[var(--vs-space-2-5)]!">
            <div className="flex! h-8! w-8! shrink-0! items-center! justify-center! text-[color:var(--vs-color-text-secondary)]!">
              <Settings2
                size={15}
                strokeWidth={1.9}
              />
            </div>

            <div className="min-w-0!">
              <h1 className="app-page-title truncate! text-[color:var(--vs-color-text-primary)]!">
                Paramètres
              </h1>
            </div>
          </div>

          <p className="app-page-description mt-[var(--vs-space-1)]! max-w-2xl! text-[color:var(--vs-color-text-secondary)]!">
            Gérez votre compte, vos notifications et vos préférences de sécurité.
          </p>
        </div>
      </div>
    </header>
  );
};

export default SettingsHeader;