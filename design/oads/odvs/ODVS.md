# ODVS — Overlap Data Visualization System
TR-03.04 · v0.5 · Spécification de transfert, non autorisation de refonte.

O = orientation consolidée, P = proposition, T = validation technique nécessaire. Les références DEC et ODC renvoient aux documents du dossier. Les constats métier ci-dessous proviennent des copies de CALCULS.md et SUIVI.md disponibles le 17/12 ; vérifier leur version dans le dépôt avant intégration. Aucun calcul, seuil ou classement existant n'est modifié par ce document.

## ODVS-00 — Architecture des trois représentations
DEC-023–024, ODC-V01–02, V06, D06.

O : Functional (analyser précisément), Expressive (comprendre par illustration), Immersive (explorer spatialement) sont complémentaires, non trois niveaux obligatoires. Une page peut combiner des représentations ; accès direct ou retour sans parcours imposé. Toutes utilisent les mêmes contrats analytiques lorsqu'elles prétendent montrer la même métrique. La 3D ne remplace pas les tableaux et exports existants.

P : responsabilité logique commune : données existantes → contrat métrique → contexte appliqué → modèle de présentation → rendu. Ne pas imposer de nouveau store, moteur, API ou bibliothèque. Une représentation indisponible doit être signalée ; ne pas substituer silencieusement une autre métrique.

Contrat candidat de présentation : identifiant métrique et version, valeur brute et unité, population, agrégation, bornes temporelles et fuseau, filtres appliqués, source, couverture, fraîcheur, statut de validité, limites, format d'affichage, encodage, alternative accessible. Référencer CALCULS.md plutôt que recopier les formules en production.

Acceptation : pour une fixture commune et un contexte identique, les trois rendus exposent la même valeur et les mêmes limites ; toute différence de population ou fenêtre est explicite. Aucun écran existant supprimé.

## ODVS-01 — Functional Data
O : F03, hiérarchie éditoriale, précision avant décor. KPI, tableaux, séries temporelles, matrices, distributions et comparaisons. Valeurs exactes accessibles ; unités, périodes et sources visibles ou consultables sans ambiguïté.

| Besoin | Rendu candidat | Garde-fou |
|---|---|---|
| Niveau instantané | KPI + date du relevé | Pas de cumul implicite |
| Évolution | Courbe ou barres temporelles | Trous visibles, interpolation identifiée |
| Comparaison | Barres alignées, tableau | Même unité et fenêtre ; origine zéro pour longueurs |
| Recouvrement | Matrice ou tableau | Dénominateur de chaque cellule explicite |
| Distribution | Barres empilées si catégories compatibles | Ne pas forcer 100 % si couverture partielle |
| Mobilité observée | Tableau de trajets, arcs | Distinguer personnes, trajets et personnes-jours |

P : tri et filtres explicites, axes et légendes stables, valeurs accessibles au clavier, tableau alternatif pour les graphiques. Un tri analytique ne peut contourner les décisions de robustesse. La taille d'une carte KPI indique la hiérarchie éditoriale, pas la valeur.

Acceptation : zéro, inconnu, valeur négative si pertinente, extrêmes, données partielles, noms longs, affichage compact ; vérifier la parité avec les exports et les formateurs existants.

## ODVS-02 — Expressive Data
O : illustrations Soft 3D, identité communautaire, profondeur adaptative, cartes et récits visuels. L'illustration facilite la compréhension sans inventer de données. Les Bean gardent silhouette et proportions communes, sans visage ni accessoires, couleur seule pour différenciation corporelle.

P : distinguer miniature décorative, pictogramme d'identité et véritable encodage quantitatif. Une intersection de planètes peut illustrer un lien, mais son volume apparent n'est pas une mesure de recouvrement sans modèle validé. Préférer valeur et libellé adjacents. Une population de Bean peut être illustrative ou agrégée ; légende obligatoire pour éviter une lecture 1:1. Les rapports illustrés conservent sources, périodes, limites et données exactes.

Acceptation : retirer le décor ne fait perdre aucune information essentielle ; une illustration de grande taille ne suggère pas un KPI plus élevé ; les données fictives sont explicitement signalées ; pas de comportement individuel inventé.

## ODVS-03 — Immersive Data
O : univers sombre, planètes Soft 3D, exploration libre ou guidée, caméra orbitale/libre selon contexte, sélection et inspection progressives, intégration dans une page ou plein écran. Animation déclenchée par interaction/événement ; pas de rotation permanente par défaut. Légende à la demande et alternative 2D.

P : modes candidats Community Universe, Planet Explorer, Population Explorer, Relationship Explorer, Overlap Explorer, Mobility Explorer, Temporal Explorer, Custom Universe. Ne pas supposer qu'ils nécessitent huit moteurs ou huit routes. Réutiliser la Carte existante et son moteur si compatible. Les positions décoratives ne sont pas des distances statistiques. Les contrôles essentiels (sélection, retour, zoom, sortie, inspection, filtre) restent accessibles hors canvas.

Acceptation : navigation sans souris, retour à la sélection, perte de contexte graphique et fallback, sortie plein écran, objets occultés sélectionnables via liste ; aucune information analytique réservée à une scène 3D.

