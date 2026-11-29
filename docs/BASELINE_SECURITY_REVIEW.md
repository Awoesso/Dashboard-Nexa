# Revue de sécurité du dump de schéma

Date : 2026-11-23  
Fichier inspecté : `supabase/baseline_prod_schema.sql`  
Méthode : inspection locale uniquement ; aucune connexion à Supabase, aucune modification du dump. Les scripts d'analyse n'ont affiché ni copié de valeur candidate.

## Résultat global

Le dump contient 2 084 lignes. Les recherches effectuées n'ont identifié **aucune valeur correspondant aux motifs de secrets vérifiés**. Cela ne constitue pas une preuve absolue qu'aucun secret ou identifiant sensible n'est présent.

**Recommandation : inspection supplémentaire nécessaire avant publication.** Conserver le dump privé et ignoré par Git jusqu'à une revue manuelle ou un scan indépendant, en particulier après toute régénération.

## Catégories recherchées

- Préfixes courants de clés Supabase, Resend et fournisseurs : clés `sb_secret_`, `sb_publishable_`, `re_`, `whsec_`, `sk_live_`, `sk_test_`, `rk_live_`, `rk_test_`.
- Valeurs ressemblant à des JWT, tokens Bearer ou chaînes aléatoires longues de type base64.
- Assignations de valeurs littérales aux noms `api_key`, `password`, `passwd`, `secret`, `token`, `authorization`, `vapid_private_key` et `service_role_key`.
- Mot de passe dans une URL d'identifiants ou instruction `CREATE/ALTER ROLE ... PASSWORD`.
- Marqueurs de clé privée PEM.
- URLs avec paramètres sensibles (`token`, `key`, `secret`, `signature`, etc.) et URLs d'Edge Functions Supabase.
- Appels `net.http_*` / `extensions.http_*`, notamment `net.http_post`, ainsi que les mots-clés `Authorization` et `Bearer`.
- Définitions de fonctions SQL et de triggers, en recherchant les motifs de secrets codés en dur ci-dessus.

## Détections

| Ligne | Type | Évaluation |
|---:|---|---|
| — | Aucun motif de clé, mot de passe, token, en-tête d'autorisation, URL signée ou clé privée détecté par les contrôles exécutés. | Aucun candidat confirmé ou suspect selon ces motifs. |
| 16 | Référence au nom de l'extension `pg_net`. | Référence d'extension seulement ; aucun appel HTTP `pg_net` détecté dans le dump. Ce n'est pas une détection de secret. |

Le dump contient des définitions SQL de fonctions et de triggers. Les scans n'ont trouvé aucun motif de valeur secrète littérale dans ces définitions. Aucun URL de fonction Edge Supabase n'a été détecté.

## Faux positifs et limites

- Les noms de variables ou de colonnes contenant `key`, `secret`, `token` ou `password` ne sont pas eux-mêmes des secrets ; les contrôles visaient les valeurs littérales et les formats connus.
- Une chaîne aléatoire longue peut être un hash, un identifiant ou une donnée de configuration sans être une clé active. Aucun candidat de ce type n'a été relevé par le contrôle effectué.
- Les formats propriétaires, secrets chiffrés, valeurs fragmentées/encodées, secrets générés dynamiquement ou formats inconnus peuvent échapper aux expressions utilisées.
- Le contrôle n'est pas un audit sémantique exhaustif du code SQL. L'absence de correspondance ne garantit donc pas l'absence de secret.

## Conclusion

Ne pas publier le dump pour l'instant. Le conserver privé et ignoré par Git ; demander une seconde revue indépendante avant tout partage. Répéter cette inspection sur toute nouvelle version du dump. Aucun secret n'a été recopié dans ce rapport et le fichier inspecté n'a pas été modifié.
