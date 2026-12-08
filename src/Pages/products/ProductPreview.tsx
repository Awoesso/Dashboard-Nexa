import {
  Box,
  Check,
  ChevronRight,
  Image as ImageIcon,
  Package,
  Tag,
  Truck,
} from "lucide-react";
import { formSurfaceClassName } from "@/components/ui/formControlStyles";

import { MAX_PRODUCT_IMAGES } from "@/lib/productImageUtils";
import { parseProductPrice } from "./productValidation";
import ProductImageWithFallback from "@/components/products/ProductImageWithFallback";

import type {
  ProductFormData,
  ProductImage,
} from "./ProductsNew";

interface ProductPreviewProps {
  form: ProductFormData;
  images: ProductImage[];
  digitalFile: File | null;
  loading?: boolean;
}

const formatPrice = (
  value: string,
) => {
  const amount = parseProductPrice(value);

  if (amount === null) {
    return "0 XOF";
  }

  return `${new Intl.NumberFormat(
    "fr-FR",
  ).format(amount)} XOF`;
};

const SummaryRow = ({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) => {
  return (
    <div className="flex! min-w-0! items-start! justify-between! gap-[var(--vs-space-3)]!">
      <div className="flex! min-w-0! items-center! gap-[var(--vs-space-2)]!">
        <span className="shrink-0! text-[color:var(--vs-color-text-muted)]!">
          {icon}
        </span>

        <span className="truncate! text-[length:var(--vs-font-size-10)]! font-medium! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-11)]!">
          {label}
        </span>
      </div>

      <div className="min-w-0! max-w-[65%]! text-right!">
        {children}
      </div>
    </div>
  );
};

const getStockLabel = (
  form: ProductFormData,
) => {
  if (!form.trackInventory) {
    return "Non suivi";
  }

  if (!form.stock.trim()) {
    return "Non renseigné";
  }

  const stock = Number(form.stock);

  if (!Number.isFinite(stock)) {
    return "Non renseignée";
  }

  if (stock <= 0) {
    return "Rupture de stock";
  }

  return `${stock} disponible${stock > 1 ? "s" : ""}`;
};

const getCompletion = (
  form: ProductFormData,
  images: ProductImage[],
  digitalFile: File | null,
) => {
  const checks = [
    Boolean(form.productName.trim()),
    Boolean(form.category.trim()),
    Boolean(form.description.trim()),
    Boolean(
      form.price.trim() &&
        Number(form.price) >= 0,
    ),
    images.length > 0,
    form.productType === "digital"
      ? Boolean(digitalFile)
      : !form.trackInventory ||
        Boolean(
          form.stock.trim() &&
            Number(form.stock) >= 0,
        ),
    form.hasOptions
      ? Boolean(
          form.optionName.trim() &&
            form.optionValues.some(
              (value) =>
                value.trim() !== "",
            ),
        )
      : true,
  ];

  const completed =
    checks.filter(Boolean).length;

  return Math.round(
    (completed / checks.length) *
      100,
  );
};

const ProductPreview = ({
  form,
  images,
  digitalFile,
  loading = false,
}: ProductPreviewProps) => {
  if (loading) {
    return <ProductPreviewSkeleton/>;
  }

  const completion =
    getCompletion(
      form,
      images,
      digitalFile,
    );

  const firstImage =
    images[0]?.preview;

  const stockLabel =
    getStockLabel(form);

  const hasShippingData =
    form.weight.trim() ||
    form.length.trim() ||
    form.width.trim() ||
    form.height.trim();

  return (
    <section className={`${formSurfaceClassName} rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!`}>
      {/* HEADER */}
      <div className="mb-[var(--vs-space-4)]! flex! items-start! justify-between! gap-[var(--vs-space-3)]!">
        <div className="min-w-0!">
         

          <h2 className="app-section-title mt-[var(--vs-space-1)]! text-[color:var(--vs-color-text-primary)]!">
            Résumé du produit
          </h2>
        </div>

        <span className="shrink-0! rounded-[var(--vs-radius-full)]! border! border-[color:var(--vs-color-status-info-border)]! bg-[color:var(--vs-color-status-info-surface)]! px-[var(--vs-space-2)]! py-[var(--vs-space-1)]! text-[length:var(--vs-font-size-9)]! font-semibold! text-[color:var(--vs-color-action-link-text)]!">
          Aperçu
        </span>
      </div>

      {/* PRODUCT IDENTITY */}
      <div className="rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-canvas)]! p-[var(--vs-space-3)]!">
        <div className="flex! min-w-0! items-center! gap-[var(--vs-space-3)]!">
          <ProductImageWithFallback
            src={firstImage}
            productName={form.productName}
            alt={form.productName || "Aperçu du produit"}
            imageClassName="h-14! w-14! shrink-0! rounded-[var(--vs-radius-xl)]! border! border-[color:var(--vs-color-border-default)]! object-cover!"
            fallbackClassName="flex! h-14! w-14! shrink-0! items-center! justify-center! rounded-[var(--vs-radius-xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! text-lg! font-semibold! text-[color:var(--vs-color-text-secondary)]!"
          />

          <div className="min-w-0! flex-1!">
            <h3 className="truncate! text-[length:var(--vs-font-size-12)]! font-semibold! tracking-tight! text-[color:var(--vs-color-text-primary)]! sm:text-[length:var(--vs-font-size-13)]!">
              {form.productName.trim() ||
                "Produit sans titre"}
            </h3>

            <p className="mt-0.5! truncate! text-[length:var(--vs-font-size-10)]! font-medium! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-11)]!">
              {form.category ||
                "Sans catégorie"}
            </p>

            <div className="mt-[var(--vs-space-2)]! flex! min-w-0! flex-wrap! items-center! gap-[var(--vs-space-1-5)]!">
              <span className="rounded-[var(--vs-radius-md)]! bg-[color:var(--vs-color-surface-card)]! px-[var(--vs-space-2)]! py-[var(--vs-space-1)]! text-[length:var(--vs-font-size-9)]! font-semibold! text-[color:var(--vs-color-neutral-600)]!">
                {form.productType ===
                "digital"
                  ? "Numérique"
                  : "Physique"}
              </span>

              {form.brand.trim() && (
                <span className="max-w-[110px]! truncate! rounded-[var(--vs-radius-md)]! bg-[color:var(--vs-color-surface-card)]! px-[var(--vs-space-2)]! py-[var(--vs-space-1)]! text-[length:var(--vs-font-size-9)]! font-semibold! text-[color:var(--vs-color-neutral-600)]!">
                  {form.brand.trim()}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* DETAILS */}
      <div className="mt-[var(--vs-space-4)]! space-y-[var(--vs-space-4)]!">
        {/* PRICE */}
        <SummaryRow
          icon={
            <Tag
              size={14}
              strokeWidth={1.8}
            />
          }
          label="Prix"
        >
          <div className="flex! flex-wrap! items-baseline! justify-end! gap-x-[var(--vs-space-2)]! gap-y-0.5!">
            <span className="text-[length:var(--vs-font-size-12)]! font-semibold! tracking-tight! text-[color:var(--vs-color-text-primary)]!">
              {formatPrice(form.price)}
            </span>

            {form.comparePrice.trim() && (
              <span className="text-[length:var(--vs-font-size-10)]! font-medium! text-[color:var(--vs-color-text-muted)]! line-through!">
                {formatPrice(
                  form.comparePrice,
                )}
              </span>
            )}
          </div>
        </SummaryRow>

        {/* INVENTORY */}
        {form.productType ===
          "physical" && (
          <SummaryRow
            icon={
              <Package
                size={14}
                strokeWidth={1.8}
              />
            }
            label="Stock"
          >
            <div className="flex! items-center! justify-end! gap-[var(--vs-space-2)]!">
              <span className="truncate! text-[length:var(--vs-font-size-10)]! font-semibold! text-[color:var(--vs-color-neutral-700)]!">
                {stockLabel}
              </span>

              <span
                className={`
                  h-1.5!
                  w-1.5!
                  shrink-0!
                  rounded-[var(--vs-radius-full)]!
                  ${
                    !form.trackInventory
                      ? "bg-[color:var(--vs-color-neutral-300)]!"
                      : Number(
                            form.stock,
                          ) > 0
                        ? "bg-[color:var(--vs-color-success-500)]!"
                        : "bg-[color:var(--vs-color-danger-500)]!"
                  }
                `}
              />
            </div>
          </SummaryRow>
        )}

        {/* DIGITAL FILE */}
        {form.productType ===
          "digital" && (
          <SummaryRow
            icon={
              <Box
                size={14}
                strokeWidth={1.8}
              />
            }
            label="Fichier numérique"
          >
            <span
              className={`
                text-[length:var(--vs-font-size-10)]!
                font-semibold!
                ${
                  digitalFile
                    ? "text-[color:var(--vs-color-success-600)]!"
                    : "text-[color:var(--vs-color-text-muted)]!"
                }
              `}
            >
              {digitalFile
                ? "Ajouté"
                : "Manquant"}
            </span>
          </SummaryRow>
        )}

        {/* OPTIONS */}
        {form.hasOptions && (
          <SummaryRow
            icon={
              <ChevronRight
                size={14}
                strokeWidth={1.8}
              />
            }
            label={
              form.optionName.trim() ||
              "Déclinaisons"
            }
          >
            <div className="flex! flex-wrap! justify-end! gap-[var(--vs-space-1)]!">
              {form.optionValues
                .filter(
                  (value) =>
                    value.trim() !== "",
                )
                .map(
                  (
                    value,
                    index,
                  ) => (
                    <span
                      key={`${value}-${index}`}
                      className="max-w-[90px]! truncate! rounded-[var(--vs-radius-md)]! bg-[color:var(--vs-color-neutral-100)]! px-[var(--vs-space-1-5)]! py-[var(--vs-space-1)]! text-[length:var(--vs-font-size-9)]! font-semibold! text-[color:var(--vs-color-neutral-600)]!"
                    >
                      {value}
                    </span>
                  ),
                )}
            </div>
          </SummaryRow>
        )}

        {/* SHIPPING */}
        {form.productType ===
          "physical" &&
          hasShippingData && (
            <SummaryRow
              icon={
                <Truck
                  size={14}
                  strokeWidth={1.8}
                />
              }
              label="Livraison"
            >
              <div className="text-[length:var(--vs-font-size-10)]! font-medium! text-[color:var(--vs-color-neutral-700)]!">
                {form.weight.trim() && (
                  <span>
                    {form.weight} kg
                  </span>
                )}

                {(form.length.trim() ||
                  form.width.trim() ||
                  form.height.trim()) && (
                  <span className="ml-[var(--vs-space-1-5)]! text-[color:var(--vs-color-text-muted)]!">
                    (
                    {form.length ||
                      "0"}
                    ×
                    {form.width ||
                      "0"}
                    ×
                    {form.height ||
                      "0"}{" "}
                    cm)
                  </span>
                )}
              </div>
            </SummaryRow>
          )}

        {/* IMAGES */}
        <SummaryRow
          icon={
            <ImageIcon
              size={14}
              strokeWidth={1.8}
            />
          }
          label="Galerie"
        >
          <span className="text-[length:var(--vs-font-size-10)]! font-semibold! text-[color:var(--vs-color-neutral-700)]!">
            {images.length} / {MAX_PRODUCT_IMAGES}
          </span>
        </SummaryRow>
      </div>

      {/* COMPLETION */}
      <div className="mt-[var(--vs-space-4)]! border-t! border-[color:var(--vs-color-border-subtle)]! pt-[var(--vs-space-4)]!">
        <div className="flex! items-center! justify-between! gap-[var(--vs-space-3)]!">
          <div className="min-w-0!">
            <p className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-text-primary)]!">
              Complétion
            </p>

            <p className="mt-0.5! text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-text-secondary)]!">
              Progression de la configuration du produit.
            </p>
          </div>

          <span className="shrink-0! text-[length:var(--vs-font-size-10)]! font-semibold! text-[color:var(--vs-color-action-link-text)]!">
            {completion}%
          </span>
        </div>

        <div className="mt-[var(--vs-space-2-5)]! h-1.5! w-full! overflow-hidden! rounded-[var(--vs-radius-full)]! bg-[color:var(--vs-color-neutral-100)]!">
          <div
            className="h-full! rounded-[var(--vs-radius-full)]! bg-[color:var(--vs-color-action-primary-background)]! transition-all! duration-200!"
            style={{
              width: `${completion}%`,
            }}
          />
        </div>

        <div className="mt-[var(--vs-space-3)]! grid! grid-cols-2! gap-[var(--vs-space-2)]!">
          <CompletionCheck
            done={Boolean(
              form.productName.trim(),
            )}
            label="Informations générales"
          />

          <CompletionCheck
            done={
              Boolean(
                form.price.trim(),
              ) &&
              Number(form.price) >= 0
            }
            label="Tarification"
          />

          <CompletionCheck
            done={
              form.productType ===
              "digital"
                ? Boolean(
                    digitalFile,
                  )
                : !form.trackInventory ||
                  Boolean(
                    form.stock.trim() &&
                      Number(
                        form.stock,
                      ) >= 0,
                  )
            }
            label={
              form.productType ===
              "digital"
                ? "Fichier"
                : "Stock"
            }
          />

          <CompletionCheck
            done={images.length > 0}
            label="Images"
          />
        </div>
      </div>
    </section>
  );
};

