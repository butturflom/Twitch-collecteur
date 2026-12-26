# Étude statistique d'Overlap

## Synthèse (après relecture contradictoire, 11/12/2026)

**En une phrase.** Sans donnée nouvelle, Overlap mesure la **participation** et le **réseau de chaînes** au grain chaîne × jour. La **fidélité**, la **croissance** et les **interactions** ne se mesurent qu'en partie. La **résilience** ne se mesure pas en l'état. Trois limites valent partout : seuls ceux qui écrivent sont vus ; l'historique compte 18 journées ; tout ce qui précède le 12/12 est gonflé pour les chaînes en chat partagé. La relecture a vérifié 52 preuves contre leur source : 38 sont confirmées, 14 étaient fausses ou imprécises et sont corrigées dans le texte (§8).

**(a) Mesurable dès maintenant** (rollups jamais purgés ; exact sauf mention)
- Participation : écrivent chaque minute de live (P1, `live_*`, depuis le 01/12 au mieux, à vérifier par R3), messages par viewer actif (P2), actifs de la période ÷ viewers moyens (P3, estimé à ± 2,3 %).
- Réseau de chaînes : part en commun par paire et par jour (S1), flux dirigés et asymétrie (S5), densité, groupes et centralité à construire sur la matrice (S2, S3). La multi-appartenance existe en borne haute exacte (somme des communs du jour).
- Fidélité agrégée : jours actifs moyens par viewer actif (F2 = Σ actifs du jour ÷ uniques estimés de la fenêtre).
- Croissance descriptive : viewers moyens et pic (C1 : nombre annoncé par Twitch, ce qui échappe au biais « seuls ceux qui écrivent »), viewers actifs (C2), heures de live (C5). C'est une description, pas une tendance.
- Raids reçus : nombre, réciprocité (I1), bilan à 30 min (I2 : un constat, pas une cause).

**(b) Partiel, et ce qui manque**
- Répartition par personne (concentration de la parole, 1 / 2 / 3 chaînes ou plus) : aucun agrégat (A3).
- Nouveaux venus, subs, bits : événements gardés 3 j, sans résumé (A1).
- Followers : `chan_meta`, 60 j glissants, sans résumé (A2).
- Types de messages fins (vers le streamer ou entre viewers) et ambiance : 30 j de `words` ; le rollup fusionne ad et co (A5).
- Retour d'un jour à l'autre (F3) : pas d'agrégat. Faisable sans toucher à la rétention si la fenêtre de 23 h à 24 h UTC se confirme (A4 a, R10).

**(c) Impossible, et pourquoi**
- Cohortes, rétention sur des semaines (F4) : il faudrait garder les empreintes des semaines entières. Cela rouvrirait D1 et aggraverait la zone grise de la règle de 24 h de Twitch (`CONFORMITE.md:34`).
- Structure sociale entre viewers (S6) : elle lierait des empreintes entre elles (`PRODUCT.md:68`).
- Résilience aux chocs (changement de jeu, fin de live, concurrence : R3, R4, R6) : aucun agrégat horaire. L'heure des passages n'existe qu'en mémoire du collecteur.
- Intersection d'esquisses HLL (retour, communs sur une période) : erreur médiane de 100 % sous 100 communs (`CALCULS.md:202`).
- Spectateurs silencieux, chaînes non suivies, intentions (« migration de découverte »), saisonnalité (historique trop court).

**(d) Échéances de données.** D = déduit du code de `cleanup()` (`schema.sql:539-552`), à confirmer par la requête indiquée.

| Quand | Ce qui disparaît | À décider avant |
|---|---|---|
| Chaque jour | présences de J−1 (le surlendemain à 00:00 UTC), événements et relevés de plus de 3 j : nouveaux venus, subs, bits, jeux, répartitions par personne | A1, A3, A4, A6 : leur historique ne commence qu'à leur création |
| Chaque jour, dès que `chan_meta` a 60 j (début inconnu, R8) | un jour de followers | A2 : un résumé créé maintenant rattrape les 60 derniers jours |
| Du 24/12 au 31/12 (D) | `words` des 23 au 30/11 (un jour J est purgé à J+31) : seule source des `kind_*` manquants des 24 au 30/11 | A10, **avant le 25/12** (R15) |
| Glissant, 30 j | `words` : ad et co ne sont séparables que sur les 30 derniers jours | A5 |
| Vers le 22/01/2027 (D) | `ecoute` du 23/11 (60 j) : couverture d'écoute des premiers rollups, base de S2 | R11 (A11), ou un résumé quotidien de la couverture. La durée de conservation d'`ecoute` est un choix que D1 laisse ouvert (`SUIVI.md:174`) : la modifier ne rouvre pas D1 |
| Repère, pas une purge | première fenêtre de 30 journées sans chat partagé : du 12/12 au 10/01, lisible le 11/01/2027 ; 90 journées : le 12/03/2027 (D) | rien ; base de comparaison pour S4 |

**(e) Ordre recommandé pour S2 à S5**
- **S2 d'abord, en petit** : couverture d'écoute par chaîne et par jour, complétude du traitement de nuit, marques des journées connues (A9) et du chat partagé. Afficher la couverture plutôt qu'un score. S2 doit lire `ecoute` avant le 22/01.
- **S3 sur une liste courte** : P1, P2, P3, F2, S1, S5, C1, C2, C5, I1, I2 ; S2 et S3 du réseau si tu les veux. Aucune définition pour F3, P4, P6, I4 ni pour la multi-appartenance complète tant que leur agrégat n'existe pas.
- **S4** : bases de comparaison à partir du 12/12. Priorités : F2 (dépend du nombre de jours de live ; dénominateur estimé), stabilité des groupes du réseau quand la liste suivie change (retraits non datés, A7), sensibilité à la règle « un message suffit ». **Fait sur 18 journées (§12.8, 12/12)** : aucune métrique robuste ; conditionnelles P1, P2, C1, C2, I2 ; instables S1 (provisoire), S2, S3, S5, C5, I1 ; P3 et F2 non jugeables (non lancés). Aucun classement de S1, S2, S3, S5, C5 ou I1 ne s'affiche.
- **S5** : un chiffre à la fois, avec sa période, sa couverture et ses limites.
- **À ne pas construire** : un indice composite. Trois dimensions sur six sont non ou mal mesurées ; les pondérations seraient arbitraires ; il mêlerait exact et estimé ; on a moins de 30 journées propres. Ne pas construire non plus de taux de retour ou de cohortes par intersection HLL (trop de bruit), de graphe social, de tendance ou de prévision avant mars 2027, ni rien qui demande plus d'un jour de présences.

**(f) Les trois décisions les plus urgentes**
1. **A1 et A2 en un seul lot de `schema.sql`** : résumé quotidien des événements `sub`, `gift`, `bits`, `first`, et dernier relevé de followers par chaîne et par jour. Chaque jour d'attente perd un jour d'historique (événements : 3 j glissants ; followers : 60 j glissants). Aucune identité, quelques colonnes. **Recommandation : oui, maintenant** (N3, rejeu sur « oui »), après avoir mesuré la place avec R14.
2. **A11 : une séance de lecture seule (N2) pour R1 à R15**, en commençant par R8 (premiers followers), R15 (mots des 24 au 30/11), R10 (fenêtre de A4 a) et R11 (couverture avant le 22/01). **Recommandation : oui.** Sans elle, toutes les dates ci-dessus restent déduites.
3. **A10 : écrire les `kind_*` des 24 au 30/11 avant le 25/12** (décision déjà ouverte, `SUIVI.md:52`). Il suffit d'un appel ponctuel du calcul de participation pour ces 7 jours : les `kind_*` ne lisent que `words` (`schema.sql:1073-1085`, D). C'est une écriture en base (N3). **Recommandation : oui**, en marquant le 24/11 comme gonflé (double écoute).

Pour A4 (retour d'un jour à l'autre), je recommande la voie (a), une fois R10 passée. J'écarte la voie (b) : elle **rouvrirait la décision D1** (`SUIVI.md:174`), ajouterait 80 à 90 Mo de présences (base à 333,8 Mo le 11/12, alerte à 400 Mo) et garderait les empreintes au-delà des deux jours actuels environ.

---

**Statut : S1, inventaire** (11/12/2026) ; **S2, règles de confiance : §10** (11/12/2026) ; **S3, définitions : §11** (11/12/2026, référence `scripts/metriques-reference.sql`, test `scripts/test-definitions.mjs`) ; **S4, robustesse : §12** (protocole du 11/12/2026, requêtes `scripts/essais-robustesse.sql`, script `scripts/analyse-robustesse.mjs` ; essais réels en lecture seule le 11/12, §12.7 ; **relecture contradictoire et verdicts définitifs le 12/12, §12.8**). Document unique de l'étude : S2 (indice de confiance), S3 (définitions), S4 (robustesse) et S5 (restitution) le compléteront. Plan validé par l'utilisateur : `IDEES.md`, « Étude statistique S1 à S5 » (lignes 298 à 312).

**But de S1** : dire, chiffre par chiffre et thème par thème, ce qu'Overlap peut mesurer avec ses propres données, avec quelle source, sur quelle fenêtre, avec quelle précision et quelles limites. S1 ne change aucune règle, aucun calcul, aucun libellé : c'est un relevé. Les choix qui reviennent à l'utilisateur sont rassemblés en §6.

**Méthode** : lecture du dépôt seulement (`CALCULS.md`, `PRODUCT.md`, `ROADMAP-COMPLET.txt`, `IDEES.md`, `SUIVI.md`, `schema.sql`, `collecteur.mjs`, `CHANGELOG.md`, quelques lignes de `app/src/legacy/legacy.js` lues par recherche). **Aucun accès à la base** : les questions qui demandent la base sont en §5, avec leur requête, non lancées.

**Repères de lecture**
- **C** = constaté dans le code ou la documentation (la preuve est citée, `fichier:ligne` ou section) ; **D** = déduit par lecture, non vérifié en base.
- **Exact** = compte d'empreintes ou de compteurs ; **estimé** = esquisse HyperLogLog (± 2,3 % à 1 écart type en général, un peu plus entre 4 000 et 6 000 : `CALCULS.md:34`) ou heuristique.
- « Brut » = tables purgées en quelques jours ; « rollup » = résumés quotidiens `daily_*` et tables d'historique (`lives`, `raid_bilan`, `raid_events`), jamais purgés (`SUIVI.md:301`, `schema.sql:533-558`).
- Dates : heure de Paris pour les journées (`d`), comme partout dans le projet.

---

## 1. Limites générales (à lire avant tout chiffre)

1. **Seuls ceux qui écrivent sont vus.** Le collecteur lit le chat IRC en anonyme (`collecteur.mjs:445`) : une personne n'existe pour Overlap que si elle a écrit au moins un message chez une chaîne suivie (`CALCULS.md:31`, « un message suffit »). Les spectateurs silencieux sont invisibles. « Viewers » désigne le nombre annoncé par Twitch (API Helix, un relevé toutes les 2 min, `collecteur.mjs:23`) ; « viewers actifs » désigne les personnes qui ont écrit. Les deux ne s'additionnent ni ne se divisent sans le dire (`CALCULS.md:46`). Tout thème « audience » de cette étude porte donc sur **la part écrivante de l'audience**, jamais sur l'audience entière. (C)
2. **Seulement les chaînes suivies.** 100 au plus, choisies par l'utilisateur (`collecteur.mjs:23`, `MAX_CHANS`). Un viewer qui part vers une chaîne non suivie, un raid envoyé vers une chaîne non suivie : invisibles (`CALCULS.md:33`, `:256`). La liste change dans le temps et seuls les ajouts sont datés (`channels.added`, `schema.sql:124-127`) : un retrait ne laisse pas de trace. (C)
3. **Pseudonymisation.** Pseudo remplacé par une empreinte SHA-256 salée, tronquée à 12 caractères (`collecteur.mjs:150`) ; le sel n'est jamais recréé (`CLAUDE.md`, invariants). Aucun texte de message stocké (`PRODUCT.md:51`, `:68`). Les esquisses HLL, la matrice de recoupements, les lives et les bilans de raid ne contiennent aucune empreinte (`schema.sql:205`, `:1595`). **Conséquence pour l'étude** : aucune métrique ne peut demander le texte, un pseudo en clair, ni un suivi individuel au-delà de la rétention des présences. (C)
4. **Rétention courte du brut** (défauts depuis le collecteur 1.6.15, décision D1, `SUIVI.md:298-299`) : détail minute 7 j, présences et passages 1 j (plus le jour en cours ; une journée est effacée à partir de 00:00 UTC le surlendemain, `CALCULS.md:40`), événements 3 j, relevés 3 j. Durées fixes dans `cleanup()` : mots 30 j, replays 30 j, clips 30 j, états de chaîne 60 j, périodes d'écoute 60 j (`schema.sql:548-552`). **Un agrégat jugé nécessaire ne commencera son historique qu'à sa création** (`IDEES.md:312`), sauf si sa source est encore en base à ce moment-là (mots : 30 j ; états de chaîne et écoute : 60 j). (C)
5. **Historique jeune.** Les rollups existent depuis le 23/11 (`CALCULS.md:38`) : au 11/12, environ 18 journées terminées. Les fenêtres « 30 jours » ne seront pleines que vers le 23/12, « 90 jours » vers le 21/02/2027 (D, simple calcul de dates ; `SUIVI.md:245`). Les fenêtres **sans chat partagé** (à partir du 12/12, point 7) seront pleines le 11/01/2027 (30 j) et le 12/03/2027 (90 j) (D). Plusieurs colonnes sont plus jeunes encore (§2).
6. **Trous et journées douteuses connus** (`SUIVI.md:66`, `:256-258` ; `CALCULS.md:42`) : trou de collecte le 02/12 de 15:09 à 17:53 ; participation du 01/12 sans doute partielle ; 23 et 24/11 probablement gonflés (deux écoutes en même temps : messages, mots, emotes, passages ; les viewers actifs distincts ne semblent pas touchés) ; 47 doublons de raids du 23 au 25/11 ; journées du 24 au 30/11 sans `live_*` ni `kind_*`. Un trou au milieu d'une plage n'est pas retranché des rollups (`SUIVI.md:256`). (C)
7. **Chat partagé de Twitch** (`CALCULS.md:44`, `:224-237`) : avant le collecteur 1.6.18 (en service le 11/12 à 16:53, `SUIVI.md:47`), un message recopié comptait chez chaque chaîne de la session. Viewers actifs, messages et communs de ces chaînes sont **surestimés** avant le 12/12. Chez hiro_llol, le 11/12, 155 des 252 viewers actifs comptés (62 %) et 297 des 524 messages venaient d'autres salons : le compte était environ 2,6 fois trop haut. C'est une mesure unique, pas un maximum ; les communs des paires touchées sont gonflés jusqu'à ~100 % (`CALCULS.md:226`). Depuis le tableau de bord 2.5.1, seules les paires-jours à plus de 50 % en commun sont **signalées** ; les viewers actifs, messages et Net Reach gonflés ne le sont pas. Les rollups déjà écrits ne sont pas corrigés. (C)
8. **Règle « un message suffit »** : le niveau des chiffres en dépend beaucoup (seuil à 2 messages : −38 à −40 % de viewers actifs, −50 à −53 % de communs), l'ordre des paires très peu (corrélation 0,99) (`CALCULS.md:56`). Comparer des paires est plus sûr que citer un effectif. (C, mesure du 29/11)
9. **Bots** : une liste fixe, plus les pseudos en « …bot » modérateurs ou VIP (`collecteur.mjs:151-154`) ; les autres bots comptent comme viewers actifs. Les commandes `!` sont comptées comme messages (`CALCULS.md:30`). (C)

---

## 2. Inventaire des données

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

## 3. Chiffres actuels du tableau de bord

Une ligne par chiffre du dictionnaire (`CALCULS.md` §3 et sections suivantes), plus les chiffres affichés non documentés (fin du tableau). « Fenêtre max » = la plus longue fenêtre que la source permet aujourd'hui. Abréviations : **brut P** = présences (~2 j), **brut M** = minutes (7 j), **brut S** = relevés (3 j), **brut E** = événements (3 j), **R** = rollups (depuis le 23/11, 366 j au plus lus).

### 3.1 Vue d'ensemble et Chat

| # | Chiffre | Source | Exact / estimé | Fenêtre max | Limite principale | Preuve |
|---|---|---|---|---|---|---|
| 1 | Viewers actifs uniques (période courte) | brut P | exact | ~2 j | silencieux invisibles ; chat partagé avant 12/12 | `CALCULS.md:69` |
| 2 | Messages | brut M | exact | 7 j | commandes comprises ; trous d'écoute | `CALCULS.md:70` |
| 3 | Viewers actifs uniques et messages sur 7 j, 30 j, Tout | `daily_hll` (`*`) + `daily_streamer_rollup` + brut M (jour) | actifs **estimés** ; messages exacts | depuis la 1re esquisse réseau | tout le réseau collecté, chaînes retirées comprises | `CALCULS.md:71` |
| 4 | Actifs dans 2 chats ou plus | brut P | exact | ~2 j | aucune série historique | `CALCULS.md:72` |
| 5 | Abonnements et subs offerts | brut E | exact | 3 j | **aucun rollup** : rien au-delà de 3 j | `CALCULS.md:73` ; `schema.sql:1108-1171` (seule la modération est résumée) |
| 6 | Les chaînes : viewers max | brut S | exact au relevé | 3 j | pic entre deux relevés manqué | `CALCULS.md:74` |
| 7 | Avec ou sans pub déclarée | `chan_meta`, brut M, brut S | exact | 3 j (relevés) | constat, pas cause ; 15 min par côté | `CALCULS.md:75` |
| 8 | Viewers ÷ followers | `chan_meta`, brut S | exact | 3 j | followers du dernier relevé | `CALCULS.md:76` |
| 9 | Part qui écrit (actifs du live ÷ viewers moyens) | brut P, brut S | exact | ~2 j | peut dépasser 100 % sur un long live | `CALCULS.md:77` |
| 10 | Écrivent chaque minute (brut) | brut M, brut S | exact | 3 j | lives seulement | `CALCULS.md:78` |
| 11 | Actifs de la période ÷ viewers moyens (brut) | brut P, brut S | exact | ~2 j | > 100 % possible | `CALCULS.md:79` |
| 12 | Participation 7 j, 30 j, Tout (écriture, réactions) | R `live_*`, `kind_*` | exact | depuis le 1er `live_*` (§5) | trou non retranché ; 24-30/11 vides | `CALCULS.md:80`, `:118-124` |
| 13 | Actifs de la période ÷ viewers moyens (R) | `daily_hll`, R | **estimé** | idem | actifs hors live compris (+1 %) | `CALCULS.md:81` |
| 14 | Bouton « Partager » (participation) | brut S | exact | 3 j | chaque chaîne pèse autant | `CALCULS.md:82` |
| 15 | Modération : compteurs (brut) | brut E | exact | 3 j | sanctions annoncées par Twitch | `CALCULS.md:83` |
| 16 | Sanctions et supprimés pour 1 000 messages (brut) | brut E, brut M | exact | 3 j | à partir de 200 messages | `CALCULS.md:84` |
| 17 | Modération 7 j, 30 j, Tout | R `mod_*` | exact | depuis ~02-04/12 | chat muet sans ligne : `/clear` non compté | `CALCULS.md:85`, `:126-131` |
| 18 | Heures, heures cumulées | brut S | exact (tranches de 2 min) | 3 j | début et fin à ± 2 min | `CALCULS.md:86` |
| 19 | Croissance des followers | `chan_meta` | exact | 60 j | 20 h d'écart minimum ; pas de rollup au-delà de 60 j | `CALCULS.md:87` ; `schema.sql:550` |
| 20 | Communautés investies | brut M, brut S | exact | 3 j | ≥ 10 min de live, ≥ 50 viewers | `CALCULS.md:88` |
| 21 | Subs pour 1 000 viewers moyens | brut E, brut S | exact | 3 j | croît avec la durée de la période | `CALCULS.md:89` |
| 22 | Rythme des chaînes | R (`channels_rhythm`) | exact | 120 j au plus lus | 14 journées agrégées, ≥ 30 actifs/j | `CALCULS.md:90` ; `schema.sql:1255-1266` |
| 23 | Réseau : viewers actifs par jour | `daily_hll` `*` | **estimé** | depuis la 1re esquisse réseau | jours non additionnables | `CALCULS.md:91` |
| 24 | Réseau : pic simultané par jour | `daily_network_rollup` | exact au relevé | depuis le 27/11 | places, pas personnes ; minimum si trou | `CALCULS.md:92`, `:133-139` |
| 25 | Activité : pic simultané | brut S | exact au relevé | 3 j | minimum s'il manque des relevés | `CALCULS.md:93` |
| 26 | Activité : chaînes passées en live | brut S | exact | 3 j | — | `CALCULS.md:94` |
| 27 | Activité : couverture et trous | brut S, M, P, `ecoute` | exact | 3 j | panne de l'API seule non détectée | `CALCULS.md:95` |
| 28 | Jour par jour : aujourd'hui | brut P, M, S | exact | jour en cours | journée incomplète | `CALCULS.md:96` |
| 29 | Jeux du moment | direct, brut P | exact | instant | chaînes suivies, pas l'audience du jeu | `CALCULS.md:97` |
| 30 | Streamers montants | brut S, M, E | exact | instant (30 min) | un raid fait monter d'un coup | `CALCULS.md:98` |
| 31 | « En ce moment » : direct refusé | `collector_status`, brut S | exact | instant | — | `CALCULS.md:99` |

### 3.2 Audiences

| # | Chiffre | Source | Exact / estimé | Fenêtre max | Limite principale | Preuve |
|---|---|---|---|---|---|---|
| 32 | Répartition 1 / 2 / 3 chaînes ou plus | brut P | exact | ~2 j | 38 % n'ont écrit qu'un message | `CALCULS.md:146`, `:162` |
| 33 | N'ont écrit qu'un seul message | brut P | exact | ~2 j | aucune série | `CALCULS.md:147` |
| 34 | Au moins 3 messages (et 1 chaîne) | brut P | exact | ~2 j | aucune série | `CALCULS.md:148` |
| 35 | Paires les plus proches (7) | brut P | exact | ~2 j | 7 paires seulement | `CALCULS.md:149` |
| 36 | Matrice | brut P | exact | ~2 j | 7 chaînes | `CALCULS.md:150` |
| 37 | Ont changé de stream, changent souvent | `switches` | exact | ~2 j | chaînes suivies seulement | `CALCULS.md:151` |
| 38 | Chaîne par chaîne (arrivées, départs, solde) | brut P, `switches` | exact | ~2 j | un viewer sur deux trajets compte deux fois | `CALCULS.md:152` |
| 39 | Carte des migrations : journées passées | `daily_switches_rollup` (`flows_by_day`) | exact | depuis le 23/11, 90 j par lecture | jours non additionnables | `CALCULS.md:153` ; `schema.sql:1532-1534` |
| 40 | Carte des migrations : aujourd'hui | brut P, `switches` | exact | jour en cours | délai médian à la minute près | `CALCULS.md:154` |
| 41 | Points sur un arc | dérivé de 39-40 | — | — | ce ne sont pas des personnes | `CALCULS.md:155` |
| 42 | Raids reçus, viewers apportés | `raid_events` | exact | depuis le 23/11 | reçus par des chaînes suivies seulement | `CALCULS.md:156` |
| 43 | Bandeau des raids | `raid_events` | exact | depuis le 23/11 | 15 derniers | `CALCULS.md:157` |
| 44 | Trajets les plus fréquents, dernier raid | `switches`, brut P, `raid_events` | exact | ~2 j | toujours sur le brut | `CALCULS.md:158` |
| 45 | Paires (En commun, brut) | brut P | exact | ~2 j | 25 chaînes, 10 communs | `CALCULS.md:159` |
| 46 | Paires en personnes-jours (7, 30, Tout) | `daily_overlap_matrix`, R | exact (personnes-jours) | depuis le 23/11 | pas des personnes ; chat partagé signalé avant 12/12 | `CALCULS.md:160`, `:101-108` |

### 3.3 Par chaîne, Par jeu, Chat, Carte, Rosters, Comparaison

