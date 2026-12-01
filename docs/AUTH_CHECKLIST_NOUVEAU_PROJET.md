# Checklist Auth du nouveau projet Supabase

Ces valeurs sont les objectifs Auth retenus pour ce projet. Les appliquer
manuellement dans le nouveau projet Supabase; cette checklist n'applique aucun
changement à un projet distant.

| Réglage | Valeur cible | Vérification |
|---|---|---|
| URL du site | Origine canonique du frontend de production | Auth > URL Configuration; vérifier le lien de confirmation dans un email de test. |
| URLs de redirection | Ajouter uniquement les origines et chemins OAuth, récupération et confirmation réellement utilisés | Auth > URL Configuration; chaque `redirectTo` du frontend doit correspondre à une URL autorisée. |
| Confirmation email | Activée | Inscrire une adresse de test; la connexion doit échouer avant confirmation et réussir après confirmation. |
| Gabarit email de confirmation | Contenu comprenant `{{ .Token }}` (code OTP) | Dans Auth > Email Templates, vérifier que l'email contient un code et que l'inscription le valide via l'interface. |
| Durée JWT | 3600 secondes | Auth > Sessions; vérifier `expires_in` sur une session de test. |
| Rotation des refresh tokens | Activée | Rafraîchir une session; la réponse doit fournir un refresh token différent. |
| Période de réutilisation | 10 secondes | Auth > Sessions; vérifier le comportement de réutilisation pendant la courte fenêtre de reprise prévue. |
| Inscription anonyme | Désactivée | Auth > Sign In / Providers; vérifier que l'inscription anonyme retourne une erreur. |
| Longueur minimale du mot de passe | 8 caractères | Auth > Password; un mot de passe plus court doit être refusé par l'API Auth. |
| Exigences du mot de passe | Lettres minuscules, majuscules et chiffres (`lower_upper_letters_digits`) | Auth > Password; vérifier via l'API, pas seulement la validation frontend. |
| TOTP - enrôlement | Activé | Auth > Multi-Factor Authentication; enrôler un facteur de test. |
| TOTP - vérification | Activée | Compléter un challenge TOTP; vérifier une session AAL2 et le refus des tables protégées en AAL1 après enrôlement. |
| SMTP de production | Configuré sur le projet distant avec les identifiants fournis par l'équipe responsable | Auth > SMTP Settings; envoyer confirmation et récupération vers une boîte contrôlée. Ne pas mettre ces identifiants dans le dépôt. |

## Réglages à configurer séparément

`supabase/config.toml` sert au développement local et ne remplace pas la
configuration du projet distant. En particulier, configurer et vérifier dans le
dashboard ou auprès des fournisseurs :

- **Protection contre les mots de passe compromis** : activer la protection
  disponible dans les réglages Password/Security et tester le refus d'un mot
  de passe connu comme compromis avec un compte de test.
- **CAPTCHA** : choisir le fournisseur supporté (par exemple Turnstile ou
  hCaptcha), enregistrer les clés dans les paramètres Auth du projet et
  vérifier l'inscription et la récupération avec les challenges activés.
- **SMTP** : définir l'hôte, le port, l'expéditeur et les secrets dans la
  configuration Auth distante ou le gestionnaire de secrets approprié. Ne jamais
  réutiliser le SMTP du développement local ni versionner un mot de passe.
- **Fournisseurs OAuth** : activer chaque fournisseur nécessaire, fournir ses
  identifiants confidentiels dans le dashboard du projet et inscrire les URLs de
  callback Supabase auprès du fournisseur. Tester le retour vers une redirection
  autorisée.

## Configuration locale correspondante

La configuration locale du dépôt utilise `http://localhost:5173` et les origines
localhost/127.0.0.1 de développement, JWT 3600 secondes, rotation activée,
fenêtre de réutilisation de 10 secondes, inscription anonyme désactivée,
minimum de 8 caractères, exigences minuscules/majuscules/chiffres, confirmation
email et TOTP activés. Aucun bloc SMTP Resend n'est présent dans le TOML local;
les emails de test doivent rester dans le serveur de courrier local (Inbucket /
Mailpit fourni par la CLI).

Le gabarit local `supabase/templates/confirmation.html` n'est pas appliqué au
projet distant par `config.toml`; recopier et vérifier son contenu (`{{ .Token }}`)
manuellement dans le gabarit de confirmation du futur projet.

La validation locale se rejoue avec `node supabase/tests/auth_local.mjs` après
`npx supabase start`. Ce test utilise uniquement les clés affichées par le
statut Supabase local et des comptes fictifs; ne lancez pas ces tests contre une
URL distante.
