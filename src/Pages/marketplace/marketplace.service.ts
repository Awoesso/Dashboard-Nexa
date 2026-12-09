import { supabase } from "@/lib/supabase";
import { fetchProductImagePreview } from "@/services/productImageAccess";

/* =========================================================
   TYPES
========================================================= */

export type MarketplaceProductStatus =
  | "draft"
  | "published"
  | "archived";

export interface MarketplaceProduct {
  id: string;
  store_id: string;
  name: string;
  slug: string;
  description: string | null;
  category: string | null;
  price: number;
  compare_price: number | null;
  currency: string;
  status: MarketplaceProductStatus;
  sales_count: number;
  view_count: number;
  image_url: string | null;
  created_at: string;
}

interface MarketplaceProductImageRecord {
  id: string;
  storage_path: string | null;
  sort_order: number | null;
}

interface MarketplaceProductRecord {
  id: string;
  store_id: string;
  name: string;
  slug: string | null;
  description: string | null;
  category: string | null;
  price: number | string | null;
  compare_price: number | string | null;
  currency: string | null;
  status: string | null;
  view_count: number | string | null;
  created_at: string;
  product_images?: MarketplaceProductImageRecord[] | null;
}

const normalizeMarketplaceProductStatus = (
  status: string | null,
): MarketplaceProductStatus => {
  if (status === "draft" || status === "published" || status === "archived") {
    return status;
  }
  if (status === null) {
    return "draft";
  }
  throw new Error(`Unsupported marketplace product status: ${status}`);
};

/* =========================================================
   IMAGE URL
========================================================= */

/* =========================================================
   MAP PRODUCT
========================================================= */

const mapProduct = async (
  product: MarketplaceProductRecord,
  deliveredSales: number,
): Promise<MarketplaceProduct> => {
  const firstImage =
    Array.isArray(
      product.product_images,
    )
      ? [...product.product_images].sort(
          (a, b) =>
            (a.sort_order ?? 0) -
            (b.sort_order ?? 0),
        )[0]
      : null;

  let imageUrl: string | null = null;
  if (firstImage?.id) {
    try {
      imageUrl = await fetchProductImagePreview(firstImage.id);
    } catch (error) {
      console.error(`Unable to load Marketplace image for product ${product.id}:`, error);
    }
  }

  return {
    id: product.id,
    store_id: product.store_id,

    name: product.name,

    slug: product.slug || "",

    description:
      product.description ?? null,

    category:
      product.category ?? null,

    price:
      Number(product.price) || 0,

    compare_price:
      product.compare_price === null ||
      product.compare_price === undefined
        ? null
        : Number(product.compare_price) || null,

    currency:
      product.currency || "XOF",

    status: normalizeMarketplaceProductStatus(product.status),

    sales_count:
      deliveredSales,

    view_count:
      Number(product.view_count) || 0,

    image_url: imageUrl,

    created_at:
      product.created_at,
  };

};


/* =========================================================
   GET DELIVERED SALES BY PRODUCT
========================================================= */

export async function getDeliveredSalesByProduct(
  productIds: string[],
): Promise<
  Record<string, number>
> {
  if (!productIds.length) return {};

  const { data, error } = await supabase
    .from("public_product_sales")
    .select("product_id, quantity")
    .in("product_id", productIds);

  if (error) {
    console.warn(
      "Ventes indisponibles pour le moment :",
      error.message,
    );

    // Les ventes ne doivent pas bloquer
    // l'affichage des produits.
    return {};
  }

  const salesByProduct: Record<string, number> = {};

  for (const item of data ?? []) {
    const quantity = Number(item.quantity) || 0;

    salesByProduct[item.product_id] =
      (salesByProduct[item.product_id] ?? 0) + quantity;
  }

  return salesByProduct;
}


/* =========================================================
   GET ALL PRODUCTS
========================================================= */

export const getMarketplaceProducts =
  async (storeId: string | null): Promise<
    MarketplaceProduct[]
  > => {
    if (!storeId) return [];

    const {
      data,
      error,
    } = await supabase
      .from("products")
      .select(
        `
          id,
          store_id,
          name,
          slug,
          description,
          category,
          price,
          compare_price,
          currency,
          status,
          view_count,
          created_at,
          product_images (
            id,
            storage_path,
            sort_order,
            created_at
          )
        `,
      )
      .eq("store_id", storeId)
      .order(
        "created_at",
        {
          ascending: false,
        },
      );

    if (error) {
      console.error(
        "Get marketplace products failed:",
        error,
      );

      throw new Error(
        error.message ||
          "Unable to load products.",
      );
    }

    const deliveredSalesByProduct =
      await getDeliveredSalesByProduct(
        (data ?? []).map((product) => product.id),
      );

    return Promise.all((data ?? []).map((product) =>
      mapProduct(
        product,
        deliveredSalesByProduct[product.id] ?? 0,
      ),
    ));
  };

export const subscribeToMarketplaceSales = (
  storeId: string,
  onChange: () => void,
): (() => void) => {
  if (!storeId) return () => {};

  const channel = supabase
    .channel(`marketplace-delivered-sales-${crypto.randomUUID()}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "order_items",
        filter: `store_id=eq.${storeId}`,
      },
      onChange,
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "store_orders",
        filter: `store_id=eq.${storeId}`,
      },
      onChange,
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
};

/* =========================================================
   GET PRODUCT BY ID
========================================================= */

export const getMarketplaceProductById =
  async (
    productId: string,
    storeId: string | null,
  ): Promise<MarketplaceProduct> => {
    if (!productId || !storeId) {
      throw new Error(
        "Produit introuvable.",
      );
    }

    const {
      data,
      error,
    } = await supabase
      .from("products")
      .select(
        `
          id,
          store_id,
          name,
          slug,
          description,
          category,
          price,
          compare_price,
          currency,
          status,
          view_count,
          created_at,
          product_images (
            id,
            storage_path,
            sort_order,
            created_at
          )
        `,
      )
      .eq(
        "id",
        productId,
      )
      .eq("store_id", storeId)
      .maybeSingle();

    if (error) {
      console.error(
        "Get marketplace product failed:",
        error,
      );

      throw new Error(
        error.message ||
          "Unable to load the product.",
      );
    }

    if (!data) {
      throw new Error(
        "Produit introuvable.",
      );
    }

    const deliveredSalesByProduct =
      await getDeliveredSalesByProduct([data.id]);

    return mapProduct(
      data,
      deliveredSalesByProduct[data.id] ?? 0,
    );
  };

/* =========================================================
   DELETE PRODUCT
========================================================= */

export const deleteMarketplaceProduct =
  async (
    productId: string,
    storeId: string | null,
  ): Promise<void> => {
    if (!productId || !storeId) {
      throw new Error(
        "Produit introuvable.",
      );
    }

    const {
      data,
      error,
    } = await supabase
      .from("products")
      .delete()
      .eq(
        "id",
        productId,
      )
      .eq("store_id", storeId)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error(
        "Delete marketplace product failed:",
        error,
      );

      throw new Error(
        error.message ||
          "Unable to delete the product.",
      );
    }

    if (!data) {
      throw new Error("Produit introuvable.");
    }
  };