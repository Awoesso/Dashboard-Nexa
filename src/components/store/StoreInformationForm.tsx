import { Save } from "lucide-react";
import type { StoreFieldErrors, StoreFormValues } from "@/types/store";
import { APP_NAME } from "@/lib/appConfig";

type StoreInformationFormProps = {
  values: StoreFormValues;
  errors: StoreFieldErrors;
  saving: boolean;
  message: string | null;
  onChange: <Key extends keyof StoreFormValues>(key: Key, value: StoreFormValues[Key]) => void;
  onSave: () => void;
};

const StoreInformationForm = ({ values, errors, saving, message, onChange, onSave }: StoreInformationFormProps) => (
  <section id="store-section-information" className="scroll-mt-5 rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)] sm:p-[var(--vs-space-5)]!">
    <div className="mb-[var(--vs-space-5)]">
      <h2 className="app-section-title text-[color:var(--vs-color-text-primary)]!">Informations de la boutique</h2>
      <p className="mt-[var(--vs-space-1)] text-[length:var(--vs-font-size-11)]! text-[color:var(--vs-color-text-secondary)]!">Ces informations seront utilisées pour présenter votre boutique.</p>
    </div>
    <div className="grid gap-[var(--vs-space-4)] sm:grid-cols-2">
      <Field label="Nom de la boutique" error={errors.name}>
        <input value={values.name} maxLength={80} onChange={(event) => onChange("name", event.target.value)} className={inputClass(Boolean(errors.name))} />
      </Field>
      <Field label="Adresse (slug)" error={errors.slug}>
        <div className={`flex overflow-hidden rounded-[var(--vs-radius-lg)]! border! ${errors.slug ? "border-[color:var(--vs-color-palette-red-400)]!" : "border-[color:var(--vs-color-border-strong)]!"}`}>
          <span className="flex shrink-0 items-center border-r! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-subtle)]! px-[var(--vs-space-2-5)] text-[length:var(--vs-font-size-10)]! text-[color:var(--vs-color-text-secondary)]!">{APP_NAME.toLowerCase()}.store/</span>
          <input value={values.slug} maxLength={60} onChange={(event) => onChange("slug", event.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""))} className="min-w-0 flex-1 px-[var(--vs-space-3)] py-[var(--vs-space-2)] text-[length:var(--vs-font-size-11)]! text-[color:var(--vs-color-text-primary)]! outline-none!" />
        </div>
      </Field>
      <Field label="Pays" error={errors.country}>
        <select value={values.country} onChange={(event) => onChange("country", event.target.value)} className={inputClass(Boolean(errors.country))}>
          <option value="Togo">Togo</option><option value="Benin">Bénin</option><option value="Ghana">Ghana</option><option value="Nigeria">Nigeria</option><option value="Ivory Coast">Côte d’Ivoire</option>
        </select>
      </Field>
      <Field label="Devise">
        <select value={values.currency} onChange={(event) => onChange("currency", event.target.value)} className={inputClass(false)}>
          <option value="XOF">XOF — CFA</option><option value="GHS">GHS — Cedi</option><option value="NGN">NGN — Naira</option><option value="USD">USD — Dollar</option><option value="EUR">EUR — Euro</option>
        </select>
      </Field>
      <Field label="Langue">
        <select value={values.language} onChange={(event) => onChange("language", event.target.value)} className={inputClass(false)}>
          <option value="French">Français</option><option value="English">Anglais</option>
        </select>
      </Field>
      <Field label="Fuseau horaire">
        <select value={values.timezone} onChange={(event) => onChange("timezone", event.target.value)} className={inputClass(false)}>
          <option value="Africa/Lome">Africa/Lomé</option><option value="Europe/Paris">Europe/Paris</option><option value="America/New_York">America/New York</option>
        </select>
      </Field>
    </div>
    <p className="mt-[var(--vs-space-4)] rounded-[var(--vs-radius-lg)]! bg-[color:var(--vs-color-surface-subtle)]! px-[var(--vs-space-3)] py-[var(--vs-space-2)] text-[length:var(--vs-font-size-11)]! leading-5! text-[color:var(--vs-color-neutral-600)]!">
      La description de la boutique n’est pas encore disponible.
    </p>
    <div className="mt-[var(--vs-space-4)] flex min-h-9 items-center justify-between gap-[var(--vs-space-3)]">
      <p className="text-[length:var(--vs-font-size-11)]! text-[color:var(--vs-color-palette-emerald-700)]!" role="status">{message}</p>
      <button type="button" onClick={onSave} disabled={saving} className="inline-flex h-9 shrink-0 items-center gap-[var(--vs-space-2)] rounded-[var(--vs-radius-full)]! bg-[color:var(--vs-color-action-primary-background)]! px-[var(--vs-space-3)] text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-neutral-0)]! hover:bg-[color:var(--vs-color-action-primary-background-hover)]! disabled:opacity-50!">
        <Save size={14} /> {saving ? "Enregistrement..." : "Enregistrer"}
      </button>
    </div>
  </section>
);

const Field = ({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) => (
  <label className="block min-w-0 text-[length:var(--vs-font-size-11)]! font-medium! text-[color:var(--vs-color-neutral-700)]!">
    <span>{label}</span>
    <div className="mt-[var(--vs-space-1-5)]">{children}</div>
    {error && <span className="mt-[var(--vs-space-1)] block text-[length:var(--vs-font-size-10)]! font-normal! text-[color:var(--vs-color-danger-600)]!">{error}</span>}
  </label>
);

const inputClass = (invalid: boolean) => `h-9 w-full rounded-[var(--vs-radius-lg)]! border! px-[var(--vs-space-3)] text-[length:var(--vs-font-size-11)]! text-[color:var(--vs-color-text-primary)]! outline-none! focus:border-[color:var(--vs-color-primary-500)]! ${invalid ? "border-[color:var(--vs-color-palette-red-400)]!" : "border-[color:var(--vs-color-border-strong)]!"}`;

export default StoreInformationForm;