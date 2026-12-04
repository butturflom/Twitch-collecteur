-- Rejeu PARTIEL du lot B : modération en rollup quotidien (tableau de bord 2.0.36, 04/12/2026).
-- À coller dans le SQL Editor de Supabase, À LA PLACE d'un rejeu de schema.sql, jamais essayé en production (sécurité du code du
-- tableau alignée dans le fichier le 04/12 seulement, SUIVI.md §6 bis). Ce script ne touche NI check_board_code, NI board_ok, add_channels, remove_channels, set_board_code,
-- record_board_code_attempt. Il ajoute six colonnes à daily_streamer_rollup, crée build_daily_moderation et channel_moderation,
-- remplace run_daily_overlap_rollup (le calcul de nuit appelle en plus la modération) et pose leurs droits. Rejouable.
-- Suppose la base à jour pour la 2.0.31. Copie des définitions de schema.sql. Retour arrière : scripts/retour-arriere-moderation.sql.

begin;

do $$ begin
  if to_regprocedure('public.build_daily_participation(date)') is null
     or to_regprocedure('public.build_daily_network_peak(date)') is null
     or to_regprocedure('public.build_lives()') is null
     or to_regprocedure('public.build_raid_bilan()') is null
     or not exists (select 1 from information_schema.columns
                    where table_schema = 'public' and table_name = 'daily_streamer_rollup' and column_name = 'live_msgs') then
    raise exception 'base pas à jour pour la 2.0.31 : rien n''est appliqué';
  end if;
  if not (select relrowsecurity from pg_class where oid = 'public.daily_streamer_rollup'::regclass) then
    raise exception 'daily_streamer_rollup sans RLS : rien n''est appliqué';
  end if;
end $$;

-- Modération par chaîne et par jour (04/12/2026) : de quoi refaire le bloc « Modération du chat » de la Vue d'ensemble sur une période,
-- alors que les événements ne sont gardés que quelques jours. Que des compteurs, aucune identité. Mêmes règles que modData() dans
-- legacy.js : types ban, timeout, clear et del, comptés par la somme de n ; les messages du rapport « pour 1 000 messages » sont ceux de
-- « minutes » depuis le début du relevé (sanctions : premier ban, timeout ou clear ; messages supprimés : premier del), un début commun à
-- toutes les chaînes.
-- L'historique commence donc avec cette fonction : les journées dont les événements étaient déjà purgés restent null (inconnu). 0 = mesuré à zéro.
-- QUAND UNE JOURNÉE EST ÉCRITE. cleanup() purge événements et minutes par horodatage glissant et par lots. Il faut tout ce qui suit :
--   1. la journée a des minutes (le collecteur écoutait) ;
--   2. son début est plus récent que la plus courte des durées annoncées par le collecteur pour les événements et les minutes
--      (collector_status.retention ; condition ignorée tant qu'il n'a rien annoncé) ;
--   3. il reste un événement et une minute d'avant ce jour (la purge ne l'a donc pas entamé, même si la durée a été rallongée depuis) ;
--   4. le relevé avait commencé : un événement du groupe avant ce jour ou une journée antérieure déjà calculée (messages comptés depuis
--      minuit), sinon un premier événement dans la journée (messages comptés à partir de lui) ; sinon le groupe reste null ;
--   5. chaîne par chaîne et groupe par groupe (sanctions ; messages supprimés), une journée déjà calculée n'est jamais remplacée si un
--      seul de ses compteurs, messages compris, baisse. Des événements arrivés en retard la font monter.
-- Pour imposer un total plus bas : remettre d'abord à null les mod_* de la journée, ce qui n'a de sens que si son détail est encore entier.
-- CAS LIMITES, qui restent null : la première journée d'une installation neuve ; la première après un arrêt assez long pour que le ménage
-- ait tout supprimé avant elle ; toutes les journées avec joursEvenements ou joursDetailMinute = 1. NON DÉTECTÉ, sur une journée jamais
-- calculée et entamée : un vieil événement et une vieille minute traînent encore ET la durée annoncée ne la protège plus.
-- NON COMPTÉ : une chaîne sans aucune présence ce jour-là n'a pas de ligne dans daily_streamer_rollup (un /clear d'un chat muet, par exemple).
alter table daily_streamer_rollup add column if not exists mod_ban int;           -- bans du jour
alter table daily_streamer_rollup add column if not exists mod_timeout int;       -- timeouts du jour
alter table daily_streamer_rollup add column if not exists mod_clear int;         -- chats entièrement vidés (/clear)
alter table daily_streamer_rollup add column if not exists mod_msgs bigint;       -- messages comptés dans « sanctions pour 1 000 messages »
alter table daily_streamer_rollup add column if not exists mod_del int;           -- messages supprimés un par un
alter table daily_streamer_rollup add column if not exists mod_del_msgs bigint;   -- messages comptés dans « supprimés pour 1 000 messages »

