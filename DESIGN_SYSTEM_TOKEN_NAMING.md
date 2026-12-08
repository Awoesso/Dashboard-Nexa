# VendorShell — mini-phase 6.3.2
## Proposition de nomenclature des tokens du Design System

> **Statut : proposition documentaire — non implémentée.**
> Ce rapport ne modifie ni les styles, ni les composants, ni les configurations. Les noms et exemples ci-dessous sont des conventions proposées, pas des tokens validés ni des valeurs à appliquer.

## 1. Résumé exécutif

### Faits vérifiés

- Tailwind CSS 4 est chargé par `@import "tailwindcss"` dans `src/index.css` et par `@tailwindcss/vite` dans `vite.config.ts`. Aucun `tailwind.config.*` n’a été trouvé lors de l’audit 6.3.1.
- `src/index.css` définit déjà des variables `--app-*` pour les palettes, les couleurs sémantiques, la typographie, l’espacement, les rayons, les ombres, les dimensions et certaines interactions. Le même fichier expose une partie des couleurs au thème Tailwind via `@theme`.
- Les consommateurs combinent ces fondations avec des classes de palette Tailwind, des valeurs arbitraires et des règles locales. Les tokens typographiques, d’espacement, de rayon et d’ombre n’ont pas été repérés comme consommés directement hors de leurs définitions.
- `src/components/ui/formControlStyles.ts` centralise des classes de contrôles, tandis que `Button.tsx` porte ses propres styles de variantes. Les styles de la boutique comprennent des choix locaux et des valeurs configurables.

### Recommandation proposée

Adopter une taxonomie simple à deux niveaux :

1. **Foundations** : valeurs de référence, nommées par rôle de palette ou position d’échelle.
2. **Semantic tokens** : alias nommés selon l’intention et l’usage produit, indépendamment de la teinte ou de la valeur sous-jacente.

Préfixer les variables CSS de marque par `--vs-`, réserver des noms Tailwind lisibles aux tokens effectivement exposés comme utilitaires, et ne pas créer de dictionnaire TypeScript parallèle sans besoin d’exécution démontré.

**Aucune migration globale n’est recommandée ici.** Une évolution de `index.css`, des règles globales ou de `@theme` pourrait modifier indirectement l’apparence de l’éditeur, de la gestion et des vitrines boutique. Elle nécessiterait l’analyse d’impact et l’autorisation distincte prévues par les consignes.

## 2. Principes proposés

- Un token possède un seul nom stable par rôle ; les alias sémantiques peuvent référencer les primitives sans recopier leur valeur.
- Les noms expriment d’abord le domaine, puis le rôle, puis éventuellement la variante ou l’état : `color.text.secondary`, `color.action.primary.background`, `motion.duration.fast`.
- Les primitives portent des noms neutres ; les sémantiques portent une intention. Une couleur bleue n’est pas intrinsèquement une action primaire.
- Les composants peuvent avoir des tokens locaux si leur comportement est réellement unique. Les tokens spécifiques ne sont pas globalisés par défaut.
- Les exemples ci-dessous illustrent des **noms**. Ils ne valident ni valeurs numériques, ni choix de contraste, ni palette finale.
- Les tokens Tailwind sont exposés sélectivement : leur exposition produit des utilitaires globaux et doit être considérée comme une décision d’API.

## 3. Séparation Foundations / Semantic Tokens

### Foundations — valeurs primitives

Les foundations définissent les matériaux élémentaires du système :

- Palettes chromatiques nommées par fonction ou famille et par niveau.
- Familles de polices, tailles, graisses et hauteurs de ligne.
- Échelles d’espacement, dimensions, rayons et ombres.
- Durées et courbes d’animation.

Elles répondent à « quelle valeur de base ? », pas à « quelle intention dans l’interface ? ». Une fondation telle que `color.blue.600` peut être utilisée dans un graphique ou référencée par un token d’action ; elle n’implique pas que toute action doive être bleue.

### Semantic tokens — intentions d’interface

Les tokens sémantiques donnent un rôle d’usage :

- `color.surface.canvas`, `color.text.secondary`, `color.border.default`.
- `color.action.primary.background`, `color.action.primary.background.hover`.
- `color.status.danger.text`, `color.status.success.surface`.
- `interaction.focus.ring`, `state.disabled.opacity`.

