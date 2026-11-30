# DOSSIER 0.8 — PRIORISATION ET PLAN DE MISE EN ŒUVRE

**Date : 30 novembre 2026**  
**Sources :** dossiers 0.3 à 0.7, `CALCULS.md`, `schema.sql`, `CLAUDE.md`, `app/CLAUDE.md`, `PRODUCT.md`, `DESIGN.md`, `PLAN-REFONTE-V2.md`, `SUIVI.md`.  
**Statut :** plan de préparation et d'arbitrage. Ce document ne constitue pas une autorisation d'implémenter les chantiers.

---

## 1. Décision directrice

Overlap doit évoluer par lots indépendants et réversibles, sans reconstruction globale.

**Ordre recommandé :**
1. Lever les incertitudes sur la collecte, la rétention et les calculs en production.
2. Transformer les règles métier existantes en tests de non-régression et vérifier la parité des exports.
3. Établir une référence visuelle fiable puis présenter les prototypes Y2K DREAMSCAPE.
4. Moderniser progressivement l'interface, sans découpler ou remplacer le moteur legacy en bloc.
5. Traiter la Carte comme un chantier dédié, après baseline et prototype validé.
6. Renforcer la distribution et l'observabilité à partir des besoins démontrés.

La priorité est la confiance dans les données et les décisions que le produit permet de prendre. La refonte visuelle reste importante, mais ne doit pas masquer une incertitude sur les chiffres ni introduire de régression.

## 2. Invariants non négociables

Tout chantier doit préserver, sauf décision explicite contraire :

- toutes les pages, fonctionnalités, filtres, interactions, états, raccourcis et capacités existants ;
- les définitions et dénominateurs des métriques documentées dans `CALCULS.md` ;
- la distinction viewers Twitch / viewers actifs, Net Reach exact / estimé HLL, matrice directionnelle, switches exacts / historiques, et limites des analyses de raids ;
- les empreintes pseudonymisées et l'absence de stockage du texte des messages et des pseudos ;
- les tables, API, RPC, flux de collecte, rétention et données existantes ;
- la Carte et son moteur legacy, sans remplacement implicite ;
- le pont `legacy.js` ↔ `bridge.ts` ↔ React tant qu'une migration n'est pas explicitement décidée ;
- le build HTML autonome Vite et le script `scripts/publier.mjs` ;
- le fonctionnement en mode démo et l'ouverture locale `file://` ;
- les deux copies du collecteur : toute intervention future doit préciser la cible et la synchronisation nécessaire ;
- la langue française, le tutoiement et les limites honnêtes des données.

Aucune suppression, migration de schéma, purge, changement de rétention, déploiement ou modification de configuration ne découle de ce plan.

## 3. Portefeuille des chantiers priorisés

Les efforts sont des ordres de grandeur relatifs, pas des devis : XS (quelques heures), S (1–2 jours), M (plusieurs jours), L (chantier conséquent). Ils seront réévalués après inspection de l'état réel et découpage technique.

| ID | Chantier | Priorité | Effort estimé | Dépendances | Décision |
|---|---|---:|---:|---|---|
| A | Vérification production : collecteur, cron, cleanup, rétention, statuts et sources | P0 | M | accès en lecture seule et preuves de production | À préparer en premier |
| B | Tests métier et parité des calculs / exports | P0 | M–L | A, sources SQL exactes | Après A, sans changer les formules |
| C | Baseline UX réelle et prototypes de direction artistique | P1 | S–M | mode démo, captures navigateur | Présentation à l'utilisateur |
| D | Design tokens et composants communs multi-thèmes | P1 | M | C validé | Prototype puis lot limité |
| E | Refonte page par page | P1 | L, fractionnable | D, tests B, validation page par page | Pas de big bang |
| F | Carte : audit rendu, performance et prototype visuel isolé | P1 | M | baseline, validation de direction | Moteur conservé |
| G | Découplage progressif React / legacy | P2 | L | tests B, inventaire dépendances | Seulement si bénéfice démontré |
| H | Distribution, diagnostic et observabilité | P2 | M | A, besoins d'exploitation confirmés | Ciblé |
| I | Multi-utilisateur / agence / hébergement mutualisé | Hors périmètre actuel | XL | décision produit, sécurité, conformité, coûts | Ne pas commencer dans la refonte |

### Pourquoi cet ordre ?

- A et B réduisent le risque de décisions prises à partir de chiffres incomplets ou non reproductibles.
- C rend les choix visuels concrets et comparables avant toute intégration.
- D et E donnent une refonte cohérente, réutilisable et progressive.
- F est isolé car la Carte est une pièce signature avec un moteur spécifique et un risque de régression élevé.
- G n'est pas une fin en soi : ne migrer que les zones où le découplage simplifie réellement les évolutions ou les tests.
- I relève d'une évolution produit et sécurité distincte, pas d'une refonte graphique.

