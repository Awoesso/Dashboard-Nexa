# VendorShell — Phase 1 : plan de correction Storage

Date : 2026-11-23
Statut : audit et plan seulement. Aucun code, ancienne migration, secret, donnée ou configuration n'a été modifié pendant cette phase. Aucune commande Supabase de mutation ou de démarrage n'a été lancée.

## 1. Synthèse

L'architecture ne peut pas être corrigée par des policies seules. `product-covers` est public et les chemins de `product_images` sont actuellement publiquement lisibles ; `product_images` ne stocke pas le bucket et ne peut donc pas distinguer une image draft privée d'une image publiée. Le frontend choisit actuellement toujours `product-covers`.

`product-files` est privé sans policy Storage observée en production et son schéma distant (`file_path`) ne correspond pas au code local (`storage_path`). `avatars` est absent en production mais utilisé par deux écrans avec `upsert:true` et par `delete-account`.

Les règles de compte exigent de garder la déconnexion séparée de la suppression, de traiter les magasins et médias via une tâche reprenable, et de préserver les traces de commande/paiement/litige selon une politique de conservation distincte. La production a des contrôles d'activation et d'achat par propriétaire/statut, mais la copie locale et le flux frontend ne démontrent pas le même contrat de bout en bout.

**Aucune correction n'est commencée.** Les migrations locales et l'état de production restent divergents ; les opérations proposées doivent d'abord passer par une baseline/staging isolée.

## 2. Rapports et sources examinés

- [Audit Storage](./STORAGE_SECURITY_AUDIT.md) et [baseline production](./PRODUCTION_BASELINE_AUDIT.md).
- [Architecture cible](./STORAGE_TARGET_ARCHITECTURE.md), [plan de migration](./STORAGE_MIGRATION_PLAN.md), [plan de tests](./STORAGE_SECURITY_TEST_PLAN.md) et [comparaison `delete-account`](./DELETE_ACCOUNT_REMOTE_COMPARISON.md).
- Migrations pertinentes : [20261011_multivendor_notifications.sql](../supabase/migrations/20261011_multivendor_notifications.sql), [20261023_auth_onboarding_and_account_retention.sql](../supabase/migrations/20261023_auth_onboarding_and_account_retention.sql), [20261114_product_edit_inventory.sql](../supabase/migrations/20261114_product_edit_inventory.sql), [20261120_product_details_persistence.sql](../supabase/migrations/20261120_product_details_persistence.sql). Les migrations push/email restantes ont des dépendances de ledger, mais ne configurent pas les buckets ici.
- Code pertinent : [productsService.ts](../src/services/productsService.ts), [ProductsNew.tsx](../src/Pages/products/ProductsNew.tsx), [ProductImages.tsx](../src/Pages/products/ProductImages.tsx), [DigitalFileUpload.tsx](../src/Pages/products/DigitalFileUpload.tsx), [marketplace.service.ts](../src/Pages/marketplace/marketplace.service.ts), [GeneralSettings.tsx](../src/Pages/settings/GeneralSettings.tsx), [ProfileInformation.tsx](../src/Pages/settings/ProfileInformation.tsx), [Authcontext.tsx](../src/Context/Authcontext.tsx), [StoreContext.tsx](../src/Context/StoreContext.tsx), [storeService.ts](../src/services/storeService.ts), [storeEditor.service.ts](../src/services/storeEditor.service.ts), [StorePublishPanel.tsx](../src/components/store/StorePublishPanel.tsx), [AccountSecurityActions.tsx](../src/Pages/settings/AccountSecurityActions.tsx), [delete-account/index.ts](../supabase/functions/delete-account/index.ts).
- Le rapport Storage initial disait que le source distant n'avait pas été récupéré. Cette limite est maintenant remplacée par la [comparaison distante](./DELETE_ACCOUNT_REMOTE_COMPARISON.md) : le téléchargement a réussi, sans écraser le fichier local.

La baseline Supabase consultée documente un snapshot de production, pas une garantie qu'il est encore identique aujourd'hui. Les huit versions locales sont sans version distante dans le ledger observé ; plusieurs objets existent cependant déjà sous une forme différente. Cette divergence interdit de rejouer aveuglément les anciens fichiers.

