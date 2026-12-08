import {
  Hash,
} from "lucide-react";
import {
  formControlClassName,
} from "@/components/ui/formControlStyles";

import type {
  ProductFormData,
} from "./ProductsNew";

type ProductInventoryProps = {
  form: ProductFormData;
  errors: Record<string, string>;
  updateForm: <K extends keyof ProductFormData>(
    key: K,
    value: ProductFormData[K],
  ) => void;
  loading?: boolean;
};

const ProductInventorySkeleton = () => {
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
      <div className="border-b! border-[color:var(--vs-color-border-subtle)]! px-[var(--vs-space-4)]! py-[var(--vs-space-3-5)]! sm:px-[var(--vs-space-5)]!">
        <div className="skeleton h-4! w-24! rounded-[var(--vs-radius-md)]!" />
        <div className="skeleton mt-[var(--vs-space-1-5)]! h-2.5! w-48! max-w-full! rounded-[var(--vs-radius-md)]!" />
      </div>

      <div className="space-y-[var(--vs-space-4)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
        <div className="skeleton h-11! rounded-[var(--vs-radius-xl)]!" />

        <div className="grid! gap-[var(--vs-space-4)]! sm:grid-cols-2!">
          <div>
            <div className="skeleton mb-[var(--vs-space-2)]! h-2.5! w-12!" />
            <div className="skeleton h-10! rounded-[var(--vs-radius-lg)]!" />
          </div>

          <div>
            <div className="skeleton mb-[var(--vs-space-2)]! h-2.5! w-24!" />
            <div className="skeleton h-10! rounded-[var(--vs-radius-lg)]!" />
          </div>
        </div>
      </div>
    </section>
  );
};

