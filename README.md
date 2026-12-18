# VendorShell

Plateforme de boutique en ligne pour marchands africains : catalogue, commandes, paiement à la livraison, notifications, tableau de bord et éditeur de vitrine. Conçue pour des connexions lentes et des téléphones d'entrée de gamme.

## Stack

- **Frontend** : React 19, TypeScript, Vite, React Router
- **Backend** : Supabase (PostgreSQL, Auth, Storage, Realtime, Edge Functions)
- **Emails transactionnels** : Resend (via Edge Function)
- **Notifications push** : Web Push (VAPID, via Edge Function)

## Prérequis

- Node.js 20 ou plus récent
- Docker (uniquement pour la base locale Supabase)
- Un compte Supabase et la CLI : `npx supabase`

## Installation

```sh
git clone <url-du-depot>
cd <dossier>
npm ci
cp .env.example .env.local   # puis renseigner les valeurs
npm run dev
```

## Variables d'environnement

Côté navigateur, seules les variables `VITE_` sont lues. Elles sont **publiques** : ne jamais y placer de secret.

| Variable | Rôle |
|---|---|
| `VITE_SUPABASE_URL` | URL du projet Supabase |
| `VITE_SUPABASE_ANON_KEY` ou `VITE_SUPABASE_PUBLISHABLE_KEY` | Clé publique du projet |
| `VITE_VAPID_PUBLIC_KEY` | Clé publique Web Push |

Les secrets (clé `service_role`, clé API Resend, secrets de webhook, clés VAPID privées) ne vivent que dans les secrets des Edge Functions ou dans Supabase Vault. Ils ne sont jamais versionnés.

## Base de données locale

Seules les migrations de `supabase/migrations/` sont actives. `supabase/migrations_archive/` est historique et n'est pas appliquée.

```sh
npx supabase start        # démarre la pile locale (Docker requis)
npx supabase db reset     # reconstruit la base locale depuis les migrations
```

`db reset` efface les données **locales** uniquement. Ne jamais l'exécuter contre un projet distant.

Les emails d'authentification locaux arrivent dans Inbucket (`http://127.0.0.1:54324`) et utilisent le gabarit `supabase/templates/confirmation.html`. Le SMTP Resend n'est jamais utilisé en local.

## Scripts

| Commande | Usage |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` | Compilation de production |
| `npm run typecheck` | Vérification TypeScript (applications et configuration) |
| `npm run lint` | ESLint |
| `npm run test:products-new-render` | Rendu de la page produit |
| `npm run test:realtime-strictmode` | Abonnements temps réel |
| `npm run test:navbar-avatar` | Avatar de la barre de navigation |
| `npm run test:product-image-access` | Accès et replis des images |
| `npm run test:product-images` | Limite et compression des images |

Les tests de sécurité Supabase (RLS, Storage, Auth, MFA) se trouvent dans `supabase/tests/` et se lancent contre la base locale ; voir le README de ce dossier.

## Fonctionnalités

- Inscription par code à 6 chiffres, connexion, récupération de mot de passe, double authentification (TOTP)
- Boutique, réglages, aperçu et publication
- Produits physiques et numériques : prix, comparaison de prix, stock, options, dimensions
- Images produit : 4 maximum par produit, compression dans le navigateur (WebP)
- Commandes multi-boutiques, statuts, paiement à la livraison
- Notifications dans l'application, temps réel, push et email
- Tableau de bord, commandes, portefeuille
- Avatar de profil avec repli sur les initiales

Limites actuelles : le paiement en ligne (Mobile Money) et la livraison automatique des fichiers numériques ne sont pas encore implémentés.

## Sécurité

- Row Level Security activée sur toutes les tables publiques ; chaque marchand n'accède qu'à ses propres données.
- Les fonctions privilégiées (`SECURITY DEFINER`) ont un `search_path` vide et des droits d'exécution restreints.
- Les rôles `anon` et `authenticated` n'ont pas `TRUNCATE`, `REFERENCES` ni `TRIGGER`.
- Garde MFA sur les tables sensibles et sur les fonctions financières.
- Les coûts d'achat sont stockés dans une table privée, jamais dans le catalogue public.
- Les rapports d'audit internes ne sont pas versionnés.

Signaler une faille : contacter directement le mainteneur, ne pas ouvrir d'issue publique.

## Environnements

Trois projets Supabase distincts : **local** (Docker), **staging** et **production**.

1. Chaque migration est relue, testée en local, puis appliquée en staging seulement après validation.
2. La même migration, déjà validée, est ensuite promue en production après revue des sauvegardes et du plan de retour arrière.
3. Les migrations sont **sans retour arrière** : une correction passe par une nouvelle migration.
4. Ne jamais lancer `db reset` contre staging ou production.

Commandes de déploiement distant (à exécuter uniquement pour le projet explicitement choisi) :

```sh
# Déployer d'abord la fonction, puis la migration qui l'appelle
npx supabase functions deploy send-notification-email --remote=<REF_PROJET>
npx supabase functions deploy delete-account --remote=<REF_PROJET>
npx supabase db push --remote=<REF_PROJET> --dry-run   # vérifier avant
npx supabase db push --remote=<REF_PROJET>
```

## Configuration des emails (Resend)

Secrets des Edge Functions, à définir dans le tableau de bord du projet ciblé :

- `RESEND_API_KEY` : clé API Resend
- `RESEND_FROM_EMAIL` : expéditeur vérifié, par exemple `VendorShell <notifications@votre-domaine.com>`
- `RESEND_WEBHOOK_SECRET` : secret aléatoire long, authentifie l'appel du déclencheur

Le déclencheur de base lit aussi l'URL du projet, la clé publique et le même secret webhook depuis Supabase Vault. L'envoi est asynchrone : une indisponibilité de Resend ne bloque ni la commande ni la notification dans l'application. L'email de suppression de compte est envoyé au mieux.

## Déploiement

Le déploiement est manuel et validé à chaque étape. Vérifier avant tout envoi :

- la simulation `--dry-run` n'annonce que les migrations prévues ;
- les fonctions et secrets sont en place ;
- les tests locaux sont verts ;
- une sauvegarde et un plan de retour arrière existent pour la production.

## Feuille de route

- Paiement Mobile Money (FedaPay ou CinetPay) avec confirmation par webhook serveur
- Vitrine publique par boutique, panier conservé, paiement à la livraison
- Livraison sécurisée des fichiers numériques (lien temporaire après paiement vérifié)
- Éditeur de vitrine (thèmes et sections)
- Notifications WhatsApp

## Licence

À définir avant toute publication. Tant que la licence n'est pas choisie, tous droits sont réservés.