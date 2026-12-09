-- ============================================================
-- CRON JOB : Exécution quotidienne du rollup d'overlap
-- ============================================================
-- À planifier dans pg_cron (Supabase) ou via un worker externe
-- Exécution recommandée : tous les jours à 04:00 (heure de Paris)
-- pour que la journée précédente soit complète

-- 24/11/2026 : APPLIQUÉ en production (pg_cron 1.6, job n° 1). À rejouer tel quel si la base est recréée ;
-- cron.schedule avec le même nom remplace le job existant.
create extension if not exists pg_cron with schema pg_catalog;

-- Job quotidien : rollup de la veille (jour de Paris). 03:30 UTC = 04:30 Paris l'hiver, 05:30 l'été : la veille est terminée,
-- et ses présences sont encore en base (cleanup() garde d >= aujourd'hui - joursPresence, joursPresence >= 1).
select cron.schedule('daily-overlap-rollup', '30 3 * * *', $$ select run_daily_overlap_rollup(); $$);

-- 25/11/2026 : APPLIQUÉ en production (job n° 2). Esquisses HyperLogLog de la veille (voir schema.sql, build_daily_hll) : 10 minutes
-- après le rollup, pour compter des viewers uniques sur 7, 30 ou 90 jours (period_reach).
select cron.schedule('daily-hll', '40 3 * * *', $$ select build_daily_hll(to_char((now() at time zone 'Europe/Paris')::date - 1, 'YYYY-MM-DD')); $$);

-- 02/12/2026 : APPLIQUÉ en production (job n° 3), fenêtre ramenée de 7 à 1 jour pour l'aligner sur la rétention de `presence` (1 jour).
-- Récupération : à 04:00 UTC, après le rollup (03:30) et les esquisses (03:40), recalcule la veille si ses lignes manquent et que
-- `presence` existe encore (voir schema.sql, recover_daily_processing). cron.schedule avec le même nom met à jour le job existant.
select cron.schedule('daily-overlap-recovery', '0 4 * * *', $$select public.recover_daily_processing(1);$$);

-- 09/12/2026 (L7b, stockage durable, option B) : À APPLIQUER en production par l'utilisateur : pas encore appliqué. Prérequis : schema.sql
-- rejoué en entier (il crée rebuild_bloated_indexes). Reconstruction nocturne des index gonflés de presence, events, clips et snaps
-- (les index de presence passent de 35 Mo à 76 Mo en 4 jours ; voir schema.sql pour la cause supposée, le seuil et les limites).
-- Horaire : 04:30 UTC, après les trois jobs ci-dessus (03:30, 03:40, 04:00 ; le dernier calcule la veille et lit presence) et à
-- 05:30 ou 06:30 à Paris, quand les chats sont calmes (supposition, non mesurée). Les présences de la veille sont déjà agrégées et le
-- ménage du collecteur les a supprimées ou va le faire : l'index est à son plus gonflé et à son plus utile à reconstruire.
-- Le collecteur envoie toutes les 30 s : un envoi bloqué par la reconstruction attend, puis repart ; s'il échoue, le lot est gardé et
-- renvoyé avec le même identifiant (rien de perdu, rien de compté deux fois).
-- UN JOB PAR TABLE, à 5 minutes d'écart : reindex index bloque les écritures de la table jusqu'à la fin de la TRANSACTION, pas de
-- l'index. Un seul job pour les quatre tables bloquerait presence pendant la reconstruction de tous les index de toutes les tables.
-- La table la plus écrite (presence) passe en premier, seule : sa durée de blocage est celle de ses seuls cinq index, NON MESURÉE
-- (à mesurer au premier passage, voir « Vérification » plus bas). Les autres tables sont écrites moins souvent.
-- cron.schedule avec le même nom met à jour le job existant : rejouable.
select cron.schedule('daily-index-rebuild',        '30 4 * * *', $$ select public.rebuild_bloated_indexes(8, 'presence'); $$);
select cron.schedule('daily-index-rebuild-events', '35 4 * * *', $$ select public.rebuild_bloated_indexes(8, 'events'); $$);
select cron.schedule('daily-index-rebuild-clips',  '40 4 * * *', $$ select public.rebuild_bloated_indexes(8, 'clips'); $$);
select cron.schedule('daily-index-rebuild-snaps',  '45 4 * * *', $$ select public.rebuild_bloated_indexes(8, 'snaps'); $$);

-- Vérification du job d'index (le lendemain du premier passage) :
-- select j.jobname, d.status, d.start_time, d.end_time - d.start_time as duree, d.return_message
--   from cron.job_run_details d join cron.job j on j.jobid = d.jobid
--  where j.jobname like 'daily-index-rebuild%' order by d.start_time desc limit 8;
--   attendu : status = succeeded ; duree = le blocage des écritures de la table au plus (à noter, c'est la mesure manquante).
-- Taille des index avant/après (à lancer la veille puis le lendemain, comparer) :
-- select t.relname as nom_table, i.relname as nom_index, round(pg_relation_size(i.oid) / 1048576.0, 1) as mo
--   from pg_index x join pg_class i on i.oid = x.indexrelid join pg_class t on t.oid = x.indrelid
--  where t.relnamespace = 'public'::regnamespace and t.relname in ('presence', 'events', 'clips', 'snaps')
--  order by t.relname, pg_relation_size(i.oid) desc;
-- Retirer un job : select cron.unschedule('daily-index-rebuild'); (idem pour -events, -clips, -snaps).

-- Exécution manuelle pour une date précise (sans effet si les présences de ce jour ont déjà été purgées)
-- select run_daily_overlap_rollup('2026-11-23'::date);

-- Rattrapage : seuls les jours dont les présences sont encore en base sont recalculés, les autres rollups sont gardés.
-- select backfill_daily_rollup(7);

-- Historique des exécutions du job
-- select status, start_time, end_time, return_message from cron.job_run_details order by start_time desc limit 10;

-- Vérification : voir les derniers rollups exécutés
-- select d, count(*) as nb_paires from daily_switches_rollup group by d order by d desc limit 10;
-- select d, count(*) as nb_streamers from daily_streamer_rollup group by d order by d desc limit 10;
-- select d, count(*) as nb_paires from daily_overlap_matrix group by d order by d desc limit 10;

-- ============================================================
-- REQUÊTES POUR LES PÉRIODES 30j / 90j (agrégats à la volée)
-- ============================================================

-- Switches agrégés sur 30 jours
-- select a, b, sum(viewers) as viewers_30j, sum(switches) as switches_30j
-- from daily_switches_rollup
-- where d >= to_char(now() - interval '30 days', 'YYYY-MM-DD')
-- group by a, b
-- order by switches_30j desc;

-- Switches agrégés sur 90 jours
-- select a, b, sum(viewers) as viewers_90j, sum(switches) as switches_90j
-- from daily_switches_rollup
-- where d >= to_char(now() - interval '90 days', 'YYYY-MM-DD')
-- group by a, b
-- order by switches_90j desc;

-- Streamers agrégés sur 30 jours
-- select c, sum(unique_chatters) as chatters_30j, sum(total_messages) as msgs_30j,
--        sum(minutes_live) as min_live_30j, max(peak_viewers) as peak_30j,
--        avg(avg_viewers)::int as avg_viewers_30j
-- from daily_streamer_rollup
-- where d >= to_char(now() - interval '30 days', 'YYYY-MM-DD')
-- group by c
-- order by chatters_30j desc;

-- Overlap matrix agrégée sur 30 jours
-- select a, b, sum(shared_viewers) as shared_30j, sum(a_only) as a_only_30j, sum(b_only) as b_only_30j
-- from daily_overlap_matrix
-- where d >= to_char(now() - interval '30 days', 'YYYY-MM-DD')
-- group by a, b
-- having sum(shared_viewers) > 0
-- order by shared_30j desc;

-- Overlap matrix agrégée sur 90 jours
-- select a, b, sum(shared_viewers) as shared_90j, sum(a_only) as a_only_90j, sum(b_only) as b_only_90j
-- from daily_overlap_matrix
-- where d >= to_char(now() - interval '90 days', 'YYYY-MM-DD')
-- group by a, b
-- having sum(shared_viewers) > 0
-- order by shared_90j desc;