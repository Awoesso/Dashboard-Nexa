import {
  Check,
  Plus,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";

import type { ProductFormData } from "@/Pages/products/ProductsNew";
import Button from "@/components/ui/Button";
import { formControlClassName } from "@/components/ui/formControlStyles";

interface ProductOptionsProps {
  form: ProductFormData;
  errors: Record<string, string>;
  updateForm: <K extends keyof ProductFormData>(
    key: K,
    value: ProductFormData[K],
  ) => void;
}

const ProductOptions = ({
  form,
  errors,
  updateForm,
}: ProductOptionsProps) => {
  const handleOptionValueChange = (
    index: number,
    value: string,
  ) => {
    const nextValues = [...form.optionValues];

    nextValues[index] = value;

    updateForm(
      "optionValues",
      nextValues,
    );
  };

  const handleAddValue = () => {
    if (form.optionValues.length >= 10) {
      return;
    }

    updateForm(
      "optionValues",
      [...form.optionValues, ""],
    );
  };

  const handleRemoveValue = (
    index: number,
  ) => {
    const nextValues = form.optionValues.filter(
      (_, valueIndex) => valueIndex !== index,
    );

    updateForm(
      "optionValues",
      nextValues.length > 0
        ? nextValues
        : [""],
    );
  };

  return (
    <section className="app-form-squircle rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
      {/* HEADER */}
      <div className="flex! items-start! justify-between! gap-[var(--vs-space-3)]!">
        <div className="flex! min-w-0! items-start! gap-[var(--vs-space-3)]!">
          <div className="flex! h-9! w-9! shrink-0! items-center! justify-center! rounded-[var(--vs-radius-xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-canvas)]! text-[color:var(--vs-color-neutral-600)]!">
            <SlidersHorizontal
              size={16}
              strokeWidth={1.9}
            />
          </div>

          <div className="min-w-0!">
            <h2 className="app-section-title text-[color:var(--vs-color-text-primary)]!">
              Déclinaisons
            </h2>

            <p className="mt-0.5! text-[length:var(--vs-font-size-10)]! font-medium! leading-relaxed! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-11)]!">
              Ajoutez des variantes, comme la couleur, la taille ou le format.
            </p>
          </div>
        </div>

        {/* TOGGLE */}
        <button
          type="button"
          onClick={() =>
            updateForm(
              "hasOptions",
              !form.hasOptions,
            )
          }
          aria-pressed={form.hasOptions}
          className={`
            relative!
            h-6!
            w-11!
            shrink-0!
            rounded-[var(--vs-radius-full)]!
            transition!
            duration-150!
            ${
              form.hasOptions
                ? "bg-[color:var(--vs-color-action-primary-background)]!"
                : "bg-[color:var(--vs-color-neutral-200)]!"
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
                form.hasOptions
                  ? "translate-x-5!"
                  : "translate-x-0!"
              }
            `}
          />
        </button>
      </div>

      {/* DISABLED STATE */}
      {!form.hasOptions && (
        <div className="mt-[var(--vs-space-4)]! rounded-[var(--vs-radius-xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-canvas)]! px-[var(--vs-space-3)]! py-[var(--vs-space-3)]!">
          <div className="flex! items-center! gap-[var(--vs-space-2)]!">
            <Check
              size={14}
              strokeWidth={2}
              className="text-[color:var(--vs-color-text-muted)]!"
            />

            <p className="text-[length:var(--vs-font-size-11)]! font-medium! text-[color:var(--vs-color-text-secondary)]!">
              No product options enabled.
            </p>
          </div>
        </div>
      )}

      {/* ENABLED */}
      {form.hasOptions && (
        <div className="mt-[var(--vs-space-4)]! space-y-[var(--vs-space-4)]!">
          {/* OPTION NAME */}
          <div>
            <label htmlFor="product-option-name" className="mb-[var(--vs-space-1-5)]! block! text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-neutral-700)]! sm:text-[length:var(--vs-font-size-12)]!">
              Nom de la déclinaison
            </label>

            <input
              id="product-option-name"
              type="text"
              value={form.optionName}
              aria-invalid={Boolean(errors.optionName)}
              aria-describedby={errors.optionName ? "product-option-name-error" : undefined}
              onChange={(event) =>
                updateForm(
                  "optionName",
                  event.target.value,
                )
              }
              placeholder="Couleur"
              className={formControlClassName}
            />

            {errors.optionName && (
              <p id="product-option-name-error" className="mt-[var(--vs-space-1-5)]! text-[length:var(--vs-font-size-10)]! font-medium! text-[color:var(--vs-color-danger-600)]!">
                {errors.optionName}
              </p>
            )}
          </div>

          {/* VALUES */}
          <div>
            <div className="mb-[var(--vs-space-1-5)]! flex! items-center! justify-between! gap-[var(--vs-space-2)]!">
              <span className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-neutral-700)]! sm:text-[length:var(--vs-font-size-12)]!">
                Values
              </span>

              <span className="text-[length:var(--vs-font-size-10)]! font-medium! text-[color:var(--vs-color-text-muted)]!">
                {form.optionValues.length}/10
              </span>
            </div>

            <div className="space-y-[var(--vs-space-2)]!">
              {form.optionValues.map(
                (value, index) => (
                  <div
                    key={`option-${index}`}
                    className="flex! min-w-0! items-center! gap-[var(--vs-space-2)]!"
                  >
                    <label htmlFor={`product-option-value-${index}`} className="sr-only">
                      Valeur {index + 1}
                    </label>
                    <input
                      id={`product-option-value-${index}`}
                      type="text"
                      value={value}
                      aria-invalid={Boolean(errors.optionValues)}
                      aria-describedby={errors.optionValues ? "product-option-values-error" : undefined}
                      onChange={(event) =>
                        handleOptionValueChange(
                          index,
                          event.target.value,
                        )
                      }
                      placeholder={`Value ${index + 1}`}
                      className={`${formControlClassName} flex-1`}
                    />

                    <button
                      type="button"
                      onClick={() =>
                        handleRemoveValue(
                          index,
                        )
                      }
                      disabled={
                        form.optionValues.length ===
                        1
                      }
                      aria-label={`Remove value ${index + 1}`}
                      className="
                        flex!
                        h-10!
                        w-10!
                        shrink-0!
                        items-center!
                        justify-center!
                        rounded-[var(--vs-radius-lg)]!
                        border!
                        border-[color:var(--vs-color-border-default)]!
                        bg-[color:var(--vs-color-surface-card)]!
                        text-[color:var(--vs-color-text-secondary)]!
                        transition!
                        duration-150!
                        hover:border-[color:var(--vs-color-status-error-border)]!
                        hover:bg-[color:var(--vs-color-status-error-surface)]!
                        hover:text-[color:var(--vs-color-danger-600)]!
                        disabled:cursor-not-allowed!
                        disabled:opacity-40!
                      "
                    >
                      <Trash2
                        size={14}
                        strokeWidth={1.8}
                      />
                    </button>
                  </div>
                ),
              )}
            </div>

            {errors.optionValues && (
              <p id="product-option-values-error" className="mt-[var(--vs-space-1-5)]! text-[length:var(--vs-font-size-10)]! font-medium! text-[color:var(--vs-color-danger-600)]!">
                {errors.optionValues}
              </p>
            )}

            <Button
              variant="secondary"
              type="button"
              onClick={handleAddValue}
              disabled={
                form.optionValues.length >= 10
              }
              className="mt-[var(--vs-space-2-5)]!"
            >
              <Plus
                size={13}
                strokeWidth={2}
              />

              Add value
            </Button>
          </div>
        </div>
      )}
    </section>
  );
};