## 3. Dépendances et état constaté

| Élément | Dépendances observées | État / risque |
|---|---|---|
| `product-covers` | [productsService.ts](../src/services/productsService.ts) upload/getPublicUrl ; `product_images.storage_path` ; marketplace ; suppression d'anciennes images. | Bucket public sans limite/MIME en production ; seule policy Storage observée = INSERT authentifié limité au bucket. Un GET par URL connue contourne RLS. Tout utilisateur anonyme peut actuellement lire les lignes/chemins `product_images` via la policy distante `USING (true)`. |
| `product-covers-draft` | Doit être sélectionné par le formulaire/service produit, enregistré par `product_images`, prévisualisé et promu lors de publication. | Bucket absent. `product_images` ne porte aucun identifiant de bucket. Sa création seule ne suffit pas : le type de bucket doit suivre chaque ligne et chaque rendu. |
| `product_images` | Joint `products`; permet au marketplace de trouver les chemins et au frontend de générer les URLs. | Production autorise la lecture publique de toutes les lignes. La migration locale 20261114 filtre statut produit/magasin, mais son SQL n'est pas appliqué tel quel à la production. La table n'a pas `bucket_id`; le service marketplace force `product-covers`. |
| `product-files` | `productsService` téléverse/supprime le fichier et écrit/lit `product_files`; une future fonction de livraison devra relier le fichier à `order_items` et `orders`. | Bucket privé sans policies Storage en production ; aucun code `download()`/URL signée n'a été trouvé. Production utilise `product_files.file_path`; code et migration locale utilisent `storage_path`. |
| `avatars` | Upload + URL publique dans `GeneralSettings.tsx` et `ProfileInformation.tsx`; cleanup dans `delete-account`. | Bucket absent en production. Les deux écrans font `upsert:true`; types/limites diffèrent de la cible, et ProfileInformation dérive le suffixe du nom de fichier. Cleanup est après suppression Auth, limité à une page de 1000 éléments. |
| `stores` et statuts | Réactivation via `StoreContext` → `publishStoreEditor` → UPDATE `stores`; visibilité catalogue et RPC d'achat consultent les statuts. Le trigger Auth archive la boutique. | L'owner est filtré dans le service et dans `USING`/`WITH CHECK` des policies stores observées ; l'archivage met owner à NULL et statut inactive. L'inactivité doit rester excluante au niveau DB et achat, pas seulement du rendu UI. |
| Déconnexion / suppression | `Authcontext.signOut()` appelle `supabase.auth.signOut()` et vide la session. La suppression passe séparément par `delete-account`, puis déconnexion locale. | Aucun nettoyage de Storage n'est associé au signOut. La fonction de suppression actuelle ne représente pas encore un workflow contrôlé ni reprenable. |

### Chemins et MIME

- Chemin produit actuel : `products/{product_id}/{uuid}.{extension}` ; la migration locale 20261114 vérifie le deuxième segment. La cible `{store_id}/{product_id}/{uuid}.{extension}` exige une policy duale pendant la transition.
- Avatars actuels : `{user_id}/avatar-{timestamp}.{extension}`. La cible `{user_id}/{uuid}.{extension}` nécessite des changements de génération/validation.
- Le validateur image produit accepte GIF et jusqu'à 5 MiB. La cible impose JPEG/PNG/WebP à 5 MiB.
- GeneralSettings accepte JPEG/PNG/WebP/GIF et 5 MiB ; ProfileInformation accepte tout `image/*` et 5 MiB. La cible impose JPEG/PNG/WebP à 2 MiB.
- Les fichiers numériques actuellement acceptés par le service sont PDF, ZIP (`application/zip`, `application/x-zip-compressed`), JPEG, PNG, WebP et texte brut, jusqu'à 50 MiB. Toute liste bucket doit correspondre à ce validateur avant qu'elle soit resserrée.

## 4. Règles métier : vérifications et implications

### Déconnexion et suppression