Ils référencent normalement les foundations, ce qui permet d’ajuster une intention sans renommer toutes les valeurs élémentaires. Une exception peut être nécessaire lorsque la valeur est dynamique, configurée par l’utilisateur ou définie par une bibliothèque externe.

### Couche de composant

Les besoins très locaux — par exemple un état particulier d’un graphique ou une apparence propre au bouton d’un composant — ne deviennent pas automatiquement des tokens sémantiques globaux. Il est acceptable de les garder en styles de composant tant qu’un usage partagé et une intention stable ne sont pas établis.

## 4. Convention de nommage recommandée

### Noms conceptuels

Utiliser une taxonomie en minuscules, avec des segments séparés par des points pour la documentation ou Figma :

- Foundations : `color.blue.600`, `font.family.platform`, `font.size.body`, `space.4`, `radius.control`, `shadow.card`, `motion.duration.fast`.
- Sémantiques : `color.surface.canvas`, `color.text.primary`, `color.action.primary.background.hover`, `color.status.error.border`, `interaction.focus.ring`.
- Composant, si justifié : `component.button.primary.height` ou `component.chart.tooltip.surface`.

Les niveaux d’échelle sont nommés de façon uniforme. Préférer les rôles (`primary`, `secondary`, `danger`) pour l’intention ; ne pas utiliser `red` comme synonyme de `danger` dans la couche sémantique. Les états suivent le rôle, en suffixe : `hover`, `active`, `focus`, `disabled`, `selected`, `invalid`.

### Variables CSS

Proposition de préfixe de marque et de kebab-case :

- Foundation : `--vs-color-blue-600`, `--vs-space-4`, `--vs-radius-control`.
- Sémantique : `--vs-color-surface-canvas`, `--vs-color-action-primary-background-hover`.
- État ou interaction : `--vs-color-text-disabled`, `--vs-interaction-focus-ring`, `--vs-state-disabled-opacity`.

Les variables CSS sont le format canonique lisible pour les styles et les alias. Le préfixe `vs` réduit les collisions avec des variables CSS génériques, des composants tiers ou des propriétés conventionnelles.

### Tailwind CSS 4

`@theme` génère des familles d’utilitaires à partir de noms de variables reconnus. Proposition :

- Garder les variables canoniques `--vs-*` comme socle CSS.
- Exposer dans `@theme` uniquement les familles et les alias jugés utiles comme utilitaires ; utiliser des noms Tailwind correspondant à l’intention, par exemple `--color-surface-canvas` ou `--color-action-primary`.
- Si une primitive doit être exposée comme utilitaire, adopter un nom explicite comme `--color-foundation-blue-600`, et non un remappage ambigu de `--color-blue-600`.
- Garder les variables CSS internes non exposées au thème si elles ne nécessitent pas de classes générées.
- Documenter chaque remappage Tailwind et son rôle afin d’éviter que `text-gray-*` change de sens par rapport à une palette standard ou à des usages non concernés.

Ces noms sont des exemples compatibles avec la convention `@theme` de Tailwind 4 ; ils ne constituent pas une proposition de patch. L’API exacte des utilitaires générés devra être vérifiée sur la version réellement installée avant toute implémentation.

### TypeScript

**Recommandation : ne pas créer de dictionnaire de valeurs TypeScript pour les tokens CSS à ce stade.** Aucun besoin de calcul ou de rendu dynamique à partir de ces tokens n’a été établi. Un objet TypeScript dupliquerait les valeurs CSS et introduirait deux sources de vérité.

Si un besoin concret apparaît, préférer :

- une union de noms de tokens ou de variantes pour typer une API de composant, sans répliquer les valeurs ;
- la lecture CSS par `getComputedStyle` lorsque la valeur calculée est nécessaire à l’exécution ;
- un mécanisme de génération uniquement si le projet adopte et maintient explicitement une source de vérité outillée.

`Button.tsx` possède déjà une union de variantes (`default`, `primary`, `secondary`, `danger`) adaptée à son API de composant. Elle n’implique pas qu’un dictionnaire de tokens doive être introduit.

## 5. Dictionnaire de nomenclature proposé

Les exemples Tailwind supposent un pont explicite entre la variable canonique `--vs-*` et la variable de thème Tailwind indiquée. Ils montrent une forme possible, pas une classe existante ni une valeur approuvée.

