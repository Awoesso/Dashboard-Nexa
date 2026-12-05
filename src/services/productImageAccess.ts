const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseApiKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
)?.trim();

export type ProductImageAccessErrorKind =
  | "unauthorized"
  | "not-found"
  | "server"
  | "network"
  | "invalid-image"
  | "configuration";

export class ProductImageAccessError extends Error {
  constructor(
    public readonly kind: ProductImageAccessErrorKind,
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "ProductImageAccessError";
  }
}

export const getProductImageAccessErrorMessage = (
  error: unknown,
): string => {
  if (error instanceof ProductImageAccessError) {
    return error.message;
  }

  return "Impossible de charger l’image du produit pour le moment.";
};

export const revokeProductImagePreview = (
  previewUrl: string | null | undefined,
): void => {
  if (previewUrl?.startsWith("blob:")) {
    URL.revokeObjectURL(previewUrl);
  }
};

export const fetchProductImagePreview = async (
  imageId: string,
): Promise<string> => {
  if (!supabaseUrl || !supabaseApiKey) {
    throw new ProductImageAccessError(
      "configuration",
      "Le service d’images n’est pas configuré.",
    );
  }

  const { supabase } = await import("@/lib/supabase");

  let session: Awaited<ReturnType<typeof supabase.auth.getSession>>;
  try {
    session = await supabase.auth.getSession();
  } catch {
    throw new ProductImageAccessError(
      "network",
      "Impossible de vérifier la session pour charger l’image.",
    );
  }

  const { data, error: sessionError } = session;
  if (sessionError) {
    throw new ProductImageAccessError(
      "unauthorized",
      "Impossible de vérifier votre session pour charger l’image.",
    );
  }

  let response: Response;
  try {
    response = await fetch(
      `${supabaseUrl}/functions/v1/serve-product-image?image_id=${encodeURIComponent(imageId)}`,
      {
        headers: {
          apikey: supabaseApiKey,
          Authorization: `Bearer ${data.session?.access_token ?? supabaseApiKey}`,
        },
      },
    );
  } catch {
    throw new ProductImageAccessError(
      "network",
      "Impossible de joindre le service d’images. Vérifiez votre connexion.",
    );
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new ProductImageAccessError(
        "unauthorized",
        "Vous n’êtes pas autorisé à consulter cette image.",
        response.status,
      );
    }
    if (response.status === 404) {
      throw new ProductImageAccessError(
        "not-found",
        "Cette image est introuvable ou n’est plus disponible.",
        response.status,
      );
    }
    if (response.status === 413) {
      throw new ProductImageAccessError(
        "invalid-image",
        "L’image dépasse la limite autorisée de 3 Mio.",
        response.status,
      );
    }
    if (response.status === 415) {
      throw new ProductImageAccessError(
        "invalid-image",
        "Le format de cette image n’est pas pris en charge.",
        response.status,
      );
    }
    throw new ProductImageAccessError(
      "server",
      "Le service d’images a rencontré une erreur. Réessayez plus tard.",
      response.status,
    );
  }

  let imageBlob: Blob;
  try {
    imageBlob = await response.blob();
  } catch {
    throw new ProductImageAccessError(
      "network",
      "Le téléchargement de l’image a été interrompu.",
    );
  }
  if (!imageBlob.type.startsWith("image/")) {
    throw new ProductImageAccessError(
      "invalid-image",
      "Le service d’images a renvoyé un fichier invalide.",
    );
  }

  return URL.createObjectURL(imageBlob);
};