- Les chemins de déconnexion observés terminent la session uniquement ; aucune suppression de données n'y est appelée.
- `AccountSecurityActions` invoque explicitement `delete-account` avant un signOut local.
- Le code distant récupéré et le fichier local courant font `auth.admin.deleteUser()` avant de lister/supprimer les avatars. Ils ne paginent pas, n'inventorient pas les médias produit et peuvent retourner HTTP 200 / `success:true` après un cleanup incomplet.
- Le trigger `BEFORE DELETE auth.users` archive les magasins en `inactive` et met `owner_id=NULL`. Il faut d'abord résoudre la conservation et le transfert des médias, sans inférer le propriétaire métier à partir de `storage.objects.owner_id`.
- Les informations de commandes, paiements, remboursements, litiges et obligations de conservation doivent être classées séparément des données supprimables du vendeur. Avant toute suppression/anonymisation, vérifier les FK `ON DELETE`, la durée légale et les champs minimaux à conserver. Ne pas supprimer automatiquement commande, ligne d'achat ou preuve de paiement en cascade.

### Réactivation et boutique inactive

- La fonction frontend de publication vérifie la session, met à jour le magasin avec `eq(id)` et `eq(owner_id, user.id)`. La policy `stores_owner_update` observée impose le même propriétaire avant et après UPDATE ; la policy restrictive locale `stores_scope_guard` confirme la restriction. Une personne dont le compte a été supprimé et dont l'ancien magasin a `owner_id=NULL` ne peut pas le réactiver par cette voie.
- Ces protections concernent les rôles clients : `service_role` contourne RLS. Aucun endpoint privilégié de réactivation n'a été trouvé ; tout futur endpoint d'administration devra appliquer une autorisation explicite et ne pas permettre la réactivation ordinaire d'un vendeur par un tiers.
- Production expose `stores` publiquement seulement lorsque `status='active'`; sa policy restrictive `products_select_scope_guard` exige un produit `published` et un magasin actif pour les accès publics.
- La fonction de production `create_multivendor_order` refuse les produits non publiés et les magasins non actifs. Elle est définie dans le dump de production, mais aucun appel à ce RPC ni à une autre création `orders` n'a été trouvé dans le code/migrations locaux examinés. Le parcours achat local n'est donc pas vérifié de bout en bout.
- La fonction de production verrouille le produit pour lecture (`FOR SHARE`), mais ne verrouille pas le magasin pendant le contrôle `status='active'`. Une désactivation concurrente avec une commande doit être testée ; une correction devra sérialiser l'activation/désactivation et la création d'achat, pas seulement masquer une carte dans l'interface.
- Les politiques de métadonnées produit et d'images doivent être alignées : l'absence de visibilité/achat pour un magasin inactif ne rend pas privées les URL publiques d'objets déjà connus.

**Écart local/production à traiter avant de conclure que le marketplace fonctionne après replay :** `20261011_multivendor_notifications.sql` crée une policy restrictive `stores_scope_guard FOR ALL TO public` qui ne laisse passer que `owner_id = auth.uid()`. Aucune migration locale consultée ne crée de policy `stores_public_read`; le dump production, lui, en a une limitée à `status='active'`. La policy restrictive locale peut donc empêcher `anon` et un acheteur non propriétaire de voir les lignes de magasins actifs. Comme la policy restrictive produits interroge `stores` sous RLS, elle peut également rendre les produits publics invisibles dans un replay local. Il faut vérifier ce comportement sur staging et rétablir un SELECT public limité aux magasins actifs sans autoriser leur modification ; ne pas élargir le `WITH CHECK` d'UPDATE.

## 5. Fichiers à modifier après validation

Cette liste est une proposition ; aucun de ces fichiers n'est modifié dans cette phase.

