import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const mockPrefix = "\0product-image-access:";
const supabaseMockId = "virtual:product-image-access-supabase";
const mockState = { session: null };
globalThis.__productImageAccessSupabase = {
  auth: {
    getSession: async () => ({
      data: { session: mockState.session },
      error: null,
    }),
  },
};

const mocks = {
  name: "product-image-access-mocks",
  enforce: "pre",
  resolveId(source) {
    if (source === supabaseMockId) {
      return `${mockPrefix}supabase`;
    }
    return null;
  },
  load(id) {
    if (id === `${mockPrefix}supabase`) {
      return "export const supabase = globalThis.__productImageAccessSupabase;";
    }
    return null;
  },
};

const vite = await createServer({
  configFile: false,
  envDir: false,
  define: {
    "import.meta.env.VITE_SUPABASE_URL": JSON.stringify("http://supabase.local"),
    "import.meta.env.VITE_SUPABASE_ANON_KEY": JSON.stringify("local-public-key"),
  },
  logLevel: "silent",
  plugins: [mocks],
  resolve: {
    alias: [
      { find: "@/lib/supabase", replacement: supabaseMockId },
      { find: "@", replacement: new URL("../src", import.meta.url).pathname },
    ],
  },
  server: { middlewareMode: true },
});

const access = await vite.ssrLoadModule(
  "/src/services/productImageAccess.ts",
);
const { default: ProductImageWithFallback } = await vite.ssrLoadModule(
  "/src/components/products/ProductImageWithFallback.tsx",
);
const { default: ProductImages } = await vite.ssrLoadModule(
  "/src/Pages/products/ProductImages.tsx",
);
const { default: ProductReviewModal } = await vite.ssrLoadModule(
  "/src/Pages/products/ProductReviewModal.tsx",
);

const originalFetch = globalThis.fetch;
const renderImage = (src) => renderToStaticMarkup(
  createElement(ProductImageWithFallback, {
    src,
    productName: "Mug bleu",
    alt: "Mug bleu",
  }),
);

after(async () => {
  globalThis.fetch = originalFetch;
  delete globalThis.__productImageAccessSupabase;
  await vite.close();
});

test("connected requests use the session token and apikey header", async () => {
  const requests = [];
  mockState.session = { access_token: "local-user-token" };
  globalThis.fetch = async (url, options) => {
    requests.push({ url: String(url), headers: options.headers });
    return new Response(new Blob(["webp"], { type: "image/webp" }), {
      status: 200,
    });
  };

  const previewUrl = await access.fetchProductImagePreview("image-uuid");
  assert.match(previewUrl, /^blob:/);
  assert.equal(
    requests[0].url,
    "http://supabase.local/functions/v1/serve-product-image?image_id=image-uuid",
  );
  assert.equal(requests[0].headers.Authorization, "Bearer local-user-token");
  assert.equal(requests[0].headers.apikey, "local-public-key");
  access.revokeProductImagePreview(previewUrl);
});

test("anonymous requests use the public key in both authorization headers", async () => {
  let request;
  mockState.session = null;
  globalThis.fetch = async (url, options) => {
    request = { url: String(url), headers: options.headers };
    return new Response(new Blob(["webp"], { type: "image/webp" }), {
      status: 200,
    });
  };

  await access.fetchProductImagePreview("image-uuid");
  assert.equal(request.headers.Authorization, "Bearer local-public-key");
  assert.equal(request.headers.apikey, "local-public-key");
});

test("HTTP 200 renders an image and no fallback", async () => {
  globalThis.fetch = async () => new Response(
    new Blob(["webp"], { type: "image/webp" }),
    { status: 200 },
  );
  const previewUrl = await access.fetchProductImagePreview("image-uuid");
  const markup = renderImage(previewUrl);
  assert.match(markup, /<img/);
  assert.doesNotMatch(markup, /image indisponible/);
  access.revokeProductImagePreview(previewUrl);
});

