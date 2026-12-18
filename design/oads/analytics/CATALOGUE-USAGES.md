# Catalogue d'usages analytiques
Sources : REC-05, dictionnaire CALCULS §3 et registre S4. Les usages sont candidats ; « existant » signifie documenté, pas testé ici.

| ID | Domaine / usage | Source ou fonction documentée | Limite / décision |
|---|---|---|---|
| OAS-04a | Audience live, moyenne, pic | snaps | échantillons ~2 min, pic observé, sièges réseau ≠ personnes |
| OAS-04b | Actifs distincts | presence, daily_hll / period_reach | exact détail, estimé historique ; périmètre activité réseau non filtré |
| OAS-04c | Net Reach / cannibalisation | Rosters, period_reach | union non recomposable par lots, 30 chaînes, sous 3 % libellé existant |
| OAS-05a | Recouvrement directionnel | presence, daily_overlap_matrix | part ligne ≠ part plus petite ; personnes-jours historiques |
| OAS-05b | Chevauchement sur durée | overlap-days | médianes journalières, minimum 7 jours selon définition |
| OAS-05c | Réseau / centralité | S2/S3 | instables ; pas de classement ou comparaison interdite |
| OAS-06a | Flux et destinations | switches, daily_switches_rollup | passages observés, pas de personnes uniques ni causalité |
| OAS-06b | Fidélité | channel_stickiness | seuil 200 personnes-jours ; F2 jours actifs moyens distinct et non jugeable |
| OAS-07a | Participation | minutes, snaps, rollups | P1 sans rang/comparaison ; P3 peut dépasser 100 % et non jugeable |
| OAS-07b | Réactions et interactions | kind_react, kind_inter, kind_total | catégories de messages, pas état psychologique |
| OAS-07c | Modération | events, minutes | taux à partir de 200 messages, null ≠ zéro |
| OAS-07d | Mots et emotes | words | pas de texte brut ni profil individuel |
| OAS-08a | Historique | daily_streamer_rollup, daily_network_rollup | jours terminés, couverture et changement de roster |
| OAS-08b | Rythme | channels_rhythm | 7 dernières lignes ≠ 7 jours calendaires ; ne pas assimiler à C5 |
| OAS-08c | Live / gel / historique | contexte ODVS | gel de consultation ≠ arrêt collecte ; playback avancé suspendu |
| OAS-09a | Variations C1/C2 | étude S4 | C2 variante propre non jugée ; pas de classement hausse avant date et validation |
| OAS-09b | Heures C5 | snaps / rollups | période seulement, pas rythme habituel |
| OAS-09c | Raids I1/I2 | raid_events, raid_bilan | comptes I1, médiane I2 avec seuil 5, ni hausse ni baisse |
| OAS-09d | Followers, clips, jeux | chan_meta, clips, métadonnées | ne pas attribuer une évolution à une cause |

## Recherche différée
Scores de santé, prédiction de croissance, segmentation silencieux/actifs exhaustive, causalité des raids, parcours individuels et comparaisons multi-plateformes : non autorisés, données ou validation insuffisantes. Conserver comme questions éventuelles, pas comme backlog d'implémentation. Les fonctions existantes ne sont pas supprimées par ce catalogue.
