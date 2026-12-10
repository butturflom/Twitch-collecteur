-- Faits marquants, famille 3, second passage : raids avec garde d'attribution (prototype, LECTURE SEULE)
-- ---------------------------------------------------------------------------
-- Suite de 03-raids.sql après le verdict de l'utilisateur du 10/12/2026 (6 vrais sur 8 ; les 2 bruits sont
-- exactement les raids dont la hausse dépassait de loin la taille du raid).
--
-- Seuils (fixés par l'utilisateur le 10/12/2026, avant ce passage, sans réglage ensuite) :
--   la règle d'avant :
--   - bilan « lisible » (CALCULS.md : bilan complet, viewers annoncés >= 10 % de la moyenne des 15 min d'avant,
--     pic des 10 min d'après − moyenne d'avant au-dessus du 90e centile des moments sans raid) ;
--   - une même paire à moins d'une minute d'écart ne compte qu'une fois ;
--   plus la garde :
--   - on écarte le raid si la hausse des viewers de la cible en 10 minutes (pic10 − avant) dépasse 1,5 fois
--     la taille du raid (viewers annoncés).
--
-- Sources : raid_events (raids reçus par une chaîne suivie) et raid_bilan (calculé la nuit, jamais purgé ;
-- la veille n'est complète qu'après le calcul de nuit, 03:30 UTC).
-- Sortie 1 (première requête) : par jour, raids reçus, bilans, bilans lisibles, faits retenus, écartés par la garde.
-- Sortie 2 (seconde requête) : un fait retenu par ligne, avec la clé de tirage md5
-- « de:vers:ts:faits-v2-2026-12-10 ».
-- Relancer : changer les bornes dans « b » (jours entiers de Paris).

begin transaction read only;
set local statement_timeout = '15s';

with b as (
  select (extract(epoch from (timestamp '2026-11-27 00:00' at time zone 'Europe/Paris')) * 1000)::bigint as lo,
         (extract(epoch from (timestamp '2026-12-10 00:00' at time zone 'Europe/Paris')) * 1000)::bigint as hi
),
r as (
  select rb.*, to_char(to_timestamp(ts / 1000) at time zone 'Europe/Paris', 'YYYY-MM-DD') as d,
    lag(ts) over (partition by from_channel, to_channel order by ts) as prev
  from raid_bilan rb, b where rb.ts >= b.lo and rb.ts < b.hi
),
u as (select *, (pic10 - avant) > 1.5 * viewers as garde from r where prev is null or ts - prev > 60000),
ev as (
  select to_char(to_timestamp(ts / 1000) at time zone 'Europe/Paris', 'YYYY-MM-DD') as d, count(*) as n
  from (select ts, lag(ts) over (partition by from_channel, to_channel order by ts) as prev
        from raid_events, b where ts >= b.lo and ts < b.hi) x
  where prev is null or ts - prev > 60000
  group by 1
)
select ev.d, ev.n as raids, count(u.ts) as bilans,
  count(*) filter (where u.lisible) as lisibles,
  count(*) filter (where u.lisible and not u.garde) as faits,
  count(*) filter (where u.lisible and u.garde) as ecartes_par_la_garde
from ev left join u on u.d = ev.d
group by ev.d, ev.n
order by ev.d;

rollback;

begin transaction read only;
set local statement_timeout = '15s';

with b as (
  select (extract(epoch from (timestamp '2026-11-27 00:00' at time zone 'Europe/Paris')) * 1000)::bigint as lo,
         (extract(epoch from (timestamp '2026-12-10 00:00' at time zone 'Europe/Paris')) * 1000)::bigint as hi
),
r as (
  select rb.*, lag(ts) over (partition by from_channel, to_channel order by ts) as prev
  from raid_bilan rb, b where rb.ts >= b.lo and rb.ts < b.hi
)
select to_char(to_timestamp(ts / 1000) at time zone 'Europe/Paris', 'YYYY-MM-DD') as d,
  to_char(to_timestamp(ts / 1000) at time zone 'Europe/Paris', 'HH24:MI') as h,
  from_channel, to_channel, viewers, round(avant::numeric) as avant, pic10, v30, round(seuil::numeric) as seuil,
  md5(from_channel || ':' || to_channel || ':' || ts || ':faits-v2-2026-12-10') as cle_tirage
from r
where (prev is null or ts - prev > 60000) and lisible and not ((pic10 - avant) > 1.5 * viewers)
order by ts;

rollback;