for (const { status, kind } of [
  { status: 401, kind: "unauthorized" },
  { status: 403, kind: "unauthorized" },
  { status: 404, kind: "not-found" },
  { status: 500, kind: "server" },
]) {
  test(`HTTP ${status} maps to ${kind} and renders the fallback`, async () => {
    mockState.session = null;
    globalThis.fetch = async () => new Response('{"error":"test"}', { status });
    await assert.rejects(
      access.fetchProductImagePreview("image-uuid"),
      (error) => {
        assert.equal(error.kind, kind);
        assert.equal(error.status, status);
        assert.ok(error.message.length > 0);
        return true;
      },
    );

    const markup = renderImage("");
    assert.match(markup, />M</);
    assert.match(markup, /image indisponible/);
    assert.doesNotMatch(markup, /<img/);
  });
}

test("network failure renders a fallback without retrying", async () => {
  let attempts = 0;
  globalThis.fetch = async () => {
    attempts += 1;
    throw new TypeError("network unavailable");
  };

  await assert.rejects(
    access.fetchProductImagePreview("image-uuid"),
    (error) => error.kind === "network",
  );
  assert.equal(attempts, 1);
  assert.match(renderImage(null), />M</);
});

test("preview cleanup revokes Blob URLs but leaves storage URLs alone", () => {
  const originalRevokeObjectURL = URL.revokeObjectURL;
  const revokedUrls = [];
  URL.revokeObjectURL = (url) => revokedUrls.push(url);

  try {
    access.revokeProductImagePreview("blob:product-preview");
    access.revokeProductImagePreview("https://storage.example/image.webp");
    assert.deepEqual(revokedUrls, ["blob:product-preview"]);
  } finally {
    URL.revokeObjectURL = originalRevokeObjectURL;
  }
});

test("empty URL renders an accessible product-initial fallback", () => {
  const markup = renderImage("");
  assert.match(markup, /role="img"/);
  assert.match(markup, />M</);
  assert.doesNotMatch(markup, /<img/);
});

test("ProductImages renders the fallback and inline access error for an empty preview", () => {
  const markup = renderToStaticMarkup(
    createElement(ProductImages, {
      images: [{
        id: "image-uuid",
        preview: "",
        previewError: "Cette image est introuvable ou n’est plus disponible.",
      }],
      productName: "Chaise",
      fileInputRef: { current: null },
      validationTargetRef: () => {},
      errors: {},
      onChange: () => {},
      onError: () => {},
    }),
  );
  assert.match(markup, />C</);
  assert.match(markup, /Cette image est introuvable/);
  assert.doesNotMatch(markup, /<img[^>]+src=""/);
});

test("La section des images affiche les libellés français et l’erreur de limite", () => {
  const emptyMarkup = renderToStaticMarkup(
    createElement(ProductImages, {
      images: [],
      fileInputRef: { current: null },
      validationTargetRef: () => {},
      errors: {
        images: "Limite atteinte : 4 images maximum par produit.",
      },
      onChange: () => {},
      onError: () => {},
    }),
  );
  const existingImageMarkup = renderToStaticMarkup(
    createElement(ProductImages, {
      images: [{ id: "image-uuid", preview: "" }],
      fileInputRef: { current: null },
      validationTargetRef: () => {},
      errors: {},
      onChange: () => {},
      onError: () => {},
    }),
  );

  assert.match(emptyMarkup, /Images du produit/);
  assert.match(emptyMarkup, /Choisir des fichiers/);
  assert.match(emptyMarkup, /Limite atteinte : 4 images maximum par produit/);
  assert.match(existingImageMarkup, /aria-label="Supprimer l’image 1"/);
  assert.doesNotMatch(emptyMarkup, /Product images|Choose files/);
});

test("ProductReviewModal uses the fallback instead of the missing dashboard image", () => {
  const markup = renderToStaticMarkup(
    createElement(ProductReviewModal, {
      form: {
        productName: "Lampe",
        brand: "",
        category: "Maison",
        description: "",
        price: "100",
        comparePrice: "",
        productType: "physical",
        status: "draft",
        sku: "",
        trackInventory: false,
        stock: "0",
        weight: "",
        length: "",
        width: "",
        height: "",
        hasOptions: false,
        optionName: "Color",
        optionValues: [""],
      },
      images: [],
      digitalFile: null,
      isCreating: false,
      isEditing: false,
      onClose: () => {},
      onCreate: () => {},
    }),
  );
  assert.match(markup, />L</);
  assert.doesNotMatch(markup, /dashboard-preview\.png/);
  assert.doesNotMatch(markup, /<img[^>]+src=""/);
});
