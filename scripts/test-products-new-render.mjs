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
const { validateProductForm } = await vite.ssrLoadModule(
  "/src/Pages/products/productValidation.ts",
);

const emptyProductForm = {
  productType: "physical",
  status: "draft",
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
  optionName: "",
  optionValues: [""],
};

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

test("product review blocks an empty form", () => {
  const errors = validateProductForm(emptyProductForm, {
    digitalFile: null,
    isEditing: false,
    existingDigitalFile: false,
    removeExistingDigitalFile: false,
  });
  assert.ok(errors.productName);
  assert.ok(errors.price);
});

test("product review reports multiple blocking fields", () => {
  const errors = validateProductForm(
    { ...emptyProductForm, stock: "" },
    {
      digitalFile: null,
      isEditing: false,
      existingDigitalFile: false,
      removeExistingDigitalFile: false,
    },
  );
  assert.ok(errors.productName);
  assert.ok(errors.price);
  assert.ok(errors.stock);
});

test("product review rejects a malformed price", () => {
  const errors = validateProductForm(
    { ...emptyProductForm, productName: "Produit test", price: "invalid" },
    {
      digitalFile: null,
      isEditing: false,
      existingDigitalFile: false,
      removeExistingDigitalFile: false,
    },
  );
  assert.equal(errors.price, "Saisissez un prix valide, supérieur ou égal à zéro.");
});

test("a complete physical product can be reviewed without an image", () => {
  const errors = validateProductForm(
    { ...emptyProductForm, productName: "Produit test", price: "1000" },
    {
      digitalFile: null,
      isEditing: false,
      existingDigitalFile: false,
      removeExistingDigitalFile: false,
    },
  );
  assert.deepEqual(errors, {});
});

test("correcting invalid fields allows the next review attempt", () => {
  const options = {
    digitalFile: null,
    isEditing: false,
    existingDigitalFile: false,
    removeExistingDigitalFile: false,
  };
  const invalidErrors = validateProductForm(emptyProductForm, options);
  assert.ok(invalidErrors.productName);
  assert.ok(invalidErrors.price);

  const correctedErrors = validateProductForm(
    { ...emptyProductForm, productName: "Produit test", price: "1000" },
    options,
  );
  assert.deepEqual(correctedErrors, {});
});

test("an image validation error prevents product review", () => {
  const errors = validateProductForm(
    { ...emptyProductForm, productName: "Produit test", price: "1000" },
    {
      imageError: "Format d’image non pris en charge.",
      digitalFile: null,
      isEditing: false,
      existingDigitalFile: false,
      removeExistingDigitalFile: false,
    },
  );
  assert.match(errors.images, /Format/);
});
