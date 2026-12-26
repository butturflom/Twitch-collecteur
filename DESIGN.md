---
name: Overlap
description: Point d'entrée artistique d'Overlap — direction Playful Intelligence (référentiel OADS dans design/oads/, référence visuelle C), en service sur toutes les pages ; Deep Space v2.0 ne décrit plus que la page d'accueil.
---

# OVERLAP — DESIGN : POINT D'ENTRÉE ARTISTIQUE
Version 3.2 — 26/12/2026 (C en service sur toutes les pages, les images de partage et les rapports ; ce que vaut encore la Partie II). Version 3.1 — 22/12/2026 (référence visuelle C, D22-9 ; son thème sombre, D22-12 ; §I.6). Version 3.0 — 18/12/2026 (OPT-T3, bascule documentaire ; décisions D17-1 à D17-14 de `SUIVI.md`).

Ce fichier est la **porte d'entrée** pour toute question d'apparence. Il dit où se trouve chaque règle ; il ne recopie pas l'OADS.

# Partie I — Point d'entrée

## I.1 Direction et statut

| Direction | Statut | Où |
|---|---|---|
| **Playful Intelligence** | direction artistique **officielle** (D17-1, D17-5, D17-11) | référentiel **OADS v1.0** : [`design/oads/`](design/oads/00-START-HERE.md), reçu le 18/12/2026, **recevable sous réserves** (D17-14) ; **référence visuelle : version C** (D22-9), [`REFERENCE-VISUELLE-C.md`](design/oads/REFERENCE-VISUELLE-C.md), §I.6 |
| **Deep Space v2.0** | **remplacée** sur toutes les pages (2.7.0 à 2.15.0), les images de partage et les rapports (2.18.0) ; ne décrit plus que la page d'accueil (`landing.tsx`), et garde quelques règles communes | Partie II de ce fichier, avec la liste de ce qui vaut encore |
| Y2K DREAMSCAPE | historique (D9-15) | `ART_DIRECTION.md`, `UI_DESIGN_SYSTEM.md`, `PLAN-REFONTE-V2.md`, `archives/` |

Recevable veut dire **validation documentaire** : aucune spécification de l'OADS n'est conforme à l'écran avant une validation effective (réserve R3). Ce que l'utilisateur a validé à l'écran, page par page, est la version C (§I.6).

## I.2 Qui fait foi, pour quoi

| Responsabilité | Autorité | Ce que l'OADS en fait |
|---|---|---|
| Décisions de l'utilisateur | `SUIVI.md` §4 (et la session en cours) | les `DEC-xxx` de l'OADS sont des **alias** ; voir `design/oads/LISEZMOI-INTEGRATION.md` |
| Produit | `PRODUCT.md` | priorités produit candidates (Community Intelligence) sans remplacer `PRODUCT.md` |
| Calculs, métriques | `CALCULS.md`, `ETUDE-STATISTIQUE.md` | l'OMR les **indexe**, sans nouvelle formule |
| Conformité, vie privée | `CONFORMITE.md`, `CLAUDE.md` (invariants) | jamais affaiblis par une orientation |
| Apparence cible (Playful) | **référence visuelle C** pour les valeurs et le rendu (`design/oads/REFERENCE-VISUELLE-C.md`), puis l'**OADS** (`design/oads/`) | référentiel artistique et fonctionnel spécialisé ; ses valeurs candidates cèdent devant celles de C |
| Apparence en service | la version C, telle qu'elle est codée dans `app/src/playful/` (valeurs claires : `app/src/themes/playful-clair.css`) ; Partie II pour la seule page d'accueil | les 64 captures d'OPT-T1 (`scripts/reference-t1.mjs`) montrent l'état d'avant la refonte : historique |
| Outils de design (`ui-ux-pro-max`…) | consultatifs | pas de design system concurrent de l'OADS |

