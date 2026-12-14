import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { TriangleAlert, X } from "lucide-react";

import { PRODUCT_CREATED_EVENT } from "@/lib/productEvents";
import { resetCaches } from "@/lib/queryCache";
import { t } from "@/lib/locale.fr-TG";

const ProductsNew = lazy(() => import("@/Pages/products/ProductsNew"));

interface AddProductModalProps {
  open: boolean;
  onClose: () => void;
}

interface FormState {
  isDirty: boolean;
  isSubmitting: boolean;
}

const INITIAL_FORM_STATE: FormState = {
  isDirty: false,
  isSubmitting: false,
};

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

const AddProductModal = ({
  open,
  onClose,
}: AddProductModalProps) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const formStateRef = useRef(INITIAL_FORM_STATE);
  const [formState, setFormState] = useState(INITIAL_FORM_STATE);
  const [showSuccess, setShowSuccess] = useState(false);
  /**
   * Fermeture demandée avec une saisie en cours : on affiche une confirmation
   * dans la modale plutôt qu'un `window.confirm` qui masque le contexte.
   */
  const [isConfirmingClose, setIsConfirmingClose] = useState(false);

  const updateFormState = useCallback((next: FormState) => {
    formStateRef.current = next;
    setFormState(next);
  }, []);

  const closeModal = useCallback(() => {
    updateFormState(INITIAL_FORM_STATE);
    setIsConfirmingClose(false);
    onClose();
  }, [onClose, updateFormState]);

  const requestClose = useCallback(() => {
    const currentState = formStateRef.current;
    if (currentState.isSubmitting) {
      return;
    }

    if (currentState.isDirty) {
      setIsConfirmingClose(true);
      return;
    }

    closeModal();
  }, [closeModal]);

  const dismissConfirmation = useCallback(() => {
    setIsConfirmingClose(false);
    dialogRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    const previouslyFocused = document.activeElement;
    const root = document.getElementById("root");
    const previousRootInert = root?.inert ?? false;
    const previousBodyOverflow = document.body.style.overflow;

    if (root) {
      root.inert = true;
    }
    document.body.style.overflow = "hidden";

    /*
     * Le premier champ utile, pas la croix de fermeture : on ouvre la fenêtre
     * pour saisir un produit, pas pour la refermer.
     */
    const initialFocus =
      dialogRef.current?.querySelector<HTMLElement>(
        "[data-modal-initial-focus]",
      ) ?? dialogRef.current;
    initialFocus?.focus();

    return () => {
      if (root) {
        root.inert = previousRootInert;
      }
      document.body.style.overflow = previousBodyOverflow;

      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, [open]);

  useEffect(() => {
    if (!showSuccess) {
      return;
    }

    const timeout = window.setTimeout(() => setShowSuccess(false), 5000);
    return () => window.clearTimeout(timeout);
  }, [showSuccess]);

  const handleDialogKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      if (isConfirmingClose) {
        dismissConfirmation();
        return;
      }
      requestClose();
      return;
    }

    if (event.key !== "Tab") {
      return;
    }

    const focusableElements = Array.from(
      dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? [],
    ).filter((element) => element.offsetParent !== null);
    const firstElement = focusableElements[0];
    const lastElement = focusableElements.at(-1);

    if (!firstElement || !lastElement) {
      event.preventDefault();
      dialogRef.current?.focus();
    } else if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
    } else if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
    }
  };

  const handleCreated = () => {
    /* Nouveau produit : les compteurs et marges en cache ne sont plus exacts. */
    resetCaches();
    window.dispatchEvent(new Event(PRODUCT_CREATED_EVENT));
    setShowSuccess(true);
    closeModal();
  };

  return (
    <>
      {open &&
        createPortal(
          <div
            className="fixed! inset-0! z-[110]! flex! items-center! justify-center! bg-[color:var(--vs-color-palette-black)]/50! backdrop-blur-[var(--vs-blur-subtle)]! sm:p-[var(--vs-space-4)]!"
            onKeyDown={handleDialogKeyDown}
            onMouseDown={(event) => {
              /* Clic sur le fond, pas dans la fenêtre : même règle que la croix. */
              if (event.target === event.currentTarget) {
                requestClose();
              }
            }}
          >
            <div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-product-modal-title"
              aria-describedby="add-product-modal-description"
              tabIndex={-1}
              className="flex! h-dvh! max-h-dvh! w-full! max-w-7xl! flex-col! overflow-hidden! bg-[color:var(--vs-color-surface-canvas)]! shadow-[var(--vs-shadow-utility-2xl)]! outline-none! sm:h-[95dvh]! sm:max-h-[95dvh]! sm:rounded-[var(--vs-radius-2xl)]! sm:border! sm:border-[color:var(--vs-color-border-default)]!"
            >
              <header className="flex! shrink-0! items-start! justify-between! gap-[var(--vs-space-4)]! border-b! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! px-[var(--vs-space-4)]! py-[var(--vs-space-3)]! sm:px-[var(--vs-space-5)]!">
                <div className="min-w-0!">
                  <h2
                    id="add-product-modal-title"
                    className="app-section-title truncate"
                  >
                    {t("productForm.modalTitle")}
                  </h2>
                  <p
                    id="add-product-modal-description"
                    className="app-section-description mt-[var(--vs-space-1)]! text-[color:var(--vs-color-text-secondary)]!"
                  >
                    {t("productForm.modalDescription")}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={requestClose}
                  disabled={formState.isSubmitting}
                  aria-label={t("productForm.close")}
                  className="flex! h-9! w-9! shrink-0! items-center! justify-center! rounded-[var(--vs-radius-lg)]! text-[color:var(--vs-color-text-secondary)]! transition-colors! hover:bg-[color:var(--vs-color-surface-subtle)]! hover:text-[color:var(--vs-color-text-primary)]! disabled:cursor-not-allowed! disabled:opacity-50!"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </header>

              <div className="min-h-0! flex-1! overflow-y-auto!">
                <Suspense
                  fallback={
                    <p
                      role="status"
                      className="app-body-copy p-[var(--vs-space-5)]! text-[color:var(--vs-color-text-secondary)]!"
                    >
                      {t("productForm.loading")}
                    </p>
                  }
                >
                  <ProductsNew
                    presentation="modal"
                    onCreated={handleCreated}
                    onCancel={requestClose}
                    onFormStateChange={updateFormState}
                  />
                </Suspense>
              </div>

              {isConfirmingClose && (
                <div
                  role="alertdialog"
                  aria-labelledby="add-product-close-title"
                  className="flex! shrink-0! flex-col! gap-[var(--vs-space-3)]! border-t! border-[color:var(--vs-color-warning-200)]! bg-[color:var(--vs-color-warning-50)]! px-[var(--vs-space-4)]! py-[var(--vs-space-3)]! sm:flex-row! sm:items-center! sm:justify-between! sm:px-[var(--vs-space-5)]!"
                >
                  <div className="flex! min-w-0! items-start! gap-[var(--vs-space-2-5)]!">
                    <TriangleAlert
                      size={16}
                      strokeWidth={1.9}
                      aria-hidden="true"
                      className="mt-0.5! shrink-0! text-[color:var(--vs-color-warning-600)]!"
                    />
                    <div className="min-w-0!">
                      <p
                        id="add-product-close-title"
                        className="text-[length:var(--vs-font-size-13)]! font-semibold! text-[color:var(--vs-color-warning-700)]!"
                      >
                        {t("productForm.discardTitle")}
                      </p>
                      <p className="text-[length:var(--vs-font-size-11)]! text-[color:var(--vs-color-neutral-700)]!">
                        {t("productForm.discardHint")}
                      </p>
                    </div>
                  </div>

                  <div className="flex! shrink-0! gap-[var(--vs-space-2)]!">
                    <button
                      type="button"
                      onClick={dismissConfirmation}
                      className="h-9! rounded-[var(--vs-radius-lg)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! px-[var(--vs-space-3)]! text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-text-primary)]! transition-colors! hover:bg-[color:var(--vs-color-surface-subtle)]!"
                    >
                      {t("productForm.keepEditing")}
                    </button>
                    <button
                      type="button"
                      onClick={closeModal}
                      className="h-9! rounded-[var(--vs-radius-lg)]! bg-[color:var(--vs-color-danger-600)]! px-[var(--vs-space-3)]! text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-neutral-0)]! transition-opacity! hover:opacity-90!"
                    >
                      {t("productForm.discard")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}

      {showSuccess && (
        <div
          role="status"
          className="fixed! right-[var(--vs-space-4)]! top-[var(--vs-space-4)]! z-[120]! rounded-[var(--vs-radius-xl)]! border! border-[color:var(--vs-color-status-success-border)]! bg-[color:var(--vs-color-status-success-surface)]! px-[var(--vs-space-4)]! py-[var(--vs-space-3)]! text-sm! font-medium! text-[color:var(--vs-color-status-success-text)]! shadow-[var(--vs-shadow-utility-lg)]!"
        >
          {t("productForm.created")}
        </div>
      )}
    </>
  );
};

export default AddProductModal;
