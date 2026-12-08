import {
  Eye,
  MoreHorizontal,
  Package,
  Trash2,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  useEffect,
  useRef,
  useState,
} from "react";

export type MarketplaceProduct = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  category?: string | null;
  price: number;
  currency: string;
  status:
    | "draft"
    | "published"
    | "archived";
  sales_count?: number;
  view_count?: number;
  image_url?: string | null;
  created_at?: string;
};

type ProductRowProps = {
  product: MarketplaceProduct;
  onDelete?: (
    product: MarketplaceProduct,
  ) => void;
};

/* =========================================================
   SKELETON
========================================================= */

const ProductRowSkeleton = () => {
  return (
    <article
      className="
        border-b!
        border-[color:var(--vs-color-border-subtle)]!
        bg-[color:var(--vs-color-surface-card)]!
        last:border-b-0!
      "
    >
      <div
        className="
          flex!
          min-w-0!
          items-center!
          gap-[var(--vs-space-3)]!
          px-[var(--vs-space-3)]!
          py-[var(--vs-space-3)]!
          sm:gap-[var(--vs-space-4)]!
          sm:px-[var(--vs-space-4)]!
          sm:py-[var(--vs-space-3-5)]!
        "
      >
        <div className="skeleton! h-11! w-11! shrink-0! rounded-[var(--vs-radius-xl)]! sm:h-12! sm:w-12!" />

        <div className="min-w-0! flex-1!">
          <div className="skeleton! h-3! w-32! max-w-[75%]!" />

          <div className="skeleton! mt-[var(--vs-space-1-5)]! h-2! w-44! max-w-[90%]!" />
        </div>

        <div className="hidden! shrink-0! sm:block! sm:w-28!">
          <div className="skeleton! h-3! w-14!" />
        </div>

        <div className="hidden! shrink-0! lg:block! lg:w-16!">
          <div className="skeleton! h-3! w-6!" />
        </div>

        <div className="hidden! shrink-0! lg:block! lg:w-16!">
          <div className="skeleton! h-3! w-6!" />
        </div>

        <div className="hidden! w-24! shrink-0! md:block!">
          <div className="skeleton! h-2.5! w-16!" />
        </div>

        <div className="skeleton! h-8! w-16! shrink-0! rounded-[var(--vs-radius-lg)]!" />
      </div>
    </article>
  );
};

/* =========================================================
   COMPONENT
========================================================= */

