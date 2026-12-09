import { supabase } from "../lib/supabase";
import {
  fetchProductImagePreview,
  getProductImageAccessErrorMessage,
} from "./productImageAccess";
import {
  MAX_PRODUCT_IMAGES,
  prepareProductImageForUpload,
  validateProductImageCount,
} from "../lib/productImageUtils";

/* =========================================================
   TYPES
========================================================= */

export interface CreateProductData {
  name: string;
  store_id?: string;

  description?: string | null;
  category?: string | null;
  brand?: string | null;

  product_type?: "physical" | "digital";

  price: number;

  compare_price?: number | null;

  currency?: string;

  sku?: string | null;
  track_inventory?: boolean;
  stock_quantity?: number;

  weight?: number | null;
  length?: number | null;
  width?: number | null;
  height?: number | null;

  options?: Record<string, string[]> | null;

  status?: "draft" | "published" | "archived";
}

export interface ProductImageUpload {
  productId: string;
  file: File;
  sortOrder?: number;
  storageBucket?: ProductImageBucket;
}

export interface SaveProductImageData {
  productId: string;
  storagePath: string;
  sortOrder?: number;
  storageBucket?: ProductImageBucket;
}

export type ProductImageBucket =
  | "product-covers"
  | "product-covers-draft";

export interface ProductFileUpload {
  productId: string;
  file: File;
}

export interface SaveProductFileData {
  productId: string;
  fileName: string;
  storagePath: string;
  fileSize: number;
  mimeType: string;
}

export interface ProductAssets {
  images?: File[];
  keepImageStoragePaths?: string[];
  digitalFile?: File | null;
  removeDigitalFile?: boolean;
}

export interface ProductFileRecord {
  id: string;
  file_name: string;
  storage_path: string;
  file_size: number;
  mime_type: string;
}

export interface EditableProduct {
  id: string;
  store_id: string;
  name: string;
  description: string | null;
  category: string | null;
  brand: string | null;
  sku: string | null;
  price: number;
  compare_price: number | null;
  weight: number | null;
  length: number | null;
  width: number | null;
  height: number | null;
  options: Record<string, string[]>;
  digital_file: ProductFileRecord | null;
  currency: string;
  status: "draft" | "published" | "archived";
  product_type: "physical" | "digital";
  track_inventory: boolean;
  stock_quantity: number;
  images: Array<{
    id: string;
    storage_path: string;
    storage_bucket: ProductImageBucket;
    sort_order: number;
    preview_url: string;
    preview_error?: string;
  }>;
}

/* =========================================================
   CONSTANTS
========================================================= */

const IMAGE_BUCKET = "product-covers";
const DRAFT_IMAGE_BUCKET = "product-covers-draft";
const DIGITAL_FILE_BUCKET = "product-files";

const getImageBucketForStatus = (
  status: CreateProductData["status"],
): ProductImageBucket =>
  status === "published" ? IMAGE_BUCKET : DRAFT_IMAGE_BUCKET;

const normalizeProductStatus = (
  status: string,
): NonNullable<CreateProductData["status"]> => {
  if (status === "draft" || status === "published" || status === "archived") {
    return status;
  }
  throw new Error(`Unsupported product status: ${status}`);
};

const normalizeProductType = (
  productType: string,
): NonNullable<CreateProductData["product_type"]> => {
  if (productType === "physical" || productType === "digital") {
    return productType;
  }
  throw new Error(`Unsupported product type: ${productType}`);
};

const copyProductImage = async (
  storagePath: string,
  sourceBucket: ProductImageBucket,
  destinationBucket: ProductImageBucket,
): Promise<void> => {
  const { data: sourceInfo, error: sourceInfoError } = await supabase.storage
    .from(sourceBucket)
    .info(storagePath);
  if (sourceInfoError || !sourceInfo) {
    throw new Error(
      `Unable to verify the source product image: ${sourceInfoError?.message ?? "No source object found."}`,
    );
  }

  const { error: copyError } = await supabase.storage
    .from(sourceBucket)
    .copy(storagePath, storagePath, { destinationBucket });
  if (copyError) {
    throw new Error(`Unable to copy product image: ${copyError.message}`);
  }

  const removeFailedCopy = async (message: string): Promise<never> => {
    const { error: cleanupError } = await supabase.storage
      .from(destinationBucket)
      .remove([storagePath]);
    if (cleanupError) {
      throw new Error(`${message} Cleanup also failed: ${cleanupError.message}`);
    }
    throw new Error(message);
  };

  const { data: destinationInfo, error: destinationInfoError } = await supabase.storage
    .from(destinationBucket)
    .info(storagePath);
  if (destinationInfoError || !destinationInfo) {
    return removeFailedCopy(
      `Product image copy could not be verified: ${destinationInfoError?.message ?? "No destination object found."}`,
    );
  }
  if (destinationInfo.size !== sourceInfo.size) {
    return removeFailedCopy("Product image copy size does not match the source.");
  }
};

