import {
  ArrowLeft,
  Image as ImageIcon,
  Tag,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";

import {
  getMarketplaceProductById,
  type MarketplaceProduct,
} from "./marketplace.service";
import { useStore } from "@/hooks/useStore";

const ProductDetailsSkeleton = () => {
  return (
    <div className="min-w-0!">
      {/* Top navigation */}
      <div className="mb-[var(--vs-space-5)]! flex! items-center! justify-between! gap-[var(--vs-space-3)]!">
        <div className="skeleton! h-3! w-24!" />
        <div className="skeleton! h-9! w-28! rounded-[var(--vs-radius-lg)]!" />
      </div>

      <div className="grid! min-w-0! gap-[var(--vs-space-6)]! lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.8fr)]">
        {/* Main */}
        <div className="min-w-0!">
          <div className="skeleton! aspect-[16/10]! w-full! rounded-[var(--vs-radius-2xl)]!" />

          <div className="mt-[var(--vs-space-5)]!">
            <div className="skeleton! h-7! w-2/5!" />
            <div className="skeleton! mt-[var(--vs-space-3)]! h-3! w-24!" />
          </div>

          <div className="mt-[var(--vs-space-8)]! border-t! border-[color:var(--vs-color-border-subtle)]! pt-[var(--vs-space-6)]!">
            <div className="skeleton! h-4! w-24!" />
            <div className="skeleton! mt-[var(--vs-space-4)]! h-3! w-full!" />
            <div className="skeleton! mt-[var(--vs-space-2)]! h-3! w-5/6!" />
          </div>
        </div>

        {/* Sidebar */}
        <div className="min-w-0! space-y-[var(--vs-space-4)]!">
          <div className="rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-5)]!">
            <div className="skeleton! h-3! w-20!" />
            <div className="skeleton! mt-[var(--vs-space-4)]! h-8! w-24!" />
          </div>

          <div className="rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-5)]!">
            <div className="skeleton! h-3! w-28!" />

            <div className="mt-[var(--vs-space-5)]! space-y-[var(--vs-space-4)]!">
              <div className="flex! items-center! justify-between!">
                <div className="skeleton! h-2.5! w-16!" />
                <div className="skeleton! h-2.5! w-20!" />
              </div>

              <div className="flex! items-center! justify-between!">
                <div className="skeleton! h-2.5! w-16!" />
                <div className="skeleton! h-2.5! w-12!" />
              </div>

              <div className="flex! items-center! justify-between!">
                <div className="skeleton! h-2.5! w-16!" />
                <div className="skeleton! h-2.5! w-14!" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const formatDate = (date?: string) => {
  if (!date) return "—";

  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
};

export const MarketplaceProductNotFound = ({
  message,
}: {
  message: string;
}) => (
  <div className="flex! min-h-[420px]! items-center! justify-center!">
    <div className="w-full! max-w-md! rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-6)]! text-center!">
      <div className="mx-auto! flex! h-10! w-10! items-center! justify-center! rounded-[var(--vs-radius-xl)]! bg-[color:var(--vs-color-surface-subtle)]!">
        <Tag className="h-4! w-4! text-[color:var(--vs-color-text-secondary)]!" />
      </div>
      <h2 className="app-section-title mt-[var(--vs-space-4)]!">
        Produit introuvable
      </h2>
      <p className="app-body-copy mt-[var(--vs-space-2)]!">
        {message}
      </p>
      <Link
        to="/dashboard/marketplace"
        className="
          mt-[var(--vs-space-5)]!
          inline-flex!
          items-center!
          gap-[var(--vs-space-2)]!
          rounded-[var(--vs-radius-lg)]!
          border!
          border-[color:var(--vs-color-border-default)]!
          bg-[color:var(--vs-color-surface-card)]!
          px-[var(--vs-space-3)]!
          py-[var(--vs-space-2)]!
          text-xs!
          font-medium!
          text-[color:var(--vs-color-neutral-700)]!
          transition!
          duration-150!
          hover:border-[color:var(--vs-color-border-strong)]!
          hover:bg-[color:var(--vs-color-surface-subtle)]!
        "
      >
        <ArrowLeft className="h-3.5! w-3.5!" />
        Retour au catalogue
      </Link>
    </div>
  </div>
);

const MarketplaceProductDetails = () => {
  const { store, loading: storeLoading } = useStore();
  const storeId = store?.id ?? null;
  const { productId } = useParams<{
    productId: string;
  }>();

  const [product, setProduct] = useState<MarketplaceProduct | null>(null);

  const [isLoading, setIsLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadProduct = async () => {
      if (storeLoading) return;

      if (!storeId) {
        setProduct(null);
        setError("Produit introuvable.");
        setIsLoading(false);
        return;
      }

      if (!productId) {
        setProduct(null);
        setError("Produit introuvable.");
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        const data = await getMarketplaceProductById(productId, storeId);

        if (isMounted) {
          setProduct(data);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error ? err.message : "Nous ne pouvons pas charger ce produit pour le moment.",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadProduct();

    return () => {
      isMounted = false;
    };
  }, [productId, storeId, storeLoading]);

  useEffect(
    () => () => {
      if (product?.image_url?.startsWith("blob:")) {
        URL.revokeObjectURL(product.image_url);
      }
    },
    [product?.image_url],
  );

  if (isLoading) {
    return <ProductDetailsSkeleton />;
  }

  if (error || !product) {
    return (
      <MarketplaceProductNotFound
        message={error || "Ce produit est introuvable."}
      />
    );
  }

  const statusConfig = {
    published: {
      label: "Publié",
      dot: "bg-[color:var(--vs-color-success-500)]!",
    },
    draft: {
      label: "Brouillon",
      dot: "bg-[color:var(--vs-color-palette-gray-400)]!",
    },
    archived: {
      label: "Archivé",
      dot: "bg-[color:var(--vs-color-neutral-300)]!",
    },
  } as const;

  const status = statusConfig[product.status];

  return (
    <div className="min-w-0! pb-[var(--vs-space-8)]! bg-[color:var(--vs-color-surface-canvas)] px-[var(--vs-space-4)]! pt-[var(--vs-space-6)]! sm:px-[var(--vs-space-6)]! lg:px-[var(--vs-space-8)]!">
      {/* =================================================
          PAGE HEADER
      ================================================= */}

      <div className="mb-[var(--vs-space-6)]! flex! min-w-0! items-center! justify-between! gap-[var(--vs-space-4)]!">
        <Link
          to="/dashboard/marketplace"
          className="
            inline-flex!
            min-w-0!
            items-center!
            gap-[var(--vs-space-2)]!
            text-xs!
            font-medium!
            text-[color:var(--vs-color-text-secondary)]!
            transition!
            duration-150!
            hover:text-[color:var(--vs-color-text-primary)]!
          "
        >
          <ArrowLeft className="h-3.5! w-3.5! shrink-0!" />
          <span className="truncate!">Catalogue de produits</span>
        </Link>
      </div>

      {/* =================================================
          CONTENT
      ================================================= */}

      <div
        className="
          grid!
          min-w-0!
          gap-[var(--vs-space-6)]!
          lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.8fr)]!
        "
      >
        {/* =================================================
            MAIN COLUMN
        ================================================= */}

        <main className="min-w-0!">
          {/* HERO IMAGE */}

          <div
            className="
              overflow-hidden!
              rounded-[var(--vs-radius-xl)]!
              border!
              border-[color:var(--vs-color-border-default)]!
              bg-[color:var(--vs-color-surface-canvas)]!
            "
          >
            {product.image_url ? (
              <img
                src={product.image_url}
                alt={product.name}
                loading="lazy"
                decoding="async"
                className="
                  block!
                  aspect-16/10!
                  w-full!
                  object-cover!
                "
              />
            ) : (
              <div
                className="
                  flex!
                  aspect-[16/10]!
                  w-full!
                  items-center!
                  justify-center!
                  bg-[color:var(--vs-color-surface-subtle)]!
                "
              >
                <ImageIcon className="h-6! w-6! text-[color:var(--vs-color-neutral-300)]!" />
              </div>
            )}
          </div>

          {/* PRODUCT HEADING */}

       

          {/* DESCRIPTION */}

          <section className="mt-[var(--vs-space-4)]! border-t! border-[color:var(--vs-color-border-subtle)]! pt-[var(--vs-space-6)]!">
            <h2 className="app-section-title">
              Description
            </h2>

            {product.description ? (
              <p className="app-body-copy mt-[var(--vs-space-3)]! max-w-3xl! whitespace-pre-line!">
                {product.description}
              </p>
            ) : (
              <p className="app-section-description mt-[var(--vs-space-3)]! text-[color:var(--vs-color-text-muted)]!">
                No description has been added.
              </p>
            )}
          </section>
        </main>

        {/* =================================================
            SIDEBAR
        ================================================= */}

        <aside className="min-w-0! space-y-[var(--vs-space-4)]!">
          {/* PRICE */}

          {/* PRODUCT INFORMATION */}

          <section className="rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-5)]!">
            <div className="flex! items-center! gap-[var(--vs-space-2)]!">
              <div>
                <h2 className="app-section-title">
                  Informations sur le produit
                </h2>

                <p className="app-section-description mt-0.5! text-[color:var(--vs-color-text-muted)]!">
                  Informations générales
                </p>
              </div>
            </div>

            <div className="mt-[var(--vs-space-5)]! divide-y! divide-[color:var(--vs-color-border-subtle)]!">


              <div className="flex! items-center! justify-between! gap-[var(--vs-space-4)]! py-[var(--vs-space-3)]! first:pt-0!">
                <span className="text-xs! text-[color:var(--vs-color-text-secondary)]!">Nom</span>

                <span className="truncate! text-right! text-xs! font-medium! text-[color:var(--vs-color-text-primary)]!">
                  {product.name}
                </span>
              </div>



              <div className="flex! items-center! justify-between! gap-[var(--vs-space-4)]! py-[var(--vs-space-3)]! first:pt-0!">
                <span className="text-xs! text-[color:var(--vs-color-text-secondary)]!">Catégorie</span>

                <span className="truncate! text-right! text-xs! font-medium! text-[color:var(--vs-color-text-primary)]!">
                  {product.category || "—"}
                </span>
              </div>

              <div className="flex! items-center! justify-between! gap-[var(--vs-space-4)]! py-[var(--vs-space-3)]!">
                <span className="text-xs! text-[color:var(--vs-color-text-secondary)]!">Statut</span>

                <span className="inline-flex! items-center! gap-[var(--vs-space-1-5)]! text-xs! font-medium! text-[color:var(--vs-color-text-primary)]!">
                  <span
                    className={`h-1.5! w-1.5! rounded-[var(--vs-radius-full)]! ${status.dot}`}
                  />
                  {status.label}
                </span>
              </div>

<div className="flex! items-center! justify-between! gap-[var(--vs-space-4)]! py-[var(--vs-space-3)]!">
                <span className="text-xs! text-[color:var(--vs-color-text-secondary)]!">Prix</span>

                <span className="text-xs! font-medium! text-[color:var(--vs-color-text-primary)]!">
                  {product.price}
                </span>
              </div>
              <div className="flex! items-center! justify-between! gap-[var(--vs-space-4)]! py-[var(--vs-space-3)]!">
                <span className="text-xs! text-[color:var(--vs-color-text-secondary)]!">Devise</span>

                <span className="text-xs! font-medium! text-[color:var(--vs-color-text-primary)]!">
                  {product.currency}
                </span>
              </div>
              <div className="flex! items-center! justify-between! gap-[var(--vs-space-4)]! py-[var(--vs-space-3)]!">
                <span className="text-xs! text-[color:var(--vs-color-text-secondary)]!">Ventes</span>

                <span className="text-xs! font-medium! text-[color:var(--vs-color-text-primary)]!">
                  {product.sales_count}
                </span>
              </div>



              <div className="flex! items-center! justify-between! gap-[var(--vs-space-4)]! py-[var(--vs-space-3)]!">
                <span className="text-xs! text-[color:var(--vs-color-text-secondary)]!">Vues</span>

                <span className="text-xs! font-medium! text-[color:var(--vs-color-text-primary)]!">
                  {product.view_count}
                </span>
              </div>

              <div className="flex! items-center! justify-between! gap-[var(--vs-space-4)]! py-[var(--vs-space-3)]! last:pb-0!">
                <span className="inline-flex! items-center! gap-[var(--vs-space-1-5)]! text-xs! text-[color:var(--vs-color-text-secondary)]!">
                  Créé le
                </span>

                <span className="text-right! text-xs! font-medium! text-[color:var(--vs-color-text-primary)]!">
                  {formatDate(product.created_at)}
                </span>
              </div>
            </div>
          </section>

          {/* PERFORMANCE */}
        </aside>
      </div>
    </div>
  );
};

export default MarketplaceProductDetails;
