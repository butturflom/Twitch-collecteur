-- Références SQL des métriques définies par le lot S3 de l'étude statistique (ETUDE-STATISTIQUE.md §11). LECTURE SEULE : des `select`, rien n'est écrit.
-- Sources autorisées : rollups jamais purgés (daily_streamer_rollup, daily_overlap_matrix, daily_switches_rollup, daily_hll, daily_coverage), channels, lives,
-- raid_events, raid_bilan. Jamais les tables brutes (purgées), jamais une intersection d'esquisses HyperLogLog.
-- Chaque requête est autonome : on la copie dans le SQL Editor de Supabase, on change les valeurs de la première ligne (« -- PARAMS »), on la lance.
-- Le test scripts/test-definitions.mjs lance ces mêmes requêtes sur des données d'essai calculées à la main (chaque bloc commence par « -- @@ identifiant »).
--
-- Paramètres communs : c (chaîne) ou ca, cb (paire) ; d0, d1 (premier et dernier jour, AAAA-MM-JJ, heure de Paris ; seules les journées TERMINÉES comptent) ;
-- jours_min (nombre minimum de journées retenues) ; exclure_cp (true : écarter les journées de chat partagé possible) ; cp_avant (première journée sans chat
-- partagé : '2026-12-12', SHARED_CHAT_FIXED_FROM, collecteur 1.6.18).
--
-- Marquage des journées (règle S2, ETUDE-STATISTIQUE.md §10), par chaîne et par jour :
--   non_suivi  la chaîne n'était pas encore dans « channels » (le dénominateur de la couverture commence à l'ajout : channels.added)
--   lac        couverture d'écoute < 80 %, pas de ligne daily_coverage = 0 s
--   man        journée marquée à la main (liste « marques » ci-dessous), couverture >= 80 %
--   ok         journée retenue ; « partielle » si la couverture est de 80 % inclus à 95 % exclu (retenue, signalée)
--   cp         journée avant cp_avant : chat partagé possible, NON détectable par chaîne (seule la règle des paires de S1 le détecte)
-- La liste « marques » est écrite à la main : la compléter à chaque nouvelle journée connue pour une cause que la couverture ne voit pas.