| Domaine | Niveau | Nom conceptuel proposé | Exemple CSS | Exemple Tailwind 4 | Description |
|---|---|---|---|---|---|
| Couleurs de palette | Foundation | `color.blue.600` | `--vs-color-blue-600` | `text-foundation-blue-600` via `--color-foundation-blue-600` | Niveau de palette brut, à exposer seulement si utile. |
| Surfaces | Sémantique | `color.surface.canvas` | `--vs-color-surface-canvas` | `bg-surface-canvas` | Fond de page ou de toile selon le rôle validé. |
| Surfaces | Sémantique | `color.surface.card` | `--vs-color-surface-card` | `bg-surface-card` | Surface de carte/panneau ; ne préjuge pas de la valeur. |
| Texte | Sémantique | `color.text.primary` | `--vs-color-text-primary` | `text-text-primary` via `--color-text-primary` | Texte principal. |
| Texte | Sémantique | `color.text.secondary` | `--vs-color-text-secondary` | `text-text-secondary` via `--color-text-secondary` | Texte secondaire ou d’accompagnement. |
| Texte | Sémantique | `color.text.disabled` | `--vs-color-text-disabled` | `text-text-disabled` via `--color-text-disabled` | Texte dans un état désactivé. |
| Bordures | Sémantique | `color.border.default` | `--vs-color-border-default` | `border-border-default` via `--color-border-default` | Bordure de base ; distinguer les bordures d’état si nécessaire. |
| Actions | Sémantique | `color.action.primary.background` | `--vs-color-action-primary-background` | `bg-action-primary-background` via `--color-action-primary-background` | Surface de l’action principale. |
| Actions | Sémantique, état | `color.action.primary.background.hover` | `--vs-color-action-primary-background-hover` | `hover:bg-action-primary-background-hover` via `--color-action-primary-background-hover` | État de survol de l’action principale. |
| États | Sémantique | `color.status.success.text` | `--vs-color-status-success-text` | `text-status-success-text` via `--color-status-success-text` | Texte d’état succès, distinct d’une couleur de palette verte. |
| États | Sémantique | `color.status.error.surface` | `--vs-color-status-error-surface` | `bg-status-error-surface` via `--color-status-error-surface` | Fond d’un retour d’erreur. |
| États | Sémantique | `color.status.warning.border` | `--vs-color-status-warning-border` | `border-status-warning-border` via `--color-status-warning-border` | Bordure d’avertissement. |
| États | Sémantique | `color.status.info.text` | `--vs-color-status-info-text` | `text-status-info-text` via `--color-status-info-text` | Texte d’information. |
| Typographie | Foundation | `font.family.platform` | `--vs-font-family-platform` | `font-sans` via `--font-sans` | Famille de police chargée pour l’interface. |
| Typographie | Foundation | `font.size.body` | `--vs-font-size-body` | `text-body` | Taille de corps à décider et documenter. |
| Typographie | Foundation | `font.weight.semibold` | `--vs-font-weight-semibold` | `font-semibold` | Graisse typographique. |
| Typographie | Foundation | `font.line-height.normal` | `--vs-line-height-normal` | `leading-normal` | Hauteur de ligne. |
| Espacement | Foundation | `space.4` | `--vs-space-4` | `p-foundation-4` via `--spacing-foundation-4` si exposé | Unité de l’échelle ; le nom ne fixe pas sa valeur. |
| Espacement | Sémantique | `space.layout.gutter` | `--vs-space-layout-gutter` | `px-layout-gutter` | Espacement d’intention pour une gouttière de layout. |
| Rayons | Foundation | `radius.2` | `--vs-radius-2` | `rounded-foundation-2` si exposé | Niveau de rayon de l’échelle. |
| Rayons | Sémantique | `radius.control` | `--vs-radius-control` | `rounded-control` | Rayon de contrôle ; n’impose pas le même rayon aux cartes. |
| Ombres | Foundation | `shadow.2` | `--vs-shadow-2` | `shadow-foundation-2` si exposé | Niveau d’élévation brut. |
| Ombres | Sémantique | `shadow.card` | `--vs-shadow-card` | `shadow-card` | Élévation de carte si ce rôle est partagé. |
| Dimensions | Sémantique | `size.control.height.medium` | `--vs-size-control-height-medium` | `h-control-medium` si exposé | Hauteur de contrôle référencée par un rôle. |
| Dimensions | Sémantique | `size.layout.content.max` | `--vs-size-layout-content-max` | `max-w-content` si exposé | Largeur maximale de contenu. |
| Focus | Sémantique | `interaction.focus.ring` | `--vs-interaction-focus-ring-color` | `ring-focus` via `--color-focus` si exposé | Couleur ou traitement de focus à distinguer de la largeur et de l’offset. |
| État désactivé | Sémantique | `state.disabled.opacity` | `--vs-state-disabled-opacity` | `opacity-disabled` via `--opacity-disabled` si exposé | Opacité d’état ; cursor et pointer-events restent des propriétés de comportement. |
| Mouvement | Foundation | `motion.duration.fast` | `--vs-motion-duration-fast` | `duration-fast` via `--duration-fast` si exposé | Durée ; définir indépendamment de la courbe. |
| Mouvement | Foundation | `motion.easing.standard` | `--vs-motion-easing-standard` | `ease-standard` via `--ease-standard` si exposé | Courbe d’interpolation. |
| Mouvement | Sémantique | `motion.transition.interactive` | `--vs-motion-transition-interactive` | `transition-interactive` seulement via une abstraction Tailwind dédiée | Raccourci optionnel à créer seulement si une combinaison stable est validée. |

