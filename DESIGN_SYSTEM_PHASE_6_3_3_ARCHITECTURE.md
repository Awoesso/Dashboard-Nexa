# VendorShell — mini-phase 6.3.3
## Architecture cible du Design System et plan d’implémentation

> **Statut : proposition documentaire — aucune implémentation autorisée ou effectuée.**
> Ce rapport sépare les faits observés, les décisions déjà validées, les recommandations et les sujets à confirmer. Les propositions de noms ou de syntaxe sont illustratives jusqu’à validation et test dans le dépôt.

## 1. Résumé exécutif

### Décisions déjà validées

- Préfixe des variables CSS de marque : `--vs-*`.
- Architecture à deux niveaux : **Foundations** et **Semantic Tokens**.
- `error` désigne un problème ou retour négatif ; `danger` désigne une action destructive ou à risque.
- CSS est l’unique source de vérité des valeurs. Pas de dictionnaire TypeScript miroir.
- Le système de boutique est exclu du pilote et des migrations globales.

### Faits vérifiés dans le dépôt

- Le projet utilise Tailwind CSS **4.3.3** selon le `package-lock.json`; `package.json` déclare `tailwindcss` et `@tailwindcss/vite` en `^4.3.3`.
- `src/index.css` importe Tailwind, définit les tokens actuels sous `:root` et expose une partie des valeurs avec `@theme`. `vite.config.ts` installe le plugin Tailwind Vite.
- Des variables `--app-*`, des variables non préfixées, des classes utilitaires Tailwind et des valeurs arbitraires coexistent.
- Des styles globaux dans `src/index.css` s’appliquent aux routes de l’application, y compris à l’éditeur boutique.
- Plusieurs contrôles de formulaire partagent des compositions d’utilitaires via `src/components/ui/formControlStyles.ts`; Button a quatre variantes, mais ses classes sont internes au composant.
- Le composant `AuthFeedback` est un candidat circonscrit : utilisé dans les flux d’authentification, il présente déjà les variantes `error` et `success` et réunit plusieurs besoins sémantiques.
- Le dépôt expose les scripts `typecheck`, `lint`, `build` et cinq scripts de tests ciblés. Aucun fichier de test `.test.*` ou `.spec.*` n’a été trouvé par le motif de recherche utilisé ; cela ne prouve pas l’absence de toute autre stratégie de test.

### Recommandation principale

Structurer les futurs tokens comme variables CSS `--vs-*`, sans dictionnaire TS, et ne publier dans `@theme` que les tokens qui doivent réellement devenir des utilitaires. Préserver les noms existants pendant une coexistence contrôlée ; éviter tout remappage de palettes Tailwind avant inventaire de leurs consommateurs.

**Pilote proposé :** `AuthFeedback`, limité à la présentation des retours d’erreur et de succès, sans refonte des formulaires d’authentification ni du composant Button. Cette proposition reste à valider. Toute création ou consommation de variables dans le stylesheet global doit être précédée d’une analyse dédiée de son impact indirect, boutique comprise.

## 2. Décisions validées et statut des recommandations

| Sujet | Décision validée | Recommandation de ce rapport | Statut |
|---|---|---|---|
| Préfixe CSS | `--vs-*` | L’appliquer aux nouvelles variables de design system, en conservant provisoirement les anciennes variables consommées. | Noms cibles à valider avant implémentation. |
| Architecture | Foundations + Semantic Tokens | Garder deux niveaux ; documenter les exceptions locales sans créer de troisième couche obligatoire. | Aligné avec la décision validée. |
| Erreurs et danger | `error` pour les retours négatifs ; `danger` pour les actions destructives. | Avoir des rôles sémantiques distincts, y compris pour boutons, feedbacks et couleurs. | Règle validée ; correspondances exactes à inventorier. |
| Source de vérité | CSS | Définir les valeurs canoniques en custom properties. | Décision validée. |
| TypeScript | Pas de dictionnaire de tokens. | Garder seulement les types d’API de composants (par exemple les variantes Button). | Décision validée. |
| Boutique | Exclusion stricte du pilote et des migrations globales. | Exclure les parcours boutique de chaque étape générique ; exiger une approbation séparée pour tout impact indirect. | Décision validée. |
| Tailwind `@theme` | Étudier la syntaxe de la version installée. | Publier sélectivement et préserver les remappages actuels tant que leurs usages ne sont pas analysés. | Recommandation à valider. |
| Pilote | Aucun choix fourni. | Évaluer `AuthFeedback` en premier ; ne pas le modifier dans cette phase. | Proposition documentaire uniquement. |

## 3. État actuel vérifié

### Sources et configuration

| Source | Faits observés |
|---|---|
| `src/index.css` | `@import "tailwindcss"`, tokens dans `:root`, `@theme`, règles globales, typographie utilitaire, skeleton et `.input-settings`. |
| `vite.config.ts` | Plugins Vite React et `@tailwindcss/vite`; aucune configuration JS/TS Tailwind séparée repérée. |
| `package.json` / `package-lock.json` | Tailwind CSS 4.3.3 et plugin Vite 4.3.3 verrouillés. |
| `src/components/ui/formControlStyles.ts` | Classes partagées de champ, textarea, code/OTP et surface. Plusieurs états sont intégrés aux utilitaires. |
| `src/components/ui/formControls.css` | `corner-shape: squircle` sous `@supports`. |
| `src/components/ui/Button.tsx` | Variantes `default`, `primary`, `secondary`, `danger`; variantes et états définis par classes Tailwind dans le composant. |
| `src/components/ui/Skeleton.tsx` | Wrapper React sur la classe CSS globale `.skeleton`; de nombreuses pages utilisent aussi la classe directement. |
| `src/components/ui/DropdownMenu.tsx` | Composant menu local ; aucun consommateur externe n’a été détecté dans les recherches 6.3.1. |
| `src/Pages/auth/AuthFeedback.tsx` | Feedback inline `error` / `success`, `role=alert/status`, couleurs et styles locaux ; utilisé depuis `SignIn.tsx` et `SignUp.tsx`. |
| `src/Pages/home/PublicHome.css` | Palette locale et animations scoped à la page d’accueil. |
| `src/Pages/dashboard/DashChart.tsx` | Couleurs de visualisation et styles propres aux graphiques. |