-- @@ Q0
-- Q0 · Marquage des journées d'une chaîne (diagnostic : statut de chaque jour, utilisé par toutes les métriques)
-- statut : 'non_suivi' (chaîne pas encore ajoutée), 'lac' (couverture < 80 %), 'man' (journée marquée à la main, couverture >= 80 %),
-- 'ok'. partielle : couverture de 80 % inclus à 95 % exclu. cp : jour avant la date de correction du chat partagé.
with params as (select 'chaine_a'::text as c, '2026-12-01'::text as d0, '2026-12-07'::text as d1, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from params p, generate_series(p.d0::date, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)), interval '1 day') g),
  cibles as (select p.c from params p),
  etat as (
    select j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  etat2 as (
    select e.d, e.t0, e.t1, e.c, (e.d < p.cp_avant) as cp,
           case when e.duree_s <= 0 then 'non_suivi'                                  -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < 80 * e.duree_s then 'lac'                      -- couverture < 80 %
                when exists (select 1 from marques m where m.d = e.d) then 'man'       -- journée marquée à la main
                else 'ok' end as statut,
           (e.duree_s > 0 and e.ecoute_s * 100 >= 80 * e.duree_s and e.ecoute_s * 100 < 95 * e.duree_s) as partielle,
           case when e.duree_s > 0 then round(least(e.ecoute_s, e.duree_s) / e.duree_s, 4) end as couverture
    from etat e cross join params p),
  fin as (select 1)
select d, statut, partielle, cp, couverture from etat2 order by d;

-- @@ P1
-- P1 · Part qui écrit chaque minute de live (exact)
-- p1 = (Σ live_writers ÷ Σ live_min) ÷ (Σ live_vsum ÷ Σ live_snaps), sur les journées retenues. Pas de chiffre sous 10 minutes de live.
with params as (select 'chaine_a'::text as c, '2026-12-01'::text as d0, '2026-12-07'::text as d1, false as exclure_cp, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from params p, generate_series(p.d0::date, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)), interval '1 day') g),
  cibles as (select p.c from params p),
  etat as (
    select j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  etat2 as (
    select e.d, e.t0, e.t1, e.c, (e.d < p.cp_avant) as cp,
           case when e.duree_s <= 0 then 'non_suivi'                                  -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < 80 * e.duree_s then 'lac'                      -- couverture < 80 %
                when exists (select 1 from marques m where m.d = e.d) then 'man'       -- journée marquée à la main
                else 'ok' end as statut,
           (e.duree_s > 0 and e.ecoute_s * 100 >= 80 * e.duree_s and e.ecoute_s * 100 < 95 * e.duree_s) as partielle,
           case when e.duree_s > 0 then round(least(e.ecoute_s, e.duree_s) / e.duree_s, 4) end as couverture
    from etat e cross join params p),
  ret as (
    select e.d, e.cp, r.live_snaps, r.live_vsum, r.live_min, r.live_writers
    from etat2 e join daily_streamer_rollup r on r.d = e.d and r.c = e.c cross join params p
    where e.statut = 'ok' and r.live_snaps is not null and not (p.exclure_cp and e.cp)),
  s as (select count(*) as n, count(*) filter (where cp) as n_cp, sum(live_snaps) as sn, sum(live_vsum) as vs,
               sum(live_min) as lm, sum(live_writers) as lw from ret)
select s.n as n_jours, s.n_cp, s.lm as minutes_live, s.vs::numeric / nullif(s.sn, 0) as viewers_moyens,
       case when s.lm >= 10 and s.vs > 0 then (s.lw::numeric / s.lm) / (s.vs::numeric / s.sn) end as p1,
       (select count(*) filter (where statut = 'non_suivi') from etat2) as n_non_suivi,
       (select count(*) filter (where statut = 'lac') from etat2) as n_lac,
       (select count(*) filter (where statut = 'man') from etat2) as n_man,
       (select count(*) filter (where partielle) from etat2) as n_partielles,
       (select count(*) from etat2 e where e.statut = 'ok' and not exists (select 1 from daily_streamer_rollup r where r.d = e.d and r.c = e.c)) as n_sans_ligne
from s;

-- @@ P2
-- P2 · Messages par viewer actif et par jour (exact)
-- p2 = Σ total_messages ÷ Σ unique_chatters sur les journées retenues où la chaîne a au moins 10 viewers actifs ; pas de chiffre sous jours_min journées.
with params as (select 'chaine_a'::text as c, '2026-12-01'::text as d0, '2026-12-07'::text as d1, 7 as jours_min, false as exclure_cp, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from params p, generate_series(p.d0::date, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)), interval '1 day') g),
  cibles as (select p.c from params p),
  etat as (
    select j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  etat2 as (
    select e.d, e.t0, e.t1, e.c, (e.d < p.cp_avant) as cp,
           case when e.duree_s <= 0 then 'non_suivi'                                  -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < 80 * e.duree_s then 'lac'                      -- couverture < 80 %
                when exists (select 1 from marques m where m.d = e.d) then 'man'       -- journée marquée à la main
                else 'ok' end as statut,
           (e.duree_s > 0 and e.ecoute_s * 100 >= 80 * e.duree_s and e.ecoute_s * 100 < 95 * e.duree_s) as partielle,
           case when e.duree_s > 0 then round(least(e.ecoute_s, e.duree_s) / e.duree_s, 4) end as couverture
    from etat e cross join params p),
  ret as (
    select e.d, e.cp, r.unique_chatters as uc, r.total_messages as tm
    from etat2 e join daily_streamer_rollup r on r.d = e.d and r.c = e.c cross join params p
    where e.statut = 'ok' and r.unique_chatters >= 10 and not (p.exclure_cp and e.cp)),
  s as (select count(*) as n, count(*) filter (where cp) as n_cp, sum(tm) as tm, sum(uc) as uc from ret)
select s.n as n_jours, s.n_cp, s.tm as messages, s.uc as personnes_jours,
       case when s.n >= p.jours_min then s.tm::numeric / s.uc end as p2,
       (select count(*) filter (where statut = 'non_suivi') from etat2) as n_non_suivi,
       (select count(*) filter (where statut = 'lac') from etat2) as n_lac,
       (select count(*) filter (where statut = 'man') from etat2) as n_man,
       (select count(*) filter (where partielle) from etat2) as n_partielles,
       (select count(*) from etat2 e where e.statut = 'ok' and not exists (select 1 from daily_streamer_rollup r where r.d = e.d and r.c = e.c)) as n_sans_ligne
from s cross join params p;

-- @@ P3
-- P3 · Viewers actifs de la période ÷ viewers moyens (estimé, ± 2,3 % au numérateur)
-- p3 = U ÷ (Σ live_vsum ÷ Σ live_snaps) ; U = estimation HyperLogLog de la réunion des esquisses des journées retenues qui ont des live_* (mêmes
-- journées au numérateur et au dénominateur). Pas de chiffre sous 10 minutes de live. Peut dépasser 100 %.
with params as (select 'chaine_a'::text as c, '2026-12-01'::text as d0, '2026-12-07'::text as d1, false as exclure_cp, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from params p, generate_series(p.d0::date, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)), interval '1 day') g),
  cibles as (select p.c from params p),
  etat as (
    select j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  etat2 as (
    select e.d, e.t0, e.t1, e.c, (e.d < p.cp_avant) as cp,
           case when e.duree_s <= 0 then 'non_suivi'                                  -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < 80 * e.duree_s then 'lac'                      -- couverture < 80 %
                when exists (select 1 from marques m where m.d = e.d) then 'man'       -- journée marquée à la main
                else 'ok' end as statut,
           (e.duree_s > 0 and e.ecoute_s * 100 >= 80 * e.duree_s and e.ecoute_s * 100 < 95 * e.duree_s) as partielle,
           case when e.duree_s > 0 then round(least(e.ecoute_s, e.duree_s) / e.duree_s, 4) end as couverture
    from etat e cross join params p),
  ret as (
    select e.d, e.cp, r.unique_chatters as uc, r.live_snaps, r.live_vsum, r.live_min, h.regs
    from etat2 e join daily_streamer_rollup r on r.d = e.d and r.c = e.c
                 join daily_hll h on h.d = e.d and h.c = e.c cross join params p
    where e.statut = 'ok' and r.live_snaps is not null and not (p.exclure_cp and e.cp)),
  -- réunion des esquisses : maximum par registre, puis estimation
  reg as (select g.i, max(get_byte(ret.regs, g.i)) as m from ret cross join generate_series(0, 2047) g(i) group by g.i),
  u as (select hll_card(sum(power(2::float8, -m)), (count(*) filter (where m = 0))::int) as n from reg),
  s as (select count(*) as n, count(*) filter (where cp) as n_cp, sum(live_snaps) as sn, sum(live_vsum) as vs, sum(live_min) as lm from ret)
select s.n as n_jours, s.n_cp, u.n as uniques_estimes, s.vs::numeric / nullif(s.sn, 0) as viewers_moyens,
       case when s.lm >= 10 and s.vs > 0 and u.n is not null then u.n::numeric / (s.vs::numeric / s.sn) end as p3,
       (select count(*) filter (where statut = 'non_suivi') from etat2) as n_non_suivi,
       (select count(*) filter (where statut = 'lac') from etat2) as n_lac,
       (select count(*) filter (where statut = 'man') from etat2) as n_man,
       (select count(*) filter (where partielle) from etat2) as n_partielles,
       (select count(*) from etat2 e where e.statut = 'ok' and not exists (select 1 from daily_streamer_rollup r where r.d = e.d and r.c = e.c)) as n_sans_ligne
from s cross join u;

-- @@ F2
-- F2 · Jours actifs moyens par viewer actif, brut et normalisé (numérateur exact, dénominateur estimé)
-- D = journées retenues de live (avg_viewers > 0) à au moins 10 viewers actifs et avec une esquisse. U = estimation HyperLogLog de la réunion des
-- esquisses de D. f2 = Σ unique_chatters (D) ÷ U ; f2_norm = (f2 − 1) ÷ (|D| − 1). Pas de chiffre sous jours_min journées. Non borné : l'estimation
-- peut sortir de [1, |D|] de quelques pour cent.
with params as (select 'chaine_a'::text as c, '2026-12-01'::text as d0, '2026-12-07'::text as d1, 7 as jours_min, false as exclure_cp, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from params p, generate_series(p.d0::date, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)), interval '1 day') g),
  cibles as (select p.c from params p),
  etat as (
    select j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  etat2 as (
    select e.d, e.t0, e.t1, e.c, (e.d < p.cp_avant) as cp,
           case when e.duree_s <= 0 then 'non_suivi'                                  -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < 80 * e.duree_s then 'lac'                      -- couverture < 80 %
                when exists (select 1 from marques m where m.d = e.d) then 'man'       -- journée marquée à la main
                else 'ok' end as statut,
           (e.duree_s > 0 and e.ecoute_s * 100 >= 80 * e.duree_s and e.ecoute_s * 100 < 95 * e.duree_s) as partielle,
           case when e.duree_s > 0 then round(least(e.ecoute_s, e.duree_s) / e.duree_s, 4) end as couverture
    from etat e cross join params p),
  ret as (
    select e.d, e.cp, r.unique_chatters as uc, r.avg_viewers, r.live_snaps, r.live_vsum, r.live_min, h.regs
    from etat2 e join daily_streamer_rollup r on r.d = e.d and r.c = e.c
                 join daily_hll h on h.d = e.d and h.c = e.c cross join params p
    where e.statut = 'ok' and r.avg_viewers > 0 and r.unique_chatters >= 10 and not (p.exclure_cp and e.cp)),
  -- réunion des esquisses : maximum par registre, puis estimation
  reg as (select g.i, max(get_byte(ret.regs, g.i)) as m from ret cross join generate_series(0, 2047) g(i) group by g.i),
  u as (select hll_card(sum(power(2::float8, -m)), (count(*) filter (where m = 0))::int) as n from reg),
  s as (select count(*) as n, count(*) filter (where cp) as n_cp, sum(uc) as personnes_jours from ret)
select s.n as n_jours, s.n_cp, s.personnes_jours, u.n as uniques_estimes,
       case when s.n >= p.jours_min and u.n > 0 then s.personnes_jours::numeric / u.n end as f2,
       case when s.n >= p.jours_min and s.n > 1 and u.n > 0 then (s.personnes_jours::numeric / u.n - 1) / (s.n - 1) end as f2_norm,
       (select count(*) filter (where statut = 'non_suivi') from etat2) as n_non_suivi,
       (select count(*) filter (where statut = 'lac') from etat2) as n_lac,
       (select count(*) filter (where statut = 'man') from etat2) as n_man,
       (select count(*) filter (where partielle) from etat2) as n_partielles,
       (select count(*) from etat2 e where e.statut = 'ok' and not exists (select 1 from daily_streamer_rollup r where r.d = e.d and r.c = e.c)) as n_sans_ligne
from s cross join u cross join params p;

-- @@ S1
-- S1 · Part en commun d'une paire (jour par jour, puis médiane sur la fenêtre) (exact)
-- Journée qui compte : les deux chaînes ont une ligne, au moins 20 viewers actifs chacune, couverture >= 80 %, journée non marquée à la main.
-- v = communs ÷ le plus petit des deux nombres d'actifs ; paire absente de la matrice : communs = 0. cp_paire : avant cp_avant ET v > 0,5 (la base est
-- au moins 20, donc au moins 10). exclure_cp = true retire ces journées-paires. Pas de chiffre sous jours_min journées.
with params as (select 'chaine_a'::text as ca, 'chaine_b'::text as cb, '2026-12-01'::text as d0, '2026-12-07'::text as d1, 7 as jours_min, false as exclure_cp, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from params p, generate_series(p.d0::date, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)), interval '1 day') g),
  cibles as (select p.ca as c from params p union select p.cb from params p),
  etat as (
    select j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  etat2 as (
    select e.d, e.t0, e.t1, e.c, (e.d < p.cp_avant) as cp,
           case when e.duree_s <= 0 then 'non_suivi'                                  -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < 80 * e.duree_s then 'lac'                      -- couverture < 80 %
                when exists (select 1 from marques m where m.d = e.d) then 'man'       -- journée marquée à la main
                else 'ok' end as statut,
           (e.duree_s > 0 and e.ecoute_s * 100 >= 80 * e.duree_s and e.ecoute_s * 100 < 95 * e.duree_s) as partielle,
           case when e.duree_s > 0 then round(least(e.ecoute_s, e.duree_s) / e.duree_s, 4) end as couverture
    from etat e cross join params p),
  pj0 as (
    select j.d, ra.unique_chatters as ua, rb.unique_chatters as ub, coalesce(m.shared_viewers, 0) as sh,
           coalesce(m.shared_viewers, 0)::numeric / least(ra.unique_chatters, rb.unique_chatters) as v, (j.d < p.cp_avant) as avant_cp
    from jours j cross join params p
      join etat2 ea on ea.d = j.d and ea.c = p.ca and ea.statut = 'ok'
      join etat2 eb on eb.d = j.d and eb.c = p.cb and eb.statut = 'ok'
      join daily_streamer_rollup ra on ra.d = j.d and ra.c = p.ca and ra.unique_chatters >= 20
      join daily_streamer_rollup rb on rb.d = j.d and rb.c = p.cb and rb.unique_chatters >= 20
      left join daily_overlap_matrix m on m.d = j.d and m.a = least(p.ca, p.cb) and m.b = greatest(p.ca, p.cb)),
  pj as (select pj0.*, (pj0.avant_cp and pj0.v > 0.5) as cp_paire from pj0),
  ret as (select pj.* from pj cross join params p where not (p.exclure_cp and pj.cp_paire)),
  s as (select count(*) as n, count(*) filter (where cp_paire) as n_cp, percentile_cont(0.5) within group (order by v::float8) as med_v,
               min(v) as min_v, max(v) as max_v, percentile_cont(0.5) within group (order by sh::float8) as med_sh from ret)
select s.n as n_jours, s.n_cp, case when s.n >= p.jours_min then s.med_v end as part_mediane, s.min_v, s.max_v,
       round(s.med_sh::numeric) as communs_mediane, (round(s.med_sh::numeric) < 20) as fragile
from s cross join params p;

-- @@ S1j
-- S1j · Part en commun d'une paire, valeur de chaque journée qui compte (détail de S1)
with params as (select 'chaine_a'::text as ca, 'chaine_b'::text as cb, '2026-12-01'::text as d0, '2026-12-07'::text as d1, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from params p, generate_series(p.d0::date, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)), interval '1 day') g),
  cibles as (select p.ca as c from params p union select p.cb from params p),
  etat as (
    select j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  etat2 as (
    select e.d, e.t0, e.t1, e.c, (e.d < p.cp_avant) as cp,
           case when e.duree_s <= 0 then 'non_suivi'                                  -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < 80 * e.duree_s then 'lac'                      -- couverture < 80 %
                when exists (select 1 from marques m where m.d = e.d) then 'man'       -- journée marquée à la main
                else 'ok' end as statut,
           (e.duree_s > 0 and e.ecoute_s * 100 >= 80 * e.duree_s and e.ecoute_s * 100 < 95 * e.duree_s) as partielle,
           case when e.duree_s > 0 then round(least(e.ecoute_s, e.duree_s) / e.duree_s, 4) end as couverture
    from etat e cross join params p),
  pj0 as (
    select j.d, ra.unique_chatters as ua, rb.unique_chatters as ub, coalesce(m.shared_viewers, 0) as sh,
           coalesce(m.shared_viewers, 0)::numeric / least(ra.unique_chatters, rb.unique_chatters) as v, (j.d < p.cp_avant) as avant_cp
    from jours j cross join params p
      join etat2 ea on ea.d = j.d and ea.c = p.ca and ea.statut = 'ok'
      join etat2 eb on eb.d = j.d and eb.c = p.cb and eb.statut = 'ok'
      join daily_streamer_rollup ra on ra.d = j.d and ra.c = p.ca and ra.unique_chatters >= 20
      join daily_streamer_rollup rb on rb.d = j.d and rb.c = p.cb and rb.unique_chatters >= 20
      left join daily_overlap_matrix m on m.d = j.d and m.a = least(p.ca, p.cb) and m.b = greatest(p.ca, p.cb)),
  pj as (select pj0.*, (pj0.avant_cp and pj0.v > 0.5) as cp_paire from pj0)
select d, sh as communs, least(ua, ub) as base, round(v, 4) as part, cp_paire from pj order by d;

-- @@ S5
-- S5 · Flux dirigés et asymétrie A → B / B → A (exact, en personnes-jours)
-- f_ab = Σ viewers(a → b), f_ba = Σ viewers(b → a) sur les journées où les deux chaînes ont une ligne, une couverture >= 80 % et ne sont pas marquées.
-- ratio_ab = f_ab ÷ f_ba (null si f_ba = 0) ; indice = (f_ab − f_ba) ÷ (f_ab + f_ba), de −1 à 1. Aucun chiffre sous volume_min personnes-jours (f_ab + f_ba) ;
-- fragile sous 2 × volume_min. part_raid_max : borne haute (raid_switch_count ÷ switches, les deux sens). cp_paire : règle de S1 lue dans la matrice.
with params as (select 'chaine_a'::text as ca, 'chaine_b'::text as cb, '2026-12-01'::text as d0, '2026-12-07'::text as d1, 10 as volume_min, false as exclure_cp, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from params p, generate_series(p.d0::date, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)), interval '1 day') g),
  cibles as (select p.ca as c from params p union select p.cb from params p),
  etat as (
    select j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  etat2 as (
    select e.d, e.t0, e.t1, e.c, (e.d < p.cp_avant) as cp,
           case when e.duree_s <= 0 then 'non_suivi'                                  -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < 80 * e.duree_s then 'lac'                      -- couverture < 80 %
                when exists (select 1 from marques m where m.d = e.d) then 'man'       -- journée marquée à la main
                else 'ok' end as statut,
           (e.duree_s > 0 and e.ecoute_s * 100 >= 80 * e.duree_s and e.ecoute_s * 100 < 95 * e.duree_s) as partielle,
           case when e.duree_s > 0 then round(least(e.ecoute_s, e.duree_s) / e.duree_s, 4) end as couverture
    from etat e cross join params p),
  sj as (
    select j.d, coalesce(j.d < p.cp_avant
             and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
             and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5, false) as cp_paire
    from jours j cross join params p
      join etat2 ea on ea.d = j.d and ea.c = p.ca and ea.statut = 'ok'
      join etat2 eb on eb.d = j.d and eb.c = p.cb and eb.statut = 'ok'
      join daily_streamer_rollup ra on ra.d = j.d and ra.c = p.ca
      join daily_streamer_rollup rb on rb.d = j.d and rb.c = p.cb
      left join daily_overlap_matrix m on m.d = j.d and m.a = least(p.ca, p.cb) and m.b = greatest(p.ca, p.cb)),
  ret as (select sj.* from sj cross join params p where not (p.exclure_cp and sj.cp_paire)),
  fl as (
    select coalesce(sum(s.viewers) filter (where s.a = p.ca and s.b = p.cb), 0) as f_ab,
           coalesce(sum(s.viewers) filter (where s.a = p.cb and s.b = p.ca), 0) as f_ba,
           coalesce(sum(s.switches), 0) as passages, coalesce(sum(s.raid_switch_count), 0) as passages_raid
    from daily_switches_rollup s join ret on ret.d = s.d cross join params p
    where (s.a = p.ca and s.b = p.cb) or (s.a = p.cb and s.b = p.ca))
select (select count(*) from ret) as n_jours, (select count(*) filter (where cp_paire) from ret) as n_cp, fl.f_ab, fl.f_ba,
       case when fl.f_ab + fl.f_ba >= p.volume_min and fl.f_ba > 0 then fl.f_ab::numeric / fl.f_ba end as ratio_ab,
       case when fl.f_ab + fl.f_ba >= p.volume_min then (fl.f_ab - fl.f_ba)::numeric / (fl.f_ab + fl.f_ba) end as indice,
       (fl.f_ab + fl.f_ba < 2 * p.volume_min) as fragile, fl.passages_raid::numeric / nullif(fl.passages, 0) as part_raid_max
from fl cross join params p;

-- @@ C1
-- C1 · Variation des viewers moyens et du pic entre deux fenêtres adjacentes (exact au relevé)
-- Fenêtre B = les n dernières journées terminées jusqu'à d1 ; fenêtre A = les n journées d'avant. Jours de live = avg_viewers > 0. Sont exclus : les journées
-- non suivies et celles à couverture < 80 % ; gardés : journées marquées à la main et chat partagé (ils ne touchent pas le nombre annoncé par Twitch).
-- moyenne = moyenne des avg_viewers du jour ; pic = moyenne des peak_viewers du jour. c1 = valeur(B) ÷ valeur(A) − 1. Pas de chiffre si une fenêtre a moins de jours_min jours de live.
with params as (select 'chaine_a'::text as c, '2026-12-07'::text as d1, 7 as n, 4 as jours_min, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           case when g::date > least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) - p.n then 'B' else 'A' end as fen,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from params p, generate_series((least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) - (2 * p.n - 1)), least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)), interval '1 day') g),
  cibles as (select p.c from params p),
  etat as (
    select j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  etat2 as (
    select e.d, e.t0, e.t1, e.c, (e.d < p.cp_avant) as cp,
           case when e.duree_s <= 0 then 'non_suivi'                                  -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < 80 * e.duree_s then 'lac'                      -- couverture < 80 %
                when exists (select 1 from marques m where m.d = e.d) then 'man'       -- journée marquée à la main
                else 'ok' end as statut,
           (e.duree_s > 0 and e.ecoute_s * 100 >= 80 * e.duree_s and e.ecoute_s * 100 < 95 * e.duree_s) as partielle,
           case when e.duree_s > 0 then round(least(e.ecoute_s, e.duree_s) / e.duree_s, 4) end as couverture
    from etat e cross join params p),
  ret as (select e.d, case when e.d > to_char(least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) - p.n, 'YYYY-MM-DD') then 'B' else 'A' end as fen, r.avg_viewers, r.peak_viewers
          from etat2 e join daily_streamer_rollup r on r.d = e.d and r.c = e.c cross join params p
          where e.statut in ('ok', 'man') and r.avg_viewers > 0),
  w as (select fen, count(*) as n, avg(avg_viewers) as mv, avg(peak_viewers) as mp from ret group by fen)
