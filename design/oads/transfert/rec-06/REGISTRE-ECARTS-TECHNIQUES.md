# REC-06 — Écarts et dépendances

Statut : restitution documentaire candidate, aucune implémentation autorisée. Référence OPT : commit 9a92b27, dossier OPT §2, §10–12 et annexe B ; app/CLAUDE.md et app/LISEZMOI.md de la restitution. Les constats de code sont rapportés par OPT, non revérifiés dans app/src (exclu de l’archive). Les propositions ci-dessous ne remplacent pas les règles existantes.

| ID | Écart | Priorité proposée | Dépendance / preuve |
|---|---|---|---|
| TEC-01 | CSS legacy indépendant | haute | T4, captures identiques |
| TEC-02 | Couleurs Canvas/exports en dur | haute | T4, tests palette |
| TEC-03 | Jetons par valeur | moyenne | mapping usages |
| TEC-04 | Thème dark fixé | haute | décision thèmes, tests surfaces |
| TEC-05 | Three.js hors build | haute | prototype et poids |
| TEC-06 | Sphère de flux absente | haute | décision et prototype |
| TEC-07 | Assets Blender non importés / chemins divergents | moyenne | inventaire sources |
| TEC-08 | Logo/Bean sans assets identifiés | moyenne | validation artistique |
| TEC-09 | Tests visuels insuffisants selon OPT | haute | OPT-T1 |
| TEC-10 | DOM legacy fragile | haute | contrats événements et fumée |
| TEC-11 | Poids HTML / polices | haute | baseline et budget T5 |
| TEC-12 | Animations historiques non implémentées | moyenne | OMS, audit code |
| TEC-13 | C12 protection Supabase | bloquant pour accès externe | REC-07/08, aucune interrogation |
| TEC-14 | Travaux locaux non fusionnés | haute | OPT-T0 |
| TEC-15 | Contexte ODVS non démontré | haute | prototype et tests REC-04/05 |
| TEC-16 | Pilote non choisi | haute | arbitrage T5 |

Tous ouverts ; priorités et identifiants proposés, pas de nouveau registre officiel. OPT R-9 à R-12, C-13 à C-15 particulièrement concernés. Aucun écart n’est une preuve de bug actuel.
