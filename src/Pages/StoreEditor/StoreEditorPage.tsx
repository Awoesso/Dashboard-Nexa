import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Globe2,
  Monitor,
  Palette,
  ShoppingBag,
  Smartphone,
  Tablet,
} from "lucide-react";
import { useStoreCart } from "@/Context/StoreCartContext";
import { useEditorStore } from "@/Context/StoreContext";
import { STORE_COUNTRIES, findStoreCountry } from "@/data/storeCountries";
import type { DskStoreTemplateId, StorePreviewDevice } from "@/types/store";

const TEMPLATES: { id: DskStoreTemplateId; name: string; description: string; frame: string }[] = [
  { id: "fashion", name: "Mode", description: "Éditorial, luxe et lookbook", frame: "bg-[color:var(--vs-color-palette-rose-50)]" },
  { id: "tech", name: "Technologie", description: "Contraste fort et catalogue produit", frame: "bg-[color:var(--vs-color-neutral-900)]" },
  { id: "general", name: "Polyvalent", description: "Vitrine claire et polyvalente", frame: "bg-[color:var(--vs-color-palette-amber-50)]" },
];

const DEVICE_WIDTH: Record<StorePreviewDevice, string> = {
  mobile: "max-w-[390px]",
  tablet: "max-w-[768px]",
  desktop: "max-w-[1100px]",
};

type StoreEditorPageProps = {
  slug: string;
};

