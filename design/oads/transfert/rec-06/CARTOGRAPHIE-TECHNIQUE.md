# REC-06.01–02, 07–08 — Cartographie technique

Statut : restitution documentaire candidate, aucune implémentation autorisée. Référence OPT : commit 9a92b27, dossier OPT §2, §10–12 et annexe B ; app/CLAUDE.md et app/LISEZMOI.md de la restitution. Les constats de code sont rapportés par OPT, non revérifiés dans app/src (exclu de l’archive). Les propositions ci-dessous ne remplacent pas les règles existantes.

| Couche | Référence OPT | Traitement |
|---|---|---|
| React 19 / Vite / Tailwind v4 | §2.1 | KEEP |
| HTML unique | app/CLAUDE, vite-plugin-singlefile, scripts/publier.mjs | KEEP, jamais éditer le HTML généré |
| Données et calculs | src/legacy/legacy.js, 3065 lignes selon OPT | KEEP |
| Pont React | bridge.ts, CustomEvent legacy:xxx, stores useXxxData | KEEP / auditer |
| Carte | legacy.js:992–1556, SVG/DOM, commandes mount, mapAction | KEEP |
| Images planètes | lib/planet.ts, Canvas, cache, data-planet | ADAPT |
| Fond | galaxy.tsx, deux images et parallaxe | ADAPT |
| UI | components/ui, pages, charts LineChart/BarChart, lineSpec | Réutiliser |
| Exports | share-dialog.tsx, report.ts, roster-report.ts, rapport-mensuel.mjs | ADAPT |
| Three.js | ^0.187, dev/art-lab/Soft3DScene.tsx uniquement selon OPT | Prototype isolé |
| Collecteur / SQL / Supabase | hors périmètre | KEEP |

## Contrat de frontière candidat
Les données restent calculées par le legacy et transmises par les événements existants. Un adaptateur de rendu éventuel reçoit des valeurs et identifiants déjà calculés ; il ne crée ni deuxième source de métriques ni requête réseau. Inventorier payloads, abonnements, cycle de montage et commandes avant de choisir une interface TypeScript. Préserver data-open, data-goto, éléments cachés #period/#langSeg, HUD data-hud-zone, montage de l’accueil avec dashboard inert. Vérifier absence de section React et classe av sur images conformément à app/CLAUDE.

Contexte partagé candidat : sélection, période, langue, filtres appliqués, état temporel, préférences et caméra locale. Distinguer sélection et filtrage ; aucun filtre silencieusement perdu. Réutiliser les stores existants avant d’en créer. Les préférences et la restauration de contexte nécessitent inventaire de stockage et tests de compatibilité. Ne pas dupliquer le moteur ou déplacer les calculs dans React.
