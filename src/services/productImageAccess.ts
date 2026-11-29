import { supabase } from "@/lib/supabase";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseApiKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
)?.trim();

export const fetchProductImagePreview = async (
  imageId: string,
): Promise<string> => {
  if (!supabaseUrl || !supabaseApiKey) {
    throw new Error("Supabase image access is not configured.");
  }

  const { data, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) {
    throw new Error(`Unable to verify image access: ${sessionError.message}`);
  }

  const response = await fetch(
    `${supabaseUrl}/functions/v1/serve-product-image?image_id=${encodeURIComponent(imageId)}`,
    {
      headers: {
        apikey: supabaseApiKey,
        Authorization: `Bearer ${data.session?.access_token ?? supabaseApiKey}`,
      },
    },
  );

  if (!response.ok) {
    throw new Error(`Unable to load product image (HTTP ${response.status}).`);
  }

  const imageBlob = await response.blob();
  if (!imageBlob.type.startsWith("image/")) {
    throw new Error("The product image service returned an invalid file.");
  }

  return URL.createObjectURL(imageBlob);
};
