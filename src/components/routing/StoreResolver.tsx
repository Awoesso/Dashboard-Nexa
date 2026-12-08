import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { StoreCartProvider } from "@/Context/StoreCartContext";
import { StoreProvider } from "@/Context/StoreContext";
import {
  loadStoreEditor,
  StoreEditorAccessError,
  StoreEditorNotFoundError,
  type StoreEditorPayload,
} from "@/services/storeEditor.service";

type StoreResolverProps = {
  slug: string;
  children: ReactNode;
};

type StoreResolverState =
  | { slug: string; status: "loading" }
  | { slug: string; status: "loaded"; payload: StoreEditorPayload }
  | { slug: string; status: "error"; error: string; denied: boolean };

export const StoreResolver = ({ slug, children }: StoreResolverProps) => {
  const [state, setState] = useState<StoreResolverState>({
    slug,
    status: "loading",
  });

  useEffect(() => {
    let active = true;

    void loadStoreEditor(slug)
      .then((payload) => {
        if (!active) return;
        setState({ slug, status: "loaded", payload });
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        const denied =
          loadError instanceof StoreEditorAccessError ||
          loadError instanceof StoreEditorNotFoundError;
        setState({
          slug,
          status: "error",
          denied,
          error:
            loadError instanceof Error
              ? loadError.message
              : "Impossible de charger l’éditeur de boutique.",
        });
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (state.slug !== slug || state.status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[color:var(--vs-color-neutral-100)]">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-[var(--vs-radius-full)] border-4 border-[color:var(--vs-color-border-strong)] border-t-[color:var(--vs-color-neutral-900)]" />
          <p className="mt-[var(--vs-space-3)] text-xs text-[color:var(--vs-color-text-secondary)]">Chargement de l’atelier…</p>
        </div>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[color:var(--vs-color-neutral-100)] px-[var(--vs-space-4)]">
        <div className="w-full max-w-md rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-6)] text-center">
          <h1 className="text-sm font-semibold text-[color:var(--vs-color-text-primary)]">
            {state.denied ? "Accès refusé" : "Éditeur indisponible"}
          </h1>
          <p className="mt-[var(--vs-space-2)] text-xs leading-5 text-[color:var(--vs-color-text-secondary)]">{state.error}</p>
          <Link
            to="/dashboard/store"
            className="mt-[var(--vs-space-5)] inline-flex h-9 items-center rounded-[var(--vs-radius-xl)] bg-[color:var(--vs-color-neutral-900)] px-[var(--vs-space-4)] text-xs font-semibold text-[color:var(--vs-color-neutral-0)] hover:bg-[color:var(--vs-color-neutral-800)]"
          >
            Retour à Ma boutique
          </Link>
        </div>
      </div>
    );
  }

  return (
    <StoreProvider payload={state.payload}>
      <StoreCartProvider>{children}</StoreCartProvider>
    </StoreProvider>
  );
};
