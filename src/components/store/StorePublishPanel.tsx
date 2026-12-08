import { Check, Circle, Globe2 } from "lucide-react";
import type { StoreRecord } from "@/types/store";

type StorePublishPanelProps = {
  store: StoreRecord | null;
  name: string;
  slug: string;
  publishedCount: number;
  saving: boolean;
  error: string | null;
  message: string | null;
  onToggle: (publish: boolean) => void;
};

const StorePublishPanel = ({ store, name, slug, publishedCount, saving, error, message, onToggle }: StorePublishPanelProps) => {
  const checks = [
    { label: "Nom renseigné", complete: Boolean(name.trim()) },
    { label: "Adresse renseignée", complete: Boolean(slug.trim()) },
    { label: "Au moins un produit publié", complete: publishedCount > 0 },
  ];
  const active = store?.status === "active";

  return (
    <section id="store-section-publication" className="scroll-mt-5 p-[var(--vs-space-4)] sm:p-[var(--vs-space-5)]!">
      <div className="flex items-start gap-[var(--vs-space-3)]">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--vs-radius-lg)] bg-[color:var(--vs-color-status-info-surface)] text-[color:var(--vs-color-action-link-text-hover)]"><Globe2 size={17} /></div>
        <div><h2 className="app-section-title text-[color:var(--vs-color-text-primary)]!">Publication</h2><p className="app-section-description mt-[var(--vs-space-1)] text-[color:var(--vs-color-text-secondary)]!">Vous pouvez préparer votre boutique et son catalogue. La mise en ligne publique n’est pas encore disponible.</p></div>
      </div>
      <ul className="mt-[var(--vs-space-4)] space-y-[var(--vs-space-2)] border-y! border-[color:var(--vs-color-border-subtle)]! py-[var(--vs-space-4)]">
        {checks.map(({ label, complete }) => (
          <li key={label} className="flex items-center gap-[var(--vs-space-2)] text-[length:var(--vs-font-size-11)]! text-[color:var(--vs-color-neutral-700)]!">
            {complete ? <Check size={14} className="text-[color:var(--vs-color-palette-emerald-600)]" /> : <Circle size={14} className="text-[color:var(--vs-color-neutral-300)]" />}
            {label}
          </li>
        ))}
      </ul>
      {(error || message) && <p role={error ? "alert" : "status"} className={`mt-[var(--vs-space-3)] text-[length:var(--vs-font-size-11)]! ${error ? "text-[color:var(--vs-color-status-error-text)]!" : "text-[color:var(--vs-color-palette-emerald-700)]!"}`}>{error || message}</p>}
      <div className="mt-[var(--vs-space-4)] flex flex-wrap items-center justify-between gap-[var(--vs-space-3)]">
        <span className="text-[length:var(--vs-font-size-11)]! text-[color:var(--vs-color-text-secondary)]!">Statut : {active ? "Activée" : "Désactivée"}</span>
        <button
          type="button"
          disabled={saving || (!active && (!store || checks.some((check) => !check.complete)))}
          onClick={() => onToggle(!active)}
          className={`h-9 rounded-[var(--vs-radius-full)]! border! px-[var(--vs-space-3)] text-[length:var(--vs-font-size-11)]! font-semibold! disabled:cursor-not-allowed! disabled:opacity-50! ${active ? "border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! text-[color:var(--vs-color-text-primary)]! hover:bg-[color:var(--vs-color-surface-subtle)]!" : "border-[color:var(--vs-color-primary-600)]! bg-[color:var(--vs-color-action-primary-background)]! text-[color:var(--vs-color-neutral-0)]! hover:bg-[color:var(--vs-color-action-primary-background-hover)]!"}`}
        >
          {saving ? "Mise à jour..." : active ? "Désactiver la boutique" : "Activer la boutique"}
        </button>
      </div>
    </section>
  );
};

export default StorePublishPanel;