### Notes de lisibilité Tailwind

- La répétition du mot dans des classes telles que `text-text-primary` est acceptable du point de vue de la régularité, mais doit être jugée en pratique. Une variante plus courte peut être décidée avant adoption ; il ne faut pas mêler plusieurs conventions.
- Pour les couleurs, préférer des utilitaires d’intention aux noms de palette dans l’interface commune. Les classes de palette primitives ne sont pas un substitut à une décision sémantique.
- Tailwind possède déjà ses échelles usuelles d’espacement, de typographie, de rayons et d’ombres. Exposer des alias redondants pour chaque valeur augmenterait la surface de l’API sans apporter forcément de bénéfice.

## 6. Correspondance avec les tokens actuels

Les correspondances ci-dessous sont des propositions conceptuelles. « Conserver » désigne la famille ou le sens, pas une décision de garder exactement le nom actuel dans l’implémentation.

| Token ou famille actuelle vérifiée | Nomenclature cible proposée | Type de changement proposé | Justification / réserve |
|---|---|---|---|
| `--app-gray-50` à `--app-gray-900` | `--vs-color-gray-50` … `--vs-color-gray-900` | Renommage de préfixe possible | Foundation de palette ; confirmer que `gray` est bien le nom de famille voulu puisque Tailwind `gray` est actuellement remappé. |
| `--app-primary-50` à `--app-primary-900` | `--vs-color-primary-50` … `--vs-color-primary-900` | Renommage de préfixe possible | Foundation ; conserver l’échelle, séparer les alias d’intention des valeurs de palette. |
| `--app-green-*`, `--app-orange-*` | `--vs-color-green-*`, `--vs-color-orange-*` | Renommage de préfixe possible | Foundations vérifiées ; le succès et l’avertissement ne devraient pas dépendre du nom de teinte dans les composants. |
| `--app-color-success`, `--app-color-success-bg`, `--app-color-success-border` | `--vs-color-status-success-text`, `...-surface`, `...-border` | Clarification sémantique | Le nom actuel distingue peu le rôle de `--app-color-success` (texte, icône ou action). La correspondance exacte de `bg` vers `surface` est à valider. |
| Familles `--app-color-warning-*`, `--app-color-danger-*`, `--app-color-info-*` | `--vs-color-status-warning-*`, `...-error-*` ou `...-danger-*`, `...-info-*` | Renommage/normalisation à valider | `danger` est employé par Button, `red` dans ses classes ; choisir un vocabulaire sémantique unique après inventaire des usages. Ne pas traiter `error` et `danger` comme synonymes sans décision. |
| `--background`, `--foreground`, `--card`, `--card-foreground`, `--border`, `--muted` | `--vs-color-surface-canvas`, `--vs-color-text-primary`, `--vs-color-surface-card`, `--vs-color-text-on-card`, `--vs-color-border-default`, `--vs-color-text-secondary` | Remplacement conceptuel à confirmer | Les noms sont génériques et sans préfixe. L’association de `muted` à `text-secondary` et de `foreground` à un rôle précis doit être validée par usages. |
| `--font-platform`, `--font-heading`, `--font-mono` | `--vs-font-family-platform`, `--vs-font-family-heading`, `--vs-font-family-mono` | Renommage possible | Familles déjà nommées ; à noter que `--font-mono` pointe actuellement sur Geist et ne garantit pas une fonte monospace. |
| `--app-font-size-xs` … `--app-font-size-3xl` | `--vs-font-size-xs` … `--vs-font-size-3xl`, ou rôles sémantiques distincts si validés | Renommage de préfixe ou évolution de taxonomie | L’échelle actuelle est une fondation ; les tailles réellement utilisées dans les pages ne suivent pas toutes cette échelle. |
| `--app-line-height-tight`, `normal`, `relaxed` | `--vs-line-height-tight`, `--vs-line-height-normal`, `--vs-line-height-relaxed` | Renommage de préfixe possible | Noms déjà compréhensibles et indépendants d’une page. |
| `--app-space-1` … `--app-space-16` | `--vs-space-1` … `--vs-space-16` | Renommage de préfixe possible | Échelle primitive ; vérifier son adéquation et ses consommateurs avant de l’exposer à Tailwind. |
| `--app-radius-sm` … `--app-radius-full` | `--vs-radius-sm` … `--vs-radius-full` | Renommage de préfixe ; compléments sémantiques possibles | La famille existe ; certains usages ont des besoins de rôle (control, card) et un contrôle utilise `rounded-[10px]`. |
| `--app-shadow-sm`, `md`, `lg` | `--vs-shadow-sm`, `md`, `lg` et, si justifié, alias `--vs-shadow-card` | Renommage de préfixe ; alias éventuels | L’échelle est définie, mais les vues utilisent des ombres Tailwind ou arbitraires sans liaison évidente. |
| `--app-content-width`, `--app-sidebar-width` | `--vs-size-layout-content-max`, `--vs-size-layout-sidebar` | Renommage sémantique possible | Les noms actuels sont relativement spécifiques au layout applicatif, mais ne sont pas spécifiques à une page. |
| `--app-control-height-sm`, `md`, `lg` | `--vs-size-control-height-small`, `medium`, `large` | Renommage de forme possible | Le rôle est déjà identifiable ; les suffixes en toutes lettres facilitent l’alignement conceptuel et Figma. |
| `--app-focus-ring-width`, `--app-focus-ring-offset`, `--app-focus-ring-color` | `--vs-interaction-focus-ring-width`, `...-offset`, `...-color` | Reclassement sémantique possible | Ce sont des règles d’interaction plutôt que des foundations générales. |
| `--app-disabled-opacity` | `--vs-state-disabled-opacity` | Reclassement sémantique possible | Le nom actuel est compréhensible ; l’axe `state` rend l’organisation plus prévisible. |
| `--app-transition-fast`, `normal`, `slow` | `--vs-motion-duration-fast`, `normal`, `slow` | Clarification du domaine | Les durées ne décrivent pas seules une transition complète. |
| `--app-easing-standard`, `emphasized` | `--vs-motion-easing-standard`, `emphasized` | Renommage de préfixe possible | Rend explicite la séparation entre durée et courbe. |
| `.app-page-title`, `.app-section-title`, `.app-body-copy`, `.app-caption` | Tokens typographiques sémantiques documentés ; classes conservées comme styles composés à évaluer | Pas nécessairement un renommage | Ce sont des styles typographiques composés, pas uniquement des tokens de valeur ; ils utilisent actuellement certaines valeurs littérales. |
| `formControlClassName`, `formTextareaClassName`, `formCodeControlClassName` | API de composant ou classes de rôle de contrôle, en aval des tokens | Pas de conversion décidée | Ces exports sont des compositions d’utilitaires avec états ; ils ne sont pas des variables de design primitives. |
| `formSurfaceClassName` / `.app-form-squircle` | Token ou classe de composant seulement si un besoin partagé est confirmé | À investiguer | `corner-shape: squircle` est une amélioration progressive conditionnelle, pas une valeur d’échelle de rayon standard. |
| `Button` variants `default`, `primary`, `secondary`, `danger` | Conserver comme variantes d’API ; séparer ultérieurement style de rôle et tokens sémantiques si validé | Hors renommage automatique | Les variantes sont une API de composant, pas des noms de tokens. `default` est potentiellement ambigu mais son contrat et ses usages doivent être évalués avant toute évolution. |
| `.skeleton`, `skeleton-loading` | Tokens de mouvement et/ou surface seulement si utile ; conserver la classe composant | Pas de renommage nécessaire présumé | Animation et apparence de chargement ont une responsabilité de composant, même si leurs valeurs peuvent référencer des tokens. |
| Variables locales `.public-home` : `--blue-*`, `--white`, `--rich-black` | Rester locales à la page jusqu’à confirmation d’un usage partagé | Exception scoped | Les valeurs recoupent certaines foundations, mais la page d’accueil a un périmètre et une intention propres. |