### Foundations déjà définies

`src/index.css` contient des variables `--app-*` pour les palettes gris, primary, green et orange ; les couleurs sémantiques success/warning/danger/info ; des tailles et hauteurs de ligne ; une échelle d’espacement ; des rayons ; des ombres ; des largeurs et hauteurs de contrôles ; focus, opacité disabled, durées et courbes d’animation.

Ce constat ne signifie pas que chaque famille est consommée : l’audit 6.3.1 n’a pas trouvé de consommation explicite hors des définitions pour plusieurs échelles typographiques, d’espacement, de rayon et d’ombre.

### Risques structurels vérifiés

- `src/main.tsx` importe `src/index.css` à la racine.
- `index.css` a des règles sur `html`, `body`, `small`, `label`, `button` et `a`.
- Les classes `gray-*` sont redirigées dans `@theme` vers les variables `--app-gray-*` ; les familles `primary-*`, `green-*` et `orange-*` sont aussi exposées.
- Le lockfile inclut `framer-motion`, mais aucun import source correspondant n’a été trouvé dans l’audit antérieur ; le manifeste racine ne le déclare pas. Aucune dépendance d’animation ne doit être ajoutée sur cette base.

## 4. Architecture cible — Foundations

Les Foundations sont des références de valeur, pas des intentions d’interface. Elles ne doivent être introduites que si elles correspondent à un besoin réel dans le dépôt ; aucun jeu de valeurs nouveau n’est décidé ici.

| Famille | Rôle | Correspondances existantes possibles | Manques / doublons à examiner | Rester local quand… |
|---|---|---|---|---|
| Couleurs | Décrire une palette neutre ou chromatique et ses niveaux. | `--app-gray-*`, `--app-primary-*`, `--app-green-*`, `--app-orange-*`. | Des palettes Tailwind standard (`slate`, `emerald`, `red`, etc.) coexistent ; les couleurs sémantiques répétées ne sont pas toujours mappées aux mêmes noms. | Une couleur décrit une série de graphique, une image ou une donnée métier, sans rôle UI commun. |
| Famille de police | Nommer les familles effectivement chargées. | `--font-platform`, `--font-heading`, `--font-mono`; Geist est chargé dans `index.html`. | `--font-mono` pointe sur la même famille que l’interface et ne garantit pas une fonte monospace. Ne pas inventer une autre police sans besoin ou décision. | Une visualisation ou un contenu tiers impose sa propre police. |
| Taille typographique | Fournir une échelle de référence. | `--app-font-size-xs` à `3xl`; styles `.app-*` et classes Tailwind en parallèle. | Des tailles arbitraires et des usages fins existent ; usages effectifs des variables à confirmer. | Une taille répond à une contrainte locale (dense, métrique, graphique) et n’est pas récurrente. |
| Graisse | Nommer les poids typographiques utilisés. | Classes Tailwind `font-medium`, `font-semibold`, etc. | Aucun token `--app-font-weight-*` relevé ; vérifier si une échelle dédiée apporte une valeur au-delà de Tailwind. | La valeur est déjà correctement portée par l’utilitaire standard et aucune sémantique supplémentaire n’est requise. |
| Hauteur de ligne | Définir des valeurs de référence. | `--app-line-height-tight`, `normal`, `relaxed`; classes `leading-*`. | Certaines vues utilisent des valeurs numériques directes. | Valeur propre à une contrainte de mise en page ou à un label compact. |
| Espacement | Supporter une échelle stable. | `--app-space-1` à `16`; utilitaires Tailwind nombreux. | Confirmer si l’échelle applicative et celle fournie par Tailwind ont des écarts voulus avant toute publication sous `--spacing-*`. | Une dimension est intrinsèque à un contenu ou à un breakpoint. |
| Rayons | Valeurs neutres de géométrie. | `--app-radius-sm` à `full`; classes `rounded-*`; `rounded-[10px]` dans les contrôles partagés. | Les usages ne consomment pas systématiquement les variables existantes. `corner-shape: squircle` est une capacité distincte d’une simple valeur de rayon. | L’apparence est propre à un composant et ne crée pas de motif partagé. |
| Ombres | Référence d’élévation visuelle. | `--app-shadow-sm/md/lg`, classes et ombres arbitraires. | Correspondance entre niveaux CSS et ombres Tailwind non établie. | L’ombre provient d’un besoin ponctuel ou d’une visualisation. |
| Dimensions | Mesures de layout et de contrôles lorsque récurrentes. | `--app-content-width`, `--app-sidebar-width`, `--app-control-height-*`. | Les composants choisissent aussi des hauteurs directes Tailwind ; l’usage et les responsabilités sont à confirmer. | Dimensions spécifiques à un appareil de prévisualisation, une image ou une grille locale. |
| Interaction | Paramètres neutres de focus et de mouvement. | `--app-focus-ring-*`, `--app-disabled-opacity`, `--app-transition-*`, `--app-easing-*`. | États de focus et durées également définis dans les classes de composants. | Une animation est décorative et isolée ou doit être contrôlée par une bibliothèque tierce. |
| Opacité | Valeur réutilisable lorsqu’elle exprime une règle système. | `--app-disabled-opacity`. | Les `opacity-*` sont aussi appliqués localement et pas toujours à un état désactivé. | L’opacité appartient à une illustration ou à un effet ponctuel, pas à l’état disabled. |

## 5. Architecture cible — Semantic Tokens

Les noms ci-dessous sont des exemples conceptuels, à confirmer après inventaire des usages et contrôles d’accessibilité. Les suffixes `hover`, `active`, `focus`, `disabled`, `selected` et `invalid` s’ajoutent uniquement quand l’état existe réellement.

