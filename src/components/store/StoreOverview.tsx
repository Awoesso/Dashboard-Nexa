import { Package, Store } from "lucide-react";
import { CustomizeButton } from "@/components/store/CustomizeButton";
import type { StoreRecord } from "@/types/store";

type StoreOverviewProps = {
  store: StoreRecord | null;
  productCount: number;
  publishedCount: number;
  onPublish: () => void;
};

const StoreOverview = ({
  store,
  productCount,
  publishedCount,
  onPublish,
}: StoreOverviewProps) => (
  <section id="store-section-overview" className="scroll-mt-5 space-y-[var(--vs-space-4)]">
    <div className="grid gap-[var(--vs-space-3)] sm:grid-cols-3">
      <Metric icon={Store} label="Statut" value={store ? (store.status === "active" ? "Activée" : "Désactivée") : "À configurer"} detail={store?.status === "active" ? "La boutique est activée" : "La boutique n’est pas visible en ligne"} />
      <Metric icon={Package} label="Produits" value={String(productCount)} detail={`${publishedCount} publié${publishedCount === 1 ? "" : "s"}`} />
      <Metric icon={Store} label="Adresse de la boutique" value={store?.slug ? store.slug : "À définir"} detail="Adresse utilisée pour personnaliser votre boutique" />
    </div>

    {!store && (
      <div className="rounded-[var(--vs-radius-xl)]! border! border-[color:var(--vs-color-palette-amber-200)]! bg-[color:var(--vs-color-palette-amber-50)]! px-[var(--vs-space-4)] py-[var(--vs-space-3)] text-[length:var(--vs-font-size-11)]! leading-5! text-[color:var(--vs-color-palette-amber-900)]!" role="status">
        Aucune boutique n’est encore associée à votre compte. Renseignez son nom et son adresse dans Informations pour la créer.
      </div>
    )}

    <div className="flex flex-col gap-[var(--vs-space-4)] rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)] sm:flex-row sm:items-center sm:justify-between sm:p-[var(--vs-space-5)]!">
      <div>
        <h2 className="app-section-title text-[color:var(--vs-color-text-primary)]!">Votre espace vendeur</h2>
        <p className="mt-[var(--vs-space-1)] max-w-xl text-[length:var(--vs-font-size-11)]! leading-5! text-[color:var(--vs-color-text-secondary)]!">
          Gérez votre vitrine et ses options de présentation dans l’atelier DSK connecté à votre boutique.
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-[var(--vs-space-2)]">
        <CustomizeButton storeSlug={store?.slug} />
        <button type="button" onClick={onPublish} className="inline-flex h-9 items-center gap-[var(--vs-space-2)] rounded-[var(--vs-radius-full)]! bg-[color:var(--vs-color-action-primary-background)]! px-[var(--vs-space-3)] text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-neutral-0)]! hover:bg-[color:var(--vs-color-action-primary-background-hover)]!">
          Gérer la publication
        </button>
      </div>
    </div>
  </section>
);

const Metric = ({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof Store;
  label: string;
  value: string;
  detail: string;
}) => (
  <div className="min-w-0 rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)]">
    <div className="flex items-center justify-between text-[color:var(--vs-color-text-secondary)]">
      <span className="text-[length:var(--vs-font-size-10)]! font-medium!">{label}</span>
      <Icon size={15} />
    </div>
    <p className="mt-[var(--vs-space-3)] break-words text-[length:var(--vs-font-size-20)]! font-semibold! tracking-tight! text-[color:var(--vs-color-text-primary)]!">{value}</p>
    <p className="mt-[var(--vs-space-1)] text-[length:var(--vs-font-size-10)]! text-[color:var(--vs-color-text-secondary)]!">{detail}</p>
  </div>
);

export default StoreOverview;