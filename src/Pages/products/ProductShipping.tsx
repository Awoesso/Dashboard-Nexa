import {
  Ruler,
  Weight,
} from "lucide-react";
import {
  formControlClassName,
} from "@/components/ui/formControlStyles";

import type { ProductFormData } from "@/Pages/products/ProductsNew";

interface ProductShippingProps {
  form: ProductFormData;
  errors: Record<string, string>;
  updateForm: <K extends keyof ProductFormData>(
    key: K,
    value: ProductFormData[K],
  ) => void;
}

const ProductShipping = ({
  form,
  errors,
  updateForm,
}: ProductShippingProps) => {
  return (
    <section className="app-form-squircle rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
      {/* HEADER */}
      <div className="mb-[var(--vs-space-4)]! flex! items-start! gap-[var(--vs-space-3)]!">
       
        <div className="min-w-0!">
          <h2 className="app-section-title text-[color:var(--vs-color-text-primary)]!">
            Livraison
          </h2>

          <p className="mt-0.5! text-[length:var(--vs-font-size-10)]! font-medium! leading-relaxed! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-11)]!">
            Add the physical dimensions and weight of the product.
          </p>
        </div>
      </div>

      {/* WEIGHT */}
      <div className="mb-[var(--vs-space-4)]!">
        <div className="mb-[var(--vs-space-1-5)]! flex! items-center! gap-[var(--vs-space-1-5)]!">
          <Weight
            size={13}
            strokeWidth={1.8}
            className="text-[color:var(--vs-color-text-secondary)]!"
          />

          <label htmlFor="product-weight" className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-neutral-700)]! sm:text-[length:var(--vs-font-size-12)]!">
            Poids
          </label>
        </div>

        <div className="relative!">
          <input
            id="product-weight"
            type="number"
            min="0"
            step="0.01"
            value={form.weight}
            aria-invalid={Boolean(errors.weight)}
            aria-describedby={errors.weight ? "product-weight-error" : undefined}
            onChange={(event) =>
              updateForm(
                "weight",
                event.target.value,
              )
            }
            placeholder="0"
            className={`${formControlClassName} pr-[var(--vs-space-12)]`}
          />

          <span className="pointer-events-none! absolute! right-3! top-1/2! -translate-y-1/2! text-[length:var(--vs-font-size-10)]! font-medium! text-[color:var(--vs-color-text-muted)]!">
            kg
          </span>
        </div>
        {errors.weight && <p id="product-weight-error" className="mt-[var(--vs-space-1)] text-xs text-[color:var(--vs-color-danger-600)]">{errors.weight}</p>}
      </div>

      {/* DIMENSIONS */}
      <div>
        <div className="mb-[var(--vs-space-2)]! flex! items-center! gap-[var(--vs-space-1-5)]!">
          <Ruler
            size={13}
            strokeWidth={1.8}
            className="text-[color:var(--vs-color-text-secondary)]!"
          />

          <span className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-neutral-700)]! sm:text-[length:var(--vs-font-size-12)]!">
            Dimensions
          </span>

          <span className="text-[length:var(--vs-font-size-10)]! font-medium! text-[color:var(--vs-color-text-muted)]!">
            (cm)
          </span>
        </div>

        <div className="grid! grid-cols-1! gap-[var(--vs-space-2)]! sm:grid-cols-3!">
          {/* LENGTH */}
          <div>
            <label htmlFor="product-length" className="mb-[var(--vs-space-1)]! block! text-[length:var(--vs-font-size-10)]! font-medium! text-[color:var(--vs-color-text-secondary)]!">
              Longueur
            </label>

            <input
              id="product-length"
              type="number"
              min="0"
              step="0.1"
              value={form.length}
              aria-invalid={Boolean(errors.length)}
              aria-describedby={errors.length ? "product-length-error" : undefined}
              onChange={(event) =>
                updateForm(
                  "length",
                  event.target.value,
                )
              }
              placeholder="0"
              className={formControlClassName}
            />
            {errors.length && <p id="product-length-error" className="mt-[var(--vs-space-1)] text-xs text-[color:var(--vs-color-danger-600)]">{errors.length}</p>}
          </div>

          {/* WIDTH */}
          <div>
            <label htmlFor="product-width" className="mb-[var(--vs-space-1)]! block! text-[length:var(--vs-font-size-10)]! font-medium! text-[color:var(--vs-color-text-secondary)]!">
              Largeur
            </label>

            <input
              id="product-width"
              type="number"
              min="0"
              step="0.1"
              value={form.width}
              aria-invalid={Boolean(errors.width)}
              aria-describedby={errors.width ? "product-width-error" : undefined}
              onChange={(event) =>
                updateForm(
                  "width",
                  event.target.value,
                )
              }
              placeholder="0"
              className={formControlClassName}
            />
            {errors.width && <p id="product-width-error" className="mt-[var(--vs-space-1)] text-xs text-[color:var(--vs-color-danger-600)]">{errors.width}</p>}
          </div>

          {/* HEIGHT */}
          <div>
            <label htmlFor="product-height" className="mb-[var(--vs-space-1)]! block! text-[length:var(--vs-font-size-10)]! font-medium! text-[color:var(--vs-color-text-secondary)]!">
              Height
            </label>

            <input
              id="product-height"
              type="number"
              min="0"
              step="0.1"
              value={form.height}
              aria-invalid={Boolean(errors.height)}
              aria-describedby={errors.height ? "product-height-error" : undefined}
              onChange={(event) =>
                updateForm(
                  "height",
                  event.target.value,
                )
              }
              placeholder="0"
              className={formControlClassName}
            />
            {errors.height && <p id="product-height-error" className="mt-[var(--vs-space-1)] text-xs text-[color:var(--vs-color-danger-600)]">{errors.height}</p>}
          </div>
        </div>
      </div>

      {/* NOTE */}
      <div className="mt-[var(--vs-space-4)]! rounded-[var(--vs-radius-xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-canvas)]! px-[var(--vs-space-3)]! py-[var(--vs-space-2-5)]!">
        <p className="text-[length:var(--vs-font-size-10)]! font-medium! leading-relaxed! text-[color:var(--vs-color-text-secondary)]!">
          Les informations de livraison sont facultatives et peuvent être renseignées ultérieurement.
        </p>
      </div>
    </section>
  );
};

