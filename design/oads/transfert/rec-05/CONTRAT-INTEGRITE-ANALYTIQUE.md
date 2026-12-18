# Contrat candidat d’intégrité analytique

> REC-05 — restitution documentaire, 17/12/2026. Sources : export OPT, `02-documentation/CALCULS.md` et `ETUDE-STATISTIQUE.md`. Aucune requête ni test applicatif exécuté. Les autorités restent les fichiers originaux ; les extraits ci-dessous sont des copies de travail, non normatives.

## Tests proposés — tous NOT RUN

| ID | Fixture / action | Attendu |
|---|---|---|
| A01 | mêmes données, période et filtres dans F/E/I | mêmes valeurs et unités |
| A02 | 6 jours terminés + aujourd’hui vs 7 terminés | fenêtres explicites, aucune fusion silencieuse |
| A03 | données manquantes, zéro mesuré, collecte interrompue | états distincts |
| A04 | actifs A=100, B=200, communs=20 (fixture fictive) | A→B 20%, B→A 10%, épaisseur historique 20% |
| A05 | passages répétés d’un auteur | distinguer passages et personnes distinctes |
| A06 | même auteur sur trois jours | trois personnes-jours, pas trois uniques |
| A07 | HLL et union de 31 chaînes | estimation et limite documentées ; pas d’union par lots |
| A08 | ratio 0,9999 | jamais 100% |
| A09 | médiane [1,2,3,10] | 2,5 |
| A10 | paire signalée chat partagé | conserver signal et règles propres à la vue |
| A11 | raid avec bilan proche de zéro | aucune hausse/baisse I2 ni causalité |
| A12 | classement P1 ou métrique instable | absent ; restrictions conservées |
| A13 | C2 variante sans exclusion | verdict non transféré à la définition propre |
| A14 | planète sélectionnée, caméra et hors ligne | encodage audience inchangé, hors ligne distinct |
| A15 | export PDF/CSV/image | période, source, limites, confidentialité et parité |
| A16 | journées écartées | nombre visible conformément à D12-3 |
| A17 | filtre de langue sur historique réseau global | périmètre réel annoncé, pas de faux filtrage |
| A18 | minutes sans message | ne pas inventer une ligne ni une durée de live |

## Clôture
Comparer les valeurs avant/après sur fixtures identiques ; référencer fonction, version, source, contexte, preuve et verdict. Aucun changement de formule, seuil, rétention, collecteur ou base. Toute divergence est enregistrée, pas corrigée automatiquement. Les tests de données réelles nécessitent les autorisations existantes.

## État des sous-chantiers
REC-05.01–08 : inventaire documentaire initial, implémentations non vérifiées. REC-05.09 : verdicts historiques repris, pas de nouveaux essais. REC-05.10–12 : correspondances et contrat candidats. Clôture conditionnée à OPT-T1, vérification du code et arbitrages S5.

