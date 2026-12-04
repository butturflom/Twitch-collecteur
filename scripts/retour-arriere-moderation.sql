-- Retour arrière du lot B (modération en rollup quotidien, tableau de bord 2.0.36). À coller dans le SQL Editor de Supabase.
-- Remet run_daily_overlap_rollup dans sa version 2.0.31, puis retire les deux fonctions du lot. Le tableau de bord 2.0.36 retombe
-- alors de lui-même sur le détail brut. Les colonnes mod_* sont gardées (sans effet) : les retirer efface l'historique de la
-- modération, qui ne peut plus être reconstruit ; la ligne est en commentaire, en fin de script. Rejouable.

begin;

create or replace function run_daily_overlap_rollup(target_date date default ((now() at time zone 'Europe/Paris')::date - 1)) returns void
language plpgsql set search_path = public, pg_catalog as $$
declare
  jour text := to_char(target_date, 'YYYY-MM-DD');
  -- bornes du jour en heure de Paris, en millisecondes (minutes.t et snaps.t)
  t0 bigint := (extract(epoch from (target_date::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  t1 bigint := (extract(epoch from ((target_date + 1)::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
begin
  -- une seule exécution à la fois pour un même jour ; verrou libéré à la fin de la transaction, même en cas d'erreur
  if not pg_try_advisory_xact_lock(hashtext('rollup:' || jour)) then return; end if;
  -- pic du réseau : ne dépend que des relevés, avec ses propres gardes contre les journées purgées
  perform build_daily_network_peak(target_date);
  -- historique des lives : porte sur tous les relevés en base, une seule fois suffit (pas à chaque jour d'un rattrapage)
  if target_date = (now() at time zone 'Europe/Paris')::date - 1 then perform build_lives(); end if;
  -- bilan des raids reçus : de même, et avant que cleanup() n'efface le détail ; un échec ne doit pas annuler le reste de la nuit
  if target_date = (now() at time zone 'Europe/Paris')::date - 1 then
    begin
      perform build_raid_bilan();
    exception when others then raise warning 'bilan des raids impossible : %', sqlerrm;
    end;
  end if;
  -- jour déjà purgé par cleanup() : on garde le rollup existant au lieu de l'écraser par du vide (backfill sur une longue période).
  -- La participation ne dépend pas de la présence : elle se recalcule quand même, tant que minutes et relevés existent.
  if not exists (select 1 from presence where presence.d = jour) then perform build_daily_participation(target_date); return; end if;

  -- 1. Passages a → b. raid_switch_count : au plus les viewers envoyés par les raids a → b du jour (même chaîne, même jour :
  --    on ne sait pas dire quel passage vient du raid, c'est une borne haute).
  delete from daily_switches_rollup where daily_switches_rollup.d = jour;
  insert into daily_switches_rollup (d, a, b, viewers, switches, organic_switch_count, raid_switch_count)
  select jour, s.a, s.b, count(*), sum(s.n),
         sum(s.n) - least(sum(s.n), coalesce(max(r.v), 0)),
         least(sum(s.n), coalesce(max(r.v), 0))
  from switches s
  left join (select from_channel, to_channel, sum(viewers)::bigint as v from raid_events
             where ts >= t0 and ts < t1 group by 1, 2) r on r.from_channel = s.a and r.to_channel = s.b
  where s.d = jour
  group by s.a, s.b;

  -- 2. Par chaîne. Chaque source est agrégée à part puis jointe : pas de multiplication des lignes.
  --    minutes_live = minutes où le chat de la chaîne a été lu (une ligne par minute dans « minutes ») ;
  --    pic et moyenne de viewers sur les relevés « en live » seulement.
  --    Une ligne déjà là est mise à jour, pas supprimée puis réinsérée : ses colonnes de participation (live_*, kind_*, étape 4) doivent
  --    survivre à un recalcul fait quand relevés ou mots sont déjà purgés. Les chaînes sans présence ce jour-là sont retirées.
  delete from daily_streamer_rollup r where r.d = jour and not exists (select 1 from presence q where q.c = r.c and q.d = jour);
  insert into daily_streamer_rollup (d, c, unique_chatters, total_messages, minutes_live, peak_viewers, avg_viewers, leavers)
  select jour, p.c, p.chatters, p.msgs, coalesce(m.mins, 0), coalesce(s.peak, 0), coalesce(s.avg, 0),
         case when exists (select 1 from switches where switches.d = jour) then coalesce(l.n, 0) end
  from (select c, count(distinct u) as chatters, sum(n) as msgs from presence where presence.d = jour group by c) p
  left join (select c, count(*) as mins from minutes where t >= t0 and t < t1 group by c) m on m.c = p.c
  left join (select c, max(v) as peak, round(avg(v))::int as avg from snaps where t >= t0 and t < t1 and live = 1 group by c) s on s.c = p.c
  -- partants : seulement des viewers actifs de la chaîne ce jour-là (un changement juste après minuit est daté du lendemain)
  left join (select w.a as c, count(distinct w.u) as n from switches w where w.d = jour
             and exists (select 1 from presence q where q.u = w.u and q.c = w.a and q.d = jour) group by w.a) l on l.c = p.c
  on conflict (d, c) do update set
    unique_chatters = excluded.unique_chatters, total_messages = excluded.total_messages, minutes_live = excluded.minutes_live,
    peak_viewers = excluded.peak_viewers, avg_viewers = excluded.avg_viewers, leavers = excluded.leavers;

  -- 3. Viewers communs par paire (a < b), uniquement les paires qui en ont au moins un.
  --    On part des couples (viewer, chaîne) du jour ; un viewer présent sur k chaînes donne k(k-1)/2 paires.
  delete from daily_overlap_matrix where daily_overlap_matrix.d = jour;
  with uc as (select distinct u, c from presence where presence.d = jour),
       tot as (select c, count(*) as n from uc group by c),
       pairs as (select x.c as a, y.c as b, count(*) as shared
                 from uc x join uc y on y.u = x.u and y.c > x.c
                 group by x.c, y.c)
  insert into daily_overlap_matrix (d, a, b, shared_viewers, a_only, b_only)
  select jour, pr.a, pr.b, pr.shared, ta.n - pr.shared, tb.n - pr.shared
  from pairs pr join tot ta on ta.c = pr.a join tot tb on tb.c = pr.b;

  -- 4. Participation (colonnes live_* et kind_*) : lit minutes, relevés et mots, pas la présence, d'où l'appel même sans présences.
  perform build_daily_participation(target_date);
end $$;

revoke all on function run_daily_overlap_rollup(date) from public, anon, authenticated;
grant execute on function run_daily_overlap_rollup(date) to service_role;

drop function if exists channel_moderation(int);
drop function if exists build_daily_moderation(date);

commit;

-- IRRÉVERSIBLE : efface l'historique de la modération.
-- alter table daily_streamer_rollup drop column if exists mod_ban, drop column if exists mod_timeout, drop column if exists mod_clear,
--   drop column if exists mod_msgs, drop column if exists mod_del, drop column if exists mod_del_msgs;