export const StoreEditorPage = ({ slug }: StoreEditorPageProps) => {
  const {
    store,
    settings,
    settingsPersisted,
    saving,
    error,
    message,
    setTemplate,
    setColor,
    setCountryCode,
    save,
    publish,
  } = useEditorStore();
  const [tab, setTab] = useState<"modeles" | "identite">("modeles");
  const [device, setDevice] = useState<StorePreviewDevice>("desktop");
  const country = findStoreCountry(settings.countryCode);

  return (
    <div className="min-h-screen bg-[color:var(--vs-color-neutral-100)]">
      <header className="sticky top-0 z-10 border-b border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-neutral-0)]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[var(--vs-size-content-max-width)] flex-wrap items-center justify-between gap-[var(--vs-space-3)] px-[var(--vs-space-4)] py-[var(--vs-space-3)]">
          <div className="flex min-w-0 items-center gap-[var(--vs-space-3)]">
            <Link
              to="/dashboard/store"
              className="inline-flex h-9 items-center gap-[var(--vs-space-2)] rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] px-[var(--vs-space-3)] text-xs font-semibold text-[color:var(--vs-color-neutral-800)] hover:bg-[color:var(--vs-color-surface-subtle)]"
            >
              <ArrowLeft size={14} />
              VendorShell
            </Link>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[color:var(--vs-color-text-primary)]">{store.name}</p>
              <p className="truncate text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-text-secondary)]">/editeur/{slug}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-[var(--vs-space-2)]">
            <button
              type="button"
              disabled={saving}
              onClick={() => void save()}
              className="inline-flex h-9 items-center rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] px-[var(--vs-space-3)] text-xs font-semibold text-[color:var(--vs-color-text-primary)] hover:bg-[color:var(--vs-color-surface-subtle)] disabled:opacity-50"
            >
              {saving ? "Enregistrement..." : "Enregistrer"}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void publish(store.status !== "active")}
              className="inline-flex h-9 items-center rounded-[var(--vs-radius-xl)] bg-[color:var(--vs-color-neutral-900)] px-[var(--vs-space-3)] text-xs font-semibold text-[color:var(--vs-color-neutral-0)] hover:bg-[color:var(--vs-color-neutral-800)] disabled:opacity-50"
            >
              {store.status === "active" ? "Dépublier" : "Publier la boutique"}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[var(--vs-size-content-max-width)] gap-[var(--vs-space-5)] px-[var(--vs-space-4)] py-[var(--vs-space-5)] lg:grid-cols-[360px_minmax(0,1fr)]">
        <aside className="space-y-[var(--vs-space-4)]">
          <div className="rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-2)]">
            <div className="grid grid-cols-2 gap-[var(--vs-space-1)]">
              <TabButton active={tab === "modeles"} onClick={() => setTab("modeles")} icon={Palette} label="Modèles" />
              <TabButton active={tab === "identite"} onClick={() => setTab("identite")} icon={Globe2} label="Identité" />
            </div>
          </div>

          {tab === "modeles" ? (
            <section className="rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)]">
              <h2 className="app-section-title text-[color:var(--vs-color-text-primary)]">Modèles</h2>
              <p className="mt-[var(--vs-space-1)] text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-text-secondary)]">Choisissez un modèle et visualisez immédiatement le résultat.</p>
              <div className="mt-[var(--vs-space-4)] space-y-[var(--vs-space-3)]">
                {TEMPLATES.map((template) => {
                  const selected = settings.template === template.id;
                  return (
                    <button
                      key={template.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setTemplate(template.id)}
                      className={`w-full overflow-hidden rounded-[var(--vs-radius-xl)] border text-left ${selected ? "border-[color:var(--vs-color-neutral-900)] ring-1 ring-[color:var(--vs-color-neutral-900)]" : "border-[color:var(--vs-color-border-default)] hover:border-[color:var(--vs-color-palette-slate-400)]"}`}
                    >
                      <div className={`h-16 ${template.frame}`} />
                      <div className="flex items-center justify-between gap-[var(--vs-space-2)] p-[var(--vs-space-3)]">
                        <span>
                          <span className="block text-xs font-semibold text-[color:var(--vs-color-text-primary)]">{template.name}</span>
                          <span className="mt-0.5 block text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-text-secondary)]">{template.description}</span>
                        </span>
                        {selected && <Check size={16} className="shrink-0 text-[color:var(--vs-color-text-primary)]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : (
            <section className="space-y-[var(--vs-space-4)] rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)]">
              <div>
                <h2 className="app-section-title text-[color:var(--vs-color-text-primary)]">Identité</h2>
                <p className="mt-[var(--vs-space-1)] text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-text-secondary)]">Pays, indicatif et couleurs de la vitrine.</p>
              </div>
              <label className="block text-[length:var(--vs-font-size-11)] font-medium text-[color:var(--vs-color-neutral-700)]">
                Pays et indicatif
                <select
                  value={settings.countryCode}
                  onChange={(event) => setCountryCode(event.target.value)}
                  className="mt-[var(--vs-space-1-5)] h-10 w-full rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-strong)] px-[var(--vs-space-3)] text-xs text-[color:var(--vs-color-text-primary)] outline-none focus:border-[color:var(--vs-color-neutral-900)]"
                >
                  {STORE_COUNTRIES.map((option) => (
                    <option key={option.code} value={option.code}>
                      {option.name} {option.dialCode}
                    </option>
                  ))}
                </select>
              </label>
              <p className="rounded-[var(--vs-radius-xl)] bg-[color:var(--vs-color-surface-subtle)] px-[var(--vs-space-3)] py-[var(--vs-space-2)] text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-neutral-600)]">
                Indicatif {country.dialCode} · {country.currency} · {country.timezone}
              </p>
              <div className="flex flex-wrap gap-[var(--vs-space-3)]">
                <ColorField
                  label="Principale"
                  value={settings.primaryColor}
                  onChange={(value) => setColor("primaryColor", value)}
                />
                <ColorField
                  label="Accent"
                  value={settings.accentColor}
                  onChange={(value) => setColor("accentColor", value)}
                />
              </div>
            </section>
          )}

          {(error || message) && (
            <p role={error ? "alert" : "status"} className={`text-[length:var(--vs-font-size-11)] ${error ? "text-[color:var(--vs-color-status-error-text)]" : "text-[color:var(--vs-color-palette-emerald-700)]"}`}>
              {error || message}
            </p>
          )}
          {!settingsPersisted && (
            <p className="text-[length:var(--vs-font-size-11)] leading-5 text-[color:var(--vs-color-palette-amber-800)]">
              Le thème est prévisualisé. Appliquez la migration `store_settings` pour le sauvegarder.
            </p>
          )}
        </aside>

        <section className="min-w-0 rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)]">
          <div className="flex flex-wrap items-center justify-between gap-[var(--vs-space-3)]">
            <h2 className="app-section-title text-[color:var(--vs-color-text-primary)]">Prévisualisation en direct</h2>
            <div className="inline-flex rounded-[var(--vs-radius-full)] border border-[color:var(--vs-color-border-default)] p-[var(--vs-space-1)]" role="group" aria-label="Format">
              <DeviceButton label="Mobile" active={device === "mobile"} onClick={() => setDevice("mobile")} icon={Smartphone} />
              <DeviceButton label="Tablette" active={device === "tablet"} onClick={() => setDevice("tablet")} icon={Tablet} />
              <DeviceButton label="Desktop" active={device === "desktop"} onClick={() => setDevice("desktop")} icon={Monitor} />
            </div>
          </div>
          <div className="mt-[var(--vs-space-4)] overflow-x-auto rounded-[var(--vs-radius-xl)] bg-[color:var(--vs-color-neutral-100)] p-[var(--vs-space-4)]">
            <LivePreview device={device} />
          </div>
        </section>
      </div>
    </div>
  );
};

const TabButton = ({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof Palette;
  label: string;
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`inline-flex h-9 items-center justify-center gap-[var(--vs-space-2)] rounded-[var(--vs-radius-xl)] text-xs font-semibold ${active ? "bg-[color:var(--vs-color-neutral-900)] text-[color:var(--vs-color-neutral-0)]" : "text-[color:var(--vs-color-neutral-600)] hover:bg-[color:var(--vs-color-surface-subtle)]"}`}
  >
    <Icon size={14} />
    {label}
  </button>
);

const DeviceButton = ({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof Monitor;
  label: string;
}) => (
  <button
    type="button"
    aria-pressed={active}
    aria-label={label}
    onClick={onClick}
    className={`flex h-8 w-9 items-center justify-center rounded-[var(--vs-radius-full)] ${active ? "bg-[color:var(--vs-color-neutral-900)] text-[color:var(--vs-color-neutral-0)]" : "text-[color:var(--vs-color-text-secondary)] hover:bg-[color:var(--vs-color-neutral-100)]"}`}
  >
    <Icon size={15} />
  </button>
);

const ColorField = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) => (
  <label className="flex items-center gap-[var(--vs-space-3)] rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] px-[var(--vs-space-3)] py-[var(--vs-space-2-5)]">
    <input
      type="color"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-8 w-9 cursor-pointer rounded-[var(--vs-radius-sm)] border-0 bg-transparent p-0"
    />
    <span>
      <span className="block text-[length:var(--vs-font-size-11)] font-medium text-[color:var(--vs-color-neutral-800)]">{label}</span>
      <span className="font-mono text-[length:var(--vs-font-size-10)] uppercase text-[color:var(--vs-color-text-secondary)]">{value}</span>
    </span>
  </label>
);

const LivePreview = ({ device }: { device: StorePreviewDevice }) => {
  const { store, settings, publishedProducts } = useEditorStore();
  const { items, addItem } = useStoreCart();
  const country = findStoreCountry(settings.countryCode);
  const isTech = settings.template === "tech";
  const isFashion = settings.template === "fashion";

  return (
    <div
      className={`mx-auto overflow-hidden rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] shadow-[var(--vs-shadow-utility-sm)] transition-[max-width] ${DEVICE_WIDTH[device]}`}
    >
      <div
        className={`px-[var(--vs-space-5)] py-[var(--vs-space-8)] ${isTech ? "text-[color:var(--vs-color-neutral-0)]" : ""} ${isFashion ? "bg-[color:var(--vs-color-palette-rose-50)]" : isTech ? "" : "bg-[color:var(--vs-color-palette-amber-50)]"}`}
        style={{ backgroundColor: isTech ? settings.primaryColor : undefined }}
      >
        <p className={`text-[length:var(--vs-font-size-10)] font-semibold uppercase tracking-[0.14em] ${isTech ? "text-[color:var(--vs-color-neutral-0)]/70" : "text-[color:var(--vs-color-text-secondary)]"}`}>
          {country.name} · {country.dialCode}
        </p>
        <h3 className="mt-[var(--vs-space-2)] text-xl font-semibold tracking-tight" style={{ color: isTech ? "#fff" : settings.primaryColor }}>
          {store.name}
        </h3>
        <div className="mt-[var(--vs-space-3)] h-1 w-12 rounded-[var(--vs-radius-full)]" style={{ backgroundColor: settings.accentColor }} />
        <p className={`mt-[var(--vs-space-3)] text-[length:var(--vs-font-size-11)] ${isTech ? "text-[color:var(--vs-color-neutral-0)]/70" : "text-[color:var(--vs-color-text-secondary)]"}`}>
          {store.slug} · {items.length} article{items.length === 1 ? "" : "s"} au panier
        </p>
      </div>
      <div className={`grid gap-[var(--vs-space-3)] p-[var(--vs-space-4)] ${device === "mobile" ? "grid-cols-1" : "grid-cols-2"} ${device === "desktop" ? "lg:grid-cols-3" : ""}`}>
        {publishedProducts.length ? (
          publishedProducts.map((product) => (
            <article key={product.id} className="overflow-hidden rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)]">
              <div className="flex h-24 items-center justify-center bg-[color:var(--vs-color-neutral-100)] text-[color:var(--vs-color-text-secondary)]">
                <ShoppingBag size={20} />
              </div>
              <div className="p-[var(--vs-space-3)]">
                <h4 className="truncate text-[length:var(--vs-font-size-11)] font-semibold text-[color:var(--vs-color-text-primary)]">{product.name}</h4>
                <p className="mt-[var(--vs-space-2)] text-[length:var(--vs-font-size-11)] font-semibold" style={{ color: settings.primaryColor }}>
                  {new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(product.price)} {product.currency}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    addItem({
                      productId: product.id,
                      name: product.name,
                      price: product.price,
                      currency: product.currency,
                    })
                  }
                  className="mt-[var(--vs-space-2)] text-[length:var(--vs-font-size-10)] font-semibold text-[color:var(--vs-color-neutral-700)] hover:text-[color:var(--vs-color-text-primary)]"
                >
                  Ajouter
                </button>
              </div>
            </article>
          ))
        ) : (
          <div className="col-span-full py-[var(--vs-space-10)] text-center text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-text-secondary)]">
            Aucun produit publié pour la prévisualisation.
          </div>
        )}
      </div>
    </div>
  );
};

export default StoreEditorPage;