## 4. Fiches de chantier et critères de sortie

### A — Vérification de la collecte et de la fiabilité en production

**But :** distinguer les défauts de collecte, de traitement, de rétention et de reconstruction.

Travaux prévus :
1. Identifier précisément le collecteur réellement actif (racine, copie Docker ou autre déploiement) et sa version.
2. Obtenir le code exact du collecteur cloud s'il existe ; le dossier 0.3 n'en disposait pas.
3. Lire les appels effectifs à `cleanup`, leurs paramètres, fréquence et origine ; les valeurs par défaut d'une fonction ne prouvent pas les paramètres actifs.
4. Lire l'historique des cron jobs et des exécutions, les statuts quotidiens et les dates de dernière ingestion.
5. Cartographier pour chaque famille de données : source, dérivé, durée de conservation, possibilité de reconstruction, dépendances et propriétaire du traitement.
6. Examiner les journées `source_missing` déjà signalées et séparer absence de source, absence de calcul, absence de résultat et résultat conservé après purge.

**Critères de sortie :**
- tableau vérifiable des versions et processus actifs ;
- rétention effective documentée avec preuves d'exécution ;
- dépendances source → dérivé et fenêtres de reconstruction explicites ;
- anomalies reproduites ou classées comme non confirmées ;
- aucune purge, modification SQL ou de paramètre effectuée pendant l'audit.

**Retour arrière :** sans objet pour la phase de lecture seule. Toute future correction devra être isolée, sauvegardée, testée et accompagnée d'une procédure de retour.

### B — Tests métier, SQL et parité des exports

**But :** protéger la signification des chiffres avant tout changement d'interface ou d'architecture.

Travaux prévus :
1. Transformer les scénarios du dossier 0.6 en tests automatisables là où les fonctions peuvent être isolées.
2. Obtenir et vérifier les définitions SQL actives des fonctions encore non certifiées : `channel_stickiness`, `period_reach`, `flows_by_day`, `build_raid_bilan`, `channels_rhythm` et leurs dépendances.
3. Vérifier les bornes temporelles Europe/Paris, les seuils minimums, les modes exact/estimé et les cas de données absentes.
4. Comparer les chiffres affichés avec les sorties PDF, CSV et `scripts/rapport-mensuel.mjs`.
5. Ajouter des jeux de tests synthétiques, sans exporter ni exposer de données personnelles réelles.

**Critères de sortie :**
- chaque indicateur critique possède une formule, une source, une limite et au moins un test de référence ;
- les divergences entre écran, PDF, CSV et rapport sont expliquées ou corrigées dans un chantier ultérieur autorisé ;
- les estimations sont identifiées comme telles ;
- aucune formule métier ne change sans arbitrage explicite.

**Retour arrière :** tests et jeux synthétiques peuvent être retirés sans toucher aux données de production. Une correction de formule nécessitera un accord distinct.

### C — Baseline visuelle et prototypes

**But :** transformer la direction Y2K DREAMSCAPE en décisions visibles et comparables.

Travaux prévus :
1. Capturer l'application en mode démo aux dimensions 1440×900, 1280×800, 768×1024, 390×844 et 320×720.
2. Couvrir états chargement, vide, erreur, données longues et statut collecteur.
3. Présenter cinq surfaces : Vue d'ensemble Mixed, Audiences Light Editorial, Carte Dark Cosmic, shell commun, page mobile dense.
4. Montrer les mêmes données et les mêmes fonctions dans chaque comparaison.
5. Faire valider par l'utilisateur la typographie Bubble, les fonds, le niveau de 3D, la densité et les règles de thème avant intégration.

**Critères de sortie :**
- baseline avant travaux conservée ;
- prototypes comparables sur desktop et mobile ;
- choix et refus de l'utilisateur consignés ;
- aucune page de production modifiée.

**Retour arrière :** les prototypes sont isolés et supprimables sans effet sur l'application.

### D — Tokens et composants communs

**But :** construire le système visuel validé avant de l'étendre aux pages.

Périmètre possible : couleurs, typographies, espacements, rayons, bordures, ombres, gradients, focus, états, boutons, cartes, KPI, tableaux, graphiques, badges, notifications, chargement, vide et erreur.