export default ProductShipping;

/* =========================================================
   SKELETON
========================================================= */

export const ProductShippingSkeleton = () => {
  return (
    <section className="app-form-squircle rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
      <div className="mb-[var(--vs-space-4)]! flex! items-start! gap-[var(--vs-space-3)]!">
        <div className="skeleton! h-9! w-9! shrink-0! rounded-[var(--vs-radius-xl)]!" />

        <div className="min-w-0! flex-1!">
          <div className="skeleton! h-4! w-20! rounded-[var(--vs-radius-md)]!" />
          <div className="skeleton! mt-[var(--vs-space-1-5)]! h-3! w-64! max-w-full! rounded-[var(--vs-radius-md)]!" />
        </div>
      </div>

      <div className="mb-[var(--vs-space-4)]!">
        <div className="skeleton! mb-[var(--vs-space-2)]! h-3! w-20! rounded-[var(--vs-radius-md)]!" />
        <div className="skeleton! h-10! w-full! rounded-[var(--vs-radius-lg)]!" />
      </div>

      <div>
        <div className="skeleton! mb-[var(--vs-space-2)]! h-3! w-24! rounded-[var(--vs-radius-md)]!" />

        <div className="grid! grid-cols-1! gap-[var(--vs-space-2)]! sm:grid-cols-3!">
          <div>
            <div className="skeleton! mb-[var(--vs-space-1)]! h-3! w-14! rounded-[var(--vs-radius-md)]!" />
            <div className="skeleton! h-10! w-full! rounded-[var(--vs-radius-lg)]!" />
          </div>

          <div>
            <div className="skeleton! mb-[var(--vs-space-1)]! h-3! w-14! rounded-[var(--vs-radius-md)]!" />
            <div className="skeleton! h-10! w-full! rounded-[var(--vs-radius-lg)]!" />
          </div>

          <div>
            <div className="skeleton! mb-[var(--vs-space-1)]! h-3! w-14! rounded-[var(--vs-radius-md)]!" />
            <div className="skeleton! h-10! w-full! rounded-[var(--vs-radius-lg)]!" />
          </div>
        </div>
      </div>
    </section>
  );
};