# DOSSIER C0 — BASELINE VISUELLE ET PRÉPARATION DES PROTOTYPES

**Date : 30 novembre 2026**  
**Statut : préparation statique terminée ; captures réelles et validation visuelle en attente d'un navigateur/app locale accessible.**  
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
| Audiences | Light Editorial | Surface claire, hiérarchie éditoriale, tables et matrices très lisibles, accents cosmiques limités | Recoupements, Net Reach exact/estimé, matrices directionnelles, trajets, migrations, filtres et notes méthodologiques |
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

### Limitation rencontrée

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

**C0 n'est pas entièrement clos.** La préparation statique et la matrice des prototypes sont prêtes ; les captures de référence et la vérification des rendus restent bloquées par l'absence d'accès au navigateur local / prévisualisation.

Pour terminer la partie visuelle, il faut disposer soit :
- d'un aperçu local ouvert dans le navigateur connecté à cette session ;
- soit de captures des cinq tailles prévues et des trois scénarios principaux ;
- soit d'une URL de prévisualisation accessible et autorisée.

À réception, le travail pourra se poursuivre par l'analyse des captures et la présentation des propositions visuelles. Aucun changement de production ne sera appliqué avant validation explicite.

**Aucun code, SQL, donnée, configuration, branche ou déploiement n'a été modifié dans ce dossier.**
