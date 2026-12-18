# Validation Analytics — scénarios candidats
Tous NOT RUN. Réutiliser les tests REC-04/05/06 et OMS ; les scénarios ci-dessous complètent la recette, sans prétendre à une couverture exhaustive.

| ID | Entrée / action | Attendu |
|---|---|---|
| AN-01 | A=100 B=200 communs=20 | parts 20/10 %, épaisseur 20 %, union 280 |
| AN-02 | dénominateur nul | aucune part inventée |
| AN-03 | 1 personne sur 3 jours | 3 personnes-jours, 1 unique si identifiants compatibles |
| AN-04 | 31 chaînes historiques | limite documentée 30, pas union par lots |
| AN-05 | cannibalisation estimée 2 % | libellé moins de 3 % |
| AN-06 | paire-jour avant 12/12 à 50 % puis 51 % | seul 51 % marqué probable selon règle historique |
| AN-07 | paire-jour à partir du 12/12 | pas de marquage par cette heuristique historique |
| AN-08 | activité 7 jours avec chaîne retirée | périmètre réseau collecté et exception du jour affichés |
| AN-09 | P1 tri et changement période | pas de classement ni comparaison P1 |
| AN-10 | C2 variante propre | ne pas hériter du verdict variante sans exclusion |
| AN-11 | I2 quatre raids puis cinq | seuil respecté, pas hausse/baisse |
| AN-12 | modération 199 puis 200 messages | taux absent puis admissible selon couverture |
| AN-13 | donnée absente vs zéro mesuré | états distincts |
| AN-14 | passage observé | pas de trajectoire individuelle inventée |
| AN-15 | changement ODVS | même valeur et contexte compatible |
| AN-16 | filtre incompatible | signalement et restauration |
| AN-17 | export petit effectif | masquage et absence de déduction indirecte selon CALCULS |
| AN-18 | 7 dernières lignes non contiguës | ne pas libeller 7 jours calendaires |
| AN-19 | journées écartées | nombre visible avec chiffre |
| AN-20 | gel et reprise | collecte non modifiée, fraîcheur explicite |

Preuves attendues : fixture versionnée, valeur attendue indépendante, résultat observé, version du code, environnement, capture si utile, verdict et limites. Tests réels et PGlite seulement sous autorisation applicable. OPT-T1 ne valide pas ces scénarios nouveaux.
