import type {
  ChangeEvent,
  RefObject,
} from "react";

import {
  Trash2,
  Upload,
  X,
} from "lucide-react";

import type { ProductImage } from "@/Pages/products/ProductsNew";
import {
  MAX_PRODUCT_IMAGES,
  selectProductImageFiles,
} from "@/lib/productImageUtils";
import Button from "@/components/ui/Button";
import ProductImageWithFallback from "@/components/products/ProductImageWithFallback";
import { revokeProductImagePreview } from "@/services/productImageAccess";

interface ProductImagesProps {
  images: ProductImage[];
  productName?: string;
  fileInputRef: RefObject<HTMLInputElement>;
  validationTargetRef: (element: HTMLElement | null) => void;
  errors: Record<string, string>;
  onChange: (
    images: ProductImage[],
  ) => void;
  onError: (message: string | null) => void;
}

const ProductImages = ({
  images,
  productName = "",
  fileInputRef,
  validationTargetRef,
  errors,
  onChange,
  onError,
}: ProductImagesProps) => {
  const addFiles = (files: File[]) => {
    const selection = selectProductImageFiles(
      images.length,
      files,
    );

    const nextImages: ProductImage[] =
      selection.acceptedFiles.map((file) => ({
        id: `${Date.now()}-${Math.random()
          .toString(36)
          .slice(2)}`,
        file,
        preview: URL.createObjectURL(file),
      }));

    if (nextImages.length > 0) {
      onChange([
        ...images,
        ...nextImages,
      ]);
    }

    onError(selection.error);
  };

  const handleFiles = (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    addFiles(files);
    event.target.value = "";
  };

  const handleRemove = (
    imageId: string,
  ) => {
    const imageToRemove = images.find(
      (image) => image.id === imageId,
    );

    revokeProductImagePreview(imageToRemove?.preview);

    onChange(
      images.filter(
        (image) => image.id !== imageId,
      ),
    );
    onError(null);
  };

  const handleClearAll = () => {
    images.forEach((image) => {
      revokeProductImagePreview(image.preview);
    });
    onChange([]);
    onError(null);
  };

  const handleDrop = (
    event: React.DragEvent<HTMLDivElement>,
  ) => {
    event.preventDefault();

    addFiles(Array.from(event.dataTransfer.files || []));
  };

  const openPicker = () => {
    fileInputRef.current?.click();
  };

  return (
    <section
      ref={validationTargetRef}
      tabIndex={-1}
      aria-labelledby="product-images-heading"
      className="rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)]! shadow-[var(--vs-shadow-utility-sm)]! focus:outline-none! focus:ring-2! focus:ring-[color:var(--vs-color-primary-500)]/40! focus:ring-offset-2! sm:p-[var(--vs-space-5)]!"
    >
      {/* HEADER */}
      <div className="mb-[var(--vs-space-4)]! flex! items-start! justify-between! gap-[var(--vs-space-3)]!">
        <div className="flex! min-w-0! items-start! gap-[var(--vs-space-3)]!">
          <div className="min-w-0!">
            <h2
              id="product-images-heading"
              className="app-section-title text-[color:var(--vs-color-text-primary)]!"
            >
              Product images
            </h2>

            <p className="mt-0.5! text-[length:var(--vs-font-size-10)]! font-medium! leading-relaxed! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-11)]!">
              Ajoutez des images nettes pour mettre votre produit en valeur.
            </p>
          </div>
        </div>

        <div className="flex! items-center! gap-[var(--vs-space-2-5)]!">
          {images.length > 0 && (
            <Button
              variant="danger"
              type="button"
              onClick={handleClearAll}
            >
              <Trash2 size={12} strokeWidth={2} />
              Delete all
            </Button>
          )}

          <span className="shrink-0! text-[length:var(--vs-font-size-10)]! font-semibold! text-[color:var(--vs-color-text-muted)]!">
            {images.length}/{MAX_PRODUCT_IMAGES}
          </span>
        </div>
      </div>

      {/* DROPZONE */}
      {images.length === 0 && (
        <div
          onDragOver={(event) =>
            event.preventDefault()
          }
          onDrop={handleDrop}
          onClick={openPicker}
          className="
            group!
            cursor-pointer!
            rounded-[var(--vs-radius-2xl)]!
            border!
            border-dashed!
            border-[color:var(--vs-color-border-strong)]!
            bg-[color:var(--vs-color-surface-canvas)]!
            px-[var(--vs-space-4)]!
            py-[var(--vs-space-6)]!
            text-center!
            transition!
            duration-150!
            hover:border-[color:var(--vs-color-primary-300)]!
            hover:bg-[color:var(--vs-color-state-selected-surface)]/40!
          "
        >
          <Button
            variant="secondary"
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              openPicker();
            }}
            className="mt-[var(--vs-space-3)]!"
          >
            <Upload
              size={13}
              strokeWidth={1.9}
            />
            Choose files
          </Button>
          <p className="mt-[var(--vs-space-3)]! text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-neutral-700)]! sm:text-[length:var(--vs-font-size-12)]!">
            Cliquez pour sélectionner des images ou faites-les glisser ici.
          </p>

          <p className="mt-[var(--vs-space-1)]! text-[length:var(--vs-font-size-10)]! font-medium! text-[color:var(--vs-color-text-muted)]!">
            PNG, JPG ou WebP — 3 Mio maximum après compression
          </p>
        </div>
      )}

      {/* INPUT */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple
        aria-invalid={Boolean(errors.images)}
        aria-describedby={
          errors.images ? "product-images-error" : undefined
        }
        onChange={handleFiles}
        className="hidden!"
      />

      {/* ERROR */}
      {errors.images && (
        <p
          id="product-images-error"
          className="mt-[var(--vs-space-2)]! text-[length:var(--vs-font-size-10)]! font-medium! text-[color:var(--vs-color-danger-600)]!"
        >
          {errors.images}
        </p>
      )}

      {/* PREVIEWS */}
      {images.length > 0 && (
        <div className="mt-[var(--vs-space-4)]! grid! grid-cols-2! gap-[var(--vs-space-2)]! sm:grid-cols-4!">
          {images.map(
            (image, index) => (
              <div
                key={image.id}
                className="min-w-0!"
              >
                <div className="group! relative! aspect-square! overflow-hidden! rounded-[var(--vs-radius-xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-canvas)]!">
                  <ProductImageWithFallback
                    src={image.preview}
                    productName={productName}
                    alt={`${productName || "Produit"} — image ${index + 1}`}
                    imageClassName="h-full! w-full! object-cover!"
                    fallbackClassName="flex! h-full! w-full! items-center! justify-center! bg-[color:var(--vs-color-neutral-100)]! text-lg! font-semibold! text-[color:var(--vs-color-text-secondary)]!"
                  />

                  {/* INDEX */}
                  <div className="absolute! left-2! top-2! rounded-[var(--vs-radius-md)]! bg-[color:var(--vs-color-palette-black)]/55! px-[var(--vs-space-1-5)]! py-0.5! text-[length:var(--vs-font-size-9)]! font-semibold! text-[color:var(--vs-color-neutral-0)]!">
                    {index + 1}
                  </div>

                  {/* REMOVE INDIVIDUAL IMAGE */}
                  <button
                    type="button"
                    onClick={() =>
                      handleRemove(
                        image.id,
                      )
                    }
                    aria-label={`Remove image ${index + 1}`}
                    className="
                    absolute!
                    right-2!
                    top-2!
                    flex!
                    h-7!
                    w-7!
                    items-center!
                    justify-center!
                    rounded-[var(--vs-radius-md)]!
                    bg-[color:var(--vs-color-neutral-0)]/95!
                    text-[color:var(--vs-color-neutral-600)]!
                    opacity-100!
                    shadow-[var(--vs-shadow-utility-sm)]!
                    transition!
                    duration-150!
                    hover:bg-[color:var(--vs-color-status-error-surface)]!
                    hover:text-[color:var(--vs-color-danger-600)]!
                    sm:opacity-0!
                    sm:group-hover:opacity-100!
                  "
                  >
                    <X
                      size={13}
                      strokeWidth={2}
                    />
                  </button>
                </div>
                {image.previewError && (
                  <p
                    role="status"
                    className="mt-[var(--vs-space-1)]! text-[length:var(--vs-font-size-9)]! font-medium! leading-tight! text-[color:var(--vs-color-danger-600)]!"
                  >
                    {image.previewError}
                  </p>
                )}
              </div>
            ),
          )}
        </div>
      )}

      {/* INFO & ADD MORE */}
      <div className="mt-[var(--vs-space-3)]! flex! flex-wrap! items-center! justify-between! gap-[var(--vs-space-2)]!">
        <p className="text-[length:var(--vs-font-size-10)]! font-medium! text-[color:var(--vs-color-text-muted)]!">
          {images.length >= MAX_PRODUCT_IMAGES
            ? `Limite atteinte : ${MAX_PRODUCT_IMAGES} images maximum par produit.`
            : "La première image sera utilisée comme couverture du produit."}
        </p>

        {images.length > 0 && (
          <Button
            variant="secondary"
            type="button"
            onClick={openPicker}
            disabled={
              images.length >= MAX_PRODUCT_IMAGES
            }
            className="shrink-0!"
          >
            Ajouter d’autres images
          </Button>
        )}
      </div>
    </section>
  );
};