### Familles insuffisamment documentées

- La signification exacte de `--background`, `--foreground`, `--muted` et `--card-foreground` ne peut pas être déterminée par leur nom seul.
- Les usages de `--app-font-size-*`, `--app-space-*`, `--app-radius-*` et `--app-shadow-*` ne sont pas suffisamment établis pour décider d’un renommage ou d’une suppression.
- L’audit statique ne tranche pas si toutes les couleurs graphiques sont des données de visualisation, des couleurs d’interface ou des choix de marque.
- Les besoins de compatibilité Figma dépendent de la structure d’une future bibliothèque et de conventions d’équipe qui ne sont pas fournies.

## 7. Correspondances CSS / Tailwind 4 / TypeScript

| Couche | Rôle proposé | Règle de gouvernance |
|---|---|---|
| CSS custom properties | Référentiel de valeurs et alias ; `--vs-*` permet d’éviter les collisions et de repérer la provenance. | Une seule définition canonique d’une valeur ; les alias sémantiques référencent les primitives plutôt que de recopier leur valeur lorsque c’est possible. |
| Tailwind `@theme` | Publication d’une partie du référentiel sous forme d’utilitaires Tailwind. | Exposer uniquement les noms stables et utiles. Un token dans `@theme` crée une surface d’utilitaires globale et peut avoir des effets de cascade ou d’adoption larges. |
| Classes utilitaires locales | Composition de styles propres à une vue ou un composant. | Garder les dimensions vraiment exceptionnelles locales ; documenter leur intention si elles se répètent. Ne pas convertir chaque classe arbitraire au cours de cette phase. |
| TypeScript | Typage d’API de composants et de variantes, pas stockage des valeurs CSS. | Pas de miroir des valeurs en objet TS tant qu’aucun besoin runtime ne le justifie. |
| Figma éventuel | Arborescence conceptuelle via slash : `Color/Surface/Canvas`, `Space/4`, `Motion/Duration/Fast`. | Garder une correspondance simple entre les segments conceptuels et les variables CSS ; définir les conventions d’export seulement lors d’un choix d’outillage. |

