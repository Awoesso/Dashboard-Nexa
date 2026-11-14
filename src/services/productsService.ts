import { supabase } from "../lib/supabase";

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

  /*
   * Supported by the current products table.
   */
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
}

export interface SaveProductImageData {
  productId: string;
  storagePath: string;
  sortOrder?: number;
}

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
}

export interface EditableProduct {
  id: string;
  store_id: string;
  name: string;
  description: string | null;
  category: string | null;
  price: number;
  compare_price: number | null;
  currency: string;
  status: "draft" | "published" | "archived";
  product_type: "physical" | "digital";
  track_inventory: boolean;
  stock_quantity: number;
  images: Array<{
    id: string;
    storage_path: string;
    sort_order: number;
    public_url: string;
  }>;
}

/* =========================================================
   CONSTANTS
========================================================= */

const IMAGE_BUCKET = "product-covers";
const DIGITAL_FILE_BUCKET = "product-files";

export class StoreSetupRequiredError extends Error {
  constructor() {
    super("Create your store in store settings before creating products.");
    this.name = "StoreSetupRequiredError";
  }
}

const MAX_IMAGE_SIZE =
  5 * 1024 * 1024;

const MAX_DIGITAL_FILE_SIZE =
  50 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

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

  /*
   * IMPORTANT:
   * Only send columns confirmed to exist
   * in the current products table.
   */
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

  const { data, error } = await supabase
    .from("products")
    .select(`
      id,
      store_id,
      name,
      description,
      category,
      price,
      compare_price,
      currency,
      status,
      product_type,
      track_inventory,
      stock_quantity,
      product_images (id, storage_path, sort_order)
    `)
    .eq("id", productId)
    .maybeSingle();

  if (error) {
    throw new Error(`Unable to load the product: ${error.message}`);
  }
  if (!data?.store_id) {
    throw new Error("Product not found or you do not have permission to edit it.");
  }

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id")
    .eq("id", data.store_id)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (storeError) {
    throw new Error(`Unable to verify product ownership: ${storeError.message}`);
  }
  if (!store) {
    throw new Error("Product not found or you do not have permission to edit it.");
  }

  const images = [...(data.product_images ?? [])]
    .filter((image) => Boolean(image.storage_path))
    .sort((left, right) => (left.sort_order ?? 0) - (right.sort_order ?? 0))
    .map((image) => {
      const { data: publicUrl } = supabase.storage
        .from(IMAGE_BUCKET)
        .getPublicUrl(image.storage_path!);

      return {
        id: image.id,
        storage_path: image.storage_path!,
        sort_order: image.sort_order ?? 0,
        public_url: publicUrl.publicUrl,
      };
    });

  return {
    id: data.id,
    store_id: data.store_id,
    name: data.name,
    description: data.description,
    category: data.category,
    price: Number(data.price),
    compare_price: data.compare_price === null ? null : Number(data.compare_price),
    currency: data.currency || "XOF",
    status: data.status,
    product_type: data.product_type ?? "physical",
    track_inventory: data.track_inventory ?? false,
    stock_quantity: data.stock_quantity ?? 0,
    images,
  };
};

/* =========================================================
   5. IMAGE VALIDATION
========================================================= */

const validateProductImage = (
  file: File,
) => {
  if (
    !ALLOWED_IMAGE_TYPES.includes(
      file.type,
    )
  ) {
    throw new Error(
      "Unsupported image format. Use JPG, PNG, WEBP or GIF.",
    );
  }

  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error(
      "Image size must be smaller than 5 MB.",
    );
  }
};

/* =========================================================
   6. UPLOAD PRODUCT IMAGE
========================================================= */

