# Calculs du tableau de bord

Audit R1 du 27/11/2026 : chaque chiffre, sa formule, sa source, sa limite. Établi par lecture de `app/src/legacy/legacy.js`, `collecteur.mjs`, `schema.sql` et d'une partie de `app/src`, avec des mesures en base (lecture seule) le 27/11. À mettre à jour quand un calcul change.

**Non audité** : rapports PDF et CSV (`export-utils.ts`, `report.ts`, `scripts/rapport-mensuel.mjs` hors les trois règles notées en §3), graphiques d'historique (`history.tsx`), signaux animés de la Carte, mode « Ce navigateur », panneau d'état.

## 1. Problèmes relevés et leur état

Corrigés dans le tableau de bord 2.0.5 (27/11), sauf mention.

| N° | Problème | Mesure du 27/11 | État |
|---|---|---|---|
| 1 | Heures de stream : pauses entre deux lives comprises | 3 463 h contre 1 170 h réelles | ✅ tranches de 2 min en live |
| 2 | Sous un même titre, des jours différents selon la table | actifs depuis le 26/11, messages depuis le 22/11 | ✅ « Tout », 7 et 30 jours bornés au début commun des présences, minutes et relevés |
| 3 | Viewers de raid additionnés aux subs dans « Communautés investies » | 72 % du total sur 24 h | ✅ nouveau classement : part qui écrit chaque minute, puis messages pour 1 000 viewers |
| 4 | Trois comptages des migrations | 5 109 estimés contre 7 141 comptés | ✅ source unique `switches` ; les rollups l'utilisaient déjà |
| 5 | Part « raid » des migrations en nombres | | ✅ plus de nombre, un signe sur le trajet. Les rollups gardent leurs colonnes, non affichées |
| 6 | Quatre définitions de « part en commun » | | ✅ « part des viewers actifs de A vus chez B », A étant la plus petite des deux ; ressemblance pour classer |
| 7 | Fidélité du chat : un partant vers deux chaînes compte deux fois | 26/11 : 5 396 départs comptés, 5 068 partants distincts parmi les actifs | ✅ dans `schema.sql` (2.0.6) ; appliqué en base le 27/11, journées à partir du 26/11 |
| 8 | Recommandations de raid : score relatif, passages après raid compris | | ✅ dit à l'écran, passages affichés |
| 9 | « N h de données » : somme des durées de tous les viewers | trouvé pendant la correction | ✅ retiré |

## 2. Hiérarchie des données

Du plus solide au plus fragile. Un chiffre vaut au mieux ce que vaut sa source la plus fragile.

| Rang | Donnée | Source | Ce qu'elle dit | Limite |
|---|---|---|---|---|
| 1 | Viewers, direct, jeu, titre | API Twitch, un relevé toutes les 2 min (`snaps`) | Audience annoncée par Twitch | Début et fin d'un live à ± 2 min ; rien sans API |
| 1 | Messages | Chat lu en direct (`minutes`) | Volume exact pendant l'écoute | Trous si le collecteur s'arrête ; commandes `!` comprises, bots connus exclus |
| 2 | **Viewers actifs** | Pseudos hachés ayant écrit (`presence`) | Qui participe | Les silencieux sont invisibles ; un message suffit |
| 2 | Subs, bits, raids reçus | Annonces du chat (`events`, `raid_events`) | Faits datés | Seulement chez les chaînes suivies |
| 3 | Viewers en commun, passages | Croisement des empreintes (`presence`, `switches`, et par jour `daily_overlap_matrix`) | Liens entre chaînes suivies | Rien sur les chaînes non suivies |
| 4 | Esquisses des viewers actifs uniques | `daily_hll` | Uniques sur 7, 30, 90 jours | ± 2,3 % (1 écart type) en général, un peu plus entre 4 000 et 6 000 (écart type de 2,4 % à 4 000 et de 3,0 % à 5 000, d'après une simulation de l'algorithme le 08/12, audit A1-11 ; le SQL lui-même n'a pas été mesuré) ; aujourd'hui exclu |
| 5 | Types de messages, ambiance | Règles de mots (`words`, `minutes.k`) | Indication | Classement automatique, non vérifié sur échantillon |
| 5 | Part due aux raids, scores | Déduction | Ordre de grandeur | Voir n° 5 et 8 |

**Conservation observée en base le 27/11** : présences 2 jours, relevés et événements environ 3 jours, minutes environ 5,5 jours ; rollups depuis le 23/11 (jamais purgés).

**Défauts du code depuis le collecteur 1.6.15** : détail minute 7 jours, présences 1 jour (en plus du jour en cours), événements et relevés 3 jours. Les calculs de nuit (03:30 à 05:30 UTC) trouvent la veille entière. Les présences d'une journée sont effacées à partir de 00:00 UTC le surlendemain : un résumé qui n'a pas été calculé avant est perdu. Un live reste entier si une seule nuit de calcul manque. Les moments de comparaison des raids ne portent que sur 3 jours de relevés.

**Limite de données connue : deux écoutes en même temps** (du 23/11 à 01 h au 24/11 à 02 h 37, heure de Paris). Messages, mots, emotes et passages des journées des 23 et 24 sont **probablement gonflés**. C'est déduit du code, l'ampleur n'est pas mesurée ; indice : 12,5 messages par viewer actif le 23 et 9,8 le 24, contre environ 8 les jours suivants. Les viewers actifs distincts ne semblent pas touchés. 45 raids en double restent en base et sont écartés à l'affichage.

**Limite de données connue : chat partagé de Twitch** (mesure du 11/12). Pendant une session de chat partagé, chaque message est recopié dans le salon des autres chaînes de la session. Depuis le collecteur 1.6.18, ces copies ne sont comptées que dans la chaîne d'origine (viewers actifs, messages, mots, passages, événements, raids). Avant cette version, les chaînes en chat partagé sont **surestimées** : viewers actifs, messages et viewers en commun entre les chaînes de la session (chez hiro_llol le 11/12 : 297 messages sur 524 et 155 viewers actifs sur 252 venaient d'autres salons). Les jours et rollups déjà calculés ne sont pas corrigés : depuis le tableau de bord 2.5.1, les paires-jours touchées sont **signalées** (voir « Chat partagé probable », section 3).

**Vocabulaire à tenir partout** : « viewers » = nombre annoncé par Twitch ; « viewers actifs » = personnes qui ont écrit. Ne jamais les additionner ni les diviser sans le dire.

**Repères de couleur des sources** (2.1.0, palette des données de `DESIGN.md` §8) : azur `--data-twitch` = nombre annoncé par Twitch (pic de viewers) ; sarcelle `--data-chat` = viewers actifs comptés dans le chat ; ardoise claire `--data-msg` = messages. Mêmes rôles pour les pastilles des groupes de KPI de la Vue d'ensemble et les lignes de « Jour par jour ». La couleur ne porte jamais seule la source : le libellé du groupe ou de la ligne la nomme.

**Médiane** (2.0.57, audit A1-04) : partout la vraie médiane, c'est-à-dire la valeur du milieu, ou la moyenne des deux valeurs du milieu quand leur nombre est pair ; `NaN` sans valeur. Le code historique (`legacy.js`, `median`) prenait avant la valeur haute des deux (`median([1, 2, 3, 10])` rendait 3 au lieu de 2,5) : le délai médian des trajets, l'effet médian d'un changement de jeu, la base des moments à clipper et le score médian des clips pouvaient être un peu trop hauts, surtout sur peu de valeurs. Ces chiffres sont maintenant calculés comme dans `app/src/lib/overlap-days.ts` et `scripts/rapport-mensuel.mjs` ; `src/lib/parite.test.ts` compare les trois. Une médiane peut donc ne pas être un entier : un délai est arrondi à la minute à l'affichage (`dur`), un effet en pourcentage, un score avec une décimale. Les chiffres déjà affichés avant la 2.0.57 ne sont pas recalculés.

