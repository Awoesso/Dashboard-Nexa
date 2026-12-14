import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";

const mockPrefix = "\0product-image-test:";
const uploadedObjects = [];
const serviceSupabase = {
  storage: {
    from(bucket) {
      return {
        async upload(path, file, options) {
          uploadedObjects.push({ bucket, path, file, options });
          return { error: null };
        },
      };
    },
  },
};
globalThis.__productImageSupabase = serviceSupabase;

const mocks = {
  name: "product-image-test-mocks",
  enforce: "pre",
  resolveId(source, importer) {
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
      return `${mockPrefix}image-access`;
    }
    return null;
  },
  load(id) {
    if (id === `${mockPrefix}supabase`) {
      return "export const supabase = globalThis.__productImageSupabase;";
    }
    if (id === `${mockPrefix}image-access`) {
      return "export const fetchProductImagePreview = async () => '';";
    }
    return null;
  },
};

const vite = await createServer({
  configFile: false,
  envDir: false,
  logLevel: "silent",
  plugins: [mocks],
  server: { middlewareMode: true },
});

const images = await vite.ssrLoadModule("/src/lib/productImageUtils.ts");
const productsService = await vite.ssrLoadModule(
  "/src/services/productsService.ts",
);

function makeFile(name, type, size) {
  return new File([new Uint8Array(size)], name, { type });
}

function withCanvas({ outputSize, outputType = "image/webp" }, callback) {
  const previousImage = Object.getOwnPropertyDescriptor(globalThis, "Image");
  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  let drawnDimensions;
  let canvasDimensions;
  let encodedOptions;

  class MockImage {
    naturalWidth = 4000;
    naturalHeight = 2000;
    onload;
    onerror;

    set src(_value) {
      queueMicrotask(() => this.onload?.());
    }
  }

  const canvas = {
    width: 0,
    height: 0,
    getContext() {
      return {
        drawImage(_image, _x, _y, width, height) {
          drawnDimensions = { width, height };
        },
      };
    },
    toBlob(callback, type, quality) {
      canvasDimensions = { width: this.width, height: this.height };
      encodedOptions = { type, quality };
      callback(new Blob([new Uint8Array(outputSize)], { type: outputType }));
    },
  };

  Object.defineProperty(globalThis, "Image", {
    configurable: true,
    value: MockImage,
  });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { createElement: () => canvas },
  });

  return Promise.resolve()
    .then(callback)
    .then((result) => ({
      result,
      drawnDimensions,
      canvasDimensions,
      encodedOptions,
    }))
    .finally(() => {
      if (previousImage) {
        Object.defineProperty(globalThis, "Image", previousImage);
      } else {
        delete globalThis.Image;
      }
      if (previousDocument) {
        Object.defineProperty(globalThis, "document", previousDocument);
      } else {
        delete globalThis.document;
      }
    });
}

after(async () => {
  delete globalThis.__productImageSupabase;
  await vite.close();
});

test("La sélection accepte quatre images, refuse la cinquième et préserve l’ordre de couverture", () => {
  const firstFour = Array.from({ length: 4 }, (_, index) =>
    makeFile(`image-${index + 1}.jpg`, "image/jpeg", 10),
  );
  const accepted = images.selectProductImageFiles(0, firstFour);
  assert.equal(accepted.acceptedFiles.length, 4);
  assert.equal(accepted.error, null);
  assert.equal(accepted.acceptedFiles[0], firstFour[0]);

  const overLimit = images.selectProductImageFiles(0, [
    ...firstFour,
    makeFile("image-5.jpg", "image/jpeg", 10),
  ]);
  assert.equal(overLimit.acceptedFiles.length, 4);
  assert.equal(
    overLimit.error,
    "Limite atteinte : 4 images maximum par produit.",
  );

  const atLimit = images.selectProductImageFiles(4, [firstFour[0]]);
  assert.equal(atLimit.acceptedFiles.length, 0);
  assert.equal(
    atLimit.error,
    "Limite atteinte : 4 images maximum par produit.",
  );
});

