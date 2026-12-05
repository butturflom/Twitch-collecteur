# A0 — Vérification du collecteur, des traitements planifiés et de la rétention

**Date de vérification : 30 novembre 2026**  
**Périmètre : production Supabase + sources versionnées GitHub**  
**Mode : audit en lecture seule. Aucun code applicatif, SQL, donnée, paramètre, secret, branche ou déploiement n'a été modifié.**

## 1. Synthèse exécutive

A0 confirme que le collecteur alimente actuellement la base Supabase et que le nettoyage est réellement appelé. Le dispositif de traitement quotidien est actif. En revanche, la politique de rétention des sources et la fenêtre de récupération des agrégats ne sont pas alignées : les présences sont conservées un jour, tandis que le mécanisme de récupération réexamine sept jours. Pour les journées dont les sources ont disparu, la reconstruction est donc impossible à partir de `presence`.

Un second constat concerne la sémantique des statuts : les journées du 23 au 28 novembre 2026 sont marquées `source_missing` alors que plusieurs agrégats dérivés existent toujours. Le statut signifie ici « source brute absente », pas nécessairement « résultat agrégé absent ». Le code actuel de récupération écrase également le statut HLL en `source_missing` dans ce cas, même lorsque des lignes HLL sont encore présentes.

**Conclusion : le collecteur et les traitements sont actifs, mais la fiabilité de la reconstruction historique n'est pas garantie sur la fenêtre de sept jours. Aucun changement de rétention ou de traitement n'est recommandé avant arbitrage.**

## 2. Projet et preuves de fonctionnement

Projet Supabase examiné : `twitch-overlap` (région `eu-west-1`), état `ACTIVE_HEALTHY`, PostgreSQL 17.

État remonté par `collector_status` lors de la lecture :
- version collecteur : `1.6.14` ;
- statut API déclaré : `ok` (valeur publiée par le collecteur, pas un test indépendant de l'API Twitch) ;
- taille déclarée : **281 Mo** ;
- dernier battement reçu : **30 novembre 2026 à 22:15:53, heure de Paris** ;
- démarrage déclaré : **30 novembre 2026 à 02:19:32, heure de Paris** ;
- rétention effectivement annoncée : présences **1 j**, minutes **7 j**, événements **3 j**, relevés **3 j**.

La table `collector_status` prouve qu'un collecteur version 1.6.14 communique avec la base au moment de l'audit. Elle ne contient pas d'identifiant d'hôte ou de mode d'exécution permettant d'établir si ce processus tourne depuis l'installation Windows ou depuis Docker.

Aucune Edge Function Supabase n'est listée dans le projet. Cela n'empêche pas le collecteur externe de fonctionner.

## 3. Identification du collecteur — résultat partiel

Le dépôt `butturflom/Twitch-collecteur` contient deux implémentations distinctes :
- `collecteur.mjs` à la racine ;
- `collecteur/collecteur.mjs`, utilisée par le Dockerfile du dossier `collecteur/`.

Les deux déclarent la version `1.6.14` et comportent la logique de rétention horaire. Elles ne sont toutefois pas identiques : la variante Docker importe en plus `task-queue.js`, `retry-handler.mjs` et `metrics.mjs`, et son fichier est plus long. Il ne faut donc pas traiter ces deux copies comme strictement interchangeables.

Le `docker-compose.yml` définit un service `collecteur` construit depuis `./collecteur`, avec redémarrage automatique et montage de `./config.json`. Le guide utilisateur du dépôt décrit pour sa part une installation Windows sur PC. Ces éléments documentent deux modes possibles, mais ne prouvent pas lequel héberge le processus actuellement connecté à Supabase.

**État : version active confirmée (1.6.14) ; hôte et copie de code réellement exécutée non identifiés.** Pour lever ce dernier doute, il faudra consulter l'hôte d'exécution (service Windows / tâche planifiée ou conteneur Docker et son image), sans redémarrage ni modification.

## 4. Flux de collecte et sauvegarde des lots

Dans les deux sources versionnées, le flux principal :
1. écoute les chats Twitch et collecte les relevés/événements ;
2. pseudonymise les identifiants de viewers avant envoi via un hash SHA-256 combiné au sel local `cfg.sel` ;
3. envoie les lots à Supabase via RPC `ingest`, et les raids via `ingest_raid` ;
4. conserve localement les lots en attente dans `en-attente.json` pour permettre une reprise après interruption ;
5. utilise des identifiants de lots et `ingested_batches` pour éviter de réappliquer un lot déjà accepté.

Le texte brut des messages n'est pas conservé dans le flux décrit par le code ; le code analyse localement certains signaux et envoie des compteurs/agrégats. La présente vérification n'a pas inspecté un poste collecteur ni ses fichiers locaux, donc la présence effective et la bonne protection des fichiers de configuration et d'attente restent à contrôler sur l'hôte.

## 5. Tâches pg_cron réellement configurées

Trois tâches actives sont présentes dans `cron.job` :

| Job | Planification enregistrée | Commande |
|---|---:|---|
| `daily-overlap-rollup` | `30 3 * * *` | `run_daily_overlap_rollup()` |
| `daily-hll` | `40 3 * * *` | `build_daily_hll(jour précédent)` |
| `daily-overlap-recovery` | `0 4 * * *` | `recover_daily_processing(7)` |

Le fuseau de `pg_cron` est `GMT` et celui de la base est `UTC`. Les horaires du tableau sont donc des horaires UTC, soit 04:30, 04:40 et 05:00 en heure de Paris à la date de l'audit (heure d'hiver).

