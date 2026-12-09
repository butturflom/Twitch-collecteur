-- Faits marquants, famille 3 : raids (prototype, LECTURE SEULE)
-- ---------------------------------------------------------------------------
-- Question : quels raids ont fait monter les viewers de la chaîne raidée plus que d'habitude ?
-- Sources : raid_events (tous les raids reçus par une chaîne suivie) et raid_bilan (calculé chaque nuit
--           par build_raid_bilan, jamais purgé ; le jour en cours et la veille ne sont pas encore calculés).
--
-- Seuil (fixé avant le passage du 10/12/2026) : le raid est un fait si son bilan est « lisible »
-- (définition existante, CALCULS.md : bilan complet, viewers annoncés >= 10 % de la moyenne des 15 min
-- d'avant, pic des 10 min d'après − moyenne d'avant au-dessus du 90e centile des moments sans raid).
-- Doublons : une même paire à moins d'une minute d'écart ne compte qu'une fois.
--
-- Garde proposée pour un prochain passage (non appliquée ici, le seul réglage étant déjà pris par la
-- famille 1) : ne pas attribuer au raid une hausse plus de 1,5 fois plus grande que les viewers annoncés
-- (début de live, événement), ou écrire « en même temps que » plutôt qu'un lien de cause.
--
-- Part des viewers actifs du chat de A qui ont écrit chez B ensuite : seulement si A est suivie et
-- tant que les présences du jour sont en base (voir 01-migrations.sql, colonne raids).
-- Relancer : changer les bornes dans « b ».

begin transaction read only;
set local statement_timeout = '15s';

with b as (
  select (extract(epoch from (timestamp '2026-12-03 00:00' at time zone 'Europe/Paris')) * 1000)::bigint as lo,
         (extract(epoch from (timestamp '2026-12-10 00:00' at time zone 'Europe/Paris')) * 1000)::bigint as hi
),
r as (
  select rb.*, to_char(to_timestamp(ts / 1000) at time zone 'Europe/Paris', 'YYYY-MM-DD') as d,
    lag(ts) over (partition by from_channel, to_channel order by ts) as prev
  from raid_bilan rb, b where rb.ts >= b.lo and rb.ts < b.hi
),
u as (select * from r where prev is null or ts - prev > 60000),
ev as (
  select to_char(to_timestamp(ts / 1000) at time zone 'Europe/Paris', 'YYYY-MM-DD') as d, count(*) as n
  from (select ts, lag(ts) over (partition by from_channel, to_channel order by ts) as prev
        from raid_events, b where ts >= b.lo and ts < b.hi) x
  where prev is null or ts - prev > 60000
  group by 1
)
select ev.d, ev.n as raids, count(u.ts) as bilans,
  count(*) filter (where u.etat = 'complet') as complets,
  count(*) filter (where u.lisible) as faits,
  (select json_agg(y) from (
     select from_channel, to_channel, to_char(to_timestamp(ts / 1000) at time zone 'Europe/Paris', 'HH24:MI') as h,
            viewers, round(avant::numeric) as avant, pic10, v30, round(seuil::numeric) as seuil,
            (pic10 - avant) > 1.5 * viewers as hausse_non_expliquee
     from u u2 where u2.d = ev.d and u2.lisible order by ts) y) as detail
from ev left join u on u.d = ev.d
group by ev.d, ev.n
order by ev.d;

rollback;