test("service accepts four images and rejects a fifth before product creation", async () => {
  const originalAuth = serviceSupabase.auth;
  const originalFrom = serviceSupabase.from;
  const originalStorage = serviceSupabase.storage;
  const operations = [];

  serviceSupabase.auth = {
    async getUser() {
      return { data: { user: { id: "owner" } }, error: null };
    },
  };
  serviceSupabase.from = (table) => {
    let operation = "select";
    let values;
    const builder = {
      select() {
        return this;
      },
      eq() {
        return this;
      },
      insert(insertedValues) {
        operation = "insert";
        values = insertedValues;
        if (table === "products") {
          operations.push({ type: "create-product", values });
        }
        return this;
      },
      maybeSingle() {
        return Promise.resolve({
          data: table === "stores" ? { id: "test-store" } : null,
          error: null,
        });
      },
      single() {
        if (table === "products" && operation === "insert") {
          return Promise.resolve({ data: { id: "test-product" }, error: null });
        }
        if (table === "product_images" && operation === "insert") {
          operations.push({ type: "insert-image-row", values });
          return Promise.resolve({
            data: { id: `image-${operations.length}` },
            error: null,
          });
        }
        return Promise.resolve({ data: {}, error: null });
      },
    };
    return builder;
  };
  serviceSupabase.storage = {
    from(bucket) {
      return {
        async upload(path, file, options) {
          operations.push({ type: "upload-image", bucket, path, file, options });
          return { error: null };
        },
        async remove() {
          return { error: null };
        },
      };
    },
  };

  try {
    const fourImages = Array.from({ length: 4 }, (_, index) =>
      makeFile(`image-${index + 1}.jpg`, "image/jpeg", 10),
    );
    await productsService.createProductWithAssets(
      { name: "Test", price: 1 },
      { images: fourImages },
    );

    assert.equal(
      operations.filter((operation) => operation.type === "insert-image-row").length,
      4,
    );
    assert.deepEqual(
      operations
        .filter((operation) => operation.type === "insert-image-row")
        .map((operation) => operation.values.sort_order),
      [0, 1, 2, 3],
    );

    await assert.rejects(
      productsService.createProductWithAssets(
        { name: "Test", price: 1 },
        { images: [...fourImages, makeFile("image-5.jpg", "image/jpeg", 10)] },
      ),
      /4 images/,
    );
    assert.equal(
      operations.filter((operation) => operation.type === "create-product").length,
      1,
    );
  } finally {
    if (originalAuth === undefined) delete serviceSupabase.auth;
    else serviceSupabase.auth = originalAuth;
    if (originalFrom === undefined) delete serviceSupabase.from;
    else serviceSupabase.from = originalFrom;
    serviceSupabase.storage = originalStorage;
  }
});