export const uploadProductImage =
  async ({
    productId,
    file,
    sortOrder = 0,
  }: ProductImageUpload) => {
    validateProductImage(file);

    const fileExtension =
      file.name
        .split(".")
        .pop()
        ?.toLowerCase() ||
      "jpg";

    const fileName = `${crypto.randomUUID()}.${fileExtension}`;

    const filePath =
      `products/${productId}/${fileName}`;

    const { error } =
      await supabase.storage
        .from(IMAGE_BUCKET)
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
  }: SaveProductImageData) => {
    const { data, error } =
      await supabase
        .from("product_images")
        .insert({
          product_id: productId,
          storage_path:
            storagePath,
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

  const { data: existingProduct, error: productError } = await supabase
    .from("products")
    .select("id, store_id, name, slug")
    .eq("id", productId)
    .maybeSingle();

  if (productError) {
    throw new Error(`Unable to verify product ownership: ${productError.message}`);
  }
  if (!existingProduct?.store_id) {
    throw new Error("Product not found or you do not have permission to edit it.");
  }

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id")
    .eq("id", existingProduct.store_id)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (storeError) {
    throw new Error(`Unable to verify product ownership: ${storeError.message}`);
  }
  if (!store) {
    throw new Error("Product not found or you do not have permission to edit it.");
  }

  const { data: currentImages, error: imagesError } = await supabase
    .from("product_images")
    .select("id, storage_path")
    .eq("product_id", productId);

  if (imagesError) {
    throw new Error(`Unable to load product images: ${imagesError.message}`);
  }

  const requestedPaths = assets.keepImageStoragePaths ?? [];
  const currentPaths = new Set(
    (currentImages ?? []).map((image) => image.storage_path),
  );

  if (requestedPaths.some((path) => !currentPaths.has(path))) {
    throw new Error("One or more selected product images are invalid.");
  }

  const newImages = assets.images ?? [];
  if (requestedPaths.length + newImages.length > 8) {
    throw new Error("A product can have at most 8 images.");
  }

  const slug =
    product.name.trim() === existingProduct.name
      ? existingProduct.slug
      : await createUniqueProductSlug(product.name, productId);

  const uploadedPaths: string[] = [];
  const insertedImageIds: string[] = [];

  try {
    for (let index = 0; index < newImages.length; index += 1) {
      const uploaded = await uploadProductImage({
        productId,
        file: newImages[index],
        sortOrder: requestedPaths.length + index,
      });
      uploadedPaths.push(uploaded.storagePath);
    }

    for (let index = 0; index < uploadedPaths.length; index += 1) {
      const savedImage = await saveProductImage({
        productId,
        storagePath: uploadedPaths[index],
        sortOrder: requestedPaths.length + index,
      });
      insertedImageIds.push(savedImage.id);
    }

    const payload = {
      name: product.name.trim(),
      slug,
      description: product.description?.trim() || null,
      category: product.category?.trim() || null,
      price: product.price,
      compare_price: product.compare_price ?? null,
      currency: product.currency || "XOF",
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

    if (uploadedPaths.length) {
      const { error: cleanupStorageError } = await supabase.storage
        .from(IMAGE_BUCKET)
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

  const removedImages = (currentImages ?? []).filter(
    (image) => !requestedPaths.includes(image.storage_path),
  );
  const warningMessages: string[] = [];

  if (removedImages.length) {
    const { error: deleteRowsError } = await supabase
      .from("product_images")
      .delete()
      .in("id", removedImages.map((image) => image.id));

    if (deleteRowsError) {
      warningMessages.push(`Product saved, but removed image records could not be deleted: ${deleteRowsError.message}`);
    } else {
      const paths = removedImages.map((image) => image.storage_path);
      const { error: removeStorageError } = await supabase.storage
        .from(IMAGE_BUCKET)
        .remove(paths);
      if (removeStorageError) {
        warningMessages.push(`Product saved, but old image files could not be deleted: ${removeStorageError.message}`);
      }
    }
  }

  const { data: updatedProduct, error: updatedProductError } = await supabase
    .from("products")
    .select()
    .eq("id", productId)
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
  ) => {
    const { error } =
      await supabase.storage
        .from(bucket)
        .remove([storagePath]);

    if (error) {
      console.error(
        `Error deleting file from ${bucket}:`,
        error,
      );
    }
  };

/* =========================================================
   12. CREATE PRODUCT WITH ASSETS
========================================================= */

export const createProductWithAssets =
  async (
    product: CreateProductData,
    assets?: ProductAssets,
  ) => {
    let createdProduct: {
      id: string;
      [key: string]: unknown;
    } | null = null;

    const uploadedImagePaths: string[] =
      [];

    const uploadedDigitalPaths: string[] =
      [];

    try {
      /* -----------------------------------------------
         CREATE PRODUCT
      ----------------------------------------------- */

      createdProduct =
        await createProduct(product);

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
          });
        }
      }

      /*
       * Digital file persistence is not part of
       * the current product save flow.
       */

      /* -----------------------------------------------
         SUCCESS
      ----------------------------------------------- */

      return createdProduct;
    } catch (error) {
      console.error(
        "Error creating product with assets:",
        error,
      );

      /* -----------------------------------------------
         CLEANUP STORAGE
      ----------------------------------------------- */

      for (
        const path of uploadedImagePaths
      ) {
        await deleteStorageFile(
          IMAGE_BUCKET,
          path,
        );
      }

      for (
        const path of uploadedDigitalPaths
      ) {
        await deleteStorageFile(
          DIGITAL_FILE_BUCKET,
          path,
        );
      }

      /* -----------------------------------------------
         CLEANUP DATABASE
      ----------------------------------------------- */

      if (createdProduct) {
        await supabase
          .from("product_images")
          .delete()
          .eq(
            "product_id",
            createdProduct.id,
          );

        await supabase
          .from("product_files")
          .delete()
          .eq(
            "product_id",
            createdProduct.id,
          );

        await supabase
          .from("products")
          .delete()
          .eq(
            "id",
            createdProduct.id,
          );
      }

      throw error;
    }
  };