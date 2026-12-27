-- Overlap : schéma de la base du collecteur
-- À exécuter une fois dans le SQL Editor d'un projet Supabase dédié.
-- Les pseudos des viewers ne sont jamais stockés en clair : le collecteur les remplace
-- par une empreinte (hachage salé), qui suffit pour compter et croiser les audiences.

create sequence if not exists rev_seq;

create table if not exists presence (      -- qui a écrit, où, quel jour, sur quel jeu
  u text not null,                          -- empreinte du pseudo
  c text not null,                          -- chaîne
  d text not null,                          -- jour (AAAA-MM-JJ, heure de Paris)
  g text not null,                          -- jeu en cours
  f bigint not null,                        -- 1er message (ms, à la minute : arrondi par le collecteur 1.6.17 et par ingest depuis le 09/12/2026)
  l bigint not null,                        -- dernier message (ms, à la minute, comme f)
  n int not null default 0,                 -- nombre de messages
  rev bigint not null default nextval('rev_seq'),
  primary key (u, c, d, g)
);
create index if not exists presence_rev on presence (rev);
create index if not exists presence_d on presence (d);
-- 30/11/2026 : presence_c (c) est couvert par presence_c_d (c, d) et n'était jamais lu ; presence_c_d_idx (migration de phase 2) doublait
-- presence_c_d à l'identique. Retirés de la base le 30/11 (migration menage_index_doublons).
drop index if exists presence_c;
drop index if exists presence_c_d_idx;
create index if not exists presence_c_d on presence (c, d);
create index if not exists presence_c_g on presence (c, g);

create table if not exists minutes (       -- activité minute par minute
  c text not null, t bigint not null,
  m int not null, u int not null, g text not null,
  r int not null default 0, h int not null default 0, n int not null default 0, q int not null default 0,
  e jsonb not null default '[]',
  k jsonb not null default '{}',              -- types de messages (réaction, vague, question…)
  rev bigint not null default nextval('rev_seq'),
  primary key (c, t)
);
create index if not exists minutes_rev on minutes (rev);
create index if not exists minutes_g on minutes (g);

create table if not exists snaps (         -- relevés API : viewers et jeu
  c text not null, t bigint not null, live smallint not null, v int not null, g text not null,
  rev bigint not null default nextval('rev_seq'),
  primary key (c, t)
);
create index if not exists snaps_rev on snaps (rev);

create table if not exists events (        -- subs, subs offerts, bits, raids, 1ers messages
  id bigserial primary key,
  t bigint not null, c text not null, type text not null, frm text, n int not null default 1,
  rev bigint not null default nextval('rev_seq')
);
create index if not exists events_rev on events (rev);
-- La base en service garde deux restes d'anciennes migrations, absents d'une base neuve et sans danger (audit du 25/12/2026) : la contrainte
-- events_unique et l'index events_t_type_idx, tous deux encore utilisés par des lectures. Ne pas les supprimer sans mesurer.
-- 24/11/2026 : doublon exact (non unique) de la contrainte events_unique (t, c, type, frm), créé par migration_events_fix.sql. 9 Mo pour rien.
drop index if exists events_unique_idx;
create index if not exists events_t on events (t);
-- 30/11/2026 : events_c (c) est couvert par events_c_t (c, t) et n'était jamais lu. Retiré de la base le 30/11.
drop index if exists events_c;
create index if not exists events_c_t on events (c, t);

create table if not exists words (         -- compteurs d'emotes, de mots et d'ambiance par chaîne et par jour
  c text not null, d text not null,
  w jsonb not null default '{}', e jsonb not null default '{}',
  moods jsonb not null default '{"rire":0,"hype":0,"negatif":0,"question":0}',
  k jsonb not null default '{}',
  n int not null default 0,
  rev bigint not null default nextval('rev_seq'),
  primary key (c, d)
);
create index if not exists words_rev on words (rev);

create table if not exists vods (
  c text not null, id text not null, start bigint not null,
  rev bigint not null default nextval('rev_seq'),
  primary key (c, id)
);

create table if not exists chan_meta (     -- état d'une chaîne : followers, pub déclarée, réglages du chat (1 relevé par heure, ou à chaque changement)
  c text not null, t bigint not null,
  fol bigint,                               -- nombre de followers
  br smallint not null default 0,           -- pub déclarée (contenu de marque) : 1 = oui
  lab jsonb not null default '[]',          -- labels de contenu (jeu pour adultes, etc.)
  tg jsonb not null default '[]',           -- tags du stream
  lg text,                                  -- langue du stream
  cs jsonb not null default '{}',           -- chat : sl = mode lent (secondes), fo = followers seulement, su = abonnés seulement, em = emotes seulement, un = messages uniques
  rev bigint not null default nextval('rev_seq'),
  primary key (c, t)
);
create index if not exists chan_meta_rev on chan_meta (rev);

create table if not exists clips (         -- meilleurs clips d'une chaîne, calés sur le moment du live
  c text not null, id text not null,
  ts bigint not null,                       -- début du clip (ms)
  d real not null default 0,                -- durée (secondes)
  v int not null default 0,                 -- vues du clip
  ti text not null default '',              -- titre du clip
  ex smallint not null default 0,           -- 1 si le moment est exact (position dans le replay connue)
  rev bigint not null default nextval('rev_seq'),
  primary key (c, id)
);
create index if not exists clips_rev on clips (rev);
create index if not exists clips_ts on clips (c, ts);

create table if not exists ecoute (        -- périodes où le collecteur écoutait le chat de chaque chaîne (1.4)
  c text not null,
  s bigint not null,                        -- début (ms)
  e bigint not null,                        -- fin, prolongée toutes les 30 s tant que l'écoute continue (ms)
  rev bigint not null default nextval('rev_seq'),
  primary key (c, s)
);
create index if not exists ecoute_rev on ecoute (rev);

-- 26/12/2026 (D26-11, ticket 3) : périodes où le collecteur marchait mais n'écoutait PAS cette chaîne exprès, parce qu'elle était hors
-- ligne et que sa place servait à une autre. Une chaîne en direct sans place n'y est jamais notée : son chat manque vraiment. Un collecteur
-- arrêté n'écrit rien : la panne reste visible. Vide tant que le collecteur ne fait pas tourner les places.
create table if not exists ecoute_pause (
  c text not null,
  s bigint not null,                        -- début (ms)
  e bigint not null,                        -- fin, prolongée tant que la pause continue (ms)
  primary key (c, s)
);

create table if not exists switches (      -- changements de stream (1.5) : la même personne écrit chez a, puis son message suivant chez b, moins de 3 h après
  u text not null,                          -- empreinte du pseudo
  d text not null,                          -- jour (heure de Paris)
  a text not null,                          -- chaîne quittée
  b text not null,                          -- chaîne rejointe
  n int not null default 0,                 -- nombre de passages de a vers b ce jour-là
  rev bigint not null default nextval('rev_seq'),
  primary key (u, d, a, b)
);
create index if not exists switches_rev on switches (rev);
create index if not exists switches_d on switches (d);

create table if not exists channels (      -- liste des chaînes suivies, modifiable depuis le tableau de bord
  c text primary key check (c ~ '^[a-z0-9_]{2,25}$'),
  added bigint not null default (extract(epoch from now())*1000)::bigint
);
-- 26/12/2026 (passage à 1 000 chaînes, D26-11) : niveau de suivi. « coeur » : suivi complet, 100 au plus. « peripherie » : viewers, jeux et
-- lives, chat seulement selon les places d'écoute libres. actif = false : en pause, la chaîne reste dans la liste. Les chaînes déjà là
-- deviennent « coeur », actives. Rien ne lit encore ces colonnes : le collecteur et le tableau de bord suivent dans d'autres lots.
alter table channels add column if not exists niveau text not null default 'coeur' check (niveau in ('coeur', 'peripherie'));
alter table channels add column if not exists actif boolean not null default true;

create table if not exists collector_status (
  id int primary key default 1 check (id = 1),
  last_seen bigint, started bigint, tracked_ms bigint not null default 0,
  info jsonb not null default '{}', api text, version text
);
insert into collector_status (id) values (1) on conflict do nothing;

-- Mise à jour 1.1 (sans effet sur une base neuve)
alter table minutes add column if not exists k jsonb not null default '{}';
alter table words add column if not exists k jsonb not null default '{}';

-- Mise à jour 1.3 : taille de la base et durées de conservation, visibles dans le tableau de bord
alter table collector_status add column if not exists db_mb int;
alter table collector_status add column if not exists retention jsonb;

-- Réglages privés (jamais lisibles avec la clé publique) : empreinte du code du tableau de bord
create table if not exists private_settings (k text primary key, v text not null);

-- Mise à jour 1.3.1 : identifiants des lots déjà appliqués (un lot renvoyé après une réponse perdue n'est pas compté deux fois)
create table if not exists ingested_batches (id text primary key, at bigint not null);

-- ============================================================
-- NOUVEAUX TABLES DE ROLLUP (Étape 1)
-- ============================================================

-- Agrégats quotidiens de switches par paire de chaînes
-- Clé primaire composite (d, a, b) empêche la duplication lors de ré-exécutions
create table if not exists daily_switches_rollup (
  d text not null,                          -- jour (AAAA-MM-JJ, heure de Paris)
  a text not null,                          -- chaîne source
  b text not null,                          -- chaîne cible
  viewers int not null default 0,           -- viewers uniques ayant switché a→b
  switches int not null default 0,          -- nombre total de passages a→b
  organic_switch_count int not null default 0, -- switches naturels (non-raid)
  raid_switch_count int not null default 0,    -- switches liés à des raids
  primary key (d, a, b)
);
create index if not exists daily_switches_rollup_d on daily_switches_rollup (d);
create index if not exists daily_switches_rollup_a on daily_switches_rollup (a);
create index if not exists daily_switches_rollup_b on daily_switches_rollup (b);

-- Agrégats quotidiens par streamer
create table if not exists daily_streamer_rollup (
  d text not null,                          -- jour (AAAA-MM-JJ)
  c text not null,                          -- chaîne
  unique_chatters int not null default 0,   -- viewers uniques ce jour-là
  total_messages int not null default 0,    -- messages totaux
  minutes_live int not null default 0,      -- minutes en live
  peak_viewers int not null default 0,      -- pic de viewers
  avg_viewers int not null default 0,       -- viewers moyens
  primary key (d, c)
);
-- Viewers actifs DISTINCTS partis vers une autre chaîne suivie ce jour-là (27/11/2026), pour la fidélité du chat : la somme des
-- trajets comptait deux fois un viewer parti vers deux chaînes. null : journée agrégée avant l'ajout, ou sans « switches ».
alter table daily_streamer_rollup add column if not exists leavers int;
create index if not exists daily_streamer_rollup_d on daily_streamer_rollup (d);
create index if not exists daily_streamer_rollup_c on daily_streamer_rollup (c);

-- Matrice d'overlap quotidienne (paires de chaînes + viewers communs)
create table if not exists daily_overlap_matrix (
  d text not null,                          -- jour (AAAA-MM-JJ)
  a text not null,                          -- chaîne A
  b text not null,                          -- chaîne B (a < b pour éviter doublons)
  shared_viewers int not null default 0,    -- viewers ayant chaté sur les deux chaînes
  a_only int not null default 0,            -- viewers seulement sur A
  b_only int not null default 0,            -- viewers seulement sur B
  primary key (d, a, b)
);
create index if not exists daily_overlap_matrix_d on daily_overlap_matrix (d);
create index if not exists daily_overlap_matrix_a on daily_overlap_matrix (a);
create index if not exists daily_overlap_matrix_b on daily_overlap_matrix (b);

-- Esquisses HyperLogLog des viewers par chaîne et par jour (25/11/2026) : permettent de compter des viewers UNIQUES sur 7, 30 ou
-- 90 jours (Net Reach d'un roster, viewers uniques d'une chaîne) alors que « presence » ne garde qu'un jour. Des viewers uniques ne
-- s'additionnent pas d'un jour à l'autre ; deux esquisses, elles, se fusionnent (maximum registre par registre) et donnent la
-- réunion. 2 048 registres d'un octet (≈ 2 Ko par chaîne et par jour, ≈ 15 Mo pour 90 jours de 85 chaînes) : erreur type de 2,3 %.
-- Une esquisse ne contient aucune empreinte de viewer et ne permet pas de retrouver qui a écrit.
create table if not exists daily_hll (
  d text not null,                          -- jour (AAAA-MM-JJ, heure de Paris)
  c text not null,                          -- chaîne
  regs bytea not null,                      -- 2 048 octets : pour chaque seau, le plus grand rang observé (0 = seau vide)
  primary key (d, c)
);

-- Pic de viewers simultanés du réseau par jour (27/11/2026), toutes chaînes suivies ensemble. Le rollup par chaîne garde le pic de
-- chaque chaîne, à des heures différentes : leur somme n'est pas un pic. Calculé depuis « snaps » (voir build_daily_network_peak),
-- jamais purgé. Un jour sans ligne : relevés incomplets ou déjà purgés au moment du calcul.
create table if not exists daily_network_rollup (
  d text primary key,                       -- jour (AAAA-MM-JJ, heure de Paris)
  peak_viewers int not null,                -- plus grande somme des viewers d'un même passage de relevés
  peak_at bigint not null                   -- heure de ce passage (ms)
);

-- Historique des lives (27/11/2026, « résumé du live ») : une ligne par live et par chaîne, calculée depuis « snaps » (purgés après
-- quelques jours) par build_lives. Jamais purgée, comme les daily_* : environ 0,75 Mo par mois à 100 chaînes (≈ 250 octets par live,
-- index compris, mesuré avec un live par chaîne et par jour), soit 9 Mo par an. Aucune donnée de viewer.
create table if not exists lives (
  c text not null,                          -- chaîne
  s bigint not null,                        -- premier relevé en live (ms)
  e bigint not null,                        -- dernier relevé en live (ms)
  n int not null,                           -- nombre de relevés comptés
  vsum bigint not null,                     -- somme de leurs viewers (permet de prolonger la moyenne sans les anciens relevés)
  avg_v int not null,                       -- viewers moyens (arrondis)
  peak int not null,                        -- pic de viewers
  peak_at bigint not null,                  -- premier relevé au pic (ms)
  min_v int,                                -- minimum à partir de s + 10 min ; null si aucun relevé aussi tard
  games text[] not null,                    -- jeux distincts, dans l'ordre d'apparition
  start_known boolean not null,             -- début observé (voir build_lives)
  end_known boolean not null,               -- fin observée
  primary key (c, s)
);

-- Rosters (listes de chaînes groupées)
create table if not exists rosters (
  id bigserial primary key,
  name text not null unique,
  description text,
  created_at bigint not null default (extract(epoch from now())*1000)::bigint,
  updated_at bigint not null default (extract(epoch from now())*1000)::bigint
);

-- Chaînes membres d'un roster
create table if not exists roster_streamers (
  roster_id bigint not null references rosters(id) on delete cascade,
  c text not null,
  added_at bigint not null default (extract(epoch from now())*1000)::bigint,
  primary key (roster_id, c)
);
create index if not exists roster_streamers_c on roster_streamers (c);

-- Événements de raid
create table if not exists raid_events (
  id bigserial primary key,
  ts bigint not null,                       -- timestamp (ms)
  from_channel text not null,               -- chaîne qui raid
  to_channel text not null,                 -- chaîne raidée
  viewers int not null default 0,           -- nombre de viewers envoyés
  unique_raiders int not null default 0     -- viewers uniques ayant participé au raid
);
-- Contrainte unique pour l'idempotence : un raid d'une chaîne vers une autre à un timestamp donné n'est compté qu'une fois
create unique index if not exists raid_events_unique on raid_events (ts, from_channel, to_channel);
create index if not exists raid_events_ts on raid_events (ts);
create index if not exists raid_events_from on raid_events (from_channel);
create index if not exists raid_events_to on raid_events (to_channel);

-- Bilan des viewers d'un raid REÇU par une chaîne suivie (29/11/2026), calculé par build_raid_bilan depuis « snaps », « minutes » et
-- « ecoute » avant leur purge. Jamais purgé, comme les lives (et gardé de même quand une chaîne est retirée) : moins de 1 Mo par mois.
-- Aucune donnée de viewer.
-- Fenêtre : 15 min avant le raid, 30 min après. Les valeurs d'un bilan non complet sont partielles : ne pas les comparer.
create table if not exists raid_bilan (
  ts bigint not null,                       -- heure du raid (ms) : même clé que raid_events
  from_channel text not null,               -- chaîne qui raid
  to_channel text not null,                 -- chaîne raidée (suivie)
  viewers int not null,                     -- viewers annoncés par Twitch
  etat text not null check (etat in ('complet', 'pas_en_live_avant', 'live_coupe', 'releves_manquants', 'ecoute_incomplete')),
  nb_avant int not null,                    -- relevés en live dans les 15 min avant
  nb_apres int not null,                    -- relevés en live dans les 30 min après
  avant real,                               -- moyenne des viewers avant ; null sans relevé
  pic10 int,                                -- pic de viewers dans les 10 min après
  v30 int,                                  -- viewers vers +30 min (moyenne des relevés de +24 à +30 min)
  msg_min_avant real,                       -- messages par minute, 15 min avant (minute du raid exclue) ; null si écoute incomplète
  msg_min_apres real,                       -- messages par minute, 30 min après ; null si écoute incomplète
  autres_raids int not null,                -- autres raids reçus par la chaîne dans la fenêtre
  seuil real,                               -- bruit habituel : 90e centile de (pic 10 min - moyenne avant) sans raid ; null si temoins < 30
  temoins int not null,                     -- nombre d'instants témoins
  lisible boolean not null,                 -- hausse attribuable : complet, viewers >= 10 % de avant, pic10 - avant > seuil
  primary key (ts, from_channel, to_channel)
);
create index if not exists raid_bilan_to on raid_bilan (to_channel, ts);

-- Additionne deux dictionnaires de compteurs {"clé": nombre}
create or replace function jsonb_add_counts(a jsonb, b jsonb) returns jsonb
language sql immutable set search_path = public, pg_catalog as $$
  select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) from (
    select k, sum(v)::bigint as v from (
      select key as k, value::bigint as v from jsonb_each_text(coalesce(a, '{}'::jsonb))
      union all
      select key, value::bigint from jsonb_each_text(coalesce(b, '{}'::jsonb))
    ) s group by k
  ) t
$$;

-- Garde les N clés les plus fréquentes d'un dictionnaire de compteurs
create or replace function jsonb_top_counts(a jsonb, keep int) returns jsonb
language sql immutable set search_path = public, pg_catalog as $$
  select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) from (
    select key, value from jsonb_each(a) order by value::bigint desc limit keep
  ) t
$$;

-- Point d'entrée unique du collecteur : un lot d'incréments, appliqué en une transaction
create or replace function ingest(p jsonb) returns void
language plpgsql set search_path = public, pg_catalog as $$
begin
  if p ? 'batch' then -- lot déjà appliqué (réponse perdue, puis renvoi) : on l'ignore
    insert into ingested_batches (id, at) values (p->>'batch', (extract(epoch from now())*1000)::bigint) on conflict (id) do nothing;
    if not found then return; end if;
  end if;

  -- 09/12/2026 (L8, D2) : f et l sont arrondis à la minute (floor), pour couvrir aussi un ancien collecteur, la copie Docker non mise à jour
  -- et un en-attente.json d'avant la 1.6.17, qui envoient encore des millisecondes. La ligne déjà en base est arrondie dès qu'elle reçoit un
  -- nouveau lot ; les lignes qui n'en reçoivent plus ne sont pas réécrites (elles sont purgées en environ deux jours). events.t ne change pas.
  insert into presence (u, c, d, g, f, l, n)
    select x.u, x.c, x.d, x.g, (floor(x.f / 60000) * 60000)::bigint, (floor(x.l / 60000) * 60000)::bigint, x.n
    from jsonb_to_recordset(coalesce(p->'presence', '[]')) as x(u text, c text, d text, g text, f bigint, l bigint, n int)
  on conflict (u, c, d, g) do update set
    f = least((floor(presence.f / 60000) * 60000)::bigint, excluded.f), l = greatest((floor(presence.l / 60000) * 60000)::bigint, excluded.l),
    n = presence.n + excluded.n, rev = nextval('rev_seq');

  insert into minutes (c, t, m, u, g, r, h, n, q, e, k)
    select x.c, x.t, x.m, x.u, x.g, coalesce(x.r,0), coalesce(x.h,0), coalesce(x.n,0), coalesce(x.q,0), coalesce(x.e,'[]'), coalesce(x.k,'{}')
    from jsonb_to_recordset(coalesce(p->'minutes', '[]')) as x(c text, t bigint, m int, u int, g text, r int, h int, n int, q int, e jsonb, k jsonb)
  -- Une même minute arrive en deux morceaux quand le collecteur redémarre pendant cette minute : on additionne les
  -- compteurs, on recalcule les 3 emotes les plus utilisées sur les deux morceaux, et on garde le jeu s'il était connu.
  -- u (auteurs différents) ne peut pas s'additionner sans compter deux fois quelqu'un qui a écrit avant et après :
  -- on garde le plus grand des deux, une valeur un peu basse sur cette seule minute.
  on conflict (c, t) do update set
    m = minutes.m + excluded.m, u = greatest(minutes.u, excluded.u),
    r = minutes.r + excluded.r, h = minutes.h + excluded.h, n = minutes.n + excluded.n, q = minutes.q + excluded.q,
    e = (select coalesce(jsonb_agg(jsonb_build_array(top.k, top.v) order by top.v desc, top.k), '[]'::jsonb) from (
           select el.k, sum(el.v)::int as v from (
             select a->>0 as k, (a->>1)::int as v from jsonb_array_elements(minutes.e) a
             union all
             select b->>0, (b->>1)::int from jsonb_array_elements(excluded.e) b
           ) el group by el.k order by sum(el.v) desc, el.k limit 3
         ) top),
    g = case when minutes.g = '?' then excluded.g else minutes.g end,
    k = jsonb_add_counts(minutes.k, excluded.k),
    rev = nextval('rev_seq');

  insert into snaps (c, t, live, v, g)
    select x.c, x.t, x.live, x.v, x.g
    from jsonb_to_recordset(coalesce(p->'snaps', '[]')) as x(c text, t bigint, live smallint, v int, g text)
  on conflict (c, t) do nothing;

  insert into events (t, c, type, frm, n)
    select x.t, x.c, x.type, x.frm, x.n
    from jsonb_to_recordset(coalesce(p->'events', '[]')) as x(t bigint, c text, type text, frm text, n int);

  insert into words (c, d, w, e, moods, k, n)
    select x.c, x.d, coalesce(x.w,'{}'), coalesce(x.e,'{}'), coalesce(x.moods,'{}'), coalesce(x.k,'{}'), x.n
    from jsonb_to_recordset(coalesce(p->'words', '[]')) as x(c text, d text, w jsonb, e jsonb, moods jsonb, k jsonb, n int)
  on conflict (c, d) do update set
    w = case when (select count(*) from jsonb_object_keys(jsonb_add_counts(words.w, excluded.w))) > 1500
             then jsonb_top_counts(jsonb_add_counts(words.w, excluded.w), 600)
             else jsonb_add_counts(words.w, excluded.w) end,
    e = case when (select count(*) from jsonb_object_keys(jsonb_add_counts(words.e, excluded.e))) > 800
             then jsonb_top_counts(jsonb_add_counts(words.e, excluded.e), 300)
             else jsonb_add_counts(words.e, excluded.e) end,
    moods = jsonb_add_counts(words.moods, excluded.moods),
    k = jsonb_add_counts(words.k, excluded.k),
    n = words.n + excluded.n, rev = nextval('rev_seq');

  insert into vods (c, id, start)
    select x.c, x.id, x.start from jsonb_to_recordset(coalesce(p->'vods', '[]')) as x(c text, id text, start bigint)
  on conflict do nothing;

  insert into chan_meta (c, t, fol, br, lab, tg, lg, cs)
    select x.c, x.t, x.fol, coalesce(x.br, 0), coalesce(x.lab, '[]'), coalesce(x.tg, '[]'), x.lg, coalesce(x.cs, '{}')
    from jsonb_to_recordset(coalesce(p->'meta', '[]')) as x(c text, t bigint, fol bigint, br smallint, lab jsonb, tg jsonb, lg text, cs jsonb)
  on conflict (c, t) do nothing;

  insert into clips (c, id, ts, d, v, ti, ex)
    select x.c, x.id, x.ts, coalesce(x.d, 0), coalesce(x.v, 0), left(coalesce(x.ti, ''), 100), coalesce(x.ex, 0)
    from jsonb_to_recordset(coalesce(p->'clips', '[]')) as x(c text, id text, ts bigint, d real, v int, ti text, ex smallint)
  on conflict (c, id) do update set v = excluded.v, ts = excluded.ts, ex = excluded.ex, rev = nextval('rev_seq')
    where excluded.v > clips.v or excluded.ex > clips.ex;

  insert into ecoute (c, s, e)
    select x.c, x.s, x.e from jsonb_to_recordset(coalesce(p->'ecoute', '[]')) as x(c text, s bigint, e bigint)
  on conflict (c, s) do update set e = excluded.e, rev = nextval('rev_seq')
    where excluded.e > ecoute.e;

  insert into ecoute_pause (c, s, e) -- pauses voulues ; un collecteur d'avant les places tournantes n'envoie pas cette clé
    select x.c, x.s, x.e from jsonb_to_recordset(coalesce(p->'pauses', '[]')) as x(c text, s bigint, e bigint)
  on conflict (c, s) do update set e = excluded.e where excluded.e > ecoute_pause.e;

  insert into switches (u, d, a, b, n)
    select x.u, x.d, x.a, x.b, x.n from jsonb_to_recordset(coalesce(p->'switches', '[]')) as x(u text, d text, a text, b text, n int)
  on conflict (u, d, a, b) do update set n = switches.n + excluded.n, rev = nextval('rev_seq');

  if p ? 'status' then
    update collector_status set
      last_seen = (p->'status'->>'last_seen')::bigint,
      started = coalesce((p->'status'->>'started')::bigint, started),
      tracked_ms = tracked_ms + coalesce((p->'status'->>'tracked_inc')::bigint, 0),
      info = coalesce(p->'status'->'info', info),
      api = p->'status'->>'api',
      version = p->'status'->>'version',
      db_mb = coalesce((p->'status'->>'db_mb')::int, db_mb),
      retention = coalesce(p->'status'->'retention', retention)
    where id = 1;
  end if;