| Fichier / nouvel artefact | Modification proposée | Dépendances |
|---|---|---|
| Nouvelle migration forward-only, nom/version à décider | Ajouter `product_images.bucket_id` avec valeur historique `product-covers`; bridge `product_files.file_path`/`storage_path` si le staging confirme les colonnes; configurer les quatre buckets; remplacer policies Storage et visibilité des lignes image; résoudre l'écart de lecture publique des magasins dans la lignée locale. | Baseline réconciliée, privilèges/RLS exacts, décisions MIME/publicité, données historiques inventoriées. Ne pas modifier 20261011/23/14/20. |
| [productsService.ts](../src/services/productsService.ts) | Upload bucket-aware; chemins legacy et nouveau; lecture de `bucket_id`; validations MIME/taille; cleanup selon bucket et chemin enregistré. | Migration metadata/policies d'abord ; `store_id` récupéré depuis le produit. |
| [ProductsNew.tsx](../src/Pages/products/ProductsNew.tsx), [ProductImages.tsx](../src/Pages/products/ProductImages.tsx), [DigitalFileUpload.tsx](../src/Pages/products/DigitalFileUpload.tsx) | Garder les drafts privés, sélectionner le bon bucket, passer le store id si nécessaire, retirer GIF si confirmé. | Contrat produit de publication et API du service. |
| [marketplace.service.ts](../src/Pages/marketplace/marketplace.service.ts) et consommateurs marketplace | Utiliser le bucket enregistré ; rendre public uniquement une ligne publiée dans un magasin actif. | `product_images.bucket_id`; politiques Postgres; URLs publiques assumées. |
| [GeneralSettings.tsx](../src/Pages/settings/GeneralSettings.tsx), [ProfileInformation.tsx](../src/Pages/settings/ProfileInformation.tsx) | Autoriser uniquement JPEG/PNG/WebP, 2 MiB; générer `{user_id}/{uuid}.{extension}`; décider `upsert:false`; supprimer l'ancien avatar seulement après mise à jour réussie du profil. | Bucket/policies avatars; stratégie cleanup et URL persistée. |
| `supabase/functions/promote-product-images/index.ts` (nouvelle) | Authentifier le propriétaire, copier les images draft, finaliser références/statut avec compensation et reprise. | Choix public/privé, `bucket_id`, policies, machine d'état de publication. |
| RPC production/source versionné pour commande (emplacement à déterminer après réconciliation) | Source de vérité sur statut magasin actif, produit publié et concurrence; relier le chemin réellement appelé par le frontend. | Localiser/valider le checkout et rapprocher la RPC de production avec les migrations locales. |
| [delete-account/index.ts](../supabase/functions/delete-account/index.ts) | Orchestrer une demande durable et paginée; décision de conservation/transfert; erreurs/reprises; Auth en dernier; n'annoncer le succès complet qu'après vérification. | Comparaison distante déjà faite; schéma d'état job, rétention, trigger d'archivage et règles Storage finalisés. |
| Nouvelle migration séparée pour job de suppression, si approuvée | Stocker l'état minimal d'une tâche de suppression, non accessible/éditable par les clients. | Décision RGPD/rétention, rôles opérateur, idempotence; ne pas mélanger arbitrairement aux policies Storage. |
| [Authcontext.tsx](../src/Context/Authcontext.tsx) et parcours logout | Aucun changement fonctionnel prévu : préserver signOut sans suppression. Ajouter un test de non-régression si le workflow de suppression est refactoré. | Aucune migration Storage. |
| [storeService.ts](../src/services/storeService.ts), [storeEditor.service.ts](../src/services/storeEditor.service.ts), [StoreContext.tsx](../src/Context/StoreContext.tsx), [StorePublishPanel.tsx](../src/components/store/StorePublishPanel.tsx) | Préserver le garde-fou owner pour activation ; éventuellement clarifier le texte UI et gérer les erreurs/états. | Vérifier le contrat réel de visibilité et le nouveau flux de publication. |

## 6. Ordre exact proposé

