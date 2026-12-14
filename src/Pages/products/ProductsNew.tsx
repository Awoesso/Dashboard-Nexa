import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { AlertCircle, Store } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import Button from "@/components/ui/Button";

import {
  createProductWithAssets,
  getProductForEdit,
  StoreSetupRequiredError,
  updateProductWithAssets,
  type EditableProduct,
  type ProductImageBucket,
  type ProductFileRecord,
} from "@/services/productsService";
import { revokeProductImagePreview } from "@/services/productImageAccess";

import ProductHeader from "@/Pages/products/ProductHeader";
import ProductDetails from "@/Pages/products/ProductDetails";
import ProductPricing from "@/Pages/products/ProductPricing";
import ProductInventory from "@/Pages/products/ProductInventory";
import ProductShipping from "@/Pages/products/ProductShipping";
import ProductOptions from "@/Pages/products/ProductOptions";
import ProductImages from "@/Pages/products/ProductImages";
import DigitalFileUpload from "@/Pages/products/DigitalFileUpload";
import ProductPreview from "@/Pages/products/ProductPreview";
import ProductPublication from "@/Pages/products/ProductPublication";
import ProductActions from "@/Pages/products/ProductActions";
import ProductReviewModal from "@/Pages/products/ProductReviewModal";
import {
  COMPARE_PRICE_INVALID_FORMAT_MESSAGE,
  parseProductPrice,
  PRICE_INVALID_FORMAT_MESSAGE,
  validateProductForm,
} from "@/Pages/products/productValidation";

/* =========================================================
   TYPES
========================================================= */

export type ProductType =
  | "physical"
  | "digital";

export type ProductStatus =
  | "published"
  | "draft"
  | "archived";

export interface ProductImage {
  id: string;
  file?: File;
  storagePath?: string;
  storageBucket?: ProductImageBucket;
  preview: string;
  previewError?: string;
}

export interface ProductFormData {
  productType: ProductType;
  status: ProductStatus;

  productName: string;
  brand: string;
  category: string;
  description: string;

  price: string;
  comparePrice: string;

  sku: string;

  trackInventory: boolean;
  stock: string;

  weight: string;
  length: string;
  width: string;
  height: string;

  hasOptions: boolean;
  optionName: string;
  optionValues: string[];
}

interface ProductsNewProps {
  presentation?: "page" | "modal";
  onCreated?: () => void;
  /** En modale : ferme la fenêtre. En page : non fourni, le lien Annuler sert de repli. */
  onCancel?: () => void;
  onFormStateChange?: (state: {
    isDirty: boolean;
    isSubmitting: boolean;
  }) => void;
}

/* =========================================================
   CONSTANTS
========================================================= */

const INITIAL_FORM: ProductFormData = {
  productType: "physical",
  status: "published",

  productName: "",
  brand: "",
  category: "",
  description: "",

  price: "",
  comparePrice: "",

  sku: "",

  trackInventory: true,
  stock: "0",

  weight: "",
  length: "",
  width: "",
  height: "",

  hasOptions: false,
  optionName: "Couleur",
  optionValues: [""],
};

/* =========================================================
   COMPONENT
========================================================= */