**Pourcentages** (2.0.57, audit A1-10) : un seul formateur, `pct` de `app/src/lib/format.ts`, avec quatre styles selon l'endroit : « auto » (une décimale sous 10 %, aucune au-dessus : l'essentiel de l'interface), « round0 » (aucune décimale : chiffre mis en avant d'Audiences), « fixed1 » (toujours une décimale : liste d'Audiences), « max1 » (une décimale au plus, sans zéro final : Rosters, PDF, CSV et rapport mensuel). Garde commune : jamais « 100 % » tant que la part est sous 1 ; l'arrondi qui atteindrait 100 s'écrit « > 99 % » (« > 99,9 % » avec une décimale). `legacy.js` et `scripts/rapport-mensuel.mjs` en gardent une copie : les trois sont comparés par `src/lib/parite.test.ts`. Les colonnes numériques des CSV (`p1`) restent des nombres.

**Fenêtres « 7 jours » : deux sortes** (note de période, 2.0.57, audit A1-11). Vue d'ensemble, Audiences et les onglets du détail : « 7 jours » = 6 journées terminées + aujourd'hui (« 30 jours » = 29 + aujourd'hui ; « 90 jours », depuis la 2.21.0 = 89 + aujourd'hui) ; les blocs lus dans les résumés quotidiens (rollups) prennent les 6 (ou 29) journées terminées, aujourd'hui exclu. Rosters (7, 30, 90 jours), Comparaison (30, 90) et rapport mensuel : 7, 30 ou 90 journées terminées, aujourd'hui exclu. L'étiquette est la même, pas la fenêtre : la note de chaque écran le dit.

**Périodes du tableau de bord (2.20.0)**. Chaque source du détail a sa durée : présences 1 jour (plus aujourd'hui), relevés et événements 3, minutes 7, mots et clips 30, raids 60. Sur 7 jours, 30 jours et Tout (366 jours au plus), la Vue d'ensemble et Par chaîne lisent les résumés quotidiens des journées terminées (`daily_streamer_rollup`, `period_reach`, `network_history`) et ajoutent aujourd'hui depuis le détail ; tant que la veille n'est pas résumée, elle vient du détail. Viewers moyens = Σ`live_vsum` ÷ Σ`live_snaps` ; heures = Σ`live_min` ÷ 60 ; part qui écrit = Σ`live_writers` ÷ Σ`live_min` ÷ viewers moyens ; abonnements, bits, premiers messages = Σ`ev_*`. Les viewers actifs uniques excluent aujourd'hui (± 2,3 %). Une valeur qu'aucune journée résumée ne porte n'est pas écrite 0 : le détail reste, avec son étiquette. Quand des colonnes n'existent que depuis une partie de la période (`live_*`, `ev_*`, ajoutées après les premiers résumés), la date de la première journée qui les porte est écrite à côté du chiffre (« depuis le 11 déc. »). Lecture incomplète : une lecture en échec est refaite toutes les 10 minutes ; une veille absente des résumés ou des esquisses (`period_reach`, calculées 10 minutes après) l'est jusqu'à 8 h, comme une veille résumée dont les compteurs de foule (`multi`, `movers`, `often`, `top10_msgs`) manquent encore ; d'ici là, elle vient du détail. Depuis la 2.21.0, tous les blocs suivent la période : section suivante. « Activité selon l'heure », hors « Aujourd'hui » : moyenne par jour, chaque heure divisée par le nombre de journées qui la couvrent en entier et où la chaîne était écoutée ; l'heure en cours est écartée dès qu'un autre jour la couvre. Calculs : `app/src/lib/periodes.ts`.

**Résumés par période (2.21.0, D26-6 à D26-8)**. Chaque bloc couvre la période choisie : les journées terminées viennent d'une table de résumés, la journée en cours du détail, mise sous la même forme (`dayCrowd`, `detailRows`, `dayGames` dans `legacy.js`), puis tout s'additionne. Les nouvelles tables sont remplies par `build_period_rollups()` (`schema.sql`, « Résumés par période » ; jobs `daily-periodes`, `daily-periodes-2`, `daily-retours`). Aucune ne porte d'empreinte de viewer ; les esquisses de `daily_hll` ne permettent pas d'en retrouver une.

| Sujet | Règle |
|---|---|
| Pas des courbes et des barres | Aujourd'hui : heure par heure ; 7 jours : jour par jour ; 30 jours : semaine par semaine (lundi à dimanche) ; 90 jours et Tout : mois par mois (`PAS_DE`, `tranches`, `moyennesParJour`, `app/src/lib/periodes.ts`). La carte des migrations a ses propres étapes (D26-9, section Audiences) |
| Valeur d'une semaine ou d'un mois | **moyenne par journée terminée qui a des données** : une journée sans résumé n'est pas un zéro, aujourd'hui n'entre pas dans la moyenne. Un pic reste le plus haut de la tranche |
| « Le même jour » (2 chats ou plus, voisines, paires, matrices, trajets) | une personne est commune à deux chaînes si elle a écrit chez les deux **la même journée**. Part = Σ communs ÷ Σ viewers actifs, sur les mêmes journées ; nombre affiché = moyenne par journée terminée. Écrire chez A un jour et chez B un autre ne compte pas : la part est plus basse que si on réunissait toute la période (`period_pairs`, `period_flows`) |
| Personnes distinctes sur la période (2 chats ou plus, ont changé de stream, changent souvent, viewers actifs d'un jeu) | esquisses HyperLogLog : clés `*2`, `*>`, `*3` et `#jeu` de `daily_hll`, lues par `period_reach` ; aujourd'hui exclu, ± 2,3 % |
| Messages du top 10 % | Σ `top10_msgs` ÷ Σ `total_messages` : les 10 % les plus bavards **de chaque journée**, pas de la période |
| « Reviennent le lendemain » | part des viewers actifs d'une journée qui réécrivent sur la même chaîne le lendemain (`daily_returns`, calculée le soir même). Remplace la part de fidèles, qui n'avait de sens que sur deux journées |
| Répartition (1 chaîne, 2, 3 et plus ; un seul message) | Sur plusieurs jours, mêmes journées terminées disponibles pour les deux calculs (`daily_spread`, veille complétée par le détail si nécessaire). Effectifs en moyenne par jour, parts par division des sommes avant arrondi. « Aujourd’hui » reste en direct. |
| Par jeu | temps de stream, viewers moyens et messages : `daily_games` ; viewers actifs : esquisses ; chevauchement : `daily_game_pairs`, « le même jour » ; changements de jeu : `game_changes`, une ligne par passage, même règle qu'avant |
| Ambiance, types de messages, pub déclarée | Σ des compteurs quotidiens (`talk_n`, `kinds`, `moods`, `ad_on` et `ad_off` de `daily_streamer_rollup`) |
| Activité selon l'heure, courbes par heure | `daily_hours` (messages, viewers, écoute) |
| Moments à clipper, clips | `daily_moments` (les plus forts de chaque chaîne et de chaque jour) ; `daily_clips` au-delà de 30 jours, trois par chaîne et par jour |
| Mots et emotes | `words` sur 30 jours, puis `monthly_words` au-delà (300 mots, 100 emotes par chaîne et par mois) |

- **Date de départ** : chaque résumé commence le jour où ses données existaient encore au moment de l'installation (26/12/2026) : le 23/11 pour les chiffres quotidiens, trajets et paires ; le 26/11 pour les mots, l'ambiance et les types de messages ; le 20/12 pour les moments ; le 24 ou le 25/12 pour les jeux, la répartition, le top 10 % et les filtres d'Audiences ; le 26/12 pour les retours du lendemain. Un bloc qui ne couvre pas la période le dit (« Depuis le 24 déc. »). Rien n'est estimé avant.
- **La nuit** : la veille vient du détail tant qu'elle n'est pas résumée (résumés à 04:30, esquisses à 04:40, résumés par période à 06:20, heure de Paris en hiver). Les chiffres en esquisses la prennent ensuite ; d'ici là, leurs dates s'arrêtent à l'avant-veille, et les messages d'un roster aussi.
- **Une journée jamais résumée est perdue** : les présences ne vivent qu'un jour. Un second passage a lieu l'après-midi (`daily-periodes-2`).
- **Reste au détail, faute de résumé possible sans empreinte** : les parcours nomades d'Audiences et la Carte.
- **« Ce navigateur »** et une lecture en échec : le détail, avec son étiquette, comme avant.
- Vérifié sur une base d'essai de 34 jours fictifs, par comparaison avec le calcul direct sur les présences entières (7 jours) : sommes, paires, trajets, top 10 %, retours, modération, raids et jeux identiques ; personnes distinctes dans la marge des esquisses.

**Ce que pèse la règle « un message suffit »** (mesure en lecture seule du 29/11 sur les journées des 27 et 28 ; la règle ne change pas) : avec un seuil de 2 messages par chaîne, les viewers actifs baisseraient de 38 à 40 % (28/11 : 150 564 → 90 424 avec 2 messages sur au moins une chaîne), les communs par paire de 50 à 53 % (28/11 : 7 605 → 3 554), les paires non vides passeraient de 680 à 472 ; la part des actifs sur 2 chats ou plus irait de 3,9 à 3,2 % le 28 (de 4,7 à 4,0 % le 27). Le classement change très peu : 9 puis 10 paires communes sur le top 10 des paires d'au moins 20 communs avec 1 message, corrélation des parts 0,99. En une phrase : le niveau des chiffres (nombres de viewers actifs et de communs) dépend beaucoup de la règle, mais l'ordre des paires n'en dépend presque pas ; comparer des paires est donc plus sûr que citer un effectif.

## 3. Dictionnaire

Verdict : ✅ juste ; ⚠️ juste mais à libeller mieux ; ❌ faux.

**Chaînes comptées** (2.0.9) : tout ce qui est calculé depuis le détail gardé (tous les onglets, rapport exporté) ne porte que sur les chaînes suivies, toutes langues comprises (filtre de langue retiré en 2.19.0, D26-4). La base garde quelques jours les données d'une chaîne retirée : elles ne comptent plus. La journée en cours de « Jour par jour » porte sur les chaînes suivies ; ses journées passées (rollups) gardent les chaînes suivies ces jours-là.

### Vue d'ensemble
Les lignes « Avec ou sans pub déclarée », « Participation » et « Modération » de ce tableau sont affichées dans l'onglet Chat, partie « Participation », depuis la phase 1 « Deep Space » (mêmes calculs : `partData`, `brandOf`, `modData` dans `legacy.js`, envoyés par `legacy:chat`).

| Chiffre | Formule | Source | Verdict |
|---|---|---|---|
| Viewers actifs uniques | empreintes distinctes, chaînes suivies et affichées | `presence` | ✅ (voir n° 2) |
| Messages | somme des messages par minute | `minutes` | ✅ même fenêtre que les actifs |
| Viewers actifs uniques et Messages sur 7 jours, 30 jours, Tout (2.0.54 pour le libellé) | actifs = `period_reach` sur `*` ; messages = Σ `msgs` de `network_history` sur les journées terminées + messages d'aujourd'hui (détail du jour) | `daily_hll`, `daily_streamer_rollup`, `minutes` | ⚠️ **tout le réseau collecté, chaînes retirées comprises, sans la liste suivie** (seuls les messages d'aujourd'hui se limitent aux chaînes suivies) ; les blocs voisins (participation, modération) sont, eux, filtrés. La note sous le titre de l'activité le dit. Calcul filtré non fait (audit du 08/12, AC-05) |
| Actifs dans 2 chats ou plus | empreintes vues sur au moins 2 chaînes | `presence` | ✅ « chaînes suivies » à dire |
| Abonnements et subs offerts | somme | `events` | ✅ |
| Les chaînes : viewers max | plus haut relevé en live sur la période (2.0.8) | `snaps` | ✅ un relevé toutes les 2 min environ ; borné par la conservation des relevés |
| Avec ou sans pub déclarée (messages par minute et messages pour 1 000 viewers, pendant les lives déclarés « contenu de marque » et hors de ces lives) | par chaîne, seulement si chaque côté a au moins 15 minutes de chat (`brandData`, `legacy.js`) | `chan_meta`, `minutes`, `snaps` | ✅ onglet Chat, partie « Participation » ; un constat, pas une cause |
| Viewers ÷ followers (« Audience et followers ») | viewers moyens pendant les lives ÷ followers du dernier relevé (`Followers`, `overview.tsx`) | `chan_meta`, `snaps` | ✅ bloc « Analyses de fond » de la Vue d'ensemble, replié |
| Les chaînes : part qui écrit | actifs depuis le début du live ÷ viewers moyens du live | `presence`, `snaps` | ✅ |
| Participation : « écrivent chaque minute » (« Aujourd'hui », ou détail brut faute de rollup) | auteurs par minute ÷ viewers moyens ; tableau trié par viewers moyens depuis la 2.6.1, pas par cette part (D12-3) | `minutes`, `snaps` | ✅ pendant les lives seulement |
| Participation : « Actifs de la période ÷ viewers moyens » (idem) | actifs de la période ÷ viewers moyens | `presence`, `snaps` | ✅ peut dépasser 100 %, c'est écrit (2.0.21) |
| Participation sur 7 jours, 30 jours, Tout : écriture et réactions (2.0.30) | sommes des journées de la plage. Viewers moyens = Σ `live_vsum` ÷ Σ `live_snaps` ; « écrivent chaque minute » = Σ `live_writers` ÷ Σ `live_min` ÷ viewers moyens ; messages par minute pour 1 000 viewers = Σ `live_msgs` ÷ Σ `live_min` ÷ viewers moyens × 1 000 ; réactions = Σ `kind_react` ÷ Σ `kind_total`, interactions = Σ `kind_inter` ÷ Σ `kind_total` ; au moins 10 min de live | `daily_streamer_rollup` (`channel_participation`) | ✅ jours terminés ; voir les limites ci-dessous |
| Participation sur 7 jours, 30 jours, Tout : « Actifs de la période ÷ viewers moyens » (2.0.31) | viewers actifs distincts de la chaîne, de la première journée de la fenêtre qui a une participation jusqu'à hier (`period_reach`) ÷ viewers moyens ci-dessus | `daily_hll`, `daily_streamer_rollup` | ⚠️ estimation ± 2,3 % en général, un peu plus entre 4 000 et 6 000 ; voir les limites ci-dessous |
| Participation : bouton « Partager » | « Chaînes analysées » = lignes du tableau ; « Viewers moyens » = moyenne, sur ces chaînes, de leurs viewers moyens en live | `snaps` | ✅ chaque chaîne pèse autant ; « Perms/min » (somme des msg/min pour 1 000 viewers ÷ somme des viewers) retiré (2.0.21) |
| Modération : bans, timeouts, chats vidés, messages supprimés (« Aujourd'hui », ou détail brut faute de rollup) | somme des événements `ban`, `timeout`, `clear`, `del` de la période (colonne `n`) | `events` | ✅ sanctions annoncées par Twitch dans le chat ; bornées par la conservation des événements |
| Modération : « Sanctions / 1 000 msg » et « Supprimés / 1 000 msg » (idem) | (bans + timeouts) ÷ messages × 1 000, et messages supprimés ÷ messages × 1 000 ; messages comptés depuis le début de la période ou, s'il est plus tard, depuis le premier événement gardé du groupe ; à partir de 200 messages | `events`, `minutes` | ✅ |
| Modération sur 7 jours, 30 jours, Tout (2.0.36) | sommes des journées résumées. Compteurs = Σ `mod_ban`, `mod_timeout`, `mod_clear`, `mod_del` ; sanctions pour 1 000 messages = Σ (`mod_ban` + `mod_timeout`) ÷ Σ `mod_msgs` × 1 000 ; supprimés = Σ `mod_del` ÷ Σ `mod_del_msgs` × 1 000 ; à partir de 200 messages sur la plage. Mêmes règles que sur le détail brut | `daily_streamer_rollup` (`channel_moderation`) | ✅ jours terminés ; voir les limites ci-dessous |
| Heures, heures cumulées | tranches de 2 min en live | `snaps` | ✅ |
| Croissance des followers | dernier contre premier, 20 h d'écart au moins | `chan_meta` | ✅ |
| Communautés investies | part qui écrit chaque minute, puis messages pour 1 000 viewers ; au moins 10 min de live et 50 viewers en moyenne | `minutes`, `snaps` | ✅ |
| Subs de la période pour 1 000 viewers moyens | subs de la période ÷ viewers moyens × 1 000 | `events`, `snaps` | ✅ grandit avec la durée de la période, c'est écrit (2.0.21) |
| Rythme des chaînes | viewers actifs par jour : moyenne des 7 dernières journées agrégées (les 7 dernières lignes de `daily_streamer_rollup` ayant des viewers actifs, pas 7 jours calendaires) contre la moyenne des journées d'avant (paramètre `days` de `channels_rhythm`, 28 par défaut) ; écart de 15 % et hors variations (plus de 2 erreurs types) ; au moins 30 viewers actifs par jour avant (`app/src/lib/rhythm.ts`, recopié dans le rapport mensuel) | rollups (`channels_rhythm`, `schema.sql`) | ✅ à partir de 7 journées récentes et 7 d'avant (14 au total) ; une chaîne sous 30 n'est jamais signalée. Le garde-fou `nr < 2` de `rhythm.ts` n'est jamais atteint : le SQL exige 7 journées |
| Réseau : viewers actifs par jour (`actives` de `network_history`) | pseudos hachés distincts ayant écrit chez au moins une chaîne suivie ce jour-là (heure de Paris), estimés par HyperLogLog | esquisse `daily_hll`, ligne `*` | ✅ ± 2,3 % en général, un peu plus entre 4 000 et 6 000 (1 écart type) ; vide sans esquisse ; aujourd'hui absent ; les jours ne s'additionnent pas ; silencieux invisibles. Le total « ≈ N uniques » sous « Jour par jour » réunit les dernières journées terminées (`period_reach`) |
| Réseau : pic de viewers simultanés par jour (`peak`, `peakAt`) | somme des viewers de toutes les chaînes en live à chaque passage de relevés (même horodatage), puis plus grand total du jour et son heure (le premier si égalité) | `snaps` → `daily_network_rollup`, jamais purgé | ✅ voir les limites ci-dessous |
| Activité : pic de viewers simultanés | même somme par passage (une chaîne comptée une fois par `t`), puis maximum sur la période ; « Aujourd'hui » : depuis minuit à Paris | `snaps` | ✅ un minimum s'il manque des relevés |
| Activité : chaînes passées en live | chaînes affichées avec au moins un relevé en live sur la période | `snaps` | ✅ |
| Activité : couverture et trous | « partielle » si le début commun dépasse le début demandé de plus de 30 min (« Tout » : la première journée résumée, depuis la 2.20.0) ; trou d'écoute signalé au-delà de 15 min cumulées | `snaps`, `minutes`, `presence`, écoute | ⚠️ une panne de l'API seule n'est pas détectée |
| Heure par heure, jour par jour, semaine par semaine, mois par mois : aujourd'hui (chaînes suivies) | actifs = empreintes distinctes ; messages = somme des minutes ; chaînes = celles qui ont des messages ; pic depuis minuit | `presence`, `minutes`, `snaps` | ✅ exact, journée incomplète ; hier de même tant que la nuit ne l'a pas résumé (2.21.0) |
| Jeux du moment | somme des viewers en direct des chaînes suivies par jeu ; « Écrivent » : empreintes distinctes dont le dernier message sur ces chaînes a moins de 10 min | direct, `presence` | ✅ chaînes suivies, pas l'audience du jeu sur Twitch |
| Streamers montants | gain = v − v30 ; classement par part = gain ÷ v30 ; v : dernier relevé, à l'heure T ; v30 : relevé du même live le plus proche de T − 30 min (± 4 min) ; live d'au moins 30 min, v30 ≥ 100, gain > 0 ; msg/min = messages des 5 dernières minutes ÷ 5 ; raid signalé s'il est reçu entre T − 30 min et maintenant | `snaps`, `minutes`, `events` | ✅ un raid fait monter d'un coup |
| « En ce moment » : direct refusé | pas d'API ; collecteur hors ligne ou écoute arrêtée ; API en erreur ; dernier relevé de plus de 6 min alors que des chaînes sont en live | état du collecteur, `snaps` | ✅ un vieux relevé n'est pas montré comme le direct |

**Recoupements en personnes-jours** (2.0.37 à 2.20.0) : bloc retiré en 2.21.0. Les paires d'« En commun » suivent maintenant la période par la règle « le même jour » (section « Résumés par période ») ; le chat partagé probable reste signalé sous la paire.

**Ma Constellation : chaînes proches à découvrir** (2.2.0 ; `constellationRecs`, `app/src/lib/calculs.ts` ; lecture `constellationRows`, `legacy.js`) :
- libellé : « N viewers actifs du chat en commun (personnes-jours, depuis le …) ». Jamais « audience », jamais « personnes distinctes », jamais de taux d'une chaîne seule (D9-18) ;
- une personne commune 2 jours compte 2 ; une personne présente chez la candidate et chez 2 chaînes choisies compte aussi 2 (somme sur les paires). Le chiffre classe les chaînes, ce n'est pas un nombre de personnes ;
- seuil : une paire (chaîne choisie, candidate) ne compte que si une de ses journées a au moins 10 viewers actifs du chat en commun, même règle que les recoupements en personnes-jours (au moins 10 personnes différentes garanties) ; sous ce seuil, rien n'est recommandé et l'écran le dit (« Pas encore assez de recoupements pour recommander une chaîne »), sans rien combler ;
- candidates : les chaînes suivies, sauf les chaînes choisies (les résumés gardent aussi des chaînes retirées, écartées) ; une candidate absente de la carte (hors ligne, filtrée) peut être recommandée : un clic l'ajoute, et la constellation dit qu'elle n'est pas sur la carte ;
- fenêtre : la même que les liens de la carte, à partir du jour du début commun du détail (`q.t0`) ; les résumés quotidiens ne sont calculés que pour les journées terminées (chaque nuit). Avec la rétention des présences à 1 jour (`joursPresence`), la fenêtre couvre en pratique la veille, et rien juste après minuit tant que la veille n'est pas résumée (vers 4 h 30 à Paris) ;
- lecture : une requête par changement de constellation (`daily_overlap_matrix`, `a` ou `b` parmi les chaînes choisies, par pages de 1 000), gardée 5 min ; sans base, base sans la table ou lecture en échec : l'écran le dit, aucune recommandation.

**Limites de la participation sur les rollups** (7 jours, 30 jours, Tout) :
- fenêtre demandée : les jours terminés (7 jours : 6 ; 30 jours : 29 ; Tout : 366 au plus), aujourd'hui exclu. La plage réellement couverte va de la première à la dernière journée de la fenêtre qui a une participation, toutes chaînes confondues ; elle est écrite dans la note du bloc ;
- plage illisible, ou actifs comptés après sa dernière journée : le bloc revient au détail brut, sans cette mention ;
- un trou au milieu de la plage n'est pas retranché : les actifs de ces journées comptent, pas leurs relevés ni leurs minutes, ce qui gonfle le rapport ;
- les actifs viennent des présences agrégées : ils incluent ceux qui n'ont écrit que hors live (environ + 1 % en médiane contre le détail brut le 03/12) ;
- esquisses HyperLogLog : ± 2,3 % en général, un peu plus entre 4 000 et 6 000 (1 écart type) ;
- une journée n'est calculée que tant que ses relevés et minutes sont entiers, et ne redescend jamais ensuite (conditions et cas limites : `schema.sql`, `build_daily_participation`) ; la pastille « chat limité » n'existe pas sur ces fenêtres.

**Limites de la modération sur les rollups** (7 jours, 30 jours, Tout) :
- fenêtre demandée : les jours terminés, comme la participation, aujourd'hui exclu. La plage réellement couverte, de la première à la dernière journée résumée, est écrite dans la note du bloc, avec le nombre de journées s'il en manque au milieu ;
- l'historique commence avec le résumé : les événements n'étant gardés que quelques jours (3 en production), les journées d'avant ne peuvent pas être reconstruites. Aucune journée résumée, base sans la fonction ou lecture en échec : le bloc revient au détail brut et le dit ;
- null = inconnu, 0 = mesuré à zéro. Une journée n'est écrite que si ses événements et ses minutes sont encore entiers, et n'est jamais remplacée par moins (conditions et cas limites : `schema.sql`, `build_daily_moderation`) ;
- une chaîne sans aucun message un jour donné n'a pas de ligne ce jour-là : un événement isolé dans un chat muet (un `/clear`, par exemple) n'est pas compté, alors que le détail brut le montre ;
- un collecteur arrêté une partie de la journée : les sanctions et les messages sont ceux des heures écoutées ; le chat limité n'est pas signalé sur ces fenêtres.

**Limites du pic réseau** (calcul ajouté le 27/11, `build_daily_network_peak`) :
- un relevé toutes les 2 min environ : un pic plus bref passe entre deux ;
- ce sont des places de spectateur, pas des personnes : quelqu'un qui regarde deux lives compte deux fois ;
- chaînes suivies au moment du relevé : ajouter ou retirer des chaînes rend les jours moins comparables ;
- collecteur ou API arrêtés une partie du jour : le pic est celui des heures relevées, donc un minimum ;
- calculé la nuit pour la veille, seulement si les relevés du jour sont encore tous en base : vide avec `joursReleves` = 1, pour la première journée de collecte, et après une coupure assez longue pour qu'il ne reste aucun relevé d'avant le jour ;
- à l'exécution de `schema.sql`, seules les journées encore entières dans les relevés sont rattrapées. Une valeur enregistrée ne peut que monter (relevés arrivés en retard), jamais baisser.

### Audiences
La page ne porte que sur les chaînes suivies et affichées (voir « Chaînes comptées »), comme le rapport PDF et CSV : « 2 chaînes ou plus » y est le même nombre que « Actifs dans 2 chats ou plus » de la Vue d'ensemble.

| Chiffre | Formule | Verdict |
|---|---|---|
| Chiffre en tête, répartition 1 / 2 / 3 chaînes ou plus | empreintes présentes sur 1 chaîne ÷ empreintes ; sans le filtre de viewers | ✅ voir ci-dessous |
| « N'ont écrit qu'un seul message » | empreintes dont la somme de `presence.n` sur la période vaut 1 ÷ total | ✅ |
| « Au moins 3 messages » | (somme ≥ 3 et 1 chaîne) ÷ (somme ≥ 3) | ✅ |
| Paires les plus proches | les 7 plus fortes en communs ÷ réunion (communs > 0), puis rangées sur le pourcentage affiché : communs ÷ actifs de la plus petite | ✅ |
| Matrice | communs ÷ actifs de la ligne ; les 7 chaînes les plus actives après le filtre | ✅ pas toutes les chaînes |
| Ont changé de stream, changent souvent (3 fois ou plus) | compte du collecteur (`switches`) | ✅ |
| Chaîne par chaîne | chaînes avec un trajet ou au moins 20 actifs ; part = actifs avec 1 changement ou plus ÷ actifs (« — » sous 20) ; arrivées et départs = personnes distinctes par trajet, additionnées ; solde = arrivées − départs | ✅ quelqu'un sur deux trajets compte deux fois |
| Carte des migrations : 7 jours, journées passées | rollup (`flows_by_day`) : viewers distincts du jour par trajet, 12 plus gros trajets de chaque jour ; la veille vient du détail tant que la nuit ne l'a pas résumée | ✅ exact |
| Carte des migrations : 30 jours (2.22.0) | quatre semaines qui se suivent et finissent aujourd'hui (8, 8, 7 et 7 jours, `quatreSemaines`), et non les semaines du calendrier. Par trajet : Σ des personnes distinctes de chaque journée ÷ journées terminées de la semaine qui ont des trajets (`period_flows`, une lecture par semaine), 12 plus gros | ✅ une moyenne par jour, sur tous les trajets de chaque journée ; aujourd'hui exclu |
| Carte des migrations : 90 jours et Tout (2.22.0) | une seule carte, les 12 trajets les plus empruntés : Σ des personnes distinctes de chaque journée, aujourd'hui compris (`period_flows` et le détail du jour, comme « Chaîne par chaîne »). « N % du total » : leur somme ÷ celle de tous les trajets | ✅ une personne qui refait le trajet un autre jour compte à nouveau, dit à l'écran |
| Carte des migrations : aujourd'hui | `flowsOf` sur les présences et `switches` du jour (Paris), 12 plus gros trajets ; délai médian estimé par les présences (horaires arrondis à la minute depuis le collecteur 1.6.17 : le délai varie d'une minute au plus, sans biais) ; « raid » si un raid A vers B ce jour | ✅ journée incomplète |
| Carte des migrations : points sur un arc | max(1, arrondi(5 × n ÷ plus gros trajet de toutes les journées)) | ✅ dit à l'écran : ce ne sont pas des personnes |
| Raids reçus, viewers apportés | table des raids, doublons écartés | ✅ chaînes suivies seulement |
| Bandeau des raids (en tête de la partie « Raids ») | 15 derniers raids reçus par les chaînes suivies sur la période ; aucun aujourd'hui : les derniers gardés (2.0.8). Calculé à chaque rendu d'Audiences (`legacy:overlap`, champ `ctx`) ; la Vue d'ensemble n'en affiche plus, depuis la 2.0.52 (renvoi vers Audiences) | `raid_events` | ✅ chaînes suivies seulement |
| Trajets, délai médian, chaîne par chaîne, de 7 jours à Tout (2.21.0) | personnes distinctes de chaque journée, additionnées ; délai : moyenne des médianes quotidiennes, pondérée par les personnes (arrondi à la minute depuis la 1.6.17) ; dernier raid : `raid_events` | `period_flows`, `switches`, `presence`, `raid_events` | ✅ une personne qui refait le trajet un autre jour compte à nouveau, c'est dit |
| Paires les plus proches (« Aujourd'hui », ou détail brut faute de résumé), partie « En commun » | communs ÷ la plus petite ; classées par communs ÷ réunion ; 25 chaînes les plus actives, 10 communs au moins | `presence` | ✅ pas toutes les chaînes, c'est dit |
| Paires les plus proches et matrice, de 7 jours à Tout (2.21.0) | « le même jour » : communs = Σ des communs de chaque journée ; part = communs ÷ Σ des viewers actifs de la chaîne, sur les mêmes journées ; filtres « 2 chaînes ou plus », « Ont changé », « Souvent » : mêmes sommes, sur les seules journées qui les mesurent ; nombre affiché : moyenne par jour | `period_pairs`, `daily_streamer_rollup`, détail du jour | ✅ dit à l'écran ; ce ne sont pas des personnes distinctes |

**Part « sur une seule chaîne »** : en base le 27/11, 95,4 % des viewers actifs n'avaient écrit que chez une chaîne suivie. Mais 38 % n'avaient écrit qu'un seul message, et ne pouvaient donc pas être sur deux chaînes. Parmi ceux qui avaient écrit au moins 3 messages : 91 %. La page montre les trois.

### Par chaîne, Par jeu, Chat, Carte
| Chiffre | Formule | Verdict |
|---|---|---|
| Viewers max, moyenne | relevés en live de la période ; le max est mis en avant (2.0.8). Sur « Aujourd’hui », remplacés par « Live du jour » (2.0.10) | ✅ |
| « msg/min sur les minutes avec message » | messages ÷ minutes avec au moins un message | ✅ dit à l'écran (2.0.21) ; plus haut que sur toute la durée d'un live calme |
| Viewers actifs fidèles | vus 2 jours ou plus ; sur « Aujourd'hui », calculé sur tout le détail gardé, et c'est écrit (2.0.8) | ⚠️ presque vide avec 2 jours de présences |
| Messages du top 10 % | part des 10 % les plus bavards ; de 7 jours à Tout, les 10 % de chaque journée (2.21.0) | ✅ |
| Jeux streamés | tranches de 2 min ; sur « Aujourd’hui », les jeux sont dans « Live du jour » | ✅ |
| Avant et après un changement de jeu (aussi « Par jeu », effet médian) | 20 min au plus de chaque côté du premier relevé sur le nouveau jeu. Viewers : moyenne des relevés en live sur le jeu quitté (avant) ou pris (après). Chat : messages ÷ minutes de live relevées, tous jeux (2.0.21), le live étant les relevés en live sans trou de plus de 10 min. « — » sous 3 relevés ; « après » attend 20 min | ✅ début et fin d'un live à ± 2 min ; un trou d'écoute du chat fait baisser la moyenne |
| Son univers | uniques sur 30 jours (esquisses), toute la liste lue par lots de 30 chaînes, 2 à la fois (2.0.41), puis reclassée | ✅ un lot en échec : aucun classement, c'est dit |
| Historique « Où vont », « D'où viennent » | somme des passages des rollups | ⚠️ des passages, pas des personnes : c'est dit à l'écran |
| Fidélité du chat | 100 × (1 − partants ÷ actifs), où « actifs » est une **somme de personnes-jours** de viewers actifs (une personne qui écrit 3 jours compte 3 fois ; `channel_stickiness` additionne `unique_chatters` des jours) : au moins 200 personnes-jours, pas 200 personnes (affiché ainsi depuis la 2.0.57 ; la formule et le seuil ne changent pas, décision du n° 7) ; journées anciennes : somme des trajets ; voisines de taille choisies parmi toute la liste (lots de 30, 2.0.41) | ✅ n° 7 ; un départ après un raid compte aussi ; un lot de tailles en échec : référence « chaînes suivies », c'est dit |
| Recommandations de raid | personnes A→B × (1 + retour ÷ actifs de A), relatif à la première | ✅ dit à l'écran |
| Rang d'implication du chat (2.0.18), sous « Écrivent chaque minute » | place de la chaîne dans « Communautés investies » de la Vue d'ensemble : même fonction, même période ; détail ci-dessous | ✅ relatif aux seules chaînes suivies et classées |
| Échanges de raids (2.0.18) | raids reçus et envoyés par la chaîne, par partenaire, sur la période (« Aujourd'hui » : 7 derniers jours ; 60 jours au plus, durée de `raid_events`) ; détail ci-dessous | ✅ raids vers une chaîne non suivie invisibles, dit à l'écran |
| Bilan des viewers après les raids reçus (2.0.19) | par raid reçu : moyenne avant, pic en 10 min, vers +30 min, comparés aux variations de la chaîne sans raid ; détail ci-dessous | ⚠️ un constat, pas une cause : le pic comprend les viewers du raid |
| Par jeu : viewers moyens | moyenne par chaîne et par relevé | ⚠️ pas l'audience de la catégorie |
| Par jeu : catégories et chevauchement entre jeux (`matrixData`, `legacy.js`) | un viewer actif compte pour un jeu s'il a écrit pendant un stream de ce jeu ; les catégories sont classées par viewers actifs distincts, puis par temps d'antenne ; la matrice porte sur **les 8 jeux qui ont le plus de viewers actifs** (« les plus suivis » prêtait à confusion, 2.0.57) : part des viewers actifs du jeu de la ligne vus aussi sur le jeu de la colonne, communs ÷ viewers actifs de la ligne ; le jeu inconnu et « Hors ligne » sont exclus | ⚠️ viewers actifs des chaînes suivies, pas l'audience du jeu sur Twitch ; un viewer actif sur deux jeux compte dans les deux |
| Types de messages, ambiance | règles, tranches de 10 min | ⚠️ précision non mesurée |
| Mots les plus utilisés (Chat) | somme par mot des compteurs de `words.w` sur la période, 20 premiers ; au-delà de 30 jours, `monthly_words` (2.21.0). Depuis le collecteur 1.6.17 : mots filtrés sur leur forme (adresses, e-mails, identifiants, numéros écartés) ; depuis la purge nocturne (L8, `purge_rare_words`), les mots à compteur inférieur à 3 (par chaîne et par jour) sont retirés des jours terminés. Source : `words` | ⚠️ le jour en cours et l'historique non encore purgé gardent leurs mots rares ; un mot dit 2 fois par jour pendant 10 jours disparaît du total ; liste plus courte, voire vide, sur une petite chaîne |
| Moments à clipper | au moins 2,5 fois la médiane des 20 min d'avant, 10 messages au moins | ✅ |
| Net Reach, cannibalisation (Rosters, « Période affichée ») | réunion ; 1 − réunion ÷ somme, sur les empreintes de `presence` des chaînes suivies du roster : compte exact | ✅ |
| Net Reach, cannibalisation (Rosters sur 7, 30 ou 90 jours, PDF, CSV, rapport mensuel) | mêmes formules sur des estimations (`period_reach`, esquisses `daily_hll`) ; somme = estimations par chaîne | ⚠️ Net Reach ± 2,3 % en général, un peu plus entre 4 000 et 6 000 ; la cannibalisation, petite différence entre deux estimations, ± 3 points environ ; sous 3 % : « moins de 3 % » (2.0.21). Au tableau de bord, seules les chaînes encore suivies du roster sont envoyées : la base garde les esquisses des chaînes retirées, qui gonfleraient la réunion sans être dans la somme (2.0.42) ; le rapport mensuel prend les chaînes de `clients/<agence>/roster.json` (non versionné), suivies ou non, pour la réunion comme pour la somme et le détail. `period_reach` ne lit que 30 chaînes et une réunion ne se recompose pas par lots : au-delà de 30, Net Reach, brute, cannibalisation et détail portent sur les 30 premières (au tableau de bord : 30 premières chaînes suivies du roster, dans l'ordre d'ajout), et l'écran, le PDF, le CSV et le rapport mensuel le disent (2.0.41) |
| Comparaison : « Audience nette du groupe », « Viewers comptés plusieurs fois » | réunion des esquisses ; 1 − réunion ÷ somme des estimations par chaîne (`period_reach`) | ⚠️ comme ci-dessus : ± 2,3 % en général, un peu plus entre 4 000 et 6 000 ; ± 3 points environ, « moins de 3 % » sous 3 % (2.0.21) |
| Comparaison : « Viewers actifs en commun par jour, deux à deux (médiane) » | calcul du « Chevauchement sur la durée » ci-dessous, sur 30 ou 90 jours, toutes les paires (`daily_streamer_rollup`, `daily_overlap_matrix`) | ✅ médiane d'une journée, pas les communs uniques de la période ; à partir de 7 journées (2.0.21) |
| Chevauchement sur la durée (Rosters, rapport mensuel) | par paire, médiane sur les journées de : communs du jour ÷ actifs du jour de la plus petite des deux ; détail ci-dessous | ✅ à partir de 7 journées |
| Comparaison et rapport mensuel : « Viewers moyens (moyenne des jours) » | moyenne des moyennes quotidiennes des jours avec du live | ✅ un jour court pèse autant qu'un long, c'est écrit (2.0.21) |
| Carte : taille | viewers en direct (nombre annoncé par Twitch, relu toutes les 10 s) ; rayon = racine, par rapport à la chaîne la plus regardée de la carte ; hors ligne : taille fixe (2.0.7) ; depuis 2.1.2, de 16 à 68 px (× 0,7 sur téléphone), réduit sur une carte très chargée, chaque rond jamais sous sa taille d'avant (12 à 26 px) ; à l'écran, la vue d'ensemble réduit le tout pour laisser la place au HUD (×0,82 sur bureau en démo) : affichage seulement | ✅ rafraîchi au rythme des relevés du collecteur (2 min) |
| Carte : liens, groupes, étoile, passages | viewers actifs de tout le détail gardé, depuis le début commun (sans période) ; liens choisis par ressemblance, épaisseur = communs ÷ la plus petite (2.0.7) ; fiche (2.1.2) : « plus proche » = le lien le plus épais de la chaîne ; le pourcentage affiché (fiche, étiquettes des liens, bulle) est toujours la part de la chaîne choisie : communs ÷ ses viewers actifs | ⚠️ la profondeur dépend de la rétention de `config.json` |
| Carte : Ma Constellation, surbrillance (2.2.0) | les 1 à 3 chaînes choisies et leurs voisines reliées par un trait de la carte restent en avant, le reste est atténué ; aucun chiffre nouveau | ✅ affichage seulement ; une chaîne choisie absente de la carte (hors ligne non affichée, filtrée) est dite telle |
| Carte : Ma Constellation, chaînes proches à découvrir (2.2.0) | score d'une chaîne suivie non choisie = Σ, sur les chaînes choisies, des `shared_viewers` de `daily_overlap_matrix` pour la paire (choisie, elle), sur les journées depuis le début des liens de la carte (`d ≥ jour de q.t0`, « liens depuis le … ») ; une paire n'entre que si l'une de ses journées a au moins 10 en commun ; 5 au plus, ex æquo par ordre alphabétique (`constellationRecs`, `app/src/lib/calculs.ts`) | ⚠️ **personnes-jours**, cumulées sur les chaînes choisies ; détail ci-dessous |
| Carte : Faits marquants, famille « raid » (2.3.0) | raids reçus des 7 dernières journées résumées dont le bilan est « lisible » (`raid_bilan`), sauf si pic10 − avant > 1,5 × viewers annoncés ; une même paire à 1 min ou moins ne compte qu'une fois ; le plus récent d'abord (`raidFacts`, `app/src/lib/calculs.ts`) | ⚠️ un constat, pas une cause ; nombres annoncés par Twitch ; détail plus bas |
| Carte : image « Partager cette vue » (2.4.0) | ce que la Carte met en avant (chaîne choisie, paire d'un fait marquant, groupe, Ma Constellation) ou toute la vue ; traits = liens de la carte, épaisseur = communs ÷ la plus petite (comme la carte) ; **aucun trait sous 10 viewers actifs en commun** ; **chat partagé** si communs ÷ la plus petite > 80 % : pointillé, sans chiffre (`pickShare`, `isSharedChat`, `app/src/lib/share-image.ts`) ; détail plus bas | ✅ aucun chiffre nouveau ; ⚠️ la paire d'un fait marquant sans trait sur la carte reçoit ses communs (même calcul que les liens) |

### Chevauchement sur la durée (Rosters, 2.0.17 ; comparaison de chaînes, 2.0.21)

Formule dans `app/src/lib/overlap-days.ts` (écran, PDF, CSV, comparaison de chaînes), recopiée dans `scripts/rapport-mensuel.mjs` : les changer ensemble.

La comparaison de 2 à 4 chaînes montre la même carte (même lecture, mêmes textes), sur la durée choisie à l'écran (30 ou 90 jours, mêmes bornes que ses autres chiffres), avec toutes les paires (6 au plus). Avant 2.0.21, elle affichait na + nb − réunion, trois estimations HyperLogLog : mesure du 28/11, sous 100 communs réels, erreur relative médiane de 100 % (un cas : 460 communs réels affichés 0), alors que chaque chaîne seule était estimée à 0,8 % environ. Sources : `daily_streamer_rollup` (viewers actifs par chaîne et par jour) et `daily_overlap_matrix` (communs par paire et par jour), remplies chaque nuit, jamais purgées.

| Chiffre | Formule |
|---|---|
| Fenêtre | journées terminées, heure de Paris, aujourd'hui exclu : 7, 30 ou 90 jours ; 30 quand « Période affichée » est choisie (rapport mensuel : le nombre de jours demandé) |
| Journées agrégées | journées de la fenêtre où au moins une chaîne du roster a une ligne ; sous 7, aucun chiffre n'est montré |
| Journée qui compte pour une paire | les deux chaînes ont une ligne ce jour-là, avec au moins 20 viewers actifs chacune |
| Valeur du jour | communs ÷ le plus petit des deux nombres d'actifs du jour ; paire absente de la matrice : 0 |
| Part en commun | médiane des valeurs du jour (moyenne des deux du milieu si leur nombre est pair), avec le minimum, le maximum et le nombre de journées |
| En commun par jour | médiane du nombre de communs sur les mêmes journées, zéros compris, arrondie à l'entier |
| Chiffre fragile | « En commun par jour » (la valeur arrondie, celle qui est affichée) sous 20 : 19 est fragile, 20 ne l'est pas (`OVERLAP_FRAGILE_SHARED`). Repère écrit « peu de viewers en commun, chiffre fragile » à l'écran, au PDF et dans la colonne « Repère » des CSV. Quand la liste est coupée (écran, PDF), le nombre de paires fragiles non montrées est dit, ainsi que le cas où l'une a une part plus élevée qu'une paire montrée |
| Paires retenues | au moins 7 journées qui comptent ; le nombre de paires écartées est affiché. Les paires non fragiles d'abord, puis les fragiles ; dans chaque groupe, par part médiane, puis par communs. Écran : 5 ; PDF et rapport mensuel : 10 ; CSV : toutes |

Limites :
- viewers actifs seulement (un message suffit, les silencieux sont invisibles) ;
- le seuil de 20 est une règle de prudence, pas un test statistique : une paire à 20 n'est pas « sûre » pour autant ;
- « en commun » : a écrit chez les deux le même jour. Quelqu'un qui passe d'une chaîne à l'autre d'un jour à l'autre n'est pas compté, et les jours ne s'additionnent pas ;
- la plus petite des deux chaînes peut changer d'un jour à l'autre ;
- les journées où une chaîne est sous 20 actifs (le plus souvent sans live) sont écartées : la part décrit les jours d'activité des deux ;
- à l’écran, PDF et CSV du tableau de bord, une chaîne plus suivie est écartée, comme pour le Net Reach ; le rapport mensuel, lui, prend toutes les chaînes du client ;
- une journée non agrégée (collecteur ou tâche de nuit arrêtés) manque simplement : N le montre.

### Chat partagé probable (2.5.1, règle de l'utilisateur du 11/12)

Avant le collecteur 1.6.18, les messages recopiés par le chat partagé de Twitch comptaient chez chaque chaîne de la session : les communs de ces paires sont gonflés jusqu'à ~100 %. Les résumés quotidiens (`daily_overlap_matrix`) ne sont jamais purgés, ces journées restent. Règle dans `app/src/lib/overlap-days.ts` (`isSharedChatLikely`, `sharedChatRate`, `SHARED_CHAT_FIXED_FROM`), recopiée dans `scripts/rapport-mensuel.mjs` : les changer ensemble (`src/lib/parite.test.ts` compare les deux).

| Élément | Règle |
|---|---|
| Part d'une paire-jour | `shared_viewers ÷ min(shared_viewers + a_only, shared_viewers + b_only)` : communs rapportés aux viewers actifs de la plus petite des deux ce jour-là. Pas jugée si ce minimum est sous 10 (`SHARED_CHAT_MIN_BASE`), ni si `a_only` ou `b_only` manque |
| Paire-jour « chat partagé probable » | part **strictement** au-dessus de 0,5 (exactement 50 % : non) **et** jour `d` avant le **12/12/2026** (`SHARED_CHAT_FIXED_FROM`, premier jour complet compté par le collecteur 1.6.18, mis en service le 11/12 au soir ; à reculer si la mise en service a eu lieu plus tard). À partir de cette date, rien n'est signalé |
| Ce qui est **gardé et marqué** | rien n'est retiré des chiffres. Rosters et Comparateur (chevauchement sur la durée, écran, PDF, CSV, rapport mensuel) et Audiences (paires de la période) : « dont N journée(s) en chat partagé probable » sous la paire, parmi les journées qui comptent, et une note datée. Détail brut (liens de la Carte, paires et matrice d'« En commun ») : paire signalée si elle a une journée signalée depuis le premier jour du détail (`window.sharedChatRows`, `lib/use-shared-chat.ts`) : trait en pointillé et ligne de légende sur la Carte, mention dans la fiche quand la plus proche est signalée, « chat partagé probable » sous la paire, astérisque dans la case de la matrice. Images « Partager cette vue » : une ligne de note nommant les paires signalées (Carte, Rosters) ou la mention sur la paire (Comparateur, sauf « moins de 10 ») ; rien si aucune paire signalée n'y figure |
| Ce qui est **exclu** | les recommandations de Ma Constellation (`constellationRecs`) : une journée signalée ne compte ni dans la somme, ni dans le pic de 10, ni dans les journées ; une paire sans journée valable n'est pas recommandée. Note datée sous la liste tant que la fenêtre commence avant le 12/12/2026 |

Mesure en base du 11/12 (lecture seule, 14 190 paires-jours du 23/11 au 10/12) : les recoupements naturels plafonnent vers 45 % ; 27 paires-jours dépassent 50 % (18 dépassent 80 %), presque toutes des sessions de chat partagé (dfg, florence, littlebigwhale et ultia le 08/12 ; marex, wakzlol, rhobalas_lol ; alderiate, sakor_, wakzlol ; hiro_llol et traytonlol le 01/12…).

Limites : c'est une heuristique, pas une détection ; 1 à 2 cas douteux sont possibles (dfg · zerator le 27/11 à 50,6 %, signalé). Une vraie session de chat partagé sous 50 % de la plus petite chaîne n'est pas signalée. Le détail brut est marqué sur la journée entière : une paire signalée pour un jour l'est sur toute la fenêtre des liens. Les autres chiffres gonflés par le chat partagé (viewers actifs, messages, Net Reach) ne sont pas signalés.

### Rang d'implication du chat (Par chaîne, 2.0.18)

Formule : la liste « Communautés investies » (`investedCommunitiesData` dans `legacy.js`), la même que sur la Vue d'ensemble : chaînes suivies et affichées avec au moins 10 minutes de live et 50 viewers en moyenne sur la période, classées par la part qui écrit chaque minute, puis par les messages pour 1 000 viewers. Rang = position de la chaîne, sur le nombre de chaînes classées. Sources : `minutes`, `snaps` (API Twitch requise ; sans elle, rien n'est affiché).

Limites : le rang dépend de la période et de la liste suivie, donc deux rangs pris à des moments différents ne se comparent pas ; un écart d'une place peut tenir à très peu ; « chat limité » (mode lent, abonnés seuls) n'est pas corrigé. Chaîne non classée : la raison est écrite (aucun live relevé, moins de 10 minutes de live, moins de 50 viewers en moyenne).

### Échanges de raids (Par chaîne, 2.0.18)

Source : `raid_events`, sur la période choisie depuis la 2.21.0 (« Aujourd'hui » : les 7 derniers jours ; 30 jours avant) (les mêmes lignes que « Elles ont raidé tes chaînes » des Réglages, gardées 10 minutes par le navigateur). Une même paire à moins d'une minute d'écart compte pour un seul raid.

| Chiffre | Formule |
|---|---|
| L'ont raidée | par chaîne d'origine, suivie ou non (pseudo au format Twitch) : nombre de raids vers la chaîne, somme des viewers annoncés, date du dernier ; tri par viewers, puis raids |
| Elle a raidé | les mêmes chiffres par cible, cibles encore suivies seulement |
| Dans les deux sens | le partenaire est dans les deux listes sur la fenêtre, sans lien établi entre les deux raids |
| Depuis le JJ/MM | date du plus ancien raid lu, toutes chaînes confondues : la fenêtre réelle |

Limites : le collecteur ne relève que les raids **reçus** par une chaîne suivie, donc un raid vers une chaîne non suivie est invisible et « Elle a raidé » est un minimum ; rien pendant les arrêts du collecteur ; viewers = nombre annoncé au moment du raid, pas des personnes restées ; aucun bilan « à rendre » ni conseil (mesure depuis le 23/11 : 471 raids reçus, 31 entre chaînes suivies, 22 paires dont 2 réciproques). Sans base Supabase (mode « Ce navigateur »), le bloc n'affiche rien d'autre qu'un message. La tuile « Raids reçus » de la même page suit, elle, la période choisie : les deux chiffres peuvent différer.

### Bilan des viewers après les raids reçus (Par chaîne, 2.0.19)

Source : table `raid_bilan`, remplie chaque nuit par la fonction SQL `build_raid_bilan` (`schema.sql`, à rejouer) à partir de `raid_events`, `snaps`, `minutes` et `ecoute`, avant leur purge. Jamais purgée, aucune donnée de viewer. Le tableau lit les 200 raids reçus les plus récents de la chaîne ; ils sont bornés à la période choisie (2.21.0 ; « Aujourd'hui » : 7 derniers jours) ; une même paire à moins d'une minute d'écart n'est affichée qu'une fois. Un raid n'a un bilan que si ses 15 min d'avant sont encore en base au moment du calcul et si le collecteur a donné signe de vie 35 min après.

| Chiffre | Formule |
|---|---|
| Bilan complet | au moins 5 relevés en live dans les 15 min avant et 10 dans les 30 min après, aucun relevé hors live après, chat écouté au moins 44 minutes sur 45 |
| Moyenne avant | moyenne des relevés en live des 15 min avant |
| Pic en 10 min | plus haut relevé en live des 10 min après, **viewers du raid compris** |
| Vers +30 min | moyenne des relevés de +24 à +30 min |
| Messages par minute | 15 min avant et 30 min après, minute du raid exclue ; donnés à côté, sans les attribuer au raid |
| Moments de comparaison | même chaîne, un instant toutes les 10 min parmi les relevés en base : en live (5 relevés avant, 4 dans les 10 min après, sans coupure), sans raid reçu de 30 min avant à 10 min après |
| Seuil | 90e centile de (pic des 10 min après − moyenne des 15 min avant) sur ces moments ; il en faut au moins 30, sinon pas de seuil |
| « Hausse plus forte que d'habitude » | bilan complet, **et** viewers annoncés d'au moins 10 % de la moyenne avant, **et** pic − moyenne avant au-dessus du seuil, **et** au-dessus de 0 (colonne `lisible`) |
| Autres verdicts, dans cet ordre | « Raid trop petit pour être isolé » (viewers annoncés sous 10 % de la moyenne avant) ; « Pas assez de moments de comparaison » (pas de seuil) ; sinon « Pas distinguable des variations habituelles » |
| Autres raids dans la fenêtre | raids reçus par la chaîne de 15 min avant à 30 min après : une hausse ne peut alors pas être attribuée à un seul |
| Raids écartés | bilan incomplet : comptés par cause (la première dans l'ordre : pas assez de direct avant, live coupé, relevés manquants, écoute partielle). Leurs valeurs sont partielles et ne sont pas affichées |

Limites : c'est un constat sur le passé, pas une preuve que le raid a causé la hausse (un moment fort ou un changement de jeu peut tomber au même instant), et par construction environ 1 moment sans raid sur 10 dépasse aussi le seuil. Rien n'est dit sur les viewers au-delà de 30 min ni les jours suivants. Les moments de comparaison ne viennent que des relevés encore en base (`joursReleves`, 3 jours par défaut : une chaîne qui a peu été en live sur ces jours n'a pas de seuil), toutes heures confondues, et leurs fenêtres se touchent. Relevés environ toutes les 2 min. Les raids du jour apparaissent après le calcul de nuit, rien avant fin novembre ; avec `joursReleves` = 1, environ une heure de raids par jour est perdue. Un bilan complet n'est jamais recalculé. Le calcul SQL n'écarte que les doublons à moins d'une seconde : un doublon plus espacé compterait comme « autre raid ». Avec un mauvais code du tableau, la base rend zéro ligne, comme s'il n'y avait aucun bilan.

### Faits marquants de la Carte, famille « raid » (2.3.0)

Bandeau posé sur la Carte (`app/src/components/map/facts.tsx`). Une seule famille en service : les raids. Migrations, pics de chat et changements de jeu sont écartés (verdict de l'utilisateur du 10/12/2026 sur deux échantillons du prototype ; raids : 14 vrais sur 14 avec la règle ci-dessous, 4,4 faits par jour en moyenne).

| Élément | Règle |
|---|---|
| Source | `raid_bilan` (voir « Bilan des viewers après les raids reçus » ci-dessus), lue par `raidFactRows` (`legacy.js`) avec la clé publique et le code du tableau (`board_ok()`) ; aucune table ni fonction SQL nouvelle |
| Fenêtre | les 7 dernières journées résumées : de minuit (Paris) il y a 7 jours à minuit aujourd'hui, exclu. Les raids du jour n'ont pas encore de bilan (calcul de nuit, 03:30 UTC) ; avant ce calcul, la veille peut être incomplète |
| Doublons | lignes rangées par paire (de, vers) et par heure : une ligne à 60 s ou moins de la ligne précédente de sa paire, gardée ou non, est écartée (`lag()` du SQL) |
| Retenu | bilan « lisible » (colonne `lisible`), **et** pic10 − avant ≤ 1,5 × viewers annoncés (garde d'attribution : exactement 1,5 fois est gardé) |
| Ordre | le plus récent d'abord ; ex æquo d'heure : chaîne d'origine, puis cible, par ordre alphabétique |
| Phrase | « Hier, 23 h 10 : A a raidé B avec N viewers ; B est passé de « avant » (arrondi) à « pic10 » viewers en 10 minutes ». La journée est toujours écrite (« hier », « samedi 6 ») : jamais « en direct » |
| Clic | les deux chaînes sont mises en avant et cadrées sur la Carte (`api.pair`) ; une chaîne absente (hors ligne non affichée, filtrée, ou pas suivie) est dite en une ligne |

Définition identique au prototype `scripts/prototypes/faits-marquants/03-raids-v2.sql` : les changer ensemble. Tests : `calculs.test.ts` (garde, cas limite à 1,5 fois, doublon, non lisible, vide, phrase).

Limites : celles du bilan (le pic comprend les viewers du raid ; c'est un constat sur le passé, pas la preuve que le raid a tout causé ; environ 1 moment sans raid sur 10 dépasse le seuil) ; seuls les raids reçus par une chaîne suivie existent ; 1 000 bilans lus au plus sur la semaine (les plus anciens manqueraient, c'est dit). Viewers = nombres annoncés par Twitch, pas des viewers actifs du chat. Règle validée sur deux échantillons, pas sur une plus longue période.

### Image « Partager cette vue » de la Carte (2.4.0)

Image PNG fabriquée dans la page (`app/src/components/map/share-view.tsx`), à partir de la scène du moteur (`api.scene()`, `legacy.js`). Aucune requête, aucun chiffre nouveau. Décisions de l'utilisateur D10-1 et D10-2 (`SUIVI.md` §4).

| Élément | Règle |
|---|---|
| Ce qui entre | la mise en avant de la carte, dans l'ordre du moteur (`focusSet`, sans le survol) : chaîne choisie et ses voisines reliées ; paire d'un fait marquant ; groupe mis en avant ; Ma Constellation (chaînes choisies et voisines reliées) ; sinon toute la vue. Traits : ceux que la carte allume (touchant la chaîne choisie ou une chaîne de la constellation ; entre deux chaînes de la paire ou du groupe ; tous dans la vue d'ensemble) |
| Viewers actifs en commun (n) | ceux des liens de la carte : personnes (empreintes) vues dans le chat des deux chaînes sur tout le détail gardé, « liens depuis le … » (`sharedCount`). Paire d'un fait marquant sans trait sur la carte : n calculé de la même façon et ajouté à la scène |
| Seuil des 10 | un lien avec n < 10 n'est pas dessiné ; le nombre de liens écartés est écrit sur l'image. Chaîne choisie, constellation, groupe : une voisine sans aucun trait restant est retirée de l'image |
| Chat partagé | n ÷ min(viewers actifs de A, viewers actifs de B) > 0,8 (strictement ; viewers actifs = empreintes du chat de la chaîne sur la même fenêtre) ; même rapport que l'épaisseur des traits de la carte (`shareOf`). Source du seuil : `IDEES.md`, « En vrac » du 10/12 (19 paires-jours au-dessus de 80 % sur une semaine) et D10-2. Trait en pointillé d'épaisseur fixe, aucun chiffre (paire : « Chat partagé : plus de 80 % … »), une ligne de l'image l'explique |
| Épaisseur | min(1, (n ÷ la plus petite) ÷ 0,5), comme la carte |
| Taille des planètes | celle de la carte à l'échelle 1 (viewers en direct), mise à l'échelle de l'image ; planètes écartées si elles se recouvrent |

Limites : la fenêtre des liens est celle de la carte (rétention de `config.json`) ; l'image ne dit pas les trous de collecte de cette fenêtre ; le chat partagé est repéré sur la fenêtre entière, pas jour par jour. Tests : `app/src/lib/share-image.test.ts`.

### Images « Partager cette vue » des Rosters et du Comparateur (2.5.0)

Images PNG fabriquées dans la page (`app/src/components/rosters/share-roster.ts`, `app/src/components/compare/share-versus.ts`, fenêtre `app/src/components/shared/share-dialog.tsx`, dessin commun `share-canvas.ts`). Aucune requête, aucun chiffre nouveau : l'image reprend ce que la carte du roster ou le Comparateur affichent au moment du clic. Logique et garde-fous : `app/src/lib/share-cards.ts`. Décisions D10-1 et D10-2 (`SUIVI.md` §4).

| Élément | Règle |
|---|---|
| Roster : chiffres | Net Reach, somme des chaînes (« audience brute » à l'écran : le mot « audience » n'entre pas dans les images, D9-18), cannibalisation, « Sur 2 chaînes ou plus » (calcul exact seulement), viewers actifs de chaque chaîne comptée : ceux de la carte, sur la fenêtre affichée (période de la page, calcul exact ; ou 7, 30, 90 jours, estimation, avec « ≈ ») |
| Roster : seuil des 10 | si somme − Net Reach < 10, ou « Sur 2 chaînes ou plus » < 10 : ni somme, ni cannibalisation, ni ce nombre (« moins de 10 »), ni les viewers de chaque chaîne (leur somme moins le Net Reach donnerait le recoupement), planètes de même taille. Une seule chaîne : aucun chiffre de recoupement |
| Roster : chat partagé | calcul exact : n ÷ min(viewers actifs de A, de B) > 0,8 sur la fenêtre (règle de la Carte), avec n ≥ 10 ; estimation : médiane de la part par jour du chevauchement sur la durée > 0,8, avec au moins 10 en commun par jour. La paire est nommée dans une note, sans chiffre ; une paire sous 10 n'est jamais nommée |
| Roster : limites dites | plus de 30 chaînes suivies (chiffres sur les 30 premières, ordre d'ajout) ; chaînes plus suivies, non comptées ; marges des estimations |
| Comparateur : lignes | 5 des 6 lignes du tableau, mêmes libellés, valeurs, formats et meilleure valeur (`VERSUS_ROWS`, `bestOf`, partagés avec l'écran) : viewers moyens, pic, viewers actifs uniques ≈, messages par viewer actif, fidélité du chat. « Messages » (total) est laissé à l'écran. L'« audience nette du groupe » et les « viewers comptés plusieurs fois » n'entrent pas dans l'image : différences d'estimations HyperLogLog (± 3 points) ; le chevauchement exact par jour les remplace |
| Comparateur : en commun | les paires de la carte « Viewers actifs en commun par jour, deux à deux » (même ordre) : part médiane et médiane des communs par jour. Communs par jour (arrondis) < 10 : « moins de 10 », sans part ; part médiane > 0,8 : « chat partagé », sans part ; fragile (< 20) : dit. Moins de 7 journées, ou chevauchement non lu : dit, sans chiffre |
| Textes | nom de roster saisi : caractères de contrôle retirés, coupé à 60 caractères ; tous les textes vérifiés comme pour la Carte (adresses, chemins, clés, code du tableau, adresse de la page) : un seul suspect et l'image n'est pas fabriquée |

Limites : celles du Net Reach, de la comparaison et du chevauchement (ci-dessus) ; l'image ne dit pas les trous de collecte. Tests : `app/src/lib/share-cards.test.ts`.

### Live du jour (Par chaîne, 2.0.10)

Calculé sur tous les relevés gardés dans le navigateur (`snaps`, un toutes les 2 min environ), jamais sur la période choisie. Le code (`liveRuns` dans `legacy.js`) et la fonction SQL `build_lives` (historique) suivent la même définition : les changer ensemble.

| Chiffre | Formule | Verdict |
|---|---|---|
| Un live | relevés `live=1` consécutifs d’une chaîne ; coupé par un relevé `live=0` ou un trou de plus de 10 min | ⚠️ une coupure Twitch de quelques minutes fait deux lives ; un trou du collecteur aussi |
| Début | premier relevé en live. **Observé** seulement si le relevé précédent n’est pas en live et que le collecteur tournait juste avant : chat de la chaîne écouté sans interruption depuis 10 min (`ecoute`), ou relevé précédent hors ligne et un relevé (n’importe quelle chaîne) de moins de 10 min. Sinon « Premier relevé » | ✅ à environ 2 min ; 10 au pire après un raté |
| Fin | dernier relevé en live. **Observée** si un relevé `live=0` suit à 10 min près ; « En direct » si le dernier relevé a moins de 10 min ; sinon « fin non observée » | ✅ |
| Durée | fin − début ; « au moins » si l’un des deux n’est pas observé | ✅ |
| Viewers max, heure | plus haut relevé du live ; premier passage à ce nombre | ✅ un pic entre deux relevés échappe |
| Viewers moyens | moyenne de tous les relevés du live | ✅ |
| Minimum | plus bas relevé à partir de début + 10 min (le live se remplit) ; « — » avant | ⚠️ début non observé : les 10 premières minutes relevées sont écartées |
| Jeux, heures | tranches de 2 min par jeu, dans l’ordre du live | ✅ pas de durée dans l’historique |
| Total de plusieurs lives | maximum et moyenne de tous leurs relevés | ✅ |
| Lives précédents | fonction SQL `channel_lives`, sur la période choisie (2.21.0 ; « Aujourd'hui » : 7 derniers jours) ; ceux qui chevauchent un live déjà affiché ne sont pas répétés | ⚠️ calculés chaque nuit ; rien avant la création de la table hormis les relevés alors en base |

Limites : le début observé peut être faux si l’API Twitch était en panne alors que le chat était écouté. « Twitch annonce … » est l’heure de début donnée par Twitch pour le live en cours, à titre de repère. Un live plus long que la conservation des relevés (`joursReleves`) perd son début dans le bloc du jour.

### Rapport mensuel d'un client (`scripts/rapport-mensuel.mjs`, corrigé le 29/11)

Seules les règles ci-dessous ont été contrôlées ; le reste du rapport n'est pas audité.

| Chiffre | Formule | Limite |
|---|---|---|
| Heures avec messages | minutes où au moins un message a été écrit (`daily_streamer_rollup.minutes_live`), en heures | ce n'est pas la durée du live ; les chaînes calmes en ont moins |
| Fidélité située | « quart haut » si score ≥ 3e quartile, « quart bas » si score < 1er quartile, sinon « milieu ». Groupe de référence, même règle que l'écran (`sticky.tsx`) : les 8 chaînes suivies de taille voisine (viewers actifs uniques sur 30 jours) si au moins 5 ont 200 personnes-jours de viewers actifs ; sinon l'ensemble du réseau suivi (au moins 5 chaînes à 200 personnes-jours). Le groupe utilisé est écrit dans « Comment lire ce rapport » (PDF ; sous chaque score avant la 2.18.0) et dans le CSV | rien si ni voisines ni réseau n'ont 5 chaînes ; tailles non lues en entier (un lot en échec) : aucune voisine, et le rapport le dit (2.0.41) ; score donné à partir de 200 personnes-jours de viewers actifs ; journées avant le 27/11 approximatives ; comparer des chaînes de tailles différentes reste approximatif ; la fidélité mesure le chat, pas la cause d'un départ |
| Viewers actifs uniques (≈) d'une chaîne | estimation `period_reach` (esquisses). Une chaîne sans esquisse sur la période (nouvelle, ou sans journée agrégée) : « — » (CSV : cellule vide) dans la ligne de la chaîne, qui garde ses autres chiffres. L'écran et le PDF des Rosters omettent la chaîne de leur tableau, qui ne porte que sur ces estimations ; avant la 2.0.57, le rapport mensuel écrivait « ≈ 0 » | rien et zéro ne se confondent plus ; les chaînes sans esquisse sont classées après les autres et ne comptent pas dans l'audience brute (aucune valeur) |
| Passages entre chaînes | somme des 8 principales destinations de chaque chaîne (`channel_history.out`) | un minimum, dit dans le rapport |
| Cannibalisation | 1 − Net Reach ÷ somme des estimations par chaîne (`period_reach`) ; recopie de `estimatedDup` (`app/src/lib/format.ts`) | ± 3 points environ ; sous 3 % : « moins de 3 % », au PDF comme au CSV (2.0.21) |

### Résumés quotidiens des événements et des followers (2.5.3, 11/12/2026)

Deux résumés écrits chaque nuit par `run_daily_overlap_rollup` pour la veille (jour de Paris), jamais purgés, sans aucune identité. **Aucun écran ne les lit encore** : les chiffres 5 (abonnements), 19 (croissance des followers), 21, 86 (premiers messages) et 87 (bits) de l'étude statistique restent calculés sur le détail brut, donc sur 3 jours (événements) ou 60 jours glissants (followers). Les résumés servent à les prolonger (lot S5). Fonctions dans `schema.sql`, test `scripts/test-resumes-quotidiens.mjs`.

| Résumé | Définition | Source | Écriture |
|---|---|---|---|
| `ev_sub` | abonnements et réabonnements du jour : somme de `n` des événements `sub` (n = 1) | `events` | `build_daily_events`, colonnes de `daily_streamer_rollup` |
| `ev_gift` | abonnements offerts du jour : somme de `n` des événements `gift` (n = nombre offert d'un envoi groupé, 1 pour un don seul) | `events` | idem |
| `ev_bits` | bits du jour : somme de `n` des événements `bits` (n = bits du message) | `events` | idem |
| `ev_first` | premiers messages du jour : somme de `n` des événements `first` (balise `first-msg` de Twitch) | `events` | idem |
| `daily_followers.fol` | followers au **dernier relevé du jour de Paris**, un relevé non nul ; `t` = heure de ce relevé | `chan_meta` | `build_daily_followers`, table `daily_followers (d, c)` |

Même définition que les cartes de la Vue d'ensemble : « Abonnements » = `ev_sub` + `ev_gift`, « dont offerts » = `ev_gift`, « Premiers messages », « Bits » (somme de `n` par type, `legacy.js`).

Règles d'écriture des événements (celles de la modération) : journée terminée, minutes de la journée présentes (le collecteur écoutait), événement et minute d'avant le jour présents (la purge n'a pas entamé le jour), durées annoncées par le collecteur respectées ; une journée déjà calculée n'est jamais remplacée si un seul des quatre compteurs baisse ; `null` = inconnu, `0` = mesuré à zéro. Followers : jamais la journée en cours ; un relevé plus ancien ne remplace jamais un plus récent ; une journée sans relevé non nul n'a pas de ligne (inconnu, jamais zéro).

Limites.
- **Historique des événements : à partir de la création seulement** (11/12/2026). Les événements ne sont gardés que 3 jours : le rattrapage du jour de la mise en service ne sauve que les deux dernières journées entières ; avant, `null`.
- **Une chaîne sans aucune présence ce jour-là n'a pas de ligne** dans `daily_streamer_rollup`, donc pas d'`ev_*` (un abonnement dans un chat muet, par exemple), comme pour la modération. Les raids n'y sont pas : ils sont dans `raid_events`.
- Les événements sont ceux que le collecteur a pu lire : un trou d'écoute fait un jour sous-compté sans qu'il le sache ; ils ne valent que pour les chaînes suivies. Le sens exact de `first-msg` (premier message de la personne dans ce chat) reste à confirmer.
- **Followers : un relevé par jour, pas une moyenne.** Le dernier relevé du jour peut être ancien si le collecteur s'est arrêté dans la journée (`t` le dit). Historique depuis le **18/11/2026** (premier relevé), rattrapé en une fois avant la première purge, le 17/01/2027 ; au-delà, la série ne dépend plus de la purge de `chan_meta`. Une chaîne ajoutée plus tard commence à sa première journée de relevés.

### Le réseau est le cœur (26/12/2026, D26-11)

Les chiffres « réseau » calculés la nuit portent sur les chaînes de niveau « cœur » : pic de viewers simultanés (`daily_network_rollup`), viewers uniques et esquisses `*` (`daily_hll`), répartition des viewers (`daily_spread`), jeux toutes chaînes et jeux communs (`daily_games`, `daily_game_pairs`), retours (`daily_returns`), et par chaîne « présents sur 2 chaînes ou plus » et mobilité. Le niveau pris est celui du moment du calcul. Une chaîne de périphérie garde ses propres lignes (lives, temps d'antenne, et chat si elle a été écoutée) ; ce qui n'est pas mesuré y est absent ou null, jamais zéro. Sans périphérie, rien ne change. Test : `scripts/test-niveaux.mjs`.

### Couverture d'écoute par chaîne et par jour (2.5.4, 11/12/2026)

Résumé écrit chaque nuit par `run_daily_overlap_rollup` pour la veille (jour de Paris), table `daily_coverage (d, c, listened_s, periods, paused_s)`, jamais purgée, sans aucune identité. **Lue par le tableau de bord depuis la 2.17.0** : « Jour par jour », l'historique de Par chaîne et le rythme des chaînes disent quelles journées ont été écoutées à moins de 80 % (et, pour les deux premiers, entre 80 et 95 %) ; calcul dans `app/src/lib/couverture.ts`. Aucun chiffre n'est corrigé, et aucune journée n'est retirée d'un calcul. Elle sauve la couverture avant la purge d'`ecoute` (60 jours après la fin de chaque période, première purge vers le 17/01/2027). Règles de lecture et seuils : `ETUDE-STATISTIQUE.md` §10 ; test `scripts/test-couverture.mjs`.

| Chiffre | Formule | Source |
|---|---|---|
| `listened_s` | secondes du jour de Paris pendant lesquelles le collecteur écoutait la chaîne : **union** des périodes d'`ecoute` de la chaîne, découpées sur le jour, plafonnée à la durée réelle du jour (82 800, 86 400 ou 90 000 s) | `ecoute` |
| `periods` | nombre de périodes d'`ecoute` non vides qui touchent le jour | `ecoute` |
| `paused_s` | secondes non écoutées **exprès**, chaîne hors ligne et place donnée à une autre (26/12, D26-11) : union des périodes d'`ecoute_pause` sur le jour, moins le temps écouté. 0 tant que le collecteur ne fait pas tourner les places | `ecoute_pause` |
| Couverture d'une chaîne | `listened_s ÷ (durée du jour − paused_s)` (à partir de l'ajout de la chaîne si elle a été ajoutée dans la journée) | `daily_coverage`, `channels` |
| Couverture du réseau | `Σ listened_s ÷ Σ (durées − paused_s)` sur les chaînes **suivies** ce jour-là, pas sur les seules lignes de la table | `daily_coverage`, `channels` |

Écriture : journée terminée seulement ; une valeur n'est jamais remplacée par une plus petite ; pas de ligne = chaîne non écoutée ce jour-là (inconnu). Une ligne à 0 seconde n'existe que pour une chaîne en pause voulue : elle ne compte pas dans la couverture. Une chaîne en direct sans place n'est pas en pause : son chat manque, et cela se voit.

Limites. Une double écoute (deux périodes d'une même chaîne qui se chevauchent : 23/11, 24/11, 29/11) est comptée une fois, donc plafonnée à 100 %, mais ses messages ont pu être comptés deux fois : la couverture ne le montre pas. Un trou de l'API Twitch seule (chat lu, relevés manquants) n'y apparaît pas non plus. Historique depuis le 18/11/2026 (premier jour d'écoute), rattrapé en une fois avant la première purge. Un retrait de chaîne n'est pas daté : le dénominateur du réseau d'un jour ancien peut être un peu faible.

## 4. Décisions prises le 27/11

1. **Communautés les plus impliquées** : part des viewers qui écrivent chaque minute, puis messages pour 1 000 viewers ; subs à part ; raids hors du classement.
2. **Part en commun** : « part des viewers actifs de A vus chez B » partout.
3. **Part due aux raids** : pas de chiffre, un signe sur le trajet.
