# Contrat candidat de non-régression

Avant chaque lot : fixer commit, fixture synthétique, période, source, fuseau, filtres, sélection et viewport; enregistrer état avant/après, valeurs exactes, notes, captures, résultats et écarts. Aucun accès Supabase réel. Tests à exécuter par Claude Code après autorisation.

| ID | Scénario minimal | État |
|---|---|---|
| NR-F01 | Recharger puis vérifier le comportement de première visite | Non exécuté |
| NR-F02 | Même jeu de données, mêmes relations et sélection | Non exécuté |
| NR-F03 | Modifier constellation, vérifier périmètre et absence de recommandation si source indisponible | Non exécuté |
| NR-F04 | Comparer événements et états vides | Non exécuté |
| NR-F05 | Image HD sans lien base ni données brutes | Non exécuté |
| NR-F06 | Comparer chiffres, périodes et notes de périmètre | Non exécuté |
| NR-F07 | Dénominateurs, filtres et unités inchangés | Non exécuté |
| NR-F08 | Comparer directions, fenêtres et observations | Non exécuté |
| NR-F09 | Comparer groupe, période et estimation | Non exécuté |
| NR-F10 | Comparer contenu et confidentialité des exports | Non exécuté |
| NR-F11 | Comparer valeurs et disponibilité historique | Non exécuté |
| NR-F12 | Respecter restrictions statistiques et états indisponibles | Non exécuté |
| NR-F13 | Comparer population et effet médian sans causalité ajoutée | Non exécuté |
| NR-F14 | Vérifier agrégats, aucun texte brut | Non exécuté |
| NR-F15 | Tri participation par viewers moyens, notes et seuils conservés | Non exécuté |
| NR-F16 | Comparer liste et états vides; contrôles exacts à inventorier | Non exécuté |
| NR-F17 | Tester sur fixture, jamais sur configuration réelle sans autorisation | Non exécuté |
| NR-F18 | Tester horodatage, source, actualisation et build local | Non exécuté |
| NR-F19 | Comparer chiffres, pagination et notes sur fixture | Non exécuté |
| NR-F20 | Aucune donnée réelle, aucun appel réseau interdit; ne pas publier | Non exécuté |

## Transversal
Tester clavier, focus, réduction du mouvement, 320/390 px, chargement, erreur, vide, zéro/inconnu, filtre incompatible, export, HTML unique. Préserver les fenêtres propres aux écrans, personnes-jours, estimations HLL, chat partagé, tri D12-3 et restrictions S4. Ne pas comparer des populations différentes.

## Porte de sortie
Chaque test applicable doit avoir une preuve reproductible; tout échec bloque le lot concerné jusqu’à arbitrage. Non exécuté et non applicable restent distincts. Aucune correction automatique. Reporter dans SUIVI et Control Center selon gouvernance existante.
