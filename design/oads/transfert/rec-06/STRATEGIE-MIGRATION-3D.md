# REC-06.04–06 — Stratégie 3D

Statut : restitution documentaire candidate, aucune implémentation autorisée. Référence OPT : commit 9a92b27, dossier OPT §2, §10–12 et annexe B ; app/CLAUDE.md et app/LISEZMOI.md de la restitution. Les constats de code sont rapportés par OPT, non revérifiés dans app/src (exclu de l’archive). Les propositions ci-dessous ne remplacent pas les règles existantes.

Correction de vocabulaire : la Carte actuelle est un moteur SVG/DOM, avec images de planètes produites par Canvas ; ce n’est pas un moteur WebGL en production (OPT annexe B.1). Three.js est documenté uniquement dans Art Lab. La sphère de flux reste spécifiée, non implémentée.

## Options à comparer, sans choix définitif
| Option | Avantage | Risque | Preuve requise |
|---|---|---|---|
| A — SVG/DOM + Canvas amélioré | Réutilisation maximale, faible migration | Profondeur immersive limitée | lisibilité, 100 planètes, poids |
| B — rendu Three.js isolé sur données communes | immersion réelle sans remplacer le calcul | GPU, picking, synchronisation | parité, mémoire, fallback |
| C — remplacement du moteur | liberté spatiale | perte des interactions, régression majeure | nouvelle autorisation, justification A/B insuffisantes |

B est une piste de prototype, pas une décision de remplacement. Garder A comme référence et alternative. Tester une scène statique puis sélection, liens, labels, rafraîchissement, zoom, HUD, retour 2D et perte de contexte WebGL. Aucune animation permanente imposée. Le rayon live documenté dans REC-05 reste la référence ; perspective et taille apparente à vérifier. Anneaux décoratifs, halo de sélection distinct ; aucun Bean individuel inventé. Tester instancing/LOD uniquement si utile ; ne pas dégrader les valeurs analytiques.

## Blender
app/LISEZMOI décrit planetes.py (graines fixes, PNG 160 px, manifeste), construire.mjs (HTML autonome), mesurer.mjs (Chrome). Reproductibilité rapportée : Blender 5.3.0, environ 22 s, PNG identiques. Aucun .blend/.glb/.gltf versionné selon OPT. Les PNG R5 ne sont plus importés. Les chemins cités dans app/CLAUDE et LISEZMOI diffèrent : vérifier emplacement réel avant exécution. Ne jamais écraser assets/planetes sans accord.

Pipeline candidat : copie isolée → inventaire licences et sources → prototype cinq matériaux / sphère / Bean faceless → export PNG ou glTF selon option → mesure taille, textures, géométrie, rendu et intégration hors ligne → validation. Conserver graines, versions, paramètres, hash, provenance et fichiers sources. Pas de nouveau plugin, compression ou format imposé.
