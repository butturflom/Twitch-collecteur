-- Faits marquants, famille 4 : gains au changement de jeu (prototype, LECTURE SEULE)
-- ---------------------------------------------------------------------------
-- Question : quand une chaîne change de jeu en plein live, ses viewers montent-ils nettement ?
-- Source : snaps (relevés Helix environ toutes les 2 min, live, viewers v, jeu g ; rétention 3 jours).
-- Fenêtres : 20 min de chaque côté du premier relevé sur le nouveau jeu, comme « Avant et après un
--            changement de jeu » (CALCULS.md). Viewers = nombre annoncé par Twitch, pas des viewers actifs.
--
-- Seuils (fixés avant le passage du 10/12/2026) :
--   - live continu : pas de trou de plus de 10 min entre deux relevés en live ;
--   - changement au moins 30 min après le début du live (la montée naturelle du début n'est pas un gain) ;
--   - au moins 3 relevés avant (sur l'ancien jeu) et 3 après (sur le nouveau) ;
--   - fait si après >= 1,20 × avant et après − avant >= 100 viewers.
--   Les baisses symétriques (<= 0,80 × et >= 100 viewers) sont comptées à titre indicatif.
-- Contrôle à faire à côté : raid reçu à ± 20 min (aucun le 10/12 sur les 7 gains trouvés).
-- Relancer : changer les bornes (3 jours au plus, rétention des relevés).

begin transaction read only;
set local statement_timeout = '20s';

with s as (
  select c, t, v, g from snaps
  where live = 1 and g <> ''
    and t >= (extract(epoch from (timestamp '2026-12-07 00:00' at time zone 'Europe/Paris')) * 1000)::bigint
    and t <  (extract(epoch from (timestamp '2026-12-10 00:00' at time zone 'Europe/Paris')) * 1000)::bigint
),
l as (select *, lag(t) over w as pt, lag(g) over w as pg from s window w as (partition by c order by t)),
seg as (
  select *, sum(case when pt is null or t - pt > 600000 then 1 else 0 end) over (partition by c order by t) as live_id
  from l
),
deb as (select c, live_id, min(t) as t_debut from seg group by c, live_id),
chg as (
  select x.c, x.t, x.pg as ancien, x.g as nouveau, d.t_debut
  from seg x join deb d using (c, live_id)
  where x.pg is not null and x.pg <> x.g and x.t - x.pt <= 600000 and x.t - d.t_debut >= 1800000
),
mes as (
  select ch.*,
    (select avg(v) from seg a where a.c = ch.c and a.g = ch.ancien and a.t >= ch.t - 1200000 and a.t < ch.t) as avant,
    (select count(*) from seg a where a.c = ch.c and a.g = ch.ancien and a.t >= ch.t - 1200000 and a.t < ch.t) as nb_avant,
    (select avg(v) from seg a where a.c = ch.c and a.g = ch.nouveau and a.t >= ch.t and a.t <= ch.t + 1200000) as apres,
    (select count(*) from seg a where a.c = ch.c and a.g = ch.nouveau and a.t >= ch.t and a.t <= ch.t + 1200000) as nb_apres
  from chg ch
),
ok as (
  select *, to_char(to_timestamp(t / 1000) at time zone 'Europe/Paris', 'YYYY-MM-DD') as d
  from mes where nb_avant >= 3 and nb_apres >= 3
)
select d, count(*) as changements,
  count(*) filter (where apres >= avant * 1.2 and apres - avant >= 100) as gains,
  count(*) filter (where apres <= avant * 0.8 and avant - apres >= 100) as baisses,
  (select json_agg(y) from (
     select c, ancien, nouveau, to_char(to_timestamp(t / 1000) at time zone 'Europe/Paris', 'HH24:MI') as h,
            round(avant) as avant, round(apres) as apres, nb_avant, nb_apres,
            round((t - t_debut) / 60000.0) as min_depuis_debut
     from ok o2 where o2.d = ok.d and apres >= avant * 1.2 and apres - avant >= 100 order by t) y) as gains_detail
from ok
group by d
order by d;

rollback;
