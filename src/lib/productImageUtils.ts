export const MAX_PRODUCT_IMAGES = 4;
export const PRODUCT_IMAGE_LIMIT_MESSAGE =
  `Limite atteinte : ${MAX_PRODUCT_IMAGES} images maximum par produit.`;
const MAX_PRODUCT_IMAGE_SIZE_BYTES = 3 * 1024 * 1024;

const ALLOWED_PRODUCT_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

const isAllowedProductImageType = (type: string): boolean =>
  ALLOWED_PRODUCT_IMAGE_TYPES.some((allowedType) => allowedType === type);

export const validateProductImageCount = (count: number): void => {
  if (count > MAX_PRODUCT_IMAGES) {
    throw new Error(
      `Un produit ne peut pas contenir plus de ${MAX_PRODUCT_IMAGES} images.`,
    );
  }
};

export const selectProductImageFiles = (
  currentCount: number,
  files: File[],
): { acceptedFiles: File[]; error: string | null } => {
  const validFiles = files.filter((file) =>
    isAllowedProductImageType(file.type),
  );
  const remainingSlots = Math.max(MAX_PRODUCT_IMAGES - currentCount, 0);
  const acceptedFiles = validFiles.slice(0, remainingSlots);
  const messages: string[] = [];

  if (validFiles.length !== files.length) {
    messages.push("Formats acceptés : JPEG, PNG ou WebP.");
  }
  if (acceptedFiles.length !== validFiles.length) {
    messages.push(PRODUCT_IMAGE_LIMIT_MESSAGE);
  }

  return {
    acceptedFiles,
    error: messages.length ? messages.join(" ") : null,
  };
};

export const compressProductImage = async (file: File): Promise<File> => {
  if (typeof document === "undefined" || typeof Image === "undefined") {
    return file;
  }

  let objectUrl: string | null = null;
  try {
    const imageUrl = URL.createObjectURL(file);
    objectUrl = imageUrl;
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Image decoding failed."));
      image.src = imageUrl;
    });

    if (!image.naturalWidth || !image.naturalHeight) {
      return file;
    }

    const scale = Math.min(
      1,
      1600 / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) {
      return file;
    }
    context.drawImage(image, 0, 0, width, height);

    const compressed = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/webp", 0.8);
    });
    if (
      !compressed ||
      compressed.type !== "image/webp" ||
      compressed.size >= file.size
    ) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "product-image";
    return new File([compressed], `${baseName}.webp`, {
      type: "image/webp",
      lastModified: file.lastModified,
    });
  } catch (error) {
    console.warn("Product image compression failed; using the original.", error);
    return file;
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
};

export const prepareProductImageForUpload = async (
  file: File,
): Promise<File> => {
  if (!isAllowedProductImageType(file.type)) {
    throw new Error("Format d’image non pris en charge. Utilisez JPEG, PNG ou WebP.");
  }

  const preparedFile = await compressProductImage(file);
  if (preparedFile.size > MAX_PRODUCT_IMAGE_SIZE_BYTES) {
    throw new Error(
      "L’image dépasse 3 Mio après compression. Choisissez une image moins lourde.",
    );
  }

  return preparedFile;
};
