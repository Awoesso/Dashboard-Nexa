/**
 * Enregistre le service worker après le premier rendu.
 *
 * - En développement, le service worker est ignoré : il servirait des fichiers
 *   en cache à la place du serveur Vite et masquerait les rechargements.
 * - En production, l'enregistrement attend l'inactivité du navigateur pour ne
 *   pas concurrencer les ressources critiques sur une connexion lente.
 */
export const registerServiceWorker = async (): Promise<ServiceWorkerRegistration | null> => {
  if (!import.meta.env.PROD) return null;

  if (!("serviceWorker" in navigator)) return null;

  const register = async (): Promise<ServiceWorkerRegistration | null> => {
    try {
      return await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    } catch {
      return null;
    }
  };

  return new Promise((resolve) => {
    const schedule = () => {
      const idle = (
        window as Window & {
          requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => void;
        }
      ).requestIdleCallback;

      if (typeof idle === "function") {
        idle(() => void register().then(resolve), { timeout: 3000 });
        return;
      }

      window.setTimeout(() => void register().then(resolve), 1200);
    };

    if (document.readyState === "complete") {
      schedule();
    } else {
      window.addEventListener("load", schedule, { once: true });
    }
  });
};
