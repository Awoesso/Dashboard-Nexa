import { useEffect, useState } from "react";
import {
  loadStoreDashboard,
  saveStoreInformation,
  updateStoreStatus,
  type StoreDashboardData,
} from "@/services/storeService";
import { createQueryCache, isFresh, registerCacheReset } from "@/lib/queryCache";
import type {
  StoreFieldErrors,
  StoreFormValues,
  StoreProductPreview,
  StoreRecord,
} from "@/types/store";

const EMPTY_FORM: StoreFormValues = {
  name: "",
  slug: "",
  country: "Togo",
  currency: "XOF",
  language: "French",
  timezone: "Africa/Lome",
};

/*
 * Une seule lecture de la boutique par onglet, partagée par toutes les pages.
 * `storeLoading` reste vrai au tout premier chargement ; ensuite la valeur en
 * cache s'affiche immédiatement et le réseau ne sert qu'à rafraîchir.
 */
const STORE_CACHE_TTL_MS = 30_000;
const storeCache = createQueryCache<StoreDashboardData>(() =>
  loadStoreDashboard(),
);

registerCacheReset(() => storeCache.clear());

const toForm = (store: StoreRecord): StoreFormValues => ({
  name: store.name,
  slug: store.slug,
  country: store.country,
  currency: store.currency,
  language: store.language,
  timezone: store.timezone,
});

export const useStore = () => {
  /*
   * La valeur en cache sert d'état initial : au retour sur une page, la
   * boutique est déjà là au premier rendu, sans écran de chargement.
   */
  const initial = storeCache.get();

  const [store, setStore] = useState<StoreRecord | null>(initial?.data.store ?? null);
  const [form, setForm] = useState<StoreFormValues>(
    initial?.data.store ? toForm(initial.data.store) : EMPTY_FORM,
  );
  const [productCount, setProductCount] = useState(initial?.data.productCount ?? 0);
  const [publishedProducts, setPublishedProducts] = useState<StoreProductPreview[]>(
    initial?.data.publishedProducts ?? [],
  );
  const [loading, setLoading] = useState(initial === null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<StoreFieldErrors>({});

  useEffect(() => {
    let active = true;

    const applyDashboard = (result: StoreDashboardData) => {
      setStore(result.store);
      setProductCount(result.productCount);
      setPublishedProducts(result.publishedProducts);
      if (result.store) {
        setForm(toForm(result.store));
      }
    };

    if (isFresh(storeCache.get(), STORE_CACHE_TTL_MS)) {
      return () => {
        active = false;
      };
    }

    void storeCache
      .load()
      .then((result) => {
        if (active) applyDashboard(result);
      })
      .catch((loadError: unknown) => {
        /* Une erreur de rafraîchissement n'efface pas une donnée déjà affichée. */
        if (active && !storeCache.get()) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Impossible de charger votre boutique.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // Les setters sont stables : la lecture ne dépend d'aucune valeur de rendu.
  }, []);

  const updateForm = <Key extends keyof StoreFormValues>(
    key: Key,
    value: StoreFormValues[Key],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: undefined }));
    setMessage(null);
  };

  const validate = () => {
    const nextErrors: StoreFieldErrors = {};
    if (!form.name.trim()) nextErrors.name = "Le nom est obligatoire.";
    if (!form.slug.trim()) {
      nextErrors.slug = "L’adresse de la boutique est obligatoire.";
    } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug.trim())) {
      nextErrors.slug = "Utilisez des lettres minuscules, chiffres et tirets.";
    }
    if (!form.country.trim()) nextErrors.country = "Le pays est obligatoire.";
    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const save = async () => {
    setError(null);
    setMessage(null);
    if (!validate()) return false;

    setSaving(true);
    try {
      const savedStore = await saveStoreInformation(store?.id ?? null, {
        ...form,
        name: form.name.trim(),
        slug: form.slug.trim(),
      });
      setStore(savedStore);
      const cached = storeCache.get()?.data;
      if (cached) storeCache.set({ ...cached, store: savedStore });
      setForm({
        name: savedStore.name,
        slug: savedStore.slug,
        country: savedStore.country,
        currency: savedStore.currency,
        language: savedStore.language,
        timezone: savedStore.timezone,
      });
      setMessage("Informations enregistrées.");
      return true;
    } catch (saveError: unknown) {
      setError(saveError instanceof Error ? saveError.message : "Enregistrement impossible.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const setPublished = async (published: boolean) => {
    setError(null);
    setMessage(null);
    if (!store) {
      setError("Créez d’abord votre boutique et enregistrez ses informations.");
      return false;
    }
    if (published) {
      if (!validate()) {
        setError("Corrigez les informations obligatoires avant l’activation.");
        return false;
      }
      if (publishedProducts.length === 0) {
        setError("Publiez au moins un produit avant l’activation.");
        return false;
      }
      const hasUnsavedInformation =
        store.name !== form.name.trim() ||
        store.slug !== form.slug.trim() ||
        store.country !== form.country ||
        store.currency !== form.currency ||
        store.language !== form.language ||
        store.timezone !== form.timezone;

      if (hasUnsavedInformation) {
        setError("Enregistrez les informations modifiées avant l’activation.");
        return false;
      }
    }

    setSaving(true);
    try {
      const updated = await updateStoreStatus(store.id, published ? "active" : "inactive");
      setStore(updated);
      const cached = storeCache.get()?.data;
      if (cached) storeCache.set({ ...cached, store: updated });
      setMessage(published ? "Boutique activée." : "Boutique désactivée.");
      return true;
    } catch (statusError: unknown) {
      setError(statusError instanceof Error ? statusError.message : "Modification du statut impossible.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  return {
    store,
    form,
    updateForm,
    productCount,
    publishedProducts,
    loading,
    saving,
    error,
    message,
    fieldErrors,
    save,
    setPublished,
  };
};