Dans l'OADS, **statut, criticité, maturité et autorisation sont distincts** (décision de l'utilisateur du 18/12) :
- **V** (décision validée, rapprochée de `SUIVI.md` §4) : s'applique.
- **O** (orientation artistique retenue) : guide dès maintenant la conception et les prototypes, même quand ses paramètres techniques restent à éprouver. Elle ne fige aucune valeur.
- **P** (proposition) : ne s'applique pas sans décision.
- **T** (paramètre technique à éprouver) : se teste avant d'être figé. Les valeurs de l'OTR (jetons) sont candidates : 0 validée, 42 nulles au 18/12.
- **R0 à R3** : criticité de la règle, pas autorisation. Une règle protégée n'autorise pas à modifier l'application.
- **Maturité** : OADS v1.0 recevable sous réserves R1 à R3 (§I.4 ; R1 levée le 20/12) ; aucune spécification n'est conforme à l'écran avant la validation de R3.
- **Autorisation** : seul un lot autorisé (`SUIVI.md`, niveaux N0 à N3) ouvre une modification.

Les images de référence ne fixent aucun paramètre. Cette section est la seule qui définit ces statuts : les autres documents (`CLAUDE.md`, orchestrateur, hooks) y renvoient sans la recopier.

## I.3 Lire l'OADS sans tout charger

1. Toujours : ce fichier, puis [`design/oads/02-MASTER-SPECIFICATION.md`](design/oads/02-MASTER-SPECIFICATION.md) (3,5 Ko).
2. Selon la mission, un seul domaine par [`design/oads/03-MASTER-INDEX.md`](design/oads/03-MASTER-INDEX.md) : `foundations/` (identité), `ui/` (composants), `odvs/` (représentations des données), `motion/` (mouvement), `analytics/` (interprétation), `registries/` (jetons, métriques), `validation/` (preuves), `implementation/` (lots).
3. `references/` et `transfert/` seulement au besoin (archives, preuves, réconciliations historiques).
4. Ne jamais injecter tout le dossier, ni les JSON d'index en entier, dans un hook ou au démarrage.

L'état actuel (lots, PR, décisions) n'est pas dans l'OADS, qui décrit des états de référence datés : il est dans `SUIVI.md`, le Control Center et `design/oads/LISEZMOI-INTEGRATION.md`.

## I.4 Réserves (D17-14)

