# OUI — Overlap User Interface
TR-03.03 · v0.4 · Spécification de transfert, non autorisation de refonte.

Les orientations O ci-dessous reprennent DEC-035–045 et DA08.00–11 ; les catalogues, contrats, seuils et tests sont des propositions P/T. Aucun composant n'est déclaré implémenté. DESIGN.md, PRODUCT.md et CALCULS.md restent à réconcilier via OPT. Les références visuelles ne sont pas normatives. Voir [constitution](../01-CONSTITUTION.md) et [fondations](../foundations/FOUNDATIONS.md).

## OUI-00 — Architecture (DEC-035, 050 ; ODC-U01–02)
O : fondations communes, intensité adaptée à la fonction, arrondis modérés, surfaces ouvertes ou cartes/Bento. Functional privilégie précision et lisibilité ; Expressive facilite compréhension ; Immersive privilégie exploration spatiale. Pas de parcours obligatoire entre les trois.
P : cinq couches logiques Foundations → Primitives → Components → Patterns → Templates. Réutiliser React/CSS existants avant d'ajouter une abstraction. Les variantes partagent contrats et identité sémantique, pas nécessairement le même rendu. Ne pas imposer trois bibliothèques ni un nouveau moteur.
Acceptation : inventaire KEEP/ADAPT/EXTEND/REPLACE avec justification ; une action conserve son sens dans les variantes ; aucune destination existante perdue.

## OUI-01 — Tokens (DEC-036, 056 ; ODC-U03)
O : distinguer valeurs primitives, rôles sémantiques et exceptions de composant. Couleur, typographie, espacement, rayon, élévation, bordure, opacité, dimensions, layout, motion, iconographie, matériau, éclairage, dataviz, accessibilité : quinze familles candidates. F03 pour l'analyse, sombre pour immersion ; ne pas appliquer mécaniquement une palette partout.
P/T : base 4 px ; rayons 0/4/6/8/12/16/20/24/full à tester, pas de valeurs obligatoires. Alias sémantiques surface/base, surface/raised, text/primary, action/primary, focus, status/error, data/series. Éviter les couleurs brutes dans les nouveaux composants après validation du registre TR-03.07. Les couleurs de communautés ne remplacent pas les états système.
Acceptation : contraste mesuré sur fonds réels, focus visible, variante accessible, absence de duplication de tokens sans raison.

## OUI-02 — Boutons et actions (DEC-037, 048 ; ODC-U04)
O : profondeur et expressivité selon importance ; icône ou texte selon clarté ; feedback immédiat sans faux succès. Immersif : classique, translucide ou intégré selon contexte.
P : familles Primary, Secondary, Tertiary, Ghost, Icon, Destructive, Toggle, Segmented, Expressive, Immersive. Tailles visuelles candidates 24/32/40/48/56 px ; zone interactive suffisante indépendamment du dessin. États default, hover, focus-visible, pressed, disabled, pending, success, error ; toggle expose son état. Action icon-only nommée ; confirmation pour opération irréversible ; éviter double soumission. Le feedback de pression ne signifie pas réussite serveur.
Acceptation : clavier/tactile, libellé accessible, cible stable, erreur récupérable, pas de perte de focus au chargement.

## OUI-03 — Cartes et surfaces (DEC-037, 040 ; ODC-U04, U08)
O : carte, Bento ou surface ouverte selon densité ; hiérarchie par position, taille, couleur et élévation ; illustration intégrée, débordante ou indépendante selon fonction. Taille d'une carte KPI = importance éditoriale, pas valeur numérique.
P : familles KPI, Analytics, Community, Streamer, Comparison, Overlap, Behavioral, Insight, Timeline, Expressive, Immersive, Summary. Contrat Community Card : identité stable, nom, état live/offline/inconnu, métriques avec unité/période, couverture si pertinente, accès inspecteur et comparaison ; miniature planète décorative explicitement distincte d'un encodage de taille. Actions secondaires sans déclenchement accidentel de l'action principale. Données absentes distinctes de zéro.
Acceptation : longues chaînes, noms identiques, données partielles, cartes sans illustration, navigation clavier, aucune métrique inventée.