1. **Geler le périmètre et inventorier le worktree.** Protéger les modifications préexistantes, notamment dans [productsService.ts](../src/services/productsService.ts), [ProductsNew.tsx](../src/Pages/products/ProductsNew.tsx), [DigitalFileUpload.tsx](../src/Pages/products/DigitalFileUpload.tsx), [delete-account/index.ts](../supabase/functions/delete-account/index.ts), [config.toml](../supabase/config.toml) et les migrations 20261120/22 déjà présentes. Pas de reset ni d'écrasement.
2. **Réconcilier la base dans un staging isolé.** Comparer le snapshot documenté aux migrations locales, confirmer les huit versions/objets et les colonnes, contraintes, policies, grants, FK, index et fonctions. Ne pas utiliser la production comme staging.
3. **Décider la politique métier.** Confirmer les images publiques, dépublication/désactivation, MIME, avatars/upsert, commande invitée, états paiement/remboursement, rétention minimale des commandes/litiges et traitement des stores lors de suppression.
4. **Écrire une migration d'expansion seulement après preflight.** Ajouter `product_images.bucket_id` et compatibilité `product_files`; rétablir en staging la lecture des seuls magasins actifs si le restrictive guard local bloque le public. Ne pas renommer/supprimer d'ancienne colonne ni faire de backfill destructif. Ajouter les buckets et policies par opération (INSERT/UPDATE/DELETE/SELECT requis seulement).
5. **Tester les policies et contraintes sur les fixtures locales.** Marchand A/B, anon, acheteur, active/inactive, historique. Corriger le SQL avant de changer le frontend.
6. **Adapter le frontend marchand.** Conserver les anciens chemins en lecture/suppression, utiliser de nouveaux chemins pour les écritures, valider MIME/taille; tester l'édition et les erreurs de cleanup.
7. **Ajouter la promotion draft→public et la transition de statut.** Déployer derrière un flux non exposé tant que la copie, la mise à jour relationnelle et la reprise ne sont pas prouvées. Ne jamais rendre un objet draft public en supposant qu'une policy GET le protégera.
8. **Adapter le marketplace et prouver l'inactivité côté DB.** Vérifier que les lignes `product_images` draft/inactives ne sont pas visibles anonymement et que l'achat serveur refuse le magasin inactif, y compris si le statut change en concurrence.
9. **Rétablir avatars après les migrations.** Déployer bucket et UI coordonnés ; vérifier remplacement, anciennes URL et cleanup.
10. **Refondre suppression de compte dans un chantier séparé.** Inventaire complet paginé, conservation/transfer des médias et données métier, reprise après chaque erreur, suppression Auth en dernier. Ne pas déplacer le trigger Auth existant sans test spécifique.
11. **Exécuter la suite complète de régression locale/staging**, documenter les preuves et limites, puis présenter un plan de déploiement distinct. La production reste hors périmètre jusqu'à autorisation dédiée.

## 7. Risques de régression et données historiques

- **URLs publiques déjà distribuées :** filtrer `product_images` ne retire pas l'accès à une URL publique connue. Les 18 objets observés dans `product-covers` n'ont pas été lus par chemin ; leur lien au statut/produit et leurs propriétaires métier restent inconnus. Le plus ancien précède les migrations Storage locales.
- **Brouillons historiques :** si un brouillon a déjà un objet dans `product-covers`, la nouvelle colonne par défaut ne le privatise pas. Il faut inventorier statut/bucket/path sans lire le fichier, copier vers privé, mettre à jour la ligne, retirer l'objet public seulement après référence vérifiée et gérer le cache.
- **`product_files`:** la production a `file_path`, la migration/code local attend `storage_path`; un renommage immédiat peut casser les clients actuels ou anciens. Le nombre d'objets Storage observé était nul, mais cela ne prouve pas l'absence de lignes ou de données dans d'autres environnements.
- **Avatars :** aucun bucket production n'existait lors de l'audit; le nombre de fichiers locaux/staging est inconnu. Créer le bucket sans ajuster les deux écrans ferait échouer GIF, limite >2 MiB, chemins et potentiellement l'upsert.
- **Suppression/Auth :** archiver le magasin met `owner_id=NULL`, ce qui retire les droits directs du propriétaire. La suppression Auth peut échouer si des objets qu'il possède restent ; les opérations précédentes doivent pouvoir être reprises sans perdre des assets conservés.
- **Commandes et obligations :** ne pas faire cascader par inadvertance les commandes, paiements, litiges ou preuve de livraison. Les FK et durées de rétention réelles restent à établir avant le job de suppression.
- **Concurrence activation/commande :** une UI ou RLS de lecture seule ne bloque pas une RPC obsolète ou une course sur le statut du magasin.
- **Dérive de migration :** absence de ledger distant pour huit migrations ne signifie pas absence des objets SQL ; rejouer une ancienne migration peut dupliquer ou remplacer des policies/fonctions.

## 8. Tests nécessaires avant validation

