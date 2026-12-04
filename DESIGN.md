---
name: Overlap
description: Y2K DREAMSCAPE — identité visuelle officielle d'Overlap.
---

# OVERLAP — OFFICIAL ART DIRECTION
## Y2K DREAMSCAPE
Version 1.1 — Référence officielle à partir du 30/11/2026 ; amendée le 02/12/2026 (encres, ciel, tailles des cibles, mobile, barre latérale : voir les paragraphes datés du 02/12)

Ce document remplace les anciennes règles visuelles incompatibles de DESIGN.md. Il prime sur les suggestions des outils de design. Les décisions produit, les règles de confidentialité, les calculs et les invariants techniques restent définis dans PRODUCT.md, CALCULS.md, CONFORMITE.md, CLAUDE.md et SUIVI.md.

## 1. Vision

Overlap adopte une identité inspirée de la nostalgie Y2K, du Soft 3D, du Glossy Design, du Cosmic Design et du minimalisme éditorial.

**OVERLAP — Y2K DREAMSCAPE.**

Plateforme d'analyse Twitch dans un univers digital coloré, cosmique, organique et immersif. La donnée reste précise et fonctionnelle ; l'identité graphique est expressive. Overlap ne doit pas ressembler à un dashboard SaaS générique.

## 2. Piliers artistiques

1. **Y2K Nostalgia** — futurisme des années 2000 revisité, graphisme digital rétro-futuriste, compositions expérimentales, dégradés lumineux, formes organiques et univers numérique ludique et premium.
2. **Bubble 3D Typography** — lettres gonflées et arrondies, volumes généreux, reflets spéculaires, matière plastique/gel, dégradés pastel et ombres douces. Signature majeure du branding, des titres graphiques majeurs, hero sections et visuels de marque. Jamais pour les données fonctionnelles, menus, tables ou petits textes.
3. **Soft 3D** — sphères, formes organiques, objets gonflés, capsules, planètes, volumes doux et éclairage studio.
4. **Glossy Design** — plastique glossy, gel, reflets, transparences, effets liquides, dégradés lumineux et profondeur. Éviter le métal froid dominant.
5. **Cosmic Design** — planètes, orbites, étoiles, halos, sphères, objets flottants et compositions cosmiques.
6. **Editorial Minimalism** — espaces négatifs, navigation discrète, hiérarchie claire, composants simples, graphiques précis, responsive et cohérence. L'interface de travail reste aérée et lisible.

## 3. Typographie

### Brand typography
Créer une typographie expressive Bubble / 3D pour le branding, les grands titres graphiques, les hero sections et les compositions illustratives. Elle doit être volumétrique et glossy. La police ou la technique exacte reste à sélectionner pendant la phase de prototypes ; ne pas imposer une dépendance ou un fichier de police avant validation.

