# DOSSIER C0 — BASELINE VISUELLE ET PRÉPARATION DES PROTOTYPES

**Date : 30 novembre 2026**  
**Statut au 02/12/2026 : préparation statique terminée ; captures de référence en démo faites (50 PNG, relecture partielle, voir §9) ; validation visuelle, tests d'accessibilité et prototypes pas encore faits.**  
**Périmètre : lecture seule. Aucun code, donnée, configuration, branche ou déploiement modifié.**

## 1. Objectif

Établir une référence visuelle fiable avant de proposer des changements de l'interface Overlap, en respectant la direction **Y2K DREAMSCAPE v1.0** de `DESIGN.md`.

Le C0 doit aboutir à :
- des captures de l'application actuelle sur des tailles d'écran représentatives ;
- des prototypes ciblés pour Overview (Mixed), Audiences (Light Editorial) et Carte (Dark Cosmic) ;
- une liste de vérifications de non-régression fonctionnelle et responsive ;
- une validation explicite de l'utilisateur avant toute généralisation.

## 2. Sources versionnées examinées

- `DESIGN.md` — SHA `6c88d19fa63f584f26630f6db15486cc73da4451`
- `PLAN-REFONTE-V2.md` — SHA `3724670cc20a954099cfbd02140aac5eb0c4f657`
- `PRODUCT.md` — SHA `17e03348903fed49fea3b5299ebfc5835470f2ad`
- `app/CLAUDE.md` — SHA `03e4faf42dc00df208e6945204a1f22fcaf30e08`
- `app/src/App.tsx` — SHA `b62a08f768c77c87cacedfb2e9f09202deeaf39d`
- `app/src/index.css` — SHA `8d92a60ed34f949ba3a570bf5ae971dd459c505d`
- `app/src/dev/demo.ts` — SHA `a5d5901b33195438f7503a8ad2f9f2f561a6104a`
- `app/src/dev/art-lab/ArtLab.tsx` — SHA `0fc78da3c355e1be915a4d525f93a6b0e78d90f3`
- `app/src/dev/art-lab/DashboardPreview.tsx` — SHA `7ad0c110428d5a944376dd0a7496a5f65fa19ba7`
- `app/src/dev/art-lab/Soft3DScene.tsx` — SHA `f018e7ff84f49ed8c155cb7b71a9fbeb0c0007de`

Également repérés dans l'arborescence : composants Overview, Audiences et Carte. Cet audit reste une lecture du dépôt ; il ne constitue pas un test de rendu.

## 3. Constat visuel et technique

### 3.1 Direction artistique

La charte est suffisamment précise pour cadrer les prototypes :
- Bubble 3D expressive réservée au branding et aux titres majeurs, jamais aux tableaux, données ou petits textes ;
- couleurs de marque Orbit Purple, Nebula Purple, Bubble Pink, Dream Cyan, Stardust Gold et Candy Coral ;
- alternance intentionnelle Dark Cosmic / Light Editorial / Mixed selon la fonction de la page ;
- graphiques de données 2D rigoureux ;
- mouvement discret, respect de `prefers-reduced-motion` et performance maîtrisée ;
- compositions distinctes desktop, tablette et mobile.

### 3.2 État de l'application actuelle

- `App.tsx` monte toujours le shell React avec sidebar, header et pages dédiées. Les vues restent connectées au code historique via le bridge ; la Carte conserve son moteur legacy.
- `index.css` définit actuellement un socle de jetons sombre : `--background: #09090b`, texte clair, surfaces sombres, Inter et JetBrains Mono. Le commentaire du fichier indique un thème sombre uniquement et le documente comme tel. Aucun système de thèmes Light Editorial/Mixed opérationnel par page n'a été établi par cette lecture.
- Les couleurs historiques et les styles legacy restent nombreux. Il faudra éviter une substitution globale des variables qui pourrait casser les états de la Carte ou les composants hérités.
- `ArtLab` est une route de développement `?artlab`, et le commentaire confirme son exclusion du build de production.
- `DashboardPreview` est une maquette visuelle illustrative : ses chiffres et chaînes sont codés en dur, ses contrôles sont des éléments de présentation et ne doivent pas être considérés comme un écran fonctionnel branché aux données réelles.
- `Soft3DScene` utilise Three.js déjà présent, avec repli si WebGL indisponible et réduction de mouvement. Cela ne justifie pas d'ajouter une nouvelle dépendance.
- Le mode démo `?demo` est prévu pour travailler sans Supabase. `?demo=map` génère des présences fictives en mémoire uniquement pour alimenter le moteur de la Carte.