select coalesce(a.n, 0) as n_a, coalesce(b.n, 0) as n_b, a.mv as moyenne_a, b.mv as moyenne_b, a.mp as pic_a, b.mp as pic_b,
       case when a.n >= p.jours_min and b.n >= p.jours_min and a.mv > 0 then b.mv / a.mv - 1 end as c1_moyenne,
       case when a.n >= p.jours_min and b.n >= p.jours_min and a.mp > 0 then b.mp / a.mp - 1 end as c1_pic
from params p left join (select * from w where fen = 'A') a on true left join (select * from w where fen = 'B') b on true;

-- @@ C2
-- C2 · Variation des viewers actifs entre deux fenêtres adjacentes (exact)
-- Mêmes fenêtres que C1. Valeur = moyenne des unique_chatters sur les journées retenues de live (avg_viewers > 0) à au moins 10 viewers actifs.
-- Une variation est une base de comparaison : exclure_cp vaut true par défaut (journées avant cp_avant écartées). n_cp_a, n_cp_b : journées en chat partagé possible gardées.
with params as (select 'chaine_a'::text as c, '2026-12-07'::text as d1, 7 as n, 4 as jours_min, true as exclure_cp, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           case when g::date > least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) - p.n then 'B' else 'A' end as fen,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from params p, generate_series((least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) - (2 * p.n - 1)), least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)), interval '1 day') g),
  cibles as (select p.c from params p),
  etat as (
    select j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  etat2 as (
    select e.d, e.t0, e.t1, e.c, (e.d < p.cp_avant) as cp,
           case when e.duree_s <= 0 then 'non_suivi'                                  -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < 80 * e.duree_s then 'lac'                      -- couverture < 80 %
                when exists (select 1 from marques m where m.d = e.d) then 'man'       -- journée marquée à la main
                else 'ok' end as statut,
           (e.duree_s > 0 and e.ecoute_s * 100 >= 80 * e.duree_s and e.ecoute_s * 100 < 95 * e.duree_s) as partielle,
           case when e.duree_s > 0 then round(least(e.ecoute_s, e.duree_s) / e.duree_s, 4) end as couverture
    from etat e cross join params p),
  ret as (select e.d, e.cp, case when e.d > to_char(least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) - p.n, 'YYYY-MM-DD') then 'B' else 'A' end as fen, r.unique_chatters as uc
          from etat2 e join daily_streamer_rollup r on r.d = e.d and r.c = e.c cross join params p
          where e.statut = 'ok' and r.avg_viewers > 0 and r.unique_chatters >= 10 and not (p.exclure_cp and e.cp)),
  w as (select fen, count(*) as n, avg(uc) as mv, count(*) filter (where cp) as n_cp from ret group by fen)