const removeProductImageFromBucket = async (
  storagePath: string,
  bucket: ProductImageBucket,
): Promise<string | null> => {
  const { error } = await supabase.storage.from(bucket).remove([storagePath]);
  return error?.message ?? null;
};

export class StoreSetupRequiredError extends Error {
  constructor() {
    super("Create your store in store settings before creating products.");
    this.name = "StoreSetupRequiredError";
  }
}

const MAX_DIGITAL_FILE_SIZE =
  50 * 1024 * 1024;

const ALLOWED_DIGITAL_TYPES = [
  "application/pdf",
  "application/zip",
  "application/x-zip-compressed",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/plain",
];

/* =========================================================
   1. GENERATE SLUG
========================================================= */

export const generateProductSlug = (
  name: string,
): string => {
  return name
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

/* =========================================================
   2. UNIQUE SLUG
========================================================= */

export const createUniqueProductSlug =
  async (
    name: string,
    excludeProductId?: string,
  ): Promise<string> => {
    const baseSlug =
      generateProductSlug(name);

    if (!baseSlug) {
      throw new Error(
        "Product name cannot generate a valid slug.",
      );
    }

    let slug = baseSlug;
    let counter = 2;

    while (true) {
      let query = supabase
        .from("products")
        .select("id")
        .eq("slug", slug);

      if (excludeProductId) {
        query = query.neq("id", excludeProductId);
      }

      const { data, error } = await query.maybeSingle();

      if (error) {
        console.error(
          "Error checking product slug:",
          error,
        );

        throw new Error(
          "Unable to verify product slug.",
        );
      }

      if (!data) {
        return slug;
      }

      slug = `${baseSlug}-${counter}`;
      counter++;
    }
  };

/* =========================================================
   3. VALIDATE
========================================================= */

const validateProductData = (
  product: CreateProductData,
) => {
  if (!product.name.trim()) {
    throw new Error(
      "Product name is required.",
    );
  }

  if (
    !Number.isFinite(product.price) ||
    product.price < 0
  ) {
    throw new Error(
      "Product price must be a valid positive number.",
    );
  }

  if (
    product.compare_price !== null &&
    product.compare_price !== undefined &&
    (!Number.isFinite(product.compare_price) ||
      product.compare_price < product.price)
  ) {
    throw new Error("Compare price must be greater than or equal to the product price.");
  }

  if (
    product.stock_quantity !== undefined &&
    (!Number.isSafeInteger(product.stock_quantity) ||
      product.stock_quantity < 0 ||
      product.stock_quantity > 2147483647)
  ) {
    throw new Error("Stock quantity must be a whole number between 0 and 2147483647.");
  }

  for (const [label, value] of [
    ["weight", product.weight],
    ["length", product.length],
    ["width", product.width],
    ["height", product.height],
  ] as const) {
    if (value !== null && value !== undefined && (!Number.isFinite(value) || value < 0)) {
      throw new Error(`Product ${label} must be a valid non-negative number.`);
    }
  }
};

const normalizeProductOptions = (value: unknown): Record<string, string[]> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value).flatMap(([name, values]) =>
      Array.isArray(values)
        ? [[name, values.filter((item): item is string => typeof item === "string")]]
        : [],
    ),
  );
};

/* =========================================================
   4. CREATE PRODUCT
========================================================= */