test("legacy images can be removed, but new images cannot exceed four", async () => {
  const originalStorage = serviceSupabase.storage;
  const currentImages = Array.from({ length: 6 }, (_, index) => ({
    id: `image-${index}`,
    storage_path: `products/test-product/image-${index}.webp`,
    storage_bucket: "product-covers-draft",
    sort_order: index,
  }));
  const operations = [];

  serviceSupabase.auth = {
    async getUser() {
      return { data: { user: { id: "owner" } }, error: null };
    },
  };
  serviceSupabase.from = (table) => {
    let operation = "select";
    let values;
    let ids = [];
    const builder = {
      select() {
        return this;
      },
      eq() {
        return this;
      },
      in(_column, selectedIds) {
        ids = selectedIds;
        return this;
      },
      insert(insertedValues) {
        operation = "insert";
        values = insertedValues;
        return this;
      },
      delete() {
        operation = "delete";
        return this;
      },
      update(updatedValues) {
        operation = "update";
        values = updatedValues;
        return this;
      },
      maybeSingle() {
        if (table === "products" && operation === "select") {
          return Promise.resolve({
            data: {
              id: "test-product",
              store_id: "test-store",
              name: "Test product",
              slug: "test-product",
              status: "draft",
            },
            error: null,
          });
        }
        if (table === "stores") {
          return Promise.resolve({ data: { id: "test-store" }, error: null });
        }
        return Promise.resolve({ data: { id: "test-product" }, error: null });
      },
      single() {
        if (table === "product_images" && operation === "insert") {
          operations.push({ type: "insert-image-row", values });
          return Promise.resolve({
            data: { id: "replacement-image" },
            error: null,
          });
        }
        if (table === "products") {
          return Promise.resolve({ data: { id: "test-product" }, error: null });
        }
        return Promise.resolve({ data: {}, error: null });
      },
      then(resolve, reject) {
        if (table === "product_images" && operation === "select") {
          return Promise.resolve({ data: currentImages, error: null }).then(
            resolve,
            reject,
          );
        }
        if (table === "product_files" && operation === "select") {
          return Promise.resolve({ data: [], error: null }).then(resolve, reject);
        }
        if (table === "product_images" && operation === "delete") {
          operations.push({ type: "delete-image-row", ids });
          return Promise.resolve({
            data: ids.map((id) => ({ id })),
            error: null,
          }).then(resolve, reject);
        }
        return Promise.resolve({ data: [], error: null }).then(resolve, reject);
      },
    };
    return builder;
  };
  serviceSupabase.storage = {
    from(bucket) {
      return {
        async upload(path, file, options) {
          operations.push({ type: "upload-image", bucket, path, file, options });
          return { error: null };
        },
        async remove(paths) {
          operations.push({ type: "remove-storage", bucket, paths });
          return { error: null };
        },
      };
    },
  };

  try {
    await withCanvas({ outputSize: 512 }, () =>
      productsService.updateProductWithAssets(
        "test-product",
        {
          name: "Test product",
          price: 1,
          status: "draft",
          product_type: "physical",
        },
        {
          keepImageStoragePaths: currentImages
            .slice(0, 3)
            .map((image) => image.storage_path),
          images: [makeFile("replacement.jpg", "image/jpeg", 1024)],
        },
      ),
    );

    const deletedAt = operations.findIndex(
      (operation) => operation.type === "delete-image-row",
    );
    const insertedAt = operations.findIndex(
      (operation) => operation.type === "insert-image-row",
    );
    assert.ok(deletedAt >= 0);
    assert.ok(insertedAt > deletedAt);
    assert.equal(operations[insertedAt].values.sort_order, 3);
    assert.deepEqual(
      operations[deletedAt].ids,
      currentImages.slice(3).map((image) => image.id),
    );

    await productsService.updateProductWithAssets(
      "test-product",
      {
        name: "Test product",
        price: 1,
        status: "draft",
        product_type: "physical",
      },
      {
        keepImageStoragePaths: currentImages
          .slice(0, 5)
          .map((image) => image.storage_path),
      },
    );
    assert.equal(
      operations.filter((operation) => operation.type === "insert-image-row").length,
      1,
    );

    await assert.rejects(
      productsService.updateProductWithAssets(
        "test-product",
        {
          name: "Test product",
          price: 1,
          status: "draft",
          product_type: "physical",
        },
        {
          keepImageStoragePaths: currentImages
            .slice(0, 4)
            .map((image) => image.storage_path),
          images: [makeFile("fifth-image.jpg", "image/jpeg", 1024)],
        },
      ),
      /4 images/,
    );
    assert.equal(
      operations.filter((operation) => operation.type === "upload-image").length,
      1,
    );
  } finally {
    delete serviceSupabase.auth;
    delete serviceSupabase.from;
    serviceSupabase.storage = originalStorage;
  }
});

test("six-megabyte image is resized and converted before Storage upload", async () => {
  uploadedObjects.length = 0;
  const source = makeFile("large-photo.jpg", "image/jpeg", 6 * 1024 * 1024);
  const prepared = await withCanvas(
    { outputSize: 1024 },
    () => productsService.uploadProductImage({
      productId: "test-product",
      file: source,
    }),
  );

  assert.deepEqual(prepared.drawnDimensions, { width: 1600, height: 800 });
  assert.deepEqual(prepared.canvasDimensions, { width: 1600, height: 800 });
  assert.deepEqual(prepared.encodedOptions, {
    type: "image/webp",
    quality: 0.8,
  });
  assert.equal(uploadedObjects.length, 1);
  assert.equal(uploadedObjects[0].file.type, "image/webp");
  assert.ok(uploadedObjects[0].file.size < 3 * 1024 * 1024);
  assert.match(uploadedObjects[0].path, /\.webp$/);
});

test("non-image and images still over three MiB are rejected before upload", async () => {
  uploadedObjects.length = 0;
  await assert.rejects(
    productsService.uploadProductImage({
      productId: "test-product",
      file: makeFile("document.txt", "text/plain", 10),
    }),
    /JPEG, PNG ou WebP/,
  );

  const source = makeFile("too-large.png", "image/png", 6 * 1024 * 1024);
  await withCanvas({ outputSize: 4 * 1024 * 1024 }, async () => {
    await assert.rejects(
      productsService.uploadProductImage({
        productId: "test-product",
        file: source,
      }),
      /3 Mio après compression/,
    );
  });
  assert.equal(uploadedObjects.length, 0);
});

test("keeps the original when WebP encoding would make it larger", async () => {
  uploadedObjects.length = 0;
  const source = makeFile("small.png", "image/png", 1024 * 1024);
  await withCanvas({ outputSize: 2 * 1024 * 1024 }, () =>
    productsService.uploadProductImage({
      productId: "test-product",
      file: source,
    }),
  );

  assert.equal(uploadedObjects[0].file, source);
  assert.equal(uploadedObjects[0].options.contentType, "image/png");
});
