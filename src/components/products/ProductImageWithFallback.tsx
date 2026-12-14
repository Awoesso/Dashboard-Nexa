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
  fallbackClassName = "flex h-full w-full items-center justify-center bg-[color:var(--vs-color-neutral-100)] text-[color:var(--vs-color-text-secondary)]",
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
      loading="lazy"
      decoding="async"
      onError={() => setFailedSrc(src)}
      className={imageClassName}
    />
  );
};

export default ProductImageWithFallback;