export const createProduct = async (
  product: CreateProductData,
) => {
  validateProductData(product);

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("You must be signed in to create a product.");
  }

  let storeQuery = supabase
    .from("stores")
    .select("id, status")
    .eq("owner_id", user.id);

  if (product.store_id) {
    storeQuery = storeQuery.eq("id", product.store_id);
  }

  const { data: store, error: storeError } =
    await storeQuery.maybeSingle();

  if (storeError) {
    throw new Error(`Unable to verify the product store: ${storeError.message}`);
  }

  if (!store) {
    throw new StoreSetupRequiredError();
  }

  const slug =
    await createUniqueProductSlug(
      product.name,
    );

  const payload = {
    store_id: store.id,
    name: product.name.trim(),

    slug,

    description:
      product.description?.trim() ||
      null,

    category:
      product.category?.trim() ||
      null,
    brand: product.brand?.trim() || null,
    sku: product.sku?.trim() || null,

    price: product.price,

    compare_price:
      typeof product.compare_price === "number"
        ? product.compare_price
        : null,

    currency:
      product.currency || "XOF",

    track_inventory: product.track_inventory ?? false,
    stock_quantity: product.stock_quantity ?? 0,
    product_type: product.product_type ?? "physical",
    weight: product.weight ?? null,
    length: product.length ?? null,
    width: product.width ?? null,
    height: product.height ?? null,
    options: product.options ?? {},

    status:
      product.status || "draft",
  };

  const { data, error } =
    await supabase
      .from("products")
      .insert(payload)
      .select()
      .single();

  if (error) {
    console.error(
      "Error creating product:",
      error,
    );

    throw new Error(error.message);
  }

  return data;
};

export const getProductForEdit = async (
  productId: string,
): Promise<EditableProduct> => {
  if (!productId) {
    throw new Error("Product ID is required.");
  }

  const { data: { user }, error: userError } =
    await supabase.auth.getUser();

  if (userError) {
    throw new Error(`Unable to verify your account: ${userError.message}`);
  }
  if (!user) {
    throw new Error("You must be signed in to edit a product.");
  }

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (storeError) {
    throw new Error(`Unable to verify product ownership: ${storeError.message}`);
  }
  if (!store) {
    throw new Error("Produit introuvable ou vous n’avez pas l’autorisation de le modifier.");
  }

  const { data, error } = await supabase
    .from("products")
    .select(`
      id,
      store_id,
      name,
      description,
      category,
      brand,
      sku,
      price,
      compare_price,
      currency,
      status,
      product_type,
      track_inventory,
      stock_quantity,
      weight,
      length,
      width,
      height,
      options,
      product_files (id, file_name, storage_path, file_size, mime_type),
      product_images (id, storage_path, storage_bucket, sort_order)
    `)
    .eq("id", productId)
    .eq("store_id", store.id)
    .maybeSingle();

  if (error) {
    throw new Error(`Unable to load the product: ${error.message}`);
  }
  if (!data) {
    throw new Error("Produit introuvable ou vous n’avez pas l’autorisation de le modifier.");
  }

  const images = await Promise.all([...(data.product_images ?? [])]
    .filter((image) => Boolean(image.storage_path))
    .sort((left, right) => (left.sort_order ?? 0) - (right.sort_order ?? 0))
    .map(async (image) => {
      let previewUrl = "";
      let previewError: string | undefined;
      try {
        previewUrl = await fetchProductImagePreview(image.id);
      } catch (error) {
        console.error(`Unable to preview product image ${image.id}:`, error);
        previewError = getProductImageAccessErrorMessage(error);
      }

      return {
        id: image.id,
        storage_path: image.storage_path!,
        storage_bucket:
          (image.storage_bucket || IMAGE_BUCKET) as ProductImageBucket,
        sort_order: image.sort_order ?? 0,
        preview_url: previewUrl,
        preview_error: previewError,
      };
    }));

  const fileRows = Array.isArray(data.product_files)
    ? data.product_files as ProductFileRecord[]
    : [];
  const digitalFile = fileRows[0]
    ? {
        ...fileRows[0],
        file_size: Number(fileRows[0].file_size),
      }
    : null;

  return {
    id: data.id,
    store_id: data.store_id,
    name: data.name,
    description: data.description,
    category: data.category,
    brand: data.brand,
    sku: data.sku,
    price: Number(data.price),
    compare_price: data.compare_price === null ? null : Number(data.compare_price),
    weight: data.weight === null ? null : Number(data.weight),
    length: data.length === null ? null : Number(data.length),
    width: data.width === null ? null : Number(data.width),
    height: data.height === null ? null : Number(data.height),
    options: normalizeProductOptions(data.options),
    digital_file: digitalFile,
    currency: data.currency || "XOF",
    status: normalizeProductStatus(data.status),
    product_type: normalizeProductType(data.product_type),
    track_inventory: data.track_inventory ?? false,
    stock_quantity: data.stock_quantity ?? 0,
    images,
  };
};