**Titres de pages (décision de l'utilisateur du 04/12/2026, remplace Leckerli One du 03/12)** : lettres laquées en Quantico Bold (images rendues), grande initiale et petites capitales, sans contour, à face cyan unie #75DFF5 et bords indigo #3A22A8, reflets discrets, alignées à gauche, jamais sur la Carte. Pour ces titres, cette note prime sur les « dégradés pastel ».

### Functional typography
Inter, Manrope ou Plus Jakarta Sans pour navigation, tables, graphiques, KPI, labels, textes, tooltips et formulaires. Préserver la typographie de données existante (JetBrains Mono et chiffres tabulaires) lorsqu'elle améliore la comparaison et la lecture. Ne jamais sacrifier la lisibilité à la direction artistique.

## 4. Palette officielle

### Brand colors
| Token | Nom | Valeur |
|---|---|---|
| orbit-purple | Orbit Purple | #7045FF |
| nebula-purple | Nebula Purple | #B65CFF |
| bubble-pink | Bubble Pink | #F17BD7 |
| dream-cyan | Dream Cyan | #75DFF5 |
| stardust-gold | Stardust Gold | #FFE08A |
| candy-coral | Candy Coral | #FF8DAD |

### Dark palette
| Token | Nom | Valeur |
|---|---|---|
| cosmic-black | Cosmic Black | #090914 |
| deep-space | Deep Space | #171426 |
| orbit-surface | Orbit Surface | #261C3C |
| nebula-border | Nebula Border | #393348 |

### Light palette
| Token | Nom | Valeur |
|---|---|---|
| pure-white | Pure White | #FFFFFF |
| dream-white | Dream White | #F7F5FC |
| soft-lavender | Soft Lavender | #EEEAF6 |
| lavender-gray | Lavender Gray | #E5DFF2 |

### Ink colors (ajout du 02/12/2026)
Trois des six couleurs de marque sont illisibles en texte sur fond clair (Dream Cyan 1,6:1, Stardust Gold 1,3:1, Bubble Pink 2,4:1 sur Dream White). Sur les surfaces claires, le texte, les traits et les séries de données utilisent ces quatre encres ; les pastels de marque restent pour les fonds, le décor et les surfaces sombres. Ratios calculés (formule WCAG 2.x) sur Dream White #F7F5FC.

| Token | Nom | Valeur | Ratio sur Dream White |
|---|---|---|---|
| ink-purple | Ink Purple | #5B32E8 | 6,3:1 |
| ink-cyan | Ink Cyan | #0A6F90 | 5,3:1 |
| ink-pink | Ink Pink | #A62D82 | 5,9:1 |
| ink-gold | Ink Gold | #8A6100 | 5,1:1 |

Règle : jamais un pastel de marque en texte ou en trait de donnée sur fond clair. Rôles des séries conservés d'un thème à l'autre : cyan = nombre annoncé par Twitch, violet = viewers actifs, rose = messages.

### Gradients
- **Nebula Dream:** #7045FF → #B65CFF → #F17BD7
- **Cosmic Flow:** #75DFF5 → #B65CFF
- **Candy Orbit:** #F17BD7 → #FF8DAD → #FFE08A
- **Deep Universe:** #261C3C → #7045FF → #090914

Ces couleurs remplacent l'ancienne palette violet nébuleuse/zinc comme palette de marque. Les couleurs sémantiques nécessaires aux états et aux données peuvent être conservées ou adaptées, à condition de rester distinctes et accessibles.

## 5. Mixed Background System

**Décision du 02/12/2026 : tout en sombre.** L'utilisateur a vu Audiences en Light Editorial, l'a refusée (« on garde en sombre ») puis a choisi de garder **toutes les pages en Dark Cosmic**. Light Editorial et Mixed sont **suspendus** : plus aucune page n'est prévue en thème clair, et rouvrir cette porte demande une nouvelle décision de l'utilisateur. La palette claire (§4) et la classe `.theme-light` d'`index.css` restent en place comme référence, sans page qui les utilise. Le reste de la charte (Bubble 3D, Soft 3D, Glossy, Cosmic, palette de marque, dégradés) s'applique sur fond sombre.

Intention d'origine du 30/11, **suspendue** (gardée pour mémoire) :
- **Dark Cosmic:** hero, présentation, sections immersives, visualisations majeures, marque, découverte et compositions graphiques.
- **Light Editorial:** analyses détaillées, tables, historique, profils viewers, paramètres et listes.
- **Mixed:** overview et dashboard principal qui combinent présentation, KPI et analyses.

**Ciel étoilé et barre latérale (décision du 02/12/2026).** Le ciel étoilé est présent sur toutes les pages d'Overlap, Carte comprise (elle garde le fond de son moteur). Aucune étoile sous les tableaux, matrices ni textes denses : ils vont sur des cartes opaques ou assez sombres pour garder le contraste 4,5:1. La barre latérale est toujours sombre.

## 6. Asset Library

Bibliothèque cohérente et réutilisable : Orb, Planet, Bubble, Orbit Ring, Star, Liquid Blob, Crystal Shape, Floating Capsule, Cosmic Cloud, Inflated Letter.

Tous les assets partagent une direction de lumière, une cohérence de matières, une palette, des proportions et un style de rendu. Prévoir des formats web optimisés. Éviter la multiplication d'illustrations sans utilité.

## 7. Design System

Créer ou adapter des composants réutilisables et documentés : Buttons, Cards, Stat cards, Navigation, Sidebar, Header, Tabs, Modals, Dropdowns, Tooltips, Tables, Graphiques, Badges, Notifications, Loading states, Empty states, Error states, Skeletons et Viewer components.

Principes :
- grille de 4 px ;
- espacements cohérents ;
- radius de 8 à 24 px ;
- cibles (décision du 02/12/2026) : 48 px de hauteur pour l'action principale et pour tous les contrôles sur mobile ; 36 à 40 px pour les contrôles desktop (segments, filtres, commandes de la Carte) ;
- cards de 16 à 24 px de radius ;
- bordures discrètes, ombres douces et glow maîtrisé ;
- responsive et accessible ;
- variantes Dark Cosmic et Light Editorial, avec composition Mixed quand nécessaire.

**Convention de mise en œuvre des lueurs (02/12/2026).** C'est la précision de « glow maîtrisé » : deux niveaux seulement. `--glow-action` (lueur vive) uniquement sur l'action principale « Démarrer l'écoute » ; `--glow-ambient` uniquement sur l'orbe décoratif du hero. Aucune lueur sur les chiffres, les tableaux ni les traits de données. Un bouton pressé, une sélection de navigation et un focus n'ont pas de lueur : un fond et un liseré suffisent.

Ne pas appliquer mécaniquement les anciennes dimensions du système précédent : les confirmer sur les prototypes et selon la densité de chaque écran.

## 8. Data Visualization

Les graphiques restent précis, lisibles et en 2D : axes, légendes, labels, tooltips, couleurs sémantiques, comparaisons, annotations et adaptation responsive. La direction artistique s'applique à leur présentation, jamais à la déformation des données. Préserver les notes de méthode, limites et provenance des mesures.

## 9. Motion Design

Système de mouvement cohérent : Floating, Orbit, Fade, Scale, Soft Glow, Micro Bounce, Gradient Shift et Liquid Transition.

Contraintes : animations légères, pas d'excès, respect de prefers-reduced-motion, performances maîtrisées, aucune interférence avec les interactions ou la lecture.

## 10. Responsive

Concevoir des compositions adaptées à Desktop, Tablet et Mobile. Ne pas réduire simplement le dashboard desktop : repenser la composition, les assets, les titres et les interactions selon les dimensions.

**Périmètre mobile (décision du 02/12/2026).** Corriger les défauts mobiles : pages lisibles à 320 et 390 px, plus rien de rogné ni qui se chevauche. Ne pas construire de fonctions propres au téléphone (feuilles, barres dédiées) tant que l'usage mobile n'est pas décidé. La barre d'état mobile de l'en-tête et les commandes de la Carte sous la scène sont des corrections de défauts (pastille sur 3 lignes, recouvrements), donc permises par cette règle.

## 11. Objectif

L'interface doit être expressive, Y2K, glossy, bubble, cosmic, minimaliste, moderne, lisible, responsive et cohérente. Overlap doit être reconnaissable sans dépendre uniquement de son logo.

## 12. Contraintes non négociables

Préserver les fonctionnalités, la collecte Twitch, les systèmes de données, les API, les analyses et les modèles existants. Toute modification fonctionnelle doit être identifiée et justifiée. Ne pas réécrire une fonctionnalité pour une préférence esthétique. Ne pas introduire de dépendance lourde sans justification et validation.

Les principes produit et de confidentialité restent prioritaires : ne pas inventer de métriques, ne pas dégrader la précision, ne pas stocker de pseudos ou de texte de chat qui sont exclus par les règles de confidentialité.

## 13. Mise en œuvre

Avant toute implémentation :
1. auditer l'application ;
2. identifier pages et composants ;
3. identifier les besoins en assets ;
4. identifier le refactoring UI nécessaire ;
5. formaliser les design tokens ;
6. définir les chantiers ;
7. définir les critères de validation ;
8. présenter les propositions visuelles.

La refonte est progressive, réversible et testée. Aucun changement massif de code sans validation explicite des propositions visuelles.

## 14. Definition of Done

- composants conformes à la charte ;
- typographie cohérente ;
- fonds mixtes maîtrisés ;
- assets cohérents ;
- 3D utilisée avec intention ;
- lisibilité préservée ;
- pages responsive ;
- animations maîtrisées et réduction des animations respectée ;
- fonctionnalités existantes préservées ;
- tests passants ;
- documentation à jour.

## Règles d'arbitrage

- Cette charte est la référence visuelle officielle à compter du 30/11/2026.
- En cas de conflit avec l'ancienne identité sombre monochrome « L'Observatoire », la présente charte gagne.
- Les règles de précision des données, d'accessibilité, de confidentialité et de fonctionnement produit ne sont pas annulées par cette évolution.
- Prototyper les changements visuels majeurs et obtenir l'accord de l'utilisateur avant de les généraliser.
- Les propositions visuelles C0 (Vue d'ensemble Mixed, Audiences Light Editorial, Carte Dark Cosmic) ont été validées par l'utilisateur le 02/12/2026 (`captures-c0/propositions/` ; hors dépôt pour l'instant). Aucun code n'est encore modifié : l'implémentation se fait par lots réversibles, un à la fois, avec validation entre chaque.
