export const MAX_AVATAR_SIZE_BYTES = 2 * 1024 * 1024;
const AVATAR_DIMENSION_LIMIT = 512;

const ALLOWED_AVATAR_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const prepareAvatarImage = async (file: File): Promise<File> => {
  if (!ALLOWED_AVATAR_TYPES.some((type) => type === file.type)) {
    throw new Error("Format non accepté. Utilisez une image JPEG, PNG ou WebP.");
  }

  if (typeof document === "undefined" || typeof Image === "undefined") {
    throw new Error("Impossible de traiter cette image dans ce navigateur.");
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(
        new Error("Format non accepté. Le fichier image est illisible."),
      );
      image.src = objectUrl;
    });

    if (!image.naturalWidth || !image.naturalHeight) {
      throw new Error("Format non accepté. Le fichier image est illisible.");
    }

    const scale = Math.min(
      1,
      AVATAR_DIMENSION_LIMIT / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Impossible de traiter cette image dans ce navigateur.");
    }
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const encode = (type: "image/webp" | "image/jpeg") =>
      new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, type, 0.85);
      });

    let blob = await encode("image/webp");
    if (!blob || blob.type !== "image/webp" || blob.size > MAX_AVATAR_SIZE_BYTES) {
      blob = await encode("image/jpeg");
    }

    if (!blob || !["image/webp", "image/jpeg"].includes(blob.type)) {
      throw new Error("Impossible de traiter cette image dans ce navigateur.");
    }

    if (blob.size > MAX_AVATAR_SIZE_BYTES) {
      throw new Error("Fichier trop lourd. Choisissez une image plus légère.");
    }

    const extension = blob.type === "image/webp" ? "webp" : "jpg";
    return new File([blob], `avatar.${extension}`, {
      type: blob.type,
      lastModified: file.lastModified,
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
};

export const getAvatarErrorMessage = (error: unknown): string => {
  if (error instanceof Error && error.message.startsWith("Format non accepté")) {
    return error.message;
  }
  if (error instanceof Error && error.message.startsWith("Fichier trop lourd")) {
    return error.message;
  }

  const details = error && typeof error === "object"
    ? error as { code?: unknown; status?: unknown; statusCode?: unknown; message?: unknown }
    : {};
  const message = typeof details.message === "string"
    ? details.message.toLowerCase()
    : "";
  const status = String(details.status ?? details.statusCode ?? "");
  const code = String(details.code ?? "");

  if (
    status === "401" ||
    status === "403" ||
    code === "42501" ||
    /permission denied|not authorized|unauthorized|forbidden|row-level security/.test(message)
  ) {
    return "Accès refusé. Vérifiez votre connexion et réessayez.";
  }
  if (
    error instanceof TypeError ||
    /network|fetch|connection|réseau/.test(message)
  ) {
    return "Erreur réseau. Vérifiez votre connexion et réessayez.";
  }
  if (
    status === "413" ||
    /too large|payload|size limit|file size|maximum.*size|exceed.*size/.test(message)
  ) {
    return "Fichier trop lourd. Choisissez une image plus légère.";
  }
  if (/mime|format|image type/.test(message)) {
    return "Format non accepté. Utilisez une image JPEG, PNG ou WebP.";
  }

  return "Impossible d’enregistrer l’avatar pour le moment.";
};