/* =========================================================
   5. VALIDATE AND UPLOAD PRODUCT IMAGE
========================================================= */

export const uploadProductImage =
  async ({
    productId,
    file,
    sortOrder = 0,
    storageBucket = IMAGE_BUCKET,
  }: ProductImageUpload) => {
    const preparedFile = await prepareProductImageForUpload(file);

    const fileExtension = preparedFile.type === "image/jpeg"
      ? "jpg"
      : preparedFile.type === "image/png"
        ? "png"
        : "webp";

    const fileName = `${crypto.randomUUID()}.${fileExtension}`;

    const filePath =
      `products/${productId}/${fileName}`;

    const { error } =
      await supabase.storage
        .from(storageBucket)
        .upload(
          filePath,
          preparedFile,
          {
            cacheControl: "3600",
            upsert: false,
            contentType:
              preparedFile.type,
          },
        );

    if (error) {
      console.error(
        "Error uploading product image:",
        error,
      );

      throw new Error(
        "Unable to upload product image.",
      );
    }

    return {
      storagePath: filePath,
      sortOrder,
    };
  };

/* =========================================================
   7. SAVE IMAGE DATABASE ROW
========================================================= */

export const saveProductImage =
  async ({
    productId,
    storagePath,
    sortOrder = 0,
    storageBucket = IMAGE_BUCKET,
  }: SaveProductImageData) => {
    const { data, error } =
      await supabase
        .from("product_images")
        .insert({
          product_id: productId,
          storage_path:
            storagePath,
          storage_bucket: storageBucket,
          sort_order: sortOrder,
        })
        .select()
        .single();

    if (error) {
      console.error(
        "Error saving product image:",
        error,
      );

      throw new Error(
        "Unable to save product image information.",
      );
    }

    return data;
  };

