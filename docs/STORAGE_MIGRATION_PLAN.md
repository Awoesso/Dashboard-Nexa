# Plan de migration Storage — forward-only

Date : 2026-11-23
Statut : plan uniquement. La proposition SQL non exécutable est dans [storage_security_forward.sql](../supabase/proposals/storage_security_forward.sql).

## Principes de déploiement

- Ne pas modifier/réjouer les anciennes migrations et ne pas supposer qu'elles ont été appliquées.
- La production a des objets divergents du dépôt ; une migration finale ne sera créée qu'après inventaire/réconciliation et test sur staging.
- Toute opération de copie/déplacement d'objet est idempotente, conserve sa source jusqu'à validation, et écrit le résultat avant de supprimer l'original.
- Pas de migration `DOWN` destructive. La reprise se fait par une nouvelle migration corrective et des opérations compensatoires explicitement testées.
- `storage_security_forward.sql` contient uniquement des commentaires de proposition. Il n'est pas dans `supabase/migrations` et ne doit pas être exécuté.

## Étape 0 — Baseline et préflight

1. Comparer les colonnes, types, nullability, contraintes, index, grants, RLS et policies de `product_images`, `product_files`, `products`, `stores`, `orders` et `order_items` sur un staging isolé.
2. Confirmer la relation `products.store_id → stores.id`, le statut produit (`draft/published/archived`), le statut magasin (`active/inactive`) et les RLS de sélection/édition.
3. Vérifier le nom exact des policies `storage.objects` à remplacer. La policy large d'INSERT connue en production est `Authenticated users can upload product covers 143q6gq_0`, mais ne la supprimer qu'après reconfirmation de la baseline.
4. Inventorier de façon agrégée, dans un environnement de test, les valeurs de `product_images.storage_path`, `product_files.file_path`, chemins existants, doublons et tailles/types. Aucun contenu de fichier de production n'est requis.
5. Vérifier que les migrations locales ciblées peuvent être rejouées sur un schéma jetable sans alterer le projet distant.

**Blocage actuel :** la source distante de `delete-account` a été récupérée, mais les décisions de conservation des boutiques/médias, le traitement invité des achats et la réconciliation complète du schéma ne sont pas validés. Aucune migration définitive n'est donc créée.

## Étape 1 — Extension des métadonnées images

Ajouter `product_images.bucket_id` avec valeur par défaut `product-covers` pour préserver l'interprétation des anciennes lignes. Ajouter une contrainte `CHECK` après examen des données autorisant uniquement `product-covers` et `product-covers-draft`.

