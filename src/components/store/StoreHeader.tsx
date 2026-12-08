import { ExternalLink, Save, Store } from "lucide-react";
import { CustomizeButton } from "@/components/store/CustomizeButton";
import type { StoreStatus } from "@/types/store";

type StoreHeaderProps = {
  name: string;
  slug?: string | null;
  status: StoreStatus | null;
  saving: boolean;
  onSave: () => void;
  onPublish: () => void;
};

const StoreHeader = ({
  name,
  slug,
  status,
  saving,
  onSave,
  onPublish,
}: StoreHeaderProps) => (
  <header className="flex flex-col gap-[var(--vs-space-4)] border-b! border-[color:var(--vs-color-border-default)]! pb-[var(--vs-space-5)] sm:flex-row sm:items-center sm:justify-between">
    <div className="flex min-w-0 items-center gap-[var(--vs-space-3)]">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--vs-radius-lg)] bg-[color:var(--vs-color-status-info-surface)] text-[color:var(--vs-color-action-link-text-hover)]">
        <Store size={19} />
      </div>
      <div className="min-w-0">
        <h1 className="app-page-title truncate! text-[color:var(--vs-color-text-primary)]!">Ma boutique</h1>
        <p className="app-page-description mt-0.5 text-[color:var(--vs-color-text-secondary)]!">{name || "Configurez votre espace vendeur"}</p>
      </div>
      {status && (
        <span className={`shrink-0 rounded-[var(--vs-radius-full)] px-[var(--vs-space-2-5)] py-[var(--vs-space-1)] text-[length:var(--vs-font-size-10)]! font-medium! ${status === "active" ? "bg-[color:var(--vs-color-palette-emerald-50)]! text-[color:var(--vs-color-palette-emerald-700)]!" : "bg-[color:var(--vs-color-neutral-100)]! text-[color:var(--vs-color-neutral-600)]!"}`}>
          {status === "active" ? "Activée" : "Désactivée"}
        </span>
      )}
    </div>
    <div className="flex flex-wrap items-center gap-[var(--vs-space-2)]">
      <CustomizeButton storeSlug={slug} />
      <button type="button" onClick={onPublish} disabled={saving} className="inline-flex h-9 items-center gap-[var(--vs-space-2)] rounded-[var(--vs-radius-full)]! bg-[color:var(--vs-color-action-primary-background)]! px-[var(--vs-space-3)] text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-neutral-0)]! hover:bg-[color:var(--vs-color-action-primary-background-hover)]! disabled:opacity-50!">
        <ExternalLink size={14} /> {status === "active" ? "Gérer la publication" : "Publier la boutique"}
      </button>
      <button type="button" onClick={onSave} disabled={saving} className="inline-flex h-9 items-center gap-[var(--vs-space-2)] rounded-[var(--vs-radius-full)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! px-[var(--vs-space-3)] text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-text-primary)]! hover:bg-[color:var(--vs-color-surface-subtle)]! disabled:opacity-50!">
        <Save size={14} /> {saving ? "Enregistrement..." : "Enregistrer"}
      </button>
    </div>
  </header>
);

export default StoreHeader;