select coalesce(a.n, 0) as n_a, coalesce(b.n, 0) as n_b, a.mv as moyenne_a, b.mv as moyenne_b, coalesce(a.n_cp, 0) as n_cp_a, coalesce(b.n_cp, 0) as n_cp_b,
       case when a.n >= p.jours_min and b.n >= p.jours_min and a.mv > 0 then b.mv / a.mv - 1 end as c2
from params p left join (select * from w where fen = 'A') a on true left join (select * from w where fen = 'B') b on true;

-- @@ C5
-- C5 · Heures de live (exact au relevé)
-- Lives (table lives) dont le premier relevé tombe un jour retenu : jour suivi et couverture >= 80 % (les journées marquées à la main et le chat partagé sont gardés :
-- les relevés ne les touchent pas). heures = Σ (e − s) ÷ 3 600 000 ; heures_par_jour = heures ÷ journées retenues (jours sans live compris). Un live compte en entier
-- le jour où il commence, même s'il finit le lendemain. n_fin_inconnue : lives sans fin observée (heures = minimum).
with params as (select 'chaine_a'::text as c, '2026-12-01'::text as d0, '2026-12-07'::text as d1, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from params p, generate_series(p.d0::date, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)), interval '1 day') g),
  cibles as (select p.c from params p),
  etat as (
    select j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  etat2 as (
    select e.d, e.t0, e.t1, e.c, (e.d < p.cp_avant) as cp,
           case when e.duree_s <= 0 then 'non_suivi'                                  -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < 80 * e.duree_s then 'lac'                      -- couverture < 80 %
                when exists (select 1 from marques m where m.d = e.d) then 'man'       -- journée marquée à la main
                else 'ok' end as statut,
           (e.duree_s > 0 and e.ecoute_s * 100 >= 80 * e.duree_s and e.ecoute_s * 100 < 95 * e.duree_s) as partielle,
           case when e.duree_s > 0 then round(least(e.ecoute_s, e.duree_s) / e.duree_s, 4) end as couverture
    from etat e cross join params p),
  jr as (select e.d, e.t0, e.t1 from etat2 e where e.statut in ('ok', 'man')),
  lv as (select l.* from lives l join jr on l.s >= jr.t0 and l.s < jr.t1 cross join params p where l.c = p.c)
select (select count(*) from jr) as n_jours, (select count(*) from lv) as n_lives,
       (select coalesce(sum(e - s), 0) / 3600000.0 from lv) as heures,
       (select coalesce(sum(e - s), 0) / 3600000.0 from lv) / nullif((select count(*) from jr), 0) as heures_par_jour,
       (select count(*) filter (where not end_known) from lv) as n_fin_inconnue, (select count(*) filter (where not start_known) from lv) as n_debut_inconnu,
       (select count(*) filter (where statut = 'lac') from etat2) as n_lac, (select count(*) filter (where statut = 'non_suivi') from etat2) as n_non_suivi;

-- @@ I1
-- I1 · Réciprocité des raids d'une chaîne (exact, minimum)
-- Raids retenus : doublon écarté si un raid de la même paire (de, vers) précède de 60 s ou moins (le précédent compte même s'il est lui-même écarté),
-- chaîne qui reçoit suivie et à couverture >= 80 ce jour-là. Partenaires = chaînes SUIVIES qui ont raidé c ; réciproques = celles que c a raidées aussi.
-- i1 = réciproques ÷ partenaires ; pas de chiffre sous n_min partenaires.
with params as (select 'chaine_a'::text as c, '2026-12-01'::text as d0, '2026-12-07'::text as d1, 5 as n_min, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from params p, generate_series(p.d0::date, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)), interval '1 day') g),
  cibles as (select c from channels union select p.c from params p),
  etat as (
    select j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  etat2 as (
    select e.d, e.t0, e.t1, e.c, (e.d < p.cp_avant) as cp,
           case when e.duree_s <= 0 then 'non_suivi'                                  -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < 80 * e.duree_s then 'lac'                      -- couverture < 80 %
                when exists (select 1 from marques m where m.d = e.d) then 'man'       -- journée marquée à la main
                else 'ok' end as statut,
           (e.duree_s > 0 and e.ecoute_s * 100 >= 80 * e.duree_s and e.ecoute_s * 100 < 95 * e.duree_s) as partielle,
           case when e.duree_s > 0 then round(least(e.ecoute_s, e.duree_s) / e.duree_s, 4) end as couverture
    from etat e cross join params p),
  raids as (select r.ts, r.from_channel, r.to_channel,
                  lag(r.ts) over (partition by r.from_channel, r.to_channel order by r.ts) as pts   -- raid précédent de la même paire, gardé ou non
           from raid_events r),
  rv as (select x.ts, x.from_channel, x.to_channel from raids x
         join jours j on x.ts >= j.t0 and x.ts < j.t1
         join etat2 e on e.d = j.d and e.c = x.to_channel and e.statut in ('ok', 'man')   -- couverture de la chaîne qui REÇOIT
         where x.pts is null or x.ts - x.pts > 60000),
  ent as (select distinct rv.from_channel as x from rv cross join params p
          where rv.to_channel = p.c and rv.from_channel <> p.c and rv.from_channel in (select c from channels)),
  rec as (select ent.x from ent cross join params p where exists (select 1 from rv where rv.from_channel = p.c and rv.to_channel = ent.x))
select (select count(*) from rv cross join params p where rv.to_channel = p.c) as n_raids_recus, (select count(*) from ent) as n_partenaires,
       (select count(*) from rec) as n_reciproques,
       case when (select count(*) from ent) >= p.n_min then (select count(*) from rec)::numeric / nullif((select count(*) from ent), 0) end as i1
from params p;

-- @@ I1r
-- I1r · Réciprocité des raids du réseau (paires de chaînes suivies)
-- Mêmes raids retenus que I1. Paires non ordonnées de chaînes suivies reliées par au moins un raid ; réciproque = raids dans les deux sens.
with params as (select '2026-12-01'::text as d0, '2026-12-07'::text as d1, 5 as n_min, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from params p, generate_series(p.d0::date, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)), interval '1 day') g),
  cibles as (select c from channels),
  etat as (
    select j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  etat2 as (
    select e.d, e.t0, e.t1, e.c, (e.d < p.cp_avant) as cp,
           case when e.duree_s <= 0 then 'non_suivi'                                  -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < 80 * e.duree_s then 'lac'                      -- couverture < 80 %
                when exists (select 1 from marques m where m.d = e.d) then 'man'       -- journée marquée à la main
                else 'ok' end as statut,
           (e.duree_s > 0 and e.ecoute_s * 100 >= 80 * e.duree_s and e.ecoute_s * 100 < 95 * e.duree_s) as partielle,
           case when e.duree_s > 0 then round(least(e.ecoute_s, e.duree_s) / e.duree_s, 4) end as couverture
    from etat e cross join params p),
  raids as (select r.ts, r.from_channel, r.to_channel,
                  lag(r.ts) over (partition by r.from_channel, r.to_channel order by r.ts) as pts   -- raid précédent de la même paire, gardé ou non
           from raid_events r),
  rv as (select x.ts, x.from_channel, x.to_channel from raids x
         join jours j on x.ts >= j.t0 and x.ts < j.t1
         join etat2 e on e.d = j.d and e.c = x.to_channel and e.statut in ('ok', 'man')   -- couverture de la chaîne qui REÇOIT
         where x.pts is null or x.ts - x.pts > 60000),
  pr as (select least(from_channel, to_channel) as a, greatest(from_channel, to_channel) as b, count(distinct from_channel) as sens
         from rv where from_channel in (select c from channels) and to_channel in (select c from channels) and from_channel <> to_channel group by 1, 2)
select (select count(*) from pr) as n_paires, (select count(*) from pr where sens = 2) as n_reciproques,
       case when (select count(*) from pr) >= p.n_min then (select count(*) from pr where sens = 2)::numeric / nullif((select count(*) from pr), 0) end as i1_reseau
from params p;

-- @@ I2
-- I2 · Bilan des raids reçus à 30 minutes (constat sur raid_bilan, exact)
-- Raids reçus par c dont l'heure tombe dans la fenêtre, doublons écartés comme en I1. Complet = etat 'complet' (la couverture est déjà dans cet état : les marques
-- de journée ne s'appliquent pas). Isolé = complet sans autre raid dans la fenêtre. tenue30 = v30 ÷ avant − 1, médiane sur les isolés avec avant > 0 et v30 connu ;
-- pas de chiffre sous n_min raids exploitables. part_lisibles = lisibles ÷ complets. Un constat, jamais une cause.
with params as (select 'chaine_a'::text as c, '2026-12-01'::text as d0, '2026-12-07'::text as d1, 5 as n_min), -- PARAMS
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from params p, generate_series(p.d0::date, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)), interval '1 day') g),
  rb as (select b.*, lag(b.ts) over (partition by b.from_channel, b.to_channel order by b.ts) as pts from raid_bilan b),
  rw as (select rb.* from rb join jours j on rb.ts >= j.t0 and rb.ts < j.t1 cross join params p
         where rb.to_channel = p.c and (rb.pts is null or rb.ts - rb.pts > 60000)),
  iso as (select (rw.v30::numeric / rw.avant::numeric - 1) as g from rw where rw.etat = 'complet' and rw.autres_raids = 0 and rw.avant > 0 and rw.v30 is not null)
