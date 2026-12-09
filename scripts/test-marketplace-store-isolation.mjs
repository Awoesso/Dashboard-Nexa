import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import react from "@vitejs/plugin-react";
import { createServer } from "vite";

const now = new Date();
const createdAt = new Date(now.getTime() - 86400000).toISOString();
const storeAProduct = {
  id: "product-A",
  store_id: "store-A",
  name: "Produit boutique A",
  slug: "produit-a",
  description: null,
  category: "Test",
  price: 100,
  compare_price: null,
  currency: "XOF",
  status: "published",
  view_count: 3,
  created_at: createdAt,
  product_images: [],
};
const storeBProduct = {
  ...storeAProduct,
  id: "product-B",
  store_id: "store-B",
  name: "Produit boutique B",
  slug: "produit-b",
};
const queryLog = [];

const orders = ["store-A", "store-B"].map((storeId) => ({
  store_order_id: `sub-${storeId}`,
  order_id: `order-${storeId}`,
  store_id: storeId,
  store_total: storeId === "store-A" ? 100 : 900,
  store_currency: "XOF",
  store_order_created_at: now.toISOString(),
  order_number: storeId,
  customer_name: "Client test",
  customer_phone: "000",
  shipping_address: "Adresse test",
  city: "Ville test",
  payment_method: "test",
  payment_status: "paid",
  order_status: "delivered",
  notes: null,
}));

const tables = {
  products: [storeAProduct, storeBProduct],
  stores: [
    { id: "store-A", owner_id: "user-A" },
    { id: "store-B", owner_id: "user-B" },
  ],
  public_product_sales: [
    { product_id: "product-A", quantity: 2 },
    { product_id: "product-B", quantity: 17 },
  ],
  vendor_orders: orders,
  order_items: [
    {
      id: "item-A",
      order_id: "order-store-A",
      store_id: "store-A",
      product_id: "product-A",
      product_name: "Produit boutique A",
      unit_price: 100,
      quantity: 2,
      selected_variant: null,
      created_at: now.toISOString(),
    },
    {
      id: "item-B",
      order_id: "order-store-B",
      store_id: "store-B",
      product_id: "product-B",
      product_name: "Produit boutique B",
      unit_price: 900,
      quantity: 17,
      selected_variant: null,
      created_at: now.toISOString(),
    },
  ],
  notifications: [],
};

class Query {
  constructor(table) {
    this.table = table;
    this.filters = [];
    this.orders = [];
    this.queryLogEntry = { table, eq: [], in: [], select: "" };
    queryLog.push(this.queryLogEntry);
  }

  select(columns = "") {
    this.queryLogEntry.select = columns;
    return this;
  }

  eq(column, value) {
    this.filters.push((row) => row[column] === value);
    this.queryLogEntry.eq.push([column, value]);
    return this;
  }

  in(column, values) {
    this.filters.push((row) => values.includes(row[column]));
    this.queryLogEntry.in.push([column, values]);
    return this;
  }

  order() {
    return this;
  }

  limit() {
    return this;
  }

  delete() {
    return this;
  }

  filteredRows() {
    return (tables[this.table] ?? []).filter((row) =>
      this.filters.every((filter) => filter(row)),
    );
  }

  maybeSingle() {
    return Promise.resolve({
      data: this.filteredRows()[0] ?? null,
      error: null,
    });
  }

  then(resolve, reject) {
    return Promise.resolve({
      data: this.filteredRows(),
      error: null,
      count: this.filteredRows().length,
    }).then(resolve, reject);
  }
}

globalThis.__marketplaceStoreIsolationSupabase = {
  auth: {
    getUser: async () => ({
      data: { user: { id: "user-A" } },
      error: null,
    }),
  },
  from: (table) => new Query(table),
};

const mockPrefix = "\0marketplace-store-isolation:";
const mocks = {
  name: "marketplace-store-isolation-mocks",
  enforce: "pre",
  resolveId(source, importer) {
    if (source === "virtual:marketplace-store-isolation-supabase") {
      return `${mockPrefix}supabase`;
    }
    if (source === "virtual:marketplace-store-isolation-images") {
      return `${mockPrefix}images`;
    }
    if (
      source === "../lib/supabase" &&
      importer?.endsWith("/src/services/productsService.ts")
    ) {
      return `${mockPrefix}supabase`;
    }
    if (
      source === "./productImageAccess" &&
      importer?.endsWith("/src/services/productsService.ts")
    ) {
      return `${mockPrefix}images`;
    }
    return null;
  },
  load(id) {
    if (id === `${mockPrefix}supabase`) {
      return "export const supabase = globalThis.__marketplaceStoreIsolationSupabase;";
    }
    if (id === `${mockPrefix}images`) {
      return "export const fetchProductImagePreview = async () => null;";
    }
    return null;
  },
};