**Garde-fous :**
- tokens Dark Cosmic et Light Editorial ; règles de composition Mixed explicites ;
- typographie Bubble réservée au branding et aux titres majeurs ;
- typographie fonctionnelle conservée pour navigation, chiffres et tableaux ;
- graphiques de données 2D et rigoureux ;
- contraste AA, focus, clavier, lecteur d'écran et `prefers-reduced-motion` ;
- aucun asset ou package lourd sans justification et validation.

**Critères de sortie :** composants documentés, démontrés dans les deux thèmes, accessibles, sans régression de leurs usages existants. Un seul lot pilote est intégré après validation.

**Retour arrière :** tokens et composants isolés derrière les points d'entrée existants ; possibilité de revenir au style précédent sans modifier les données ni les fonctions.

### E — Refonte progressive des pages

Ordre proposé après validation des prototypes :
1. Vue d'ensemble (Mixed) ;
2. Audiences (Light Editorial) ;
3. Réglages (Light Editorial), pour éprouver formulaires et états ;
4. Par chaîne, Par jeu, Chat et Clip ;
5. Rosters et rapports ;
6. cohérence générale du shell et finitions.

L'ordre peut être révisé après les prototypes. Chaque page est traitée comme un lot indépendant, sans retirer de contenu pour « alléger » l'interface.

**Critères de sortie par page :**
- inventaire des fonctionnalités avant/après identique ;
- filtres, actions, navigation, données, exports et états conservés ;
- tests de calculs B réussis ;
- captures aux mêmes dimensions et mêmes scénarios ;
- validation utilisateur avant de passer à la page suivante ;
- build TypeScript/Vite réussi et HTML autonome produit selon la procédure existante.

**Retour arrière :** commit isolé par page ou lot, baseline de captures et possibilité de revert ciblé.

### F — Carte, chantier dédié

**But :** améliorer l'identité et la lisibilité de la pièce signature sans réécrire son moteur.

Travaux prévus :
- baseline de la Carte à plusieurs densités (peu de chaînes en direct / réseau dense) ;
- vérifier lisibilité des planètes, tailles, orbites, liens, groupes, filtres, recherche, HUD et fiche chaîne ;
- vérifier interactions souris/tactile, clavier, zoom, pause et mouvement réduit ;
- mesurer le poids du HTML unique, le temps de chargement et la fluidité sur la machine cible ;
- prototype isolé pour tout effet 3D ou scène nouvelle, avec critère go/no-go.

**Critères de sortie :** moteur legacy et commandes préservés ; aucune information portée uniquement par la couleur ou l'animation ; performances acceptées sur la machine cible ; validation explicite du prototype.

**Retour arrière :** conserver l'ancien rendu et isoler les nouveaux assets/effets. Ne jamais substituer le moteur Three.js au moteur de Carte sans décision spécifique.

### G — Découplage progressif React / legacy

**But :** réduire le coût de maintenance uniquement là où le bénéfice est prouvé.

Méthode :
1. Cartographier les événements `legacy:*`, contrats de données et actions par page.
2. Choisir une seule petite zone à faible risque.
3. Ajouter tests de contrat avant toute extraction.
4. Extraire sans changer les résultats, puis comparer ancien et nouveau chemin.
5. Étendre uniquement si le coût total baisse.

**À ne pas faire :** réécriture complète de `legacy.js`, migration big bang, remplacement de la Carte ou changement de schéma dans le cadre d'une refonte UI.

**Critères de sortie :** mêmes entrées/sorties, mêmes chiffres et comportements, build réussi, retour possible au chemin précédent.

### H — Distribution et observabilité

**But :** fiabiliser la livraison et faciliter le diagnostic sans complexifier l'usage mono-utilisateur.

Pistes conditionnelles :
- vérifier la reproductibilité du build standalone ;
- définir les contrôles de publication et la vérification du fichier généré ;
- documenter un diagnostic non destructif de connexion, ingestion, fraîcheur et état des rollups ;
- clarifier la surveillance du stockage et les seuils sur les valeurs réellement configurées ;
- préserver le fonctionnement local `file://`.

**Critères de sortie :** build reproductible, contrôles de livraison documentés, diagnostic qui ne révèle aucune donnée sensible et n'altère aucun réglage.

### I — Multi-utilisateur et agences

Hors périmètre de la refonte actuelle. À rouvrir uniquement sur décision produit dédiée : comptes, authentification, autorisation par client, isolation des données, secrets Twitch, conformité, partage, coûts, sauvegarde et exploitation. Le produit reste mono-utilisateur en attendant.

## 5. Dépendances et portes de validation

