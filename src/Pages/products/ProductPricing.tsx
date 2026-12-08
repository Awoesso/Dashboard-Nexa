import {
  Tag,
} from "lucide-react";
import {
  formControlClassName,
} from "@/components/ui/formControlStyles";

import type {
  ProductFormData,
} from "./ProductsNew";

type ProductPricingProps = {
  form: ProductFormData;
  errors: Record<string, string>;
  updateForm: <K extends keyof ProductFormData>(
    key: K,
    value: ProductFormData[K],
  ) => void;
  loading?: boolean;
};

const ProductPricingSkeleton = () => {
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
        <div className="skeleton h-4! w-20! rounded-[var(--vs-radius-md)]!" />
        <div className="skeleton mt-[var(--vs-space-1-5)]! h-2.5! w-48! max-w-full! rounded-[var(--vs-radius-md)]!" />
      </div>

      <div className="space-y-[var(--vs-space-4)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
        <div className="grid! gap-[var(--vs-space-4)]! sm:grid-cols-2!">
          <div>
            <div className="skeleton mb-[var(--vs-space-2)]! h-2.5! w-12!" />
            <div className="skeleton h-10! rounded-[var(--vs-radius-lg)]!" />
          </div>

          <div>
            <div className="skeleton mb-[var(--vs-space-2)]! h-2.5! w-28!" />
            <div className="skeleton h-10! rounded-[var(--vs-radius-lg)]!" />
          </div>
        </div>

        <div className="skeleton h-12! rounded-[var(--vs-radius-xl)]!" />
      </div>
    </section>
  );
};

const ProductPricing = ({
  form,
  errors,
  updateForm,
  loading = false,
}: ProductPricingProps) => {
  if (loading) {
    return <ProductPricingSkeleton />;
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
            Pricing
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
          Définissez le prix de vente de votre produit.
        </p>
      </div>

      {/* CONTENT */}

      <div className="space-y-[var(--vs-space-4)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
        <div className="grid! gap-[var(--vs-space-4)]! sm:grid-cols-2!">
          {/* PRICE */}

          <PriceField
            id="product-price"
            label="Prix"
            value={form.price}
            placeholder="0"
            error={errors.price}
            onChange={(value) =>
              updateForm("price", value)
            }
          />

          {/* COMPARE PRICE */}

          <PriceField
            id="product-compare-price"
            label={
              <>
                Compare at price{" "}
                <span className="font-medium! text-[color:var(--vs-color-text-muted)]!">
                  (Optional)
                </span>
              </>
            }
            value={form.comparePrice}
            placeholder="0"
            error={errors.comparePrice}
            onChange={(value) =>
              updateForm(
                "comparePrice",
                value,
              )
            }
          />
        </div>

        {/* HINT */}

        <div
          className="
            flex!
            min-w-0!
            items-center!
            gap-[var(--vs-space-2)]!
            rounded-[var(--vs-radius-xl)]!
            border!
            border-[color:var(--vs-color-border-subtle)]!
            bg-[color:var(--vs-color-surface-canvas)]!
            px-[var(--vs-space-3)]!
            py-[var(--vs-space-2-5)]!
          "
        >
          <Tag
            size={12}
            strokeWidth={1.8}
            className="shrink-0! text-[color:var(--vs-color-text-muted)]!"
          />

          <p
            className="
              min-w-0!
              text-[length:var(--vs-font-size-9)]!
              font-medium!
              leading-4!
              text-[color:var(--vs-color-text-secondary)]!
            "
          >
            Prices are displayed in XOF.
          </p>
        </div>
      </div>
    </section>
  );
};

const PriceField = ({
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
          inputMode="decimal"
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          placeholder={placeholder}
          onChange={(event) =>
            onChange(event.target.value)
          }
          className={`${formControlClassName} pr-[var(--vs-space-12)] font-semibold tabular-nums`}
        />

        <span
          className="
            pointer-events-none!
            absolute!
            right-3!
            top-1/2!
            -translate-y-1/2!
            text-[8px]!
            font-semibold!
            uppercase!
            tracking-wide!
            text-[color:var(--vs-color-text-muted)]!
          "
        >
          XOF
        </span>
      </div>

      {error && (
        <p id={`${id}-error`} className="mt-[var(--vs-space-1-5)]! text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-danger-500)]!">
          {error}
        </p>
      )}
    </div>
  );
};

export default ProductPricing;