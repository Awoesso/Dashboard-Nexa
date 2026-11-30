import { createClient } from "npm:@supabase/supabase-js@2";

const allowedBuckets = new Set([
  "product-covers",
  "product-covers-draft",
]);
const maxImageBytes = 3 * 1024 * 1024;
const signatureBytes = 12;

const detectImageType = (bytes: Uint8Array): string | null => {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "image/jpeg";
  }

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  if (
    bytes.length >= 6 &&
    String.fromCharCode(...bytes.subarray(0, 6)).match(/^GIF8[79]a$/)
  ) {
    return "image/gif";
  }

  if (
    bytes.length >= signatureBytes &&
    String.fromCharCode(...bytes.subarray(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.subarray(8, 12)) === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

const responseHeaders = {
  ...corsHeaders,
  "Cache-Control": "private, no-store, max-age=0, must-revalidate",
  "CDN-Cache-Control": "no-store",
  "Surrogate-Control": "no-store",
  "Pragma": "no-cache",
  "Expires": "0",
  "Vary": "Authorization, apikey",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
  "Content-Disposition": "inline",
};

const errorResponse = (status: number, message: string) =>
  new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      ...responseHeaders,
      "Content-Type": "application/json",
    },
  });

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: responseHeaders });
  }
  if (request.method !== "GET") {
    return errorResponse(405, "Method not allowed");
  }

  const imageId = new URL(request.url).searchParams.get("image_id");
  if (!imageId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(imageId)) {
    return errorResponse(400, "A valid image id is required");
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    console.error("Product image service configuration is incomplete");
    return errorResponse(500, "Image service is not configured");
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let userId: string | null = null;
  const authorization = request.headers.get("authorization");
  if (authorization) {
    const bearer = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!bearer) {
      return errorResponse(401, "Unauthorized");
    }
    if (bearer !== anonKey && bearer !== request.headers.get("apikey")) {
      const authClient = createClient(supabaseUrl, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data, error } = await authClient.auth.getUser(bearer);
      if (error || !data.user) {
        return errorResponse(401, "Unauthorized");
      }
      userId = data.user.id;
    }
  }

  const { data: image, error: imageError } = await admin
    .from("product_images")
    .select("id, product_id, storage_bucket, storage_path")
    .eq("id", imageId)
    .maybeSingle();

  if (imageError) {
    console.error("Unable to load product image metadata:", imageError);
    return errorResponse(500, "Unable to load image");
  }
  if (
    !image ||
    !allowedBuckets.has(image.storage_bucket) ||
    typeof image.storage_path !== "string"
  ) {
    return errorResponse(404, "Image not found");
  }

  const pathParts = image.storage_path.split("/");
  if (
    pathParts.length !== 3 ||
    pathParts[0] !== "products" ||
    pathParts[1] !== image.product_id ||
    !pathParts[2] ||
    pathParts[2] === "." ||
    pathParts[2] === ".."
  ) {
    console.error("Product image has an invalid storage path", image.id);
    return errorResponse(404, "Image not found");
  }

  const { data: product, error: productError } = await admin
    .from("products")
    .select("id, status, store_id")
    .eq("id", image.product_id)
    .maybeSingle();

  if (productError) {
    console.error("Unable to load product for image authorization:", productError);
    return errorResponse(500, "Unable to authorize image");
  }
  if (!product?.store_id) {
    return errorResponse(404, "Image not found");
  }

  const { data: store, error: storeError } = await admin
    .from("stores")
    .select("owner_id, status")
    .eq("id", product.store_id)
    .maybeSingle();

  if (storeError) {
    console.error("Unable to load store for image authorization:", storeError);
    return errorResponse(500, "Unable to authorize image");
  }
  if (!store) {
    return errorResponse(404, "Image not found");
  }

  const isOwner = userId !== null && store.owner_id === userId;
  const isPubliclyVisible =
    image.storage_bucket === "product-covers" &&
    product.status === "published" &&
    store.status === "active";
  if (!isOwner && !isPubliclyVisible) {
    return errorResponse(404, "Image not found");
  }

  const imageStorage = admin.storage.from(image.storage_bucket);
  const { data: imageInfo, error: imageInfoError } = await imageStorage
    .info(image.storage_path);

  if (imageInfoError) {
    console.error("Unable to inspect product image in private Storage:", imageInfoError);
    return errorResponse(500, "Unable to inspect image");
  }
  if (
    typeof imageInfo.size === "number" &&
    imageInfo.size > maxImageBytes
  ) {
    return errorResponse(413, "Image exceeds the 3 MiB limit");
  }

  const { data: imageStream, error: downloadError } = await imageStorage
    .download(image.storage_path)
    .asStream();

  if (downloadError || !imageStream) {
    console.error("Unable to read product image from private Storage:", downloadError);
    return errorResponse(500, "Unable to read image");
  }

  const reader = imageStream.getReader();
  const imageBytes = new Uint8Array(maxImageBytes);
  const signature = new Uint8Array(signatureBytes);
  let totalBytes = 0;
  let signatureLength = 0;
  let contentType: string | null = null;
  const cancelDownload = async (reason: string) => {
    try {
      await reader.cancel(reason);
    } catch (error) {
      console.error("Unable to cancel product image download:", error);
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }

      if (!value?.byteLength) {
        continue;
      }
      if (totalBytes + value.byteLength > maxImageBytes) {
        await cancelDownload("Image exceeds the 3 MiB limit");
        return errorResponse(413, "Image exceeds the 3 MiB limit");
      }

      imageBytes.set(value, totalBytes);
      totalBytes += value.byteLength;

      if (signatureLength < signatureBytes) {
        const bytesToCopy = Math.min(
          signatureBytes - signatureLength,
          value.byteLength,
        );
        signature.set(
          value.subarray(0, bytesToCopy),
          signatureLength,
        );
        signatureLength += bytesToCopy;
      }

      contentType = detectImageType(signature.subarray(0, signatureLength));
      if (!contentType && signatureLength === signatureBytes) {
        await cancelDownload("Unsupported image format");
        return errorResponse(415, "Unsupported image format");
      }
    }
  } catch (error) {
    console.error("Product image stream failed:", error);
    return errorResponse(500, "Unable to read image");
  } finally {
    reader.releaseLock();
  }

  if (!contentType) {
    return errorResponse(415, "Unsupported or incomplete image format");
  }

  return new Response(imageBytes.subarray(0, totalBytes), {
    status: 200,
    headers: {
      ...responseHeaders,
      "Content-Type": contentType,
    },
  });
});