export default ProductOptions;

/* =========================================================
   SKELETON
========================================================= */

export const ProductOptionsSkeleton = () => {
  return (
    <section className="app-form-squircle rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
      <div className="flex! items-start! gap-[var(--vs-space-3)]!">
        <div className="skeleton! h-9! w-9! shrink-0! rounded-[var(--vs-radius-xl)]!" />

        <div className="min-w-0! flex-1!">
          <div className="skeleton! h-4! w-20! rounded-[var(--vs-radius-md)]!" />
          <div className="skeleton! mt-[var(--vs-space-1-5)]! h-3! w-64! max-w-full! rounded-[var(--vs-radius-md)]!" />
        </div>

        <div className="skeleton! h-6! w-11! shrink-0! rounded-[var(--vs-radius-full)]!" />
      </div>

      <div className="mt-[var(--vs-space-4)]!">
        <div className="skeleton! h-10! w-full! rounded-[var(--vs-radius-lg)]!" />
      </div>

      <div className="mt-[var(--vs-space-4)]! space-y-[var(--vs-space-2)]!">
        <div className="skeleton! h-10! w-full! rounded-[var(--vs-radius-lg)]!" />
        <div className="skeleton! h-10! w-full! rounded-[var(--vs-radius-lg)]!" />
      </div>
    </section>
  );
};