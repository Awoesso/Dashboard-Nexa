import {
  Box,
  ChevronDown,
  FileText,

} from "lucide-react";
import {
  formControlClassName,
  formTextareaClassName,
} from "@/components/ui/formControlStyles";

import type {
  ProductFormData,
} from "./ProductsNew";

type ProductDetailsProps = {
  form: ProductFormData;
  errors: Record<string, string>;
  updateForm: <K extends keyof ProductFormData>(
    key: K,
    value: ProductFormData[K],
  ) => void;
  loading?: boolean;
};

const ProductDetailsSkeleton = () => {
  return (
    <section
      className="
        overflow-hidden!
        rounded-[var(--vs-radius-2xl)]!
        app-form-squircle
        border!
        border-[color:var(--vs-color-border-default)]!
        bg-[color:var(--vs-color-surface-card)]!
      "
    >
      <div
        className="
          border-b!
          border-[color:var(--vs-color-border-subtle)]!
          px-[var(--vs-space-4)]!
          py-[var(--vs-space-3-5)]!
          sm:px-[var(--vs-space-5)]!
        "
      >
        <div className="skeleton h-4! w-28! rounded-[var(--vs-radius-md)]!" />
        <div className="skeleton mt-[var(--vs-space-1-5)]! h-2.5! w-48! max-w-full! rounded-[var(--vs-radius-md)]!" />
      </div>

      <div className="space-y-[var(--vs-space-5)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
        <div>
          <div className="skeleton mb-[var(--vs-space-2)]! h-2.5! w-20!" />

          <div className="grid! grid-cols-2! gap-[var(--vs-space-2-5)]!">
            <div className="skeleton h-16! rounded-[var(--vs-radius-xl)]!" />
            <div className="skeleton h-16! rounded-[var(--vs-radius-xl)]!" />
          </div>
        </div>

        <div className="grid! gap-[var(--vs-space-4)]! sm:grid-cols-2!">
          <div>
            <div className="skeleton mb-[var(--vs-space-2)]! h-2.5! w-24!" />
            <div className="skeleton h-10! rounded-[var(--vs-radius-lg)]!" />
          </div>

          <div>
            <div className="skeleton mb-[var(--vs-space-2)]! h-2.5! w-20!" />
            <div className="skeleton h-10! rounded-[var(--vs-radius-lg)]!" />
          </div>
        </div>

        <div>
          <div className="skeleton mb-[var(--vs-space-2)]! h-2.5! w-16!" />
          <div className="skeleton h-10! rounded-[var(--vs-radius-lg)]!" />
        </div>

        <div>
          <div className="skeleton mb-[var(--vs-space-2)]! h-2.5! w-24!" />
          <div className="skeleton h-28! rounded-[var(--vs-radius-xl)]!" />
        </div>
      </div>
    </section>
  );
};

const ProductDetails = ({
  form,
  errors,
  updateForm,
  loading = false,
}: ProductDetailsProps) => {
  if (loading) {
    return <ProductDetailsSkeleton />;
  }

  return (
    <section
      className="
        overflow-hidden!
        rounded-[var(--vs-radius-2xl)]!
        app-form-squircle
        border!
        border-[color:var(--vs-color-border-default)]!
        bg-[color:var(--vs-color-surface-card)]!
      "
    >
      {/* HEADER */}

    
      {/* CONTENT */}

      <div className="space-y-[var(--vs-space-5)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
        {/* PRODUCT TYPE */}

        <div>
          <div className="mb-[var(--vs-space-2)]! flex! items-center! gap-[var(--vs-space-1-5)]!">
         

            <label className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-neutral-700)]!">
              Type de produit
            </label>
          </div>

          <div className="grid! grid-cols-2! gap-[var(--vs-space-2-5)]!">
            <TypeOption
              active={form.productType === "physical"}
              icon={<Box size={15} strokeWidth={1.8} />}
              title="Physique"
              description="Livré à vos clients"
              onClick={() =>
                updateForm(
                  "productType",
                  "physical",
                )
              }
            />

            <TypeOption
              active={form.productType === "digital"}
              icon={
                <FileText
                  size={15}
                  strokeWidth={1.8}
                />
              }
              title="Numérique"
              description="Fourni sous forme de fichier"
              onClick={() =>
                updateForm(
                  "productType",
                  "digital",
                )
              }
            />
          </div>
        </div>

        {/* NAME + CATEGORY */}

        <div className="grid! min-w-0! gap-[var(--vs-space-4)]! sm:grid-cols-2!">
          <Field
            id="product-name"
            label="Nom du produit"
            value={form.productName}
            placeholder="Exemple : sac en cuir"
            error={errors.productName}
            onChange={(value) =>
              updateForm("productName", value)
            }
          />

          <div className="min-w-0!">
            <label
              htmlFor="product-category"
              className="
                mb-[var(--vs-space-1-5)]!
                block!
                text-[length:var(--vs-font-size-11)]!
                font-semibold!
                text-[color:var(--vs-color-neutral-700)]!
              "
            >
              Catégorie
            </label>

            <div className="relative!">
              <select
                id="product-category"
                value={form.category}
                aria-invalid={Boolean(errors.category)}
                aria-describedby={errors.category ? "product-category-error" : undefined}
                onChange={(event) =>
                  updateForm(
                    "category",
                    event.target.value,
                  )
                }
                className={`${formControlClassName} appearance-none pr-9`}
              >
                <option value="">
                  Sélectionnez une catégorie
                </option>

                <option value="Electronics">
                  Électronique
                </option>

                <option value="Fashion">
                  Mode
                </option>

                <option value="Books">
                  Livres
                </option>

                <option value="Home">
                  Maison
                </option>

                <option value="Beauty">
                  Beauté
                </option>

                <option value="Sports">
                  Sport
                </option>

                <option value="Accessories">
                  Accessoires
                </option>

                <option value="Digital">
                  Numérique
                </option>

                <option value="Other">
                  Autre
                </option>
              </select>

              <ChevronDown
                size={13}
                strokeWidth={1.8}
                className="
                  pointer-events-none!
                  absolute!
                  right-3!
                  top-1/2!
                  -translate-y-1/2!
                  text-[color:var(--vs-color-text-muted)]!
                "
              />
            </div>

            {errors.category && (
              <ErrorText id="product-category-error">
                {errors.category}
              </ErrorText>
            )}
          </div>
        </div>

        {/* BRAND */}

        <Field
          id="product-brand"
          label={
            <>
              Marque{" "}
              <span className="font-medium! text-[color:var(--vs-color-text-muted)]!">
                (Facultatif)
              </span>
            </>
          }
          value={form.brand}
          placeholder="Exemple : Samsung, Apple…"
          onChange={(value) =>
            updateForm("brand", value)
          }
        />

        {/* DESCRIPTION */}

        <div className="min-w-0!">
          <div className="mb-[var(--vs-space-1-5)]! flex! items-center! justify-between! gap-[var(--vs-space-3)]!">
            <div className="flex! items-center! gap-[var(--vs-space-1-5)]!">
             

              <label
                htmlFor="product-description"
                className="
                  text-[length:var(--vs-font-size-11)]!
                  font-semibold!
                  text-[color:var(--vs-color-neutral-700)]!
                "
              >
                Description
              </label>
            </div>

            <span
              className="
                shrink-0!
                text-[length:var(--vs-font-size-9)]!
                font-medium!
                tabular-nums!
                text-[color:var(--vs-color-text-muted)]!
              "
            >
              {form.description.length}/1000
            </span>
          </div>

          <textarea
            id="product-description"
            value={form.description}
            onChange={(event) =>
              updateForm(
                "description",
                event.target.value,
              )
            }
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? "product-description-error" : undefined}
            placeholder="Décrivez votre produit…"
            rows={6}
            className={`${formTextareaClassName} resize-none`}
          />

          {errors.description && (
            <ErrorText id="product-description-error">
              {errors.description}
            </ErrorText>
          )}
        </div>
      </div>
    </section>
  );
};