### 3.3 Modes de démonstration existants

D'après `app/CLAUDE.md` :
- `?demo` : Vue d'ensemble ;
- `?demo=audiences` : Audiences et flux ;
- `?demo=map` : Carte avec données synthétiques en mémoire ;
- `?demo=channel`, `chat`, `clip`, `game`, `rosters`, `settings` : autres pages ;
- paramètres complémentaires pour états vides, listes longues, raids, erreurs et variantes de données.

Ces scénarios doivent être utilisés pour les captures et la validation, sans connecter ni écrire dans la base de production.

## 4. Matrice des prototypes à préparer

| Écran | Thème cible | Intention visuelle | Contenu à préserver |
|---|---|---|---|
| Overview | Mixed | Bandeau/hero Dark Cosmic, titres de marque Bubble 3D, zone KPI et cartes live lisibles, transition vers analyses Light Editorial | Tous les KPI, périodes, filtres, bandeau raids, cartes chaînes, graphiques et états |
| Audiences | Light Editorial | Surface claire, hiérarchie éditoriale, tables et matrices très lisibles, accents cosmiques limités | Recoupements, matrices directionnelles, trajets, migrations, filtres et notes méthodologiques (le Net Reach exact/estimé n'est pas dans Audiences : il vit dans Rosters, corrigé le 02/12) |
| Carte | Dark Cosmic | Univers spatial immersif, contraste élevé des liens et labels, chrome discret, commandes lisibles | Moteur legacy, positions, zoom, rotation, recentrage, recherche, groupes, filtres, sélection et états live |
| Shell partagé | Dark Cosmic compact | Sidebar/header sobres, marque expressive mais non envahissante, navigation claire | Tous les onglets, états actif/inactif, menu mobile, actions et raccourcis |
| Écran mobile dense | Selon page | Recomposition réelle plutôt que réduction du desktop | Toutes les informations et actions essentielles, sans perte silencieuse |

L'ordre recommandé est Overview, Audiences, Carte, puis shell partagé et écran mobile dense.

## 5. Protocole de captures à exécuter

Captures à réaliser sur le même jeu de données démo et les mêmes états :
- Desktop : 1440 × 900 et 1280 × 800 ;
- Tablette : 768 × 1024 ;
- Mobile : 390 × 844 et 320 × 720.

Scénarios minimum :
1. `?demo` — Overview standard, bandeau raids visible ;
2. `?demo=audiences` — matrices/recoupements et flux ;
3. `?demo=map` — Carte avec données synthétiques ;
4. états vide/chargement/erreur et liste longue lorsque disponibles ;
5. navigation desktop et tiroir mobile ouvert/fermé.

Pour chaque capture, noter la taille du viewport, l'URL de démonstration, l'état présenté et la date. Ne pas utiliser de données personnelles ou de production dans les prototypes.

### Limitation rencontrée (30/11, levée pour les captures le 02/12)

La connexion au navigateur local n'était pas disponible dans cette session (« Browser access requires the originating browser context »). Aucun serveur de développement local ni URL de prévisualisation accessible n'était fourni. En conséquence :
- aucune capture réelle n'a été prise ;
- aucun rendu pixel, débordement responsive ou comportement interactif n'est certifié ;
- aucun test clavier, lecteur d'écran, contraste sur rendu ou performance n'a été exécuté.

Il serait incorrect de présenter les captures ou maquettes de code existantes comme une baseline visuelle mesurée.

## 6. Principes de conception pour les prototypes

### Overview — Mixed
- Conserver le shell fonctionnel et ses contrôles.
- Utiliser Dark Cosmic pour la zone de marque et les signaux de situation (activité/live).
- Utiliser Light Editorial pour les analyses denses et les tableaux.
- Réserver le Bubble 3D au titre de marque et à un nombre limité de grands éléments.
- Les KPI doivent garder leur libellé, leur unité, leur période et leur distinction viewers/viewers actifs.

### Audiences — Light Editorial
- Priorité à la comparaison : alignement des colonnes, chiffres tabulaires, légendes, unités et notes.
- La matrice doit rester directionnelle et ne pas être symétrisée pour des raisons esthétiques.
- Signaler clairement les résultats estimés HLL et les limites de mesure.
- Préserver les filtres, tris, seuils, états vides et navigation vers les chaînes.

### Carte — Dark Cosmic
- Ne pas réécrire ni remplacer le moteur.
- Ne pas confondre décor cosmique et information : liens, planètes, labels, sélection et filtres doivent rester lisibles.
- Les effets lumineux ne doivent pas masquer les liens ou les états.
- Préserver commandes, interactions, regroupements et comportement mobile existants.
- Prévoir une solution sobre si WebGL ou les animations sont indisponibles.

## 7. Grille de validation avant approbation

- [ ] Toutes les pages, sections, filtres, interactions et raccourcis sont présents.
- [ ] Les chiffres, unités, périodes et définitions restent identiques.
- [ ] Net Reach exact et estimé restent explicitement distincts.
- [ ] Les matrices conservent leur directionnalité.
- [ ] Les notes méthodologiques restent visibles et compréhensibles.
- [ ] Aucune donnée fictive n'est présentée comme réelle.
- [ ] Desktop, tablette et mobile sont vérifiés sur captures.
- [ ] Clavier, focus, menu mobile et réduction des animations sont testés.
- [ ] Contrastes et états d'erreur/chargement/vide sont vérifiés.
- [ ] Le build HTML standalone et le mode `file://` restent compatibles.
- [ ] Le moteur Carte, le bridge legacy et le mode démo restent intacts.

## 8. Décisions et suite

**C0 n'est pas entièrement clos.** La préparation statique, la matrice des prototypes et les captures de référence en démo (§9) sont faites. Restent : relire toutes les captures, compléter celles qui manquent (§9.3), cocher la grille du §7 (dont clavier, focus, contrastes, réduction des animations), puis présenter les prototypes Overview Mixed, Audiences Light Editorial et Carte Dark Cosmic. Aucun changement de production ne sera appliqué avant validation explicite de l'utilisateur.

## 9. Captures de référence du 02/12/2026

### 9.1 Ce qui a été fait

- **Méthode** : serveur de dev Vite dans le worktree `c0-captures` (branche issue de `main`), mode démo uniquement, sans Supabase. Chrome headless pour 1440×900 et 1280×800 ; Playwright pour 768×1024, 390×844, 320×720 et le tiroir mobile (Chrome headless élargit les petites fenêtres et rogne la capture, ce qui donnait de faux débordements).
- **Résultat** : 105 PNG (50 de haut de page + 55 dans `complements/` : pleines pages, bandeau raids, états, variantes) et un `INDEX.md` (URL, viewport, état, date, anomalies par capture) dans `captures-c0/` du worktree. Seuls `INDEX.md`, les maquettes et leurs fonds `map_*.png` sont versionnés ; les PNG de captures restent dans le worktree `c0-captures` (ignoré par git).
- **Couverture (haut de page)** : `?demo`, `?demo=audiences`, `?demo=audiences&byday=3`, `?demo=map` et `?demo&raidsbande=2` aux 5 tailles ; channel, chat, clip, game, rosters et settings à 1440×900 et 390×844 ; états de démo `settings&chaines=40`, `channel&raids=vide`, `channel&echanges=vide`, `channel&echanges=erreur`, `audiences&byday=non` à 1440 et 390 ; sidebar à 1440×900 ; tiroir mobile fermé et ouvert à 390×844.
- **Relu** : un second passage (sous-agent) a relu 99 PNG avec l'outil Read ; non relus : 5 doublons 1280 et `rang-defaut-stat`. L'orchestrateur a lui-même revu 6 captures (`demo_768x1024`, `demo_1440x900`, `map_1440x900`, `map_390x844`, `jour-par-jour-mobile_390x844`, plus la taille des fichiers). Le sous-agent a corrigé 9 lignes d'anomalies de l'INDEX et supprimé 6 captures intermédiaires prises sur la mauvaise zone.
- **Bandeau raids** : il existe (`components/overview/raid-ticker.tsx`, monté en `overview.tsx:284`), dans la Vue d'ensemble seulement, entre « Jour par jour » et « En ce moment », sous la ligne de flottaison (≈ 1070 px à 1440, ≈ 2800 px à 390). Paramètres : `raidsbande=N`, `=0` (masqué), `=anciens`. Le haut de page ne pouvait donc pas le montrer.
- **Paramètre `raids=vide|non`** : il pilote le bloc des raids de **Réglages**, pas de Par chaîne (`demo.ts:735-741`). Les deux premières captures `raids-vide` sont sans objet ; les bonnes sont `settings-raids-vide` et `settings-raids-non`.

### 9.2 Anomalies constatées (faits sur capture, sans proposition de refonte)

| Où | Constat | Vérifié par l'orchestrateur |
|---|---|---|
| `?demo`, 768×1024 | Dans l'en-tête, le fil d'Ariane chevauche la pastille « Collecteur en ligne » (« Overlap / / Période : Aujourd'… ») | Oui |
| `?demo=map`, 390×844 | La pastille de statut passe sur 3 lignes et recouvre le haut de la carte ; la carte reste lisible | Oui |
| 390×844, « Jour par jour » | Valeurs (« 55 821 52 950 48 300 ») et libellés de jours (« ven.sam dim.lun. ») se chevauchent ; « pas de données » déborde | Oui (`jour-par-jour-mobile_390x844.png`) |
| 390, Audiences | `body.scrollWidth` 404 pour 380 utiles : contenu rogné à droite (matrice « Entre chaînes », « Chaîne par chaîne », « Raids reçus ») ; élément fautif non identifié | Non |
| 390, « Recommandations de raid » | Barres réduites à un trait ; la ligne « LIVE · 612 passés… » passe sous la barre | Non |
| 320, Vue d'ensemble | Pastille de statut réduite à un point ; sélecteur Période qui dépasse le bord droit | Non |
| 320, Audiences | Pastille tronquée « En… » ; texte à côté de « 96 % » à 1-2 mots par ligne | Non |
| 768, Audiences | Même chevauchement d'en-tête que sur la Vue d'ensemble | Non |
| 1440, Par chaîne (historiques) | Étiquettes d'axe qui se touchent (« lun. 2 nov.lun. 9 nov. ») | Non |
| 1440, Carte | Couture horizontale vers y≈790, bande basse du fond plus claire | Oui (`map_1440x900.png`, visible) |
| 1440 et 390, bandeau raids | Avec 5 raids, premier raid coupé par le fondu ; avec 2 raids, petit contrôle vertical à droite (1440) et barre de défilement horizontale native (390) | Non |

**Anomalies invalidées** : `?demo=settings&chaines=40` affiche « 40 chaînes ajoutées » (nombre de nouvelles, `legacy.js:2252-2254`) et « 44 chaînes suivies » (total, `settings.tsx:279-285`) : la démo part de 4 chaînes et en ajoute 40 (`demo.ts:753-755`), donc pas un défaut. Bandeau raids « absent » et état d'erreur « invisible » : ils étaient sous la ligne de flottaison, pas absents. Artefacts de capture probables (non retenus) : barre latérale qui s'arrête à la première hauteur d'écran en pleine page, bande noire en bas de `pleine-rosters`. Les arcs de la carte des migrations n'apparaissent pas dans les pleines pages Audiences alors qu'ils sont tracés dans `byday-non-bloc` : cause probable (dessin déclenché à l'affichage), non vérifiée.

Aucun débordement horizontal mesuré sur `?demo`, `audiences`, `byday=3`, `map` et `raidsbande=2` à 768, 390 et 320 (`scrollWidth` égal au viewport ou inférieur de la largeur de la barre de défilement). Page, Carte et tiroir ouvert corrects à 390 ; 320×720 corrects sur les captures relues, KPI en une colonne.

### 9.3 Non réalisé et limites

- Les 50 premières captures montrent le haut de page seulement ; les pleines pages (10 : demo, audiences et byday=3 à 1440 et 390, channel, rosters, settings à 1440) sont dans `complements/`. Pas de pleine page de chat, clip, game ni map.
- Pas d'état vide, erreur ou liste longue global en démo, seulement les paramètres par page.
- `hover` n'a été capturé qu'à `0.4`.
- 1280, 768 et 320 seulement pour les 5 scénarios principaux ; les captures 1280 n'ont pas été relues (doublons de 1440).
- Playwright a une barre de défilement de 10 px : la largeur utile des « 390 » est 380, ce qui explique en partie les rognages signalés à 390.
- Aucun test clavier, focus, lecteur d'écran, contraste mesuré, réduction des animations ni performance. Les animations et le WebGL peuvent différer d'un vrai navigateur. Les chiffres de la démo sont fictifs : rien ici ne valide un calcul.

**Aucun code, SQL, donnée, configuration, branche ou déploiement n'a été modifié.** Seuls ce dossier et `PLAN-AUDIT-OVERLAP.md` ont été mis à jour, et `captures-c0/` a été créé dans le worktree.
