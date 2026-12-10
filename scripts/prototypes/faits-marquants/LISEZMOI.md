# Faits marquants : prototype du détecteur (lecture seule)

Phase 2, pilier A (`IDEES.md`, R1). Ces requêtes cherchent, dans la base de production, les événements qui
pourraient devenir des « faits marquants » (bandeau de la Carte). Elles ne créent rien et n'écrivent rien :
pas de table, pas de fonction, pas d'appel de RPC. Elles ne contiennent aucune donnée ; les résultats et le
rapport du 10/12/2026 sont hors dépôt (`overlap-archives/faits-marquants-2026-12-10/`).

| Fichier | Famille | Source | Recul possible |
|---|---|---|---|
| `01-migrations.sql` | Migrations massives, à l'heure près | `switches`, `presence` | 2 jours (présences gardées 1 jour) |
| `01b-migrations-par-jour.sql` | Migrations à la journée, sans heure | `daily_switches_rollup`, `daily_streamer_rollup`, `daily_overlap_matrix` | tout l'historique des rollups |
| `02-pics-de-chat.sql` | Pics de chat | `minutes` | 7 jours |
| `03-raids.sql` | Raids qui font monter les viewers | `raid_events`, `raid_bilan` | depuis fin novembre (bilan calculé la nuit) |
| `04-changements-de-jeu.sql` | Gains au changement de jeu | `snaps` | 3 jours |

| `02-pics-de-chat-v2.sql` | Pics de chat, second passage : au moins 50 écrivains dans la minute, 3 pics par jour au plus | `minutes`, `raid_events` | 7 jours |
| `03-raids-v2.sql` | Raids, second passage : garde (hausse en 10 min au plus 1,5 × la taille du raid) | `raid_events`, `raid_bilan` | depuis fin novembre |

Les seuils sont écrits en tête de chaque fichier, tels qu'ils ont été fixés avant le passage. Les fichiers `-v2`
suivent le verdict de l'utilisateur du 10/12/2026 sur l'échantillon du premier passage : migrations et changements
de jeu écartés, raids et pics de chat repassés avec les seuils qu'il a fixés.
Vocabulaire : « viewers actifs du chat » = personnes qui ont écrit ; « viewers » = nombre annoncé par Twitch.

## Relancer

1. Changer la date ou les bornes en tête de la requête (bloc `params` ou `b`).
2. Exécuter le fichier tel quel dans le SQL Editor de Supabase ou par l'outil MCP `execute_sql`. Chaque fichier
   ouvre une transaction `read only` avec un `statement_timeout`, et finit par `rollback`.
3. Si une requête dépasse le délai, la découper par jour ; ne pas monter le délai au-delà de 30 s
   (palier gratuit, timeouts 57014 déjà vus).
4. `01-migrations.sql` doit tourner avant 00:00 UTC du surlendemain du jour visé, sinon les présences sont purgées.

Aucune requête ne sort d'empreinte de viewer : seulement des comptes agrégés et des noms de chaînes.