## ODVS-04 — Encodages visuels
DEC-025–028, 051–054 ; ODC-V03–05, V08–10.

| Canal | Orientation ou statut | Limite |
|---|---|---|
| Taille planète analytique | O : viewers simultanés en direct | Pas de moyenne, pic ou actifs substitués |
| Couleur planète | O : identité communautaire | Ne remplace pas le libellé ni les couleurs de source |
| Matériau | O : profil communautaire + catégorie Twitch | Mapping déterministe à définir, pas de score implicite |
| Anneaux, relief, décor | O : décoratifs | Aucun sens quantitatif |
| Halo/contour de sélection | P : état interactif | Ne change pas le rayon analytique |
| Épaisseur, couleur, direction des liens | T : encodage à valider | Légende, métrique et direction explicites |
| Distance, disposition, intersection | T : modèle à valider | Aucune proximité statistique implicite |
| Bean et particules | T : agrégation et échelle à définir | Pas de correspondance individuelle implicite |

### Protocole candidat de dimensionnement
Comparer en prototype une aire projetée proportionnelle à V (rayon r = k√V, V ≥ 0) avec d'autres échelles documentées. À distance égale en projection orthographique, V=100 et V=400 donnent un rapport de rayons 1:2 et d'aires 1:4. Ce n'est pas une formule approuvée ; perspective, échelle de scène, plage dynamique, seuil minimal et lisibilité restent à arbitrer. Une taille minimale visuelle rompt la proportionnalité : la distinguer explicitement de la taille quantitative, par exemple via une cible interactive indépendante. Ne pas assimiler hors ligne, zéro mesuré et valeur inconnue. Préserver la distinction existante hors ligne/inconnu ; ne pas inventer une valeur de remplacement. Une planète décorative ne suit pas nécessairement cette échelle, mais doit être identifiable comme telle.

### Recouvrement et relations
Exemple synthétique uniquement : A=12 840, B=18 540, intersection=4 370, mêmes ensembles observés et même fenêtre. A→B = 34,03 %, B→A = 23,57 %, Jaccard = 16,18 % (union=27 010). Ces trois valeurs ne sont pas interchangeables. Le rapport au plus petit ensemble est ici 34,03 %. Ne pas appliquer ces formules à des agrégats incompatibles. Les Rosters utilisent un contrat différent (médiane des parts quotidiennes), voir CALCULS.md §3. Un arc de mobilité ne prouve pas une migration de viewers silencieux ni une causalité de raid.

Acceptation : tests de monotonie, rapport d'échelle, perspective, sélection sans redimensionnement, légende, hors ligne/inconnu, dénominateur nul, symétrie de Jaccard et asymétrie directionnelle ; aucune formule mise en production avant arbitrage.

## ODVS-05 — Contexte analytique partagé
DEC-029–030 ; ODC-V07, D12–13.

O : filtres compatibles, sélection simple/multiple/groupe, période et contexte préservés ; live, gel, historique et playback distincts. Gel = consultation figée, jamais arrêt du collecteur. Workspace personnalisé envisagé.

P : état logique avec identifiants stables de communautés, filtres appliqués et brouillons séparés, portée F0–F3 (OUI-05), fenêtre/fuseau, mode temporel, instant de référence, sélection, représentation, préférences et version de workspace. Highlight ≠ filtre. Lors d'un changement de vue, classifier chaque élément conservé, adapté, partiel, non supporté ou restaurable ; expliquer les incompatibilités avant application et conserver l'ancien contexte pour retour. Ne jamais élargir silencieusement une population.

| Mode | Comportement candidat |
|---|---|
| Live | Mise à jour selon disponibilité réelle, horodatage visible |
| Gel | Snapshot de consultation stable, reprise explicite |
| Historique | Fenêtre choisie, bornes et agrégation indiquées |
| Playback | Parcours d'observations disponibles, trous explicites, interpolation signalée |

Acceptation : changement rapide de filtres sans réponse obsolète écrasant l'état, retour de vue, changement de période incompatible, reprise live, trous historiques, distinction état streamer/collecteur/fraîcheur/mode de consultation.

## ODVS-06 — Accessibilité
O : alternative 2D, réduction du mouvement, contraste, densité et explications progressives, entrées adaptées. Couleur non exclusive pour données et états ; ne pas modifier la silhouette des Bean pour compenser une couleur, fournir libellés, légendes et alternatives externes.

P/T : WCAG 2.2 AA comme cible à confirmer et tester ; contraste texte et contrôles sur surfaces réelles, focus visible, navigation clavier et tactile, annonces d'état non envahissantes, tableaux ou listes équivalents, contrôle manuel du mouvement et respect des préférences système. Pas de lecture dépendant du survol seul. Les données essentielles restent accessibles avec animations désactivées et WebGL indisponible.

Acceptation : parcours clavier complet, lecteur d'écran, zoom, contraste, daltonisme simulé, mouvement réduit, petit écran ; conserver les résultats et limites, ne pas déclarer conformité sur simple inspection visuelle.