| Famille | Responsabilité | Exemples proposés | Relations aux Foundations et limites |
|---|---|---|---|
| `surface` | Surfaces de page, conteneurs et contrôles. | `color.surface.canvas`, `color.surface.card`, `color.surface.control`. | Référencer une foundation de couleur. Ne pas imposer à la boutique les surfaces de l’application. |
| `text` | Texte principal, secondaire, subtil ou désactivé. | `color.text.primary`, `color.text.secondary`, `color.text.disabled`. | Une couleur sémantique ne fixe pas taille, graisse ou hiérarchie typographique. |
| `border` | Bordures par défaut, accent ou état. | `color.border.default`, `color.border.strong`, `color.border.error`. | `error` s’applique à un état de problème ; ne pas l’utiliser comme bouton de suppression. |
| `action` | Couleurs des actions et leurs états. | `color.action.primary.background`, `color.action.secondary.border`, `color.action.danger.background`. | `danger` identifie une action destructive, y compris suppression. Une action danger peut avoir hover/disabled distincts si nécessaire. |
| `status` | Retours d’état et de validation. | `color.status.error`, `color.status.success`, `color.status.warning`, `color.status.info`. | `error` signifie erreur/échec. Si un message nécessite des valeurs différentes pour texte, surface et bordure, préciser ces rôles sans multiplier les tokens inutiles. |
| `focus` / interaction | Traitement d’accès clavier et d’interaction. | `color.focus.ring`, `size.focus.ring`, `size.focus.offset`. | Référencer couleur, largeur et offset existants ou décidés ; ne pas assimiler focus visible à hover. |
| `disabled` / état | Présentation cohérente des éléments inactifs. | `color.text.disabled`, `color.surface.disabled`, `state.disabled.opacity`. | Les propriétés fonctionnelles (`disabled`, `pointer-events`, curseur) ne sont pas des couleurs et restent explicites dans les composants. |
| Typographie sémantique | Rôles textuels réellement partagés. | `font.role.page-title`, `font.role.body`, `font.role.caption`. | Peut assembler taille, graisse et line-height, mais ne doit pas créer un token par page ni remplacer une API native Tailwind sans raison. |
| Géométrie sémantique | Rôles de dimension partagés. | `radius.control`, `radius.card`, `shadow.card`, `size.control.height.medium`. | Les alias ne se créent que si le même rôle est consommé par plusieurs composants autorisés. |
| Mouvement sémantique | Animations d’interaction communes. | `motion.duration.interactive`, `motion.easing.standard`. | Les valeurs de durée et courbe restent Foundations ; l’alias de transition complet n’est créé que si plusieurs usages identiques le justifient. |

### Distinction impérative `error` / `danger`

- Retour d’authentification, validation invalide ou opération échouée : `status.error`, `border.error`, `text.error`.
- Bouton de suppression ou action risquée : `action.danger`, `button.danger`.
- Une action destructive qui échoue peut utiliser les deux familles dans des rôles différents : bouton `danger`, message de résultat `error`.

## 6. Relation entre les deux niveaux

### Graphe de référence recommandé

```text
Foundation (valeur neutre)
        ↓
Semantic Token (rôle dans l’application)
        ↓
Style de composant / utilitaire consommateur
```

Exemple conceptuel — aucune valeur numérique n’est prescrite :

```css
:root {
  --vs-color-blue-600: <valeur à valider>;
  --vs-color-action-primary-background: var(--vs-color-blue-600);
}
```

### Règles de dépendance

1. Une Foundation ne référence jamais un Semantic Token.
2. Un Semantic Token peut référencer une Foundation, mais ne recopie pas sa valeur si un alias CSS suffit.
3. Les références forment un graphe acyclique : aucune boucle entre tokens, legacy aliases ou thèmes.
4. Les styles de composants consomment de préférence le rôle sémantique pertinent ; une valeur de palette directe est réservée aux exceptions justifiées.
5. Les valeurs dynamiques fournies par l’utilisateur, notamment les thèmes boutique, ne deviennent pas des valeurs fixes de Foundation.
6. La suppression d’un alias exige une recherche des consommateurs, puis des vérifications visuelles ; le fait qu’une variable n’apparaisse pas dans une recherche littérale n’est pas suffisant si sa valeur est produite dynamiquement.

### Bénéfices et limites

- Les Foundations peuvent évoluer sans propager leur nom partout dans l’interface.
- Les Semantic Tokens rendent l’intention compréhensible et facilitent une future correspondance Figma.
- Les alias réduisent les valeurs copiées, mais ajoutent une dépendance ; changements de Foundations et de sémantiques doivent donc être examinés séparément.
- Deux niveaux suffisent au besoin observé. Les noms de composants dans Figma ou un fichier de documentation ne justifient pas à eux seuls une troisième couche technique de variables.

## 7. Convention CSS proposée

### Forme canonique

- Préfixe officiel : `--vs-`.
- Segments kebab-case en minuscules.
- Ordre recommandé : `--vs-<domaine>-<famille>-<rôle>-<variante>-<état>`, en omettant les segments non pertinents.
- Foundations : `--vs-color-blue-600`, `--vs-space-4`, `--vs-radius-md`, `--vs-font-size-sm`.
- Sémantiques : `--vs-color-surface-canvas`, `--vs-color-text-primary`, `--vs-color-status-error`, `--vs-color-action-danger-background`.
- Typographie : `--vs-font-family-platform`, `--vs-font-weight-semibold`, `--vs-line-height-normal`.
- Interaction : `--vs-interaction-focus-ring-width`, `--vs-state-disabled-opacity`, `--vs-motion-duration-fast`.
- Les valeurs de composants, si un besoin réellement partagé existe : `--vs-component-button-height` ; ne pas créer cette famille par anticipation.

### États et variantes

- États descriptifs, suffixés : `...-hover`, `...-active`, `...-focus`, `...-disabled`, `...-selected`, `...-invalid`.
- Variantes nommées par le rôle produit (`primary`, `secondary`, `danger`), pas par la seule couleur (`blue`, `red`) dans les Semantic Tokens.
- Garder séparés `error` (état/feedback) et `danger` (action).
- Éviter les synonymes pour un même rôle. La correspondance `warning` / `caution`, `success` / `positive` ou `error` / `danger` doit rester explicite.

