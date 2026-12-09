-- Faits marquants, famille 2 : pics de chat (prototype, LECTURE SEULE)
-- ---------------------------------------------------------------------------
-- Question : à quelle minute le chat d'une chaîne s'emballe-t-il nettement au-dessus de son propre rythme ?
-- Source : minutes (messages par minute m, écrivains distincts u ; rétention 7 jours).
-- Référence : médiane des messages des 20 minutes précédentes de la même chaîne (comme « Moments à
--             clipper », CALCULS.md, mais plus strict : 2,5 × et 10 messages là-bas).
--
-- Seuils (fixés avant le passage du 10/12/2026) :
--   - m >= 4 × médiane des 20 minutes précédentes, et m >= 30 ;
--   - au moins 15 minutes relevées dans ces 20 minutes, et médiane >= 3 ;
--   - pas de raid reçu entre 10 min avant et 2 min après (le pic revient à la famille « raids ») ;
--   - un seul fait par chaîne et par grappe : des pics espacés de 30 min au plus ne font qu'un (le plus fort).
--
-- Sortie : nombre de faits par jour (Paris), rapport médian pic / référence, et un tirage reproductible
-- de 10 faits par jour (plus petites empreintes md5 de « chaîne:t:graine », graine faits-2026-12-10).
-- Coût : jusqu'à 3 jours par requête sous 25 s le 10/12 ; au-delà, découper par jour.
-- Relancer : changer les bornes dans « b ».

begin transaction read only;
set local statement_timeout = '25s';

with b as (
  select (extract(epoch from (timestamp '2026-12-07 00:00' at time zone 'Europe/Paris')) * 1000)::bigint as lo,
         (extract(epoch from (timestamp '2026-12-10 00:00' at time zone 'Europe/Paris')) * 1000)::bigint as hi
),
cand as (select m.c, m.t, m.m from minutes m, b where m.t >= b.lo and m.t < b.hi and m.m >= 30),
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
faits as (select distinct on (c, g) c, t, m, med from grp order by c, g, m desc),
j as (select *, to_char(to_timestamp(t / 1000) at time zone 'Europe/Paris', 'YYYY-MM-DD') as d from faits)
select d, count(*) as n,
  percentile_cont(0.5) within group (order by m / med) as ratio_median,
  (select json_agg(x) from (
     select c, to_char(to_timestamp(t / 1000) at time zone 'Europe/Paris', 'HH24:MI') as h, m, med
     from j j2 where j2.d = j.d
     order by md5(c || ':' || t || ':faits-2026-12-10') limit 10) x) as tirage
from j
group by d
order by d;

rollback;