1. **Déconnexion non destructive :** déconnexion locale et globale ne modifient ni utilisateur Auth, magasin, produit, Storage ni commande ; session retirée seulement.
2. **Activation propriétaire :** owner A peut désactiver/réactiver sa boutique ; B, anon et un propriétaire d'un autre magasin échouent ; une boutique `owner_id=NULL` ne peut pas être réactivée via client.
3. **Visibilité/achat inactive :** boutique active + produit publié visible/achetable ; inactive, archivée ou product draft invisible et ordre refusé par l'API/SQL, même si le client forge IDs.
4. **Course checkout/désactivation :** faire concurrence à l'activation/désactivation et à la RPC d'achat ; résultat sérialisé selon une politique déterministe.
5. **Image publique :** anon peut lire les lignes/URLs des seuls produits publiés/actifs ; listing Storage toujours refusé ; GET public connu reste explicitement public.
6. **Draft :** marchand propriétaire peut signer une preview privée ; anon et marchand B sont refusés ; aucune ligne/path draft n'est renvoyée à anon.
7. **Storage CRUD :** tester INSERT/UPDATE/DELETE/SELECT, upsert, chemins legacy/nouveaux, produit/store croisé, store inactif/archivé, owner Storage nul/différent, types MIME, taille exacte et dépassement.
8. **Marketplace et édition :** chargement/tri, remplacement et suppression d'images, liens public/draft, URLs obsolètes, comportement si Storage ou Postgres échoue.
9. **Fichiers numériques :** propriété, taille/MIME, `file_path`/`storage_path` avant/après, downloads directs refusés ; future URL signée émise uniquement si user correspond au client, commande payée et item contient le produit, avec commandes annulée/remboursée/autre acheteur refusées. Tant que les invités ne sont pas spécifiés, les demandes guest échouent.
10. **Avatars :** chemin UUID et dossier user, refus d'un autre utilisateur, 2 MiB, GIF/format non autorisé, remplacement (`upsert:false` ou policies SELECT+UPDATE USING/WITH CHECK), cleanup de l'ancien chemin sans perte de la nouvelle photo.
11. **Suppression compte par étapes :** injecter panne de pagination, copie/transfert, suppression Storage, archivage et Auth delete ; aucun succès complet ni perte d'une copie métier, reprise idempotente et conservation des commandes minimales.
12. **RLS/performance :** tests avec rôles anon/authenticated et plans `EXPLAIN` sur schéma/données synthétiques ; confirmer absence de récursion dans les sous-requêtes products→stores et que les index attendus existent.

Aucun de ces tests n'a été exécuté dans cette phase.

## 9. Décisions bloquantes et vérifications manquantes

1. Les images publiées doivent-elles être publiques par URL connue, ou la confidentialité doit-elle rester stricte même après publication ?
2. Quelle action lors d'un retour published→draft, de l'inactivation ou de l'archivage : supprimer les objets publics, conserver leur publication, ou utiliser un stockage privé partout ?
3. Confirmez-vous `product_images.bucket_id` comme extension de schéma ?
4. GIF doit-il être refusé pour images/avatars, conformément aux MIME prescrits ?
5. Pour les avatars : `upsert:false` recommandé, ou policies UPDATE + SELECT strictement par owner ?
6. Quelle politique de conservation/transfert s'applique aux médias de boutique et aux données minimales de commande/paiement/litige ? Quelle durée et qui peut reprendre une suppression partielle ?
7. Comment authentifier les acheteurs invités pour un fichier numérique ? Quels statuts canoniques marquent paiement, remboursement et annulation ?
8. Quel code local déclenchera réellement la commande ? Le RPC `create_multivendor_order` existe dans le dump de production, mais aucun appel correspondant n'a été trouvé dans `src/` ou les migrations consultés.
9. Le snapshot de schéma/ledger et les policies distantes doivent-ils être resynchronisés sur un staging dédié avant création d'une migration définitive ?

La comparaison de production ici s'appuie sur le snapshot et l'inventaire précédents ; aucun accès base de production supplémentaire n'a été effectué pendant cette phase. Aucun fichier client, chemin Storage de production, identifiant propriétaire ni contenu n'a été lu.

## 10. État de la mission

- Fichier créé : ce rapport seulement.
- Aucun code, ancienne migration, configuration ou secret modifié.
- Les changements préexistants du worktree ont été conservés.
- `supabase start`, replay/reset local, push/repair distant, déploiement et test de production restent en attente d'une validation explicite du plan.
