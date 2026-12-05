import { useState } from "react";

interface ProductImageWithFallbackProps {
  src?: string | null;
  productName?: string | null;
  alt: string;
  imageClassName?: string;
  fallbackClassName?: string;
}

const ProductImageWithFallback = ({
  src,
  productName,
  alt,
  imageClassName = "h-full w-full object-cover",
  fallbackClassName = "flex h-full w-full items-center justify-center bg-gray-100 text-gray-500",
}: ProductImageWithFallbackProps) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    const initial = productName?.trim().charAt(0).toUpperCase() || "P";

    return (
      <div
        role="img"
        aria-label={`${alt} — image indisponible`}
        className={fallbackClassName}
      >
        <span aria-hidden="true">{initial}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailedSrc(src)}
      className={imageClassName}
    />
  );
};

export default ProductImageWithFallback;