## 8. Tailwind CSS 4.3.3 : stratégie proposée

### Faits de version

- Le lockfile fixe `tailwindcss` à **4.3.3** et `@tailwindcss/vite` à **4.3.3**.
- Le dépôt utilise déjà `@import "tailwindcss"` et `@theme` dans `src/index.css`.
- Les exemples ci-dessous sont à valider avec la version verrouillée par un build ciblé avant adoption. Aucune configuration ni compilation n’a été exécutée dans cette mini-phase.

### Modèle recommandé

1. Les custom properties `--vs-*` restent les noms canoniques de la source CSS.
2. `@theme` sert de pont sélectif vers les namespaces attendus par Tailwind, pas de deuxième registre indépendant.
3. N’exposer dans `@theme` qu’un token utilisé en classes Tailwind ou dont la génération d’utilitaire apporte un bénéfice concret.
4. Garder les tokens non destinés à des classes globales en `:root` sans namespace de génération Tailwind.
5. Ne pas écraser les namespaces standards (`--color-gray-*`, `--spacing-*`, `--radius-*`, etc.) avant inventaire des classes générées et consommées.
6. Éviter de recopier une foundation complète dans `@theme` si les utilitaires Tailwind standards satisfont déjà le besoin et ne créent pas d’ambiguïté.

Exemple illustratif pour un alias couleur :

```css
@theme inline {
  --color-surface-canvas: var(--vs-color-surface-canvas);
}
```

La syntaxe `@theme inline` est à confirmer sur le build de Tailwind 4.3.3 avant usage. Si la compatibilité ou le comportement de résolution des variables n’est pas vérifié, garder le token CSS dans `:root` et ne pas inventer une classe utilitaire.

### Familles potentiellement publiables

| Famille conceptuelle | Namespace Tailwind à étudier | Règle |
|---|---|---|
| Couleurs sémantiques | `--color-*` | Exposer les rôles réellement consommés, comme surface, texte, action et statut. Vérifier les classes `bg-*`, `text-*`, `border-*`, `ring-*` générées. |
| Familles de polices | `--font-*` | Exposer seulement les familles effectivement chargées et utiles dans les composants. Ne pas nommer « mono » si la police n’est pas monospace. |
| Tailles typographiques | `--text-*` | Ne pas exposer une échelle parallèle sans décision d’adoption ; le projet utilise déjà des tailles arbitraires et des utilitaires standards. |
| Espacement | `--spacing-*` | Prudence élevée : cette échelle alimente de nombreuses classes de dimensions et d’espacement. Éviter de remapper le scale existant dans le pilote. |
| Rayons | `--radius-*` | Exposer un alias sémantique seulement si plusieurs composants autorisés le consomment. Ne pas confondre rayon et `corner-shape`. |
| Ombres | `--shadow-*` | Exposer les rôles stables ; éviter de modifier les ombres standards en bloc. |
| Durée / courbe | `--duration-*`, `--ease-*` | Tester l’utilitaire généré par la version verrouillée et vérifier le comportement reduced-motion séparément. |
| Dimensions spécialisées | Namespace à déterminer par utilitaire requis | Préférer des variables CSS internes jusqu’à démonstration d’un vrai besoin d’utilitaire et validation par build. |
| Focus / disabled | Couleur ou namespace pertinent selon la propriété | Ne pas supposer qu’une propriété composite (largeur, offset, opacity, transition) relève d’un seul namespace Tailwind. |

### Collisions et remappages à éviter

- Les `--color-gray-*` actuels ne désignent plus exactement la palette Tailwind par défaut : ils sont remappés aux couleurs locales. Un changement de leur définition peut affecter de nombreuses classes dans le dépôt.
- `--color-primary-*`, `--color-green-*` et `--color-orange-*` sont déjà définis. Un nouvel alias de même nom aurait une collision de contrat, même si le CSS compile.
- Une convention conceptuelle `color.blue.600` peut devenir `--vs-color-blue-600`, mais ne doit pas automatiquement être traduite en `--color-blue-600` sans décision d’écraser ou d’étendre la palette Tailwind.
- L’exposition d’un token dans `@theme` rend ses utilitaires disponibles globalement ; elle ne limite pas leur usage au composant ou à la page pilote.

## 9. Compatibilité et transition

### Types de migration

- **Locale contrôlée :** changement de consommateurs dans un composant ou une page explicitement autorisé ; pas de remapping global.
- **Transversale :** changement de composant partagé utilisé par plusieurs domaines, ou de token consommé par plusieurs secteurs.
- **Globale :** modification de Foundations, `@theme`, règles globales ou variables chargées par `main.tsx`, avec potentiel de modification de nombreuses interfaces.

La progression privilégie les migrations locales. Transversales et globales nécessitent un inventaire de consommateurs et une approbation spécifique. La boutique reste exclue, même si elle consomme indirectement des styles globaux.

### Coexistence `--app-*` / `--vs-*`

Proposition de stratégie pour une phase future, sans l’exécuter ici :

1. Recenser l’usage et les dépendances de chaque ancienne variable avant de déclarer un alias.
2. Introduire les nouvelles variables `--vs-*` avec des correspondances vérifiées sans changer les classes ni règles qui déterminent les styles existants.
3. Pour les anciennes variables consommées, choisir un alias à sens unique seulement après vérification des valeurs et du graphe : les noms legacy pointent vers le nom canonique, jamais l’inverse si cela crée une boucle ou une ambiguïté.
4. Garder les anciennes variables tant que des consommateurs existent ou que la compatibilité des composants tiers n’est pas établie.
5. Migrer un seul périmètre autorisé à la fois, puis vérifier les références résiduelles et le rendu.
6. Ne retirer un alias legacy qu’après zéro consommateur confirmé, tests et revue visuelle validés par un humain.

