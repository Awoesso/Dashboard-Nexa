import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FileText } from "lucide-react";
import { Link } from "react-router-dom";
import type { DashboardTopProduct } from "@/services/dashboard.service";
import { fetchProductImagePreview } from "@/services/productImageAccess";
import { formatMoney } from "@/lib/display";
import { t } from "@/lib/locale.fr-TG";

type DocPerformanceProps = {
  products: DashboardTopProduct[];
};

const COLUMNS = [
  "products.columnProduct",
  "products.columnPrice",
  "products.columnSales",
  "products.columnRevenue",
  "products.columnStatus",
] as const;



const DOCPERFORMANCE = ({ products }: DocPerformanceProps) => {
  /* Sans vente, le classement n'existe pas : on affiche le catalogue. */
  const hasSales = products.some((product) => product.sales > 0);
  const imageIds = Array.from(new Set(
    products.flatMap((product) =>
      product.coverImageId ? [product.coverImageId] : [],
    ),
  ));
  const imageRequestKey = imageIds.join("|");
  const imageRequestKeyRef = useRef(imageRequestKey);
  const [imageUrls, setImageUrls] = useState<{
    requestKey: string;
    urls: ReadonlyMap<string, string>;
  }>({ requestKey: "", urls: new Map() });

  useLayoutEffect(() => {
    imageRequestKeyRef.current = imageRequestKey;
  }, [imageRequestKey]);

  useEffect(() => {
    let active = true;
    const createdUrls = new Set<string>();

    for (const imageId of imageRequestKey.split("|").filter(Boolean)) {
      void fetchProductImagePreview(imageId)
        .then((url) => {
          if (!active || imageRequestKeyRef.current !== imageRequestKey) {
            URL.revokeObjectURL(url);
            return;
          }

          createdUrls.add(url);
          setImageUrls((current) => {
            const urls = current.requestKey === imageRequestKey
              ? new Map(current.urls)
              : new Map<string, string>();
            urls.set(imageId, url);
            return { requestKey: imageRequestKey, urls };
          });
        })
        .catch((error: unknown) => {
          if (active && imageRequestKeyRef.current === imageRequestKey) {
            console.error(
              `Unable to load Dashboard image ${imageId}:`,
              error,
            );
          }
        });
    }

    return () => {
      active = false;
      createdUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [imageRequestKey]);

  return (
    <section className="rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)]">

      {/* Header */}

      <div className="flex items-center justify-between">

        <div className="flex items-center gap-[var(--vs-space-2)]">

          <div className="rounded-[var(--vs-radius-full)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-1)]">
            <FileText
              size={15}
              strokeWidth={1.8}
              className="text-[color:var(--vs-color-text-secondary)]"
            />
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-x-[var(--vs-space-2)] gap-y-[var(--vs-space-1)]">
            <h2 className="app-section-title text-[color:var(--vs-color-text-primary)]">
              {hasSales ? t("products.titleWithSales") : t("products.title")}
            </h2>

            {!hasSales && products.length > 0 && (
              <span className="rounded-[var(--vs-radius-full)] border border-[color:var(--vs-color-border-default)] px-[var(--vs-space-2)] py-0.5 text-[length:var(--vs-font-size-10)] font-medium text-[color:var(--vs-color-text-secondary)]">
                {t("products.noSalesBadge")}
              </span>
            )}
          </div>

        </div>

        <Link
          type="button"
          to="/dashboard/marketplace"
          className="rounded-[var(--vs-radius-full)] border border-[color:var(--vs-color-border-default)] px-[var(--vs-space-3)] py-[var(--vs-space-1-5)] text-xs font-semibold text-[color:var(--vs-color-text-primary)] transition hover:bg-[color:var(--vs-color-state-hover-surface)]"
        >
          {t("products.showAll")}
        </Link>

      </div>

      {/* Table */}

      <div className="mt-[var(--vs-space-4)] overflow-hidden">

        {/* Table Header */}

        <div className="grid grid-cols-[1.8fr_0.8fr_0.7fr_0.9fr_0.7fr] rounded-[var(--vs-radius-lg)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-subtle)] px-[var(--vs-space-3)] py-[var(--vs-space-2)]">

          {COLUMNS.map((column) => (
            <span
              key={column}
              className="text-[length:var(--vs-font-size-10)] font-semibold uppercase tracking-wide text-[color:var(--vs-color-text-primary)]"
            >
              {t(column)}
            </span>
          ))}

        </div>

        {/* Loading */}

        {/* Empty */}

        {products.length === 0 && (
          <div className="py-[var(--vs-space-8)] text-center text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-text-muted)]">
            {t("products.empty")}
          </div>
        )}

        {/* Rows */}

        {products.map((product) => (
            <Link
              key={product.id}
              to={`/dashboard/marketplace/${product.id}`}
              aria-label={`Consulter le produit ${product.name}`}
              className="grid grid-cols-[1.8fr_0.8fr_0.7fr_0.9fr_0.7fr] items-center border-b border-[color:var(--vs-color-border-subtle)] px-[var(--vs-space-3)] py-[var(--vs-space-2-5)] transition-colors hover:bg-[color:var(--vs-color-state-hover-surface)] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[color:var(--vs-color-primary-500)]"
            >

              {/* Product */}

              <div    className="  flex min-w-0 items-center gap-[var(--vs-space-2)]" >

                <div 
               
                className="h-7 w-7 shrink-0 overflow-hidden rounded-[var(--vs-radius-md)] bg-[color:var(--vs-color-neutral-100)]">

                  {imageUrls.requestKey === imageRequestKey &&
                  product.coverImageId &&
                  imageUrls.urls.has(product.coverImageId) ? (
                    <img
                      src={imageUrls.urls.get(product.coverImageId)}
                      alt={product.name}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <FileText
                        size={13}
                        className="text-[color:var(--vs-color-text-muted)]"
                      />
                    </div>
                  )}

                </div>

                <span className="truncate text-[length:var(--vs-font-size-11)] font-medium text-[color:var(--vs-color-neutral-700)]">
                  {product.name}
                </span>

              </div>

              {/* Price */}

              <span className="text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-neutral-700)]">
                {formatMoney(product.price, product.currency)}
              </span>

              {/* Downloads */}

              <span className="text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-neutral-700)]">
                {product.sales}
              </span>

              {/* Earnings */}

              <span className="text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-neutral-700)]">
                {formatMoney(product.earnings, product.currency)}
              </span>

              {/* Status */}

              <span
                className={`w-fit rounded-[var(--vs-radius-full)] px-[var(--vs-space-2)] py-0.5 text-[length:var(--vs-font-size-9)] font-semibold ${
                  product.status?.toLowerCase() === "published"
                    ? "bg-[color:var(--vs-color-success-100)] text-[color:var(--vs-color-status-success-text)]"
                    : "bg-[color:var(--vs-color-warning-100)] text-[color:var(--vs-color-warning-600)]"
                }`}
              >
                {product.status === "published"
                  ? "Publié"
                  : product.status === "archived"
                    ? "Archivé"
                    : "Brouillon"}
              </span>

            </Link>
          ))}

      </div>

    </section>
  );
};

export default DOCPERFORMANCE;