end $$;

-- Ménage : appelé toutes les heures par le collecteur.
-- 1.6.11 : durées réglables aussi pour les événements et les relevés de viewers (joursEvenements, joursReleves).
-- 1.6.12 : ménage PAR PAQUETS. Une seule instruction qui supprimait un jour entier de présences (plusieurs centaines de milliers de
--   lignes, trois index à mettre à jour) dépassait la limite de temps de l'API (« statement timeout », code 57014) : le ménage
--   échouait, la base ne se vidait plus et grossissait jusqu'aux 500 Mo de l'offre gratuite. Chaque appel supprime maintenant au plus
--   max_rows lignes par table et renvoie le nombre de lignes supprimées ; le collecteur le rappelle tant qu'il renvoie plus de 0.
--   (Un ancien collecteur qui l'appelle sans boucler garde un ménage correct, mais plus lent : max_rows lignes par table et par heure.)
-- 24/11/2026 : les index *_rev gonflent tout seuls. Chaque mise à jour d'une ligne (présence : à chaque envoi) lui donne un nouveau
--   rev, toujours plus grand ; la place libérée dans les vieilles pages de l'index n'est jamais réutilisée. presence_rev atteignait
--   90 Mo pour 470 000 lignes (10 Mo une fois reconstruit). Cette fonction reconstruit un index *_rev quand il pèse plus de 16 Mo ET
--   plus de 3 fois sa taille normale (environ 22 octets par ligne). Appelée à la fin de cleanup(), donc au plus une fois par heure ;
--   juste après une reconstruction l'index est petit, les appels suivants ne font rien. REINDEX bloque les écritures de la table
--   1 à 2 s ; lock_timeout évite d'attendre derrière un envoi en cours (on réessaiera à l'heure suivante). security definer : seul
--   le propriétaire des tables peut les réindexer, et service_role ne l'est pas.
create or replace function rebuild_bloated_rev_indexes() returns int
language plpgsql security definer set search_path = public, pg_catalog set lock_timeout = '3s' as $$
declare r record; n int := 0;
begin
  for r in
    select i.relname as idx, pg_relation_size(i.oid) as sz, t.reltuples
    from pg_index x join pg_class i on i.oid = x.indexrelid join pg_class t on t.oid = x.indrelid
    where t.relnamespace = 'public'::regnamespace and i.relname like '%\_rev'
  loop
    if r.sz > 16 * 1024 * 1024 and r.sz > 3 * greatest(r.reltuples, 0) * 22 then
      begin
        execute format('reindex index %I', r.idx);
        n := n + 1;
      exception when others then
        raise notice 'reindex % impossible : %', r.idx, sqlerrm; -- verrou pris, on réessaiera
      end;
    end if;
  end loop;
  return n;
end $$;