export const updateProductWithAssets = async (
  productId: string,
  product: CreateProductData,
  assets: ProductAssets = {},
): Promise<{ product: Record<string, unknown>; warning: string | null }> => {
  validateProductData(product);

  const { data: { user }, error: userError } =
    await supabase.auth.getUser();

  if (userError) {
    throw new Error(`Unable to verify your account: ${userError.message}`);
  }
  if (!user) {
    throw new Error("You must be signed in to edit a product.");
  }

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (storeError) {
    throw new Error(`Unable to verify product ownership: ${storeError.message}`);
  }
  if (!store) {
    throw new Error("Product not found or you do not have permission to edit it.");
  }

  const { data: existingProduct, error: productError } = await supabase
    .from("products")
    .select("id, store_id, name, slug, status")
    .eq("id", productId)
    .eq("store_id", store.id)
    .maybeSingle();

  if (productError) {
    throw new Error(`Unable to verify product ownership: ${productError.message}`);
  }
  if (!existingProduct?.store_id) {
    throw new Error("Product not found or you do not have permission to edit it.");
  }

  const { data: currentImages, error: imagesError } = await supabase
    .from("product_images")
    .select("id, storage_path, storage_bucket, sort_order")
    .eq("product_id", productId);

  if (imagesError) {
    throw new Error(`Unable to load product images: ${imagesError.message}`);
  }

  const { data: currentFiles, error: filesError } = await supabase
    .from("product_files")
    .select("id, storage_path")
    .eq("product_id", productId);

  if (filesError) {
    throw new Error(`Unable to load product files: ${filesError.message}`);
  }

  if (
    product.product_type === "digital" &&
    !assets.digitalFile &&
    (assets.removeDigitalFile || !currentFiles?.length)
  ) {
    throw new Error("A digital product must keep or upload a digital file.");
  }

  const requestedPaths = assets.keepImageStoragePaths ?? [];
  const currentPaths = new Set(
    (currentImages ?? []).map((image) => image.storage_path),
  );

  if (requestedPaths.some((path) => !currentPaths.has(path))) {
    throw new Error("One or more selected product images are invalid.");
  }

  const targetImageBucket = getImageBucketForStatus(
    product.status ?? normalizeProductStatus(existingProduct.status),
  );
  const keptImages = (currentImages ?? []).filter((image) =>
    requestedPaths.includes(image.storage_path),
  );

  const newImages = assets.images ?? [];
  if (newImages.length > 0 || requestedPaths.length <= MAX_PRODUCT_IMAGES) {
    validateProductImageCount(requestedPaths.length + newImages.length);
  } else if (requestedPaths.length > (currentImages ?? []).length) {
    throw new Error("One or more selected product images are invalid.");
  }

  const slug =
    product.name.trim() === existingProduct.name
      ? existingProduct.slug
      : await createUniqueProductSlug(product.name, productId);

  const uploadedPaths: string[] = [];
  const insertedImageIds: string[] = [];
  const removedImages = (currentImages ?? []).filter(
    (image) => !requestedPaths.includes(image.storage_path),
  );
  const removedImageRowsDeleted = new Set<string>();
  const deletedImageRows: typeof removedImages = [];
  let uploadedDigitalPath: string | null = null;
  let insertedDigitalFileId: string | null = null;

  try {
    for (const image of keptImages) {
      const currentBucket =
        (image.storage_bucket || IMAGE_BUCKET) as ProductImageBucket;
      if (currentBucket === targetImageBucket) {
        continue;
      }

      await copyProductImage(
        image.storage_path,
        currentBucket,
        targetImageBucket,
      );

      const { data: updatedImage, error: updateImageError } = await supabase
        .from("product_images")
        .update({ storage_bucket: targetImageBucket })
        .eq("id", image.id)
        .eq("storage_bucket", currentBucket)
        .select("id")
        .maybeSingle();

      if (updateImageError || !updatedImage) {
        throw new Error(
          `Unable to update the product image reference: ${updateImageError?.message ?? "Image reference changed during the update."}`,
        );
      }
    }

    for (let index = 0; index < newImages.length; index += 1) {
      const uploaded = await uploadProductImage({
        productId,
        file: newImages[index],
        sortOrder: requestedPaths.length + index,
        storageBucket: targetImageBucket,
      });
      uploadedPaths.push(uploaded.storagePath);
    }

    if (removedImages.length && newImages.length) {
      const { data: deletedRows, error: deleteRowsError } = await supabase
        .from("product_images")
        .delete()
        .in("id", removedImages.map((image) => image.id))
        .select("id");

      if (deleteRowsError) {
        throw new Error(
          `Unable to remove replaced product image records: ${deleteRowsError.message}`,
        );
      }

      const deletedIds = new Set((deletedRows ?? []).map((image) => image.id));
      for (const image of removedImages) {
        if (deletedIds.has(image.id)) {
          deletedImageRows.push(image);
          removedImageRowsDeleted.add(image.id);
        }
      }
      if (deletedImageRows.length !== removedImages.length) {
        throw new Error("Unable to remove all replaced product image records.");
      }
    }

    for (let index = 0; index < uploadedPaths.length; index += 1) {
      const savedImage = await saveProductImage({
        productId,
        storagePath: uploadedPaths[index],
        sortOrder: requestedPaths.length + index,
        storageBucket: targetImageBucket,
      });
      insertedImageIds.push(savedImage.id);
    }

    if (assets.digitalFile) {
      const uploaded = await uploadDigitalFile({
        productId,
        file: assets.digitalFile,
      });
      uploadedDigitalPath = uploaded.storagePath;

      const savedFile = await saveProductFile({
        productId,
        fileName: uploaded.fileName,
        storagePath: uploaded.storagePath,
        fileSize: uploaded.fileSize,
        mimeType: uploaded.mimeType,
      });
      insertedDigitalFileId = savedFile.id;
    }

    const payload = {
      name: product.name.trim(),
      slug,
      description: product.description?.trim() || null,
      category: product.category?.trim() || null,
      ...(product.brand !== undefined
        ? { brand: product.brand?.trim() || null }
        : {}),
      ...(product.sku !== undefined
        ? { sku: product.sku?.trim() || null }
        : {}),
      price: product.price,
      compare_price: product.compare_price ?? null,
      currency: product.currency || "XOF",
      ...(product.weight !== undefined ? { weight: product.weight ?? null } : {}),
      ...(product.length !== undefined ? { length: product.length ?? null } : {}),
      ...(product.width !== undefined ? { width: product.width ?? null } : {}),
      ...(product.height !== undefined ? { height: product.height ?? null } : {}),
      ...(product.options !== undefined ? { options: product.options ?? {} } : {}),
      status: product.status || "draft",
      ...(product.product_type !== undefined
        ? { product_type: product.product_type }
        : {}),
      ...(product.track_inventory !== undefined
        ? { track_inventory: product.track_inventory }
        : {}),
      ...(product.stock_quantity !== undefined
        ? { stock_quantity: product.stock_quantity }
        : {}),
    };

    const { data, error } = await supabase
      .from("products")
      .update(payload)
      .eq("id", productId)
      .eq("store_id", store.id)
      .select()
      .maybeSingle();

    if (error) {
      throw new Error(`Unable to update product: ${error.message}`);
    }
    if (!data) {
      throw new Error("Product not found or you do not have permission to edit it.");
    }
  } catch (error) {
    const cleanupErrors: string[] = [];

    if (insertedImageIds.length) {
      const { error: deleteRowsError } = await supabase
        .from("product_images")
        .delete()
        .in("id", insertedImageIds);
      if (deleteRowsError) {
        cleanupErrors.push(`image records: ${deleteRowsError.message}`);
      }
    }

    if (deletedImageRows.length) {
      const { error: restoreRowsError } = await supabase
        .from("product_images")
        .insert(
          deletedImageRows.map((image) => ({
            id: image.id,
            product_id: productId,
            storage_path: image.storage_path,
            storage_bucket: image.storage_bucket,
            sort_order: image.sort_order,
          })),
        );
      if (restoreRowsError) {
        cleanupErrors.push(`replaced image records: ${restoreRowsError.message}`);
      }
    }

    if (insertedDigitalFileId) {
      const { error: deleteFileRowError } = await supabase
        .from("product_files")
        .delete()
        .eq("id", insertedDigitalFileId);
      if (deleteFileRowError) {
        cleanupErrors.push(`digital file record: ${deleteFileRowError.message}`);
      }
    }

    if (uploadedDigitalPath) {
      const { error: cleanupDigitalStorageError } = await supabase.storage
        .from(DIGITAL_FILE_BUCKET)
        .remove([uploadedDigitalPath]);
      if (cleanupDigitalStorageError) {
        cleanupErrors.push(`uploaded digital file: ${cleanupDigitalStorageError.message}`);
      }
    }

    if (uploadedPaths.length) {
      const { error: cleanupStorageError } = await supabase.storage
        .from(targetImageBucket)
        .remove(uploadedPaths);
      if (cleanupStorageError) {
        cleanupErrors.push(`uploaded files: ${cleanupStorageError.message}`);
      }
    }

    const message = error instanceof Error ? error.message : "Product update failed.";
    if (cleanupErrors.length) {
      throw new Error(
        `${message} Cleanup also failed (${cleanupErrors.join("; ")}).`,
        { cause: error },
      );
    }
    throw error;
  }

  const warningMessages: string[] = [];

  for (const image of keptImages) {
    const staleBucket =
      targetImageBucket === IMAGE_BUCKET ? DRAFT_IMAGE_BUCKET : IMAGE_BUCKET;
    const removeError = await removeProductImageFromBucket(
      image.storage_path,
      staleBucket,
    );
    if (removeError) {
      warningMessages.push(
        `Product saved, but an old private image copy could not be removed from ${staleBucket}: ${removeError}`,
      );
    }
  }

  if (removedImages.length) {
    for (const image of removedImages) {
      const currentBucket =
        (image.storage_bucket || IMAGE_BUCKET) as ProductImageBucket;
      const alternateBucket =
        currentBucket === IMAGE_BUCKET ? DRAFT_IMAGE_BUCKET : IMAGE_BUCKET;
      const alternateRemoveError = await removeProductImageFromBucket(
        image.storage_path,
        alternateBucket,
      );
      if (alternateRemoveError) {
        warningMessages.push(
          `Product saved, but an old image copy could not be deleted from ${alternateBucket}: ${alternateRemoveError}`,
        );
        continue;
      }

      const currentRemoveError = await removeProductImageFromBucket(
        image.storage_path,
        currentBucket,
      );
      if (currentRemoveError) {
        warningMessages.push(
          `Product saved, but the image could not be deleted from ${currentBucket}: ${currentRemoveError}`,
        );
        continue;
      }

      if (!removedImageRowsDeleted.has(image.id)) {
        const { error: deleteRowError } = await supabase
          .from("product_images")
          .delete()
          .eq("id", image.id);
        if (deleteRowError) {
          warningMessages.push(
            `Product saved, but the image record could not be deleted: ${deleteRowError.message}`,
          );
        }
      }
    }
  }

  const shouldRemoveCurrentFiles = Boolean(
    assets.digitalFile ||
    assets.removeDigitalFile ||
    product.product_type === "physical",
  );
  if (shouldRemoveCurrentFiles && currentFiles?.length) {
    const { error: deleteRowsError } = await supabase
      .from("product_files")
      .delete()
      .in("id", currentFiles.map((file) => file.id));

    if (deleteRowsError) {
      warningMessages.push(`Product saved, but old digital file records could not be deleted: ${deleteRowsError.message}`);
    } else {
      const paths = currentFiles.flatMap((file) =>
        file.storage_path ? [file.storage_path] : [],
      );
      if (paths.length) {
        const { error: removeStorageError } = await supabase.storage
          .from(DIGITAL_FILE_BUCKET)
          .remove(paths);
        if (removeStorageError) {
          warningMessages.push(`Product saved, but old digital files could not be deleted: ${removeStorageError.message}`);
        }
      }
    }
  }

  const { data: updatedProduct, error: updatedProductError } = await supabase
    .from("products")
    .select()
    .eq("id", productId)
    .eq("store_id", store.id)
    .single();

  if (updatedProductError) {
    throw new Error(`Product was saved, but could not be reloaded: ${updatedProductError.message}`);
  }

  return {
    product: updatedProduct as Record<string, unknown>,
    warning: warningMessages.join(" "),
  };
};

