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
      className="rounded-2xl! border! border-gray-200! bg-white! p-4! shadow-sm! focus:outline-none! focus:ring-2! focus:ring-blue-500/40! focus:ring-offset-2! sm:p-5!"
    >
      {/* HEADER */}
      <div className="mb-4! flex! items-start! justify-between! gap-3!">
        <div className="flex! min-w-0! items-start! gap-3!">
          <div className="min-w-0!">
            <h2
              id="product-images-heading"
              className="app-section-title text-gray-900!"
            >
              Product images
            </h2>

            <p className="mt-0.5! text-[10px]! font-medium! leading-relaxed! text-gray-500! sm:text-[11px]!">
              Ajoutez des images nettes pour mettre votre produit en valeur.
            </p>
          </div>
        </div>

        <div className="flex! items-center! gap-2.5!">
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

          <span className="shrink-0! text-[10px]! font-semibold! text-gray-400!">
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
            rounded-2xl!
            border!
            border-dashed!
            border-gray-300!
            bg-[#fafafa]!
            px-4!
            py-6!
            text-center!
            transition!
            duration-150!
            hover:border-blue-300!
            hover:bg-blue-50/40!
          "
        >
          <Button
            variant="secondary"
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              openPicker();
            }}
            className="mt-3!"
          >
            <Upload
              size={13}
              strokeWidth={1.9}
            />
            Choose files
          </Button>
          <p className="mt-3! text-[11px]! font-semibold! text-gray-700! sm:text-[12px]!">
            Cliquez pour sélectionner des images ou faites-les glisser ici.
          </p>

          <p className="mt-1! text-[10px]! font-medium! text-gray-400!">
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
          className="mt-2! text-[10px]! font-medium! text-red-600!"
        >
          {errors.images}
        </p>
      )}

      {/* PREVIEWS */}
      {images.length > 0 && (
        <div className="mt-4! grid! grid-cols-2! gap-2! sm:grid-cols-4!">
          {images.map(
            (image, index) => (
              <div
                key={image.id}
                className="min-w-0!"
              >
                <div className="group! relative! aspect-square! overflow-hidden! rounded-xl! border! border-gray-200! bg-[#fafafa]!">
                  <ProductImageWithFallback
                    src={image.preview}
                    productName={productName}
                    alt={`${productName || "Produit"} — image ${index + 1}`}
                    imageClassName="h-full! w-full! object-cover!"
                    fallbackClassName="flex! h-full! w-full! items-center! justify-center! bg-gray-100! text-lg! font-semibold! text-gray-500!"
                  />

                  {/* INDEX */}
                  <div className="absolute! left-2! top-2! rounded-md! bg-black/55! px-1.5! py-0.5! text-[9px]! font-semibold! text-white!">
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
                    rounded-md!
                    bg-white/95!
                    text-gray-600!
                    opacity-100!
                    shadow-sm!
                    transition!
                    duration-150!
                    hover:bg-red-50!
                    hover:text-red-600!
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
                    className="mt-1! text-[9px]! font-medium! leading-tight! text-red-600!"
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
      <div className="mt-3! flex! flex-wrap! items-center! justify-between! gap-2!">
        <p className="text-[10px]! font-medium! text-gray-400!">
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
    <section className="rounded-2xl! border! border-gray-200! bg-white! p-4! sm:p-5!">
      <div className="mb-4! flex! items-start! gap-3!">
        <div className="skeleton! h-9! w-9! shrink-0! rounded-xl!" />

        <div className="min-w-0! flex-1!">
          <div className="skeleton! h-4! w-28! rounded-md!" />
          <div className="skeleton! mt-1.5! h-3! w-64! max-w-full! rounded-md!" />
        </div>
      </div>

      <div className="skeleton! h-40! w-full! rounded-2xl!" />

      <div className="mt-4! grid! grid-cols-2! gap-2! sm:grid-cols-4!">
        <div className="skeleton! aspect-square! rounded-xl!" />
        <div className="skeleton! aspect-square! rounded-xl!" />
        <div className="skeleton! aspect-square! rounded-xl!" />
        <div className="skeleton! aspect-square! rounded-xl!" />
      </div>
    </section>
  );
};