### Attention aux remappages actuels

`index.css` remappe les noms Tailwind `--color-gray-*` vers `--app-gray-*` et ajoute des familles `primary`, `green` et `orange`. Ce comportement est une API de thème déjà consommée par des classes dans l’application. Renommer les variables sous-jacentes ou changer la signification des utilitaires `gray-*` pourrait modifier visuellement des écrans non concernés par une migration. Une éventuelle migration devra contrôler la génération CSS, les imports, les couches Tailwind, la spécificité et les routes boutique.

## 8. Règles proposées pour les exceptions

| Cas | Traitement proposé | Critère |
|---|---|---|
| Couleurs de graphiques | Garder localement ou dans une famille dédiée de visualisation si plusieurs graphiques partagent réellement la sémantique. | Les couleurs de séries et de données ne deviennent pas automatiquement `action` ou `status`. Vérifier contraste, légende et états avant partage. |
| Couleurs personnalisées de boutique | Les traiter comme données configurables dynamiques, non comme foundations de l’application. | Les choix de l’utilisateur et la prévisualisation ne doivent pas être écrasés par le thème global. Ne pas modifier le système boutique sans autorisation distincte. |
| Styles spécifiques à un composant | Garder des classes/styles de composant tant que l’usage est local. | Extraire vers un token global seulement après preuve d’un rôle stable et partagé. |
| Valeur Tailwind arbitraire | L’accepter pour un besoin mesuré ou une composition ponctuelle ; noter son motif si elle devient répétée. | Une répétition textuelle n’est pas à elle seule une preuve d’incohérence : certaines valeurs correspondent à des contraintes de layout ou de données. |
| Exception fonctionnelle | Documenter l’intention et la portée près du composant ; éviter de créer une variable globale pour un cas isolé. | Responsive extrême, visualisation, intégration tierce, couleur utilisateur ou état métier peuvent exiger une exception légitime. |
| Tokens de boutique / vitrines | Les maintenir dans leur périmètre propre jusqu’à autorisation et analyse dédiées. | Aucun renommage global, remapping `@theme`, changement HTML global ou migration de styles boutique n’est inclus dans 6.3.2. |
| Mouvement et accessibilité | Prévoir des rôles sémantiques pour durée/courbe et des règles adaptées à `prefers-reduced-motion`. | La préférence système doit pouvoir réduire ou supprimer le mouvement sans changer les tokens de marque. |