/* =========================================================
   8. DIGITAL FILE VALIDATION
========================================================= */

const validateDigitalFile = (
  file: File,
) => {
  if (
    !ALLOWED_DIGITAL_TYPES.includes(
      file.type,
    )
  ) {
    throw new Error(
      "Unsupported digital file format.",
    );
  }

  if (
    file.size >
    MAX_DIGITAL_FILE_SIZE
  ) {
    throw new Error(
      "Digital file must be smaller than 50 MB.",
    );
  }
};

/* =========================================================
   9. UPLOAD DIGITAL FILE
========================================================= */

export const uploadDigitalFile =
  async ({
    productId,
    file,
  }: ProductFileUpload) => {
    validateDigitalFile(file);

    const fileExtension =
      file.name
        .split(".")
        .pop()
        ?.toLowerCase() ||
      "bin";

    const fileName = `${crypto.randomUUID()}.${fileExtension}`;

    const filePath =
      `products/${productId}/${fileName}`;

    const { error } =
      await supabase.storage
        .from(DIGITAL_FILE_BUCKET)
        .upload(
          filePath,
          file,
          {
            cacheControl: "3600",
            upsert: false,
            contentType:
              file.type,
          },
        );

    if (error) {
      console.error(
        "Error uploading digital file:",
        error,
      );

      throw new Error(
        "Unable to upload digital file.",
      );
    }

    return {
      fileName: file.name,
      storagePath: filePath,
      fileSize: file.size,
      mimeType: file.type,
    };
  };