| # | Chiffre | Source | Exact / estimé | Fenêtre max | Limite principale | Preuve |
|---|---|---|---|---|---|---|
| 47 | Viewers max, moyenne | brut S | exact au relevé | 3 j | — | `CALCULS.md:167` |
| 48 | msg/min sur les minutes avec message | brut M | exact | 7 j | plus haut que sur la durée du live | `CALCULS.md:168` |
| 49 | Viewers actifs fidèles (vus 2 jours ou plus) | brut P | exact | ~2 j | **presque vide** avec les 2 jours de présences gardés (veille entière et jour en cours) | `CALCULS.md:169` |
| 50 | Messages du top 10 % | brut P | exact | ~2 j | aucune série | `CALCULS.md:170` |
| 51 | Jeux streamés | brut S | exact | 3 j | — | `CALCULS.md:171` |
| 52 | Avant et après un changement de jeu | brut S, M | exact | 3 j | **aucun historique** ; trou d'écoute fait baisser | `CALCULS.md:172` |
| 53 | Son univers (uniques sur 30 j) | `daily_hll` | **estimé** | depuis la 1re esquisse | lot en échec : pas de classement | `CALCULS.md:173` |
| 54 | Historique « Où vont », « D'où viennent » | `daily_switches_rollup` | exact (passages) | depuis le 23/11 | passages, pas personnes | `CALCULS.md:174` ; `schema.sql:1189-1204` |
| 55 | Fidélité du chat | R (`channel_stickiness`) | exact | depuis le 23/11 (approx avant le 26/11) | somme de personnes-jours ; départ après raid compris | `CALCULS.md:175` ; `schema.sql:1227-1248` |
| 56 | Recommandations de raid | brut P, `switches` | exact, score relatif | ~2 j | relatif à la première | `CALCULS.md:176` |
| 57 | Rang d'implication | brut M, S | exact | 3 j | relatif aux chaînes classées | `CALCULS.md:177`, `:239-243` |
| 58 | Échanges de raids | `raid_events` | exact | 30 j lus (depuis le 23/11) | raids envoyés vers non suivies invisibles | `CALCULS.md:178`, `:245-256` |
| 59 | Bilan des viewers après les raids reçus | `raid_bilan` | exact, verdict statistique | depuis le 29/11 | constat ; ~1 témoin sur 10 dépasse le seuil | `CALCULS.md:179`, `:258-276` |
| 60 | Par jeu : viewers moyens | brut S | exact | 3 j | pas l'audience de la catégorie | `CALCULS.md:180` |
| 61 | Par jeu : catégories et chevauchement entre jeux | brut P (`g`) | exact | ~2 j | 8 jeux ; un viewer compte dans deux jeux | `CALCULS.md:181` |
| 62 | Types de messages, ambiance | brut M (`k`, `r h n q`) | règles | 7 j (`words.k` : 30 j) | **précision non mesurée** | `CALCULS.md:182` |
| 63 | Mots les plus utilisés | `words` | exact, amputé | 30 j | mots < 3 par jour retirés | `CALCULS.md:183` |
| 64 | Moments à clipper | brut M | exact | 7 j | — | `CALCULS.md:184` |
| 65 | Net Reach, cannibalisation (période affichée) | brut P | exact | ~2 j | chaînes suivies du roster | `CALCULS.md:185` |
| 66 | Net Reach, cannibalisation (7, 30, 90 j, PDF, CSV, mensuel) | `period_reach` | **estimé** | depuis la 1re esquisse | ± 2,3 % ; cannibalisation ± 3 points ; 30 chaînes au plus | `CALCULS.md:186` ; `schema.sql:1418-1439` |
| 67 | Comparaison : audience nette, comptés plusieurs fois | `period_reach` | **estimé** | idem | ± 3 points | `CALCULS.md:187` |
| 68 | Comparaison : communs par jour (médiane) | `daily_overlap_matrix`, R | exact (médiane journalière) | depuis le 23/11 | ≥ 7 journées | `CALCULS.md:188` |
| 69 | Chevauchement sur la durée (Rosters, mensuel) | idem | exact (médiane) | depuis le 23/11 | seuil 20, fragile sous 20 | `CALCULS.md:189`, `:198-222` |
| 70 | Viewers moyens (moyenne des jours) | R `avg_viewers` | exact au relevé | depuis le 23/11 | un jour court pèse autant | `CALCULS.md:190` |
| 71 | Carte : taille | direct | exact | instant | — | `CALCULS.md:191` |
| 72 | Carte : liens, groupes, passages | brut P | exact | ~2 j | profondeur = rétention | `CALCULS.md:192` |
| 73 | Ma Constellation : surbrillance | — | affichage | — | aucun chiffre | `CALCULS.md:193` |
| 74 | Ma Constellation : recommandations | `daily_overlap_matrix` | exact (personnes-jours) | depuis le 1er jour du détail en pratique | journées en chat partagé exclues | `CALCULS.md:194`, `:110-116` |
| 75 | Faits marquants « raid » | `raid_bilan` | exact, filtré | 7 journées | 1 000 bilans lus au plus | `CALCULS.md:195`, `:278-294` |
| 76 | Images « Partager cette vue » (Carte, Rosters, Comparateur) | reprises des chiffres 46, 65-69, 72 | idem | idem | seuil de 10 ; chat partagé > 80 % | `CALCULS.md:196`, `:296-325` |
| 77 | Live du jour : début, fin, durée | brut S, `ecoute` | exact à ~2 min | 3 j | coupure Twitch = deux lives | `CALCULS.md:333-336` |
| 78 | Live du jour : max, moyenne, minimum, jeux | brut S | exact au relevé | 3 j | minimum après 10 min | `CALCULS.md:337-341` |
| 79 | Lives précédents | `lives` | exact | depuis le 24/11 | calculés la nuit | `CALCULS.md:342` |
| 80 | Mensuel : heures avec messages | R `minutes_live` | exact | depuis le 23/11 | pas la durée du live | `CALCULS.md:352` |
| 81 | Mensuel : fidélité située (quartiles) | R | exact | depuis le 23/11 | ≥ 5 chaînes à 200 personnes-jours | `CALCULS.md:353` |
| 82 | Mensuel : viewers actifs uniques ≈ | `period_reach` | **estimé** | depuis la 1re esquisse | — si aucune esquisse | `CALCULS.md:354` |
| 83 | Mensuel : passages entre chaînes | `channel_history` | exact (minimum) | depuis le 23/11 | 8 destinations seulement | `CALCULS.md:355` |
| 84 | Mensuel : cannibalisation | `period_reach` | **estimé** | idem | ± 3 points | `CALCULS.md:356` |
| 85 | Chat partagé probable (signal) | `daily_overlap_matrix` | heuristique | 23/11 au 11/12 | ni détection ni correction | `CALCULS.md:224-237` |

### 3.4 Chiffres affichés sans entrée propre dans `CALCULS.md`

| # | Chiffre (fiche Par chaîne) | Source | Exact / estimé | Fenêtre max | Limite principale | Preuve |
|---|---|---|---|---|---|---|
| 86 | Premiers messages (« nouveaux venus dans le chat ») | brut E, type `first` | exact (tag Twitch) | 3 j | aucun rollup ; définition Twitch non vérifiée | `legacy.js:2316` ; `collecteur.mjs:371` |
| 87 | Bits | brut E | exact | 3 j | aucun rollup | `legacy.js:2318` |
| 88 | Followers et « % en moyenne devant le live » | `chan_meta`, brut S | exact | 60 j / 3 j | dernier relevé | `legacy.js:2310` |
| 89 | Interactions (part ad + co) | brut M `k` | règles | 7 j | classement non vérifié | `legacy.js:2313` |