## 9. Risques et précautions — attention boutique

### Faits vérifiés

- `src/main.tsx` importe `src/index.css` à la racine de l’application.
- `index.css` contient des sélecteurs globaux pour `html`, `body`, `small`, `label`, `button` et `a`, ainsi que les définitions de `@theme`.
- La route `/editeur/:slug` mène à l’éditeur boutique. Son code comprend des composants et des styles locaux, des palettes de modèles, ainsi que des couleurs `primaryColor` et `accentColor` configurables.
- Les composants observés dans `src/components/store` n’utilisent pas `formControlStyles.ts` pour leurs champs ; ils possèdent leurs propres classes.

### Risques à traiter dans une phase future

1. **Élevé — tokens et `@theme` globaux :** un alias nouveau, un remapping ou une valeur modifiée peut changer toutes les classes correspondantes, y compris dans les surfaces boutique.
2. **Élevé — règles HTML globales :** les règles de `label`, `button` ou de typographie peuvent modifier des contrôles boutique qui ne consomment pas les composants partagés.
3. **Élevé — styles de surfaces et fonds :** remplacer des familles `gray`/`slate`, `white`, ou des valeurs arbitraires peut altérer les variantes de modèles ou leurs contrastes.
4. **Moyen — cascade Tailwind/CSS :** Tailwind 4, les styles globaux non isolés, les feuilles importées localement et les classes importantes peuvent produire des priorités inattendues.
5. **Moyen — couleurs dynamiques :** le thème utilisateur de boutique ne doit pas être remplacé par un alias statique.

**Garde-fou :** aucune proposition de ce rapport ne doit être interprétée comme autorisation de changer la boutique. Toute proposition d’implémentation ayant un impact direct ou indirect sur celle-ci doit faire l’objet d’une analyse dédiée et d’une autorisation explicite.

## 10. Comparaison des approches de nomenclature

| Approche | Lisibilité | Maintenance / Tailwind 4 | Adoption et duplication | Figma |
|---|---|---|---|---|
| **A. Préfixer les variables existantes `--app-*` et garder les palettes actuelles, sans séparation nette entre fondations et intentions** | Simple à court terme ; les valeurs et leur rôle restent mêlés. | Faible coût initial, mais des noms comme `primary` peuvent rester ambigus. Les remappages Tailwind actuels persistent. | Adoption facile, risque élevé de continuer à traiter les primitives comme sémantiques et d’ajouter des exceptions. | Possible, mais arbre moins clair si les noms ont plusieurs responsabilités. |
| **B. Deux niveaux explicites, préfixe CSS `--vs-*`, foundations neutres et alias sémantiques exposés sélectivement dans `@theme`** | Noms plus longs, mais rôles prévisibles et séparés. | Bonne compatibilité conceptuelle avec Tailwind 4 ; nécessite une gouvernance claire de ce qui est exposé. | Migration graduelle possible ; faible duplication si les alias référencent les primitives. Demande une validation de nomenclature avant adoption. | Bonne correspondance avec des groupes conceptuels imbriqués. |
| **C. Token uniquement sémantique, sans foundations nommées** | Très lisible côté interface courante. | Utilitaires sémantiques faciles à consommer, mais moins pratique pour palette, visualisation et cas neutres. | Adoption simple mais pression à créer des alias spécifiques et risque de valeurs répétées hors modèle. | Arbre focalisé sur les usages, mais moins réutilisable comme bibliothèque de fondations. |

