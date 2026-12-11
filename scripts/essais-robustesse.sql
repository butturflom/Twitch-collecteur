-- Essais de robustesse du lot S4 de l'étude statistique (ETUDE-STATISTIQUE.md §12). LECTURE SEULE : des `select`, rien n'est écrit.
-- Construits à partir de scripts/metriques-reference.sql : MÊMES formules, MÊMES règles de marquage des journées (non_suivi, lac, man, ok), MÊMES sources
-- (rollups jamais purgés, daily_coverage, channels, lives, raid_events, raid_bilan ; jamais de table brute, jamais d'intersection d'esquisses). Aucune définition nouvelle.
-- Ce qui change : les requêtes ne portent plus sur une chaîne et une plage mais sur TOUTES les chaînes (ou une liste de paires) et sur des FENÊTRES GLISSANTES,
-- avec des VARIANTES (seuil déplacé, règle de jours inversée) calculées dans la même passe. Les seuils de volume du §11 (10 minutes de live, 7 journées, 4 journées, 10 personnes-jours,
-- 5 partenaires ou raids) ne sont PAS appliqués ici : les colonnes qui les portent sont renvoyées (n_jours, minutes_live, n_a, n_b, f_ab, f_ba, n_partenaires, n_paires,
-- n_exploitables) et scripts/analyse-robustesse.mjs les applique et les déplace. Les valeurs sont donc renvoyées même sous le seuil : ne jamais les lire sans lui.
--
-- Chaque bloc commence par « -- @@ identifiant ». On le copie dans le SQL Editor de Supabase, on règle la première ligne (« -- PARAMS »), on le lance, et on range les lignes
-- renvoyées dans resultats-s4.json (requetes.<identifiant>.lignes : une ligne = un objet colonne → valeur ; concaténer les lots et les trois épreuves dans le même tableau).
--
-- Paramètres communs (première ligne de chaque bloc) :
--   d0, d1      premier et dernier jour (AAAA-MM-JJ, heure de Paris) ; défaut 23/11 (premier rollup) au 10/12 ; seules les journées TERMINÉES comptent (coupé à hier).
--   epreuve     'fen'   fenêtres glissantes de 5, 7 et 10 jours (E-fen, E-ordre, E-taille) : variante « ref » seule ;
--               'seuil' une seule taille (taille, défaut 7) : référence + seuils déplacés (E-seuil) ;
--               'jours' une seule taille : référence + règles de jours inversées (E-jours) ;
--               'ref'   une seule taille : référence seule (contrôle contre metriques-reference.sql, test-essais-robustesse).
--   taille      taille de la fenêtre (epreuve 'seuil', 'jours', 'ref') ; pour C1 et C2, n (chaque fenêtre A et B compte n jours).
--   pas         écart en jours entre deux débuts de fenêtre (défaut 2 ; 3 pour P3, F2, S3 ; 1 pour C1 et C2).
--   lot, nb_lots  répartition des chaînes en nb_lots lots (rang alphabétique modulo nb_lots = lot), pour P1, P2, P3, F2, C1, C2 et C5 ; utile surtout à P3 et F2, lourds (voir leur en-tête).
--   n_paires    S1 et S5 : nombre de paires gardées (défaut 150).  jmin  S3 : journées minimum (0 = moitié de la taille, arrondie au-dessus).
--   cp_avant    première journée sans chat partagé : '2026-12-12' (collecteur 1.6.18).
-- Variantes (colonne vid) : ref · couv-/couv+ (seuil de couverture 80 % → 70 / 90 %) · act-/act+ (viewers actifs minimum × 0,5 / × 1,5) · comm-/comm+ (communs de la paire solide)
--   jmin-/jmin+ (± 2 journées de la paire solide) · dbl-/dbl+ (fenêtre de doublon des raids 30 s / 90 s) · man (règle des journées marquées inversée) · cpx (chaînes-jours
--   touchées par le chat partagé écartées : proxy d'essai, voir §12.2) · cpp (paires-jours à plus de 50 % en commun écartées, règle de paire de S1 et S5).
-- IMPORTANT : exclure_cp = vrai (règle du §11) écarte TOUTES les journées avant le 12/12, donc toutes celles de l'étude : il n'est pas lancé ; cpx et cpp le remplacent (§12.2).
--
-- VERSIONS AGRÉGÉES (blocs « -- @@ <ID>_AGG », ID = P1, P2, P3, F2, S1, S5, S3, C1, C2, C5, I1, I2, plus I2d_AGG) : les mêmes CTE que le bloc brut du même nom, puis les STATISTIQUES des épreuves calculées ici
-- (Spearman = corr() sur des rangs moyens, recouvrement du top 10, écart relatif symétrique ou en points, concordance de signe, effectifs de cellules, unités affichables sous seuil de volume
-- déplacé, E-retrait) : une ligne par (métrique × mesure × taille × strate × variante), environ 30 lignes par exécution, de quoi remplir resultats-s4.json (schéma resultats-s4/2) à la main.
-- Elles ne redéfinissent aucune métrique ; le script test-essais-robustesse.mjs prouve qu'elles donnent les mêmes statistiques que le calcul du script à partir des lignes brutes. Les blocs bruts restent
-- disponibles (tests, contrôle). Paramètres de plus des blocs agrégés : taille_fen (0 = tailles 5, 7 et 10 ; 5, 7 ou 10 = une seule taille : à utiliser pour P3 et F2, lourds) ; ordre_n, ordre_n_strate, top_n, signe_n
-- (effectifs minimum du §12.3 : 20, 10, 40, 30 : ne les changer que pour un essai). nb_lots doit rester à 1 dans les blocs agrégés (les statistiques croisent toutes les chaînes).
--
-- BLOCS « TOUT » (« -- @@ <ID>_TOUT », sans commentaires, à coller tels quels) : UNE exécution = les épreuves fen + seuil + jours du bloc <ID>_AGG, mêmes lignes que les trois exécutions concaténées (prouvé par test-essais-robustesse.mjs).
-- Paramètres : d0, d1, cp_avant, pas (grille de fen, tailles 5, 7 et 10) et pas_sj (grille de seuil et jours, taille 7) ; défauts : pas 2 et pas_sj 3 (C1, C2 : 1 et 1 ; S3 : 3 et 3). P3 et F2 n'ont pas de bloc TOUT (optionnels, lourds) ; S3 est coupé en S3_TOUT_1 (fen + jours) et S3_TOUT_2 (seuil), à lancer seuls.
--
-- Ordre conseillé (voir ETUDE-STATISTIQUE.md §12.4) : I2d_AGG, I2_TOUT, I1_TOUT, C5_TOUT, P1_TOUT, P2_TOUT, C1_TOUT, C2_TOUT, S1_TOUT, S5_TOUT, S3_TOUT_1, S3_TOUT_2 ; puis, optionnels, P3_AGG et F2_AGG à un moment calme. Autrefois (blocs bruts et _AGG séparés) : S4_STRATES ; puis, pour chaque bloc, epreuve = 'fen', puis 'seuil', puis 'jours' (taille 7, pas 3) ; P3 et F2 par 5 lots ; I2d une fois.

-- @@ S4_STRATES
-- S4_STRATES · Taille des chaînes : viewers actifs moyens par chaîne et tercile (strates de E-taille)
-- Une ligne par chaîne ayant au moins 3 journées retenues (statut ok, couverture >= 80 %) avec une ligne de rollup ; moy_actifs = moyenne de unique_chatters sur ces journées ;
-- tercile = 1 (petites) à 3 (grandes) par ntile. Épreuve fixée à « ref » : ne pas changer epreuve. Coût : ~2 300 lignes de daily_streamer_rollup et de daily_coverage, 100 de channels. Sortie : <= 100 lignes.
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 0 as lot, 1 as nb_lots, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx) as (values
    ('ref', 'ref', 80, false, false)),
  vv as (select v.* from variantes v cross join params p where v.groupe = 'ref'),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (select 7 as taille, fin.d0 as w0, fin.d1 as w1 from fin),
  cibles as (select x.c from (select c, row_number() over (order by c) as rn from channels) x cross join params p where (x.rn - 1) % p.nb_lots = p.lot),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  moy as (select o.c, count(*) as n_jours, avg(r.unique_chatters) as moy_actifs
          from ok o join daily_streamer_rollup r on r.d = o.d and r.c = o.c where o.vid = 'ref' group by o.c having count(*) >= 3)
select c, n_jours, round(moy_actifs, 2) as moy_actifs, ntile(3) over (order by moy_actifs, c) as tercile from moy order by c;

-- @@ P1
-- P1 · Part qui écrit chaque minute de live, par chaîne et par fenêtre (reprend P1 de metriques-reference.sql)
-- Mêmes sommes que P1 ; le seuil de 10 minutes de live n'est PAS appliqué ici (colonne minutes_live : le script analyse-robustesse.mjs l'applique et le déplace). Une ligne par (fenêtre, variante, chaîne) ayant au moins une journée retenue.
-- Coût : ~2 300 lignes de daily_streamer_rollup et de daily_coverage, 14 000 de daily_overlap_matrix (cpx). Sortie (100 chaînes) : fen ~1 800 lignes (18 fenêtres à pas 2) ; seuil ~1 200 et jours ~1 200 (4 fenêtres de 7 jours à pas 3 × 3 variantes).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 0 as lot, 1 as nb_lots, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx) as (values
    ('ref', 'ref', 80, false, false),
    ('couv-', 'seuil', 70, false, false),
    ('couv+', 'seuil', 90, false, false),
    ('man', 'jours', 80, true, false),
    ('cpx', 'jours', 80, false, true)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + t.taille - 1) as w1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g),
  cibles as (select x.c from (select c, row_number() over (order by c) as rn from channels) x cross join params p where (x.rn - 1) % p.nb_lots = p.lot),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  ret as materialized (select f.taille, f.w0, f.w1, o.vid, o.c, r.live_snaps, r.live_vsum, r.live_min, r.live_writers
          from fen f join ok o on o.dj between f.w0 and f.w1
            join daily_streamer_rollup r on r.d = o.d and r.c = o.c
          where r.live_snaps is not null)
select p.epreuve, r.taille, to_char(r.w0, 'YYYY-MM-DD') as w0, to_char(r.w1, 'YYYY-MM-DD') as w1, r.vid, r.c, count(*) as n_jours, sum(r.live_min) as minutes_live,
       round(sum(r.live_vsum)::numeric / nullif(sum(r.live_snaps), 0), 3) as viewers_moyens,
       case when sum(r.live_vsum) > 0 and sum(r.live_min) > 0
            then round((sum(r.live_writers)::numeric / sum(r.live_min)) / (sum(r.live_vsum)::numeric / sum(r.live_snaps)), 6) end as p1
from ret r cross join params p
group by p.epreuve, r.taille, r.w0, r.w1, r.vid, r.c order by r.taille, r.w0, r.vid, r.c;

-- @@ P2
-- P2 · Messages par viewer actif et par jour, par chaîne et par fenêtre (reprend P2)
-- Mêmes sommes que P2 (journées retenues à au moins act_min viewers actifs ; act_min = 10 en référence). Le minimum de journées (7) n'est PAS appliqué ici : colonne n_jours, seuil appliqué et déplacé par analyse-robustesse.mjs.
-- Coût : ~2 300 lignes de rollup et de couverture, 14 000 de matrice (cpx). Sortie : fen ~1 800 lignes ; seuil ~2 000 (5 variantes) ; jours ~1 200.
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 0 as lot, 1 as nb_lots, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx, act_min) as (values
    ('ref', 'ref', 80, false, false, 10),
    ('couv-', 'seuil', 70, false, false, 10),
    ('couv+', 'seuil', 90, false, false, 10),
    ('man', 'jours', 80, true, false, 10),
    ('cpx', 'jours', 80, false, true, 10),
    ('act-', 'seuil', 80, false, false, 5),
    ('act+', 'seuil', 80, false, false, 15)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + t.taille - 1) as w1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g),
  cibles as (select x.c from (select c, row_number() over (order by c) as rn from channels) x cross join params p where (x.rn - 1) % p.nb_lots = p.lot),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid, v.act_min,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  ret as (select f.taille, f.w0, f.w1, o.vid, o.c, r.unique_chatters as uc, r.total_messages as tm
          from fen f join ok o on o.dj between f.w0 and f.w1
            join daily_streamer_rollup r on r.d = o.d and r.c = o.c and r.unique_chatters >= o.act_min)
select p.epreuve, r.taille, to_char(r.w0, 'YYYY-MM-DD') as w0, to_char(r.w1, 'YYYY-MM-DD') as w1, r.vid, r.c, count(*) as n_jours, sum(r.tm) as messages, sum(r.uc) as personnes_jours, round(sum(r.tm)::numeric / nullif(sum(r.uc), 0), 6) as p2
from ret r cross join params p
group by p.epreuve, r.taille, r.w0, r.w1, r.vid, r.c order by r.taille, r.w0, r.vid, r.c;

-- @@ P3
-- P3 · Viewers actifs de la période ÷ viewers moyens, par chaîne et par fenêtre (reprend P3 ; estimé ± 2,3 %)
-- Réunion des esquisses (maximum par registre), jamais une intersection. Seuil de 10 minutes de live non appliqué ici (colonne minutes_live).
-- REQUÊTE LOURDE : 2 048 registres par esquisse. Lancer par lots : nb_lots = 5 et lot = 0, 1, 2, 3, 4 (chaînes réparties par rang alphabétique), pas = 3 ; si 57014 (délai dépassé), passer nb_lots à 10.
-- Coût (live_* existe depuis le 04/12 : ~600 chaînes-jours avec esquisse) : lignes de registres générées ≈ 600 × 2 048 × (fenêtres par jour : 7,3 en fen à pas 3, 2,3 en seuil et jours) ≈ 9 millions en fen, 8,5 millions en seuil (3 variantes), 8,5 millions en jours, soit ~2 millions par lot de 20 chaînes. Sortie : fen ~700 lignes, seuil et jours ~300 chacune (tous lots).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 0 as lot, 1 as nb_lots, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx) as (values
    ('ref', 'ref', 80, false, false),
    ('couv-', 'seuil', 70, false, false),
    ('couv+', 'seuil', 90, false, false),
    ('man', 'jours', 80, true, false),
    ('cpx', 'jours', 80, false, true)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + t.taille - 1) as w1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g),
  cibles as (select x.c from (select c, row_number() over (order by c) as rn from channels) x cross join params p where (x.rn - 1) % p.nb_lots = p.lot),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  ret as (select f.taille, f.w0, f.w1, o.vid, o.c, r.live_snaps, r.live_vsum, r.live_min, h.regs
          from fen f join ok o on o.dj between f.w0 and f.w1
            join daily_streamer_rollup r on r.d = o.d and r.c = o.c
            join daily_hll h on h.d = o.d and h.c = o.c
          where r.live_snaps is not null),
  s as (select taille, w0, w1, vid, c, count(*) as n_jours, sum(live_snaps) as sn, sum(live_vsum) as vs, sum(live_min) as lm from ret group by taille, w0, w1, vid, c),
  u as (select s.taille, s.w0, s.w1, s.vid, s.c,
               (select hll_card(sum(power(2::float8, -q.m)), (count(*) filter (where q.m = 0))::int)
                from (select max(get_byte(x.regs, g.i)) as m from ret x cross join generate_series(0, 2047) g(i)
                      where x.taille = s.taille and x.w0 = s.w0 and x.vid = s.vid and x.c = s.c group by g.i) q) as n    -- réunion par appel : groupes de 2 048 registres, rien de gros à déverser sur disque
        from s)
select p.epreuve, s.taille, to_char(s.w0, 'YYYY-MM-DD') as w0, to_char(s.w1, 'YYYY-MM-DD') as w1, s.vid, s.c, s.n_jours, s.lm as minutes_live, u.n as uniques_estimes,
       round(s.vs::numeric / nullif(s.sn, 0), 3) as viewers_moyens,
       case when s.vs > 0 and u.n is not null then round(u.n::numeric / (s.vs::numeric / s.sn), 6) end as p3
from s join u using (taille, w0, w1, vid, c) cross join params p order by s.taille, s.w0, s.vid, s.c;

-- @@ F2
-- F2 · Jours actifs moyens par viewer actif, brut et normalisé, par chaîne et par fenêtre (reprend F2 ; dénominateur estimé)
-- Journées retenues de live (avg_viewers > 0), au moins act_min viewers actifs (10 en référence), avec esquisse. Le minimum de journées (7) n'est PAS appliqué ici (colonne n_jours).
-- REQUÊTE LOURDE comme P3 : lots nb_lots = 5 (lot = 0 à 4), pas = 3 ; passer nb_lots à 10 si 57014. Coût (~1 200 chaînes-jours avec esquisse, du 25/11 au 10/12) : lignes de registres générées ≈ 18 millions en fen, 28 millions en seuil (5 variantes), 17 millions en jours (3 variantes), soit 3 à 6 millions par lot de 20 chaînes. Sortie : fen ~1 200 lignes, seuil ~1 000, jours ~600 (tous lots).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 0 as lot, 1 as nb_lots, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx, act_min) as (values
    ('ref', 'ref', 80, false, false, 10),
    ('couv-', 'seuil', 70, false, false, 10),
    ('couv+', 'seuil', 90, false, false, 10),
    ('man', 'jours', 80, true, false, 10),
    ('cpx', 'jours', 80, false, true, 10),
    ('act-', 'seuil', 80, false, false, 5),
    ('act+', 'seuil', 80, false, false, 15)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + t.taille - 1) as w1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g),
  cibles as (select x.c from (select c, row_number() over (order by c) as rn from channels) x cross join params p where (x.rn - 1) % p.nb_lots = p.lot),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid, v.act_min,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  ret as materialized (select f.taille, f.w0, f.w1, o.vid, o.c, r.unique_chatters as uc, h.regs
          from fen f join ok o on o.dj between f.w0 and f.w1
            join daily_streamer_rollup r on r.d = o.d and r.c = o.c and r.avg_viewers > 0 and r.unique_chatters >= o.act_min
            join daily_hll h on h.d = o.d and h.c = o.c),
  s as (select taille, w0, w1, vid, c, count(*) as n_jours, sum(uc) as personnes_jours from ret group by taille, w0, w1, vid, c),
  u as (select s.taille, s.w0, s.w1, s.vid, s.c,
               (select hll_card(sum(power(2::float8, -q.m)), (count(*) filter (where q.m = 0))::int)
                from (select max(get_byte(x.regs, g.i)) as m from ret x cross join generate_series(0, 2047) g(i)
                      where x.taille = s.taille and x.w0 = s.w0 and x.vid = s.vid and x.c = s.c group by g.i) q) as n    -- réunion par appel : groupes de 2 048 registres, rien de gros à déverser sur disque
        from s)
select p.epreuve, s.taille, to_char(s.w0, 'YYYY-MM-DD') as w0, to_char(s.w1, 'YYYY-MM-DD') as w1, s.vid, s.c, s.n_jours, s.personnes_jours, u.n as uniques_estimes,
       case when u.n > 0 then round(s.personnes_jours::numeric / u.n, 6) end as f2,
       case when s.n_jours > 1 and u.n > 0 then round((s.personnes_jours::numeric / u.n - 1) / (s.n_jours - 1), 6) end as f2_norm
from s join u using (taille, w0, w1, vid, c) cross join params p order by s.taille, s.w0, s.vid, s.c;

-- @@ C5
-- C5 · Heures de live par jour retenu, par chaîne et par fenêtre (reprend C5)
-- Lives dont le premier relevé tombe un jour retenu (les journées marquées sont gardées en référence, comme C5) ; heures_par_jour = heures ÷ journées retenues, jours sans live compris.
-- Coût : ~2 300 lignes de couverture, quelques centaines de lives. Sortie : fen ~1 800 lignes ; seuil et jours ~1 000 (3 et 2 variantes).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 0 as lot, 1 as nb_lots, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx) as (values
    ('ref', 'ref', 80, true, false),
    ('couv-', 'seuil', 70, true, false),
    ('couv+', 'seuil', 90, true, false),
    ('man', 'jours', 80, false, false)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + t.taille - 1) as w1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g),
  cibles as (select x.c from (select c, row_number() over (order by c) as rn from channels) x cross join params p where (x.rn - 1) % p.nb_lots = p.lot),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  jr as (select f.taille, f.w0, f.w1, o.vid, o.c, count(*) as n_jours from fen f join ok o on o.dj between f.w0 and f.w1 group by f.taille, f.w0, f.w1, o.vid, o.c),
  lv as (select f.taille, f.w0, f.w1, o.vid, o.c, count(*) as n_lives, sum(l.e - l.s) as ms,
                count(*) filter (where not l.end_known) as n_fin_inconnue, count(*) filter (where not l.start_known) as n_debut_inconnu
         from fen f join ok o on o.dj between f.w0 and f.w1
           join jours j on j.dj = o.dj
           join lives l on l.c = o.c and l.s >= j.t0 and l.s < j.t1
         group by f.taille, f.w0, f.w1, o.vid, o.c)
select p.epreuve, jr.taille, to_char(jr.w0, 'YYYY-MM-DD') as w0, to_char(jr.w1, 'YYYY-MM-DD') as w1, jr.vid, jr.c, jr.n_jours,
       coalesce(lv.n_lives, 0) as n_lives, round(coalesce(lv.ms, 0) / 3600000.0, 4) as heures, round((coalesce(lv.ms, 0) / 3600000.0) / jr.n_jours, 6) as heures_par_jour,
       coalesce(lv.n_fin_inconnue, 0) as n_fin_inconnue, coalesce(lv.n_debut_inconnu, 0) as n_debut_inconnu
from jr left join lv using (taille, w0, w1, vid, c) cross join params p order by jr.taille, jr.w0, jr.vid, jr.c;

-- @@ C1
-- C1 · Variation des viewers moyens et du pic entre deux fenêtres adjacentes A puis B de n jours, par chaîne (reprend C1)
-- taille = n ; w0 = premier jour de A, w1 = dernier jour de B (2 n jours). Jours de live = avg_viewers > 0. Le minimum de jours par fenêtre (4) n'est PAS appliqué ici (colonnes n_a, n_b).
-- Avec 18 journées de rollups, n = 10 (20 jours) ne donne aucune fenêtre : normal. Utiliser pas = 1 pour C1 et C2 (positions voisines, voir ETUDE-STATISTIQUE.md §12.2).
-- Coût : ~2 300 lignes de rollup et de couverture. Sortie : fen ~1 400 lignes (pas 1 : 100 chaînes × 9 fenêtres de n = 5 et 5 de n = 7).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 1 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 0 as lot, 1 as nb_lots, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx) as (values
    ('ref', 'ref', 80, true, false),
    ('couv-', 'seuil', 70, true, false),
    ('couv+', 'seuil', 90, true, false),
    ('man', 'jours', 80, false, false)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + (2 * t.taille) - 1) as w1, (g::date + t.taille - 1) as wa1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - ((2 * t.taille) - 1), make_interval(days => p.pas)) g),
  cibles as (select x.c from (select c, row_number() over (order by c) as rn from channels) x cross join params p where (x.rn - 1) % p.nb_lots = p.lot),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  ret as (select f.taille, f.w0, f.w1, o.vid, o.c, case when o.dj <= f.wa1 then 'A' else 'B' end as ab, r.avg_viewers, r.peak_viewers
          from fen f join ok o on o.dj between f.w0 and f.w1
            join daily_streamer_rollup r on r.d = o.d and r.c = o.c and r.avg_viewers > 0),
  w as (select taille, w0, w1, vid, c,
               count(*) filter (where ab = 'A') as n_a, count(*) filter (where ab = 'B') as n_b,
               avg(avg_viewers) filter (where ab = 'A') as moyenne_a, avg(avg_viewers) filter (where ab = 'B') as moyenne_b,
               avg(peak_viewers) filter (where ab = 'A') as pic_a, avg(peak_viewers) filter (where ab = 'B') as pic_b
        from ret group by taille, w0, w1, vid, c)
select p.epreuve, w.taille, to_char(w.w0, 'YYYY-MM-DD') as w0, to_char(w.w1, 'YYYY-MM-DD') as w1, w.vid, w.c, w.n_a, w.n_b, round(w.moyenne_a, 3) as moyenne_a, round(w.moyenne_b, 3) as moyenne_b, round(w.pic_a, 3) as pic_a, round(w.pic_b, 3) as pic_b,
       case when w.moyenne_a > 0 and w.moyenne_b is not null then round(w.moyenne_b / w.moyenne_a - 1, 6) end as c1_moyenne,
       case when w.pic_a > 0 and w.pic_b is not null then round(w.pic_b / w.pic_a - 1, 6) end as c1_pic
from w cross join params p order by w.taille, w.w0, w.vid, w.c;

-- @@ C2
-- C2 · Variation des viewers actifs entre deux fenêtres adjacentes A puis B de n jours, par chaîne (reprend C2)
-- ATTENTION : la référence C2 est exclure_cp = vrai, qui vide tout avant le 12/12. Cet essai tourne donc SANS exclusion du chat partagé (exclure_cp = faux, toutes les journées sont avant le 12/12) ;
-- la variante « cpx » (chaînes-jours touchées écartées, proxy) en est le seul substitut. Avec exclure_cp = vrai, le premier couple de fenêtres de 7 jours propres va du 12/12 au 25/12.
-- Le minimum de jours par fenêtre (4) n'est PAS appliqué ici (colonnes n_a, n_b). pas = 1 recommandé. Coût et sortie : comme C1.
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 1 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 0 as lot, 1 as nb_lots, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx, act_min) as (values
    ('ref', 'ref', 80, false, false, 10),
    ('couv-', 'seuil', 70, false, false, 10),
    ('couv+', 'seuil', 90, false, false, 10),
    ('man', 'jours', 80, true, false, 10),
    ('cpx', 'jours', 80, false, true, 10),
    ('act-', 'seuil', 80, false, false, 5),
    ('act+', 'seuil', 80, false, false, 15)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + (2 * t.taille) - 1) as w1, (g::date + t.taille - 1) as wa1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - ((2 * t.taille) - 1), make_interval(days => p.pas)) g),
  cibles as (select x.c from (select c, row_number() over (order by c) as rn from channels) x cross join params p where (x.rn - 1) % p.nb_lots = p.lot),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid, v.act_min,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  ret as (select f.taille, f.w0, f.w1, o.vid, o.c, case when o.dj <= f.wa1 then 'A' else 'B' end as ab, r.unique_chatters as uc
          from fen f join ok o on o.dj between f.w0 and f.w1
            join daily_streamer_rollup r on r.d = o.d and r.c = o.c and r.avg_viewers > 0 and r.unique_chatters >= o.act_min),
  w as (select taille, w0, w1, vid, c, count(*) filter (where ab = 'A') as n_a, count(*) filter (where ab = 'B') as n_b,
               avg(uc) filter (where ab = 'A') as moyenne_a, avg(uc) filter (where ab = 'B') as moyenne_b
        from ret group by taille, w0, w1, vid, c)
select p.epreuve, w.taille, to_char(w.w0, 'YYYY-MM-DD') as w0, to_char(w.w1, 'YYYY-MM-DD') as w1, w.vid, w.c, w.n_a, w.n_b, round(w.moyenne_a, 3) as moyenne_a, round(w.moyenne_b, 3) as moyenne_b,
       case when w.moyenne_a > 0 and w.moyenne_b is not null then round(w.moyenne_b / w.moyenne_a - 1, 6) end as c2
from w cross join params p order by w.taille, w.w0, w.vid, w.c;

-- @@ S1
-- S1 · Part en commun des paires, par paire et par fenêtre (reprend S1 / S1j)
-- Paires = les n_paires (150) paires ayant au moins une journée à 10 communs, classées par somme des communs. Journée qui compte : les deux chaînes retenues, au moins act_min (20) viewers actifs chacune. v = communs ÷ le plus petit des deux ; paire absente de la matrice : 0.
-- cpp = variante « paires-jours à plus de 50 % en commun avant cp_avant écartées » (équivalent de exclure_cp = vrai de S1). Le minimum de 7 journées n'est PAS appliqué ici (colonne n_jours).
-- Coût : ~14 000 lignes de matrice (1 passage), ~2 300 de rollup, 150 paires × 18 jours × 8 variantes ≈ 22 000 lignes jointes. Sortie : fen ~2 700 lignes (150 paires × ~18 fenêtres, pas 2) ; seuil ~3 000 lignes (150 × 4 fenêtres × 5 variantes) ; jours ~2 400.
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 150 as n_paires, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx, act_min, cpp) as (values
    ('ref', 'ref', 80, false, false, 20, false),
    ('couv-', 'seuil', 70, false, false, 20, false),
    ('couv+', 'seuil', 90, false, false, 20, false),
    ('act-', 'seuil', 80, false, false, 10, false),
    ('act+', 'seuil', 80, false, false, 30, false),
    ('man', 'jours', 80, true, false, 20, false),
    ('cpx', 'jours', 80, false, true, 20, false),
    ('cpp', 'jours', 80, false, false, 20, true)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + t.taille - 1) as w1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g),
  -- paires candidates : au moins une journée à 10 communs, les n_paires premières par somme des communs de ces journées (borne les sorties ; pas de produit cartésien)
  paires as (select m.a, m.b from daily_overlap_matrix m cross join params p where m.d >= p.d0 and m.d <= p.d1 and m.shared_viewers >= 10
             group by m.a, m.b order by sum(m.shared_viewers) desc, m.a, m.b limit (select pp.n_paires from params pp)),
  cibles as (select a as c from paires union select b from paires),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid, v.act_min, v.cpp,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  pj as (select pa.a, pa.b, o1.vid, o1.dj, ra.unique_chatters as ua, rb.unique_chatters as ub, coalesce(m.shared_viewers, 0) as sh,
                coalesce(m.shared_viewers, 0)::numeric / least(ra.unique_chatters, rb.unique_chatters) as v, o1.cpp
         from paires pa
           join ok o1 on o1.c = pa.a join ok o2 on o2.c = pa.b and o2.dj = o1.dj and o2.vid = o1.vid
           join daily_streamer_rollup ra on ra.d = o1.d and ra.c = pa.a and ra.unique_chatters >= o1.act_min
           join daily_streamer_rollup rb on rb.d = o1.d and rb.c = pa.b and rb.unique_chatters >= o1.act_min
           left join daily_overlap_matrix m on m.d = o1.d and m.a = pa.a and m.b = pa.b),
  pjf as (select pj.*, (to_char(pj.dj, 'YYYY-MM-DD') < p.cp_avant and pj.v > 0.5) as cp_paire from pj cross join params p),
  ret as (select f.taille, f.w0, f.w1, x.vid, x.a, x.b, x.v, x.sh from fen f join pjf x on x.dj between f.w0 and f.w1 where not (x.cpp and x.cp_paire))
select p.epreuve, r.taille, to_char(r.w0, 'YYYY-MM-DD') as w0, to_char(r.w1, 'YYYY-MM-DD') as w1, r.vid, r.a, r.b, count(*) as n_jours, round((percentile_cont(0.5) within group (order by r.v::float8))::numeric, 6) as part_mediane, round(min(r.v), 4) as min_v, round(max(r.v), 4) as max_v,
       round((percentile_cont(0.5) within group (order by r.sh::float8))::numeric) as communs_mediane
from ret r cross join params p group by p.epreuve, r.taille, r.w0, r.w1, r.vid, r.a, r.b order by r.taille, r.w0, r.vid, r.a, r.b;