const ProductInventory = ({
  form,
  errors,
  updateForm,
  loading = false,
}: ProductInventoryProps) => {
  if (loading) {
    return <ProductInventorySkeleton />;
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

      <div
        className="
          border-b!
          border-[color:var(--vs-color-border-subtle)]!
          px-[var(--vs-space-4)]!
          py-[var(--vs-space-3-5)]!
          sm:px-[var(--vs-space-5)]!
        "
      >
        <div className="flex! items-center! gap-[var(--vs-space-1-5)]!">
   

          <h2
            className="
              text-[length:var(--vs-font-size-14)]!
              font-semibold!
              tracking-tight!
              text-[color:var(--vs-color-text-primary)]!
            "
          >
            Stock et références
          </h2>
        </div>

        <p
          className="
            mt-0.5!
            text-[length:var(--vs-font-size-10)]!
            font-medium!
            text-[color:var(--vs-color-text-secondary)]!
            sm:text-[length:var(--vs-font-size-11)]!
          "
        >
          Suivez les quantités disponibles et les références de vos produits.
        </p>
      </div>

      {/* CONTENT */}

      <div className="space-y-[var(--vs-space-4)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
        {/* TRACK INVENTORY */}

        <div
          className={`
            flex!
            min-w-0!
            items-center!
            justify-between!
            gap-[var(--vs-space-3)]!
            rounded-[var(--vs-radius-xl)]!
            border!
            px-[var(--vs-space-3)]!
            py-[var(--vs-space-2-5)]!
            transition-colors!
            duration-150!
            ${
              form.trackInventory
                ? "border-[color:var(--vs-color-primary-100)]! bg-[color:var(--vs-color-state-selected-surface)]/30!"
                : "border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-canvas)]!"
            }
          `}
        >
          <div className="flex! min-w-0! items-center! gap-[var(--vs-space-2-5)]!">
          

            <div className="min-w-0!">
              <p
                className="
                  truncate!
                  text-[length:var(--vs-font-size-11)]!
                  font-semibold!
                  text-[color:var(--vs-color-text-primary)]!
                "
              >
                Suivre le stock
              </p>

              <p
                className="
                  mt-0.5!
                  truncate!
                  text-[length:var(--vs-font-size-9)]!
                  font-medium!
                  text-[color:var(--vs-color-text-secondary)]!
                "
              >
                Suivez le nombre d’unités disponibles.
              </p>
            </div>
          </div>

       <button
  type="button"
  role="switch"
  aria-checked={form.trackInventory}
  aria-label="Suivre le stock"
  onClick={() =>
    updateForm(
      "trackInventory",
      !form.trackInventory,
    )
  }
  className={`
    relative!
    h-6!
    w-10!
    shrink-0!
    rounded-[var(--vs-radius-full)]!
    transition-colors!
    duration-150!
    focus:outline-none!
    focus:ring-2!
      focus:ring-[color:var(--vs-color-primary-500)]/20!    ${
         form.trackInventory

                  ? "bg-[color:var(--vs-color-action-primary-background)]!"

                  : "bg-[color:var(--vs-color-neutral-300)]!"
    }
  `}
>
  <span
    className={`
      absolute!
      left-0.5!
      top-0.5!
      h-5!
      w-5!
      rounded-[var(--vs-radius-full)]!
      bg-[color:var(--vs-color-surface-card)]!
      shadow-[var(--vs-shadow-utility-sm)]!
      transition!
      duration-150!
      ${
        form.trackInventory
          ? "translate-x-4!"
          : "translate-x-0!"
      }
    `}
  />
</button>
        </div>

        {/* STOCK + SKU */}

        <div className="grid! gap-[var(--vs-space-4)]! sm:grid-cols-2!">
          <Field
            id="product-stock"
            label="Quantité en stock"
            value={form.stock}
            placeholder="0"
            type="number"
            disabled={!form.trackInventory}
            error={errors.stock}
            onChange={(value) =>
              updateForm("stock", value)
            }
          />

          <Field
            id="product-sku"
            label={
              <>
                SKU{" "}
                <span className="font-medium! text-[color:var(--vs-color-text-muted)]!">
                  (Optional)
                </span>
              </>
            }
            value={form.sku}
            placeholder="SKU-001"
            icon={
              <Hash
                size={12}
                strokeWidth={1.8}
              />
            }
            onChange={(value) =>
              updateForm("sku", value)
            }
          />
        </div>

        {!form.trackInventory && (
          <div
            className="
              flex!
              items-center!
              gap-[var(--vs-space-2)]!
              text-[length:var(--vs-font-size-9)]!
              font-medium!
              text-[color:var(--vs-color-text-secondary)]!
            "
          >
            <span className="h-1.5! w-1.5! shrink-0! rounded-[var(--vs-radius-full)]! bg-[color:var(--vs-color-neutral-300)]!" />
            Inventory tracking is disabled for this product.
          </div>
        )}
      </div>
    </section>
  );
};

const Field = ({
  id,
  label,
  value,
  placeholder,
  type = "text",
  icon,
  disabled = false,
  error,
  onChange,
}: {
  id: string;
  label: React.ReactNode;
  value: string;
  placeholder?: string;
  type?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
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
        {icon && (
          <span
            className="
              pointer-events-none!
              absolute!
              left-3!
              top-1/2!
              -translate-y-1/2!
              text-[color:var(--vs-color-text-muted)]!
            "
          >
            {icon}
          </span>
        )}

        <input
          id={id}
          type={type}
          min={type === "number" ? 0 : undefined}
          step={type === "number" ? 1 : undefined}
          inputMode={
            type === "number"
              ? "numeric"
              : undefined
          }
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) =>
            onChange(
              event.target.value,
            )
          }
          className={`
            ${formControlClassName}
            ${
              icon
                ? "pl-[var(--vs-space-8)] pr-[var(--vs-space-3)]"
                : ""
            }
          `}
        />
      </div>

      {error && (
        <p id={`${id}-error`} className="mt-[var(--vs-space-1-5)]! text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-danger-500)]!">
          {error}
        </p>
      )}
    </div>
  );
};

export default ProductInventory;