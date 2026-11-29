# Plan de tests Storage — staging local isolé

Date : 2026-11-23
Statut : scénarios à exécuter après validation explicite. Aucun serveur local n'a été démarré et aucun test n'a été exécuté.

## Préconditions

- Utiliser un staging local isolé reconstruit à partir d'une baseline validée, jamais la production.
- Créer des comptes synthétiques A et B, un acheteur authentifié, un acheteur invité de test et une session anonyme.
- Créer des produits `published`, `draft`, `archived`; magasins `active`, `inactive`, archivés avec `owner_id=NULL`.
- Générer des objets synthétiques avec MIME et tailles connues, incluant des chemins historiques et cibles. Ne pas importer de fichiers clients.
- Vérifier le retour HTTP/Storage API et la présence/absence de lignes sans copier de contenu de fichier dans les logs.

## Matrice de scénarios

| Identité / état | Action | Résultat attendu |
|---|---|---|
| Anonyme | Lire `product_images` d'un produit publié dans un magasin actif. | Seulement les lignes du bucket public sont visibles. |
| Anonyme | Lire `product_images` de draft/archived ou magasin inactif/archivé. | Aucune ligne ni chemin révélé. |
| Anonyme | GET URL publique connue d'une image publiée. | Autorisé ; confirme explicitement que l'URL publique n'est pas protégée par RLS Storage. |
| Anonyme | GET URL connue d'un draft placé dans `product-covers-draft`. | Refusé ; aucune URL signée ne doit être distribuée. |
| Anonyme | `.list()` sur `product-covers`, `product-covers-draft`, `product-files` et `avatars`. | Refusé ; l'accès public GET n'accorde aucun droit de listing. |
| Marchand A | INSERT image dans `product-covers` pour produit A publié / magasin A actif, sur legacy puis nouveau chemin. | Autorisé seulement si le flux de publication l'autorise ; chemin et propriétaire métier vérifiés. |
| Marchand A | INSERT public pour son draft, un produit archivé ou magasin inactif. | Refusé ; upload vers le bucket draft pour les contenus non publiés. |
| Marchand A | INSERT sous le produit B, un `store_id` incohérent, un ID inexistant, un autre bucket ou une profondeur incorrecte. | Refusé. |
| Marchand B | SELECT, INSERT, UPDATE, DELETE et URL signée sur un objet/chemin A. | Refusé, indépendamment de `storage.objects.owner_id`. |
| Marchand A | SELECT/signature de preview de son objet draft ; tentative de lister l'objet. | Signature courte autorisée seulement pour l'objet A. Listing conforme à la policy décidée (par défaut ne pas l'utiliser côté frontend). |
| Marchand A | UPDATE/overwrite produit avec `upsert:false`; puis tentative avec upsert. | Upload normal autorisé ; UPDATE refusé sauf policy dédiée explicitement activée. |
| Marchand A | DELETE son image/fichier actif et un objet d'un autre produit. | Suppression du sien autorisée si la règle métier le permet ; l'autre refusée. |
| Marchand A | Upload image >5 MiB, GIF, MIME invalide, chemin traversant/incorrect. | Refusé à l'upload et par validation UI ; GIF doit échouer selon la liste cible. |
| Marchand A | Upload fichier numérique de 50 MiB, puis 50 MiB + 1 octet ; tester PDF, ZIP, JPEG, PNG, WebP, texte et MIME non autorisés. | La taille au plus égale à la limite et les MIME approuvés passent ; dépassement et MIME non autorisé échouent. Valider aussi le MIME vide/octet-stream. |
| Marchand A | Avatar dans son préfixe avec UUID `.jpg/.png/.webp`, remplacement, puis chemin de B, timestamp legacy, GIF, >2 MiB. | Nouveau format autorisé ; B/GIF/taille refusés. `upsert:true` teste SELECT et UPDATE USING + WITH CHECK; `upsert:false` ne dépend pas de ces policies. |
| Acheteur authentifié | Appeler directement le téléchargement privé d'un produit numérique sans URL émise. | Refusé. |
| Acheteur authentifié | Demander une URL pour son propre item d'une commande `paid`, non annulée/non remboursée. | Edge Function future émet une URL signée courte après validation de chaque lien. |
| Acheteur authentifié | Répéter avec commande pending/failed/refunded/cancelled, item absent, produit différent, ordre d'un autre utilisateur, ID/chemin forgé. | Refusé, sans révéler l'existence d'un autre achat. |
| Acheteur invité | Demander une URL à partir du numéro de commande ou du téléphone seuls. | Refusé ; un mécanisme de revendication sécurisé est requis avant support guest. |
| Objet historique | Objet sous `products/{product_id}/...`, `owner_id` différent de l'acheteur/marchand, ou owner nul. | Le droit suit le magasin/propriétaire métier et l'état choisi ; aucune équivalence implicite avec le propriétaire Storage. |
| Boutique archivée | `stores.owner_id=NULL`, objet historique et URL publique connue. | Aucun accès marchand par policy ; ne pas prétendre qu'une URL publique connue est révoquée. Seul un traitement serveur selon politique de conservation peut retirer/transférer l'objet. |
| Promotion | Échec de copie, écriture DB, suppression compensatoire, double retry, publication répétée. | Pas de succès partiel ; tâche idempotente reprend sans supprimer l'unique copie valide. |
| Suppression compte | Injecter un échec d'inventaire, d'une page, de copie/suppression ou de `deleteUser`. | Compte Auth non supprimé avant toutes étapes requises ; état durable précis, réponse d'échec et reprise possible ; médias conservés selon décision. |

## Tests SQL/RLS complémentaires

1. Pour chaque identité, exécuter les requêtes de métadonnées via PostgREST et confirmer que le résultat RLS correspond au scénario.
2. Vérifier séparément Storage API `.list()`, lecture authentifiée, `createSignedUrl`, upload, update/upsert et remove ; ne pas déduire un comportement du seul GET public.
3. Contrôler que les sous-requêtes `products`/`stores` ne récursent pas dans les policies exactes du staging, et vérifier les plans avec `EXPLAIN` sur données synthétiques.
4. Vérifier les deux formes de chemins durant la transition et la correspondance `product_images.bucket_id` ↔ bucket effectif.
5. Vérifier `file_path` et `storage_path` avant/après les insert/update de versions anciennes et nouvelles, les erreurs sur valeurs contradictoires, les contraintes et la reprise.
6. Confirmer les statuts de paiement directement dans les fixtures ; tester le cas `customer_user_id IS NULL`.

## Critères de sortie

- Aucun chemin d'un autre vendeur n'est listable, téléchargeable via API authentifiée, modifiable ou supprimable.
- Aucun chemin de draft n'est divulgué par les lectures anonymes de `product_images`.
- Les URL publiques de médias publiés restent explicitement publiques par conception.
- Un échec de promotion/suppression ne détruit pas la dernière copie métier valide.
- Les résultats n'indiquent jamais une suppression de compte ou un nettoyage complet si une étape a échoué.
