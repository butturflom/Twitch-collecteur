# Overlap — reconstruction / état de l'inventaire PostgreSQL

> Snapshot d'inventaire consulté directement sur le projet Supabase le 30 novembre 2026. Ce document est un relevé de catalogue, **pas un dump PostgreSQL restaurable** et ne contient aucune donnée utilisateur, aucun secret, ni les valeurs de paramètres privés.

## Inventaire constaté

- Schéma `public`: tables analytiques et opérationnelles, vue `daily_processing_health`, séquences.
- 28 fonctions listées dans le schéma public lors de la consultation.
- RLS active sur les tables publiques observées; vue `daily_processing_health` sans RLS (droits d'accès à la vue précédemment révoqués et vérifiés).
- Policies SELECT visibles sur 21 tables, destinées à `anon` et `authenticated`, condition `board_ok()`.
- Aucun trigger visible dans `information_schema.triggers` lors de la consultation.
- Indexes catalogués (clés primaires, indexes de recherche, indexes de révision et uniques).
- Séquences: `events_id_seq`, `raid_events_id_seq`, `rev_seq`, `rosters_id_seq`.
- Une vue : `daily_processing_health`.

## Limites et risques

- Les 19 migrations répertoriées ne constituent pas encore une preuve d'une reconstruction identique à la base actuelle. Les modifications SQL directes doivent être réconciliées.
- Cet inventaire de catalogue n'exporte pas les données, valeurs de séquences, paramètres Supabase, secrets, cron, extensions, rôles globaux ni configurations réseau.
- Aucun export externe indépendant, aucune reconstruction ni restauration n'est attesté à ce stade.
- Les données brutes de présence ont une rétention courte; les données purgées ne peuvent pas être reconstituées intégralement à partir des agrégats.

## Plan d'exécution

1. Obtenir un export schema-only fiable avec PostgreSQL `pg_dump --schema-only` depuis une connexion directe ou pooler (version compatible), excluant les secrets et paramètres.
2. Comparer ce dump avec les 19 migrations, identifier chaque dérive, puis produire des migrations correctives ordonnées.
3. Produire une copie indépendante: dump schema + data (avec politique de confidentialité et rétention), et sauvegarder également les artefacts non-SQL nécessaires. Chiffrer avant stockage.
4. Reconstruire dans un environnement isolé sans toucher production, puis comparer objets, contraintes, index, policies, grants, fonctions et contrôles fonctionnels.
5. Formaliser le runbook, les rôles, les contrôles de validation et les délais de restauration.

## Capture des objets à recontrôler

- Tables, colonnes, types, defaults, contraintes et relations
- Indexes, policies, triggers et grants
- Fonctions et signatures, propriétaires, security-definer, search_path
- Vues et dépendances
- Séquences et état courant (valeurs)
- Extensions, schémas non-public, cron/jobs, paramètres non-secrets
- Migrations et drift
- Export et restauration de données

## Sécurité

Ne jamais versionner le code du board, ses hashes, tokens, clés Supabase, credentials PostgreSQL, données de chat/viewers ou dumps non expurgés dans le repository Git.