Historique `cron.job_run_details` consulté sur les 14 derniers jours :
- rollup quotidien : 6 exécutions réussies observées ;
- HLL quotidien : 6 exécutions réussies observées ;
- récupération : 1 exécution réussie observée ;
- dernière exécution des trois jobs : 30 novembre 2026 ; aucun échec n'apparaît dans les lignes retournées.

L'historique conservé/retourné ne permet pas de certifier la continuité sur toute la durée de vie du projet. Les dernières exécutions observées sont réussies.

## 6. Appels réels à cleanup()

La fonction active est `public.cleanup(days_minutes, days_presence, days_events, days_snaps, max_rows)`. Ses valeurs par défaut dans la définition SQL sont 14, 21, 60, 30 jours et 100 000 lignes par table et par passe. **Ces valeurs par défaut ne sont pas les paramètres effectivement utilisés par le collecteur actif.**

Preuves :
- les deux variantes du collecteur contiennent `dailyCleanup()`, appelé au démarrage puis toutes les heures ;
- elles transmettent explicitement les quatre durées de `RETENTION` et `max_rows: 100000` à la RPC `cleanup` ;
- `collector_status.retention` remonte les valeurs 1 / 7 / 3 / 3 jours ;
- `pg_stat_statements` recense 882 appels à la forme PostgREST de `cleanup` avec les cinq paramètres, ainsi que des appels historiques à d'anciennes signatures (4, 2 paramètres). Ces compteurs sont cumulatifs depuis la dernière remise à zéro des statistiques et ne fournissent pas, à eux seuls, la date de chaque appel.

Il n'existe aucun job `pg_cron` dédié à `cleanup()`. L'appel est déclenché par le processus collecteur externe. Les preuves combinées (source versionnée, compteur de requêtes et statut de rétention remonté) établissent que le nettoyage est réellement utilisé ; elles ne permettent pas d'identifier le serveur/hôte qui l'exécute.

### Politique de rétention SQL active

| Source | Règle de suppression de la fonction | Paramètre annoncé |
|---|---|---:|
| `minutes` | horodatage antérieur au seuil | 7 j |
| `presence` | jour antérieur au jour-seuil | 1 j |
| `switches` | même jour-seuil que les présences | 1 j |
| `snaps` | horodatage antérieur au seuil | 3 j |
| `events` | horodatage antérieur au seuil | 3 j |
| `words` | jour antérieur à 30 jours | 30 j, fixe |
| `vods` | horodatage antérieur à 30 jours | 30 j, fixe |
| `chan_meta` | horodatage antérieur à 60 jours | 60 j, fixe |
| `clips` | horodatage antérieur à 30 jours | 30 j, fixe |
| `ecoute` | horodatage antérieur à 60 jours | 60 j, fixe |
| `ingested_batches` | lot antérieur à 3 jours | 3 j, fixe |

Le nettoyage procède par lots limités à 100 000 lignes par table et par passe, avec un maximum de 40 passes par cycle horaire dans le code examiné.

La fonction `cleanup()` ne supprime pas directement les tables dérivées `daily_overlap_matrix`, `daily_streamer_rollup`, `daily_switches_rollup`, `daily_hll`, `daily_network_rollup`, `lives` et `raid_bilan`.

## 7. Cohérence observée des durées et des tables

Les plages présentes au moment de l'audit sont cohérentes avec les paramètres annoncés :
- `presence` : 29–30 novembre ;
- `minutes` : 23–30 novembre ;
- `snaps` et `events` : 27–30 novembre ;
- `switches` : 29–30 novembre ;
- `ingested_batches` : 27–30 novembre.

Les compteurs de tables étaient notamment : presence 354 025 ; minutes 175 276 ; snaps 32 552 ; events 91 850 ; switches 13 254 ; ingested_batches 16 398. Ce sont des instantanés, pas des garanties de capacité ni des seuils contractuels.

## 8. Anomalie confirmée : fenêtre de récupération supérieure à la rétention source

Le job `daily-overlap-recovery` appelle `recover_daily_processing(7)`, qui parcourt les sept journées précédentes. Or le collecteur ne conserve actuellement les présences qu'un jour.

État des journées 23–29 novembre après l'exécution du 30 novembre à 04:00 :