create or replace function build_daily_moderation(target_date date) returns void
language plpgsql set search_path = public, pg_catalog as $$
declare
  jour text := to_char(target_date, 'YYYY-MM-DD');
  t0 bigint := (extract(epoch from (target_date::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  t1 bigint := (extract(epoch from ((target_date + 1)::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  -- plus courte des deux durées (en jours) ; least() ignore un null, et rend null si le collecteur n'a rien annoncé
  keep numeric := (select least((retention->>'events')::numeric, (retention->>'minutes')::numeric) from collector_status where id = 1);
  s0 bigint; -- sanctions : début des messages comptés ; null : relevé pas encore commencé
  d0 bigint; -- messages supprimés : de même
begin
  -- journée encore entière dans le détail (conditions 1 à 3 ci-dessus)
  if not ((keep is null or t0 >= extract(epoch from now())*1000 - keep*86400000)
          and exists (select 1 from minutes where t >= t0 and t < t1)
          and exists (select 1 from events where t < t0)
          and exists (select 1 from minutes where t < t0)) then
    return;
  end if;

  -- début de chaque relevé (condition 4)
  if exists (select 1 from daily_streamer_rollup where d < jour and mod_ban is not null)
     or exists (select 1 from events where t < t0 and type in ('ban', 'timeout', 'clear')) then s0 := t0;
  else select min(t) into s0 from events where t >= t0 and t < t1 and type in ('ban', 'timeout', 'clear');
  end if;
  if exists (select 1 from daily_streamer_rollup where d < jour and mod_del is not null)
     or exists (select 1 from events where t < t0 and type = 'del') then d0 := t0;
  else select min(t) into d0 from events where t >= t0 and t < t1 and type = 'del';
  end if;

  if s0 is not null then
    with ev as (select c, coalesce(sum(n) filter (where type = 'ban'), 0)::int as ban,
                       coalesce(sum(n) filter (where type = 'timeout'), 0)::int as tmo,
                       coalesce(sum(n) filter (where type = 'clear'), 0)::int as clr
                from events where t >= t0 and t < t1 and type in ('ban', 'timeout', 'clear') group by c),
         mi as (select c, sum(m)::bigint as msgs from minutes where t >= s0 and t < t1 group by c),
         nv as (select q.c, coalesce(ev.ban, 0) as ban, coalesce(ev.tmo, 0) as tmo, coalesce(ev.clr, 0) as clr, coalesce(mi.msgs, 0) as msgs
                from daily_streamer_rollup q left join ev on ev.c = q.c left join mi on mi.c = q.c
                where q.d = jour)
    update daily_streamer_rollup r set mod_ban = nv.ban, mod_timeout = nv.tmo, mod_clear = nv.clr, mod_msgs = nv.msgs
    from nv
    where r.d = jour and r.c = nv.c
      and (r.mod_ban is null
           or (nv.ban >= r.mod_ban and nv.tmo >= r.mod_timeout and nv.clr >= r.mod_clear and nv.msgs >= r.mod_msgs)); -- condition 5
  end if;

  if d0 is not null then
    with ev as (select c, sum(n)::int as del from events where t >= t0 and t < t1 and type = 'del' group by c),
         mi as (select c, sum(m)::bigint as msgs from minutes where t >= d0 and t < t1 group by c),
         nv as (select q.c, coalesce(ev.del, 0) as del, coalesce(mi.msgs, 0) as msgs
                from daily_streamer_rollup q left join ev on ev.c = q.c left join mi on mi.c = q.c
                where q.d = jour)
    update daily_streamer_rollup r set mod_del = nv.del, mod_del_msgs = nv.msgs
    from nv
    where r.d = jour and r.c = nv.c
      and (r.mod_del is null or (nv.del >= r.mod_del and nv.msgs >= r.mod_del_msgs)); -- condition 5
  end if;
end $$;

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
  -- Participation et modération ne dépendent pas de la présence : elles se recalculent quand même, tant que leur détail existe.
  -- La modération est isolée : son échec ne doit pas annuler le reste de la nuit (les présences ne sont gardées qu'un jour).
  if not exists (select 1 from presence where presence.d = jour) then
    perform build_daily_participation(target_date);
    begin
      perform build_daily_moderation(target_date);
    exception when others then raise warning 'modération du % impossible : %', jour, sqlerrm;
    end;
    return;
  end if;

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

  -- 5. Modération (colonnes mod_*) : lit événements et minutes ; isolée, comme le bilan des raids.
  begin
    perform build_daily_moderation(target_date);
  exception when others then raise warning 'modération du % impossible : %', jour, sqlerrm;
  end;
end $$;

-- Modération d'un ensemble de jours terminés (today - days .. hier), lue dans les rollups (04/12/2026). Lecture seule, avec les droits de
-- l'appelant : la politique read_all de daily_streamer_rollup (board_ok) protège la lecture, sans le bon code tout est vide.
--   from, to, days             : première et dernière journées de la fenêtre où les sanctions sont connues, et leur nombre (null, 0 : aucune)
--   delFrom, delTo, delDays    : de même pour les messages supprimés
--   chans                      : par chaîne, ban, timeout, clear, msgs (messages de ces journées), del, delMsgs ; null : inconnu
-- Aujourd'hui n'y figure pas (rollup de la veille au plus tôt).
create or replace function channel_moderation(days int default 7) returns jsonb
language sql stable set search_path = public, pg_catalog as $$
  with p as (select to_char((now() at time zone 'Europe/Paris')::date - least(greatest(days, 1), 366), 'YYYY-MM-DD') as d0,
                    to_char((now() at time zone 'Europe/Paris')::date, 'YYYY-MM-DD') as d1),
       s as (select r.d, r.c, r.mod_ban, r.mod_timeout, r.mod_clear, r.mod_msgs, r.mod_del, r.mod_del_msgs
             from daily_streamer_rollup r, p
             where r.d >= p.d0 and r.d < p.d1 and (r.mod_ban is not null or r.mod_del is not null)),
       x as (select s.c, sum(s.mod_ban)::bigint as ban, sum(s.mod_timeout)::bigint as tmo, sum(s.mod_clear)::bigint as clr,
                    sum(s.mod_msgs)::bigint as msgs, sum(s.mod_del)::bigint as del, sum(s.mod_del_msgs)::bigint as dmsgs
             from s group by s.c)
  select jsonb_build_object(
    'from', (select min(d) from s where mod_ban is not null), 'to', (select max(d) from s where mod_ban is not null),
    'days', (select count(distinct d) from s where mod_ban is not null),
    'delFrom', (select min(d) from s where mod_del is not null), 'delTo', (select max(d) from s where mod_del is not null),
    'delDays', (select count(distinct d) from s where mod_del is not null),
    'chans', coalesce((select jsonb_agg(jsonb_build_object('c', x.c, 'ban', x.ban, 'timeout', x.tmo, 'clear', x.clr, 'msgs', x.msgs,
                                                          'del', x.del, 'delMsgs', x.dmsgs) order by x.c) from x), '[]'::jsonb))
$$;

revoke all on function channel_moderation(int) from public;
grant execute on function channel_moderation(int) to anon, authenticated, service_role;
revoke all on function build_daily_moderation(date) from public, anon, authenticated;
grant execute on function build_daily_moderation(date) to service_role;
revoke all on function run_daily_overlap_rollup(date) from public, anon, authenticated;
grant execute on function run_daily_overlap_rollup(date) to service_role;

commit;

-- ---------- APRÈS LE REJEU, à lancer à part si souhaité (écrit en base) ----------
-- Remplir les journées dont les événements sont encore entiers (avec 3 jours de conservation : l'avant-veille et la veille) ;
-- les autres restent null. Sans effet sur une journée déjà entamée par le ménage.
-- select build_daily_moderation((now() at time zone 'Europe/Paris')::date - 2);
-- select build_daily_moderation((now() at time zone 'Europe/Paris')::date - 1);
--
-- Contrôle (lecture seule) : totaux par journée dans le rollup, puis le même total recompté dans le détail.
-- select d, count(mod_ban) as chaines, sum(mod_ban) as bans, sum(mod_timeout) as timeouts, sum(mod_clear) as vides,
--        sum(mod_msgs) as messages, sum(mod_del) as supprimes, sum(mod_del_msgs) as messages_del
--   from daily_streamer_rollup where mod_ban is not null or mod_del is not null group by d order by d desc limit 7;
-- with j as (select (now() at time zone 'Europe/Paris')::date - 1 as d),
--      b as (select to_char(d, 'YYYY-MM-DD') as jour, (extract(epoch from (d::timestamp at time zone 'Europe/Paris'))*1000)::bigint as t0,
--                   (extract(epoch from ((d + 1)::timestamp at time zone 'Europe/Paris'))*1000)::bigint as t1 from j)
-- select e.type, sum(e.n) as detail from events e, b
--  where e.t >= b.t0 and e.t < b.t1 and e.type in ('ban', 'timeout', 'clear', 'del')
--    and exists (select 1 from daily_streamer_rollup r where r.d = b.jour and r.c = e.c)
--  group by e.type order by e.type;