const ProductRow = ({
  product,
  onDelete,
}: ProductRowProps) => {
  const [isMenuOpen, setIsMenuOpen] =
    useState(false);

  const menuRef =
    useRef<HTMLDivElement>(null);

  /* =======================================================
     CLOSE MENU OUTSIDE
  ======================================================= */

  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    const handlePointerDown = (
      event: MouseEvent,
    ) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(
          event.target as Node,
        )
      ) {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handlePointerDown,
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handlePointerDown,
      );
    };
  }, [isMenuOpen]);

  /* =======================================================
     ESCAPE
  ======================================================= */

  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    const handleKeyDown = (
      event: KeyboardEvent,
    ) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener(
      "keydown",
      handleKeyDown,
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleKeyDown,
      );
    };
  }, [isMenuOpen]);

  /* =======================================================
     DATA
  ======================================================= */

  const formattedPrice =
    new Intl.NumberFormat("fr-FR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(
      Number(product.price),
    );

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

  const status =
    statusConfig[product.status];

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <article
      className="
        group!
        min-w-0!
        border-b!
        border-[color:var(--vs-color-border-default)]!
        bg-[color:var(--vs-color-surface-card)]!
        transition-colors!
        duration-150!
        hover:bg-[color:var(--vs-color-surface-canvas)]!
        last:border-b-0!
      "
    >
      <div
        className="
          flex!
          min-w-0!
          items-center!
          gap-[var(--vs-space-3)]!
          px-[var(--vs-space-3)]!
          py-[var(--vs-space-3)]!
          sm:gap-[var(--vs-space-4)]!
          sm:px-[var(--vs-space-4)]!
          sm:py-[var(--vs-space-3-5)]!
        "
      >
        {/* =================================================
            IMAGE
        ================================================= */}

        <Link
          to={`/dashboard/marketplace/${product.id}`}
          aria-label={`View ${product.name}`}
          className="
            relative!
            h-11!
            w-11!
            shrink-0!
            overflow-hidden!
            rounded-[var(--vs-radius-xl)]!
            border!
            border-[color:var(--vs-color-border-subtle)]!
            bg-[color:var(--vs-color-surface-canvas)]!
            sm:h-12!
            sm:w-12!
          "
        >
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              loading="lazy"
              className="
                h-full!
                w-full!
                object-cover!
                transition-transform!
                duration-200!
                group-hover:scale-[1.02]!
              "
            />
          ) : (
            <div className="flex! h-full! w-full! items-center! justify-center! text-[color:var(--vs-color-neutral-300)]!">
              <Package
                size={18}
                strokeWidth={1.5}
              />
            </div>
          )}
        </Link>

        {/* =================================================
            PRODUCT INFO
        ================================================= */}

        <div className="min-w-0! flex-1!">
          <Link
            to={`/dashboard/marketplace/${product.id}`}
            className="block! min-w-0!"
          >
            <p
              className="
                truncate!
                text-[length:var(--vs-font-size-11)]!
                font-semibold!
                tracking-tight!
                text-[color:var(--vs-color-neutral-700)]!
                transition-colors!
                duration-150!
                group-hover:text-[color:var(--vs-color-text-primary)]!
                sm:text-xs!
              "
            >
              {product.name}
            </p>
          </Link>

          <div
            className="
              mt-[var(--vs-space-1)]!
              flex!
              min-w-0!
              items-center!
              gap-[var(--vs-space-1-5)]!
            "
          >
            <span className="truncate! text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-text-muted)]!">
              {product.category ||
                "Sans catégorie"}
            </span>

            {product.description && (
              <>
                <span className="shrink-0! text-[length:var(--vs-font-size-9)]! text-[color:var(--vs-color-neutral-300)]!">
                  ·
                </span>

                <span className="hidden! min-w-0! truncate! text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-text-muted)]! xl:block!">
                  {product.description}
                </span>
              </>
            )}
          </div>
        </div>

        {/* =================================================
            PRICE
        ================================================= */}

        <div className="hidden! min-w-0! shrink-0! sm:block! sm:w-28!">
          <p className="flex! items-baseline! gap-[var(--vs-space-1-5)]! truncate! text-xs! font-semibold! tracking-tight! text-[color:var(--vs-color-neutral-700)]!">
            <span className="truncate!">
              {formattedPrice}
            </span>

            <span className="shrink-0! text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-text-muted)]!">
              {product.currency}
            </span>
          </p>
        </div>

        {/* =================================================
            SALES
        ================================================= */}

        <div className="hidden! shrink-0! lg:block! lg:w-16!">
          <p className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-neutral-800)]!">
            {product.sales_count ??
              0}
          </p>
        </div>

        {/* =================================================
            VIEWS
        ================================================= */}

        <div className="hidden! shrink-0! lg:block! lg:w-16!">
          <p className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-neutral-800)]!">
            {product.view_count ??
              0}
          </p>
        </div>

        {/* =================================================
            STATUS
        ================================================= */}

        <div className="hidden! w-24! shrink-0! items-center! md:flex!">
          <div className="flex! items-center! gap-[var(--vs-space-1-5)]!">
            <span
              className={`
                h-1.5!
                w-1.5!
                shrink-0!
                rounded-[var(--vs-radius-full)]!
                ${status.dot}
              `}
            />

            <span className="text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-text-secondary)]!">
              {status.label}
            </span>
          </div>
        </div>

        {/* =================================================
            ACTIONS
        ================================================= */}

        <div
          ref={menuRef}
          className="
            relative!
            flex!
            shrink-0!
            items-center!
            gap-0.5!
          "
        >
          {/* VIEW */}

          <Link
            to={`/dashboard/marketplace/${product.id}`}
            aria-label={`View ${product.name}`}
            className="
              inline-flex!
              h-8!
              w-8!
              items-center!
              justify-center!
              rounded-[var(--vs-radius-lg)]!
              text-[color:var(--vs-color-text-muted)]!
              transition-colors!
              duration-150!
              hover:bg-[color:var(--vs-color-neutral-100)]!
              hover:text-[color:var(--vs-color-neutral-700)]!
              active:scale-[0.97]!
              sm:opacity-50!
              sm:group-hover:opacity-100!
            "
          >
            <Eye
              size={14}
              strokeWidth={1.8}
            />
          </Link>

          {/* MORE */}

          <button
            type="button"
            aria-label={`More actions for ${product.name}`}
            aria-expanded={
              isMenuOpen
            }
            onClick={() =>
              setIsMenuOpen(
                (current) =>
                  !current,
              )
            }
            className="
              inline-flex!
              h-8!
              w-8!
              items-center!
              justify-center!
              rounded-[var(--vs-radius-lg)]!
              text-[color:var(--vs-color-text-muted)]!
              transition-colors!
              duration-150!
              hover:bg-[color:var(--vs-color-neutral-100)]!
              hover:text-[color:var(--vs-color-neutral-700)]!
              active:scale-[0.97]!
              sm:opacity-50!
              sm:group-hover:opacity-100!
            "
          >
            {isMenuOpen ? (
              <X
                size={14}
                strokeWidth={1.8}
              />
            ) : (
              <MoreHorizontal
                size={14}
                strokeWidth={1.8}
              />
            )}
          </button>

          {/* =================================================
              DROPDOWN
          ================================================= */}

          {isMenuOpen && (
            <div
              className="
                absolute!
                right-0!
                top-[calc(100%+6px)]!
                z-30!
                w-54!
                overflow-hidden!
                rounded-[var(--vs-radius-xl)]!
                border!
                border-[color:var(--vs-color-border-default)]!
                bg-[color:var(--vs-color-surface-card)]!
                p-[var(--vs-space-2)]!
                shadow-[var(--vs-shadow-utility-lg)]!
              "
            >
              {/* VIEW PRODUCT */}

              <Link
                to={`/dashboard/marketplace/${product.id}`}
                onClick={() =>
                  setIsMenuOpen(false)
                }
                className="
                  flex!
                  w-full!
                  items-center!
                  gap-[var(--vs-space-2)]!
                  rounded-[var(--vs-radius-lg)]!
                  px-[var(--vs-space-2-5)]!
                  py-[var(--vs-space-2)]!
                  text-left!
                  text-[length:var(--vs-font-size-12)]!
                  font-semibold!
                  text-[color:var(--vs-color-neutral-600)]!
                  transition-colors!
                  duration-150!
                  hover:bg-[color:var(--vs-color-surface-subtle)]!
                  hover:text-[color:var(--vs-color-text-primary)]!
                "
              >
             
                View product
              </Link>

              {/* EDIT */}

              <Link
                to={`/dashboard/marketplace/${product.id}/edit`}
                onClick={() =>
                  setIsMenuOpen(false)
                }
                className="
                  flex!
                  w-full!
                  items-center!
                  gap-[var(--vs-space-2)]!
                  rounded-[var(--vs-radius-lg)]!
                  px-[var(--vs-space-2-5)]!
                  py-[var(--vs-space-2)]!
                  text-[length:var(--vs-font-size-12)]!
                  font-semibold!
                  text-[color:var(--vs-color-neutral-600)]!
                  transition-colors!
                  duration-150!
                  hover:bg-[color:var(--vs-color-surface-subtle)]!
                  hover:text-[color:var(--vs-color-text-primary)]!
                "
              >
              

                Modifier le produit
              </Link>

              <div className="my-[var(--vs-space-1)]! h-px! bg-[color:var(--vs-color-neutral-100)]!" />

              {/* DELETE */}

              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  onDelete?.(product);
                }}
                className="
                  flex!
                  w-full!
                  items-center!
                  gap-[var(--vs-space-2)]!
                  rounded-[var(--vs-radius-lg)]!
                  px-[var(--vs-space-2-5)]!
                  py-[var(--vs-space-2)]!
                  text-left!
                  text-[length:var(--vs-font-size-12)]!
                  font-semibold!
                  text-[color:var(--vs-color-danger-600)]!
                  transition-colors!
                  duration-150!
                  hover:bg-[color:var(--vs-color-danger-100)]!
                "
              >
                <Trash2
                  size={13}
                  strokeWidth={1.8}
                />

                Supprimer le produit
              </button>
            </div>
          )}
        </div>

        {/* =================================================
            MOBILE META
        ================================================= */}

        <div className="flex! min-w-0! shrink-0! md:hidden!">
          <div className="text-right!">
            <p className="truncate! text-xs! font-semibold! tracking-tight! text-[color:var(--vs-color-neutral-700)]!">
              {formattedPrice}{" "}
              <span className="text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-text-muted)]!">
                {product.currency}
              </span>
            </p>

            <div className="mt-0.5! flex! items-center! justify-end! gap-[var(--vs-space-1-5)]!">
              <span
                className={`
                  h-1.5!
                  w-1.5!
                  rounded-[var(--vs-radius-full)]!
                  ${status.dot}
                `}
              />

              <span className="text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-text-muted)]!">
                {status.label}
              </span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};

export default ProductRow;

export {
  ProductRowSkeleton,
};