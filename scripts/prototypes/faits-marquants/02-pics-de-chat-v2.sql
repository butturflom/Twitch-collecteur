-- Faits marquants, famille 2, second passage : pics de chat plafonnés (prototype, LECTURE SEULE)
-- ---------------------------------------------------------------------------
-- Suite de 02-pics-de-chat.sql après le verdict de l'utilisateur du 10/12/2026 (9 vrais sur 10 ; bruit :
-- 30 messages écrits par 5 personnes). Le premier passage donnait environ 120 pics par jour, trop pour un bandeau.
--
-- Seuils (fixés par l'utilisateur le 10/12/2026, avant ce passage, sans réglage ensuite) :
--   la règle d'avant :
--   - m >= 4 × médiane des messages des 20 minutes précédentes de la même chaîne, et m >= 30 ;
--   - au moins 15 minutes relevées dans ces 20 minutes, et médiane >= 3 ;
--   - pas de raid reçu entre 10 min avant et 2 min après ;
--   - un seul fait par chaîne et par grappe : des pics espacés de 30 min au plus ne font qu'un (le plus fort) ;
--   plus deux conditions :
--   - au moins 50 écrivains distincts dans la minute (minutes.u) ;
--   - au plus les 3 plus forts pics par jour (Paris) sur l'ensemble des chaînes, classés par rapport au rythme
--     (m ÷ médiane), puis par messages en cas d'égalité.
-- Ordre d'application : la condition des 50 écrivains fait partie de la définition d'un pic (avant les grappes),
-- puis les grappes, puis le plafond de 3 par jour.
--
-- Sortie : un fait par ligne (au plus 3 par jour), avec la clé de tirage md5 « chaîne:t:faits-v2-2026-12-10 ».
-- Coût : 3 jours par requête sous 25 s le 10/12 ; au-delà, découper par jour.
-- Un jour n'est complet que si les minutes de toute la journée sont encore en base (7 jours de rétention).
-- Relancer : changer les bornes dans « b » (jours entiers de Paris).

begin transaction read only;
set local statement_timeout = '25s';

with b as (
  select (extract(epoch from (timestamp '2026-12-07 00:00' at time zone 'Europe/Paris')) * 1000)::bigint as lo,
         (extract(epoch from (timestamp '2026-12-10 00:00' at time zone 'Europe/Paris')) * 1000)::bigint as hi
),
cand as (select m.c, m.t, m.m, m.u from minutes m, b where m.t >= b.lo and m.t < b.hi and m.m >= 30 and m.u >= 50),
ref as (
  select c.*, r.med, r.nb from cand c
  cross join lateral (
    select percentile_cont(0.5) within group (order by p.m) as med, count(*) as nb
    from minutes p where p.c = c.c and p.t >= c.t - 1200000 and p.t < c.t
  ) r
),
pics as (
  select * from ref
  where nb >= 15 and med >= 3 and m >= 4 * med
    and not exists (select 1 from raid_events re
                    where re.to_channel = ref.c and re.ts between ref.t - 600000 and ref.t + 120000)
),
gap as (
  select *, case when t - coalesce(lag(t) over (partition by c order by t), 0) > 1800000 then 1 else 0 end as nouveau
  from pics
),
grp as (select *, sum(nouveau) over (partition by c order by t) as g from gap),
faits as (select distinct on (c, g) c, t, m, u, med from grp order by c, g, m desc),
j as (
  select *, to_char(to_timestamp(t / 1000) at time zone 'Europe/Paris', 'YYYY-MM-DD') as d,
    row_number() over (partition by to_char(to_timestamp(t / 1000) at time zone 'Europe/Paris', 'YYYY-MM-DD')
                       order by m / med desc, m desc) as rang
  from faits
)
select d, rang, c, to_char(to_timestamp(t / 1000) at time zone 'Europe/Paris', 'HH24:MI') as h,
  m, u, med, round((m / med)::numeric, 1) as rapport,
  (select count(*) from j j2 where j2.d = j.d) as pics_avant_plafond,
  md5(c || ':' || t || ':faits-v2-2026-12-10') as cle_tirage
from j
where rang <= 3
order by d, rang;

rollback;
