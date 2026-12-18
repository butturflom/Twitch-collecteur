# Sources et limites

> REC-05 — restitution documentaire, 17/12/2026. Sources : export OPT, `02-documentation/CALCULS.md` et `ETUDE-STATISTIQUE.md`. Aucune requête ni test applicatif exécuté. Les autorités restent les fichiers originaux ; les extraits ci-dessous sont des copies de travail, non normatives.

## Inventaire de référence (ETUDE §2)

Une ligne par source. « Historique disponible » = ce qu'on peut lire aujourd'hui dans la base, d'après la documentation ; les dates exactes demandent les requêtes de §5.

### 2.1 Tables brutes (purgées)

| Source | Grain et clé | Contenu utile | Rétention | Historique disponible | Exact / estimé | Preuve |
|---|---|---|---|---|---|---|
| `presence` | empreinte × chaîne × jour × jeu (`u, c, d, g`) | 1er et dernier message (à la minute depuis 1.6.17), nombre de messages `n` | `joursPresence` = 1 (+ jour en cours) | ~2 jours glissants (10/12 et 11/12 au 11/12) | exact | `schema.sql:8-26`, `:544` ; `SUIVI.md:23` ; `collecteur.mjs:349-357` |
| `switches` | empreinte × jour × (a → b) | nombre de passages a → b (message suivant chez une autre chaîne suivie, moins de 3 h après) | comme `presence` | ~2 jours | exact (compté message par message depuis 1.5) | `schema.sql:112-122`, `:545` ; `collecteur.mjs:333-348` ; `CHANGELOG.md:102-107` |
| `minutes` | chaîne × minute (`c, t`) ; **une ligne seulement si au moins un message** | messages `m`, auteurs distincts de la minute `u`, ambiances `r h n q` (rire, hype, négatif, question), 3 emotes principales `e`, types de messages `k`, jeu `g` | `joursDetailMinute` = 7 j | 7 jours | exact (classements `k`, ambiances : règles non vérifiées) | `schema.sql:28-38`, `:543` ; `collecteur.mjs:325-328`, `:359-365` |
| `snaps` | chaîne × relevé (`c, t`), toutes les 2 min | en live, viewers annoncés `v`, jeu `g` | `joursReleves` = 3 j | 3 jours | exact au relevé (pic entre deux relevés manqué) | `schema.sql:40-45`, `:546` ; `collecteur.mjs:23`, `:565` |
| `events` | ligne par événement (modération : regroupée par chaîne × minute × type) | `sub`, `gift`, `bits`, `first` (premier message de la personne dans ce chat, tag Twitch `first-msg`), `ban`, `timeout`, `clear` (depuis 1.6), `del` (depuis 1.6.1) | `joursEvenements` = 3 j | 3 jours | exact (annonces du chat) | `schema.sql:47-58`, `:547` ; `collecteur.mjs:370-371`, `:380-402` ; `CHANGELOG.md:112-125` |
| `words` | chaîne × jour | compteurs de mots `w` (forme filtrée depuis 1.6.17, mots < 3 retirés des jours terminés), emotes `e`, ambiances `moods`, types `k`, messages `n` | 30 j (`cleanup`) | 30 jours glissants : un jour J est purgé à J+31, à 00:00 UTC (`schema.sql:540`, D) ; au 11/12, d ≥ 11/11 si la collecte est plus ancienne (R6) | exact pour les compteurs ; `w` amputé des mots rares | `schema.sql:60-69`, `:548`, `:579-592` ; `collecteur.mjs:166-187`, `:366-369` |
| `chan_meta` | chaîne × relevé (1 par heure ou à chaque changement) | followers `fol` (relevé horaire), pub déclarée `br`, labels, tags, langue, réglages du chat `cs` | 60 j | depuis le collecteur 1.2 (date non écrite) ; **purge glissante** à 60 j : si la collecte a plus de 60 j, un jour de followers est perdu chaque jour (R8) | exact (valeurs du moment) | `schema.sql:77-88`, `:550` ; `collecteur.mjs:612-616` ; `CHANGELOG.md:11-20` |
| `clips` | chaîne × clip | début, durée, vues, titre (jamais l'auteur) | 30 j | 30 jours | exact (vues au dernier relevé) | `schema.sql:90-101`, `:551` ; `collecteur.mjs:623-640` |
| `vods` | chaîne × replay | heure de début | 30 j | 30 jours | exact | `schema.sql:71-75`, `:549` |
| `ecoute` | chaîne × période d'écoute | début, fin (prolongée toutes les 30 s ; envoi retenu 1 min depuis 1.6.19) | 60 j | depuis 1.4 ; purge vers le 22/01 si elle commence le 23/11 (`IDEES.md:288`, D) | exact (coupures < 3 min ignorées à l'affichage) | `schema.sql:103-110`, `:552` ; `CHANGELOG.md:49-54` ; `collecteur.mjs:671` |
| `collector_status` | une ligne | dernier signe de vie, version, durées de conservation annoncées, taille de la base, temps d'écoute cumulé | écrasée à chaque envoi | état courant seulement | exact | `schema.sql:129-142`, `:406-417` |
| `channels` | chaîne | date d'ajout `added` ; **pas de date de retrait** | ligne supprimée au retrait | liste courante | exact | `schema.sql:124-127` |

