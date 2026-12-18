# REC-03.09 — Exports et rapports (proposition EXT-02)
Sources : DESIGN §8 Impression ; OPT inventaire et §10, T9, R10–11, attente 12. Existant rapporté : report.ts, roster-report.ts, rapport-mensuel.mjs, share-dialog.tsx ; fond PDF sombre et palettes dupliquées. Conserver les sorties actuelles jusqu’au lot autorisé.

| Support | Cible candidate | Preuve |
|---|---|---|
| PDF roster | thème imprimable lisible, identité cohérente | pagination, tableaux, chiffres, notes et contraste |
| Rapport mensuel | mêmes rôles chromatiques que roster | parité des palettes et contenu |
| Partager cette vue | contexte et légendes conservés | image, période, filtre, provenance, confidentialité |
| Vitrine | données fictives et identité approuvée | absence de données réelles exposées, test dédié |
| Favicon/logo | variante compacte validée | lisibilité petite taille et droits |

Proposer un thème clair imprimable et un thème sombre numérique, sans les adopter. Ne pas imposer deux variantes si une suffit. OTR doit couvrir CSS, Canvas, SVG et exports ; le mécanisme de partage de constantes est à décider après audit. Préserver les valeurs, arrondis, unités, notes, périmètres et protections existants. Vérifier impression réelle et PDF, pas uniquement capture écran. Aucun export créé ni testé ici.
