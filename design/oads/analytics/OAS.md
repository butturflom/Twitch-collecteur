# Overlap Analytics System — TR-03.06
Version 0.7 — spécification candidate, non autorisation de développement.

## OAS-01 — Philosophie
Community Intelligence décrit des communautés observées, non des individus ni des intentions. Priorité : comprendre les populations, relations et évolutions avant de recommander. CALCULS définit les chiffres, ETUDE-STATISTIQUE leurs restrictions, SUIVI les décisions, PRODUCT le périmètre. REC-05 indexe ces sources. Ne pas créer un moteur de calcul concurrent.

## OAS-02 — Architecture de l'information
Parcours candidat : réseau → communauté → relation → période → preuve. Réutiliser Vue d'ensemble, Carte, Audiences, Rosters, Par chaîne, Par jeu, Chat, Clip et Réglages. Community Inspector est un point d'accès transversal, pas une nouvelle page imposée. Contexte : identifiant chaîne/roster, population, période effective, filtres appliqués, version métrique, provenance et couverture. Chaque changement de contexte invalide les résultats incompatibles ; conserver les sélections restaurables. Un résultat historique ne devient pas live par changement de vue.

## OAS-03 à 09 — Domaines
Voir [COMMUNITY-INTELLIGENCE](COMMUNITY-INTELLIGENCE.md) et [CATALOGUE-USAGES](CATALOGUE-USAGES.md). Séparer disponibilité documentaire, robustesse et autorisation. Aucun score composite, segmentation individuelle ou prédiction autorisé par cette spécification.

## OAS-10 — Insights
Voir [INSIGHTS-ET-METHODOLOGIE](INSIGHTS-ET-METHODOLOGIE.md). Les recommandations de raids existantes restent à préserver ; toute nouvelle recommandation exige une définition et une validation propres.

## OAS-11 — Qualité
Voir REC-05/REGISTRE-ROBUSTESSE et CONTRAT-INTEGRITE-ANALYTIQUE. D12-3 reste applicable, y compris après les dates de rejugement tant qu'aucune décision nouvelle n'est consignée. Ne pas fusionner couverture, fraîcheur et robustesse en un score.

## OAS-12 — ODVS
Functional : valeur, unité, période, dénominateur et tableau accessible. Expressive : illustration accompagnée de la même valeur. Immersive : encodage documenté et accès au détail exact ; aucun lien, Bean ou mouvement ne crée une observation. Utiliser la matrice REC-05. Les exports conservent leurs seuils spécifiques de confidentialité et notes ; parité ne signifie pas divulgation.

## OAS-13 — Méthodologie
Niveau 1 libellé et période ; niveau 2 population, source, estimation, couverture et limites ; niveau 3 définition officielle et version. Notes essentielles visibles sans interaction. Voir fiche candidate dans INSIGHTS.

## OAS-14 — Master
Les documents OAS constituent une couche d'usage, non une nouvelle autorité statistique. OMR v0.8 indexera les définitions ; OTR indexera les encodages. Toute nouvelle métrique suit proposition → disponibilité → définition → test → robustesse → arbitrage → intégration → preuve. Voir VALIDATION-ANALYTICS et REFERENCE-OPT-T1. Aucun développement ni réactivation des chantiers suspendus.
