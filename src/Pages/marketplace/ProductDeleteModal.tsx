import {
  Loader2,
  Trash2,
  X,
} from "lucide-react";

import {
  useEffect,
} from "react";
import Button from "@/components/ui/Button";

interface ProductDeleteModalProps {
  productName: string;
  isDeleting?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

const ProductDeleteModal = ({
  productName,
  isDeleting = false,
  onClose,
  onConfirm,
}: ProductDeleteModalProps) => {
  /* =======================================================
     ESCAPE
  ======================================================= */

  useEffect(() => {
    if (isDeleting) {
      return;
    }

    const handleKeyDown = (
      event: KeyboardEvent,
    ) => {
      if (event.key === "Escape") {
        onClose();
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
  }, [
    isDeleting,
    onClose,
  ]);

  return (
    <div
      className="
        fixed!
        inset-0!
        z-100!
        flex!
        items-center!
        justify-center!
        bg-[color:var(--vs-color-palette-black)]/35!
        px-[var(--vs-space-3)]!
        py-[var(--vs-space-6)]!
        backdrop-blur-[var(--vs-blur-subtle)]!
      "
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-product-title"
      aria-describedby="delete-product-description"
    >
      {/* BACKDROP */}

      <button
        type="button"
        aria-label="Fermer"
        onClick={() => {
          if (!isDeleting) {
            onClose();
          }
        }}
        className="absolute! inset-0!  cursor-default!"
      />

      {/* MODAL */}

      <div
        className="
          relative!
          z-10!
          w-full!
          max-w-md!
          overflow-hidden!
          rounded-[var(--vs-radius-2xl)]!
          border!
          border-[color:var(--vs-color-border-default)]!
          bg-[color:var(--vs-color-surface-card)]!
          shadow-[var(--vs-shadow-utility-xl)]!
        "
      >
        {/* =================================================
            HEADER
        ================================================= */}

        <div className="flex! items-start! justify-between! gap-[var(--vs-space-3)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
          <div className="flex! min-w-0! items-start! gap-[var(--vs-space-3)]!">
           
            <div className="min-w-0!">
              <h2
                id="delete-product-title"
                className="text-[length:var(--vs-font-size-14)]! font-semibold! tracking-tight! text-[color:var(--vs-color-text-primary)]! sm:text-[length:var(--vs-font-size-15)]!"
              >
                Supprimer le produit
              </h2>

              <p
                id="delete-product-description"
                className="mt-[var(--vs-space-1)]! text-[length:var(--vs-font-size-10)]! font-medium! leading-relaxed! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-11)]!"
              >
                Cette action est irréversible.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={
              isDeleting
            }
            aria-label="Fermer"
            className="
              flex!
              h-8!
              w-8!
              shrink-0!
              items-center!
              justify-center!
              rounded-[var(--vs-radius-lg)]!
              text-[color:var(--vs-color-text-muted)]!
              transition!
              duration-150!
              hover:bg-[color:var(--vs-color-neutral-100)]!
              hover:text-[color:var(--vs-color-neutral-700)]!
              disabled:cursor-not-allowed!
              disabled:opacity-40!
            "
          >
            <X
              size={15}
              strokeWidth={1.9}
            />
          </button>
        </div>

        {/* =================================================
            CONTENT
        ================================================= */}

        <div className="px-[var(--vs-space-4)]! pb-[var(--vs-space-4)]! sm:px-[var(--vs-space-5)]!">
          <div
            className="
              rounded-[var(--vs-radius-xl)]!
             
             
              p-[var(--vs-space-3)]!
            "
          >
            <div className="flex! items-start! gap-[var(--vs-space-2-5)]!">
            

              <div className="min-w-0!">
                <p className="truncate! text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-text-primary)]!">
                  {productName}
                </p>

                <p className="mt-[var(--vs-space-1)]! text-[length:var(--vs-font-size-11)]! font-medium! leading-relaxed! text-[color:var(--vs-color-text-secondary)]!">
                  Ce produit sera retiré de votre catalogue.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* =================================================
            ACTIONS
        ================================================= */}

        <div
          className="
            flex!
            flex-col-reverse!
            gap-[var(--vs-space-2)]!
            border-t!
            border-[color:var(--vs-color-border-default)]!
            p-[var(--vs-space-4)]!
            sm:flex-row!
            sm:justify-end!
            sm:p-[var(--vs-space-5)]!
          "
        >
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={isDeleting}
            className="w-full! sm:w-auto!"
          >
            Annuler
          </Button>

          <Button
            variant="danger"
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="w-full! sm:w-auto!"
          >
            {isDeleting ? (
              <>
                <Loader2
                  size={13}
                  strokeWidth={2}
                  className="animate-spin!"
                />

                Suppression en cours…
              </>
            ) : (
              <>
                <Trash2
                  size={13}
                  strokeWidth={1.9}
                />

                Supprimer le produit
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ProductDeleteModal;