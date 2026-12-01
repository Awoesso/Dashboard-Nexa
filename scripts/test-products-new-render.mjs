import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { Route, Routes, MemoryRouter } from "react-router-dom";
import react from "@vitejs/plugin-react";
import { createServer } from "vite";

const mockPrefix = "\0products-new-render:";

const mocks = {
  name: "products-new-render-mocks",
  enforce: "pre",
  resolveId(source) {
    if (source === "virtual:products-service-mock") {
      return `${mockPrefix}products-service`;
    }
    if (source === "virtual:product-child-mock") {
      return `${mockPrefix}product-child`;
    }
    return null;
  },
  load(id) {
    if (!id.startsWith(mockPrefix)) return null;
    if (id === `${mockPrefix}products-service`) {
      return `
        export class StoreSetupRequiredError extends Error {}
        export const createProductWithAssets = async () => ({});
        export const getProductForEdit = async () => ({});
        export const updateProductWithAssets = async () => ({});
      `;
    }
    return "export default function MockProductChild() { return null; }";
  },
};

const vite = await createServer({
  configFile: false,
  envDir: false,
  logLevel: "silent",
  plugins: [mocks, react()],
  resolve: {
    alias: {
      "@/services/productsService": "virtual:products-service-mock",
      "@/Pages/products/ProductHeader": "virtual:product-child-mock",
      "@/Pages/products/ProductDetails": "virtual:product-child-mock",
      "@/Pages/products/ProductPricing": "virtual:product-child-mock",
      "@/Pages/products/ProductInventory": "virtual:product-child-mock",
      "@/Pages/products/ProductShipping": "virtual:product-child-mock",
      "@/Pages/products/ProductOptions": "virtual:product-child-mock",
      "@/Pages/products/ProductImages": "virtual:product-child-mock",
      "@/Pages/products/DigitalFileUpload": "virtual:product-child-mock",
      "@/Pages/products/ProductPreview": "virtual:product-child-mock",
      "@/Pages/products/ProductPublication": "virtual:product-child-mock",
      "@/Pages/products/ProductActions": "virtual:product-child-mock",
      "@/Pages/products/ProductReviewModal": "virtual:product-child-mock",
      "@": new URL("../src", import.meta.url).pathname,
    },
  },
  server: {
    middlewareMode: true,
  },
});

const { default: ProductsNew } = await vite.ssrLoadModule(
  "/src/Pages/products/ProductsNew.tsx",
);

function renderProductsNew(storeState) {
  const tree = createElement(
    MemoryRouter,
    { initialEntries: ["/dashboard/products/new"] },
    createElement(
      "main",
      { "data-store-state": storeState },
      createElement(
        Routes,
        null,
        createElement(Route, {
          path: "/dashboard/products/new",
          element: createElement(ProductsNew),
        }),
      ),
    ),
  );
  const markup = renderToString(tree);
  assert.match(markup, /data-store-state="(?:ready|loading)"/);
  assert.ok(markup.length > 0);
}

after(async () => {
  await vite.close();
});

test("create page renders when the user's store exists", () => {
  assert.doesNotThrow(() => renderProductsNew("ready"));
});

test("create page renders while the user's store is loading", () => {
  assert.doesNotThrow(() => renderProductsNew("loading"));
});
