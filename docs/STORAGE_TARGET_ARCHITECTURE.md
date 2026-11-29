# Architecture cible Storage — VendorShell

Date : 2026-11-23
Statut : proposition de conception seulement. Aucune migration, donnée, policy ou Edge Function n'a été modifiée.

## 1. Faits de départ et limites

L'audit de référence [STORAGE_SECURITY_AUDIT.md](./STORAGE_SECURITY_AUDIT.md) observe en production `product-covers` public sans limite/MIME, `product-files` privé sans policy Storage, et aucun bucket `avatars`. La table de production `product_files` a `file_path`; le code courant attend `storage_path`. Les chemins produits courants sont `products/{product_id}/{uuid}.{extension}`. Les composants acceptent actuellement GIF pour les images et les avatars, alors que les limites cibles demandées excluent GIF.

Cette conception ne suppose pas que les migrations locales représentent la production. Les définitions exactes des policies `products`/`stores`, privilèges de colonnes, contraintes et index de production doivent être reconfirmés sur un schéma de staging réconcilié avant de transformer ces propositions en migration exécutable.

## 2. Buckets et frontières d'accès

| Bucket | Visibilité cible | Limite / MIME | Opérations et règle métier |
|---|---|---|---|
| `product-covers` | Public, uniquement médias publiés | 5 MiB ; `image/jpeg`, `image/png`, `image/webp` | Pas de policy SELECT Storage : le téléchargement GET public est inhérent au bucket public. Pas de policy de listing. INSERT réservé au propriétaire métier du produit, magasin actif et produit publié. DELETE réservé au propriétaire métier, y compris pour nettoyer un produit inactif. Pas d'UPDATE tant que l'upload reste `upsert:false`. |
| `product-covers-draft` | Privé | 5 MiB ; mêmes trois MIME | INSERT/DELETE du propriétaire métier. SELECT authentifié du propriétaire uniquement pour créer une URL signée de prévisualisation à courte durée. Aucun accès anonyme. Une éventuelle policy de listing doit être distincte du droit de lecture signé et rester propriétaire seulement. |
| `product-files` | Privé | 50 MiB ; formats réellement acceptés par le validateur frontend : PDF, ZIP (`application/zip`, `application/x-zip-compressed`), JPEG, PNG, WebP et texte brut | INSERT/DELETE du propriétaire métier. Aucun téléchargement direct client/public. Les métadonnées restent accessibles selon la RLS métier existante. Livraison acheteur uniquement par Edge Function après preuve d'achat. |
| `avatars` | Public | 2 MiB ; `image/jpeg`, `image/png`, `image/webp` | GET public d'une URL connue seulement ; aucun listing public. INSERT/DELETE dans le préfixe de l'utilisateur. Si `upsert:true` est maintenu, SELECT et UPDATE supplémentaires avec préfixe contrôlé dans USING et WITH CHECK. |

Les listes MIME Storage sont une barrière d'upload, pas une validation fiable du contenu réel : elles se fondent notamment sur les métadonnées fournies par le client. Si la plateforme doit traiter des fichiers actifs ou dangereux, ajouter une analyse serveur adaptée sans élargir les MIME par défaut.

Les composants actuels autorisent `image/gif` et `productsService` accepte également GIF ; les deux écrans avatar contrôlent actuellement jusqu'à 5 MiB, et `ProfileInformation` accepte tout type `image/*` et dérive l'extension du nom fourni. La configuration cible exige donc une modification frontend : allowlist MIME exacte, limite 2 MiB, extension déterminée par le MIME et nom UUID. Une nouvelle clé UUID ne remplace pas l'ancien fichier ; après sauvegarde réussie de la nouvelle URL de profil, supprimer l'ancienne image et tracer tout échec de cleanup.

### Images publiées et brouillons

Un bucket public ne peut pas garantir par RLS que le GET d'une URL connue concerne un produit encore publié. Une policy SELECT Storage n'intercepte pas le GET public. La séparation doit donc être réelle :

1. Nouveaux médias non publiés dans `product-covers-draft`.
2. Prévisualisation par URL signée courte, après authentification et contrôle de propriété.
3. Promotion contrôlée vers `product-covers` au moment de publier.
4. Mise à jour des métadonnées du produit seulement après vérification de la copie ; suppression du draft après confirmation.
5. Si la promotion ou la mise à jour des métadonnées échoue, garder l'original privé, supprimer la copie publique si possible, inscrire l'échec pour reprise et ne pas annoncer la publication comme terminée.

L'API Storage ne fournit pas une transaction atomique commune à la copie d'objet et à la mise à jour Postgres. Une courte fenêtre de copie publique non référencée ne peut pas être traitée comme confidentielle. Si l'exigence est qu'aucun contenu de brouillon ne devienne jamais récupérable par URL, conserver également les images publiées dans un bucket privé et servir des URL signées ; cela implique une autre architecture et des changements de storefront.