### 2.2 Rollups et historiques (jamais purgés)

| Source | Grain et clé | Colonnes | Calcul | Historique disponible | Exact / estimé | Preuve |
|---|---|---|---|---|---|---|
| `daily_streamer_rollup` (base) | jour × chaîne ; **ligne seulement si la chaîne a des présences ce jour-là** | `unique_chatters` (viewers actifs distincts), `total_messages`, `minutes_live`, `peak_viewers`, `avg_viewers` | nuit, depuis `presence`, `minutes`, `snaps` | depuis le 23/11 | exact | `schema.sql:171-180`, `:979-991` ; `CALCULS.md:38` |
| `daily_streamer_rollup.leavers` | idem | partants distincts vers une autre chaîne suivie | depuis `switches` | journées à partir du 26/11 ; null avant (`channel_stickiness` prend alors la somme des trajets, « approx ») | exact | `schema.sql:181-183`, `:1231-1235` ; `CALCULS.md:19` |
| `daily_streamer_rollup.live_*` | idem | `live_snaps`, `live_vsum`, `live_min`, `live_writers`, `live_msgs` | depuis `snaps` et `minutes`, si la journée est encore entière | créées le 04/12 ; 24 au 30/11 sans `live_*` (`SUIVI.md:256`) ; début exact à lire (§5, R3) | exact | `schema.sql:1033-1037`, `:1042-1072` ; `CHANGELOG.md:549-562` |
| `daily_streamer_rollup.kind_*` | idem | `kind_react` (re + va), `kind_inter` (ad + co), `kind_total` | depuis `words.k` | 24 au 30/11 non écrites, **décision en attente** (`SUIVI.md:52`) ; les mots de ces jours seront purgés du 25 au 31/12 (D) | exact pour les compteurs, classement non vérifié | `schema.sql:1038-1040`, `:1073-1085` |
| `daily_streamer_rollup.mod_*` | idem | bans, timeouts, `/clear`, messages comptés, messages supprimés | depuis `events` et `minutes` | depuis le rejeu du 04/12 (veille et avant-veille rattrapables) ; null = inconnu, 0 = mesuré | exact | `schema.sql:1108-1171` ; `CHANGELOG.md:611-613` ; `CALCULS.md:128-131` |
| `daily_overlap_matrix` | jour × paire (a < b), paires non vides | `shared_viewers`, `a_only`, `b_only` | depuis `presence` | depuis le 23/11 (14 190 paires-jours du 23/11 au 10/12, `CALCULS.md:235`) | exact (gonflé par le chat partagé avant le 12/12) | `schema.sql:188-199`, `:993-1003` |
| `daily_switches_rollup` | jour × (a → b) | `viewers` (distincts), `switches` (passages), `organic_switch_count`, `raid_switch_count` (borne haute) | depuis `switches` et `raid_events` | depuis le 23/11 (D : même calcul que la matrice) | exact pour `viewers` et `switches` ; part raid = borne haute, surestimée du 23 au 25/11 | `schema.sql:156-168`, `:961-972` ; `SUIVI.md:257` |
| `daily_hll` | jour × chaîne, plus `c = '*'` (réseau) | esquisse HLL de 2 048 registres | depuis `presence` | table créée le 25/11 ; esquisse réseau `*` lue depuis le 27/11 (`schema.sql:1443-1444`) ; première journée à lire (§5) | **estimé**, ± 2,3 % | `schema.sql:201-211`, `:1280-1308` |
| `daily_network_rollup` | jour | pic de viewers simultanés du réseau et son heure | depuis `snaps` | depuis le 27/11 (journées encore entières alors rattrapées) | exact au relevé ; places de spectateur, pas personnes | `schema.sql:213-220`, `:694-716` ; `CALCULS.md:133-139` |
| `lives` | chaîne × live | début, fin, relevés, somme et moyenne des viewers, pic et heure, minimum, jeux (sans durée par jeu), début et fin observés | depuis `snaps`, chaque nuit | depuis le 24/11 (`IDEES.md:30`) ; table du 27/11 avec rattrapage des relevés alors en base | exact au relevé | `schema.sql:222-239`, `:718-805` ; `CALCULS.md:327-344` |
| `raid_events` | raid | heure, origine, cible (suivie), viewers annoncés ; `unique_raiders` **toujours 1** (le collecteur écrit 1) | à la réception | depuis le 23/11 (471 raids reçus d'après une mesure non datée, `CALCULS.md:256`) ; jamais purgée | exact (raids reçus seulement) ; 45 à 47 doublons anciens écartés à l'affichage | `schema.sql:259-272`, `:1536-1564` ; `collecteur.mjs:373-389` |
| `raid_bilan` | raid reçu | état, avant, pic à 10 min, vers +30 min, msg/min avant et après, seuil (90e centile des témoins), `lisible` | chaque nuit, depuis `snaps`, `minutes`, `ecoute` | depuis le 29/11 (« rien avant fin novembre », `CALCULS.md:276`) | exact (constat, pas cause) | `schema.sql:274-297`, `:807-916` ; `CALCULS.md:258-276` |
| `daily_processing_status` | jour | lignes source et résultats, statuts, essais, erreurs | job de reprise de nuit | depuis le 02/12 au plus tôt (versionnée ce jour-là) ; illisible par la clé publique | exact | `schema.sql:1310-1403` |
| `rosters`, `roster_streamers` | roster × chaîne | composition et dates | à la main | sans objet | exact | `schema.sql:241-257` |

**Écarts relevés en lisant les sources** (à trancher par l'utilisateur ou par S3, non corrigés ici) :
- `minutes_live` : le commentaire de `schema.sql:975` dit « minutes où le chat de la chaîne a été lu » ; en fait une ligne de `minutes` n'existe que si un message a été écrit dans la minute (`collecteur.mjs:358-359`), ce que dit bien `CALCULS.md:352` (« Heures avec messages »). (C)
- `raid_events.unique_raiders` : commentaire « viewers uniques ayant participé au raid » (`schema.sql:266`), mais le collecteur envoie toujours 1 (`collecteur.mjs:374`). Colonne inutilisable. (C)
- « Premiers messages », « Bits », « Abonnements », « Followers », « Interactions » de la fiche Par chaîne sont affichés (`legacy.js:2310-2318`) mais absents du dictionnaire de `CALCULS.md` (ou seulement en partie : abonnements, `CALCULS.md:73`). (C)
- `IDEES.md:206` (05/12) dit « fidélité, structure et résilience non mesurables à ce jour ». S1 trouve la structure **du réseau de chaînes** mesurable (matrice et passages quotidiens) ; seule la structure **sociale entre viewers** ne l'est pas. Divergence de définition, à trancher (§6, A8).

---

## Règles de lecture (CALCULS §2)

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

**Défauts du code depuis le collecteur 1.6.15** : détail minute 7 jours, présences 1 jour (en plus du jour en cours), événements et relevés 3 jours. Les calculs de nuit (03:30 à 04:00 UTC) trouvent la veille entière. Les présences d'une journée sont effacées à partir de 00:00 UTC le surlendemain : un résumé qui n'a pas été calculé avant est perdu. Un live reste entier si une seule nuit de calcul manque. Les moments de comparaison des raids ne portent que sur 3 jours de relevés.

**Limite de données connue : deux écoutes en même temps** (du 23/11 à 01 h au 24/11 à 02 h 37, heure de Paris). Messages, mots, emotes et passages des journées des 23 et 24 sont **probablement gonflés**. C'est déduit du code, l'ampleur n'est pas mesurée ; indice : 12,5 messages par viewer actif le 23 et 9,8 le 24, contre environ 8 les jours suivants. Les viewers actifs distincts ne semblent pas touchés. 45 raids en double restent en base et sont écartés à l'affichage.

**Limite de données connue : chat partagé de Twitch** (mesure du 11/12). Pendant une session de chat partagé, chaque message est recopié dans le salon des autres chaînes de la session. Depuis le collecteur 1.6.18, ces copies ne sont comptées que dans la chaîne d'origine (viewers actifs, messages, mots, passages, événements, raids). Avant cette version, les chaînes en chat partagé sont **surestimées** : viewers actifs, messages et viewers en commun entre les chaînes de la session (chez hiro_llol le 11/12 : 297 messages sur 524 et 155 viewers actifs sur 252 venaient d'autres salons). Les jours et rollups déjà calculés ne sont pas corrigés : depuis le tableau de bord 2.5.1, les paires-jours touchées sont **signalées** (voir « Chat partagé probable », section 3).

**Vocabulaire à tenir partout** : « viewers » = nombre annoncé par Twitch ; « viewers actifs » = personnes qui ont écrit. Ne jamais les additionner ni les diviser sans le dire.

**Repères de couleur des sources** (2.1.0, palette des données de `DESIGN.md` §8) : azur `--data-twitch` = nombre annoncé par Twitch (pic de viewers) ; sarcelle `--data-chat` = viewers actifs comptés dans le chat ; ardoise claire `--data-msg` = messages. Mêmes rôles pour les pastilles des groupes de KPI de la Vue d'ensemble et les lignes de « Jour par jour ». La couleur ne porte jamais seule la source : le libellé du groupe ou de la ligne la nomme.

**Médiane** (2.0.57, audit A1-04) : partout la vraie médiane, c'est-à-dire la valeur du milieu, ou la moyenne des deux valeurs du milieu quand leur nombre est pair ; `NaN` sans valeur. Le code historique (`legacy.js`, `median`) prenait avant la valeur haute des deux (`median([1, 2, 3, 10])` rendait 3 au lieu de 2,5) : le délai médian des trajets, l'effet médian d'un changement de jeu, la base des moments à clipper et le score médian des clips pouvaient être un peu trop hauts, surtout sur peu de valeurs. Ces chiffres sont maintenant calculés comme dans `app/src/lib/overlap-days.ts` et `scripts/rapport-mensuel.mjs` ; `src/lib/parite.test.ts` compare les trois. Une médiane peut donc ne pas être un entier : un délai est arrondi à la minute à l'affichage (`dur`), un effet en pourcentage, un score avec une décimale. Les chiffres déjà affichés avant la 2.0.57 ne sont pas recalculés.

**Pourcentages** (2.0.57, audit A1-10) : un seul formateur, `pct` de `app/src/lib/format.ts`, avec quatre styles selon l'endroit : « auto » (une décimale sous 10 %, aucune au-dessus : l'essentiel de l'interface), « round0 » (aucune décimale : chiffre mis en avant d'Audiences), « fixed1 » (toujours une décimale : liste d'Audiences), « max1 » (une décimale au plus, sans zéro final : Rosters, PDF, CSV et rapport mensuel). Garde commune : jamais « 100 % » tant que la part est sous 1 ; l'arrondi qui atteindrait 100 s'écrit « > 99 % » (« > 99,9 % » avec une décimale). `legacy.js` et `scripts/rapport-mensuel.mjs` en gardent une copie : les trois sont comparés par `src/lib/parite.test.ts`. Les colonnes numériques des CSV (`p1`) restent des nombres.

**Fenêtres « 7 jours » : deux sortes** (note de période, 2.0.57, audit A1-11). Vue d'ensemble, Audiences et les onglets du détail : « 7 jours » = 6 journées terminées + aujourd'hui (« 30 jours » = 29 + aujourd'hui) ; les blocs lus dans les résumés quotidiens (rollups) prennent les 6 (ou 29) journées terminées, aujourd'hui exclu. Rosters (7, 30, 90 jours), Comparaison (30, 90) et rapport mensuel : 7, 30 ou 90 journées terminées, aujourd'hui exclu. L'étiquette est la même, pas la fenêtre : la note de chaque écran le dit.

**Ce que pèse la règle « un message suffit »** (mesure en lecture seule du 29/11 sur les journées des 27 et 28 ; la règle ne change pas) : avec un seuil de 2 messages par chaîne, les viewers actifs baisseraient de 38 à 40 % (28/11 : 150 564 → 90 424 avec 2 messages sur au moins une chaîne), les communs par paire de 50 à 53 % (28/11 : 7 605 → 3 554), les paires non vides passeraient de 680 à 472 ; la part des actifs sur 2 chats ou plus irait de 3,9 à 3,2 % le 28 (de 4,7 à 4,0 % le 27). Le classement change très peu : 9 puis 10 paires communes sur le top 10 des paires d'au moins 20 communs avec 1 message, corrélation des parts 0,99. En une phrase : le niveau des chiffres (nombres de viewers actifs et de communs) dépend beaucoup de la règle, mais l'ordre des paires n'en dépend presque pas ; comparer des paires est donc plus sûr que citer un effectif.