| Porte | Condition requise | Autorise quoi ? |
|---|---|---|
| G0 — preuve | Sources et état réel documentés, incertitudes visibles | Établir le diagnostic, pas modifier |
| G1 — fiabilité | A terminé et risques critiques classés | Proposer les corrections nécessaires |
| G2 — chiffres | Tests B définis et résultats de référence établis | Autoriser éventuellement des changements techniques ciblés |
| G3 — direction visuelle | Prototypes C examinés et choix utilisateur consignés | Autoriser tokens/composants sur le périmètre validé |
| G4 — lot pilote | D testé, accessibilité et non-régression contrôlées | Autoriser une première page, pas toute la refonte |
| G5 — extension | Page pilote acceptée et retour arrière démontré | Autoriser le lot suivant |
| G6 — livraison | Tests, captures, build et documentation vérifiés | Autoriser publication après demande explicite |

Une porte franchie n'est pas une autorisation générale : l'accord porte sur un périmètre, un lot et un objectif précis.

## 6. Méthode de travail par lot

1. Énoncer l'objectif et les fichiers/systèmes touchés.
2. Lister les fonctionnalités et données à préserver.
3. Définir les critères de succès et d'échec avant modification.
4. Créer une sauvegarde ou un point de retour adapté.
5. Travailler dans une branche/commit isolé lorsque du code est autorisé.
6. Tester d'abord en mode démo ou sur données synthétiques.
7. Vérifier les calculs, les interactions, l'accessibilité et le responsive.
8. Construire le HTML standalone si `app/src` change.
9. Présenter captures, tests, différences et limites.
10. Attendre la validation avant extension ou déploiement.

## 7. Tableau des risques majeurs

| Risque | Gravité | Prévention |
|---|---|---|
| Corriger la rétention sans connaître les appels réels | Critique | A en lecture seule, preuves d'exécution, pas de purge |
| Modifier une formule en refonte UI | Critique | Tests B, séparation stricte design / calcul |
| Confondre exact et HLL ou viewers et actifs | Élevée | Libellés, contrats et tests |
| Perdre des fonctions pendant simplification visuelle | Élevée | Inventaire par page et comparaison fonctionnelle |
| Casser le pont legacy ou le DOM attendu | Élevée | Tests de contrat, lots limités |
| Dégrader la Carte ou ses performances | Élevée | Chantier F indépendant, mesures et retour arrière |
| Rendre le thème clair inaccessible | Élevée | Contraste, focus, clavier et lecteurs d'écran |
| Augmenter le poids du HTML unique | Moyenne à élevée | Budget de poids et test sur machine cible |
| Divergence entre racine et copie Docker du collecteur | Élevée | Identifier la cible et documenter la synchronisation |
| Commencer trop tôt le multi-tenant | Critique | Garder I hors périmètre |

## 8. Ce qui n'est pas encore décidé

Ces choix doivent être présentés à l'utilisateur au moment opportun, pas supposés :
- quantité de Bubble 3D dans la navigation et les titres ;
- choix exact de police de marque et technique de rendu ;
- niveau de transparence, glossy et profondeur des surfaces ;
- éventuelle présence d'un sélecteur de thème ou thèmes fixes par page ;
- ordre définitif des pages après les prototypes ;
- budget de poids et de performance acceptable pour les nouveaux assets ;
- éventuelle extraction de modules legacy ;
- tout changement de collecte, rétention, SQL, données ou hébergement.

## 9. Première séquence opérationnelle recommandée

**Étape 1 — A0 : dossier de preuves en lecture seule.** Récupérer les sources manquantes du collecteur, identifier le processus actif, documenter cleanup et cron, puis confronter les statuts `source_missing` aux sources et rollups présents.

**Étape 2 — B0 : établir le socle de tests.** Choisir les scénarios métier critiques du dossier 0.6 et vérifier les fonctions SQL et exports, sans changer les formules.

**Étape 3 — C0 : captures et prototypes.** Produire les références visuelles en mode démo, puis présenter la Vue d'ensemble Mixed, Audiences Light Editorial et la Carte Dark Cosmic.

Ces trois étapes peuvent être préparées séparément. La refonte de production ne commence qu'après les portes de validation G2/G3 et un accord explicite sur le lot pilote.

## 10. Conclusion

Le chemin recommandé est une évolution incrémentale : **fiabiliser → tester → prototyper → valider → intégrer par lots → mesurer → étendre**.

Le dossier 0.8 transforme les audits précédents en plan de travail, mais ne tranche pas à la place de l'utilisateur les choix de design ou les changements techniques. La prochaine action à préparer est A0, un contrôle de preuves en lecture seule sur le collecteur, la rétention et les traitements en production. Aucun changement de code, SQL, données, configuration, branche ou déploiement n'a été réalisé dans ce dossier.
