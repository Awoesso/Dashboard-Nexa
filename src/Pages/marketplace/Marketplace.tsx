import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";


import MarketplaceHeader from "./MarketplaceHeader";
import MarketplaceToolbar from "./MarketplaceToolbar";
import MarketplaceList from "./MarketplaceList";
import MarketplaceEmptyState from "./MarketplaceEmptyState";
import MarketplaceErrorState from "./MarketplaceErrorState";
import ProductDeleteModal from "./ProductDeleteModal";
import { useStore } from "@/hooks/useStore";

import type {
  MarketplaceProduct,
} from "./ProductRow";

import {
  deleteMarketplaceProduct,
  getMarketplaceProducts,
  subscribeToMarketplaceSales,
} from "./marketplace.service";
import { PRODUCT_CREATED_EVENT } from "@/lib/productEvents";

/* =========================================================
   COMPONENT
========================================================= */

const Marketplace = () => {
  const { store, loading: storeLoading, error: storeError } = useStore();
  const storeId = store?.id ?? null;
  const [products, setProducts] = useState<
    MarketplaceProduct[]
  >([]);
  const imageUrlsRef = useRef<string[]>([]);

  const [isLoading, setIsLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [
    searchQuery,
    setSearchQuery,
  ] = useState("");

  const [
    sortBy,
    setSortBy,
  ] = useState("newest");

  const [
    productToDelete,
    setProductToDelete,
  ] = useState<
    MarketplaceProduct | null
  >(null);

  const [
    isDeleting,
    setIsDeleting,
  ] = useState(false);

  /* =======================================================
     LOAD
  ======================================================= */

  const loadProducts = useCallback(
    async (showLoading = true) => {
      if (!storeId) {
        setProducts([]);
        setError(storeError);
        if (showLoading) setIsLoading(false);
        return;
      }

      try {
        if (showLoading) {
          setIsLoading(true);
        }
        setError(null);

        const data =
          await getMarketplaceProducts(storeId);

        imageUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
        imageUrlsRef.current = data.flatMap((product) =>
          product.image_url?.startsWith("blob:")
            ? [product.image_url]
            : [],
        );
        setProducts(data);
      } catch (err) {
        console.error(
          "Marketplace load failed:",
          err,
        );

        setError(
          err instanceof Error
            ? err.message
            : "Impossible de charger les produits.",
        );
      } finally {
        if (showLoading) {
          setIsLoading(false);
        }
      }
    },
    [storeError, storeId],
  );

  useEffect(() => {
    if (storeLoading) return;
    queueMicrotask(() => {
      void loadProducts();
    });
  }, [loadProducts, storeLoading]);

  useEffect(
    () => () => {
      imageUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    },
    [],
  );

  useEffect(() => {
    if (storeLoading || !storeId) return;
    let refreshTimer: ReturnType<typeof setTimeout> | null = null;

    const scheduleRefresh = () => {
      if (refreshTimer) {
        clearTimeout(refreshTimer);
      }

      refreshTimer = setTimeout(() => {
        void loadProducts(false);
      }, 250);
    };

    const unsubscribe = subscribeToMarketplaceSales(storeId, scheduleRefresh);
    window.addEventListener(PRODUCT_CREATED_EVENT, scheduleRefresh);

    return () => {
      if (refreshTimer) {
        clearTimeout(refreshTimer);
      }

      unsubscribe();
      window.removeEventListener(PRODUCT_CREATED_EVENT, scheduleRefresh);
    };
  }, [loadProducts, storeId, storeLoading]);

  /* =======================================================
     DELETE REQUEST
  ======================================================= */

  const handleDeleteRequest = (
    product: MarketplaceProduct,
  ) => {
    setProductToDelete(product);
  };

  /* =======================================================
     DELETE CONFIRM
  ======================================================= */

  const handleDeleteConfirm =
    async () => {
      if (
        !productToDelete ||
        isDeleting
      ) {
        return;
      }

      try {
        setIsDeleting(true);

        await deleteMarketplaceProduct(
          productToDelete.id,
          storeId,
        );

        setProducts(
          (current) =>
            current.filter(
              (product) =>
                product.id !==
                productToDelete.id,
            ),
        );

        setProductToDelete(null);
      } catch (err) {
        console.error(
          "Delete product failed:",
          err,
        );

        setError(
          err instanceof Error
            ? err.message
            : "Impossible de supprimer le produit.",
        );
      } finally {
        setIsDeleting(false);
      }
    };

  /* =======================================================
     FILTER + SORT
  ======================================================= */

  const filteredProducts =
    products
      .filter((product) => {
        const query =
          searchQuery
            .trim()
            .toLowerCase();

        if (!query) {
          return true;
        }

        return (
          product.name
            .toLowerCase()
            .includes(query) ||
          product.category
            ?.toLowerCase()
            .includes(query) ||
          product.description
            ?.toLowerCase()
            .includes(query)
        );
      })
      .sort((a, b) => {
        switch (sortBy) {
          case "oldest":
            return (
              new Date(
                a.created_at || "",
              ).getTime() -
              new Date(
                b.created_at || "",
              ).getTime()
            );

          case "price-high":
            return (
              b.price - a.price
            );

          case "price-low":
            return (
              a.price - b.price
            );

          case "name":
            return a.name.localeCompare(
              b.name,
            );

          case "newest":
          default:
            return (
              new Date(
                b.created_at || "",
              ).getTime() -
              new Date(
                a.created_at || "",
              ).getTime()
            );
        }
      });

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <>
      <div
        className="
          min-h-full!
          w-full!
          min-w-0!
          bg-[color:var(--vs-color-surface-canvas)]!
        "
      >
        <div
          className="
            mx-auto!
            w-full!
            max-w-[var(--vs-size-content-max-width)]!
            px-[var(--vs-space-3)]!
            py-[var(--vs-space-3)]!
            sm:px-[var(--vs-space-4)]!
            sm:py-[var(--vs-space-5)]!
            lg:px-[var(--vs-space-6)]!
            lg:py-[var(--vs-space-6)]!
          "
        >
          {/* HEADER */}

          <MarketplaceHeader />

          {/* TOOLBAR */}

          <div className="mt-[var(--vs-space-5)]!">
            <MarketplaceToolbar
              search={searchQuery}
              sort={sortBy}
              onSearchChange={setSearchQuery}
              onSortChange={setSortBy}
            />
          </div>

          {/* ERROR */}

          {(error || (storeError && !storeLoading)) && (
            <div className="mt-[var(--vs-space-4)]!">
              <MarketplaceErrorState
                message={error ?? storeError ?? "Impossible de charger votre boutique."}
                onRetry={
                  loadProducts
                }
              />
            </div>
          )}

          {/* CONTENT */}

          {!error && (
            <div className="mt-[var(--vs-space-5)]!">
              {!isLoading && !storeLoading &&
              products.length ===
                0 ? (
                <MarketplaceEmptyState />
              ) : (
                <MarketplaceList
                  products={
                    filteredProducts
                  }
                  ownStoreId={storeId}
                  isLoading={
                    isLoading || storeLoading
                  }
                  onDelete={
                    storeId
                      ? handleDeleteRequest
                      : undefined
                  }
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* DELETE MODAL */}

      {productToDelete && (
        <ProductDeleteModal
          productName={
            productToDelete.name
          }
          isDeleting={
            isDeleting
          }
          onClose={() => {
            if (!isDeleting) {
              setProductToDelete(
                null,
              );
            }
          }}
          onConfirm={
            handleDeleteConfirm
          }
        />
      )}
    </>
  );
};

export default Marketplace;