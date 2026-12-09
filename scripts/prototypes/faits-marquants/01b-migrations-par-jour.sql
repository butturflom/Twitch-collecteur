-- Faits marquants, famille 1 bis : migrations à la journée, depuis les rollups (prototype, LECTURE SEULE)
-- ---------------------------------------------------------------------------
-- Variante sans heure : les rollups quotidiens ne sont pas purgés, ils donnent donc 7 jours de recul,
-- mais pas le moment du passage. Sert à compter, pas à afficher « 22 h 14 : … ».
-- Sources : daily_switches_rollup (viewers distincts A → B dans la journée), daily_streamer_rollup
--           (viewers actifs uniques de A), daily_overlap_matrix (viewers en commun A et B).
--
-- Seuils (fixés avant le passage du 10/12/2026) :
--   - au moins 20 viewers actifs passés de A à B dans la journée ;
--   - au moins 15 % des viewers actifs du chat de A ce jour-là ;
--   - paire écartée comme « chat partagé probable » si les viewers en commun font au moins 80 %
--     de la plus petite des deux chaînes (colonne part_commune >= 0,80).
--
-- Relancer : changer les dates dans « params ».

begin transaction read only;
set local statement_timeout = '15s';

with params as (select '2026-12-02'::text as d1, '2026-12-08'::text as d2),
r as (
  select s.d, s.a, s.b, s.viewers, sa.unique_chatters as ua,
    (select m.shared_viewers::real / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0)
       from daily_overlap_matrix m
      where m.d = s.d and m.a = least(s.a, s.b) and m.b = greatest(s.a, s.b)) as part_commune
  from daily_switches_rollup s
  join daily_streamer_rollup sa on sa.d = s.d and sa.c = s.a, params
  where s.d between params.d1 and params.d2 and s.viewers >= 20
)
select d, a, b, viewers, ua,
  round((100.0 * viewers / ua)::numeric, 1) as pct,
  round(part_commune::numeric, 2) as part_commune,
  coalesce(part_commune, 0) >= 0.80 as chat_partage_probable
from r
where viewers >= 0.15 * ua
order by d, viewers desc;

rollback;