- **R1 — Thème** : **levée le 20/12** (`SUIVI.md` D20-2) : un thème clair et un thème sombre, **au choix de l'utilisateur** de l'application. Orientations acquises, inchangées : F03 pour les espaces analytiques, environnements sombres pour les expériences immersives. Précisé depuis : thème par défaut, le sombre (D25-10, qui remplace D21-2) ; Carte au ciel sombre et panneaux clairs en thème clair (D22-1, D24-3) ; thème clair en production depuis la 2.16.0, au choix en bas du menu (D25-10) ; exports : images en sombre par défaut avec un choix Sombre ou Clair, rapports sur papier blanc (D25-11). **Depuis D22-9 (22/12)** : l'apparence du thème clair est celle de C, plus F03 désaturé ni « Vif » ; la Carte et le thème sombre sont définis depuis (D22-12, D24-3). La levée n'autorisait aucun lot ; OPT-T4 à OPT-T9 ont été autorisés un par un et livrés depuis (`SUIVI.md` §4).
- **R2 — États** : les états datés de l'OADS sont réconciliés dans `design/oads/LISEZMOI-INTEGRATION.md` (OPT-T3).
- **R3 — Écran** : aucune conformité artistique déclarée avant validation effective (prototype OPT-T5, comparé à l'OADS et à la référence OPT-T1). La décision finale sur le rendu appartient à l'utilisateur. **Depuis D22-9** : l'écran se compare à C ; les validations de pages en « Vif » (D22-6, D22-7) ne valent pas conformité à C. **Levée page par page les 25 et 26/12**, dans les deux thèmes, sur des pages de démonstration à données fictives : les neuf pages (D25-1 à D25-9), les images de partage et les rapports (D26-2). **Reste ouverte** pour la page d'accueil, un vrai téléphone et un lecteur d'écran, jamais essayés.

## I.5 Ce que la refonte n'a pas changé

Aucun calcul, aucune donnée, aucune fonction de collecte ou d'accès à la base. Les règles de lecture gardées par D9-15 tiennent toujours : couleur propre à chaque chaîne, contraste 4,5:1, `prefers-reduced-motion`, cibles tactiles, mobile lisible (320 et 390 px). Les 14 chantiers artistiques suspendus de l'OADS (DEC-061 à 074) et les travaux suspendus par D17-9 restent suspendus.

## I.6 Référence visuelle : la version C (D22-9, 22/12/2026)

L'utilisateur a validé la **version C** de la maquette « Vue d'ensemble » sur le plan artistique et en fait la référence visuelle de Playful Intelligence **pour toute l'application**.

- **Valeurs, règles, points ouverts et liste de contrôles** : [`design/oads/REFERENCE-VISUELLE-C.md`](design/oads/REFERENCE-VISUELLE-C.md), seul fichier qui les porte. Il distingue ce qui vaut partout (§3) de ce qui est propre à la Vue d'ensemble (§4).
- **Témoin** : la page, ses captures, ses mesures et les archives A et B, dans le dossier privé du projet (`repartir-de-zero/reference-c/`). Ni la maquette ni les planches n'entrent dans le dépôt.
- **En bref** : fond et menu violets mais doux, cartes claires et opaques, violet vif gardé pour l'action, la sélection et les données, trois niveaux de relief, grands chiffres en Bricolage Grotesque, objets 3D aux matières distinctes, au plus un moment illustré par page ou par onglet, aucun texte sous 12 px, zones cliquables d'au moins 36 px, tableaux sans décor à en-tête toujours visible (D22-11).
- **Remplace** : le violet `#9254E8` (D22-1, point 2), le thème « Vif » (D22-3, D22-4) et la portée artistique des validations de pages (D22-5 à D22-7) ; détail et historique dans `SUIVI.md` §4 et §5.
- **Déclinée**, en maquette, validée sur le plan artistique : Audiences le 22/12 (D22-11 ; §4 bis du même fichier), Rosters (D23-1 ; §4 ter), Par chaîne (D23-2 ; §4 quater) et Par jeu (D23-3 ; §4 quinquies) le 23/12, Chat (D24-1 ; §4 sexies), Clip, Réglages, Trafic et Hall of Fame (D24-2 ; §4 septies) et la Carte (D24-3 ; §4 octies) le 24/12, dans les deux thèmes.
- **Thème sombre** : validé sur le plan artistique le 22/12, en maquette, sur la Vue d'ensemble et Audiences (D22-12 ; §3.14 du même fichier), puis sur Rosters (D23-1), Par chaîne (D23-2), Par jeu (D23-3), Chat (D24-1), Clip, Réglages, Trafic et Hall of Fame (D24-2) et la Carte (D24-3). Violet de nuit, mêmes formes que le clair ; la Carte garde ce ciel de nuit en thème clair.
- **Dans l'application** (D24-4) : le menu, l'en-tête et la Vue d'ensemble depuis la 2.7.0, validés à l'écran le 25/12 (D25-1) ; Audiences depuis la 2.8.0, validée à l'écran le même jour (D25-2) ; Rosters depuis la 2.9.0, validée aussi (D25-3) ; Par chaîne depuis la 2.10.0, validée aussi (D25-4) ; Par jeu depuis la 2.11.0, validée aussi (D25-5) ; Chat depuis la 2.12.0, validée aussi (D25-6) ; Clip depuis la 2.13.0, validée aussi (D25-7) ; Réglages depuis la 2.14.0, validée aussi (D25-8) ; la Carte depuis la 2.15.0, validée aussi (D25-9). Styles `pi-…` et jetons `--pi-*` dans `app/src/playful/playful.css`, Carte dans `carte.css` du même dossier, valeurs claires dans `app/src/themes/playful-clair.css`. Seul l'accueil sans données garde la Partie II.
- **Filtre des pages** : la période seulement, depuis la 2.19.0 (filtre Langue retiré, D26-4).
- **À définir** : les états de chargement et d'erreur des autres pages, le logo final (§5 du même fichier).
- **N'autorise rien de plus dans l'application** : la page d'accueil et tout nouvel écran demandent l'accord de l'utilisateur. Le thème clair est au choix de l'utilisateur depuis la 2.16.0 (D25-10) ; le « Vif » ne sert plus qu'à l'accueil sans données, et la Partie II (thème sombre Deep Space) ne décrit plus que cet accueil (les images de partage et les rapports suivent C depuis la 2.18.0, D25-11).

---

# Partie II — Deep Space v2.0 : page d'accueil, et règles communes gardées
Version 2.0 du 09/12/2026, inchangée sur le fond. Numérotation des sections conservée (les renvois `DESIGN.md §2`, `§3`, `§5`, `§8` du code et de `CALCULS.md` restent valides).

**Depuis le 26/12/2026**, les neuf pages, les images de partage et les rapports suivent la version C (Partie I, §I.6). De cette partie :

- **Restent valables partout** : une chaîne garde sa couleur (§3, « Couleur des chaînes »), chiffres tabulaires et casse de phrase (§4), un seul sélecteur de période, notes visibles, états vides et navigation sans silo (§5), arcs entre deux chaînes seulement (§6), `prefers-reduced-motion` (§7), une source, une teinte, et la fidélité des graphiques (§8), impression (§8), accessibilité, mobile, non négociables et méthode (§9 à §13).
- **Ne décrivent plus que la page d'accueil** : le fond et le verre sombre (§2), les accents et les textes (§3), la police Inter (§4). La palette `--data-*` (§8) est encore définie dans `index.css`, mais plus aucun écran ne s'en sert. Ailleurs, les valeurs sont celles de `design/oads/REFERENCE-VISUELLE-C.md`.

Cette version remplace entièrement Y2K DREAMSCAPE v1.1, abandonnée le 09/12/2026 par décision de l'utilisateur. Sont abandonnés : la palette violet-rose-cyan-or, la typographie Bubble 3D, le Soft 3D et le Glossy, l'alternance Dark Cosmic / Light Editorial / Mixed, les titres laqués en Quantico, le Hero, l'intro Bubble 3D et le logo aux deux orbes irisés. L'ancien texte reste lisible dans l'historique git ; il ne fait plus foi.

Source de la décision : « Documentation Complète — Overlap » (PDF, archivé hors dépôt).

Ce document prime sur les suggestions des outils de design (`ui-ux-pro-max` compris). Le produit, la confidentialité, les calculs et les invariants techniques restent dans `PRODUCT.md`, `CALCULS.md`, `CONFORMITE.md`, `CLAUDE.md` et `SUIVI.md`.

## 1. Identité

Overlap est un observatoire spatial des communautés Twitch. Chaque chaîne est une planète ; les audiences partagées sont des flux entre elles.

Public : passionnés de Twitch et de statistiques. Les agences restent un public possible, en sommeil.

Principe : l'immersion sert la lecture. Le spectacle ne cache jamais la donnée.

## 2. Fond et surfaces

**Fond principal : #080918.** Espace profond, nébuleuse subtile, champ d'étoiles discret. Sur les pages, le fond est statique (image ou CSS). Jamais de canvas 3D hors de la Carte.

**Surfaces (cartes, HUD, panneaux) : verre sombre.**
- fond `rgba(19, 21, 48, 0.65)` ;
- `backdrop-filter: blur(16px)` ;
- bordure `1px solid rgba(199, 210, 254, 0.12)`.

**Repli obligatoire.** Si le contraste ne tient pas (nébuleuse claire sous un tableau, par exemple) ou si le navigateur ne gère pas le flou : fond opaque à 85 % (`rgba(19, 21, 48, 0.85)`), sans flou. Le repli passe par `@supports not (backdrop-filter: blur(1px))` et par une classe de surface dense pour les tableaux et matrices.

## 3. Jetons de couleur

### Accents (verrouillés)
| Jeton | Valeur | Usage |
|---|---|---|
| accent-cyan | #75DFF5 | élément actif, pic d'activité, flux sélectionné, valeur gagnante d'un comparatif |
| accent-indigo | #3A22A8 | fonds, bords et remplissages des éléments actifs |

Les accents sont rares. Partout ailleurs, des fonds neutres désaturés.

`#3A22A8` ne porte jamais de texte (1,75:1 sur le verre). Il n'est pas non plus un indicateur graphique seul (sous 3:1) : un état actif l'associe toujours au cyan, à un texte clair ou à une bordure visible.

### Texte
Valeurs choisies le 09/12/2026. Ratios WCAG 2.x calculés sur trois fonds : le fond #080918, le verre composé sur ce fond (`rgba(19,21,48,0.65)` sur #080918 = #0F1128) et le repli opaque à 85 % (#11132C).

| Jeton | Valeur | Sur #080918 | Sur verre | Sur repli 85 % |
|---|---|---|---|---|
| text-primary | #E6E8F5 | 16,2:1 | 15,2:1 | 14,9:1 |
| text-secondary | #AEB4D6 | 9,7:1 | 9,1:1 | 8,9:1 |
| text-muted (discret) | #8189B3 | 5,8:1 | 5,5:1 | 5,3:1 |
| accent-cyan (texte) | #75DFF5 | 12,8:1 | 12,1:1 | 11,8:1 |
| accent-indigo | #3A22A8 | 1,9:1 | 1,75:1 | 1,7:1 |

Le texte discret ne descend pas plus bas que #8189B3. Ces ratios supposent le verre posé sur #080918 : sur une zone de nébuleuse plus claire, vérifier ou passer au repli opaque.

### Alertes
Sobres, jamais décoratives, toujours accompagnées d'un libellé ou d'une icône (la couleur seule ne porte pas le sens).

| Jeton | Valeur | Sur #080918 | Sur verre |
|---|---|---|---|
| alert-error | #F87171 | 7,1:1 | 6,7:1 |
| alert-warning | #FBBF24 | 11,8:1 | 11,1:1 |
| alert-success | #4ADE80 | 11,3:1 | 10,7:1 |

### Couleur des chaînes
Chaque chaîne garde sa couleur propre. C'est une donnée, pas un accent : une chaîne est toujours sa planète, et sa couleur la suit dans les légendes, les graphiques et les fiches. Ces couleurs tiennent 3:1 sur le fond comme éléments graphiques ; un nom de chaîne en texte reste en couleur de texte, avec une pastille de sa couleur.

## 4. Typographie

**Interface : Inter**, déjà embarquée dans le fichier HTML (`app/src/index.css`). Aucune police téléchargée en plus. Repli : `ui-sans-serif, system-ui, "Segoe UI", sans-serif`.

JetBrains Mono, déjà présente, reste permise pour les identifiants techniques. Elle n'est pas la police des chiffres : Inter en chiffres tabulaires suffit.

**`font-variant-numeric: tabular-nums` est obligatoire sur toutes les métriques** : KPI, tableaux, axes, infobulles, compteurs.

Libellés en casse de phrase. Pas de capitales espacées.

## 5. Composants et mise en page

**Barre supérieure (GlobalTopBar).** Une seule par page, compacte : titre à gauche, filtre global (Période) à droite. Un seul sélecteur de période par page.

**KPI.** Grille Bento, tailles hiérarchisées (le chiffre principal domine). Chaque tuile : valeur, badge de variation, sparkline.

**Onglets internes.** Trois au plus par page. Composant accessible (rôles ARIA, flèches au clavier). Chaque onglet a un lien direct.

**Hauteur.** Une page analytique ne dépasse pas deux hauteurs d'écran.

**Notes.** Une note qui change la lecture d'un chiffre reste visible, sur une ligne. Le reste va dans un « ⓘ » qui s'ouvre au clic, au toucher et au clavier. Jamais au survol seul.

**Matrices.** Heatmap : l'intensité est proportionnelle à la valeur.

**Comparatifs.** Versus Grid : la valeur gagnante est en cyan.

**États vides actifs.** Un état vide dit pourquoi et propose l'action suivante.

**Navigation sans silo.** Tout pseudo, planète ou chaîne est cliquable : vers Par chaîne, ou pour recentrer la Carte.

## 6. La Carte (accueil)

- Plein écran, fond deep space.
- Planètes des streamers agrandies, sans anneaux. La planète centrale Twitch aussi.
- Étiquettes décalées, sans chevauchement.
- Fiche au clic limitée à trois informations : nom, viewers en direct, chaîne la plus proche avec la part en commun. Plus une micro-courbe.
- Chorégraphie d'ouverture : la carte d'abord, le HUD ensuite.
- Les arcs relient toujours deux chaînes. Jamais d'arc « vers Twitch » : Twitch est un repère, pas une destination.
- Sphère de flux 3D : direction retenue, soumise à un prototype isolé avec go/no-go. Critères : poids ajouté au HTML unique, 55 images/s à 100 planètes, fonctionnement en `file://`, contraste des étiquettes.

## 7. Mouvement et lueurs

**Mouvement.**
- Odomètre (roulement des chiffres) au changement de filtre.
- Compteur en ease-out : `cubic-bezier(0.16, 1, 0.3, 1)`.
- Impulsion de 600 ms sur un badge de variation en direct.
- Sparkline interactive au survol, au clavier et au toucher.
- Bordure de surface qui s'éclaire sous le curseur.

**Lueurs.** Permises sur l'élément actif et sur les pics. Jamais un halo qui baisse la lisibilité d'une donnée.

**`prefers-reduced-motion`** coupe tout cela : les valeurs sont posées directement, sans roulement, impulsion ni éclairage animé.

## 8. Visualisation des données

Graphiques précis et lisibles : axes, légendes, étiquettes, infobulles, comparaisons. La direction artistique s'applique à leur présentation, jamais à la déformation des données. Épaisseur des flux proportionnelle à la valeur. Les notes de méthode, les limites et la provenance des mesures restent visibles (voir §5, Notes).

### Palette des données
Choisie le 09/12/2026 (« nouvelle palette pour toutes les données », lot 1 de la phase 1). Elle remplace les violets et roses de l'ancienne charte partout où ils portent une donnée. Jetons dans `app/src/index.css` (`--data-*`, repris par `--chart-1` à `--chart-5`). Ratios WCAG mesurés sur le verre composé #0F1128 et sur le repli opaque #11132C.

| Jeton | Valeur | Rôle | Sur verre | Sur repli 85 % |
|---|---|---|---|---|
| data-twitch | #6B8FEA | nombre annoncé par Twitch (pic de viewers) | 5,96:1 | 5,85:1 |
| data-chat | #2EAD8E | viewers actifs comptés dans le chat | 6,62:1 | 6,49:1 |
| data-msg | #B0B8DE | messages | 9,51:1 | 9,33:1 |
| data-1 | #C3CCEB | rampe bleu nuit, pas clair | 11,63:1 | 11,41:1 |
| data-2 (data-neutral) | #8796C8 | rampe, pas moyen ; série seule (barres, médianes, jours) | 6,39:1 | 6,27:1 |
| data-3 | #5D6CA3 | rampe, pas soutenu | 3,66:1 | 3,59:1 |
| data-seq-rgb | 135, 150, 200 | intensité (barre sous la valeur d'un tableau, case de matrice : opacité proportionnelle) | | |

Règles :
- Une source, une teinte : azur pour ce que Twitch annonce, sarcelle pour ce que le chat compte, ardoise pour les messages. Les deux sources ne sont jamais distinguées par la couleur seule : le libellé du groupe ou de la ligne les nomme.
- Une série seule ou une répartition prend la rampe bleu nuit désaturée, jamais le cyan. Le cyan reste réservé à l'actif, au pic et à la valeur gagnante (§3) ; l'indigo ne marque jamais seul.
- Les couleurs propres des chaînes (planètes, légendes, courbes par chaîne) sont une identité de donnée (D9-15) : elles ne font pas partie de cette palette et ne changent pas.
- Texte sur une case de matrice : blanc dès que l'opacité dépasse 0,32 (7,35:1 à 0,50 ; texte primaire 8,65:1 à 0,32).
- Validation (skill `dataviz`, mode sombre, fond #0F1128) : séparation daltonisme et vision normale suffisantes entre les trois sources ; l'ardoise #B0B8DE sort volontairement de la bande de chroma du validateur (neutre désaturé demandé par cette charte).

### Impression (PDF, rapport mensuel)
Depuis la 2.18.0 (D25-11), les trois rapports (roster, général, mensuel) sont sur **papier blanc**, quel que soit le thème de la page, d'après la version C (Partie I, §I.6) : polices Bricolage Grotesque et Manrope, illustrations du thème clair, une seule grande illustration par rapport. Couleurs, style et mise en pages sont dans un seul fichier, `app/src/lib/rapport-papier.mjs`, lu par l'application et par `scripts/rapport-mensuel.mjs`. Règles : aucun texte sous 9 pt (12 px) ; une barre a toujours sa valeur écrite ; un signe de couleur (hausse, baisse, chiffre fragile) a toujours son mot ou son signe ; un tableau de six lignes au plus ne se coupe pas. Les anciennes valeurs sombres sont dans l'historique de ce fichier (2.1.1 à 2.16.0).

## 9. Accessibilité

- Contraste 4,5:1 pour le texte normal ; 3:1 pour les grands textes et les éléments graphiques.
- Cibles : 48 px pour l'action principale et pour tous les contrôles sur mobile ; 36 à 40 px pour les contrôles desktop.
- Focus visible sur tout élément interactif (fond et liseré, sans lueur).
- Tout ce qui s'ouvre au survol s'ouvre aussi au clavier et au toucher.

## 10. Mobile

Pages lisibles à 320 et 390 px : rien de rogné, rien qui se chevauche. Pas de fonctions propres au téléphone (feuilles, barres dédiées) tant que l'usage mobile n'est pas décidé. Les corrections de défauts restent permises.

## 11. Non négociables

- Contraste, `prefers-reduced-motion`, cibles et mobile : §7, §9 et §10.
- Aucune dépendance d'exécution lourde. Tout tient dans le fichier HTML unique, ouvert en `file://`.
- Honnêteté : un chiffre estimé ou partiel le dit.
- Préserver les fonctionnalités, la collecte, Supabase, les API, les calculs et les modèles de données. Ne pas réécrire une fonctionnalité pour une préférence esthétique.
- Confidentialité : aucune métrique inventée, aucun pseudo ni texte de chat stocké hors des règles de `CONFORMITE.md`.

## 12. Références

- Linear : surfaces, bordures de 1 px.
- Raycast : verre, recherche instantanée.
- Vercel et Notion Settings : réglages en deux colonnes, zone de danger isolée.
- Global Optical Backbone : arcs.
- Shopify BFCM Live Globe : scène et cartouches.
- Arkham : synchronisation entre graphe et liste.
- Stripe Radar et Sankey : épaisseur proportionnelle, particules directionnelles.
- Vercel Analytics : Bento, sparklines.
- Stripe : chiffres tabulaires, odomètre.
- Cloudflare Radar : accents chirurgicaux.
- GitHub : heatmap.
- Apple Compare : Versus Grid.
- Amplitude : Net Reach, exclusif et partagé.

## 13. Méthode

- Prototyper avant tout changement visuel important. L'utilisateur choisit sur prototypes.
- Refonte par lots réversibles, un à la fois, validés entre chaque.
- Vérifier chaque lot : build, captures (méthode dans `SUIVI.md` §9), contraste des nouvelles valeurs.

## Règles d'arbitrage

- Cette charte a fait foi du 09/12/2026 au 17/12/2026 comme cible ; depuis D17-1, elle a décrit l'implémentation existante pendant la bascule par lots (OPT-T4 à OPT-T9, finie le 26/12) ; elle ne décrit plus que la page d'accueil. Elle avait remplacé Y2K DREAMSCAPE v1.1.
- Les règles de précision des données, d'accessibilité, de confidentialité et de fonctionnement produit ne sont pas annulées par cette charte.
- Un jeton verrouillé (§2, §3), là où il sert encore, ne change que par décision de l'utilisateur.