-- 09/12/2026 (L7b, stockage durable, option B) : même idée que rebuild_bloated_rev_indexes(), pour TOUS les index des quatre tables qui
--   grossissent (presence, events, clips, snaps), pas seulement ceux dont le nom finit par _rev. Mesure du 09/12 : 76 Mo d'index sur
--   presence (35 Mo le 05/12, juste après une reconstruction), 26 Mo sur events, 19 Mo sur clips, 8 Mo sur snaps. Cause supposée, non
--   mesurée : presence est mise à jour à chaque envoi (colonne rev : pas de mise à jour « HOT », donc une nouvelle entrée dans CHAQUE
--   index) puis vidée chaque jour par cleanup() ; la place libérée dans les pages d'un index btree n'est pas toujours réutilisée.
--   LISTE FERMÉE de tables, écrite dans la fonction : on ne réindexe pas au hasard toute la base (rollups, rosters, tables d'accès au
--   tableau de bord : aucune raison d'y toucher, et la reconstruction bloque les écritures de la table).
--   Appelée par pg_cron (job daily-index-rebuild*, scripts/cron_rollup.sql), JAMAIS par cleanup() : cleanup() a déjà souffert de délais
--   dépassés (57014, voir plus haut) et ne reçoit aucun travail lourd.
--   SEUIL : un index est reconstruit s'il pèse plus de min_mb Mo (8 par défaut : en dessous, le gain ne vaut pas le blocage) ET plus de
--   ratio fois (1,5 par défaut) sa taille normale estimée. Sans l'extension pgstattuple (absente en production), la taille normale
--   est estimée ainsi : lignes (le plus grand de pg_class.reltuples et du compteur n_live_tup de pg_stat_all_tables, plus à jour) x
--   taille d'une entrée (8 octets d'en-tête + largeur des colonnes de la clé, arrondie à 8, + 4 octets de pointeur ; largeur = taille
--   du type, ou largeur moyenne de pg_stats pour le texte, 32 à défaut) x 1,15 (remplissage des pages à 90 %, pages internes).
--   Essai PGlite (09/12) : un index sain atteint 1,0 à 1,3 fois cette estimation (clé aléatoire, comme presence_pkey) et jusqu'à 2 fois
--   quand les insertions tombent à beaucoup d'endroits (events_c_t, snaps_pkey, clips_ts) ; un index gonflé par les mises à jour de rev
--   et les suppressions atteint 8 à 70 fois. 1,5 attrape le gonflement modéré (presence : 76 Mo mesurés contre 35 reconstruits) quitte
--   à reconstruire de temps en temps un index sain de type (c, t) : coût faible (quelques secondes), aucun effet sur les données.
--   LIMITE : les index à valeurs très répétées (presence_c_d, presence_c_g, presence_d) sont compactés par la déduplication de btree
--   (PostgreSQL 13+) : leur taille réelle est très inférieure à l'estimation, un gonflement modeste y passe donc inaperçu ; ils sont
--   petits (moins de 2 Mo dans l'essai). Sans statistiques (reltuples < 0 et aucun compteur : table jamais analysée), l'index est ignoré.
--   Si une reconstruction nocturne ne fait pas maigrir l'index, le seuil est trop bas : taille avant et après dans un raise notice.
--   Un seul index à la fois, chacun dans son bloc : un échec (verrou pris, lock_timeout 3 s, index invalide) est noté par raise
--   notice, n'arrête pas les autres, et sera réessayé à la prochaine passe. EXCEPTION : « when others » n'attrape pas l'annulation par
--   statement_timeout (57014) : elle annule l'appel entier, reconstructions déjà faites comprises (rien n'est abîmé, rien n'est gardé).
--   Uniquement « reindex index » (pas concurrently : impossible dans une fonction) : aucun index n'est supprimé ni recréé, une
--   contrainte d'unicité (clé primaire) reste en place pendant la reconstruction.
--   POINT D'ATTENTION : reindex index pose un verrou qui bloque les écritures de la table (pas les lectures simples), et ce verrou
--   n'est relâché qu'à la fin de la transaction, donc à la fin de l'appel, pas à la fin de chaque index. Un seul appel sur toute la liste
--   garderait donc presence bloquée pendant la reconstruction de TOUS les index de l'appel. D'où only_table : le cron appelle la
--   fonction une fois par table, à quelques minutes d'écart, et chaque table n'est bloquée que le temps de ses propres index.
--   Effet sur le collecteur : l'envoi en cours attend, puis repart ; s'il échoue, le lot est gardé et renvoyé avec le même identifiant
--   (idempotent, rien de perdu ni de compté deux fois). Durée réelle du blocage sur 76 Mo d'index de presence : NON VÉRIFIÉE, à mesurer
--   en production (essai fait sur PGlite seulement : ni verrous réels ni pg_cron). Renvoie le nombre d'index reconstruits.
create or replace function rebuild_bloated_indexes(min_mb int default 8, only_table text default null, ratio float8 default 1.5) returns int
language plpgsql security definer set search_path = public, pg_catalog set lock_timeout = '3s' as $$
declare r record; n int := 0; apres bigint;
begin
  for r in
    select t.relname as tbl, i.relname as idx, i.oid as oid, pg_relation_size(i.oid) as sz,
           (greatest(t.reltuples, coalesce(s.n_live_tup, 0), 0)
            * (((8 + coalesce((
                  select sum(case when a.attlen > 0 then a.attlen else coalesce(st.avg_width, 32) end)
                  from unnest(x.indkey::int2[]) with ordinality as k(attnum, ord)
                  left join pg_attribute a on a.attrelid = t.oid and a.attnum = k.attnum
                  left join pg_stats st on st.schemaname = 'public' and st.tablename = t.relname and st.attname = a.attname
                  where k.ord <= x.indnkeyatts), 0) + 7) / 8) * 8 + 4)
            * 1.15)::float8 as normal
    from pg_index x
    join pg_class i on i.oid = x.indexrelid
    join pg_class t on t.oid = x.indrelid
    join pg_am am on am.oid = i.relam
    left join pg_stat_all_tables s on s.relid = t.oid
    where t.relnamespace = 'public'::regnamespace
      and t.relname = any (array['presence', 'events', 'clips', 'snaps'])
      and (only_table is null or t.relname = only_table)
      and am.amname = 'btree' and x.indisvalid
      and not (t.reltuples < 0 and coalesce(s.n_live_tup, 0) = 0)
    order by t.relname, pg_relation_size(i.oid) desc
  loop
    if r.sz > min_mb::bigint * 1024 * 1024 and r.sz > ratio * r.normal then
      begin
        execute format('reindex index %I.%I', 'public', r.idx);
        apres := pg_relation_size(r.oid);
        n := n + 1;
        raise notice 'reindex % (%) : % Mo -> % Mo', r.idx, r.tbl, round(r.sz / 1048576.0, 1), round(apres / 1048576.0, 1);
      exception when others then
        raise notice 'reindex % impossible : %', r.idx, sqlerrm; -- verrou pris, on réessaiera à la prochaine passe
      end;
    end if;
  end loop;
  return n;
end $$;

-- 09/12/2026 : durées par défaut ramenées à 7, 1, 3 et 3 jours (avant : 14, 21, 60, 30), les mêmes que celles du collecteur 1.6.15.
--   Le collecteur passe toujours ses quatre durées : ces défauts ne servent qu'à un appel écrit à la main ou à un très ancien collecteur.
drop function if exists cleanup(int, int);
drop function if exists cleanup(int, int, int, int);
create or replace function cleanup(days_minutes int default 7, days_presence int default 1,
                                   days_events int default 3, days_snaps int default 3,
                                   max_rows int default 100000) returns bigint
language plpgsql set search_path = public, pg_catalog as $$
declare
  now_ms bigint := (extract(epoch from now())*1000)::bigint;
  day_pres text := to_char(now() - make_interval(days => days_presence), 'YYYY-MM-DD');
  day_words text := to_char(now() - interval '30 days', 'YYYY-MM-DD');
  k bigint; total bigint := 0;
begin
  with x as (delete from minutes where ctid in (select ctid from minutes where t < now_ms - days_minutes::bigint*86400000 limit max_rows) returning 1) select count(*) into k from x; total := total + k;
  with x as (delete from presence where ctid in (select ctid from presence where d < day_pres limit max_rows) returning 1) select count(*) into k from x; total := total + k;
  with x as (delete from switches where ctid in (select ctid from switches where d < day_pres limit max_rows) returning 1) select count(*) into k from x; total := total + k; -- même durée que les présences
  with x as (delete from snaps where ctid in (select ctid from snaps where t < now_ms - days_snaps::bigint*86400000 limit max_rows) returning 1) select count(*) into k from x; total := total + k;
  with x as (delete from events where ctid in (select ctid from events where t < now_ms - days_events::bigint*86400000 limit max_rows) returning 1) select count(*) into k from x; total := total + k;
  with x as (delete from words where ctid in (select ctid from words where d < day_words limit max_rows) returning 1) select count(*) into k from x; total := total + k;
  with x as (delete from vods where ctid in (select ctid from vods where start < now_ms - 30::bigint*86400000 limit max_rows) returning 1) select count(*) into k from x; total := total + k;
  with x as (delete from chan_meta where ctid in (select ctid from chan_meta where t < now_ms - 60::bigint*86400000 limit max_rows) returning 1) select count(*) into k from x; total := total + k;
  with x as (delete from clips where ctid in (select ctid from clips where ts < now_ms - 30::bigint*86400000 limit max_rows) returning 1) select count(*) into k from x; total := total + k;
  with x as (delete from ecoute where ctid in (select ctid from ecoute where e < now_ms - 60::bigint*86400000 limit max_rows) returning 1) select count(*) into k from x; total := total + k;
  with x as (delete from ecoute_pause where ctid in (select ctid from ecoute_pause where e < now_ms - 60::bigint*86400000 limit max_rows) returning 1) select count(*) into k from x; total := total + k;
  with x as (delete from ingested_batches where ctid in (select ctid from ingested_batches where at < now_ms - 3::bigint*86400000 limit max_rows) returning 1) select count(*) into k from x; total := total + k;
  -- Index *_rev gonflés : voir rebuild_bloated_rev_indexes(). Pas de reconstruction si cette passe a supprimé des lignes : le
  -- collecteur va rappeler cleanup() et l'index serait reconstruit avant la fin du ménage.
  if total = 0 then perform rebuild_bloated_rev_indexes(); end if;
  return total;
end $$;

-- Taille de la base en Mo (l'offre gratuite de Supabase s'arrête à 500 Mo)
create or replace function db_size_mb() returns int
language sql stable set search_path = public, pg_catalog as $$
  select (pg_database_size(current_database()) / 1048576)::int
$$;

-- 09/12/2026 (L8, D3) : purge des mots rares. Le collecteur 1.6.17 filtre déjà la FORME des mots (adresses, e-mails, identifiants) ; un mot
--   dit une ou deux fois dans la journée sur une chaîne est celui qui peut désigner quelqu'un (pseudo écrit sans @, nom, numéro). Cette
--   fonction retire de words.w les mots dont le compteur est inférieur à min_count (3 par défaut), SEULEMENT sur les jours terminés :
--   d <= aujourd'hui (heure de Paris) - keep_days, avec keep_days >= 1, donc jamais le jour en cours. Pendant la journée les comptes
--   restent exacts (un mot à 1 par envoi de 5 minutes peut atteindre 100 dans la journée : on ne peut pas filtrer à l'ingestion).
--   Ne touche NI e (emotes), NI moods, NI k, NI n. Ne réécrit QUE les lignes qui changent (le « exists » du where) : un second appel
--   renvoie 0, et la nuit suivante ne réécrit presque rien, ce qui évite de regonfler l'index words_rev (voir rebuild_bloated_indexes).
--   Une ligne modifiée reçoit un nouveau rev : le tableau de bord la retélécharge et remplace sa copie.
--   Le PREMIER appel rattrape tout l'historique (30 jours, durée de conservation de words) : c'est le « rattrapage unique ».
--   Appelée par pg_cron (job purge-rare-words, scripts/cron_rollup.sql), JAMAIS par cleanup() : cleanup() a déjà souffert de délais
--   dépassés (57014) et ne reçoit aucun travail supplémentaire. Renvoie le nombre de lignes modifiées.
--   Un w qui n'est pas un objet JSON (null JSON, tableau) est ignoré. Les blocs en retard (envoi tardif après une longue panne) peuvent
--   réintroduire des mots rares dans un jour déjà purgé : la passe de la nuit suivante les retire (elle revoit tous les jours terminés).
create or replace function purge_rare_words(min_count int default 3, keep_days int default 1) returns int
language plpgsql security definer set search_path = public, pg_catalog set lock_timeout = '3s' as $$
declare n int;
begin
  update words x set
    w = (select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) from jsonb_each(x.w) e where e.value::bigint >= min_count),
    rev = nextval('rev_seq')
  where x.d <= to_char((now() at time zone 'Europe/Paris') - make_interval(days => greatest(keep_days, 1)), 'YYYY-MM-DD')
    and case when jsonb_typeof(x.w) = 'object'
             then exists (select 1 from jsonb_each(x.w) e where e.value::bigint < min_count)
             else false end;
  get diagnostics n = row_count;
  return n;
end $$;

-- Code du tableau de bord : le collecteur l'enregistre (empreinte seulement) au démarrage
-- 09/12/2026 (L8, D4) : un code de moins de 16 caractères est refusé (avant : aucun contrôle de longueur, le code était enregistré puis refusé
--   en silence à la lecture). Un code généré par le collecteur en fait 16 (12 octets en base64url, 96 bits). Erreur 22023, sans écriture.
--   check_board_code (lecture) applique le même plancher. Passage en plpgsql : un « raise » n'existe pas en SQL simple.
create or replace function set_board_code(code text) returns void
language plpgsql set search_path = public, pg_catalog as $$
begin
  if code is null or length(code) < 16 then
    raise exception 'code trop court : 16 caractères au moins' using errcode = '22023';
  end if;
  insert into private_settings (k, v) values ('board_code', encode(sha256(convert_to(code, 'UTF8')), 'hex'))
  on conflict (k) do update set v = excluded.v;
end $$;

-- ---------- Limite des essais du code (anti force brute) ----------
-- Posée directement en base le 30/11/2026 (docs/SECURITE-SUPABASE-2026-11-30.md), écrite ici le 04/12 d'après un relevé en lecture seule.
-- Les corps de record_board_code_attempt, check_board_code, board_ok, add_channels, remove_channels et flows_by_day sont ceux de la base à
-- l'octet près, d'où leur écriture sur une seule ligne : les reformater change leur empreinte (md5 de pg_proc.prosrc).
-- Les écritures (record_board_code_attempt) sont séparées de la vérification (check_board_code) : cette dernière sert aussi aux lectures,
-- qui tournent en transaction en lecture seule (erreur 25006 sinon). Conséquence : seuls les échecs d'add_channels et de remove_channels
-- sont comptés ; une adresse bloquée est ensuite refusée partout.
-- Dix échecs en 15 minutes bloquent l'adresse 30 minutes. L'adresse n'est gardée que sous forme d'empreinte SHA-256.
create table if not exists board_code_attempts (
  ip_hash text primary key,                          -- empreinte de l'adresse d'origine
  window_started timestamptz not null default now(), -- début de la fenêtre de 15 minutes
  attempts integer not null default 0,               -- échecs dans la fenêtre
  blocked_until timestamptz                          -- fin du blocage ; null : pas de blocage
);
alter table board_code_attempts enable row level security; -- aucune règle : invisible pour les clés de l'API
revoke all on board_code_attempts from public, anon, authenticated, service_role; -- reposé en fin de script (« grant all on all tables »)

create or replace function record_board_code_attempt(code text) returns boolean
language plpgsql security definer set search_path = public, pg_catalog as $$ DECLARE headers json; ip_raw text; ip_key text; n integer; blocked timestamptz; BEGIN headers:=nullif(current_setting('request.headers',true),'')::json; ip_raw:=coalesce(nullif(headers->>'cf-connecting-ip',''),nullif(headers->>'x-real-ip',''),nullif(split_part(coalesce(headers->>'x-forwarded-for',''),',',1),''),'unknown'); ip_key:=encode(sha256(convert_to(ip_raw,'UTF8')),'hex'); SELECT blocked_until INTO blocked FROM public.board_code_attempts WHERE ip_hash=ip_key; IF blocked>now() THEN RETURN false; END IF; IF code IS NOT NULL AND length(code)>=8 AND EXISTS(SELECT 1 FROM public.private_settings s WHERE s.k='board_code' AND s.v=encode(sha256(convert_to(code,'UTF8')),'hex')) THEN DELETE FROM public.board_code_attempts WHERE ip_hash=ip_key; RETURN true; END IF; INSERT INTO public.board_code_attempts(ip_hash,window_started,attempts,blocked_until) VALUES(ip_key,now(),1,NULL) ON CONFLICT(ip_hash) DO UPDATE SET window_started=CASE WHEN public.board_code_attempts.window_started<=now()-interval '15 minutes' OR public.board_code_attempts.blocked_until<=now() THEN now() ELSE public.board_code_attempts.window_started END, attempts=CASE WHEN public.board_code_attempts.window_started<=now()-interval '15 minutes' OR public.board_code_attempts.blocked_until<=now() THEN 1 ELSE public.board_code_attempts.attempts+1 END,blocked_until=CASE WHEN public.board_code_attempts.window_started<=now()-interval '15 minutes' OR public.board_code_attempts.blocked_until<=now() THEN NULL ELSE public.board_code_attempts.blocked_until END; SELECT attempts INTO n FROM public.board_code_attempts WHERE ip_hash=ip_key; IF n>=10 THEN UPDATE public.board_code_attempts SET blocked_until=now()+interval '30 minutes' WHERE ip_hash=ip_key; END IF; RETURN false; END; $$;
revoke all on function record_board_code_attempt(text) from public, anon, authenticated, service_role; -- appel interne seulement

-- 09/12/2026 (L8, D4) : check_board_code (donc board_ok, qui l'appelle) exige 16 caractères au moins (avant : 8). Seul « >=8 » devient
--   « >=16 » : le reste du corps reste celui de la base, à l'octet près (nouvelle empreinte md5 à consigner : SUIVI.md §6 bis).
--   record_board_code_attempt (ci-dessus) garde « >=8 » : son corps n'est pas touché (décision du lot). Conséquence : un code de 8 à 15
--   caractères déjà enregistré avant L8 passe encore add_channels / remove_channels mais plus les lectures ; set_board_code ne peut plus
--   en enregistrer de nouveau. Les remplacer (voir LISEZMOI.md).
-- Avant le 30/11, check_board_code ne renvoyait rien (void) et levait une erreur. « create or replace » ne change pas un type de retour :
-- on supprime l'ancienne fonction seulement dans ce cas (aucune donnée en jeu), ses droits sont reposés juste après.
do $$ begin
  if exists (select 1 from pg_proc where oid = to_regprocedure('public.check_board_code(text)') and prorettype <> 'boolean'::regtype) then
    drop function if exists public.check_board_code(text);
  end if;
end $$;
create or replace function check_board_code(code text) returns boolean
language sql stable security definer set search_path = public, pg_catalog as $$ SELECT code IS NOT NULL AND length(code)>=16 AND EXISTS(SELECT 1 FROM public.private_settings s WHERE s.k='board_code' AND s.v=encode(sha256(convert_to(code,'UTF8')),'hex')) AND NOT EXISTS(SELECT 1 FROM public.board_code_attempts a WHERE a.ip_hash=encode(sha256(convert_to(coalesce(nullif((nullif(current_setting('request.headers',true),'')::json)->>'cf-connecting-ip',''),nullif((nullif(current_setting('request.headers',true),'')::json)->>'x-real-ip',''),split_part(coalesce((nullif(current_setting('request.headers',true),'')::json)->>'x-forwarded-for',''),',',1),'unknown'),'UTF8')),'hex') AND a.blocked_until>now()) $$;
revoke all on function check_board_code(text) from public, anon, authenticated, service_role; -- appel interne seulement

-- 09/12/2026 (L8) : purge du limiteur d'essais. La table garde, par adresse (empreinte SHA-256 non salée), la fenêtre de 15 minutes
--   du dernier échec : sans purge, une adresse qui échoue et ne réussit jamais y reste indéfiniment (seul un succès supprime la ligne).
--   service_role n'a AUCUN droit sur cette table (voir plus haut) et cleanup() n'est pas security definer : un « delete » dans cleanup()
--   la ferait échouer entière (42501). D'où une fonction à part, security definer, appelée par pg_cron (job purge-board-attempts).
--   Supprime les lignes dont la fenêtre a commencé il y a plus de `hours` heures ET dont le blocage est fini ou absent : un blocage en
--   cours (blocked_until dans le futur) n'est jamais supprimé. Supprimer une telle ligne ne change pas le limiteur : record_board_code_attempt
--   repart de zéro quand la fenêtre de 15 minutes est terminée. `hours` est plafonné par le bas à 1 : une valeur plus faible effacerait des
--   fenêtres encore actives et remettrait à zéro des compteurs d'essais en cours. Renvoie le nombre de lignes supprimées.
create or replace function purge_board_code_attempts(hours int default 24) returns int
language plpgsql security definer set search_path = public, pg_catalog set lock_timeout = '3s' as $$
declare n int;
begin
  delete from board_code_attempts
   where window_started < now() - make_interval(hours => greatest(hours, 1))
     and (blocked_until is null or blocked_until <= now());
  get diagnostics n = row_count;
  return n;
end $$;

-- ---------- Lecture protégée par le code du tableau de bord (25/11/2026) ----------
-- Avant : la clé publique (qui se trouve dans le navigateur) lisait toutes les tables. Maintenant : une ligne n'est lisible que si la
-- requête porte l'en-tête « x-board-code » avec le code du tableau (celui de config.json, « codeTableau », déjà posé en base par le
-- collecteur sous forme d'empreinte). Le navigateur envoie l'en-tête tout seul quand le code est saisi dans Réglages.
-- Sans code ou avec un mauvais code : zéro ligne, sans erreur. Le collecteur (clé secrète) et les tâches cron ne passent pas par ces règles.
-- Définie ici, avant les fonctions et les politiques qui l'appellent : flows_by_day ne se créait pas sur une base neuve (29/11/2026).
create or replace function board_ok() returns boolean
language sql stable security definer set search_path = public, pg_catalog as $$ SELECT coalesce(public.check_board_code(nullif((nullif(current_setting('request.headers',true),'')::json)->>'x-board-code','')),false) $$;
revoke all on function board_ok() from public, authenticated;
grant execute on function board_ok() to anon, service_role;

-- Ajout / retrait de chaînes depuis le tableau de bord : seulement avec le code (100 chaînes « coeur » au maximum depuis le 26/12/2026 ;
-- la périphérie a son propre plafond, plus bas).
-- Mauvais code ou adresse bloquée : renvoie 0 SANS erreur (une erreur annulerait le comptage de l'échec). Liste de plus de 100 : erreur 22023.
create or replace function add_channels(code text, list text[]) returns int
language plpgsql security definer set search_path = public, pg_catalog as $$ DECLARE n int; BEGIN IF NOT public.record_board_code_attempt(code) THEN RETURN 0; END IF; IF list IS NULL THEN RETURN 0; END IF; IF cardinality(list)>100 THEN RAISE EXCEPTION 'liste trop longue (100 maximum)' USING errcode='22023'; END IF; INSERT INTO public.channels(c) SELECT s.x FROM (SELECT DISTINCT lower(trim(x)) AS x FROM unnest(list) AS x) s WHERE s.x~'^[a-z0-9_]{2,25}$' AND NOT EXISTS(SELECT 1 FROM public.channels WHERE channels.c=s.x) LIMIT greatest(0,100-(SELECT count(*) FROM public.channels WHERE niveau='coeur')) ON CONFLICT DO NOTHING; GET DIAGNOSTICS n=row_count; RETURN n; END; $$;

create or replace function remove_channels(code text, list text[]) returns int
language plpgsql security definer set search_path = public, pg_catalog as $$ DECLARE n int; BEGIN IF NOT public.record_board_code_attempt(code) THEN RETURN 0; END IF; IF list IS NULL THEN RETURN 0; END IF; IF cardinality(list)>100 THEN RAISE EXCEPTION 'liste trop longue (100 maximum)' USING errcode='22023'; END IF; DELETE FROM public.channels WHERE c=ANY(SELECT lower(trim(x)) FROM unnest(list) AS x WHERE x~'^[a-z0-9_]{2,25}$'); GET DIAGNOSTICS n=row_count; RETURN n; END; $$;

-- Périphérie (26/12/2026, D26-11) : mêmes règles que ci-dessus (code du tableau, 0 sans erreur sur un mauvais code, 100 noms par envoi).
-- Plafond : clé « peripherie_max » de private_settings, 900 au plus. Absente ou illisible : 0, donc aucune chaîne de périphérie possible
-- tant que ce réglage n'est pas posé à la main dans le SQL Editor. Le baisser ne retire aucune chaîne déjà là.
create or replace function periphery_max() returns int
language sql stable security definer set search_path = public, pg_catalog as $$
  select coalesce((select least(v::int, 900) from private_settings where k = 'peripherie_max' and v ~ '^[0-9]{1,4}$'), 0)
$$;

-- Chaînes de périphérie, aujourd'hui (26/12/2026, D26-11, ticket 4). « Le réseau » reste le cœur : les calculs de nuit qui additionnent
-- toutes les chaînes ('*', pic du réseau, répartition des viewers) les laissent de côté, sinon les courbes monteraient le jour où l'on
-- suit plus de chaînes. Tableau vide sans périphérie : résultats inchangés. Une chaîne non écoutée garde ses viewers et ses lives (lives,
-- daily_games) ; son chat n'a pas de ligne ou reste null, jamais un zéro.
create or replace function peripherie() returns text[]
language sql stable set search_path = public, pg_catalog as $$
  select coalesce(array_agg(c), '{}') from channels where niveau = 'peripherie'
$$;

-- Ajoute des chaînes en périphérie, dans la limite des places. Une chaîne déjà suivie, quel que soit son niveau, n'est pas touchée.
create or replace function add_periphery_channels(code text, list text[]) returns int
language plpgsql security definer set search_path = public, pg_catalog as $$
declare n int;
begin
  if not record_board_code_attempt(code) then return 0; end if;
  if list is null then return 0; end if;
  if cardinality(list) > 100 then raise exception 'liste trop longue (100 maximum)' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('channels:niveau')); -- deux envois en même temps ne dépassent pas le plafond
  insert into channels (c, niveau)
    select s.x, 'peripherie' from (select distinct lower(trim(x)) as x from unnest(list) as x) s
    where s.x ~ '^[a-z0-9_]{2,25}$' and not exists (select 1 from channels where channels.c = s.x)
    order by s.x
    limit greatest(0, periphery_max() - (select count(*) from channels where niveau = 'peripherie'))
  on conflict do nothing;
  get diagnostics n = row_count;
  return n;
end $$;

-- Change le niveau (new_level) ou la pause (new_active) de chaînes déjà suivies ; null : inchangé. Renvoie le nombre de lignes changées.
-- Un changement de niveau qui dépasserait un plafond est refusé en entier (erreur 22023, rien n'est écrit).
create or replace function set_channels_level(code text, list text[], new_level text default null, new_active boolean default null) returns int
language plpgsql security definer set search_path = public, pg_catalog as $$
declare n int; k int; places int;
begin
  if not record_board_code_attempt(code) then return 0; end if;
  if list is null then return 0; end if;
  if cardinality(list) > 100 then raise exception 'liste trop longue (100 maximum)' using errcode = '22023'; end if;
  if new_level is not null and new_level not in ('coeur', 'peripherie') then raise exception 'niveau inconnu' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('channels:niveau'));
  update channels set niveau = coalesce(new_level, niveau), actif = coalesce(new_active, actif)
   where c in (select lower(trim(x)) from unnest(list) as x)
     and (niveau, actif) is distinct from (coalesce(new_level, niveau), coalesce(new_active, actif));
  get diagnostics n = row_count;
  if new_level is not null and n > 0 then
    places := case new_level when 'coeur' then 100 else periphery_max() end;
    select count(*) into k from channels where niveau = new_level;
    if k > places then raise exception 'plus assez de places (% au maximum)', places using errcode = '22023'; end if;
  end if;
  return n;
end $$;

-- ============================================================
-- PROCÉDURE DE ROLLUP QUOTIDIENNE
-- ============================================================

-- Pic de viewers simultanés d'UNE journée terminée (heure de Paris), toutes chaînes ensemble (27/11/2026). Le collecteur donne le même
-- horodatage à tous les relevés d'un passage (pollStreams) : on additionne les viewers par « t », puis on garde le plus grand total.
-- Rien n'est écrit si les relevés du jour ont pu être purgés, même en partie. Il faut les deux : le début du jour est plus récent que
-- la limite de conservation annoncée par le collecteur (joursReleves), et un relevé d'avant ce jour est encore en base (cleanup()
-- supprime les plus anciens d'abord à l'échelle des heures : la limite n'a donc pas entamé la journée, même si la durée a été
-- rallongée depuis). Conséquences : avec joursReleves = 1 le calcul de nuit arrive trop tard et ne remplit rien ; la toute première
-- journée de collecte n'est pas calculée. Rejouable : une valeur ne peut que monter (des relevés arrivés en retard), jamais baisser.
create or replace function build_daily_network_peak(target_date date) returns void
language plpgsql set search_path = public, pg_catalog as $$
declare
  t0 bigint := (extract(epoch from (target_date::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  t1 bigint := (extract(epoch from ((target_date + 1)::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  keep numeric := (select (retention->>'snaps')::numeric from collector_status where id = 1);
  peri text[] := peripherie();
begin
  if target_date >= (now() at time zone 'Europe/Paris')::date then return; end if; -- journée pas terminée
  if keep is not null and t0 < extract(epoch from now())*1000 - keep*86400000 then return; end if;
  if not exists (select 1 from snaps where t < t0) then return; end if;
  insert into daily_network_rollup (d, peak_viewers, peak_at)
  select to_char(target_date, 'YYYY-MM-DD'), sum(v), t from snaps where t >= t0 and t < t1 and live = 1 and c <> all (peri)
  group by t order by sum(v) desc, t limit 1
  on conflict (d) do update set peak_viewers = excluded.peak_viewers, peak_at = excluded.peak_at
    where excluded.peak_viewers > daily_network_rollup.peak_viewers;
end $$;

-- Rattrapage à l'exécution de ce script : les journées terminées encore entières dans « snaps » et pas encore calculées. Une journée
-- déjà calculée n'est pas reprise ; une journée entamée par le ménage est refusée par la fonction.
select build_daily_network_peak(m.d0 + i)
from (select (to_timestamp(min(t) / 1000.0) at time zone 'Europe/Paris')::date as d0 from snaps) m
cross join lateral generate_series(0, (now() at time zone 'Europe/Paris')::date - m.d0 - 1) as i
where not exists (select 1 from daily_network_rollup r where r.d = to_char(m.d0 + i, 'YYYY-MM-DD'));

-- Construit « lives » depuis tous les relevés encore en base (27/11/2026). Sans notion de jour : un live qui passe minuit reste un seul.
-- DÉFINITION (le tableau de bord calcule la même chose de son côté : garder les deux alignés)
--   live       : relevés live=1 consécutifs d'une chaîne ; coupé par un relevé live=0 ou un trou de plus de 10 minutes.
--   début observé : le relevé précédent de la chaîne n'est pas live=1 (sinon c'est un trou en plein live), ET l'une des deux preuves
--                que le collecteur tournait juste avant s (liveRuns, dans app/src/legacy/legacy.js, applique les mêmes) :
--                a. il écoutait le chat de la chaîne sans interruption de s - 10 min à s - 1 min (table « ecoute »), et les relevés en
--                   base remontent à plus de 10 minutes avant s (au bord de la purge, un long live paraîtrait commencer là) ;
--                b. le relevé précédent de la chaîne est live=0 et un relevé (de n'importe quelle chaîne) date de moins de 10 min.
--                Le live=0 seul ne prouve rien : écrit à la fin du live précédent (et au démarrage du collecteur), il peut dater de
--                plusieurs jours, et le collecteur a pu s'arrêter ensuite. S'il a été purgé, la preuve « a » suffit.
--                Limites : API Twitch en panne alors que le chat est écouté, ou chaîne retirée puis remise pendant son live (b).
--   fin observée : un relevé live=0 de la chaîne suit e à 10 minutes près.
-- REJOUABLE, sans doublon, et un live déjà connu n'est jamais remplacé par une version tronquée par le ménage :
--   le calcul remplace les lignes qu'il couvre en entier avec au moins autant de relevés (live qui a continué, relevés arrivés en
--   retard) ; sinon (début déjà purgé) il ne fait qu'ajouter à la ligne connue les relevés postérieurs à sa fin.
-- Lancée par run_daily_overlap_rollup (chaque nuit). Avec joursReleves = 1 ou 2, des nuits sans calcul font perdre des lives.
create or replace function build_lives() returns void
language plpgsql set search_path = public, pg_catalog as $$
declare
  dix constant bigint := 600000;            -- 10 minutes en ms
  r record; o record; x record;
  oldest bigint := (select min(t) from snaps);
  nb int; kn bigint; inside boolean; ksk boolean; kek boolean; starts bigint[];
begin
  if not pg_try_advisory_xact_lock(hashtext('lives')) then return; end if;
  for r in
    with polls as (select q.t, lag(q.t) over (order by q.t) as pt from (select distinct t from snaps) q),
    a as (select c, t, live, v, g, lag(live) over w as pl, lag(t) over w as pt, lead(live) over w as nl, lead(t) over w as nt
          from snaps window w as (partition by c order by t)),
    b as (select a.*, count(*) filter (where a.pl is distinct from 1 or a.t - a.pt > dix) over (partition by a.c order by a.t) as grp
          from a where a.live = 1),
    m as (select b.*, min(b.t) over (partition by b.c, b.grp) as s0 from b),
    seg as (select c, s0 as s, max(t) as e, count(*)::int as n, sum(v)::bigint as vsum, max(v) as peak,
                   (array_agg(t order by v desc, t))[1] as peak_at, min(v) filter (where t >= s0 + dix) as min_v,
                   (array_agg(pl order by t))[1] as pl, (array_agg(nl order by t desc))[1] as nl, (array_agg(nt order by t desc))[1] as nt
            from m group by c, s0),
    gm as (select y.c, y.s0 as s, array_agg(y.g order by y.f, y.g) as games
           from (select c, s0, g, min(t) as f from m group by c, s0, g) y group by y.c, y.s0)
    select seg.*, gm.games,
           seg.pl is distinct from 1 and (
             (oldest < seg.s - dix and exists (select 1 from ecoute h where h.c = seg.c and h.s <= seg.s - dix and h.e >= seg.s - 60000))
             or coalesce(seg.pl = 0 and seg.s - polls.pt <= dix, false)) as sk,
           coalesce(seg.nl = 0 and seg.nt - seg.e <= dix, false) as ek
    from seg join gm on gm.c = seg.c and gm.s = seg.s join polls on polls.t = seg.s
    order by seg.c, seg.s
  loop
    -- lignes déjà connues qui sont ce live : elles le chevauchent, ou il continue une ligne restée sans fin observée
    select count(*), coalesce(sum(l.n), 0), coalesce(bool_and(l.s >= r.s and l.e <= r.e), true),
           coalesce(bool_or(l.start_known and l.s = r.s), false), coalesce(bool_or(l.end_known and l.e = r.e), false),
           array_agg(l.s order by l.e desc)
      into nb, kn, inside, ksk, kek, starts
    from lives l
    where l.c = r.c and l.s <= r.e
      and (l.e >= r.s or (not l.end_known and r.s - l.e <= dix
           and not exists (select 1 from snaps z where z.c = l.c and z.t > l.e and z.t < r.s and z.live = 0)));

    if inside and r.n >= kn then
      -- version complète. Rien à réécrire si la ligne est déjà la même. Un début ou une fin observés le restent, même quand le
      -- relevé qui le prouvait a été purgé depuis.
      if nb = 1 and r.n = kn and exists (select 1 from lives l where l.c = r.c and l.s = r.s and l.e = r.e
                                         and l.start_known >= r.sk and l.end_known >= r.ek) then continue; end if;
      delete from lives l where l.c = r.c and l.s = any(starts);
      insert into lives (c, s, e, n, vsum, avg_v, peak, peak_at, min_v, games, start_known, end_known)
      values (r.c, r.s, r.e, r.n, r.vsum, round(r.vsum::numeric / r.n), r.peak, r.peak_at, r.min_v, r.games, r.sk or ksk, r.ek or kek);
    else
      -- version tronquée : on prolonge la dernière ligne connue avec les seuls relevés postérieurs à sa fin
      select * into o from lives l where l.c = r.c and l.s = starts[1];
      continue when r.e < o.e;
      select count(*)::int as n, coalesce(sum(z.v), 0)::bigint as vsum, max(z.v) as peak,
             (array_agg(z.t order by z.v desc, z.t))[1] as peak_at, min(z.v) filter (where z.t >= o.s + dix) as min_v
        into x
      from snaps z where z.c = r.c and z.t > o.e and z.t <= r.e and z.live = 1;
      continue when x.n = 0 and o.end_known >= r.ek;
      update lives l set
        e = r.e, n = o.n + x.n, vsum = o.vsum + x.vsum, avg_v = round((o.vsum + x.vsum)::numeric / (o.n + x.n)),
        peak = greatest(o.peak, x.peak), peak_at = case when x.peak > o.peak then x.peak_at else o.peak_at end,
        min_v = least(o.min_v, x.min_v),
        games = o.games || array(select y.g from (select z.g, min(z.t) as f from snaps z
                                   where z.c = r.c and z.t > o.e and z.t <= r.e and z.live = 1 group by z.g) y
                                 where y.g <> all (o.games) order by y.f, y.g),
        end_known = r.ek or (o.end_known and r.e = o.e)
      where l.c = o.c and l.s = o.s;
    end if;
  end loop;
end $$;

-- Rattrapage à l'exécution de ce script : les lives dont les relevés sont encore en base.
select build_lives();

-- Remplit « raid_bilan » (29/11/2026). Renvoie le nombre de bilans écrits ou réécrits.
-- DÉFINITIONS
--   raids      : reçus par une chaîne suivie ; doublons écartés (même paire, même nombre de viewers, à moins d'1 s).
--   calculable : toute la fenêtre est après le plus ancien détail gardé (relevés et minutes), et le dernier signe de vie du
--                collecteur est à plus de 35 min du raid (30 min de fenêtre + 5 min de marge pour le détail pas encore arrivé).
--   complet    : au moins 5 relevés en live avant et 10 après, aucun relevé hors live dans les 30 min après, et chat écouté au
--                moins 44 minutes sur 45. Sinon la première cause : pas en live avant, live coupé, relevés manquants, écoute.
--   témoins    : sur la même chaîne, un instant toutes les 10 min parmi les relevés en base, en live (5 relevés avant, 4 dans les
--                10 min après, sans coupure), sans raid reçu de 30 min avant à 10 min après. seuil = 90e centile de
--                (pic des 10 min après - moyenne des 15 min avant) ; il en faut au moins 30, sinon pas de seuil (jamais lisible).
-- REJOUABLE : un bilan complet n'est plus jamais recalculé. Un bilan incomplet est recalculé tant que sa fenêtre est entière
--   (détail arrivé en retard), puis reste tel quel : après la purge, rien n'est réécrit.
-- Lancée par run_daily_overlap_rollup (chaque nuit). Avec joursReleves = 1, environ une heure de raids par jour est perdue.
create or replace function build_raid_bilan() returns int
language plpgsql set search_path = public, pg_catalog as $$
declare
  avant_ms constant bigint := 900000;       -- 15 minutes
  apres_ms constant bigint := 1800000;      -- 30 minutes
  pic_ms constant bigint := 600000;         -- 10 minutes, aussi le pas des instants témoins
  marge constant bigint := 300000;          -- 5 minutes
  min_temoins constant int := 30;
  vu bigint; smin bigint; mmin bigint; lim bigint; ecrits int;
begin
  if not pg_try_advisory_xact_lock(hashtext('raid_bilan')) then return 0; end if;
  select s.last_seen into vu from collector_status s where s.id = 1;
  select min(t) into smin from snaps;
  select min(t) into mmin from minutes;
  if vu is null or smin is null or mmin is null then return 0; end if;
  lim := greatest(smin, mmin);              -- plus ancien instant couvert par les relevés ET les minutes

  with r0 as (
    select e.ts, e.from_channel as f, e.to_channel as tc, e.viewers as v,
           lag(e.ts) over (partition by e.from_channel, e.to_channel, e.viewers order by e.ts) as prev
    from raid_events e where e.ts >= lim - 1000
  ),
  r as (select ts, f, tc, v from r0 where prev is null or ts - prev >= 1000),
  cand as (
    select r.* from r
    where r.ts - avant_ms >= lim and r.ts <= vu - apres_ms - marge
      and exists (select 1 from channels ch where ch.c = r.tc)
      and not exists (select 1 from raid_bilan b where b.ts = r.ts and b.from_channel = r.f and b.to_channel = r.tc and b.etat = 'complet')
  ),
  tem as (
    select h.tc, count(*)::int as nt, percentile_cont(0.9) within group (order by b.pic - a.av) as p90
    from (select distinct tc from cand) h
    cross join generate_series(((lim + avant_ms + pic_ms - 1) / pic_ms) * pic_ms, vu - pic_ms - marge, pic_ms) as g(t)
    cross join lateral (
      select count(*) as nb, avg(s.v) as av from snaps s
      where s.c = h.tc and s.t >= g.t - avant_ms and s.t < g.t and s.live = 1) a
    cross join lateral (
      select count(*) filter (where s.live = 1) as na, bool_or(s.live = 0) as coupe, max(s.v) filter (where s.live = 1) as pic
      from snaps s where s.c = h.tc and s.t > g.t and s.t <= g.t + pic_ms) b
    where a.nb >= 5 and b.na >= 4 and not b.coupe
      and not exists (select 1 from raid_events x where x.to_channel = h.tc and x.ts >= g.t - apres_ms and x.ts <= g.t + pic_ms)
    group by h.tc
  ),
  m as (
    select k.ts, k.f, k.tc, k.v, a.nb, a.av, b.na, b.pic10, b.v30, coalesce(b.coupe, false) as coupe, ec.ms as ecoute_ms,
           coalesce(mm.mb, 0) / 15.0 as mav, coalesce(mm.ma, 0) / 30.0 as map,
           (select count(*) from r x where x.tc = k.tc and (x.ts, x.f) <> (k.ts, k.f)
              and x.ts >= k.ts - avant_ms and x.ts <= k.ts + apres_ms)::int as autres
    from cand k
    cross join lateral (
      select count(*)::int as nb, avg(s.v) as av from snaps s
      where s.c = k.tc and s.t >= k.ts - avant_ms and s.t < k.ts and s.live = 1) a
    cross join lateral (
      select count(*) filter (where s.live = 1)::int as na,
             max(s.v) filter (where s.live = 1 and s.t <= k.ts + pic_ms) as pic10,
             avg(s.v) filter (where s.live = 1 and s.t > k.ts + 1440000) as v30,
             bool_or(s.live = 0) as coupe
      from snaps s where s.c = k.tc and s.t > k.ts and s.t <= k.ts + apres_ms) b
    cross join lateral (  -- temps réellement écouté dans la fenêtre : sépare « zéro message » de « pas écouté »
      select coalesce(sum(upper(x) - lower(x)), 0) as ms
      from unnest((select range_agg(int8range(h.s, h.e)) from ecoute h
                   where h.c = k.tc and h.e > k.ts - avant_ms and h.s < k.ts + apres_ms)
                  * int8multirange(int8range(k.ts - avant_ms, k.ts + apres_ms))) x) ec
    cross join lateral (  -- la minute du raid est exclue des deux côtés
      select sum(mi.m) filter (where mi.t < (k.ts / 60000) * 60000) as mb,
             sum(mi.m) filter (where mi.t > (k.ts / 60000) * 60000) as ma
      from minutes mi where mi.c = k.tc
        and mi.t >= (k.ts / 60000) * 60000 - avant_ms and mi.t <= (k.ts / 60000) * 60000 + apres_ms) mm
  ),
  q as (
    select m.*, case when m.nb >= 5 and m.na >= 10 and not m.coupe and m.ecoute_ms >= 2640000 then 'complet'
                     when m.nb < 5 then 'pas_en_live_avant'
                     when m.coupe then 'live_coupe'
                     when m.na < 10 then 'releves_manquants'
                     else 'ecoute_incomplete' end as etat,
           coalesce(tem.nt, 0) as nt, case when tem.nt >= min_temoins then tem.p90 end as seuil
    from m left join tem on tem.tc = m.tc
  )
  insert into raid_bilan as rb (ts, from_channel, to_channel, viewers, etat, nb_avant, nb_apres, avant, pic10, v30,
                                msg_min_avant, msg_min_apres, autres_raids, seuil, temoins, lisible)
  select q.ts, q.f, q.tc, q.v, q.etat, q.nb, q.na, q.av, q.pic10, round(q.v30),
         case when q.ecoute_ms >= 2640000 then q.mav end, case when q.ecoute_ms >= 2640000 then q.map end,
         q.autres, q.seuil, q.nt,
         coalesce(q.etat = 'complet' and q.v >= 0.1 * q.av and q.pic10 - q.av > q.seuil and q.pic10 > q.av, false)
  from q
  on conflict (ts, from_channel, to_channel) do update set
    viewers = excluded.viewers, etat = excluded.etat, nb_avant = excluded.nb_avant, nb_apres = excluded.nb_apres,
    avant = excluded.avant, pic10 = excluded.pic10, v30 = excluded.v30,
    msg_min_avant = excluded.msg_min_avant, msg_min_apres = excluded.msg_min_apres,
    autres_raids = excluded.autres_raids, seuil = excluded.seuil, temoins = excluded.temoins, lisible = excluded.lisible
  where rb.etat <> 'complet';
  get diagnostics ecrits = row_count;
  return ecrits;
end $$;

-- Rattrapage à l'exécution de ce script : les raids dont le détail est encore en base.
select build_raid_bilan();

-- Agrège UNE journée (heure de Paris) dans daily_switches_rollup, daily_streamer_rollup et daily_overlap_matrix, et calcule le pic
-- du réseau (daily_network_rollup). Quand la journée est la veille, met aussi à jour l'historique des lives (build_lives) et le
-- bilan des raids reçus (build_raid_bilan).
-- Rejouable : chaque table est vidée pour ce jour puis remplie (pas de reste si une paire disparaît).
-- Lancée chaque nuit par pg_cron (scripts/cron_rollup.sql) pour la veille, AVANT que cleanup() ne supprime les présences de ce
-- jour : avec joursPresence = 1, la veille reste en base jusqu'au lendemain soir (cleanup garde d >= aujourd'hui - 1, en UTC).
-- 24/11/2026 : réécrite. L'ancienne version ne pouvait pas tourner : variable « d » homonyme des colonnes (erreur « ambiguous »),
--   conversion bigint → timestamp invalide pour les raids, auto-jointure de presence sur le seul jour (≈ 10^10 lignes), jointures
--   presence × minutes × snaps qui multipliaient les messages, et suppression des présences > 48 h qui court-circuitait la rétention
--   réglée dans config.json (c'est le rôle de cleanup(), plus de suppression ici).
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
  -- relevé de followers du jour (table daily_followers) : lu dans chan_meta, indépendant de la présence ; isolé, comme le bilan des
  -- raids. Une journée pas encore terminée est ignorée par la fonction elle-même.
  begin
    perform build_daily_followers(target_date);
  exception when others then raise warning 'followers du % impossibles : %', jour, sqlerrm;
  end;
  -- couverture d'écoute du jour (table daily_coverage) : lue dans ecoute, indépendante de la présence ; isolée, comme les followers.
  -- Une journée pas encore terminée est ignorée par la fonction elle-même.
  begin
    perform build_daily_coverage(target_date);
  exception when others then raise warning 'couverture d''écoute du % impossible : %', jour, sqlerrm;
  end;
  -- jour déjà purgé par cleanup() : on garde le rollup existant au lieu de l'écraser par du vide (backfill sur une longue période).
  -- Participation, modération et événements ne dépendent pas de la présence : ils se recalculent quand même, tant que leur détail existe.
  -- La modération et les événements sont isolés : leur échec ne doit pas annuler le reste de la nuit (les présences ne sont gardées qu'un jour).
  if not exists (select 1 from presence where presence.d = jour) then
    perform build_daily_participation(target_date);
    begin
      perform build_daily_moderation(target_date);
    exception when others then raise warning 'modération du % impossible : %', jour, sqlerrm;
    end;
    begin
      perform build_daily_events(target_date);
    exception when others then raise warning 'événements du % impossibles : %', jour, sqlerrm;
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

  -- 6. Événements (colonnes ev_*) : lit événements et minutes ; isolés eux aussi.
  begin
    perform build_daily_events(target_date);
  exception when others then raise warning 'événements du % impossibles : %', jour, sqlerrm;
  end;
end $$;

-- Participation par chaîne et par jour (04/12/2026) : de quoi refaire le bloc « Participation » de la Vue d'ensemble sur une période,
-- sans le détail brut. Que des sommes, aucune identité. Même définition que participation() dans legacy.js : une minute compte comme
-- « en live » si un relevé live existe entre 2 min 30 avant elle et 30 s après ; le temps de live se compte en tranches de 2 min.
-- QUAND LES live_* SONT ÉCRITS (04/12/2026, relecture). cleanup() purge relevés et minutes par horodatage glissant et par lots : une journée
-- peut n'en garder qu'une partie, et un vieux relevé peut traîner d'un lot à l'autre. Il faut tout ce qui suit :
--   1. la journée a des relevés ;
--   2. son début est plus récent que la plus courte des durées annoncées par le collecteur pour les relevés et les minutes
--      (collector_status.retention ; condition ignorée tant qu'il n'a rien annoncé) ;
--   3. il reste un relevé et une minute d'avant ce jour (la purge ne l'a donc pas entamé, même si la durée a été rallongée depuis) ;
--   4. chaîne par chaîne, une journée déjà calculée n'est jamais remplacée par moins de relevés live ou moins de messages en live.
-- Sinon les live_* gardent leur valeur (null s'ils n'ont jamais été calculés). Pour imposer un total plus bas : remettre d'abord les live_*
-- de la journée à null, ce qui n'a de sens que si son détail est encore entier.
-- CAS LIMITES, qui restent null : la première journée d'une installation neuve ; la première journée après un arrêt du collecteur assez
-- long pour que le ménage ait tout supprimé avant elle ; toutes les journées avec joursReleves ou joursDetailMinute = 1 (le calcul de nuit
-- arrive après le début de la purge). NON DÉTECTÉ, sur une journée jamais calculée et entamée : un vieux relevé et une vieille minute
-- traînent encore ET la durée annoncée ne la protège plus (durée rallongée depuis, ou purge lancée à la main avec des durées plus courtes).
-- kind_* : words se purge par jour (d plus vieux que 30 jours) ; sans aucun mot du jour, les kind_* gardent leur valeur.
-- Une chaîne absente d'une source qui existe ce jour-là compte bien 0 : elle n'a eu aucun relevé live, ou aucun mot.
alter table daily_streamer_rollup add column if not exists live_snaps int;      -- relevés live du jour
alter table daily_streamer_rollup add column if not exists live_vsum bigint;    -- somme de leurs viewers
alter table daily_streamer_rollup add column if not exists live_min int;        -- minutes de live (tranches de 2 min couvertes × 2)
alter table daily_streamer_rollup add column if not exists live_writers bigint; -- somme des auteurs distincts par minute, minutes de live
alter table daily_streamer_rollup add column if not exists live_msgs bigint;    -- messages des minutes de live
alter table daily_streamer_rollup add column if not exists kind_react int;      -- messages de réaction (re, va)
alter table daily_streamer_rollup add column if not exists kind_inter int;      -- messages d'interaction (ad, co)
alter table daily_streamer_rollup add column if not exists kind_total int;      -- tous les types de messages (words.k)

create or replace function build_daily_participation(target_date date) returns void
language plpgsql set search_path = public, pg_catalog as $$
declare
  jour text := to_char(target_date, 'YYYY-MM-DD');
  t0 bigint := (extract(epoch from (target_date::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  t1 bigint := (extract(epoch from ((target_date + 1)::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  -- plus courte des deux durées (en jours) ; least() ignore un null, et rend null si le collecteur n'a rien annoncé
  keep numeric := (select least((retention->>'snaps')::numeric, (retention->>'minutes')::numeric) from collector_status where id = 1);
begin
  -- live_* : journée encore entière dans le détail (conditions 1 à 3 ci-dessus)
  if exists (select 1 from snaps where t >= t0 and t < t1)
     and (keep is null or t0 >= extract(epoch from now())*1000 - keep*86400000)
     and exists (select 1 from snaps where t < t0)
     and exists (select 1 from minutes where t < t0) then
    with sn as (select c, count(*)::int as n, sum(v)::bigint as vs, (count(distinct (t / 120000)) * 2)::int as mins
                from snaps where t >= t0 and t < t1 and live = 1 group by c),
         mi as (select m.c, sum(m.u)::bigint as w, sum(m.m)::bigint as msgs
                from minutes m
                where m.t >= t0 and m.t < t1
                  and exists (select 1 from snaps s where s.c = m.c and s.live = 1 and s.t between m.t - 150000 and m.t + 30000)
                group by m.c),
         nv as (select q.c, coalesce(sn.n, 0) as n, coalesce(sn.vs, 0) as vs, coalesce(sn.mins, 0) as mins,
                       coalesce(mi.w, 0) as w, coalesce(mi.msgs, 0) as msgs
                from daily_streamer_rollup q left join sn on sn.c = q.c left join mi on mi.c = q.c
                where q.d = jour)
    update daily_streamer_rollup r set
      live_snaps = nv.n, live_vsum = nv.vs, live_min = nv.mins, live_writers = nv.w, live_msgs = nv.msgs
    from nv
    where r.d = jour and r.c = nv.c
      and (r.live_snaps is null or (nv.n >= r.live_snaps and nv.msgs >= r.live_msgs)); -- condition 4
  end if;
  -- kind_* : seulement si des mots existent pour ce jour
  if exists (select 1 from words w0 where w0.d = jour) then
    with kd as (select w.c, sum(e.value::int)::int as total,
                       sum(case when e.key in ('re', 'va') then e.value::int else 0 end)::int as react,
                       sum(case when e.key in ('ad', 'co') then e.value::int else 0 end)::int as inter
                from words w, jsonb_each_text(w.k) e
                where w.d = jour and jsonb_typeof(w.k) = 'object' group by w.c) -- 11/12/2026 : une ligne dont k n'est pas un objet JSON (« "{}" » en texte) faisait planter la nuit
    update daily_streamer_rollup r set
      kind_react = coalesce((select kd.react from kd where kd.c = r.c), 0),
      kind_inter = coalesce((select kd.inter from kd where kd.c = r.c), 0),
      kind_total = coalesce((select kd.total from kd where kd.c = r.c), 0)
    where r.d = jour;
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

-- ============================================================
-- Résumés quotidiens des événements et des followers (11/12/2026 ; arbitrages A1 et A2 de ETUDE-STATISTIQUE.md, décidés le 11/12)
-- ============================================================
-- Les événements ne sont gardés que 3 jours (cleanup) et les relevés de followers 60 jours glissants : sans résumé, abonnements, bits,
-- premiers messages et followers perdent leur historique. Que des compteurs par chaîne et par jour, aucune identité, jamais purgés.
-- Cette section est complète à elle seule (tables, droits, fonctions, rattrapage) : elle peut être rejouée sans le reste du fichier, mais
-- la fonction run_daily_overlap_rollup (plus haut) doit être rejouée avec elle, car c'est elle qui appelle les deux fonctions de la nuit.
--
-- A1. Événements : quatre colonnes de daily_streamer_rollup, comme la modération (mêmes lectures par chaîne et par jour, même ligne,
-- mêmes règles d'écriture). Une table à part n'apporterait qu'une jointure de plus. Mêmes types que dans le collecteur et que legacy.js
-- (somme de n par type) : sub = abonnements et réabonnements (n = 1) ; gift = abonnements offerts (n = le nombre offert) ; bits = somme
-- des bits des messages ; first = premiers messages (balise first-msg de Twitch). Les raids ne sont pas ici : ils ont raid_events.
-- null = inconnu (journée dont les événements étaient déjà purgés, ou jamais calculée) ; 0 = mesuré à zéro.
-- QUAND UNE JOURNÉE EST ÉCRITE : les conditions 1, 2, 3 et 5 de la modération (voir build_daily_moderation). La condition 4 (le relevé
-- avait commencé) est sans objet : ces quatre types sont relevés depuis les premières versions du collecteur. Et la journée doit être
-- terminée (jour de Paris), ce qui évite de figer un total partiel.
-- L'historique commence donc avec cette fonction : les journées dont les événements étaient déjà purgés restent null.
-- NON COMPTÉ : une chaîne sans aucune présence ce jour-là n'a pas de ligne dans daily_streamer_rollup (un abonnement dans un chat muet,
-- par exemple). Limite identique à celle de la modération.
alter table daily_streamer_rollup add column if not exists ev_sub int;           -- abonnements et réabonnements du jour
alter table daily_streamer_rollup add column if not exists ev_gift int;          -- abonnements offerts du jour
alter table daily_streamer_rollup add column if not exists ev_bits bigint;       -- bits du jour (somme)
alter table daily_streamer_rollup add column if not exists ev_first int;         -- premiers messages du jour

create or replace function build_daily_events(target_date date) returns void
language plpgsql set search_path = public, pg_catalog as $$
declare
  jour text := to_char(target_date, 'YYYY-MM-DD');
  t0 bigint := (extract(epoch from (target_date::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  t1 bigint := (extract(epoch from ((target_date + 1)::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  -- plus courte des deux durées (en jours) ; least() ignore un null, et rend null si le collecteur n'a rien annoncé
  keep numeric := (select least((retention->>'events')::numeric, (retention->>'minutes')::numeric) from collector_status where id = 1);
begin
  -- journée terminée (jour de Paris)
  if target_date >= (now() at time zone 'Europe/Paris')::date then return; end if;
  -- journée encore entière dans le détail (conditions 1 à 3 de la modération)
  if not ((keep is null or t0 >= extract(epoch from now())*1000 - keep*86400000)
          and exists (select 1 from minutes where t >= t0 and t < t1)
          and exists (select 1 from events where t < t0)
          and exists (select 1 from minutes where t < t0)) then
    return;
  end if;

  with ev as (select c, coalesce(sum(n) filter (where type = 'sub'), 0)::int as sub,
                     coalesce(sum(n) filter (where type = 'gift'), 0)::int as gift,
                     coalesce(sum(n) filter (where type = 'bits'), 0)::bigint as bits,
                     coalesce(sum(n) filter (where type = 'first'), 0)::int as first
              from events where t >= t0 and t < t1 and type in ('sub', 'gift', 'bits', 'first') group by c),
       nv as (select q.c, coalesce(ev.sub, 0) as sub, coalesce(ev.gift, 0) as gift, coalesce(ev.bits, 0) as bits, coalesce(ev.first, 0) as first
              from daily_streamer_rollup q left join ev on ev.c = q.c
              where q.d = jour)
  update daily_streamer_rollup r set ev_sub = nv.sub, ev_gift = nv.gift, ev_bits = nv.bits, ev_first = nv.first
  from nv
  where r.d = jour and r.c = nv.c
    -- une journée déjà calculée n'est jamais remplacée si un seul compteur baisse ; des événements arrivés en retard le font monter
    and (r.ev_sub is null
         or (nv.sub >= r.ev_sub and nv.gift >= r.ev_gift and nv.bits >= r.ev_bits and nv.first >= r.ev_first));
end $$;

-- Rattrapage des événements : les « days » derniers jours terminés dont le détail est encore en base (3 jours de rétention, dont la
-- plus ancienne journée est déjà entamée : en pratique la veille et l'avant-veille). Rejouable : les gardes de la fonction décident.
create or replace function backfill_daily_events(days int default 3) returns void
language plpgsql set search_path = public, pg_catalog as $$
declare i int; today date := (now() at time zone 'Europe/Paris')::date;
begin
  for i in 1..least(greatest(days, 1), 14) loop
    perform build_daily_events(today - i);
  end loop;
end $$;

-- A2. Followers : un relevé par chaîne et par jour (le dernier du jour de Paris, dans chan_meta ; fol null ignoré). Table à part, parce
-- que daily_streamer_rollup n'a pas de ligne pour une chaîne sans présence ce jour-là, alors que les followers comptent même sans chat.
-- Une journée sans relevé (collecteur arrêté, ou déjà purgée : chan_meta se purge à 60 jours glissants, la première purge tombe le
-- 17/01/2027) n'a pas de ligne : « pas de ligne » = inconnu, on n'écrit jamais de zéro. La journée en cours n'est jamais écrite.
-- t = heure de ce relevé (ms) : un relevé arrivé en retard et plus récent le remplace, jamais un plus ancien.
-- ≈ 100 lignes par jour, soit environ 6 Mo par an index compris.
create table if not exists daily_followers (
  d text not null,                          -- jour (AAAA-MM-JJ, heure de Paris)
  c text not null,                          -- chaîne
  fol bigint not null,                      -- followers au dernier relevé du jour
  t bigint not null,                        -- heure de ce relevé (ms)
  primary key (d, c)
);
-- Sécurité (même motif que les autres tables daily_*) : lecture par le code du tableau seulement, aucune écriture pour la clé publique.
alter table daily_followers enable row level security;
drop policy if exists read_all on daily_followers; create policy read_all on daily_followers for select to anon, authenticated using ((select public.board_ok()));
revoke all on daily_followers from anon, authenticated;
grant select on daily_followers to anon, authenticated;
grant all on daily_followers to service_role;

create or replace function build_daily_followers(target_date date) returns void
language plpgsql set search_path = public, pg_catalog as $$
declare
  jour text := to_char(target_date, 'YYYY-MM-DD');
  t0 bigint := (extract(epoch from (target_date::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  t1 bigint := (extract(epoch from ((target_date + 1)::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
begin
  -- journée terminée seulement (jour de Paris)
  if target_date >= (now() at time zone 'Europe/Paris')::date then return; end if;
  insert into daily_followers (d, c, fol, t)
  select distinct on (m.c) jour, m.c, m.fol, m.t
  from chan_meta m
  where m.t >= t0 and m.t < t1 and m.fol is not null
  order by m.c, m.t desc
  on conflict (d, c) do update set fol = excluded.fol, t = excluded.t
    where excluded.t > daily_followers.t;
end $$;

-- Rattrapage des followers : TOUS les jours de Paris déjà couverts par chan_meta, hier compris, aujourd'hui exclu, en une seule lecture
-- de la table. Même résultat que build_daily_followers jour par jour. Rejouable. Renvoie le nombre de lignes écrites.
create or replace function backfill_daily_followers() returns integer
language plpgsql set search_path = public, pg_catalog as $$
declare k integer;
begin
  with x as (select to_char((to_timestamp(m.t / 1000.0) at time zone 'Europe/Paris')::date, 'YYYY-MM-DD') as jour, m.c, m.fol, m.t
             from chan_meta m where m.fol is not null),
       l as (select distinct on (x.jour, x.c) x.jour, x.c, x.fol, x.t
             from x where x.jour < to_char((now() at time zone 'Europe/Paris')::date, 'YYYY-MM-DD')
             order by x.jour, x.c, x.t desc),
       w as (insert into daily_followers (d, c, fol, t)
             select l.jour, l.c, l.fol, l.t from l
             on conflict (d, c) do update set fol = excluded.fol, t = excluded.t
               where excluded.t > daily_followers.t
             returning 1)
  select count(*) into k from w;
  return k;
end $$;

revoke all on function build_daily_events(date) from public, anon, authenticated;
grant execute on function build_daily_events(date) to service_role;
revoke all on function backfill_daily_events(int) from public, anon, authenticated;
grant execute on function backfill_daily_events(int) to service_role;
revoke all on function build_daily_followers(date) from public, anon, authenticated;
grant execute on function build_daily_followers(date) to service_role;
revoke all on function backfill_daily_followers() from public, anon, authenticated;
grant execute on function backfill_daily_followers() to service_role;

-- Rattrapage à l'exécution de ce script : les followers de tous les jours déjà en base (avant la première purge, le 17/01/2027), et les
-- événements des journées dont le détail existe encore. Sans effet sur ce qui est déjà résumé.
select backfill_daily_followers();
select backfill_daily_events();

-- ============================================================
-- Couverture d'écoute par chaîne et par jour (11/12/2026 ; lot S2 de ETUDE-STATISTIQUE.md, §10)
-- ============================================================
-- « ecoute » (périodes pendant lesquelles le collecteur lisait le chat d'une chaîne) est purgée 60 jours après la FIN de chaque période
-- (cleanup) : la première purge tombe vers le 17/01/2027. Sans résumé, on ne saurait plus dire, pour une journée passée, quelle part
-- de la journée était écoutée, donc si les chiffres de ce jour sont fiables. Que des secondes par chaîne et par jour, aucune identité,
-- jamais purgé.
-- Cette section est complète à elle seule (table, droits, fonctions, rattrapage) : elle peut être rejouée sans le reste du fichier, mais
-- la fonction run_daily_overlap_rollup (plus haut) doit être rejouée avec elle, car c'est elle qui appelle build_daily_coverage.
--
-- Définition : listened_s = secondes écoutées par la chaîne ce jour-là = UNION des périodes de « ecoute » de la chaîne, découpées sur
-- le jour de Paris (une période dure souvent plusieurs jours), plafonnée à la durée réelle du jour (23, 24 ou 25 h aux changements
-- d'heure). L'union compte une fois le temps où deux périodes d'une même chaîne se chevauchent (double écoute : 24/11, 29/11), donc
-- la couverture ne dépasse jamais 100 % ; elle ne dit pas pour autant que les messages de ce temps n'ont pas été comptés deux fois.
-- periods = nombre de périodes de « ecoute » qui touchent ce jour (redémarrages, coupures) ; pas de ligne = la chaîne n'a pas été
-- écoutée du tout ce jour-là (ou ses périodes étaient déjà purgées) : « pas de ligne » veut dire « zéro seconde connue », jamais un
-- zéro écrit. Une journée n'est écrite que terminée (jour de Paris), et une valeur n'est jamais remplacée par une plus petite : la
-- purge d'« ecoute » peut raccourcir ce qu'on relit, pas ce qu'on a déjà résumé.
-- 26/12/2026 (D26-11) : paused_s = secondes non écoutées exprès, chaîne hors ligne (union d'« ecoute_pause » MOINS le temps écouté). La
-- durée à écouter ce jour-là est donc : durée du jour - paused_s. Une chaîne en pause toute la journée a une ligne à 0 s écoutée et
-- paused_s = la journée : elle n'est pas une panne. Sans aucune pause, listened_s, periods et les lignes écrites sont inchangés.
-- ≈ 100 lignes par jour, soit environ 5 Mo par an index compris.
create table if not exists daily_coverage (
  d text not null,                          -- jour (AAAA-MM-JJ, heure de Paris)
  c text not null,                          -- chaîne
  listened_s int not null,                  -- secondes écoutées ce jour-là (union des périodes, au plus la durée du jour)
  periods int not null,                     -- périodes d'écoute qui touchent ce jour
  primary key (d, c)
);
alter table daily_coverage add column if not exists paused_s int not null default 0; -- secondes de pause voulue (26/12/2026)
-- « ecoute_pause » ne sert qu'au calcul ci-dessous : ni la clé publique ni le tableau de bord ne la lisent.
alter table ecoute_pause enable row level security;
revoke all on ecoute_pause from anon, authenticated;
grant all on ecoute_pause to service_role;
-- Sécurité (même motif que les autres tables daily_*) : lecture par le code du tableau seulement, aucune écriture pour la clé publique.
alter table daily_coverage enable row level security;
drop policy if exists read_all on daily_coverage; create policy read_all on daily_coverage for select to anon, authenticated using ((select public.board_ok()));
revoke all on daily_coverage from anon, authenticated;
grant select on daily_coverage to anon, authenticated;
grant all on daily_coverage to service_role;

-- Écrit la journée de Paris « target_date » et renvoie le nombre de lignes écrites (0 si la journée n'est pas terminée).
create or replace function build_daily_coverage(target_date date) returns integer
language plpgsql set search_path = public, pg_catalog as $$
declare
  jour text := to_char(target_date, 'YYYY-MM-DD');
  t0 bigint := (extract(epoch from (target_date::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  t1 bigint := (extract(epoch from ((target_date + 1)::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  k integer;
begin
  -- journée terminée seulement (jour de Paris)
  if target_date >= (now() at time zone 'Europe/Paris')::date then return 0; end if;
  with u as (
         select h.c, range_agg(int8range(greatest(h.s, t0), least(h.e, t1))) as r, count(*)::int as n
         from ecoute h
         where h.s < t1 and h.e > t0 and h.e > h.s      -- période non vide qui touche le jour
         group by h.c),
       p as (
         select h.c, range_agg(int8range(greatest(h.s, t0), least(h.e, t1))) as r
         from ecoute_pause h
         where h.s < t1 and h.e > t0 and h.e > h.s
         group by h.c),
       l as (select c, coalesce(u.n, 0) as n, (select coalesce(sum(upper(x) - lower(x)), 0) from unnest(u.r) x) as ms,
                    -- le temps écouté gagne sur une pause qui le chevauche
                    (select coalesce(sum(upper(x) - lower(x)), 0) from unnest(p.r - coalesce(u.r, '{}'::int8multirange)) x) as pms
             from u full join p using (c)),
       w as (insert into daily_coverage (d, c, listened_s, periods, paused_s)
             select jour, l.c, least(round(l.ms / 1000.0)::int, ((t1 - t0) / 1000)::int), l.n, floor(l.pms / 1000.0)::int
             from l where l.ms > 0 or l.pms >= 1000
             on conflict (d, c) do update set listened_s = excluded.listened_s, periods = excluded.periods, paused_s = excluded.paused_s
               where excluded.listened_s > daily_coverage.listened_s
                  or (excluded.listened_s = daily_coverage.listened_s and excluded.paused_s > daily_coverage.paused_s)
             returning 1)
  select count(*) into k from w;
  return k;
end $$;

-- Rattrapage de la couverture : TOUS les jours de Paris couverts par « ecoute », hier compris, aujourd'hui exclu. Même résultat que
-- build_daily_coverage jour par jour (elle l'appelle). Rejouable. Renvoie le nombre de lignes écrites.
create or replace function backfill_daily_coverage() returns integer
language plpgsql set search_path = public, pg_catalog as $$
declare
  k integer := 0; j date; d0 date; d1 date;
  today date := (now() at time zone 'Europe/Paris')::date;
begin
  select (to_timestamp(min(s) / 1000.0) at time zone 'Europe/Paris')::date, (to_timestamp(max(e) / 1000.0) at time zone 'Europe/Paris')::date
    into d0, d1 from (select s, e from ecoute union all select s, e from ecoute_pause) t;
  if d0 is null then return 0; end if;
  for j in select g::date from generate_series(d0, least(d1, today - 1), interval '1 day') g loop
    k := k + build_daily_coverage(j);
  end loop;
  return k;
end $$;

revoke all on function build_daily_coverage(date) from public, anon, authenticated;
grant execute on function build_daily_coverage(date) to service_role;
revoke all on function backfill_daily_coverage() from public, anon, authenticated;
grant execute on function backfill_daily_coverage() to service_role;

-- Rattrapage à l'exécution de ce script : tous les jours déjà en base, avant la première purge d'« ecoute » (vers le 17/01/2027).
-- Sans effet sur ce qui est déjà résumé.
select backfill_daily_coverage();

-- ============================================================
-- Alerte d'arrêt de la collecte (26/12/2026, audit du 25/12). Lancée toutes les 10 minutes par pg_cron (scripts/cron_rollup.sql) : la base
-- prévient elle-même, donc aussi quand le PC est éteint. Deux messages par coupure : « arrêtée depuis », après 30 min sans signal du
-- collecteur, puis « a repris ». Un rappel toutes les 24 h tant qu'elle dure. Rien d'autre ne sort de la base : ni chaîne, ni chiffre.
-- MUETTE tant qu'aucune adresse n'est enregistrée. L'adresse est un secret (qui l'a peut écrire dans le salon) : elle va dans
-- private_settings, que la clé publique ne lit pas, et jamais dans ce fichier. À lancer une fois dans le SQL Editor :
--   select set_alert_url('https://discord.com/api/webhooks/…');   -- ou https://ntfy.sh/<sujet long et secret> ; '' pour couper
--   select send_collector_alert('Essai : les alertes arrivent bien ici.');
-- Prérequis : extension pg_net (créée par cron_rollup.sql). L'envoi part après la fin de la requête ; son résultat se lit dans
-- net._http_response pendant quelques heures.
create table if not exists collector_alert (
  id int primary key default 1 check (id = 1),
  down_since bigint,                        -- dernier signal avant la coupure signalée (ms) ; null : aucune coupure en cours
  sent_at bigint                            -- dernier message envoyé pour elle (ms)
);
insert into collector_alert (id) values (1) on conflict do nothing;
alter table collector_alert enable row level security; -- aucune règle : invisible pour la clé publique
revoke all on collector_alert from anon, authenticated;

create or replace function set_alert_url(url text) returns text
language plpgsql set search_path = public, pg_catalog as $$
begin
  url := btrim(url, E' \n\r\t');
  if coalesce(url, '') = '' then delete from private_settings where k = 'alert_url'; return 'alertes coupées'; end if;
  if url !~ '^https://((ptb\.|canary\.)?discord(app)?\.com/api/webhooks/[0-9]+/[A-Za-z0-9_-]+|ntfy\.sh/[A-Za-z0-9_-]{16,64})$' then
    raise exception 'adresse refusée : webhook Discord (https://discord.com/api/webhooks/…) ou sujet ntfy d''au moins 16 caractères (https://ntfy.sh/…)';
  end if;
  insert into private_settings (k, v) values ('alert_url', url) on conflict (k) do update set v = excluded.v;
  return 'alertes activées';
end $$;

-- Envoie un message ; false si aucune adresse n'est enregistrée.
create or replace function send_collector_alert(message text) returns boolean
language plpgsql set search_path = public, pg_catalog as $$
declare u text := (select v from private_settings where k = 'alert_url');
begin
  if u is null then return false; end if;
  if u like 'https://ntfy.sh/%' then
    perform net.http_post(url := 'https://ntfy.sh/', body := jsonb_build_object('topic', substr(u, 17), 'title', 'Overlap', 'message', message));
  else
    perform net.http_post(url := u, body := jsonb_build_object('content', 'Overlap : ' || message, 'allowed_mentions', jsonb_build_object('parse', '[]'::jsonb)));
  end if;
  return true;
end $$;

-- 95 min → « 1 h 35 min »
create or replace function alert_duration(ms bigint) returns text
language sql immutable set search_path = pg_catalog as $$
  select case when m < 60 then m || ' min' when m % 60 = 0 then m / 60 || ' h' else m / 60 || ' h ' || lpad((m % 60)::text, 2, '0') || ' min' end from (select ms / 60000 as m) x
$$;

-- Renvoie ce qu'elle a fait : 'sans adresse', 'rien', 'arret', 'rappel' ou 'reprise'.
create or replace function check_collector_alert(seuil_min int default 30) returns text
language plpgsql set search_path = public, pg_catalog as $$
declare
  t bigint := (extract(epoch from clock_timestamp())*1000)::bigint;
  vu bigint := (select last_seen from collector_status where id = 1);
  a collector_alert;
begin
  if vu is null then return 'rien'; end if;
  if not exists (select 1 from private_settings where k = 'alert_url') then return 'sans adresse'; end if;
  select * into a from collector_alert where id = 1 for update;
  if t - vu >= seuil_min * 60000::bigint then
    if a.down_since is not null and t - a.sent_at < 86400000 then return 'rien'; end if;
    perform send_collector_alert('la collecte est arrêtée depuis le ' || to_char(to_timestamp(vu / 1000.0) at time zone 'Europe/Paris', 'DD/MM à HH24:MI')
      || ' (' || alert_duration(t - vu) || '). Vérifie que le PC est allumé et que le collecteur tourne.');
    update collector_alert set down_since = coalesce(down_since, vu), sent_at = t where id = 1;
    return case when a.down_since is null then 'arret' else 'rappel' end;
  end if;
  if a.down_since is null then return 'rien'; end if;
  perform send_collector_alert('la collecte a repris. Trou : environ ' || alert_duration(t - a.down_since) || ', à partir du '
    || to_char(to_timestamp(a.down_since / 1000.0) at time zone 'Europe/Paris', 'DD/MM à HH24:MI') || '.');
  update collector_alert set down_since = null, sent_at = null where id = 1;
  return 'reprise';
end $$;
revoke all on function set_alert_url(text), send_collector_alert(text), check_collector_alert(int), alert_duration(bigint) from public, anon, authenticated;

-- Rattrapage : agrège les « days » derniers jours terminés (ceux dont il reste des présences en base).
create or replace function backfill_daily_rollup(days int default 30) returns void
language plpgsql set search_path = public, pg_catalog as $$
declare i int; today date := (now() at time zone 'Europe/Paris')::date;
begin
  for i in 1..days loop
    perform run_daily_overlap_rollup(today - i);
  end loop;
end $$;

-- Historique d'une chaîne pour le tableau de bord (« Par chaîne » → Historique), lu dans les rollups quotidiens.
-- 25/11/2026. Lecture seule, avec les droits de l'appelant : la clé publique lit déjà ces tables (politique read_all, protégée par le code du tableau depuis le 25/11) ;
-- la fonction évite seulement au navigateur de télécharger des milliers de lignes page par page.
--   days   : un objet par jour agrégé (viewers actifs, messages, minutes lues, pic et moyenne de viewers, passages sortants et entrants)
--   out/in : les trajets les plus fréquents sur la période, vers et depuis les autres chaînes (somme des passages ;
--            un même viewer revenu plusieurs jours compte plusieurs fois, on ne sait pas dédoublonner d'un jour à l'autre)
create or replace function channel_history(ch text, days int default 30) returns jsonb
language sql stable set search_path = public, pg_catalog as $$
  with p as (select to_char((now() at time zone 'Europe/Paris')::date - least(greatest(days, 1), 366), 'YYYY-MM-DD') as d0),
  sw as (select * from daily_switches_rollup, p where daily_switches_rollup.d >= p.d0 and (a = ch or b = ch))
  select jsonb_build_object(
    'days', coalesce((
      select jsonb_agg(jsonb_build_object('d', s.d, 'chatters', s.unique_chatters, 'msgs', s.total_messages, 'mins', s.minutes_live,
                                          'peak', s.peak_viewers, 'avg', s.avg_viewers,
                                          'out', coalesce((select sum(switches) from sw where sw.d = s.d and sw.a = ch), 0),
                                          'in', coalesce((select sum(switches) from sw where sw.d = s.d and sw.b = ch), 0)) order by s.d)
      from daily_streamer_rollup s, p where s.c = ch and s.d >= p.d0), '[]'),
    'out', coalesce((select jsonb_agg(x order by x.n desc) from (
      select b as c, sum(switches)::int as n, sum(raid_switch_count)::int as raid from sw where a = ch group by b order by 2 desc limit 8) x), '[]'),
    'in', coalesce((select jsonb_agg(x order by x.n desc) from (
      select a as c, sum(switches)::int as n, sum(raid_switch_count)::int as raid from sw where b = ch group by a order by 2 desc limit 8) x), '[]'))
$$;

-- Lives passés d'une chaîne, du plus récent au plus ancien (27/11/2026). Lecture seule, avec les droits de l'appelant (comme
-- channel_history). Lives commencés depuis le début du jour (heure de Paris) d'il y a « days » jours ; le live en cours n'y figure
-- qu'à partir du calcul de nuit. s, e, peakAt en ms ; min peut être null ; tableau vide s'il n'y a rien (ou sans le bon code).
create or replace function channel_lives(ch text, days int default 30) returns jsonb
language sql stable set search_path = public, pg_catalog as $$
  with p as (select (extract(epoch from (((now() at time zone 'Europe/Paris')::date - least(greatest(days, 1), 366))::timestamp
                     at time zone 'Europe/Paris')) * 1000)::bigint as t0)
  select coalesce(jsonb_agg(jsonb_build_object('s', l.s, 'e', l.e, 'avg', l.avg_v, 'peak', l.peak, 'peakAt', l.peak_at,
                    'min', l.min_v, 'startKnown', l.start_known, 'endKnown', l.end_known, 'games', to_jsonb(l.games)) order by l.s desc), '[]')
  from lives l, p where l.c = ch and l.s >= p.t0
$$;

-- Fidélité du chat d'une chaîne (« Sticky-Factor » du plan V2) pour « Par chaîne » → Historique, lue dans les rollups quotidiens.
-- 25/11/2026. Lecture seule, avec les droits de l'appelant (comme channel_history).
--   Par jour agrégé : les viewers actifs (unique_chatters) et les viewers partis, c'est-à-dire qui ont écrit chez une autre chaîne
--   suivie moins de 3 h après. « Partis » = somme des viewers distincts par destination, plafonnée aux viewers actifs : un viewer parti
--   vers deux chaînes compte deux fois, donc le score est très légèrement sous-estimé (0,4 point au plus, mesuré le 24/11 sur 14 chaînes).
--   Le score sur 100 se calcule dans le tableau de bord : 100 × (1 − partis / actifs).
--   net : quartiles du score parmi les chaînes suivies qui ont au moins 200 viewers actifs sur la période (n = leur nombre). Le tableau
--   de bord compare la chaîne à ces quartiles : les seuils fixes du plan (vert au-dessus de 70, rouge sous 40) donneraient vert à
--   toutes les chaînes (minimum observé le 24/11 sur 60 chaînes : 72).
create or replace function channel_stickiness(ch text, days int default 30) returns jsonb
language sql stable set search_path = public, pg_catalog as $$
  with p as (select to_char((now() at time zone 'Europe/Paris')::date - least(greatest(days, 1), 366), 'YYYY-MM-DD') as d0),
  lv as (select s.d, s.a, sum(s.viewers)::int as v from daily_switches_rollup s, p where s.d >= p.d0 group by s.d, s.a),
  -- partants distincts du rollup ; pour les journées agrégées avant le 27/11, somme des trajets (« approx »)
  pd as (select r.d, r.c, r.unique_chatters as actives, least(coalesce(r.leavers, lv.v, 0), r.unique_chatters) as leavers,
                (r.leavers is null) as approx
         from daily_streamer_rollup r join p on r.d >= p.d0 left join lv on lv.d = r.d and lv.a = r.c
         where r.unique_chatters > 0),
  pc as (select c, sum(actives)::int as actives, sum(leavers)::int as leavers from pd group by c),
  net as (select 100 * (1 - leavers::numeric / actives) as score from pc where actives >= 200)
  select jsonb_build_object(
    'days', coalesce((select jsonb_agg(jsonb_build_object('d', d, 'actives', actives, 'leavers', leavers) order by d) from pd where c = ch), '[]'),
    'actives', coalesce((select actives from pc where c = ch), 0),
    'leavers', coalesce((select leavers from pc where c = ch), 0),
    'old', (select count(*) from pd where c = ch and approx),
    'net', jsonb_build_object(
      'n', (select count(*) from net),
      'q1', (select round(percentile_cont(0.25) within group (order by score)::numeric, 1) from net),
      'med', (select round(percentile_cont(0.5) within group (order by score)::numeric, 1) from net),
      'q3', (select round(percentile_cont(0.75) within group (order by score)::numeric, 1) from net)))
$$;

-- Rythme des chaînes (alertes « décolle » / « ralentit » de la Vue d'ensemble), lu dans les rollups quotidiens.
-- 25/11/2026. Lecture seule. Pour chaque chaîne qui a au moins 14 journées agrégées : la moyenne des viewers actifs (unique_chatters) des
-- 7 dernières journées (recent), celle des journées d'avant (base, jusqu'à 3 semaines) et son écart type (sd). Le tableau de bord
-- décide s'il y a une alerte : écart d'au moins 15 % ET hors des variations habituelles (écart de plus de 2 erreurs types), ce qui
-- demande un changement plus net aux petites chaînes, plus irrégulières.
create or replace function channels_rhythm(days int default 28) returns jsonb
language sql stable set search_path = public, pg_catalog as $$
  with p as (select to_char((now() at time zone 'Europe/Paris')::date - least(greatest(days, 14), 120), 'YYYY-MM-DD') as d0),
  x as (select s.c, s.unique_chatters as v, row_number() over (partition by s.c order by s.d desc) as k
        from daily_streamer_rollup s, p where s.d >= p.d0 and s.unique_chatters > 0),
  r as (select c,
          count(*) filter (where k <= 7) as nr, avg(v) filter (where k <= 7) as recent,
          count(*) filter (where k > 7) as nb, avg(v) filter (where k > 7) as base, stddev_samp(v) filter (where k > 7) as sd
        from x group by c)
  select coalesce(jsonb_agg(jsonb_build_object('c', c, 'nr', nr, 'nb', nb, 'recent', round(recent, 1), 'base', round(base, 1), 'sd', round(coalesce(sd, 0), 1))), '[]')
  from r where nr >= 7 and nb >= 7
$$;

-- Estimation d'un HyperLogLog à 2 048 registres : inv = somme des 2^-registre, zeros = registres vides.
-- Petits comptes (≤ 5 120) : comptage linéaire, plus exact.
create or replace function hll_card(inv float8, zeros int) returns bigint
language sql immutable as $$
  select round(case when e <= 5120 and zeros > 0 then 2048 * ln(2048.0 / zeros) else e end)::bigint
  from (select 0.72092 * 2048.0 * 2048.0 / inv as e) t
$$;

-- Construit les esquisses d'une journée (heure de Paris) depuis « presence ». Rejouable. Ne fait rien si les présences du jour
-- ont déjà été purgées (on garde l'esquisse existante). Chaque pseudo est haché (MD5 de son empreinte) : 11 bits choisissent le
-- registre, le rang du premier 1 dans les 53 bits suivants est gardé s'il est plus grand.
-- Lancée chaque nuit par pg_cron (scripts/cron_rollup.sql), après le rollup, pour la veille.
create or replace function build_daily_hll(jour text) returns void
language plpgsql set search_path = public, pg_catalog as $$
declare peri text[] := peripherie();
begin
  if not exists (select 1 from presence where presence.d = jour) then return; end if;
  delete from daily_hll where daily_hll.d = jour and daily_hll.c !~ '^[*#].'; -- 26/12 : garde « *2 », « *> », « *3 », « #jeu » (build_daily_crowd)
  insert into daily_hll (d, c, regs)
  with h as (
    select z.c, ('x' || substr(md5(z.u), 1, 16))::bit(64) as b
    from (select distinct u, c from presence where presence.d = jour) z
  ),
  r as (
    select q.c, q.j, max(case when q.pos = 0 then 54 else q.pos end) as m
    from (select h.c, substring(h.b from 1 for 11)::bit(11)::int as j,
                 position('1' in substring(h.b from 12 for 53)::text) as pos from h) q
    group by q.c, q.j
  )
  select jour, ch.c, decode(string_agg(lpad(to_hex(coalesce(r.m, 0)), 2, '0'), '' order by s.j), 'hex')
  from (select distinct h.c from h) ch
  cross join generate_series(0, 2047) as s(j)
  left join r on r.c = ch.c and r.j = s.j
  group by ch.c;
  -- Esquisse « réseau » : réunion de toutes les chaînes du jour (c = '*'), pour les viewers uniques du réseau entier sur 7, 30 ou 90
  -- jours sans lire 100 chaînes × 90 jours. Aucune chaîne ne s'appelle « * » ; period_reach(array['*'], 30) la lit.
  insert into daily_hll (d, c, regs)
  select jour, '*', decode(string_agg(lpad(to_hex(x.m), 2, '0'), '' order by x.j), 'hex')
  from (select s.j, max(get_byte(h.regs, s.j)) as m
        from daily_hll h cross join generate_series(0, 2047) as s(j)
        where h.d = jour and h.c !~ '^[*#]' and h.c <> all (peri) group by s.j) x; -- vraies chaînes seulement, sans la périphérie
end $$;

-- ============================================================
-- Suivi du traitement quotidien et récupération (versionné le 02/12/2026 ; objets déjà présents en production)
-- ============================================================
-- Rôle : recover_daily_processing(window_days) recalcule les rollups d'une journée de Paris (run_daily_overlap_rollup, build_daily_hll)
-- si leurs lignes manquent et que « presence » existe encore pour ce jour. Elle consigne le résultat de chaque jour dans
-- daily_processing_status ; daily_processing_health est la même table triée par jour décroissant, pour la lecture à la main.
-- Comportement connu : quand « presence » est vide pour un jour (déjà purgée), la fonction met matrix_status et hll_status à
-- « source_missing » même si les résultats existent (le statut dit « rien à recalculer », pas « rien calculé »). La fenêtre du cron
-- est donc de 1 jour, alignée sur la rétention de « presence » (1 jour) : voir scripts/cron_rollup.sql (job daily-overlap-recovery).
-- Droits : table, vue et fonction ne sont lisibles ni par anon ni par authenticated. Une vue appartenant à postgres contourne la RLS
-- de la table : ne jamais l'exposer à la clé publique. La fonction est en SECURITY INVOKER ; le cron l'exécute en postgres.
-- Au rejeu, le « grant all on all tables in schema public to service_role » plus bas donnera « all » à service_role sur la table
-- et la vue, comme pour les autres tables ; en production il n'a aujourd'hui que TRUNCATE, REFERENCES, TRIGGER et MAINTAIN.
-- C'est voulu et sans risque (service_role est la clé secrète du collecteur, restée sur le PC).
create table if not exists daily_processing_status (
  day date primary key,
  source_presence_rows bigint not null default 0,
  matrix_rows bigint not null default 0,
  streamer_rows bigint not null default 0,
  switch_rollup_rows bigint not null default 0,
  hll_rows bigint not null default 0,
  matrix_status text not null default 'pending',
  hll_status text not null default 'pending',
  attempts integer not null default 0,
  last_attempt_at timestamptz,
  last_error text,
  updated_at timestamptz not null default now()
);
-- RLS activée et aucune politique : personne ne lit la table par l'API.
alter table daily_processing_status enable row level security;

create or replace view daily_processing_health as
select day, source_presence_rows, matrix_rows, streamer_rows, switch_rollup_rows, hll_rows, matrix_status, hll_status, attempts,
       last_attempt_at, last_error, updated_at
from daily_processing_status
order by day desc;

create or replace function public.recover_daily_processing(window_days integer default 7)
returns void
language plpgsql
set search_path to 'public', 'pg_catalog'
as $function$
declare
  dayx date; jour text; src bigint; mr bigint; sr bigint; sw bigint; hr bigint;
begin
  -- fenêtre bornée : de 1 à 14 jours
  if window_days<1 or window_days>14 then
    raise exception 'window_days must be between 1 and 14';
  end if;
  for dayx in select generate_series((now() at time zone 'Europe/Paris')::date-window_days,(now() at time zone 'Europe/Paris')::date-1,interval '1 day')::date loop
    jour:=to_char(dayx,'YYYY-MM-DD');
    -- état actuel du jour : source et résultats
    select count(*) into src from presence where d=jour;
    select count(*) into mr from daily_overlap_matrix where d=jour;
    select count(*) into sr from daily_streamer_rollup where d=jour;
    select count(*) into sw from daily_switches_rollup where d=jour;
    select count(*) into hr from daily_hll where d=jour;
    insert into public.daily_processing_status(day,source_presence_rows,matrix_rows,streamer_rows,switch_rollup_rows,hll_rows,attempts,last_attempt_at,updated_at)
      values(dayx,src,mr,sr,sw,hr,1,now(),now())
      on conflict(day) do update set source_presence_rows=excluded.source_presence_rows,matrix_rows=excluded.matrix_rows,streamer_rows=excluded.streamer_rows,switch_rollup_rows=excluded.switch_rollup_rows,hll_rows=excluded.hll_rows,attempts=daily_processing_status.attempts+1,last_attempt_at=now(),updated_at=now();
    -- plus de présences : rien à recalculer (statut source_missing, même si les résultats existent)
    if src=0 then
      update public.daily_processing_status set matrix_status='source_missing',hll_status='source_missing',last_error=null,updated_at=now() where day=dayx;
      continue;
    end if;
    -- tout est déjà là : complet
    if sr>0 and mr>0 and hr>0 then
      update public.daily_processing_status set matrix_status='complete',hll_status='complete',updated_at=now() where day=dayx;
      continue;
    end if;
    -- sinon : recalcul de ce qui manque, puis nouveau comptage
    begin
      if sr=0 or mr=0 then
        perform public.run_daily_overlap_rollup(dayx);
      end if;
      if hr=0 then
        perform public.build_daily_hll(jour);
      end if;
      select count(*) into mr from daily_overlap_matrix where d=jour;
      select count(*) into sr from daily_streamer_rollup where d=jour;
      select count(*) into sw from daily_switches_rollup where d=jour;
      select count(*) into hr from daily_hll where d=jour;
      update public.daily_processing_status set matrix_rows=mr,streamer_rows=sr,switch_rollup_rows=sw,hll_rows=hr,matrix_status=case when sr>0 and mr>0 then 'complete' else 'incomplete' end,hll_status=case when hr>0 then 'complete' else 'incomplete' end,last_error=null,updated_at=now() where day=dayx;
    exception when others then
      update public.daily_processing_status set matrix_status='error',hll_status='error',last_error=left(sqlerrm,1000),updated_at=now() where day=dayx;
    end;
  end loop;
end
$function$;

-- Aucun droit pour la clé publique, aucun grant à anon ni authenticated (voir l'en-tête de la section).
revoke all on daily_processing_status from anon, authenticated;
revoke all on daily_processing_health from anon, authenticated;
revoke all on function recover_daily_processing(integer) from public, anon, authenticated;

-- Viewers uniques sur les « days » derniers jours COMPLETS (aujourd'hui, pas encore agrégé, est exclu), pour une liste de chaînes
-- (30 au plus : chaque jour de chaque chaîne est lu registre par registre).
--   net   : viewers uniques de la réunion des chaînes (Net Reach)      chans : viewers uniques de chaque chaîne
--   days  : nombre de jours qui ont une esquisse dans la fenêtre (peut être plus petit que « days » au début de l'historique)
-- Estimations à ± 2,3 % (1 écart type). Pas d'exclusifs ni de paires : une différence de deux estimations serait trop bruitée.
-- Réécrite le 11/12/2026 (IO-1), même résultat. L'ancienne version dépliait chaque esquisse sur ses 2 048 registres (chaîne × jour
-- × 2 048 lignes : 1,8 million pour 30 chaînes sur 30 jours) puis les regroupait par chaîne et registre ; ce regroupement passait
-- par des fichiers temporaires (≈ 90 Mo et ≈ 1 s par appel, 50 Go en 557 appels d'après pg_stat_statements le 11/12) et épuisait
-- le budget de débit disque (Disk IO) de Supabase. Maintenant, chaîne par chaîne : ses esquisses de la fenêtre sont lues en un
-- tableau (chacune décompressée une seule fois), fusionnées en 2 048 registres (maximum sur les jours) ; la réunion prend ensuite
-- le maximum sur ces 30 tableaux au plus. Plus aucun gros regroupement, donc rien sur disque, sans toucher à work_mem.
-- Équivalence vérifiée sur PGlite par scripts/test-period-reach.mjs. Seul ajout : à n égal, les chaînes sont classées par nom
-- (avant, ordre non défini).
create or replace function period_reach(chans text[], days int default 30) returns jsonb
language sql stable set search_path = public, pg_catalog as $$
  with p as (select (now() at time zone 'Europe/Paris')::date as today),
  w as (select to_char(p.today - least(greatest(days, 1), 366), 'YYYY-MM-DD') as d0, to_char(p.today, 'YYYY-MM-DD') as d1 from p),
  src as (select h.c, h.d from daily_hll h, w where h.c = any(chans[1:30]) and h.d >= w.d0 and h.d < w.d1),
  -- m : registres de la chaîne sur la fenêtre (maximum sur les jours), tableau de 2 048 entiers ; une chaîne à la fois en mémoire
  cm as materialized (
    select ch.c, (select array_agg((select max(get_byte(r, s.j)) from unnest(a.rs) as r) order by s.j)
                  from generate_series(0, 2047) as s(j)) as m
    from (select distinct src.c from src) ch
    cross join lateral (select array_agg(h.regs) as rs from daily_hll h, w
                        where h.c = ch.c and h.d >= w.d0 and h.d < w.d1) a),
  per as (select cm.c, hll_card((select sum(power(2::float8, -x)) from unnest(cm.m) as x),
                                (select count(*) from unnest(cm.m) as x where x = 0)::int) as n
          from cm),
  un as (select hll_card(sum(power(2::float8, -x.m)), (count(*) filter (where x.m = 0))::int) as n
         from (select (select max(cm.m[s.j + 1]) from cm) as m from generate_series(0, 2047) as s(j)) x)
  select jsonb_build_object(
    'from', (select min(d) from src), 'to', (select max(d) from src), 'days', (select count(distinct d) from src),
    'net', coalesce((select n from un), 0),
    'chans', coalesce((select jsonb_agg(jsonb_build_object('c', per.c, 'n', per.n) order by per.n desc, per.c) from per), '[]'))
$$;

-- Historique du réseau pour la Vue d'ensemble, lu dans les rollups quotidiens (25/11/2026). Lecture seule.
--   days : par jour, messages (exact), audience moyenne cumulée (somme des viewers moyens des chaînes en live : une même personne
--          qui regarde deux lives compte deux fois), nombre de chaînes qui ont été écoutées ; depuis le 27/11 :
--          actives = viewers actifs distincts du réseau ce jour-là (esquisse c = '*' de daily_hll, ± 2,3 %), null sans esquisse ;
--          peak, peakAt = pic de viewers simultanés toutes chaînes ensemble et son heure en ms (daily_network_rollup), null sans calcul
--   top  : les 8 chaînes qui ont le plus écrit sur la période, avec leurs viewers moyens (moyenne des jours en live)
-- Les viewers uniques du réseau sur la période entière se lisent à part : period_reach(array['*'], days). Les « actives » des jours
-- ne s'additionnent pas.
create or replace function network_history(days int default 30) returns jsonb
language sql stable set search_path = public, pg_catalog as $$
  with p as (select to_char((now() at time zone 'Europe/Paris')::date - least(greatest(days, 1), 366), 'YYYY-MM-DD') as d0),
  -- les seules colonnes utiles (26/12/2026) : les colonnes jsonb des résumés par période feraient écrire un fichier temporaire à chaque appel
  s as (select r.d, r.c, r.total_messages, r.avg_viewers, r.minutes_live from daily_streamer_rollup r, p where r.d >= p.d0),
  x as (select d, sum(total_messages)::bigint as msgs, sum(avg_viewers)::bigint as avg, (count(*) filter (where minutes_live > 0))::int as chans
        from s group by d),
  -- « regs || '' » : chaque esquisse est décompressée une seule fois, pas à chacune des 2 048 lectures (30 fois plus rapide à l'essai)
  h as materialized (select daily_hll.d, daily_hll.regs || ''::bytea as regs from daily_hll, p where daily_hll.c = '*' and daily_hll.d >= p.d0),
  u as (select h.d, hll_card(sum(power(2::float8, -get_byte(h.regs, g.j))), (count(*) filter (where get_byte(h.regs, g.j) = 0))::int) as n
        from h cross join generate_series(0, 2047) as g(j) group by h.d)
  select jsonb_build_object(
    'days', coalesce((
      select jsonb_agg(jsonb_build_object('d', x.d, 'msgs', x.msgs, 'avg', x.avg, 'chans', x.chans,
                                          'actives', u.n, 'peak', k.peak_viewers, 'peakAt', k.peak_at) order by x.d)
      from x left join u on u.d = x.d left join daily_network_rollup k on k.d = x.d), '[]'),
    'top',coalesce((select jsonb_agg(x order by x.msgs desc) from (
      select c, sum(total_messages)::bigint as msgs, coalesce(round(avg(avg_viewers) filter (where avg_viewers > 0)), 0)::int as avg
      from s group by c order by 2 desc limit 8) x), '[]'))
$$;

-- Participation d'un ensemble de jours terminés (today - days .. hier), par chaîne, lue dans les rollups (04/12/2026). Lecture seule.
-- Renvoie, par chaîne : snaps, vsum (viewers des relevés live), mins (minutes de live), writers (auteurs distincts par minute, cumulés),
-- msgs (messages des minutes de live), react, inter, total (types de messages). Le tableau de bord en tire perMin, msgK, réactions et
-- interactions ; « actifs de la période » vient de period_reach, par chaîne. Aujourd'hui n'y figure pas (rollup de la veille au plus tôt).
create or replace function channel_participation(days int default 7) returns jsonb
language sql stable set search_path = public, pg_catalog as $$
  with p as (select to_char((now() at time zone 'Europe/Paris')::date - least(greatest(days, 1), 366), 'YYYY-MM-DD') as d0,
                    to_char((now() at time zone 'Europe/Paris')::date, 'YYYY-MM-DD') as d1),
       x as (select r.c, sum(r.live_snaps)::bigint as snaps, sum(r.live_vsum)::bigint as vsum, sum(r.live_min)::bigint as mins,
                    sum(r.live_writers)::bigint as writers, sum(r.live_msgs)::bigint as msgs,
                    sum(r.kind_react)::bigint as react, sum(r.kind_inter)::bigint as inter, sum(r.kind_total)::bigint as total
             from daily_streamer_rollup r, p
             where r.d >= p.d0 and r.d < p.d1 and r.live_snaps is not null
             group by r.c)
  select coalesce(jsonb_agg(jsonb_build_object('c', x.c, 'snaps', x.snaps, 'vsum', x.vsum, 'mins', x.mins, 'writers', x.writers,
                                              'msgs', x.msgs, 'react', x.react, 'inter', x.inter, 'total', x.total)), '[]'::jsonb)
  from x
$$;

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

-- Passages entre chaînes, jour par jour (chantier C1, « carte des migrations » de l'onglet Flux). Lecture seule, 26/11/2026.
-- Lue dans daily_switches_rollup : le classement organique / raid est donc exactement celui de run_daily_overlap_rollup, pas un second calcul.
-- CE QUE CHAQUE COLONNE COMPTE
--   viewers   : viewers DISTINCTS (empreintes distinctes) qui sont passés de source à cible CE JOUR-LÀ. Ne s'additionne pas d'un jour à l'autre
--               (la même personne revenue le lendemain compte deux fois) ni d'une paire à l'autre (un viewer parti vers deux chaînes compte deux fois).
--   passages  : somme brute des passages source → cible du jour (une même personne peut passer plusieurs fois) ; passages >= viewers.
--   organique : passages hors raid = passages - raid.
--   raid      : passages attribués à un raid source → cible du jour. C'est une BORNE HAUTE : le rollup retient au plus les viewers envoyés par
--               les raids de cette paire ce jour-là, sans pouvoir dire quel passage précis vient du raid. organique + raid = passages.
--   Il n'y a pas de passages « de type inconnu » : le rollup n'en a pas (tout passage est rangé organique ou raid).
-- CE QUE LA FONCTION NE COMPTE PAS
--   - ni pseudo ni message : seulement des identifiants de chaîne et des compteurs ;
--   - pas la journée en cours (le rollup tourne la nuit, pour la veille) ni les jours jamais agrégés (rien avant la mise en route du rollup) ;
--   - uniquement les paires ordonnées source → cible (a → b et b → a sont deux lignes) et seulement les chaînes suivies par le collecteur ;
--   - les passages sont ceux de « switches » (même personne, message suivant chez une autre chaîne, moins de 3 h après), pas la présence simultanée.
-- Les top_n paires les plus fortes de chaque jour (classées par viewers, puis passages), top_n entre 1 et 50 (12 par défaut) ; fenêtre limitée
-- à 90 jours après d0 ; d0 ou d1 null, ou d1 avant d0 : zéro ligne. Protégée comme les autres lectures : il faut le bon code (en-tête
-- x-board-code, donc board_ok(), ou le paramètre code, vérifié par check_board_code). Sans bon code, ou adresse bloquée : zéro ligne, sans
-- erreur. security definer : la vérification du code est faite explicitement ici. Corps repris de la base (voir « Limite des essais du code »).
create or replace function flows_by_day(code text, d0 date, d1 date, top_n int default 12)
returns table (jour text, source text, cible text, viewers int, passages int, organique int, raid int)
language sql stable security definer set search_path = public, pg_catalog as $$ WITH ok AS (SELECT (public.board_ok() OR public.check_board_code(code)) AS v), r AS (SELECT s.d,s.a,s.b,s.viewers,s.switches,s.organic_switch_count,s.raid_switch_count,row_number() OVER(partition BY s.d ORDER BY s.viewers DESC,s.switches DESC,s.a,s.b) AS k FROM public.daily_switches_rollup s,ok WHERE ok.v AND d0 IS NOT NULL AND d1 IS NOT NULL AND d1>=d0 AND s.d>=to_char(d0,'YYYY-MM-DD') AND s.d<=to_char(least(d1,d0+90),'YYYY-MM-DD')) SELECT r.d,r.a,r.b,r.viewers,r.switches,r.organic_switch_count,r.raid_switch_count FROM r WHERE r.k<=least(greatest(coalesce(top_n,12),1),50) ORDER BY r.d,r.k $$;

-- ============================================================
-- Résumés par période (26/12/2026)
-- ============================================================
-- Le détail (présences, relevés, minutes, mots) n'est gardé que quelques jours : sur 7 jours, 30 jours et Tout, plusieurs blocs du tableau
-- de bord ne couvraient pas la période choisie. Ces tables et ces colonnes gardent, jour par jour, ce qu'il faut pour les refaire. Que des
-- compteurs, des identifiants de chaîne, de jeu et de clip, des titres de clips et des mots additionnés : AUCUNE empreinte de viewer.
-- Jamais purgées. Les règles de calcul sont celles de legacy.js (switchesOf, moments, clipStats, partBy, flowsOf, moversOf, spreadOf).
-- COMMUN À TOUTES LES FONCTIONS : jour de Paris ; journée terminée seulement ; une journée dont le détail n'est plus entier n'est pas
-- recalculée (jour_entier), et une valeur déjà écrite n'est pas remplacée par moins. null = inconnu, 0 = mesuré à zéro.
-- Appelées chaque nuit par build_period_rollups (job daily-periodes) et build_daily_returns (job daily-retours), voir
-- scripts/cron_rollup.sql. Cette section est complète à elle seule (tables, colonnes, droits, fonctions, rattrapage) et peut être rejouée
-- sans le reste du fichier, mais la fonction build_daily_hll (plus haut) doit être rejouée avec elle : son ancienne version effacerait à
-- chaque recalcul les esquisses « *2 », « *> », « *3 » et « #jeu » que build_daily_crowd ajoute à daily_hll.

-- Par chaîne et par jour, 24 cases (indice 1 = 0 h à Paris). Au changement d'heure, l'heure doublée s'additionne (jusqu'à 7 200 s
-- écoutées) et l'heure absente reste à 0. Une ligne par chaîne qui a de l'écoute, des messages ou des relevés live ce jour-là.
create table if not exists daily_hours (
  d text not null,                          -- jour (AAAA-MM-JJ, heure de Paris)
  c text not null,                          -- chaîne
  heard int[] not null,                     -- secondes écoutées dans l'heure (union des périodes de « ecoute »)
  msgs int[] not null,                      -- messages (somme de minutes.m)
  sn int[],                                 -- relevés en live ; null : relevés du jour plus entiers
  vs bigint[],                              -- somme de leurs viewers ; null de même
  primary key (d, c)
);

-- Par jour, chaîne et jeu (« Hors ligne » exclu). c = '*' : toutes les chaînes ensemble.
create table if not exists daily_games (
  d text not null,
  c text not null,                          -- chaîne, ou '*'
  g text not null,                          -- jeu
  uniq int,                                 -- personnes distinctes (présence) ; null : inconnu, et pour le jeu '?'
  msgs int,                                 -- messages (somme de presence.n) ; null de même
  snaps int,                                -- relevés en live ; null : relevés du jour plus entiers
  vsum bigint,                              -- somme de leurs viewers
  slots int,                                -- tranches de 2 min distinctes en live ; pour '*', somme des chaînes
  primary key (d, c, g)
);

-- Personnes distinctes qui ont écrit sur les deux jeux le même jour, toutes chaînes (jeux connus seulement).
create table if not exists daily_game_pairs (
  d text not null,
  a text collate "C" not null,              -- jeu
  b text collate "C" not null,              -- jeu (a < b)
  shared int not null,
  primary key (d, a, b)
);

-- Changements de jeu (switchesOf). Le changement appartient au jour de t ; null : trop peu de relevés ou de minutes.
create table if not exists game_changes (
  c text not null,
  t bigint not null,                        -- premier relevé sur le nouveau jeu (ms)
  g_from text not null,
  g_to text not null,
  vb real,                                  -- viewers moyens sur le jeu quitté, 20 min avant
  va real,                                  -- viewers moyens sur le nouveau jeu, 20 min après (3 relevés au moins)
  mb real,                                  -- messages par minute avant
  ma real,                                  -- messages par minute après
  primary key (c, t)
);

-- Les 3 plus forts moments de chaque chaîne et de chaque jour (moments).
create table if not exists daily_moments (
  c text not null,
  t bigint not null,                        -- minute (ms)
  d text not null,
  m int not null,                           -- messages de la minute
  base real not null,                       -- médiane des minutes des 20 min d'avant
  g text not null,                          -- jeu
  kt int not null,                          -- messages triés (somme des types)
  va int not null,                          -- dont vagues
  r int not null, h int not null, n int not null, q int not null, -- ambiance : rire, hype, négatif, questions
  e text,                                   -- première emote de la minute
  primary key (c, t)
);
create index if not exists daily_moments_d on daily_moments (d);

-- Répartition des viewers actifs du jour (spreadOf et moversOf).
create table if not exists daily_spread (
  d text primary key,
  actives int not null,                     -- viewers actifs
  one int not null,                         -- sur 1 chaîne
  two int not null,                         -- sur 2
  more int not null,                        -- sur 3 ou plus
  single int not null,                      -- un seul message
  talk3 int not null,                       -- 3 messages ou plus
  talk3one int not null,                    -- dont sur 1 seule chaîne
  movers int,                               -- au moins 1 passage ce jour ; null : « switches » sans aucune ligne du jour
  often int                                 -- au moins 3
);

-- Retours d'un jour sur l'autre. c = '*' : tout le réseau.
create table if not exists daily_returns (
  d text not null,
  c text not null,
  base int not null,                        -- viewers actifs la veille
  back int not null,                        -- dont ceux qui ont réécrit le jour d
  primary key (d, c)
);

create table if not exists daily_clips (
  d text not null,                          -- jour de Paris du début du clip
  c text not null,
  n int not null,                           -- clips du jour
  ex int not null,                          -- dont calés exactement
  scores real[] not null,                   -- cm / max(cb, 1) des clips qui ont cb, triés
  top jsonb not null,                       -- les 3 plus vus : id, ts, ti, v, ex, m, s, w
  primary key (d, c)
);

-- Mots et emotes des journées sur le point d'être purgées de « words », additionnés par mois.
create table if not exists monthly_words (
  m text not null,                          -- mois (AAAA-MM)
  c text not null,
  w jsonb not null default '{}',            -- 300 mots au plus
  e jsonb not null default '{}',            -- 100 emotes au plus
  n int not null default 0,                 -- messages
  days int not null default 0,              -- journées additionnées (un mois peut être incomplet)
  until text not null,                      -- dernière journée additionnée
  primary key (m, c)
);

alter table daily_streamer_rollup add column if not exists top10_msgs int;   -- messages des 10 % de viewers qui écrivent le plus
alter table daily_streamer_rollup add column if not exists multi int;        -- viewers actifs dans 2 chaînes ou plus ce jour-là
alter table daily_streamer_rollup add column if not exists movers int;       -- viewers avec au moins 1 passage
alter table daily_streamer_rollup add column if not exists often int;        -- viewers avec au moins 3 passages
alter table daily_streamer_rollup add column if not exists moods jsonb;      -- words.moods
alter table daily_streamer_rollup add column if not exists kinds jsonb;      -- words.k
alter table daily_streamer_rollup add column if not exists talk_n int;       -- words.n
alter table daily_streamer_rollup add column if not exists ad_on bigint[];   -- minutes de live avec pub déclarée : [minutes, viewers, auteurs, messages]
alter table daily_streamer_rollup add column if not exists ad_off bigint[];  -- de même sans pub
alter table daily_overlap_matrix add column if not exists shared_move int;   -- viewers communs avec au moins 1 passage ce jour-là
alter table daily_overlap_matrix add column if not exists shared_often int;  -- avec au moins 3
alter table daily_switches_rollup add column if not exists gap_min real;     -- délai médian en minutes (flowsOf)
alter table clips add column if not exists cm int;                           -- pic de messages par minute pendant le clip
alter table clips add column if not exists cb real;                          -- médiane des 20 min d'avant ; null sous 5 minutes
alter table clips add column if not exists cw real;                          -- part de vagues du pic
alter table clips add column if not exists cts bigint;                       -- le ts pour lequel cm, cb et cw valent : ingest peut recaler un clip ensuite

-- Sécurité (même motif que les autres tables daily_*) : lecture par le code du tableau seulement, aucune écriture pour la clé publique.
alter table daily_hours enable row level security;
alter table daily_games enable row level security;
alter table daily_game_pairs enable row level security;
alter table game_changes enable row level security;
alter table daily_moments enable row level security;
alter table daily_spread enable row level security;
alter table daily_returns enable row level security;
alter table daily_clips enable row level security;
alter table monthly_words enable row level security;
drop policy if exists read_all on daily_hours; create policy read_all on daily_hours for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on daily_games; create policy read_all on daily_games for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on daily_game_pairs; create policy read_all on daily_game_pairs for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on game_changes; create policy read_all on game_changes for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on daily_moments; create policy read_all on daily_moments for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on daily_spread; create policy read_all on daily_spread for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on daily_returns; create policy read_all on daily_returns for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on daily_clips; create policy read_all on daily_clips for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on monthly_words; create policy read_all on monthly_words for select to anon, authenticated using ((select public.board_ok()));
revoke all on daily_hours, daily_games, daily_game_pairs, game_changes, daily_moments, daily_spread, daily_returns, daily_clips, monthly_words from anon, authenticated;
grant select on daily_hours, daily_games, daily_game_pairs, game_changes, daily_moments, daily_spread, daily_returns, daily_clips, monthly_words to anon, authenticated;
grant all on daily_hours, daily_games, daily_game_pairs, game_changes, daily_moments, daily_spread, daily_returns, daily_clips, monthly_words to service_role;

-- La journée de Paris qui commence à t0 est-elle encore entière dans « minutes », « snaps » ou « presence » ?
-- minutes et snaps : son début est dans la durée annoncée par le collecteur (ignorée tant qu'il n'a rien annoncé), il reste une ligne
-- d'avant elle et elle en a. presence : elle a des lignes et elle n'est pas plus vieille que la limite de cleanup(), qui compte en UTC.
create or replace function jour_entier(source text, t0 bigint) returns boolean
language plpgsql stable set search_path = public, pg_catalog as $$
declare
  paris timestamp := to_timestamp(t0 / 1000.0) at time zone 'Europe/Paris';
  jour text := to_char(paris, 'YYYY-MM-DD');
  t1 bigint := (extract(epoch from ((paris::date + 1)::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  keep numeric := (select (retention->>source)::numeric from collector_status where id = 1);
begin
  if source = 'presence' then
    return jour >= to_char((now() at time zone 'UTC') - make_interval(days => coalesce(keep, 1)::int), 'YYYY-MM-DD')
       and exists (select 1 from presence p where p.d = jour);
  end if;
  if keep is not null and t0 < extract(epoch from now())*1000 - keep*86400000 then return false; end if;
  if source = 'minutes' then
    return exists (select 1 from minutes where t < t0) and exists (select 1 from minutes where t >= t0 and t < t1);
  elsif source = 'snaps' then
    return exists (select 1 from snaps where t < t0) and exists (select 1 from snaps where t >= t0 and t < t1);
  end if;
  return false;
end $$;

create or replace function build_daily_hours(target_date date) returns void
language plpgsql set search_path = public, pg_catalog as $$
declare
  jour text := to_char(target_date, 'YYYY-MM-DD');
  t0 bigint := (extract(epoch from (target_date::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  t1 bigint := (extract(epoch from ((target_date + 1)::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  releves boolean;
begin
  if target_date >= (now() at time zone 'Europe/Paris')::date then return; end if;
  if not jour_entier('minutes', t0) then return; end if;
  releves := jour_entier('snaps', t0);
  with -- tranches d'une heure réelle (23, 24 ou 25), avec leur heure au cadran de Paris
  seg as (select s.i, t0 + s.i * 3600000 as a, t0 + (s.i + 1) * 3600000 as b,
                 extract(hour from to_timestamp((t0 + s.i * 3600000) / 1000.0) at time zone 'Europe/Paris')::int as h
          from generate_series(0, ((t1 - t0) / 3600000)::int - 1) as s(i)),
  ec as (select c, range_agg(int8range(greatest(s, t0), least(e, t1))) as r from ecoute where s < t1 and e > t0 and e > s group by c),
  he as (select ec.c, seg.h, round(sum(least(upper(x), seg.b) - greatest(lower(x), seg.a)) / 1000.0)::int as heard
         from ec cross join lateral unnest(ec.r) as x join seg on lower(x) < seg.b and upper(x) > seg.a
         group by ec.c, seg.h),
  mi as (select q.c, seg.h, sum(q.m)::int as msgs
         from (select c, ((t - t0) / 3600000)::int as i, sum(m) as m from minutes where t >= t0 and t < t1 group by 1, 2) q
         join seg on seg.i = q.i group by q.c, seg.h),
  sn as (select q.c, seg.h, sum(q.n)::int as n, sum(q.v)::bigint as v
         from (select c, ((t - t0) / 3600000)::int as i, count(*) as n, sum(v) as v from snaps
               where releves and t >= t0 and t < t1 and live = 1 group by 1, 2) q
         join seg on seg.i = q.i group by q.c, seg.h),
  ch as (select c from he where heard > 0 union select c from mi where msgs > 0 union select c from sn),
  x as (select ch.c, g.h, coalesce(he.heard, 0) as heard, coalesce(mi.msgs, 0) as msgs, coalesce(sn.n, 0) as n, coalesce(sn.v, 0) as v
        from ch cross join generate_series(0, 23) as g(h)
        left join he on he.c = ch.c and he.h = g.h
        left join mi on mi.c = ch.c and mi.h = g.h
        left join sn on sn.c = ch.c and sn.h = g.h)
  insert into daily_hours as o (d, c, heard, msgs, sn, vs)
  select jour, x.c, array_agg(x.heard order by x.h), array_agg(x.msgs order by x.h),
         case when releves then array_agg(x.n order by x.h) end, case when releves then array_agg(x.v order by x.h) end
  from x group by x.c
  -- case par case, le plus grand des deux : rien ne baisse, et des relevés plus entiers (null) laissent les anciens
  on conflict (d, c) do update set
    heard = (select array_agg(greatest(y.a, y.b) order by y.i) from unnest(o.heard, excluded.heard) with ordinality as y(a, b, i)),
    msgs = (select array_agg(greatest(y.a, y.b) order by y.i) from unnest(o.msgs, excluded.msgs) with ordinality as y(a, b, i)),
    sn = (select array_agg(greatest(y.a, y.b) order by y.i) from unnest(o.sn, excluded.sn) with ordinality as y(a, b, i)),
    vs = (select array_agg(greatest(y.a, y.b) order by y.i) from unnest(o.vs, excluded.vs) with ordinality as y(a, b, i));
end $$;

-- Temps d'antenne par jeu (colonnes snaps, vsum, slots de daily_games), depuis les relevés.
create or replace function build_daily_airtime(target_date date) returns void
language plpgsql set search_path = public, pg_catalog as $$
declare
  jour text := to_char(target_date, 'YYYY-MM-DD');
  t0 bigint := (extract(epoch from (target_date::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  t1 bigint := (extract(epoch from ((target_date + 1)::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  peri text[] := peripherie();
begin
  if target_date >= (now() at time zone 'Europe/Paris')::date then return; end if;
  if not jour_entier('snaps', t0) then return; end if;
  with x as (select c, g, count(*)::int as n, sum(v)::bigint as vs, count(distinct t / 120000)::int as sl
             from snaps where t >= t0 and t < t1 and live = 1 and g <> 'Hors ligne' group by c, g),
       y as (select c, g, n, vs, sl from x
             union all select '*', g, sum(n)::int, sum(vs)::bigint, sum(sl)::int from x where c <> all (peri) group by g)
  insert into daily_games as o (d, c, g, snaps, vsum, slots)
  select jour, y.c, y.g, y.n, y.vs, y.sl from y
  on conflict (d, c, g) do update set
    snaps = greatest(o.snaps, excluded.snaps), vsum = greatest(o.vsum, excluded.vsum), slots = greatest(o.slots, excluded.slots);
  -- jeux où l'on a écrit sans relevé live : mesuré à zéro
  update daily_games set snaps = 0, vsum = 0, slots = 0 where d = jour and snaps is null;
  -- de même pour les personnes, si les présences du jour ont déjà été résumées (périphérie : pas mesuré, reste null)
  if exists (select 1 from daily_spread where d = jour) then
    update daily_games set uniq = 0, msgs = 0 where d = jour and uniq is null and g <> '?' and c <> all (peri);
  end if;
end $$;

-- Changements de jeu : mêmes règles que switchesOf() de legacy.js. Relevé live sur un jeu puis, 6 min au plus après, relevé live sur un
-- autre ; 20 min de chaque côté ; le chat n'est rapporté qu'aux minutes du même live (relevés à 10 min au plus les uns des autres).
create or replace function build_game_changes(target_date date) returns void
language plpgsql set search_path = public, pg_catalog as $$
declare
  w constant bigint := 1200000;             -- 20 minutes
  t0 bigint := (extract(epoch from (target_date::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  t1 bigint := (extract(epoch from ((target_date + 1)::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  maintenant bigint := (extract(epoch from now())*1000)::bigint;
  chat boolean;
begin
  if target_date >= (now() at time zone 'Europe/Paris')::date then return; end if;
  if not jour_entier('snaps', t0) then return; end if;
  chat := jour_entier('minutes', t0);       -- sans les minutes du jour, mb et ma restent null
  -- journée entière : refaite. Des relevés arrivés en retard peuvent déplacer un changement, l'ancien ne doit pas rester à côté
  delete from game_changes o where o.t >= t0 and o.t < t1 and exists (select 1 from snaps q where q.c = o.c and q.t >= t0 and q.t < t1);
  with s as (select c, t, live, g, lag(t) over o as pt, lag(live) over o as pl, lag(g) over o as pg
             from snaps where t >= t0 - 1800000 and t < t1 + 1800000 window o as (partition by c order by t)),
  -- suite = un même live : on en change à un relevé hors live ou à un trou de plus de 10 min
  l as (select s.*, count(*) filter (where live <> 1 or pl is distinct from 1 or t - pt > 600000) over (partition by c order by t) as suite from s),
  r as (select l.*, min(t) over (partition by c, suite) as debut, max(t) over (partition by c, suite) as fin,
               lead(t, 1) over (partition by c, suite order by t) as t1er, lead(t, 2) over (partition by c, suite order by t) as t2e
        from l where live = 1),
  ch as (select c, t, pg as g_from, g as g_to, debut, fin, t1er, t2e from r
         where pl = 1 and pg <> g and t - pt <= 360000 and t >= t0 and t < t1),
  x as (select ch.*, a.vb, a.nb, b.va, b.na,
               greatest(ch.debut, ch.t - w) as m0,                              -- début du chat « avant »
               case when maintenant - ch.t >= w and ch.t2e is not null and ch.t1er < ch.t + w then least(ch.fin, ch.t + w) end as m1
        from ch
        cross join lateral (select avg(q.v) as vb, count(*) as nb from snaps q
                            where q.c = ch.c and q.t >= ch.t - w and q.t < ch.t and q.live = 1 and q.g = ch.g_from) a
        cross join lateral (select avg(q.v) as va, count(*) as na from snaps q
                            where q.c = ch.c and q.t >= ch.t and q.t <= ch.t + w and q.live = 1 and q.g = ch.g_to) b)
  insert into game_changes as o (c, t, g_from, g_to, vb, va, mb, ma)
  select x.c, x.t, x.g_from, x.g_to, x.vb,
         case when maintenant - x.t >= w and x.na >= 3 then x.va end,
         case when chat and x.nb >= 3 then
           (select coalesce(sum(m.m), 0) from minutes m where m.c = x.c and m.t >= x.m0 and m.t < x.t)::float8
           / nullif(greatest(ceil(x.t / 60000.0) - ceil(x.m0 / 60000.0), 0), 0) end,
         case when chat and x.m1 is not null then
           (select coalesce(sum(m.m), 0) from minutes m where m.c = x.c and m.t >= x.t and m.t < x.m1)::float8
           / nullif(greatest(ceil(x.m1 / 60000.0) - ceil(x.t / 60000.0), 0), 0) end
  from x
  on conflict (c, t) do update set g_from = excluded.g_from, g_to = excluded.g_to, vb = coalesce(excluded.vb, o.vb),
    va = coalesce(excluded.va, o.va), mb = coalesce(excluded.mb, o.mb), ma = coalesce(excluded.ma, o.ma);
end $$;

-- Moments : mêmes règles que moments() de legacy.js. Une minute d'au moins 10 messages et 2,5 fois la médiane des minutes des 20 min
-- d'avant (5 au moins) ; les 3 plus forts scores (m / max(médiane, 1)) de chaque chaîne, à 10 min d'écart au moins.
create or replace function build_daily_moments(target_date date) returns void
language plpgsql set search_path = public, pg_catalog as $$
declare
  jour text := to_char(target_date, 'YYYY-MM-DD');
  t0 bigint := (extract(epoch from (target_date::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  t1 bigint := (extract(epoch from ((target_date + 1)::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  x record; chaine text; pris bigint[];
begin
  if target_date >= (now() at time zone 'Europe/Paris')::date then return; end if;
  if not jour_entier('minutes', t0) then return; end if;
  -- journée entière : les chaînes qui ont encore leurs minutes sont refaites
  delete from daily_moments o where o.d = jour and exists (select 1 from minutes m where m.c = o.c and m.t >= t0 and m.t < t1);
  for x in
    select m.c, m.t, m.m, m.g, m.k, m.r, m.h, m.n, m.q, m.e, b.base
    from minutes m
    cross join lateral (select count(*) as nb, percentile_cont(0.5) within group (order by p.m) as base
                        from minutes p where p.c = m.c and p.t >= m.t - 1200000 and p.t < m.t) b
    where m.t >= t0 and m.t < t1 and m.m >= 10 and b.nb >= 5 and m.m >= greatest(10, 2.5 * b.base)
    order by m.c, m.m / greatest(b.base, 1) desc, m.t
  loop
    if x.c is distinct from chaine then chaine := x.c; pris := '{}'; end if;
    continue when cardinality(pris) >= 3 or exists (select 1 from unnest(pris) as y where abs(y - x.t) < 600000);
    pris := pris || x.t;
    insert into daily_moments (c, t, d, m, base, g, kt, va, r, h, n, q, e)
    values (x.c, x.t, jour, x.m, x.base, x.g,
            case when jsonb_typeof(x.k) = 'object' then (select coalesce(sum(value::numeric), 0)::int from jsonb_each_text(x.k)) else 0 end,
            coalesce((x.k->>'va')::numeric, 0)::int, x.r, x.h, x.n, x.q,
            case when jsonb_typeof(x.e) = 'array' then x.e->0->>0 end)
    on conflict (c, t) do nothing;
  end loop;
end $$;

-- Participation avec et sans pub déclarée : mêmes règles que partBy() et brandData() de legacy.js. Une minute compte si un relevé live
-- existe au plus tard 30 s après elle et au plus 2 min 30 avant ; son état de pub est le dernier relevé de chan_meta à cette minute.
create or replace function build_daily_ads(target_date date) returns void
language plpgsql set search_path = public, pg_catalog as $$
declare
  jour text := to_char(target_date, 'YYYY-MM-DD');
  t0 bigint := (extract(epoch from (target_date::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  t1 bigint := (extract(epoch from ((target_date + 1)::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
begin
  if target_date >= (now() at time zone 'Europe/Paris')::date then return; end if;
  if not (jour_entier('minutes', t0) and jour_entier('snaps', t0)) then return; end if;
  with x as (select m.c, m.u, m.m, s.v, p.br
             from minutes m
             cross join lateral (select q.v from snaps q where q.c = m.c and q.live = 1 and q.t <= m.t + 30000 and q.t >= m.t - 150000
                                 order by q.t desc limit 1) s
             cross join lateral (select h.br from chan_meta h where h.c = m.c and h.t <= m.t order by h.t desc limit 1) p
             where m.t >= t0 and m.t < t1),
       a as (select x.c,
                    array[count(*) filter (where br = 1), coalesce(sum(v) filter (where br = 1), 0),
                          coalesce(sum(u) filter (where br = 1), 0), coalesce(sum(m) filter (where br = 1), 0)]::bigint[] as avec,
                    array[count(*) filter (where br = 0), coalesce(sum(v) filter (where br = 0), 0),
                          coalesce(sum(u) filter (where br = 0), 0), coalesce(sum(m) filter (where br = 0), 0)]::bigint[] as sans
             from x group by x.c),
       nv as (select q.c, coalesce(a.avec, '{0,0,0,0}'::bigint[]) as avec, coalesce(a.sans, '{0,0,0,0}'::bigint[]) as sans
              from daily_streamer_rollup q left join a on a.c = q.c where q.d = jour)
  update daily_streamer_rollup r set ad_on = nv.avec, ad_off = nv.sans
  from nv
  where r.d = jour and r.c = nv.c and (r.ad_on is null or nv.avec[1] + nv.sans[1] >= r.ad_on[1] + r.ad_off[1]);
end $$;

-- Ambiance et types de messages du jour, copiés de « words » (purgée après 30 jours). Renvoie le nombre de lignes écrites.
create or replace function build_daily_talk(target_date date) returns integer
language plpgsql set search_path = public, pg_catalog as $$
declare jour text := to_char(target_date, 'YYYY-MM-DD'); k integer;
begin
  if target_date >= (now() at time zone 'Europe/Paris')::date then return 0; end if;
  update daily_streamer_rollup r set
    moods = case when jsonb_typeof(w.moods) = 'object' then w.moods else '{}'::jsonb end,
    kinds = case when jsonb_typeof(w.k) = 'object' then w.k else '{}'::jsonb end,
    talk_n = w.n
  from words w
  where w.d = jour and w.c = r.c and r.d = jour and (r.talk_n is null or w.n >= r.talk_n);
  get diagnostics k = row_count;
  return k;
end $$;

create or replace function backfill_daily_talk() returns integer
language plpgsql set search_path = public, pg_catalog as $$
declare k integer := 0; x record;
begin
  for x in select distinct d from words where d < to_char((now() at time zone 'Europe/Paris')::date, 'YYYY-MM-DD') order by d loop
    k := k + build_daily_talk(x.d::date);
  end loop;
  return k;
end $$;

-- Tout ce qui vient des présences et de « switches » : répartition des viewers, concentration et mobilité par chaîne, viewers communs
-- qui changent de stream, délai des passages, personnes par jeu et jeux communs, esquisses supplémentaires de daily_hll. Les présences
-- ne sont gardées qu'un jour après la journée : le calcul de nuit ne peut traiter que la veille. Passe APRÈS run_daily_overlap_rollup,
-- qui supprime et réinsère daily_overlap_matrix et daily_switches_rollup. Cœur seulement (26/12/2026) : « sur 2 chaînes ou plus » n'a pas le
-- même sens avec dix fois plus de chaînes. Pour une chaîne de périphérie, ces colonnes restent null.
create or replace function build_daily_crowd(target_date date) returns void
language plpgsql set search_path = public, pg_catalog as $$
declare
  jour text := to_char(target_date, 'YYYY-MM-DD');
  t0 bigint := (extract(epoch from (target_date::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  passages boolean;                         -- « switches » a des lignes ce jour-là ; sinon les passages sont inconnus (null)
  peri text[] := peripherie();
begin
  if target_date >= (now() at time zone 'Europe/Paris')::date then return; end if;
  if not jour_entier('presence', t0) then return; end if;
  passages := exists (select 1 from switches where d = jour);

  -- tables de travail, avec leurs statistiques (≈ 80 000 lignes de présence par jour : pas de jointure à l'aveugle)
  create temporary table crowd_uc on commit drop as          -- un viewer sur une chaîne
    select u, c, sum(n)::bigint as n from presence where d = jour and c <> all (peri) group by u, c;
  create temporary table crowd_v on commit drop as           -- un viewer
    select x.u, count(*)::int as k, sum(x.n)::bigint as msgs, coalesce(max(s.moves), 0)::bigint as moves
    from crowd_uc x left join (select u, sum(n) as moves from switches where d = jour and a <> all (peri) and b <> all (peri) group by u) s on s.u = x.u
    group by x.u;
  create temporary table crowd_ug on commit drop as          -- un viewer sur un jeu connu d'une chaîne
    select u, c, g, sum(n)::bigint as n from presence where d = jour and c <> all (peri) and g not in ('?', 'Hors ligne') group by u, c, g;
  analyze crowd_uc; analyze crowd_v; analyze crowd_ug;

  -- répartition (spreadOf). La ligne n'est remplacée que si rien de ce qui ne peut que monter n'a baissé (viewers, viewers sur 2 chaînes
  -- ou plus, bavards) ; les mobiles gardent le plus grand des deux (greatest ignore un null).
  insert into daily_spread as o (d, actives, one, two, more, single, talk3, talk3one, movers, often)
  select jour, count(*), count(*) filter (where k = 1), count(*) filter (where k = 2), count(*) filter (where k > 2),
         count(*) filter (where msgs = 1), count(*) filter (where msgs >= 3), count(*) filter (where msgs >= 3 and k = 1),
         case when passages then count(*) filter (where moves >= 1) end, case when passages then count(*) filter (where moves >= 3) end
  from crowd_v having count(*) > 0
  on conflict (d) do update set actives = excluded.actives, one = excluded.one, two = excluded.two, more = excluded.more,
    single = excluded.single, talk3 = excluded.talk3, talk3one = excluded.talk3one,
    movers = greatest(o.movers, excluded.movers), often = greatest(o.often, excluded.often)
  where excluded.actives >= o.actives and excluded.two + excluded.more >= o.two + o.more and excluded.talk3 >= o.talk3;

  -- par chaîne. 10 % : arrondi au-dessus, en virgule flottante comme Math.ceil(nombre * .1) du tableau de bord
  with x as (select u, c, n, row_number() over (partition by c order by n desc) as rang, count(*) over (partition by c) as tot from crowd_uc),
       a as (select x.c, coalesce(sum(x.n) filter (where x.rang <= ceil(x.tot * 0.1::float8)), 0)::int as top10,
                    (count(*) filter (where v.k >= 2))::int as multi,
                    case when passages then (count(*) filter (where v.moves >= 1))::int end as movers,
                    case when passages then (count(*) filter (where v.moves >= 3))::int end as often
             from x join crowd_v v on v.u = x.u group by x.c)
  update daily_streamer_rollup r set top10_msgs = greatest(r.top10_msgs, a.top10), multi = greatest(r.multi, a.multi),
    movers = greatest(r.movers, a.movers), often = greatest(r.often, a.often)
  from a where r.d = jour and r.c = a.c;

  -- viewers communs qui ont changé de stream : seuls ceux qui ont un passage et au moins 2 chaînes entrent dans la jointure
  if passages then
    with mv as (select x.u, x.c, v.moves from crowd_uc x join crowd_v v on v.u = x.u where v.moves >= 1 and v.k >= 2),
         p as (select x.c as a, y.c as b, count(*)::int as n, (count(*) filter (where x.moves >= 3))::int as f
               from mv x join mv y on y.u = x.u and y.c <> x.c group by x.c, y.c),
         nv as (select o.a, o.b, coalesce(p.n, 0) as n, coalesce(p.f, 0) as f
                from daily_overlap_matrix o left join p on p.a = o.a and p.b = o.b where o.d = jour and o.a <> all (peri) and o.b <> all (peri))
    update daily_overlap_matrix m set shared_move = greatest(m.shared_move, nv.n), shared_often = greatest(m.shared_often, nv.f)
    from nv where m.d = jour and m.a = nv.a and m.b = nv.b;
  end if;

  -- délai médian des passages (flowsOf) : présences voisines d'un viewer sur deux chaînes, écart entre -10 min et 3 h, plancher 0
  with p as (select c, f, lag(c) over o as pc, lag(l) over o as pl from presence where d = jour and c <> all (peri) window o as (partition by u order by f, l, c, g)),
       x as (select pc as a, c as b, percentile_cont(0.5) within group (order by greatest(f - pl, 0)) / 60000.0 as gap
             from p where pc <> c and f - pl >= -600000 and f - pl <= 10800000 group by pc, c)
  update daily_switches_rollup s set gap_min = x.gap from x where s.d = jour and s.a = x.a and s.b = x.b;

  -- personnes et messages par jeu, par chaîne et pour toutes ensemble
  with y as (select c, g, count(*)::int as uniq, sum(n)::int as msgs from crowd_ug group by c, g
             union all select '*', g, count(distinct u)::int, sum(n)::int from crowd_ug group by g)
  insert into daily_games as o (d, c, g, uniq, msgs)
  select jour, y.c, y.g, y.uniq, y.msgs from y
  on conflict (d, c, g) do update set uniq = greatest(o.uniq, excluded.uniq), msgs = greatest(o.msgs, excluded.msgs);
  -- jeux diffusés sans un message : mesuré à zéro. Jeux sans relevé, si le temps d'antenne du jour est déjà calculé : de même.
  update daily_games set uniq = 0, msgs = 0 where d = jour and uniq is null and g <> '?' and c <> all (peri);
  if exists (select 1 from daily_games where d = jour and snaps is not null) and jour_entier('snaps', t0) then
    update daily_games set snaps = 0, vsum = 0, slots = 0 where d = jour and snaps is null;
  end if;

  with x as (select distinct u, g from crowd_ug)
  insert into daily_game_pairs as o (d, a, b, shared)
  select jour, x.g, y.g, count(*) from x join x y on y.u = x.u and y.g collate "C" > x.g collate "C"
  group by x.g, y.g
  on conflict (d, a, b) do update set shared = greatest(o.shared, excluded.shared);

  -- esquisses (mêmes hachage et registres que build_daily_hll). Fusion avec l'esquisse déjà là, maximum par registre : rien ne baisse.
  -- « *2 » est écrite même vide, « *> » et « *3 » aussi quand « switches » a le jour : une journée mesurée à zéro compte dans « days ».
  with h as (select u, ('x' || substr(md5(u), 1, 16))::bit(64) as b from crowd_v),
       hv as (select u, substring(b from 1 for 11)::bit(11)::int as j,
                     coalesce(nullif(position('1' in substring(b from 12 for 53)::text), 0), 54) as rang from h),
       src as (select '*2' as c, u from crowd_v where k >= 2
               union all select '*>', u from crowd_v where passages and moves >= 1
               union all select '*3', u from crowd_v where passages and moves >= 3
               union all select distinct '#' || g, u from crowd_ug),
       r as (select src.c, hv.j, max(hv.rang) as m from src join hv on hv.u = src.u group by src.c, hv.j),
       cles as (select c from r union select '*2' union select '*>' where passages union select '*3' where passages),
       ancien as materialized (select c, regs || ''::bytea as regs from daily_hll where d = jour and c ~ '^[*#].')
  insert into daily_hll (d, c, regs)
  select jour, k.c, decode(string_agg(lpad(to_hex(greatest(coalesce(r.m, 0), coalesce(get_byte(a.regs, s.j), 0))), 2, '0'), '' order by s.j), 'hex')
  from cles k
  cross join generate_series(0, 2047) as s(j)
  left join r on r.c = k.c and r.j = s.j
  left join ancien a on a.c = k.c
  group by k.c
  on conflict (d, c) do update set regs = excluded.regs;

  drop table crowd_uc, crowd_v, crowd_ug;
end $$;

-- Retours : viewers actifs la veille qui ont réécrit le jour d, par chaîne et sur tout le réseau ('*'). Il faut les présences entières
-- des DEUX jours : avec une journée gardée après la sienne, le calcul doit passer entre minuit à Paris et minuit UTC (job daily-retours).
create or replace function build_daily_returns(target_date date) returns void
language plpgsql set search_path = public, pg_catalog as $$
declare
  jour text := to_char(target_date, 'YYYY-MM-DD');
  veille text := to_char(target_date - 1, 'YYYY-MM-DD');
  t0 bigint := (extract(epoch from (target_date::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  t0v bigint := (extract(epoch from ((target_date - 1)::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  peri text[] := peripherie();
begin
  if target_date >= (now() at time zone 'Europe/Paris')::date then return; end if;
  if not (jour_entier('presence', t0v) and jour_entier('presence', t0)) then return; end if;
  -- des regroupements seulement, aucune jointure entre les deux journées
  with x as (select u, c, bool_or(d = veille) as hier, bool_or(d = jour) as ce_jour from presence where d in (veille, jour) group by u, c),
       z as (select c, (count(*) filter (where hier))::int as base, (count(*) filter (where hier and ce_jour))::int as back
             from x group by c having bool_or(hier) and bool_or(ce_jour)     -- chaînes qui ont des présences les deux jours
             union all
             select '*', (count(*) filter (where hier))::int, (count(*) filter (where hier and ce_jour))::int
             from (select u, bool_or(hier) as hier, bool_or(ce_jour) as ce_jour from x where c <> all (peri) group by u) y
             having count(*) filter (where hier) > 0)
  insert into daily_returns as o (d, c, base, back)
  select jour, z.c, z.base, z.back from z
  on conflict (d, c) do update set base = greatest(o.base, excluded.base), back = greatest(o.back, excluded.back);
end $$;

-- Chiffres du chat de chaque clip (clipStats), tant que ses minutes et les 20 min d'avant sont toutes là. La ligne reçoit un nouveau
-- rev : le tableau de bord la recharge. Un clip sans aucune minute pendant n'est pas écrit. Un clip recalé après coup (ingest change ts
-- quand la position exacte est connue) est noté de nouveau : cts garde le ts noté, et cm ne vaut que si cts = ts. Renvoie le nombre de
-- clips notés.
create or replace function build_clip_scores() returns integer
language plpgsql set search_path = public, pg_catalog as $$
declare
  auj bigint := (extract(epoch from ((now() at time zone 'Europe/Paris')::date::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  keep numeric := (select (retention->>'minutes')::numeric from collector_status where id = 1);
  premiere bigint := (select min(t) from minutes);
  plancher bigint;
  n integer;
begin
  if premiere is null then return 0; end if;
  plancher := greatest(premiere, coalesce((extract(epoch from now())*1000 - keep*86400000)::bigint, premiere));
  with k as (select c, id, (ts / 60000) * 60000 as a, floor((ts + d::numeric * 1000) / 60000)::bigint * 60000 as b
             from clips where cts is distinct from ts and ts < auj and (ts / 60000) * 60000 - 1200000 >= plancher),
       x as (select k.c, k.id, p.m, p.k as types, q.base
             from k
             cross join lateral (select m.m, m.k from minutes m where m.c = k.c and m.t >= k.a and m.t <= k.b order by m.m desc, m.t limit 1) p
             cross join lateral (select case when count(*) >= 5 then percentile_cont(0.5) within group (order by m.m) end as base
                                 from minutes m where m.c = k.c and m.t >= k.a - 1200000 and m.t < k.a) q),
       y as (select x.c, x.id, x.m, x.base, coalesce((x.types->>'va')::numeric, 0)::float8 as va,
                    case when jsonb_typeof(x.types) = 'object' then (select sum(value::numeric) from jsonb_each_text(x.types)) end as kn
             from x)
  update clips o set cm = y.m, cb = y.base, cw = y.va / nullif(y.kn, 0), cts = o.ts, rev = nextval('rev_seq')
  from y where o.c = y.c and o.id = y.id;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function build_daily_clips(target_date date) returns void
language plpgsql set search_path = public, pg_catalog as $$
declare
  jour text := to_char(target_date, 'YYYY-MM-DD');
  t0 bigint := (extract(epoch from (target_date::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
  t1 bigint := (extract(epoch from ((target_date + 1)::timestamp at time zone 'Europe/Paris'))*1000)::bigint;
begin
  if target_date >= (now() at time zone 'Europe/Paris')::date then return; end if;
  with s as (select k.c, k.id, k.ts, k.v, k.ti, k.ex, k.cm, k.cw,
                    case when k.cb is not null then k.cm / greatest(k.cb::float8, 1) end as score, -- greatest() ignore un null
                    row_number() over (partition by k.c order by k.v desc, k.id) as rang
             from (select c, id, ts, v, ti, ex, case when cts = ts then cm end as cm, case when cts = ts then cb end as cb,
                          case when cts = ts then cw end as cw
                   from clips where ts >= t0 and ts < t1) k)
  insert into daily_clips as o (d, c, n, ex, scores, top)
  select jour, s.c, count(*), count(*) filter (where s.ex = 1),
         coalesce(array_agg(s.score::real order by s.score) filter (where s.score is not null), '{}'),
         coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'ts', s.ts, 'ti', s.ti, 'v', s.v, 'ex', s.ex, 'm', s.cm, 's', s.score::real, 'w', s.cw)
                            order by s.rang) filter (where s.rang <= 3), '[]')
  from s group by s.c
  on conflict (d, c) do update set n = excluded.n, ex = excluded.ex, scores = excluded.scores, top = excluded.top
    where excluded.n >= o.n; -- jamais remplacé par moins de clips
end $$;

-- Additionne par mois les mots et les emotes des journées qui vont être purgées (27 jours et plus ; cleanup() les efface à 30), chaque
-- journée une seule fois, dans l'ordre : tout ce qui est à max(until) ou avant est déjà compté. Renvoie le nombre de journées ajoutées.
create or replace function build_monthly_words() returns integer
language plpgsql set search_path = public, pg_catalog as $$
declare
  limite text := to_char((now() at time zone 'Europe/Paris')::date - 27, 'YYYY-MM-DD');
  x record; k integer := 0;
begin
  if not pg_try_advisory_xact_lock(hashtext('monthly_words')) then return 0; end if;
  for x in select distinct d from words where d > coalesce((select max(until) from monthly_words), '') and d <= limite order by d loop
    insert into monthly_words as o (m, c, w, e, n, days, until)
    select substr(x.d, 1, 7), y.c, case when jsonb_typeof(y.w) = 'object' then y.w else '{}'::jsonb end,
           case when jsonb_typeof(y.e) = 'object' then y.e else '{}'::jsonb end, y.n, 1, x.d
    from words y where y.d = x.d
    on conflict (m, c) do update set w = jsonb_add_counts(o.w, excluded.w), e = jsonb_add_counts(o.e, excluded.e),
      n = o.n + excluded.n, days = o.days + 1, until = excluded.until;
    -- additionner d'abord, couper ensuite
    update monthly_words set w = jsonb_top_counts(w, 300), e = jsonb_top_counts(e, 100) where m = substr(x.d, 1, 7) and until = x.d;
    k := k + 1;
  end loop;
  return k;
end $$;

-- Toute la nuit en un appel (jobs daily-periodes) : les « days » derniers jours terminés (1 à 14), puis, si textes, ce qui garde du texte
-- au-delà de 30 jours (daily_clips : titres de clips ; monthly_words : mots et emotes), et enfin les chiffres des clips. Chaque
-- calcul est isolé : son échec n'annule pas les autres. Les erreurs sont renvoyées ('' : tout va bien), écrites dans
-- daily_processing_status.last_error de la veille (« périodes : … ») et signalées par un warning. NON COUVERT : une annulation par
-- statement_timeout (57014) n'est pas attrapée par « when others » et annule l'appel entier.
create or replace function build_period_rollups(days int default 6, textes boolean default true) returns text
language plpgsql set search_path = public, pg_catalog as $$
declare
  auj date := (now() at time zone 'Europe/Paris')::date;
  appels text[] := '{}'; a text; f text; i int; erreurs text := '';
begin
  if not pg_try_advisory_xact_lock(hashtext('periodes')) then return ''; end if; -- une seule exécution à la fois
  for i in 1..least(greatest(coalesce(days, 6), 1), 14) loop
    foreach f in array array['build_daily_hours', 'build_daily_airtime', 'build_game_changes', 'build_daily_moments',
                             'build_daily_ads', 'build_daily_talk', 'build_daily_crowd'] loop
      appels := appels || format('%s(date %L)', f, auj - i);
    end loop;
  end loop;
  if textes then
    foreach i in array array[29, 28, 27] loop -- les clips sont purgés à 30 jours : leur résumé est pris juste avant
      appels := appels || format('build_daily_clips(date %L)', auj - i);
    end loop;
    appels := appels || 'build_monthly_words()'::text;
  end if;
  -- en tout dernier : cette mise à jour en masse de « clips » prend des verrous que ingest attend et des rev que le tableau de bord ne
  -- doit pas dépasser avant la validation
  appels := appels || 'build_clip_scores()'::text;

  foreach a in array appels loop
    begin
      execute 'select ' || a;
    exception when others then
      erreurs := concat_ws(' ; ', nullif(erreurs, ''), a || ' : ' || sqlerrm);
    end;
  end loop;

  if erreurs <> '' then
    raise warning 'résumés par période : %', erreurs;
    -- l'erreur d'un autre traitement de la même journée est gardée devant ; la nôtre, déjà écrite, est remplacée
    insert into daily_processing_status as o (day, last_error) values (auj - 1, left('périodes : ' || erreurs, 1000))
    on conflict (day) do update set updated_at = now(),
      last_error = left(concat_ws(' | ', nullif(regexp_replace(o.last_error, '( [|] )?périodes : .*$', ''), ''), excluded.last_error), 1000);
  else
    update daily_processing_status set updated_at = now(), last_error = nullif(regexp_replace(last_error, '( [|] )?périodes : .*$', ''), '')
    where day = auj - 1 and last_error like '%périodes : %';
  end if;
  return erreurs;
end $$;

-- Lectures du tableau de bord : deux chaînes ensemble sur une période, additionnées par la base (une année ferait 250 000 lignes à
-- télécharger). Journées d0 à d1 comprises, textes AAAA-MM-JJ. Des sommes de journées : une même personne vue deux jours compte deux
-- fois. security invoker : la RLS des deux tables s'applique (sans le bon code : aucune paire).
--   period_pairs : pairs = [a, b, communs, communs qui ont changé de stream, communs qui changent souvent, communs des seules journées où
--   ces deux compteurs sont connus] ; move_from : la première de ces journées.
create or replace function period_pairs(d0 text, d1 text) returns jsonb
language sql stable set search_path = public, pg_catalog as $$
  with m as materialized (select x.d, x.a, x.b, x.shared_viewers, x.shared_move, x.shared_often from daily_overlap_matrix x where x.d >= d0 and x.d <= d1),
  p as (select m.a, m.b, sum(m.shared_viewers)::bigint as s, sum(m.shared_move)::bigint as mv, sum(m.shared_often)::bigint as o,
               sum(m.shared_viewers) filter (where m.shared_move is not null)::bigint as sm from m group by m.a, m.b)
  select jsonb_build_object('from', (select min(d) from m), 'to', (select max(d) from m), 'days', (select count(distinct d) from m),
    'move_from', (select min(d) from m where shared_move is not null),
    'pairs', coalesce((select jsonb_agg(jsonb_build_array(p.a, p.b, p.s, p.mv, p.o, p.sm) order by p.s desc, p.a, p.b) from p), '[]'))
$$;
--   period_flows : flows = [a, b, viewers, passages, organiques, avec raid, délai] ; viewers : personnes distinctes de chaque journée,
--   additionnées ; délai : moyenne des délais médians des journées, en minutes, pondérée par les viewers ; gap_from : depuis quand il est connu.
create or replace function period_flows(d0 text, d1 text) returns jsonb
language sql stable set search_path = public, pg_catalog as $$
  with m as materialized (select x.d, x.a, x.b, x.viewers, x.switches, x.organic_switch_count, x.raid_switch_count, x.gap_min
                          from daily_switches_rollup x where x.d >= d0 and x.d <= d1),
  p as (select m.a, m.b, sum(m.viewers)::bigint as v, sum(m.switches)::bigint as s, sum(m.organic_switch_count)::bigint as o, sum(m.raid_switch_count)::bigint as r,
               round((sum(m.gap_min * m.viewers) / nullif(sum(m.viewers) filter (where m.gap_min is not null), 0))::numeric, 1) as g
        from m group by m.a, m.b)
  select jsonb_build_object('from', (select min(d) from m), 'to', (select max(d) from m), 'days', (select count(distinct d) from m),
    'gap_from', (select min(d) from m where gap_min is not null),
    'flows', coalesce((select jsonb_agg(jsonb_build_array(p.a, p.b, p.v, p.s, p.o, p.r, p.g) order by p.v desc, p.a, p.b) from p), '[]'))
$$;

revoke all on function period_pairs(text, text) from public;
grant execute on function period_pairs(text, text) to anon, authenticated, service_role;
revoke all on function period_flows(text, text) from public;
grant execute on function period_flows(text, text) to anon, authenticated, service_role;
revoke all on function jour_entier(text, bigint) from public, anon, authenticated;
grant execute on function jour_entier(text, bigint) to service_role;
revoke all on function build_daily_hours(date) from public, anon, authenticated;
grant execute on function build_daily_hours(date) to service_role;
revoke all on function build_daily_airtime(date) from public, anon, authenticated;
grant execute on function build_daily_airtime(date) to service_role;
revoke all on function build_game_changes(date) from public, anon, authenticated;
grant execute on function build_game_changes(date) to service_role;
revoke all on function build_daily_moments(date) from public, anon, authenticated;
grant execute on function build_daily_moments(date) to service_role;
revoke all on function build_daily_ads(date) from public, anon, authenticated;
grant execute on function build_daily_ads(date) to service_role;
revoke all on function build_daily_talk(date) from public, anon, authenticated;
grant execute on function build_daily_talk(date) to service_role;
revoke all on function backfill_daily_talk() from public, anon, authenticated;
grant execute on function backfill_daily_talk() to service_role;
revoke all on function build_daily_crowd(date) from public, anon, authenticated;
grant execute on function build_daily_crowd(date) to service_role;
revoke all on function build_daily_returns(date) from public, anon, authenticated;
grant execute on function build_daily_returns(date) to service_role;
revoke all on function build_clip_scores() from public, anon, authenticated;
grant execute on function build_clip_scores() to service_role;
revoke all on function build_daily_clips(date) from public, anon, authenticated;
grant execute on function build_daily_clips(date) to service_role;
revoke all on function build_monthly_words() from public, anon, authenticated;
grant execute on function build_monthly_words() to service_role;
revoke all on function build_period_rollups(int, boolean) from public, anon, authenticated;
grant execute on function build_period_rollups(int, boolean) to service_role;

-- Rattrapage à l'exécution de ce script : l'ambiance et les types de messages des journées encore dans « words ».
select backfill_daily_talk();

-- Insertion d'événements de raid (Étape 2 : table raid_events séparée)
-- 29/11/2026 : un raid déjà connu (même chaîne d'origine, même chaîne raidée, mêmes viewers) à moins de 5 s est ignoré. Chaque
-- collecteur date le raid à l'heure de réception : deux collecteurs lancés en même temps (23 et 24/11) l'enregistraient deux fois,
-- à 1 ou 2 ms d'écart, ce que la contrainte raid_events_unique (heure exacte) ne voit pas. Un second raid de la même chaîne
-- quelques dizaines de secondes plus tard reste compté. Les lignes déjà en base ne sont pas touchées.
-- Cela ne protège que les raids : les messages et les passages, eux, restent comptés deux fois si deux collecteurs tournent.
create or replace function ingest_raid(p jsonb) returns void
language plpgsql set search_path = public, pg_catalog as $$
declare r record;
begin
  -- un envoi de raids à la fois : sinon deux collecteurs qui envoient au même instant ne verraient pas la ligne l'un de l'autre
  perform pg_advisory_xact_lock(hashtext('ingest_raid'));
  -- ligne par ligne : un doublon à l'intérieur du même lot est vu aussi
  for r in
    select x.ts, x.from_channel, x.to_channel, x.viewers, x.unique_raiders
    from jsonb_to_recordset(coalesce(p->'raids', '[]')) as x(
      ts bigint, from_channel text, to_channel text, viewers int, unique_raiders int
    )
    order by x.ts
  loop
    insert into raid_events (ts, from_channel, to_channel, viewers, unique_raiders)
      select r.ts, r.from_channel, r.to_channel, r.viewers, r.unique_raiders
      where not exists (
        select 1 from raid_events e
        where e.ts > r.ts - 5000 and e.ts < r.ts + 5000
          and e.from_channel = r.from_channel and e.to_channel = r.to_channel and e.viewers = r.viewers)
    on conflict (ts, from_channel, to_channel) do nothing;
  end loop;
end $$;

-- Sécurité : lecture seule pour la clé publique, écriture réservée à la clé secrète du collecteur
alter table presence enable row level security;
alter table minutes enable row level security;
alter table snaps enable row level security;
alter table events enable row level security;
alter table words enable row level security;
alter table vods enable row level security;
alter table chan_meta enable row level security;
alter table clips enable row level security;
alter table ecoute enable row level security;
alter table switches enable row level security;
alter table channels enable row level security;
alter table collector_status enable row level security;
alter table private_settings enable row level security; -- aucune règle : invisible pour la clé publique
alter table ingested_batches enable row level security; -- idem

-- Nouvelles tables de rollup : lecture publique, écriture service_role uniquement
alter table daily_switches_rollup enable row level security;
alter table daily_streamer_rollup enable row level security;
alter table daily_overlap_matrix enable row level security;
alter table daily_hll enable row level security;
alter table daily_network_rollup enable row level security;
alter table lives enable row level security;
alter table rosters enable row level security;
alter table roster_streamers enable row level security;
alter table raid_events enable row level security;
alter table raid_bilan enable row level security;

-- Droit à l'effacement : supprime les lignes d'un viewer à partir de son empreinte (voir oublier.mjs, qui la calcule avec le sel de config.json).
-- Réservé à la clé secrète. Les agrégats (esquisses HyperLogLog, matrice de chevauchement, historique des lives, bilan des raids) ne contiennent aucune empreinte : rien à y retirer.
create or replace function forget_user(h text) returns jsonb
language plpgsql security definer set search_path = public, pg_catalog as $$
declare a int; b int;
begin
  if h is null or length(h) < 8 then raise exception 'empreinte invalide'; end if;
  delete from presence where u = h; get diagnostics a = row_count;
  delete from switches where u = h; get diagnostics b = row_count;
  return jsonb_build_object('presence', a, 'switches', b);
end $$;
revoke all on function forget_user(text) from public, anon, authenticated;
grant execute on function forget_user(text) to service_role;

-- Deux fonctions sans chemin de recherche fixé (alerte de sécurité Supabase). add_streamers_batch est une fonction historique,
-- créée par schema_phase2_indexes.sql et appelée par personne : elle n'existe pas sur une base neuve.
do $$ begin
  if to_regprocedure('public.add_streamers_batch(text[])') is not null then
    alter function public.add_streamers_batch(text[]) set search_path = public, pg_catalog;
  end if;
end $$;
alter function hll_card(float8, int) set search_path = public, pg_catalog;

drop policy if exists read_all on presence;         create policy read_all on presence for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on minutes;          create policy read_all on minutes for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on snaps;            create policy read_all on snaps for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on events;           create policy read_all on events for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on words;            create policy read_all on words for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on vods;             create policy read_all on vods for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on chan_meta;        create policy read_all on chan_meta for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on clips;            create policy read_all on clips for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on ecoute;           create policy read_all on ecoute for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on switches;         create policy read_all on switches for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on collector_status; create policy read_all on collector_status for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on channels;         create policy read_all on channels for select to anon, authenticated using ((select public.board_ok()));
-- Depuis la 1.3, la clé publique ne peut plus modifier la liste directement : il faut le code (add_channels / remove_channels)
drop policy if exists add_chan on channels;
drop policy if exists del_chan on channels;

-- Politiques pour les nouvelles tables
drop policy if exists read_all on daily_switches_rollup; create policy read_all on daily_switches_rollup for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on daily_streamer_rollup; create policy read_all on daily_streamer_rollup for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on daily_overlap_matrix; create policy read_all on daily_overlap_matrix for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on daily_hll; create policy read_all on daily_hll for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on daily_network_rollup; create policy read_all on daily_network_rollup for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on lives; create policy read_all on lives for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on rosters; create policy read_all on rosters for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on roster_streamers; create policy read_all on roster_streamers for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on raid_events; create policy read_all on raid_events for select to anon, authenticated using ((select public.board_ok()));
drop policy if exists read_all on raid_bilan; create policy read_all on raid_bilan for select to anon, authenticated using ((select public.board_ok()));

revoke all on function ingest(jsonb) from public, anon, authenticated;
revoke all on function ingest_raid(jsonb) from public, anon, authenticated;
revoke all on function cleanup(int, int, int, int, int) from public, anon, authenticated;
revoke all on function db_size_mb() from public, anon, authenticated;
revoke all on function rebuild_bloated_rev_indexes() from public, anon, authenticated;
revoke all on function rebuild_bloated_indexes(int, text, float8) from public, anon, authenticated;
revoke all on function set_board_code(text) from public, anon, authenticated;
-- 09/12/2026 (L8) : purges appelées par pg_cron seulement (rôle propriétaire). Aucun droit pour l'API publique ni pour service_role : le
--   collecteur n'en a pas besoin, et service_role n'a volontairement aucun droit sur board_code_attempts.
revoke all on function purge_rare_words(int, int) from public, anon, authenticated, service_role;
revoke all on function purge_board_code_attempts(int) from public, anon, authenticated, service_role;
revoke all on function add_channels(text, text[]) from public, authenticated;
revoke all on function remove_channels(text, text[]) from public, authenticated;
revoke all on function periphery_max() from public, anon, authenticated; -- appel interne ; service_role : pour le collecteur
revoke all on function peripherie() from public, anon, authenticated;
revoke all on function add_periphery_channels(text, text[]) from public, authenticated;
revoke all on function set_channels_level(text, text[], text, boolean) from public, authenticated;
revoke all on function run_daily_overlap_rollup(date) from public, anon, authenticated;
revoke all on function backfill_daily_rollup(int) from public, anon, authenticated;
grant execute on function ingest(jsonb) to service_role;
grant execute on function ingest_raid(jsonb) to service_role;
grant execute on function cleanup(int, int, int, int, int) to service_role;
grant execute on function db_size_mb() to service_role;
grant execute on function rebuild_bloated_rev_indexes() to service_role;
grant execute on function rebuild_bloated_indexes(int, text, float8) to service_role;
grant execute on function set_board_code(text) to service_role;
grant execute on function run_daily_overlap_rollup(date) to service_role;
grant execute on function backfill_daily_rollup(int) to service_role;
grant execute on function channel_history(text, int) to anon, authenticated, service_role;
grant execute on function period_reach(text[], int) to anon, authenticated, service_role;
grant execute on function network_history(int) to anon, authenticated, service_role;
grant execute on function channel_participation(int) to anon, authenticated, service_role;
revoke all on function build_daily_participation(date) from public, anon, authenticated;
grant execute on function build_daily_participation(date) to service_role;
revoke all on function channel_moderation(int) from public;
grant execute on function channel_moderation(int) to anon, authenticated, service_role;
revoke all on function build_daily_moderation(date) from public, anon, authenticated;
grant execute on function build_daily_moderation(date) to service_role;
revoke all on function flows_by_day(text, date, date, int) from public, authenticated;
grant execute on function flows_by_day(text, date, date, int) to anon, service_role;
revoke all on function build_daily_hll(text) from public, anon, authenticated;
grant execute on function build_daily_hll(text) to service_role;
grant select on daily_hll to anon, authenticated;
revoke all on function build_daily_network_peak(date) from public, anon, authenticated;
grant execute on function build_daily_network_peak(date) to service_role;
revoke insert, update, delete on daily_network_rollup from anon, authenticated;
grant select on daily_network_rollup to anon, authenticated;
revoke all on function build_lives() from public, anon, authenticated;
grant execute on function build_lives() to service_role;
grant execute on function channel_lives(text, int) to anon, authenticated, service_role;
revoke insert, update, delete on lives from anon, authenticated;
grant select on lives to anon, authenticated;
revoke all on function build_raid_bilan() from public, anon, authenticated;
grant execute on function build_raid_bilan() to service_role;
revoke all on raid_bilan from anon, authenticated;
grant select on raid_bilan to anon, authenticated;
grant execute on function add_channels(text, text[]) to anon, service_role;
grant execute on function remove_channels(text, text[]) to anon, service_role;
grant execute on function periphery_max() to service_role;
grant execute on function peripherie() to service_role;
grant execute on function add_periphery_channels(text, text[]) to anon, service_role;
grant execute on function set_channels_level(text, text[], text, boolean) to anon, service_role;

-- Droits explicites (Supabase en donne déjà par défaut ; on les resserre)
revoke insert, update, delete on presence, minutes, snaps, events, words, vods, chan_meta, clips, ecoute, switches, collector_status, channels from anon, authenticated;
revoke all on private_settings, ingested_batches from anon, authenticated;
revoke insert, update, delete on daily_hll, daily_switches_rollup, daily_streamer_rollup, daily_overlap_matrix, rosters, roster_streamers, raid_events from anon, authenticated;
grant select on presence, minutes, snaps, events, words, vods, chan_meta, clips, ecoute, switches, collector_status, channels to anon, authenticated;
grant select on daily_switches_rollup, daily_streamer_rollup, daily_overlap_matrix, rosters, roster_streamers, raid_events to anon, authenticated;
grant all on all tables in schema public to service_role;
revoke all on board_code_attempts from anon, authenticated, service_role; -- suivi des essais du code : propriétaire seul
grant usage, select on all sequences in schema public to service_role;

-- 30/11/2026 : la clé publique ne garde que la lecture. Supabase donne aussi TRUNCATE, TRIGGER et REFERENCES par défaut ; TRUNCATE
-- ne passe pas par la RLS. Appliqué en base le 30/11 (migration p4_ingest_raid_et_droits_publics).
revoke truncate, trigger, references on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke truncate, trigger, references on tables from anon, authenticated;