**Total : 89 lignes** (85 du dictionnaire, 4 affichées sans entrée propre). Bilan (décompte de ce tableau, C) : 29 lignes lisent des rollups ou des historiques conservés (fenêtre jusqu'à 366 j, en pratique une vingtaine de jours au 11/12) ; 8 reposent en tout ou partie sur une estimation HyperLogLog (lignes 3, 13, 23, 53, 66, 67, 82, 84) ; la ligne 85 est une heuristique ; les autres lisent le brut (1 à 7 jours), l'instant ou le direct, et n'ont donc aucune série.

---

## 4. Six thèmes d'analyse

Pour chaque thème : métriques candidates (formule en une phrase), données requises, disponibles, manque précis, puis classement. Aucune métrique ne demande le texte des messages ni un pseudo en clair. **Ce sont des candidates pour S3, pas des décisions** : aucune n'entre dans l'application sans S3 à S5 et l'accord de l'utilisateur.

Légende « disponible » : **oui** (source en place avec historique), **partiel** (source présente mais courte, jeune ou incomplète), **non** (donnée non collectée ou non agrégée).

### 4.1 Participation (qui écrit, combien, comment)

| Métrique candidate | Formule | Données requises | Disponible | Manque précis |
|---|---|---|---|---|
| P1 · Taux d'écriture par minute de live | Σ `live_writers` ÷ Σ `live_min` ÷ viewers moyens | auteurs par minute, minutes de live, viewers | **oui** (`daily_streamer_rollup.live_*`) | historique depuis ~01-04/12 ; 24-30/11 null (C : `SUIVI.md:256`) |
| P2 · Messages par viewer actif et par jour | `total_messages` ÷ `unique_chatters` | messages, actifs distincts du jour | **oui** (`daily_streamer_rollup`) | 23-24/11 gonflés ; chat partagé avant 12/12 |
| P3 · Part de viewers actifs du live (actifs de la période ÷ viewers moyens) | `period_reach` par chaîne ÷ (Σ `live_vsum` ÷ Σ `live_snaps`) | actifs distincts sur la fenêtre, viewers moyens | **oui** (estimé) | ± 2,3 % ; inclut ceux qui écrivent hors live |
| P4 · Concentration de la parole | part des messages écrits par les 10 % les plus bavards, ou part des actifs à 1 message | messages par personne et par jour | **partiel** (`presence.n`, ~2 j) | **aucun agrégat** : la distribution n'est pas gardée ; elle commencerait à sa création (§6, A3) |
| P5 · Composition des messages | parts de réactions (re + va), d'adresses au streamer (ad), de conversation (co), de commentaires (cm) | compteurs par type | **partiel** : `words.k` 30 j par type ; rollup `kind_*` fusionne ad et co | séparer ad et co dans un agrégat (rattrapable sur 30 j de `words`, D) ; classement automatique non vérifié sur échantillon (`CALCULS.md:35`) |
| P6 · Nouveaux venus | événements `first` ÷ viewers actifs du jour | événements `first` par chaîne et par jour | **partiel** (brut E, 3 j) | **aucun agrégat** des événements (§6, A1) ; sens exact du tag `first-msg` à vérifier |

**Classement : POSSIBLE** au grain chaîne × jour (P1, P2, P3), avec les limites générales ; **partiel** pour les distributions (P4) et la composition fine (P5, P6). Justification : les rollups `live_*` et la base de `daily_streamer_rollup` portent déjà les sommes nécessaires, exactes et jamais purgées (`schema.sql:1033-1072`) ; seules les distributions par personne et les nouveaux venus n'ont pas d'agrégat.

### 4.2 Fidélité (qui revient, qui reste)

| Métrique candidate | Formule | Données requises | Disponible | Manque précis |
|---|---|---|---|---|
| F1 · Fidélité du chat (existante) | 100 × (1 − partants distincts ÷ personnes-jours actives) | actifs et partants par jour | **oui** (`leavers` depuis le 26/11) | mesure le non-départ vers une chaîne suivie, pas le retour : un viewer qui cesse d'écrire ou part vers une chaîne non suivie compte comme resté (`schema.sql:987-988`), ce qui **surévalue la fidélité** |
| F2 · Jours actifs moyens par viewer actif | Σ `unique_chatters` sur la fenêtre ÷ `period_reach` de la chaîne | actifs exacts par jour, uniques estimés sur la fenêtre | **oui** (exact ÷ estimé) | ± 2,3 % au dénominateur ; dépend du nombre de jours de live (à normaliser en S3) ; historique depuis la 1re esquisse |
| F3 · Taux de retour J → J+1 | personnes actives chez A le jour J et revues chez A le jour J+1 ÷ actifs de J | identités des jours J et J+1 en même temps | **non historisé** (relu : ce n'est pas « non ») | la fiche Par chaîne montre déjà chaque jour un retour veille → jour en cours, partiel et sans série (`legacy.js:2314`, F5) ; la voie A4 a garderait ce compte sans toucher à la rétention. Au calcul de nuit, J−1 est déjà purgé (`CALCULS.md:40` ; `schema.sql:539`, `:544`) ; une intersection d'esquisses HLL est trop bruitée (`CALCULS.md:202` : erreur médiane de 100 % sous 100 communs). Voir §6, A4 |
| F4 · Rétention sur 7 ou 30 jours, cohortes | part d'une cohorte (premiers vus une semaine) encore active N semaines après | identité suivie sur des semaines | **non** | demande de garder des empreintes des semaines entières, contraire à D1 et à la règle de 24 h de `CONFORMITE.md` (`IDEES.md:285`) ; aucune esquisse ne permet de suivre une cohorte |
| F5 · Viewers actifs fidèles (existant) | vus 2 jours ou plus | identités sur plusieurs jours | **partiel** (~2 j) | presque vide (`CALCULS.md:169`) |
| F6 · Recouvrement de semaine à semaine | `period_reach` (semaine 1 ∪ semaine 2) comparé aux deux semaines seules | esquisses par semaine | **partiel** (estimé) | différence d'estimations : bruit de l'ordre de ± 3 points (`CALCULS.md:186`) ; utilisable seulement sur de grosses chaînes (à vérifier en S4) |

**Classement : PARTIEL.** Un indicateur agrégé de régularité est calculable (F2, F1) ; le retour individuel d'un jour à l'autre et les cohortes sont **impossibles** avec la rétention de 1 jour et sans stocker d'identité plus longtemps. Justification : `schema.sql:539-545` (purge des présences), `CALCULS.md:202` (intersection HLL inutilisable).

### 4.3 Structure (de l'audience et du réseau)

| Métrique candidate | Formule | Données requises | Disponible | Manque précis |
|---|---|---|---|---|
| S1 · Part en commun par paire et par jour (existante) | `shared_viewers` ÷ min(actifs de A, actifs de B), médiane sur les jours | communs et actifs par paire et par jour | **oui** (`daily_overlap_matrix`, depuis le 23/11) | chat partagé avant 12/12 (signalé seulement) |
| S2 · Densité et communautés du réseau | graphe pondéré des paires (poids = part en commun ou ressemblance) : densité au-dessus d'un seuil, modularité, groupes stables d'une semaine à l'autre | matrice quotidienne | **oui** | stabilité dépend des changements de la liste suivie (retraits non datés) |
| S3 · Centralité d'une chaîne | somme pondérée de ses liens, ou nombre de voisines au-dessus d'un seuil | matrice | **oui** | même limite ; chaînes non suivies absentes du graphe |
| S4 · Multi-appartenance | part des actifs du jour présents sur 1, 2, 3 chaînes ou plus | nombre de chaînes par personne et par jour | **partiel** (borne haute depuis le 23/11 ; répartition : brut P, ~2 j) | relu : la matrice donne une **borne haute exacte**. Σ `shared_viewers` du jour ≥ nombre de personnes sur 2 chaînes ou plus, car une personne sur k chaînes compte k(k−1)/2 fois (`schema.sql:994`) ; l'écart reste faible tant que les 3 chaînes ou plus sont rares (à vérifier par R9). La matrice ne donne ni la répartition 1 / 2 / 3+, ni le nombre exact ; la différence Σ actifs par chaîne − actifs du réseau (HLL) est trop bruitée (D : bruit ± 2,3 % du réseau, du même ordre que l'écart à mesurer) ; **agrégat à créer** (§6, A3) |
| S5 · Flux dirigés et asymétrie | viewers A → B ÷ viewers B → A par paire, sur la fenêtre | passages par paire et par jour | **oui** (`daily_switches_rollup`) | jours non additionnables en personnes ; part raid = borne haute |
| S6 · Structure sociale entre viewers | qui répond à qui | graphe de réponses entre personnes | **non** | non collecté, et le collecter lierait des empreintes entre elles : hors principe de vie privée (`PRODUCT.md:68`) |

**Classement : POSSIBLE** pour le réseau de chaînes (S1, S2, S3, S5), **partiel** pour la multi-appartenance (S4), **impossible** pour la structure sociale entre viewers (S6). Justification : `schema.sql:188-199` et `:156-168` gardent chaque jour les paires et les flux, exacts et jamais purgés. Écart avec `IDEES.md:206`, signalé en §2.

### 4.4 Croissance

| Métrique candidate | Formule | Données requises | Disponible | Manque précis |
|---|---|---|---|---|
| C1 · Évolution des viewers moyens et du pic | pente ou variation des `avg_viewers` et `peak_viewers` journaliers (ou par live, `lives`) | viewers par jour ou par live | **oui** (depuis le 23/11 ; `lives` depuis le 24/11) | historique de 18 jours : aucune saisonnalité ; dépend des jours de live |
| C2 · Évolution des viewers actifs | variation hebdomadaire de `unique_chatters` (exact par jour) ou de `period_reach` sur 7 j (estimé) | actifs par jour, esquisses | **oui** | chat partagé avant 12/12 ; 23-24/11 |
| C3 · Croissance des followers | followers fin ÷ début − 1, par semaine | followers datés | **partiel** (`chan_meta`, 60 j) | **pas d'agrégat quotidien** : au-delà de 60 j, l'historique disparaît (§6, A2). C'est aujourd'hui la série la plus longue (jusqu'à 60 j, contre 18 pour les rollups), mais elle glisse |
| C4 · Taux de nouveaux venus | événements `first` ÷ actifs, par semaine | `first` par jour | **non** au-delà de 3 j | aucun agrégat des événements (§6, A1) |
| C5 · Volume de diffusion | heures de live par semaine (somme des durées de `lives`) | lives | **oui** | une coupure Twitch fait deux lives (`CALCULS.md:333`) |
| C6 · Rythme (existant) | 7 dernières journées contre les 7 à 21 d'avant, alerte à 15 % et 2 erreurs types | actifs par jour | **oui** | 14 journées minimum |

**Classement : PARTIEL.** Les séries de viewers, de viewers actifs et de lives existent mais sont jeunes ; les followers et les nouveaux venus n'ont pas d'agrégat ; la croissance du réseau se confond avec les changements de la liste suivie (retraits non datés, `schema.sql:124-127`). La tendance sur 90 jours n'est pas vérifiable avant février 2027 (`SUIVI.md:245`).

### 4.5 Interactions (entre chaînes, avec la chaîne)

| Métrique candidate | Formule | Données requises | Disponible | Manque précis |
|---|---|---|---|---|
| I1 · Raids reçus et réseau de raids | nombre, viewers annoncés, réciprocité par paire | raids datés | **oui** (`raid_events`, depuis le 23/11) | raids envoyés vers une chaîne non suivie invisibles ; `unique_raiders` inutilisable |
| I2 · Effet observé d'un raid | (pic à 10 min − avant), v30 ÷ avant, comparés au seuil des témoins | `raid_bilan` | **oui** (depuis le 29/11) | constat, pas cause ; témoins sur 3 j de relevés |
| I3 · Passages après raid | `raid_switch_count` ÷ viewers annoncés | flux du jour et raids | **partiel** | borne haute (même jour, sans heure) ; surestimée du 23 au 25/11 (`SUIVI.md:257`) |
| I4 · Soutien financier par 1 000 viewers | (subs + subs offerts + bits ÷ 100) par 1 000 viewers moyens, par jour | événements par jour | **non** au-delà de 3 j | aucun agrégat des événements (§6, A1) |
| I5 · Adresse au streamer contre conversation entre viewers | ad ÷ total et co ÷ total | types par jour | **partiel** (`words.k`, 30 j) | le rollup `kind_inter` additionne ad et co (`schema.sql:1039`) ; classement non vérifié |
| I6 · Intensité émotionnelle | messages « rire », « hype », « négatif », « question » pour 1 000 messages | ambiances par jour | **partiel** (`words.moods`, 30 j ; `minutes`, 7 j) | aucun agrégat au-delà de 30 j ; règles de mots non vérifiées |

**Classement : PARTIEL.** Les interactions entre chaînes (raids) sont bien couvertes et jamais purgées ; les interactions avec la chaîne (subs, bits, types de messages, ambiance) sont soit sans historique au-delà de 3 jours (événements), soit limitées à 30 jours (mots), soit fusionnées dans le rollup.

### 4.6 Résilience (tenir face à un choc : raid sortant, changement de jeu, concurrence, absence)

| Métrique candidate | Formule | Données requises | Disponible | Manque précis |
|---|---|---|---|---|
| R1 · Stabilité de l'audience | coefficient de variation des `avg_viewers` (ou des `unique_chatters`) sur les jours de live | séries par jour | **oui** | 18 jours d'historique ; sensible au nombre de jours de live (à fixer en S3) |
| R2 · Tenue après un raid reçu | v30 ÷ pic à 10 min (part gardée 30 min après) | `raid_bilan` | **oui** (bilans complets, depuis le 29/11) | rien au-delà de 30 min (`CALCULS.md:276`) |
| R3 · Effet d'un changement de jeu | viewers 20 min après ÷ 20 min avant, médiane | relevés autour du changement | **partiel** (brut S, 3 j) | `lives.games` garde l'ordre des jeux, pas leurs heures (`schema.sql:235`) : aucun historique ; agrégat à créer (§6, A6) |
| R4 · Exposition à la concurrence | minutes de live de A en même temps que ses voisines proches (matrice) et part des départs vers elles ces jours-là | lives datés, matrice, flux | **partiel** | `lives` donne les créneaux (idée « Créneaux », `IDEES.md:30`) ; les flux du rollup sont au jour, sans heure : on ne relie pas un départ à un créneau |
| R5 · Retour après une absence | viewers actifs du premier jour de live après N jours sans live ÷ moyenne d'avant | lives, actifs par jour | **partiel** | historique trop court pour des absences longues |
| R6 · Fin de live : où vont les actifs | passages vers les autres chaînes dans l'heure après la fin du live | passages datés à l'heure | **non** | `switches` est par jour (`schema.sql:112-119`) ; l'heure n'est gardée qu'en mémoire (`collecteur.mjs:338-353`) |

**Classement de S1 : PARTIEL** (proche de l'impossible pour les chocs fins). La stabilité et la tenue après un raid reçu sont calculables ; l'effet d'un changement de jeu, d'une fin de live ou d'un créneau concurrent demande des agrégats horaires qui n'existent pas. Aucune lecture causale n'est permise (`CALCULS.md:276`).

**Classement après relecture : IMPOSSIBLE en l'état** (voir §4.9). Les chocs qui définissent le thème (R3, R4, R6) n'ont aucune donnée historisée. R1 mesure la stabilité, pas la réponse à un choc : elle relève de la croissance. R2 ne porte que sur un choc positif, sur 30 min, et son pic comprend les viewers du raid eux-mêmes (`CALCULS.md:266`). R5 deviendra mesurable à terme sans agrégat nouveau (`lives` et rollups jamais purgés), mais 18 journées ne donnent presque aucune absence longue.

### 4.7 Synthèse des six thèmes

| Thème | Classement (après relecture, §4.9) | Ce qui le limite le plus |
|---|---|---|
| Participation | **Possible** (chaîne × jour), confirmé | distributions par personne et nouveaux venus non agrégés ; chat partagé avant le 12/12 non signalé au niveau de la chaîne |
| Fidélité | **Partiel**, confirmé | seul F2 mesure une fidélité aujourd'hui ; F1 la surévalue ; retour J → J+1 non historisé (A4) ; cohortes impossibles |
| Structure | **Possible** (réseau de chaînes), confirmé ; impossible (social entre viewers) | matrice gonflée par le chat partagé avant le 12/12 ; retraits de chaînes non datés ; multi-appartenance en borne haute seulement |
| Croissance | **Partiel**, confirmé | historique de 18 j ; followers et nouveaux venus non agrégés |
| Interactions | **Partiel**, confirmé | événements (subs, bits) gardés 3 j sans agrégat ; ad et co fusionnés |
| Résilience | **Impossible en l'état** (S1 disait « partiel ») | aucun choc négatif historisé (jeux, passages horaires, fins de live) ; R2 et R5 sont des appoints |

### 4.8 Analyses de `ROADMAP-COMPLET.txt` §4 et §5 (jamais évaluées)

| Analyse | Faisabilité d'après S1 | Raison |
|---|---|---|
| Viewers moyens, pic, heures et jours de stream ; taux de disponibilité | possible | `daily_streamer_rollup`, `lives` |
| Taux de croissance des viewers (7, 30, 90 j) | partiel | historique depuis le 23/11 |
| Taux d'interaction = messages ÷ viewers moyens | possible | déjà proche de « messages pour 1 000 viewers » (`live_msgs`) |
| Participation aux « shouts » (mentions de la chaîne) | partiel | le type `ad` compte les mentions du nom de la chaîne, mêlées aux questions et réponses (`collecteur.mjs:209-215`) |
| Redemptions (points de chaîne) | impossible | non collecté (absent de `collecteur.mjs:380-390`) |
| Bits | partiel | 3 j, aucun agrégat |
| Top 10 par viewers, heures, croissance | possible (croissance : partiel) | rollups |
| Migrations « de sécurité », « de découverte », « de niche » | impossible tel quel | demande une intention ; seuls des flux par taille ou par jeu sont observables |
| Taux de rotation = nouveaux viewers ÷ viewers moyens | non agrégé | événements `first` 3 j |
| Index de préférence A → B ÷ B → A | possible | `daily_switches_rollup` |
| Score de migration (viewers sur 2 chaînes ou plus) | partiel | multi-appartenance non agrégée |
| Cycles diurnes | partiel | horaires de live dans `lives` ; chat par heure sur 7 j seulement |
| Tendances saisonnières, prévisions | impossible aujourd'hui | historique trop court |
| Détection de tendances, « breaking news » | partiel | pics de chat sur 7 j ; verdict de l'utilisateur du 10/12 : un début de live n'est pas un fait (`IDEES.md:262`) |
| Chaîne d'acquisition des spectateurs | impossible | parcours individuel sur plusieurs jours |

### 4.9 Relecture contradictoire du classement

Pour chaque thème : l'objection la plus forte trouvée à la relecture, puis le verdict.

| Thème | Objection la plus forte | Verdict |
|---|---|---|
| Participation | Le chat partagé gonfle `live_writers` et `live_msgs` (copies comptées dans `minutes` avant la 1.6.18), et seules les **paires**-jours sont signalées, jamais une chaîne-jour (`CALCULS.md:237`) ; P1 n'existe que depuis le 01/12 au mieux (R3) ; les 23 et 24/11 gonflent P2. En face : participer, c'est écrire, donc le biais « seuls ceux qui écrivent » ne touche pas ce thème. | **Possible, confirmé**, au grain chaîne × jour. Séries propres à partir du 12/12 pour les chaînes concernées par le chat partagé. |
| Fidélité | Vers l'impossible : F1 n'est pas une fidélité (il la surévalue) ; F2 mêle fréquence et nombre de jours de live ; F6 a un bruit de ± 3 points ; « un message suffit » fait baisser F2 (passages d'un seul message). Vers le possible : le retour J−1 → J est déjà visible au jour le jour (`legacy.js:2314`) et A4 a l'historiserait sans changer D1. | **Partiel, confirmé.** Seul F2 est utilisable aujourd'hui, à normaliser en S3. F3 dépend de A4 et de R10. |
| Structure | La matrice est la table la plus touchée par le chat partagé (communs gonflés jusqu'à ~100 %) ; une session sous 50 % n'est pas signalée (`CALCULS.md:237`) ; le graphe est celui des chaînes **choisies**, pas de Twitch, et les retraits ne sont pas datés. En face : S1 et S5 sont déjà en service, exacts et jamais purgés. | **Possible, confirmé** pour le réseau de chaînes, avec des bases de comparaison à partir du 12/12. Multi-appartenance relevée en borne haute (§4.3). |
| Croissance | Vers le possible : C1 et C5 lisent le nombre de Twitch et les lives, sans biais d'écriture ; les followers sont la série la plus longue (60 j). Vers l'impossible : 18 journées, aucune saisonnalité, une liste suivie qui change. | **Partiel, confirmé** : description possible, tendance non. |
| Interactions | Vers le possible : les raids (I1, I2) sont bien couverts et jamais purgés. Vers l'impossible : subs, bits et nouveaux venus n'ont que 3 j ; « Elle a raidé » est un minimum ; I3 est une borne haute. | **Partiel, confirmé.** A1 le ferait passer à « possible » pour le soutien financier, à partir de sa création. |
| Résilience | Aucun choc négatif n'est historisé : jeux sans heure (`schema.sql:235`), passages sans heure (`schema.sql:112-119`), aucun lien entre un départ et un créneau. R1 est une stabilité, R2 un choc positif sur 30 min dont le pic comprend le raid, R5 n'a presque aucun cas en 18 jours. `IDEES.md:206` concluait déjà « non mesurable ». | **Changé : impossible en l'état.** Pour le rendre partiel, il faudrait A6 (jeu × jour) et un compte horaire des passages par paire, sans empreinte. Ce compte demande un changement du collecteur ; ce n'est pas un arbitrage de S1. |

---

## 5. Questions pour la base en direct (requêtes non lancées)

Toutes en **lecture seule**, à lancer seulement avec l'accord de l'utilisateur (niveau N2) dans le SQL Editor ou par le connecteur. Aucune n'a été lancée pour ce document. Les horodatages `t`, `ts`, `s`, `e` sont en millisecondes.

**R1 · Plage réelle de chaque rollup** (première et dernière journée, nombre de journées)
```sql
select 'streamer' as t, min(d), max(d), count(distinct d) from daily_streamer_rollup
union all select 'matrix', min(d), max(d), count(distinct d) from daily_overlap_matrix
union all select 'switches', min(d), max(d), count(distinct d) from daily_switches_rollup
union all select 'hll_chaines', min(d), max(d), count(distinct d) from daily_hll where c <> '*'
union all select 'hll_reseau', min(d), max(d), count(distinct d) from daily_hll where c = '*'
union all select 'network', min(d), max(d), count(distinct d) from daily_network_rollup;
```

**R2 · Journées manquantes** entre la première et la veille
```sql
select g::date as jour
from generate_series((select min(d)::date from daily_streamer_rollup), (now() at time zone 'Europe/Paris')::date - 1, interval '1 day') g
where to_char(g, 'YYYY-MM-DD') not in (select distinct d from daily_streamer_rollup)
order by 1;
```

**R3 · Couverture des colonnes ajoutées après coup** (par jour : lignes, `leavers`, `live_*`, `kind_*`, `mod_*`)
```sql
select d, count(*) as chaines, count(leavers) as leavers, count(live_snaps) as live, count(kind_total) as kind,
       count(mod_ban) as mod_sanctions, count(mod_del) as mod_del
from daily_streamer_rollup group by d order by d;
```

**R4 · Indices des journées douteuses** (messages par viewer actif, pour 23-24/11, 01/12, 02/12)
```sql
select d, sum(total_messages) as msgs, sum(unique_chatters) as actifs_jours,
       round(sum(total_messages)::numeric / nullif(sum(unique_chatters), 0), 2) as msg_par_actif
from daily_streamer_rollup group by d order by d;
```

**R5 · Historique des lives et des raids**
```sql
select to_char(to_timestamp(min(s) / 1000.0) at time zone 'Europe/Paris', 'YYYY-MM-DD HH24:MI') as premier_live,
       count(*) as lives, avg(start_known::int) as debut_observe, avg(end_known::int) as fin_observee from lives;
select to_char(to_timestamp(min(ts) / 1000.0) at time zone 'Europe/Paris', 'YYYY-MM-DD') as premier_raid, count(*) from raid_events;
select etat, count(*), sum(lisible::int) as lisibles,
       to_char(to_timestamp(min(ts) / 1000.0) at time zone 'Europe/Paris', 'YYYY-MM-DD') as depuis
from raid_bilan group by etat;
```

**R6 · Profondeur réelle des tables brutes**
```sql
select 'presence', min(d), max(d) from presence
union all select 'switches', min(d), max(d) from switches
union all select 'words', min(d), max(d) from words
union all select 'minutes', to_char(to_timestamp(min(t) / 1000.0), 'YYYY-MM-DD HH24:MI'), to_char(to_timestamp(max(t) / 1000.0), 'YYYY-MM-DD HH24:MI') from minutes
union all select 'snaps', to_char(to_timestamp(min(t) / 1000.0), 'YYYY-MM-DD HH24:MI'), to_char(to_timestamp(max(t) / 1000.0), 'YYYY-MM-DD HH24:MI') from snaps
union all select 'events', to_char(to_timestamp(min(t) / 1000.0), 'YYYY-MM-DD HH24:MI'), to_char(to_timestamp(max(t) / 1000.0), 'YYYY-MM-DD HH24:MI') from events
union all select 'chan_meta', to_char(to_timestamp(min(t) / 1000.0), 'YYYY-MM-DD'), to_char(to_timestamp(max(t) / 1000.0), 'YYYY-MM-DD') from chan_meta
union all select 'ecoute', to_char(to_timestamp(min(s) / 1000.0), 'YYYY-MM-DD'), to_char(to_timestamp(max(e) / 1000.0), 'YYYY-MM-DD') from ecoute
union all select 'clips', to_char(to_timestamp(min(ts) / 1000.0), 'YYYY-MM-DD'), to_char(to_timestamp(max(ts) / 1000.0), 'YYYY-MM-DD') from clips;
```

**R7 · Volume des événements non agrégés** (pour dimensionner l'agrégat A1)
```sql
select type, count(*) as lignes, sum(n) as total,
       to_char(to_timestamp(min(t) / 1000.0), 'YYYY-MM-DD') as depuis
from events group by type order by 2 desc;
```

**R8 · Followers disponibles** (pour A2 : qui a des relevés, depuis quand)
```sql
select count(distinct c) as chaines, count(fol) as releves_fol,
       to_char(to_timestamp(min(t) filter (where fol is not null) / 1000.0), 'YYYY-MM-DD') as premier_fol
from chan_meta;
```

**R9 · Multi-appartenance d'un jour terminé** (taille de l'agrégat A3 ; jour = la veille, encore en base)
```sql
with x as (select u, count(distinct c) as k, sum(n) as m from presence
           where d = to_char((now() at time zone 'Europe/Paris')::date - 1, 'YYYY-MM-DD') group by u)
select least(k, 3) as chaines, count(*) as personnes, count(*) filter (where m = 1) as un_message
from x group by 1 order by 1;
```

**R10 · Coexistence de deux journées dans `presence`** (pour A4 ; à lancer **entre 23:00 et 23:59 UTC**, puis vers 03:30 UTC pour comparer) et fuseau de la session
```sql
show timezone;
select d, count(*) as lignes, to_char(now(), 'YYYY-MM-DD HH24:MI TZ') as maintenant from presence group by d order by d;
```

**R11 · Couverture d'écoute par jour** (préparation de S2 ; heures écoutées par chaîne et par jour, avant la purge de `ecoute` à 60 j)
```sql
select to_char(to_timestamp(s / 1000.0) at time zone 'Europe/Paris', 'YYYY-MM-DD') as jour,
       count(distinct c) as chaines, round(sum(e - s) / 3600000.0, 1) as heures_ecoutees
from ecoute group by 1 order by 1;
```

**R12 · État du traitement de nuit et réglages annoncés**
```sql
select day, matrix_status, hll_status, attempts, last_error from daily_processing_health order by day;
select version, retention, db_mb, to_char(to_timestamp(last_seen / 1000.0), 'YYYY-MM-DD HH24:MI') as vu from collector_status;
```

**R13 · Composition de la liste suivie et chaînes retirées encore dans les rollups**
```sql
select count(*) as suivies, to_char(to_timestamp(min(added) / 1000.0), 'YYYY-MM-DD') as plus_ancien_ajout from channels;
select r.c, min(r.d), max(r.d) from daily_streamer_rollup r where r.c not in (select c from channels) group by r.c order by 3;
```

**R14 · Place des tables** (coût des agrégats proposés)
```sql
select relname, pg_size_pretty(pg_total_relation_size(relid)) as taille
from pg_catalog.pg_statio_user_tables order by pg_total_relation_size(relid) desc;
```

**R15 · Types de messages des 24 au 30/11 encore récupérables** (décision `kind_*` en attente)
```sql
select d, count(*) as chaines, sum(n) as messages from words where d between '2026-11-24' and '2026-11-30' group by d order by d;
```

---

## 6. Arbitrages pour l'utilisateur

Chaque choix est le tien ; rien n'est engagé par S1. Un agrégat nouveau = modification de `schema.sql` (niveau N3, rejeu sur « oui »), éventuellement du collecteur (deux copies). Coûts en place : ordre de grandeur déduit, à mesurer avec R14.

| N° | Choix | Ce que ça ouvre | Ce que ça coûte | Échéance |
|---|---|---|---|---|
| A1 | **Résumer chaque nuit les événements par chaîne et par jour** (`sub`, `gift`, `bits`, `first`), comme la modération | historique des abonnements, des bits et des nouveaux venus (P6, C4, I4) ; chiffres 5, 21, 86, 87 sur 7, 30, 90 j | quelques colonnes de `daily_streamer_rollup` ; aucune identité | historique à partir de la création seulement (événements gardés 3 j) |
| A2 | **Garder un relevé quotidien des followers** (dernier relevé du jour) | croissance des followers au-delà de 60 j (C3, chiffre 19) | une colonne ou une petite table ; aucune identité | **la purge est glissante** (`schema.sql:550`) : si `chan_meta` a déjà 60 j (R8), chaque jour d'attente perd un jour de followers pour de bon ; un résumé créé maintenant rattrape les 60 derniers jours |
| A3 | **Répartitions quotidiennes par personne** : nombre de chaînes (1, 2, 3+) et nombre de messages (1, 2, 3+) par chaîne et pour le réseau | multi-appartenance (S4) et concentration (P4) en série ; chiffres 4, 32-34, 50 sur 7, 30 j | quelques compteurs par chaîne et par jour ; aucune identité | à partir de la création |
| A4 | **Taux de retour d'un jour à l'autre** (F3). Trois voies : (a) un calcul dans la fenêtre où J et J+1 coexistent dans `presence` (entre 23:00 et 24:00 UTC en hiver d'après la lecture de `cleanup()` : **déduit, non vérifié**, R10 ; fenêtre étroite, envois retenus 5 min) ; (b) garder les présences 2 jours, ce qui **rouvre la décision D1** (`SUIVI.md:174`, rappelée au §8, l. 298). La règle de 24 h de `CONFORMITE.md:34` est déjà dépassée aujourd'hui (environ 2 jours, jusqu'à environ 50 h, `IDEES.md:285`) : la voie (b) porterait la conservation des empreintes vers 3 jours ; (c) y renoncer | la seule mesure de fidélité individuelle possible sans cohorte | (a) une tâche de plus, placée en fin de soirée UTC, et un risque de journée incomplète ; ni la rétention ni D1 ne changent ; (b) ~1 jour de présences en plus : **80 à 90 Mo** (D : 127 Mo de table et d'index pour 409 009 lignes, soit ≈ 310 o par ligne, × 264 687 lignes pour la journée du 10/12, `SUIVI.md:23`), plus `switches`. Avec 333,8 Mo le 11/12, la base passerait au-dessus de l'alerte de 400 Mo | à partir de la création |
| A5 | **Séparer « vers le streamer » (ad) et « entre viewers » (co)** dans le rollup des types | I5, P5 | deux colonnes | rattrapable sur les 30 j de `words` encore en base (D) |
| A6 | **Agrégat par chaîne × jour × jeu** (minutes de live, viewers moyens, viewers actifs) | changements de jeu et « Par jeu » en historique (R3, chiffres 52, 60, 61) | une table du volume de `daily_streamer_rollup` × nombre de jeux | à partir de la création (relevés 3 j) |
| A7 | **Dater les retraits de chaînes** (journal des ajouts et retraits) | comparer la croissance du réseau à liste constante (C1-C2, S2) | une petite table | à partir de la création |
| A8 | **Définition de « structure »** : réseau de chaînes (mesurable) ou structure sociale entre viewers (non mesurable sans lier des empreintes) | lever l'écart avec `IDEES.md:206` | aucun | avant S3 |
| A9 | **Journées exclues de l'étude** : 23-24/11, 01/12, 02/12 (trou), paires-jours « chat partagé probable » avant le 12/12 ; les garder marquées ou les écarter des bases de comparaison de S3 et S4 | des références propres | aucun (règle d'étude, pas d'application) | avant S3 |
| A10 | **`kind_*` des 24 au 30/11** (décision déjà ouverte, `SUIVI.md:52`) | séries de types complètes depuis le 24/11 (24/11 gonflé : double écoute) | un calcul ponctuel : les `kind_*` ne lisent que `words` (`schema.sql:1073-1085`), et le calcul de nuit les recalcule même sans présences (`schema.sql:950-953`) ; écriture en base (N3) | **avant la purge des mots de ces jours, du 25 au 31/12** (30 j, `schema.sql:540`, `:548` ; D) |
| A11 | **Accès en lecture seule (N2)** pour lancer les requêtes R1 à R15 | dates exactes, volumes, complétude ; base de S2 | une séance | R11 avant ~22/01 (purge de `ecoute`, `IDEES.md:288`) |

**Ce que S1 ne propose pas** : aucun changement de la règle « un message suffit », d'un seuil, d'une formule ou d'un libellé ; aucune métrique fondée sur le texte des messages, un pseudo en clair ou un suivi individuel au-delà de la rétention ; aucun indice composite (écarté en l'état, `IDEES.md:206`).

---

## 7. Statut des vérifications

- **Documentation et code** : lus pour ce document (sources en tête). `legacy.js` seulement par recherche (lignes 171, 2300-2324).
- **Base** : **non consultée**. Les dates d'historique viennent de la documentation datée (`CALCULS.md`, `SUIVI.md`, `IDEES.md`, commentaires de `schema.sql`) ; les dates exactes et les volumes attendent R1 à R15.
- **Points incertains** : date de la première esquisse HLL (par chaîne et réseau) ; premier jour avec `live_*` ; date des premiers relevés de `chan_meta` et d'`ecoute` (donc l'échéance de A2 et de S2) ; fuseau de `now()` dans la base, dont dépend la fenêtre de A4 ; sens exact du tag Twitch `first-msg` (premier message de la personne dans ce chat, à confirmer) ; ampleur réelle du gonflement des 23 et 24/11.
- **Relecture contradictoire (11/12, Opus)** : 52 preuves revues dans `schema.sql`, `collecteur.mjs`, `CALCULS.md`, `SUIVI.md`, `IDEES.md`, `CONFORMITE.md`, `PRODUCT.md`, `CHANGELOG.md` et `legacy.js` (l. 2308-2320). Priorité aux thèmes fidélité, croissance et résilience, et aux arbitrages A2, A4, A10 et A11. Ni la base ni la copie `collecteur/collecteur.mjs` n'ont été lues par la relecture ; le constat `unique_raiders` = 1 dans cette copie vient de l'orchestrateur. Non vérifiable dans le dépôt : date de début de la collecte (donc de `chan_meta` et d'`ecoute`), fuseau réel de `now()`, heure réelle à laquelle tourne `cleanup()` (c'est le collecteur qui la lance).

---

## 8. Corrections de la relecture

Une ligne par correction faite dans le texte ci-dessus. « Avant » cite S1 ; « après » résume le nouveau texte.

| # | Endroit | Avant | Après | Preuve |
|---|---|---|---|---|
| 1 | §1, point 7 | « jusqu'à 62 % de personnes en trop » | 155 actifs sur 252 (62 %) venaient d'autres salons : compte ≈ 2,6 fois trop haut ; une mesure, pas un maximum | `CALCULS.md:44` |
| 2 | §2.1, `words` | « depuis le 18/11 (`SUIVI.md:23`) ; le 18/11 purgé vers le 18/12 » | 30 j glissants, jour J purgé à J+31 ; d ≥ 11/11 au 11/12 si la collecte est plus ancienne (R6). `SUIVI.md:23` ne parle pas de `words` ; le 18/11 est la date de départ de `pg_stat_statements` (`SUIVI.md:46`) | `schema.sql:540`, `:548` |
| 3 | §2.1, `chan_meta` | « purge des plus anciens relevés à 60 j » | purge **glissante** : un jour de followers perdu chaque jour dès 60 j de collecte | `schema.sql:550` |
| 4 | §2.2, `raid_events` | « 471 raids reçus au 29/11 » | mesure non datée | `CALCULS.md:256` (aucune date) |
| 5 | §3.3, n° 49 | « presque vide avec 1 j de présences » | avec les 2 jours gardés (veille et jour en cours) | `CALCULS.md:169` |
| 6 | §4.2, F1 | « mesure le non-départ » | ajouté : celui qui cesse d'écrire ou part vers une chaîne non suivie compte comme resté, ce qui surévalue la fidélité | `schema.sql:987-988` |
| 7 | §4.2, F3 | disponible : **non** | **non historisé** : retour veille → jour en cours déjà affiché sans série ; A4 a le garderait sans changer la rétention | `legacy.js:2314` ; `schema.sql:539`, `:544` |
| 8 | §4.3, S4 | « ne se déduit pas de la matrice » | borne haute exacte depuis le 23/11 : Σ communs du jour ≥ personnes sur 2 chaînes ou plus (sous-évaluation corrigée) | `schema.sql:994` |
| 9 | §4.4, C3 | (rien) | précisé : série la plus longue aujourd'hui (60 j), mais glissante | `schema.sql:550` |
| 10 | §4.6 et §4.7, résilience | **partiel** | **impossible en l'état** : aucun choc négatif historisé ; R1 = stabilité, R2 = choc positif dont le pic comprend le raid | `schema.sql:112-119`, `:235` ; `CALCULS.md:266` ; `IDEES.md:206` |
| 11 | §6, A2, échéance | « avant la purge des premiers relevés (60 j après le premier) » | purge glissante : chaque jour d'attente perd un jour si `chan_meta` a déjà 60 j ; un résumé créé maintenant rattrape 60 j | `schema.sql:550` |
| 12 | §6, A4 b, coût | « ≈ 60 Mo » | **80 à 90 Mo** de présences, plus `switches` ; la base passerait l'alerte de 400 Mo | `SUIVI.md:23` (127 Mo pour 409 009 lignes ; 264 687 lignes le 10/12) |
| 13 | §6, A4 b, conformité | « rouvre D1 (`SUIVI.md:298`) et la règle de 24 h » | D1 se trouve en `SUIVI.md:174` (§4). La règle de 24 h est **déjà dépassée** (environ 2 j) : la voie (b) l'aggraverait (vers 3 j) | `CONFORMITE.md:34` ; `IDEES.md:285` |
| 14 | §6, A10, coût | « un calcul ponctuel » | précisé : les `kind_*` ne lisent que `words`, le calcul de nuit les recalcule sans présences ; écriture N3 ; le 24/11 est gonflé | `schema.sql:950-953`, `:1073-1085` |

Ajouts sans correction : la synthèse en tête ; les fenêtres sans chat partagé (§1, point 5) ; la relecture du classement (§4.9).

---

## 9. Séance de lecture seule du 11/12/2026 (accord N2 de l'utilisateur, base `twitch-overlap`)

Quatre requêtes de la §5, lancées une par une à 18:08–18:20 UTC. Rien n'a été écrit. Ces mesures remplacent les dates « déduites » (D) correspondantes.

| Requête | Résultat | Effet sur l'étude |
|---|---|---|
| **R8** followers | 100 chaînes, 54 935 relevés de followers, **premier relevé le 18/11/2026**, dernier le 11/12 à 18:08 UTC | La purge glissante à 60 jours **n'a pas encore commencé** : elle commencera le **17/01/2027** (18/11 + 60 j). A2 : un résumé créé **avant le 17/01** garde tout l'historique depuis le 18/11 ; il n'y a donc pas de perte quotidienne en cours, contrairement à ce que laissait craindre la §6 (« chaque jour d'attente perd un jour »). |
| **R15** mots du 24 au 30/11 | `words` présente les 9 jours du 23/11 au 01/12 (78 à 87 chaînes par jour, aucun manquant) | A10 est **faisable** : les `kind_*` du 24 au 30/11 sont recalculables. Échéance inchangée : avant le 25/12 (un jour J est purgé à J+31). |
| **R10** (lecture de 18:14 UTC) | Fuseau de la session : **UTC**. `presence` contient **deux jours** à cet instant : le 10/12 (264 687 lignes) et le 11/12 (213 786) | La fenêtre où J−1 et J coexistent est large l'après-midi. **Lecture décisive encore à faire entre 23:00 et 23:59 UTC** (voir A4 a). |
| **R11** couverture d'écoute | Voir ci-dessous ; **la requête R11 de la §5 est fausse** : elle attribue toute une période continue au jour où elle commence (77 h par chaîne le 26/11). | Requête corrigée ci-dessous. |

**R11 corrigée** (périodes découpées par jour de Paris ; 100 % = 100 chaînes × 24 h) :

```sql
with j as (select generate_series(date '2026-11-18', (now() at time zone 'Europe/Paris')::date, interval '1 day')::date as jour),
p as (select c, to_timestamp(s / 1000.0) as s, to_timestamp(e / 1000.0) as e from ecoute),
x as (select j.jour, p.c,
        greatest(extract(epoch from least(p.e, ((j.jour + 1)::timestamp at time zone 'Europe/Paris')) - greatest(p.s, (j.jour::timestamp at time zone 'Europe/Paris'))), 0) as sec
      from j join p on p.s < ((j.jour + 1)::timestamp at time zone 'Europe/Paris') and p.e > (j.jour::timestamp at time zone 'Europe/Paris'))
select jour, count(distinct c) as chaines, round(sum(sec) / 3600.0, 1) as heures_ecoutees,
       round(100 * sum(sec) / 3600.0 / (24.0 * 100), 1) as pct_couverture_sur_100_chaines
from x group by jour order by jour;
```

Couverture par jour (jours de Paris) :
- **Du 21/11 au 08/12 : au moins 96 %, avec les exceptions suivantes.** 18/11 : 0,4 % (démarrage), 19/11 : 28,5 %, 20/11 : 75,3 % (montée de 30 à 86 puis 100 chaînes), 23/11 : 83,7 %, **24/11 : 61,6 %**, **26/11 : 51,8 %**, 02/12 : 88,1 % (trou connu de 15:09 à 17:53, soit environ 11 %).
- **09/12 : 73,3 %** : un trou d'environ 6 h 25 **qui n'était pas listé** parmi les trous connus (probablement la mise en service de la 1.6.17 et les opérations de base du 09/12 ; cause non vérifiée).
- 10/12 : 100 % ; 11/12 : 79,9 % (journée en cours à 18:20 UTC, soit 19:20 à Paris : près de 80 % du jour écoulé, donc couverture complète sur le temps écoulé).
- **29/11 : 105,5 %** : plus de 100 % veut dire que des périodes d'une même chaîne se chevauchent (deux collecteurs ou un redémarrage avec reprise), comme la « double écoute » déjà connue du 24/11. À traiter dans S2 : borner la couverture à 100 % par chaîne.

Conséquences pour S2 et A9 :
1. Ajouter à la liste des journées à marquer : **24/11, 26/11 et 09/12** (couverture sous 75 %), en plus de 23/11, 01/12 et 02/12 (A9).
2. **Échéance d'`ecoute`** : la purge est `e < maintenant − 60 j` (`schema.sql:552`), donc une période disparaît 60 jours après sa **fin**. Premier relevé le 18/11 : les premières périodes terminées (le 18 et le 19/11, avant les redémarrages) disparaissent **à partir du 17/01/2027**, les suivantes au fil des jours. L'« avant ~22/01 » de la §6 et de `SUIVI.md` devient **« avant ~17/01 »**. R11 corrigée sert de base à S2.
3. Les périodes de `ecoute` couvrent des durées de plusieurs jours d'affilée : toute métrique de couverture doit découper par jour comme ci-dessus.


---

## 10. S2 · Indice de confiance (11/12/2026)

**Conclusion de la synthèse (e), appliquée : afficher la couverture, pas un score.** S2 définit quatre dimensions lisibles chacune à part, dit lesquelles valent pour quel chiffre, fixe trois niveaux d'affichage pour la couverture d'une journée, et liste les journées à marquer. Rien n'était lu par le tableau de bord avant S5 ; depuis la 2.17.0 (26/12, D26-1), la couverture y est affichée avec les seuils de 95 % et 80 % (`app/src/lib/couverture.ts`). Le résumé quotidien de la couverture (`daily_coverage`, `schema.sql`, tableau de bord 2.5.4) sauve la couverture avant la première purge d'`ecoute` (vers le 17/01/2027). S2 absorbe L12 (complétude des journées).

### 10.1 Les quatre dimensions

**Couverture d'écoute** (le collecteur lisait-il le chat ?).
- Par chaîne et par jour de Paris : `listened_s ÷ durée du jour`, où `listened_s` est l'**union** des périodes d'`ecoute` de la chaîne, découpées sur le jour (table `daily_coverage`). La durée du jour est celle du jour de Paris : 86 400 s, 82 800 s (23 h, dernier dimanche de mars) ou 90 000 s (25 h, dernier dimanche d'octobre), soit `(minuit suivant − minuit)`. Pour une chaîne ajoutée dans la journée (`channels.added`), le dénominateur commence à l'ajout, pas à minuit.
- Pour le réseau : `Σ listened_s ÷ Σ durées`, sur les chaînes suivies ce jour-là. Dénominateur : les chaînes de `channels` ajoutées avant la fin du jour, ou, s'il y en a davantage, les chaînes distinctes de `daily_coverage` et de `daily_streamer_rollup` ce jour-là. **Il ne faut pas prendre pour dénominateur les seules lignes de `daily_coverage`** : une chaîne jamais écoutée ce jour-là n'y a pas de ligne, et la couverture serait surestimée (19 et 20/11 : de 30 à 100 chaînes). Limite : un retrait de chaîne n'est pas daté (A7) ; une chaîne retirée depuis n'est plus dans `channels`, donc le réseau d'un jour ancien peut être un peu surestimé.
- Ce que la couverture ne voit pas : un trou de l'API Twitch seule (chat lu, relevés manquants), et la **double écoute** (l'union plafonne à 100 %, mais les messages écoutés deux fois ont pu être comptés deux fois : 23/11, 24/11, 29/11). `periods > 1` ne le prouve pas (un redémarrage donne aussi plusieurs périodes).

**Complétude du traitement de nuit** (les résumés de la journée existent-ils ?). Ce que chaque table prouve, et ne prouve pas (`schema.sql`, `run_daily_overlap_rollup`, `build_daily_hll`, `recover_daily_processing`) :

| Table | Ce qu'une ligne prouve | Ce qu'elle ne prouve pas |
|---|---|---|
| `daily_streamer_rollup` | la routine de nuit a tourné pour ce jour et cette chaîne avait au moins une présence | que la présence était complète (trou de collecte) ; l'absence de ligne est **ambiguë** : chat muet ou traitement manquant. Colonnes `live_*`, `kind_*`, `mod_*`, `ev_*` : `null` = inconnu, `0` = mesuré à zéro |
| `daily_overlap_matrix` | l'étape « paires » a tourné (supprimée puis réécrite dans la même transaction) | l'absence de ligne ne distingue pas « aucun viewer commun » de « non calculé » : elle ne prouve rien seule ; avec `daily_streamer_rollup` non vide, c'est le critère « complete » de `recover_daily_processing` |
| `daily_hll` | `build_daily_hll` a tourné après les présences ; la ligne `c = '*'` n'existe que si au moins une ligne de chaîne existe | l'exactitude des registres ; une esquisse n'est jamais recalculée si les présences sont purgées |
| `daily_processing_status` | état de la dernière reprise : `complete` (lignes présentes), `incomplete`, `error` (avec `last_error`), `pending` | **`source_missing` ne prouve rien** : la fonction l'écrit dès que `presence` est vide, même si les résultats existent. N'existe que pour les jours vus par la reprise (depuis le 02/12, fenêtre de 1 jour). **Non lisible par la clé publique** (aucune politique) : S5 ne pourra pas s'en servir sans nouveau droit ; elle doit déduire la complétude des trois rollups lisibles |

Règle proposée : une journée est **traitée** si `daily_streamer_rollup` a au moins une ligne, `daily_overlap_matrix` au moins une ligne et `daily_hll` la ligne `*`. Sinon elle est **non traitée** (chiffre non calculable, pas zéro). Aucune de ces tables ne prouve que l'**entrée** était complète : c'est le rôle de la couverture.

**Volume** (assez de viewers actifs pour que le chiffre ait un sens). Base = `unique_chatters` de la chaîne ce jour-là (`daily_streamer_rollup`) ; pour une paire, `min(shared + a_only, shared + b_only)`. Seuils déjà en usage, repris tels quels : sous **10**, pas de chiffre (`SHARED_CHAT_MIN_BASE`, « moins de 10 » des Rosters, `CALCULS.md:230`, `:318`) ; sous **20**, « fragile » (`CALCULS.md:322`). Autres seuils existants à reprendre sans en inventer : 200 messages (modération pour 1 000 messages), 30 témoins (`min_temoins`, bilan des raids), 50 viewers et 10 min de live (rang d'implication).

**Fraîcheur** (les chiffres sont-ils à jour ?). Deux repères à afficher, sans seuil nouveau : le **dernier jour disponible** (`max(d)` de `daily_streamer_rollup` ; attendu : hier, après le passage de 03:30 UTC) et l'**âge de `collector_status.last_seen`** (le collecteur répond-il ?). Le repère de 10 min des lives (`CALCULS.md:334-335`) existe déjà pour « en direct ». Pour une série de followers, `daily_followers.t` donne l'heure du relevé retenu.

### 10.2 Quelles dimensions pour quel chiffre

« oui » = la dimension s'applique et doit être affichée ; « — » = sans objet.

| Famille (§3) | Couverture | Complétude | Volume | Fraîcheur | Remarque |
|---|---|---|---|---|---|
| Participation (lignes 9-14, `live_*`, `kind_*`) | oui, de la chaîne | oui (`live_*`, `kind_*` `null` = inconnu ; 24-30/11 vides) | oui (chaîne ≥ 10 actifs) | oui | trou non retranché des rollups |
| Réseau et recoupements (matrice, paires, lignes 46, 68-69, 74) | oui, **des deux chaînes** de la paire (la plus faible compte) | oui (`daily_overlap_matrix`) | oui (paire ≥ 10, fragile < 20) | oui | chat partagé avant le 12/12 : marque à part (10.4) |
| Viewers uniques HyperLogLog (lignes 3, 13, 23, 53, 66, 67, 82) | oui | oui (`daily_hll`, ligne `*`) | oui | oui | estimé ± 2,3 % : ne jamais mêler à l'exact |
| Raids (lignes 42-44, 58-59, 75) | oui, de la chaîne **qui reçoit** | `raid_bilan.etat` dit déjà `complet`, `ecoute_incomplete`, etc. | 30 témoins (bilan) | oui | minimum : seuls les raids reçus par une chaîne suivie sont vus ; 47 doublons du 23 au 25/11 |
| Modération (lignes 15-17) | oui | oui (`mod_*` `null` = inconnu) | 200 messages pour un taux | oui | sanctions annoncées par Twitch |
| Followers (lignes 8, 19, 88) | — (relevés de l'API, pas du chat) | — | — | oui : `t` du relevé et âge de `last_seen` | une journée sans relevé n'a pas de ligne : inconnu |
| Événements (subs, bits, premiers messages, lignes 5, 21, 86-87) | oui | oui (`ev_*` `null` = inconnu) | oui | oui | chaîne sans présence : pas de ligne |
| Activité du jour, direct (lignes 25-31) | hors étude : la couverture et les trous sont déjà calculés à l'écran (`CALCULS.md:95`) | — | — | oui | — |

### 10.3 Niveaux d'affichage de la couverture d'une journée (proposition, **à valider par l'utilisateur**)

Seuils écrits **avant** l'essai du `scripts/test-couverture.mjs`, d'après la seule distribution observée le 11/12 (§9) : jours normaux **≥ 96 %** ; trous connus à 51,8 %, 61,6 %, 73,3 %, 75,3 %, 83,7 % et 88,1 % ; rien observé entre 88,1 % et 96 %.

| Niveau | Couverture de la journée | Affichage proposé |
|---|---|---|
| **Complète** | ≥ 95 % | aucune mention |
| **Partielle** | de 80 % inclus à 95 % exclu | mention « couverture 88 % » ; le chiffre reste affiché |
| **Lacunaire** | < 80 % | mention en évidence ; le chiffre est affiché avec cette mention, écarté des bases de comparaison (S3, S4) |

- 95 % : sous les 96 % du plus bas jour normal, au-dessus du plus haut jour à trou (88,1 %). Une marge de 1 point sous le plus bas jour normal laisse une chance de classer « partielle » une journée normale légèrement basse : c'est voulu, une mention de trop vaut mieux qu'un trou silencieux.
- 80 % : dans l'écart entre 75,3 % (20/11) et 83,7 % (23/11), à égale distance du trou de 6 h 25 (73,3 %) et du trou de 2 h 44 (88,1 %). Un trou de 4 h 48 vaut exactement 80 %.
- Seuils par chaîne et pour le réseau : les mêmes. Pour le réseau, afficher aussi le nombre de chaînes sous 80 % : une chaîne coupée une journée entière n'abaisse le réseau que de 1 point sur 100 chaînes.
- Sur une période (7, 30, 90 jours) : afficher le nombre de journées partielles et lacunaires et la couverture moyenne pondérée par la durée, jamais une moyenne qui cache les trous.
- Ces seuils ne disent rien de la qualité du chiffre pour un autre motif (chat partagé, double écoute, volume).

### 10.4 Journées à marquer (A9)

| Journée | Couverture mesurée (§9) | Cause | Autre limite |
|---|---|---|---|
| 18, 19 et 20/11 | 0,4 %, 28,5 %, 75,3 % | démarrage et montée de 30 à 100 chaînes | avant les premiers rollups (23/11) : hors étude |
| 23/11 | **59,7 %** (83,7 % en additionnant les périodes) | non documentée ici ; double écoute probable (`CALCULS.md:42`) | messages, mots, passages possiblement gonflés ; 47 doublons de raids du 23 au 25/11 |
| 24/11 | **49,0 %** (61,6 % en additionnant les périodes) | double écoute connue et trou | idem ; sans `live_*` ni `kind_*` (24-30/11) |
| 26/11 | 51,8 % | cause non vérifiée | sans `live_*` ni `kind_*` |
| 29/11 | 105,5 % avant union, 100 % après | périodes d'une même chaîne qui se chevauchent (double écoute) | messages possiblement comptés deux fois : à vérifier avant de s'en servir ; la couverture seule ne le montre pas |
| 01/12 | ≥ 96 % | participation sans doute partielle (`SUIVI.md`) | **la couverture ne le détecte pas** : marque manuelle |
| 02/12 | 88,1 % | trou de collecte de 15:09 à 17:53 | — |
| 09/12 | 73,3 % | trou d'environ 6 h 25, non listé jusque-là ; cause non vérifiée (probablement la mise en service de la 1.6.17 et les opérations de base) | — |
| Jusqu'au 11/12 inclus | indépendante | **chat partagé** : viewers actifs, messages et communs gonflés pour les chaînes concernées (collecteur 1.6.18 en service le 11/12 à 16:53) | marque à part, par paire-jour (`CALCULS.md:224-237`) |

Les journées à couverture complète mais à marque connue (01/12, chat partagé, 29/11) sont la raison pour laquelle la couverture ne suffit pas seule : la marque manuelle reste nécessaire.

### 10.5 Ce qu'il ne faut pas faire

- **Un score composite.** Trois dimensions sur six sont non ou mal mesurées, les pondérations seraient arbitraires, il mêlerait exact et estimé, et l'historique est de moins de 30 journées propres (synthèse (e)).
- **Lisser une journée lacunaire** : la remplacer par la moyenne des voisines, la mettre à l'échelle (« 88 % couvert, donc × 1,13 »), ou en retrancher le trou. On ne sait pas ce qui s'est dit pendant le trou.
- **Interpoler** une journée sans résumé, ou écrire 0 à la place d'un résumé manquant : « pas de ligne » ou `null` = inconnu.
- Dériver la complétude de `daily_processing_status.source_missing` ; prendre `periods > 1` pour une double écoute ; prendre pour dénominateur du réseau les seules chaînes qui ont une ligne de couverture.
- Écrire dans `daily_coverage` une journée en cours, ou une valeur plus petite que celle déjà résumée.

### 10.6 Essai sur les cas connus (seuils du 10.3, journées reconstituées sur 100 chaînes)

`scripts/test-couverture.mjs` (PGlite, 121 vérifications, toutes réussies) reconstruit des périodes d'écoute reproduisant les cas connus et classe la couverture du réseau avec les seuils du 10.3, écrits avant l'essai. **Les journées reconstituées reprennent les pourcentages mesurés au §9, pas les données réelles** : l'essai vérifie la mécanique (union, découpe, seuils), non la couverture réelle de ces jours.

| Journée reconstituée | Couverture | Niveau |
|---|---|---|
| 02/12, trou de 15:09 à 17:53 | 88,6 % (88,1 % mesuré : autres petits trous) | partielle |
| 09/12, trou de 6 h 25 | 73,3 % | lacunaire |
| 24/11 | 49,0 % (union, mesure du 11/12 en base) | lacunaire |
| 26/11 | 51,8 % | lacunaire |
| 23/11 | 59,7 % (union, mesure du 11/12 en base) | lacunaire |
| 20/11 | 75,3 % | lacunaire |
| journée à 99 % / 96 % / 100 % | 99 / 96 / 100 % | complète |
| limites : 95,0 % / 94,9 % / 80,0 % / 79,9 % | | complète / partielle / partielle / lacunaire |
| 29/11 (deux périodes qui se recouvrent) | 105,5 % en additionnant, **100 %** en union | complète |

Constats : aucun trou connu n'est classé « complète » ; une journée à 99 % l'est ; le 02/12 (88,6 %) est à 6 points sous le seuil de 95 % et à 8 points au-dessus de 80 %. Une chaîne jamais écoutée un jour donné (99 chaînes sur 100 écoutées) donne 99 % si l'on divise par les 100 chaînes suivies, et 100 % si l'on divise par les seules lignes de `daily_coverage` : confirme la règle du 10.1.

### 10.7 Validation sur les vraies périodes (11/12/2026, lecture seule, accord N2)

La logique d'union de `build_daily_coverage` a été rejouée en simple `select`, sans rien écrire, sur `ecoute` pour les 23 jours du 18/11 au 10/12. **Elle corrige deux valeurs du §9**, calculées alors en additionnant les périodes : en double écoute, la somme comptait deux fois le même temps. Union : **23/11 = 59,7 %** (et non 83,7 %), **24/11 = 49,0 %** (et non 61,6 %), **29/11 = 100,0 %** (et non 105,5 %). Les autres jours sont identiques au §9 (96,4 à 100 % les jours normaux ; 18/11 : 0,4 % ; 19/11 : 28,5 % ; 20/11 : 75,3 % ; 26/11 : 51,8 % ; 02/12 : 88,1 % ; 09/12 : 73,3 %). Avec les seuils du §10.3 (complète ≥ 95 %, partielle de 80 à 95 %, lacunaire < 80 %) : **15 jours complets, 1 partiel (02/12) et 7 lacunaires (18, 19, 20, 23, 24 et 26/11, et le 09/12)**, soit 23 jours. Aucun jour normal n'est mal classé. Le dénominateur « chaînes suivies » et le dénominateur « chaînes écoutées » donnent les mêmes valeurs sur ces 23 jours (sauf du 18 au 20/11, où 30 puis 86 chaînes seulement étaient écoutées).

---

## 11. S3 · Définitions (11/12/2026)

**But.** Fixer, pour chaque métrique retenue, une définition que deux personnes appliquent aux mêmes données avec le même résultat. La référence exécutable est `scripts/metriques-reference.sql` (une requête par métrique, lecture seule, sur les seuls rollups jamais purgés) ; `scripts/test-definitions.mjs` la lance sur un jeu d'essai calculé à la main (190 vérifications, toutes réussies, PGlite). **Aucune formule affichée n'est changée** : les écarts sont en §11.4, sans arbitrage. **Aucune requête sur la base réelle** : les définitions sont vérifiées sur le jeu d'essai, pas sur les chiffres de production (§11.7).

**Liste courte traitée** (synthèse (e)) : P1, P2, P3, F2, S1, S5, C1, C2, C5, I1, I2, plus S2 (densité) et S3 (centralité par le degré) du réseau. S2 « groupes » est reporté. Aucune métrique n'est retirée pour donnée absente (§11.5).

### 11.1 Règles communes à toutes les fiches

1. **Journée.** Jour de Paris (`d`, AAAA-MM-JJ), **terminé** : la fenêtre `[d0, d1]` est coupée à hier. Les sommes se font sur des journées entières, jamais sur la journée en cours. Chaque requête se paramètre par sa première ligne (`-- PARAMS`).
2. **Marquage des journées, par chaîne** (règle S2, §10). Une journée d'une chaîne a un seul statut, testé dans cet ordre :

| Statut | Condition | Pourquoi |
|---|---|---|
| `non_suivi` | la chaîne n'est pas encore dans `channels` (`added` après la journée) ; ajoutée en cours de journée, la journée compte, avec une couverture mesurée à partir de l'ajout | ne pas compter comme trou ce qui n'a jamais été écouté |
| `lac` (lacunaire) | couverture d'écoute `daily_coverage.listened_s ÷ durée suivie` **< 80 %** ; pas de ligne = 0 s | un trou n'est ni lissé ni corrigé (§10.5) : le chiffre serait un minimum inconnu |
| `man` | journée de la liste écrite à la main (`marques`, tête du fichier SQL) : 23/11 et 24/11 (double écoute), 29/11 (double écoute possible, **à confirmer**), 01/12 (participation partielle) ; couverture >= 80 % | la couverture ne voit pas ces causes (§10.4) |
| `ok` | tout le reste. **Partielle** si la couverture est de 80 % inclus à 95 % exclu : gardée, comptée et signalée | seuils du §10.3 |

   Une couverture exactement égale à 80 % est partielle (gardée) ; exactement 95 %, complète. Une journée absente de `daily_streamer_rollup` pour la chaîne (chat muet **ou** traitement manquant) n'est **jamais** comptée comme zéro : elle est « sans ligne » et sort des sommes.
3. **Chat partagé** (`cp`). Toute journée **avant** `cp_avant` (= 12/12/2026, `SHARED_CHAT_FIXED_FROM`) est « chat partagé possible » : viewers actifs, messages, communs et passages peuvent être gonflés pour les chaînes concernées, et **aucune règle ne le détecte par chaîne**. Pour une **paire**, la règle existante s'applique (`CALCULS.md`, « Chat partagé probable ») : part en commun strictement au-dessus de 0,5, base d'au moins 10, avant `cp_avant`. Paramètre `exclure_cp` : `false` (défaut) = gardé et compté dans `n_cp` ; `true` = écarté (pour une **base de comparaison**).
4. **Ce qui est écarté** (valeur de référence ; l'affichage d'une journée écartée avec sa mention relève de S5) :

| Statut | Métriques sur le chat (P1, P2, P3, F2, S1, S5, C2, S2, S3) | Métriques sur le nombre annoncé ou les relevés (C1, C5) | Raids (I1, I2) |
|---|---|---|---|
| `non_suivi`, `lac` | écartée | écartée | I1 : raid reçu écarté si la chaîne qui **reçoit** est `lac` ou `non_suivi` ce jour-là. I2 : aucune règle de journée, l'état `complet` du bilan contient déjà la couverture |
| `man` | écartée (cause non mesurée) | **gardée** : le nombre annoncé par Twitch ne dépend pas de ce qui est mal compté dans le chat | gardée |
| partielle | gardée, comptée | gardée, comptée | gardée |
| `cp` | gardée et comptée par défaut ; écartée dans une base de comparaison (C2 : `exclure_cp = true` par défaut) | sans objet (ne touche pas le nombre annoncé) | sans objet |

5. **Seuils réutilisés** (aucun inventé quand un seuil existe) : 10 viewers actifs (`SHARED_CHAT_MIN_BASE`, « moins de 10 », §10.1) ; 20 viewers actifs par chaîne pour qu'une journée de paire compte, et « fragile » sous 20 communs (`CALCULS.md`, chevauchement sur la durée) ; 7 journées minimum (idem) ; 10 minutes de live (participation sur les rollups) ; 80 % et 95 % de couverture (§10.3) ; 60 s pour un raid en double (faits marquants de la Carte). Les seuils **nouveaux** sont marqués « nouveau » dans les fiches et listés en §11.6.
6. **Exact ou estimé.** « Exact » = compteurs ou comptes de personnes-jours. « Estimé » = esquisse HyperLogLog, ± 2,3 % en général, un peu plus entre 4 000 et 6 000 (`CALCULS.md`). Jamais d'intersection d'esquisses (`CALCULS.md:202`) : seule la **réunion** (maximum par registre) est utilisée.
7. **Confidentialité.** Seuls les viewers qui écrivent sont vus ; aucune définition ne lit un pseudo, une empreinte ou un texte ; les sources sont des compteurs, des esquisses et des tables d'historique sans identité.
8. **Dépendance.** Toutes les métriques sur le chat lisent `daily_coverage` (créée par le lot S2). Sans ligne de couverture, chaque journée est lacunaire et le résultat est « pas de chiffre » : l'échec est silencieux mais jamais faux.

### 11.2 Fiches

Une fiche par métrique, rubriques fixes. Symboles : D = journées retenues de la fenêtre (règles 2 à 4), n = |D|.

#### P1 · Part qui écrit chaque minute de live

| Rubrique | Définition |
|---|---|
| Question | Pendant le live, quelle part des viewers annoncés écrit au cours d'une minute ? |
| Formule | `P1 = (Σ live_writers ÷ Σ live_min) ÷ (Σ live_vsum ÷ Σ live_snaps)`, sommes sur D1 = journées `ok` ayant `live_snaps` non null et, si `exclure_cp`, non `cp` |
| Unité | part de 0 à 1 (affichée en %) |
| Fenêtre | `[d0, d1]` journées terminées ; une journée suffit |
| Population | auteurs distincts par minute de live ÷ viewers annoncés, d'**une** chaîne suivie |
| Exclusions et marques | règle 4 (chat) ; une journée aux `live_*` null (24-30/11, avant le 04/12) est « inconnue », jamais zéro |
| Seuil de volume | Σ `live_min` >= 10 minutes (existant) |
| Cas limites | Σ `live_snaps` = 0 ou Σ `live_vsum` = 0 : pas de chiffre (chaîne sans live) ; chaîne ajoutée en cours de période : journées `non_suivi` ignorées ; une seule journée : valide |
| Source | `daily_streamer_rollup.live_snaps, live_vsum, live_min, live_writers` (créées le 04/12 ; premier jour réel à lire, R3) ; `daily_coverage` ; `channels.added` |
| Exact / estimé | exact (compteurs) ; viewers = relevés toutes les 2 min |
| On peut dire / pas | « en moyenne N % des viewers annoncés écrivent chaque minute ». Pas : pourquoi ; pas de comparaison entre chats en mode lent ou abonnés seuls (non corrigé) ; rien sur les silencieux |
| Lien | **reprend** « Participation : écrivent chaque minute » (7, 30, Tout) ; écart E1 |

#### P2 · Messages par viewer actif et par jour

| Rubrique | Définition |
|---|---|
| Question | Combien de messages écrit, en moyenne, un viewer actif de la chaîne un jour donné ? |
| Formule | `P2 = Σ total_messages ÷ Σ unique_chatters` sur D2 = journées `ok`, avec une ligne, `unique_chatters >= 10`, et non `cp` si `exclure_cp`. Rapport de sommes (une journée forte pèse plus), pas moyenne de rapports |
| Unité | messages par personne et par jour |
| Fenêtre | `[d0, d1]` ; pas de chiffre sous `jours_min` journées (défaut 7) |
| Population | viewers actifs d'une chaîne, comptés une fois par jour (personnes-jours) |
| Exclusions et marques | règle 4 (chat). Les 23 et 24/11 (12,5 et 9,8 messages par actif contre ~8) sont déjà écartées |
| Seuil de volume | 10 viewers actifs par journée ; 7 journées (existants) |
| Cas limites | journée sans ligne ou sous 10 actifs : écartée (pas de division par zéro) ; D2 vide : pas de chiffre ; chaîne ajoutée : jours non suivis ignorés |
| Source | `daily_streamer_rollup.total_messages, unique_chatters` (depuis le 23/11) |
| Exact / estimé | exact |
| On peut dire / pas | « les viewers actifs écrivent en moyenne N messages par jour ». Pas : le nombre de messages d'une personne distincte sur la période ; les commandes `!` sont comprises ; pas de cause |
| Lien | **nouvelle** (aucun chiffre existant) |

#### P3 · Viewers actifs de la période ÷ viewers moyens

| Rubrique | Définition |
|---|---|
| Question | Rapportés à l'audience moyenne du live, combien de personnes différentes ont écrit sur la période ? |
| Formule | `P3 = U ÷ (Σ live_vsum ÷ Σ live_snaps)`. D3 = journées `ok` ayant `live_snaps` non null **et** une esquisse `daily_hll` ; U = estimation HyperLogLog de la **réunion** (maximum par registre) des esquisses de D3 ; viewers moyens sur **les mêmes** journées |
| Unité | rapport (peut dépasser 100 %) |
| Fenêtre | `[d0, d1]` ; n est donné, pas de seuil de journées |
| Population | personnes qui ont écrit au moins une fois dans la fenêtre (même hors live : environ + 1 %) ÷ viewers annoncés |
| Exclusions et marques | règle 4 (chat), la journée écartée l'est du numérateur **et** du dénominateur |
| Seuil de volume | Σ `live_min` >= 10 minutes |
| Cas limites | pas d'esquisse : pas de chiffre ; Σ `live_vsum` = 0 : pas de chiffre ; esquisse peu remplie : comptage linéaire (`hll_card`) |
| Source | `daily_hll` (chaîne × jour, depuis ~25/11), `daily_streamer_rollup.live_*` |
| Exact / estimé | **estimé** (numérateur ± 2,3 %), dénominateur exact |
| On peut dire / pas | « sur la période, N fois plus de personnes distinctes ont écrit que de viewers en moyenne ». Pas une part qui écrit (le numérateur compte des personnes sur plusieurs jours) ; jamais mêlée à un chiffre exact sans le dire |
| Lien | **reprend** « Actifs de la période ÷ viewers moyens » (rollups) ; écart E2 |

#### F2 · Jours actifs moyens par viewer actif (brut et normalisé)

| Rubrique | Définition |
|---|---|
| Question | Une personne qui écrit chez cette chaîne revient-elle sur plusieurs de ses jours de live ? |
| Formule | D = journées `ok` de live (`avg_viewers > 0`) à `unique_chatters >= 10`, avec une esquisse. `F2 = Σ_D unique_chatters ÷ U(D)` (U = réunion des esquisses de D, estimée). **Normalisé** : `F2n = (F2 − 1) ÷ (n − 1)`, de 0 (personne ne revient) à 1 (tout le monde chaque jour) |
| Unité | jours par personne (F2, de 1 à n) ; part (F2n) |
| Fenêtre | `[d0, d1]` ; pas de chiffre sous `jours_min` journées (défaut 7) ; ne comparer deux fenêtres qu'avec F2n et un `n` voisin |
| Population | personnes actives sur les jours de live de la chaîne |
| Exclusions et marques | règle 4 (chat) ; l'estimation peut sortir F2 de [1, n] de quelques pour cent : **non borné** |
| Seuil de volume | 10 actifs par journée ; 7 journées |
| Cas limites | n = 1 : pas de F2n (division par zéro) ; pas de jour de live ou pas d'esquisse : pas de chiffre ; chaîne ajoutée : seulement les jours suivis |
| Source | `daily_hll`, `daily_streamer_rollup.unique_chatters, avg_viewers` |
| Exact / estimé | numérateur exact, dénominateur **estimé** (± 2,3 %) |
| On peut dire / pas | « un viewer actif revient en moyenne sur N de ses jours de live ». Pas : le taux de retour d'un jour à l'autre (F3), ni des cohortes ; « un message suffit » tire la valeur vers 1 |
| Lien | **nouvelle**. Distincte de « Fidélité du chat » (F1), qui mesure le non-départ vers une autre chaîne suivie |

#### S1 · Part en commun d'une paire de chaînes

| Rubrique | Définition |
|---|---|
| Question | Quelle part des viewers actifs de la plus petite des deux chaînes a écrit aussi chez l'autre le même jour ? |
| Formule | Par journée de paire : `v = shared_viewers ÷ min(unique_chatters(A), unique_chatters(B))` (paire absente de la matrice : communs = 0). **Valeur** = médiane des `v` sur les journées qui comptent (moyenne des deux du milieu si leur nombre est pair) ; on donne aussi minimum, maximum, nombre de journées, médiane des communs arrondie |
| Unité | part de 0 à 1 (par journée) ; communs : personnes par jour |
| Fenêtre | `[d0, d1]` ; pas de chiffre sous 7 journées |
| Population | viewers actifs de deux chaînes suivies, comptés une fois par jour |
| Exclusions et marques | une journée compte si les deux chaînes sont `ok`, ont une ligne et au moins **20** viewers actifs chacune. Chat partagé : règle de paire (> 0,5 avant `cp_avant`), gardée et comptée (`n_cp`) par défaut ; `exclure_cp = true` retire ces journées-paires |
| Seuil de volume | 20 viewers actifs par chaîne et par jour ; 7 journées ; « fragile » si la médiane des communs arrondie est sous 20 (19 fragile, 20 non) |
| Cas limites | paire absente de la matrice : 0 (pas de division par zéro : base >= 20) ; ordre des chaînes sans effet ; chaîne ajoutée : seules les journées suivies comptent |
| Source | `daily_overlap_matrix` (depuis le 23/11), `daily_streamer_rollup.unique_chatters`, `daily_coverage` |
| Exact / estimé | exact |
| On peut dire / pas | « les deux chaînes ont N % de leurs viewers actifs en commun, un jour typique ». Pas : un transfert, une cause, des personnes distinctes sur la période (les jours ne s'additionnent pas) |
| Lien | **reprend** « Chevauchement sur la durée » (Rosters, Comparaison, rapport mensuel) ; écart E3. Le détail par journée est la requête `S1j` |

#### S5 · Flux dirigés et asymétrie A → B

| Rubrique | Définition |
|---|---|
| Question | Entre deux chaînes, les viewers actifs passent-ils plutôt de A vers B ou de B vers A ? |
| Formule | `F_AB = Σ_D viewers(A→B)`, `F_BA = Σ_D viewers(B→A)` (viewers distincts par jour : personnes-jours). `ratio = F_AB ÷ F_BA` ; `indice = (F_AB − F_BA) ÷ (F_AB + F_BA)`, de −1 à 1 ; `part_raid_max = Σ raid_switch_count ÷ Σ switches` (borne haute) |
| Unité | personnes-jours ; rapport ; indice |
| Fenêtre | `[d0, d1]` ; D = journées où les deux chaînes sont `ok` et ont une ligne |
| Population | viewers actifs qui écrivent chez A puis chez B moins de 3 h après |
| Exclusions et marques | règle 4 (chat). Chat partagé : le drapeau de la **paire** est lu dans `daily_overlap_matrix` (règle de S1) ; gardé par défaut |
| Seuil de volume | aucun chiffre sous 10 personnes-jours (`F_AB + F_BA` ; seuil de 10 repris par analogie, **nouveau** pour les flux) ; « fragile » sous 20 |
| Cas limites | `F_BA` = 0 : pas de ratio, indice = 1 ; `F_AB + F_BA` = 0 : rien ; aucune ligne de flux : zéros, pas d'erreur |
| Source | `daily_switches_rollup.viewers, switches, raid_switch_count` (depuis le 23/11) |
| Exact / estimé | exact (la part de raids est une borne haute, surestimée du 23 au 25/11) |
| On peut dire / pas | « les passages de A vers B sont N fois plus nombreux que l'inverse ». Pas : pourquoi, ni des personnes distinctes sur la période ; chaînes non suivies invisibles ; un raid peut expliquer des passages |
| Lien | **nouvelle** ; l'existant (« Où vont », « D'où viennent ») additionne les **passages** : écart E4 |

#### S2 · Densité du réseau (groupes reportés)

| Rubrique | Définition |
|---|---|
| Question | Les chaînes suivies sont-elles très liées entre elles, ou isolées ? |
| Formule | Paire **solide** = au moins `jours_min` journées qui comptent (S1) **et** médiane des communs arrondie >= 20 (non fragile). N = chaînes **éligibles** (au moins `jours_min` journées `ok` à >= 20 actifs). `densité = paires solides ÷ (N × (N − 1) ÷ 2)` |
| Unité | part de 0 à 1 |
| Fenêtre | `[d0, d1]` ; `jours_min` = 7 (existant) |
| Population | chaînes de `channels` aujourd'hui (une chaîne retirée disparaît : retraits non datés, A7) |
| Exclusions et marques | règle 4 (chat) ; `exclure_cp` possible ; avant `cp_avant`, des paires sont liées en partie par construction |
| Seuil de volume | seuils de S1 (20 actifs, 7 journées, 20 communs) : aucun seuil nouveau |
| Cas limites | N < 2 : pas de densité ; aucune paire solide : 0 |
| Source | S1 sur toutes les paires |
| Exact / estimé | exact |
| On peut dire / pas | « N % des paires de chaînes suivies ont un public commun stable ». Pas : une communauté, une cause, une stabilité dans le temps (la liste suivie change) |
| Lien | **nouvelle** |

**S2, groupes (communautés) et modularité : reportés.** Il faut choisir un algorithme (Louvain, composantes à seuil), un seuil de lien et une graine : aucune définition reproductible en quelques lignes sans choix de l'utilisateur. La stabilité d'une semaine à l'autre relève de S4.

#### S3 · Centralité d'une chaîne (nombre de voisines solides)

| Rubrique | Définition |
|---|---|
| Question | Avec combien de chaînes suivies cette chaîne partage-t-elle durablement des viewers actifs ? |
| Formule | `degré(C) =` nombre de paires solides (définition S2) qui contiennent C ; une ligne par chaîne éligible |
| Unité | nombre de chaînes (0 à N − 1) |
| Fenêtre, population, seuils, exclusions | ceux de S2 |
| Cas limites | chaîne non éligible : pas de ligne (pas zéro) ; degré 0 : éligible mais isolée |
| Source | S1 sur toutes les paires |
| Exact / estimé | exact |
| On peut dire / pas | « C a N voisines solides ». Pas : influence, importance, rôle de pont (centralité d'intermédiarité non définie) |
| Lien | **nouvelle** |

#### C1 · Variation des viewers moyens et du pic

| Rubrique | Définition |
|---|---|
| Question | Entre les deux derniers blocs de jours, l'audience annoncée par Twitch a-t-elle monté ou baissé ? |
| Formule | Fenêtre B = les `n` dernières journées terminées jusqu'à `d1` ; fenêtre A = les `n` d'avant. Pour chaque fenêtre, sur les journées de live retenues (`avg_viewers > 0`) : `moyenne = moyenne des avg_viewers`, `pic = moyenne des peak_viewers`. `C1 = valeur(B) ÷ valeur(A) − 1`, pour la moyenne et pour le pic |
| Unité | variation relative (0,25 = +25 %) |
| Fenêtre | deux fenêtres adjacentes de `n` jours (défaut 7) ; au moins `jours_min` journées de live dans **chacune** (défaut 4, **nouveau**) |
| Population | viewers annoncés (spectateurs silencieux compris) d'une chaîne suivie |
| Exclusions et marques | `non_suivi` et `lac` écartées ; **`man` et `cp` gardées** : elles n'affectent pas le nombre annoncé |
| Seuil de volume | aucun seuil de viewers ; `jours_min` journées par fenêtre |
| Cas limites | A sans journée de live ou à moyenne nulle : pas de chiffre ; chaîne ajoutée dans A : moins de jours, pas de chiffre sous `jours_min` |
| Source | `daily_streamer_rollup.avg_viewers, peak_viewers` (depuis le 23/11 ; moyenne arrondie à l'entier) ; `daily_coverage` |
| Exact / estimé | exact au relevé (un pic entre deux relevés échappe) |
| On peut dire / pas | « le public annoncé a augmenté de N % entre les deux blocs ». **Pas une tendance** (deux points), pas une cause (raid, jeu), pas de prévision |
| Lien | **reprend** « Viewers moyens (moyenne des jours) » pour la moyenne ; le pic diffère : écart E5 |

#### C2 · Variation des viewers actifs

| Rubrique | Définition |
|---|---|
| Question | Entre les deux derniers blocs de jours, la part écrivante de l'audience a-t-elle changé ? |
| Formule | Mêmes fenêtres A et B que C1. `valeur = moyenne des unique_chatters` sur les journées `ok` de live (`avg_viewers > 0`) à >= 10 actifs. `C2 = valeur(B) ÷ valeur(A) − 1` |
| Unité | variation relative |
| Fenêtre | idem C1 ; `jours_min` par fenêtre (défaut 4, **nouveau**) |
| Population | viewers actifs par jour d'une chaîne |
| Exclusions et marques | règle 4 (chat) ; **base de comparaison : `exclure_cp = true` par défaut** (passer d'une fenêtre en chat partagé à une fenêtre propre créerait un faux recul) ; `n_cp_a` et `n_cp_b` sont donnés |
| Seuil de volume | 10 actifs par journée ; `jours_min` |
| Cas limites | fenêtre vide après exclusion : pas de chiffre (avec `exclure_cp` vrai, rien ne sort tant qu'une fenêtre est avant le 12/12 : le premier couple de fenêtres propres de 7 jours va du 12/12 au 25/12) ; moyenne de A nulle : impossible (>= 10) |
| Source | `daily_streamer_rollup.unique_chatters, avg_viewers` (depuis le 23/11) |
| Exact / estimé | exact |
| On peut dire / pas | « les viewers actifs ont augmenté de N % entre les deux blocs ». Pas une tendance, pas une cause, rien sur les silencieux |
| Lien | **nouvelle** ; proche de « Rythme des chaînes », écart E6 |

#### C5 · Heures de live

| Rubrique | Définition |
|---|---|
| Question | Combien d'heures cette chaîne a-t-elle été en live sur la période ? |
| Formule | Lives (`lives`) dont le premier relevé `s` tombe un jour retenu (`non_suivi` et `lac` écartés ; `man` et `cp` gardés). `heures = Σ (e − s) ÷ 3 600 000` ; `heures_par_jour = heures ÷ n` (n = journées retenues, jours sans live compris). Un live compte en entier le jour où il commence |
| Unité | heures ; heures par journée retenue (la valeur à comparer) |
| Fenêtre | `[d0, d1]` ; comparer par jour retenu, jamais en total quand les `n` diffèrent |
| Population | un live = relevés `live = 1` consécutifs, coupé par un trou de plus de 10 min ou un relevé hors live |
| Exclusions et marques | la couverture écarte les journées où le collecteur n'a pas tout vu ; une coupure Twitch fait deux lives (sans effet sur la somme) |
| Seuil de volume | aucun ; `n_fin_inconnue` et `n_debut_inconnu` sont donnés (heures = minimum) |
| Cas limites | n = 0 : pas de `heures_par_jour` (division par zéro) ; aucun live : 0 heure (mesuré) ; live à cheval sur minuit : rattaché au jour de début |
| Source | `lives.s, e, start_known, end_known` (depuis le 24/11, calculé la nuit) ; `daily_coverage` |
| Exact / estimé | exact au relevé (premier au dernier relevé : environ 2 min de moins par live) |
| On peut dire / pas | « la chaîne a streamé N heures, soit M heures par journée retenue ». Pas : l'audience, la qualité, la régularité |
| Lien | **nouvelle** ; différente de « Heures » (tranches de 2 min) et de « Heures avec messages » (`minutes_live`) : écart E7 |

#### I1 · Réciprocité des raids

| Rubrique | Définition |
|---|---|
| Question | Les chaînes qui raident cette chaîne sont-elles aussi raidées par elle ? |
| Formule | Raids retenus : `raid_events` dont l'heure tombe dans la fenêtre, **doublon écarté** si un raid de la même paire (de, vers) précède de 60 s ou moins (le précédent compte, gardé ou non), chaîne qui **reçoit** ni `lac` ni `non_suivi` ce jour-là. Partenaires = chaînes **suivies** qui ont raidé C ; réciproques = celles que C a aussi raidées. `I1 = réciproques ÷ partenaires`. Variante réseau `I1r` : sur les paires non ordonnées de chaînes suivies reliées par au moins un raid, part de celles qui ont des raids dans les deux sens |
| Unité | part de 0 à 1 ; nombre de raids |
| Fenêtre | `[d0, d1]` ; raids depuis le 23/11 |
| Population | raids reçus par une chaîne suivie ; dénominateur : origines suivies |
| Exclusions et marques | règle 4 (raids) ; `man` gardée |
| Seuil de volume | pas de chiffre sous `n_min` partenaires (défaut 5, **nouveau** : effectifs très petits, 2 paires réciproques sur 22 le 29/11) ; les comptes sont toujours donnés |
| Cas limites | 0 partenaire : pas de chiffre ; raid vers une chaîne non suivie : invisible ; origine non suivie : comptée dans `n_raids_recus`, pas dans les partenaires ; raids à 50 s en chaîne : un seul retenu |
| Source | `raid_events` (depuis le 23/11), `channels`, `daily_coverage` |
| Exact / estimé | exact, **minimum** (seuls les raids reçus par une chaîne suivie existent ; `unique_raiders` inutilisable, non lu) |
| On peut dire / pas | « N des M chaînes suivies qui l'ont raidée ont aussi été raidées par elle ». Pas : une intention, un échange convenu, un lien entre les deux raids |
| Lien | **reprend** « Dans les deux sens » d'« Échanges de raids » (sans fenêtre de 30 jours ; origines non suivies exclues du dénominateur) ; écart E8 |

#### I2 · Bilan des raids reçus à 30 minutes

| Rubrique | Définition |
|---|---|
| Question | Après les raids reçus, l'audience annoncée est-elle restée au-dessus de son niveau d'avant 30 minutes plus tard ? |
| Formule | Bilans de `raid_bilan` reçus par C, doublons écartés comme en I1, heure dans la fenêtre. `n_complets` = état `complet` ; `n_lisibles` = `complet` et `lisible` ; isolé = complet avec `autres_raids = 0`. `tenue30 = v30 ÷ avant − 1` ; **valeur = médiane de `tenue30` sur les isolés** avec `avant > 0` et `v30` connu ; `part_lisibles = n_lisibles ÷ n_complets` |
| Unité | variation relative ; part |
| Fenêtre | `[d0, d1]` ; bilans depuis le 29/11 |
| Population | raids reçus par une chaîne suivie ; viewers annoncés (pas des personnes restées) |
| Exclusions et marques | aucune règle de journée : l'état `complet` contient la couverture (au moins 44 min sur 45) ; un bilan non complet est compté, ses valeurs ne servent pas |
| Seuil de volume | pas de médiane sous `n_min` raids exploitables (défaut 5, **nouveau**) ; seuils internes du bilan (30 témoins) inchangés |
| Cas limites | `avant` = 0 ou null : écarté de la médiane (division par zéro) ; aucun bilan : zéros, pas de chiffre ; doublon à 30 s : un seul |
| Source | `raid_bilan` (depuis le 29/11, jamais purgée) |
| Exact / estimé | exact (le verdict `lisible` est le seuil statistique du bilan, repris tel quel) |
| On peut dire / pas | « 30 minutes après ses raids isolés, l'audience annoncée est typiquement à N % de son niveau d'avant ». **Un constat, jamais une cause** : le pic comprend les viewers du raid ; un moment fort ou un changement de jeu peut coïncider ; environ 1 moment sans raid sur 10 dépasse aussi le seuil |
| Lien | **reprend** « Bilan des viewers après les raids reçus » (agrégé) ; écart E9 |

### 11.3 Tableau de synthèse

Jours écartés : L = lacunaires et non suivies, M = marquées à la main, C = chat partagé (écarté seulement si `exclure_cp`). « Gardé » = gardé et compté.

| Id | Nom | Source | Exact / estimé | Jours écartés | Jours gardés et marqués | État |
|---|---|---|---|---|---|---|
| P1 | Part qui écrit chaque minute | `daily_streamer_rollup.live_*` | exact | L, M | partielles, C | définie |
| P2 | Messages par viewer actif et par jour | `daily_streamer_rollup` | exact | L, M, sous 10 actifs | partielles, C | définie |
| P3 | Actifs de la période ÷ viewers moyens | `daily_hll`, `live_*` | estimé (± 2,3 %) | L, M | partielles, C | définie |
| F2 | Jours actifs par viewer actif (brut, normalisé) | `daily_hll`, `daily_streamer_rollup` | num. exact, dén. estimé | L, M, sous 10 actifs | partielles, C | définie |
| S1 | Part en commun d'une paire | `daily_overlap_matrix` | exact | L, M, sous 20 actifs | partielles, C (paire signalée) | définie |
| S5 | Flux dirigés et asymétrie | `daily_switches_rollup` | exact (raid : borne haute) | L, M | partielles, C (paire signalée) | définie |
| S2 | Densité du réseau | S1 | exact | L, M | partielles, C | définie |
| S2g | Groupes, modularité | S1 | — | — | — | **reportée** |
| S3 | Centralité (voisines solides) | S1 | exact | L, M | partielles, C | définie |
| C1 | Variation viewers moyens et pic | `daily_streamer_rollup` | exact au relevé | L | M, C, partielles | définie |
| C2 | Variation des viewers actifs | `daily_streamer_rollup` | exact | L, M, C (par défaut) | partielles | définie |
| C5 | Heures de live | `lives` | exact au relevé | L | M, C, partielles | définie |
| I1 | Réciprocité des raids | `raid_events` | exact (minimum) | L (chaîne qui reçoit) | M, partielles | définie |
| I2 | Bilan à 30 min | `raid_bilan` | exact | aucune (état `complet`) | — | définie |

### 11.4 Écarts avec l'existant (non tranchés)

Aucune formule affichée n'est modifiée. Chaque ligne est une différence entre une définition S3 et un chiffre ou une règle déjà en service.

| N° | Métrique | Existant (source) | Définition S3 | Différence |
|---|---|---|---|---|
| E1 | P1 | « écrivent chaque minute » : mêmes sommes sur **toutes** les journées de la plage ; un trou n'est pas retranché (`CALCULS.md`, limites de la participation) | mêmes sommes, journées lacunaires et marquées retirées | formule identique ; le **jeu de journées** diffère |
| E2 | P3 | `period_reach` sur la plage « première à dernière journée avec participation » ; viewers moyens sur les seules journées à `live_*` | mêmes journées des deux côtés (esquisse et `live_*` présentes) | le numérateur existant couvre des journées que le dénominateur n'a pas : le rapport affiché peut être un peu gonflé |
| E3 | S1 | toutes les journées à 20 actifs des deux côtés ; chat partagé signalé, jamais retiré | idem, journées lacunaires et marquées retirées | seul le jeu de journées diffère |
| E4 | S5 | « Où vont », « D'où viennent » (chiffre 54) additionnent les **passages** (`switches`) | somme des **viewers distincts par jour** (`viewers`) | deux grandeurs : `switches` >= `viewers` (un viewer qui passe deux fois compte deux) |
| E5 | C1 | « Viewers moyens (moyenne des jours) » ; « Viewers max » = maximum sur la période | moyenne : même calcul sur les journées retenues ; pic : **moyenne des pics quotidiens** | le pic S3 n'est pas le maximum : un pic isolé (raid) pèse un jour sur n. Choix à confirmer (§11.6) |
| E6 | C2 | « Rythme des chaînes » : 7 dernières journées contre 7 à 21 d'avant, seuil 30 actifs par jour, alerte à 15 % et 2 erreurs types, 14 journées | deux fenêtres de même longueur, seuil 10 actifs, aucune alerte | fenêtres et seuils différents ; l'existant ne retire aucune journée lacunaire |
| E7 | C5 | « Heures » (chiffre 18) : tranches de 2 min des relevés ; « Heures avec messages » : `minutes_live` | `e − s` de `lives` (premier au dernier relevé) | environ 2 min de moins par live ; `minutes_live` est une autre grandeur |
| E8 | I1, I2 | la règle de doublon existe en **trois versions** : « moins d'une minute » (écran, `CALCULS.md`), « moins d'une seconde » (SQL du bilan), « 60 s ou moins du précédent de la paire, gardé ou non » (faits marquants) ; « L'ont raidée » compte aussi les origines non suivies | 60 s avec précédent gardé ou non (la seule version précise pour un doublon en chaîne) ; dénominateur d'I1 : origines suivies | un raid à 50 s d'un doublon lui-même écarté est gardé par « dernier gardé », écarté par S3 ; `CALCULS.md` ne dit pas laquelle s'applique à l'écran |
| E9 | I2 | bilan affiché raid par raid avec ses verdicts ; faits marquants : garde à 1,5 × les viewers annoncés | agrégat par chaîne, médiane des isolés | pas de garde d'attribution à 1,5 dans l'agrégat ; `autres_raids = 0` filtre en plus |
| E10 | métriques sur le chat | « chat partagé probable » ne marque que des **paires**-jours (`CALCULS.md`) | marquage **par chaîne** de toute journée avant le 12/12 | pas d'équivalent à l'écran ; sans effet sur les chiffres affichés |

### 11.5 Reportées, retirées, non définies

**Reportée.** S2 « groupes » et modularité (algorithme, seuil de lien et graine à choisir).

**Retirée : aucune.** Chaque métrique définie a sa donnée dans un rollup. Profondeur courte, à dire : P1 depuis le 04/12 ; I2 depuis le 29/11 ; P3 et F2 depuis la première esquisse (~25/11, date exacte non lue, R1) ; les fenêtres propres du chat partagé n'existent qu'à partir du 12/12.

**Non définies, et pourquoi.**

| Candidate | Raison |
|---|---|
| F3 retour J → J+1 | aucun agrégat (A4) ; l'intersection d'esquisses est interdite (`CALCULS.md:202`) |
| P4 concentration de la parole | distribution par personne non gardée (A3) |
| P6 nouveaux venus | événements `first` gardés 3 j, sans agrégat (A1) |
| I4 soutien financier | idem (A1) |
| Multi-appartenance complète (S4) | seule la borne haute (somme des communs) existe ; répartition 1 / 2 / 3+ absente (A3) |
| Structure sociale entre viewers (S6) | lierait des empreintes entre elles (`PRODUCT.md:68`) |
| Cohortes, rétention longue (F4) | demanderait de garder des empreintes sur plusieurs semaines |
| Indice composite | à ne pas construire (synthèse (e)) |
| Hors liste autorisée | P5, I5, I6 (types, ambiance), C3, C4 (followers, nouveaux venus), F1, F5, F6, I3, R1 à R6 : non traitées dans ce lot |

### 11.6 Choix qui reviennent à l'utilisateur

1. **Journées écartées de la valeur de référence** (A9) : lacunaires et marquées à la main écartées pour le chat ; marquées gardées pour C1, C5 et les raids ; chat partagé gardé et compté par défaut, écarté dans une base de comparaison (C2). Confirmer, ou durcir (`exclure_cp` vrai partout).
2. **La liste « marques »** : 23/11, 24/11, 29/11 (à confirmer), 01/12. La compléter ou la remplacer par une règle.
3. **Seuils nouveaux** : `n_min` = 5 (I1, I2) ; `n` = 7 et `jours_min` = 4 par fenêtre (C1, C2) ; 10 personnes-jours pour S5 ; pic de C1 = moyenne des pics quotidiens plutôt que maximum ; F2 normalisé par `(F2 − 1) ÷ (n − 1)` ; dénominateur d'I1 limité aux origines suivies ; `jours_min` = 7 pour P2 et F2 (repris du chevauchement).
4. **Règle de doublon des raids** : trois versions coexistent (E8). S3 retient « 60 s du précédent, gardé ou non ».
5. **S2 groupes** : choisir un algorithme ou y renoncer.

**Décision de l'utilisateur, 11/12/2026 : « je valide les cinq choix »**, pris comme **validation des propositions ci-dessus, telles qu'écrites** (interprétation de l'orchestrateur, l'utilisateur n'ayant pas détaillé) : (1) règle de jours écartés : celle de §11.1 ; (2) liste des marques : 23/11, 24/11, 29/11 (reste « à confirmer »), 01/12 ; (3) seuils nouveaux : tels qu'écrits ; (4) doublon des raids : « 60 s du précédent, gardé ou non » ; (5) groupes de S2 : **reportés**, aucun algorithme choisi. Ces valeurs sont donc **figées avant les essais de S4** (§12).

### 11.7 Statut des vérifications

- **Documentation et code** : `CALCULS.md`, `schema.sql` (colonnes des rollups, `build_daily_participation`, `hll_card`, `daily_coverage`, `run_daily_overlap_rollup`) et §1 à §10 de cette étude lus.
- **Test** : `node scripts/test-definitions.mjs <dossier PGlite>` : **190 vérifications, 0 échec**. Seules les tables nécessaires sont créées depuis `schema.sql` (extraction des `create table`, des colonnes ajoutées à `daily_streamer_rollup` et de `hll_card`). Jeu d'essai : 5 chaînes, 7 journées (1 marquée à la main, 1 lacunaire à 60 %, 1 partielle à 90 %, des journées en chat partagé, une paire à 75 % en commun), une chaîne ajoutée en cours de période, des divisions par zéro (aucun live, flux sans retour, aucun raid, moyenne avant nulle), les bords 95 %, 94,9 %, 80 %, 79,9 %, 0,5 exactement, 20 communs, et le doublon de raid en chaîne. Chaque valeur attendue est écrite en dur avec son calcul en commentaire. Une mutation d'essai (seuil de couverture, fenêtre de doublon) fait échouer le test.
- **Non vérifié** : aucune requête sur la base réelle ; donc ni la profondeur réelle des `live_*` et des esquisses (R1, R3), ni le fonctionnement de `daily_coverage` en production au-delà du lot S2, ni le temps d'exécution de S2 et S3 sur 100 chaînes, ni les valeurs que ces métriques donneraient aujourd'hui. PGlite n'est pas Supabase : la version de PostgreSQL n'est pas comparée.

---

## 12. S4 · Robustesse : protocole (11/12/2026)

**But.** Pour chacune des 13 métriques définies en §11, mesurer à quel point son résultat change quand on change la période, la taille de la chaîne, le volume et les règles de jours écartés, puis rendre un verdict : **robuste** (affichable avec sa période), **conditionnelle** (affichable sous des conditions écrites) ou **instable** (pas de classement affiché : critère d'abandon du plan). Ce paragraphe est un **protocole écrit avant d'avoir vu un résultat réel** : les seuils de verdict (§12.3) sont figés ici, et le script qui les applique (`scripts/analyse-robustesse.mjs`) les recopie avec la même numérotation. **Aucune requête n'a été lancée sur la base** : `scripts/essais-robustesse.sql` sera exécuté en lecture seule par l'orchestrateur (rollups seulement, jamais de brut), puis une seconde relecture rendra les verdicts. Aucune définition du §11, aucune règle de jours, aucun seuil du §11 n'est modifié : les essais déplacent un seuil pour mesurer l'effet, ils n'en changent aucun. *[Note du 12/12 : les essais ont été lancés le 11/12 (§12.7) ; la relecture contradictoire et les verdicts définitifs sont en §12.8.]*

### 12.1 Principes

1. **Ce qu'on teste** : (a) la **stabilité du classement** des chaînes (ou des paires) pour les métriques de classement, entre fenêtres de même taille qui ne se recouvrent pas ; (b) la **stabilité de la valeur** pour les métriques de niveau ; (c) la **sensibilité aux seuils** du §11 déplacés ; (d) l'**effet de la taille de la chaîne** (strates) ; (e) l'**effet des règles de jours** (journées marquées, chat partagé).
2. **Ce qu'on ne teste pas** : causalité, tendance, saisonnalité (trop peu de jours : voir §12.5). **L'écart entre deux fenêtres mélange bruit de mesure et variation réelle** ; S4 ne les sépare pas. Un écart faible prouve la stabilité ; un écart fort ne prouve pas que c'est du bruit, mais il interdit de présenter la valeur d'une période comme représentative. Aucun test de significativité : des seuils fixes, écrits d'avance.
3. **Deux types de métrique.** Classement (C : P1, P2, P3, F2, S1, S5, S3, C1, C2, C5 ; une unité = une chaîne, ou une paire pour S1 et S5) : on teste le classement **et** la valeur. Niveau (N : S2, I1, I2) : une valeur par réseau ou par chaîne à faibles effectifs, on teste la valeur seulement.
4. **Fenêtres.** Jours de Paris, journées terminées, du 23/11 (premier rollup) au 10/12 : 18 journées. D'après §10.4 et §10.7 (à confirmer par la requête), 12 journées passent la règle des métriques sur le chat (25, 27, 28, 30/11 ; 02 au 08/12 ; 10/12) et 14 celle de C1, C5 et I1, qui gardent les journées marquées (29/11 et 01/12 en plus). Une fenêtre de 7 jours civils contient donc le plus souvent 4 à 6 journées retenues, et le `jours_min` de 7 journées (§11 : P2, F2, S1) n'est atteint que par **une** fenêtre de 7 jours (du 02 au 08/12). D'où la **fenêtre allégée** : une fenêtre est **évaluable** si elle compte au moins la moitié de ses jours en journées retenues (`ceil(taille ÷ 2)`), et **conforme au §11** si elle atteint le `jours_min` du §11. L'asymétrie est voulue : une stabilité observée sur des fenêtres allégées (plus bruitées) vaut a fortiori pour des fenêtres conformes ; une instabilité observée sur elles seules est **provisoire** (marquée « instable (provisoire) ») et à refaire avec des fenêtres conformes.
5. **Chat partagé.** Toutes les journées de l'étude sont avant le 12/12 : la règle `exclure_cp = vrai` du §11 les écarte **toutes** et ne peut pas être essayée. Deux **proxies d'essai** la remplacent, sans être des règles : `cpp` (les paires-jours à plus de 50 % en commun, base d'au moins 10, avant le 12/12 : la règle existante de S1 et S5) et `cpx` (les chaînes-jours touchées par une telle paire-jour). `cpx` ne voit pas une chaîne gonflée par un chat partagé avec une chaîne non suivie. L'essai avec `exclure_cp = vrai` ne sera possible qu'avec deux fenêtres propres de 7 jours (12/12 au 25/12, donc à partir du 26/12).
6. **Exact et estimé.** P3 et F2 ont un numérateur ou un dénominateur HyperLogLog (± 2,3 % à 1 écart type, un peu plus entre 4 000 et 6 000) ; leur bruit propre est de l'ordre du seuil S-3. F2 normalisé (F2n = (F2 − 1) ÷ (n − 1)) **amplifie** ce bruit (erreur relative ≈ 2,3 % × F2 ÷ (F2 − 1), soit 10 % pour F2 = 1,3) : F2n peut échouer à E-fen par la seule estimation, ce qui serait un résultat. F2 brut est testé aussi.
7. **Seuils de volume.** Le SQL renvoie les valeurs **sans** appliquer les seuils de volume du §11 (10 minutes de live, 7 puis 4 journées, 10 personnes-jours, 5 partenaires ou raids) ; il renvoie les effectifs. Le script les applique et les déplace : c'est ainsi qu'on mesure leur effet sans relancer la base.

### 12.2 Épreuves

**Définitions.** « Unité » = une chaîne, une paire, ou le réseau. Écart de deux valeurs : **relatif symétrique** `|a − b| ÷ ((|a| + |b|) ÷ 2)` (0 si a = b, y compris 0 et 0 ; 2 si une seule est nulle) pour les valeurs positives ; **en points** `|a − b|` pour les variations et indices (C1, C2, I2, S5).

| Épreuve | Ce qu'elle mesure | Données | Statistique | Seuils |
|---|---|---|---|---|
| **E-fen** | la valeur change-t-elle d'une fenêtre à l'autre ? | fenêtres glissantes de **5, 7 et 10 jours** (pas de 2 jours), variante de référence | pour chaque unité, médiane de l'écart entre toutes les paires de fenêtres **disjointes** de même taille ; puis médiane sur les unités. Le verdict porte sur la taille de **7 jours** (repli sur 10 puis 5 s'il n'y a rien à 7) ; les autres tailles donnent la condition de fenêtre minimale | S-3 ou S-4 ; effectif : 10 unités |
| **E-ordre** | le classement tient-il ? (type C) | mêmes fenêtres, paires disjointes | Spearman (rangs moyens pour les ex æquo) et recouvrement du top 10 (ex æquo inclus, `\|A ∩ B\| ÷ max(\|A\|, \|B\|)`, absent si le top dépasse 20 unités), médiane sur les paires de fenêtres ; un Spearman minimal sous 0,40 plafonne à « conditionnelle » | S-1, S-2 ; effectif : 20 unités (Spearman), 40 (top 10) |
| **E-sens** | le signe tient-il ? (S5, C1, C2) | mêmes fenêtres | part des unités de même signe entre deux fenêtres disjointes (valeurs nulles écartées) | S-6 ; effectif : 30 |
| **E-taille** | l'effet change-t-il avec la taille ? | strates : **terciles de viewers actifs moyens** par chaîne (`S4_STRATES` ; une paire prend la strate de sa plus petite chaîne) | E-fen et E-ordre refaits dans chaque strate (taille 7) ; on donne aussi la médiane de la valeur par strate (lecture, sans seuil) | classes de E-fen et E-ordre ; effectifs : 8 unités, 10 pour le Spearman |
| **E-seuil (valeur)** | un seuil du §11 déplacé change-t-il le résultat ? | une taille (7 jours, pas de 3), référence et variantes dans la même passe | écart entre référence et variante sur les mêmes unités et fenêtres, médiane des cellules ; le pire des deux sens du déplacement ; pour le type C, aussi Spearman entre les deux classements | S-3 ou S-4 ; S-5 ; effectif : 10 cellules |
| **E-seuil (volume)** | les seuils de volume décident-ils de ce qui s'affiche ? | mêmes lignes de référence | variation relative du nombre d'unités affichables quand le seuil est déplacé de ± 50 % (± 2 jours pour un nombre de journées, si la fenêtre le permet) ; **plafonnée à « conditionnelle »** | S-7 |
| **E-jours** | une règle de jours change-t-elle le résultat ? | une taille, référence et règle inversée | mêmes écarts que E-seuil (valeur) ; **plafonnée à « conditionnelle »** : une règle de jours dit sous quelle condition de jours la métrique s'affiche, elle ne la rend pas instable | S-3 ou S-4 ; S-5 |
| **E-retrait** | une médiane de petit effectif tient-elle à un seul raid ? (I2) | `I2d` : un raid isolé exploitable par ligne | pour chaque chaîne à au moins 5 raids, plus grand déplacement de la médiane quand on retire un raid ; médiane sur au moins 3 chaînes | S-4 |

**Seuils déplacés** (E-seuil, valeur) : couverture lacunaire 80 % → 70 % et 90 % (± 10 points : ± 50 % sortirait de l'échelle) ; viewers actifs minimum par jour : 10 → 5 et 15, 20 → 10 et 30 ; communs de la paire solide : 20 → 10 et 30 ; journées minimum de la paire solide : ± 2 ; fenêtre de doublon des raids : 60 s → 30 s et 90 s. **Règles de jours inversées** (E-jours) : `man` (les journées marquées à la main sont gardées pour une métrique sur le chat, écartées pour C1, C5 et I1) ; `cpp` ; `cpx`.

**Épreuves applicables, métrique par métrique** (« oui » = faite ; E-fen est obligatoire pour toutes, E-ordre pour le type C, E-seuil (valeur) pour toutes) :

| Id | Type | Valeur testée | E-ordre | E-taille | E-seuil (valeur) : seuils déplacés | E-seuil (volume) | E-jours : règles | Autres |
|---|---|---|---|---|---|---|---|---|
| P1 | C | `p1` (relatif) | oui | oui | couverture | minutes de live (10) | man, cpx | |
| P2 | C | `p2` (relatif) | oui | oui | couverture, viewers actifs (10) | journées minimum (7) | man, cpx | |
| P3 | C | `p3` (relatif, estimé) | oui | oui | couverture | minutes de live (10) | man, cpx | |
| F2 | C | `f2_norm` puis `f2` (relatif, estimé) ; la pire des deux | oui | oui | couverture, viewers actifs (10) | journées minimum (7) | man, cpx | |
| S1 | C (paires) | `part_mediane` (relatif) | oui | oui (strate de la plus petite chaîne) | couverture, viewers actifs (20) | journées minimum (7) | man, cpp, cpx | |
| S5 | C (paires) | `indice` (points) ; classement par valeur absolue | oui | oui | couverture | personnes-jours (10) | man, cpp, cpx | E-sens |
| S2 | N (réseau) | densité = Σ degrés ÷ 2 ÷ (N (N − 1) ÷ 2), dérivée du bloc S3 (relatif) | non (une valeur par fenêtre) | non | couverture, viewers actifs (20), communs (20), journées de la paire (± 2) | — | man, cpp, cpx | |
| S3 | C | `degre` (relatif, convention des zéros) | oui | oui | couverture, viewers actifs (20), communs (20), journées de la paire (± 2) | — | man, cpp, cpx | |
| C1 | C | `c1_moyenne` et `c1_pic` (points) | oui (positions voisines) | oui | couverture | journées minimum par fenêtre (4) | man (écartées) | E-sens ; fenêtres voisines |
| C2 | C | `c2` (points) | oui (positions voisines) | oui | couverture, viewers actifs (10) | journées minimum par fenêtre (4) | man, cpx | E-sens ; fenêtres voisines ; `exclure_cp` faux |
| C5 | C | `heures_par_jour` (relatif) | oui | oui | couverture | — | man (écartées) | |
| I1 | N | `i1` (chaînes) et `i1r` (réseau), relatif | non (effectifs) | non | couverture, doublon des raids | partenaires ou paires (5) | man (écartées) | |
| I2 | N | `tenue30_mediane` (points) | non | non | doublon des raids | raids exploitables (5) | sans objet (aucune règle de jour) | E-retrait |

**Particularités.**
- **Fenêtres allégées de S2 et S3.** Une paire solide demande `jmin` journées ; le 7 du §11 est impossible sur des fenêtres de 5 à 10 jours dont des journées sont écartées. Les essais utilisent `jmin = ceil(taille ÷ 2)` (paramètre `jmin`) ; le 7 du §11 se rejoue sur la période entière (`taille` = 18, `jmin` = 7).
- **C1 et C2.** Deux blocs adjacents de `n` jours occupent 2 n jours : sur 18 journées, aucune paire de fenêtres disjointes n'existe (deux couples disjoints de blocs A et B pour n = 5 demandent 20 jours) et n = 10 ne donne aucune fenêtre. E-fen et E-ordre comparent donc des **positions voisines** (débuts écartés de 1 à 3 jours, pas de 1 jour) : c'est une preuve de sensibilité à la coupure, plus faible qu'une stabilité d'une période à l'autre, **plafonnée à « conditionnelle »**. C2 tourne avec `exclure_cp` faux (la règle du §11 le vide aujourd'hui) ; `cpx` en est le seul substitut.
- **P3 et F2 sont optionnels, à lancer en dernier et seulement à un moment calme** : ce sont les seuls blocs lourds (registres HyperLogLog dépliés : 9 à 28 millions de lignes en version brute). Ils se lancent par lots : en version brute par lots de chaînes (`nb_lots`, `lot`) ; en version agrégée, qui croise toutes les chaînes et refuse les lots de chaînes, par **taille de fenêtre** (`taille_fen` = 5, 7 puis 10), puis `seuil`, puis `jours` : 5 exécutions chacun. Leur verdict peut attendre ; sans eux, la lecture du reste de S4 reste complète.
- **P1 et P3** dépendent des `live_*`, créées le 04/12 : au plus 6 journées retenues, donc aucune paire de fenêtres disjointes de 5 ou 7 jours : E-fen et E-ordre y seront très probablement non évaluables (verdict plafonné à « conditionnelle », §12.3). Seuls E-seuil, E-taille et E-jours pourront parler.
- **I1 et I2** : peu de raids par chaîne (§11.2 : « 2 paires réciproques sur 22 le 29/11 ») ; E-fen par chaîne sera souvent non évaluable ; I1r (réseau) porte l'essentiel. La règle de doublon a trois versions (§11.4, E8) : S4 déplace la version retenue (60 s) à 30 s et 90 s.
- **S2 groupes** : reportés (§11.5), aucune épreuve.

### 12.3 Seuils de verdict, écrits avant les essais

Une valeur à la borne prend la **meilleure** classe (≥ ou ≤ inclus). La numérotation est celle du script.

| N° | Statistique | Robuste | Conditionnelle | Instable | Justification |
|---|---|---|---|---|---|
| S-1 | Spearman entre deux fenêtres disjointes (E-ordre) | ≥ 0,80 | ≥ 0,60 | < 0,60 | à 20 unités l'erreur type de ρ est 1 ÷ √(N − 1) ≈ 0,23 ; 0,6 laisse 36 % de variance de rangs reproduite, 0,8 en laisse 64 % |
| S-2 | recouvrement du top 10 (E-ordre) | ≥ 0,60 | ≥ 0,40 | < 0,40 | le hasard donne k ÷ N : 25 % à 40 unités ; 0,4 est le plus petit écart défendable au-dessus |
| S-3 | écart relatif symétrique des valeurs (E-fen, E-seuil, E-jours) | ≤ 0,10 | ≤ 0,25 | > 0,25 | 10 % = trois écarts types de la différence de deux estimations HyperLogLog (2,3 % × √2 = 3,3 %) ; 25 % : un quart, valeurs données par le plan de S4 |
| S-4 | écart absolu en points des variations et indices (E-fen, E-seuil, E-jours, E-retrait) | ≤ 0,05 | ≤ 0,15 | > 0,15 | 0,15 = l'alerte déjà en service de « Rythme des chaînes » (15 %, §11.4 E6) ; 0,05 = son tiers. Pour S5 : bruit de comptage ≈ 1 ÷ √(F_AB + F_BA), soit 0,3 à 10 personnes-jours |
| S-5 | Spearman référence contre variante, mêmes données (E-seuil, E-jours) | ≥ 0,90 | ≥ 0,80 | < 0,80 | mêmes données, seul le filtre change : on attend plus que d'une fenêtre à l'autre |
| S-6 | concordance de signe (E-sens) | ≥ 0,85 | ≥ 0,70 | < 0,70 | le hasard donne 0,5 ; à 30 unités l'écart type est 0,09 : 0,70 est à 2,2 écarts types |
| S-7 | variation relative du nombre d'unités affichables sous seuil de volume déplacé (E-seuil, volume) | ≤ 0,25 | ≤ 0,50 | > 0,50 → **conditionnelle** | plafond : un seuil de volume décide de ce qui s'affiche, pas de la qualité du chiffre |

**Effectifs minimum** (en dessous : épreuve non évaluable, jamais « robuste ») : E-fen 10 unités (8 par strate ; 3 paires de fenêtres pour une valeur de réseau) ; E-ordre 20 unités (10 par strate) pour le Spearman, 40 pour le top 10 ; E-sens 30 ; E-seuil 10 cellules (3 pour une valeur de réseau) ; E-retrait 3 chaînes de 5 raids au moins.

**Agrégation.**
1. Une épreuve prend la **pire** classe de ses séries (F2 et F2n, C1 moyenne et pic, I1 et I1r) et de ses dimensions (chaque seuil déplacé, chaque règle de jours). E-fen et E-ordre sont jugées à 7 jours (repli 10 puis 5).
2. **La pire épreuve applicable fait le verdict.** Exceptions écrites : E-jours et E-seuil (volume) sont plafonnées à « conditionnelle » ; E-fen et E-ordre de C1 et C2 aussi (fenêtres voisines) ; E-taille est « instable » si au moins deux strates sur trois le sont, « conditionnelle » si une l'est ou si l'une est conditionnelle, « robuste » sinon (au moins deux strates évaluables).
3. Une épreuve **obligatoire** (E-fen, E-ordre pour le type C, E-seuil sur la valeur) non évaluable plafonne le verdict à « conditionnelle », avec la condition « épreuve non faite ». Si **aucune** épreuve n'est évaluable : **non jugeable** (ce n'est pas un quatrième verdict : l'affichage reste à décider en S5, mais jamais « robuste »).
4. « Instable » est **provisoire** si aucune paire de fenêtres conforme au §11 ne l'a produit (§12.1, point 4).
5. **Ce que « conditionnelle » doit énoncer** (le script l'écrit épreuve par épreuve) : la fenêtre minimale robuste (« sur au moins 7 jours ») ; la mention « classement indicatif » si E-ordre est en cause ; les strates de taille à ne pas afficher, avec leurs bornes en viewers actifs moyens ; le seuil dont le résultat dépend (« afficher ce réglage avec le chiffre ») ; la mention obligatoire de la règle de jours (journées marquées, chat partagé) ; l'effet d'un seuil de volume (afficher le seuil et le nombre de chaînes écartées) ; l'épreuve qui n'a pas pu être faite. « Robuste » énonce : afficher avec sa période et son nombre de journées. « Instable » : ni classement ni comparaison de deux périodes ; l'affichage de la valeur seule relève de S5.

### 12.4 Format de sortie

**Tableau attendu** (produit par `node scripts/analyse-robustesse.mjs resultats-s4.json verdicts-s4.md`) : (1) une ligne par métrique : verdict, épreuve limitante, conditions d'affichage ; (2) métrique × épreuve → valeur mesurée et classe (E-fen : écart médian à 7 jours ; E-ordre : ρ, top 10, signe ; E-taille : classe par strate ; E-seuil et E-jours : écart par seuil ou règle ; E-seuil volume : nombre d'unités affichables à la référence et sous seuil déplacé ; E-retrait) ; (3) le détail par épreuve (effectifs, paires de fenêtres, paires conformes au §11, cellules perdues) ; (4) le rappel des seuils appliqués.

**`resultats-s4 (fichier JSON de résultats, non versionné)`** (le seul fichier d'entrée du script) : deux schémas sont lus. **`resultats-s4/2` (lignes agrégées) est celui que l'orchestrateur remplit** : les statistiques des épreuves sont calculées dans la base par les blocs `<ID>_AGG` de `scripts/essais-robustesse.sql` (les mêmes CTE que le bloc brut du même nom, aucune métrique redéfinie ; Spearman par `corr()` sur des rangs moyens, recouvrement du top 10, écarts, concordance de signe, effectifs), et le script n'applique plus que les effectifs minimum, les classes S-1 à S-7, les plafonds et la règle « la pire épreuve fait le verdict » : **les mêmes seuils, les mêmes effectifs, les mêmes plafonds** que pour le schéma `resultats-s4/1` (lignes brutes, décrit plus bas, gardé pour les tests et les contrôles). Environ 200 à 350 lignes en tout.

```
{ "schema": "resultats-s4/2", "meta": { "genere_le": "AAAA-MM-JJ", "d0": "2026-11-23", "d1": "2026-12-10", "cp_avant": "2026-12-12", "base": "texte libre", "remarques": "texte libre" },
  "requetes": { "<ID>_AGG": { "lignes": [ { <colonne>: <valeur> } ] } } }
```

Identifiants : `P1_AGG`, `P2_AGG`, `P3_AGG`, `F2_AGG`, `S1_AGG`, `S5_AGG`, `S3_AGG` (séries S3 et S2), `C1_AGG`, `C2_AGG`, `C5_AGG`, `I1_AGG` (séries I1 et I1r), `I2_AGG`, `I2d_AGG`. Les exécutions d'un même bloc (`fen`, `seuil`, `jours` ; pour P3 et F2, les trois tailles) sont concaténées. Toutes les lignes ont les mêmes colonnes ; celles qui ne servent pas à une mesure valent `null`.

| `mesure` | Une ligne par | Colonnes utiles |
|---|---|---|
| `fen` (E-fen) | série × taille × strate (0 = toutes les unités ; 1 à 3 = terciles, taille 7 seulement) | `serie`, `taille`, `strate`, `n_unites`, `n_paires` (paires de fenêtres disjointes), `n_paires_conf` (conformes au §11), `ecart` (médiane sur les unités de la médiane de leurs écarts), `mediane_valeur` |
| `ordre` (E-ordre, E-sens) | série × taille × strate | `n_fenetres` (paires de fenêtres avec Spearman), `n_conf`, `rho` (médiane), `rho_min`, `top` et `n_top` (recouvrement du top 10), `signe` et `n_signe` |
| `seuil` ou `jours` (E-seuil, E-jours) | série × variante (`vid`) | `vid`, `cellules`, `perdu`, `ref_taille`, `ecart` (médiane des écarts à la référence), `rho_ref` et `n_fenetres_rho` (Spearman référence contre variante, médiane sur les fenêtres) |
| `dispo` (E-seuil, volume) | série × seuil de volume | `reglage`, `n0`, `n_bas`, `n_haut` (unités affichables à la référence, au seuil bas, au seuil haut ; `null` si le seuil haut est impossible) |
| `strate` | tercile | `strate`, `n_unites`, `borne_min`, `borne_max` (viewers actifs moyens) |
| `retrait` (`I2d_AGG`) | une ligne | `n_chaines`, `deplacement` |

**Schéma `resultats-s4/1` (lignes brutes)** :

```
{ "schema": "resultats-s4/1",
  "meta": { "genere_le": "AAAA-MM-JJ", "d0": "2026-11-23", "d1": "2026-12-10", "cp_avant": "2026-12-12", "base": "texte libre", "remarques": "texte libre" },
  "requetes": { "<identifiant>": { "lignes": [ { <colonne>: <valeur> } ] } } }
```

Une ligne = une ligne renvoyée par le bloc `-- @@ <identifiant>` de `scripts/essais-robustesse.sql`, tel quel (nombre, texte numérique de PostgreSQL ou `null` ; booléens ; dates en `AAAA-MM-JJ`). Les lots (`lot`) et les trois épreuves (`fen`, `seuil`, `jours`) d'un même bloc sont **concaténés** dans le même tableau : la colonne `epreuve` les distingue. Colonnes communes à tous les blocs sauf `S4_STRATES` et `I2d` : `epreuve` (`fen` · `seuil` · `jours`), `taille` (entier), `w0` et `w1` (premier et dernier jour de la fenêtre), `vid` (`ref`, `couv-`, `couv+`, `act-`, `act+`, `comm-`, `comm+`, `jmin-`, `jmin+`, `dbl-`, `dbl+`, `man`, `cpx`, `cpp`).

| Bloc | Colonnes propres | Unité |
|---|---|---|
| `S4_STRATES` | `c`, `n_jours`, `moy_actifs`, `tercile` (1 à 3) | chaîne |
| `P1` | `c`, `n_jours`, `minutes_live`, `viewers_moyens`, `p1` | chaîne |
| `P2` | `c`, `n_jours`, `messages`, `personnes_jours`, `p2` | chaîne |
| `P3` | `c`, `n_jours`, `minutes_live`, `uniques_estimes`, `viewers_moyens`, `p3` | chaîne |
| `F2` | `c`, `n_jours`, `personnes_jours`, `uniques_estimes`, `f2`, `f2_norm` | chaîne |
| `S1` | `a`, `b`, `n_jours`, `part_mediane`, `min_v`, `max_v`, `communs_mediane` | paire |
| `S5` | `a`, `b`, `n_jours`, `f_ab`, `f_ba`, `ratio_ab`, `indice`, `part_raid_max` | paire |
| `S3` (et S2) | `c`, `jmin`, `degre`, `n_chaines`, `n_solides` | chaîne ; S2 en est dérivé |
| `C1` | `c`, `n_a`, `n_b`, `moyenne_a`, `moyenne_b`, `pic_a`, `pic_b`, `c1_moyenne`, `c1_pic` (`w0` = début de A, `w1` = fin de B, `taille` = n) | chaîne |
| `C2` | `c`, `n_a`, `n_b`, `moyenne_a`, `moyenne_b`, `c2` | chaîne |
| `C5` | `c`, `n_jours`, `n_lives`, `heures`, `heures_par_jour`, `n_fin_inconnue`, `n_debut_inconnu` | chaîne |
| `I1` | `c`, `n_raids_recus`, `n_partenaires`, `n_reciproques` | chaîne |
| `I1r` | `n_paires`, `n_reciproques` | réseau |
| `I2` | `c`, `n_bilans`, `n_complets`, `n_lisibles`, `n_isoles`, `n_exploitables`, `tenue30_mediane` | chaîne |
| `I2d` | `c`, `ts`, `d`, `tenue30`, `lisible`, `ok60` (sans `epreuve`, `taille`, `w0`, `w1`, `vid`) | raid isolé |

**Les requêtes brutes** (`scripts/essais-robustesse.sql`, 15 blocs, lecture seule) reprennent le marquage des journées et les formules de `scripts/metriques-reference.sql` ; elles passent de « une chaîne, une plage » à « toutes les chaînes (ou une liste de paires), des fenêtres glissantes et des variantes » dans **une seule passe par épreuve**. Pour chaque bloc : `epreuve` = `fen`, puis `seuil`, puis `jours` (taille 7, pas 3 pour ces deux derniers) ; P3 et F2 par 5 lots de chaînes (`nb_lots` = 5, `lot` = 0 à 4), optionnels. Coût attendu (détail en tête de chaque bloc) : les rollups lus sont petits (≈ 2 300 lignes de `daily_streamer_rollup`, autant de `daily_coverage`, ≈ 14 000 de `daily_overlap_matrix`) ; seuls P3 et F2 sont lourds (≈ 9 millions de lignes de registres pour P3, ≈ 18 à 28 millions pour F2, en lots de 20 chaînes) ; S1 et S5 sont limitées aux 150 paires qui ont au moins une journée à 10 communs, S3 aux paires candidates exactes (une journée à 10 communs) ; sorties de 1 000 à 3 000 lignes par exécution, soit environ 17 000 lignes pour `fen` et 33 000 pour `seuil` et `jours` ensemble : **trop pour passer par un contexte, d'où les blocs agrégés**.

**Les blocs agrégés** (`-- @@ <ID>_AGG`, 13 blocs, à lancer en trois exécutions — ou en une seule avec les blocs `_TOUT` ci-dessous) renvoient une trentaine de lignes par exécution. Leur lecture de la base est celle du bloc brut du même nom (chaque en-tête donne l'estimation de lignes lues et de lignes intermédiaires) ; aucun produit cartésien de 100 × 100 chaînes (S1 et S5 : les 150 paires retenues ; S3 : les paires candidates exactes). `nb_lots` doit rester à 1 (un lot fausserait les rangs : le bloc le refuse par une division par zéro volontaire) ; le budget de débit disque de la base (alerte Supabase du 11/12) est ménagé par le découpage en exécutions courtes et par l'union des esquisses HyperLogLog appelée par groupe de 2 048 registres. **Blocs « tout » (à utiliser : une seule exécution par bloc).** Chaque `<ID>_TOUT` (sans commentaire, à coller tel quel) rend dans le même résultat les lignes des épreuves `fen` (tailles 5, 7 et 10), `seuil` et `jours` de `<ID>_AGG` : le test prouve que ses lignes sont celles des trois exécutions séparées concaténées (1e-9 près ; colonnes `epreuve` et `taille` inchangées). Paramètres : `d0` = 2026-11-23, `d1` = 2026-12-10, `cp_avant` = 2026-12-12, `pas` (grille de `fen`) et `pas_sj` (grille de `seuil` et `jours`, taille 7) ; défauts : `pas` 2 et `pas_sj` 3 ; `C1` et `C2` : 1 et 1 ; `S3` : 3 et 3. Les fenêtres sont la réunion des deux grilles ; les variantes ne sont calculées que sur la grille `seuil`/`jours`, la référence sur toutes (recopiée sous chaque épreuve qui l'utilise). P3 et F2 n'ont pas de bloc `_TOUT` (optionnels, lourds : voir §12.2). S3 est coupé en deux, à lancer seul chacun.

**Ordre d'exécution** (12 exécutions, du plus léger au plus lourd ; durée visée : moins de 10 secondes chacune sur 100 chaînes, d'après les lignes lues et intermédiaires, non mesurée) :

| N° | Bloc | Octets | Lignes en sortie | Lignes lues | Lignes intermédiaires |
|---|---|---|---|---|---|
| 1 | `I2d_AGG` | 2 107 | 1 | ≈ 300 (`raid_bilan`) | < 5 000 |
| 2 | `I2_TOUT` | 8 814 | ≈ 10 | ≈ 300 (`raid_bilan`) | < 5 000 |
| 3 | `I1_TOUT` | 12 962 | ≈ 30 | ≈ 500 (`raid_events`), ≈ 2 300 (couverture) | ≈ 6 000 |
| 4 | `C5_TOUT` | 13 095 | ≈ 20 | ≈ 2 300 (couverture), quelques centaines de lives | ≈ 25 000 |
| 5 | `P1_TOUT` | 13 347 | ≈ 10 | ≈ 2 300 (rollup), ≈ 2 300 (couverture), ≈ 14 000 (matrice, `cpx`) | ≈ 30 000 |
| 6 | `P2_TOUT` | 13 255 | ≈ 25 | idem | ≈ 35 000 |
| 7 | `C1_TOUT` | 15 053 | ≈ 35 | ≈ 2 300 (rollup), ≈ 2 300 (couverture) | ≈ 35 000 |
| 8 | `C2_TOUT` | 13 774 | ≈ 25 | idem | ≈ 30 000 |
| 9 | `S1_TOUT` | 14 493 | ≈ 25 | ≈ 14 000 (matrice), ≈ 2 300 (rollup), 150 paires | ≈ 150 000 |
| 10 | `S5_TOUT` | 14 946 | ≈ 20 | ≈ 14 000 (matrice), ≈ 5 000 (`daily_switches_rollup`), 150 paires | ≈ 170 000 |
| 11 | `S3_TOUT_1` (fen + jours) | 16 259 | ≈ 25 | ≈ 14 000 (matrice), ≈ 2 300 (rollup, couverture) ; paires candidates exactes ≤ 2 000 | ≈ 650 000 |
| 12 | `S3_TOUT_2` (seuil) | 15 686 | ≈ 25 | idem | ≈ 600 000 |

Nombres de lignes en sortie mesurés sur le jeu généré de 45 chaînes et 18 journées (le nombre de lignes dépend des séries, des variantes et des tailles de fenêtre, pas du nombre de chaînes) ; P1 en compte peu parce que `live_*` ne commence que le 04/12. **Optionnels, à lancer en dernier et seulement à un moment calme** : `P3_AGG` et `F2_AGG` en 5 exécutions chacun (`taille_fen` = 5, 7 puis 10, puis `seuil`, puis `jours`). Les blocs bruts et les blocs `_AGG` séparés restent disponibles (tests, contrôle).

### 12.5 Points faibles du protocole (ce que 18 journées ne permettent pas de juger)

1. **Peu de journées retenues** (12 pour le chat) : E-fen et E-ordre reposent sur quelques paires de fenêtres disjointes de 7 jours, tirées des mêmes journées donc non indépendantes ; la médiane sur les paires n'est pas un intervalle de confiance.
2. **Aucune saisonnalité ni tendance.** Une fenêtre de 5 jours n'a pas le même mélange de jours de semaine qu'une de 7 : un écart entre elles peut venir du calendrier. Un classement stable d'une semaine à l'autre ne prouve pas qu'il le reste d'un mois à l'autre.
3. **P1 et P3** (depuis le 04/12) et **C1, C2** (fenêtres de 2 n jours) ne peuvent pas être jugés sur des fenêtres disjointes aujourd'hui ; I1 et I2 manquent d'effectifs par chaîne.
4. **Chat partagé** : toutes les journées sont touchées ; les proxies `cpp` et `cpx` sont des approximations, et `exclure_cp = vrai` n'est testable qu'à partir du 26/12.
5. **Strates de 20 à 30 chaînes** : l'erreur type d'un Spearman y est d'environ 0,2.
6. **Les seuils sont des ordres de grandeur justifiés d'avance, non calibrés** : si toutes les métriques tombent dans la même classe, c'est que les seuils discriminent mal, pas que les métriques se valent. Ils ne seront pas ajustés après lecture des résultats sans décision datée de l'utilisateur.
7. **Les épreuves ne jugent pas l'exactitude** : une métrique stable peut être biaisée (seuls ceux qui écrivent sont vus, §1).
8. Les journées sans ligne de rollup (chat muet **ou** traitement manquant) sont « sans ligne », jamais zéro : une chaîne peu active disparaît de certaines fenêtres, ce qui réduit l'effectif des petites strates.

### 12.6 Statut des vérifications

- **Documentation et code** : §10 et §11 de cette étude, `scripts/metriques-reference.sql` et `scripts/test-definitions.mjs` lus ; `schema.sql` (colonnes des rollups, `hll_card`, `daily_coverage`, `raid_bilan`, `lives`) lu pour les requêtes.
- **Tests** : `node scripts/test-analyse-robustesse.mjs` : **188 vérifications, 0 échec** (données synthétiques construites à la main : un cas robuste, un conditionnel, un instable pour chaque famille d'épreuves ; valeurs manquantes, effectifs trop petits, divisions par zéro, bloc absent, ligne de commande ; lecture du schéma `resultats-s4/2`). `node scripts/test-essais-robustesse.mjs <dossier PGlite>` : **469 vérifications, 0 échec** (chaque bloc brut de `essais-robustesse.sql` rejoué sur le jeu d'essai de §11.7 et comparé aux requêtes de référence, variantes et lots compris ; **preuve d'équivalence des blocs agrégés** : sur ce jeu et sur un jeu généré de 45 chaînes et 18 journées, chaque statistique d'un bloc `_AGG` est égale à 1e-9 près à celle que le script calcule à partir des lignes brutes, y compris Spearman, top 10, signe, strates, E-seuil, E-jours, E-dispo, E-retrait et les verdicts complets ; une mutation de la requête fait échouer le test ; **les blocs `_TOUT` rendent les mêmes lignes que les exécutions `_AGG` séparées concaténées**, sur les deux jeux). Le test des définitions (`node scripts/test-definitions.mjs`) reste à **190 vérifications, 0 échec** : `metriques-reference.sql` n'a pas changé. **Aucun résultat réel n'a été produit ni lu.**
- **Non vérifié** : aucune requête sur la base réelle ; le temps d'exécution et le débit disque des blocs bruts et agrégés (surtout P3, F2, S3, S1 et S5) sur 100 chaînes ; P3 et F2 en version agrégée ne sont comparés que sur le jeu d'essai de §11.7 (2 chaînes à esquisses), pas sur le jeu généré ; les nombres de journées retenues cités en 12.1 (déduits de §10.4 et §10.7) ; les nombres de lignes renvoyées (estimations). PGlite n'est pas Supabase.
- *[Note du 12/12 : ce statut est celui du protocole, avant les essais. « Aucun résultat réel n'a été produit ni lu » n'est plus vrai : les essais réels sont en §12.7, la relecture et les nouveaux comptes de tests en §12.8.]*

### 12.7 Essais réels (11/12/2026, lecture seule, résumés quotidiens seulement) : état d'avancement

Les 12 exécutions du §12.4 ont été lancées **dans l'ordre, du plus léger au plus lourd** ; **les 12 sont faites** (résultats archivés hors dépôt : `overlap-archives/s4-2026-12-11/`, un fichier `res_<bloc>.json` par bloc, clés nulles omises). **P3 et F2 ne seront pas lancés** (décision de l'utilisateur, 11/12 : « S3 seul suffit ») ; ils restent « non jugeables ». **Aucun verdict n'est définitif** : il sera rendu par la relecture contradictoire (Opus) une fois tous les blocs exécutés, avec `scripts/analyse-robustesse.mjs` et les seuils du §12.3 (non modifiés). Les verdicts du tableau ci-dessous sortent du script sur les 12 blocs exécutés (P3 et F2 : « non jugeable », blocs non lancés) ; ils sont **provisoires** et montrent seulement où l'on va.

| N° | Bloc | État | Constat brut |
|---|---|---|---|
| 1 | `I2d_AGG` | **fait** | 36 chaînes avec au moins 5 raids isolés ; retirer un raid déplace la médiane de la tenue à 30 min de 0,023 point (médiane des chaînes) |
| 2 | `I2_TOUT` | **fait** | 61 chaînes-fenêtres à au moins 5 raids exploitables ; écart de fenêtre à fenêtre : 0,039 (5 j, 11 chaînes) et 0,042 (7 j) en points ; le seuil de doublon (30, 60, 90 s) ne change aucune valeur (écart 0 sur 61 cellules). *[Précisé le 12/12, §12.8 : à 7 jours, 8 chaînes seulement, sous l'effectif de 10 ; le verdict de E-fen repose sur les fenêtres de 5 jours.]* |
| 3 | `I1_TOUT` | **fait** | **I1 par chaîne : aucune épreuve évaluable** (aucune chaîne-fenêtre n'atteint 5 partenaires de raids ; 3 chaînes-fenêtres en ont au moins 3). I1r (réseau) : 1 seule unité par fenêtre, écart de fenêtre à fenêtre de 2 sur la part de paires réciproques, variation de 0,48 sous couverture à 90 % : **instable** par les règles du §12.3. *[Corrigé le 12/12, §12.8 : le texte disait « effectif minimum non atteint » et « non jugeable » ; or l'effectif d'une valeur de réseau est de 3 paires de fenêtres (atteint : 3 à 7 jours, 10 à 5 jours) et de 3 cellules pour E-seuil (atteint : 4). « 3 en ont au moins 3 » comptait des chaînes-fenêtres, pas des chaînes.]* |
| 4 | `C5_TOUT` | **fait** | heures de live par jour, 100 chaînes : écart de fenêtre à fenêtre 0,47 (7 j) et 0,49 (5 j), 0,45 à 0,67 selon les terciles ; classement ρ 0,70 (7 j), top 10 0,40 ; les seuils de couverture et les journées marquées déplacent peu (≤ 0,06) |
| 5 | `P1_TOUT` | **fait** | E-fen et E-ordre **non évaluables** (`live_*` depuis le 04/12 : aucune paire de fenêtres disjointes) ; E-seuil, E-jours : écarts ≤ 0,02, Spearman ≥ 0,99 ; 240 chaînes-fenêtres, seuil de 10 minutes de live sans effet |
| 6 | `P2_TOUT` | **fait** | écart de fenêtre à fenêtre 0,13 (7 j, 43 chaînes, **0 paire conforme au §11**) ; ρ 0,68, top 10 0,70 ; tercile 1 (1 à 363 viewers actifs moyens) instable ; seuils de couverture et de viewers actifs, chat partagé (`cpx`) et journées marquées sans effet (≤ 0,02) ; 34 chaînes-fenêtres à 7 journées, 90 à 5. *[Corrigé le 12/12, §12.8 : « 34 chaînes » et « 90 » comptent des chaînes-fenêtres de la grille `seuil` (4 fenêtres de 7 jours), pas des chaînes.]* |
| 7 | `C1_TOUT` | **fait** | écarts de 0,07 à 0,09 (7 j, fenêtres voisines), ρ 0,76 à 0,78, signe 0,81 à 0,83 ; tercile 2 instable |
| 8 | `C2_TOUT` | **fait** | écart 0,15 (7 j), ρ 0,88 à 7 j (seulement 6 paires de fenêtres voisines, aucune par tercile pour les strates 1 à 3), 0,51 à 5 j (aucune paire conforme) ; journées marquées : écart 0,05 ; 100 chaînes-positions à 4 journées, 0 à 6. *[Corrigé le 12/12, §12.8 : « 100 chaînes » comptait des cellules chaîne × position de la grille `seuil` ; 25 chaînes seulement sont évaluables à 7 jours. L'écart des journées marquées (0,054) dépasse 0,05 : E-jours est conditionnelle.]* |
| 9 | `S1_TOUT` | **fait** | écart de fenêtre à fenêtre **0,30** (7 j) mais classement des paires stable (ρ 0,86, top 10 0,90, sur **une seule** paire de fenêtres) ; strates 1 et 2 : 4 et 5 paires de chaînes, sous l'effectif de 8 ; seuils et règles de jours sans effet sur la valeur (≤ 0,05) *[précisé le 12/12, §12.8 : le texte disait « strates 1 et 2 sans paire de fenêtres »]* |
| 10 | `S5_TOUT` | **fait** | écart 0,26 (7 j) ; ρ 0,44, top 10 0,50, signe 0,76 ; strates instables ; règles de jours : écarts ≤ 0,01, mais le classement change avec les journées marquées (ρ référence-variante 0,83 : E-jours conditionnelle) *[corrigé le 12/12, §12.8 : le ρ de 0,83 était omis]* |
| 11 | `S3_TOUT_1` (fen + jours) | **fait** | S3 centralité, fenêtres de 5 jours seulement (aucune de 7 ou 10 jours évaluable ; *[précisé le 12/12, §12.8 : avec la grille de pas 3, la seule paire disjointe de 7 jours commence le 23/11, fenêtre qui n'a que 3 journées retenues pour le chat ; l'absence vient donc de la grille autant que des données]*) : écart 0,86 sur 45 chaînes, **0 paire conforme au §11** ; ρ 0,57 (min 0,36) sur 3 paires de fenêtres, top 10 0,58 ; S2 (densité du réseau) : 3 fenêtres, écart 0,085 ; chat partagé (`cpp`, `cpx`) et journées marquées : S3 écart 0,00, ρ ≥ 0,92 ; S2 écart ≤ 0,08 |
| 12 | `S3_TOUT_2` (seuil) | **fait** | seuil de **communs de la paire solide** (20 → 10 et 30) : S3 écart 0,40 (ρ 0,90), S2 0,51 et 0,25 ; journées de la paire (± 2) : S2 0,25, S3 ρ 0,85 à 0,92 ; viewers actifs et couverture sans effet sur S3. *[Corrigé le 12/12, §12.8 : sur S2, les viewers actifs déplacent la densité de 0,06 et 0,08 (robuste, mais pas nul) et la couverture à 90 % la déplace de 0,32 sur 2 fenêtres en perdant la troisième (sous l'effectif de 3 cellules : non évalué). « Journées de la paire − 2 » donne 0,2508, juste au-dessus de 0,25 : instable aussi.]* |
| option | `P3_AGG`, `F2_AGG` | **abandonnés** | décision de l'utilisateur (11/12) |

**Verdicts provisoires du script (12 blocs, sans P3 ni F2)** : **conditionnelle** : P1 (E-fen et E-ordre non évaluables), P2, C1, C2, I2 ; **instable** : S5, C5, I1 (par chaîne : effectifs, voir plus haut), **S3 et S2** (sensibles au seuil de communs de la paire solide, 20 ; pour S3 s'ajoutent des fenêtres de 5 jours sans paire conforme) ; **instable (provisoire)** : S1 (aucune paire de fenêtres conforme au §11) ; **non jugeable** : P3, F2 (non lancés). Aucun verdict « robuste ». Lecture : les seuils de couverture, de viewers actifs et les règles de jours ne déplacent presque rien (écarts nuls ou ≤ 0,08), mais l'instabilité vient des fenêtres et, pour S2 et S3, du seuil de communs, comme le §12.5 le laissait attendre ; **18 journées ne permettent pas de trancher** pour P1, C1 et C2 (fenêtres disjointes insuffisantes). P3 et F2 (HyperLogLog) n'ont pas été mesurés : aucune métrique mesurée ici ne porte d'HyperLogLog.

*[Corrigé le 12/12, §12.8. (1) I1 n'est pas instable « par chaîne » : I1 par chaîne n'a aucune épreuve évaluable (aucun chiffre possible) ; l'instabilité vient d'I1r (réseau), sur 0 à 2 paires réciproques par fenêtre. (2) La lecture « les règles de jours et les seuils de couverture ne déplacent presque rien » vaut pour les **valeurs** de P1, P2, S1, S3, C1, C5, pas partout : la couverture à 90 % déplace I1r de 0,48 ; les journées marquées changent le classement de S5 (ρ 0,83) et la valeur de C2 (0,054, conditionnelle). Surtout, elle ne dit rien de ce qui **reste affichable** : la couverture à 90 % retire 34 à 48 % des cellules chaîne × fenêtre (P1, P2, S1, S3, S5, C2), et écarter les journées marquées en retire 25 % pour C5 et 50 % pour C1. Les verdicts provisoires ci-dessus sont reproduits à l'identique par la relecture ; les verdicts définitifs et leurs conditions sont en §12.8.]*

**Limites de ce passage** : les résultats ont été copiés **à la main** de la réponse de l'outil vers les fichiers d'archive (longueur contrôlée, pas de relecture chiffre à chiffre) ; à recontrôler par la relecture contradictoire. Le script a tourné sur ces fichiers (`resultats-s4/2`, 12 blocs) ; la sortie complète n'est pas versionnée. *[Contrôlé le 12/12, §12.8 : les 12 fichiers sont identiques aux réponses brutes de l'outil, 1 711 valeurs comparées par programme, 0 écart.]*

**Méthode d'exécution retenue** : le texte SQL de chaque bloc `_TOUT` (9 à 16 Ko) est collé tel quel dans un appel de lecture seule, un bloc par appel, par un sous-agent (les blocs 5 à 10 en 5 minutes, aucune erreur ni délai dépassé) ; résultat archivé dans `overlap-archives/s4-2026-12-11/` avant le suivant. S3 : deux blocs lancés seuls, environ 2 minutes en tout, sans erreur ni délai dépassé.

### 12.8 Relecture contradictoire et verdicts (12/12/2026)

**But et cadre.** Chercher à démolir les résultats du §12.7 avant d'en tirer des verdicts. **Aucun accès à la base** pendant la relecture ; les seuils du §12.3 ne sont pas modifiés (ceux qui paraissent mal posés sont en point 6, à arbitrer).

**1. Les chiffres archivés sont ceux que la base a rendus.** Les réponses brutes de l'outil ont été retrouvées dans les transcriptions locales des trois sessions qui ont lancé les blocs (I2d, I2 et I1 ; C5 ; P1 à S5 ; S3). Une comparaison par programme (script jetable, hors dépôt) des 12 fichiers `res_*.json` avec ces réponses donne **184 lignes, 1 711 valeurs, 0 écart** (aucune ligne manquante ni en trop). Le texte SQL exécuté est **identique**, commentaires et espaces mis à part, aux 12 blocs de `scripts/essais-robustesse.sql`, inchangé depuis sa version du 11/12. Limite : cela prouve que la copie est fidèle à la réponse de l'outil, pas que la base n'a pas changé depuis ; aucune requête n'a été relancée.

**2. Ce qui a été relancé.** `analyse-robustesse.mjs` sur les 12 fichiers réunis en un `resultats-s4/2` (blocs S3_TOUT_1 et S3_TOUT_2 concaténés sous `S3_AGG`) : il reproduit **à l'identique** les verdicts provisoires du §12.7. Tests : `test-analyse-robustesse.mjs` **197 vérifications, 0 échec** (188 avant, 9 ajoutées ici) ; `test-essais-robustesse.mjs` **469, 0 échec** et `test-definitions.mjs` **190, 0 échec**, avec le PGlite 0.6.3 déjà installé hors dépôt (`C:\Users\User\AppData\Local\Temp\io1-pglite`).

**3. Fidélité du script et des requêtes.**
- **Conforme au §12.3** : seuils S-1 à S-7 et bornes incluses, effectifs minimum, plancher ρ < 0,40, plafonds (E-jours, E-seuil volume, fenêtres voisines de C1 et C2), règle des strates, règle 3 (épreuve obligatoire non faite : plafond « conditionnelle »), « non jugeable » sans épreuve évaluable.
- **Requêtes** : la chaîne de preuves tient sur les jeux d'essai (blocs `_TOUT` = blocs `_AGG` = calcul du script sur les lignes brutes ; blocs bruts = `metriques-reference.sql` ; référence = calcul à la main). Elle n'est pas vérifiable sur les données réelles sans la base.
- **Deux défauts du script, corrigés** (chacun avec un test qui échoue sans la correction) :
  1. « Instable (provisoire) » se décidait sur **n'importe quelle** épreuve E-fen ou E-ordre ayant des fenêtres conformes, même robuste et non limitante, et ignorait la conformité des strates. Il se décide maintenant sur les séries et strates **instables des épreuves limitantes** (règle 4 du §12.3). **Aucun verdict réel ne change** (S1 reste provisoire ; S5 et C5 reposent sur des fenêtres conformes ; S2, S3 et I1 sont limités par E-seuil).
  2. La condition de E-taille déclarait « non affichée » **toute** strate non robuste, conditionnelles comprises : pour P2 et C1, cela interdisait les trois strates, donc toutes les chaînes, en contradiction avec le verdict « conditionnelle ». Seule une strate **instable** est désormais « non affichée ». **Effet réel** : texte des conditions de P2 (tercile 1 seulement), C1 (tercile 2 seulement) et C2 (aucune strate) ; verdicts inchangés.
- **Écarts entre le protocole et ce qui a été exécuté** (non corrigeables sans la base) :
  - Le rejeu de S2 et S3 **sur la période entière avec 7 journées minimum** (§12.2, « Particularités ») n'a pas été lancé : tous les chiffres de S2 et S3 reposent sur 3 ou 4 journées minimum (fenêtres allégées), aucun sur la définition du §11.
  - S3 ne pouvait pas être jugé sur 7 jours : avec la grille de pas 3, la seule paire disjointe de 7 jours commence le 23/11, fenêtre à 3 journées retenues pour le chat.
  - À 7 jours, E-fen et E-ordre de P2, S1 et S5 reposent sur **une seule paire de fenêtres** (une comparaison par unité) : la « médiane sur les paires » est une valeur unique.
  - `n0`, `n_bas`, `n_haut` (E-seuil, volume) comptent des **cellules chaîne × fenêtre**, pas des chaînes (le §12.4 dit « unités »).
  - Aucune épreuve ne juge l'effet du seuil de couverture ni de la règle des journées marquées sur **ce qui reste affichable** : E-seuil (volume) ne couvre que les seuils de volume.

**4. Erreurs du §12.7, corrigées sur place et signalées** : I1r déclaré « non jugeable, effectif minimum non atteint » alors qu'il est évaluable et instable ; I1 attribué à l'instabilité « par chaîne » alors qu'I1 par chaîne n'a aucune épreuve évaluable ; « 34 chaînes », « 100 chaînes », « 3 en ont au moins 3 » qui comptaient des chaînes-fenêtres ; C2 : écart des journées marquées de 0,054, au-dessus de 0,05 ; S5 : ρ de 0,83 sous la règle des journées marquées, omis ; S1 : strates 1 et 2 sous l'effectif (4 et 5 paires), pas « sans paire de fenêtres » ; S2 : couverture et viewers actifs « sans effet » inexact ; I2 : verdict de E-fen pris sur 5 jours (8 chaînes à 7 jours) ; lecture générale « les règles de jours ne déplacent presque rien », vraie pour les valeurs de la plupart des métriques mais fausse pour I1r, S5 (classement), C2 et pour le nombre de cellules affichables. Les mentions « 0 paire conforme au §11 » (P2, S1, S3) sont **exactes** : une seule fenêtre de 7 jours (02 au 08/12) atteint 7 journées retenues. Au §12.6, « aucun résultat réel n'a été produit ni lu » est daté (protocole) : signalé.

**5. Verdicts définitifs** (seuils du §12.3 non modifiés ; « afficher » = ce que S5 a le droit de montrer)

| Métrique | Verdict | Ce qui le décide | Permis | Interdit |
|---|---|---|---|---|
| P1 · part qui écrit chaque minute | **conditionnelle** (règle 3 : E-fen et E-ordre non faits) | `live_*` trop récentes : aucune paire de fenêtres disjointes. Valeur insensible à la couverture (0,016, ρ 0,99), aux journées marquées, au chat partagé (`cpx`) et au seuil de 10 minutes | la valeur d'une période, avec son nombre de journées et la mention « stabilité dans le temps non mesurée » | tout classement et toute comparaison de deux périodes (aucune épreuve ne les soutient) |
| P2 · messages par viewer actif | **conditionnelle** | écart 0,13 entre deux semaines (43 chaînes), ρ 0,68, top 10 0,70 ; tercile 1 instable (ρ 0,26 sur 10 chaînes ; la valeur y est stable, 0,07) ; seuil de 7 journées : 34 cellules contre 90 à 5 | la valeur avec sa période et au moins 7 journées ; le seuil et le nombre de chaînes écartées ; un classement « indicatif » | le classement pour les chaînes de 363 viewers actifs moyens ou moins ; présenter l'écart entre deux semaines comme un changement |
| P3, F2 | **non jugeable** (blocs non lancés, décision du 11/12) | — | si S5 les montre : « estimé », la période, sans classement | toute mention de stabilité |
| S1 · part en commun d'une paire | **instable (provisoire)** | valeur : 0,30 entre deux semaines, 0,52 sur 5 jours, 0 paire conforme au §11 ; le classement tient (ρ 0,86, top 10 0,90) mais sur une seule paire de fenêtres | la valeur d'une période seule (S5 décide) | classement des paires, comparaison de deux périodes ; à rejuger dès deux fenêtres de 7 journées propres (12 au 25/12, lisible le 26/12) |
| S5 · flux dirigés | **instable** | ρ 0,44 (7 j) et 0,38 (5 j), top 10 0,50, signe 0,76, écart 0,25 point, sur fenêtres conformes | les flux d'une période, décrits comme tels | classement des asymétries, « A alimente B » présenté comme durable, comparaison de périodes |
| S2 · densité | **instable** | seuil de communs (20 → 10 : 0,51) et journées de la paire (− 2 : 0,2508) ; à seuils fixes, la densité tient d'une fenêtre à l'autre (0,085, 3 paires de fenêtres de 5 jours) ; jamais mesurée à 7 journées minimum | la densité d'une période avec ses seuils (S5 décide) | comparaison de périodes (règle « instable » ; voir point 6.1) ; une densité sans ses seuils |
| S3 · centralité | **instable** | ρ 0,57 (min 0,36) sur 3 paires de fenêtres de 5 jours non conformes, écart 0,86 ; seuil de communs : valeur 0,40 (le classement tient, ρ 0,90) | le nombre de voisines d'une période, avec ses seuils | classement « chaînes les plus centrales », comparaison de périodes |
| C1 · variation des viewers moyens et du pic | **conditionnelle** (plafond : fenêtres voisines) | coupures décalées de 1 à 3 jours : écart 0,07 à 0,09, ρ 0,76 à 0,78, signe 0,81 à 0,83 ; sur 5 jours, instable (ρ 0,45 à 0,57, signe 0,68) ; tercile 2 instable ; aucune paire de périodes disjointes | blocs d'au moins 7 jours, dates des deux blocs, seuil de 4 journées par bloc et chaînes écartées, classement « indicatif » | blocs de 5 jours ; le tercile 2 (371 à 1 241 viewers actifs moyens) ; « en hausse » ou « en baisse » comme un fait établi (une chaîne sur cinq change de signe quand la coupure bouge de 1 à 3 jours) |
| C2 · variation des viewers actifs | **conditionnelle** (plafond), sur la variante sans exclusion du chat partagé | écart 0,148 (borne 0,15), ρ 0,88 sur 6 paires de positions voisines ; 5 jours instable ; journées marquées 0,054 ; tercile 2 non évaluable (7 chaînes). La définition du §11 (`exclure_cp` vrai) ne donne aucun chiffre avant le 26/12 : **non jugée telle que définie** | comme C1, avec la mention des journées marquées | comme C1 ; transposer ce verdict à la définition du §11 avant de l'avoir rejugée |
| C5 · heures de live | **instable** | écart 0,47 entre deux semaines (100 chaînes, 300 paires conformes), les trois terciles instables, ρ 0,70, top 10 0,40 | les heures d'une période, décrites comme celles de cette période | classement, « rythme habituel », comparaison de périodes |
| I1 · réciprocité des raids | **instable** (par I1r) | I1 par chaîne : aucun chiffre possible (aucune chaîne-fenêtre à 5 partenaires) ; I1r : part médiane 0,08, soit 0 à 2 paires réciproques par fenêtre, écart 2 et couverture 0,48 | les comptes (« N des M chaînes qui l'ont raidée ») | une part ou un classement |
| I2 · bilan à 30 min | **conditionnelle** (seuil de volume) | 0,039 point entre fenêtres de 5 jours (11 chaînes ; 8 à 7 jours, sous l'effectif) ; doublon sans effet ; retirer un raid déplace la médiane de 0,023 point ; valeur typique + 0,024 | la médiane avec le nombre de raids exploitables et le seuil de 5 (61 cellules ; 37 à 8 raids, 104 à 3) ; « à peu près au niveau d'avant » | classement (jamais testé) ; « hausse » ou « baisse » (les écarts ont la taille de la valeur : point 6.2) |

Aucune métrique n'est robuste. Lecture d'ensemble : sur 18 journées, **la valeur et le classement d'une chaîne changent d'une semaine à l'autre plus que les seuils ou les règles de jours ne les changent** ; les seuils de couverture et les journées marquées décident surtout de **ce qui reste affichable**.

**6. Points à arbitrer par l'utilisateur** (aucun seuil n'est modifié ici)

**Arbitrés par l'utilisateur le 12/12** (`SUIVI.md` §4, D12-3), pour la restitution S5 : (1) seuils inchangés, S2 reste instable ; (2) I2 : ni « hausse » ni « baisse » ; (3) nombre de journées écartées affiché avec le chiffre ; (4) C1, C2 : aucun classement « plus forte hausse » avant le 09/01/2027 ; (5) P1 : ni classement ni comparaison de périodes ; (6) une seule séance de rejugement à partir du 26/12. Les points ci-dessous restent tels qu'ils ont été posés.
1. **Un seuil qui fait partie de la définition peut-il rendre une métrique instable ?** La densité du réseau (S2) reste stable d'une période à l'autre si l'on garde les mêmes seuils, mais elle change de moitié si l'on divise par deux le minimum de spectateurs communs qui fait une « paire solide ». La règle actuelle la déclare donc instable, et elle ne peut plus être comparée d'une période à l'autre, alors que c'est justement cette comparaison qui a tenu. Option : traiter ces seuils comme les règles de jours, c'est-à-dire plafonner le verdict à « conditionnelle » avec l'obligation d'afficher le seuil. S2 deviendrait conditionnelle ; S3 resterait instable, à titre provisoire, à cause de ses fenêtres.
2. **Le bilan des raids (I2) est jugé en points absolus, alors que sa valeur est proche de zéro.** La médiane typique est de + 2,4 %, et retirer un seul raid la déplace de 2,3 points : le signe n'est pas fiable, et pourtant l'épreuve est « robuste » au seuil de 5 points. Option : ajouter une épreuve de signe ou un écart relatif pour I2 (verdict au mieux « conditionnelle »). Sinon, ne jamais afficher de « hausse » ou de « baisse ».
3. **Aucune épreuve ne mesure combien de chaînes disparaissent.** Passer le seuil de couverture de 80 % à 90 % ne change presque aucune valeur, mais retire 34 à 48 % des cellules chaîne × fenêtre. Écarter les journées marquées en retire 25 % (heures de live) à 50 % (variation des viewers). Option : l'écrire comme une règle d'affichage de S5 (montrer le nombre de journées écartées) plutôt que comme un verdict.
4. **Pour les variations (C1, C2), « conditionnelle » est un plafond, pas une preuve.** On n'a pu comparer que des coupures décalées de 1 à 3 jours, et sur 5 jours le résultat est instable. Option : n'afficher aucun classement de « plus forte hausse » tant qu'on n'a pas deux couples de blocs de 7 jours propres, soit 28 journées à partir du 12/12, lisibles le 09/01/2027.
5. **Part qui écrit chaque minute (P1) : « conditionnelle » sans aucune épreuve dans le temps.** La relecture en tire « ni classement ni comparaison de périodes » jusqu'au rejugement. À confirmer.
6. **Rejugements à dater** : S1, la définition propre de C2 et la vraie règle du chat partagé à partir du 26/12 ; P1 quand deux fenêtres disjointes de 7 jours à `live_*` existeront ; S2 et S3 sur la période entière avec 7 journées minimum, lançable tout de suite. Chacun demande une séance de lecture seule (N2).

**7. Contrôles qui demandent la base (non faits)** : le rejeu de S2 et S3 à 7 journées minimum (point 6.6) ; les journées retenues réelles par chaîne et par fenêtre (pour savoir quelles deux semaines portent les comparaisons à 7 jours de P2, S1 et S5) ; la part des écarts de C5 due aux chaînes sans live sur l'une des deux fenêtres (bloc brut `C5`, épreuve `fen`), qui distinguerait une absence d'un vrai changement de rythme.

**8. Statut des vérifications.** Fait : comparaison par programme archive contre réponse brute et SQL exécuté contre SQL versionné ; trois suites de tests ; relecture du script contre le §12.3 et du tableau du §12.7 contre les fichiers. Non fait : aucune requête sur la base (interdite pendant la relecture) ; P3 et F2 non mesurés ; l'équivalence des requêtes avec le §11 n'est prouvée que sur les jeux d'essai.