## ODVS-07 — Performance adaptative
O : chargement progressif, qualité automatique et manuelle, LOD, agrégation Bean, mises à jour différentielles, cache et partage des ressources, libération des ressources, dégradation et fallback 2D. La qualité graphique ne change pas la population analytique ni les chiffres.

P/T : profils Eco/Balanced/High/Ultra à prototyper. Mesurer avant de fixer budgets : temps de chargement, latence interaction, temps de frame p50/p95, FPS, mémoire, draw calls, ressources GPU, coût des mises à jour et stabilité après navigation répétée. Cibles candidates LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1 ; 60 FPS cible, 30 FPS seuil de dégradation à évaluer, pas de promesse de résultat. Mesurer sur appareils et jeux de données représentatifs, préciser conditions et version.

Ordre de dégradation proposé : décor et post-traitement → détails géométriques et ombres → densité illustrative et fréquence de rendu → fallback 2D. Préserver sélection, contexte, valeurs et légende. Éviter les oscillations de profil ; arrêt du rendu inutile hors écran ; vérifier récupération après perte de contexte.

Acceptation : comparer baseline et prototype sur petites/grandes populations, mises à jour répétées, navigation et mémoire après démontage, réduction de qualité et retour ; pas de nouveau moteur avant audit OPT.

## ODVS-08 — Cohérence et gouvernance analytique
DEC-032–034 ; ODC-D01–15. Le futur contrat OMR (TR-03.08) indexe CALCULS.md, il ne remplace pas ses définitions. La robustesse est portée par ETUDE-STATISTIQUE.md et les décisions SUIVI.md ; ne pas créer un score de qualité arbitraire.

### Points vérifiés dans les copies disponibles
| Source | Constat documentaire | Conséquence ODVS |
|---|---|---|
| CALCULS §2 | snaps : audience Twitch relevée toutes les 2 min ; presence : personnes ayant écrit, silencieux invisibles | Libellés distincts, pas de population totale inférée |
| CALCULS §2 | daily_hll : estimations d'actifs uniques, aujourd'hui exclu | Signaler estimation et période, pas de précision artificielle |
| CALCULS §2 | Deux fenêtres « 7 jours » selon écran | Conserver bornes exactes, pas d'unification silencieuse |
| CALCULS §2 | Formateur pct : jamais 100 % si part < 1 | Réutiliser le contrat de formatage |
| CALCULS §2–3 | Chat partagé historique et double écoute peuvent gonfler certains chiffres | Conserver les avertissements et limites |
| CALCULS §3 Audiences | Matrice = communs / actifs de la ligne ; personnes-jours distinctes des personnes | Dénominateur et unité visibles |
| CALCULS §3 Rosters | Médiane des parts quotidiennes, conditions de couverture et fragilité | Conserver N, seuils et limites existants |
| SUIVI §0, D12-3 | S4 : aucune métrique robuste ; S5 sur décision | Ne pas transformer une métrique fragile en classement ou insight affirmatif |

SUIVI rapporte P1/P2/C1/C2/I2 conditionnelles ; S1 provisoire, S2/S3/S5/C5/I1 instables ; P3/F2 non jugeables. Aucun classement des instables ne s'affiche selon le suivi. D12-3 concerne la restitution S5 : notamment pas de classement P1 ni comparaison de périodes, pas de classement de plus forte hausse C1/C2 avant le 09/01/2027, pas de hausse/baisse I2, journées écartées à côté du chiffre. Les écrans historiques encore à arbitrer ne doivent pas être corrigés ou supprimés par ce chantier. Vérifier la version actuelle et l'étude statistique originale avant toute intervention.

### Contrat de validation transversal (P)
| Test | Preuve attendue |
|---|---|
| ODVS-T01 Parité | Fixture et valeurs brutes identiques entre rendus compatibles |
| ODVS-T02 Période | Bornes/fuseau et agrégation conformes à CALCULS |
| ODVS-T03 États | Zéro, inconnu, partiel, périmé et hors ligne distincts |
| ODVS-T04 Encodage | Légende et tests géométriques, aucun décor quantitatif implicite |
| ODVS-T05 Relations | Dénominateur, population et direction vérifiés |
| ODVS-T06 Continuité | Filtres compatibles conservés, incompatibilités explicites |
| ODVS-T07 Accessibilité | Parcours clavier et alternative sans WebGL |
| ODVS-T08 Performance | Baseline et mesures reproductibles |
| ODVS-T09 Robustesse | Restrictions de restitution et classements respectées |
| ODVS-T10 Non-régression | Pages, exports, calculs et données existants préservés |

### Dépendances et arbitrages
OPT-06 : audit du moteur et des composants ; TR-03.05 : motion ; TR-03.06/08 : intégrité et contrats métriques ; TR-03.07 : tokens ; TR-03.09 : références ; TR-03.11 : validation. DEC-051–054 restent ouverts (rayon, hors ligne, Bean, relations, matériaux). DEC-057–059 : budgets, architecture, pilote Community Intelligence à confirmer. Les chantiers suspendus restent suspendus. Aucune preuve d'implémentation ou de performance n'a été produite ici.