La durée de coexistence ne doit pas être fixée par calendrier : elle dépend du graphe de consommateurs et des phases de validation. Un alias ne doit jamais provoquer de changement silencieux de sens entre une ancienne classe et une nouvelle.

### Détection de régressions

- Référencer l’état initial (captures, route, viewport, données de démonstration, états UI).
- Comparer les diffs de capture et examiner manuellement les changements significatifs.
- Vérifier les usages de styles partagés et les routes potentiellement affectées par un changement CSS global.
- Examiner le CSS généré et les warnings du build lorsque `@theme` change.
- Prévoir une liste explicite de pages exclues et une validation indépendante de toute migration globale.
- Utiliser les recherches de tokens et classes comme outil d’inventaire, jamais comme preuve suffisante pour supprimer un alias.

## 10. Boutique : protection stricte

### Zones exclues de toute migration générique

- Éditeur de boutique, création, gestion, publication et activation.
- Vitrines et composants spécifiques aux boutiques.
- Routes, contextes, services, données et mécanismes de personnalisation.
- `primaryColor`, `accentColor` et toutes les couleurs configurées par les utilisateurs.
- Classes ou utilitaires consommés par ces parcours, même si l’implémentation du token se trouve dans `index.css`.

### Impacts indirects à contrôler

`src/index.css` est chargé à la racine et définit `@theme` ainsi que des sélecteurs pour les éléments `button`, `a`, `label`, `small`, `html` et `body`. Une évolution de ces styles ou d’un namespace Tailwind peut atteindre l’éditeur boutique ou ses formulaires sans modifier leur fichier. Des composants partagés sont également susceptibles d’avoir des consommateurs boutique non évidents.

**Garde-fou :** la boutique est exclue du pilote et du plan de migration générique. Avant toute étape future qui touche à des tokens chargés globalement, inventorier les consommateurs boutique et demander l’autorisation explicite prévue. Aucun changement de la boutique n’est inclus ou autorisé par cette proposition.

## 11. Candidats au pilote hors boutique

| Critère | Candidat A — `AuthFeedback` (recommandé) | Candidat B — panneau de connexion / `SignIn` |
|---|---|---|
| Périmètre | `src/Pages/auth/AuthFeedback.tsx`; ses usages dans `SignIn.tsx` et `SignUp.tsx` servent à valider les contextes. Pas de changement proposé aux routes, formulaires, helpers ou boutons. | Une page d’authentification avec classes, champ partagé, lien et bouton commun. |
| Complexité | Faible à moyenne. Un seul composant visuel et deux variantes sémantiques déjà existantes. | Moyenne. Hiérarchie, responsive, formulaire, focus, erreurs de champs et composants partagés. |
| Dépendances | Tailwind utilitaires, Lucide, styles globaux et feedbacks utilisés dans les pages d’auth. | `formControlStyles.ts`, `Button.tsx`, règles globales et plusieurs styles locaux. |
| Risque | Faible si la consommation est limitée au composant ; moyen si le choix mène à une modification de `index.css` ou `@theme`. | Moyen à élevé : changement des helpers ou du bouton partagé pouvant atteindre plusieurs autres vues. |
| Intérêt | Couvre surface, texte, bordure, statut `error/success`, espacement, rayon et focus du bouton de dismissal, sans toucher à la distinction `danger`. | Plus représentatif d’un parcours complet et utile pour l’accessibilité et responsive, mais plus difficile à isoler. |
| Vérification | Capturer les variantes erreur et succès, avec et sans dismissal, focus clavier et viewport étroit/large. Vérifier `role=alert/status` et `aria-live`. | Comparer état initial, erreurs de champ, submitting/disabled, focus et formats viewport ; recenser les consommateurs globaux des helpers et de Button. |

### Choix recommandé

Proposer `AuthFeedback` comme pilote initial. Il démontre la valeur des Semantic Tokens sans confondre `error` et `danger`, et limite le périmètre. Il ne couvre pas toute l’architecture Foundations ni les composants transversaux ; il constitue un premier pilote de sémantique, pas une preuve que les mappings Tailwind ou les styles globaux sont sûrs.

Le pilote doit consommer les tokens explicitement et ne pas refondre les formes ou le comportement du composant. L’emplacement futur des déclarations et l’exposition éventuelle à `@theme` doivent faire l’objet d’un plan autorisé distinct, avec évaluation spécifique du risque global.

## 12. Architecture progressive des composants UI

| Composant | État observé | Rôle cible / dépendances | Priorité et limites proposées |
|---|---|---|---|
| Button | Existe dans `src/components/ui/Button.tsx`, variants `default/primary/secondary/danger`. | API de variante claire consommant tokens d’action, géométrie, typo, interaction et disabled. `danger` reste une action destructive. | Important mais potentiellement transversal. Analyser les usages et la boutique avant toute modification. Ne pas traiter dans le premier pilote. |
| Input / textarea / code | Classes réutilisables dans `formControlStyles.ts`, pas de composant React commun établi. | Continuer à partager les règles de contrôle, avec rôles surface/text/border/focus/error/disabled. | Bon candidat ultérieur après audit de consommateurs ; formulaire boutique local exclu. |
| Select | Contrôles natifs stylés par page. | N’envisager un partage que si les mêmes besoins, interactions et accessibilité se répètent. | Ne pas abstraire automatiquement ; les exigences natives et mobile doivent être conservées. |
| Checkbox | Aucun composant transversal établi par l’inventaire 6.3.1. | À traiter seulement à la demande d’un usage récurrent ; tokens d’accent, focus, checked/disabled. | Pas de création par anticipation. |
| Badge | Motif souvent réalisé par des `span` avec classes locales. | Considérer une API si plusieurs usages de statut partagent variante, label et accessibilité. | Distinguer une étiquette descriptive d’un statut. |
| Card | Cartes de pages et panneaux présents, mais pas de primitive commune trouvée. | Conserver les structures métier ; extraire seulement les primitives visuelles réellement partagées. | Basse priorité tant que la répétition ne justifie pas une abstraction. |
| Table | Tables intégrées à des vues et données spécifiques. | Possibles helpers de style ou composants à évaluer par cas (tri, focus, responsive). | Éviter une primitive générique sans inventaire des comportements. |
| Modal | Modales propres aux pages, dont suppression marketplace et revue produit ; certaines confirmations intégrées dans Settings. | Tokens de surface, ombre, backdrop, focus ; comportement clavier et focus trap sont aussi des enjeux fonctionnels. | Ne pas unifier uniquement les classes ; évaluer accessibilité et APIs séparément. |
| Toast | Pas de système Toast dédié ou de dépendance toast repérée ; `NotificationCenter` et `AuthFeedback` ont des rôles différents. | Ne pas faire de `NotificationCenter` un Toast. Créer une primitive seulement si un besoin transitoire récurrent est confirmé. | Pas de dépendance ou composant ajouté par défaut. |
| Skeleton | Wrapper `Skeleton.tsx` et classe globale `.skeleton`, mais usages CSS directs nombreux. | Tokens d’animation/couleurs peuvent être utiles ; préserver variations de forme et tailles de placeholders. | Migration graduelle et contrôle reduced-motion avant toute standardisation. |
| DropdownMenu | Existe dans `DropdownMenu.tsx`; aucun usage externe détecté. API actuelle centrée sur labels et trigger. | Réévaluer le besoin et le contrat avant de le considérer comme primitive système. | N’étendre ni remplacer sans consommateurs et spécifications réelles. |