Un retour d'un produit publié à brouillon ou une désactivation de boutique nécessite un traitement serveur des objets déjà publics : supprimer les copies publiques ou conserver explicitement leur caractère public. Le changement de statut seul ne révoque pas une URL connue ni son cache. Supabase/CDN peut conserver une copie en cache pendant le `cacheControl` courant (3600 secondes dans le code observé).

### Fichiers numériques

Le code contrôle actuellement les six MIME énumérés dans le tableau et une taille maximale de 50 MiB. Le composant de saisie n'impose pas de filtre `accept`; la validation métier est dans le service. Conserver cette liste initiale évite d'accepter des formats non testés. Un navigateur qui fournit un MIME vide ou `application/octet-stream` sera refusé, sauf décision explicite et validation serveur additionnelle.

Le bucket reste privé sans policy SELECT client. Une future Edge Function devra :

- valider le bearer token par `auth.getUser` ;
- confirmer que l'identité correspond à `orders.customer_user_id` ;
- confirmer un item de `order_items` dont `product_id` correspond au produit du fichier ;
- exiger `orders.payment_status = 'paid'` et rejeter au minimum les commandes annulées ou remboursées ;
- vérifier qu'un enregistrement `product_files` existe pour ce produit et ne jamais accepter directement un chemin fourni par l'appelant ;
- créer une URL signée courte (proposition initiale : cinq minutes) avec un téléchargement journalisé et sans exposer la clé service-role.

Le schéma observé permet de décrire cette vérification pour les commandes dont `customer_user_id` correspond à un utilisateur authentifié. Il reste insuffisant pour les achats invités : `customer_user_id` est nullable et aucun mécanisme de revendication/secret d'accès invité n'est documenté. Il reste aussi à confirmer le contrat complet des remboursements et l'autorité de paiement. **Aucune fonction de livraison n'est créée dans cette mission.**

## 3. Propriété et contrôle RLS

Ces notions restent distinctes :

- `storage.objects.owner_id` identifie généralement le sujet JWT qui a créé l'objet ; `owner` est une ancienne colonne Storage dépréciée.
- `auth.uid()` identifie l'utilisateur de la requête.
- Le propriétaire métier est `stores.owner_id`, rejoint par `products.store_id`.
- Un compte de service peut créer des objets sans propriétaire utilisateur, et l'archivage met le propriétaire métier à NULL.

Les policies doivent vérifier le propriétaire métier par la relation produit-magasin, jamais déduire ce droit de `owner`, `owner_id` ou du chemin seul. Le nom de chemin borne le produit concerné, mais la relation SQL reste l'autorité.

Les migrations locales consultées utilisent des `EXISTS` depuis `products` vers `stores`; les policies connues des deux tables se basent sur les mêmes relations et ne renvoient pas vers `storage.objects` ou `product_images`. Aucun cycle de RLS n'est visible dans ces définitions locales. Les corps de toutes les policies distantes n'ayant pas été exportés dans ce travail, l'absence de récursion en production reste à reconfirmer. La forme `product_id` (clé primaire) puis `store_id` (clé primaire de magasin) limite l'accès à une recherche produit et une recherche magasin ; confirmer les index et vérifier les plans avec le schéma staging.

## 4. Métadonnées d'images

La table actuelle `product_images` stocke `storage_path`, mais pas l'identifiant du bucket. Elle ne peut donc pas représenter sans ambiguïté un draft privé et une image publique. Proposition forward-only : ajouter `bucket_id text NOT NULL DEFAULT 'product-covers'` avec une contrainte autorisant seulement `product-covers` et `product-covers-draft`. Le défaut conserve les anciennes lignes dans le bucket public existant ; il ne rend pas rétroactivement les brouillons privés.

- Les propriétaires peuvent lire les métadonnées de leurs deux buckets.
- `anon` ne lit que les lignes `bucket_id='product-covers'` liées à un produit `published` d'un magasin `active`.
- Aucun chemin de `product-covers-draft` ne doit être renvoyé à `anon`.
- Le service marketplace choisit son bucket d'après cette colonne et ne produit une URL publique que pour `product-covers`.
- Le service produit existant qui force `product-covers` doit être adapté avant les premiers objets draft.

La migration historique des lignes et objets existants requiert un inventaire de staging sans contenu client. Les objets des produits brouillons déjà placés dans le bucket public resteront accessibles par URL connue jusqu'à leur suppression/déplacement et expiration de cache ; changer uniquement la policy SQL ne résout pas cette exposition.

## 5. Chemins d'objet et compatibilité

