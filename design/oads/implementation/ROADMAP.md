# IMP-09–12,14 — Roadmap commune candidate
Le CSV adjacent est une vue de transfert, pas un registre concurrent ni un import automatique. Les IDs OPT/ENV existants sont conservés ; TR-03.10 est un identifiant proposé. Les dépendances sont une séquence prudente, à réconcilier avec SUIVI et les décisions courantes. Les lots ENV ne bloquent pas la construction documentaire ; leurs corrections nécessaires au routage et à la sécurité doivent être évaluées avant les missions concernées.

## Portes
| Porte | Avant | Décision attendue |
|---|---|---|
| G0 proposée | T2 | sauvegardes et référence examinées, exceptions isolées et acceptées |
| G1 existante | T3 | OADS recevable, ATT-13, contradictions et roadmap validées |
| G2 proposée | T4 | autorité documentaire unique, procédures cohérentes |
| G3 proposée | T5 | alias sans régression, choix pilote et budget |
| G4 proposée | T6 | prototype accepté sur écran, tests et retour arrière |
| G5 proposée | chaque page/lot suivant | preuve du lot précédent et autorisation du suivant |
| G6 proposée | T11 clôture | audit final, anomalies et exceptions visibles |

Les portes ne remplacent pas les niveaux N0–N3. Une fusion, une publication, un accès réel ou un déploiement exigent les autorisations existantes. Aucun lot suspendu n'est réactivé par cette roadmap.

## Pilote à arbitrer
| Option | Atout | Risque |
|---|---|---|
| Réglages | faible exposition analytique, tokens et contrôles | peu représentatif du produit |
| Par chaîne | données et composants existants, périmètre borné | restrictions analytiques et états historiques |
| Community Inspector | cible produit prioritaire, plusieurs dimensions | dépendances transversales et risque de périmètre neuf |

Recommandation candidate : Par chaîne comme premier pilote visuel, Community Intelligence comme priorité produit distincte ; comparer sur inventaire réel avant décision. Pas de nouvelle page imposée. Carte non retenue comme premier pilote conformément à OPT.

## Séquence
T4 : alias à valeurs inchangées ; T5 : prototype isolé ; T6 : intégration réversible ; T7 : une page par lot, ordre à décider après pilote ; T8 : comparaison Canvas/Three.js sans remplacement automatique ; T9 : exports et vitrine sans publication implicite ; T10 : identité si assets validés ; T11 : audit. Les échéances de données indépendantes restent régies par SUIVI, sans autorisation SQL supplémentaire. Ne pas modifier les calculs, le collecteur, Supabase ou schema.sql dans les lots visuels.

## ENV
ENV-A : correction B02 proposée, trois répétitions, contrôles B04/B06/B07/B09, A-09 ; objectif brut −15 % non atteint, −7,5 % rapporté, −23,9 % sur part contrôlable. ENV-B : A-05/A-08/A-10, C12, B03 après PR 248, pas de design system concurrent. ENV-C : A-06a/b/c et A-07 registre, regroupement dynamique et conventions sans changement de schéma présumé. ENV-D : A-07 local, A-11/A-12 inventaire seulement. ENV-07/08/09 sont les identifiants validés selon CORRESPONDANCE-ENV ; REC-07/08/09 alias historiques. Pas de A-03. Clôture OPT et ENV-A.1 non confirmées.