| Jour | Présences sources | Matrice | Rollup streamers | Rollup switches | HLL | Statut |
|---|---:|---:|---:|---:|---:|---|
| 23 nov. | 0 | 958 | 85 | 1 016 | 0 | source_missing |
| 24 nov. | 0 | 957 | 83 | 1 023 | 84 | source_missing |
| 25 nov. | 0 | 870 | 85 | 877 | 86 | source_missing |
| 26 nov. | 0 | 793 | 85 | 821 | 86 | source_missing |
| 27 nov. | 0 | 698 | 84 | 656 | 85 | source_missing |
| 28 nov. | 0 | 680 | 82 | 680 | 83 | source_missing |
| 29 nov. | 187 981 | 798 | 77 | 777 | 78 | complete |

La fonction `recover_daily_processing()` lit le nombre de lignes `presence`. Si ce nombre est nul, elle met `matrix_status` et `hll_status` à `source_missing`, même lorsque les tables dérivées contiennent encore des lignes. Elle ne tente alors aucune reconstruction.

Les fonctions `run_daily_overlap_rollup()` et `build_daily_hll()` retournent elles aussi immédiatement si aucune présence n'existe pour la journée. Elles ne peuvent donc pas recalculer les résultats à partir des seules matrices ou des rollups déjà produits.

**Conséquence :**
- les matrices et rollups existants ne sont pas effacés par cette récupération ;
- les journées 24–28 ont encore des lignes HLL, mais leur statut est ramené à `source_missing` ;
- le 23 novembre ne présente aucune ligne HLL dans l'instantané consulté ; la cause initiale de cette absence n'est pas déterminée ;
- le statut décrit l'absence de source brute, mais ne reflète pas fidèlement la disponibilité du résultat dérivé ;
- une donnée source supprimée par rétention ne peut pas être reconstruite à partir du seul agrégat de matrice pour refaire un HLL.

Cette situation ne prouve pas que les résultats déjà stockés sont faux. Elle prouve que leur reconstruction et leur statut de santé ne sont pas équivalents.

## 9. Risques et priorités sans correction automatique

### P0 — Arbitrage de la politique source / récupération
La fenêtre de récupération de sept jours dépasse la conservation d'un jour des présences. Il faut décider explicitement si la priorité est :
- de conserver davantage de source pour permettre une vraie reconstruction ;
- de raccourcir la fenêtre de récupération pour qu'elle corresponde à la source conservée ;
- ou de documenter une politique où les rollups sont considérés comme définitifs après leur génération, sans promesse de reconstruction.

Aucune option n'est appliquée ni recommandée sans validation métier et mesure de l'impact stockage.

### P0 — Distinguer santé de la source et santé du résultat
Le statut unique `source_missing` est insuffisant pour exprimer « source supprimée, agrégat présent » versus « source et agrégat absents ». Un modèle de statut distinct pourrait être étudié dans un dossier ultérieur, mais il implique une modification SQL et d'interface qui nécessite une autorisation séparée.

### P1 — Identifier le runtime réellement actif
Faire une vérification sur l'hôte : Windows / tâche planifiée ou Docker / conteneur. Comparer le fichier réellement exécuté à la copie GitHub et identifier le mécanisme de mise à jour. Ne pas redémarrer le collecteur pour cette vérification.

### P1 — Contrôler la rétention sur une durée plus longue
Les plages actuelles sont cohérentes avec les paramètres annoncés, mais un instantané ne prouve pas l'absence d'interruption ou de suppression en retard. Une surveillance agrégée des plus anciennes dates par table serait utile.

## 10. Limites de l'audit

Non vérifié :
- identité de l'hôte et chemin du fichier réellement exécuté ;
- contenu du `config.json` local (aucun secret ni fichier local n'a été demandé) ;
- journaux du collecteur sur l'hôte et erreurs locales de ménage ;
- fréquence historique exacte de chaque appel `cleanup()` (les statistiques SQL sont cumulatives) ;
- cause de l'absence de HLL du 23 novembre ;
- historique complet des exécutions pg_cron au-delà des lignes accessibles ;
- éventuels mécanismes externes de sauvegarde/restauration.

## 11. Actions réalisées et non réalisées

Réalisé : lectures SQL, inspection des définitions de fonctions, consultation des jobs et de leur historique, inspection des statistiques de requêtes, lecture des sources versionnées et comparaison des deux variantes du collecteur.

Non réalisé : aucun appel RPC métier, aucune exécution de `cleanup()`, aucun changement SQL, aucune modification de paramètre, aucune suppression/écriture de données, aucun changement de code, aucun redémarrage, aucun déploiement.

## 12. Sources versionnées examinées

- [collecteur.mjs (racine)](collecteur.mjs)
- [collecteur/collecteur.mjs (variante Docker)](collecteur/collecteur.mjs)
- [collecteur/Dockerfile](collecteur/Dockerfile)
- [docker-compose.yml](docker-compose.yml)
- [config.exemple.json](config.exemple.json)
- [schema.sql](schema.sql)
- [LISEZMOI.md](LISEZMOI.md)

