# Comparaison de `delete-account` locale et distante

Date : 2026-11-23
Mode : téléchargement en lecture seule de la fonction distante vers un dossier temporaire, puis comparaison avec le fichier local courant. Le fichier du dépôt n'a pas été remplacé. Aucun secret n'est inclus dans ce rapport.

## Résultat de récupération

`npx supabase functions download delete-account --remote=khtndvcjfovnazdiykew --use-api --workdir <dossier-temporaire>` a réussi. Le code téléchargé a été examiné dans `/tmp`, puis le dossier temporaire a été supprimé. L'inventaire CLI antérieur indique une fonction `ACTIVE`, version 5, avec `verify_jwt=true`. Le téléchargement confirme que le code distant était récupérable ; la version CLI seule ne permet pas de prouver que ce contenu est celui d'un déploiement futur.

Un scan heuristique du fichier local et du fichier téléchargé n'a détecté aucun motif courant de clé ou token intégré. Ce contrôle n'est pas une garantie absolue. Aucune valeur de secret n'a été affichée ou copiée.

Le fichier local [delete-account/index.ts](../supabase/functions/delete-account/index.ts) était déjà modifié dans le worktree au début de la mission. La comparaison porte sur cette version locale courante ; aucune modification de l'utilisateur n'a été réinitialisée.

## Comparaison fonctionnelle

| Sujet | Version locale courante | Version distante téléchargée | Diagnostic |
|---|---|---|---|
| Méthodes HTTP et authentification | Accepte POST, extrait le Bearer token et valide la session via `auth.getUser(token)`. OPTIONS sert le preflight. | Même comportement. | La fonction agit sur l'identité du token, pas sur un identifiant utilisateur fourni par le client. |
| Confirmation | Exige la phrase de confirmation attendue dans le corps JSON. | Même contrôle. | Les erreurs de JSON et de confirmation retournent 400. |
| Client administratif | Vérifie la présence de l'URL et des clés serveur, puis utilise le client service-role. | Même séquence. | La clé privilégiée reste côté Edge Function. |
| Suppression Auth | Appelle `auth.admin.deleteUser(user.id)` avant le nettoyage Storage. En cas d'erreur, retourne 409. | Même ordre et même réponse d'erreur. | Point bloquant : si un objet Storage est encore détenu par l'utilisateur, Auth peut refuser la suppression avant que le code de nettoyage soit atteint. |
| Archivage métier | Retourne `archivedStore: true` après suppression ; l'archivage dépend du trigger `BEFORE DELETE` existant, non d'une vérification de résultat dans la fonction. | Même réponse et même absence de vérification métier. | Le message de succès ne vérifie pas les magasins archivés ni le traitement de leurs médias. |
| Nettoyage Storage | Liste uniquement le préfixe utilisateur de `avatars`, avec `limit: 1000`, puis supprime les objets retournés. | Même bucket, préfixe et limite. | Pas de pagination ni de parcours de sous-dossiers ; aucun nettoyage de `product-covers`, `product-covers-draft` ou `product-files`. Le bucket `avatars` était absent de l'inventaire de production. |
| Erreurs de nettoyage | Une erreur de liste/suppression fixe `avatarCleanup: "incomplete"`, mais la réponse finale reste HTTP 200 avec `success: true`. | Même comportement. | Réponse de succès trompeuse ; pas de reprise durable ni de rapport d'étapes échouées. |
| Email final | Lit `RESEND_API_KEY`; expéditeur `RESEND_FROM_EMAIL`, puis fallback `ACCOUNT_DELETION_FROM_EMAIL`. | Lit `RESEND_API_KEY` et uniquement `ACCOUNT_DELETION_FROM_EMAIL`. | Différence de configuration ; aucune valeur n'a été consultée. L'email est envoyé après suppression Auth et ne peut pas faire reprendre l'opération. |
| Erreurs d'email | En cas d'absence de secret ou d'erreur réseau, conserve `farewellEmailSent: false`; la suppression reste un succès. | Même résultat, avec l'autre nom d'expéditeur. | Comportement partiel explicite dans le champ, mais pas de mécanisme de nouvelle tentative. |
| Idempotence / reprise | Pas de journal de tâche ni d'étape persistée. | Même absence. | Un retry après suppression Auth peut échouer à authentifier le compte supprimé ; une reprise supportable exige un identifiant de tâche et un état durable. |
| CORS | `Access-Control-Allow-Origin: *`. | Même règle. | CORS n'authentifie pas l'appelant ; vérifier les origines prévues et conserver l'authentification obligatoire. |

Les deux fichiers diffèrent (tailles et empreintes différentes). La différence fonctionnelle observée est notamment le fallback d'expéditeur ajouté à la version locale ; les contrôles d'identité, l'ordre de suppression, le nettoyage limité à `avatars` et la gestion du succès partiel sont autrement équivalents dans les parties examinées.

## Conclusion et limites

- **Récupération distante : réussie.** Le code a été comparé ; aucun remplacement n'est proposé dans ce livrable.
- Le problème structurel commun est l'ordre `deleteUser` puis nettoyage, aggravé par l'absence de pagination, de transaction de reprise et de politique de conservation des médias métier.
- Le trigger observé en migration locale archive le magasin et met `owner_id` à NULL avant la suppression Auth. La fonction distante n'effectue pas de lecture après suppression ; elle ne prouve donc pas à elle seule que tous les magasins et médias ont été traités comme prévu.
- Il faut décider de la conservation/transfert des boutiques, commandes et médias, puis concevoir une tâche durable et reprenable. Une fonction de remplacement ne doit pas être déployée avant ces décisions et des essais isolés.
- Aucun changement de code, déploiement, migration, requête de données de production ou test de suppression n'a été effectué.