## 13. Qualité visuelle et expérience utilisateur

La présence de tokens n’est pas un indicateur suffisant de qualité. Chaque phase future devra comparer l’expérience réellement rendue.

### Protocole avant / après recommandé

1. Capturer la baseline avant modification avec même commit de départ, données de démonstration, viewport et état UI.
2. Définir les pages et états exacts du périmètre ; inclure desktop et mobile, ainsi que les erreurs/disabled/focus pertinents.
3. Comparer les captures par diff visuel et revue humaine ; accepter les changements de pixels attendus, expliquer les autres.
4. Vérifier hiérarchie typographique, lisibilité, contraste texte/fond et états non-colorés accessibles.
5. Parcourir au clavier ; vérifier ordre de focus, indicateur focus-visible, Escape/dismissal et sémantique ARIA.
6. Simuler `prefers-reduced-motion: reduce` sur les éléments concernés.
7. Vérifier les interactions hover, active, focus, disabled, error, danger et feedback succès selon le rôle.
8. Refaire le contrôle responsive aux dimensions représentatives du périmètre, y compris aux points de rupture utilisés.
9. Pour toute modification globale, vérifier explicitement les routes et écrans boutique en lecture/validation autorisée, sans les migrer. Toute intervention sur ces écrans reste soumise à une autorisation distincte.
10. Documenter les anomalies visuelles acceptées et faire valider par un humain avant d’étendre le changement.

### Accessibilité à intégrer

- Contraste conforme aux exigences du produit et de la cible WCAG retenue par l’équipe (niveau à confirmer).
- Focus visible, navigation clavier et états disabled compréhensibles.
- Les erreurs ne reposent pas exclusivement sur la couleur ; contenu et annonce accessibles.
- `aria-live` et rôles cohérents avec la gravité et le moment d’apparition.
- Réduction des animations non essentielles lorsque la préférence système le demande.

## 14. Plan d’implémentation futur — propositions uniquement

Chaque étape ci-dessous nécessite une demande et une validation humaines distinctes. Les fichiers sont des candidats potentiels, pas des autorisations de les éditer. La boutique est exclue du plan générique.

