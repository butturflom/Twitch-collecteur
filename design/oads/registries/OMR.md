# OMR — Overlap Metric Registry | TR-03.07
Index candidat de 114 lignes du dictionnaire REC-05, non dédupliquées. Une ligne peut couvrir plusieurs variantes ou compteurs ; ce nombre n'est pas le nombre de métriques uniques. Les IDs sont provisoires et ne remplacent pas P1–I2 de l'étude. CALCULS.md demeure l'autorité des formules, ETUDE-STATISTIQUE.md celle des verdicts, SUIVI.md celle des arbitrages. Les lignes sont repérées dans la copie de travail v0.7 conservée à l'identique.

## Fiche et règles
OMR-01/02 : identifiant stable par variante après rapprochement avec le code ; alias historiques conservés. OMR-03/04 : formule, source et fonction d'implémentation vérifiées. OMR-05/06 : population, dénominateur, unité, périmètre, période demandée/effective, fuseau Paris. OMR-07/08 : exactitude, estimation, couverture et verdict distincts. OMR-09/10 : restrictions d'affichage et compatibilité ODVS par variante. OMR-11/12 : fixtures, preuve, version et dépendances. Les champs null de l'index sont des tâches d'enrichissement, jamais des valeurs métier.

## Exemples de fiches de rapprochement (non nouvelles formules)
| Variante | Définition documentée | Garde-fou |
|---|---|---|
| Actifs uniques détail | empreintes distinctes dans presence | participants observés, chaînes affichées |
| Actifs historiques réseau | period_reach / daily_hll | estimation, réseau collecté, pas filtre langue |
| Pic réseau | max des sommes simultanées snaps | places simultanées, pas uniques ; minimum si relevés manquants |
| Participation P1 | auteurs/minute divisés par viewers moyens | pas de classement ni comparaison |
| Recoupement historique | personnes-jours sur journées terminées | pas uniques ; ne pas comparer au détail brut |
| Rayon planète | viewers live, règle relative existante | géométrie de sélection non quantitative |

## Restrictions
Consulter intégralement `../transfert/rec-05/REGISTRE-ROBUSTESSE.md` avant toute utilisation S4. P1/P2/C1/C2/I2 conditionnelles (C2 uniquement variante testée), S1/S2/S3/S5/C5/I1 instables (S1 provisoire), P3/F2 non jugeables. Aucun verdict robuste. D12-3 reste applicable ; dates de rejugement ne valent pas autorisation. Ne pas propager un verdict entre variantes. Les restrictions doivent être identiques dans UI, export, animation et ODVS. Les métriques existantes hors S4 ne reçoivent pas un verdict inventé.

## Routage
Chercher le libellé dans OMR-INDEX.json → lire la ligne source et ses notes de section → vérifier CALCULS.md actuel → identifier variante et code → consulter étude et décisions → choisir représentation compatible → tester. Si ambiguïté, suspendre l'usage nouveau, conserver l'existant et demander arbitrage. Aucun score composite, aucun calcul nouveau.

