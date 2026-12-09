-- ============================================================
-- Reconstruction des index gonflés de presence, events et clips (lot L7, 09/12/2026)
-- À lancer par l'utilisateur dans le SQL Editor de Supabase (projet twitch-overlap).
-- Solution durable (reconstruction automatique chaque nuit) : voir scripts/cron_rollup.sql, jobs daily-index-rebuild*.
-- ============================================================
--
-- CE QUE FAIT LE SCRIPT
-- Il reconstruit des index qui ont pris de la place pour rien. Aucune ligne n'est supprimée, aucun index n'est retiré.
-- Gain attendu : 60 à 70 Mo sur 335 (estimation, séance D8 du 09/12, non mesurée).
-- Le gain ne dure pas : les index de presence sont passés de 35 Mo (05/12, après reconstruction) à 76 Mo (09/12).
-- Ce script soulage la base, il ne règle pas la cause.
--
-- MODE D'EMPLOI : UNE INSTRUCTION À LA FOIS
-- NE PAS LANCER LE FICHIER ENTIER. Dans le SQL Editor, SÉLECTIONNER une seule instruction (une requête, ou une ligne
-- « reindex … »), puis Run, attendre la fin, passer à la suivante.
-- Raison : « reindex … concurrently » est refusé dans une transaction, et plusieurs instructions envoyées ensemble forment une
-- transaction. Si le fichier entier part d'un coup, la base répond « cannot run inside a transaction block » et ne change rien.
--
-- MÉTHODE RETENUE (plan A) : reindex index concurrently
-- La collecte continue d'écrire et le tableau de bord continue de lire pendant la reconstruction. C'est un peu plus long.
-- La même commande a réussi sur la base le 05/12 (les cinq index de presence), mais par le connecteur : elle n'a pas été
-- essayée depuis le SQL Editor.
--
-- PLAN B, seulement si une ligne sélectionnée SEULE répond encore « cannot run inside a transaction block »
-- Utiliser le texte de la colonne « plan_b » de l'étape 1 (une ligne par index, à coller et lancer une par une) :
--   begin; set local lock_timeout = '3s'; reindex index public.NOM; commit;
-- Ce reindex simple BLOQUE les écritures sur la table, et presque toutes ses lectures, le temps de la reconstruction
-- (quelques secondes attendues, non mesuré). lock_timeout : si la table est déjà occupée, la commande abandonne après 3 s
-- au lieu de faire la queue et de bloquer tout le monde derrière elle ; il suffit alors de relancer. Il ne limite pas la
-- durée de la reconstruction elle-même.
-- Effet sur le collecteur (vérifié dans collecteur.mjs) : l'envoi en cours attend. S'il échoue (délai dépassé), le lot reste
-- en mémoire, est copié dans en-attente.json et repart toutes les 30 s avec le même identifiant ; la base ignore ce qu'elle a
-- déjà enregistré. Rien n'est perdu ni compté deux fois. Le chat reste lu pendant ce temps. Une notification Windows
-- n'apparaît qu'après 3 échecs de suite (environ 1 min 30).
--
-- DÉLAI MAXIMAL (statement_timeout)
-- D'après la documentation Supabase, une requête lancée depuis le tableau de bord Supabase est coupée à 60 secondes, et un
-- « set statement_timeout » ne repousse pas cette limite. Chaque index devrait prendre quelques secondes (non mesuré).
-- Si une instruction est coupée : voir « EN CAS D'ÉCHEC » en bas.
--
-- QUAND LANCER
-- À ÉVITER : de 04 h 15 à 05 h 15, heure de Paris en hiver (03:15 à 04:15 UTC). Les calculs de nuit tournent à 03:30, 03:40
-- et 04:00 UTC et lisent presence. Ne pas lancer non plus pendant un rejeu de schema.sql.
-- À PRÉFÉRER : en matinée, quand les chats sont calmes (supposition, non mesurée).
-- Le ménage horaire du collecteur peut tomber en même temps : « concurrently » ne le bloque pas, mais attend la fin de ses
-- transactions, ce qui peut allonger une instruction. En cas de coupure, voir « EN CAS D'ÉCHEC ».
--
-- PLACE NÉCESSAIRE (limite de l'offre gratuite : 500 Mo)
-- Pendant une reconstruction, l'ancien et le nouvel index existent ensemble. L'ordre ci-dessous va du plus petit au plus gros
-- nouvel index : les premiers libèrent de la place avant les gros.
-- Pointe estimée en partant de 335 Mo : environ 336 Mo (nouveaux index de 1 à 18 Mo, estimés sur des données fictives de même
-- volume ; presence_pkey, le plus gros, passe en dernier).
-- Pointe dans le pire cas (aucun gain, nouvel index aussi gros que l'ancien) : moins de 400 Mo.
-- Ne pas commencer si l'étape 1 affiche plus de 420 Mo : prévenir d'abord.
-- Un échec laisse un index inutile qui occupe de la place : le retirer AVANT de continuer.


-- ============================================================
-- ÉTAPE 0 : aucun reste d'une tentative précédente (attendu : aucune ligne)
-- ============================================================
select i.relname as index_invalide, round(pg_relation_size(i.oid) / 1048576.0, 1) as mo
from pg_index x join pg_class i on i.oid = x.indexrelid
where i.relnamespace = 'public'::regnamespace and not x.indisvalid;


-- ============================================================
-- ÉTAPE 1 : relevé AVANT (noter ou capturer les deux résultats)
-- ============================================================
-- 1a. Taille de la base et total des index des trois tables
select round(pg_database_size(current_database()) / 1048576.0, 1) as base_mo,
       round(pg_indexes_size('public.presence') / 1048576.0, 1) as index_presence_mo,
       round(pg_indexes_size('public.events') / 1048576.0, 1) as index_events_mo,
       round(pg_indexes_size('public.clips') / 1048576.0, 1) as index_clips_mo;

-- 1b. Chaque index, sa taille, et la commande à lancer (plan A, ou plan B en secours)
select t.relname as nom_table, i.relname as nom_index, round(pg_relation_size(i.oid) / 1048576.0, 1) as mo, x.indisvalid as valide,
       'reindex index concurrently public.' || quote_ident(i.relname) || ';' as plan_a,
       'begin; set local lock_timeout = ''3s''; reindex index public.' || quote_ident(i.relname) || '; commit;' as plan_b
from pg_index x
join pg_class i on i.oid = x.indexrelid
join pg_class t on t.oid = x.indrelid
where t.relnamespace = 'public'::regnamespace and t.relname in ('presence', 'events', 'clips')
order by t.relname, pg_relation_size(i.oid);


-- ============================================================
-- ÉTAPE 2 : reconstruction, UNE LIGNE À LA FOIS, dans cet ordre
-- ============================================================
-- Les noms viennent de schema.sql (« …_pkey » = clé primaire). Un index présent à l'étape 1b mais absent ci-dessous : ne pas y
-- toucher, le signaler.

reindex index concurrently public.clips_rev;
reindex index concurrently public.events_rev;
reindex index concurrently public.events_t;
reindex index concurrently public.events_pkey;
reindex index concurrently public.presence_d;
reindex index concurrently public.presence_c_d;
reindex index concurrently public.presence_c_g;
reindex index concurrently public.clips_ts;

-- Index qui existe en base mais pas dans schema.sql (ancienne migration) : à lancer seulement s'il apparaît à l'étape 1b.
reindex index concurrently public.events_t_type_idx;

reindex index concurrently public.events_c_t;

-- Contrainte d'unicité (t, c, type, frm) d'une ancienne migration, citée dans un commentaire de schema.sql mais pas créée par
-- lui. Sa présence en base n'a pas été vérifiée : à lancer seulement si « events_unique » apparaît à l'étape 1b.
reindex index concurrently public.events_unique;

reindex index concurrently public.clips_pkey;
reindex index concurrently public.presence_rev;
reindex index concurrently public.presence_pkey;


-- ============================================================
-- ÉTAPE 3 : relevé APRÈS
-- ============================================================
-- Relancer les requêtes 1a et 1b et comparer avec le relevé AVANT, puis celle de l'étape 0 (attendu : aucune ligne).
-- Dans les jours qui suivent, relever de nouveau 1a pour voir à quelle vitesse les index regonflent.


-- ============================================================
-- EN CAS D'ÉCHEC
-- ============================================================
-- « relation … does not exist » sur events_t_type_idx ou events_unique : l'index n'existe pas, passer à la ligne suivante.
--
-- « lock timeout », « deadlock detected », délai de 60 s dépassé, connexion coupée : ne pas relancer tout de suite.
--   1. Vérifier qu'aucune reconstruction ne tourne encore (attendu : aucune ligne) :
select pid, state, now() - query_start as depuis, query
from pg_stat_activity
where query ilike '%reindex index%' and state <> 'idle' and pid <> pg_backend_pid();
--   2. Relancer l'étape 0. Un reindex concurrently interrompu peut laisser un index invalide dont le nom finit par « _ccnew »
--      (copie inachevée) ou « _ccold » (ancien index resté après une reconstruction réussie), parfois suivi d'un chiffre.
--      L'index d'origine reste en place dans le premier cas, le nouveau porte le nom d'origine dans le second.
--   3. Retirer UNIQUEMENT un index listé à l'étape 0 ET dont le nom contient « _ccnew » ou « _ccold ». Seul sur sa ligne,
--      en remplaçant le nom, sans les deux tirets :
-- drop index concurrently public.NOM_DE_L_INDEX_ccnew;
--      (Si « cannot run inside a transaction block » : « drop index public.NOM… ; » sans concurrently.)
--      Ne jamais retirer un index dont le nom ne contient ni « _ccnew » ni « _ccold ».
--   4. Relancer la même ligne reindex, à une heure plus calme. Après deux échecs, s'arrêter et signaler le message exact :
--      ce qui est déjà reconstruit reste acquis, on peut s'arrêter n'importe où.


-- ============================================================
-- POUR PLUS TARD (aucune instruction : décision à prendre à part)
-- ============================================================
-- snaps_c_t_idx (environ 3 Mo, en base seulement) double exactement la clé primaire de snaps (c, t). Le retirer serait un
-- choix à valider séparément ; ce script ne touche pas à la table snaps.
