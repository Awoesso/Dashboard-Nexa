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
const {
  COMPARE_PRICE_INVALID_FORMAT_MESSAGE,
  parseProductPrice,
  PRICE_INVALID_FORMAT_MESSAGE,
  validateProductForm,
} = await vite.ssrLoadModule(
  "/src/Pages/products/productValidation.ts",
);
const { default: ProductPricing } = await vite.ssrLoadModule(
  "/src/Pages/products/ProductPricing.tsx",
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

const validPriceForm = (overrides = {}) => ({
  ...emptyProductForm,
  productName: "Produit test",
  price: "1000",
  ...overrides,
});

const validatePriceForm = (form) =>
  validateProductForm(form, {
    digitalFile: null,
    isEditing: false,
    existingDigitalFile: false,
    removeExistingDigitalFile: false,
  });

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
  assert.equal(errors.price, PRICE_INVALID_FORMAT_MESSAGE);
});

test("compare price is optional when empty", () => {
  assert.deepEqual(
    validatePriceForm(validPriceForm({ comparePrice: "" })),
    {},
  );
});

test("compare price equal to the sale price is accepted", () => {
  assert.deepEqual(
    validatePriceForm(validPriceForm({ comparePrice: "1 000" })),
    {},
  );
});

test("compare price below the sale price is rejected", () => {
  assert.equal(
    validatePriceForm(validPriceForm({ comparePrice: "999" })).comparePrice,
    "Le prix de comparaison doit être supérieur ou égal au prix de vente.",
  );
});

test("compare price above the sale price is accepted", () => {
  assert.deepEqual(
    validatePriceForm(validPriceForm({ comparePrice: "1 200" })),
    {},
  );
});

test("comma decimals and grouped spaces are parsed", () => {
  assert.equal(parseProductPrice("1 234,56"), 1234.56);
  assert.equal(parseProductPrice("1\u00a0234,56"), 1234.56);
  assert.deepEqual(
    validatePriceForm(
      validPriceForm({
        price: "1 000,50",
        comparePrice: "1 200,75",
      }),
    ),
    {},
  );
});

test("currency symbols are rejected with an inline compare-price error", () => {
  const form = validPriceForm({ comparePrice: "1 200 XOF" });
  const errors = validatePriceForm(form);
  assert.equal(errors.comparePrice, COMPARE_PRICE_INVALID_FORMAT_MESSAGE);

  const markup = renderToString(
    createElement(ProductPricing, {
      form,
      errors,
      updateForm: () => {},
    }),
  );
  assert.match(markup, /aria-describedby="product-compare-price-error"/);
  assert.ok(
    markup.indexOf('id="product-compare-price-error"') >
      markup.indexOf('id="product-compare-price"'),
  );
  assert.match(markup, /Saisissez un prix comparé valide/);
});

test("an empty sale price remains an error even with a compare price", () => {
  const errors = validatePriceForm(
    validPriceForm({ price: "", comparePrice: "1 200" }),
  );
  assert.equal(errors.price, "Le prix est obligatoire.");
  assert.equal(errors.comparePrice, undefined);
});

test("zero sale price is valid with an empty, equal, or higher compare price", () => {
  for (const comparePrice of ["", "0", "1"]) {
    assert.deepEqual(
      validatePriceForm(validPriceForm({ price: "0", comparePrice })),
      {},
    );
  }
});

test("invalid sale-price format receives a field error", () => {
  const errors = validatePriceForm(
    validPriceForm({ price: "1 000 XOF" }),
  );
  assert.equal(errors.price, PRICE_INVALID_FORMAT_MESSAGE);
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