## OUI-04 — Navigation (DEC-038 ; ODC-U05)
O : sidebar adaptable/rétractable, navigation locale et accès aux représentations selon contexte ; état actif identifiable sans couleur seule. Recherche et accès rapides envisagés, personnalisation contrôlée.
P : niveaux N0 global, N1 section, N2 local, N3 contexte, N4 représentation, N5 temporel, N6 spatial. Quick Access Ctrl/Cmd+K, favoris, épingles, réorganisation, historique et reset sont des candidats, pas des fonctionnalités acquises. Préserver Carte, Vue d'ensemble, Audiences, Rosters, Par chaîne, Par jeu, Chat, Clip, Réglages (inventaire statique antérieur à confirmer). Sur petit écran, navigation compacte sans masquer des destinations ; retour et sortie du plein écran accessibles.
Acceptation : chaque route existante a une correspondance ; retour navigateur, focus et état actif cohérents ; raccourcis non conflictuels ; sélection distincte du filtre.

## OUI-05 — Filtres et formulaires (DEC-039, 030 ; ODC-U06–07)
O : portée explicite, sélection communautaire et temporelle, options avancées progressives ; application adaptée au coût. Live, gel, historique et playback distincts ; gel de consultation ne stoppe pas le collecteur.
P : F0 global, F1 page, F2 composant, F3 contexte. Contrat : valeur brouillon, valeur appliquée, portée, compatibilité, validation, reset, erreur, pending. Application immédiate pour opérations légères ; bouton Appliquer pour requêtes coûteuses après mesure. Calendrier/timeline, presets et historique à valider. Lors d'un changement de représentation, conserver les filtres compatibles et signaler les autres, sans élargissement silencieux.
Acceptation : requêtes obsolètes ignorées, dates invalides signalées, fuseau/période explicites, reset prévisible, aucun filtre caché actif sans indication.

## OUI-06 — Composants analytiques (DEC-040, 032–034 ; ODC-U08)
O : densité progressive, synchronisation contrôlée, tableaux classiques/enrichis/configurables, explication des métriques accessible. Survol/surlignage ne filtre pas implicitement.
P : catalogue de familles à réconcilier avec les 60 candidats historiques (liste exhaustive non vérifiée) : KPI et variations ; séries temporelles ; distributions ; comparaisons ; classements ; matrices ; tableaux ; couverture ; événements ; signatures suivantes.

| Signature candidate | Contrat minimal | Risque à tester |
|---|---|---|
| Planet Metric | viewers simultanés, valeur exacte, état | perspective, taille inconnue |
| Intersection | ensembles compatibles, dénominateur | aire trompeuse |
| Bean Population | population observée ou illustration déclarée | 1:1 implicite |
| Segmentation | définition et couverture | catégories inventées |
| Connections | relation définie et direction si applicable | distance prise pour mesure |
| Mobility Particles | observations documentées uniquement | trajectoires inventées |
| Community Universe | identité, sélection, légende | décor confondu avec données |
| Temporal Universe | période, lacunes, contrôle | interpolation non signalée |
| Identity | couleur et libellé stable | couleur seule |
| Visual Story | provenance, distinction illustration/donnée | récit causal non établi |

Chaque tableau conserve unités, tri explicite, en-têtes et accès aux valeurs ; ne pas créer de classement pour métriques non autorisées par l'étude statistique. Les définitions et calculs viennent de CALCULS.md, pas du composant. Les variantes ne recalculent pas indépendamment la métrique.
Acceptation : mêmes données et filtres compatibles → mêmes valeurs ; cas zéro, inconnu, retard, couverture partielle, égalités et absence de dénominateur testés.

## OUI-07 — Panneaux et inspecteurs (DEC-041 ; ODC-U09)
O : panneaux latéraux, bas ou flottants adaptatifs ; surfaces contrastées/élevées/Soft Glass selon contexte ; détails progressifs. Modal réservé aux interactions qui exigent interruption.
P : Community Inspector : identité, état, métriques principales ; onglets ou sections overview, audience, comportement, overlap, relations, historique ; méthode, sources et couverture ; actions comparer/explorer/épingler/agrandir selon disponibilité. Variantes Functional (précise), Expressive (illustrée), Immersive (contextuelle). Ne pas créer de métriques pour remplir une section vide. Multi-panneaux et épingles à prototyper.
Acceptation : fermeture et retour de focus, contenu long scrollable, pas de recouvrement des contrôles essentiels, contexte conservé, modal accessible.

