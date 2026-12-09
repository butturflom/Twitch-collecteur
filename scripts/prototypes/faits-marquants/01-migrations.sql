-- Faits marquants, famille 1 : migrations massives (prototype, LECTURE SEULE)
-- ---------------------------------------------------------------------------
-- Question : à quel moment un groupe de viewers actifs du chat de A est-il passé chez B ?
-- Sources : switches (passage « écrit chez A, puis son message suivant chez B, moins de 3 h après »)
--           et presence (1er message f, dernier message l, à la minute). Rétention : 1 jour de présences
--           en plus du jour en cours, donc au mieux 2 jours complets. À lancer avant 00:00 UTC du surlendemain.
-- Heure d'un passage : 1er message du viewer chez B ce jour-là (approximation : un viewer qui fait
--           plusieurs allers-retours est daté à sa première arrivée).
-- Fenêtre : pour chaque paire (A, B), la fenêtre de 30 min qui contient le plus d'arrivées.
--
-- Seuils (fixés avant le passage du 10/12/2026) :
--   - au moins 20 viewers actifs arrivés chez B dans la fenêtre ;
--   - au moins 15 % des viewers actifs du chat de A.
-- Dénominateur, passage 1 : viewers actifs de A sur toute la journée.
-- Dénominateur, passage 2 (seul réglage, signalé) : viewers actifs de A autour de la fenêtre
--   (dernier message au plus 1 h avant son début, premier message avant sa fin).
-- Les deux sont calculés ci-dessous ; un fait = n30 >= 20 et n30 >= 0,15 × dénominateur.
-- Une paire avec un raid A → B dans ± 30 min est rangée dans la famille « raids » (colonne raids).
--
-- Limites constatées (voir le rapport) : chat partagé Twitch (les mêmes viewers écrivent sur toutes les
-- chaînes du groupe, faux passages en masse) ; dénominateur < numérateur quand A n'est plus en live ou
-- quand la fenêtre touche minuit (les présences sont découpées par jour de Paris).
--
-- Relancer : changer la date dans « params », puis exécuter tel quel (transaction en lecture seule).

begin transaction read only;
set local statement_timeout = '25s';

with params as (select '2026-12-09'::text as d),
sw as (select s.u, s.a, s.b from switches s, params where s.d = params.d),
arr as (
  select s.a, s.b,
    (select min(p.f) from presence p, params where p.u = s.u and p.c = s.b and p.d = params.d) as t
  from sw s
),
win as (
  select a, b, t,
    count(*) over (partition by a, b order by t range between current row and 1800000 following) as n30
  from arr where t is not null
),
best as (select distinct on (a, b) a, b, t as t0, n30 from win order by a, b, n30 desc, t),
cand as (select * from best where n30 >= 20)
select c.a, c.b, c.n30,
  (select count(distinct p.u) from presence p, params where p.c = c.a and p.d = params.d) as actifs_a_jour,
  (select count(distinct p.u) from presence p, params
     where p.c = c.a and p.d = params.d and p.l >= c.t0 - 3600000 and p.f <= c.t0 + 1800000) as actifs_a_fenetre,
  to_char(to_timestamp(c.t0 / 1000) at time zone 'Europe/Paris', 'HH24:MI') as debut_fenetre,
  (select count(*) from raid_events r
     where r.from_channel = c.a and r.to_channel = c.b and r.ts between c.t0 - 1800000 and c.t0 + 1800000) as raids,
  (select count(*) from snaps sn
     where sn.c = c.a and sn.live = 1 and sn.t between c.t0 + 1800000 and c.t0 + 3600000) as releves_live_a_apres
from cand c
order by c.n30 desc;

rollback;

-- Contrôle « chat partagé » d'un groupe de chaînes (aucune empreinte en sortie, que des comptes) :
-- begin transaction read only; set local statement_timeout = '15s';
-- with p as (select u, c from presence where d = '2026-12-08' and c in ('chaine1','chaine2','chaine3'))
-- select (select count(distinct u) from p) as reunion,
--        (select count(*) from (select u from p group by u having count(distinct c) = 3) x) as sur_toutes;
-- rollback;