-- @@ S5
-- S5 · Flux dirigés et asymétrie, par paire et par fenêtre (reprend S5)
-- Mêmes paires que S1. Journées retenues : les deux chaînes retenues et avec une ligne de rollup. f_ab = Σ viewers(a → b), f_ba = Σ viewers(b → a) (a < b par ordre alphabétique) ; indice = (f_ab − f_ba) ÷ (f_ab + f_ba).
-- Le seuil de 10 personnes-jours n'est PAS appliqué ici (le script le fait : f_ab + f_ba). cpp = règle de paire de S5 (> 50 % en commun, base >= 10, avant cp_avant).
-- Coût : ~14 000 lignes de matrice, ~5 000 de daily_switches_rollup lues par paire, 150 paires × 18 jours × 6 variantes. Sortie : fen ~2 700 lignes ; seuil ~1 800 ; jours ~2 400.
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 150 as n_paires, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx, cpp) as (values
    ('ref', 'ref', 80, false, false, false),
    ('couv-', 'seuil', 70, false, false, false),
    ('couv+', 'seuil', 90, false, false, false),
    ('man', 'jours', 80, true, false, false),
    ('cpx', 'jours', 80, false, true, false),
    ('cpp', 'jours', 80, false, false, true)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + t.taille - 1) as w1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g),
  -- paires candidates : au moins une journée à 10 communs, les n_paires premières par somme des communs de ces journées (borne les sorties ; pas de produit cartésien)
  paires as (select m.a, m.b from daily_overlap_matrix m cross join params p where m.d >= p.d0 and m.d <= p.d1 and m.shared_viewers >= 10
             group by m.a, m.b order by sum(m.shared_viewers) desc, m.a, m.b limit (select pp.n_paires from params pp)),
  cibles as (select a as c from paires union select b from paires),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid, v.cpp,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  sj as (select pa.a, pa.b, o1.vid, o1.dj, o1.cpp,
                coalesce(to_char(o1.dj, 'YYYY-MM-DD') < p.cp_avant
                  and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
                  and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5, false) as cp_paire,
                coalesce(s1.viewers, 0) as f_ab, coalesce(s2.viewers, 0) as f_ba,
                coalesce(s1.switches, 0) + coalesce(s2.switches, 0) as passages, coalesce(s1.raid_switch_count, 0) + coalesce(s2.raid_switch_count, 0) as passages_raid
         from paires pa cross join params p
           join ok o1 on o1.c = pa.a join ok o2 on o2.c = pa.b and o2.dj = o1.dj and o2.vid = o1.vid
           join daily_streamer_rollup ra on ra.d = o1.d and ra.c = pa.a
           join daily_streamer_rollup rb on rb.d = o1.d and rb.c = pa.b
           left join daily_overlap_matrix m on m.d = o1.d and m.a = pa.a and m.b = pa.b
           left join daily_switches_rollup s1 on s1.d = o1.d and s1.a = pa.a and s1.b = pa.b
           left join daily_switches_rollup s2 on s2.d = o1.d and s2.a = pa.b and s2.b = pa.a),
  ret as (select f.taille, f.w0, f.w1, x.vid, x.a, x.b, x.f_ab, x.f_ba, x.passages, x.passages_raid from fen f join sj x on x.dj between f.w0 and f.w1 where not (x.cpp and x.cp_paire)),
  s as (select taille, w0, w1, vid, a, b, count(*) as n_jours, sum(f_ab) as f_ab, sum(f_ba) as f_ba, sum(passages) as passages, sum(passages_raid) as passages_raid from ret group by taille, w0, w1, vid, a, b)
select p.epreuve, s.taille, to_char(s.w0, 'YYYY-MM-DD') as w0, to_char(s.w1, 'YYYY-MM-DD') as w1, s.vid, s.a, s.b, s.n_jours, s.f_ab, s.f_ba,
       case when s.f_ba > 0 then round(s.f_ab::numeric / s.f_ba, 6) end as ratio_ab,
       case when s.f_ab + s.f_ba > 0 then round((s.f_ab - s.f_ba)::numeric / (s.f_ab + s.f_ba), 6) end as indice,
       round(s.passages_raid::numeric / nullif(s.passages, 0), 4) as part_raid_max
from s cross join params p order by s.taille, s.w0, s.vid, s.a, s.b;

-- @@ S3
-- S3 · Centralité (voisines solides) par chaîne et par fenêtre ; la densité du réseau S2 en découle (reprend S2 et S3)
-- Une ligne par (fenêtre, variante, chaîne éligible) : degre = nombre de paires solides contenant la chaîne ; n_chaines (N éligibles) et n_solides sont répétés sur chaque ligne. S2 : densité = n_solides ÷ (N (N − 1) ÷ 2), calculée par analyse-robustesse.mjs.
-- jmin = nombre de journées minimum de la paire solide et de la chaîne éligible : ceil(taille ÷ 2) + jdelta (le 7 du §11 est impossible sur une fenêtre de 5 à 10 jours dont des journées sont écartées) ; pour reproduire le §11, mettre jmin = 7 dans PARAMS et taille = 20 (fenêtre entière).
-- Paires candidates (exactes pour la paire solide) : au moins une journée à 10 communs (la plus basse des variantes comm). Pas de limite n_paires : la densité demande toutes les paires solides.
-- Coût : ~14 000 lignes de matrice, ~2 300 de rollup et de couverture ; paires candidates ≤ 2 000 × 18 jours × 8 ensembles de journées ≈ 290 000 lignes jointes (taille 7, pas 3 : ×2,3). Sortie : fen ~1 800 lignes (100 chaînes × 18 fenêtres, pas 3 recommandé : ~1 200) ; seuil ~4 800 lignes (12 variantes × 4 fenêtres × 100 chaînes) ; jours ~1 600.
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 0 as jmin, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx, act_min, cpp, comm_min, jdelta, ens) as (values
    ('ref', 'ref', 80, false, false, 20, false, 20, 0, 'ref'),
    ('couv-', 'seuil', 70, false, false, 20, false, 20, 0, 'couv-'),
    ('couv+', 'seuil', 90, false, false, 20, false, 20, 0, 'couv+'),
    ('act-', 'seuil', 80, false, false, 10, false, 20, 0, 'act-'),
    ('act+', 'seuil', 80, false, false, 30, false, 20, 0, 'act+'),
    ('comm-', 'seuil', 80, false, false, 20, false, 10, 0, 'ref'),
    ('comm+', 'seuil', 80, false, false, 20, false, 30, 0, 'ref'),
    ('jmin-', 'seuil', 80, false, false, 20, false, 20, -2, 'ref'),
    ('jmin+', 'seuil', 80, false, false, 20, false, 20, 2, 'ref'),
    ('man', 'jours', 80, true, false, 20, false, 20, 0, 'man'),
    ('cpx', 'jours', 80, false, true, 20, false, 20, 0, 'cpx'),
    ('cpp', 'jours', 80, false, false, 20, true, 20, 0, 'cpp')),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + t.taille - 1) as w1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g),
  cibles as (select c from channels),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid, v.act_min, v.cpp, v.comm_min, v.jdelta, v.ens,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  paires as (select m.a, m.b from daily_overlap_matrix m cross join params p where m.d >= p.d0 and m.d <= p.d1 and m.shared_viewers >= (select min(comm_min) from vv) group by m.a, m.b),
  pj as (select pa.a, pa.b, o1.vid, o1.ens, o1.dj, o1.cpp, coalesce(m.shared_viewers, 0) as sh,
                coalesce(m.shared_viewers, 0)::numeric / least(ra.unique_chatters, rb.unique_chatters) as v
         from paires pa
           join ok o1 on o1.c = pa.a join ok o2 on o2.c = pa.b and o2.dj = o1.dj and o2.vid = o1.vid
           join daily_streamer_rollup ra on ra.d = o1.d and ra.c = pa.a and ra.unique_chatters >= o1.act_min
           join daily_streamer_rollup rb on rb.d = o1.d and rb.c = pa.b and rb.unique_chatters >= o1.act_min
           left join daily_overlap_matrix m on m.d = o1.d and m.a = pa.a and m.b = pa.b
         where o1.vid = o1.ens),                                                      -- un seul ensemble de journées par identifiant ens (la variante qui porte son nom)
  pjf as (select pj.*, (to_char(pj.dj, 'YYYY-MM-DD') < p.cp_avant and pj.v > 0.5) as cp_paire from pj cross join params p),
  pr as (select f.taille, f.w0, f.w1, x.ens, x.a, x.b, count(*) as n, percentile_cont(0.5) within group (order by x.sh::float8) as med_sh
         from fen f join pjf x on x.dj between f.w0 and f.w1 where not (x.cpp and x.cp_paire) group by f.taille, f.w0, f.w1, x.ens, x.a, x.b),
  ec as (select f.taille, f.w0, f.w1, o.ens, o.c, count(*) as n from fen f join ok o on o.dj between f.w0 and f.w1
           join daily_streamer_rollup r on r.d = o.d and r.c = o.c and r.unique_chatters >= o.act_min where o.vid = o.ens group by f.taille, f.w0, f.w1, o.ens, o.c),
  par as (select v.vid, v.ens, v.comm_min, greatest(1, (case when p.jmin > 0 then p.jmin else ceil(f.taille / 2.0)::int end) + v.jdelta) as jm, f.taille, f.w0, f.w1
          from vv v cross join params p cross join fen f),
  elig as (select par.vid, par.taille, par.w0, par.w1, par.jm, ec.c from par join ec on ec.ens = par.ens and ec.taille = par.taille and ec.w0 = par.w0 and ec.n >= par.jm),
  sol as (select par.vid, par.taille, par.w0, par.w1, pr.a, pr.b from par join pr on pr.ens = par.ens and pr.taille = par.taille and pr.w0 = par.w0
          where pr.n >= par.jm and round(pr.med_sh::numeric) >= par.comm_min),
  tot as (select e.vid, e.taille, e.w0, count(*) as n_chaines from elig e group by e.vid, e.taille, e.w0),
  nso as (select s.vid, s.taille, s.w0, count(*) as n_solides from sol s group by s.vid, s.taille, s.w0)
select p.epreuve, e.taille, to_char(e.w0, 'YYYY-MM-DD') as w0, to_char(e.w1, 'YYYY-MM-DD') as w1, e.vid, e.c, e.jm as jmin,
       (select count(*) from sol s where s.vid = e.vid and s.taille = e.taille and s.w0 = e.w0 and (s.a = e.c or s.b = e.c)) as degre,
       t.n_chaines, coalesce(n.n_solides, 0) as n_solides
from elig e join tot t using (vid, taille, w0) left join nso n using (vid, taille, w0) cross join params p order by e.taille, e.w0, e.vid, e.c;

-- @@ I1
-- I1 · Réciprocité des raids, par chaîne qui reçoit et par fenêtre (reprend I1)
-- Partenaires = chaînes SUIVIES qui ont raidé la chaîne ; réciproques = celles qu'elle a aussi raidées. Doublon : un raid à dbl_ms ou moins du précédent de la même paire est écarté (60 s en référence).
-- Le minimum de 5 partenaires n'est PAS appliqué ici (colonne n_partenaires, le script le fait). Coût : ~500 lignes de raid_events, ~2 300 de couverture. Sortie : quelques centaines de lignes.
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx, dbl_ms) as (values
    ('ref', 'ref', 80, true, false, 60000),
    ('couv-', 'seuil', 70, true, false, 60000),
    ('couv+', 'seuil', 90, true, false, 60000),
    ('dbl-', 'seuil', 80, true, false, 30000),
    ('dbl+', 'seuil', 80, true, false, 90000),
    ('man', 'jours', 80, false, false, 60000)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + t.taille - 1) as w1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g),
  cibles as (select c from channels),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid, v.dbl_ms,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  raids as (select r.ts, r.from_channel, r.to_channel, lag(r.ts) over (partition by r.from_channel, r.to_channel order by r.ts) as pts from raid_events r),  -- précédent de la même paire, gardé ou non
  rv as (select x.ts, x.from_channel, x.to_channel, o.vid, o.dj
         from raids x join jours j on x.ts >= j.t0 and x.ts < j.t1
           join ok o on o.dj = j.dj and o.c = x.to_channel                                                  -- couverture de la chaîne qui REÇOIT
         where x.pts is null or x.ts - x.pts > o.dbl_ms),
  rvw as (select f.taille, f.w0, f.w1, x.vid, x.from_channel, x.to_channel from fen f join rv x on x.dj between f.w0 and f.w1),
  ent as (select distinct w.taille, w.w0, w.w1, w.vid, w.to_channel as c, w.from_channel as x from rvw w where w.from_channel <> w.to_channel and w.from_channel in (select ch.c from channels ch)),
  n_r as (select taille, w0, w1, vid, to_channel as c, count(*) as n_raids_recus from rvw group by taille, w0, w1, vid, to_channel),
  rec as (select e.taille, e.w0, e.w1, e.vid, e.c, e.x from ent e where exists (select 1 from rvw w where w.taille = e.taille and w.w0 = e.w0 and w.vid = e.vid and w.from_channel = e.c and w.to_channel = e.x))
select p.epreuve, n.taille, to_char(n.w0, 'YYYY-MM-DD') as w0, to_char(n.w1, 'YYYY-MM-DD') as w1, n.vid, n.c, n.n_raids_recus,
       (select count(*) from ent e where e.taille = n.taille and e.w0 = n.w0 and e.vid = n.vid and e.c = n.c) as n_partenaires,
       (select count(*) from rec e where e.taille = n.taille and e.w0 = n.w0 and e.vid = n.vid and e.c = n.c) as n_reciproques
from n_r n cross join params p order by n.taille, n.w0, n.vid, n.c;

-- @@ I1r
-- I1r · Réciprocité des raids du réseau, par fenêtre (reprend I1r)
-- Paires non ordonnées de chaînes suivies reliées par au moins un raid retenu ; réciproque = raids dans les deux sens. Le minimum de 5 paires n'est PAS appliqué ici (colonne n_paires). Coût : ~500 lignes de raid_events, ~2 300 de couverture. Sortie : quelques centaines de lignes.
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx, dbl_ms) as (values
    ('ref', 'ref', 80, true, false, 60000),
    ('couv-', 'seuil', 70, true, false, 60000),
    ('couv+', 'seuil', 90, true, false, 60000),
    ('dbl-', 'seuil', 80, true, false, 30000),
    ('dbl+', 'seuil', 80, true, false, 90000),
    ('man', 'jours', 80, false, false, 60000)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + t.taille - 1) as w1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g),
  cibles as (select c from channels),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid, v.dbl_ms,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  raids as (select r.ts, r.from_channel, r.to_channel, lag(r.ts) over (partition by r.from_channel, r.to_channel order by r.ts) as pts from raid_events r),  -- précédent de la même paire, gardé ou non
  rv as (select x.ts, x.from_channel, x.to_channel, o.vid, o.dj
         from raids x join jours j on x.ts >= j.t0 and x.ts < j.t1
           join ok o on o.dj = j.dj and o.c = x.to_channel                                                  -- couverture de la chaîne qui REÇOIT
         where x.pts is null or x.ts - x.pts > o.dbl_ms),
  rvw as (select f.taille, f.w0, f.w1, x.vid, x.from_channel, x.to_channel from fen f join rv x on x.dj between f.w0 and f.w1),
  pr as (select w.taille, w.w0, w.w1, w.vid, least(w.from_channel, w.to_channel) as a, greatest(w.from_channel, w.to_channel) as b, count(distinct w.from_channel) as sens
         from rvw w where w.from_channel in (select ch.c from channels ch) and w.to_channel in (select ch.c from channels ch) and w.from_channel <> w.to_channel group by 1, 2, 3, 4, 5, 6)
select p.epreuve, q.taille, to_char(q.w0, 'YYYY-MM-DD') as w0, to_char(q.w1, 'YYYY-MM-DD') as w1, q.vid, count(*) as n_paires, count(*) filter (where q.sens = 2) as n_reciproques
from pr q cross join params p group by p.epreuve, q.taille, q.w0, q.w1, q.vid order by q.taille, q.w0, q.vid;

-- @@ I2
-- I2 · Bilan des raids reçus à 30 minutes : médiane de tenue30 sur les raids isolés, par chaîne et par fenêtre (reprend I2)
-- Aucune règle de journée (l'état « complet » du bilan contient la couverture) : seules les variantes de doublon existent. Isolé = complet sans autre raid ; exploitable = isolé avec avant > 0 et v30 connu.
-- Le minimum de 5 raids exploitables n'est PAS appliqué ici (colonne n_exploitables). Coût : ~500 lignes de raid_events, ~2 300 de couverture. Sortie : quelques centaines de lignes.
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, '2026-12-12'::text as cp_avant), -- PARAMS
  variantes(vid, groupe, dbl_ms) as (values
    ('ref', 'ref', 60000),
    ('dbl-', 'seuil', 30000),
    ('dbl+', 'seuil', 90000)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + t.taille - 1) as w1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g),
  rb as (select b.*, lag(b.ts) over (partition by b.from_channel, b.to_channel order by b.ts) as pts from raid_bilan b),
  rw as (select f.taille, f.w0, f.w1, v.vid, rb.to_channel as c, rb.etat, rb.lisible, rb.autres_raids, rb.avant, rb.v30
         from fen f join jours j on j.dj between f.w0 and f.w1 join rb on rb.ts >= j.t0 and rb.ts < j.t1 cross join vv v
         where rb.pts is null or rb.ts - rb.pts > v.dbl_ms)
select p.epreuve, w.taille, to_char(w.w0, 'YYYY-MM-DD') as w0, to_char(w.w1, 'YYYY-MM-DD') as w1, w.vid, w.c, count(*) as n_bilans,
       count(*) filter (where w.etat = 'complet') as n_complets, count(*) filter (where w.etat = 'complet' and w.lisible) as n_lisibles,
       count(*) filter (where w.etat = 'complet' and w.autres_raids = 0) as n_isoles,
       count(*) filter (where w.etat = 'complet' and w.autres_raids = 0 and w.avant > 0 and w.v30 is not null) as n_exploitables,
       round(((percentile_cont(0.5) within group (order by (w.v30::numeric / w.avant::numeric - 1)::float8)
          filter (where w.etat = 'complet' and w.autres_raids = 0 and w.avant > 0 and w.v30 is not null)))::numeric, 6) as tenue30_mediane
from rw w cross join params p group by p.epreuve, w.taille, w.w0, w.w1, w.vid, w.c order by w.taille, w.w0, w.vid, w.c;

