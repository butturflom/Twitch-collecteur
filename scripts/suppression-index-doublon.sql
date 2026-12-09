-- ============================================================
-- Suppression de l'index en double snaps_c_t_idx (lot L7b, 09/12/2026)
-- À lancer par l'utilisateur dans le SQL Editor de Supabase (projet twitch-overlap). Pas encore appliqué.
-- ============================================================
--
-- CE QUE FAIT LE SCRIPT
-- Il retire UN index : public.snaps_c_t_idx, environ 3 Mo. Il double exactement la clé primaire de snaps (c, t) : la clé primaire est
-- déjà un index sur (c, t), le planificateur de requêtes s'en sert à la place, et le doublon coûte une écriture de plus à chaque envoi
-- et 3 Mo de stockage. Aucune ligne de données n'est touchée. L'index n'est pas défini dans schema.sql (il vient d'anciennes migrations
-- rangées dans archives/migrations/, qu'il ne faut pas rejouer) : un rejeu de schema.sql ne le recrée pas.
--
-- MODE D'EMPLOI : UNE INSTRUCTION À LA FOIS
-- NE PAS LANCER LE FICHIER ENTIER. Dans le SQL Editor, SÉLECTIONNER une seule instruction, puis Run, attendre la fin, passer à la suivante.
-- Raison : « drop index concurrently » est refusé dans une transaction, et plusieurs instructions envoyées ensemble forment une
-- transaction. Si le fichier entier part d'un coup, la base répond « cannot run inside a transaction block » et ne change rien.
-- « concurrently » : la collecte continue d'écrire et le tableau de bord de lire pendant la suppression ; l'instruction attend la fin
-- des transactions en cours sur snaps (quelques secondes au plus, attendu, non mesuré).
-- Si une ligne sélectionnée SEULE répond encore « cannot run inside a transaction block » : lancer « drop index public.snaps_c_t_idx; »
-- sans concurrently, dans la même fenêtre. Ce drop simple bloque brièvement les écritures sur snaps (le collecteur renvoie ses lots,
-- rien n'est perdu ni compté deux fois).
--
-- QUAND LANCER
-- Éviter 04:00 à 05:00 UTC (calculs de nuit et reconstruction des index, scripts/cron_rollup.sql) et un rejeu de schema.sql.
-- Indépendant du reste : à lancer avant ou après le rejeu de schema.sql et le job daily-index-rebuild.


-- ============================================================
-- ÉTAPE 1 : CONTRÔLE, à lancer d'abord (lecture seule)
-- ============================================================
-- L'index ne doit être retiré que s'il double bien la clé primaire : mêmes colonnes dans le même ordre, même classe d'opérateurs, même
-- règle de tri, ni condition (index partiel) ni expression, ni contrainte, ni clé primaire lui-même.
-- ATTENDU : exactement UNE ligne, avec double_la_cle_primaire = true, est_primaire = false, est_unique = false, porte_une_contrainte = false.
-- Zéro ligne : l'index n'existe pas, il n'y a rien à faire, s'arrêter.
-- Une ligne avec une autre valeur : NE PAS CONTINUER, signaler le résultat tel quel.
select i.relname as index_a_retirer,
       pg_get_indexdef(i.oid) as definition,
       pg_get_indexdef(p.indexrelid) as cle_primaire,
       (x.indkey = p.indkey and x.indclass = p.indclass and x.indcollation = p.indcollation and x.indoption = p.indoption
        and x.indpred is null and x.indexprs is null and p.indpred is null and p.indexprs is null) as double_la_cle_primaire,
       x.indisprimary as est_primaire,
       x.indisunique as est_unique,
       exists (select 1 from pg_constraint c where c.conindid = i.oid) as porte_une_contrainte,
       round(pg_relation_size(i.oid) / 1048576.0, 1) as mo
from pg_index x
join pg_class i on i.oid = x.indexrelid
join pg_index p on p.indrelid = x.indrelid and p.indisprimary
where x.indrelid = 'public.snaps'::regclass and i.relname = 'snaps_c_t_idx';


-- ============================================================
-- ÉTAPE 2 : suppression, SEULEMENT si l'étape 1 a donné le résultat attendu
-- ============================================================
-- « if exists » : sans effet si l'index a déjà disparu. Aucun autre index n'est nommé : jamais la clé primaire snaps_pkey.
drop index concurrently if exists public.snaps_c_t_idx;


-- ============================================================
-- ÉTAPE 3 : vérification
-- ============================================================
-- ATTENDU : snaps_pkey et snaps_rev seulement, aucun index invalide (indisvalide = true partout), snaps_c_t_idx absent.
select i.relname as nom_index, x.indisvalid as indisvalide, round(pg_relation_size(i.oid) / 1048576.0, 1) as mo
from pg_index x join pg_class i on i.oid = x.indexrelid
where x.indrelid = 'public.snaps'::regclass
order by i.relname;
-- Taille de la base : le gain attendu est d'environ 3 Mo.
select round(pg_database_size(current_database()) / 1048576.0, 1) as base_mo;


-- ============================================================
-- RETOUR ARRIÈRE (seulement si une lecture du tableau de bord ou du collecteur devient lente après la suppression)
-- ============================================================
-- Recrée l'index tel qu'il était, dans une instruction à lancer seule (même règle : « concurrently » refuse la transaction).
-- La création lit toute la table snaps : quelques secondes ; la collecte continue.
-- create index concurrently if not exists snaps_c_t_idx on public.snaps (c, t);
--
-- Si « drop index concurrently » a été interrompu (délai de 60 s, connexion coupée), il peut rester un index invalide nommé
-- snaps_c_t_idx : l'étape 3 le montre avec indisvalide = false. Le retirer par :
--   drop index concurrently if exists public.snaps_c_t_idx;
-- Après deux échecs, s'arrêter et signaler le message exact.