| Étape future | Objectif et périmètre potentiel | Prérequis / dépendances | Risques | Critères d’acceptation, tests et preuve visuelle | Porte humaine |
|---|---|---|---|---|---|
| A. Validation de l’architecture | Valider nommage `--vs-*`, familles réellement nécessaires, vocabulaire `error/danger`, politique d’exposition Tailwind. | Rapport 6.3.2 et présent document. | Ambiguïté de rôle ou token superflu. | Liste signée des tokens candidats et exclusions ; aucune modification de code. | Approbation explicite du dictionnaire avant tout changement. |
| B. Inventaire de compatibilité détaillé | Rechercher consommateurs CSS et classes pour les tokens qui seront concernés ; vérifier CSS généré, spécificité et conflits de namespace. | Étape A validée. | Sous-estimer classes Tailwind générées ou usages dynamiques. | Graphe de dépendances documenté ; aucun alias ni suppression proposés sans preuve. | Valider les fichiers précis et le périmètre autorisé. |
| C. Préparation Foundations CSS | Ajouter seulement les Foundations approuvées, sans modifier les consommateurs et sans exposer de nouveaux utilitaires globalement. Fichier potentiel : `src/index.css` ou organisation CSS qui sera validée. | A et B ; plan d’impact sur imports globaux. | Même l’édition de `index.css` concerne toute l’application ; custom properties globales sont disponibles partout. | Build/typecheck/lint requis selon fichiers ; comparer CSS généré et baseline ; déclarations inutilisées n’altèrent pas le rendu. | Porte renforcée : autorisation explicite de toucher au stylesheet global et confirmation qu’aucun impact boutique n’est planifié. |
| D. Mise en place des Semantic Tokens | Créer les alias d’intention validés (`surface`, `text`, `border`, `action`, `status`, `focus`, `disabled`) avec références unidirectionnelles aux Foundations. | C achevée et revue du graphe. | Boucle, sémantique `error/danger` mal appliquée, valeurs divergentes. | Graphe acyclique ; chaque rôle possède un usage identifié ; revue d’accessibilité avant exposition. | Validation humaine du graphe, particulièrement des couleurs d’état. |
| E. Pont Tailwind sélectif | Exposer les seuls tokens ciblés dans `@theme` avec namespaces compatibles avec Tailwind 4.3.3. Garder les variables internes hors `@theme`. | C/D ; exact comportement CSS/Tailwind validé sur la version verrouillée. | Remappage global de `gray-*`/`primary-*`, collision, cascade et classe générée non attendue. | Build ciblé, inspection du CSS généré et test de classes sentinelles ; aucun remappage large sans autorisation séparée. | Validation de chaque namespace avant publication. |
| F. Alias legacy contrôlés | Maintenir temporairement `--app-*` et les variables génériques consommées en alias compatibles ; migrer une famille approuvée à la fois. | B à E ; inventaire complet de consommateurs et ordre d’alias. | Alias cycliques ou suppression prématurée ; changements indirects. | Recherche consommateurs avant/après, aucune régression visuelle sur le scope, aucun alias retiré sans zéro usage vérifié. | Approbation par famille et stratégie de retrait. |
| G. Pilote `AuthFeedback` hors boutique | Migrer uniquement le composant vers un sous-ensemble des Semantic Tokens autorisés ; préserver markup, message, rôles ARIA et comportement. | A à E validées ; pilote confirmé. | Un changement de `index.css` / `@theme` reste global ; confusion entre `error` et `danger`. | Comparatif error/success, dismissal, clavier, reduced motion si concerné, viewports étroit/large, aucune modification de formulaire ou Button. | Autorisation précise des fichiers du pilote et revue visuelle avant merge. |
| H. Consolidation UI au cas par cas | Évaluer ensuite Input helpers ou Button, selon les bénéfices démontrés ; recenser toutes les importations. | Pilote accepté, usages et API documentés. | Composants communs augmentent le rayon d’impact ; possibles consommateurs non boutique à préserver. | Tests ciblés, diff visuel par variante/état, inventaire consommateurs à zéro omission. | Approbation séparée pour chaque composant partagé. |
| I. Migrations locales ultérieures | Migrer page ou secteur autorisé, hors boutique, selon un lot mesurable et isolé. | Foundations, alias et pilote stabilisés. | Refonte opportuniste et élargissement de scope. | Une route/zone par PR, screenshots et tests associés ; pas de changement global caché. | Nouveau prompt par secteur et validation avant le lot suivant. |
| J. Dépréciation et retrait legacy | Retirer seulement les alias/classes devenus inutilisés et explicitement abandonnés. | Migrants terminés, télémétrie de recherche et historique de tests. | Référence dynamique, classe construite, style tiers non repéré. | Recherche étendue, build, tests et revue visuelle ; retrait justifié par alias. | Autorisation explicite de chaque famille dépréciée. |
| K. Contrôle de non-régression continu | Maintenir checks de qualité, captures, accessibilité et inventaire des changements globaux. | Processus de revue établi. | Régression cumulative et captures non reproductibles. | CI et revue humaine avec critères documentés ; le build peut produire `dist/`/stats et doit être exécuté dans un cadre propre. | Validation des seuils d’acceptation et des routes couvertes. |

**Aucune de ces étapes n’est exécutée pendant la mini-phase 6.3.3.**

## 15. Stratégie de tests et critères futurs

### Contrôles déjà déclarés

| Contrôle | État observé | Utilité / précaution |
|---|---|---|
| `npm run typecheck` | Script défini dans `package.json`. | Vérification TypeScript ; ne valide pas le rendu ni la cascade CSS. |
| `npm run lint` | Script défini. | Détection statique ; pas de preuve de cohérence visuelle. |
| `npm run build` | Script défini (`tsc -b && vite build`). | Vérifie compilation et build ; Vite peut produire `dist/` et l’analyse bundle configurée, donc tenir compte des artefacts lors d’une phase future. |
| `npm run test:navbar-avatar` | Script Node existant. | Test ciblé existant, sans lien direct démontré avec les tokens. |
| `npm run test:product-image-access` | Script Node existant. | Test ciblé existant, pas test du Design System. |
| `npm run test:products-new-render` | Script Node existant. | Test de rendu métier ciblé ; ne constitue pas une suite de composants UI. |
| `npm run test:product-images` | Script Node existant. | Test métier ciblé. |
| `npm run test:realtime-strictmode` | Script Node existant. | Test du comportement Realtime, pas du CSS. |

### Capacités non établies

- Aucun test de composant UI associé à `AuthFeedback`, Button ou aux helpers de formulaire n’a été identifié par le motif `.test.*` / `.spec.*`.
- Aucune suite automatisée de comparaison visuelle n’a été confirmée.
- Aucun seuil de contraste automatisé ni outil e2e dédié n’a été vérifié.
- Les scripts existants ne garantissent pas la non-régression de l’apparence boutique.

Ces constats sont limités aux fichiers et scripts inspectés ; ne pas conclure que tout outil externe est absent.

### Vérifications à envisager après autorisation

1. `npm run typecheck` et `npm run lint` pour les changements source concernés.
2. Un build Vite lorsque les styles, la configuration ou `@theme` changent ; contrôler les artefacts produits et le CSS généré.
3. Exécuter uniquement les scripts de test pertinents ; ajouter un test du comportement introduit si le composant possède une logique non triviale.
4. Pour `AuthFeedback`, vérifier `error`, `success`, dismissal optionnel, announcements ARIA, focus clavier et responsive.
5. Comparer captures de référence dans des viewports et états identiques ; compléter par revue humaine de contraste, hiérarchie, spacing, rayons, ombres et états.
6. Vérifier reduced-motion lorsque l’animation est concernée.
7. Pour toute migration transversale/globale, faire une analyse de route et des consommateurs avant test ; boutique exclue jusqu’à autorisation spécifique.

Aucun de ces contrôles n’a été exécuté pendant cette phase documentaire ; aucun fichier de build ou rapport visuel n’a été généré.

## 16. Risques et mesures de prévention

