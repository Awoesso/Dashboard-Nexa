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
import { X } from "lucide-react";

import { PRODUCT_CREATED_EVENT } from "@/lib/productEvents";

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

  const updateFormState = useCallback((next: FormState) => {
    formStateRef.current = next;
    setFormState(next);
  }, []);

  const closeModal = useCallback(() => {
    updateFormState(INITIAL_FORM_STATE);
    onClose();
  }, [onClose, updateFormState]);

  const requestClose = useCallback(() => {
    const currentState = formStateRef.current;
    if (currentState.isSubmitting) {
      return;
    }

    if (
      currentState.isDirty &&
      !window.confirm("Fermer sans enregistrer le produit en cours ?")
    ) {
      return;
    }

    closeModal();
  }, [closeModal]);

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

    const initialFocus = dialogRef.current?.querySelector<HTMLElement>(
      "[data-modal-initial-focus]",
    );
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
          >
            <div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-product-modal-title"
              tabIndex={-1}
              className="flex! h-dvh! max-h-dvh! w-full! max-w-7xl! flex-col! overflow-hidden! bg-[color:var(--vs-color-surface-card)]! shadow-[var(--vs-shadow-utility-2xl)]! sm:h-[95dvh]! sm:max-h-[95dvh]! sm:rounded-[var(--vs-radius-2xl)]! sm:border! sm:border-[color:var(--vs-color-border-default)]!"
            >
              <header className="flex! shrink-0! items-center! justify-between! gap-[var(--vs-space-3)]! border-b! border-[color:var(--vs-color-border-default)]! px-[var(--vs-space-4)]! py-[var(--vs-space-3)]! sm:px-[var(--vs-space-5)]!">
                <h2
                  id="add-product-modal-title"
                  className="text-[length:var(--vs-font-size-14)]! font-semibold! text-[color:var(--vs-color-text-primary)]!"
                >
                  Ajouter un produit
                </h2>
                <button
                  type="button"
                  data-modal-initial-focus
                  onClick={requestClose}
                  disabled={formState.isSubmitting}
                  aria-label="Fermer l’ajout de produit"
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
                      className="p-[var(--vs-space-5)]! text-sm! text-[color:var(--vs-color-text-secondary)]!"
                    >
                      Chargement du formulaire…
                    </p>
                  }
                >
                  <ProductsNew
                    presentation="modal"
                    onCreated={handleCreated}
                    onFormStateChange={updateFormState}
                  />
                </Suspense>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {showSuccess && (
        <div
          role="status"
          className="fixed! right-[var(--vs-space-4)]! top-[var(--vs-space-4)]! z-[120]! rounded-[var(--vs-radius-xl)]! border! border-[color:var(--vs-color-status-success-border)]! bg-[color:var(--vs-color-status-success-surface)]! px-[var(--vs-space-4)]! py-[var(--vs-space-3)]! text-sm! font-medium! text-[color:var(--vs-color-status-success-text)]! shadow-[var(--vs-shadow-utility-lg)]!"
        >
          Produit créé avec succès.
        </div>
      )}
    </>
  );
};

export default AddProductModal;