const vite = await createServer({
  configFile: false,
  envDir: false,
  logLevel: "silent",
  plugins: [mocks, react()],
  resolve: {
    alias: {
      "@/lib/supabase": "virtual:marketplace-store-isolation-supabase",
      "@/services/productImageAccess":
        "virtual:marketplace-store-isolation-images",
      "@": new URL("../src", import.meta.url).pathname,
    },
  },
  server: { middlewareMode: true },
});

const marketplaceService = await vite.ssrLoadModule(
  "/src/Pages/marketplace/marketplace.service.ts",
);
const dashboardService = await vite.ssrLoadModule(
  "/src/services/dashboard.service.ts",
);
const productsService = await vite.ssrLoadModule(
  "/src/services/productsService.ts",
);
const { default: ProductRow } = await vite.ssrLoadModule(
  "/src/Pages/marketplace/ProductRow.tsx",
);
const { default: MarketplaceEmptyState } = await vite.ssrLoadModule(
  "/src/Pages/marketplace/MarketplaceEmptyState.tsx",
);
const { MarketplaceProductNotFound } = await vite.ssrLoadModule(
  "/src/Pages/marketplace/MarketplaceProductDetails.tsx",
);

after(async () => {
  delete globalThis.__marketplaceStoreIsolationSupabase;
  await vite.close();
});

test("catalogue reads and renders only products from the verified store", async () => {
  const products = await marketplaceService.getMarketplaceProducts("store-A");

  assert.deepEqual(products.map((product) => product.id), ["product-A"]);
  const markup = renderToString(
    createElement(
      MemoryRouter,
      null,
      createElement(ProductRow, {
        product: products[0],
        ownStoreId: "store-A",
      }),
    ),
  );
  assert.match(markup, /Produit boutique A/);
  assert.doesNotMatch(markup, /Produit boutique B/);
  assert.ok(
    queryLog.some(
      ({ table, eq }) =>
        table === "products" &&
        eq.some(([column, value]) => column === "store_id" && value === "store-A"),
    ),
  );
  assert.ok(
    queryLog.some(
      ({ table, in: filters }) =>
        table === "public_product_sales" &&
        filters.some(
          ([column, values]) =>
            column === "product_id" &&
            values.length === 1 &&
            values[0] === "product-A",
        ),
    ),
  );
});

test("a product belonging to another store resolves as not found", async () => {
  await assert.rejects(
    marketplaceService.getMarketplaceProductById("product-B", "store-A"),
    /Produit introuvable/,
  );
  const markup = renderToString(
    createElement(
      MemoryRouter,
      null,
      createElement(MarketplaceProductNotFound, {
        message: "Produit introuvable.",
      }),
    ),
  );
  assert.match(markup, /Produit introuvable/);
  assert.doesNotMatch(markup, /Modifier le produit/);
});

test("editing another store's product stops before loading its assets", async () => {
  queryLog.length = 0;
  await assert.rejects(
    productsService.getProductForEdit("product-B"),
    /Produit introuvable/,
  );
  const productReads = queryLog.filter(({ table }) => table === "products");
  assert.equal(productReads.length, 1);
  assert.ok(
    productReads[0].eq.some(
      ([column, value]) => column === "id" && value === "product-B",
    ),
  );
  assert.ok(
    productReads[0].eq.some(
      ([column, value]) => column === "store_id" && value === "store-A",
    ),
  );
});

test("a store without products returns an empty catalogue state", async () => {
  const products = await marketplaceService.getMarketplaceProducts("store-empty");
  assert.deepEqual(products, []);
  const markup = renderToString(
    createElement(MarketplaceEmptyState),
  );
  assert.match(markup, /Vous n’avez pas encore de produit/);
  assert.ok(
    queryLog.some(
      ({ table, eq }) =>
        table === "products" &&
        eq.some(([column, value]) => column === "store_id" && value === "store-empty"),
    ),
  );
});

test("dashboard counts and top products include only the selected store", async () => {
  const dashboard = await dashboardService.getDashboardData(
    "30d",
    "store-A",
    createdAt,
  );

  assert.equal(dashboard.stats.products, 1);
  assert.equal(dashboard.stats.totalOrders, 1);
  assert.equal(dashboard.stats.totalEarnings, 100);
  assert.equal(dashboard.stats.totalSales, 2);
  assert.deepEqual(
    dashboard.topProducts.map((product) => product.name),
    ["Produit boutique A"],
  );
  assert.ok(
    queryLog.some(
      ({ table, eq }) =>
        table === "order_items" &&
        eq.some(([column, value]) => column === "store_id" && value === "store-A"),
    ),
  );
  assert.ok(
    queryLog.some(
      ({ table, eq }) =>
        table === "vendor_orders" &&
        eq.some(([column, value]) => column === "store_id" && value === "store-A"),
    ),
  );
});