La policy publique existante de `product_images` (`product_images_public_read USING (true)`, confirmée dans l'audit) sera remplacée pour ne retourner à `anon` que les images dont le bucket est public, le produit publié et le magasin actif. Les propriétaires peuvent lire les lignes de leurs produits. Ne pas ajouter de policy SELECT Storage au bucket public : elle n'empêcherait pas le GET public et n'est pas requise par le code courant.

**Risque :** marketplace peut perdre des images si une ligne est mal classée ou si un consommateur dépend des lignes draft ; tester les services marketplace et l'éditeur. Les chemins publics d'anciens brouillons restent accessibles tant que les objets existent et que les caches n'ont pas expiré.

## Étape 2 — Ajouter la compatibilité `file_path` / `storage_path`

Le schéma de production observé contient `product_files.file_path text NOT NULL`; le code local courant sélectionne/écrit `storage_path`. Ne pas simplement renommer la colonne.

Séquence recommandée après confirmation de schéma :

1. Ajouter `storage_path text` nullable (idempotence vérifiée).
2. Installer le trigger miroir `file_path` ↔ `storage_path` pour INSERT/UPDATE afin que les anciennes et nouvelles versions applicatives coexistent. Si les deux colonnes sont modifiées différemment dans une requête, lever une erreur explicite.
3. Backfill `storage_path = file_path` où `storage_path IS NULL`.
4. Vérifier zéro NULL, zéro paire divergente, aucun doublon empêchant une éventuelle unicité. Ne pas ajouter `UNIQUE` tant que cette vérification n'a pas réussi.
5. Déployer le frontend qui lit/écrit `storage_path`; conserver `file_path` et le trigger pendant au moins une période de déploiement stable.
6. Vérifier les grants de colonnes : chaque rôle a uniquement les privilèges nécessaires pour le champ qu'il utilise.
7. Ne supprimer `file_path` que dans une migration ultérieure, après preuve qu'aucun client ou fonction ne le lit/écrit.

**Test obligatoire sur copie locale synthétique :** lignes avec seulement `file_path`, insertion ancienne version, insertion nouvelle version, update depuis chaque côté, update contradictoire, doublons, NULL et rollback transactionnel. Le trigger de compatibilité est inclus à titre de proposition dans le SQL commenté.

Le trigger de compatibilité ne s'applique qu'à une baseline de staging où `file_path` existe. Un replay local propre de la migration courante peut ne créer que `storage_path`; dans ce cas, tester le schéma obtenu séparément et ne pas exécuter ce bloc de compatibilité tel quel.

## Étape 3 — Buckets et policies Storage

Dans une nouvelle migration :

1. Configurer `product-covers` public à 5 MiB et MIME JPEG/PNG/WebP.
2. Créer/configurer `product-covers-draft` privé aux mêmes limites et MIME.
3. Garder `product-files` privé à 50 MiB ; MIME initiaux limités aux formats observés dans le validateur frontend.
4. Créer/configurer `avatars` public à 2 MiB, JPEG/PNG/WebP.
5. Remplacer la policy large d'upload public par une policy INSERT métier ; créer séparément DELETE, draft SELECT/INSERT/DELETE, product-files INSERT/DELETE et policies avatars nécessaires.
6. Ne créer aucune policy SELECT sur `product-covers`; aucune policy FOR ALL permissive.
7. Les policies utilisent les deux chemins historiques/cibles et vérifient le lien produit → magasin et `stores.owner_id = auth.uid()`.

Vérifier que les sous-requêtes RLS vers `products`/`stores` ne causent pas de cycle dans le schéma exact. Les définitions locales examinées ne renvoient pas vers Storage; les corps distants exacts restent à reconfirmer. Vérifier aussi les plans d'accès sur le staging.

**Risque :** la suppression (`.remove`) échouera si DELETE n'est pas correctement déployée ; `upsert:true` requiert SELECT et UPDATE ; l'ordre de migration et de déploiement du frontend doit éviter ces fenêtres. Aucun bucket public ne rend les URL déjà connues privées.

## Étape 4 — Frontend et évolution des chemins

Après que les policies et la colonne bucket sont prêtes :

- Les nouveaux produits brouillons uploadent dans `product-covers-draft`; les URLs preview sont signées.
- Les produits publiés ne référencent que des objets `product-covers`.
- Les chemins nouveaux adoptent `{store_id}/{product_id}/{uuid}.{extension}`.
- Les chemins `products/{product_id}/{uuid}.{extension}` restent acceptés par les policies pendant la transition ; les services continuent d'utiliser le chemin stocké dans la ligne.
- Les uploaders retirent GIF si la limite MIME cible ne l'inclut pas ; le frontend et le bucket doivent être cohérents.
- Les avatars adoptent `{user_id}/{uuid}.{extension}`. Préférer `upsert:false`; si l'upsert est conservé, déployer SELECT/UPDATE avec USING et WITH CHECK limités au même préfixe.
- Le formulaire/avatar doit appliquer 2 MiB, une allowlist MIME exacte et une extension dérivée du MIME dans les deux écrans (`ProfileInformation` accepte actuellement tout type `image/*`).
- Après mise à jour réussie du profil, supprimer l'ancienne image au chemin propriétaire ; en cas d'échec, conserver une tâche de cleanup reprenable plutôt que prétendre que l'objet est remplacé.

Pour migrer un objet existant, copier d'abord vers sa destination, valider le hash/taille et l'accès attendu, basculer le champ de bucket/chemin dans la ligne, vérifier l'affichage, puis supprimer l'ancien objet seulement si aucun consommateur ne le référence. Les anciennes URLs publiques peuvent rester en cache ; planifier la fenêtre et l'impact.

## Étape 5 — Promotion des images

Créer ultérieurement une Edge Function de promotion (non incluse ici) après validation du workflow :

- authentifier le marchand et recalculer la propriété métier côté serveur ;
- refuser des noms de buckets/chemins arbitraires du client ;
- copier seulement les objets référencés dans `product-covers-draft` ;
- valider MIME/taille et destination ;
- écrire les références publiques et statut selon un ordre reprenable ;
- nettoyer la copie publique non référencée si une écriture Postgres échoue ; si le nettoyage échoue, enregistrer une tâche de reprise et ne pas masquer l'erreur.

La copie objet et la transaction Postgres ne sont pas atomiques. Il faut définir une stratégie de reprise et traiter séparément le passage `published → draft` et la désactivation de boutique.

## Étape 6 — Livraison numérique

Ne créer la fonction qu'après décision sur les achats invités et validation des statuts. Le schéma observé relie `orders.customer_user_id`, `orders.payment_status`, `orders.order_status`, `order_items.order_id/product_id` et `product_files.product_id`; le champ utilisateur est nullable pour les commandes invitées. Le contrôle initial pour utilisateurs authentifiés peut exiger `payment_status='paid'`, item produit correspondant, et rejeter `cancelled`/`refunded`. Aucun accès direct public ou SELECT Storage client ne doit être ajouté.

## Étape 7 — Suppression de compte

Le code distant et local supprime actuellement Auth avant le nettoyage et n'a ni pagination complète ni état durable. Après décision de rétention :

- prévoir un job serveur durable et idempotent, non modifiable par le client ;
- inventorier les objets paginés avant toute suppression ;
- conserver la relation magasin-propriétaire tant qu'elle sert à la décision d'accès ;
- rendre le magasin inactif durant une tâche incomplète ;
- transférer/copier et vérifier les médias devant être conservés ; supprimer l'objet source détenu par Auth seulement après validation ;
- vérifier les erreurs et permettre une reprise ; n'appeler `deleteUser` qu'en dernier ;
- laisser le trigger `BEFORE DELETE` finaliser l'archivage, puis vérifier les résultats.

Une table d'état/job est une migration distincte qui requiert validation du modèle de conservation et des rôles autorisés. Ne pas l'ajouter automatiquement au patch Storage.

## Ordre et rollback opérationnel

Ordre : baseline/staging → compatibilité des colonnes et bucket metadata → policies/bucket limits → frontend dual-path et séparation draft/public → promotion → tests marketplace/merchant → livraison numérique et suppression compte dans des travaux séparés.

Ne pas rétrograder le bucket public à privé avant que tous les lecteurs aient été adaptés. En cas d'échec, arrêter les nouvelles publications, conserver sources privées/originales, rejouer les étapes idempotentes, ou émettre une migration corrective. Les migrations SQL ne restaurent pas les fichiers déjà supprimés ; les opérations Storage doivent garder une copie jusqu'à vérification.

## Commandes à garder pour une exécution autorisée ultérieure

Aucune commande de démarrage, reset, replay, push, repair ou déploiement n'a été exécutée.

Après validation explicite et dans un environnement local isolé seulement, l'équipe pourra démarrer la stack avec `npx supabase start`, puis vérifier les migrations selon le plan de test. Ne pas utiliser `--linked`/Project Ref production pour les commandes de mutation. Aucun test de cette mission ne demande `db push`, `migration repair` ou déploiement.