export default ProductImages;

/* =========================================================
   SKELETON
========================================================= */

export const ProductImagesSkeleton = () => {
  return (
    <section className="rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
      <div className="mb-[var(--vs-space-4)]! flex! items-start! gap-[var(--vs-space-3)]!">
        <div className="skeleton! h-9! w-9! shrink-0! rounded-[var(--vs-radius-xl)]!" />

        <div className="min-w-0! flex-1!">
          <div className="skeleton! h-4! w-28! rounded-[var(--vs-radius-md)]!" />
          <div className="skeleton! mt-[var(--vs-space-1-5)]! h-3! w-64! max-w-full! rounded-[var(--vs-radius-md)]!" />
        </div>
      </div>

      <div className="skeleton! h-40! w-full! rounded-[var(--vs-radius-2xl)]!" />

      <div className="mt-[var(--vs-space-4)]! grid! grid-cols-2! gap-[var(--vs-space-2)]! sm:grid-cols-4!">
        <div className="skeleton! aspect-square! rounded-[var(--vs-radius-xl)]!" />
        <div className="skeleton! aspect-square! rounded-[var(--vs-radius-xl)]!" />
        <div className="skeleton! aspect-square! rounded-[var(--vs-radius-xl)]!" />
        <div className="skeleton! aspect-square! rounded-[var(--vs-radius-xl)]!" />
      </div>
    </section>
  );
};