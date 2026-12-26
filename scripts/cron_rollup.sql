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

-- 09/12/2026 (L7b, stockage durable, option B) : APPLIQUÉ en production (constaté le 25/12/2026, passages réussis). Prérequis : schema.sql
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

-- 09/12/2026 (L8, confidentialité) : APPLIQUÉ en production (constaté le 25/12/2026, passages réussis). Prérequis : schema.sql rejoué en
-- entier (il crée purge_rare_words et purge_board_code_attempts ; sans lui, les jobs échouent à chaque passage avec « function does not exist »).
-- Deux purges, un job chacun, à 05:00 et 05:05 UTC (06:00 et 06:05 à Paris l'hiver, 07:00 et 07:05 l'été) : après les jobs de rollup
-- (03:30 à 04:00) et la reconstruction des index (04:30 à 04:45), à un horaire où rien d'autre ne tourne.
-- 1. purge-rare-words : retire de words.w (« Mots les plus utilisés ») les mots dont le compteur est inférieur à 3, sur les jours terminés
--    (hier et avant, jamais le jour en cours). Ne touche ni les emotes, ni l'ambiance, ni les types de messages, ni les compteurs de messages.
--    Elle ne réécrit que les lignes qui changent (une nuit ordinaire : quelques lignes). LE PREMIER APPEL RATTRAPE TOUT L'HISTORIQUE
--    (jusqu'à 30 jours de lignes) : à lancer une fois à la main juste après le rejeu de schema.sql (voir plus bas), sans attendre 05:00.
-- 2. purge-board-attempts : supprime de board_code_attempts les adresses (empreintes) dont la dernière fenêtre d'essais date de plus de
--    24 h et qui ne sont pas bloquées ; un blocage en cours n'est jamais supprimé. Cette table n'est pas dans cleanup() : service_role n'y a
--    aucun droit (voir schema.sql).
-- cron.schedule avec le même nom met à jour le job existant : rejouable.
select cron.schedule('purge-rare-words',     '0 5 * * *', $$ select public.purge_rare_words(3, 1); $$);
select cron.schedule('purge-board-attempts', '5 5 * * *', $$ select public.purge_board_code_attempts(24); $$);

-- 20/12/2026 : APPLIQUÉ en production (accord de l'utilisateur du 20/12). Filet du ménage : le collecteur appelle cleanup() toutes
-- les heures par l'API, où le rôle authenticator coupe toute requête au bout de 8 s (statement_timeout). Du 17/12 vers 01:00 UTC au
-- 20/12, chaque appel a été coupé (57014, journaux Supabase) : 820 000 lignes expirées sont restées (presence 524 000 sur 700 000),
-- et la base est montée de 364 à 426 Mo. Plus le retard grossit, plus le premier paquet est long : le ménage ne se rattrape jamais seul.
-- pg_cron n'a pas cette limite de 8 s. Ce job appelle cleanup() par paquets de 20 000 lignes par table jusqu'à ce qu'il ne reste rien
-- (100 passes au plus) ; un appel sans suppression reconstruit aussi les index *_rev gonflés (voir cleanup() dans schema.sql).
-- Horaire : 04:20 UTC, après le rollup, les esquisses et la récupération (03:30 à 04:00, qui lisent les présences de la veille) et
-- avant la reconstruction des index (04:30). Les présences supprimées sont celles d'avant-hier et plus vieilles (joursPresence = 1).
-- DURÉES ÉCRITES EN DUR : 7, 1, 3, 3 (D1, SUIVI.md §8), les mêmes que les défauts du collecteur. Si config.json en change une, changer
-- aussi ce job, sinon il effacera selon les anciennes durées (une durée plus courte ici que dans config.json efface plus tôt).
-- Mesuré au rattrapage du 20/12 (rôle postgres) : 112 000 lignes en 6,7 s ; 50 000 lignes par table et par appel passent sans souci.
-- cron.schedule avec le même nom met à jour le job existant : rejouable.
select cron.schedule('daily-cleanup', '20 4 * * *', $$
  do $c$ declare n bigint; i int := 0;
  begin
    loop
      n := public.cleanup(7, 1, 3, 3, 20000); i := i + 1;
      exit when n <= 0 or i >= 100;
    end loop;
  end $c$;
$$);
-- Vérification (le lendemain) : select d.status, d.start_time, d.end_time - d.start_time as duree, d.return_message
--   from cron.job_run_details d join cron.job j on j.jobid = d.jobid where j.jobname = 'daily-cleanup' order by d.start_time desc limit 3;
--   attendu : status = succeeded. Retard restant (attendu : 0) :
--   select count(*) from presence where d < to_char(now() - interval '1 day', 'YYYY-MM-DD');
-- Retirer le job : select cron.unschedule('daily-cleanup');

-- 26/12/2026 : APPLIQUÉ en production (job n° 14). Alerte d'arrêt de la collecte (voir schema.sql, check_collector_alert ; schema.sql rejoué avant). Muette tant que
-- set_alert_url n'a pas reçu d'adresse. Toutes les 10 minutes : deux lectures d'une ligne, aucune écriture hors coupure.
-- cron.schedule avec le même nom met à jour le job existant : rejouable. Retirer : select cron.unschedule('collector-alert');
create extension if not exists pg_net with schema extensions;
select cron.schedule('collector-alert', '*/10 * * * *', $$ select public.check_collector_alert(30); $$);

-- 26/12/2026 : APPLIQUÉ en production (jobs n° 15, 16 et 17). Prérequis : schema.sql (section « Résumés par période (26/12/2026) » et build_daily_hll) rejoué avant.
-- Résumés par période, chaque nuit à 05:20 UTC (06:20 à Paris l'hiver, 07:20 l'été) : après les rollups (03:30, 03:40, 04:00), le ménage
-- (04:20), les index (04:30 à 04:45) et les purges (05:00, 05:05). DEUX passages : la veille seule à 05:20, puis les 6 derniers jours à
-- 13:20 UTC. Ce qui vient des présences ne peut se faire que pour la veille, avant minuit UTC : une nuit manquée serait perdue pour de bon,
-- le second passage la rattrape le jour même. Un passage de trop ne change rien (jamais remplacé par moins).
-- Le résultat est '' si tout va bien ; sinon les erreurs, aussi écrites dans daily_processing_status.last_error de la veille.
-- cron.schedule avec le même nom met à jour le job existant : rejouable. Retirer : select cron.unschedule('daily-periodes');
select cron.schedule('daily-periodes',   '20 5 * * *',  $$ select public.build_period_rollups(1); $$);
select cron.schedule('daily-periodes-2', '20 13 * * *', $$ select public.build_period_rollups(6); $$);

-- Retours d'un jour sur l'autre (daily_returns), à 23:30 et 23:50 UTC. Pourquoi cette heure : entre minuit à Paris et minuit UTC, presence
-- garde encore deux journées terminées (la veille et l'avant-veille) ; le premier ménage après minuit UTC supprime la plus ancienne.
-- Second passage 20 minutes plus tard pour les lots arrivés en retard ; une valeur n'est jamais remplacée par moins.
-- Retirer : select cron.unschedule('daily-retours');
select cron.schedule('daily-retours', '30,50 23 * * *', $$ select public.build_daily_returns((now() at time zone 'Europe/Paris')::date - 1); $$);

-- Vérification (le lendemain) : select j.jobname, d.status, d.start_time, d.end_time - d.start_time as duree, d.return_message
--   from cron.job_run_details d join cron.job j on j.jobid = d.jobid
--  where j.jobname in ('daily-periodes', 'daily-periodes-2', 'daily-retours') order by d.start_time desc limit 6;
--   select day, last_error from daily_processing_status where last_error like '%périodes : %' order by day desc limit 5;
--   select max(d) from daily_spread; -- attendu : la veille
-- Premier remplissage à la main, après le rejeu : select public.build_period_rollups(1); puis select public.build_period_rollups(6);

-- Rattrapage unique de words (après le rejeu de schema.sql), dans le SQL Editor. Renvoie le nombre de lignes (chaîne, jour) modifiées ;
-- un second appel de suite doit renvoyer 0 :
-- select public.purge_rare_words(3, 1);
-- Avant, pour savoir combien de lignes sont concernées (comptes seulement, sans afficher les mots) :
-- select count(*) as lignes, count(*) filter (where exists (select 1 from jsonb_each(w) e where e.value::bigint < 3)) as avec_mots_rares from words;
-- Vérification des jobs (le lendemain du premier passage) :
-- select j.jobname, d.status, d.start_time, d.end_time - d.start_time as duree, d.return_message
--   from cron.job_run_details d join cron.job j on j.jobid = d.jobid
--  where j.jobname in ('purge-rare-words', 'purge-board-attempts') order by d.start_time desc limit 6;
--   attendu : status = succeeded ; return_message = « SELECT 1 » (pg_cron ne montre pas la valeur renvoyée, seulement le succès) ;
--   la durée se compte en millisecondes ou en secondes (non mesurée).
-- Retirer un job : select cron.unschedule('purge-rare-words'); select cron.unschedule('purge-board-attempts');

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