Continuer à lire le chemin enregistré dans les métadonnées, sans reconstruire une URL à partir d'un identifiant produit.

| Usage | Chemin historique | Chemin cible |
|---|---|---|
| Images/fichiers de produit | `products/{product_id}/{uuid}.{extension}` | `{store_id}/{product_id}/{uuid}.{extension}` |
| Avatar | `{user_id}/avatar-{timestamp}.{extension}` | `{user_id}/{uuid}.{extension}` |

Pendant la transition, les policies Storage valident les deux formes produit :

- historique : deuxième segment = `products.id`, premier segment littéral `products` ;
- cible : premier segment = `stores.id`, deuxième segment = `products.id`, et le produit doit appartenir à ce magasin ;
- les deux formes exigent que `stores.owner_id = auth.uid()` pour les opérations du marchand.

Les nouvelles écritures utilisent le chemin cible seulement après déploiement conjoint des policies et services. Les anciennes lignes et objets restent valides ; aucune réécriture en masse n'est requise pour le premier déploiement. Une copie vers le chemin cible ne se fait que si nécessaire : créer la copie, vérifier l'objet, mettre à jour le chemin/bucket de la ligne, vérifier les consommateurs, puis supprimer l'ancien objet seulement quand aucune référence ne subsiste. Un échec conserve l'original.

Pour les avatars, l'absence de bucket de production réduit le risque de migration des médias distants, mais il faut confirmer l'état du staging. Remplacer les noms timestamp par UUID et, idéalement, `upsert:false` supprime le besoin de policy UPDATE.

## 6. Suppression de compte

Le code distant téléchargé et le fichier local suppriment actuellement Auth avant le nettoyage `avatars`. Cette séquence n'est pas conservée.

Architecture cible, sans automatiser la suppression des médias métier :

1. Authentifier l'appelant et limiter la demande au compte de sa session.
2. Créer/retrouver une tâche idempotente côté serveur ; le client ne peut pas modifier son état.
3. Inventorier avec pagination les magasins, produits, métadonnées et objets concernés. Ne pas traiter `owner_id` Storage comme propriétaire de magasin.
4. Exiger une décision explicite de rétention/transfert pour chaque magasin et ses produits. S'arrêter en cas d'incertitude, de litige ou de conservation légale.
5. Rendre le magasin inactif pendant le traitement, tout en conservant temporairement sa relation propriétaire pour retrouver ses médias. Ne pas définir `owner_id=NULL` avant la fin des opérations dépendantes.
6. Supprimer les avatars et supprimer/transférer uniquement les médias autorisés par la politique de conservation. Pour conserver un média détenu par l'utilisateur, copier vers une destination de service, vérifier la copie et les références, puis supprimer l'objet original avant Auth delete ; valider en staging les sémantiques d'`owner_id`.
7. Journaliser les étapes et erreurs sans contenu de fichier ni token. Vérifier les suppressions/transferts avant de continuer.
8. Appeler `auth.admin.deleteUser` en dernier ; le trigger `BEFORE DELETE` archive alors les magasins et met `owner_id` à NULL. Relire le résultat si possible. Les emails de confirmation sont hors du chemin critique et reprenables séparément.

Une erreur avant l'étape finale conserve l'utilisateur et la tâche en état reprenable ; elle ne retourne pas de succès complet. Les opérations de copie sont idempotentes par identifiant de tâche et les objets source ne sont supprimés qu'après vérification de destination. L'échec de `deleteUser` après transfert laisse une tâche reprenable et un compte toujours archivé/inactif ; la procédure opérateur doit pouvoir le restaurer ou reprendre la suppression. Le stockage d'état durable et les droits de la tâche sont à définir dans une migration séparée après validation du schéma et des obligations de conservation.

## 7. Décisions avant implémentation

1. Accepter le modèle public (URL connue téléchargeable) pour images publiées, ou exiger un bucket privé également pour ces images.
2. Définir la politique lorsqu'un produit est dépublié ou une boutique désactivée alors que ses objets sont publics.
3. Confirmer l'ajout de `product_images.bucket_id` et le traitement des chemins de brouillon historiques.
4. Confirmer l'exclusion de GIF, alors que les formulaires image actuels l'acceptent.
5. Confirmer le MIME des fichiers numériques et le traitement des MIME vides/`application/octet-stream`.
6. Choisir `upsert:false` pour avatars ou accepter les policies SELECT/UPDATE utilisateur.
7. Définir la livraison aux commandes invitées, les états remboursés/annulés, la durée de signature et la politique de re-téléchargement.
8. Décider si les médias des comptes supprimés sont supprimés, transférés ou conservés, et pour quelle durée.
9. Réconcilier la baseline production et les huit migrations avant toute migration finale.
