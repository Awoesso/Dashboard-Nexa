/**
 * Cache mémoire minimal pour les lectures répétées (boutique, finances).
 *
 * Le problème corrigé : chaque montage de page relançait la même requête et
 * affichait un écran de chargement, alors que la donnée était déjà connue il y
 * a quelques secondes. Ici la donnée connue s'affiche tout de suite et une
 * revalidation silencieuse la remplace ensuite.
 *
 * Ce n'est pas un cache persistant : il vit le temps de l'onglet.
 */

export interface CacheEntry<T> {
  data: T;
  at: number;
}

export interface QueryCache<T> {
  /** Dernière valeur connue, ou `null`. */
  get: () => CacheEntry<T> | null;
  /** Enregistre une valeur fraîche (après une écriture, par exemple). */
  set: (data: T) => void;
  /** Oublie la valeur : le prochain montage repartira du réseau. */
  clear: () => void;
  /** Charge en dédupliquant : deux appels simultanés partagent la requête. */
  load: () => Promise<T>;
}

export const createQueryCache = <T>(loader: () => Promise<T>): QueryCache<T> => {
  let entry: CacheEntry<T> | null = null;
  let inflight: Promise<T> | null = null;

  return {
    get: () => entry,

    set: (data) => {
      entry = { data, at: Date.now() };
    },

    clear: () => {
      entry = null;
    },

    load: () => {
      if (inflight) return inflight;

      inflight = loader()
        .then((data) => {
          entry = { data, at: Date.now() };
          return data;
        })
        .finally(() => {
          inflight = null;
        });

      return inflight;
    },
  };
};

/**
 * `true` si la donnée est assez récente pour être servie sans revalidation.
 * Une entrée absente ou illisible est considérée comme périmée.
 */
export const isFresh = (entry: CacheEntry<unknown> | null, ttlMs: number) =>
  Boolean(entry) && Date.now() - (entry?.at ?? 0) < ttlMs;

/* -------------------------------------------------------------------------- */
/* Invalidation globale                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Les caches vivent au niveau du module : ils survivent à la navigation.
 * Ils ne doivent pas survivre à une déconnexion ni à une écriture produit,
 * sinon un autre compte verrait brièvement les données du précédent.
 */
const resetters = new Set<() => void>();

export const registerCacheReset = (reset: () => void) => {
  resetters.add(reset);
};

export const resetCaches = () => {
  resetters.forEach((reset) => reset());
};
