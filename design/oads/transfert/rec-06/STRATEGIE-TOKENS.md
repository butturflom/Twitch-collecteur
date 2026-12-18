# REC-06.03 — Stratégie de jetons

Statut : restitution documentaire candidate, aucune implémentation autorisée. Référence OPT : commit 9a92b27, dossier OPT §2, §10–12 et annexe B ; app/CLAUDE.md et app/LISEZMOI.md de la restitution. Les constats de code sont rapportés par OPT, non revérifiés dans app/src (exclu de l’archive). Les propositions ci-dessous ne remplacent pas les règles existantes.

Inventaire rapporté par OPT annexe B.1 : index.css 94 hex6, 113 rgba, 213 var(-- ; legacy.css 15/8/293 ; legacy.js 46/1/3 ; composants hors dev 25/28/54 ; lib 29/23/1. Ce sont des occurrences, pas des nombres de couleurs uniques. Environ 85 jetons --rgb-* / --c-* nommés par valeur ; class dark fixé.

| Consommateur | Action candidate |
|---|---|
| index.css :root / @theme | conserver point d’entrée CSS, cartographier rôles |
| legacy.css .legacy | relier par alias sans changer le rendu |
| legacy.js PAL / MAP_COL | résoudre couleurs via contrat commun |
| planet.ts / galaxy.tsx / share-dialog.tsx | passer des couleurs résolues au dessin, invalider cache si thème change |
| report.ts / roster-report.ts / rapport-mensuel.mjs | partager valeurs compatibles navigateur et Node |
| --data-* / couleurs chaînes | préserver signification et identité, vérifier contraste |
| polices | vérifier licences, poids, glyphes, chiffres tabulaires, intégration locale |

Proposition : une source versionnée de valeurs primitives et rôles sémantiques, projections CSS et JS/TS générées ou contrôlées par test. Comparer module partagé et génération statique avant choix. Canvas ne résout pas directement var(--...) comme CSS ; lire la valeur calculée côté DOM ou passer une constante résolue. SVG DOM peut utiliser CSS : ne pas généraliser la limitation Canvas.

T4 : inventorier usages → mapper anciens noms → introduire alias à valeurs identiques → relier consommateurs → vérifier captures et exports → seulement ensuite appliquer palette validée. Pas de suppression des alias avant preuve d’absence d’usage et autorisation. F03 et Chromatic Toys restent candidats pour les valeurs exactes. OTR indexe les règles OADS sans design system concurrent.
