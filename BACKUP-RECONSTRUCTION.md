# Sauvegarde et reconstruction — Overlap

Dernière vérification : 30 novembre 2026. Document de suivi, sans export de secrets.

## État de référence

- Dépôt: `butturflom/Twitch-collecteur`, branche `main`.
- Schéma source principal: `schema.sql` (script cumulatif pour installation et mise à jour; ne constitue pas un snapshot complet des données).
- Projet Supabase: `cdjqusxkfpwjilgorizo`.
- Migrations enregistrées dans Supabase: 19 (voir la liste ci-dessous).
- Collecteur observé: version 1.6.14, rétention présence 1 jour, minutes 7 jours, événements 3 jours, snapshots 3 jours, taille déclarée 261 MB.
- Cron confirmé: rollup 03:30 UTC, HLL 03:40 UTC, recovery 04:00 UTC.

## Migrations inscrites en base

| Version | Nom |
|---|---|
| 20261118174941 | twitch_overlap_schema |
| 20261118182519 | message_kinds |
| 20261118204813 | chan_meta_clips |
| 20261118212819 | collecteur_1_3_code_tableau_taille_base |
| 20261118220548 | collecteur_1_3_1_lots_idempotents |
| 20261119000014 | schema_1_4_1_fusion_minutes |
| 20261119012234 | schema_1_5_changements_de_stream |
| 20261120000604 | cleanup_retention_reglable |
| 20261122021810 | cleanup_par_paquets |
| 20261125114405 | channel_stickiness |
| 20261125124418 | channels_rhythm |
| 20261127151120 | fidelite_partants_distincts |
| 20261127195636 | r3_actifs_et_pic_par_jour |
| 20261127202351 | r4_historique_des_lives |
| 20261129015830 | p3bis_bilan_des_raids |
| 20261129154044 | p4_raid_en_double |
| 20261129235937 | menage_index_doublons |
| 20261130000125 | p4_ingest_raid_et_droits_publics |
| 20261130014006 | restrict_processing_health_access |

## Points de dérive à résorber

- Le script `schema.sql` est cumulatif et documente certaines opérations, mais la migration `menage_index_doublons` ainsi que des ajustements de fonctions/RPC effectués directement dans le SQL editor doivent être comparés précisément au registre des migrations.
- La version optimisée de `run_daily_overlap_rollup(date)`, la fonction de récupération `recover_daily_processing(integer)`, la vue et table de suivi de traitement ainsi que leurs droits doivent être exportés et reconstitués dans des scripts versionnés si leur définition n'est pas déjà entièrement inscrite dans le registre.
- Les définitions et grants des fonctions sensibles, les policies RLS, triggers, indexes, vues, séquences, extensions, cron jobs et paramètres doivent faire l'objet d'un inventaire SQL reproductible.

## Plan de sauvegarde (à exécuter/valider)

1. Exporter le schéma (DDL) avec un outil client Supabase/Postgres ou l'export CLI; inclure les policies, fonctions, vues, triggers, séquences, indexes et grants.
2. Versionner le schéma exporté dans un dossier de sauvegarde séparé, avec date et empreinte de fichier; ne pas inclure les clés API, secrets, codes du tableau de bord, données personnelles ou empreintes viewer.
3. Exporter séparément les données analytiques qui doivent être conservées (tables rollups, historiques et configuration non secrète) en évaluant leur volume et les règles de confidentialité. Ne pas exporter les données brutes viewer par défaut.
4. Archiver les migrations et fichiers source du collecteur/dashboard sur GitHub.
5. Obtenir une sauvegarde externe indépendante de Supabase (la disponibilité des sauvegardes dépend du plan et de la configuration); vérifier que la sauvegarde est récupérable et non seulement présente.
6. Préparer un projet de test ou environnement isolé et reconstruire à partir des exports; tester les fonctions, ACL/RLS, cron, ingestion et agrégations sans toucher au projet production.
7. Établir un runbook de restauration, consigner les résultats et ne procéder à aucune restauration production sans autorisation explicite.

## État de réalisation

- [x] Inventaire initial des migrations Supabase.
- [x] Dépôt source repéré et `schema.sql` disponible.
- [x] Cron et rétention observés.
- [ ] Export DDL complet, vérifié et archivé.
- [ ] Export des données historiques sélectionnées.
- [ ] Copie externe de sauvegarde indépendante.
- [ ] Reconstruction de test réussie.
- [ ] Runbook final et preuve de restauration.

Ce document ne prétend pas qu'une sauvegarde ou une restauration est déjà réalisée.

## Résultats complémentaires (30/11/2026)

### RLS / lecture du tableau de bord

- 21 policies de lecture `SELECT` recensées sur les tables publiques concernées; elles ciblent `anon` et `authenticated` et conditionnent l'accès à `board_ok()`.
- Aucun policy d'écriture n'a été recensé dans cet inventaire.
- `private_settings`, `ingested_batches`, `daily_processing_status` et la vue de suivi de traitement sont exclus de la lecture publique; les grants de la couche de suivi ont été révoqués et vérifiés auparavant.

### Fonctions SECURITY DEFINER vérifiées

- Toutes les fonctions SECURITY DEFINER examinées configurent `search_path=public, pg_catalog`.
- `check_board_code` est exécutable par postgres seulement.
- `board_ok`, `add_channels`, `remove_channels` et `flows_by_day` sont accessibles à `anon`, `authenticated`, `service_role`; les fonctions mutantes contrôlent le code du tableau.
- `forget_user` et `rebuild_bloated_rev_indexes` sont réservées à postgres/service_role.
- `ingest`, `ingest_raid`, `set_board_code`, `cleanup` et `db_size_mb` restent service_role/postgres seulement (vérification précédente).

Ces résultats sont un inventaire ciblé, pas un audit complet des accès indirects, des appels API, ni des secrets ou appareils clients.