const Field = ({
  id,
  label,
  value,
  placeholder,
  error,
  onChange,
}: {
  id: string;
  label: React.ReactNode;
  value: string;
  placeholder?: string;
  error?: string;
  onChange: (value: string) => void;
}) => {
  return (
    <div className="min-w-0!">
      <label
        htmlFor={id}
        className="
          mb-[var(--vs-space-1-5)]!
          block!
          text-[length:var(--vs-font-size-11)]!
          font-semibold!
          text-[color:var(--vs-color-neutral-700)]!
        "
      >
        {label}
      </label>

      <div className="relative!">
        <input
          id={id}
          type="text"
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          placeholder={placeholder}
          onChange={(event) =>
            onChange(event.target.value)
          }
          className={formControlClassName}
        />
      </div>

      {error && (
        <ErrorText id={`${id}-error`}>{error}</ErrorText>
      )}
    </div>
  );
};

const TypeOption = ({
  active,
  icon,
  title,
  description,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick: () => void;
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`
        flex!
        min-w-0!
        items-center!
        gap-[var(--vs-space-2-5)]!
        rounded-[var(--vs-radius-xl)]!
        border!
        px-[var(--vs-space-3)]!
        py-[var(--vs-space-3)]!
        text-left!
        transition-all!
        duration-150!
        active:scale-[0.995]!
        ${
          active
            ? "border-[color:var(--vs-color-primary-500)]! bg-[color:var(--vs-color-state-selected-surface)]/40!"
            : "border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-canvas)]! hover:border-[color:var(--vs-color-border-strong)]! hover:bg-[color:var(--vs-color-surface-card)]!"
        }
      `}
    >
      <span
        className={`
          flex!
          h-8!
          w-8!
          shrink-0!
          items-center!
          justify-center!
          rounded-[var(--vs-radius-lg)]!
          border!
          ${
            active
              ? "border-[color:var(--vs-color-status-info-border)]! bg-[color:var(--vs-color-surface-card)]! text-[color:var(--vs-color-action-link-text)]!"
              : "border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! text-[color:var(--vs-color-text-secondary)]!"
          }
        `}
      >
        {icon}
      </span>

      <span className="min-w-0!">
        <span
          className={`
            block!
            text-[length:var(--vs-font-size-11)]!
            font-semibold!
            ${
              active
                ? "text-[color:var(--vs-color-text-primary)]!"
                : "text-[color:var(--vs-color-neutral-800)]!"
            }
          `}
        >
          {title}
        </span>

        <span
          className="
            mt-0.5!
            block!
            truncate!
            text-[length:var(--vs-font-size-9)]!
            font-medium!
            text-[color:var(--vs-color-text-secondary)]!
          "
        >
          {description}
        </span>
      </span>
    </button>
  );
};

const ErrorText = ({
  id,
  children,
}: {
  id?: string;
  children: React.ReactNode;
}) => {
  return (
    <p id={id} className="mt-[var(--vs-space-1-5)]! text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-danger-500)]!">
      {children}
    </p>
  );
};

export default ProductDetails;