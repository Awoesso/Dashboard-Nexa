#!/usr/bin/env bash
# Envoie ce projet sur un dépôt GitHub qui contient déjà des commits.
#
# À lancer sur VOTRE machine, dans ce dossier, après avoir téléchargé les
# sources. Le script ne contient aucun secret : votre identifiant GitHub est
# demandé par Git au moment du push (ou par votre gestionnaire d'identifiants).
#
# Usage :
#   ./scripts/push-to-github.sh https://github.com/<compte>/<depot>.git
#
# Ce qu'il fait, dans l'ordre :
#   1. récupère l'historique distant ;
#   2. rejoue l'état actuel de ce projet par-dessus la branche distante,
#      au lieu de créer un historique parallèle (ce qui provoquerait
#      « unrelated histories ») ;
#   3. pousse sur une branche dédiée, puis vous indique la suite.

set -euo pipefail

REMOTE_URL="${1:-}"
BRANCH="${2:-vendorshell-ui}"

if [ -z "$REMOTE_URL" ]; then
  echo "Usage : $0 https://github.com/<compte>/<depot>.git [branche]" >&2
  exit 1
fi

# L'archive ZIP téléchargée n'embarque pas toujours `.git` : on repart d'un
# dépôt neuf dans ce cas, sans rien perdre du contenu.
if [ ! -d .git ]; then
  echo "Dossier .git absent : initialisation d'un dépôt local."
  git init -b main >/dev/null
fi

# Un auteur est obligatoire pour commiter. Si la machine n'en a pas, on en pose
# un par défaut en le signalant, pour ne pas bloquer l'envoi.
ensure_identity() {
  if [ -z "$(git config user.email || true)" ] || [ -z "$(git config user.name || true)" ]; then
    echo "Identité Git absente sur cette machine : utilisation de VendorShell <dev@vendorshell.app>."
    echo "Pour la corriger ensuite : git commit --amend --reset-author"
    git config user.name "VendorShell"
    git config user.email "dev@vendorshell.app"
  fi
}
ensure_identity

# 1. Historique distant
if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "$REMOTE_URL"
else
  git remote add origin "$REMOTE_URL"
fi

git fetch origin

# Branche de référence : la branche par défaut du dépôt distant.
BASE=""
for candidate in origin/main origin/master; do
  if git rev-parse --verify --quiet "$candidate" >/dev/null; then
    BASE="$candidate"
    break
  fi
done

if [ -z "$BASE" ]; then
  echo "Le dépôt distant est vide : envoi direct de la branche $BRANCH."
  git switch --create "$BRANCH"
  git push -u origin "$BRANCH"
  echo
  echo "Terminé : $REMOTE_URL"
  exit 0
fi

echo "Base distante : $BASE"

# Le second passage réutiliserait le même nom de branche : Git refuserait
# l'envoi (historique différent). On choisit un nom libre plutôt que d'écraser
# une branche existante, au cas où quelqu'un d'autre y aurait travaillé.
BASE_BRANCH_NAME="$BRANCH"
suffix=2
while git rev-parse --verify --quiet "refs/remotes/origin/$BRANCH" >/dev/null; do
  BRANCH="${BASE_BRANCH_NAME}-${suffix}"
  suffix=$((suffix + 1))
done
if [ "$BRANCH" != "$BASE_BRANCH_NAME" ]; then
  echo "La branche $BASE_BRANCH_NAME existe déjà à distance : envoi sur $BRANCH."
fi

# 2. Branche partant de la base distante, sans toucher au contenu du dossier.
#
# Un `git switch` classique réécrirait les fichiers du dossier et échouerait
# dès qu'un fichier existe des deux côtés (README.md, .gitignore…). Ici on
# déplace seulement la référence HEAD, puis on enregistre l'état actuel :
# le commit contient exactement ce que vous avez téléchargé.
git update-ref "refs/heads/$BRANCH" "$BASE"
git symbolic-ref HEAD "refs/heads/$BRANCH"

# Index vidé sans toucher aux fichiers, puis on enregistre le dossier tel quel.
git read-tree --empty
git add -A

if git diff --cached --quiet; then
  echo "Rien à envoyer : le contenu est déjà identique à $BASE."
  exit 0
fi

git commit -q -m "Interface : textes centralisés, modal produit et navigation rapide

Dashboard
- textes dans src/lib/locale.fr-TG.ts avec interpolation
- états vides actionnables, montants en FCFA via src/lib/display.ts

Produit
- modal : en-tête propre, fermeture confirmée intégrée, focus initial utile
- catégorie non pré-remplie, option « Couleur », libellés traduits

Navigation
- cache mémoire (boutique 30 s, finances 60 s), revalidation silencieuse
- préchargement du code au repos et au survol
- invalidation du cache à la déconnexion et après création d'un produit"

# 3. Push
echo
echo "Envoi de la branche $BRANCH…"
git push -u origin "$BRANCH"

echo
echo "Terminé. Ouvrez la comparaison GitHub pour créer la pull request :"
echo "  $REMOTE_URL/compare/$BASE...$BRANCH"