const ProductsNew = ({
  presentation = "page",
  onCreated,
  onCancel,
  onFormStateChange,
}: ProductsNewProps) => {
  const navigate = useNavigate();
  const routeParams = useParams<{ productId: string }>();
  const productId = presentation === "modal" ? undefined : routeParams.productId;
  const isEditing = Boolean(productId);
  const isModalPresentation = presentation === "modal";

  /* =======================================================
     REFS
  ======================================================= */

  const fileInputRef =
    useRef<HTMLInputElement>(null);

  const digitalFileInputRef =
    useRef<HTMLInputElement>(null);

  const formRef =
    useRef<HTMLFormElement>(null);
  const imagesValidationTargetRef =
    useRef<HTMLElement | null>(null);
  const digitalFileValidationTargetRef =
    useRef<HTMLElement | null>(null);
  const pendingValidationFocus =
    useRef(false);

  const imagesRef =
    useRef<ProductImage[]>([]);
  const inventoryEdits = useRef({
    trackInventory: false,
    stock: false,
  });

  /* =======================================================
     UI STATE
  ======================================================= */

  const [loadedProductId, setLoadedProductId] =
    useState<string | null>(null);
  const [loadFailure, setLoadFailure] =
    useState<{ productId: string; message: string } | null>(null);
  const loadError =
    loadFailure && loadFailure.productId === productId
      ? loadFailure.message
      : null;
  const isLoading =
    Boolean(productId && loadedProductId !== productId && !loadError);

  const [showReview, setShowReview] =
    useState(false);

  const [isCreating, setIsCreating] =
    useState(false);

  const [needsStoreSetup, setNeedsStoreSetup] =
    useState(false);

  /* =======================================================
     ASSETS
  ======================================================= */

  const [images, setImages] =
    useState<ProductImage[]>([]);

  const [digitalFile, setDigitalFile] =
    useState<File | null>(null);
  const [existingDigitalFile, setExistingDigitalFile] =
    useState<ProductFileRecord | null>(null);
  const [removeExistingDigitalFile, setRemoveExistingDigitalFile] =
    useState(false);

  /* =======================================================
     ERRORS
  ======================================================= */

  const [errors, setErrors] =
    useState<Record<string, string>>({});

  useEffect(() => {
    if (!pendingValidationFocus.current) {
      return;
    }

    pendingValidationFocus.current = false;
    const formElement = formRef.current;
    if (!formElement) {
      return;
    }

    const invalidControl = Array.from(formElement.elements).find(
      (control) => control.getAttribute("aria-invalid") === "true",
    );
    if (!(invalidControl instanceof HTMLElement)) {
      return;
    }

    const isImageInput = invalidControl === fileInputRef.current;
    const isDigitalFileInput = invalidControl === digitalFileInputRef.current;
    const target = isImageInput
      ? imagesValidationTargetRef.current
      : isDigitalFileInput
        ? digitalFileValidationTargetRef.current
        : invalidControl;
    if (!target) {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    target.scrollIntoView({
      behavior: prefersReducedMotion ? "instant" : "smooth",
      block: "center",
      inline: "nearest",
    });

    const activeElement = document.activeElement;
    const isEditingField =
      (activeElement instanceof HTMLInputElement ||
        activeElement instanceof HTMLTextAreaElement ||
        activeElement instanceof HTMLSelectElement) &&
      formElement.contains(activeElement);
    const isDisabledControl =
      (invalidControl instanceof HTMLInputElement ||
        invalidControl instanceof HTMLTextAreaElement ||
        invalidControl instanceof HTMLSelectElement) &&
      invalidControl.disabled;

    if (
      !isEditingField &&
      (isImageInput || isDigitalFileInput || !isDisabledControl)
    ) {
      target.focus({ preventScroll: true });
    }
  }, [errors]);

  /* =======================================================
     FORM
  ======================================================= */

  const [form, setForm] =
    useState<ProductFormData>(
      INITIAL_FORM,
    );
  const isDirty =
    JSON.stringify(form) !== JSON.stringify(INITIAL_FORM) ||
    images.length > 0 ||
    digitalFile !== null ||
    removeExistingDigitalFile;

  useEffect(() => {
    onFormStateChange?.({
      isDirty,
      isSubmitting: isCreating,
    });
  }, [isCreating, isDirty, onFormStateChange]);

  /* =======================================================
     KEEP IMAGE REF UPDATED
  ======================================================= */

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  const applyEditableProduct = useCallback((product: EditableProduct) => {
    imagesRef.current.forEach((image) => {
      revokeProductImagePreview(image.preview);
    });
    inventoryEdits.current = {
      trackInventory: false,
      stock: false,
    };
    const [optionName, optionValues] = Object.entries(product.options)[0] ?? [];
    setForm({
      ...INITIAL_FORM,
      productType: product.product_type,
      productName: product.name,
      brand: product.brand ?? "",
      category: product.category ?? "",
      description: product.description ?? "",
      price: String(product.price),
      comparePrice:
        product.compare_price === null
          ? ""
          : String(product.compare_price),
      sku: product.sku ?? "",
      weight: product.weight === null ? "" : String(product.weight),
      length: product.length === null ? "" : String(product.length),
      width: product.width === null ? "" : String(product.width),
      height: product.height === null ? "" : String(product.height),
      hasOptions: Boolean(optionName && optionValues?.length),
      optionName: optionName || INITIAL_FORM.optionName,
      optionValues: optionValues?.length ? optionValues : INITIAL_FORM.optionValues,
      status: product.status,
      trackInventory: product.track_inventory,
      stock: String(product.stock_quantity),
    });
    setExistingDigitalFile(product.digital_file);
    setRemoveExistingDigitalFile(false);
    setDigitalFile(null);
    setImages(
      product.images.map((image) => ({
        id: image.id,
        storagePath: image.storage_path,
        storageBucket: image.storage_bucket,
        preview: image.preview_url,
        previewError: image.preview_error,
      })),
    );
  }, []);

  useEffect(() => {
    if (!productId) return;

    let active = true;
    void getProductForEdit(productId)
      .then((product) => {
        if (active) {
          applyEditableProduct(product);
          setLoadedProductId(productId);
          setLoadFailure(null);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadFailure({
            productId,
            message:
              error instanceof Error
                ? error.message
                : "Impossible de charger ce produit.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [applyEditableProduct, productId]);

  /* =======================================================
     CLEANUP PREVIEW URLS
  ======================================================= */

  useEffect(() => {
    return () => {
      imagesRef.current.forEach(
        (image) => {
          revokeProductImagePreview(image.preview);
        },
      );
    };
  }, []);

  /* =======================================================
     UPDATE FORM
  ======================================================= */

  const updateForm = <
    K extends keyof ProductFormData
  >(
    key: K,
    value: ProductFormData[K],
  ) => {
    if (key === "trackInventory" || key === "productType") {
      inventoryEdits.current.trackInventory = true;
    }
    if (key === "stock") {
      inventoryEdits.current.stock = true;
    }

    setForm((current) => ({
      ...current,
      [key]: value,
    }));

    setErrors((current) => {
      if (!current[key]) {
        return current;
      }

      const next = {
        ...current,
      };

      delete next[key];

      return next;
    });
    setNeedsStoreSetup(false);
  };

  /* =======================================================
     VALIDATION
  ======================================================= */

  const validateForm = () => {
    const nextErrors = validateProductForm(form, {
      imageError: errors.images,
      digitalFile,
      isEditing,
      existingDigitalFile: Boolean(existingDigitalFile),
      removeExistingDigitalFile,
    });

    setErrors(nextErrors);
    return nextErrors;
  };

  /* =======================================================
     REVIEW
  ======================================================= */

  const handleReview = () => {
    const nextErrors = validateForm();

    if (Object.keys(nextErrors).length > 0) {
      pendingValidationFocus.current = true;
      return;
    }

    setShowReview(true);
  };

  /* =======================================================
     FORM SUBMIT
  ======================================================= */

  const handleSubmit = (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (isCreating) {
      return;
    }

    handleReview();
  };

  /* =======================================================
     CREATE PRODUCT
  ======================================================= */

  const handleCreate = async () => {
    if (isCreating) {
      return;
    }

    /* -----------------------------------------------
       Revalidate before creation
    ----------------------------------------------- */

    const nextErrors = validateForm();

    if (Object.keys(nextErrors).length > 0) {
      setShowReview(false);
      pendingValidationFocus.current = true;
      return;
    }

    const price = parseProductPrice(form.price);
    const hasComparePrice = Boolean(form.comparePrice.trim());
    const comparePrice = hasComparePrice
      ? parseProductPrice(form.comparePrice)
      : null;

    if (price === null || (hasComparePrice && comparePrice === null)) {
      setShowReview(false);
      setErrors({
        ...(price === null
          ? { price: PRICE_INVALID_FORMAT_MESSAGE }
          : {}),
        ...(hasComparePrice && comparePrice === null
          ? { comparePrice: COMPARE_PRICE_INVALID_FORMAT_MESSAGE }
          : {}),
      });
      pendingValidationFocus.current = true;
      return;
    }

    onFormStateChange?.({
      isDirty,
      isSubmitting: true,
    });
    setIsCreating(true);

    setErrors((current) => {
      const next = {
        ...current,
      };

      delete next.submit;

      return next;
    });

    try {
      /* ---------------------------------------------
         PRICE
      --------------------------------------------- */

      const dimensionValue = (value: string) =>
        value.trim() ? Number(value) : null;
      const optionValues = form.optionValues
        .map((value) => value.trim())
        .filter(Boolean);

      const productData = {
        name: form.productName.trim(),
        brand: form.brand.trim() || null,
        sku: form.sku.trim() || null,

        description:
          form.description.trim() ||
          null,

        category:
          form.category.trim() ||
          null,

        price,

        compare_price:
          comparePrice,

        weight: dimensionValue(form.weight),
        length: dimensionValue(form.length),
        width: dimensionValue(form.width),
        height: dimensionValue(form.height),
        options: form.hasOptions
          ? { [form.optionName.trim()]: optionValues }
          : {},

        currency: "XOF",

        status: form.status,
        product_type: form.productType,
        ...(!isEditing || inventoryEdits.current.trackInventory
          ? {
              track_inventory:
                form.productType === "physical" && form.trackInventory,
            }
          : {}),
        ...(!isEditing || inventoryEdits.current.stock
          ? {
              stock_quantity:
                form.productType === "physical"
                  ? Number(form.stock)
                  : 0,
            }
          : {}),
      };

      const assets = {
        images: images.flatMap((image) =>
          image.file ? [image.file] : [],
        ),
        keepImageStoragePaths: images.flatMap((image) =>
          image.storagePath ? [image.storagePath] : [],
        ),
        digitalFile:
          form.productType === "digital"
            ? digitalFile
            : null,
        removeDigitalFile:
          form.productType !== "digital" || removeExistingDigitalFile,
      };

      if (productId) {
        const result = await updateProductWithAssets(
          productId,
          productData,
          assets,
        );

        if (result.warning) {
          setErrors({ submit: result.warning });
          setShowReview(false);
          const refreshedProduct = await getProductForEdit(productId);
          applyEditableProduct(refreshedProduct);
          return;
        }
      } else {
        await createProductWithAssets(productData, assets);
      }

      /* ---------------------------------------------
         SUCCESS
      --------------------------------------------- */

      setShowReview(false);

      if (onCreated) {
        onCreated();
      } else {
        navigate("/dashboard/marketplace");
      }
    } catch (error) {
      console.error(
        "Save product failed:",
        error,
      );

      const message =
        error instanceof Error
          ? error.message
          : "Impossible de créer le produit.";

      setNeedsStoreSetup(error instanceof StoreSetupRequiredError);
      setErrors({
        submit: message,
      });

      setShowReview(false);
    } finally {
      setIsCreating(false);
      onFormStateChange?.({
        isDirty,
        isSubmitting: false,
      });
    }
  };

  /* =======================================================
     IMAGES
  ======================================================= */

  const handleImagesChange = (
    nextImages: ProductImage[],
  ) => {
    setImages(nextImages);

    setErrors((current) => {
      if (!current.images) {
        return current;
      }

      const next = {
        ...current,
      };

      delete next.images;

      return next;
    });
  };

  const handleImageError = (message: string | null) => {
    setErrors((current) => {
      const next = { ...current };
      if (message) {
        next.images = message;
      } else {
        delete next.images;
      }
      return next;
    });
  };

  /* =======================================================
     DIGITAL FILE
  ======================================================= */

  const handleDigitalFileChange = (
    file: File | null,
  ) => {
    setDigitalFile(file);
    if (file) {
      setRemoveExistingDigitalFile(false);
    }

    setErrors((current) => {
      if (!current.digitalFile) {
        return current;
      }

      const next = {
        ...current,
      };

      delete next.digitalFile;

      return next;
    });
  };

  /* =======================================================
     PAGE SKELETON
  ======================================================= */

  if (isLoading) {
    return (
      <ProductsNewSkeleton />
    );
  }

  if (loadError) {
    return (
      <section className="mx-auto max-w-xl p-[var(--vs-space-6)]" role="alert">
        <h1 className="app-section-title">Produit indisponible</h1>
        <p className="app-body-copy mt-[var(--vs-space-2)]">{loadError}</p>
        <Button
          variant="secondary"
          onClick={() => navigate("/dashboard/marketplace")}
          className="mt-[var(--vs-space-4)]!"
        >
          Retour au catalogue
        </Button>
      </section>
    );
  }

  /* =======================================================
     PAGE
  ======================================================= */

  return (
    <>
      <div
        className={isModalPresentation ? `
          w-full!
          px-[var(--vs-space-3)]!
          py-[var(--vs-space-3)]!
          sm:px-[var(--vs-space-5)]!
          sm:py-[var(--vs-space-5)]!
        ` : `
          min-h-screen!
          w-full!
          bg-[color:var(--vs-color-surface-canvas)]!
          px-[var(--vs-space-3)]!
          py-[var(--vs-space-3)]!
          sm:px-[var(--vs-space-4)]!
          sm:py-[var(--vs-space-5)]!
          lg:px-[var(--vs-space-6)]!
          lg:py-[var(--vs-space-6)]!
        `}
      >
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="min-w-0! animate-in!"
        >
          {/* =================================================
              HEADER
          ================================================= */}

          {!isModalPresentation && (
            <ProductHeader status={form.status} isEditing={isEditing} />
          )}

          {/* =================================================
              SUBMIT ERROR
          ================================================= */}

          {errors.submit && (
            <div
              className="
                mt-[var(--vs-space-4)]!
                flex!
                min-w-0!
                items-start!
                gap-[var(--vs-space-2-5)]!
                rounded-[var(--vs-radius-xl)]!
                border!
                border-[color:var(--vs-color-status-error-border)]!
                bg-[color:var(--vs-color-status-error-surface)]!
                px-[var(--vs-space-3-5)]!
                py-[var(--vs-space-3)]!
                text-[length:var(--vs-font-size-11)]!
                font-semibold!
                text-[color:var(--vs-color-danger-600)]!
                sm:px-[var(--vs-space-4)]!
              "
            >
              <AlertCircle
                size={15}
                strokeWidth={1.9}
                className="mt-0.5! shrink-0!"
              />

              <p className="min-w-0! flex-1!">
                {errors.submit}
              </p>

              {needsStoreSetup && (
                <button
                  type="button"
                  onClick={() => navigate("/dashboard/store")}
                  className="inline-flex! shrink-0! items-center! gap-[var(--vs-space-1-5)]! rounded-[var(--vs-radius-lg)]! border! border-[color:var(--vs-color-palette-red-300)]! bg-[color:var(--vs-color-surface-card)]! px-[var(--vs-space-3)]! py-[var(--vs-space-2)]! text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-status-error-text)]! hover:bg-[color:var(--vs-color-danger-100)]!"
                >
                  <Store size={14} />
                  Créer ma boutique
                </button>
              )}
            </div>
          )}

          {/* =================================================
              MAIN GRID
          ================================================= */}

          <div
            className="
              mt-[var(--vs-space-4)]!
              grid!
              min-w-0!
              grid-cols-1!
              gap-[var(--vs-space-4)]!
              sm:mt-[var(--vs-space-5)]!
              lg:grid-cols-[minmax(0,1fr)_320px]!
              xl:grid-cols-[minmax(0,1fr)_350px]!
              lg:gap-[var(--vs-space-5)]!
            "
          >
            {/* =================================================
                LEFT COLUMN
            ================================================= */}

            <div
              className="
                min-w-0!
                space-y-[var(--vs-space-4)]!
              "
            >
              {/* PRODUCT DETAILS */}

              <ProductDetails
                form={form}
                errors={errors}
                updateForm={
                  updateForm
                }
              />

              {/* PRICING */}

              <ProductPricing
                form={form}
                errors={errors}
                updateForm={
                  updateForm
                }
              />

              {/* PHYSICAL PRODUCT */}

              {form.productType ===
                "physical" && (
                <>
                  <ProductInventory
                    form={form}
                    errors={errors}
                    updateForm={
                      updateForm
                    }
                  />

                  <ProductShipping
                    form={form}
                    errors={errors}
                    updateForm={
                      updateForm
                    }
                  />
                </>
              )}

              {/* OPTIONS */}

              <ProductOptions
                form={form}
                errors={errors}
                updateForm={
                  updateForm
                }
              />

              {/* IMAGES */}

              <ProductImages
                images={images}
                productName={form.productName}
                fileInputRef={
                  fileInputRef
                }
                validationTargetRef={(element) => {
                  imagesValidationTargetRef.current = element;
                }}
                errors={errors}
                onChange={
                  handleImagesChange
                }
                onError={handleImageError}
              />

              {/* DIGITAL FILE */}

              {form.productType ===
                "digital" && (
                <DigitalFileUpload
                  file={
                    digitalFile
                  }
                  existingFile={
                    removeExistingDigitalFile ? null : existingDigitalFile
                  }
                  inputRef={
                    digitalFileInputRef
                  }
                  validationTargetRef={(element) => {
                    digitalFileValidationTargetRef.current = element;
                  }}
                  error={
                    errors.digitalFile
                  }
                  onChange={
                    handleDigitalFileChange
                  }
                  onRemoveExisting={() => setRemoveExistingDigitalFile(true)}
                />
              )}
            </div>

            {/* =================================================
                RIGHT COLUMN
            ================================================= */}

            <aside
              className="
                min-w-0!
                space-y-[var(--vs-space-4)]!
                lg:sticky!
                lg:top-4!
                lg:self-start!
              "
            >
              {/* PREVIEW */}

              <ProductPreview
                form={form}
                images={images}
                digitalFile={
                  digitalFile
                }
              />

              {/* PUBLICATION */}

              <ProductPublication
                status={
                  form.status
                }
                onChange={(
                  status,
                ) =>
                  updateForm(
                    "status",
                    status,
                  )
                }
              />

              {/* ACTIONS */}

              <ProductActions
                isCreating={
                  isCreating
                }
                isEditing={isEditing}
                onReview={
                  handleReview
                }
                onCancel={onCancel}
              />
            </aside>
          </div>
        </form>
      </div>

      {/* =====================================================
          REVIEW MODAL
      ===================================================== */}

      {showReview && (
        <ProductReviewModal
          form={form}
          images={images}
          digitalFile={
            digitalFile
          }
          isCreating={
            isCreating
          }
          isEditing={isEditing}
          onClose={() => {
            if (!isCreating) {
              setShowReview(
                false,
              );
            }
          }}
          onCreate={
            handleCreate
          }
        />
      )}
    </>
  );
};

/* =========================================================
   PAGE SKELETON
========================================================= */

const ProductsNewSkeleton =
  () => {
    return (
      <div
        className="
          min-h-screen!
          w-full!
          bg-[color:var(--vs-color-surface-canvas)]!
          px-[var(--vs-space-3)]!
          py-[var(--vs-space-3)]!
          sm:px-[var(--vs-space-4)]!
          sm:py-[var(--vs-space-5)]!
          lg:px-[var(--vs-space-6)]!
          lg:py-[var(--vs-space-6)]!
        "
      >
        {/* HEADER */}

        <div className="flex! min-w-0! items-center! justify-between! gap-[var(--vs-space-3)]!">
          <div className="flex! min-w-0! items-center! gap-[var(--vs-space-3)]!">
            <div className="skeleton! h-8! w-8! shrink-0! rounded-[var(--vs-radius-lg)]!" />

            <div className="min-w-0!">
              <div className="skeleton! h-3! w-24! rounded-[var(--vs-radius-md)]!" />
              <div className="skeleton! mt-[var(--vs-space-1-5)]! h-5! w-36! rounded-[var(--vs-radius-md)]!" />
            </div>
          </div>

          <div className="flex! shrink-0! gap-[var(--vs-space-2)]!">
            <div className="skeleton! h-9! w-20! rounded-[var(--vs-radius-lg)]!" />
            <div className="skeleton! h-9! w-24! rounded-[var(--vs-radius-lg)]!" />
          </div>
        </div>

        {/* GRID */}

        <div
          className="
            mt-[var(--vs-space-5)]!
            grid!
            grid-cols-1!
            gap-[var(--vs-space-4)]!
            lg:grid-cols-[minmax(0,1fr)_320px]!
            xl:grid-cols-[minmax(0,1fr)_350px]!
            lg:gap-[var(--vs-space-5)]!
          "
        >
          {/* LEFT */}

          <div className="min-w-0! space-y-[var(--vs-space-4)]!">
            <PageSkeletonCard
              titleWidth="w-28!"
              descriptionWidth="w-64!"
              rows={4}
            />

            <PageSkeletonCard
              titleWidth="w-20!"
              descriptionWidth="w-52!"
              rows={2}
            />

            <PageSkeletonCard
              titleWidth="w-24!"
              descriptionWidth="w-60!"
              rows={2}
            />

            <PageSkeletonCard
              titleWidth="w-20!"
              descriptionWidth="w-56!"
              rows={3}
            />

            <div className="rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
              <div className="flex! items-start! gap-[var(--vs-space-3)]!">
                <div className="skeleton! h-9! w-9! shrink-0! rounded-[var(--vs-radius-xl)]!" />

                <div className="min-w-0! flex-1!">
                  <div className="skeleton! h-4! w-28! rounded-[var(--vs-radius-md)]!" />
                  <div className="skeleton! mt-[var(--vs-space-1-5)]! h-3! w-64! max-w-full! rounded-[var(--vs-radius-md)]!" />
                </div>
              </div>

              <div className="skeleton! mt-[var(--vs-space-4)]! h-40! w-full! rounded-[var(--vs-radius-2xl)]!" />
            </div>
          </div>

          {/* RIGHT */}

          <div className="min-w-0! space-y-[var(--vs-space-4)]!">
            <div className="rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
              <div className="flex! items-start! justify-between!">
                <div>
                  <div className="skeleton! h-3! w-20! rounded-[var(--vs-radius-md)]!" />
                  <div className="skeleton! mt-[var(--vs-space-1-5)]! h-4! w-32! rounded-[var(--vs-radius-md)]!" />
                </div>

                <div className="skeleton! h-6! w-14! rounded-[var(--vs-radius-full)]!" />
              </div>

              <div className="skeleton! mt-[var(--vs-space-4)]! h-20! w-full! rounded-[var(--vs-radius-2xl)]!" />

              <div className="mt-[var(--vs-space-4)]! space-y-[var(--vs-space-4)]!">
                <div className="flex! justify-between!">
                  <div className="skeleton! h-3! w-16! rounded-[var(--vs-radius-md)]!" />
                  <div className="skeleton! h-3! w-24! rounded-[var(--vs-radius-md)]!" />
                </div>

                <div className="flex! justify-between!">
                  <div className="skeleton! h-3! w-20! rounded-[var(--vs-radius-md)]!" />
                  <div className="skeleton! h-3! w-20! rounded-[var(--vs-radius-md)]!" />
                </div>

                <div className="flex! justify-between!">
                  <div className="skeleton! h-3! w-16! rounded-[var(--vs-radius-md)]!" />
                  <div className="skeleton! h-3! w-14! rounded-[var(--vs-radius-md)]!" />
                </div>
              </div>

              <div className="mt-[var(--vs-space-4)]! border-t! border-[color:var(--vs-color-border-subtle)]! pt-[var(--vs-space-4)]!">
                <div className="flex! justify-between!">
                  <div className="skeleton! h-3! w-20! rounded-[var(--vs-radius-md)]!" />
                  <div className="skeleton! h-3! w-8! rounded-[var(--vs-radius-md)]!" />
                </div>

                <div className="skeleton! mt-[var(--vs-space-2-5)]! h-1.5! w-full! rounded-[var(--vs-radius-full)]!" />
              </div>
            </div>

            <div className="rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)]!">
              <div className="skeleton! h-4! w-24! rounded-[var(--vs-radius-md)]!" />
              <div className="skeleton! mt-[var(--vs-space-1-5)]! h-3! w-48! rounded-[var(--vs-radius-md)]!" />

              <div className="mt-[var(--vs-space-4)]! space-y-[var(--vs-space-2)]!">
                <div className="skeleton! h-14! w-full! rounded-[var(--vs-radius-xl)]!" />
                <div className="skeleton! h-14! w-full! rounded-[var(--vs-radius-xl)]!" />
              </div>
            </div>

            <div className="rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)]!">
              <div className="skeleton! h-11! w-full! rounded-[var(--vs-radius-lg)]!" />
              <div className="skeleton! mt-[var(--vs-space-2)]! h-10! w-full! rounded-[var(--vs-radius-lg)]!" />
            </div>
          </div>
        </div>
      </div>
    );
  };

/* =========================================================
   SKELETON CARD
========================================================= */

const PageSkeletonCard = ({
  titleWidth,
  descriptionWidth,
  rows,
}: {
  titleWidth: string;
  descriptionWidth: string;
  rows: number;
}) => {
  return (
    <section className="rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
      <div className="flex! items-start! gap-[var(--vs-space-3)]!">
        <div className="skeleton! h-9! w-9! shrink-0! rounded-[var(--vs-radius-xl)]!" />

        <div className="min-w-0! flex-1!">
          <div
            className={`skeleton! h-4! ${titleWidth} rounded-[var(--vs-radius-md)]!`}
          />

          <div
            className={`skeleton! mt-[var(--vs-space-1-5)]! h-3! ${descriptionWidth} max-w-full! rounded-[var(--vs-radius-md)]!`}
          />
        </div>
      </div>

      <div className="mt-[var(--vs-space-4)]! grid! grid-cols-1! gap-[var(--vs-space-3)]! sm:grid-cols-2!">
        {Array.from({
          length: rows,
        }).map((_, index) => (
          <div
            key={index}
            className={
              index ===
              rows - 1
                ? "sm:col-span-2!"
                : ""
            }
          >
            <div className="skeleton! mb-[var(--vs-space-1-5)]! h-3! w-20! rounded-[var(--vs-radius-md)]!" />
            <div className="skeleton! h-10! w-full! rounded-[var(--vs-radius-lg)]!" />
          </div>
        ))}
      </div>
    </section>
  );
};

export default ProductsNew;