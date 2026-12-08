# Audit du Control Center, édition 0.1 (6 décembre 2026)

Archive du dossier `audit/` : livrables d'un audit documentaire fait le 06/12/2026 avec un autre outil (Codex), avant la construction de `control-center/`. Historique seulement, à ne pas mettre à jour.

Contenu : `README.md` et `CHANGELOG.md` du dossier, `reconciliation.md` (faits, contradictions et inconnues relevés dans les documents), `registre.csv` (premier registre, 50 lignes, copie de départ de `control-center/data/registry.csv`) et `validation.md` (validation des spécifications par l'utilisateur, 06/12).

**Ce qui a été retenu (9 décembre 2026, lot CC1)**
- `specifications.md` est devenu `control-center/SPECIFICATIONS.md` (avec une note : l'outil vit dans le dépôt comme vue dérivée de `SUIVI.md` et `IDEES.md`, décision D5 du 08/12).
- La règle d'état (exécution, validation produit, « rapporté » tant que non recoupé) est reprise dans `control-center/README.md` et appliquée au registre.

**Ce qui est dépassé** : le registre `registre.csv` et les lignes CC-001 à CC-012 de réconciliation (chronologie D6 à D9, accès locaux, etc.) ne correspondent plus à l'état du projet ; le registre a été réécrit le 09/12 à partir de `SUIVI.md` et `IDEES.md`. Les fichiers sont déplacés avec `git mv` : l'historique est conservé, rien n'est supprimé.