## OUI-08 — Immersion (DEC-042, 051–054)
O : scènes intégrées ou plein écran, caméra guidée/libre, zoom continu, couches et populations adaptatives ; Bean sur surface privilégié si compatible ; décor cosmique discret. Positions décoratives et analytiques distinctes.
P : huit modes candidats Community Universe, Planet Explorer, Population Explorer, Relationship Explorer, Overlap Explorer, Mobility Explorer, Temporal Explorer, Custom Universe. Ne pas imposer huit moteurs ni huit pages. Contrôles essentiels : sélection, légende, retour, réinitialisation caméra, qualité, pause/réduction motion, alternative 2D. Pas d'agrandissement analytique à la sélection. Aucun déplacement de Bean présenté comme observation sans données.
Acceptation : perte WebGL, faible GPU, clavier, tactile, sortie plein écran, sélection et filtres compatibles préservés ; aucune dépendance nouvelle sans audit.

## OUI-09 — États et feedback (DEC-043, 048 ; ODC-U10)
O : skeleton dominant si chargement initial, vide illustré selon contexte, erreur progressive et récupération, notifications/historique adaptés. Distinguer quatre axes : streamer live/offline/inconnu ; collecteur actif/retardé/interrompu/inconnu ; données fraîches/partielles/indisponibles (seuils à définir) ; consultation live/gel/historique/playback. Ne pas déduire un axe d'un autre.
P : état initial, loading, refreshing (anciennes données étiquetées), ready, empty (requête valide sans résultat), partial, unavailable, error, permission denied. Feedback local pour action locale ; notification globale pour événement global. Dédupliquer, éviter les annonces répétées ; retry seulement si approprié. Ne jamais afficher de faux score de qualité.
Acceptation : scénario réseau interrompu, retour réseau, absence de données, zéro réel, offline et inconnu, action refusée ; annonce accessible sans vol de focus.

## OUI-10 — Layout et responsive (DEC-044 ; ODC-U11)
O : grille/Bento/ouvert, densité et largeur selon espace, hiérarchie position/taille/couleur/surface ; workspace sauvegardable/restaurable envisagé. L'immersion s'adapte au conteneur.
P : préférer contraintes de contenu aux breakpoints arbitraires ; mesurer sur mobile/tablette/desktop. Ordre DOM cohérent avec lecture ; tableaux larges avec scroll identifié ou alternative ; pas de troncature des valeurs essentielles. Workspace versionné : identifiants stables, ordre, dimensions, filtres compatibles, représentation, préférences ; exclure secrets et données brutes. Reset, migration des préférences, alternative clavier au drag/drop ; stockage existant à auditer avant choix.
Acceptation : zoom 200 %, petit écran, texte long, réorganisation clavier, restauration après changement de version, préférences corrompues, aucune perte de fonction.

## OUI-11 — UI Master (DEC-045 ; ODC-U12)
O : fondations communes, intensité adaptative, compositions de référence sans copie aveugle ; exceptions justifiées. Validation artistique, fonctionnelle, analytique, technique et accessibilité.
P : passeport composant (18 champs) : ID, alias, nom, objectif, source d'autorité, statut, maturité, propriétaire, variantes, données, états, interactions, tokens, dépendances, accessibilité, performance, tests/preuves, historique. Réutiliser les mécanismes de suivi existants plutôt que créer un registre concurrent.

| Axe de validation | Preuve attendue |
|---|---|
| Artistique | capture comparée aux fondations, écarts justifiés |
| Fonctionnel | parcours et actions testés |
| Analytique | fixtures comparées à CALCULS.md |
| Technique | build et tests, architecture justifiée |
| Accessibilité | clavier, focus, contraste, alternative |
| Performance | mesure avant/après sur appareils représentatifs |
| Responsive | captures et interactions sur tailles pertinentes |
| Cohérence | tokens et variantes contrôlés |
| Non-régression | inventaire de fonctions et tests associés |
| Documentation | source unique, suivi et preuves |

## Passage à l'implémentation
Après OPT : mapper chaque famille vers les composants existants, identifier les écarts et dépendances, conserver les alias DA08, soumettre les arbitrages (tokens, navigation, personnalisation, 3D, architecture). Pilote Community Intelligence proposé, non autorisé. Aucun nouveau système, bibliothèque, métrique ou déploiement par simple import. Les chantiers suspendus restent suspendus. Le propriétaire valide la roadmap avant refonte.