-- @@ I2d
-- I2d · Bilan des raids : détail des raids exploitables sur toute la période (pour E-retrait, un raid retiré à la fois)
-- Une ligne par raid isolé exploitable (état complet, autres_raids = 0, avant > 0, v30 connu) de la période d0 à d1 ; ok60 = vrai si le raid n'est pas un doublon (60 s ou moins du précédent de la paire). Épreuve fixée à « ref ».
-- Aucune identité : chaîne, heure, valeurs. Coût : ~500 lignes de raid_events, ~2 300 de couverture. Sortie : quelques centaines de lignes.
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1), -- PARAMS
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  bornes as (select (extract(epoch from (fin.d0::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
                    (extract(epoch from ((fin.d1 + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1 from fin),
  rb as (select b.*, lag(b.ts) over (partition by b.from_channel, b.to_channel order by b.ts) as pts from raid_bilan b)
select rb.to_channel as c, rb.ts, to_char(to_timestamp(rb.ts / 1000.0) at time zone 'Europe/Paris', 'YYYY-MM-DD') as d,
       round((rb.v30::numeric / rb.avant::numeric - 1), 6) as tenue30, rb.lisible, (rb.pts is null or rb.ts - rb.pts > 60000) as ok60
from rb cross join bornes b
where rb.ts >= b.t0 and rb.ts < b.t1 and rb.etat = 'complet' and rb.autres_raids = 0 and rb.avant > 0 and rb.v30 is not null
order by rb.to_channel, rb.ts;

-- @@ P1_AGG
-- P1_AGG · Part qui écrit chaque minute de live, par chaîne et par fenêtre (reprend P1 de metriques-reference.sql) : VERSION AGRÉGÉE (statistiques des épreuves calculées ici)
-- Mêmes sommes que P1 ; le seuil de 10 minutes de live n'est PAS appliqué ici (colonne minutes_live : le script analyse-robustesse.mjs l'applique et le déplace). Une ligne par (fenêtre, variante, chaîne) ayant au moins une journée retenue.
-- Lecture : celle du bloc P1 (≈ 2 300 lignes de daily_streamer_rollup et de daily_coverage, ≈ 14 000 de la matrice pour cpx). Calcul : ≈ 25 000 lignes intermédiaires. Sortie : ≈ 30 lignes (fen) ; ≈ 10 (seuil) ; ≈ 3 (jours).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 0 as lot, 1 as nb_lots, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx) as (values
    ('ref', 'ref', 80, false, false),
    ('couv-', 'seuil', 70, false, false),
    ('couv+', 'seuil', 90, false, false),
    ('man', 'jours', 80, true, false),
    ('cpx', 'jours', 80, false, true)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + t.taille - 1) as w1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g),
  cibles as (select x.c from (select c, row_number() over (order by c) as rn from channels) x cross join params p where (x.rn - 1) % (p.nb_lots / (case when p.nb_lots = 1 then 1 else 0 end)) = p.lot),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  ret as materialized (select f.taille, f.w0, f.w1, o.vid, o.c, r.live_snaps, r.live_vsum, r.live_min, r.live_writers
          from fen f join ok o on o.dj between f.w0 and f.w1
            join daily_streamer_rollup r on r.d = o.d and r.c = o.c
          where r.live_snaps is not null),
  raw as (select p.epreuve, r.taille, to_char(r.w0, 'YYYY-MM-DD') as w0, to_char(r.w1, 'YYYY-MM-DD') as w1, r.vid, r.c, count(*) as n_jours, sum(r.live_min) as minutes_live,
       round(sum(r.live_vsum)::numeric / nullif(sum(r.live_snaps), 0), 3) as viewers_moyens,
       case when sum(r.live_vsum) > 0 and sum(r.live_min) > 0
            then round((sum(r.live_writers)::numeric / sum(r.live_min)) / (sum(r.live_vsum)::numeric / sum(r.live_snaps)), 6) end as p1
from ret r cross join params p
group by p.epreuve, r.taille, r.w0, r.w1, r.vid, r.c),
  cv as (
    select 'P1'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
           (p1)::float8 as v, (minutes_live)::float8 as gv, n_jours::float8 as dv1, n_jours::float8 as dv2, null::float8 as jm,
           'REL'::text as mode, false as reseau, false as sens, false as variation,
           coalesce((p1) is not null and coalesce((minutes_live)::float8 >= 10, false) and coalesce(n_jours >= ceil(taille / 2.0), false), false) as ev, coalesce(n_jours >= 1, false) as conf, (p1)::float8 as rk
    from raw),
  st0 as (select ch.c, round(avg(r.unique_chatters), 2)::float8 as moy
          from jours j cross join channels ch
            left join daily_coverage dc on dc.d = j.d and dc.c = ch.c
            join daily_streamer_rollup r on r.d = j.d and r.c = ch.c
          where (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0))) > 0
            and coalesce(dc.listened_s, 0) * 100 >= 80 * ((j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000)
            and not exists (select 1 from marques m where m.d = j.d)
          group by ch.c having count(*) >= 3),
  st as (select c, moy, ntile(3) over (order by moy, c) as t from st0),
  bd as (select max(moy) filter (where t = 1) as b1, max(moy) filter (where t = 2) as b2 from st),
  evr as (select x.*, case when x.mu is null then null when x.mu <= bd.b1 then 1 when x.mu <= bd.b2 then 2 else 3 end as ut
          from (select c.*, case when c.ca is null or sa.moy is null or (c.cb is not null and sb.moy is null) then null else least(sa.moy, coalesce(sb.moy, sa.moy)) end as mu
                from cv c left join st sa on sa.c = c.ca left join st sb on sb.c = c.cb where c.ev) x cross join bd),
  pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
         from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
           and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
  pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
  d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
  fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
  fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
  mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
         from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
  q as (select pps.*, rank() over (partition by serie, taille, strate, aw0, bw0 order by ra) + (count(*) over (partition by serie, taille, strate, aw0, bw0, ra) - 1) / 2.0 as qa, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb) + (count(*) over (partition by serie, taille, strate, aw0, bw0, rb) - 1) / 2.0 as qb,
               rank() over (partition by serie, taille, strate, aw0, bw0 order by ra desc) as rda, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb desc) as rdb from pps),
  op0 as (select serie, taille, strate, aw0, bw0, count(*) as n, bool_and(fa and fb) as allconf, corr(qa, qb) as rho0,
                 count(*) filter (where rda <= 10) as sza, count(*) filter (where rdb <= 10) as szb, count(*) filter (where rda <= 10 and rdb <= 10) as inter,
                 count(*) filter (where va <> 0 and vb <> 0) as nok, count(*) filter (where va <> 0 and vb <> 0 and sign(va) = sign(vb)) as same, bool_or(sens) as sens
          from q group by serie, taille, strate, aw0, bw0),
  op as (select op0.*, case when n >= (case when strate = 0 then (select ordre_n from params) else (select ordre_n_strate from params) end) then rho0 end as rho,
                case when strate = 0 and n >= (select top_n from params) and sza <= 20 and szb <= 20 then inter::float8 / greatest(sza, szb) end as top,
                case when sens and nok >= (select signe_n from params) then same::float8 / nok end as signe from op0),
  ordr as (select serie, taille, strate, count(rho) as n_fenetres, count(*) filter (where rho is not null and allconf) as n_conf,
                  percentile_cont(0.5) within group (order by rho) as rho, min(rho) as rho_min,
                  percentile_cont(0.5) within group (order by top) as top, count(top) as n_top,
                  percentile_cont(0.5) within group (order by signe) as signe, count(signe) as n_signe from op group by serie, taille, strate),
  rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
  rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
  vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
         from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
         where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
  vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
                rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
  rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
  vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
  sr as (select vs.serie, vs.ep, vs.vid,
                (select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
                (select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
                coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
                (select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
                (select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
         from vs)
select * from (
    select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
    from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
    union all
    select ('ordre')::text, (serie)::text, ('fen')::text, (taille)::int, (strate)::int, null, null, null, null, null, null, null, (n_fenetres)::bigint, (n_conf)::bigint, (rho)::float8, (rho_min)::float8, (top)::float8, (n_top)::bigint, (signe)::float8, (n_signe)::bigint, null, null, null, null, null, null, null, null, null, null
    from ordr
    union all
    select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
    from sr
    union all
    select ('dispo')::text, ('P1')::text, ('seuil')::text, null, null, null, ('minutes de live')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where gv >= 10 and dv1 >= 1))::bigint, (count(*) filter (where gv >= 5 and dv1 >= 1))::bigint, (count(*) filter (where gv >= 15 and dv1 >= 1))::bigint, null, null
    from cv where serie = 'P1' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
    union all
    select ('strate')::text, null, ('fen')::text, null, (st.t)::int, null, null, (count(*))::bigint, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (min(st.moy))::float8, (max(st.moy))::float8
    from st cross join params p where p.epreuve = 'fen' group by st.t
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ P2_AGG
-- P2_AGG · Messages par viewer actif et par jour, par chaîne et par fenêtre (reprend P2) : VERSION AGRÉGÉE (statistiques des épreuves calculées ici)
-- Mêmes sommes que P2 (journées retenues à au moins act_min viewers actifs ; act_min = 10 en référence). Le minimum de journées (7) n'est PAS appliqué ici : colonne n_jours, seuil appliqué et déplacé par analyse-robustesse.mjs.
-- Lecture : celle du bloc P2. Calcul : ≈ 25 000 lignes intermédiaires. Sortie : ≈ 30 lignes (fen) ; ≈ 10 (seuil) ; ≈ 3 (jours).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 0 as lot, 1 as nb_lots, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx, act_min) as (values
    ('ref', 'ref', 80, false, false, 10),
    ('couv-', 'seuil', 70, false, false, 10),
    ('couv+', 'seuil', 90, false, false, 10),
    ('man', 'jours', 80, true, false, 10),
    ('cpx', 'jours', 80, false, true, 10),
    ('act-', 'seuil', 80, false, false, 5),
    ('act+', 'seuil', 80, false, false, 15)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + t.taille - 1) as w1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g),
  cibles as (select x.c from (select c, row_number() over (order by c) as rn from channels) x cross join params p where (x.rn - 1) % (p.nb_lots / (case when p.nb_lots = 1 then 1 else 0 end)) = p.lot),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid, v.act_min,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  ret as (select f.taille, f.w0, f.w1, o.vid, o.c, r.unique_chatters as uc, r.total_messages as tm
          from fen f join ok o on o.dj between f.w0 and f.w1
            join daily_streamer_rollup r on r.d = o.d and r.c = o.c and r.unique_chatters >= o.act_min),
  raw as (select p.epreuve, r.taille, to_char(r.w0, 'YYYY-MM-DD') as w0, to_char(r.w1, 'YYYY-MM-DD') as w1, r.vid, r.c, count(*) as n_jours, sum(r.tm) as messages, sum(r.uc) as personnes_jours, round(sum(r.tm)::numeric / nullif(sum(r.uc), 0), 6) as p2
from ret r cross join params p
group by p.epreuve, r.taille, r.w0, r.w1, r.vid, r.c),
  cv as (
    select 'P2'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
           (p2)::float8 as v, null::float8 as gv, n_jours::float8 as dv1, n_jours::float8 as dv2, null::float8 as jm,
           'REL'::text as mode, false as reseau, false as sens, false as variation,
           coalesce((p2) is not null and true and coalesce(n_jours >= ceil(taille / 2.0), false), false) as ev, coalesce(n_jours >= 7, false) as conf, (p2)::float8 as rk
    from raw),
  st0 as (select ch.c, round(avg(r.unique_chatters), 2)::float8 as moy
          from jours j cross join channels ch
            left join daily_coverage dc on dc.d = j.d and dc.c = ch.c
            join daily_streamer_rollup r on r.d = j.d and r.c = ch.c
          where (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0))) > 0
            and coalesce(dc.listened_s, 0) * 100 >= 80 * ((j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000)
            and not exists (select 1 from marques m where m.d = j.d)
          group by ch.c having count(*) >= 3),
  st as (select c, moy, ntile(3) over (order by moy, c) as t from st0),
  bd as (select max(moy) filter (where t = 1) as b1, max(moy) filter (where t = 2) as b2 from st),
  evr as (select x.*, case when x.mu is null then null when x.mu <= bd.b1 then 1 when x.mu <= bd.b2 then 2 else 3 end as ut
          from (select c.*, case when c.ca is null or sa.moy is null or (c.cb is not null and sb.moy is null) then null else least(sa.moy, coalesce(sb.moy, sa.moy)) end as mu
                from cv c left join st sa on sa.c = c.ca left join st sb on sb.c = c.cb where c.ev) x cross join bd),
  pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
         from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
           and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
  pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
  d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
  fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
  fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
  mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
         from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
  q as (select pps.*, rank() over (partition by serie, taille, strate, aw0, bw0 order by ra) + (count(*) over (partition by serie, taille, strate, aw0, bw0, ra) - 1) / 2.0 as qa, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb) + (count(*) over (partition by serie, taille, strate, aw0, bw0, rb) - 1) / 2.0 as qb,
               rank() over (partition by serie, taille, strate, aw0, bw0 order by ra desc) as rda, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb desc) as rdb from pps),
  op0 as (select serie, taille, strate, aw0, bw0, count(*) as n, bool_and(fa and fb) as allconf, corr(qa, qb) as rho0,
                 count(*) filter (where rda <= 10) as sza, count(*) filter (where rdb <= 10) as szb, count(*) filter (where rda <= 10 and rdb <= 10) as inter,
                 count(*) filter (where va <> 0 and vb <> 0) as nok, count(*) filter (where va <> 0 and vb <> 0 and sign(va) = sign(vb)) as same, bool_or(sens) as sens
          from q group by serie, taille, strate, aw0, bw0),
  op as (select op0.*, case when n >= (case when strate = 0 then (select ordre_n from params) else (select ordre_n_strate from params) end) then rho0 end as rho,
                case when strate = 0 and n >= (select top_n from params) and sza <= 20 and szb <= 20 then inter::float8 / greatest(sza, szb) end as top,
                case when sens and nok >= (select signe_n from params) then same::float8 / nok end as signe from op0),
  ordr as (select serie, taille, strate, count(rho) as n_fenetres, count(*) filter (where rho is not null and allconf) as n_conf,
                  percentile_cont(0.5) within group (order by rho) as rho, min(rho) as rho_min,
                  percentile_cont(0.5) within group (order by top) as top, count(top) as n_top,
                  percentile_cont(0.5) within group (order by signe) as signe, count(signe) as n_signe from op group by serie, taille, strate),
  rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
  rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
  vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
         from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
         where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
  vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
                rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
  rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
  vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
  sr as (select vs.serie, vs.ep, vs.vid,
                (select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
                (select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
                coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
                (select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
                (select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
         from vs)
select * from (
    select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
    from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
    union all
    select ('ordre')::text, (serie)::text, ('fen')::text, (taille)::int, (strate)::int, null, null, null, null, null, null, null, (n_fenetres)::bigint, (n_conf)::bigint, (rho)::float8, (rho_min)::float8, (top)::float8, (n_top)::bigint, (signe)::float8, (n_signe)::bigint, null, null, null, null, null, null, null, null, null, null
    from ordr
    union all
    select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
    from sr
    union all
    select ('dispo')::text, ('P2')::text, ('seuil')::text, null, null, null, ('journées minimum')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where true and dv1 >= 7))::bigint, (count(*) filter (where true and dv1 >= 5))::bigint, (case when coalesce(max(taille), 0) >= 9 then count(*) filter (where true and dv1 >= 9) end)::bigint, null, null
    from cv where serie = 'P2' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
    union all
    select ('strate')::text, null, ('fen')::text, null, (st.t)::int, null, null, (count(*))::bigint, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (min(st.moy))::float8, (max(st.moy))::float8
    from st cross join params p where p.epreuve = 'fen' group by st.t
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ P3_AGG
-- P3_AGG · Viewers actifs de la période ÷ viewers moyens, par chaîne et par fenêtre (reprend P3 ; estimé ± 2,3 %) : VERSION AGRÉGÉE (statistiques des épreuves calculées ici)
-- Réunion des esquisses (maximum par registre), jamais une intersection. Seuil de 10 minutes de live non appliqué ici (colonne minutes_live).
-- OPTIONNEL, À LANCER EN DERNIER ET SEULEMENT À UN MOMENT CALME : lourd (registres HyperLogLog). Pas de lots de chaînes en version agrégée (les statistiques croisent toutes les chaînes) : on découpe par TAILLE de fenêtre. Cinq exécutions : epreuve = fen avec taille_fen = 5, puis 7, puis 10 ; puis seuil ; puis jours (taille 7, pas 3).
-- Lecture : ≈ 600 esquisses de 2 Ko (live_* depuis le 04/12) ; registres dépliés ≈ 2 millions par exécution fen (une taille, pas 3), ≈ 3 millions en seuil (3 variantes) ; chaque union fait 2 048 groupes (aucun gros agrégat). Sortie : ≈ 10 lignes par exécution.
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 0 as lot, 1 as nb_lots, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx) as (values
    ('ref', 'ref', 80, false, false),
    ('couv-', 'seuil', 70, false, false),
    ('couv+', 'seuil', 90, false, false),
    ('man', 'jours', 80, true, false),
    ('cpx', 'jours', 80, false, true)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + t.taille - 1) as w1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g),
  cibles as (select x.c from (select c, row_number() over (order by c) as rn from channels) x cross join params p where (x.rn - 1) % (p.nb_lots / (case when p.nb_lots = 1 then 1 else 0 end)) = p.lot),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  ret as (select f.taille, f.w0, f.w1, o.vid, o.c, r.live_snaps, r.live_vsum, r.live_min, h.regs
          from fen f join ok o on o.dj between f.w0 and f.w1
            join daily_streamer_rollup r on r.d = o.d and r.c = o.c
            join daily_hll h on h.d = o.d and h.c = o.c
          where r.live_snaps is not null),
  s as (select taille, w0, w1, vid, c, count(*) as n_jours, sum(live_snaps) as sn, sum(live_vsum) as vs, sum(live_min) as lm from ret group by taille, w0, w1, vid, c),
  u as (select s.taille, s.w0, s.w1, s.vid, s.c,
               (select hll_card(sum(power(2::float8, -q.m)), (count(*) filter (where q.m = 0))::int)
                from (select max(get_byte(x.regs, g.i)) as m from ret x cross join generate_series(0, 2047) g(i)
                      where x.taille = s.taille and x.w0 = s.w0 and x.vid = s.vid and x.c = s.c group by g.i) q) as n    -- réunion par appel : groupes de 2 048 registres, rien de gros à déverser sur disque
        from s),
  raw as (select p.epreuve, s.taille, to_char(s.w0, 'YYYY-MM-DD') as w0, to_char(s.w1, 'YYYY-MM-DD') as w1, s.vid, s.c, s.n_jours, s.lm as minutes_live, u.n as uniques_estimes,
       round(s.vs::numeric / nullif(s.sn, 0), 3) as viewers_moyens,
       case when s.vs > 0 and u.n is not null then round(u.n::numeric / (s.vs::numeric / s.sn), 6) end as p3
from s join u using (taille, w0, w1, vid, c) cross join params p),
  cv as (
    select 'P3'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
           (p3)::float8 as v, (minutes_live)::float8 as gv, n_jours::float8 as dv1, n_jours::float8 as dv2, null::float8 as jm,
           'REL'::text as mode, false as reseau, false as sens, false as variation,
           coalesce((p3) is not null and coalesce((minutes_live)::float8 >= 10, false) and coalesce(n_jours >= ceil(taille / 2.0), false), false) as ev, coalesce(n_jours >= 1, false) as conf, (p3)::float8 as rk
    from raw),
  st0 as (select ch.c, round(avg(r.unique_chatters), 2)::float8 as moy
          from jours j cross join channels ch
            left join daily_coverage dc on dc.d = j.d and dc.c = ch.c
            join daily_streamer_rollup r on r.d = j.d and r.c = ch.c
          where (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0))) > 0
            and coalesce(dc.listened_s, 0) * 100 >= 80 * ((j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000)
            and not exists (select 1 from marques m where m.d = j.d)
          group by ch.c having count(*) >= 3),
  st as (select c, moy, ntile(3) over (order by moy, c) as t from st0),
  bd as (select max(moy) filter (where t = 1) as b1, max(moy) filter (where t = 2) as b2 from st),
  evr as (select x.*, case when x.mu is null then null when x.mu <= bd.b1 then 1 when x.mu <= bd.b2 then 2 else 3 end as ut
          from (select c.*, case when c.ca is null or sa.moy is null or (c.cb is not null and sb.moy is null) then null else least(sa.moy, coalesce(sb.moy, sa.moy)) end as mu
                from cv c left join st sa on sa.c = c.ca left join st sb on sb.c = c.cb where c.ev) x cross join bd),
  pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
         from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
           and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
  pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
  d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
  fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
  fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
  mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
         from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
  q as (select pps.*, rank() over (partition by serie, taille, strate, aw0, bw0 order by ra) + (count(*) over (partition by serie, taille, strate, aw0, bw0, ra) - 1) / 2.0 as qa, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb) + (count(*) over (partition by serie, taille, strate, aw0, bw0, rb) - 1) / 2.0 as qb,
               rank() over (partition by serie, taille, strate, aw0, bw0 order by ra desc) as rda, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb desc) as rdb from pps),
  op0 as (select serie, taille, strate, aw0, bw0, count(*) as n, bool_and(fa and fb) as allconf, corr(qa, qb) as rho0,
                 count(*) filter (where rda <= 10) as sza, count(*) filter (where rdb <= 10) as szb, count(*) filter (where rda <= 10 and rdb <= 10) as inter,
                 count(*) filter (where va <> 0 and vb <> 0) as nok, count(*) filter (where va <> 0 and vb <> 0 and sign(va) = sign(vb)) as same, bool_or(sens) as sens
          from q group by serie, taille, strate, aw0, bw0),
  op as (select op0.*, case when n >= (case when strate = 0 then (select ordre_n from params) else (select ordre_n_strate from params) end) then rho0 end as rho,
                case when strate = 0 and n >= (select top_n from params) and sza <= 20 and szb <= 20 then inter::float8 / greatest(sza, szb) end as top,
                case when sens and nok >= (select signe_n from params) then same::float8 / nok end as signe from op0),
  ordr as (select serie, taille, strate, count(rho) as n_fenetres, count(*) filter (where rho is not null and allconf) as n_conf,
                  percentile_cont(0.5) within group (order by rho) as rho, min(rho) as rho_min,
                  percentile_cont(0.5) within group (order by top) as top, count(top) as n_top,
                  percentile_cont(0.5) within group (order by signe) as signe, count(signe) as n_signe from op group by serie, taille, strate),
  rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
  rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
  vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
         from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
         where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
  vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
                rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
  rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
  vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
  sr as (select vs.serie, vs.ep, vs.vid,
                (select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
                (select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
                coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
                (select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
                (select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
         from vs)
select * from (
    select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
    from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
    union all
    select ('ordre')::text, (serie)::text, ('fen')::text, (taille)::int, (strate)::int, null, null, null, null, null, null, null, (n_fenetres)::bigint, (n_conf)::bigint, (rho)::float8, (rho_min)::float8, (top)::float8, (n_top)::bigint, (signe)::float8, (n_signe)::bigint, null, null, null, null, null, null, null, null, null, null
    from ordr
    union all
    select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
    from sr
    union all
    select ('dispo')::text, ('P3')::text, ('seuil')::text, null, null, null, ('minutes de live')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where gv >= 10 and dv1 >= 1))::bigint, (count(*) filter (where gv >= 5 and dv1 >= 1))::bigint, (count(*) filter (where gv >= 15 and dv1 >= 1))::bigint, null, null
    from cv where serie = 'P3' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
    union all
    select ('strate')::text, null, ('fen')::text, null, (st.t)::int, null, null, (count(*))::bigint, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (min(st.moy))::float8, (max(st.moy))::float8
    from st cross join params p where p.epreuve = 'fen' group by st.t
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ F2_AGG
-- F2_AGG · Jours actifs moyens par viewer actif, brut et normalisé, par chaîne et par fenêtre (reprend F2 ; dénominateur estimé) : VERSION AGRÉGÉE (statistiques des épreuves calculées ici)
-- Journées retenues de live (avg_viewers > 0), au moins act_min viewers actifs (10 en référence), avec esquisse. Le minimum de journées (7) n'est PAS appliqué ici (colonne n_jours).
-- OPTIONNEL, À LANCER EN DERNIER ET SEULEMENT À UN MOMENT CALME : lourd (registres HyperLogLog). Pas de lots de chaînes en version agrégée : on découpe par TAILLE de fenêtre. Cinq exécutions : epreuve = fen avec taille_fen = 5, puis 7, puis 10 ; puis seuil ; puis jours (taille 7, pas 3).
-- Lecture : ≈ 1 200 esquisses de 2 Ko ; registres dépliés ≈ 4 à 6 millions par exécution fen, ≈ 11 millions en seuil (5 variantes), ≈ 7 millions en jours. Sortie : ≈ 20 lignes par exécution fen (deux séries).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 0 as lot, 1 as nb_lots, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx, act_min) as (values
    ('ref', 'ref', 80, false, false, 10),
    ('couv-', 'seuil', 70, false, false, 10),
    ('couv+', 'seuil', 90, false, false, 10),
    ('man', 'jours', 80, true, false, 10),
    ('cpx', 'jours', 80, false, true, 10),
    ('act-', 'seuil', 80, false, false, 5),
    ('act+', 'seuil', 80, false, false, 15)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + t.taille - 1) as w1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g),
  cibles as (select x.c from (select c, row_number() over (order by c) as rn from channels) x cross join params p where (x.rn - 1) % (p.nb_lots / (case when p.nb_lots = 1 then 1 else 0 end)) = p.lot),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid, v.act_min,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  ret as materialized (select f.taille, f.w0, f.w1, o.vid, o.c, r.unique_chatters as uc, h.regs
          from fen f join ok o on o.dj between f.w0 and f.w1
            join daily_streamer_rollup r on r.d = o.d and r.c = o.c and r.avg_viewers > 0 and r.unique_chatters >= o.act_min
            join daily_hll h on h.d = o.d and h.c = o.c),
  s as (select taille, w0, w1, vid, c, count(*) as n_jours, sum(uc) as personnes_jours from ret group by taille, w0, w1, vid, c),
  u as (select s.taille, s.w0, s.w1, s.vid, s.c,
               (select hll_card(sum(power(2::float8, -q.m)), (count(*) filter (where q.m = 0))::int)
                from (select max(get_byte(x.regs, g.i)) as m from ret x cross join generate_series(0, 2047) g(i)
                      where x.taille = s.taille and x.w0 = s.w0 and x.vid = s.vid and x.c = s.c group by g.i) q) as n    -- réunion par appel : groupes de 2 048 registres, rien de gros à déverser sur disque
        from s),
  raw as (select p.epreuve, s.taille, to_char(s.w0, 'YYYY-MM-DD') as w0, to_char(s.w1, 'YYYY-MM-DD') as w1, s.vid, s.c, s.n_jours, s.personnes_jours, u.n as uniques_estimes,
       case when u.n > 0 then round(s.personnes_jours::numeric / u.n, 6) end as f2,
       case when s.n_jours > 1 and u.n > 0 then round((s.personnes_jours::numeric / u.n - 1) / (s.n_jours - 1), 6) end as f2_norm
from s join u using (taille, w0, w1, vid, c) cross join params p),
  cv as (
    select 'F2n'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
           (f2_norm)::float8 as v, null::float8 as gv, n_jours::float8 as dv1, n_jours::float8 as dv2, null::float8 as jm,
           'REL'::text as mode, false as reseau, false as sens, false as variation,
           coalesce((f2_norm) is not null and true and coalesce(n_jours >= ceil(taille / 2.0), false), false) as ev, coalesce(n_jours >= 7, false) as conf, (f2_norm)::float8 as rk
    from raw
    union all
    select 'F2'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
           (f2)::float8 as v, null::float8 as gv, n_jours::float8 as dv1, n_jours::float8 as dv2, null::float8 as jm,
           'REL'::text as mode, false as reseau, false as sens, false as variation,
           coalesce((f2) is not null and true and coalesce(n_jours >= ceil(taille / 2.0), false), false) as ev, coalesce(n_jours >= 7, false) as conf, (f2)::float8 as rk
    from raw),
  st0 as (select ch.c, round(avg(r.unique_chatters), 2)::float8 as moy
          from jours j cross join channels ch
            left join daily_coverage dc on dc.d = j.d and dc.c = ch.c
            join daily_streamer_rollup r on r.d = j.d and r.c = ch.c
          where (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0))) > 0
            and coalesce(dc.listened_s, 0) * 100 >= 80 * ((j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000)
            and not exists (select 1 from marques m where m.d = j.d)
          group by ch.c having count(*) >= 3),
  st as (select c, moy, ntile(3) over (order by moy, c) as t from st0),
  bd as (select max(moy) filter (where t = 1) as b1, max(moy) filter (where t = 2) as b2 from st),
  evr as (select x.*, case when x.mu is null then null when x.mu <= bd.b1 then 1 when x.mu <= bd.b2 then 2 else 3 end as ut
          from (select c.*, case when c.ca is null or sa.moy is null or (c.cb is not null and sb.moy is null) then null else least(sa.moy, coalesce(sb.moy, sa.moy)) end as mu
                from cv c left join st sa on sa.c = c.ca left join st sb on sb.c = c.cb where c.ev) x cross join bd),
  pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
         from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
           and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
  pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
  d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
  fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
  fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
  mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
         from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
  q as (select pps.*, rank() over (partition by serie, taille, strate, aw0, bw0 order by ra) + (count(*) over (partition by serie, taille, strate, aw0, bw0, ra) - 1) / 2.0 as qa, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb) + (count(*) over (partition by serie, taille, strate, aw0, bw0, rb) - 1) / 2.0 as qb,
               rank() over (partition by serie, taille, strate, aw0, bw0 order by ra desc) as rda, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb desc) as rdb from pps),
  op0 as (select serie, taille, strate, aw0, bw0, count(*) as n, bool_and(fa and fb) as allconf, corr(qa, qb) as rho0,
                 count(*) filter (where rda <= 10) as sza, count(*) filter (where rdb <= 10) as szb, count(*) filter (where rda <= 10 and rdb <= 10) as inter,
                 count(*) filter (where va <> 0 and vb <> 0) as nok, count(*) filter (where va <> 0 and vb <> 0 and sign(va) = sign(vb)) as same, bool_or(sens) as sens
          from q group by serie, taille, strate, aw0, bw0),
  op as (select op0.*, case when n >= (case when strate = 0 then (select ordre_n from params) else (select ordre_n_strate from params) end) then rho0 end as rho,
                case when strate = 0 and n >= (select top_n from params) and sza <= 20 and szb <= 20 then inter::float8 / greatest(sza, szb) end as top,
                case when sens and nok >= (select signe_n from params) then same::float8 / nok end as signe from op0),
  ordr as (select serie, taille, strate, count(rho) as n_fenetres, count(*) filter (where rho is not null and allconf) as n_conf,
                  percentile_cont(0.5) within group (order by rho) as rho, min(rho) as rho_min,
                  percentile_cont(0.5) within group (order by top) as top, count(top) as n_top,
                  percentile_cont(0.5) within group (order by signe) as signe, count(signe) as n_signe from op group by serie, taille, strate),
  rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
  rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
  vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
         from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
         where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
  vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
                rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
  rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
  vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
  sr as (select vs.serie, vs.ep, vs.vid,
                (select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
                (select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
                coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
                (select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
                (select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
         from vs)
select * from (
    select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
    from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
    union all
    select ('ordre')::text, (serie)::text, ('fen')::text, (taille)::int, (strate)::int, null, null, null, null, null, null, null, (n_fenetres)::bigint, (n_conf)::bigint, (rho)::float8, (rho_min)::float8, (top)::float8, (n_top)::bigint, (signe)::float8, (n_signe)::bigint, null, null, null, null, null, null, null, null, null, null
    from ordr
    union all
    select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
    from sr
    union all
    select ('dispo')::text, ('F2n')::text, ('seuil')::text, null, null, null, ('journées minimum')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where true and dv1 >= 7))::bigint, (count(*) filter (where true and dv1 >= 5))::bigint, (case when coalesce(max(taille), 0) >= 9 then count(*) filter (where true and dv1 >= 9) end)::bigint, null, null
    from cv where serie = 'F2n' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
    union all
    select ('dispo')::text, ('F2')::text, ('seuil')::text, null, null, null, ('journées minimum')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where true and dv1 >= 7))::bigint, (count(*) filter (where true and dv1 >= 5))::bigint, (case when coalesce(max(taille), 0) >= 9 then count(*) filter (where true and dv1 >= 9) end)::bigint, null, null
    from cv where serie = 'F2' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
    union all
    select ('strate')::text, null, ('fen')::text, null, (st.t)::int, null, null, (count(*))::bigint, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (min(st.moy))::float8, (max(st.moy))::float8
    from st cross join params p where p.epreuve = 'fen' group by st.t
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ S1_AGG
-- S1_AGG · Part en commun des paires, par paire et par fenêtre (reprend S1 / S1j) : VERSION AGRÉGÉE (statistiques des épreuves calculées ici)
-- Paires = les n_paires (150) paires ayant au moins une journée à 10 communs, classées par somme des communs. Journée qui compte : les deux chaînes retenues, au moins act_min (20) viewers actifs chacune. v = communs ÷ le plus petit des deux ; paire absente de la matrice : 0.
-- cpp = variante « paires-jours à plus de 50 % en commun avant cp_avant écartées » (équivalent de exclure_cp = vrai de S1). Le minimum de 7 journées n'est PAS appliqué ici (colonne n_jours).
-- Lecture : celle du bloc S1 (matrice ≈ 14 000 lignes, 150 paires). Calcul : ≈ 30 000 lignes intermédiaires. Sortie : ≈ 30 lignes (fen) ; ≈ 15 (seuil) ; ≈ 5 (jours).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 150 as n_paires, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx, act_min, cpp) as (values
    ('ref', 'ref', 80, false, false, 20, false),
    ('couv-', 'seuil', 70, false, false, 20, false),
    ('couv+', 'seuil', 90, false, false, 20, false),
    ('act-', 'seuil', 80, false, false, 10, false),
    ('act+', 'seuil', 80, false, false, 30, false),
    ('man', 'jours', 80, true, false, 20, false),
    ('cpx', 'jours', 80, false, true, 20, false),
    ('cpp', 'jours', 80, false, false, 20, true)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + t.taille - 1) as w1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g),
  -- paires candidates : au moins une journée à 10 communs, les n_paires premières par somme des communs de ces journées (borne les sorties ; pas de produit cartésien)
  paires as (select m.a, m.b from daily_overlap_matrix m cross join params p where m.d >= p.d0 and m.d <= p.d1 and m.shared_viewers >= 10
             group by m.a, m.b order by sum(m.shared_viewers) desc, m.a, m.b limit (select pp.n_paires from params pp)),
  cibles as (select a as c from paires union select b from paires),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid, v.act_min, v.cpp,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  pj as (select pa.a, pa.b, o1.vid, o1.dj, ra.unique_chatters as ua, rb.unique_chatters as ub, coalesce(m.shared_viewers, 0) as sh,
                coalesce(m.shared_viewers, 0)::numeric / least(ra.unique_chatters, rb.unique_chatters) as v, o1.cpp
         from paires pa
           join ok o1 on o1.c = pa.a join ok o2 on o2.c = pa.b and o2.dj = o1.dj and o2.vid = o1.vid
           join daily_streamer_rollup ra on ra.d = o1.d and ra.c = pa.a and ra.unique_chatters >= o1.act_min
           join daily_streamer_rollup rb on rb.d = o1.d and rb.c = pa.b and rb.unique_chatters >= o1.act_min
           left join daily_overlap_matrix m on m.d = o1.d and m.a = pa.a and m.b = pa.b),
  pjf as (select pj.*, (to_char(pj.dj, 'YYYY-MM-DD') < p.cp_avant and pj.v > 0.5) as cp_paire from pj cross join params p),
  ret as (select f.taille, f.w0, f.w1, x.vid, x.a, x.b, x.v, x.sh from fen f join pjf x on x.dj between f.w0 and f.w1 where not (x.cpp and x.cp_paire)),
  raw as (select p.epreuve, r.taille, to_char(r.w0, 'YYYY-MM-DD') as w0, to_char(r.w1, 'YYYY-MM-DD') as w1, r.vid, r.a, r.b, count(*) as n_jours, round((percentile_cont(0.5) within group (order by r.v::float8))::numeric, 6) as part_mediane, round(min(r.v), 4) as min_v, round(max(r.v), 4) as max_v,
       round((percentile_cont(0.5) within group (order by r.sh::float8))::numeric) as communs_mediane
from ret r cross join params p group by p.epreuve, r.taille, r.w0, r.w1, r.vid, r.a, r.b),
  cv as (
    select 'S1'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, a || '|' || b as u, a as ca, b as cb,
           (part_mediane)::float8 as v, null::float8 as gv, n_jours::float8 as dv1, n_jours::float8 as dv2, null::float8 as jm,
           'REL'::text as mode, false as reseau, false as sens, false as variation,
           coalesce((part_mediane) is not null and true and coalesce(n_jours >= ceil(taille / 2.0), false), false) as ev, coalesce(n_jours >= 7, false) as conf, (part_mediane)::float8 as rk
    from raw),
  st0 as (select ch.c, round(avg(r.unique_chatters), 2)::float8 as moy
          from jours j cross join channels ch
            left join daily_coverage dc on dc.d = j.d and dc.c = ch.c
            join daily_streamer_rollup r on r.d = j.d and r.c = ch.c
          where (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0))) > 0
            and coalesce(dc.listened_s, 0) * 100 >= 80 * ((j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000)
            and not exists (select 1 from marques m where m.d = j.d)
          group by ch.c having count(*) >= 3),
  st as (select c, moy, ntile(3) over (order by moy, c) as t from st0),
  bd as (select max(moy) filter (where t = 1) as b1, max(moy) filter (where t = 2) as b2 from st),
  evr as (select x.*, case when x.mu is null then null when x.mu <= bd.b1 then 1 when x.mu <= bd.b2 then 2 else 3 end as ut
          from (select c.*, case when c.ca is null or sa.moy is null or (c.cb is not null and sb.moy is null) then null else least(sa.moy, coalesce(sb.moy, sa.moy)) end as mu
                from cv c left join st sa on sa.c = c.ca left join st sb on sb.c = c.cb where c.ev) x cross join bd),
  pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
         from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
           and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
  pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
  d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
  fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
  fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
  mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
         from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
  q as (select pps.*, rank() over (partition by serie, taille, strate, aw0, bw0 order by ra) + (count(*) over (partition by serie, taille, strate, aw0, bw0, ra) - 1) / 2.0 as qa, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb) + (count(*) over (partition by serie, taille, strate, aw0, bw0, rb) - 1) / 2.0 as qb,
               rank() over (partition by serie, taille, strate, aw0, bw0 order by ra desc) as rda, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb desc) as rdb from pps),
  op0 as (select serie, taille, strate, aw0, bw0, count(*) as n, bool_and(fa and fb) as allconf, corr(qa, qb) as rho0,
                 count(*) filter (where rda <= 10) as sza, count(*) filter (where rdb <= 10) as szb, count(*) filter (where rda <= 10 and rdb <= 10) as inter,
                 count(*) filter (where va <> 0 and vb <> 0) as nok, count(*) filter (where va <> 0 and vb <> 0 and sign(va) = sign(vb)) as same, bool_or(sens) as sens
          from q group by serie, taille, strate, aw0, bw0),
  op as (select op0.*, case when n >= (case when strate = 0 then (select ordre_n from params) else (select ordre_n_strate from params) end) then rho0 end as rho,
                case when strate = 0 and n >= (select top_n from params) and sza <= 20 and szb <= 20 then inter::float8 / greatest(sza, szb) end as top,
                case when sens and nok >= (select signe_n from params) then same::float8 / nok end as signe from op0),
  ordr as (select serie, taille, strate, count(rho) as n_fenetres, count(*) filter (where rho is not null and allconf) as n_conf,
                  percentile_cont(0.5) within group (order by rho) as rho, min(rho) as rho_min,
                  percentile_cont(0.5) within group (order by top) as top, count(top) as n_top,
                  percentile_cont(0.5) within group (order by signe) as signe, count(signe) as n_signe from op group by serie, taille, strate),
  rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
  rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
  vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
         from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
         where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
  vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
                rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
  rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
  vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
  sr as (select vs.serie, vs.ep, vs.vid,
                (select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
                (select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
                coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
                (select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
                (select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
         from vs)
select * from (
    select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
    from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
    union all
    select ('ordre')::text, (serie)::text, ('fen')::text, (taille)::int, (strate)::int, null, null, null, null, null, null, null, (n_fenetres)::bigint, (n_conf)::bigint, (rho)::float8, (rho_min)::float8, (top)::float8, (n_top)::bigint, (signe)::float8, (n_signe)::bigint, null, null, null, null, null, null, null, null, null, null
    from ordr
    union all
    select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
    from sr
    union all
    select ('dispo')::text, ('S1')::text, ('seuil')::text, null, null, null, ('journées minimum')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where true and dv1 >= 7))::bigint, (count(*) filter (where true and dv1 >= 5))::bigint, (case when coalesce(max(taille), 0) >= 9 then count(*) filter (where true and dv1 >= 9) end)::bigint, null, null
    from cv where serie = 'S1' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
    union all
    select ('strate')::text, null, ('fen')::text, null, (st.t)::int, null, null, (count(*))::bigint, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (min(st.moy))::float8, (max(st.moy))::float8
    from st cross join params p where p.epreuve = 'fen' group by st.t
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ S5_AGG
-- S5_AGG · Flux dirigés et asymétrie, par paire et par fenêtre (reprend S5) : VERSION AGRÉGÉE (statistiques des épreuves calculées ici)
-- Mêmes paires que S1. Journées retenues : les deux chaînes retenues et avec une ligne de rollup. f_ab = Σ viewers(a → b), f_ba = Σ viewers(b → a) (a < b par ordre alphabétique) ; indice = (f_ab − f_ba) ÷ (f_ab + f_ba).
-- Le seuil de 10 personnes-jours n'est PAS appliqué ici (le script le fait : f_ab + f_ba). cpp = règle de paire de S5 (> 50 % en commun, base >= 10, avant cp_avant).
-- Lecture : celle du bloc S5 (matrice ≈ 14 000 lignes, ≈ 5 000 de daily_switches_rollup, 150 paires). Calcul : ≈ 40 000 lignes intermédiaires. Sortie : ≈ 30 lignes (fen) ; ≈ 10 (seuil) ; ≈ 6 (jours).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 150 as n_paires, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx, cpp) as (values
    ('ref', 'ref', 80, false, false, false),
    ('couv-', 'seuil', 70, false, false, false),
    ('couv+', 'seuil', 90, false, false, false),
    ('man', 'jours', 80, true, false, false),
    ('cpx', 'jours', 80, false, true, false),
    ('cpp', 'jours', 80, false, false, true)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + t.taille - 1) as w1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g),
  -- paires candidates : au moins une journée à 10 communs, les n_paires premières par somme des communs de ces journées (borne les sorties ; pas de produit cartésien)
  paires as (select m.a, m.b from daily_overlap_matrix m cross join params p where m.d >= p.d0 and m.d <= p.d1 and m.shared_viewers >= 10
             group by m.a, m.b order by sum(m.shared_viewers) desc, m.a, m.b limit (select pp.n_paires from params pp)),
  cibles as (select a as c from paires union select b from paires),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid, v.cpp,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  sj as (select pa.a, pa.b, o1.vid, o1.dj, o1.cpp,
                coalesce(to_char(o1.dj, 'YYYY-MM-DD') < p.cp_avant
                  and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
                  and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5, false) as cp_paire,
                coalesce(s1.viewers, 0) as f_ab, coalesce(s2.viewers, 0) as f_ba,
                coalesce(s1.switches, 0) + coalesce(s2.switches, 0) as passages, coalesce(s1.raid_switch_count, 0) + coalesce(s2.raid_switch_count, 0) as passages_raid
         from paires pa cross join params p
           join ok o1 on o1.c = pa.a join ok o2 on o2.c = pa.b and o2.dj = o1.dj and o2.vid = o1.vid
           join daily_streamer_rollup ra on ra.d = o1.d and ra.c = pa.a
           join daily_streamer_rollup rb on rb.d = o1.d and rb.c = pa.b
           left join daily_overlap_matrix m on m.d = o1.d and m.a = pa.a and m.b = pa.b
           left join daily_switches_rollup s1 on s1.d = o1.d and s1.a = pa.a and s1.b = pa.b
           left join daily_switches_rollup s2 on s2.d = o1.d and s2.a = pa.b and s2.b = pa.a),
  ret as (select f.taille, f.w0, f.w1, x.vid, x.a, x.b, x.f_ab, x.f_ba, x.passages, x.passages_raid from fen f join sj x on x.dj between f.w0 and f.w1 where not (x.cpp and x.cp_paire)),
  s as (select taille, w0, w1, vid, a, b, count(*) as n_jours, sum(f_ab) as f_ab, sum(f_ba) as f_ba, sum(passages) as passages, sum(passages_raid) as passages_raid from ret group by taille, w0, w1, vid, a, b),
  raw as (select p.epreuve, s.taille, to_char(s.w0, 'YYYY-MM-DD') as w0, to_char(s.w1, 'YYYY-MM-DD') as w1, s.vid, s.a, s.b, s.n_jours, s.f_ab, s.f_ba,
       case when s.f_ba > 0 then round(s.f_ab::numeric / s.f_ba, 6) end as ratio_ab,
       case when s.f_ab + s.f_ba > 0 then round((s.f_ab - s.f_ba)::numeric / (s.f_ab + s.f_ba), 6) end as indice,
       round(s.passages_raid::numeric / nullif(s.passages, 0), 4) as part_raid_max
from s cross join params p),
  cv as (
    select 'S5'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, a || '|' || b as u, a as ca, b as cb,
           (case when f_ab + f_ba > 0 then indice end)::float8 as v, (f_ab + f_ba)::float8 as gv, n_jours::float8 as dv1, n_jours::float8 as dv2, null::float8 as jm,
           'PTS'::text as mode, false as reseau, true as sens, false as variation,
           coalesce((case when f_ab + f_ba > 0 then indice end) is not null and coalesce((f_ab + f_ba)::float8 >= 10, false) and coalesce(n_jours >= ceil(taille / 2.0), false), false) as ev, coalesce(n_jours >= 1, false) as conf, (abs(case when f_ab + f_ba > 0 then indice end))::float8 as rk
    from raw),
  st0 as (select ch.c, round(avg(r.unique_chatters), 2)::float8 as moy
          from jours j cross join channels ch
            left join daily_coverage dc on dc.d = j.d and dc.c = ch.c
            join daily_streamer_rollup r on r.d = j.d and r.c = ch.c
          where (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0))) > 0
            and coalesce(dc.listened_s, 0) * 100 >= 80 * ((j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000)
            and not exists (select 1 from marques m where m.d = j.d)
          group by ch.c having count(*) >= 3),
  st as (select c, moy, ntile(3) over (order by moy, c) as t from st0),
  bd as (select max(moy) filter (where t = 1) as b1, max(moy) filter (where t = 2) as b2 from st),
  evr as (select x.*, case when x.mu is null then null when x.mu <= bd.b1 then 1 when x.mu <= bd.b2 then 2 else 3 end as ut
          from (select c.*, case when c.ca is null or sa.moy is null or (c.cb is not null and sb.moy is null) then null else least(sa.moy, coalesce(sb.moy, sa.moy)) end as mu
                from cv c left join st sa on sa.c = c.ca left join st sb on sb.c = c.cb where c.ev) x cross join bd),
  pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
         from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
           and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
  pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
  d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
  fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
  fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
  mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
         from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
  q as (select pps.*, rank() over (partition by serie, taille, strate, aw0, bw0 order by ra) + (count(*) over (partition by serie, taille, strate, aw0, bw0, ra) - 1) / 2.0 as qa, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb) + (count(*) over (partition by serie, taille, strate, aw0, bw0, rb) - 1) / 2.0 as qb,
               rank() over (partition by serie, taille, strate, aw0, bw0 order by ra desc) as rda, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb desc) as rdb from pps),
  op0 as (select serie, taille, strate, aw0, bw0, count(*) as n, bool_and(fa and fb) as allconf, corr(qa, qb) as rho0,
                 count(*) filter (where rda <= 10) as sza, count(*) filter (where rdb <= 10) as szb, count(*) filter (where rda <= 10 and rdb <= 10) as inter,
                 count(*) filter (where va <> 0 and vb <> 0) as nok, count(*) filter (where va <> 0 and vb <> 0 and sign(va) = sign(vb)) as same, bool_or(sens) as sens
          from q group by serie, taille, strate, aw0, bw0),
  op as (select op0.*, case when n >= (case when strate = 0 then (select ordre_n from params) else (select ordre_n_strate from params) end) then rho0 end as rho,
                case when strate = 0 and n >= (select top_n from params) and sza <= 20 and szb <= 20 then inter::float8 / greatest(sza, szb) end as top,
                case when sens and nok >= (select signe_n from params) then same::float8 / nok end as signe from op0),
  ordr as (select serie, taille, strate, count(rho) as n_fenetres, count(*) filter (where rho is not null and allconf) as n_conf,
                  percentile_cont(0.5) within group (order by rho) as rho, min(rho) as rho_min,
                  percentile_cont(0.5) within group (order by top) as top, count(top) as n_top,
                  percentile_cont(0.5) within group (order by signe) as signe, count(signe) as n_signe from op group by serie, taille, strate),
  rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
  rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
  vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
         from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
         where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
  vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
                rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
  rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
  vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
  sr as (select vs.serie, vs.ep, vs.vid,
                (select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
                (select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
                coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
                (select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
                (select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
         from vs)
select * from (
    select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
    from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
    union all
    select ('ordre')::text, (serie)::text, ('fen')::text, (taille)::int, (strate)::int, null, null, null, null, null, null, null, (n_fenetres)::bigint, (n_conf)::bigint, (rho)::float8, (rho_min)::float8, (top)::float8, (n_top)::bigint, (signe)::float8, (n_signe)::bigint, null, null, null, null, null, null, null, null, null, null
    from ordr
    union all
    select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
    from sr
    union all
    select ('dispo')::text, ('S5')::text, ('seuil')::text, null, null, null, ('personnes-jours')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where gv >= 10 and dv1 >= 1))::bigint, (count(*) filter (where gv >= 5 and dv1 >= 1))::bigint, (count(*) filter (where gv >= 15 and dv1 >= 1))::bigint, null, null
    from cv where serie = 'S5' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
    union all
    select ('strate')::text, null, ('fen')::text, null, (st.t)::int, null, null, (count(*))::bigint, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (min(st.moy))::float8, (max(st.moy))::float8
    from st cross join params p where p.epreuve = 'fen' group by st.t
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ S3_AGG
-- S3_AGG · Centralité (voisines solides) par chaîne et par fenêtre ; la densité du réseau S2 en découle (reprend S2 et S3) : VERSION AGRÉGÉE (statistiques des épreuves calculées ici)
-- Une ligne par (fenêtre, variante, chaîne éligible) : degre = nombre de paires solides contenant la chaîne ; n_chaines (N éligibles) et n_solides sont répétés sur chaque ligne. S2 : densité = n_solides ÷ (N (N − 1) ÷ 2), calculée par analyse-robustesse.mjs.
-- jmin = nombre de journées minimum de la paire solide et de la chaîne éligible : ceil(taille ÷ 2) + jdelta (le 7 du §11 est impossible sur une fenêtre de 5 à 10 jours dont des journées sont écartées) ; pour reproduire le §11, mettre jmin = 7 dans PARAMS et taille = 20 (fenêtre entière).
-- Paires candidates (exactes pour la paire solide) : au moins une journée à 10 communs (la plus basse des variantes comm). Pas de limite n_paires : la densité demande toutes les paires solides.
-- Lecture : celle du bloc S3 (matrice ≈ 14 000 lignes, paires candidates exactes ≤ 2 000). Calcul : ≈ 300 000 lignes intermédiaires en seuil (12 variantes), moins en fen. Sortie : ≈ 40 lignes (fen, séries S3 et S2) ; ≈ 40 (seuil) ; ≈ 8 (jours).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 0 as jmin, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx, act_min, cpp, comm_min, jdelta, ens) as (values
    ('ref', 'ref', 80, false, false, 20, false, 20, 0, 'ref'),
    ('couv-', 'seuil', 70, false, false, 20, false, 20, 0, 'couv-'),
    ('couv+', 'seuil', 90, false, false, 20, false, 20, 0, 'couv+'),
    ('act-', 'seuil', 80, false, false, 10, false, 20, 0, 'act-'),
    ('act+', 'seuil', 80, false, false, 30, false, 20, 0, 'act+'),
    ('comm-', 'seuil', 80, false, false, 20, false, 10, 0, 'ref'),
    ('comm+', 'seuil', 80, false, false, 20, false, 30, 0, 'ref'),
    ('jmin-', 'seuil', 80, false, false, 20, false, 20, -2, 'ref'),
    ('jmin+', 'seuil', 80, false, false, 20, false, 20, 2, 'ref'),
    ('man', 'jours', 80, true, false, 20, false, 20, 0, 'man'),
    ('cpx', 'jours', 80, false, true, 20, false, 20, 0, 'cpx'),
    ('cpp', 'jours', 80, false, false, 20, true, 20, 0, 'cpp')),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + t.taille - 1) as w1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g),
  cibles as (select c from channels),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid, v.act_min, v.cpp, v.comm_min, v.jdelta, v.ens,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  paires as (select m.a, m.b from daily_overlap_matrix m cross join params p where m.d >= p.d0 and m.d <= p.d1 and m.shared_viewers >= (select min(comm_min) from vv) group by m.a, m.b),
  pj as (select pa.a, pa.b, o1.vid, o1.ens, o1.dj, o1.cpp, coalesce(m.shared_viewers, 0) as sh,
                coalesce(m.shared_viewers, 0)::numeric / least(ra.unique_chatters, rb.unique_chatters) as v
         from paires pa
           join ok o1 on o1.c = pa.a join ok o2 on o2.c = pa.b and o2.dj = o1.dj and o2.vid = o1.vid
           join daily_streamer_rollup ra on ra.d = o1.d and ra.c = pa.a and ra.unique_chatters >= o1.act_min
           join daily_streamer_rollup rb on rb.d = o1.d and rb.c = pa.b and rb.unique_chatters >= o1.act_min
           left join daily_overlap_matrix m on m.d = o1.d and m.a = pa.a and m.b = pa.b
         where o1.vid = o1.ens),                                                      -- un seul ensemble de journées par identifiant ens (la variante qui porte son nom)
  pjf as (select pj.*, (to_char(pj.dj, 'YYYY-MM-DD') < p.cp_avant and pj.v > 0.5) as cp_paire from pj cross join params p),
  pr as (select f.taille, f.w0, f.w1, x.ens, x.a, x.b, count(*) as n, percentile_cont(0.5) within group (order by x.sh::float8) as med_sh
         from fen f join pjf x on x.dj between f.w0 and f.w1 where not (x.cpp and x.cp_paire) group by f.taille, f.w0, f.w1, x.ens, x.a, x.b),
  ec as (select f.taille, f.w0, f.w1, o.ens, o.c, count(*) as n from fen f join ok o on o.dj between f.w0 and f.w1
           join daily_streamer_rollup r on r.d = o.d and r.c = o.c and r.unique_chatters >= o.act_min where o.vid = o.ens group by f.taille, f.w0, f.w1, o.ens, o.c),
  par as (select v.vid, v.ens, v.comm_min, greatest(1, (case when p.jmin > 0 then p.jmin else ceil(f.taille / 2.0)::int end) + v.jdelta) as jm, f.taille, f.w0, f.w1
          from vv v cross join params p cross join fen f),
  elig as (select par.vid, par.taille, par.w0, par.w1, par.jm, ec.c from par join ec on ec.ens = par.ens and ec.taille = par.taille and ec.w0 = par.w0 and ec.n >= par.jm),
  sol as (select par.vid, par.taille, par.w0, par.w1, pr.a, pr.b from par join pr on pr.ens = par.ens and pr.taille = par.taille and pr.w0 = par.w0
          where pr.n >= par.jm and round(pr.med_sh::numeric) >= par.comm_min),
  tot as (select e.vid, e.taille, e.w0, count(*) as n_chaines from elig e group by e.vid, e.taille, e.w0),
  nso as (select s.vid, s.taille, s.w0, count(*) as n_solides from sol s group by s.vid, s.taille, s.w0),
  raw as (select p.epreuve, e.taille, to_char(e.w0, 'YYYY-MM-DD') as w0, to_char(e.w1, 'YYYY-MM-DD') as w1, e.vid, e.c, e.jm as jmin,
       (select count(*) from sol s where s.vid = e.vid and s.taille = e.taille and s.w0 = e.w0 and (s.a = e.c or s.b = e.c)) as degre,
       t.n_chaines, coalesce(n.n_solides, 0) as n_solides
from elig e join tot t using (vid, taille, w0) left join nso n using (vid, taille, w0) cross join params p),
  raw2 as (select epreuve, taille, w0, w1, vid, max(jmin) as jmin, max(n_chaines) as n_chaines, max(n_solides) as n_solides from raw group by epreuve, taille, w0, w1, vid),
  cv as (
    select 'S3'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
           (degre)::float8 as v, null::float8 as gv, null::float8 as dv1, null::float8 as dv2, jmin::float8 as jm,
           'REL'::text as mode, false as reseau, false as sens, false as variation,
           coalesce((degre) is not null and true and true, false) as ev, coalesce(jmin >= 7, false) as conf, (degre)::float8 as rk
    from raw
    union all
    select 'S2'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, 'reseau' as u, null as ca, null as cb,
           (case when n_chaines >= 2 then n_solides::float8 / (n_chaines * (n_chaines - 1) / 2.0) end)::float8 as v, null::float8 as gv, null::float8 as dv1, null::float8 as dv2, jmin::float8 as jm,
           'REL'::text as mode, true as reseau, false as sens, false as variation,
           coalesce((case when n_chaines >= 2 then n_solides::float8 / (n_chaines * (n_chaines - 1) / 2.0) end) is not null and true and true, false) as ev, coalesce(jmin >= 7, false) as conf, (case when n_chaines >= 2 then n_solides::float8 / (n_chaines * (n_chaines - 1) / 2.0) end)::float8 as rk
    from raw2),
  st0 as (select ch.c, round(avg(r.unique_chatters), 2)::float8 as moy
          from jours j cross join channels ch
            left join daily_coverage dc on dc.d = j.d and dc.c = ch.c
            join daily_streamer_rollup r on r.d = j.d and r.c = ch.c
          where (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0))) > 0
            and coalesce(dc.listened_s, 0) * 100 >= 80 * ((j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000)
            and not exists (select 1 from marques m where m.d = j.d)
          group by ch.c having count(*) >= 3),
  st as (select c, moy, ntile(3) over (order by moy, c) as t from st0),
  bd as (select max(moy) filter (where t = 1) as b1, max(moy) filter (where t = 2) as b2 from st),
  evr as (select x.*, case when x.mu is null then null when x.mu <= bd.b1 then 1 when x.mu <= bd.b2 then 2 else 3 end as ut
          from (select c.*, case when c.ca is null or sa.moy is null or (c.cb is not null and sb.moy is null) then null else least(sa.moy, coalesce(sb.moy, sa.moy)) end as mu
                from cv c left join st sa on sa.c = c.ca left join st sb on sb.c = c.cb where c.ev) x cross join bd),
  pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
         from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
           and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
  pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
  d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
  fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
  fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
  mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
         from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
  q as (select pps.*, rank() over (partition by serie, taille, strate, aw0, bw0 order by ra) + (count(*) over (partition by serie, taille, strate, aw0, bw0, ra) - 1) / 2.0 as qa, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb) + (count(*) over (partition by serie, taille, strate, aw0, bw0, rb) - 1) / 2.0 as qb,
               rank() over (partition by serie, taille, strate, aw0, bw0 order by ra desc) as rda, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb desc) as rdb from pps),
  op0 as (select serie, taille, strate, aw0, bw0, count(*) as n, bool_and(fa and fb) as allconf, corr(qa, qb) as rho0,
                 count(*) filter (where rda <= 10) as sza, count(*) filter (where rdb <= 10) as szb, count(*) filter (where rda <= 10 and rdb <= 10) as inter,
                 count(*) filter (where va <> 0 and vb <> 0) as nok, count(*) filter (where va <> 0 and vb <> 0 and sign(va) = sign(vb)) as same, bool_or(sens) as sens
          from q group by serie, taille, strate, aw0, bw0),
  op as (select op0.*, case when n >= (case when strate = 0 then (select ordre_n from params) else (select ordre_n_strate from params) end) then rho0 end as rho,
                case when strate = 0 and n >= (select top_n from params) and sza <= 20 and szb <= 20 then inter::float8 / greatest(sza, szb) end as top,
                case when sens and nok >= (select signe_n from params) then same::float8 / nok end as signe from op0),
  ordr as (select serie, taille, strate, count(rho) as n_fenetres, count(*) filter (where rho is not null and allconf) as n_conf,
                  percentile_cont(0.5) within group (order by rho) as rho, min(rho) as rho_min,
                  percentile_cont(0.5) within group (order by top) as top, count(top) as n_top,
                  percentile_cont(0.5) within group (order by signe) as signe, count(signe) as n_signe from op group by serie, taille, strate),
  rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
  rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
  vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
         from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
         where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
  vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
                rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
  rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
  vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
  sr as (select vs.serie, vs.ep, vs.vid,
                (select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
                (select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
                coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
                (select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
                (select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
         from vs)
select * from (
    select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
    from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
    union all
    select ('ordre')::text, (serie)::text, ('fen')::text, (taille)::int, (strate)::int, null, null, null, null, null, null, null, (n_fenetres)::bigint, (n_conf)::bigint, (rho)::float8, (rho_min)::float8, (top)::float8, (n_top)::bigint, (signe)::float8, (n_signe)::bigint, null, null, null, null, null, null, null, null, null, null
    from ordr
    union all
    select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
    from sr
    union all
    select ('strate')::text, null, ('fen')::text, null, (st.t)::int, null, null, (count(*))::bigint, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (min(st.moy))::float8, (max(st.moy))::float8
    from st cross join params p where p.epreuve = 'fen' group by st.t
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ C1_AGG
-- C1_AGG · Variation des viewers moyens et du pic entre deux fenêtres adjacentes A puis B de n jours, par chaîne (reprend C1) : VERSION AGRÉGÉE (statistiques des épreuves calculées ici)
-- taille = n ; w0 = premier jour de A, w1 = dernier jour de B (2 n jours). Jours de live = avg_viewers > 0. Le minimum de jours par fenêtre (4) n'est PAS appliqué ici (colonnes n_a, n_b).
-- Avec 18 journées de rollups, n = 10 (20 jours) ne donne aucune fenêtre : normal. Utiliser pas = 1 pour C1 et C2 (positions voisines, voir ETUDE-STATISTIQUE.md §12.2).
-- Lecture : celle du bloc C1. Calcul : ≈ 20 000 lignes intermédiaires. Sortie : ≈ 30 lignes (fen, deux séries) ; ≈ 10 (seuil) ; ≈ 3 (jours). Utiliser pas = 1.
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 1 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 0 as lot, 1 as nb_lots, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx) as (values
    ('ref', 'ref', 80, true, false),
    ('couv-', 'seuil', 70, true, false),
    ('couv+', 'seuil', 90, true, false),
    ('man', 'jours', 80, false, false)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + (2 * t.taille) - 1) as w1, (g::date + t.taille - 1) as wa1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - ((2 * t.taille) - 1), make_interval(days => p.pas)) g),
  cibles as (select x.c from (select c, row_number() over (order by c) as rn from channels) x cross join params p where (x.rn - 1) % (p.nb_lots / (case when p.nb_lots = 1 then 1 else 0 end)) = p.lot),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  ret as (select f.taille, f.w0, f.w1, o.vid, o.c, case when o.dj <= f.wa1 then 'A' else 'B' end as ab, r.avg_viewers, r.peak_viewers
          from fen f join ok o on o.dj between f.w0 and f.w1
            join daily_streamer_rollup r on r.d = o.d and r.c = o.c and r.avg_viewers > 0),
  w as (select taille, w0, w1, vid, c,
               count(*) filter (where ab = 'A') as n_a, count(*) filter (where ab = 'B') as n_b,
               avg(avg_viewers) filter (where ab = 'A') as moyenne_a, avg(avg_viewers) filter (where ab = 'B') as moyenne_b,
               avg(peak_viewers) filter (where ab = 'A') as pic_a, avg(peak_viewers) filter (where ab = 'B') as pic_b
        from ret group by taille, w0, w1, vid, c),
  raw as (select p.epreuve, w.taille, to_char(w.w0, 'YYYY-MM-DD') as w0, to_char(w.w1, 'YYYY-MM-DD') as w1, w.vid, w.c, w.n_a, w.n_b, round(w.moyenne_a, 3) as moyenne_a, round(w.moyenne_b, 3) as moyenne_b, round(w.pic_a, 3) as pic_a, round(w.pic_b, 3) as pic_b,
       case when w.moyenne_a > 0 and w.moyenne_b is not null then round(w.moyenne_b / w.moyenne_a - 1, 6) end as c1_moyenne,
       case when w.pic_a > 0 and w.pic_b is not null then round(w.pic_b / w.pic_a - 1, 6) end as c1_pic
from w cross join params p),
  cv as (
    select 'C1 moyenne'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
           (c1_moyenne)::float8 as v, null::float8 as gv, n_a::float8 as dv1, n_b::float8 as dv2, null::float8 as jm,
           'PTS'::text as mode, false as reseau, true as sens, true as variation,
           coalesce((c1_moyenne) is not null and true and coalesce(n_a >= ceil(taille / 2.0), false) and coalesce(n_b >= ceil(taille / 2.0), false), false) as ev, coalesce(n_a >= 4, false) and coalesce(n_b >= 4, false) as conf, (c1_moyenne)::float8 as rk
    from raw
    union all
    select 'C1 pic'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
           (c1_pic)::float8 as v, null::float8 as gv, n_a::float8 as dv1, n_b::float8 as dv2, null::float8 as jm,
           'PTS'::text as mode, false as reseau, true as sens, true as variation,
           coalesce((c1_pic) is not null and true and coalesce(n_a >= ceil(taille / 2.0), false) and coalesce(n_b >= ceil(taille / 2.0), false), false) as ev, coalesce(n_a >= 4, false) and coalesce(n_b >= 4, false) as conf, (c1_pic)::float8 as rk
    from raw),
  st0 as (select ch.c, round(avg(r.unique_chatters), 2)::float8 as moy
          from jours j cross join channels ch
            left join daily_coverage dc on dc.d = j.d and dc.c = ch.c
            join daily_streamer_rollup r on r.d = j.d and r.c = ch.c
          where (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0))) > 0
            and coalesce(dc.listened_s, 0) * 100 >= 80 * ((j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000)
            and not exists (select 1 from marques m where m.d = j.d)
          group by ch.c having count(*) >= 3),
  st as (select c, moy, ntile(3) over (order by moy, c) as t from st0),
  bd as (select max(moy) filter (where t = 1) as b1, max(moy) filter (where t = 2) as b2 from st),
  evr as (select x.*, case when x.mu is null then null when x.mu <= bd.b1 then 1 when x.mu <= bd.b2 then 2 else 3 end as ut
          from (select c.*, case when c.ca is null or sa.moy is null or (c.cb is not null and sb.moy is null) then null else least(sa.moy, coalesce(sb.moy, sa.moy)) end as mu
                from cv c left join st sa on sa.c = c.ca left join st sb on sb.c = c.cb where c.ev) x cross join bd),
  pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
         from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
           and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
  pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
  d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
  fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
  fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
  mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
         from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
  q as (select pps.*, rank() over (partition by serie, taille, strate, aw0, bw0 order by ra) + (count(*) over (partition by serie, taille, strate, aw0, bw0, ra) - 1) / 2.0 as qa, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb) + (count(*) over (partition by serie, taille, strate, aw0, bw0, rb) - 1) / 2.0 as qb,
               rank() over (partition by serie, taille, strate, aw0, bw0 order by ra desc) as rda, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb desc) as rdb from pps),
  op0 as (select serie, taille, strate, aw0, bw0, count(*) as n, bool_and(fa and fb) as allconf, corr(qa, qb) as rho0,
                 count(*) filter (where rda <= 10) as sza, count(*) filter (where rdb <= 10) as szb, count(*) filter (where rda <= 10 and rdb <= 10) as inter,
                 count(*) filter (where va <> 0 and vb <> 0) as nok, count(*) filter (where va <> 0 and vb <> 0 and sign(va) = sign(vb)) as same, bool_or(sens) as sens
          from q group by serie, taille, strate, aw0, bw0),
  op as (select op0.*, case when n >= (case when strate = 0 then (select ordre_n from params) else (select ordre_n_strate from params) end) then rho0 end as rho,
                case when strate = 0 and n >= (select top_n from params) and sza <= 20 and szb <= 20 then inter::float8 / greatest(sza, szb) end as top,
                case when sens and nok >= (select signe_n from params) then same::float8 / nok end as signe from op0),
  ordr as (select serie, taille, strate, count(rho) as n_fenetres, count(*) filter (where rho is not null and allconf) as n_conf,
                  percentile_cont(0.5) within group (order by rho) as rho, min(rho) as rho_min,
                  percentile_cont(0.5) within group (order by top) as top, count(top) as n_top,
                  percentile_cont(0.5) within group (order by signe) as signe, count(signe) as n_signe from op group by serie, taille, strate),
  rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
  rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
  vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
         from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
         where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
  vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
                rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
  rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
  vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
  sr as (select vs.serie, vs.ep, vs.vid,
                (select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
                (select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
                coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
                (select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
                (select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
         from vs)
select * from (
    select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
    from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
    union all
    select ('ordre')::text, (serie)::text, ('fen')::text, (taille)::int, (strate)::int, null, null, null, null, null, null, null, (n_fenetres)::bigint, (n_conf)::bigint, (rho)::float8, (rho_min)::float8, (top)::float8, (n_top)::bigint, (signe)::float8, (n_signe)::bigint, null, null, null, null, null, null, null, null, null, null
    from ordr
    union all
    select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
    from sr
    union all
    select ('dispo')::text, ('C1 moyenne')::text, ('seuil')::text, null, null, null, ('journées minimum')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where true and dv1 >= 4 and dv2 >= 4))::bigint, (count(*) filter (where true and dv1 >= 2 and dv2 >= 2))::bigint, (case when coalesce(max(taille), 0) >= 6 then count(*) filter (where true and dv1 >= 6 and dv2 >= 6) end)::bigint, null, null
    from cv where serie = 'C1 moyenne' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
    union all
    select ('dispo')::text, ('C1 pic')::text, ('seuil')::text, null, null, null, ('journées minimum')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where true and dv1 >= 4 and dv2 >= 4))::bigint, (count(*) filter (where true and dv1 >= 2 and dv2 >= 2))::bigint, (case when coalesce(max(taille), 0) >= 6 then count(*) filter (where true and dv1 >= 6 and dv2 >= 6) end)::bigint, null, null
    from cv where serie = 'C1 pic' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
    union all
    select ('strate')::text, null, ('fen')::text, null, (st.t)::int, null, null, (count(*))::bigint, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (min(st.moy))::float8, (max(st.moy))::float8
    from st cross join params p where p.epreuve = 'fen' group by st.t
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ C2_AGG
-- C2_AGG · Variation des viewers actifs entre deux fenêtres adjacentes A puis B de n jours, par chaîne (reprend C2) : VERSION AGRÉGÉE (statistiques des épreuves calculées ici)
-- ATTENTION : la référence C2 est exclure_cp = vrai, qui vide tout avant le 12/12. Cet essai tourne donc SANS exclusion du chat partagé (exclure_cp = faux, toutes les journées sont avant le 12/12) ;
-- la variante « cpx » (chaînes-jours touchées écartées, proxy) en est le seul substitut. Avec exclure_cp = vrai, le premier couple de fenêtres de 7 jours propres va du 12/12 au 25/12.
-- Le minimum de jours par fenêtre (4) n'est PAS appliqué ici (colonnes n_a, n_b). pas = 1 recommandé.
-- Lecture : celle du bloc C2. Calcul : ≈ 20 000 lignes intermédiaires. Sortie : ≈ 20 lignes (fen) ; ≈ 10 (seuil) ; ≈ 4 (jours). Utiliser pas = 1.
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 1 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 0 as lot, 1 as nb_lots, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx, act_min) as (values
    ('ref', 'ref', 80, false, false, 10),
    ('couv-', 'seuil', 70, false, false, 10),
    ('couv+', 'seuil', 90, false, false, 10),
    ('man', 'jours', 80, true, false, 10),
    ('cpx', 'jours', 80, false, true, 10),
    ('act-', 'seuil', 80, false, false, 5),
    ('act+', 'seuil', 80, false, false, 15)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + (2 * t.taille) - 1) as w1, (g::date + t.taille - 1) as wa1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - ((2 * t.taille) - 1), make_interval(days => p.pas)) g),
  cibles as (select x.c from (select c, row_number() over (order by c) as rn from channels) x cross join params p where (x.rn - 1) % (p.nb_lots / (case when p.nb_lots = 1 then 1 else 0 end)) = p.lot),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid, v.act_min,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  ret as (select f.taille, f.w0, f.w1, o.vid, o.c, case when o.dj <= f.wa1 then 'A' else 'B' end as ab, r.unique_chatters as uc
          from fen f join ok o on o.dj between f.w0 and f.w1
            join daily_streamer_rollup r on r.d = o.d and r.c = o.c and r.avg_viewers > 0 and r.unique_chatters >= o.act_min),
  w as (select taille, w0, w1, vid, c, count(*) filter (where ab = 'A') as n_a, count(*) filter (where ab = 'B') as n_b,
               avg(uc) filter (where ab = 'A') as moyenne_a, avg(uc) filter (where ab = 'B') as moyenne_b
        from ret group by taille, w0, w1, vid, c),
  raw as (select p.epreuve, w.taille, to_char(w.w0, 'YYYY-MM-DD') as w0, to_char(w.w1, 'YYYY-MM-DD') as w1, w.vid, w.c, w.n_a, w.n_b, round(w.moyenne_a, 3) as moyenne_a, round(w.moyenne_b, 3) as moyenne_b,
       case when w.moyenne_a > 0 and w.moyenne_b is not null then round(w.moyenne_b / w.moyenne_a - 1, 6) end as c2
from w cross join params p),
  cv as (
    select 'C2'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
           (c2)::float8 as v, null::float8 as gv, n_a::float8 as dv1, n_b::float8 as dv2, null::float8 as jm,
           'PTS'::text as mode, false as reseau, true as sens, true as variation,
           coalesce((c2) is not null and true and coalesce(n_a >= ceil(taille / 2.0), false) and coalesce(n_b >= ceil(taille / 2.0), false), false) as ev, coalesce(n_a >= 4, false) and coalesce(n_b >= 4, false) as conf, (c2)::float8 as rk
    from raw),
  st0 as (select ch.c, round(avg(r.unique_chatters), 2)::float8 as moy
          from jours j cross join channels ch
            left join daily_coverage dc on dc.d = j.d and dc.c = ch.c
            join daily_streamer_rollup r on r.d = j.d and r.c = ch.c
          where (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0))) > 0
            and coalesce(dc.listened_s, 0) * 100 >= 80 * ((j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000)
            and not exists (select 1 from marques m where m.d = j.d)
          group by ch.c having count(*) >= 3),
  st as (select c, moy, ntile(3) over (order by moy, c) as t from st0),
  bd as (select max(moy) filter (where t = 1) as b1, max(moy) filter (where t = 2) as b2 from st),
  evr as (select x.*, case when x.mu is null then null when x.mu <= bd.b1 then 1 when x.mu <= bd.b2 then 2 else 3 end as ut
          from (select c.*, case when c.ca is null or sa.moy is null or (c.cb is not null and sb.moy is null) then null else least(sa.moy, coalesce(sb.moy, sa.moy)) end as mu
                from cv c left join st sa on sa.c = c.ca left join st sb on sb.c = c.cb where c.ev) x cross join bd),
  pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
         from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
           and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
  pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
  d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
  fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
  fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
  mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
         from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
  q as (select pps.*, rank() over (partition by serie, taille, strate, aw0, bw0 order by ra) + (count(*) over (partition by serie, taille, strate, aw0, bw0, ra) - 1) / 2.0 as qa, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb) + (count(*) over (partition by serie, taille, strate, aw0, bw0, rb) - 1) / 2.0 as qb,
               rank() over (partition by serie, taille, strate, aw0, bw0 order by ra desc) as rda, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb desc) as rdb from pps),
  op0 as (select serie, taille, strate, aw0, bw0, count(*) as n, bool_and(fa and fb) as allconf, corr(qa, qb) as rho0,
                 count(*) filter (where rda <= 10) as sza, count(*) filter (where rdb <= 10) as szb, count(*) filter (where rda <= 10 and rdb <= 10) as inter,
                 count(*) filter (where va <> 0 and vb <> 0) as nok, count(*) filter (where va <> 0 and vb <> 0 and sign(va) = sign(vb)) as same, bool_or(sens) as sens
          from q group by serie, taille, strate, aw0, bw0),
  op as (select op0.*, case when n >= (case when strate = 0 then (select ordre_n from params) else (select ordre_n_strate from params) end) then rho0 end as rho,
                case when strate = 0 and n >= (select top_n from params) and sza <= 20 and szb <= 20 then inter::float8 / greatest(sza, szb) end as top,
                case when sens and nok >= (select signe_n from params) then same::float8 / nok end as signe from op0),
  ordr as (select serie, taille, strate, count(rho) as n_fenetres, count(*) filter (where rho is not null and allconf) as n_conf,
                  percentile_cont(0.5) within group (order by rho) as rho, min(rho) as rho_min,
                  percentile_cont(0.5) within group (order by top) as top, count(top) as n_top,
                  percentile_cont(0.5) within group (order by signe) as signe, count(signe) as n_signe from op group by serie, taille, strate),
  rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
  rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
  vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
         from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
         where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
  vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
                rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
  rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
  vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
  sr as (select vs.serie, vs.ep, vs.vid,
                (select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
                (select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
                coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
                (select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
                (select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
         from vs)
select * from (
    select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
    from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
    union all
    select ('ordre')::text, (serie)::text, ('fen')::text, (taille)::int, (strate)::int, null, null, null, null, null, null, null, (n_fenetres)::bigint, (n_conf)::bigint, (rho)::float8, (rho_min)::float8, (top)::float8, (n_top)::bigint, (signe)::float8, (n_signe)::bigint, null, null, null, null, null, null, null, null, null, null
    from ordr
    union all
    select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
    from sr
    union all
    select ('dispo')::text, ('C2')::text, ('seuil')::text, null, null, null, ('journées minimum')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where true and dv1 >= 4 and dv2 >= 4))::bigint, (count(*) filter (where true and dv1 >= 2 and dv2 >= 2))::bigint, (case when coalesce(max(taille), 0) >= 6 then count(*) filter (where true and dv1 >= 6 and dv2 >= 6) end)::bigint, null, null
    from cv where serie = 'C2' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
    union all
    select ('strate')::text, null, ('fen')::text, null, (st.t)::int, null, null, (count(*))::bigint, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (min(st.moy))::float8, (max(st.moy))::float8
    from st cross join params p where p.epreuve = 'fen' group by st.t
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ C5_AGG
-- C5_AGG · Heures de live par jour retenu, par chaîne et par fenêtre (reprend C5) : VERSION AGRÉGÉE (statistiques des épreuves calculées ici)
-- Lives dont le premier relevé tombe un jour retenu (les journées marquées sont gardées en référence, comme C5) ; heures_par_jour = heures ÷ journées retenues, jours sans live compris.
-- Lecture : celle du bloc C5 (≈ 2 300 lignes de couverture, quelques centaines de lives). Calcul : ≈ 25 000 lignes intermédiaires. Sortie : ≈ 30 lignes (fen) ; ≈ 5 (seuil) ; ≈ 2 (jours).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 0 as lot, 1 as nb_lots, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx) as (values
    ('ref', 'ref', 80, true, false),
    ('couv-', 'seuil', 70, true, false),
    ('couv+', 'seuil', 90, true, false),
    ('man', 'jours', 80, false, false)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + t.taille - 1) as w1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g),
  cibles as (select x.c from (select c, row_number() over (order by c) as rn from channels) x cross join params p where (x.rn - 1) % (p.nb_lots / (case when p.nb_lots = 1 then 1 else 0 end)) = p.lot),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  jr as (select f.taille, f.w0, f.w1, o.vid, o.c, count(*) as n_jours from fen f join ok o on o.dj between f.w0 and f.w1 group by f.taille, f.w0, f.w1, o.vid, o.c),
  lv as (select f.taille, f.w0, f.w1, o.vid, o.c, count(*) as n_lives, sum(l.e - l.s) as ms,
                count(*) filter (where not l.end_known) as n_fin_inconnue, count(*) filter (where not l.start_known) as n_debut_inconnu
         from fen f join ok o on o.dj between f.w0 and f.w1
           join jours j on j.dj = o.dj
           join lives l on l.c = o.c and l.s >= j.t0 and l.s < j.t1
         group by f.taille, f.w0, f.w1, o.vid, o.c),
  raw as (select p.epreuve, jr.taille, to_char(jr.w0, 'YYYY-MM-DD') as w0, to_char(jr.w1, 'YYYY-MM-DD') as w1, jr.vid, jr.c, jr.n_jours,
       coalesce(lv.n_lives, 0) as n_lives, round(coalesce(lv.ms, 0) / 3600000.0, 4) as heures, round((coalesce(lv.ms, 0) / 3600000.0) / jr.n_jours, 6) as heures_par_jour,
       coalesce(lv.n_fin_inconnue, 0) as n_fin_inconnue, coalesce(lv.n_debut_inconnu, 0) as n_debut_inconnu
from jr left join lv using (taille, w0, w1, vid, c) cross join params p),
  cv as (
    select 'C5'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
           (heures_par_jour)::float8 as v, null::float8 as gv, n_jours::float8 as dv1, n_jours::float8 as dv2, null::float8 as jm,
           'REL'::text as mode, false as reseau, false as sens, false as variation,
           coalesce((heures_par_jour) is not null and true and coalesce(n_jours >= ceil(taille / 2.0), false), false) as ev, coalesce(n_jours >= 1, false) as conf, (heures_par_jour)::float8 as rk
    from raw),
  st0 as (select ch.c, round(avg(r.unique_chatters), 2)::float8 as moy
          from jours j cross join channels ch
            left join daily_coverage dc on dc.d = j.d and dc.c = ch.c
            join daily_streamer_rollup r on r.d = j.d and r.c = ch.c
          where (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0))) > 0
            and coalesce(dc.listened_s, 0) * 100 >= 80 * ((j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000)
            and not exists (select 1 from marques m where m.d = j.d)
          group by ch.c having count(*) >= 3),
  st as (select c, moy, ntile(3) over (order by moy, c) as t from st0),
  bd as (select max(moy) filter (where t = 1) as b1, max(moy) filter (where t = 2) as b2 from st),
  evr as (select x.*, case when x.mu is null then null when x.mu <= bd.b1 then 1 when x.mu <= bd.b2 then 2 else 3 end as ut
          from (select c.*, case when c.ca is null or sa.moy is null or (c.cb is not null and sb.moy is null) then null else least(sa.moy, coalesce(sb.moy, sa.moy)) end as mu
                from cv c left join st sa on sa.c = c.ca left join st sb on sb.c = c.cb where c.ev) x cross join bd),
  pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
         from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
           and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
  pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
  d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
  fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
  fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
  mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
         from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
  q as (select pps.*, rank() over (partition by serie, taille, strate, aw0, bw0 order by ra) + (count(*) over (partition by serie, taille, strate, aw0, bw0, ra) - 1) / 2.0 as qa, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb) + (count(*) over (partition by serie, taille, strate, aw0, bw0, rb) - 1) / 2.0 as qb,
               rank() over (partition by serie, taille, strate, aw0, bw0 order by ra desc) as rda, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb desc) as rdb from pps),
  op0 as (select serie, taille, strate, aw0, bw0, count(*) as n, bool_and(fa and fb) as allconf, corr(qa, qb) as rho0,
                 count(*) filter (where rda <= 10) as sza, count(*) filter (where rdb <= 10) as szb, count(*) filter (where rda <= 10 and rdb <= 10) as inter,
                 count(*) filter (where va <> 0 and vb <> 0) as nok, count(*) filter (where va <> 0 and vb <> 0 and sign(va) = sign(vb)) as same, bool_or(sens) as sens
          from q group by serie, taille, strate, aw0, bw0),
  op as (select op0.*, case when n >= (case when strate = 0 then (select ordre_n from params) else (select ordre_n_strate from params) end) then rho0 end as rho,
                case when strate = 0 and n >= (select top_n from params) and sza <= 20 and szb <= 20 then inter::float8 / greatest(sza, szb) end as top,
                case when sens and nok >= (select signe_n from params) then same::float8 / nok end as signe from op0),
  ordr as (select serie, taille, strate, count(rho) as n_fenetres, count(*) filter (where rho is not null and allconf) as n_conf,
                  percentile_cont(0.5) within group (order by rho) as rho, min(rho) as rho_min,
                  percentile_cont(0.5) within group (order by top) as top, count(top) as n_top,
                  percentile_cont(0.5) within group (order by signe) as signe, count(signe) as n_signe from op group by serie, taille, strate),
  rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
  rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
  vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
         from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
         where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
  vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
                rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
  rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
  vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
  sr as (select vs.serie, vs.ep, vs.vid,
                (select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
                (select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
                coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
                (select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
                (select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
         from vs)
select * from (
    select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
    from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
    union all
    select ('ordre')::text, (serie)::text, ('fen')::text, (taille)::int, (strate)::int, null, null, null, null, null, null, null, (n_fenetres)::bigint, (n_conf)::bigint, (rho)::float8, (rho_min)::float8, (top)::float8, (n_top)::bigint, (signe)::float8, (n_signe)::bigint, null, null, null, null, null, null, null, null, null, null
    from ordr
    union all
    select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
    from sr
    union all
    select ('strate')::text, null, ('fen')::text, null, (st.t)::int, null, null, (count(*))::bigint, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (min(st.moy))::float8, (max(st.moy))::float8
    from st cross join params p where p.epreuve = 'fen' group by st.t
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ I1_AGG
-- I1_AGG · Réciprocité des raids, par chaîne qui reçoit et par fenêtre (reprend I1) : VERSION AGRÉGÉE (statistiques des épreuves calculées ici)
-- Partenaires = chaînes SUIVIES qui ont raidé la chaîne ; réciproques = celles qu'elle a aussi raidées. Doublon : un raid à dbl_ms ou moins du précédent de la même paire est écarté (60 s en référence).
-- Le minimum de 5 partenaires n'est PAS appliqué ici (colonne n_partenaires, le script le fait).
-- Lecture : celle des blocs I1 et I1r (≈ 500 lignes de raid_events, ≈ 2 300 de couverture). Calcul : ≈ 5 000 lignes intermédiaires. Sortie : ≈ 30 lignes (fen, séries I1 et I1r) ; ≈ 15 (seuil) ; ≈ 4 (jours).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, '2026-12-12'::text as cp_avant), -- PARAMS
  marques(d, motif) as (values
    ('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
    ('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
  variantes(vid, groupe, couv_min, man, cpx, dbl_ms) as (values
    ('ref', 'ref', 80, true, false, 60000),
    ('couv-', 'seuil', 70, true, false, 60000),
    ('couv+', 'seuil', 90, true, false, 60000),
    ('dbl-', 'seuil', 80, true, false, 30000),
    ('dbl+', 'seuil', 80, true, false, 90000),
    ('man', 'jours', 80, false, false, 60000)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + t.taille - 1) as w1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g),
  cibles as (select c from channels),
  etat as (
    select j.dj, j.d, j.t0, j.t1, k.c,
           (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,   -- secondes suivies ce jour-là
           coalesce(dc.listened_s, 0) as ecoute_s                                           -- pas de ligne = 0 s
    from jours j cross join cibles k
    left join channels ch on ch.c = k.c
    left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
  -- chaînes-jours touchées par le chat partagé : une paire-jour à plus de 50 % en commun, base d'au moins 10, avant cp_avant (proxy d'essai S4, voir ETUDE-STATISTIQUE.md §12.2)
  cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
          where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
            and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
            and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
  etat2 as (
    select e.dj, e.d, e.c, v.vid, v.dbl_ms,
           case when e.duree_s <= 0 then 'non_suivi'                                                    -- chaîne pas encore ajoutée
                when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'                                -- couverture sous le seuil de la variante
                when exists (select 1 from marques m where m.d = e.d) then 'man'                         -- journée marquée à la main
                else 'ok' end as statut,
           (v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
    from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
  ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
  raids as (select r.ts, r.from_channel, r.to_channel, lag(r.ts) over (partition by r.from_channel, r.to_channel order by r.ts) as pts from raid_events r),  -- précédent de la même paire, gardé ou non
  rv as (select x.ts, x.from_channel, x.to_channel, o.vid, o.dj
         from raids x join jours j on x.ts >= j.t0 and x.ts < j.t1
           join ok o on o.dj = j.dj and o.c = x.to_channel                                                  -- couverture de la chaîne qui REÇOIT
         where x.pts is null or x.ts - x.pts > o.dbl_ms),
  rvw as (select f.taille, f.w0, f.w1, x.vid, x.from_channel, x.to_channel from fen f join rv x on x.dj between f.w0 and f.w1),
  ent as (select distinct w.taille, w.w0, w.w1, w.vid, w.to_channel as c, w.from_channel as x from rvw w where w.from_channel <> w.to_channel and w.from_channel in (select ch.c from channels ch)),
  n_r as (select taille, w0, w1, vid, to_channel as c, count(*) as n_raids_recus from rvw group by taille, w0, w1, vid, to_channel),
  rec as (select e.taille, e.w0, e.w1, e.vid, e.c, e.x from ent e where exists (select 1 from rvw w where w.taille = e.taille and w.w0 = e.w0 and w.vid = e.vid and w.from_channel = e.c and w.to_channel = e.x)),
  pr as (select w.taille, w.w0, w.w1, w.vid, least(w.from_channel, w.to_channel) as a, greatest(w.from_channel, w.to_channel) as b, count(distinct w.from_channel) as sens
         from rvw w where w.from_channel in (select ch.c from channels ch) and w.to_channel in (select ch.c from channels ch) and w.from_channel <> w.to_channel group by 1, 2, 3, 4, 5, 6),
  raw as (select p.epreuve, n.taille, to_char(n.w0, 'YYYY-MM-DD') as w0, to_char(n.w1, 'YYYY-MM-DD') as w1, n.vid, n.c, n.n_raids_recus,
       (select count(*) from ent e where e.taille = n.taille and e.w0 = n.w0 and e.vid = n.vid and e.c = n.c) as n_partenaires,
       (select count(*) from rec e where e.taille = n.taille and e.w0 = n.w0 and e.vid = n.vid and e.c = n.c) as n_reciproques
from n_r n cross join params p),
  raw_r as (select p.epreuve, q.taille, to_char(q.w0, 'YYYY-MM-DD') as w0, to_char(q.w1, 'YYYY-MM-DD') as w1, q.vid, count(*) as n_paires, count(*) filter (where q.sens = 2) as n_reciproques
from pr q cross join params p group by p.epreuve, q.taille, q.w0, q.w1, q.vid),
  cv as (
    select 'I1'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
           (case when n_partenaires > 0 then n_reciproques::float8 / n_partenaires end)::float8 as v, (n_partenaires)::float8 as gv, null::float8 as dv1, null::float8 as dv2, null::float8 as jm,
           'REL'::text as mode, false as reseau, false as sens, false as variation,
           coalesce((case when n_partenaires > 0 then n_reciproques::float8 / n_partenaires end) is not null and coalesce((n_partenaires)::float8 >= 5, false) and true, false) as ev, true as conf, (case when n_partenaires > 0 then n_reciproques::float8 / n_partenaires end)::float8 as rk
    from raw
    union all
    select 'I1r'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, 'reseau' as u, null as ca, null as cb,
           (case when n_paires > 0 then n_reciproques::float8 / n_paires end)::float8 as v, (n_paires)::float8 as gv, null::float8 as dv1, null::float8 as dv2, null::float8 as jm,
           'REL'::text as mode, true as reseau, false as sens, false as variation,
           coalesce((case when n_paires > 0 then n_reciproques::float8 / n_paires end) is not null and coalesce((n_paires)::float8 >= 5, false) and true, false) as ev, true as conf, (case when n_paires > 0 then n_reciproques::float8 / n_paires end)::float8 as rk
    from raw_r),
  evr as (select c.*, null::int as ut from cv c where c.ev),
  pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
         from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
           and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
  pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
  d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
  fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
  fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
  mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
         from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
  rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
  rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
  vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
         from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
         where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
  vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
                rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
  rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
  vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
  sr as (select vs.serie, vs.ep, vs.vid,
                (select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
                (select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
                coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
                (select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
                (select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
         from vs)
select * from (
    select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
    from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
    union all
    select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
    from sr
    union all
    select ('dispo')::text, ('I1')::text, ('seuil')::text, null, null, null, ('partenaires')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where gv >= 5 and true))::bigint, (count(*) filter (where gv >= 3 and true))::bigint, (count(*) filter (where gv >= 8 and true))::bigint, null, null
    from cv where serie = 'I1' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
    union all
    select ('dispo')::text, ('I1r')::text, ('seuil')::text, null, null, null, ('paires reliées')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where gv >= 5 and true))::bigint, (count(*) filter (where gv >= 3 and true))::bigint, (count(*) filter (where gv >= 8 and true))::bigint, null, null
    from cv where serie = 'I1r' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ I2_AGG
-- I2_AGG · Bilan des raids reçus à 30 minutes : médiane de tenue30 sur les raids isolés, par chaîne et par fenêtre (reprend I2) : VERSION AGRÉGÉE (statistiques des épreuves calculées ici)
-- Aucune règle de journée (l'état « complet » du bilan contient la couverture) : seules les variantes de doublon existent. Isolé = complet sans autre raid ; exploitable = isolé avec avant > 0 et v30 connu.
-- Le minimum de 5 raids exploitables n'est PAS appliqué ici (colonne n_exploitables).
-- Lecture : celle du bloc I2 (≈ 300 lignes de raid_bilan). Calcul : < 5 000 lignes intermédiaires. Sortie : ≈ 10 lignes (fen) ; ≈ 5 (seuil).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 'fen'::text as epreuve, 7 as taille, 2 as pas, 0 as taille_fen, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, '2026-12-12'::text as cp_avant), -- PARAMS
  variantes(vid, groupe, dbl_ms) as (values
    ('ref', 'ref', 60000),
    ('dbl-', 'seuil', 30000),
    ('dbl+', 'seuil', 90000)),
  vv as (select v.* from variantes v cross join params p where v.groupe in ('ref', p.epreuve)),
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  jours as (
    select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
           (extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
           (extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
    from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
  fen as (
    select t.taille, g::date as w0, (g::date + t.taille - 1) as w1
    from params p cross join fin
      cross join lateral unnest(case when p.epreuve = 'fen' then (case when p.taille_fen > 0 then array[p.taille_fen] else array[5, 7, 10] end) else array[p.taille] end) as t(taille)
      cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g),
  rb as (select b.*, lag(b.ts) over (partition by b.from_channel, b.to_channel order by b.ts) as pts from raid_bilan b),
  rw as (select f.taille, f.w0, f.w1, v.vid, rb.to_channel as c, rb.etat, rb.lisible, rb.autres_raids, rb.avant, rb.v30
         from fen f join jours j on j.dj between f.w0 and f.w1 join rb on rb.ts >= j.t0 and rb.ts < j.t1 cross join vv v
         where rb.pts is null or rb.ts - rb.pts > v.dbl_ms),
  raw as (select p.epreuve, w.taille, to_char(w.w0, 'YYYY-MM-DD') as w0, to_char(w.w1, 'YYYY-MM-DD') as w1, w.vid, w.c, count(*) as n_bilans,
       count(*) filter (where w.etat = 'complet') as n_complets, count(*) filter (where w.etat = 'complet' and w.lisible) as n_lisibles,
       count(*) filter (where w.etat = 'complet' and w.autres_raids = 0) as n_isoles,
       count(*) filter (where w.etat = 'complet' and w.autres_raids = 0 and w.avant > 0 and w.v30 is not null) as n_exploitables,
       round(((percentile_cont(0.5) within group (order by (w.v30::numeric / w.avant::numeric - 1)::float8)
          filter (where w.etat = 'complet' and w.autres_raids = 0 and w.avant > 0 and w.v30 is not null)))::numeric, 6) as tenue30_mediane
from rw w cross join params p group by p.epreuve, w.taille, w.w0, w.w1, w.vid, w.c),
  cv as (
    select 'I2'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
           (tenue30_mediane)::float8 as v, (n_exploitables)::float8 as gv, null::float8 as dv1, null::float8 as dv2, null::float8 as jm,
           'PTS'::text as mode, false as reseau, false as sens, false as variation,
           coalesce((tenue30_mediane) is not null and coalesce((n_exploitables)::float8 >= 5, false) and true, false) as ev, true as conf, (tenue30_mediane)::float8 as rk
    from raw),
  evr as (select c.*, null::int as ut from cv c where c.ev),
  pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
         from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
           and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
  pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
  d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
  fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
  fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
  mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
         from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
  rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
  rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
  vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
         from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
         where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
  vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
                rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
  rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
  vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
  sr as (select vs.serie, vs.ep, vs.vid,
                (select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
                (select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
                coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
                (select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
                (select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
         from vs)
select * from (
    select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
    from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
    union all
    select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
    from sr
    union all
    select ('dispo')::text, ('I2')::text, ('seuil')::text, null, null, null, ('raids exploitables')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where gv >= 5 and true))::bigint, (count(*) filter (where gv >= 3 and true))::bigint, (count(*) filter (where gv >= 8 and true))::bigint, null, null
    from cv where serie = 'I2' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ I2d_AGG
-- I2d_AGG · Bilan des raids : E-retrait agrégé (plus grand déplacement de la médiane quand on retire un raid, médiane sur les chaînes à au moins 5 raids isolés)
-- Lecture : celle de I2d (≈ 300 lignes de raid_bilan). Calcul : < 5 000 lignes intermédiaires. Sortie : 1 ligne. Épreuve fixée à « ref ».
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1), -- PARAMS
  fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
  bornes as (select (extract(epoch from (fin.d0::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
                    (extract(epoch from ((fin.d1 + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1 from fin),
  rb as (select b.*, lag(b.ts) over (partition by b.from_channel, b.to_channel order by b.ts) as pts from raid_bilan b),
  d as (select x.*, row_number() over (partition by x.c order by x.ts, x.tenue30) as rn from (select rb.to_channel as c, rb.ts, to_char(to_timestamp(rb.ts / 1000.0) at time zone 'Europe/Paris', 'YYYY-MM-DD') as d,
       round((rb.v30::numeric / rb.avant::numeric - 1), 6) as tenue30, rb.lisible, (rb.pts is null or rb.ts - rb.pts > 60000) as ok60
from rb cross join bornes b
where rb.ts >= b.t0 and rb.ts < b.t1 and rb.etat = 'complet' and rb.autres_raids = 0 and rb.avant > 0 and rb.v30 is not null) x),
  dn as (select c, count(*) as n from d where ok60 group by c having count(*) >= 5),
  jk as (select a.c, a.rn as rn_out, percentile_cont(0.5) within group (order by b.tenue30) as m_sans
         from d a join d b on b.c = a.c and b.ok60 and b.rn <> a.rn where a.ok60 and a.c in (select c from dn) group by a.c, a.rn),
  m0 as (select c, percentile_cont(0.5) within group (order by tenue30) as m from d where ok60 and c in (select c from dn) group by c),
  dep as (select jk.c, max(abs(jk.m_sans - m0.m)) as dep from jk join m0 on m0.c = jk.c group by jk.c)
select 'retrait'::text as mesure, count(*) as n_chaines, percentile_cont(0.5) within group (order by dep)::float8 as deplacement from dep;

-- @@ I2_TOUT
-- I2_TOUT : fen + seuil + jours en une exécution (= I2_AGG concaténés). Paramètres par défaut du §12 (pas = 2, pas_sj = 3).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 2 as pas, 3 as pas_sj, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, '2026-12-12'::text as cp_avant), -- PARAMS
variantes(vid, groupe, dbl_ms) as (values
('ref', 'ref', 60000),
('dbl-', 'seuil', 30000),
('dbl+', 'seuil', 90000)),
vv as (select * from variantes where groupe in ('ref', 'seuil', 'jours')),
fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
jours as (
select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
(extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
(extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
fen as (select taille, w0, w1, bool_or(sj) as in_sj from (select t.taille, g::date as w0, (g::date + t.taille - 1) as w1, false as sj from fin cross join params p cross join unnest(array[5, 7, 10]) as t(taille) cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g union all select t.taille, g::date as w0, (g::date + t.taille - 1) as w1, true as sj from fin cross join params p cross join (values (7)) as t(taille) cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas_sj)) g) z group by taille, w0, w1),
rb as (select b.*, lag(b.ts) over (partition by b.from_channel, b.to_channel order by b.ts) as pts from raid_bilan b),
rw as (select f.taille, f.w0, f.w1, v.vid, rb.to_channel as c, rb.etat, rb.lisible, rb.autres_raids, rb.avant, rb.v30
from fen f join jours j on j.dj between f.w0 and f.w1 join rb on rb.ts >= j.t0 and rb.ts < j.t1 cross join vv v
where (rb.pts is null or rb.ts - rb.pts > v.dbl_ms) and (v.groupe = 'ref' or f.in_sj)),
raw0 as (select w.taille, to_char(w.w0, 'YYYY-MM-DD') as w0, to_char(w.w1, 'YYYY-MM-DD') as w1, w.vid, w.c, count(*) as n_bilans,
count(*) filter (where w.etat = 'complet') as n_complets, count(*) filter (where w.etat = 'complet' and w.lisible) as n_lisibles,
count(*) filter (where w.etat = 'complet' and w.autres_raids = 0) as n_isoles,
count(*) filter (where w.etat = 'complet' and w.autres_raids = 0 and w.avant > 0 and w.v30 is not null) as n_exploitables,
round(((percentile_cont(0.5) within group (order by (w.v30::numeric / w.avant::numeric - 1)::float8)
filter (where w.etat = 'complet' and w.autres_raids = 0 and w.avant > 0 and w.v30 is not null)))::numeric, 6) as tenue30_mediane
from rw w cross join params p group by w.taille, w.w0, w.w1, w.vid, w.c),
raw as (select e.ep as epreuve, r.* from raw0 r join variantes v on v.vid = r.vid cross join params p
join (values ('fen'), ('seuil'), ('jours')) e(ep) on (v.groupe <> 'ref' and e.ep = v.groupe)
or (v.groupe = 'ref' and ((e.ep = 'fen' and r.taille in (5, 7, 10) and (r.w0::date - p.d0::date) % p.pas = 0) or (e.ep <> 'fen' and r.taille = 7 and (r.w0::date - p.d0::date) % p.pas_sj = 0)))),
cv as (
select 'I2'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
(tenue30_mediane)::float8 as v, (n_exploitables)::float8 as gv, null::float8 as dv1, null::float8 as dv2, null::float8 as jm,
'PTS'::text as mode, false as reseau, false as sens, false as variation,
coalesce((tenue30_mediane) is not null and coalesce((n_exploitables)::float8 >= 5, false) and true, false) as ev, true as conf, (tenue30_mediane)::float8 as rk
from raw),
evr as (select c.*, null::int as ut from cv c where c.ev),
pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
sr as (select vs.serie, vs.ep, vs.vid,
(select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
(select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
(select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
(select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
from vs)
select * from (
select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
union all
select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
from sr
union all
select ('dispo')::text, ('I2')::text, ('seuil')::text, null, null, null, ('raids exploitables')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where gv >= 5 and true))::bigint, (count(*) filter (where gv >= 3 and true))::bigint, (count(*) filter (where gv >= 8 and true))::bigint, null, null
from cv where serie = 'I2' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ I1_TOUT
-- I1_TOUT : fen + seuil + jours en une exécution (= I1_AGG concaténés). Paramètres par défaut du §12 (pas = 2, pas_sj = 3).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 2 as pas, 3 as pas_sj, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, '2026-12-12'::text as cp_avant), -- PARAMS
marques(d, motif) as (values
('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
variantes(vid, groupe, couv_min, man, cpx, dbl_ms) as (values
('ref', 'ref', 80, true, false, 60000),
('couv-', 'seuil', 70, true, false, 60000),
('couv+', 'seuil', 90, true, false, 60000),
('dbl-', 'seuil', 80, true, false, 30000),
('dbl+', 'seuil', 80, true, false, 90000),
('man', 'jours', 80, false, false, 60000)),
vv as (select * from variantes where groupe in ('ref', 'seuil', 'jours')),
fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
jours as (
select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
(extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
(extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
fen as (select taille, w0, w1, bool_or(sj) as in_sj from (select t.taille, g::date as w0, (g::date + t.taille - 1) as w1, false as sj from fin cross join params p cross join unnest(array[5, 7, 10]) as t(taille) cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g union all select t.taille, g::date as w0, (g::date + t.taille - 1) as w1, true as sj from fin cross join params p cross join (values (7)) as t(taille) cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas_sj)) g) z group by taille, w0, w1),
cibles as (select c from channels),
etat as (
select j.dj, j.d, j.t0, j.t1, k.c,
(j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,
coalesce(dc.listened_s, 0) as ecoute_s
from jours j cross join cibles k
left join channels ch on ch.c = k.c
left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
etat2 as (
select e.dj, e.d, e.c, v.vid, v.groupe, v.dbl_ms,
case when e.duree_s <= 0 then 'non_suivi'
when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'
when exists (select 1 from marques m where m.d = e.d) then 'man'
else 'ok' end as statut,
(v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
raids as (select r.ts, r.from_channel, r.to_channel, lag(r.ts) over (partition by r.from_channel, r.to_channel order by r.ts) as pts from raid_events r),
rv as (select x.ts, x.from_channel, x.to_channel, o.vid, o.groupe, o.dj
from raids x join jours j on x.ts >= j.t0 and x.ts < j.t1
join ok o on o.dj = j.dj and o.c = x.to_channel
where x.pts is null or x.ts - x.pts > o.dbl_ms),
rvw as (select f.taille, f.w0, f.w1, x.vid, x.from_channel, x.to_channel from fen f join rv x on x.dj between f.w0 and f.w1 and (x.groupe = 'ref' or f.in_sj)),
ent as (select distinct w.taille, w.w0, w.w1, w.vid, w.to_channel as c, w.from_channel as x from rvw w where w.from_channel <> w.to_channel and w.from_channel in (select ch.c from channels ch)),
n_r as (select taille, w0, w1, vid, to_channel as c, count(*) as n_raids_recus from rvw group by taille, w0, w1, vid, to_channel),
rec as (select e.taille, e.w0, e.w1, e.vid, e.c, e.x from ent e where exists (select 1 from rvw w where w.taille = e.taille and w.w0 = e.w0 and w.vid = e.vid and w.from_channel = e.c and w.to_channel = e.x)),
pr as (select w.taille, w.w0, w.w1, w.vid, least(w.from_channel, w.to_channel) as a, greatest(w.from_channel, w.to_channel) as b, count(distinct w.from_channel) as sens
from rvw w where w.from_channel in (select ch.c from channels ch) and w.to_channel in (select ch.c from channels ch) and w.from_channel <> w.to_channel group by 1, 2, 3, 4, 5, 6),
raw0 as (select n.taille, to_char(n.w0, 'YYYY-MM-DD') as w0, to_char(n.w1, 'YYYY-MM-DD') as w1, n.vid, n.c, n.n_raids_recus,
(select count(*) from ent e where e.taille = n.taille and e.w0 = n.w0 and e.vid = n.vid and e.c = n.c) as n_partenaires,
(select count(*) from rec e where e.taille = n.taille and e.w0 = n.w0 and e.vid = n.vid and e.c = n.c) as n_reciproques
from n_r n cross join params p),
raw as (select e.ep as epreuve, r.* from raw0 r join variantes v on v.vid = r.vid cross join params p
join (values ('fen'), ('seuil'), ('jours')) e(ep) on (v.groupe <> 'ref' and e.ep = v.groupe)
or (v.groupe = 'ref' and ((e.ep = 'fen' and r.taille in (5, 7, 10) and (r.w0::date - p.d0::date) % p.pas = 0) or (e.ep <> 'fen' and r.taille = 7 and (r.w0::date - p.d0::date) % p.pas_sj = 0)))),
raw_r0 as (select q.taille, to_char(q.w0, 'YYYY-MM-DD') as w0, to_char(q.w1, 'YYYY-MM-DD') as w1, q.vid, count(*) as n_paires, count(*) filter (where q.sens = 2) as n_reciproques
from pr q cross join params p group by q.taille, q.w0, q.w1, q.vid),
raw_r as (select e.ep as epreuve, r.* from raw_r0 r join variantes v on v.vid = r.vid cross join params p
join (values ('fen'), ('seuil'), ('jours')) e(ep) on (v.groupe <> 'ref' and e.ep = v.groupe)
or (v.groupe = 'ref' and ((e.ep = 'fen' and r.taille in (5, 7, 10) and (r.w0::date - p.d0::date) % p.pas = 0) or (e.ep <> 'fen' and r.taille = 7 and (r.w0::date - p.d0::date) % p.pas_sj = 0)))),
cv as (
select 'I1'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
(case when n_partenaires > 0 then n_reciproques::float8 / n_partenaires end)::float8 as v, (n_partenaires)::float8 as gv, null::float8 as dv1, null::float8 as dv2, null::float8 as jm,
'REL'::text as mode, false as reseau, false as sens, false as variation,
coalesce((case when n_partenaires > 0 then n_reciproques::float8 / n_partenaires end) is not null and coalesce((n_partenaires)::float8 >= 5, false) and true, false) as ev, true as conf, (case when n_partenaires > 0 then n_reciproques::float8 / n_partenaires end)::float8 as rk
from raw
union all
select 'I1r'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, 'reseau' as u, null as ca, null as cb,
(case when n_paires > 0 then n_reciproques::float8 / n_paires end)::float8 as v, (n_paires)::float8 as gv, null::float8 as dv1, null::float8 as dv2, null::float8 as jm,
'REL'::text as mode, true as reseau, false as sens, false as variation,
coalesce((case when n_paires > 0 then n_reciproques::float8 / n_paires end) is not null and coalesce((n_paires)::float8 >= 5, false) and true, false) as ev, true as conf, (case when n_paires > 0 then n_reciproques::float8 / n_paires end)::float8 as rk
from raw_r),
evr as (select c.*, null::int as ut from cv c where c.ev),
pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
sr as (select vs.serie, vs.ep, vs.vid,
(select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
(select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
(select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
(select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
from vs)
select * from (
select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
union all
select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
from sr
union all
select ('dispo')::text, ('I1')::text, ('seuil')::text, null, null, null, ('partenaires')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where gv >= 5 and true))::bigint, (count(*) filter (where gv >= 3 and true))::bigint, (count(*) filter (where gv >= 8 and true))::bigint, null, null
from cv where serie = 'I1' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
union all
select ('dispo')::text, ('I1r')::text, ('seuil')::text, null, null, null, ('paires reliées')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where gv >= 5 and true))::bigint, (count(*) filter (where gv >= 3 and true))::bigint, (count(*) filter (where gv >= 8 and true))::bigint, null, null
from cv where serie = 'I1r' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ C5_TOUT
-- C5_TOUT : fen + seuil + jours en une exécution (= C5_AGG concaténés). Paramètres par défaut du §12 (pas = 2, pas_sj = 3).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 2 as pas, 3 as pas_sj, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, '2026-12-12'::text as cp_avant), -- PARAMS
marques(d, motif) as (values
('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
variantes(vid, groupe, couv_min, man, cpx) as (values
('ref', 'ref', 80, true, false),
('couv-', 'seuil', 70, true, false),
('couv+', 'seuil', 90, true, false),
('man', 'jours', 80, false, false)),
vv as (select * from variantes where groupe in ('ref', 'seuil', 'jours')),
fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
jours as (
select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
(extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
(extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
fen as (select taille, w0, w1, bool_or(sj) as in_sj from (select t.taille, g::date as w0, (g::date + t.taille - 1) as w1, false as sj from fin cross join params p cross join unnest(array[5, 7, 10]) as t(taille) cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g union all select t.taille, g::date as w0, (g::date + t.taille - 1) as w1, true as sj from fin cross join params p cross join (values (7)) as t(taille) cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas_sj)) g) z group by taille, w0, w1),
cibles as (select c from channels),
etat as (
select j.dj, j.d, j.t0, j.t1, k.c,
(j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,
coalesce(dc.listened_s, 0) as ecoute_s
from jours j cross join cibles k
left join channels ch on ch.c = k.c
left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
etat2 as (
select e.dj, e.d, e.c, v.vid, v.groupe,
case when e.duree_s <= 0 then 'non_suivi'
when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'
when exists (select 1 from marques m where m.d = e.d) then 'man'
else 'ok' end as statut,
(v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
jr as (select f.taille, f.w0, f.w1, o.vid, o.c, count(*) as n_jours from fen f join ok o on o.dj between f.w0 and f.w1 and (o.groupe = 'ref' or f.in_sj) group by f.taille, f.w0, f.w1, o.vid, o.c),
lv as (select f.taille, f.w0, f.w1, o.vid, o.c, count(*) as n_lives, sum(l.e - l.s) as ms,
count(*) filter (where not l.end_known) as n_fin_inconnue, count(*) filter (where not l.start_known) as n_debut_inconnu
from fen f join ok o on o.dj between f.w0 and f.w1 and (o.groupe = 'ref' or f.in_sj)
join jours j on j.dj = o.dj
join lives l on l.c = o.c and l.s >= j.t0 and l.s < j.t1
group by f.taille, f.w0, f.w1, o.vid, o.c),
raw0 as (select jr.taille, to_char(jr.w0, 'YYYY-MM-DD') as w0, to_char(jr.w1, 'YYYY-MM-DD') as w1, jr.vid, jr.c, jr.n_jours,
coalesce(lv.n_lives, 0) as n_lives, round(coalesce(lv.ms, 0) / 3600000.0, 4) as heures, round((coalesce(lv.ms, 0) / 3600000.0) / jr.n_jours, 6) as heures_par_jour,
coalesce(lv.n_fin_inconnue, 0) as n_fin_inconnue, coalesce(lv.n_debut_inconnu, 0) as n_debut_inconnu
from jr left join lv using (taille, w0, w1, vid, c) cross join params p),
raw as (select e.ep as epreuve, r.* from raw0 r join variantes v on v.vid = r.vid cross join params p
join (values ('fen'), ('seuil'), ('jours')) e(ep) on (v.groupe <> 'ref' and e.ep = v.groupe)
or (v.groupe = 'ref' and ((e.ep = 'fen' and r.taille in (5, 7, 10) and (r.w0::date - p.d0::date) % p.pas = 0) or (e.ep <> 'fen' and r.taille = 7 and (r.w0::date - p.d0::date) % p.pas_sj = 0)))),
cv as (
select 'C5'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
(heures_par_jour)::float8 as v, null::float8 as gv, n_jours::float8 as dv1, n_jours::float8 as dv2, null::float8 as jm,
'REL'::text as mode, false as reseau, false as sens, false as variation,
coalesce((heures_par_jour) is not null and true and coalesce(n_jours >= ceil(taille / 2.0), false), false) as ev, coalesce(n_jours >= 1, false) as conf, (heures_par_jour)::float8 as rk
from raw),
st0 as (select ch.c, round(avg(r.unique_chatters), 2)::float8 as moy
from jours j cross join channels ch
left join daily_coverage dc on dc.d = j.d and dc.c = ch.c
join daily_streamer_rollup r on r.d = j.d and r.c = ch.c
where (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0))) > 0
and coalesce(dc.listened_s, 0) * 100 >= 80 * ((j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000)
and not exists (select 1 from marques m where m.d = j.d)
group by ch.c having count(*) >= 3),
st as (select c, moy, ntile(3) over (order by moy, c) as t from st0),
bd as (select max(moy) filter (where t = 1) as b1, max(moy) filter (where t = 2) as b2 from st),
evr as (select x.*, case when x.mu is null then null when x.mu <= bd.b1 then 1 when x.mu <= bd.b2 then 2 else 3 end as ut
from (select c.*, case when c.ca is null or sa.moy is null or (c.cb is not null and sb.moy is null) then null else least(sa.moy, coalesce(sb.moy, sa.moy)) end as mu
from cv c left join st sa on sa.c = c.ca left join st sb on sb.c = c.cb where c.ev) x cross join bd),
pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
q as (select pps.*, rank() over (partition by serie, taille, strate, aw0, bw0 order by ra) + (count(*) over (partition by serie, taille, strate, aw0, bw0, ra) - 1) / 2.0 as qa, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb) + (count(*) over (partition by serie, taille, strate, aw0, bw0, rb) - 1) / 2.0 as qb,
rank() over (partition by serie, taille, strate, aw0, bw0 order by ra desc) as rda, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb desc) as rdb from pps),
op0 as (select serie, taille, strate, aw0, bw0, count(*) as n, bool_and(fa and fb) as allconf, corr(qa, qb) as rho0,
count(*) filter (where rda <= 10) as sza, count(*) filter (where rdb <= 10) as szb, count(*) filter (where rda <= 10 and rdb <= 10) as inter,
count(*) filter (where va <> 0 and vb <> 0) as nok, count(*) filter (where va <> 0 and vb <> 0 and sign(va) = sign(vb)) as same, bool_or(sens) as sens
from q group by serie, taille, strate, aw0, bw0),
op as (select op0.*, case when n >= (case when strate = 0 then (select ordre_n from params) else (select ordre_n_strate from params) end) then rho0 end as rho,
case when strate = 0 and n >= (select top_n from params) and sza <= 20 and szb <= 20 then inter::float8 / greatest(sza, szb) end as top,
case when sens and nok >= (select signe_n from params) then same::float8 / nok end as signe from op0),
ordr as (select serie, taille, strate, count(rho) as n_fenetres, count(*) filter (where rho is not null and allconf) as n_conf,
percentile_cont(0.5) within group (order by rho) as rho, min(rho) as rho_min,
percentile_cont(0.5) within group (order by top) as top, count(top) as n_top,
percentile_cont(0.5) within group (order by signe) as signe, count(signe) as n_signe from op group by serie, taille, strate),
rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
sr as (select vs.serie, vs.ep, vs.vid,
(select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
(select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
(select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
(select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
from vs)
select * from (
select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
union all
select ('ordre')::text, (serie)::text, ('fen')::text, (taille)::int, (strate)::int, null, null, null, null, null, null, null, (n_fenetres)::bigint, (n_conf)::bigint, (rho)::float8, (rho_min)::float8, (top)::float8, (n_top)::bigint, (signe)::float8, (n_signe)::bigint, null, null, null, null, null, null, null, null, null, null
from ordr
union all
select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
from sr
union all
select ('strate')::text, null, ('fen')::text, null, (st.t)::int, null, null, (count(*))::bigint, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (min(st.moy))::float8, (max(st.moy))::float8
from st group by st.t
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ P1_TOUT
-- P1_TOUT : fen + seuil + jours en une exécution (= P1_AGG concaténés). Paramètres par défaut du §12 (pas = 2, pas_sj = 3).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 2 as pas, 3 as pas_sj, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, '2026-12-12'::text as cp_avant), -- PARAMS
marques(d, motif) as (values
('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
variantes(vid, groupe, couv_min, man, cpx) as (values
('ref', 'ref', 80, false, false),
('couv-', 'seuil', 70, false, false),
('couv+', 'seuil', 90, false, false),
('man', 'jours', 80, true, false),
('cpx', 'jours', 80, false, true)),
vv as (select * from variantes where groupe in ('ref', 'seuil', 'jours')),
fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
jours as (
select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
(extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
(extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
fen as (select taille, w0, w1, bool_or(sj) as in_sj from (select t.taille, g::date as w0, (g::date + t.taille - 1) as w1, false as sj from fin cross join params p cross join unnest(array[5, 7, 10]) as t(taille) cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g union all select t.taille, g::date as w0, (g::date + t.taille - 1) as w1, true as sj from fin cross join params p cross join (values (7)) as t(taille) cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas_sj)) g) z group by taille, w0, w1),
cibles as (select c from channels),
etat as (
select j.dj, j.d, j.t0, j.t1, k.c,
(j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,
coalesce(dc.listened_s, 0) as ecoute_s
from jours j cross join cibles k
left join channels ch on ch.c = k.c
left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
etat2 as (
select e.dj, e.d, e.c, v.vid, v.groupe,
case when e.duree_s <= 0 then 'non_suivi'
when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'
when exists (select 1 from marques m where m.d = e.d) then 'man'
else 'ok' end as statut,
(v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
ret as materialized (select f.taille, f.w0, f.w1, o.vid, o.c, r.live_snaps, r.live_vsum, r.live_min, r.live_writers
from fen f join ok o on o.dj between f.w0 and f.w1 and (o.groupe = 'ref' or f.in_sj)
join daily_streamer_rollup r on r.d = o.d and r.c = o.c
where r.live_snaps is not null),
raw0 as (select r.taille, to_char(r.w0, 'YYYY-MM-DD') as w0, to_char(r.w1, 'YYYY-MM-DD') as w1, r.vid, r.c, count(*) as n_jours, sum(r.live_min) as minutes_live,
round(sum(r.live_vsum)::numeric / nullif(sum(r.live_snaps), 0), 3) as viewers_moyens,
case when sum(r.live_vsum) > 0 and sum(r.live_min) > 0
then round((sum(r.live_writers)::numeric / sum(r.live_min)) / (sum(r.live_vsum)::numeric / sum(r.live_snaps)), 6) end as p1
from ret r cross join params p
group by r.taille, r.w0, r.w1, r.vid, r.c),
raw as (select e.ep as epreuve, r.* from raw0 r join variantes v on v.vid = r.vid cross join params p
join (values ('fen'), ('seuil'), ('jours')) e(ep) on (v.groupe <> 'ref' and e.ep = v.groupe)
or (v.groupe = 'ref' and ((e.ep = 'fen' and r.taille in (5, 7, 10) and (r.w0::date - p.d0::date) % p.pas = 0) or (e.ep <> 'fen' and r.taille = 7 and (r.w0::date - p.d0::date) % p.pas_sj = 0)))),
cv as (
select 'P1'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
(p1)::float8 as v, (minutes_live)::float8 as gv, n_jours::float8 as dv1, n_jours::float8 as dv2, null::float8 as jm,
'REL'::text as mode, false as reseau, false as sens, false as variation,
coalesce((p1) is not null and coalesce((minutes_live)::float8 >= 10, false) and coalesce(n_jours >= ceil(taille / 2.0), false), false) as ev, coalesce(n_jours >= 1, false) as conf, (p1)::float8 as rk
from raw),
st0 as (select ch.c, round(avg(r.unique_chatters), 2)::float8 as moy
from jours j cross join channels ch
left join daily_coverage dc on dc.d = j.d and dc.c = ch.c
join daily_streamer_rollup r on r.d = j.d and r.c = ch.c
where (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0))) > 0
and coalesce(dc.listened_s, 0) * 100 >= 80 * ((j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000)
and not exists (select 1 from marques m where m.d = j.d)
group by ch.c having count(*) >= 3),
st as (select c, moy, ntile(3) over (order by moy, c) as t from st0),
bd as (select max(moy) filter (where t = 1) as b1, max(moy) filter (where t = 2) as b2 from st),
evr as (select x.*, case when x.mu is null then null when x.mu <= bd.b1 then 1 when x.mu <= bd.b2 then 2 else 3 end as ut
from (select c.*, case when c.ca is null or sa.moy is null or (c.cb is not null and sb.moy is null) then null else least(sa.moy, coalesce(sb.moy, sa.moy)) end as mu
from cv c left join st sa on sa.c = c.ca left join st sb on sb.c = c.cb where c.ev) x cross join bd),
pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
q as (select pps.*, rank() over (partition by serie, taille, strate, aw0, bw0 order by ra) + (count(*) over (partition by serie, taille, strate, aw0, bw0, ra) - 1) / 2.0 as qa, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb) + (count(*) over (partition by serie, taille, strate, aw0, bw0, rb) - 1) / 2.0 as qb,
rank() over (partition by serie, taille, strate, aw0, bw0 order by ra desc) as rda, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb desc) as rdb from pps),
op0 as (select serie, taille, strate, aw0, bw0, count(*) as n, bool_and(fa and fb) as allconf, corr(qa, qb) as rho0,
count(*) filter (where rda <= 10) as sza, count(*) filter (where rdb <= 10) as szb, count(*) filter (where rda <= 10 and rdb <= 10) as inter,
count(*) filter (where va <> 0 and vb <> 0) as nok, count(*) filter (where va <> 0 and vb <> 0 and sign(va) = sign(vb)) as same, bool_or(sens) as sens
from q group by serie, taille, strate, aw0, bw0),
op as (select op0.*, case when n >= (case when strate = 0 then (select ordre_n from params) else (select ordre_n_strate from params) end) then rho0 end as rho,
case when strate = 0 and n >= (select top_n from params) and sza <= 20 and szb <= 20 then inter::float8 / greatest(sza, szb) end as top,
case when sens and nok >= (select signe_n from params) then same::float8 / nok end as signe from op0),
ordr as (select serie, taille, strate, count(rho) as n_fenetres, count(*) filter (where rho is not null and allconf) as n_conf,
percentile_cont(0.5) within group (order by rho) as rho, min(rho) as rho_min,
percentile_cont(0.5) within group (order by top) as top, count(top) as n_top,
percentile_cont(0.5) within group (order by signe) as signe, count(signe) as n_signe from op group by serie, taille, strate),
rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
sr as (select vs.serie, vs.ep, vs.vid,
(select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
(select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
(select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
(select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
from vs)
select * from (
select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
union all
select ('ordre')::text, (serie)::text, ('fen')::text, (taille)::int, (strate)::int, null, null, null, null, null, null, null, (n_fenetres)::bigint, (n_conf)::bigint, (rho)::float8, (rho_min)::float8, (top)::float8, (n_top)::bigint, (signe)::float8, (n_signe)::bigint, null, null, null, null, null, null, null, null, null, null
from ordr
union all
select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
from sr
union all
select ('dispo')::text, ('P1')::text, ('seuil')::text, null, null, null, ('minutes de live')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where gv >= 10 and dv1 >= 1))::bigint, (count(*) filter (where gv >= 5 and dv1 >= 1))::bigint, (count(*) filter (where gv >= 15 and dv1 >= 1))::bigint, null, null
from cv where serie = 'P1' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
union all
select ('strate')::text, null, ('fen')::text, null, (st.t)::int, null, null, (count(*))::bigint, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (min(st.moy))::float8, (max(st.moy))::float8
from st group by st.t
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ P2_TOUT
-- P2_TOUT : fen + seuil + jours en une exécution (= P2_AGG concaténés). Paramètres par défaut du §12 (pas = 2, pas_sj = 3).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 2 as pas, 3 as pas_sj, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, '2026-12-12'::text as cp_avant), -- PARAMS
marques(d, motif) as (values
('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
variantes(vid, groupe, couv_min, man, cpx, act_min) as (values
('ref', 'ref', 80, false, false, 10),
('couv-', 'seuil', 70, false, false, 10),
('couv+', 'seuil', 90, false, false, 10),
('man', 'jours', 80, true, false, 10),
('cpx', 'jours', 80, false, true, 10),
('act-', 'seuil', 80, false, false, 5),
('act+', 'seuil', 80, false, false, 15)),
vv as (select * from variantes where groupe in ('ref', 'seuil', 'jours')),
fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
jours as (
select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
(extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
(extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
fen as (select taille, w0, w1, bool_or(sj) as in_sj from (select t.taille, g::date as w0, (g::date + t.taille - 1) as w1, false as sj from fin cross join params p cross join unnest(array[5, 7, 10]) as t(taille) cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g union all select t.taille, g::date as w0, (g::date + t.taille - 1) as w1, true as sj from fin cross join params p cross join (values (7)) as t(taille) cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas_sj)) g) z group by taille, w0, w1),
cibles as (select c from channels),
etat as (
select j.dj, j.d, j.t0, j.t1, k.c,
(j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,
coalesce(dc.listened_s, 0) as ecoute_s
from jours j cross join cibles k
left join channels ch on ch.c = k.c
left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
etat2 as (
select e.dj, e.d, e.c, v.vid, v.groupe, v.act_min,
case when e.duree_s <= 0 then 'non_suivi'
when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'
when exists (select 1 from marques m where m.d = e.d) then 'man'
else 'ok' end as statut,
(v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
ret as (select f.taille, f.w0, f.w1, o.vid, o.c, r.unique_chatters as uc, r.total_messages as tm
from fen f join ok o on o.dj between f.w0 and f.w1 and (o.groupe = 'ref' or f.in_sj)
join daily_streamer_rollup r on r.d = o.d and r.c = o.c and r.unique_chatters >= o.act_min),
raw0 as (select r.taille, to_char(r.w0, 'YYYY-MM-DD') as w0, to_char(r.w1, 'YYYY-MM-DD') as w1, r.vid, r.c, count(*) as n_jours, sum(r.tm) as messages, sum(r.uc) as personnes_jours, round(sum(r.tm)::numeric / nullif(sum(r.uc), 0), 6) as p2
from ret r cross join params p
group by r.taille, r.w0, r.w1, r.vid, r.c),
raw as (select e.ep as epreuve, r.* from raw0 r join variantes v on v.vid = r.vid cross join params p
join (values ('fen'), ('seuil'), ('jours')) e(ep) on (v.groupe <> 'ref' and e.ep = v.groupe)
or (v.groupe = 'ref' and ((e.ep = 'fen' and r.taille in (5, 7, 10) and (r.w0::date - p.d0::date) % p.pas = 0) or (e.ep <> 'fen' and r.taille = 7 and (r.w0::date - p.d0::date) % p.pas_sj = 0)))),
cv as (
select 'P2'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
(p2)::float8 as v, null::float8 as gv, n_jours::float8 as dv1, n_jours::float8 as dv2, null::float8 as jm,
'REL'::text as mode, false as reseau, false as sens, false as variation,
coalesce((p2) is not null and true and coalesce(n_jours >= ceil(taille / 2.0), false), false) as ev, coalesce(n_jours >= 7, false) as conf, (p2)::float8 as rk
from raw),
st0 as (select ch.c, round(avg(r.unique_chatters), 2)::float8 as moy
from jours j cross join channels ch
left join daily_coverage dc on dc.d = j.d and dc.c = ch.c
join daily_streamer_rollup r on r.d = j.d and r.c = ch.c
where (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0))) > 0
and coalesce(dc.listened_s, 0) * 100 >= 80 * ((j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000)
and not exists (select 1 from marques m where m.d = j.d)
group by ch.c having count(*) >= 3),
st as (select c, moy, ntile(3) over (order by moy, c) as t from st0),
bd as (select max(moy) filter (where t = 1) as b1, max(moy) filter (where t = 2) as b2 from st),
evr as (select x.*, case when x.mu is null then null when x.mu <= bd.b1 then 1 when x.mu <= bd.b2 then 2 else 3 end as ut
from (select c.*, case when c.ca is null or sa.moy is null or (c.cb is not null and sb.moy is null) then null else least(sa.moy, coalesce(sb.moy, sa.moy)) end as mu
from cv c left join st sa on sa.c = c.ca left join st sb on sb.c = c.cb where c.ev) x cross join bd),
pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
q as (select pps.*, rank() over (partition by serie, taille, strate, aw0, bw0 order by ra) + (count(*) over (partition by serie, taille, strate, aw0, bw0, ra) - 1) / 2.0 as qa, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb) + (count(*) over (partition by serie, taille, strate, aw0, bw0, rb) - 1) / 2.0 as qb,
rank() over (partition by serie, taille, strate, aw0, bw0 order by ra desc) as rda, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb desc) as rdb from pps),
op0 as (select serie, taille, strate, aw0, bw0, count(*) as n, bool_and(fa and fb) as allconf, corr(qa, qb) as rho0,
count(*) filter (where rda <= 10) as sza, count(*) filter (where rdb <= 10) as szb, count(*) filter (where rda <= 10 and rdb <= 10) as inter,
count(*) filter (where va <> 0 and vb <> 0) as nok, count(*) filter (where va <> 0 and vb <> 0 and sign(va) = sign(vb)) as same, bool_or(sens) as sens
from q group by serie, taille, strate, aw0, bw0),
op as (select op0.*, case when n >= (case when strate = 0 then (select ordre_n from params) else (select ordre_n_strate from params) end) then rho0 end as rho,
case when strate = 0 and n >= (select top_n from params) and sza <= 20 and szb <= 20 then inter::float8 / greatest(sza, szb) end as top,
case when sens and nok >= (select signe_n from params) then same::float8 / nok end as signe from op0),
ordr as (select serie, taille, strate, count(rho) as n_fenetres, count(*) filter (where rho is not null and allconf) as n_conf,
percentile_cont(0.5) within group (order by rho) as rho, min(rho) as rho_min,
percentile_cont(0.5) within group (order by top) as top, count(top) as n_top,
percentile_cont(0.5) within group (order by signe) as signe, count(signe) as n_signe from op group by serie, taille, strate),
rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
sr as (select vs.serie, vs.ep, vs.vid,
(select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
(select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
(select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
(select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
from vs)
select * from (
select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
union all
select ('ordre')::text, (serie)::text, ('fen')::text, (taille)::int, (strate)::int, null, null, null, null, null, null, null, (n_fenetres)::bigint, (n_conf)::bigint, (rho)::float8, (rho_min)::float8, (top)::float8, (n_top)::bigint, (signe)::float8, (n_signe)::bigint, null, null, null, null, null, null, null, null, null, null
from ordr
union all
select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
from sr
union all
select ('dispo')::text, ('P2')::text, ('seuil')::text, null, null, null, ('journées minimum')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where true and dv1 >= 7))::bigint, (count(*) filter (where true and dv1 >= 5))::bigint, (case when coalesce(max(taille), 0) >= 9 then count(*) filter (where true and dv1 >= 9) end)::bigint, null, null
from cv where serie = 'P2' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
union all
select ('strate')::text, null, ('fen')::text, null, (st.t)::int, null, null, (count(*))::bigint, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (min(st.moy))::float8, (max(st.moy))::float8
from st group by st.t
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ C1_TOUT
-- C1_TOUT : fen + seuil + jours en une exécution (= C1_AGG concaténés). Paramètres par défaut du §12 (pas = 1, pas_sj = 1).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 1 as pas, 1 as pas_sj, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, '2026-12-12'::text as cp_avant), -- PARAMS
marques(d, motif) as (values
('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
variantes(vid, groupe, couv_min, man, cpx) as (values
('ref', 'ref', 80, true, false),
('couv-', 'seuil', 70, true, false),
('couv+', 'seuil', 90, true, false),
('man', 'jours', 80, false, false)),
vv as (select * from variantes where groupe in ('ref', 'seuil', 'jours')),
fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
jours as (
select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
(extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
(extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
fen as (select taille, w0, w1, wa1, bool_or(sj) as in_sj from (select t.taille, g::date as w0, (g::date + (2 * t.taille) - 1) as w1, (g::date + t.taille - 1) as wa1, false as sj from fin cross join params p cross join unnest(array[5, 7, 10]) as t(taille) cross join lateral generate_series(fin.d0, fin.d1 - ((2 * t.taille) - 1), make_interval(days => p.pas)) g union all select t.taille, g::date as w0, (g::date + (2 * t.taille) - 1) as w1, (g::date + t.taille - 1) as wa1, true as sj from fin cross join params p cross join (values (7)) as t(taille) cross join lateral generate_series(fin.d0, fin.d1 - ((2 * t.taille) - 1), make_interval(days => p.pas_sj)) g) z group by taille, w0, w1, wa1),
cibles as (select c from channels),
etat as (
select j.dj, j.d, j.t0, j.t1, k.c,
(j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,
coalesce(dc.listened_s, 0) as ecoute_s
from jours j cross join cibles k
left join channels ch on ch.c = k.c
left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
etat2 as (
select e.dj, e.d, e.c, v.vid, v.groupe,
case when e.duree_s <= 0 then 'non_suivi'
when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'
when exists (select 1 from marques m where m.d = e.d) then 'man'
else 'ok' end as statut,
(v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
ret as (select f.taille, f.w0, f.w1, o.vid, o.c, case when o.dj <= f.wa1 then 'A' else 'B' end as ab, r.avg_viewers, r.peak_viewers
from fen f join ok o on o.dj between f.w0 and f.w1 and (o.groupe = 'ref' or f.in_sj)
join daily_streamer_rollup r on r.d = o.d and r.c = o.c and r.avg_viewers > 0),
w as (select taille, w0, w1, vid, c,
count(*) filter (where ab = 'A') as n_a, count(*) filter (where ab = 'B') as n_b,
avg(avg_viewers) filter (where ab = 'A') as moyenne_a, avg(avg_viewers) filter (where ab = 'B') as moyenne_b,
avg(peak_viewers) filter (where ab = 'A') as pic_a, avg(peak_viewers) filter (where ab = 'B') as pic_b
from ret group by taille, w0, w1, vid, c),
raw0 as (select w.taille, to_char(w.w0, 'YYYY-MM-DD') as w0, to_char(w.w1, 'YYYY-MM-DD') as w1, w.vid, w.c, w.n_a, w.n_b, round(w.moyenne_a, 3) as moyenne_a, round(w.moyenne_b, 3) as moyenne_b, round(w.pic_a, 3) as pic_a, round(w.pic_b, 3) as pic_b,
case when w.moyenne_a > 0 and w.moyenne_b is not null then round(w.moyenne_b / w.moyenne_a - 1, 6) end as c1_moyenne,
case when w.pic_a > 0 and w.pic_b is not null then round(w.pic_b / w.pic_a - 1, 6) end as c1_pic
from w cross join params p),
raw as (select e.ep as epreuve, r.* from raw0 r join variantes v on v.vid = r.vid cross join params p
join (values ('fen'), ('seuil'), ('jours')) e(ep) on (v.groupe <> 'ref' and e.ep = v.groupe)
or (v.groupe = 'ref' and ((e.ep = 'fen' and r.taille in (5, 7, 10) and (r.w0::date - p.d0::date) % p.pas = 0) or (e.ep <> 'fen' and r.taille = 7 and (r.w0::date - p.d0::date) % p.pas_sj = 0)))),
cv as (
select 'C1 moyenne'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
(c1_moyenne)::float8 as v, null::float8 as gv, n_a::float8 as dv1, n_b::float8 as dv2, null::float8 as jm,
'PTS'::text as mode, false as reseau, true as sens, true as variation,
coalesce((c1_moyenne) is not null and true and coalesce(n_a >= ceil(taille / 2.0), false) and coalesce(n_b >= ceil(taille / 2.0), false), false) as ev, coalesce(n_a >= 4, false) and coalesce(n_b >= 4, false) as conf, (c1_moyenne)::float8 as rk
from raw
union all
select 'C1 pic'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
(c1_pic)::float8 as v, null::float8 as gv, n_a::float8 as dv1, n_b::float8 as dv2, null::float8 as jm,
'PTS'::text as mode, false as reseau, true as sens, true as variation,
coalesce((c1_pic) is not null and true and coalesce(n_a >= ceil(taille / 2.0), false) and coalesce(n_b >= ceil(taille / 2.0), false), false) as ev, coalesce(n_a >= 4, false) and coalesce(n_b >= 4, false) as conf, (c1_pic)::float8 as rk
from raw),
st0 as (select ch.c, round(avg(r.unique_chatters), 2)::float8 as moy
from jours j cross join channels ch
left join daily_coverage dc on dc.d = j.d and dc.c = ch.c
join daily_streamer_rollup r on r.d = j.d and r.c = ch.c
where (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0))) > 0
and coalesce(dc.listened_s, 0) * 100 >= 80 * ((j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000)
and not exists (select 1 from marques m where m.d = j.d)
group by ch.c having count(*) >= 3),
st as (select c, moy, ntile(3) over (order by moy, c) as t from st0),
bd as (select max(moy) filter (where t = 1) as b1, max(moy) filter (where t = 2) as b2 from st),
evr as (select x.*, case when x.mu is null then null when x.mu <= bd.b1 then 1 when x.mu <= bd.b2 then 2 else 3 end as ut
from (select c.*, case when c.ca is null or sa.moy is null or (c.cb is not null and sb.moy is null) then null else least(sa.moy, coalesce(sb.moy, sa.moy)) end as mu
from cv c left join st sa on sa.c = c.ca left join st sb on sb.c = c.cb where c.ev) x cross join bd),
pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
q as (select pps.*, rank() over (partition by serie, taille, strate, aw0, bw0 order by ra) + (count(*) over (partition by serie, taille, strate, aw0, bw0, ra) - 1) / 2.0 as qa, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb) + (count(*) over (partition by serie, taille, strate, aw0, bw0, rb) - 1) / 2.0 as qb,
rank() over (partition by serie, taille, strate, aw0, bw0 order by ra desc) as rda, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb desc) as rdb from pps),
op0 as (select serie, taille, strate, aw0, bw0, count(*) as n, bool_and(fa and fb) as allconf, corr(qa, qb) as rho0,
count(*) filter (where rda <= 10) as sza, count(*) filter (where rdb <= 10) as szb, count(*) filter (where rda <= 10 and rdb <= 10) as inter,
count(*) filter (where va <> 0 and vb <> 0) as nok, count(*) filter (where va <> 0 and vb <> 0 and sign(va) = sign(vb)) as same, bool_or(sens) as sens
from q group by serie, taille, strate, aw0, bw0),
op as (select op0.*, case when n >= (case when strate = 0 then (select ordre_n from params) else (select ordre_n_strate from params) end) then rho0 end as rho,
case when strate = 0 and n >= (select top_n from params) and sza <= 20 and szb <= 20 then inter::float8 / greatest(sza, szb) end as top,
case when sens and nok >= (select signe_n from params) then same::float8 / nok end as signe from op0),
ordr as (select serie, taille, strate, count(rho) as n_fenetres, count(*) filter (where rho is not null and allconf) as n_conf,
percentile_cont(0.5) within group (order by rho) as rho, min(rho) as rho_min,
percentile_cont(0.5) within group (order by top) as top, count(top) as n_top,
percentile_cont(0.5) within group (order by signe) as signe, count(signe) as n_signe from op group by serie, taille, strate),
rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
sr as (select vs.serie, vs.ep, vs.vid,
(select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
(select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
(select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
(select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
from vs)
select * from (
select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
union all
select ('ordre')::text, (serie)::text, ('fen')::text, (taille)::int, (strate)::int, null, null, null, null, null, null, null, (n_fenetres)::bigint, (n_conf)::bigint, (rho)::float8, (rho_min)::float8, (top)::float8, (n_top)::bigint, (signe)::float8, (n_signe)::bigint, null, null, null, null, null, null, null, null, null, null
from ordr
union all
select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
from sr
union all
select ('dispo')::text, ('C1 moyenne')::text, ('seuil')::text, null, null, null, ('journées minimum')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where true and dv1 >= 4 and dv2 >= 4))::bigint, (count(*) filter (where true and dv1 >= 2 and dv2 >= 2))::bigint, (case when coalesce(max(taille), 0) >= 6 then count(*) filter (where true and dv1 >= 6 and dv2 >= 6) end)::bigint, null, null
from cv where serie = 'C1 moyenne' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
union all
select ('dispo')::text, ('C1 pic')::text, ('seuil')::text, null, null, null, ('journées minimum')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where true and dv1 >= 4 and dv2 >= 4))::bigint, (count(*) filter (where true and dv1 >= 2 and dv2 >= 2))::bigint, (case when coalesce(max(taille), 0) >= 6 then count(*) filter (where true and dv1 >= 6 and dv2 >= 6) end)::bigint, null, null
from cv where serie = 'C1 pic' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
union all
select ('strate')::text, null, ('fen')::text, null, (st.t)::int, null, null, (count(*))::bigint, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (min(st.moy))::float8, (max(st.moy))::float8
from st group by st.t
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ C2_TOUT
-- C2_TOUT : fen + seuil + jours en une exécution (= C2_AGG concaténés). Paramètres par défaut du §12 (pas = 1, pas_sj = 1).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 1 as pas, 1 as pas_sj, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, '2026-12-12'::text as cp_avant), -- PARAMS
marques(d, motif) as (values
('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
variantes(vid, groupe, couv_min, man, cpx, act_min) as (values
('ref', 'ref', 80, false, false, 10),
('couv-', 'seuil', 70, false, false, 10),
('couv+', 'seuil', 90, false, false, 10),
('man', 'jours', 80, true, false, 10),
('cpx', 'jours', 80, false, true, 10),
('act-', 'seuil', 80, false, false, 5),
('act+', 'seuil', 80, false, false, 15)),
vv as (select * from variantes where groupe in ('ref', 'seuil', 'jours')),
fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
jours as (
select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
(extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
(extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
fen as (select taille, w0, w1, wa1, bool_or(sj) as in_sj from (select t.taille, g::date as w0, (g::date + (2 * t.taille) - 1) as w1, (g::date + t.taille - 1) as wa1, false as sj from fin cross join params p cross join unnest(array[5, 7, 10]) as t(taille) cross join lateral generate_series(fin.d0, fin.d1 - ((2 * t.taille) - 1), make_interval(days => p.pas)) g union all select t.taille, g::date as w0, (g::date + (2 * t.taille) - 1) as w1, (g::date + t.taille - 1) as wa1, true as sj from fin cross join params p cross join (values (7)) as t(taille) cross join lateral generate_series(fin.d0, fin.d1 - ((2 * t.taille) - 1), make_interval(days => p.pas_sj)) g) z group by taille, w0, w1, wa1),
cibles as (select c from channels),
etat as (
select j.dj, j.d, j.t0, j.t1, k.c,
(j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,
coalesce(dc.listened_s, 0) as ecoute_s
from jours j cross join cibles k
left join channels ch on ch.c = k.c
left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
etat2 as (
select e.dj, e.d, e.c, v.vid, v.groupe, v.act_min,
case when e.duree_s <= 0 then 'non_suivi'
when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'
when exists (select 1 from marques m where m.d = e.d) then 'man'
else 'ok' end as statut,
(v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
ret as (select f.taille, f.w0, f.w1, o.vid, o.c, case when o.dj <= f.wa1 then 'A' else 'B' end as ab, r.unique_chatters as uc
from fen f join ok o on o.dj between f.w0 and f.w1 and (o.groupe = 'ref' or f.in_sj)
join daily_streamer_rollup r on r.d = o.d and r.c = o.c and r.avg_viewers > 0 and r.unique_chatters >= o.act_min),
w as (select taille, w0, w1, vid, c, count(*) filter (where ab = 'A') as n_a, count(*) filter (where ab = 'B') as n_b,
avg(uc) filter (where ab = 'A') as moyenne_a, avg(uc) filter (where ab = 'B') as moyenne_b
from ret group by taille, w0, w1, vid, c),
raw0 as (select w.taille, to_char(w.w0, 'YYYY-MM-DD') as w0, to_char(w.w1, 'YYYY-MM-DD') as w1, w.vid, w.c, w.n_a, w.n_b, round(w.moyenne_a, 3) as moyenne_a, round(w.moyenne_b, 3) as moyenne_b,
case when w.moyenne_a > 0 and w.moyenne_b is not null then round(w.moyenne_b / w.moyenne_a - 1, 6) end as c2
from w cross join params p),
raw as (select e.ep as epreuve, r.* from raw0 r join variantes v on v.vid = r.vid cross join params p
join (values ('fen'), ('seuil'), ('jours')) e(ep) on (v.groupe <> 'ref' and e.ep = v.groupe)
or (v.groupe = 'ref' and ((e.ep = 'fen' and r.taille in (5, 7, 10) and (r.w0::date - p.d0::date) % p.pas = 0) or (e.ep <> 'fen' and r.taille = 7 and (r.w0::date - p.d0::date) % p.pas_sj = 0)))),
cv as (
select 'C2'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
(c2)::float8 as v, null::float8 as gv, n_a::float8 as dv1, n_b::float8 as dv2, null::float8 as jm,
'PTS'::text as mode, false as reseau, true as sens, true as variation,
coalesce((c2) is not null and true and coalesce(n_a >= ceil(taille / 2.0), false) and coalesce(n_b >= ceil(taille / 2.0), false), false) as ev, coalesce(n_a >= 4, false) and coalesce(n_b >= 4, false) as conf, (c2)::float8 as rk
from raw),
st0 as (select ch.c, round(avg(r.unique_chatters), 2)::float8 as moy
from jours j cross join channels ch
left join daily_coverage dc on dc.d = j.d and dc.c = ch.c
join daily_streamer_rollup r on r.d = j.d and r.c = ch.c
where (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0))) > 0
and coalesce(dc.listened_s, 0) * 100 >= 80 * ((j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000)
and not exists (select 1 from marques m where m.d = j.d)
group by ch.c having count(*) >= 3),
st as (select c, moy, ntile(3) over (order by moy, c) as t from st0),
bd as (select max(moy) filter (where t = 1) as b1, max(moy) filter (where t = 2) as b2 from st),
evr as (select x.*, case when x.mu is null then null when x.mu <= bd.b1 then 1 when x.mu <= bd.b2 then 2 else 3 end as ut
from (select c.*, case when c.ca is null or sa.moy is null or (c.cb is not null and sb.moy is null) then null else least(sa.moy, coalesce(sb.moy, sa.moy)) end as mu
from cv c left join st sa on sa.c = c.ca left join st sb on sb.c = c.cb where c.ev) x cross join bd),
pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
q as (select pps.*, rank() over (partition by serie, taille, strate, aw0, bw0 order by ra) + (count(*) over (partition by serie, taille, strate, aw0, bw0, ra) - 1) / 2.0 as qa, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb) + (count(*) over (partition by serie, taille, strate, aw0, bw0, rb) - 1) / 2.0 as qb,
rank() over (partition by serie, taille, strate, aw0, bw0 order by ra desc) as rda, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb desc) as rdb from pps),
op0 as (select serie, taille, strate, aw0, bw0, count(*) as n, bool_and(fa and fb) as allconf, corr(qa, qb) as rho0,
count(*) filter (where rda <= 10) as sza, count(*) filter (where rdb <= 10) as szb, count(*) filter (where rda <= 10 and rdb <= 10) as inter,
count(*) filter (where va <> 0 and vb <> 0) as nok, count(*) filter (where va <> 0 and vb <> 0 and sign(va) = sign(vb)) as same, bool_or(sens) as sens
from q group by serie, taille, strate, aw0, bw0),
op as (select op0.*, case when n >= (case when strate = 0 then (select ordre_n from params) else (select ordre_n_strate from params) end) then rho0 end as rho,
case when strate = 0 and n >= (select top_n from params) and sza <= 20 and szb <= 20 then inter::float8 / greatest(sza, szb) end as top,
case when sens and nok >= (select signe_n from params) then same::float8 / nok end as signe from op0),
ordr as (select serie, taille, strate, count(rho) as n_fenetres, count(*) filter (where rho is not null and allconf) as n_conf,
percentile_cont(0.5) within group (order by rho) as rho, min(rho) as rho_min,
percentile_cont(0.5) within group (order by top) as top, count(top) as n_top,
percentile_cont(0.5) within group (order by signe) as signe, count(signe) as n_signe from op group by serie, taille, strate),
rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
sr as (select vs.serie, vs.ep, vs.vid,
(select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
(select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
(select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
(select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
from vs)
select * from (
select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
union all
select ('ordre')::text, (serie)::text, ('fen')::text, (taille)::int, (strate)::int, null, null, null, null, null, null, null, (n_fenetres)::bigint, (n_conf)::bigint, (rho)::float8, (rho_min)::float8, (top)::float8, (n_top)::bigint, (signe)::float8, (n_signe)::bigint, null, null, null, null, null, null, null, null, null, null
from ordr
union all
select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
from sr
union all
select ('dispo')::text, ('C2')::text, ('seuil')::text, null, null, null, ('journées minimum')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where true and dv1 >= 4 and dv2 >= 4))::bigint, (count(*) filter (where true and dv1 >= 2 and dv2 >= 2))::bigint, (case when coalesce(max(taille), 0) >= 6 then count(*) filter (where true and dv1 >= 6 and dv2 >= 6) end)::bigint, null, null
from cv where serie = 'C2' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
union all
select ('strate')::text, null, ('fen')::text, null, (st.t)::int, null, null, (count(*))::bigint, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (min(st.moy))::float8, (max(st.moy))::float8
from st group by st.t
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ S1_TOUT
-- S1_TOUT : fen + seuil + jours en une exécution (= S1_AGG concaténés). Paramètres par défaut du §12 (pas = 2, pas_sj = 3).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 2 as pas, 3 as pas_sj, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 150 as n_paires, '2026-12-12'::text as cp_avant), -- PARAMS
marques(d, motif) as (values
('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
variantes(vid, groupe, couv_min, man, cpx, act_min, cpp) as (values
('ref', 'ref', 80, false, false, 20, false),
('couv-', 'seuil', 70, false, false, 20, false),
('couv+', 'seuil', 90, false, false, 20, false),
('act-', 'seuil', 80, false, false, 10, false),
('act+', 'seuil', 80, false, false, 30, false),
('man', 'jours', 80, true, false, 20, false),
('cpx', 'jours', 80, false, true, 20, false),
('cpp', 'jours', 80, false, false, 20, true)),
vv as (select * from variantes where groupe in ('ref', 'seuil', 'jours')),
fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
jours as (
select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
(extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
(extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
fen as (select taille, w0, w1, bool_or(sj) as in_sj from (select t.taille, g::date as w0, (g::date + t.taille - 1) as w1, false as sj from fin cross join params p cross join unnest(array[5, 7, 10]) as t(taille) cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g union all select t.taille, g::date as w0, (g::date + t.taille - 1) as w1, true as sj from fin cross join params p cross join (values (7)) as t(taille) cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas_sj)) g) z group by taille, w0, w1),
paires as (select m.a, m.b from daily_overlap_matrix m cross join params p where m.d >= p.d0 and m.d <= p.d1 and m.shared_viewers >= 10
group by m.a, m.b order by sum(m.shared_viewers) desc, m.a, m.b limit (select pp.n_paires from params pp)),
cibles as (select a as c from paires union select b from paires),
etat as (
select j.dj, j.d, j.t0, j.t1, k.c,
(j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,
coalesce(dc.listened_s, 0) as ecoute_s
from jours j cross join cibles k
left join channels ch on ch.c = k.c
left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
etat2 as (
select e.dj, e.d, e.c, v.vid, v.groupe, v.act_min, v.cpp,
case when e.duree_s <= 0 then 'non_suivi'
when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'
when exists (select 1 from marques m where m.d = e.d) then 'man'
else 'ok' end as statut,
(v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
pj as (select pa.a, pa.b, o1.vid, o1.groupe, o1.dj, ra.unique_chatters as ua, rb.unique_chatters as ub, coalesce(m.shared_viewers, 0) as sh,
coalesce(m.shared_viewers, 0)::numeric / least(ra.unique_chatters, rb.unique_chatters) as v, o1.cpp
from paires pa
join ok o1 on o1.c = pa.a join ok o2 on o2.c = pa.b and o2.dj = o1.dj and o2.vid = o1.vid
join daily_streamer_rollup ra on ra.d = o1.d and ra.c = pa.a and ra.unique_chatters >= o1.act_min
join daily_streamer_rollup rb on rb.d = o1.d and rb.c = pa.b and rb.unique_chatters >= o1.act_min
left join daily_overlap_matrix m on m.d = o1.d and m.a = pa.a and m.b = pa.b),
pjf as (select pj.*, (to_char(pj.dj, 'YYYY-MM-DD') < p.cp_avant and pj.v > 0.5) as cp_paire from pj cross join params p),
ret as (select f.taille, f.w0, f.w1, x.vid, x.a, x.b, x.v, x.sh from fen f join pjf x on x.dj between f.w0 and f.w1 and (x.groupe = 'ref' or f.in_sj) where not (x.cpp and x.cp_paire)),
raw0 as (select r.taille, to_char(r.w0, 'YYYY-MM-DD') as w0, to_char(r.w1, 'YYYY-MM-DD') as w1, r.vid, r.a, r.b, count(*) as n_jours, round((percentile_cont(0.5) within group (order by r.v::float8))::numeric, 6) as part_mediane, round(min(r.v), 4) as min_v, round(max(r.v), 4) as max_v,
round((percentile_cont(0.5) within group (order by r.sh::float8))::numeric) as communs_mediane
from ret r cross join params p group by r.taille, r.w0, r.w1, r.vid, r.a, r.b),
raw as (select e.ep as epreuve, r.* from raw0 r join variantes v on v.vid = r.vid cross join params p
join (values ('fen'), ('seuil'), ('jours')) e(ep) on (v.groupe <> 'ref' and e.ep = v.groupe)
or (v.groupe = 'ref' and ((e.ep = 'fen' and r.taille in (5, 7, 10) and (r.w0::date - p.d0::date) % p.pas = 0) or (e.ep <> 'fen' and r.taille = 7 and (r.w0::date - p.d0::date) % p.pas_sj = 0)))),
cv as (
select 'S1'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, a || '|' || b as u, a as ca, b as cb,
(part_mediane)::float8 as v, null::float8 as gv, n_jours::float8 as dv1, n_jours::float8 as dv2, null::float8 as jm,
'REL'::text as mode, false as reseau, false as sens, false as variation,
coalesce((part_mediane) is not null and true and coalesce(n_jours >= ceil(taille / 2.0), false), false) as ev, coalesce(n_jours >= 7, false) as conf, (part_mediane)::float8 as rk
from raw),
st0 as (select ch.c, round(avg(r.unique_chatters), 2)::float8 as moy
from jours j cross join channels ch
left join daily_coverage dc on dc.d = j.d and dc.c = ch.c
join daily_streamer_rollup r on r.d = j.d and r.c = ch.c
where (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0))) > 0
and coalesce(dc.listened_s, 0) * 100 >= 80 * ((j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000)
and not exists (select 1 from marques m where m.d = j.d)
group by ch.c having count(*) >= 3),
st as (select c, moy, ntile(3) over (order by moy, c) as t from st0),
bd as (select max(moy) filter (where t = 1) as b1, max(moy) filter (where t = 2) as b2 from st),
evr as (select x.*, case when x.mu is null then null when x.mu <= bd.b1 then 1 when x.mu <= bd.b2 then 2 else 3 end as ut
from (select c.*, case when c.ca is null or sa.moy is null or (c.cb is not null and sb.moy is null) then null else least(sa.moy, coalesce(sb.moy, sa.moy)) end as mu
from cv c left join st sa on sa.c = c.ca left join st sb on sb.c = c.cb where c.ev) x cross join bd),
pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
q as (select pps.*, rank() over (partition by serie, taille, strate, aw0, bw0 order by ra) + (count(*) over (partition by serie, taille, strate, aw0, bw0, ra) - 1) / 2.0 as qa, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb) + (count(*) over (partition by serie, taille, strate, aw0, bw0, rb) - 1) / 2.0 as qb,
rank() over (partition by serie, taille, strate, aw0, bw0 order by ra desc) as rda, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb desc) as rdb from pps),
op0 as (select serie, taille, strate, aw0, bw0, count(*) as n, bool_and(fa and fb) as allconf, corr(qa, qb) as rho0,
count(*) filter (where rda <= 10) as sza, count(*) filter (where rdb <= 10) as szb, count(*) filter (where rda <= 10 and rdb <= 10) as inter,
count(*) filter (where va <> 0 and vb <> 0) as nok, count(*) filter (where va <> 0 and vb <> 0 and sign(va) = sign(vb)) as same, bool_or(sens) as sens
from q group by serie, taille, strate, aw0, bw0),
op as (select op0.*, case when n >= (case when strate = 0 then (select ordre_n from params) else (select ordre_n_strate from params) end) then rho0 end as rho,
case when strate = 0 and n >= (select top_n from params) and sza <= 20 and szb <= 20 then inter::float8 / greatest(sza, szb) end as top,
case when sens and nok >= (select signe_n from params) then same::float8 / nok end as signe from op0),
ordr as (select serie, taille, strate, count(rho) as n_fenetres, count(*) filter (where rho is not null and allconf) as n_conf,
percentile_cont(0.5) within group (order by rho) as rho, min(rho) as rho_min,
percentile_cont(0.5) within group (order by top) as top, count(top) as n_top,
percentile_cont(0.5) within group (order by signe) as signe, count(signe) as n_signe from op group by serie, taille, strate),
rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
sr as (select vs.serie, vs.ep, vs.vid,
(select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
(select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
(select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
(select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
from vs)
select * from (
select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
union all
select ('ordre')::text, (serie)::text, ('fen')::text, (taille)::int, (strate)::int, null, null, null, null, null, null, null, (n_fenetres)::bigint, (n_conf)::bigint, (rho)::float8, (rho_min)::float8, (top)::float8, (n_top)::bigint, (signe)::float8, (n_signe)::bigint, null, null, null, null, null, null, null, null, null, null
from ordr
union all
select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
from sr
union all
select ('dispo')::text, ('S1')::text, ('seuil')::text, null, null, null, ('journées minimum')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where true and dv1 >= 7))::bigint, (count(*) filter (where true and dv1 >= 5))::bigint, (case when coalesce(max(taille), 0) >= 9 then count(*) filter (where true and dv1 >= 9) end)::bigint, null, null
from cv where serie = 'S1' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
union all
select ('strate')::text, null, ('fen')::text, null, (st.t)::int, null, null, (count(*))::bigint, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (min(st.moy))::float8, (max(st.moy))::float8
from st group by st.t
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ S5_TOUT
-- S5_TOUT : fen + seuil + jours en une exécution (= S5_AGG concaténés). Paramètres par défaut du §12 (pas = 2, pas_sj = 3).
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 2 as pas, 3 as pas_sj, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 150 as n_paires, '2026-12-12'::text as cp_avant), -- PARAMS
marques(d, motif) as (values
('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
variantes(vid, groupe, couv_min, man, cpx, cpp) as (values
('ref', 'ref', 80, false, false, false),
('couv-', 'seuil', 70, false, false, false),
('couv+', 'seuil', 90, false, false, false),
('man', 'jours', 80, true, false, false),
('cpx', 'jours', 80, false, true, false),
('cpp', 'jours', 80, false, false, true)),
vv as (select * from variantes where groupe in ('ref', 'seuil', 'jours')),
fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
jours as (
select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
(extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
(extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
fen as (select taille, w0, w1, bool_or(sj) as in_sj from (select t.taille, g::date as w0, (g::date + t.taille - 1) as w1, false as sj from fin cross join params p cross join unnest(array[5, 7, 10]) as t(taille) cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g union all select t.taille, g::date as w0, (g::date + t.taille - 1) as w1, true as sj from fin cross join params p cross join (values (7)) as t(taille) cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas_sj)) g) z group by taille, w0, w1),
paires as (select m.a, m.b from daily_overlap_matrix m cross join params p where m.d >= p.d0 and m.d <= p.d1 and m.shared_viewers >= 10
group by m.a, m.b order by sum(m.shared_viewers) desc, m.a, m.b limit (select pp.n_paires from params pp)),
cibles as (select a as c from paires union select b from paires),
etat as (
select j.dj, j.d, j.t0, j.t1, k.c,
(j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,
coalesce(dc.listened_s, 0) as ecoute_s
from jours j cross join cibles k
left join channels ch on ch.c = k.c
left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
etat2 as (
select e.dj, e.d, e.c, v.vid, v.groupe, v.cpp,
case when e.duree_s <= 0 then 'non_suivi'
when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'
when exists (select 1 from marques m where m.d = e.d) then 'man'
else 'ok' end as statut,
(v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
sj as (select pa.a, pa.b, o1.vid, o1.groupe, o1.dj, o1.cpp,
coalesce(to_char(o1.dj, 'YYYY-MM-DD') < p.cp_avant
and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5, false) as cp_paire,
coalesce(s1.viewers, 0) as f_ab, coalesce(s2.viewers, 0) as f_ba,
coalesce(s1.switches, 0) + coalesce(s2.switches, 0) as passages, coalesce(s1.raid_switch_count, 0) + coalesce(s2.raid_switch_count, 0) as passages_raid
from paires pa cross join params p
join ok o1 on o1.c = pa.a join ok o2 on o2.c = pa.b and o2.dj = o1.dj and o2.vid = o1.vid
join daily_streamer_rollup ra on ra.d = o1.d and ra.c = pa.a
join daily_streamer_rollup rb on rb.d = o1.d and rb.c = pa.b
left join daily_overlap_matrix m on m.d = o1.d and m.a = pa.a and m.b = pa.b
left join daily_switches_rollup s1 on s1.d = o1.d and s1.a = pa.a and s1.b = pa.b
left join daily_switches_rollup s2 on s2.d = o1.d and s2.a = pa.b and s2.b = pa.a),
ret as (select f.taille, f.w0, f.w1, x.vid, x.a, x.b, x.f_ab, x.f_ba, x.passages, x.passages_raid from fen f join sj x on x.dj between f.w0 and f.w1 and (x.groupe = 'ref' or f.in_sj) where not (x.cpp and x.cp_paire)),
s as (select taille, w0, w1, vid, a, b, count(*) as n_jours, sum(f_ab) as f_ab, sum(f_ba) as f_ba, sum(passages) as passages, sum(passages_raid) as passages_raid from ret group by taille, w0, w1, vid, a, b),
raw0 as (select s.taille, to_char(s.w0, 'YYYY-MM-DD') as w0, to_char(s.w1, 'YYYY-MM-DD') as w1, s.vid, s.a, s.b, s.n_jours, s.f_ab, s.f_ba,
case when s.f_ba > 0 then round(s.f_ab::numeric / s.f_ba, 6) end as ratio_ab,
case when s.f_ab + s.f_ba > 0 then round((s.f_ab - s.f_ba)::numeric / (s.f_ab + s.f_ba), 6) end as indice,
round(s.passages_raid::numeric / nullif(s.passages, 0), 4) as part_raid_max
from s cross join params p),
raw as (select e.ep as epreuve, r.* from raw0 r join variantes v on v.vid = r.vid cross join params p
join (values ('fen'), ('seuil'), ('jours')) e(ep) on (v.groupe <> 'ref' and e.ep = v.groupe)
or (v.groupe = 'ref' and ((e.ep = 'fen' and r.taille in (5, 7, 10) and (r.w0::date - p.d0::date) % p.pas = 0) or (e.ep <> 'fen' and r.taille = 7 and (r.w0::date - p.d0::date) % p.pas_sj = 0)))),
cv as (
select 'S5'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, a || '|' || b as u, a as ca, b as cb,
(case when f_ab + f_ba > 0 then indice end)::float8 as v, (f_ab + f_ba)::float8 as gv, n_jours::float8 as dv1, n_jours::float8 as dv2, null::float8 as jm,
'PTS'::text as mode, false as reseau, true as sens, false as variation,
coalesce((case when f_ab + f_ba > 0 then indice end) is not null and coalesce((f_ab + f_ba)::float8 >= 10, false) and coalesce(n_jours >= ceil(taille / 2.0), false), false) as ev, coalesce(n_jours >= 1, false) as conf, (abs(case when f_ab + f_ba > 0 then indice end))::float8 as rk
from raw),
st0 as (select ch.c, round(avg(r.unique_chatters), 2)::float8 as moy
from jours j cross join channels ch
left join daily_coverage dc on dc.d = j.d and dc.c = ch.c
join daily_streamer_rollup r on r.d = j.d and r.c = ch.c
where (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0))) > 0
and coalesce(dc.listened_s, 0) * 100 >= 80 * ((j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000)
and not exists (select 1 from marques m where m.d = j.d)
group by ch.c having count(*) >= 3),
st as (select c, moy, ntile(3) over (order by moy, c) as t from st0),
bd as (select max(moy) filter (where t = 1) as b1, max(moy) filter (where t = 2) as b2 from st),
evr as (select x.*, case when x.mu is null then null when x.mu <= bd.b1 then 1 when x.mu <= bd.b2 then 2 else 3 end as ut
from (select c.*, case when c.ca is null or sa.moy is null or (c.cb is not null and sb.moy is null) then null else least(sa.moy, coalesce(sb.moy, sa.moy)) end as mu
from cv c left join st sa on sa.c = c.ca left join st sb on sb.c = c.cb where c.ev) x cross join bd),
pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
q as (select pps.*, rank() over (partition by serie, taille, strate, aw0, bw0 order by ra) + (count(*) over (partition by serie, taille, strate, aw0, bw0, ra) - 1) / 2.0 as qa, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb) + (count(*) over (partition by serie, taille, strate, aw0, bw0, rb) - 1) / 2.0 as qb,
rank() over (partition by serie, taille, strate, aw0, bw0 order by ra desc) as rda, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb desc) as rdb from pps),
op0 as (select serie, taille, strate, aw0, bw0, count(*) as n, bool_and(fa and fb) as allconf, corr(qa, qb) as rho0,
count(*) filter (where rda <= 10) as sza, count(*) filter (where rdb <= 10) as szb, count(*) filter (where rda <= 10 and rdb <= 10) as inter,
count(*) filter (where va <> 0 and vb <> 0) as nok, count(*) filter (where va <> 0 and vb <> 0 and sign(va) = sign(vb)) as same, bool_or(sens) as sens
from q group by serie, taille, strate, aw0, bw0),
op as (select op0.*, case when n >= (case when strate = 0 then (select ordre_n from params) else (select ordre_n_strate from params) end) then rho0 end as rho,
case when strate = 0 and n >= (select top_n from params) and sza <= 20 and szb <= 20 then inter::float8 / greatest(sza, szb) end as top,
case when sens and nok >= (select signe_n from params) then same::float8 / nok end as signe from op0),
ordr as (select serie, taille, strate, count(rho) as n_fenetres, count(*) filter (where rho is not null and allconf) as n_conf,
percentile_cont(0.5) within group (order by rho) as rho, min(rho) as rho_min,
percentile_cont(0.5) within group (order by top) as top, count(top) as n_top,
percentile_cont(0.5) within group (order by signe) as signe, count(signe) as n_signe from op group by serie, taille, strate),
rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
sr as (select vs.serie, vs.ep, vs.vid,
(select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
(select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
(select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
(select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
from vs)
select * from (
select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
union all
select ('ordre')::text, (serie)::text, ('fen')::text, (taille)::int, (strate)::int, null, null, null, null, null, null, null, (n_fenetres)::bigint, (n_conf)::bigint, (rho)::float8, (rho_min)::float8, (top)::float8, (n_top)::bigint, (signe)::float8, (n_signe)::bigint, null, null, null, null, null, null, null, null, null, null
from ordr
union all
select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
from sr
union all
select ('dispo')::text, ('S5')::text, ('seuil')::text, null, null, null, ('personnes-jours')::text, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (count(*) filter (where gv >= 10 and dv1 >= 1))::bigint, (count(*) filter (where gv >= 5 and dv1 >= 1))::bigint, (count(*) filter (where gv >= 15 and dv1 >= 1))::bigint, null, null
from cv where serie = 'S5' and ep = 'seuil' and vid = 'ref' and v is not null having count(*) > 0
union all
select ('strate')::text, null, ('fen')::text, null, (st.t)::int, null, null, (count(*))::bigint, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (min(st.moy))::float8, (max(st.moy))::float8
from st group by st.t
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ S3_TOUT_1
-- S3_TOUT_1 : fen + jours en une exécution (= S3_AGG concaténés). Paramètres par défaut du §12 (pas = 3, pas_sj = 3, jmin = 0). À lancer seul.
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 3 as pas, 3 as pas_sj, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 0 as jmin, '2026-12-12'::text as cp_avant), -- PARAMS
marques(d, motif) as (values
('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
variantes(vid, groupe, couv_min, man, cpx, act_min, cpp, comm_min, jdelta, ens) as (values
('ref', 'ref', 80, false, false, 20, false, 20, 0, 'ref'),
('couv-', 'seuil', 70, false, false, 20, false, 20, 0, 'couv-'),
('couv+', 'seuil', 90, false, false, 20, false, 20, 0, 'couv+'),
('act-', 'seuil', 80, false, false, 10, false, 20, 0, 'act-'),
('act+', 'seuil', 80, false, false, 30, false, 20, 0, 'act+'),
('comm-', 'seuil', 80, false, false, 20, false, 10, 0, 'ref'),
('comm+', 'seuil', 80, false, false, 20, false, 30, 0, 'ref'),
('jmin-', 'seuil', 80, false, false, 20, false, 20, -2, 'ref'),
('jmin+', 'seuil', 80, false, false, 20, false, 20, 2, 'ref'),
('man', 'jours', 80, true, false, 20, false, 20, 0, 'man'),
('cpx', 'jours', 80, false, true, 20, false, 20, 0, 'cpx'),
('cpp', 'jours', 80, false, false, 20, true, 20, 0, 'cpp')),
vv as (select * from variantes where groupe in ('ref', 'jours')),
fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
jours as (
select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
(extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
(extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
fen as (select taille, w0, w1, bool_or(sj) as in_sj from (select t.taille, g::date as w0, (g::date + t.taille - 1) as w1, false as sj from fin cross join params p cross join unnest(array[5, 7, 10]) as t(taille) cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas)) g union all select t.taille, g::date as w0, (g::date + t.taille - 1) as w1, true as sj from fin cross join params p cross join (values (7)) as t(taille) cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas_sj)) g) z group by taille, w0, w1),
cibles as (select c from channels),
etat as (
select j.dj, j.d, j.t0, j.t1, k.c,
(j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,
coalesce(dc.listened_s, 0) as ecoute_s
from jours j cross join cibles k
left join channels ch on ch.c = k.c
left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
etat2 as (
select e.dj, e.d, e.c, v.vid, v.groupe, v.act_min, v.cpp, v.comm_min, v.jdelta, v.ens,
case when e.duree_s <= 0 then 'non_suivi'
when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'
when exists (select 1 from marques m where m.d = e.d) then 'man'
else 'ok' end as statut,
(v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
paires as (select m.a, m.b from daily_overlap_matrix m cross join params p where m.d >= p.d0 and m.d <= p.d1 and m.shared_viewers >= (select min(comm_min) from vv) group by m.a, m.b),
pj as (select pa.a, pa.b, o1.vid, o1.ens, o1.groupe, o1.dj, o1.cpp, coalesce(m.shared_viewers, 0) as sh,
coalesce(m.shared_viewers, 0)::numeric / least(ra.unique_chatters, rb.unique_chatters) as v
from paires pa
join ok o1 on o1.c = pa.a join ok o2 on o2.c = pa.b and o2.dj = o1.dj and o2.vid = o1.vid
join daily_streamer_rollup ra on ra.d = o1.d and ra.c = pa.a and ra.unique_chatters >= o1.act_min
join daily_streamer_rollup rb on rb.d = o1.d and rb.c = pa.b and rb.unique_chatters >= o1.act_min
left join daily_overlap_matrix m on m.d = o1.d and m.a = pa.a and m.b = pa.b
where o1.vid = o1.ens),
pjf as (select pj.*, (to_char(pj.dj, 'YYYY-MM-DD') < p.cp_avant and pj.v > 0.5) as cp_paire from pj cross join params p),
pr as (select f.taille, f.w0, f.w1, x.ens, x.a, x.b, count(*) as n, percentile_cont(0.5) within group (order by x.sh::float8) as med_sh
from fen f join pjf x on x.dj between f.w0 and f.w1 and (x.groupe = 'ref' or f.in_sj) where not (x.cpp and x.cp_paire) group by f.taille, f.w0, f.w1, x.ens, x.a, x.b),
ec as (select f.taille, f.w0, f.w1, o.ens, o.c, count(*) as n from fen f join ok o on o.dj between f.w0 and f.w1 and (o.groupe = 'ref' or f.in_sj)
join daily_streamer_rollup r on r.d = o.d and r.c = o.c and r.unique_chatters >= o.act_min where o.vid = o.ens group by f.taille, f.w0, f.w1, o.ens, o.c),
par as (select v.vid, v.ens, v.comm_min, greatest(1, (case when p.jmin > 0 then p.jmin else ceil(f.taille / 2.0)::int end) + v.jdelta) as jm, f.taille, f.w0, f.w1
from vv v cross join params p cross join fen f where (v.groupe = 'ref' or f.in_sj)),
elig as (select par.vid, par.taille, par.w0, par.w1, par.jm, ec.c from par join ec on ec.ens = par.ens and ec.taille = par.taille and ec.w0 = par.w0 and ec.n >= par.jm),
sol as (select par.vid, par.taille, par.w0, par.w1, pr.a, pr.b from par join pr on pr.ens = par.ens and pr.taille = par.taille and pr.w0 = par.w0
where pr.n >= par.jm and round(pr.med_sh::numeric) >= par.comm_min),
tot as (select e.vid, e.taille, e.w0, count(*) as n_chaines from elig e group by e.vid, e.taille, e.w0),
nso as (select s.vid, s.taille, s.w0, count(*) as n_solides from sol s group by s.vid, s.taille, s.w0),
raw0 as (select e.taille, to_char(e.w0, 'YYYY-MM-DD') as w0, to_char(e.w1, 'YYYY-MM-DD') as w1, e.vid, e.c, e.jm as jmin,
(select count(*) from sol s where s.vid = e.vid and s.taille = e.taille and s.w0 = e.w0 and (s.a = e.c or s.b = e.c)) as degre,
t.n_chaines, coalesce(n.n_solides, 0) as n_solides
from elig e join tot t using (vid, taille, w0) left join nso n using (vid, taille, w0) cross join params p),
raw as (select e.ep as epreuve, r.* from raw0 r join variantes v on v.vid = r.vid cross join params p
join (values ('fen'), ('jours')) e(ep) on (v.groupe <> 'ref' and e.ep = v.groupe)
or (v.groupe = 'ref' and ((e.ep = 'fen' and r.taille in (5, 7, 10) and (r.w0::date - p.d0::date) % p.pas = 0) or (e.ep <> 'fen' and r.taille = 7 and (r.w0::date - p.d0::date) % p.pas_sj = 0)))),
raw2 as (select epreuve, taille, w0, w1, vid, max(jmin) as jmin, max(n_chaines) as n_chaines, max(n_solides) as n_solides from raw group by epreuve, taille, w0, w1, vid),
cv as (
select 'S3'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
(degre)::float8 as v, null::float8 as gv, null::float8 as dv1, null::float8 as dv2, jmin::float8 as jm,
'REL'::text as mode, false as reseau, false as sens, false as variation,
coalesce((degre) is not null and true and true, false) as ev, coalesce(jmin >= 7, false) as conf, (degre)::float8 as rk
from raw
union all
select 'S2'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, 'reseau' as u, null as ca, null as cb,
(case when n_chaines >= 2 then n_solides::float8 / (n_chaines * (n_chaines - 1) / 2.0) end)::float8 as v, null::float8 as gv, null::float8 as dv1, null::float8 as dv2, jmin::float8 as jm,
'REL'::text as mode, true as reseau, false as sens, false as variation,
coalesce((case when n_chaines >= 2 then n_solides::float8 / (n_chaines * (n_chaines - 1) / 2.0) end) is not null and true and true, false) as ev, coalesce(jmin >= 7, false) as conf, (case when n_chaines >= 2 then n_solides::float8 / (n_chaines * (n_chaines - 1) / 2.0) end)::float8 as rk
from raw2),
st0 as (select ch.c, round(avg(r.unique_chatters), 2)::float8 as moy
from jours j cross join channels ch
left join daily_coverage dc on dc.d = j.d and dc.c = ch.c
join daily_streamer_rollup r on r.d = j.d and r.c = ch.c
where (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0))) > 0
and coalesce(dc.listened_s, 0) * 100 >= 80 * ((j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000)
and not exists (select 1 from marques m where m.d = j.d)
group by ch.c having count(*) >= 3),
st as (select c, moy, ntile(3) over (order by moy, c) as t from st0),
bd as (select max(moy) filter (where t = 1) as b1, max(moy) filter (where t = 2) as b2 from st),
evr as (select x.*, case when x.mu is null then null when x.mu <= bd.b1 then 1 when x.mu <= bd.b2 then 2 else 3 end as ut
from (select c.*, case when c.ca is null or sa.moy is null or (c.cb is not null and sb.moy is null) then null else least(sa.moy, coalesce(sb.moy, sa.moy)) end as mu
from cv c left join st sa on sa.c = c.ca left join st sb on sb.c = c.cb where c.ev) x cross join bd),
pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
q as (select pps.*, rank() over (partition by serie, taille, strate, aw0, bw0 order by ra) + (count(*) over (partition by serie, taille, strate, aw0, bw0, ra) - 1) / 2.0 as qa, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb) + (count(*) over (partition by serie, taille, strate, aw0, bw0, rb) - 1) / 2.0 as qb,
rank() over (partition by serie, taille, strate, aw0, bw0 order by ra desc) as rda, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb desc) as rdb from pps),
op0 as (select serie, taille, strate, aw0, bw0, count(*) as n, bool_and(fa and fb) as allconf, corr(qa, qb) as rho0,
count(*) filter (where rda <= 10) as sza, count(*) filter (where rdb <= 10) as szb, count(*) filter (where rda <= 10 and rdb <= 10) as inter,
count(*) filter (where va <> 0 and vb <> 0) as nok, count(*) filter (where va <> 0 and vb <> 0 and sign(va) = sign(vb)) as same, bool_or(sens) as sens
from q group by serie, taille, strate, aw0, bw0),
op as (select op0.*, case when n >= (case when strate = 0 then (select ordre_n from params) else (select ordre_n_strate from params) end) then rho0 end as rho,
case when strate = 0 and n >= (select top_n from params) and sza <= 20 and szb <= 20 then inter::float8 / greatest(sza, szb) end as top,
case when sens and nok >= (select signe_n from params) then same::float8 / nok end as signe from op0),
ordr as (select serie, taille, strate, count(rho) as n_fenetres, count(*) filter (where rho is not null and allconf) as n_conf,
percentile_cont(0.5) within group (order by rho) as rho, min(rho) as rho_min,
percentile_cont(0.5) within group (order by top) as top, count(top) as n_top,
percentile_cont(0.5) within group (order by signe) as signe, count(signe) as n_signe from op group by serie, taille, strate),
rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
sr as (select vs.serie, vs.ep, vs.vid,
(select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
(select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
(select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
(select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
from vs)
select * from (
select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
union all
select ('ordre')::text, (serie)::text, ('fen')::text, (taille)::int, (strate)::int, null, null, null, null, null, null, null, (n_fenetres)::bigint, (n_conf)::bigint, (rho)::float8, (rho_min)::float8, (top)::float8, (n_top)::bigint, (signe)::float8, (n_signe)::bigint, null, null, null, null, null, null, null, null, null, null
from ordr
union all
select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
from sr
union all
select ('strate')::text, null, ('fen')::text, null, (st.t)::int, null, null, (count(*))::bigint, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, (min(st.moy))::float8, (max(st.moy))::float8
from st group by st.t
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;

-- @@ S3_TOUT_2
-- S3_TOUT_2 : seuil en une exécution (= S3_AGG concaténés). Paramètres par défaut du §12 (pas = 3, pas_sj = 3, jmin = 0). À lancer seul.
with params as (select '2026-11-23'::text as d0, '2026-12-10'::text as d1, 3 as pas, 3 as pas_sj, 20 as ordre_n, 10 as ordre_n_strate, 40 as top_n, 30 as signe_n, 0 as jmin, '2026-12-12'::text as cp_avant), -- PARAMS
marques(d, motif) as (values
('2026-11-23', 'double écoute'), ('2026-11-24', 'double écoute'),
('2026-11-29', 'double écoute possible, à confirmer'), ('2026-12-01', 'participation partielle')),
variantes(vid, groupe, couv_min, man, cpx, act_min, cpp, comm_min, jdelta, ens) as (values
('ref', 'ref', 80, false, false, 20, false, 20, 0, 'ref'),
('couv-', 'seuil', 70, false, false, 20, false, 20, 0, 'couv-'),
('couv+', 'seuil', 90, false, false, 20, false, 20, 0, 'couv+'),
('act-', 'seuil', 80, false, false, 10, false, 20, 0, 'act-'),
('act+', 'seuil', 80, false, false, 30, false, 20, 0, 'act+'),
('comm-', 'seuil', 80, false, false, 20, false, 10, 0, 'ref'),
('comm+', 'seuil', 80, false, false, 20, false, 30, 0, 'ref'),
('jmin-', 'seuil', 80, false, false, 20, false, 20, -2, 'ref'),
('jmin+', 'seuil', 80, false, false, 20, false, 20, 2, 'ref'),
('man', 'jours', 80, true, false, 20, false, 20, 0, 'man'),
('cpx', 'jours', 80, false, true, 20, false, 20, 0, 'cpx'),
('cpp', 'jours', 80, false, false, 20, true, 20, 0, 'cpp')),
vv as (select * from variantes where groupe in ('ref', 'seuil')),
fin as (select p.d0::date as d0, least(p.d1::date, ((now() at time zone 'Europe/Paris')::date - 1)) as d1 from params p),
jours as (
select g::date as dj, to_char(g::date, 'YYYY-MM-DD') as d,
(extract(epoch from (g::date::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t0,
(extract(epoch from ((g::date + 1)::timestamp at time zone 'Europe/Paris')) * 1000)::bigint as t1
from fin, generate_series(fin.d0, fin.d1, interval '1 day') g),
fen as (select taille, w0, w1, bool_or(sj) as in_sj from (select t.taille, g::date as w0, (g::date + t.taille - 1) as w1, true as sj from fin cross join params p cross join (values (7)) as t(taille) cross join lateral generate_series(fin.d0, fin.d1 - (t.taille - 1), make_interval(days => p.pas_sj)) g) z group by taille, w0, w1),
cibles as (select c from channels),
etat as (
select j.dj, j.d, j.t0, j.t1, k.c,
(j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000 as duree_s,
coalesce(dc.listened_s, 0) as ecoute_s
from jours j cross join cibles k
left join channels ch on ch.c = k.c
left join daily_coverage dc on dc.d = j.d and dc.c = k.c),
cpx as (select distinct m.d, u.c from daily_overlap_matrix m cross join params p cross join lateral (values (m.a), (m.b)) as u(c)
where m.d >= p.d0 and m.d <= p.d1 and m.d < p.cp_avant
and least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only) >= 10
and m.shared_viewers::numeric / nullif(least(m.shared_viewers + m.a_only, m.shared_viewers + m.b_only), 0) > 0.5),
etat2 as (
select e.dj, e.d, e.c, v.vid, v.groupe, v.act_min, v.cpp, v.comm_min, v.jdelta, v.ens,
case when e.duree_s <= 0 then 'non_suivi'
when e.ecoute_s * 100 < v.couv_min * e.duree_s then 'lac'
when exists (select 1 from marques m where m.d = e.d) then 'man'
else 'ok' end as statut,
(v.cpx and x.c is not null) as ecarte_cp, v.man as man_gardee
from etat e cross join vv v left join cpx x on x.d = e.d and x.c = e.c),
ok as (select * from etat2 where (statut = 'ok' or (statut = 'man' and man_gardee)) and not ecarte_cp),
paires as (select m.a, m.b from daily_overlap_matrix m cross join params p where m.d >= p.d0 and m.d <= p.d1 and m.shared_viewers >= (select min(comm_min) from vv) group by m.a, m.b),
pj as (select pa.a, pa.b, o1.vid, o1.ens, o1.groupe, o1.dj, o1.cpp, coalesce(m.shared_viewers, 0) as sh,
coalesce(m.shared_viewers, 0)::numeric / least(ra.unique_chatters, rb.unique_chatters) as v
from paires pa
join ok o1 on o1.c = pa.a join ok o2 on o2.c = pa.b and o2.dj = o1.dj and o2.vid = o1.vid
join daily_streamer_rollup ra on ra.d = o1.d and ra.c = pa.a and ra.unique_chatters >= o1.act_min
join daily_streamer_rollup rb on rb.d = o1.d and rb.c = pa.b and rb.unique_chatters >= o1.act_min
left join daily_overlap_matrix m on m.d = o1.d and m.a = pa.a and m.b = pa.b
where o1.vid = o1.ens),
pjf as (select pj.*, (to_char(pj.dj, 'YYYY-MM-DD') < p.cp_avant and pj.v > 0.5) as cp_paire from pj cross join params p),
pr as (select f.taille, f.w0, f.w1, x.ens, x.a, x.b, count(*) as n, percentile_cont(0.5) within group (order by x.sh::float8) as med_sh
from fen f join pjf x on x.dj between f.w0 and f.w1 and (x.groupe = 'ref' or f.in_sj) where not (x.cpp and x.cp_paire) group by f.taille, f.w0, f.w1, x.ens, x.a, x.b),
ec as (select f.taille, f.w0, f.w1, o.ens, o.c, count(*) as n from fen f join ok o on o.dj between f.w0 and f.w1 and (o.groupe = 'ref' or f.in_sj)
join daily_streamer_rollup r on r.d = o.d and r.c = o.c and r.unique_chatters >= o.act_min where o.vid = o.ens group by f.taille, f.w0, f.w1, o.ens, o.c),
par as (select v.vid, v.ens, v.comm_min, greatest(1, (case when p.jmin > 0 then p.jmin else ceil(f.taille / 2.0)::int end) + v.jdelta) as jm, f.taille, f.w0, f.w1
from vv v cross join params p cross join fen f where (v.groupe = 'ref' or f.in_sj)),
elig as (select par.vid, par.taille, par.w0, par.w1, par.jm, ec.c from par join ec on ec.ens = par.ens and ec.taille = par.taille and ec.w0 = par.w0 and ec.n >= par.jm),
sol as (select par.vid, par.taille, par.w0, par.w1, pr.a, pr.b from par join pr on pr.ens = par.ens and pr.taille = par.taille and pr.w0 = par.w0
where pr.n >= par.jm and round(pr.med_sh::numeric) >= par.comm_min),
tot as (select e.vid, e.taille, e.w0, count(*) as n_chaines from elig e group by e.vid, e.taille, e.w0),
nso as (select s.vid, s.taille, s.w0, count(*) as n_solides from sol s group by s.vid, s.taille, s.w0),
raw0 as (select e.taille, to_char(e.w0, 'YYYY-MM-DD') as w0, to_char(e.w1, 'YYYY-MM-DD') as w1, e.vid, e.c, e.jm as jmin,
(select count(*) from sol s where s.vid = e.vid and s.taille = e.taille and s.w0 = e.w0 and (s.a = e.c or s.b = e.c)) as degre,
t.n_chaines, coalesce(n.n_solides, 0) as n_solides
from elig e join tot t using (vid, taille, w0) left join nso n using (vid, taille, w0) cross join params p),
raw as (select e.ep as epreuve, r.* from raw0 r join variantes v on v.vid = r.vid cross join params p
join (values ('seuil')) e(ep) on (v.groupe <> 'ref' and e.ep = v.groupe)
or (v.groupe = 'ref' and ((e.ep = 'fen' and r.taille in (5, 7, 10) and (r.w0::date - p.d0::date) % p.pas = 0) or (e.ep <> 'fen' and r.taille = 7 and (r.w0::date - p.d0::date) % p.pas_sj = 0)))),
raw2 as (select epreuve, taille, w0, w1, vid, max(jmin) as jmin, max(n_chaines) as n_chaines, max(n_solides) as n_solides from raw group by epreuve, taille, w0, w1, vid),
cv as (
select 'S3'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, c as u, c as ca, null as cb,
(degre)::float8 as v, null::float8 as gv, null::float8 as dv1, null::float8 as dv2, jmin::float8 as jm,
'REL'::text as mode, false as reseau, false as sens, false as variation,
coalesce((degre) is not null and true and true, false) as ev, coalesce(jmin >= 7, false) as conf, (degre)::float8 as rk
from raw
union all
select 'S2'::text as serie, epreuve as ep, taille, w0::date as w0, w1::date as w1, vid, 'reseau' as u, null as ca, null as cb,
(case when n_chaines >= 2 then n_solides::float8 / (n_chaines * (n_chaines - 1) / 2.0) end)::float8 as v, null::float8 as gv, null::float8 as dv1, null::float8 as dv2, jmin::float8 as jm,
'REL'::text as mode, true as reseau, false as sens, false as variation,
coalesce((case when n_chaines >= 2 then n_solides::float8 / (n_chaines * (n_chaines - 1) / 2.0) end) is not null and true and true, false) as ev, coalesce(jmin >= 7, false) as conf, (case when n_chaines >= 2 then n_solides::float8 / (n_chaines * (n_chaines - 1) / 2.0) end)::float8 as rk
from raw2),
st0 as (select ch.c, round(avg(r.unique_chatters), 2)::float8 as moy
from jours j cross join channels ch
left join daily_coverage dc on dc.d = j.d and dc.c = ch.c
join daily_streamer_rollup r on r.d = j.d and r.c = ch.c
where (j.t1 - greatest(j.t0, coalesce(ch.added, j.t0))) > 0
and coalesce(dc.listened_s, 0) * 100 >= 80 * ((j.t1 - greatest(j.t0, coalesce(ch.added, j.t0)))::numeric / 1000)
and not exists (select 1 from marques m where m.d = j.d)
group by ch.c having count(*) >= 3),
st as (select c, moy, ntile(3) over (order by moy, c) as t from st0),
bd as (select max(moy) filter (where t = 1) as b1, max(moy) filter (where t = 2) as b2 from st),
evr as (select x.*, case when x.mu is null then null when x.mu <= bd.b1 then 1 when x.mu <= bd.b2 then 2 else 3 end as ut
from (select c.*, case when c.ca is null or sa.moy is null or (c.cb is not null and sb.moy is null) then null else least(sa.moy, coalesce(sb.moy, sa.moy)) end as mu
from cv c left join st sa on sa.c = c.ca left join st sb on sb.c = c.cb where c.ev) x cross join bd),
pp as (select a.serie, a.taille, a.mode, a.sens, a.u, a.ut, a.w0 as aw0, b.w0 as bw0, a.v as va, b.v as vb, a.rk as ra, b.rk as rb, a.conf as fa, b.conf as fb
from evr a join evr b on a.ep = 'fen' and b.ep = 'fen' and a.vid = 'ref' and b.vid = 'ref' and a.serie = b.serie and a.taille = b.taille and a.u = b.u and a.w0 < b.w0
and (case when a.variation then b.w0 - a.w0 <= 3 else a.w1 < b.w0 end)),
pps as (select pp.*, s.k as strate from pp cross join lateral (values (0), (case when pp.taille = 7 then pp.ut end)) as s(k) where s.k is not null),
d1 as (select serie, taille, strate, u, case when mode = 'PTS' then abs(va - vb) else case when va = vb then 0 when abs(va) + abs(vb) = 0 then 0 else abs(va - vb) / ((abs(va) + abs(vb)) / 2) end end as d, (fa and fb) as cf from pps),
fu as (select serie, taille, strate, u, percentile_cont(0.5) within group (order by d) as med, count(*) as np, count(*) filter (where cf) as npc from d1 group by serie, taille, strate, u),
fenr as (select serie, taille, strate, count(*) as n_unites, sum(np) as n_paires, sum(npc) as n_paires_conf, percentile_cont(0.5) within group (order by med) as ecart from fu group by serie, taille, strate),
mv as (select e.serie, s.k as strate, percentile_cont(0.5) within group (order by e.v) as mval
from evr e cross join lateral (values (0), (e.ut)) as s(k) where e.ep = 'fen' and e.vid = 'ref' and e.taille = 7 and s.k is not null group by e.serie, s.k),
q as (select pps.*, rank() over (partition by serie, taille, strate, aw0, bw0 order by ra) + (count(*) over (partition by serie, taille, strate, aw0, bw0, ra) - 1) / 2.0 as qa, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb) + (count(*) over (partition by serie, taille, strate, aw0, bw0, rb) - 1) / 2.0 as qb,
rank() over (partition by serie, taille, strate, aw0, bw0 order by ra desc) as rda, rank() over (partition by serie, taille, strate, aw0, bw0 order by rb desc) as rdb from pps),
op0 as (select serie, taille, strate, aw0, bw0, count(*) as n, bool_and(fa and fb) as allconf, corr(qa, qb) as rho0,
count(*) filter (where rda <= 10) as sza, count(*) filter (where rdb <= 10) as szb, count(*) filter (where rda <= 10 and rdb <= 10) as inter,
count(*) filter (where va <> 0 and vb <> 0) as nok, count(*) filter (where va <> 0 and vb <> 0 and sign(va) = sign(vb)) as same, bool_or(sens) as sens
from q group by serie, taille, strate, aw0, bw0),
op as (select op0.*, case when n >= (case when strate = 0 then (select ordre_n from params) else (select ordre_n_strate from params) end) then rho0 end as rho,
case when strate = 0 and n >= (select top_n from params) and sza <= 20 and szb <= 20 then inter::float8 / greatest(sza, szb) end as top,
case when sens and nok >= (select signe_n from params) then same::float8 / nok end as signe from op0),
ordr as (select serie, taille, strate, count(rho) as n_fenetres, count(*) filter (where rho is not null and allconf) as n_conf,
percentile_cont(0.5) within group (order by rho) as rho, min(rho) as rho_min,
percentile_cont(0.5) within group (order by top) as top, count(top) as n_top,
percentile_cont(0.5) within group (order by signe) as signe, count(signe) as n_signe from op group by serie, taille, strate),
rf as (select serie, ep, taille, w0, u, v, rk from cv where ev and vid = 'ref' and ep in ('seuil', 'jours')),
rfn as (select serie, ep, count(*) as n from rf group by serie, ep),
vr as (select c.serie, c.ep, c.vid, c.taille, c.w0, c.mode, rf.v as rv, c.v as vv, rf.rk as rrk, c.rk as vrk
from cv c join rf on rf.serie = c.serie and rf.ep = c.ep and rf.taille = c.taille and rf.w0 = c.w0 and rf.u = c.u
where c.ev and c.vid <> 'ref' and c.ep in ('seuil', 'jours')),
vd as (select vr.*, case when mode = 'PTS' then abs(rv - vv) else case when rv = vv then 0 when abs(rv) + abs(vv) = 0 then 0 else abs(rv - vv) / ((abs(rv) + abs(vv)) / 2) end end as d,
rank() over (partition by serie, ep, vid, taille, w0 order by rrk) + (count(*) over (partition by serie, ep, vid, taille, w0, rrk) - 1) / 2.0 as qx, rank() over (partition by serie, ep, vid, taille, w0 order by vrk) + (count(*) over (partition by serie, ep, vid, taille, w0, vrk) - 1) / 2.0 as qy from vr),
rw_ as (select serie, ep, vid, taille, w0, case when count(*) >= (select ordre_n from params) then corr(qx, qy) end as r from vd group by serie, ep, vid, taille, w0),
vs as (select distinct serie, ep, vid from cv where ep in ('seuil', 'jours') and vid <> 'ref'),
sr as (select vs.serie, vs.ep, vs.vid,
(select count(*) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as cellules,
(select percentile_cont(0.5) within group (order by d) from vd where vd.serie = vs.serie and vd.ep = vs.ep and vd.vid = vs.vid) as ecart,
coalesce((select n from rfn where rfn.serie = vs.serie and rfn.ep = vs.ep), 0) as ref_taille,
(select percentile_cont(0.5) within group (order by r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as rho_ref,
(select count(r) from rw_ where rw_.serie = vs.serie and rw_.ep = vs.ep and rw_.vid = vs.vid) as n_fenetres_rho
from vs)
select * from (
select ('fen')::text as mesure, (f.serie)::text as serie, ('fen')::text as epreuve, (f.taille)::int as taille, (f.strate)::int as strate, null::text as vid, null::text as reglage, (f.n_unites)::bigint as n_unites, (f.n_paires)::bigint as n_paires, (f.n_paires_conf)::bigint as n_paires_conf, (f.ecart)::float8 as ecart, (m.mval)::float8 as mediane_valeur, null::bigint as n_fenetres, null::bigint as n_conf, null::float8 as rho, null::float8 as rho_min, null::float8 as top, null::bigint as n_top, null::float8 as signe, null::bigint as n_signe, null::bigint as cellules, null::bigint as perdu, null::bigint as ref_taille, null::float8 as rho_ref, null::bigint as n_fenetres_rho, null::bigint as n0, null::bigint as n_bas, null::bigint as n_haut, null::float8 as borne_min, null::float8 as borne_max
from fenr f left join mv m on m.serie = f.serie and m.strate = f.strate and f.taille = 7
union all
select ('ordre')::text, (serie)::text, ('fen')::text, (taille)::int, (strate)::int, null, null, null, null, null, null, null, (n_fenetres)::bigint, (n_conf)::bigint, (rho)::float8, (rho_min)::float8, (top)::float8, (n_top)::bigint, (signe)::float8, (n_signe)::bigint, null, null, null, null, null, null, null, null, null, null
from ordr
union all
select (ep)::text, (serie)::text, (ep)::text, null, null, (vid)::text, null, null, null, null, (ecart)::float8, null, null, null, null, null, null, null, null, null, (cellules)::bigint, (ref_taille - cellules)::bigint, (ref_taille)::bigint, (rho_ref)::float8, (n_fenetres_rho)::bigint, null, null, null, null, null
from sr
) x
order by mesure, serie, epreuve, taille, strate, vid, reglage;