/* =========================================================
   10. SAVE DIGITAL FILE
========================================================= */

export const saveProductFile =
  async ({
    productId,
    fileName,
    storagePath,
    fileSize,
    mimeType,
  }: SaveProductFileData) => {
    const { data, error } =
      await supabase
        .from("product_files")
        .insert({
          product_id: productId,
          file_name: fileName,
          storage_path:
            storagePath,
          file_size: fileSize,
          mime_type: mimeType,
        })
        .select()
        .single();

    if (error) {
      console.error(
        "Error saving product file:",
        error,
      );

      throw new Error(
        "Unable to save product file information.",
      );
    }

    return data;
  };

/* =========================================================
   11. DELETE STORAGE FILE
========================================================= */

const deleteStorageFile =
  async (
    bucket: string,
    storagePath: string,
  ): Promise<string | null> => {
    const { error } =
      await supabase.storage
        .from(bucket)
        .remove([storagePath]);

    return error?.message ?? null;
  };

/* =========================================================
   12. CREATE PRODUCT WITH ASSETS
========================================================= */

export const createProductWithAssets =
  async (
    product: CreateProductData,
    assets?: ProductAssets,
  ) => {
    validateProductImageCount(assets?.images?.length ?? 0);

    if (product.product_type === "digital" && !assets?.digitalFile) {
      throw new Error("A digital product requires a digital file.");
    }

    let createdProduct: {
      id: string;
      [key: string]: unknown;
    } | null = null;

    const uploadedImagePaths: string[] =
      [];
    let uploadedImageBucket: ProductImageBucket = DRAFT_IMAGE_BUCKET;

    const uploadedDigitalPaths: string[] =
      [];

    try {
      /* -----------------------------------------------
         CREATE PRODUCT
      ----------------------------------------------- */

      const requestedStatus = product.status ?? "draft";
      uploadedImageBucket = getImageBucketForStatus(requestedStatus);
      createdProduct =
        await createProduct({
          ...product,
          status: requestedStatus === "published" ? "draft" : requestedStatus,
        });

      if (!createdProduct) {
        throw new Error(
          "Unable to create product.",
        );
      }

      /* -----------------------------------------------
         UPLOAD IMAGES
      ----------------------------------------------- */

      if (assets?.images?.length) {
        for (
          let index = 0;
          index <
          assets.images.length;
          index++
        ) {
          const file =
            assets.images[index];

          const uploaded =
            await uploadProductImage({
              productId:
                createdProduct.id,
              file,
              sortOrder: index,
              storageBucket: uploadedImageBucket,
            });

          uploadedImagePaths.push(
            uploaded.storagePath,
          );

          await saveProductImage({
            productId:
              createdProduct.id,
            storagePath:
              uploaded.storagePath,
            sortOrder:
              uploaded.sortOrder,
            storageBucket: uploadedImageBucket,
          });
        }
      }

      if (assets?.digitalFile) {
        const uploaded = await uploadDigitalFile({
          productId: createdProduct.id,
          file: assets.digitalFile,
        });
        uploadedDigitalPaths.push(uploaded.storagePath);

        await saveProductFile({
          productId: createdProduct.id,
          fileName: uploaded.fileName,
          storagePath: uploaded.storagePath,
          fileSize: uploaded.fileSize,
          mimeType: uploaded.mimeType,
        });
      }

      if (requestedStatus === "published") {
        const { data: publishedProduct, error: publishError } = await supabase
          .from("products")
          .update({ status: "published" })
          .eq("id", createdProduct.id)
          .select()
          .single();
        if (publishError) {
          throw new Error(`Product assets were saved, but publication failed: ${publishError.message}`);
        }
        createdProduct = publishedProduct;
      }

      /* -----------------------------------------------
         SUCCESS
      ----------------------------------------------- */

      return createdProduct;
    } catch (error) {
      console.error(
        "Error creating product with assets:",
        error,
      );
      const cleanupErrors: string[] = [];

      /* -----------------------------------------------
         CLEANUP STORAGE
      ----------------------------------------------- */

      for (
        const path of uploadedImagePaths
      ) {
        const cleanupError = await deleteStorageFile(
          uploadedImageBucket,
          path,
        );
        if (cleanupError) {
          cleanupErrors.push(`product image: ${cleanupError}`);
        }
      }

      for (
        const path of uploadedDigitalPaths
      ) {
        const cleanupError = await deleteStorageFile(
          DIGITAL_FILE_BUCKET,
          path,
        );
        if (cleanupError) {
          cleanupErrors.push(`digital file: ${cleanupError}`);
        }
      }

      /* -----------------------------------------------
         CLEANUP DATABASE
      ----------------------------------------------- */

      if (createdProduct) {
        const { error: imageRowsError } = await supabase
          .from("product_images")
          .delete()
          .eq(
            "product_id",
            createdProduct.id,
          );
        if (imageRowsError) {
          cleanupErrors.push(`product image records: ${imageRowsError.message}`);
        }

        const { error: fileRowsError } = await supabase
          .from("product_files")
          .delete()
          .eq(
            "product_id",
            createdProduct.id,
          );
        if (fileRowsError) {
          cleanupErrors.push(`digital file records: ${fileRowsError.message}`);
        }

        const { error: productError } = await supabase
          .from("products")
          .delete()
          .eq(
            "id",
            createdProduct.id,
          );
        if (productError) {
          cleanupErrors.push(`product: ${productError.message}`);
        }
      }

      if (cleanupErrors.length) {
        const message = error instanceof Error ? error.message : "Product creation failed.";
        throw new Error(
          `${message} Cleanup also failed (${cleanupErrors.join("; ")}).`,
          { cause: error },
        );
      }
      throw error;
    }
  };