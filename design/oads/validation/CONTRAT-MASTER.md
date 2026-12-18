# IMP-01–08 — Contrat de validation transversal
Proposition v0.10, aucune autorisation d'exécution. Index de 128 scénarios existants, pas de nouveaux tests applicatifs exécutés. Les sources originales font foi ; les recouvrements ne sont pas des preuves indépendantes.

| Axe | Critère de sortie | Preuve |
|---|---|---|
| Artistique | orientations validées respectées, candidats explicitement arbitrés | captures annotées, référence DEC/VRR, accord propriétaire |
| Fonctionnel | fonctionnalités F01–F20 conservées, états et interactions applicables | NR-F, comparaison T1, tests navigation et exports |
| Analytique | mêmes entrées, populations, unités, dénominateurs, fenêtres, estimations et restrictions S4 | REC-05, AN, RG09–15, valeurs attendues et obtenues |
| Technique | TypeScript, build HTML autonome, tests existants, fumée, pas de dépendance implicite | TEC-T, logs et diff |
| Accessibilité | 4,5:1 texte normal, 3:1 éléments concernés, focus, clavier, cibles historiques 48 px mobile et 36–40 desktop selon règle applicable, 320/390 px | mesures sur surfaces réelles, clavier, lecteur d'écran, appareil réel |
| Performance | seuil historique 55 FPS à 100 planètes à vérifier sur matériel comparable ; objectifs 60/30 FPS et LCP/INP/CLS candidats | traces, répétitions, budget HTML à fixer T5 |
| Motion | interruption, reduced motion, aucune perte d'information ou fausse variation | OMS, RG07, enregistrements et tests |
| Confidentialité | démo fictive, aucun accès réel non autorisé, exports sans données brutes interdites | inspection, réseau, contrôle des fichiers |
| Réversibilité | lot isolé, baseline intacte, restauration testée | diff, procédure et essai isolé |

## Exécution
Fixer commit, fixture, fuseau Paris, fenêtre, filtres, viewport, navigateur, matériel, cache et version des règles. Exécuter uniquement les tests applicables autorisés. Comparer les chiffres indépendamment des pixels. Pour les captures, justifier les masques et tolérances ; ne pas masquer une régression. Pour les performances, répéter au moins trois fois selon REC-06, publier médiane et dispersion. Tester file:// sur le HTML généré, pas seulement le serveur de développement. Aucun accès Supabase réel sans accord distinct.

## Verdict
PASS = preuve reproductible du critère exact ; FAIL = écart ; PARTIAL = couverture incomplète ; BLOCKED = dépendance manquante ; NOT RUN = non exécuté ; N/A = justification écrite. Une preuve T1 ne vaut pas PASS d'un test OADS. Toute régression ou critère obligatoire non démontré bloque la sortie du lot concerné ; exception seulement explicite et compatible avec les invariants. Validation utilisateur séparée du verdict technique. Conserver preuves privées hors dépôt public. Ne pas modifier le seuil après mesure pour obtenir un PASS.

## Fiche de preuve
ID test, lot, version, commit, commande, fixture, environnement, attendu, obtenu, verdict, chemin/empreinte de preuve, limites, date, responsable, validation propriétaire. Les tests qui se recouvrent peuvent partager une preuve si les critères exacts sont tous démontrés.