| Criticité | Risque | Mesure proposée |
|---|---|---|
| Élevée | Modifier `@theme` ou une classe de palette remappée affecte plusieurs domaines par génération globale d’utilitaires. | Inventaire des classes et inspecter CSS généré avant toute publication ; modifier un namespace à la fois. |
| Élevée | `index.css` et ses sélecteurs globaux affectent les parcours boutique même si les fichiers boutique restent intacts. | Pas de migration globale automatique ; autorisation distincte et plan de non-régression boutique avant intervention indirecte. |
| Élevée | Un composant partagé (Button ou helper de formulaire) possède plusieurs consommateurs et une API visuelle qui varie. | Cartographier importations et variantes ; pilote local avant modification transversale. |
| Moyenne | Alias `--app-*` / `--vs-*` deviennent cycliques ou divergent. | Graphe unidirectionnel, valeurs canoniques CSS uniques, contrôle des consommateurs avant retrait. |
| Moyenne | Confondre `status.error` avec `action.danger`. | Règle de nomenclature obligatoire et tests de variante/action destructive distincts. |
| Moyenne | Trop exposer les Foundations à `@theme`, créer des classes redondantes ou collisionner avec le thème Tailwind. | Critère d’exposition par utilité réelle, namespace examinée, build ciblé de Tailwind 4.3.3. |
| Moyenne | Tokeniser toutes les valeurs arbitraires sans bénéfice visuel. | L’extraction exige un rôle partagé démontré ; préserver les exceptions locales. |
| Moyenne | Tokens définis mais jamais utilisés ou adoption partiale qui augmente la complexité. | Mesurer consommateurs par famille ; ne pas introduire de tokens sans pilote et critère de retrait/usage. |
| Faible à moyenne | Tests de rendu absents ou couverture visuelle manuelle non reproductible. | Captures de baseline, protocole viewport/état et validation humaine documentés. |
| Faible | Créer des composants UI universels prématurément. | Prioriser selon les usages ; ne pas créer Select, Checkbox, Toast, Card ou Table par défaut. |

## 17. Points à confirmer avant implémentation

Décisions de cadrage encore nécessaires, sans remise en cause des décisions officiellement validées :

1. La liste minimale des Semantic Tokens vraiment requise pour le pilote.
2. Le niveau d’exposition à Tailwind : quels alias précis ont besoin d’utilitaires.
3. L’emplacement des nouvelles variables : `:root` de `index.css` ou autre organisation CSS approuvée, en tenant compte du fait que les styles y sont globaux.
4. La méthode et le niveau de revue des captures visuelles.
5. Les viewports de référence et le standard de contraste/accessibilité retenu par le produit.
6. Les attentes concernant reduced-motion pour les animations existantes.
7. La validation humaine du pilote proposé `AuthFeedback` et des seuls fichiers autorisés.

Le préfixe `--vs-*`, les deux niveaux, la source CSS, l’absence de dictionnaire TS et la distinction `error`/`danger` ne sont pas à arbitrer à nouveau : ils sont déjà validés.

## 18. Critères de sortie de la mini-phase 6.3.3

- Architecture à deux niveaux expliquée et alignée sur les décisions validées.
- Noms d’exemples en `--vs-*`; aucun token présenté comme déjà créé.
- Distinction `error` / `danger` explicitée et appliquée dans les exemples.
- CSS conservé comme seule source de vérité ; aucun dictionnaire TS proposé.
- Syntaxe et limites Tailwind analysées à partir de la version verrouillée 4.3.3, avec les syntaxes nouvelles explicitement soumises à vérification.
- Coexistence et retrait legacy documentés comme stratégie, pas comme changement exécuté.
- Pilote hors boutique proposé et justifié ; aucune modification de pilote effectuée.
- Composants UI évalués sans abstractions automatiques.
- Tests existants distingués des tests à envisager.
- Plan futur découpé en étapes avec risques, critères et portes d’approbation.
- Aucun fichier source, configuration, migration, donnée ou composant boutique modifié.
- État Git final comparé à l’état initial.

## 19. Contrôle Git et résultat de cette mini-phase

### Initial

- Branche : `chore/rls-isolation`
- HEAD : `d6b86c6efbb748aa82c19fa4dd83a1a7526a0e18`
- `git status --short` : `?? DESIGN_SYSTEM_TOKEN_NAMING.md`, `?? MIGRATION_AUDIT.md`
- Aucun diff de fichier suivi signalé par `git status --porcelain=v1`.
- Le rapport cible `DESIGN_SYSTEM_PHASE_6_3_3_ARCHITECTURE.md` était absent avant création.

### Final

- Branche : `chore/rls-isolation`
- HEAD : `d6b86c6efbb748aa82c19fa4dd83a1a7526a0e18`
- `git status --short` : `?? DESIGN_SYSTEM_PHASE_6_3_3_ARCHITECTURE.md`, `?? DESIGN_SYSTEM_TOKEN_NAMING.md`, `?? MIGRATION_AUDIT.md`
- Comparaison avec l’état initial : les deux fichiers non suivis préexistants sont toujours présents ; le seul ajout est ce rapport demandé.
- `git diff --name-only` ne signale aucun fichier suivi modifié.
- Aucun staging, commit, push ou changement de branche n’a été effectué.
- Aucun fichier source, configuration, migration, dépendance, route, donnée ou composant boutique n’a été modifié.

## Sources principales consultées

- `DESIGN_SYSTEM_TOKEN_NAMING.md` — décisions et nomenclature proposées en 6.3.2.
- `src/index.css` — tokens, `@theme`, styles globaux et skeleton.
- `package.json`, `package-lock.json`, `vite.config.ts` — scripts, versions et intégration Tailwind.
- `src/components/ui/formControlStyles.ts`, `formControls.css`, `Button.tsx`, `Skeleton.tsx`, `DropdownMenu.tsx`.
- `src/Pages/auth/AuthFeedback.tsx`, `SignIn.tsx`, `SignUp.tsx`.
- `src/Pages/dashboard/DashChart.tsx`, `src/Pages/StoreEditor/StoreEditorPage.tsx`, `src/components/store/*`, `src/router.tsx` — consultation en lecture pour analyser les consommateurs et risques boutique.

**Fin de la mini-phase 6.3.3.** Aucune implémentation de la phase 6.3.4 ou d’une phase ultérieure n’a commencé. Toute poursuite exige une validation humaine et un prompt distinct.
