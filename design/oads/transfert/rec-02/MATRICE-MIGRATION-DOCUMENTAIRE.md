# REC-02 — Matrice de migration

Base : restitution OPT, dossier §3–7 et copies 02-documentation. État de travail, non patch. La cible officielle est Playful Intelligence ; Deep Space décrit le rendu existant jusqu'à migration. Les décisions utilisateur priment ; les spécifications candidates ne lèvent pas une restriction antérieure.

| Source | Action | Autorité / preuve attendue |
|---|---|---|
| SUIVI.md | KEEP + ADAPT | Décisions et état ; D17-1–4 déjà présents dans copie ; consigner validation A–D sans doublon |
| DESIGN.md | ADAPT | Point d'entrée unique ; bandeau existant/cible, renvoi design/oads, tableau migration par page ; conserver v2 intégral en historique |
| CLAUDE.md | ADAPT | Hiérarchie inchangée ; § direction encore Deep Space ; corriger avec DESIGN, pas de nouveau routage concurrent |
| PRODUCT.md | KEEP + ADAPT ciblé | Produit privé, publics, fonctions ; seulement référence artistique §53 à réviser |
| IDEES.md | KEEP + ADAPT | Plans et propositions ; suspendre parties visuelles Deep Space sans perdre travaux données |
| app/CLAUDE.md et app/LISEZMOI.md | ADAPT ciblé | Invariants build HTML unique/file:// ; distinguer état livré et cible |
| CALCULS.md | KEEP | Définitions et fenêtres ; aucune modification analytique |
| ETUDE-STATISTIQUE.md | KEEP | Restrictions de robustesse ; REC-05 |
| CONFORMITE.md | KEEP | Confidentialité ; aucune extension de collecte |
| CHANGELOG.md | KEEP | Historique intact, nouvelles entrées seulement |
| PLAN-AUDIT-OVERLAP.md | ADAPT | Plan directeur ; sections Y2K contextualisées ; vérifier état C3.3/OPT |
| ART_DIRECTION.md / UI_DESIGN_SYSTEM.md | ARCHIVE logique | Déjà historiques ; conserver contenu et liens |
| PLAN-REFONTE-V2.md / PACK-REPRISE-CLAUDE.md | REVIEW | Rapport OPT les cite ; vérifier versions originales avant déplacement ou mise à jour |
| README.md et guides | KEEP | Corriger uniquement références devenues fausses |
| captures-c0/ et archives/ | KEEP | Baseline historique ; vérifier liens sans effacer |
| orchestrateur et hooks | ADAPT différé | Un chemin via DESIGN ; REC-07/08 ; même PR de procédure |
| Control Center | ADAPT différé | Vue dérivée SUIVI/IDEES ; registre même PR ; REC-09 |
| app/src/dev et styles | REVIEW | Hors périmètre documentaire ; pas de suppression ni de migration maintenant |

## Règles à préserver ou à examiner (OPT §5)

| Règle ancienne | Traitement |
|---|---|
| Fond sombre, nébuleuse, verre sombre, cyan actif | Remplacer progressivement par F03/Chromatic Toys ; conserver état actuel jusqu'au lot validé |
| Inter / JetBrains Mono | Cible Bricolage Grotesque / Manrope ; conserver chiffres tabulaires et lisibilité |
| Sidebar toujours sombre | Cible adaptative ; vérifier décision SUIVI avant levée explicite |
| Canvas 3D uniquement Carte | REVIEW : aucune extension hors Carte autorisée par OADS seul |
| Planètes sans anneaux, cinq formes, photo | REVIEW : cible sphérique, anneaux décoratifs ; arbitrer explicitement les écarts avant implémentation |
| Arcs entre chaînes, jamais vers Twitch | KEEP : honnêteté analytique |
| Une chaîne = une planète | KEEP pour Carte actuelle ; vérifier portée des nouvelles représentations |
| Contrastes 4,5:1 / 3:1, cibles 48 mobile / 36–40 bureau | KEEP ; ne pas abaisser par tokens candidats |
| Focus, clavier, notes accessibles, repli opaque | KEEP |
| prefers-reduced-motion | KEEP ; OMS doit respecter l'exigence actuelle |
| Mobile 320 et 390 px | KEEP ; tests OPT-T1 |
| Une source une teinte, alertes | KEEP principe ; palette à tester |
| Odomètre, impulsion 600 ms | REVIEW ; spécifié mais non acquis selon OPT |
| Sphère de flux | BLOCKED ; prototype isolé, critères existants dont 55 fps/100 planètes et file:// à préserver |
| Impression sombre | REVIEW ; exports à spécifier sans perte |
| HTML unique, données, confidentialité, fonctionnalités | KEEP non négociable |
| Lots réversibles, captures, validation propriétaire | KEEP |
| Blender, Three.js, Higgsfield | REVIEW outil ; KEEP devis/accord N2 et prototype |
| Y2K, prototypes et anciennes palettes | ARCHIVE logique ; aucune réactivation automatique |

Les statuts REPLACE/ARCHIVE n'autorisent ni suppression ni déplacement. Les seuils existants restent applicables jusqu'à décision explicite contraire.