### Recommandation

Préférer **l’approche B**, en version minimale : deux niveaux, une source CSS, quelques familles sémantiques utiles, et exposition Tailwind sélective. Elle s’appuie sur les foundations déjà présentes sans exiger une architecture de génération, une migration complète ou un nouveau package. Elle est aussi la plus facilement transposable à une bibliothèque Figma grâce aux noms conceptuels hiérarchiques.

Cette préférence demeure une **proposition à valider**. En particulier, le choix du préfixe de marque `vs`, la taxonomie `status.error` vs `status.danger`, et les noms Tailwind publics demandent une décision humaine.

## 11. Questions restant à trancher

1. Le préfixe CSS de marque doit-il être `--vs-*`, `--vendorshell-*` ou une autre forme ?
2. Le vocabulaire produit préfère-t-il `danger`, `error` ou des rôles distincts selon les usages ?
3. Les fondations Tailwind `gray-*` remappées doivent-elles conserver leur sens actuel ou être migrées vers des noms dédiés ?
4. Quelles familles de tokens doivent réellement être publiques sous forme d’utilitaires `@theme`, et lesquelles peuvent rester variables CSS internes ?
5. `--background` / `--foreground` / `--muted` sont-ils des alias à conserver pour compatibilité ou seulement des noms historiques ?
6. Quelle est la police monospace attendue, si une vraie police monospace est nécessaire ?
7. Quels composants ou états ont une référence visuelle validée permettant de choisir des rôles sémantiques sans arbitrage spéculatif ?
8. Quelle bibliothèque Figma et quelle règle de synchronisation sont envisagées ? À ce stade, aucune synchronisation automatisée n’est justifiée.
9. Le périmètre de la future 6.3.3 doit-il exclure explicitement tous les styles globaux et la boutique, ou prévoir une phase préalable d’autorisation boutique ?

## 12. Proposition de découpage de la mini-phase 6.3.3

Ce découpage est une suggestion, pas le démarrage de la phase suivante :

1. **Validation humaine de la nomenclature** : décider du préfixe, du vocabulaire des états et de la liste de tokens sémantiques retenus.
2. **Sélection d’un pilote hors boutique** : choisir un composant transversal de faible portée fonctionnelle, par exemple les contrôles de formulaire déjà partagés ou une variante de Button.
3. **Plan de compatibilité** : établir les alias nécessaires, usages impactés, états, règles de cascade et critères visuels avant toute modification.
4. **Implémentation limitée et testable**, seulement après approbation explicite, sans conversion massive de classes arbitraires.
5. **Vérification visuelle et de non-régression** sur le pilote ; toute évolution globale ou incidence sur la boutique reste suspendue à son autorisation spécifique.

## 13. Recommandation finale

Valider d’abord le modèle **Foundations + Semantic Tokens**, le vocabulaire des rôles et les règles d’exposition Tailwind. Ne pas renommer ou déplacer en bloc les variables actuelles : plusieurs sont peu consommées ou sémantiquement ambiguës, et les effets de `@theme` sont globaux. Garder les valeurs configurables et styles propres à la boutique hors de toute migration générique, sauf autorisation séparée.

La mini-phase 6.3.2 est documentaire. **La mini-phase 6.3.3 n’a pas commencé.**

## Annexe — sources consultées

- `src/index.css` — tokens CSS, `@theme`, styles globaux et skeleton.
- `vite.config.ts` — plugins React et Tailwind Vite.
- `package.json` — dépendances et scripts.
- `src/components/ui/formControlStyles.ts` et `src/components/ui/formControls.css` — classes communes de contrôle et squircle.
- `src/components/ui/Button.tsx` — variantes et états du bouton.
- `src/components/ui/Skeleton.tsx` et `src/components/ui/DropdownMenu.tsx` — composants UI.
- `src/Pages/dashboard/DashChart.tsx` — couleurs de graphiques et consommation des helpers de contrôle.
- `src/Pages/StoreEditor/StoreEditorPage.tsx` et `src/components/store/*` — palette et styles de la boutique, consultés uniquement en lecture.
- `src/main.tsx`, `src/router.tsx`, `src/components/routing/StoreResolver.tsx` — chargement global et parcours d’éditeur.
