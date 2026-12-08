import {
  Check,
  FileText,
  X,
  Box,
  Tag,
  Package,
  Layers3,
} from "lucide-react";
import {
  useEffect,
  useRef,
  type KeyboardEvent,
} from "react";

import type {
  ProductFormData,
  ProductImage,
} from "@/Pages/products/ProductsNew";
import Button from "@/components/ui/Button";
import { parseProductPrice } from "@/Pages/products/productValidation";
import ProductImageWithFallback from "@/components/products/ProductImageWithFallback";

interface Props {
  form: ProductFormData;
  images: ProductImage[];
  digitalFile: File | null;
  isCreating: boolean;
  isEditing: boolean;
  onClose: () => void;
  onCreate: () => void;
}

const ProductReviewModal = ({
  form,
  images,
  digitalFile,
  isCreating,
  isEditing,
  onClose,
  onCreate,
}: Props) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const formatPrice = (value: string) => {
    const amount = parseProductPrice(value);
    return amount === null
      ? "0 XOF"
      : `${amount.toLocaleString("fr-FR")} XOF`;
  };
  const price = formatPrice(form.price);
  const comparePrice = form.comparePrice.trim()
    ? formatPrice(form.comparePrice)
    : null;

  const isPhysical = form.productType === "physical";

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    closeButtonRef.current?.focus();

    return () => {
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, []);

  const handleDialogKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      if (!isCreating) {
        onClose();
      }
      return;
    }

    if (event.key !== "Tab") {
      return;
    }

    const focusableElements = Array.from(
      dialogRef.current?.querySelectorAll<HTMLElement>(
        "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])",
      ) ?? [],
    ).filter((element) => element.offsetParent !== null);
    const firstElement = focusableElements[0];
    const lastElement = focusableElements.at(-1);

    if (!firstElement || !lastElement) {
      event.preventDefault();
      dialogRef.current?.focus();
    } else if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
    } else if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
    }
  };

  return (
    <div className="fixed! inset-0! z-[100]! flex! items-center! justify-center! bg-[color:var(--vs-color-palette-black)]/45! p-[var(--vs-space-3)]! backdrop-blur-sm! sm:p-[var(--vs-space-5)]!">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-review-title"
        aria-describedby="product-review-description"
        onKeyDown={handleDialogKeyDown}
        className="flex! max-h-[92vh]! w-full! max-w-3xl! flex-col! overflow-hidden! rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! shadow-[var(--vs-shadow-utility-2xl)]!"
      >
        {/* =====================================================
            HEADER
        ===================================================== */}

        <div className="flex! items-center! justify-between! border-b! border-[color:var(--vs-color-border-default)]! px-[var(--vs-space-4)]! py-[var(--vs-space-4)]! sm:px-[var(--vs-space-6)]!">
          <div className="min-w-0!">
          

            <h2
              id="product-review-title"
              className="mt-0.5! text-base! font-bold! tracking-tight! text-[color:var(--vs-color-text-primary)]! sm:text-lg!"
            >
              Vérifier le produit
            </h2>

            <p
              id="product-review-description"
              className="mt-[var(--vs-space-1)]! text-[length:var(--vs-font-size-11)]! font-medium! text-[color:var(--vs-color-text-secondary)]!"
            >
              {isEditing
                ? "Vérifiez les changements avant de les enregistrer."
                : "Vérifiez les changements avant de les enregistrer."}
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            disabled={isCreating}
            aria-label="Fermer la vérification du produit"
            className="flex! h-8! w-8! shrink-0! items-center! justify-center! rounded-[var(--vs-radius-lg)]! text-[color:var(--vs-color-text-muted)]! transition-colors! hover:bg-[color:var(--vs-color-neutral-100)]! hover:text-[color:var(--vs-color-neutral-700)]! disabled:opacity-50!"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        {/* =====================================================
            CONTENT
        ===================================================== */}

        <div className="min-h-0! flex-1! overflow-y-auto! px-[var(--vs-space-4)]! py-[var(--vs-space-4)]! sm:px-[var(--vs-space-6)]! sm:py-[var(--vs-space-5)]!">
          {/* ===================================================
              PRODUCT HERO
          =================================================== */}

          <div className="grid! grid-cols-1! gap-[var(--vs-space-4)]! sm:grid-cols-[180px_minmax(0,1fr)]!">
            {/* IMAGE */}

            <div className="overflow-hidden! rounded-[var(--vs-radius-xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-subtle)]!">
              <div className="aspect-square!">
                <ProductImageWithFallback
                  src={images[0]?.preview}
                  productName={form.productName}
                  alt={form.productName || "Produit"}
                  imageClassName="h-full! w-full! object-cover!"
                  fallbackClassName="flex! h-full! w-full! items-center! justify-center! bg-[color:var(--vs-color-neutral-100)]! text-3xl! font-semibold! text-[color:var(--vs-color-text-secondary)]!"
                />
              </div>

              {images.length > 1 && (
                <div className="border-t! border-[color:var(--vs-color-border-default)]! px-[var(--vs-space-3)]! py-[var(--vs-space-2)]!">
                  <span className="text-[length:var(--vs-font-size-10)]! font-semibold! text-[color:var(--vs-color-text-secondary)]!">
                    {images.length} product images
                  </span>
                </div>
              )}
            </div>

            {/* PRODUCT INFO */}

            <div className="min-w-0! rounded-[var(--vs-radius-xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-subtle)]/60! p-[var(--vs-space-4)]!">
              <div className="flex! flex-wrap! items-center! gap-[var(--vs-space-2)]!">
                <span className="rounded-[var(--vs-radius-full)]! bg-[color:var(--vs-color-status-info-surface)]! px-[var(--vs-space-2-5)]! py-[var(--vs-space-1)]! text-[length:var(--vs-font-size-9)]! font-bold! uppercase! tracking-wide! text-[color:var(--vs-color-action-link-text)]!">
                  {form.category}
                </span>

                <span className="inline-flex! items-center! gap-[var(--vs-space-1)]! rounded-[var(--vs-radius-full)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! px-[var(--vs-space-2-5)]! py-[var(--vs-space-1)]! text-[length:var(--vs-font-size-9)]! font-bold! capitalize! text-[color:var(--vs-color-neutral-600)]!">
                  {isPhysical ? (
                    <Box size={10} />
                  ) : (
                    <FileText size={10} />
                  )}

                  {form.productType}
                </span>

                <span className="rounded-[var(--vs-radius-full)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! px-[var(--vs-space-2-5)]! py-[var(--vs-space-1)]! text-[length:var(--vs-font-size-9)]! font-bold! capitalize! text-[color:var(--vs-color-neutral-600)]!">
                  {form.status}
                </span>
              </div>

              <h3 className="mt-[var(--vs-space-3)]! line-clamp-2! text-lg! font-bold! tracking-tight! text-[color:var(--vs-color-text-primary)]!">
                {form.productName || "Nom du produit"}
              </h3>

              {form.brand && (
                <p className="mt-[var(--vs-space-1)]! text-xs! font-medium! text-[color:var(--vs-color-text-secondary)]!">
                  {form.brand}
                </p>
              )}

              <div className="mt-[var(--vs-space-4)]! flex! flex-wrap! items-end! gap-[var(--vs-space-2)]!">
                <span className="text-xl! font-extrabold! tracking-tight! text-[color:var(--vs-color-text-primary)]!">
                  {price}
                </span>

                {comparePrice && (
                  <span className="pb-0.5! text-xs! font-medium! text-[color:var(--vs-color-text-muted)]! line-through!">
                    {comparePrice}
                  </span>
                )}
              </div>

              <div className="mt-[var(--vs-space-4)]! flex! items-center! gap-[var(--vs-space-2)]! text-[length:var(--vs-font-size-10)]! font-medium! text-[color:var(--vs-color-text-secondary)]!">
                {isPhysical ? (
                  <>
                    <Package
                      size={12}
                      className="text-[color:var(--vs-color-text-muted)]!"
                    />
                    <span>
                      {form.trackInventory
                        ? `${form.stock || 0} unités en stock`
                        : "Stock non suivi"}
                    </span>
                  </>
                ) : (
                  <>
                    <FileText
                      size={12}
                      className="text-[color:var(--vs-color-text-muted)]!"
                    />
                    <span>Livraison numérique</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* ===================================================
              DETAILS
          =================================================== */}

          <div className="mt-[var(--vs-space-5)]!">
            <div className="mb-[var(--vs-space-2-5)]! flex! items-center! gap-[var(--vs-space-2)]!">
              <div className="flex! h-6! w-6! items-center! justify-center! rounded-[var(--vs-radius-lg)]! bg-[color:var(--vs-color-neutral-900)]! text-[color:var(--vs-color-neutral-0)]!">
                <Layers3 size={12} />
              </div>

              <h3 className="text-xs! font-bold! text-[color:var(--vs-color-text-primary)]!">
                Product details
              </h3>
            </div>

            <div className="grid! grid-cols-1! gap-[var(--vs-space-2)]! sm:grid-cols-2!">
              <ReviewItem
                label="Référence"
                value={form.sku || "Non renseignée"}
              />

              <ReviewItem
                label="Catégorie"
                value={form.category}
              />

              <ReviewItem
                label="Type"
                value={form.productType}
              />

              <ReviewItem
                label="Statut"
                value={form.status}
              />
            </div>
          </div>

          {/* ===================================================
              DESCRIPTION
          =================================================== */}

          {form.description && (
            <div className="mt-[var(--vs-space-5)]!">
              <div className="mb-[var(--vs-space-2-5)]! flex! items-center! gap-[var(--vs-space-2)]!">
                <div className="flex! h-6! w-6! items-center! justify-center! rounded-[var(--vs-radius-lg)]! bg-[color:var(--vs-color-neutral-900)]! text-[color:var(--vs-color-neutral-0)]!">
                  <Tag size={12} />
                </div>

                <h3 className="text-xs! font-bold! text-[color:var(--vs-color-text-primary)]!">
                  Description
                </h3>
              </div>

              <div className="rounded-[var(--vs-radius-xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-subtle)]/60! p-[var(--vs-space-3)]!">
                <p className="whitespace-pre-wrap! text-xs! leading-relaxed! text-[color:var(--vs-color-neutral-600)]!">
                  {form.description}
                </p>
              </div>
            </div>
          )}

          {/* ===================================================
              OPTIONS
          =================================================== */}

          {form.hasOptions &&
            form.optionValues.some(
              (value) => value.trim() !== "",
            ) && (
              <div className="mt-[var(--vs-space-5)]!">
                <div className="mb-[var(--vs-space-2-5)]! flex! items-center! gap-[var(--vs-space-2)]!">
                  <div className="flex! h-6! w-6! items-center! justify-center! rounded-[var(--vs-radius-lg)]! bg-[color:var(--vs-color-neutral-900)]! text-[color:var(--vs-color-neutral-0)]!">
                    <Tag size={12} />
                  </div>

                  <h3 className="text-xs! font-bold! text-[color:var(--vs-color-text-primary)]!">
                    {form.optionName}
                  </h3>
                </div>

                <div className="flex! flex-wrap! gap-[var(--vs-space-1-5)]!">
                  {form.optionValues
                    .filter(
                      (value) => value.trim() !== "",
                    )
                    .map((value, index) => (
                      <span
                        key={`${value}-${index}`}
                        className="rounded-[var(--vs-radius-lg)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! px-[var(--vs-space-2-5)]! py-[var(--vs-space-1-5)]! text-[length:var(--vs-font-size-10)]! font-semibold! text-[color:var(--vs-color-neutral-600)]!"
                      >
                        {value}
                      </span>
                    ))}
                </div>
              </div>
            )}

          {/* ===================================================
              SHIPPING
          =================================================== */}

          {isPhysical && (
            <div className="mt-[var(--vs-space-5)]!">
              <div className="mb-[var(--vs-space-2-5)]! flex! items-center! gap-[var(--vs-space-2)]!">
                <div className="flex! h-6! w-6! items-center! justify-center! rounded-[var(--vs-radius-lg)]! bg-[color:var(--vs-color-neutral-900)]! text-[color:var(--vs-color-neutral-0)]!">
                  <Package size={12} />
                </div>

                <h3 className="text-xs! font-bold! text-[color:var(--vs-color-text-primary)]!">
                  Inventory & shipping
                </h3>
              </div>

              <div className="grid! grid-cols-1! gap-[var(--vs-space-2)]! sm:grid-cols-2!">
                <ReviewItem
                  label="Stock"
                  value={
                    form.trackInventory
                      ? `${form.stock || 0} unités`
                      : "Non suivi"
                  }
                />

                <ReviewItem
                  label="Poids"
                  value={
                    form.weight
                      ? `${form.weight} kg`
                      : "Non renseigné"
                  }
                />

                <ReviewItem
                  label="Longueur"
                  value={
                    form.length
                      ? `${form.length}`
                      : "Non renseignée"
                  }
                />

                <ReviewItem
                  label="Largeur"
                  value={
                    form.width
                      ? `${form.width}`
                      : "Non renseignée"
                  }
                />
              </div>
            </div>
          )}

          {/* ===================================================
              DIGITAL FILE
          =================================================== */}

          {!isPhysical && digitalFile && (
            <div className="mt-[var(--vs-space-5)]!">
              <div className="mb-[var(--vs-space-2-5)]! flex! items-center! gap-[var(--vs-space-2)]!">
                <div className="flex! h-6! w-6! items-center! justify-center! rounded-[var(--vs-radius-lg)]! bg-[color:var(--vs-color-neutral-900)]! text-[color:var(--vs-color-neutral-0)]!">
                  <FileText size={12} />
                </div>

                <h3 className="text-xs! font-bold! text-[color:var(--vs-color-text-primary)]!">
                  Fichier numérique
                </h3>
              </div>

              <div className="flex! items-center! gap-[var(--vs-space-3)]! rounded-[var(--vs-radius-xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-subtle)]/60! p-[var(--vs-space-3)]!">
                <div className="flex! h-9! w-9! shrink-0! items-center! justify-center! rounded-[var(--vs-radius-lg)]! bg-[color:var(--vs-color-surface-card)]! text-[color:var(--vs-color-text-secondary)]!">
                  <FileText size={16} />
                </div>

                <div className="min-w-0!">
                  <p className="truncate! text-xs! font-bold! text-[color:var(--vs-color-text-primary)]!">
                    {digitalFile.name}
                  </p>

                  <p className="mt-0.5! text-[length:var(--vs-font-size-10)]! font-medium! text-[color:var(--vs-color-text-muted)]!">
                    {(
                      digitalFile.size /
                      1024 /
                      1024
                    ).toFixed(2)}{" "}
                    MB
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* =====================================================
            FOOTER
        ===================================================== */}

        <div className="flex! flex-col-reverse! gap-[var(--vs-space-2)]! border-t! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-3)]! sm:flex-row! sm:justify-end! sm:px-[var(--vs-space-6)]! sm:py-[var(--vs-space-4)]!">
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={isCreating}
            className="w-full! sm:w-auto!"
          >
            Retour
          </Button>

          <Button
            variant="primary"
            type="button"
            onClick={onCreate}
            disabled={isCreating}
            className="w-full! sm:w-auto!"
          >
            {isCreating ? (
              <>
                <span className="h-3.5! w-3.5! animate-spin! rounded-[var(--vs-radius-full)]! border-2! border-[color:var(--vs-color-neutral-0)]/30! border-t-white!" />
                {isEditing ? "Enregistrement..." : "Creating..."}
              </>
            ) : (
              <>
                <Check size={14} />
                {isEditing ? "Enregistrer les modifications" : "Créer le produit"}
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

interface ReviewItemProps {
  label: string;
  value: string;
}

const ReviewItem = ({
  label,
  value,
}: ReviewItemProps) => {
  return (
    <div className="min-w-0! rounded-[var(--vs-radius-xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-subtle)]/60! p-[var(--vs-space-3)]!">
      <p className="text-[length:var(--vs-font-size-9)]! font-bold! uppercase! tracking-[0.1em]! text-[color:var(--vs-color-text-muted)]!">
        {label}
      </p>

      <p className="mt-[var(--vs-space-1)]! truncate! text-xs! font-bold! capitalize! text-[color:var(--vs-color-text-primary)]!">
        {value}
      </p>
    </div>
  );
};

export default ProductReviewModal;