const CompletionCheck = ({
  done,
  label,
}: {
  done: boolean;
  label: string;
}) => {
  return (
    <div className="flex! min-w-0! items-center! gap-[var(--vs-space-1-5)]!">
      <div
        className={`
          flex!
          h-4!
          w-4!
          shrink-0!
          items-center!
          justify-center!
          rounded-[var(--vs-radius-full)]!
          ${
            done
              ? "bg-[color:var(--vs-color-status-success-surface)]! text-[color:var(--vs-color-success-600)]!"
              : "bg-[color:var(--vs-color-neutral-100)]! text-[color:var(--vs-color-text-muted)]!"
          }
        `}
      >
        <Check
          size={10}
          strokeWidth={2.2}
        />
      </div>

      <span className="truncate! text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-text-secondary)]!">
        {label}
      </span>
    </div>
  );
};

export const ProductPreviewSkeleton=
  () => {
    return (
      <section className={`${formSurfaceClassName} rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!`}>
        {/* HEADER */}
        <div className="mb-[var(--vs-space-4)]! flex! items-start! justify-between! gap-[var(--vs-space-3)]!">
          <div className="min-w-0!">
            <div className="skeleton h-3! w-20! rounded-[var(--vs-radius-md)]!" />
            <div className="skeleton mt-[var(--vs-space-1-5)]! h-4! w-32! rounded-[var(--vs-radius-md)]!" />
          </div>

          <div className="skeleton h-6! w-14! shrink-0! rounded-[var(--vs-radius-full)]!" />
        </div>

        {/* IDENTITY */}
        <div className="rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-canvas)]! p-[var(--vs-space-3)]!">
          <div className="flex! items-center! gap-[var(--vs-space-3)]!">
            <div className="skeleton h-14! w-14! shrink-0! rounded-[var(--vs-radius-xl)]!" />

            <div className="min-w-0! flex-1!">
              <div className="skeleton h-4! w-3/4! rounded-[var(--vs-radius-md)]!" />
              <div className="skeleton mt-[var(--vs-space-1-5)]! h-3! w-1/2! rounded-[var(--vs-radius-md)]!" />

              <div className="mt-[var(--vs-space-2)]! flex! gap-[var(--vs-space-1-5)]!">
                <div className="skeleton h-5! w-14! rounded-[var(--vs-radius-md)]!" />
                <div className="skeleton h-5! w-16! rounded-[var(--vs-radius-md)]!" />
              </div>
            </div>
          </div>
        </div>

        {/* DETAILS */}
        <div className="mt-[var(--vs-space-4)]! space-y-[var(--vs-space-5)]!">
          <div className="flex! justify-between! gap-[var(--vs-space-4)]!">
            <div className="skeleton h-3! w-16! rounded-[var(--vs-radius-md)]!" />
            <div className="skeleton h-4! w-24! rounded-[var(--vs-radius-md)]!" />
          </div>

          <div className="flex! justify-between! gap-[var(--vs-space-4)]!">
            <div className="skeleton h-3! w-20! rounded-[var(--vs-radius-md)]!" />
            <div className="skeleton h-4! w-20! rounded-[var(--vs-radius-md)]!" />
          </div>

          <div className="flex! justify-between! gap-[var(--vs-space-4)]!">
            <div className="skeleton h-3! w-16! rounded-[var(--vs-radius-md)]!" />
            <div className="skeleton h-4! w-14! rounded-[var(--vs-radius-md)]!" />
          </div>
        </div>

        {/* COMPLETION */}
        <div className="mt-[var(--vs-space-4)]! border-t! border-[color:var(--vs-color-border-subtle)]! pt-[var(--vs-space-4)]!">
          <div className="flex! justify-between!">
            <div>
              <div className="skeleton h-3! w-20! rounded-[var(--vs-radius-md)]!" />
              <div className="skeleton mt-[var(--vs-space-1-5)]! h-2.5! w-28! rounded-[var(--vs-radius-md)]!" />
            </div>

            <div className="skeleton h-3! w-8! rounded-[var(--vs-radius-md)]!" />
          </div>

          <div className="skeleton mt-[var(--vs-space-2-5)]! h-1.5! w-full! rounded-[var(--vs-radius-full)]!" />

          <div className="mt-[var(--vs-space-3)]! grid! grid-cols-2! gap-[var(--vs-space-2)]!">
            <div className="skeleton h-4! w-full! rounded-[var(--vs-radius-md)]!" />
            <div className="skeleton h-4! w-full! rounded-[var(--vs-radius-md)]!" />
            <div className="skeleton h-4! w-full! rounded-[var(--vs-radius-md)]!" />
            <div className="skeleton h-4! w-full! rounded-[var(--vs-radius-md)]!" />
          </div>
        </div>
      </section>
    );
  };

export default ProductPreview;