select (select count(*) from rw) as n_bilans, (select count(*) from rw where etat = 'complet') as n_complets,
       (select count(*) from rw where etat = 'complet' and lisible) as n_lisibles,
       (select count(*) from rw where etat = 'complet' and autres_raids = 0) as n_isoles, (select count(*) from iso) as n_exploitables,
       (select count(*) from rw where etat = 'complet' and lisible)::numeric / nullif((select count(*) from rw where etat = 'complet'), 0) as part_lisibles,
       case when (select count(*) from iso) >= p.n_min then (select percentile_cont(0.5) within group (order by g::float8) from iso) end as tenue30_mediane
from params p;

-- @@ S2
-- S2 · Densité du réseau : part des paires de chaînes solides (exact)
-- Chaînes éligibles : au moins jours_min journées retenues à 20 viewers actifs ou plus. Paire solide : au moins jours_min journées qui comptent (S1)
-- et médiane des communs, arrondie, d'au moins 20 (non fragile). densite = paires solides ÷ (N × (N − 1) ÷ 2), N = chaînes éligibles ; pas de chiffre sous 2 chaînes.
-- Les groupes (communautés) ne sont PAS définis : reportés (voir ETUDE-STATISTIQUE.md §11).
with params as (select '2026-12-01'::text as d0, '2026-12-07'::text as d1, 7 as jours_min, false as exclure_cp, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from params p, generate_series(p.d0::date, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)), interval '1 day') g),
  cibles as (select c from channels),
  etat as (
    select j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  etat2 as (
    select e.d, e.t0, e.t1, e.c, (e.d < p.cp_avant) as cp,
           case when e.duree_s <= 0 then 'non_suivi'                                  -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < 80 * e.duree_s then 'lac'                      -- couverture < 80 %
                when exists (select 1 from marques m where m.d = e.d) then 'man'       -- journée marquée à la main
                else 'ok' end as statut,
           (e.duree_s > 0 and e.ecoute_s * 100 >= 80 * e.duree_s and e.ecoute_s * 100 < 95 * e.duree_s) as partielle,
           case when e.duree_s > 0 then round(least(e.ecoute_s, e.duree_s) / e.duree_s, 4) end as couverture
    from etat e cross join params p),
  pj0 as (
    select ea.c as a, eb.c as b, j.d, ra.unique_chatters as ua, rb.unique_chatters as ub, coalesce(m.shared_viewers, 0) as sh,
           coalesce(m.shared_viewers, 0)::numeric / least(ra.unique_chatters, rb.unique_chatters) as v, (j.d < p.cp_avant) as avant_cp
    from jours j cross join params p
      join etat2 ea on ea.d = j.d and ea.statut = 'ok'
      join etat2 eb on eb.d = j.d and eb.statut = 'ok' and eb.c > ea.c
      join daily_streamer_rollup ra on ra.d = j.d and ra.c = ea.c and ra.unique_chatters >= 20
      join daily_streamer_rollup rb on rb.d = j.d and rb.c = eb.c and rb.unique_chatters >= 20
      left join daily_overlap_matrix m on m.d = j.d and m.a = ea.c and m.b = eb.c),
  pr as (select a, b, count(*) as n, percentile_cont(0.5) within group (order by sh::float8) as med_sh
         from pj0 cross join params p where not (p.exclure_cp and pj0.avant_cp and pj0.v > 0.5) group by a, b),
  sol as (select pr.a, pr.b from pr cross join params p where pr.n >= p.jours_min and round(pr.med_sh::numeric) >= 20),   -- paire solide : retenue et non fragile
  elig as (select e.c from etat2 e join daily_streamer_rollup r on r.d = e.d and r.c = e.c cross join params p
           where e.statut = 'ok' and r.unique_chatters >= 20 group by e.c, p.jours_min having count(*) >= p.jours_min)
select (select count(*) from elig) as n_chaines, (select count(*) from pr cross join params p where pr.n >= p.jours_min) as n_paires_retenues,
       (select count(*) from sol) as n_paires_solides,
       case when (select count(*) from elig) >= 2 then (select count(*) from sol)::numeric / ((select count(*) from elig) * ((select count(*) from elig) - 1) / 2.0) end as densite;

-- @@ S3
-- S3 · Centralité d'une chaîne : nombre de voisines solides (exact)
-- degre = nombre de paires solides (voir S2) qui contiennent la chaîne ; une ligne par chaîne éligible.
with params as (select '2026-12-01'::text as d0, '2026-12-07'::text as d1, 7 as jours_min, false as exclure_cp, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from params p, generate_series(p.d0::date, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)), interval '1 day') g),
  cibles as (select c from channels),
  etat as (
    select j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  etat2 as (
    select e.d, e.t0, e.t1, e.c, (e.d < p.cp_avant) as cp,
           case when e.duree_s <= 0 then 'non_suivi'                                  -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < 80 * e.duree_s then 'lac'                      -- couverture < 80 %
                when exists (select 1 from marques m where m.d = e.d) then 'man'       -- journée marquée à la main
                else 'ok' end as statut,
           (e.duree_s > 0 and e.ecoute_s * 100 >= 80 * e.duree_s and e.ecoute_s * 100 < 95 * e.duree_s) as partielle,
           case when e.duree_s > 0 then round(least(e.ecoute_s, e.duree_s) / e.duree_s, 4) end as couverture
    from etat e cross join params p),
  pj0 as (
    select ea.c as a, eb.c as b, j.d, ra.unique_chatters as ua, rb.unique_chatters as ub, coalesce(m.shared_viewers, 0) as sh,
           coalesce(m.shared_viewers, 0)::numeric / least(ra.unique_chatters, rb.unique_chatters) as v, (j.d < p.cp_avant) as avant_cp
    from jours j cross join params p
      join etat2 ea on ea.d = j.d and ea.statut = 'ok'
      join etat2 eb on eb.d = j.d and eb.statut = 'ok' and eb.c > ea.c
      join daily_streamer_rollup ra on ra.d = j.d and ra.c = ea.c and ra.unique_chatters >= 20
      join daily_streamer_rollup rb on rb.d = j.d and rb.c = eb.c and rb.unique_chatters >= 20
      left join daily_overlap_matrix m on m.d = j.d and m.a = ea.c and m.b = eb.c),
  pr as (select a, b, count(*) as n, percentile_cont(0.5) within group (order by sh::float8) as med_sh
         from pj0 cross join params p where not (p.exclure_cp and pj0.avant_cp and pj0.v > 0.5) group by a, b),
  sol as (select pr.a, pr.b from pr cross join params p where pr.n >= p.jours_min and round(pr.med_sh::numeric) >= 20),   -- paire solide : retenue et non fragile
  elig as (select e.c from etat2 e join daily_streamer_rollup r on r.d = e.d and r.c = e.c cross join params p
           where e.statut = 'ok' and r.unique_chatters >= 20 group by e.c, p.jours_min having count(*) >= p.jours_min)
select elig.c, (select count(*) from sol where sol.a = elig.c or sol.b = elig.c) as degre
from elig order by degre desc, elig.c;
