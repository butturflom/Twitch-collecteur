# Audit exhaustif des analyses, métriques et calculs d'Overlap

> **Archive : photo du code au 29/11/2026, à ne pas mettre à jour.** La référence des calculs est `CALCULS.md`.
> Seul le chapitre 9 a été contrôlé : E1 à E3 corrigés dans le rapport mensuel et E6 ajouté à `CALCULS.md` le 29/11, E4 retiré (fausse alerte), E5 à mesurer, E7 laissé tel quel. Les fiches des chapitres 2 à 8 n'ont pas été relues.

Document de référence. Il décrit chaque analyse, indicateur, rapport et calcul que l'application et ses outils produisent, à partir du code du dépôt. Il est destiné à la relecture, à la vérification et à la maintenance : chaque fiche dit où se trouve le calcul, à quoi il sert, ce qu'il lit, comment il le calcule, ce qu'il produit et de quoi il dépend.

| Élément | Valeur |
|---|---|
| Date de l'audit | 29 novembre 2026 |
| Commit de référence | `0138978` (branche `main`, après les PR #105 et #106) |
| Collecteur | `collecteur.mjs`, version 1.6.14 (copie Docker `collecteur/` en 1.6.13) |
| Tableau de bord | `app/package.json`, version 2.0.20 |
| Base | `schema.sql` au commit de référence (fonctions, rollups, `raid_bilan`) |
| Document précédent | `CALCULS.md` (audit R1 du 27/11 et ses mises à jour) |

## Table des matières

- [Table des matières](#table-des-matières)
- [1. Périmètre, méthode et conventions](#1-périmètre-méthode-et-conventions)
- [2. Collecteur (`collecteur.mjs`, version 1.6.14)](#2-collecteur-collecteurmjs-version-1614)
- [3. Base de données (`schema.sql` et fichiers annexes)](#3-base-de-données-schemasql-et-fichiers-annexes)
- [4. Moteur de calcul du tableau de bord (`app/src/legacy/legacy.js`)](#4-moteur-de-calcul-du-tableau-de-bord-appsrclegacylegacyjs)
- [5. Vue d'ensemble et onglets (calculs de `legacy.js`)](#5-vue-densemble-et-onglets-calculs-de-legacyjs)
- [6. Calculs de la couche React (`app/src/lib`, `app/src/components/rosters`)](#6-calculs-de-la-couche-react-appsrclib-appsrccomponentsrosters)
- [7. Calculs des composants React (`app/src/components`)](#7-calculs-des-composants-react-appsrccomponents)
- [8. Rapport mensuel et outils de la racine](#8-rapport-mensuel-et-outils-de-la-racine)
- [9. Écarts, incohérences et points à traiter](#9-écarts-incohérences-et-points-à-traiter)
- [10. Index des analyses](#10-index-des-analyses)

---

## 1. Périmètre, méthode et conventions

### 1.1 Ce qui est couvert

- **Collecte** : `collecteur.mjs` (766 lignes) : chaque mesure envoyée à la base, avec son déclencheur et sa règle.
- **Base** : `schema.sql` (tables brutes, rollups quotidiens, esquisses HyperLogLog, historique des lives, bilan des raids, fonctions de lecture, politiques d'accès), `schema_phase2_indexes.sql`, `scripts/cron_rollup.sql`.
- **Moteur** : `app/src/legacy/legacy.js` (2 734 lignes au commit d'origine, plus les 27 lignes du bilan des raids au commit de référence) : tous les calculs des deux modes, « Ce navigateur » et « Collecteur ».
- **Pont** : `app/src/legacy/bridge.ts` (types et stores ; aucun calcul propre).
- **Couche React** : `app/src/lib/*.ts` (formats, rythme, dates, univers, chevauchement, rapports, exports) et `app/src/components/**` (calculs d'affichage, seuils, médianes, classements).
- **Rapports et outils** : `scripts/rapport-mensuel.mjs`, `app/src/components/rosters/roster-report.ts`, `calculate_limit.mjs`, `test_charge.mjs`, `diagnostic_phase1.mjs` (et sa variante `.js`), `oublier.mjs`, `applique_indexs.js`, et les autres scripts listés au chapitre 8.

### 1.2 Ce qui est exclu, et pourquoi

- **Dessin et animation de la Carte** (orbites, comètes, rotation, perspective, teintes des planètes) : ce sont des représentations ; aucune valeur n'en sort. Seules les grandeurs qui influencent le contenu (qui est sur la carte, à quelle distance, avec quel lien) sont documentées (chapitre 4, fiches 4.43 à 4.53).
- **Pages d'accueil et intro** (`components/landing/`, `components/intro/`) : aucun calcul.
- **Données de démonstration** (`app/src/dev/demo.ts`) : données fictives pour tester l'interface ; elles ne sont pas des analyses.
- **Styles, bibliothèques d'interface** (`components/ui/`) : aucun calcul d'analyse.
- **Ancien dossier `archives/`** : historique, non utilisé par le code.
- **Opérations sans calcul** (sauvegarde, import, réglages, déploiement) : listées pour mémoire (fiche 5.29 et chapitre 8).

### 1.3 Méthode

1. Lecture de chaque fichier de calcul, en entier pour les fonctions de calcul, et par recherche ciblée pour les composants (sommes, tris, rapports, seuils).
2. Pour chaque analyse : le nom donné à l'écran ou dans le fichier, l'emplacement, puis la règle telle qu'elle est écrite dans le code (et non telle qu'elle est décrite dans la documentation).
3. Comparaison des fonctions dupliquées entre fichiers, par découpage en instructions : `classify` et `analyseText` (collecteur et moteur), empreinte des pseudos (collecteur et `oublier.mjs`), `overlap-days.ts` et `rapport-mensuel.mjs`, `build_lives` et `liveRuns`, `rhythmOf` et le rapport mensuel. Les écarts relevés sont au chapitre 9.
4. Aucune requête n'a été envoyée à la base pour cet audit, et aucun chiffre n'a été recalculé : les valeurs citées viennent de `CALCULS.md` ou sont indiquées comme telles.

### 1.4 Conventions de lecture

Chaque analyse est une **fiche**, avec les rubriques suivantes :

- **Emplacement** : fichier, fonction et lignes de la référence.
- **Objectif** : à quel besoin elle répond.
- **Entrées** : tables, variables, flux.
- **Règles** : formule, filtres, cas limites, conditions.
- **Sorties** : format produit (valeur, tableau, courbe, texte, export).
- **Dépendances** : analyses préalables.
- **Limites** (quand il y en a) : ce que la mesure ne permet pas de dire.

Les numéros de fiche suivent la hiérarchie : chapitre, puis sous-chapitre. Les renvois (« fiche 3.12 ») pointent vers ces numéros.

**Lignes de code** : les numéros de `legacy.js` avant la ligne 2 690 et ceux de `collecteur.mjs` sont valables pour le commit de référence. Les fonctions de `schema.sql` placées après la ligne 270 ont été décalées par l'ajout de la table `raid_bilan` : retrouver une fonction par son nom (`grep -n "function nom"`) est plus sûr que le numéro.

**Vocabulaire** : « viewers » = nombre annoncé par Twitch (relevé de l'API) ; « viewers actifs » = personnes distinctes qui ont écrit au moins un message ; « passage » = un viewer actif qui écrit chez une autre chaîne suivie moins de 3 heures après son message précédent ; « migration » = le même passage vu comme un trajet entre deux chaînes.

**Fuseau et jours** : tous les jours, heures et périodes sont calculés en heure de Paris (`Europe/Paris`), quel que soit le fuseau de l'ordinateur.

---

## 2. Collecteur (`collecteur.mjs`, version 1.6.14)

Le collecteur fait le calcul à la source : il transforme le chat et l'API Twitch en compteurs agrégés avant tout envoi. Ce qu'il produit ici est la matière première de toutes les analyses du tableau de bord. Les fiches ci-dessous suivent l'ordre du fichier.

Note de version : `collecteur/collecteur.mjs` (copie utilisée par l'image Docker) est en 1.6.13 et compte 828 lignes ; la racine (1.6.14, 766 lignes) fait foi, comme l'indique `DOCKER.md`. Les fiches décrivent la racine.

---

### 2.1 Pseudonymisation des viewers : `hashUser`

- **Emplacement** : `collecteur.mjs`, ligne 82 (`const hashUser`).
- **Objectif métier** : permettre de compter les personnes distinctes (viewers actifs, trajets, croisements) sans jamais stocker de pseudo.
- **Données d'entrée** : pseudo Twitch en minuscules (`tags.login` ou préfixe IRC), clé `cfg.sel` (16 octets aléatoires créés une fois, gardés dans `config.json`, lignes 40-45).
- **Règle de calcul** : `SHA-256(sel + ':' + pseudo)`, encodé en base64url, tronqué aux 12 premiers caractères.
- **Cas limites** : le sel ne change jamais ; si `config.json` est perdu, les empreintes ne se recoupent plus avec la base. Le même pseudo a donc toujours la même empreinte sur une installation donnée.
- **Sortie** : chaîne de 12 caractères, stockée dans `presence.u`, `switches.u`, `minutes` (ensemble des auteurs, comptés seulement).
- **Dépendances** : aucune. Tout le reste part de cette empreinte.
- **Ne pas confondre** : le tableau de bord en mode « Ce navigateur » utilise un autre hachage (`cyrb53`, `legacy.js` ligne 134-135), donc les empreintes locales et celles de la base ne se recoupent pas.

### 2.2 Exclusion des bots : `isBot`, `BOTS`

- **Emplacement** : `collecteur.mjs`, lignes 83-86.
- **Objectif** : ne pas compter les bots connus ni les bots maison comme des viewers.
- **Données d'entrée** : pseudo, tags IRC (`mod`, `badges`).
- **Règle** : vrai si le pseudo est dans la liste `BOTS` (28 noms, dont `nightbot`, `streamelements`, `fossabot`, `supibot`), ou si le pseudo finit par `bot` **et** que le viewer est modérateur, VIP ou diffuseur (badges `moderator`, `vip` ou `broadcaster`).
- **Cas limites** : un viewer nommé « abbot » ou « talbot » reste compté. Un bot maison non modérateur reste compté.
- **Effet** : un message de bot n'entre dans aucun compteur (`onChat`, ligne 267 : retour immédiat).
- **Sortie** : booléen.
- **Dépendances** : aucune.

### 2.3 Analyse du texte des messages : `analyseText`

- **Emplacement** : `collecteur.mjs`, lignes 90-111. Listes et expressions : `STOP` (ligne 90), `RX` (lignes 92-96), `MOODS` (ligne 97).
- **Objectif** : reconnaître emotes, humeurs, mots-clés et mots fréquents, sans jamais garder le texte.
- **Données d'entrée** : texte du message, tag `emotes` de Twitch, liste des emotes 7TV, BTTV et FFZ (`isExt`).
- **Règles** :
  1. Un message commençant par `\u0001ACTION ` (commande `/me`) perd ce préfixe.
  2. **Emotes** : (a) emotes Twitch, lues par position dans le tag `emotes` (indices de caractères Unicode, donc les emojis comptent pour un caractère) ; (b) tout mot du message présent dans les listes 7TV/BTTV/FFZ, globales ou propres à la chaîne.
  3. **Humeurs** (booléens sur le texte entier) :
     - `rire` : `md+r+`, `pt+d+r+`, `lo+l+`, `lmao+`, `x+d+`, `(a?h+a+){2,}h*`, `(h+i+){2,}`, `jpp`, `kekw`, `lul`, `lulw`, `omegalul`, `icant`, 😂, 🤣 (mot entier) ;
     - `hype` : `pog*`, `g+g+`, `let's go`, `lets go`, `insane`, `clutch`, `ez+`, `sheesh`, `incroyable`, `énorme`, `masterclass`, `ouf`, `dinguerie`, 🔥, `w` ;
     - `negatif` : `nul+`, `naze`, `sadge`, `pepehands`, `bouh+`, `rip`, `dommage`, `chiant`, `boring`, `relou`, `déçu`, `decu`, `f` ;
     - `question` : le message finit par `?`, ou contient « pourquoi », « comment » ou « c'est quoi » comme mot.
  4. **Mots** : découpage sur les espaces ; on écarte les emotes, les `@pseudo`, les URL `http(s):`. Chaque mot est mis en minuscules et débarrassé de la ponctuation de début et de fin (lettres et chiffres Unicode seulement). On garde le mot s'il fait de 3 à 25 caractères, n'est pas un nombre seul, et n'est pas dans `STOP` (173 mots vides français et anglais). Un ensemble : un mot compte une fois par message.
- **Cas limites** : `w` et `f` seuls comptent comme hype et négatif ; `rip` et `nul` peuvent prendre un sens non négatif ; le `f` de `negatif` est un mot entier. Les règles n'ont jamais été vérifiées sur un échantillon (voir CALCULS.md, tableau « Types de messages, ambiance » : précision non mesurée).
- **Sorties** : `emotes` (ensemble), `moods` (quatre booléens), `words` (ensemble) ; le texte est jeté après l'analyse.
- **Dépendances** : `isExt` (emotes externes, chapitre 2.12) ; l'ensemble `STOP` ; les expressions `RX`, qui servent aussi à `classify` (2.4).

### 2.4 Type de message : `classify`

- **Emplacement** : `collecteur.mjs`, lignes 113-141. Fenêtre des vagues : `recentByChan` (ligne 121), 15 s, 500 messages au plus par chaîne.
- **Objectif** : dire si un message réagit, interagit, ou fait une remarque. Sert à la répartition « Types de messages » et aux compteurs `k` par minute et par jour.
- **Données d'entrée** : chaîne, pseudo, tags, horodatage, texte, ensemble d'emotes. Le texte est d'abord débarrassé d'un `@pseudo` initial si le message est une réponse (tag `reply-parent-user-login`).
- **Ordre de test (le premier qui s'applique gagne)** :
  1. `cmd` : le message commence par `!` ;
  2. `ad` : c'est une réponse à la chaîne suivie (parent = chaîne) ; `co` si la réponse vise un autre viewer ;
  3. `ad` : le message contient le nom de la chaîne, avec `@` facultatif, en mot entier ;
  4. `co` : le message contient un `@` suivi d'un mot ;
  5. `va` (vague) : le même message normalisé (minuscules, espaces réduits) a été posté par au moins deux autres pseudos dans les 15 dernières secondes ;
  6. `re` (réaction) : le message n'a que des emotes ou des jetons sans mot ; ou il a 3 mots ou moins et contient une humeur, ou des emotes ;
  7. `ad` : le message finit par `?`, ou contient un tutoiement (`tu`, `t'as`, `t'es`, `toi` et formes voisines) ;
  8. `cm` (commentaire) si 4 mots ou plus, sinon `ct` (court, sans signal clair).
- **Cas limites** : le test `va` ne tient compte que de la fenêtre de 15 s, et n'exclut pas les messages identiques d'un même pseudo ; un message `@` adressé à un viewer est `co` même s'il est une question. Le tutoiement fait basculer un message en `ad` ; une règle très simple, à interpréter avec prudence.
- **Sortie** : une des sept valeurs `cmd`, `ad`, `co`, `va`, `re`, `cm`, `ct`. Comptée par minute (`minutes.k`) et par jour (`words.k`).
- **Dépendances** : `analyseText` (2.3) pour le texte et les emotes ; `RX` (2.3).

### 2.5 Compteurs par minute : `onChat`, `curMin`, `flushMinute`

- **Emplacement** : `onChat` (`collecteur.mjs` lignes 266-286), `flushMinute` (242-245), `flushMinutes` (246-249).
- **Objectif** : activité minute par minute d'une chaîne (messages, auteurs distincts, humeurs, emotes, types).
- **Entrée** : chaque PRIVMSG reçu d'une chaîne suivie, hors bots.
- **Règles** : une minute est la tranche `floor(t / 60 000) × 60 000` (heure de l'horloge du PC, pas celle de Twitch). À chaque changement de minute, la précédente part dans le tampon.
- **Contenu d'une ligne `minutes`** : `c` chaîne, `t` début de minute, `m` nombre de messages, `u` nombre d'auteurs distincts (ensemble d'empreintes, compté à l'envoi), `g` jeu au moment du message (`?` si inconnu), `r` rire, `h` hype, `n` négatif, `q` questions (chaque message compte au plus une fois par humeur), `e` les trois emotes les plus fréquentes (liste `[nom, nombre]`), `k` types de messages (2.4).
- **Sortie** : table `minutes`. Une minute incomplète reste en mémoire jusqu'à la suivante ; à l'arrêt, `flushMinutes(true)` la vide.
- **Cas limites** : un changement de jeu en plein live n'ouvre pas une nouvelle ligne (le jeu est celui du message) ; la minute suivante d'une chaîne sans message n'existe pas (pas de ligne « zéro »).
- **Dépendances** : 2.1, 2.2, 2.3, 2.4.

### 2.6 Présences : `presence`

- **Emplacement** : `onChat`, lignes 268-271 ; fusion `mergeBuf` lignes 204 ; filtrage des doublons `chunks` lignes 569-578.
- **Objectif** : savoir qui a écrit, où, quel jour, sur quel jeu. C'est la source des viewers actifs, des paires en commun, de la fidélité, des trajets et de la Carte.
- **Clé** : `u | c | d | g` (empreinte, chaîne, jour civil de Paris, jeu).
- **Contenu** : `f` premier message du jour dans ce jeu, `l` dernier message, `n` nombre de messages.
- **Règles** : le jour (`d`) est la date de Paris (`Intl.DateTimeFormat`, `Europe/Paris`), donc un live à cheval sur minuit donne deux lignes de jours différents. La même personne qui écrit dans deux jeux le même jour a deux lignes (dédoublonnées ensuite côté tableau de bord, par empreinte).
- **Sortie** : table `presence`. Au moment de l'envoi, la liste est dédoublonnée par `u|c|d|g` (`chunks`), car `ON CONFLICT` ne supporte pas deux lignes de même clé dans un même lot (correction 1.6.13).
- **Dépendances** : 2.1, 2.2.

### 2.7 Mots, emotes, humeurs et types par chaîne et par jour : `words`

- **Emplacement** : `onChat`, lignes 280-283 ; `buf.words` ; envoi toutes les 5 minutes (`WORDS_MS`, ligne 540 et fonction `seal`, ligne 541).
- **Objectif** : comptes de mots, d'emotes, d'humeurs et de types de messages pour une chaîne et une journée (ambiance, mots fréquents, « emotes les plus utilisées »).
- **Clé** : `c | d`. Contenu : `n` messages, `w` (mot → nombre de messages le contenant), `e` (emote → nombre de messages la contenant), `moods` (rire, hype, negatif, question), `k` (types de messages 2.4).
- **Règle d'envoi** : les blocs de mots ne partent que si cinq minutes se sont écoulées depuis le dernier envoi (`lastWords`), ou à l'arrêt (`force`). Pendant ce temps ils restent dans le tampon et dans `en-attente.json`.
- **Poids** : un bloc de mots compte 25 lignes au découpage (`CHUNK_WEIGHT`, ligne 555).
- **Sortie** : table `words`, lue par le tableau de bord pour les mots, emotes et ambiance (`ambiance`, `Types de messages`).
- **Cas limites** : la limite de 25 caractères et les mots vides réduisent le vocabulaire ; un bloc très gros est coupé de manière invisible mais reste fidèle.
- **Dépendances** : 2.3, 2.4.

### 2.8 Changements de stream : `noteSwitch`, `switches`

- **Emplacement** : `collecteur.mjs`, lignes 250-265 (ajout dans `buf.switches`, ligne 260 ; oubli, ligne 265).
- **Objectif** : voir les personnes qui passent d'une chaîne suivie à une autre, à chaque aller-retour (y compris entre deux lives simultanés). Alimente la carte des migrations, les trajets et les « changent souvent ».
- **Règle** : pour chaque empreinte, on garde la dernière chaîne et l'heure de son message. Si le message suivant de la même personne est dans une autre chaîne suivie moins de 3 heures plus tard (`SWITCH_MS`), on incrémente le trajet `a → b` pour le jour du **nouveau** message. Les empreintes sans message depuis 3 heures sont oubliées (nettoyage toutes les 10 minutes).
- **Cas limites** : un aller-retour compte deux trajets, dans les deux sens. Un viewer présent en même temps dans deux chaînes qui écrit tour à tour dans chacune compte autant de trajets que de changements de message. La règle compte donc des **passages**, non des personnes ; le tableau de bord le dit (CALCULS.md).
- **Sortie** : table `switches` `(u, d, a, b, n)`, avec `n` = nombre de passages ce jour-là.
- **Dépendances** : 2.1.

### 2.9 Événements du chat : `events`, `addEvent`, `onNotice`

- **Emplacement** : `addEvent` (ligne 241), `onNotice` (lignes 294-304), `onChat` (lignes 284-285).
- **Objectif** : compter les faits datés du chat : abonnements, dons d'abonnements, bits, premiers messages, raids.
- **Règles** (type → règle → `n`) :
  - `sub` : USERNOTICE `sub` ou `resub` → 1 ;
  - `gift` : `submysterygift` → `msg-param-mass-gift-count` (un don de masse) ; `subgift` sans identifiant de don collectif → 1 (un don collectif est déjà compté par son annonce de masse) ;
  - `bits` : tag `bits` d'un message → le montant de bits ;
  - `first` : tag `first-msg=1` → 1 (premier message de ce compte sur la chaîne) ;
  - `ban`, `timeout`, `clear`, `del` : voir 2.10 ;
  - `raid` : voir 2.11 (table séparée).
- **Sortie** : table `events` `(t, c, type, frm, n)`. Les types `ban`, `timeout`, `clear`, `del` passent par la même table (`bufToPayload`, ligne 215).
- **Cas limites** : un USERNOTICE sans `msg-id` reconnu est ignoré. Les subs, dons et bits viennent du chat : seul le chat d'une chaîne suivie les voit, et la fenêtre de connexion au chat est la seule source (rien n'est repris après une coupure).
- **Dépendances** : 2.5 (pour le contexte des messages seulement).

### 2.10 Modération : `addMod`, `onClearChat`

- **Emplacement** : `collecteur.mjs`, lignes 305-316 et 341-342.
- **Objectif** : mesurer la modération (bans, timeouts, messages supprimés, chat vidé) sans savoir qui modère ni qui est visé.
- **Règles** : `CLEARCHAT` avec pseudo et `ban-duration` = `timeout` ; avec pseudo sans durée = `ban` ; sans pseudo = `clear` (chat entier). `CLEARMSG` = `del`. Le pseudo, le texte supprimé et le modérateur sont **jetés**.
- **Regroupement** : une ligne par `chaîne | minute | type`, avec `n` le nombre d'événements.
- **Sortie** : table `events`, comme 2.9.
- **Dépendances** : aucune.

### 2.11 Raids reçus : `addRaid`, table `raid_events`

- **Emplacement** : `collecteur.mjs`, lignes 287-293 (ajout), 299-303 (lecture de l'annonce `raid`), 602-604 (envoi par `ingest_raid`).
- **Objectif** : savoir quelles chaînes suivies ont été raidées, par qui, avec combien de viewers annoncés.
- **Entrée** : USERNOTICE `raid`, avec `msg-param-login` (la chaîne qui raide) et `msg-param-viewerCount`.
- **Règle** : `from_channel` = pseudo en minuscules, `to_channel` = chaîne suivie, `viewers` = nombre annoncé par Twitch, `unique_raiders` = 1 (codé en dur, non utilisé).
- **Cas limites** : seules les annonces reçues pendant l'écoute sont gardées. Un raid vers une chaîne non suivie n'est jamais vu. Le lot de raids est envoyé à part (`ingest_raid`), et ce n'est pas la même route que les autres lots.
- **Sortie** : table `raid_events`, puis bandeau de la Vue d'ensemble, Réglages, Par chaîne.
- **Dépendances** : aucune ; la déduplication (une même paire à moins d'une minute d'écart) se fait en SQL (`ingest_raid`, 3.4).

### 2.12 Emotes externes : `loadEmotes`, `isExt`

- **Emplacement** : `collecteur.mjs`, lignes 143-171.
- **Objectif** : reconnaître les emotes 7TV, BTTV et FFZ, qui n'apparaissent pas dans les tags Twitch.
- **Règle** : listes globales (7TV `/v3/emote-sets/global`, BTTV et FFZ, listes globales `cached`) et listes propres à chaque chaîne (identifiant Twitch obtenu par `users?login=`). Rechargées toutes les heures (ligne 764). Une liste en échec laisse la précédente en place.
- **Sortie** : ensembles en mémoire, utilisés par `analyseText` (2.3) et `classify` (2.4).
- **Journal** : une ligne « Emotes 7TV/BTTV/FFZ : N globales, M propres à K chaîne(s) ».

### 2.13 Viewers, jeux et direct : `pollStreams`, `snaps`, `info`

- **Emplacement** : `collecteur.mjs`, lignes 440-466 ; `snaps` dans `buf.snaps` ; `info` en mémoire.
- **Objectif** : relevé toutes les 2 minutes (`POLL_MS`) du nombre de viewers, du jeu, du titre et de l'état live de chaque chaîne suivie. Source de presque toutes les heures, pics, durées et « en ce moment ».
- **Entrée** : API Helix `streams`, par lots de 100 pseudos. Ne tourne que si l'API est configurée (`apiOn`).
- **Règles** :
  - chaîne présente dans la réponse : `live = 1`, `v` = `viewer_count`, `g` = `game_name` ou `?` ;
  - chaîne absente : `live = 0`, `v = 0`, `g = Hors ligne`. Le relevé « hors ligne » n'est écrit que si la chaîne était auparavant en live, ou si son état est inconnu (premier passage) ;
  - `t` = horodatage du relevé (début de l'appel).
- **Sortie** : table `snaps` `(c, t, live, v, g)`, et l'état `info` (`live`, `v`, `g`, `ti` titre, `since` début du live en millisecondes, `uid`) publié dans `collector_status`.
- **Cas limites** : un relevé manqué (API en panne, collecteur arrêté) crée un trou ; le tableau de bord le signale (CALCULS.md, « trou d'écoute »). Au premier passage, une chaîne hors ligne reçoit un relevé `live = 0`.
- **Dépendances** : jeton Twitch (2.14).

### 2.14 Jeton Twitch et appels Helix : `getToken`, `helix`

- **Emplacement** : `collecteur.mjs`, lignes 426-438.
- **Règle** : jeton « client credentials » ; renouvelé une heure avant expiration. Un 401 le supprime pour le renouveler au prochain essai.
- **Sortie** : aucune donnée propre, c'est le transport de toutes les requêtes Helix.

### 2.15 Relevés de l'API par chaîne : `meta` (followers, chat, marque)

- **Emplacement** : `pollMeta`, `collecteur.mjs` lignes 480-501 ; `sameMeta` ligne 478 ; ensemble des identifiants `ensureIds` lignes 471-477.
- **Objectif** : suivre l'évolution des followers, les réglages du chat (mode lent, abonnés seulement, suiveurs, emotes seules, chat unique), la langue, les étiquettes de contenu et le contenu de marque.
- **Règle** : toutes les 15 minutes. Une ligne est écrite quand l'heure a changé depuis le dernier relevé (followers relevés une fois par heure), ou quand le contenu change (`br`, `lg`, `lab`, `tg`, `cs`). `fol` est le total des followers (`channels/followers`, une fois par heure). Les réglages du chat viennent de `chat/settings` ; `sl` = secondes du mode lent (0 si désactivé).
- **Sortie** : table `chan_meta`, rang 1 de la hiérarchie (API).
- **Cas limites** : sans relevé de l'heure, pas de nouveau chiffre de followers. Un réglage refusé (droits insuffisants) garde la valeur précédente de `cs`.
- **Dépendances** : 2.14.

### 2.16 Clips : `pollClips`, `clips`

- **Emplacement** : `collecteur.mjs`, lignes 502-526.
- **Objectif** : retrouver les meilleurs clips d'une chaîne et les situer dans le live (moments à clipper, « moments forts »).
- **Règles** : fenêtre de 7 jours au premier passage, 3 jours ensuite. Pour chaque clip, `ts` = début du replay + décalage du clip (`vod_offset`) s'il est connu (`ex = 1`), sinon `created_at − durée` (`ex = 0`, moment approximatif). Le début du replay vient de `videos?id=`, et vaut 0 si le replay est supprimé.
- **Contenu** : `d` durée, `v` vues, `ti` titre (100 caractères au plus, coupé sans casser un emoji).
- **Sortie** : table `clips`.
- **Dépendances** : 2.14.

### 2.17 Replays du live : `findVods`, `vods`

- **Emplacement** : `pollStreams`, lignes 457-464.
- **Objectif** : relier un live à son replay, pour les liens horodatés vers la VOD.
- **Règle** : quinze essais au plus par live (`vodTried`, environ 30 minutes). Le replay est accepté s'il a été créé à moins de 20 minutes du début du live (`info.since`).
- **Sortie** : table `vods` `(c, id, start)`.
- **Dépendances** : 2.13.

### 2.18 Périodes d'écoute : `noteListening`, `ecoute`

- **Emplacement** : `collecteur.mjs`, lignes 376-391 ; sortie `buf.ecoute` (`c | s`, fin `e`).
- **Objectif** : distinguer « pas de message » de « pas écouté ». Le tableau de bord grise ce qui n'a pas été écouté.
- **Règle** : une période d'écoute par chaîne et par connexion. Elle est prolongée toutes les 30 secondes tant que le chat répond (`lastData` il y a moins de 4 minutes). Elle est refermée si le chat se coupe, si la chaîne est retirée, ou après 4 minutes sans nouvelles.
- **Sortie** : table `ecoute` `(c, s, e)`.
- **Dépendances** : 2.5 (pour le contexte) ; `connect` (2.19).

### 2.19 Temps d'écoute total : `track`, `trackedInc`

- **Emplacement** : `collecteur.mjs`, ligne 374 ; envoyé dans `status` (ligne 536, `tracked_inc`).
- **Règle** : cumul en millisecondes du temps où la connexion au chat était ouverte, à chaque envoi.
- **Sortie** : champ `tracked_inc` de `collector_status` (3.9).
- **Dépendances** : aucune.

### 2.20 Découpage et envoi des lots : `seal`, `chunks`, `sendInflight`, `flush`

- **Emplacement** : `collecteur.mjs` lignes 541-547 (`seal`), 554-587 (`chunks`), 588-606 (`sendInflight`), 653-676 (`flush`).
- **Objectif** : envoyer toutes les 30 secondes (`FLUSH_MS`) les compteurs à la base, sans les compter deux fois.
- **Règles** :
  - chaque lot a un identifiant UUID, réutilisé en cas de nouvel essai ; la base ignore un lot déjà enregistré (`ingested_batches`, 3.1) ;
  - un lot dépasse 500 lignes (`CHUNK_ROWS`) : il est découpé en morceaux de même identifiant suffixé `#n`. Les clés en conflit (`minutes`, `words`, `clips`, `ecoute`, `switches`) ne se retrouvent jamais deux fois dans un même morceau (correction 1.6.13) ;
  - un seul lot « incertain » à la fois ; le reste s'accumule dans le tampon ;
  - ce qui n'est pas parti est sauvé dans `en-attente.json` avant chaque envoi ;
  - une erreur qui se répète trois fois (`ALERT_AFTER`) déclenche une notification Windows, puis une fois toutes les 30 minutes.
- **Sortie** : appels `ingest` (3.1) et `ingest_raid` (3.4).
- **Dépendances** : 2.5 à 2.19 (tout ce qui est tamponné).

### 2.21 Ménage de la base : `dailyCleanup`

- **Emplacement** : `collecteur.mjs`, lignes 677-701.
- **Objectif** : appliquer la conservation (CALCULS.md, SUIVI.md §8). Toutes les heures (`CLEAN_EVERY`, ligne 680), la date de la dernière passe est gardée dans `dernier-menage.txt`.
- **Règle** : appel de `cleanup` avec `days_minutes = joursDetailMinute`, `days_presence = joursPresence`, `days_events = joursEvenements`, `days_snaps = joursReleves` ; par paquets de 100 000 lignes, jusqu'à 40 passes par heure, avec 1,5 s de pause entre deux passes.
- **Valeurs par défaut du code** : 14 jours (`minutes`), 21 (`presence`), 60 (`events`), 30 (`snaps`). Opérateur `||` : une valeur 0 dans `config.json` est remplacée par le défaut.
- **Sortie** : suppressions dans les tables brutes (3.8). Les rollups quotidiens ne sont jamais purgés.
- **Dépendances** : `cleanup` (3.8).

### 2.22 Taille de la base : `checkDbSize`, `db_mb`

- **Emplacement** : `collecteur.mjs` lignes 702-716.
- **Règle** : appel de `db_size_mb` au démarrage puis toutes les heures ; alerte dans le journal dès 400 Mo (`DB_WARN_MB`), une fois par jour au plus. La valeur est aussi envoyée dans `collector_status.db_mb` (ligne 536).
- **Sortie** : journal et champ `db_mb`, affiché dans le panneau d'état du tableau de bord.
- **Dépendances** : 3.10.

### 2.23 Version du tableau de collecte : `statusNow`, `collector_status`

- **Emplacement** : `collecteur.mjs` lignes 534-537.
- **Contenu publié** : dernier signe de vie (`last_seen`), démarrage (`started`), temps d'écoute (2.19), état de chaque chaîne (`info`, sans titre des chaînes non suivies), état de l'API (`api`), version, durées de conservation (`retention`), taille de la base (`db_mb`).
- **Sortie** : table `collector_status`, lue par le panneau d'état et par la logique « En ce moment » (le direct est refusé si le collecteur est hors ligne, si l'écoute est arrêtée ou si l'API est en erreur).

### 2.24 Garde-fous de connexion : `watchdog`, `connect`, `restartChat`

- **Emplacement** : `collecteur.mjs` lignes 319-373.
- **Règle** : relance du chat après 6 minutes sans données, relance d'un PING après 2 minutes, reconnexion après 3 minutes de connexion fermée. Délai de reconnexion qui double à chaque échec, plafonné à 60 s.
- **Sortie** : pas de donnée ; ce sont les garde-fous qui déterminent les trous d'écoute (2.18).

### 2.25 Liste des chaînes suivies : `syncChannels`, `applyChannels`

- **Emplacement** : `collecteur.mjs` lignes 394-423.
- **Règle** : lecture de la table `channels` (au plus 100) toutes les 60 secondes. En cas d'échec, la dernière liste connue (`chaines-cache.json`) ou `chainesParDefaut` de `config.json` sert de repli.
- **Sortie** : liste `chans`, qui borne tout ce qui est compté (messages, relevés, clips, raids, etc.).
- **Dépendances** : table `channels` (3.10 pour la gestion depuis le tableau de bord).

### 2.26 Verrou d'instance et arrêt : `acquireLock`, `shutdown`

- **Emplacement** : `collecteur.mjs` lignes 51-77 et 724-742.
- **Règle** : un seul collecteur à la fois (fichier `collecteur.pid`, battement toutes les 30 s, reprise après 2 minutes sans battement). À l'arrêt, le tampon est vidé et sauvé.
- **Sortie** : pas de donnée d'analyse.

---

## 3. Base de données (`schema.sql` et fichiers annexes)

Le fichier `schema.sql` est idempotent : il se rejoue en entier dans le SQL Editor de Supabase. Les fonctions ci-dessous sont celles qui calculent ou agrègent. Les tables brutes (3.1 à 3.10) reçoivent les compteurs du collecteur ; les rollups (3.11 à 3.14) et les fonctions de lecture (3.15 à 3.27) produisent les analyses du tableau de bord.

Fichiers annexes : `schema_phase2_indexes.sql` (index et `add_streamers_batch`, qui ajoute des chaînes par lot, sans contrôle de code : fonction historique, non appelée par le tableau de bord, qui utilise `add_channels`) ; `scripts/cron_rollup.sql` (planification pg_cron, appliquée en production le 24 et le 25/11) ; `migration_*.sql` (migrations historiques, remplacées par `schema.sql`).

---

### 3.1 Table `presence` (qui a écrit, où, quel jour, sur quel jeu)

- **Emplacement** : `schema.sql` lignes 8-23.
- **Objectif** : base de toutes les analyses d'audience (viewers actifs, communs, fidélité, trajets, Carte).
- **Clé** : `(u, c, d, g)`. Colonnes `f` et `l` (premier et dernier message, ms), `n` (messages), `rev` (révision, pour la synchronisation du tableau de bord).
- **Entrée** : `ingest` (3.2) : fusion par `least(f)`, `greatest(l)`, `n + n`.
- **Sortie** : lue par le tableau de bord (chapitre 4 et 5) et par les fonctions de rollup (3.11 à 3.13).
- **Conservation** : `joursPresence` (défaut 21 jours) par `cleanup` (3.8), par jour.

### 3.2 Fonction `ingest(p jsonb)` : point d'entrée unique

- **Emplacement** : `schema.sql` lignes 291-386.
- **Objectif** : appliquer un lot d'incréments en une transaction, sans double comptage.
- **Entrées** : objet `p` avec `batch`, `presence`, `minutes`, `snaps`, `events`, `words`, `vods`, `meta`, `clips`, `ecoute`, `switches`, `status`.
- **Règles** :
  1. Si `batch` existe : insertion dans `ingested_batches` ; si l'identifiant est déjà là (`not found`), le lot est ignoré. Idempotence.
  2. `presence` : `on conflict (u, c, d, g)` : `f = least`, `l = greatest`, `n` additionné.
  3. `minutes` : `on conflict (c, t)` : `m`, `r`, `h`, `n`, `q`, `k` additionnés ; `u = greatest(u)` (et non somme, voir le commentaire de la ligne 311) ; `e` recalculé : les trois emotes les plus fréquentes sur la somme ; `g` remplacé seulement si l'ancien est `?`.
  4. `snaps` : `on conflict (c, t) do nothing`. Premier arrivé, premier gardé.
  5. `events` : insertion simple, sans clé d'unicité (une table `events` peut donc recevoir un doublon si un lot est rejoué sans `batch`).
  6. `words` : `on conflict (c, d)` ; `w` et `e` sont additionnés puis, si le nombre de clés dépasse 1 500 (`w`) ou 800 (`e`), coupés aux 600 (`w`) ou 300 (`e`) plus fréquents (`jsonb_top_counts`) ; `moods`, `k`, `n` additionnés.
  7. `vods` : `do nothing`.
  8. `chan_meta` : `do nothing` sur `(c, t)`.
  9. `clips` : `on conflict (c, id)` : mise à jour seulement si la nouvelle vue est plus grande ou si le nouveau moment est exact (`ex`) ; `left(ti, 100)`.
  10. `ecoute` : `on conflict (c, s)` : `e` remplacé seulement si plus grand (la période s'allonge).
  11. `switches` : `on conflict (u, d, a, b)` : `n` additionné.
  12. `status` : met à jour `collector_status` ; `tracked_ms` additionné ; `info`, `api`, `version`, `db_mb` et `retention` remplacés.
- **Cas limites** : la fusion `minutes.u = greatest` sous-compte légèrement les auteurs d'une minute coupée en deux morceaux (commentaire ligne 311-312). `events` n'a pas de contrainte d'unicité (le doublon exact a été retiré le 24/11, ligne 50-51).
- **Sortie** : mises à jour des tables 3.1 à 3.10.
- **Dépendances** : collecteur (2.20).

### 3.3 Table `minutes` (activité minute par minute)

- **Emplacement** : `schema.sql` lignes 25-35.
- **Clé** : `(c, t)`. Colonnes : `m` messages, `u` auteurs distincts (maximum entre morceaux), `g` jeu, `r` rire, `h` hype, `n` négatif, `q` questions, `e` top 3 emotes `[nom, n]`, `k` types de messages (`{cmd, ad, co, va, re, cm, ct}`).
- **Sortie** : lue par le tableau de bord pour le « rythme » des messages, les minutes de live, le top 10 % des messages, les moments à clipper, le volume du chat, les humeurs, la participation.
- **Note** : `minutes.k` et `words.k` portent la répartition des types de messages (fiche 2.4).
- **Conservation** : `joursDetailMinute` (défaut 14 jours).
- **Dépendances** : collecteur 2.5.

### 3.4 Fonction `ingest_raid(p jsonb)` et table `raid_events`

- **Emplacement** : `schema.sql` lignes 256-268 (table et index unique `(ts, from_channel, to_channel)`) et 913-922 (fonction).
- **Règle** : insertion avec `on conflict do nothing` ; un raid même chaîne, même destination, même milliseconde n'est gardé qu'une fois. Le tableau de bord ajoute une règle plus large : une même paire à moins d'une minute d'écart compte pour un seul raid (`distinctRaids`, 4.x).
- **Conservation** : aucune purge dans `cleanup` : table conservée sans limite de durée.
- **Sortie** : bandeau des raids, Réglages (« Elles ont raidé tes chaînes »), Par chaîne (« Échanges de raids »), Recommandations de raid, rollup des passages (3.11, colonne `raid_switch_count`).

### 3.5 Tables `snaps`, `events`, `words`, `vods`, `chan_meta`, `clips`, `ecoute`, `switches`, `channels`, `collector_status`, `private_settings`, `ingested_batches`

- **Emplacement** : `schema.sql` lignes 37-141.
- **Rôles** :
  - `snaps` : relevés API (c, t, live, v, g), clé `(c, t)`. Sortie : audience, pics, durées, historique des lives (3.17).
  - `events` : faits du chat (sub, gift, bits, first, ban, timeout, clear, del, raid éventuel). Sortie : subs, bits, modération, moments.
  - `words` : compteurs par chaîne et par jour (fiche 2.7 du collecteur).
  - `vods` : replays (liens horodatés).
  - `chan_meta` : followers, réglages du chat, langue, labels, contenu de marque.
  - `clips` : clips, moment calé sur le live (`ex = 1` si exact).
  - `ecoute` : périodes d'écoute, pour griser les trous et distinguer « pas de message » de « pas écouté ».
  - `switches` : passages entre chaînes (2.8).
  - `channels` : chaînes suivies (`c` vérifié par `^[a-z0-9_]{2,25}$`).
  - `collector_status` : une seule ligne (id 1) : état du collecteur.
  - `private_settings` : empreinte du code du tableau de bord (SHA-256), invisible pour la clé publique.
  - `ingested_batches` : identifiants des lots, purgés après 3 jours (3.8).
- **Sortie** : tables lues par le tableau de bord (chapitre 4, 5).

### 3.6 Table `daily_switches_rollup` (passages par jour et par paire)

- **Emplacement** : `schema.sql` lignes 150-164 ; remplie par `run_daily_overlap_rollup` (3.12).
- **Clé** : `(d, a, b)`. Colonnes : `viewers` (viewers distincts ayant passé de a à b ce jour), `switches` (passages bruts), `organic_switch_count`, `raid_switch_count` (bornes hautes).
- **Conservation** : jamais purgée.
- **Sortie** : lue par `channel_history` (3.18), `channel_stickiness` (3.19), `flows_by_day` (3.22).

### 3.7 Tables de rollup par chaîne et par jour : `daily_streamer_rollup`, `daily_overlap_matrix`, `daily_hll`, `daily_network_rollup`, `lives`

- **Emplacement** : `schema.sql` lignes 166-235.
- **Rôles** (détail des calculs : 3.12, 3.13, 3.14, 3.16, 3.17) :
  - `daily_streamer_rollup` `(d, c)` : `unique_chatters`, `total_messages`, `minutes_live`, `peak_viewers`, `avg_viewers`, `leavers` (partants distincts, depuis la migration du 27/11).
  - `daily_overlap_matrix` `(d, a, b)` avec `a < b` : `shared_viewers`, `a_only`, `b_only`.
  - `daily_hll` `(d, c)` : esquisse HyperLogLog de 2 048 registres (2 048 octets) ; la chaîne `*` désigne la réunion de toutes les chaînes du jour.
  - `daily_network_rollup` `(d)` : `peak_viewers`, `peak_at`.
  - `lives` `(c, s)` : historique des lives (`avg_v`, `peak`, `peak_at`, `min_v`, `games`, `start_known`, `end_known`, `n`, `vsum`).
- **Conservation** : jamais purgées (`lives` : environ 9 Mo par an à 100 chaînes, selon le commentaire de `schema.sql` ligne 219-220).
- **Sécurité** : lecture publique via `board_ok()` (3.26) ; écriture réservée au service (`revoke insert, update, delete`).

### 3.8 Fonction `cleanup(days_minutes, days_presence, days_events, days_snaps, max_rows)` : conservation

- **Emplacement** : `schema.sql` lignes 425-450.
- **Objectif** : appliquer la conservation, par paquets (1.6.12).
- **Règles, table par table** (`ctid` limité à `max_rows`) :
  - `minutes` : `t < maintenant − days_minutes` ;
  - `presence` : `d < (aujourd'hui − days_presence)` comparé comme texte `AAAA-MM-JJ` ;
  - `switches` : même date que `presence` ;
  - `snaps` : `t < maintenant − days_snaps` ;
  - `events` : `t < maintenant − days_events` ;
  - `words` : `d < aujourd'hui − 30 jours` (fixe, non réglable) ;
  - `vods` : `start < maintenant − 30 jours` (fixe) ;
  - `chan_meta` : `t < maintenant − 60 jours` (fixe) ;
  - `clips` : `ts < maintenant − 30 jours` (fixe) ;
  - `ecoute` : `e < maintenant − 60 jours` (fixe) ;
  - `ingested_batches` : `at < maintenant − 3 jours` (fixe).
- **Sortie** : nombre total de lignes supprimées. Si ce nombre vaut 0, appelle `rebuild_bloated_rev_indexes()` (3.9).
- **Non purgés** : `daily_*`, `lives`, `raid_events`, `daily_network_rollup`, `rosters`.
- **Dépendances** : collecteur 2.21 ; `joursPresence` ≥ 1 requis pour que le rollup de la veille trouve encore les présences (commentaire ligne 627-628).

### 3.9 Fonction `rebuild_bloated_rev_indexes()`

- **Emplacement** : `schema.sql` lignes 402-421.
- **Objectif** : reconstruire les index `*_rev` quand ils gonflent (presence_rev a atteint 90 Mo pour 470 000 lignes).
- **Règle** : reconstruction si la taille de l'index dépasse 16 Mo **et** plus de 3 fois `reltuples × 22` octets. `lock_timeout` de 3 s.
- **Sortie** : nombre d'index reconstruits.

### 3.10 Fonctions `db_size_mb`, `set_board_code`, `check_board_code`, `add_channels`, `remove_channels`, `forget_user`

- **Emplacement** : `schema.sql` lignes 453-498 et 967-979.
- **Règles** :
  - `db_size_mb` : taille de la base, en Mo entiers ; seuil d'alerte 400 Mo dans le collecteur, limite gratuite 500 Mo.
  - `set_board_code` : enregistre le SHA-256 du code du tableau de bord.
  - `check_board_code` : refuse (erreur 42501) si le code fait moins de 8 caractères ou ne correspond pas.
  - `add_channels` : ajoute des chaînes (minuscules, `^[a-z0-9_]{2,25}$`, doublons ignorés), dans la limite de 100 chaînes au total. Renvoie le nombre ajouté.
  - `remove_channels` : retire des chaînes. Ne supprime **pas** leurs données (elles ne sont plus comptées, voir CALCULS.md « Chaînes comptées »).
  - `forget_user(h)` : supprime les lignes de `presence` et `switches` d'une empreinte ; réservé au service (droit à l'effacement, `oublier.mjs`). Les agrégats ne contiennent pas d'empreinte, donc rien d'autre à retirer.
- **Sortie** : entiers et ligne de journal ; pas d'analyse.

### 3.11 Fonction `build_daily_network_peak(target_date)` : pic de viewers simultanés du réseau

- **Emplacement** : `schema.sql` lignes 511-526 ; rattrapage à l'exécution, lignes 528-533.
- **Objectif** : le plus grand total de viewers simultanés, toutes les chaînes suivies ensemble, pour une journée terminée.
- **Entrées** : `snaps` (`live = 1`) de la journée (`t0` à `t1`, minuit à minuit, heure de Paris).
- **Règle** : somme des viewers par `t` (un passage de relevés a le même `t` pour toutes les chaînes, cf. `pollStreams`) ; on garde la somme la plus grande (et le plus petit `t` en cas d'égalité) : `peak_viewers`, `peak_at`.
- **Gardes** : rien si la journée n'est pas terminée ; rien si le début de la journée est plus ancien que la conservation des relevés (`retention.snaps`) ; rien s'il n'y a aucun relevé antérieur au jour (`not exists` sur un relevé avec `t < t0`), car les relevés du jour pourraient être incomplets.
- **Mise à jour** : `on conflict (d) do update` seulement si la nouvelle valeur est plus grande : un pic ne baisse jamais.
- **Limites** (commentaire de `schema.sql`, et CALCULS.md) : un relevé toutes les 2 minutes ; des places de spectateur et non des personnes ; ajout ou retrait de chaînes entre deux jours ; minimum si le collecteur ou l'API étaient arrêtés.
- **Dépendances** : `snaps`, `collector_status.retention`.

### 3.12 Fonction `run_daily_overlap_rollup(target_date)` : agrégation quotidienne

- **Emplacement** : `schema.sql` lignes 633-688 ; planifiée chaque nuit à 03:30 UTC (`scripts/cron_rollup.sql`, job `daily-overlap-rollup`).
- **Objectif** : remplir pour une journée (par défaut la veille) les rollups 3.6, 3.7 (`daily_streamer_rollup`, `daily_overlap_matrix`) et 3.11, et l'historique des lives (3.16) si la date est la veille.
- **Garde** : verrou `pg_try_advisory_xact_lock` par jour ; sortie immédiate si aucune présence de la journée (journée déjà purgée, la ligne existante est gardée).
- **Étape 1 : passages** (`daily_switches_rollup`) :
  - `viewers` = `count(*)` des lignes de `switches` du jour, groupées par `(a, b)` ; `switches` est clé `(u, d, a, b)`, donc chaque ligne est une personne distincte : c'est le nombre de viewers distincts passés de a à b ce jour-là ;
  - `switches` = somme de `n` ;
  - `raid_switch_count` = `min(passages, max(viewers des raids a → b du jour))` : borne haute ;
  - `organic_switch_count` = passages − raid.
- **Étape 2 : par chaîne** (`daily_streamer_rollup`) :
  - `unique_chatters` = `count(distinct u)` des présences du jour (toutes les lignes de jeu confondues) ;
  - `total_messages` = somme de `presence.n` (exact) ;
  - `minutes_live` = nombre de lignes de `minutes` de la journée (une par minute de chat lu) ;
  - `peak_viewers` = maximum de `snaps.v` avec `live = 1` ; `avg_viewers` = moyenne arrondie des mêmes relevés ;
  - `leavers` = nombre de viewers **actifs de la chaîne ce jour-là** qui ont changé de chaîne dans la journée (`switches.a = c`), distincts ; `null` s'il n'y a pas de passages du jour (`case when exists`).
- **Étape 3 : paires** (`daily_overlap_matrix`) : `uc` = couples distincts `(u, c)` des présences du jour ; une personne présente dans k chaînes produit k(k−1)/2 paires ; `shared_viewers` = paires ; `a_only` = total de `a` − `shared` ; `b_only` = total de `b` − `shared`.
- **Cas limites** : paires absentes de la matrice ont une valeur de zéro pour le tableau de bord. Journée sans présences : aucune écriture. La matrice est recalculée en entier pour le jour (pas de reste si une paire disparaît).
- **Étape bilan des raids (29/11)** : la veille seulement, `build_raid_bilan()` (fiche 3.29) est appelée dans un bloc à part, dont l'échec ne fait pas échouer le reste de la nuit.
- **Dépendances** : 3.1, 3.3, 3.5 (`snaps`), 3.4 (`raid_events`), 3.11, 3.16, 3.21 et 3.29 ; dépend aussi de `joursPresence` (3.8).

### 3.13 Fonction `backfill_daily_rollup(days)` : rattrapage

- **Emplacement** : `schema.sql` lignes 691-698.
- **Règle** : appelle `run_daily_overlap_rollup` pour `aujourd'hui − i` pour `i` de 1 à `days`. Ne recalcule que les journées dont les présences sont encore en base.
- **Sortie** : écrit dans les mêmes tables ; pas de donnée propre.

### 3.14 Fonction `build_daily_hll(jour)` : esquisses de viewers uniques

- **Emplacement** : `schema.sql` lignes 785-825 (`hll_card` lignes 787-791) ; cron `daily-hll` à 03:40 UTC (`scripts/cron_rollup.sql`).
- **Objectif** : estimer le nombre de viewers **uniques** sur plusieurs jours (7, 30, 90) sans conserver les présences. Précision ± 2,3 % (1 écart type, commentaire de `schema.sql` ligne 200).
- **Entrée** : `presence` du jour, `(u, c)` distincts. Pour chaque pseudo haché : `md5(u)` (16 premiers caractères hexadécimaux, convertis en 64 bits) ; les 11 premiers bits choisissent un des 2 048 registres ; le rang du premier `1` dans les 53 bits suivants (`position`) est gardé si plus grand (`max`). Rang 54 si aucun `1`.
- **Sortie** : `daily_hll(d, c, regs)` par chaîne, plus la ligne `c = '*'` qui est le maximum registre par registre de toutes les chaînes du jour (réunion du réseau).
- **Règle** : rejouable (`delete` puis `insert`) ; rien si les présences du jour sont purgées (esquisse existante gardée).
- **Limites** : une esquisse ne contient aucune empreinte et ne permet pas de retrouver une personne ; les esquisses ne s'additionnent pas d'un jour à l'autre mais se fusionnent (union) ; le jour en cours est absent.
- **Dépendances** : 3.1.

### 3.15 Fonction `hll_card(inv, zeros)` : estimation HyperLogLog

- **Emplacement** : `schema.sql` lignes 787-791.
- **Formule** : `E = 0,72092 × 2048² ÷ Σ 2^(−registre)`. Si `E ≤ 5 120` et qu'il reste des registres vides (`zeros > 0`), comptage linéaire : `2048 × ln(2048 ÷ zeros)`. Résultat arrondi, en entier.
- **Dépendances** : `build_daily_hll` et les fonctions de lecture 3.16 à 3.17.

### 3.16 Fonction `period_reach(chans, days)` : viewers uniques sur une période

- **Emplacement** : `schema.sql` lignes 832-845.
- **Objectif** : Net Reach d'une sélection de chaînes et uniques par chaîne, sur les `days` derniers jours **complets** (aujourd'hui exclu).
- **Entrées** : jusqu'à 30 chaînes (`chans[1:30]`), `daily_hll`, fenêtre `[aujourd'hui − days, aujourd'hui[`.
- **Règle** : pour chaque chaîne, union des esquisses de ses jours (maximum registre par registre) puis `hll_card`. Pour le réseau, union de toutes les chaînes (`un`). Renvoie aussi `from`, `to` (premier et dernier jour trouvés), `days` (nombre de jours ayant une esquisse).
- **Sortie** : objet `{from, to, days, net, chans: [{c, n}]}`.
- **Limite** : ± 2,3 % ; pas d'exclusifs ni de paires (la différence de deux estimations est trop bruitée, commentaire ligne 831).

### 3.17 Fonction `network_history(days)` : historique réseau par jour

- **Emplacement** : `schema.sql` lignes 855-873.
- **Sortie** : `days` : par jour, `msgs` (somme de `total_messages`, exact), `avg` (somme des viewers moyens des chaînes en live, une même personne qui regarde deux lives compte deux fois), `chans` (chaînes avec `minutes_live > 0`), `actives` (viewers actifs distincts du réseau, depuis `daily_hll` `c = '*'`, `null` sans esquisse), `peak` et `peakAt` (`daily_network_rollup`). `top` : les 8 chaînes qui ont le plus écrit, avec leurs viewers moyens (moyenne des jours où `avg_viewers > 0`).
- **Dépendances** : 3.7, 3.11, 3.14.

### 3.18 Fonction `channel_history(ch, days)` : historique d'une chaîne

- **Emplacement** : `schema.sql` lignes 706-721.
- **Sortie** : `days` (par jour : `chatters`, `msgs`, `mins`, `peak`, `avg`, `out` et `in` = passages sortants et entrants de la chaîne ce jour-là), `out` et `in` (huit trajets les plus fréquents sur la période, avec passages et passages issus de raids).
- **Règle** : somme des passages sur la fenêtre, un viewer revenu plusieurs jours compte plusieurs fois (commentaire ligne 704-705).
- **Dépendances** : 3.6, 3.7.

### 3.19 Fonction `channel_stickiness(ch, days)` : fidélité du chat

- **Emplacement** : `schema.sql` lignes 744-765.
- **Objectif** : part des viewers actifs qui ne sont pas partis vers une autre chaîne suivie dans les 3 heures.
- **Règle** : par jour, `leavers` = `least(coalesce(r.leavers, passages du jour, 0), unique_chatters)` ; `approx` vaut vrai pour les journées antérieures au 27/11 (sans `leavers`, on prend la somme des trajets). Chaque chaîne : `actives` et `leavers` additionnés sur la période.
- **Score** (calculé dans le tableau de bord) : `100 × (1 − partants ÷ actifs)`, seulement pour les chaînes à 200 actifs au moins.
- **Quartiles** : `net` renvoie `n`, `q1`, `med`, `q3` sur les chaînes à 200 actifs au moins (`percentile_cont`), pour situer une chaîne.
- **Limite** : les partants sont plafonnés aux actifs ; un partant vers deux chaînes est compté une fois, sauf pour les journées anciennes (sous-estimation de 0,4 point au plus, mesurée le 24/11).
- **Dépendances** : 3.6, 3.7.

### 3.20 Fonction `channels_rhythm(days)` : rythme des chaînes

- **Emplacement** : `schema.sql` lignes 772-783.
- **Règle** : pour chaque chaîne, sur les journées où `unique_chatters > 0` et dans la fenêtre (14 à 120 jours, 28 par défaut) : `recent` = moyenne des `unique_chatters` des 7 dernières journées (`k ≤ 7`), `base` = moyenne des journées précédentes (`k > 7`), `sd` = écart type d'échantillon de la base. Ne sort que les chaînes ayant au moins 7 journées dans chaque groupe.
- **Décision (dans le tableau de bord)** : alerte si l'écart dépasse 15 % **et** dépasse 2 écarts types de la base (sinon « rien de notable »).
- **Dépendances** : 3.7 ; alimente l'alerte « décolle / ralentit » de la Vue d'ensemble.

### 3.21 Fonction `build_lives()` : historique des lives

- **Emplacement** : `schema.sql` lignes 551-619 (définition 535-550) ; rattrapage ligne 622 ; appelée chaque nuit par `run_daily_overlap_rollup` (ligne 646) pour la veille.
- **Objectif** : un live par ligne, de sa première à sa dernière mesure, avec son audience. Une seule source de vérité pour les lives passés.
- **Règles** :
  1. **Live** : suite de relevés `live = 1` d'une chaîne, coupée par un relevé `live = 0` ou par un trou de plus de 10 minutes (`dix`).
  2. **Début observé** (`start_known`) : le relevé précédent n'est pas en live **et** l'une des deux preuves tient : (a) l'écoute du chat a couvert les 10 minutes avant le début (table `ecoute`) ; (b) le relevé précédent est `live = 0` et un relevé (toutes chaînes) date de moins de 10 minutes. Sinon le début est « Premier relevé ». Une coupure de plus de 10 minutes ou un relevé purgé modifient le résultat.
  3. **Fin observée** (`end_known`) : un relevé `live = 0` suit la fin à 10 minutes près.
  4. **Valeurs** : `n` (relevés), `vsum` (somme des viewers), `avg_v = arrondi(vsum ÷ n)`, `peak` et `peak_at` (premier passage au pic), `min_v` (plus bas relevé à partir de début + 10 min ; `null` avant), `games` (jeux distincts dans l'ordre d'apparition).
  5. **Mise à jour** : un live complet remplace la ligne connue s'il a au moins autant de relevés ; sinon (début purgé) la ligne connue est prolongée des seuls relevés postérieurs à sa fin.
- **Verrou** : `pg_try_advisory_xact_lock(hashtext('lives'))`.
- **Limites** : un live coupé par une panne Twitch de quelques minutes donne deux lignes ; le début observé peut être faux si l'API était en panne alors que le chat était écouté ; une chaîne retirée puis remise pendant son live donne une preuve (b) fausse.
- **Dépendances** : 3.5 (`snaps`, `ecoute`).

### 3.22 Fonction `channel_lives(ch, days)` : lives passés

- **Emplacement** : `schema.sql` lignes 726-733.
- **Règle** : lives de la chaîne dont le début est après le début du jour (heure de Paris) d'il y a `days` jours (1 à 366), du plus récent au plus ancien.
- **Sortie** : tableau `{s, e, avg, peak, peakAt, min, startKnown, endKnown, games}` (ms).
- **Dépendances** : 3.21.

### 3.23 Fonction `flows_by_day(code, d0, d1, top_n)` : trajets par jour

- **Emplacement** : `schema.sql` lignes 893-910.
- **Objectif** : carte des migrations, jour par jour (chantier C1).
- **Règles** :
  - accès : en-tête `x-board-code` (`board_ok()`) ou paramètre `code` vérifié contre l'empreinte ; sans bon code, zéro ligne ;
  - fenêtre : `d0` à `min(d1, d0 + 90 jours)` ;
  - par jour, les `top_n` (1 à 50, 12 par défaut) paires classées par `viewers` puis `switches`, puis chaîne a et b.
- **Sortie** : `jour, source, cible, viewers, passages, organique, raid`. Les colonnes ne se réaddent pas d'un jour à l'autre (commentaire lignes 877-884).
- **Dépendances** : 3.6.

### 3.24 Lectures directes des tables (sans fonction SQL)

Les lectures de `presence`, `minutes`, `snaps`, `events`, `words`, `chan_meta`, `clips`, `raid_events`, `switches`, `daily_overlap_matrix` et `daily_streamer_rollup` se font en REST par le tableau de bord (chapitres 4 et 5) ; leurs calculs sont dans le tableau de bord.

### 3.25 Fonction `board_ok()` : contrôle de lecture

- **Emplacement** : `schema.sql` lignes 956-965.
- **Règle** : vrai si l'en-tête HTTP `x-board-code` est présent (8 caractères au moins) **et** que son SHA-256 est celui enregistré dans `private_settings`. Ce contrôle est utilisé par toutes les politiques de lecture (lignes 985-1010).
- **Sortie** : booléen. Une lecture sans code renvoie zéro ligne sans erreur.

### 3.26 Politiques RLS (lecture protégée)

- **Emplacement** : `schema.sql` lignes 924-1010 ; versions antérieures dans `migration_lecture_protegee.sql` et `migration_lecture_protegee_retour.sql` (retour arrière du 25/11).
- **Règle** : `read_all` sur chaque table publique : `using (board_ok())`. Les tables `private_settings` et `ingested_batches` n'ont aucune politique (invisibles). Les écritures sont réservées au service ou au collecteur.
- **Avertissement** : ne jamais remettre `using (true)` (CLAUDE.md).

### 3.27 Règles de jointures et de comptage communes à toutes les lectures

- Toutes les dates sont des jours civils `AAAA-MM-JJ` en heure de Paris, et toutes les bornes horaires sont calculées avec `Europe/Paris`.
- Toutes les fonctions de lecture sont `stable` et `security definer` quand elles vérifient le code elles-mêmes (`flows_by_day`), sinon `language sql stable` avec les droits de l'appelant.

---

### 3.28 Vue `pg_cron` : job `daily-overlap-rollup` et `daily-hll`

- **Emplacement** : `scripts/cron_rollup.sql` lignes 14 et 18.
- **Planification** : `30 3 * * *` (03:30 UTC, soit 04:30 à Paris en hiver et 05:30 en été) pour `run_daily_overlap_rollup()` ; `40 3 * * *` pour `build_daily_hll(veille)`.
- **Sortie** : rollups 3.6, 3.7, 3.11, 3.14, 3.21.

---

### 3.29 Bilan des viewers après un raid reçu : `build_raid_bilan()`, table `raid_bilan` (ajouté le 29/11, tableau de bord 2.0.19, commit `0100d9c`, fusionné dans `main` par `1760bfb`)

- **Emplacement** : table `schema.sql` lignes 270-288 ; fonction `build_raid_bilan` lignes 649-755 ; rattrapage ligne 758 ; appel nocturne dans `run_daily_overlap_rollup` (veille uniquement, dans un bloc qui n'annule pas le reste de la nuit) ; activation RLS ligne 1094 ; droits lignes 1193-1196 ; lecture publique via `board_ok()` (politique `read_all`, ligne 1156).
- **Objectif** : constater, pour chaque raid reçu par une chaîne suivie, si l'audience a monté **plus que d'habitude** dans les 30 minutes qui suivent. C'est un constat sur des raids passés, jamais une preuve de rentabilité.
- **Entrées** : `raid_events` (raids reçus), `snaps` (relevés de viewers en live), `minutes` (messages par minute), `ecoute` (périodes d'écoute du chat), `collector_status.last_seen`, `channels` (chaînes suivies), et les instants témoins tirés des relevés eux-mêmes.

#### Définitions de la fonction (repris du commentaire SQL, lignes 651-661)

- **Raids** : ceux de `raid_events` reçus par une chaîne suivie. Doublons écartés : même paire, même nombre de viewers, à moins d'une seconde d'écart (`lag` sur `(from, to, viewers)`).
- **Fenêtre** : 15 minutes avant le raid (`avant_ms = 900 000`), 30 minutes après (`apres_ms = 1 800 000`), pic sur 10 minutes (`pic_ms = 600 000`), marge de 5 minutes (`marge = 300 000`).
- **Calculable** : toute la fenêtre est postérieure au plus ancien détail gardé (`lim = max(min(snaps.t), min(minutes.t))`) et le raid est antérieur à `last_seen − 30 min − 5 min`. Un raid non calculable n'est pas écrit.
- **Complet** (`etat = 'complet'`) : au moins 5 relevés en live avant le raid, au moins 10 relevés en live après, aucun relevé hors live dans les 30 minutes après, **et** au moins 2 640 000 ms (44 minutes) de chat écouté sur les 45 minutes de la fenêtre (`ecoute`, calcul d'intersection de plages).
- **Causes d'un bilan incomplet**, dans cet ordre (première cause retenue) : `pas_en_live_avant` (moins de 5 relevés avant), `live_coupe` (un relevé hors live dans les 30 minutes), `releves_manquants` (moins de 10 relevés après), `ecoute_incomplete` (chat écouté moins de 44 minutes).
- **Témoins** (`tem`) : sur chaque chaîne concernée, un instant toutes les 10 minutes parmi les relevés en base, en live (au moins 5 relevés avant, au moins 4 dans les 10 minutes après, sans relevé hors live), et sans raid reçu de 30 minutes avant à 10 minutes après.
- **Seuil de bruit** (`seuil`) : 90e centile de `pic des 10 min après − moyenne des 15 min avant` sur les témoins de la chaîne. Il faut au moins **30 témoins** (`min_temoins`), sinon le seuil est `null` et le bilan n'est jamais lisible.
- **Lisible** (`lisible`) : vrai seulement si le bilan est complet, que `viewers ≥ 10 % de avant`, que `pic10 − avant > seuil` et que `pic10 > avant`. C'est la seule formule qui fait dire « hausse plus forte que d'habitude ».

#### Valeurs écrites

| Colonne | Calcul |
|---|---|
| `viewers` | viewers annoncés par Twitch pour le raid (`raid_events.viewers`) |
| `nb_avant`, `nb_apres` | relevés en live dans les 15 min avant, dans les 30 min après |
| `avant` | moyenne des viewers des relevés en live des 15 min avant (`null` sans relevé) |
| `pic10` | plus haut relevé en live des 10 minutes après le raid (instant du raid inclus) |
| `v30` | moyenne des relevés en live de +24 à +30 min, arrondie |
| `msg_min_avant` | messages par minute sur 15 min avant, minute du raid exclue : somme des messages ÷ 15 ; `null` si l'écoute est incomplète |
| `msg_min_apres` | messages par minute sur 30 min après, minute du raid exclue : somme ÷ 30 ; `null` si l'écoute est incomplète |
| `autres_raids` | autres raids reçus par la même chaîne dans la fenêtre (une hausse ne peut alors pas être attribuée à un seul raid) |
| `seuil`, `temoins` | voir ci-dessus |
| `lisible` | voir ci-dessus |

- **Règle de réécriture** : un bilan `complet` n'est jamais recalculé. Un bilan incomplet est recalculé tant que sa fenêtre est entière (détail arrivé en retard), puis figé (la purge n'écrase rien).
- **Verrou** : `pg_try_advisory_xact_lock(hashtext('raid_bilan'))`.
- **Conservation** : jamais purgé, comme `lives` ; moins de 1 Mo par mois selon le commentaire (commentaire de la table). Aucune donnée de viewer nominative.
- **Limites écrites dans le SQL** : avec `joursReleves = 1`, environ une heure de raids par jour est perdue ; un bilan incomplet n'est pas comparable ; le pic comprend les viewers du raid lui-même (c'est le point mis en avant dans l'interface).
- **Dépendances** : collecteur 2.13 (`snaps`), 2.5 (`minutes`), 2.18 (`ecoute`), 2.11 (`raid_events`), 3.21 (même logique de purge que `lives`).

## 4. Moteur de calcul du tableau de bord (`app/src/legacy/legacy.js`)

`legacy.js` (2 734 lignes) porte toute la logique de calcul. Il tourne dans le navigateur, en deux modes : « Ce navigateur » (`cfg.mode = 'local'`, ingestion directe du chat et de l'API Twitch dans IndexedDB) et « Collecteur » (`cfg.mode = 'cloud'`, lecture des tables Supabase par REST). Les résultats sont transmis à React par les événements `legacy:xxx` (voir `bridge.ts`, chapitre 5). Les fiches ci-dessous suivent l'ordre du fichier ; les numéros de lignes renvoient à `legacy.js`.

---

### 4.1 Constantes, unités et formats

- **Emplacement** : lignes 1-33.
- **Constantes** : `MIN`, `HOUR`, `DAY` en millisecondes ; `UNKNOWN = '?'` (jeu inconnu) ; `OFFLINE = 'Hors ligne'` (jeu d'une chaîne hors live) ; `PAL` (huit couleurs de chaînes, par rang) et `OTHER` (gris pour le reste).
- **Formats** : `fmt` (entier arrondi, séparateur français), `fmt1` (une décimale), `pct` (fraction en pourcentage, une décimale sous 10 %, sans décimale au-delà, « — » si non fini), `dur` (minutes, puis « h mm »).
- **Fonctions de date** : `tzParts` (découpage d'un instant en date et heure de Paris, avec cache par minute), `dayKey` (`AAAA-MM-JJ` de Paris), `hhmm`, `hourOf`, `parisMidnight` (minuit de Paris d'un instant, en tenant compte des changements d'heure), `dayLbl`.
- **Statistiques élémentaires** : `median` (valeur médiane d'un tableau, ou NaN si vide), `maxOf`, `minOf`.
- **Entrées / sorties** : aucune donnée propre ; ce sont les briques de toutes les fiches suivantes.
- **Règle de fuseau** : tous les jours et heures sont calculés dans `Europe/Paris`, quel que soit le réglage de l'ordinateur.

### 4.2 Bots : `isBot`

- **Emplacement** : lignes 4-6.
- **Règle** : identique au collecteur (fiche 2.2) : liste de 28 noms, plus les pseudos qui se terminent par `bot` et qui sont modérateurs, VIP ou diffuseurs.
- **Effet** : rien n'est compté pour un bot, en mode navigateur comme en mode collecteur.

### 4.3 Photos de profil et planètes : `setAvatar`, `avUrl`, `av`, `loadAvatars`

- **Emplacement** : lignes 51-71.
- **Objectif** : afficher la photo de chaque chaîne, collée sur sa planète (`window.planetInner`, `src/lib/planet.ts`).
- **Règle** : la photo vient de `info[c].img` (statut du collecteur) ou de `cfg.avatars` (gardée dans le navigateur). `loadAvatars` demande les photos à l'API Helix pour les chaînes suivies qui n'en ont pas, par lots de 100 ; chaque chaîne n'est demandée qu'une fois par session.
- **Sortie** : balises HTML `<span class="planet av">` ; l'anneau (`planetRing`) entoure les trois chaînes les plus fortes de la vue en cours.
- **Non calcul** : pas d'analyse, mais la couleur de chaque chaîne (`colorOf`, ligne 49) dépend du rang dans la liste affichée (huit premières couleurs, puis gris).

### 4.4 Stockage local : `idb`, `freshDB`, `prune`

- **Emplacement** : lignes 40-41 (structure), 74-79 (IndexedDB), 80-96 (`prune`).
- **Structure de la base locale** : `presence`, `minutes`, `snaps`, `events`, `words`, `vods`, `meta`, `clips`, `ecoute`, `switches`, `trackedMs`, `revs`, `hashed`.
- **Règle de conservation** (`prune`) :
  - en mode collecteur (`cfg.mode = 'cloud'`), les durées viennent de `collector_status.retention` (valeurs du collecteur, par défaut 14, 21, 60 et 30 jours) ;
  - **en mode « Ce navigateur », les durées par défaut de ce code sont 14 (minutes), 60 (présences, `jP`), 60 (événements), 30 (relevés)**. La présence est donc gardée 60 jours localement, contre 21 par défaut dans le collecteur : écart à connaître quand on compare les deux modes ;
  - les mots sont gardés 30 jours ; au-delà de 1 500 clés, seuls les 600 plus fréquents sont gardés (800 et 300 pour les emotes) ;
  - les VOD (30 jours), les métadonnées de chaîne (60 jours), les clips (30 jours), les périodes d'écoute (60 jours) et les passages (même durée que les présences) sont purgés.
- **Sortie** : base locale allégée ; pas d'analyse propre.
- **Dépendances** : `freshDB` (ligne 40) ; `dayKey` (4.1).

### 4.5 Temps d'écoute : `track`, `trackedMs`

- **Emplacement** : ligne 97.
- **Règle** : cumul en millisecondes du temps où la page est connectée au chat, à chaque sauvegarde. Sert au total « Temps d'écoute » du mode navigateur.

### 4.6 Périodes d'écoute (mode navigateur) : `noteListening`, `pageEcoute`

- **Emplacement** : lignes 98-107.
- **Règle** : identique au collecteur (fiche 2.18), avec une condition supplémentaire : le chat doit être ouvert (`ws.readyState === 1`). Une période est refermée après 4 minutes sans prolongation.
- **Sortie** : `DB.ecoute` (`c|s` → `{c, s, e}`).

### 4.7 Sauvegarde : `persist`

- **Emplacement** : lignes 108-112.
- **Règle** : sauvegarde dans IndexedDB si la base a changé (`dirty`) ou si la session n'est pas active. Avant : relève l'écoute, cumule le temps, vide les minutes en cours, puis applique `prune`.

### 4.8 Pseudonymisation locale : `cyrb53`, `hashUser`, `hashLegacy`, `restoreDB`

- **Emplacement** : lignes 124-147.
- **Règle** : empreinte de 13 caractères environ, `cyrb53(sel + ':' + pseudo)` en base 36, suivie de trois caractères d'une seconde empreinte `cyrb53(pseudo + ':' + sel, 7)`. Le sel `cfg.sel` est généré une fois dans ce navigateur (16 octets aléatoires).
- **Conséquence** : les empreintes du mode navigateur **ne sont pas celles du collecteur** (SHA-256, fiche 2.1) ; on ne peut pas croiser une base locale et la base Supabase.
- **Conversion** : `hashLegacy` convertit une base ancienne (pseudos en clair, `hashed` absent) en empreintes, une fois, et fusionne les présences qui deviennent identiques.
- **Limite** : `hashCache` est vidé au-delà de 200 000 pseudos.

### 4.9 Ingestion du chat (mode navigateur) : `onChat`, `flushOne`, `minuteRec`, `flushMinutes`

- **Emplacement** : `onChat` lignes 149-171 ; `minuteRec` ligne 181 ; `flushOne` lignes 183-187 ; `flushMinutes` ligne 188.
- **Règles** : identiques à la fiche 2.5 et 2.6 du collecteur (présence `u|c|d|g`, minute, humeurs, emotes, mots par chaîne et par jour), avec deux différences :
  1. **Passages entre chaînes** : `lastChanPage` garde la dernière chaîne de chaque empreinte ; un message suivant chez une autre chaîne moins de 3 heures plus tard ajoute un passage `a → b` du jour (fiche 2.8).
  2. **Fusion des minutes** (`flushOne`) : une minute déjà enregistrée (arrêt puis démarrage dans la même minute) est complétée : `m`, `r`, `h`, `n`, `q` additionnés, `u` maximum, `g` gardé s'il était connu, types `k` et emotes additionnés, top 3 des emotes recalculé.
- **Cas limites** : les types de messages `k` et les mots sont calculés à la réception du message, par les mêmes fonctions que le collecteur (fiche 4.39).
- **Sortie** : `DB.presence`, `DB.minutes`, `DB.words`, `DB.switches`, `DB.events`.

### 4.10 Événements du chat (mode navigateur) : `onNotice`, `onClearChat`, `addEvent`

- **Emplacement** : `onNotice` lignes 172-178 ; `onClearChat` ligne 180 ; `addEvent` ligne 123 ; modération `CLEARMSG` ligne 203.
- **Règles** :
  - `sub`, `resub` → `sub` ; `submysterygift` → `gift` (nombre de dons de masse, minimum 1) ; `subgift` sans identifiant de don collectif → `gift` ;
  - `raid` → `raid` avec `from` = pseudo de la chaîne qui raide et `n` = viewers annoncés (ici, le raid est directement dans `DB.events`, à la différence du collecteur qui l'envoie dans `raid_events`) ;
  - CLEARCHAT : `clear`, `timeout` ou `ban` (même règle qu'au collecteur, fiche 2.10) ;
  - CLEARMSG : **un événement `del` par message supprimé**, sans regroupement par minute (le collecteur regroupe).
- **Sortie** : `DB.events`.

### 4.11 Analyse du texte et type de message (copies locales) : `analyseText`, `classify`

- **Emplacement** : `analyseText` (lignes 508-521) et `classify` (lignes 532-550) de `legacy.js`. Les règles sont celles des fiches 2.3 et 2.4 ; la fiche 4.39 les détaille et les compare mot pour mot.
- **Attention** : ces fonctions doivent rester identiques à celles du collecteur (commentaire de `legacy.js` ligne 523 : « même règle que le collecteur »). Toute divergence fausse la comparaison entre les deux modes.

### 4.12 API Twitch depuis le navigateur : `helix`, `pollStreams`, `findVods`

- **Emplacement** : `helix` lignes 208-213 ; `pollStreams` lignes 215-233 ; `findVods` lignes 234-242.
- **Règles** :
  - le navigateur utilise **le jeton et l'identifiant de l'utilisateur** (`cfg.clientId`, `cfg.token`), pas le secret du collecteur ;
  - relevé de viewers : identique à la fiche 2.13 (`snaps`, `info`), avec `DB.snaps.push` ;
  - replay : essai à chaque relevé, quinze fois au plus par live, accepté à moins de 20 minutes du début (fiche 2.17) ;
  - pas de relevé `live = 0` deux fois de suite pour une même chaîne (le `was !== false` de la ligne 228).
- **Sortie** : `DB.snaps`, `DB.vods`, `info`, `curGame`.

### 4.13 Connexion au chat (mode navigateur) : `connect`

- **Emplacement** : lignes 190-205.
- **Règle** : connexion IRC anonyme, jointure des chaînes suivies espacée de 600 ms, reconnexion après 3 s si le chat se coupe, sans chien de garde (contrairement au collecteur, fiche 2.24). Le message `PING` est répondu.
- **Écart** : pas de liste à 100 chaînes ni de contrôle de lot ; le mode navigateur ne gère pas les lots, il stocke directement.

### 4.14 Passerelle Supabase (mode collecteur) : `sbH`, `sbReq`, `CLOUD_TABLES`, `CLOUD_OPTIONAL`

- **Emplacement** : lignes 244-255.
- **Règle** : en-tête `x-board-code` joint à chaque requête (fonction `board_ok`, fiche 3.25). Les tables `chan_meta`, `clips`, `ecoute`, `switches` sont optionnelles : une base ancienne peut ne pas les avoir (le tableau de bord ne plante pas, il affiche une demande de mise à jour).
- **Sortie** : lectures brutes, traitées ensuite par les fiches du chapitre 4.15 et suivants.

---

### 4.15 Démarrage et arrêt de la collecte navigateur : `start`, `stop`

- **Emplacement** : lignes 390-402.
- **Règle** : `start` ouvre le chat, lance un relevé de viewers, recharge les emotes et programme des tâches : rendu toutes les 5 s, sauvegarde toutes les 30 s, relevé toutes les 120 s, vidage des minutes toutes les 10 s. `stop` referme le chat, vide les minutes en cours et sauvegarde.
- **Sortie** : pas de donnée d'analyse ; ce sont les périodes d'écoute (4.6) et les tampons (4.9) qui en dépendent.

### 4.16 Périodes et début commun : `periodStart`, `commonStart`, `dataStart`

- **Emplacement** : lignes 405-417.
- **Objectif** : toutes les pages d'une même période portent sur les **mêmes** jours. Sans cela, « Tout » mélangeait par exemple deux jours de viewers actifs et six jours de messages (commentaire ligne 407-408).
- **Règles** :
  - `periodStart` : « Aujourd'hui » = minuit de Paris ; « 7 jours » = minuit de Paris il y a 6 jours (sept jours calendaires, aujourd'hui compris) ; « 30 jours » = il y a 29 jours ; « Tout » = 0. Le +12 h de la ligne 405 corrige le changement d'heure.
  - `commonStart` : le plus tardif des trois débuts suivants : minuit du premier jour de présence, première minute enregistrée, premier relevé de viewers.
  - `dataStart` = le plus tardif de `periodStart` et `commonStart`.
- **Cas limites** : si la base ne contient rien, `commonStart` vaut 0 et la période est « Tout ». Une chaîne ajoutée récemment n'a pas de données avant son ajout, mais la borne est globale : la période commence au plus tard de toutes les tables.
- **Sortie** : instant de début `t0` utilisé par `Q` (4.17). Le tableau de bord indique « partielle » quand le début commun dépasse le début demandé de plus de 30 minutes (CALCULS.md, Activité : couverture).
- **Dépendances** : `parisMidnight` (4.1), `DB.presence`, `DB.minutes`, `DB.snaps`, `period` (sélection de l'utilisateur).

### 4.17 Instantané filtré : `Q(all)`

- **Emplacement** : lignes 418-430.
- **Objectif** : fournir à toutes les analyses un même jeu de données filtré, calculé une seule fois par rendu.
- **Règles** :
  - `t0` = `commonStart()` si `all` (la Carte, qui n'a pas de période), sinon `dataStart()` ;
  - `pres` : présences dont le jour (`d`) est ≥ jour de `t0` ;
  - `mins` : minutes ≥ `t0`, **plus la minute en cours** (non encore vidée) de chaque chaîne ;
  - `snaps`, `events` : relevés et événements ≥ `t0` ; `clips` : clips dont le début est ≥ `t0` ;
  - `sw` : passages dont le jour ≥ jour de `t0` ;
  - **filtre final** : seulement les chaînes **affichées** (`shown()`, donc suivies et de la langue choisie). `sw` exige les deux extrémités affichées.
- **Sortie** : objet `{t0, pres, mins, snaps, events, clips, sw}`, base de 4.18 à 4.45 et des rendus React.
- **Dépendances** : 4.4, 4.16, 4.42 (`shown`).

### 4.18 Groupes d'empreintes : `usersBy`, `pairsOf`, `sharedCount`

- **Emplacement** : `usersBy` ligne 431 ; `sharedCount` ligne 440 ; `pairsOf` lignes 435-439.
- **Règles** :
  - `usersBy(pres, keyFn)` : pour chaque clé (par exemple une chaîne), l'ensemble des empreintes distinctes ;
  - `sharedCount(A, B)` : taille de l'intersection (on parcourt le plus petit ensemble) ;
  - `pairsOf(by, keys, max)` : pour chaque paire de chaînes `a`, `b` (la plus petite en premier) : `n` = communs, `share` = `n ÷ taille de a` (part des actifs de la plus petite vue chez l'autre), `j` = `n ÷ réunion` (indice de Jaccard). Résultat trié par `j` décroissant. Au-delà de `max` chaînes, on garde les plus actives.
- **Sortie** : liste `{a, b, n, share, j}` ; base de la Vue d'ensemble (« Paires les plus proches ») et de l'onglet Audiences.
- **Cas limites** : une chaîne sans aucun actif donne `share = 0`. Le classement est par ressemblance, pas par effectif (décision de CALCULS.md, « Paires »).
- **Dépendances** : 4.17.

### 4.19 Trajets entre chaînes : `flowsOf`

- **Emplacement** : lignes 441-458.
- **Objectif** : qui passe de quelle chaîne à quelle chaîne, combien de personnes, et après quel délai.
- **Règles** :
  1. **Source des personnes** : si la table `switches` est disponible et non vide, chaque ligne de `switches` (passage a → b) ajoute l'empreinte à la route a → b. Les personnes sont donc **distinctes par route** et par période.
  2. **Délai médian** : seul le calcul par présences en donne. Pour chaque empreinte ayant écrit chez plusieurs chaînes, les présences sont triées par premier message ; pour deux présences consécutives de chaînes différentes, l'écart `gap = premier message suivant − dernier message précédent` est gardé si `−10 min ≤ gap ≤ 3 h`, avec `max(gap, 0)`.
  3. Le délai de chaque route est repris de cette estimation (`o.gaps = e.gaps`) quand la route existe dans les deux sources.
  4. `multi` : nombre d'empreintes présentes dans plus d'une chaîne ; renvoyé avec les trajets (utilisé par l'onglet Audiences, ligne 1957 de `legacy.js`).
- **Sortie** : `{flows: [{a, b, n, gaps}], multi}` trié par `n` décroissant.
- **Limites** : sans `switches` (mode navigateur ancien, collecteur ancien), seule l'estimation sert, qui compte aussi les passages sans lien. Le délai médian reste une estimation à partir du premier et du dernier message de la journée.
- **Dépendances** : 4.17 (`pres`, `sw`), collecteur 2.8.

### 4.20 Séries et lissage : `bucket`, `minuteSeries`, `viewerSeries`

- **Emplacement** : `bucket` lignes 459-463 ; `minuteSeries` lignes 464-468 ; `viewerSeries` lignes 469-470.
- **Règles** :
  - `bucket(pts, maxN)` : si plus de `maxN` points, moyenne par paquets de largeur égale dans le temps ; une valeur nulle coupe le paquet et laisse un trou ;
  - `minuteSeries(mins, c, field)` : une valeur par minute ; un trou de plus de 5 minutes est marqué `null` ;
  - `viewerSeries(snaps, c)` : viewers par relevé en live ; `null` pour un relevé hors ligne ou un trou de plus de 6 minutes.
- **Sortie** : tableaux `[t, valeur]` pour les graphiques (`lineSpec`, 4.21 ; composants `LineChart` et `BarChart`).
- **Dépendances** : 4.17.

### 4.21 Espacements d'écoute : `listenGaps`

- **Emplacement** : lignes 471-478.
- **Objectif** : griser les périodes où aucune des chaînes n'était écoutée.
- **Règles** : rien n'est grisé avant le tout premier relevé d'écoute (`DB.ecoute`) ; les intervalles d'écoute des chaînes concernées sont fusionnés ; un trou de plus de 3 minutes est grisé. Une période d'écoute encore ouverte (`liveData()` vrai et relevé de moins de 3 minutes) s'étend jusqu'à maintenant.
- **Sortie** : liste de `[début, fin]` (ms) passée aux graphiques via `gaps`.
- **Dépendances** : collecteur 2.18 ou 4.6 ; `liveData` (4.36).

### 4.22 Graphiques : `lineSpec`, `niceMax`, `meterRows`, `heat`, `showTip`, `legendHtml`

- **Emplacement** : `lineSpec` lignes 488-491 ; `niceMax` ligne 492 ; `meterRows` lignes 493-497 ; `heat` ligne 498 ; `showTip` lignes 482-485 ; `legendHtml` ligne 487.
- **Règles** :
  - `lineSpec` : réduit chaque série à 500 points au plus (`bucket`), retire les séries sans valeur, transmet l'unité, `pct`, le plancher de l'axe `yFloor`, les trous (`gaps`) et la hauteur (190 par défaut) ;
  - `niceMax(v)` : plus petite valeur « ronde » (1, 2, 2,5, 5 ou 10 fois une puissance de dix) au-dessus de `v` ; 1 si `v` n'est pas positif ;
  - `meterRows` : barre proportionnelle au maximum des lignes (minimum 1 %) ; « Pas encore de données » si vide ;
  - `heat(r)` : couleur de fond bleue dont l'opacité vaut `0,07 + 1,1 × r`, plafonnée à 0,6, avec texte blanc au-delà de 0,38 ; rien si `r ≤ 0` ou non fini ;
  - `showTip` : bulle d'information bornée au cadre de la fenêtre.
- **Sortie** : spécifications (`lineSpec`) lues par `LineChart` ; HTML pour les autres.

### 4.23 Chaînes, couleurs et langues : `who`, `colorOf`, `LANG_FIX`, `langsOf`, `spokeOf`, `langOf`, `inLang`, `shown`, `buildLangSeg`

- **Emplacement** : `who` ligne 638 ; `colorOf` lignes 49-50 ; `LANG_FIX` lignes 602-608 ; `langsOf`, `spokeOf`, `langOf`, `inLang`, `shown` lignes 609-617 ; `buildLangSeg` lignes 618-626.
- **Règles** :
  - `LANG_FIX` : langues fixées à la main (27 chaînes) pour les cas que Twitch ne donne pas bien : les Américains (`us`, compté comme `en` au filtre), les chaînes qui streament dans plusieurs langues (par exemple `shadowkekw` : `ru`, puis `en`) ;
  - sinon, la langue du stream déclarée par Twitch (`chan_meta.lg`, deux premières lettres en minuscules) ;
  - `inLang(c, l)` : vrai si la chaîne parle la langue `l` (`*` = toutes ; `autre` = une langue qui n'est ni français ni anglais) ;
  - `shown()` : chaînes suivies, filtrées par la langue choisie. C'est la liste de **toutes** les analyses affichées ;
  - `buildLangSeg` : affiche le filtre (Toutes, Francophones, Anglophones, Autres) avec le nombre de chaînes de chaque langue ; n'apparaît que si au moins une langue est connue.
  - `colorOf` : rang dans `shown()` ; les huit premières chaînes ont une couleur de `PAL`, les suivantes la couleur `OTHER`.
- **Sortie** : liste de chaînes (`shown`) ; objet `{c, color, img}` (`who`).
- **Dépendances** : `metaLang` (4.24) ; `cfg.lang`.

### 4.24 Métadonnées de chaîne : `metaList`, `metaLast`, `metaAt`, `limited`, `chatModeLbl`, `chatLimitLbl`

- **Emplacement** : lignes 594-595, 609, 627-629, 640.
- **Règles** :
  - `metaList(c)` : relevés d'état de la chaîne, dans l'ordre ; `metaLast(c)` : le dernier ;
  - `metaAt(c, t)` : le dernier relevé d'état à l'instant `t` ;
  - `limited(cs)` : vrai si le chat est en mode lent, réservé aux abonnés, aux émotes, ou aux messages uniques ;
  - `chatModeLbl` : libellé des modes actifs (« mode lent 30 s », « abonnés seulement », « emotes seulement », « messages uniques », « followers seulement ») ;
  - `chatLimitLbl(c, t0)` : mode restreint du dernier relevé de la période.
- **Sortie** : libellés affichés dans « Par chaîne » et « Modération ».

### 4.25 Participation : `liveSlots`, `participation`, `participationOnce`

- **Emplacement** : `liveSlots` ligne 577 ; `participation` lignes 578-587 ; `participationOnce` lignes 590-591.
- **Objectif** : rapporter l'activité du chat à l'audience. Socle des blocs « Communautés investies », « Écrivent chaque minute », « Rang d'implication », des followers et de la comparaison des chaînes.
- **Entrées** : relevés `live = 1` de la chaîne (`snaps`), minutes de la chaîne (`mins`), présences non hors-ligne (`pres`).
- **Règles** :
  1. `avgV` = moyenne des viewers de tous les relevés en live. Sans relevé ou si `avgV ≤ 0`, résultat vide.
  2. `liveMin` = nombre de tranches de 2 minutes couvertes par un relevé en live, × 2 (les relevés supplémentaires ne rallongent pas le live).
  3. Pour chaque minute de chat de la chaîne, on lui associe le dernier relevé pris au plus 30 s après le début de la minute, et à moins de 150 s avant. Minutes non associées : ignorées.
  4. `su` = somme des auteurs distincts par minute ; `sm` = somme des messages.
  5. **Indicateurs** :
     - `perMin` = `su ÷ liveMin ÷ avgV` : part moyenne des viewers qui écrivent chaque minute (« Écrivent chaque minute ») ;
     - `msgK` = `sm ÷ liveMin ÷ avgV × 1 000` : messages par minute pour 1 000 viewers (« Messages pour 1 000 viewers ») ;
     - `uniq` = personnes distinctes de la période (présences hors « Hors ligne ») ÷ `avgV` : « viewers actifs ÷ viewers » (peut dépasser 100 % sur plusieurs jours, voir CALCULS.md).
- **Cas limites** : `perMin` ne compte que les minutes couvertes par un relevé ; une chaîne en live sans relevé dans la période n'a pas de participation.
- **Sortie** : `{avgV, liveMin, perMin, msgK, uniq}` ou `null` ; `participationOnce` la garde en cache par instantané.
- **Dépendances** : 4.17 ; collecteur 2.5, 2.13.

### 4.26 Mesures par minute en live : `partBy`

- **Emplacement** : lignes 630-636.
- **Règle** : même association minute / relevé que la fiche 4.25, mais limitée aux minutes qui satisfont un critère `pred` (par exemple une minute où la chaîne avait la pub déclarée). Renvoie `n`, `perMin = Σ auteurs ÷ Σ viewers`, `msgK = Σ messages ÷ Σ viewers × 1 000`.
- **Sortie** : utilisé par `brandData` (4.28). Notez la différence avec 4.25 : ici on pondère par la somme des viewers des minutes retenues, pas par la moyenne du live.

### 4.27 Followers et croissance : `followersData`

- **Emplacement** : lignes 641-645.
- **Objectif** : classer les chaînes par followers, et montrer la croissance.
- **Règles** : pour chaque chaîne affichée, le dernier total de followers (`fol`) du dernier relevé d'état ; la croissance est `(dernier − premier) ÷ (durée en ms) × 24 h`, calculée seulement si le premier et le dernier relevés sont espacés d'au moins 20 heures (`span ≥ 20 × HOUR`). `avgV` = viewers moyens (4.25). Tri : followers décroissants.
- **Sortie** : liste `{c, color, img, fol, avgV, grow}` (`grow` en followers par jour, ou `null`).
- **Limite** : premier relevé de followers à partir de l'arrivée des relevés d'état (collecteur 1.2).

### 4.28 Contenu de marque, avec ou sans : `brandData`

- **Emplacement** : lignes 647-654.
- **Objectif** : voir si la participation change quand la chaîne déclare du contenu de marque (publicité intégrée).
- **Règles** : `null` s'il n'existe aucun relevé d'état ; pour chaque chaîne affichée ayant des relevés, `partBy` est calculé sur les minutes où le dernier relevé (`metaAt`) déclare la marque (`br = 1`) et sur celles où il ne la déclare pas (`br = 0`). Une chaîne n'est retenue que si chacun des deux groupes a au moins 15 minutes.
- **Sortie** : lignes `{champs de la chaîne, with: {msgK, perMin}, without: {msgK, perMin}}`, ou `[]` si rien n'est comparable.
- **Limite** : corrélation seulement. Les chaînes à marque ne sont pas les mêmes jours que les autres.

### 4.29 Modération : `MOD_TYPES`, `modStart`, `modData`

- **Emplacement** : lignes 655-671.
- **Objectif** : classer les chaînes par sanctions et messages supprimés, rapportés aux messages.
- **Règles** :
  - `modStart(types)` : premier événement du type demandé, pour dire depuis quand le relevé existe (les sanctions depuis collecteur 1.6, les messages supprimés depuis 1.6.1) ;
  - `tS` = début du relevé des sanctions (`ban`, `timeout`, `clear`), `tD` = début du relevé des suppressions (`del`), chacun borné à `t0` ;
  - `rate(c, ev, t1, types)` : sanctions (`ban` + `timeout`) pour 1 000 messages, depuis `t1`, seulement si au moins **200 messages** ont été écrits dans la même chaîne depuis `t1`, sinon `null` ;
  - `drate` : messages supprimés pour 1 000 messages, même règle, sur `del` ;
  - par chaîne : `ban`, `to` (timeout), `clr` (clear), `del`, `limited` (mode restreint de la période), `msgs` (la chaîne a un message dans la période) ;
  - lignes retenues : seulement celles qui ont au moins une sanction, un effacement ou un message ; tri : `rate` décroissant (`null` en dernier), puis sanctions, puis `drate`.
- **Sortie** : `{rows, noDel}` ; `noDel` vaut vrai si aucun message supprimé n'a encore été relevé (un relevé plus récent).
- **Limite** : Twitch n'indique pas le modérateur ; la règle de la fiche 2.10 supprime le pseudo.

### 4.30 Clips et moments forts : `clipStats`, `clipsData` (fiche 5.16), `momentsData` (fiche 5.16)

- **Emplacement** : `clipStats` lignes 672-681.
- **Règles** : pour chaque clip (chaînes choisies), les minutes couvertes par le clip (de son début à sa fin, arrondies à la minute) ; si au moins une minute est présente : `peak` = minute la plus bavarde du clip ; `base` = médiane des messages des 20 minutes précédant le début du clip, seulement si au moins 5 minutes sont disponibles ; `score = m ÷ max(base, 1)` ; `va` = part des vagues dans les types de cette minute (`k.va ÷ total`).
- **Sortie** : `{champs du clip, m, base, score, va}` ; `score` et `va` peuvent être `NaN`.

### 4.31 Moments à clipper : `moments`

- **Emplacement** : lignes 683-692.
- **Objectif** : trouver les minutes qui méritent un clip.
- **Règles** : une minute est un moment si son nombre de messages `m` est au moins **10** et au moins **2,5 fois la médiane** des messages des 20 minutes précédentes (au moins 5 minutes disponibles). `score = m ÷ max(base, 1)`. Classement par score décroissant ; deux moments de la même chaîne doivent être espacés d'au moins 10 minutes ; limite par défaut de 8 (10 ou 12 dans l'onglet Clip).
- **Sortie** : liste de minutes `{champs de la minute, base, score}`.
- **Dépendances** : collecteur 2.5.

### 4.32 Humeur dominante d'une minute : `moodOf`

- **Emplacement** : lignes 693-694.
- **Règle** : parmi rire, hype, négatif et questions, la catégorie au plus grand nombre de messages est retenue **si** elle représente au moins 20 % des messages de la minute ; sinon rien.
- **Sortie** : libellé (« Rire », « Hype », « Négatif », « Questions ») ou chaîne vide.

### 4.33 Lien horodaté vers le replay : `vodLink`

- **Emplacement** : lignes 695-696.
- **Règle** : replay de la chaîne le plus récent commencé moins de 48 heures avant `t` ; le lien pointe à `t − début − 30 s`, en heures, minutes et secondes (`?t=XhYmZs`). Rien si aucun replay.
- **Sortie** : URL `https://www.twitch.tv/videos/<identifiant>`.

### 4.34 Changements de jeu : `switchesOf`

- **Emplacement** : lignes 698-708.
- **Objectif** : mesurer l'effet d'un changement de jeu sur les viewers et les messages.
- **Règles** : un changement est détecté quand deux relevés en live consécutifs (espacés d'au plus 6 minutes) ont des jeux différents. Pour chaque changement à l'instant `t` :
  - `vB` = moyenne des viewers des relevés **d'avant** dans les 20 minutes, sur l'ancien jeu (au moins 3 relevés) ;
  - `vA` = moyenne des viewers des relevés **d'après** dans les 20 minutes, sur le nouveau jeu (au moins 3 relevés, et seulement si les 20 minutes sont écoulées) ;
  - `mB` = messages par minute dans les 20 minutes d'avant (au moins 3 relevés) ; `mA` = messages par minute dans les 20 minutes d'après (si terminé) ;
  - tri par date décroissante.
- **Limite** : les messages sont divisés par 20 même si le live vient de commencer (CALCULS.md) ; la moyenne ne tient pas compte des trous.
- **Dépendances** : 4.20, collecteur 2.13 et 2.5.

### 4.35 Variation relative : `rel`

- **Emplacement** : ligne 709.
- **Formule** : `a ÷ b − 1` si les deux valeurs sont finies et `b > 0`, sinon `NaN`.
- **Sortie** : pourcentage d'évolution (utilisé par les alertes « décolle » et « ralentit » et les comparaisons).

### 4.36 Chaîne en direct : `liveData`, `liveFirst`, `hasApi`, `collectorOnline`

- **Emplacement** : `liveData` ligne 356 ; `collectorOnline` ligne 338 ; `hasApi` ligne 355 ; `liveFirst` ligne 1769.
- **Règles** :
  - `collectorOnline` : le dernier signe de vie du collecteur date de moins de 3 minutes ;
  - `liveData` : la collecte tourne dans ce navigateur, ou la base est connectée et le collecteur est en ligne ;
  - `hasApi` : en mode collecteur, vrai si l'API est en état `ok` ou si des relevés existent ; en mode navigateur, si le jeton Helix est renseigné ;
  - `liveFirst` : tri des chaînes en direct d'abord, puis le reste.
- **Sortie** : booléens et listes ordonnées.

---

### 4.37 Onglet Chat : `renderChat`

- **Emplacement** : lignes 713-746 (événement `legacy:chat`).
- **Objectif** : répartition des messages par humeur et par type, mots et emotes les plus utilisés, et courbes.
- **Entrées** : `DB.words` (un enregistrement par chaîne et par jour, à partir de `d0`), `kindsOf` (4.38), `q.mins`, `listenGaps`.
- **Règles** :
  - `agg` : somme des messages `n`, des humeurs, des emotes et des mots des chaînes affichées (une seule chaîne si `selChat` est précisé) ;
  - **part par humeur** = humeur ÷ messages totaux (`N`) ;
  - **types de messages** (`kinds`) : `react` = (`re` + `va`) ÷ total ; `wave` = `va` ÷ total ; `inter` = (`ad` + `co`) ÷ total ; `ad`, `co`, `cm` séparés ;
  - **classement des chaînes par type** (`kindRows`, seulement si toutes les chaînes sont choisies, au moins deux chaînes avec 20 messages au moins) : trié par part d'interactions décroissante ;
  - **humeurs par chaîne** (`moodRows`) : part de chaque humeur par chaîne, avec l'emote la plus utilisée ;
  - **courbe des humeurs** (`moodChart`) : par tranche de 10 minutes, part de rire, hype, négatif et questions sur les messages (en %), uniquement si la tranche a au moins 5 messages ;
  - **courbe des types** (`kindChart`) : par tranche de 10 minutes, part des réactions, interactions et commentaires (en %), si au moins 5 messages ;
  - **emotes** : 15 premières, avec part sur le total ; **mots** : 20 premiers (sans recalcul de pondération) ;
  - le chat est classé par « Conversation » puis « Réaction » dans `kindRows`, la plus conversationnelle en tête.
- **Sortie** : événement `legacy:chat` avec `{all, ch, list, n, moods, kinds, kindRows, moodRows, emotes, words, moodChart, kindChart}`.
- **Limites** : les précisions des règles ne sont pas mesurées (CALCULS.md) ; les mots et emotes ne sont comptés que pour les chaînes affichées ; le classement `kindRows` ne tient pas compte de la période au-delà de `d0`.

### 4.38 Types de messages : `KINDS`, `REACT`, `INTER`, `ksum`, `ktot`, `kindsOf`

- **Emplacement** : `KINDS` lignes 524-526 ; `REACT`, `INTER` ligne 527 ; `ksum` ligne 528 ; `ktot` ligne 529 ; `kindsOf` lignes 551-552.
- **Règles** :
  - `KINDS` : libellés et couleurs des sept types (`re` Réactions, `va` Vagues, `ad` Vers le streamer, `co` Entre viewers, `cm` Commentaires, `ct` Courts, `cmd` Commandes) ;
  - `REACT` = `re`, `va` ; `INTER` = `ad`, `co` ;
  - `kindsOf(q, chans)` : somme des compteurs de types `W.k` des journées ≥ `d0` des chaînes données.
- **Sortie** : compteurs par type.

### 4.39 Analyse du texte et type de message dans le navigateur : `analyseText`, `classify`, `RX`, `STOP`, `END`, `MOODS`

- **Emplacement** : `RX` lignes 502-506 ; `STOP` ligne 500 ; `analyseText` lignes 508-521 ; `classify` lignes 530-550 (`SECOND`, `recentByChan`, `chanRx` lignes 530-531).
- **Règle** : **identiques** à la fiche 2.3 et 2.4 du collecteur, mot pour mot : même liste de mots vides (173), mêmes expressions, même fenêtre de 15 secondes pour les vagues, même ordre de décision. Correction de la fiche 4.9 et 4.11 : la divergence éventuelle ne vient pas de ces fonctions.
- **Sortie** : emotes, humeurs, mots et type de chaque message.

### 4.40 Emotes externes du navigateur : `loadEmotes`, `isExt`, `getJson`

- **Emplacement** : lignes 553-571.
- **Règle** : même logique que la fiche 2.12, mais avec `helix` du navigateur (jeton de l'utilisateur) ; un seul appel par chaîne, identifiant gardé dans `uidOf`.
- **Sortie** : ensembles `ext`, `extGlobal`.

---

### 4.41 Chargement du bilan (JavaScript) : `raidBilans(c)`

- **Emplacement** : `app/src/legacy/legacy.js` lignes 2690-2716 (commit `0100d9c`, fonction à la ligne 2696), exposé par `window.raidBilans`.
- **Objectif** : lire les bilans des raids reçus par une chaîne, les 200 plus récents, à la demande (pas de synchronisation).
- **Entrées** : `raid_bilan` (colonnes `ts, from_channel, viewers, etat, avant, pic10, v30, msg_min_avant, msg_min_apres, autres_raids, seuil, lisible`), filtrées sur `to_channel = c`, ordre décroissant.
- **Règles** :
  1. Hors base (mode « Ce navigateur ») : `{state: 'local'}`.
  2. Table absente (erreurs `PGRST205`, `42P01`, `404`) : `{state: 'absent'}`, retenu 10 minutes pour cette clé de connexion.
  3. Clé refusée (`401`, `403`, `42501`) : `{state: 'denied'}`. Un mauvais code, lui, ne rend que zéro ligne.
  4. Doublons : parcours du plus ancien au plus récent ; un raid de la même chaîne d'origine à moins de 60 secondes du précédent est écarté. Les raids venant de la chaîne elle-même, ou au nom de connexion invalide (`validLogin`), sont écartés.
  5. Chaque ligne garde `open` (la chaîne d'origine est suivie, donc cliquable), `readable` (= `lisible`), et les valeurs (`before`, `peak`, `after30`, `threshold`, `msgBefore`, `msgAfter`, `others`) ; `null` si absent.
  6. `truncated` vaut vrai si les 200 lignes ont été atteintes.
- **Sortie** : `{state: 'ok', rows, truncated}` (`rows` du plus ancien au plus récent, après l'inversion finale).
- **Limite** : seuls les raids reçus par une chaîne **suivie** ont un bilan (la table ne lit que le détail gardé).

### 4.42 Affichage du bilan (React) : `components/channel/raid-bilan.tsx`

- **Emplacement** : `app/src/components/channel/raid-bilan.tsx` (202 lignes), inséré dans `channel.tsx` ligne 199 ; types `RaidBilanRow` et `RaidBilans` dans `app/src/legacy/bridge.ts` lignes 349-368.
- **Objectif** : montrer, pour chaque raid reçu sans filtre de période, les trois chiffres avant / pic / +30 minutes et le verdict.
- **Verdict** (`verdict`, `raid-bilan.tsx`, lignes 28-34 à la date de 0138978) : l'ordre est celui-ci (modifié le 29/11 dans `0138978`) :
  1. `readable` vrai → « Hausse plus forte que d'habitude » ;
  2. `viewers < 0,1 × avant` (avant connu) → « Raid trop petit pour être isolé (moins de 10 % de l'audience) » ;
  3. `threshold` absent → « Pas assez de moments de comparaison » ;
  4. sinon → « Pas distinguable des variations habituelles ».
- **Affichage** : avant, pic en 10 min, vers +30 min (`—` si absent), messages par minute avant et après si les deux sont connus, « N autre(s) raid(s) reçu(s) dans la même fenêtre » si `others > 0`.
- **Liste** : seuls les bilans `complet` sont détaillés, cinq d'abord, puis « Afficher les N autres » (`LIMIT = 5`). Les bilans incomplets ne donnent aucun chiffre : une phrase les compte par cause (`CAUSES`).
- **Cas limites** : état `local`, `absent`, `denied`, `error` (avec bouton « Réessayer ») et « aucun bilan » ont chacun leur message. Une exception dans le bloc est contenue (`Guard`) pour ne pas vider « Par chaîne ».
- **Dépendances** : 4.41 ; la fonction `raidBilans` est appelée à chaque changement de `refresh` (clé donnée par l'ancien code).

### 4.43 Carte : sélection des chaînes, vues, filtres et message « pourquoi vide » : `renderMap(q)`

- **Emplacement** : `legacy.js` lignes 945-1019 (calcul avant le dessin), événement `legacy:map` (ligne 986).
- **Objectif** : montrer la relation entre chaînes (viewers actifs communs) sur tout le détail disponible (`q = Q(true)`, sans période), et la présence en direct (taille des planètes = viewers en direct).
- **Vues** (`cfg.mapMode`) : `all` (toutes les chaînes), `groups` (groupes détectés, une couleur par groupe), `sel` (« Ma sélection », chaînes cochées, quelle que soit la langue). Au premier affichage, si « Ma sélection » a moins de 2 chaînes suivies, la vue revient à « Toutes » (ligne 953).
- **Règles de base** :
  - `isLive(c)` = `info[c].live` ; `liveV(c)` = viewers en direct (0 si hors ligne) ; `vis(c)` = chaîne visible (hors ligne seulement si `cfg.mapSleep`) ;
  - `by` = empreintes actives par chaîne (`usersBy(q.pres, p => p.c)`) ; une chaîne en direct sans présence reçoit un ensemble vide (ligne 960) ;
  - `has(c)` : en vue `groups`, au moins **5** viewers actifs ; sinon, en direct ou avec au moins un viewer actif ;
  - **filtre « Audience minimale »** (`cfg.mapMin`, seuils 50, 200, 1 000 viewers en direct) : proposé seulement si le seuil laisse au moins 3 chaînes et en écarte vraiment ;
  - **filtre « Jeu en cours »** : les 8 jeux les plus présents parmi les chaînes actives (`gameOf` = jeu du direct) ; un jeu absent revient à « Tous » sans effacer le choix ;
  - `nodes` = chaînes retenues (`active`), `size` = nombre de viewers actifs de la chaîne.
- **Minimum d'une carte** : 3 chaînes (2 en vue « Ma sélection »). En dessous, un message dit pourquoi : sélection insuffisante, filtres trop serrés, personne en direct (proposition d'afficher les chaînes endormies), ou pas assez de viewers actifs pour la vue Groupes.
- **Sorties** : `panel` (langue, vue, filtres, chaînes cochées, recherche, groupes, solitaires) envoyé à React par `legacy:map`.

### 4.44 Liens entre chaînes de la carte : arêtes, Jaccard, limite par chaîne

- **Emplacement** : `legacy.js` lignes 996-998.
- **Règles** :
  1. Pour chaque paire de chaînes retenues, `s` = viewers actifs communs (`sharedCount`) ; une arête n'existe que si `s ≥ 2`.
  2. `j` = `s ÷ (taille A + taille B − s)` : indice de Jaccard (ressemblance).
  3. Par chaîne, on garde les **4** arêtes au plus les plus fortes en `j` (**6** en vue « Ma sélection »). Une arête gardée par l'une des deux extrémités est retenue (ensemble `keep`).
- **Sorties** : `edges` `{a, b, n, j}`, utilisées pour la disposition, les groupes et l'épaisseur des traits.
- **Cas limites** : une chaîne sans arête reste isolée ; un lien à moins de 2 communs n'est jamais tracé.

### 4.45 Groupes (communautés) : `communities(nodes, edges)`

- **Emplacement** : lignes 759-768 ; appel ligne 999.
- **Algorithme** : propagation d'étiquettes pondérée. Chaque chaîne prend l'étiquette qui pèse le plus dans son voisinage, avec pour poids la valeur `j` de chaque lien. À égalité, l'étiquette la plus petite l'emporte. Au plus 20 passes ; arrêt si rien ne change.
- **Entrées** : `nodes`, `edges` (4.44).
- **Sorties** : `lab` (chaîne → étiquette) ; `groups` regroupe les chaînes par étiquette, trié par taille de groupe **décroissant** sur la somme des viewers actifs ; les numéros de groupe (`gnum`) ne comptent que les groupes de deux chaînes ou plus (`m.length > 1`).
- **Couleurs** : en vue `groups`, les huit premiers groupes ont une couleur de `PAL`, le reste `OTHER`. Hors de cette vue, tout est en `MAP_COL` (violet) et les liens en `MAP_LINK` (lavande).
- **Limite** : déterministe mais sensible à l'ordre des chaînes et au seuil de 4 liens par chaîne ; un lien faible peut faire basculer une chaîne d'un groupe à l'autre. Les groupes sont donc des « ensembles qui se ressemblent », pas des communautés certifiées.

### 4.46 Passages sur les liens : `pass`, `EDIR`, `passN`, `passWords`

- **Emplacement** : `pass` et `passN` lignes 1007-1009 ; `EDIR` ligne 1011 ; `passWords` lignes 1436-1438 ; `flowsOf` (4.19).
- **Règles** :
  - `pass` : nombre de personnes passées de `a` à `b` (sens orienté), issu de `flowsOf(q.pres, q.sw)` ;
  - `EDIR` : sens dominant d'un lien, seulement si au moins **10** passages dans les deux sens et **60 %** dans un même sens : `1` (de a vers b), `−1` (de b vers a), `0` (aucun sens net) ;
  - `passWords(o, out, inn)` : moins de 10 passages en tout → « trop peu de passages pour un sens » ; sinon « surtout vers / depuis o » si l'un des sens dépasse 60 % ; sinon « dans les deux sens ».
- **Sorties** : traits pointés et texte de la fiche. Un passage n'est jamais une personne unique si un viewer a changé plusieurs fois (fiche 2.8).

### 4.47 Planètes et systèmes : étoile, planètes, anneaux, régularité

- **Emplacement** : `legacy.js` lignes 1046-1106.
- **Objectif** : montrer chaque groupe comme un système solaire. Étoile = la chaîne qui a le plus de viewers actifs du groupe ; planètes = les autres, à une distance qui traduit la part de leurs viewers vue chez l'étoile.
- **Règles** :
  1. **Étoile** `s` du groupe : maximum de `by.get(c).size` ; à égalité, la première rencontrée (`reduce`, `>` strict).
  2. **Part partagée** d'une planète : `sharedCount(planète, étoile) ÷ taille de la planète` (ligne 1074) ; les planètes sont triées par part décroissante : la plus liée est la plus proche.
  3. **Anneaux** : `r0 = rayon de l'étoile + 14 + plus grand rayon de planète` ; le nombre de planètes par anneau est `max(1, ⌊2π r ÷ (2 R_max + 16)⌋)`.
  4. **Demi-grand axe** `RR` : répartition des planètes entre le premier et le dernier anneau.
  5. **Vitesse angulaire** `NM` (radians par seconde) : `2π ÷ max(45, 120 × (a ÷ 60)^1,5 ÷ mf)`, où `a` = distance en pixels et `mf = clamp(√(taille de l'étoile ÷ taille moyenne des étoiles), 0,7 ; 1,4)`. Un tour dure au moins 45 secondes : plus l'orbite est grande, plus il est lent (loi de Képler), plus l'étoile est grosse, plus il est rapide. Ce sont des durées de **dessin**, pas une donnée.
  6. **Régularité** `KI` (fonction `irregular`, ligne 1068) : pour chaque jour où la planète a au moins 5 viewers actifs, part partagée avec l'étoile ce jour-là ; `KI = min(1 ; écart type ÷ moyenne)` sur les jours retenus, s'il y en a au moins 2 ; `NaN` sinon ; `1` si la moyenne est nulle.
  7. **Libellé de rôle** (`roleTxt`, ligne 1420) : « seule » ; « étoile · N planète(s) » ; « planète de <étoile> » suivi de « partage régulier » si `KI < 0,25`, « partage variable » si `KI < 0,55`, « partage irrégulier » sinon ; rien si `KI` est `NaN`.
  8. Les systèmes et les chaînes seules s'écartent les uns des autres et du logo, par des forces répétées 160 fois.
- **Sorties** : positions, orbites, libellés de rôle. Les seuils 0,25 et 0,55 sont des choix de présentation : ils ne sont pas mesurés.
- **Dépendances** : 4.17 (`q.pres`, présences de tous les jours), 4.44.

### 4.48 Fiche d'une chaîne sur la carte : voisines, parts, passages, texte d'info-bulle

- **Emplacement** : `neighbours` ligne 1427 ; `renderInfo` lignes 1428-1431 ; `tipHtml` lignes 1432-1438 (info-bulle).
- **Règles** :
  - `neighbours(id)` : voisines reliées par un trait, triées par communs décroissants ; `n = sharedCount` ;
  - fiche (`renderInfo`) : libellé de rôle (4.47), groupe, « N en live » ou « hors live », nombre de viewers actifs, et jusqu'à **6** voisines avec `share = n ÷ taille de la chaîne`, `n`, `out` (passages vers la voisine) et `inn` (passages depuis la voisine) ;
  - info-bulle : trois voisines au plus, sauf quand la chaîne est déjà choisie (la fiche prend alors le relais).
- **Sorties** : objets `{info}` envoyés à React par `notify`.

### 4.49 Mise en place de la carte (dessin) : `mount(els)`, positions de base, `spread`

- **Emplacement** : `legacy.js` lignes 1024-1117.
- **Règles** :
  - taille d'une planète : `12 + 14 × √(viewers ÷ viewers max)` pixels de rayon pour une chaîne en direct, `8,5` hors ligne, multipliée par `rScale = max(min(1, largeur ÷ 900) ; 0,7)` ;
  - largeur des noms (`textWidth`) : normale et grasse ;
  - disposition (`layoutMap`, 4.50) puis écartement (`spread`) : deux ronds ne se recouvrent pas ; un rond ne touche pas la planète Twitch ;
  - positions épinglées à la main (`cfg.mapPins`) : conservées en fraction du cadre.
- **Sorties** : coordonnées écran. Pas d'analyse propre : le rayon est une représentation visuelle de l'audience.

### 4.50 Disposition des ronds : `layoutMap(nodes, edges, gl, R, LW, W, H, full, view)`

- **Emplacement** : lignes 787-877 (commentaire de réglage lignes 769-786).
- **Objectif** : placer les chaînes pour que les voisines qui partagent des viewers soient proches, que les groupes restent groupés et que les liens se croisent peu.
- **Méthode** :
  1. secteurs par groupe autour du logo, ordre des groupes qui minimise `Σ liens × écart angulaire` (permutations jusqu'à 8 groupes) ;
  2. forces : répulsion entre voisins proches, poussée entre chaînes qui se chevauchent, longueur visée d'un lien `max(rayons + 6 ; s × (0,5 + 0,9 × (1 − w)))`, où `w = j ÷ plus fort j des liens` (plus court pour un lien fort), cohésion de groupe (coefficient `0,5`), gravité `0,03`, bords et logo ;
  3. échange de deux chaînes d'un même groupe si cela réduit les croisements de liens ;
  4. quatre départs différents, on garde la disposition au score le plus bas : `croisements + 3 × voisines les plus proches d'un autre groupe` ;
  5. agrandissement du nuage jusqu'aux bords, au plus ×2, et au plus 35 % de déséquilibre entre largeur et hauteur.
- **Cache** : `mapLayouts[vue]` garde les positions en fraction du cadre ; un recalcul complet n'a lieu que pour une chaîne nouvelle ou sur demande (« Réorganiser »).
- **Limites** : les constantes (`K`) ont été choisies sur une carte de 53 chaînes (commentaire ligne 799) ; le score est une heuristique.

### 4.51 Systèmes : mouvement et profondeur (3D normalisée)

- **Emplacement** : lignes 1118-1200 environ (quaternion `qMul`, `qRot`, `toScreen`, `toBase`, perspective `PERS`), et boucle d'animation lignes 1282-1761.
- **Nature** : affichage seulement. Aucune valeur n'en sort. La rotation, la perspective et le déplacement des planètes ne portent pas d'analyse.

### 4.52 Événements animés : passages, messages, abonnements, dons, raids

- **Emplacement** : `fire(i, now, kind, o)` lignes 1707-1761 ; `readActivity` ligne 1565 ; `orbitStep` ligne 1594.
- **Règles** :
  - `msg` : lumière et onde sur la chaîne ; `new` : arrivée d'un viewer ;
  - `pass` : comète sur le lien orienté entre les deux chaînes ; `notePassage(a, b)` enregistre le passage ;
  - `sub` ou `gift` : pastille `♥` avec « Abonné » ou « N offert(s) » et des étincelles (au plus 14 pour un don de masse).
- **Nature** : animation déclenchée par les événements du chat en direct (`readActivity`). Ce n'est pas une mesure stockée : rien n'est compté ici qui ne l'ait déjà été ailleurs.

### 4.53 Commandes de la carte et actions : `mapAction`, `zoomIn`, `zoomOut`, `fit`, `recenter`, `select`, `find`, `group`, `stop`

- **Emplacement** : lignes 1532 (`stop`), 1374-1440 (zoom, déplacement, centrage, sélection, groupe) et `mapAction` ligne 902-917.
- **Règles** : zoom borné entre 0,5 et 8 ; une chaîne choisie est centrée à un zoom d'au moins 1,6 ; « Groupes » met en avant un groupe (identifié par une de ses chaînes, pour survivre à un changement de numéro).
- **Sortie** : aucune donnée ; ce sont les commandes lues par React.

---

## 5. Vue d'ensemble et onglets (calculs de `legacy.js`)

Chaque onglet est calculé par une fonction `xxxData` ou `renderXxx(q)`, puis transmis à React par l'événement `legacy:xxx`. Les fiches suivent l'ordre de `legacy.js`. Le filtre de période et de langue s'applique à tout, sauf mention contraire.

### 5.1 Vue d'ensemble : indicateurs de tête (`renderOverview`, KPI)

- **Emplacement** : `legacy.js` lignes 1949-1986 (`renderOverview`), événement `legacy:overview`.
- **Objectif** : quatre chiffres clés de la période dans le chat.
- **Entrées** : `q.pres` (présences), `q.mins` (minutes), `q.events` (événements), `q.sw` (passages).
- **Règles** :
  1. **Viewers actifs uniques** = nombre d'empreintes distinctes dans `q.pres`, toutes chaînes confondues. Sous-titre : « ont écrit au moins un message ».
  2. **Actifs dans 2 chats ou plus** = `multi` de `flowsOf` (fiche 4.19) ; sous-titre = `multi ÷ actifs uniques` en pourcentage.
  3. **Messages** = somme de `m` sur les minutes de `q.mins`. Tendance : `msgTrend` (5.2).
  4. **Abonnements et subs offerts** = somme de `n` des événements `sub` et `gift`.
- **Sortie** : tableau `kpis` `{label, value, hint, trend, trendLabel}`.
- **Limites** : les viewers actifs ne comptent que ceux qui ont écrit ; « Actifs dans 2 chats » se lit dans les chaînes suivies seulement.

### 5.2 Tendance des messages : `msgTrend`

- **Emplacement** : `legacy.js` lignes 1992-1995.
- **Règle** : tranches d'une heure si la période commence il y a deux jours ou moins, sinon d'un jour ; 60 tranches au plus ; la courbe n'existe qu'avec au moins 3 tranches et des messages.
- **Sortie** : `{trend, label}` avec `label` = « courbe par heure » ou « courbe par jour ».

### 5.3 Courbes de la Vue d'ensemble : messages par minute et viewers

- **Emplacement** : `legacy.js` lignes 1973-1978.
- **Règles** :
  - les chaînes retenues sont les huit qui ont le plus de messages sur la période (ou, à défaut, les chaînes en direct) ;
  - `msgChart` : messages par minute (`minuteSeries`, trous de plus de 5 min coupés), avec les périodes non écoutées grisées (`listenGaps`) ;
  - `viewerChart` : viewers par relevé en live (`viewerSeries`), seulement si l'API est disponible.
- **Sortie** : deux `lineSpec` (4.22).
- **Compteur** : `chartOf` = nombre de chaînes montrées sur le nombre de chaînes suivies.

### 5.4 Classement des chaînes de la Vue d'ensemble : `channels`

- **Emplacement** : lignes 1966-1971.
- **Règles** (par chaîne affichée, en direct d'abord) :
  - `viewers` = viewers en direct ; `peak` = plus haut relevé en live sur la période (`q.snaps`) ;
  - `uniq` = viewers actifs distincts de la chaîne ; `msgs` = somme des messages sur la période ;
  - `recent` = messages des 5 dernières minutes ÷ 5 (seulement si la collecte écoute : `liveData()`) ;
  - `wrote` = part des viewers actifs qui ont écrit depuis le début du live en cours ÷ viewers moyens depuis ce début (`liveAvgV`). Calculé seulement si la chaîne est en live et qu'un message date de ce live. Explication écrite ligne 1960-1962 : on compare à la moyenne du live, car sur une longue période le rapport dépassait 100 %.
- **Sortie** : liste de chaînes.

### 5.5 Participation des chaînes : `part`

- **Emplacement** : ligne 1971 ; calcul 4.25.
- **Règles** : chaînes avec au moins 10 minutes de live (`liveMin ≥ 10`), triées par `perMin` décroissant ; chaque ligne donne `avgV`, `perMin`, `msgK`, `uniq`, et la part de messages de « réaction » (`REACT`) et « interaction » (`INTER`) parmi les types de la chaîne ; `limited` = mode restreint du chat sur la période (4.24). Sans API : `null`.
- **Sortie** : tableau `part`.

### 5.6 Recoupements : `recoupData`

- **Emplacement** : `legacy.js` lignes 1776-1785.
- **Règles** :
  - chaînes retenues : celles qui ont des viewers actifs ; `pairs` = paires classées par `pairsOf` (25 chaînes au plus, `PAIR_MAX`), gardées si elles ont au moins **10** communs (`PAIR_MIN`), les trois premières ;
  - `flows` = les trois trajets les plus fréquents de `flowsOf`, avec le délai médian (`dur(median(gaps))`) ;
  - `raid` = le dernier raid de la période (`events` de type `raid`), avec son origine, sa cible, ses viewers et son âge (`ago`).
- **Sortie** : `{channels, period, pairMax, pairMin, pairs, flows, raid}`.
- **Limite** : la comparaison d'une paire est par ressemblance (`j`), la part `share` est affichée à côté.

### 5.7 Top streamers : `topStreamersData`

- **Emplacement** : `legacy.js` lignes 1786-1840 (fonction) ; bloc « Phase 3 » dans le code.
- **Règles** :
  - `avgV` = moyenne des viewers des relevés en live de la chaîne ; à défaut, `info[c].v` ;
  - `peakV` = maximum des viewers des relevés en live ;
  - `hours` = nombre de tranches de 2 minutes avec un relevé en live × 2 ÷ 60 (heures de stream, pauses exclues) ; arrondi à 0,1 h ;
  - `activeDays` = nombre de jours distincts où la chaîne a des présences ;
  - `growth` = `(followers dernier relevé − followers premier relevé) ÷ followers premier relevé × 100`, seulement si les deux relevés sont espacés d'au moins 20 heures et que le premier est positif ; `growthBase` = followers du premier relevé.
  - lignes retenues : `viewers > 0`, triées par `viewers` décroissant.
- **Sortie** : tableau de lignes. **Limite** : la croissance d'une chaîne ajoutée récemment est absente (pas 20 h de relevés).

### 5.8 Communautés les plus impliquées : `investedCommunitiesData`

- **Emplacement** : `legacy.js` lignes 1842-1856 ; constantes `INV_MIN = 50` et `INV_LIVE = 10` (ligne 1845).
- **Objectif** : classer les chaînes par l'implication de leur communauté (et non par leur taille).
- **Règles** : seules les chaînes avec `liveMin ≥ 10` et `avgV ≥ 50` sont classées (fiche 4.25). Chaque ligne donne :
  - `perMin` = part des viewers qui écrivent chaque minute ; `msgK` = messages par minute pour 1 000 viewers ;
  - `subs` = somme des abonnements et dons (`sub`, `gift`) ; `subsK` = `subs ÷ avgV × 1 000` (affiché à part, pas dans le classement) ;
  - `bits` = somme des bits ;
  - `raidsReceived` = nombre de raids reçus (événements `raid`) ; `raidsViewers` = somme de leurs viewers (affichés à part).
  - Tri : `perMin` décroissant, puis `msgK` décroissant.
- **Décision** (CALCULS.md, 27/11) : les raids et les subs ne comptent pas dans le classement, pour ne pas additionner les viewers d'un raid aux subs.
- **Sortie** : liste triée.

### 5.9 Rang d'implication dans « Par chaîne » : `investedRankLabel`

- **Emplacement** : lignes 1859-1866.
- **Règle** : la place de la chaîne dans `investedCommunitiesData` (même période, même filtre de langue) : « 1re », « 2e sur N chaînes classées » (N désigne le nombre de chaînes classées) ou « seule chaîne classée », suivi du filtre de langue s'il est actif. Si elle n'est pas classée : « non classée : » suivi des raisons (moins de 10 minutes de live, moins de 50 viewers en moyenne), ou « aucun live relevé sur la période ».
- **Sortie** : libellé texte. Ne se compare pas d'une période à l'autre (CALCULS.md).

### 5.10 Bandeau des raids reçus : `raidTickerData`

- **Emplacement** : `legacy.js` lignes 1869-1875.
- **Règles** : les 15 derniers raids reçus par les chaînes suivies (`events` de type `raid`, trié par date décroissante). Si la période « Aujourd'hui » n'en contient aucun, on prend les derniers gardés (`older = true`) pour que le bandeau ne soit pas vide. Les avatars des chaînes d'origine sont demandés à l'API.
- **Sortie** : `{older, rows: [{t, from, to, n, ago}]}`.

### 5.11 Pic de viewers simultanés : `networkPeak`

- **Emplacement** : `legacy.js` lignes 1881-1886.
- **Règle** : les relevés d'un même passage du collecteur partagent la même heure `t`. Pour chaque heure, on additionne les viewers des chaînes **en live** (une chaîne comptée une fois) ; on garde la plus grande somme ; à égalité, le plus ancien. Même règle que la fonction SQL `build_daily_network_peak` (fiche 3.11).
- **Sortie** : `{peak, peakAt}`, ou `null` sans relevé en live.
- **Limites** : un relevé toutes les 2 minutes ; des places de spectateur et non des personnes ; minimum si des relevés manquent.

### 5.12 Activité de la période : `activityData`

- **Emplacement** : `legacy.js` lignes 1887-1899.
- **Règles** :
  - `from` = début commun (`q.t0`) ; `to` = maintenant si la collecte tourne, sinon dernier relevé ou minute ;
  - `partial` = vrai si le début commun dépasse le début demandé de plus de **30 minutes** (`PARTIAL_MIN`), jamais sur « Tout » ;
  - `asked` = 1, 7 ou 30 jours selon la période, `null` sur « Tout » ;
  - `peak`, `peakAt` = pic simultané (5.11) ;
  - `lived` = nombre de chaînes passées en live sur la période ; `followed` = chaînes suivies ; `filtered` = filtre de langue actif ;
  - `liveNow` = chaînes en live maintenant (seulement si l'API répond et que la collecte tourne) ;
  - `gapMs` = temps non écouté cumulé, affiché seulement au-delà de **15 minutes** (`GAP_SHOWN`).
- **Sortie** : objet de couverture ; c'est le bloc « Activité » (chiffres « sur Twitch »).

### 5.13 Jour par jour, aujourd'hui : `todayData`

- **Emplacement** : `legacy.js` lignes 1900-1910.
- **Règles** : depuis minuit (Paris), chaînes **suivies** seulement (ni période, ni filtre de langue, comme les rollups). `actives` = empreintes distinctes du jour ; `msgs` = somme des messages (minutes gardées et minute en cours) ; `chans` = chaînes ayant au moins un message ; `peak`, `peakAt` = pic simultané depuis minuit (5.11). Si aucune donnée : `null`.
- **Sortie** : `{d, at, peak, peakAt, actives, msgs, chans}`. Journée incomplète par construction.

### 5.14 En ce moment : `liveNowData`

- **Emplacement** : `legacy.js` lignes 1911-1946 ; constantes lignes 1913 (`LIVE_STALE` 6 min, `RISE_SPAN` 30 min, `RISE_TOL` 4 min, `RISE_MIN` 100, `WRITE_SPAN` 10 min, `MPM_SPAN` 5 min).
- **Objectif** : l'état du direct, jamais la période.
- **États** (`state`) : `ok` ; `noapi` (pas d'API Twitch) ; `off` (collecteur hors ligne ou écoute arrêtée) ; `stale` (relevé de l'API trop vieux, ou erreur de l'API, ou un live en cours sans relevé depuis plus de 6 minutes) ; `loading` (premier chargement).
- **Règles** :
  1. `live` = chaînes suivies en direct ; `at` = dernier passage de l'API (ou dernier signe du collecteur s'il n'y a pas de live) ;
  2. **jeux** (`games`) : par jeu, viewers en direct cumulés (`viewers`), nombre de chaînes, et « écrivent » (`wrote`) = empreintes distinctes ayant écrit dans les **10 minutes** sur une chaîne de ce jeu. Tri : viewers, puis nombre de chaînes, puis nom. Quatre chaînes au plus par jeu ;
  3. **streamers montants** (`rising`) : `gain = viewers actuels − viewers d'il y a 30 min` (relevé le plus proche à ±4 min, du même live, v30 ≥ 100). Ne sont retenus que les live d'au moins 30 minutes (`young` compte ceux qui n'en ont pas) et les gains positifs. `rate = gain ÷ v30` ; `mpm` = messages des 5 dernières minutes ÷ 5 ; `raidAt` = dernier raid reçu depuis 30 minutes, s'il existe. Tri : `rate` décroissant, puis `gain`. `eligible` = chaînes qui auraient pu entrer (avec historique).
  4. `history` = vrai si des relevés remontent à au moins 30 minutes avant le dernier passage (sans quoi le classement ne peut pas être établi).
- **Sortie** : `{state, mode, at, seen, followed, live, games, rising, eligible, young, history}`.
- **Limite** : un raid fait monter une chaîne d'un coup ; le classement le signale par `raidAt`.

### 5.15 Alertes de rythme (« décolle » et « ralentit ») : `channels_rhythm` côté React

- **Emplacement** : fonction SQL 3.20 ; affichage dans `components/overview/rhythm.tsx` (chapitre 6).
- **Règle de décision** (CALCULS.md, Rythme des chaînes) : écart d'au moins **15 %** entre les 7 derniers jours et la base, **et** écart supérieur à 2 écarts types de la base.

---

### 5.16 Blocs « Par chaîne » : `chHead`, `clipsData`, `momentsData`, `msgTrend`

- **Emplacement** : `chHead` lignes 2005-2016 ; `momentsData` lignes 1996-1997 ; `clipsData` lignes 1999-2004 ; `renderClip` lignes 750-756.
- **Règles** :
  - `momentsData` : moments à clipper (4.31) avec l'heure, le jeu, les messages, la part de vagues (`wave` = `va ÷ total` de la minute), l'humeur dominante (4.32), l'emote la plus utilisée et le lien vers le replay (4.33) ;
  - `clipsData` : clips du chat couverts par la période, avec le score de la fiche 4.30 (au plus 12 clips visibles, selon la fiche) ;
  - `renderClip` : moments (10 par chaîne, 12 pour toutes les chaînes) ; `all` vrai si aucune chaîne n'est choisie.
- **Sortie** : événement `legacy:clip`.

### 5.17 Live du jour (« Par chaîne », bloc « Live du jour ») : `liveRuns`, `liveStats`, `liveView`, `liveToday`

- **Emplacement** : `liveRuns` lignes 2017-2033 ; `liveStats` lignes 2034-2042 ; `liveView` lignes 2043-2049 ; `liveToday` lignes 2050-2059.
- **Objectif** : découper les relevés de la chaîne en lives et donner, pour chacun, durée, audience et jeux.
- **Règle de découpage** (`liveRuns`) : une suite de relevés `live = 1` consécutifs forme un live, coupée par un relevé `live = 0` ou par un trou de plus de **10 minutes**. Le début est **observé** si le relevé précédent n'était pas en live et que la collecte écoutait le chat de la chaîne sans interruption sur les 10 minutes avant, ou si le relevé précédent était hors ligne et qu'un relevé (de n'importe quelle chaîne) date de moins de 10 minutes. Sinon le début est « premier relevé ». La fin est **observée** si un relevé `live = 0` suit à 10 minutes près ; « En direct » si le dernier relevé date de moins de 10 minutes ; sinon « fin non observée ».
- **Définition alignée sur la fonction SQL `build_lives`** (fiche 3.21). Les deux doivent être changées ensemble (`app/CLAUDE.md`).
- **Valeurs** (`liveStats`) : `n` relevés, `avg` = moyenne des viewers, `peak` et `peakAt` (premier passage au pic), `min` (plus bas relevé à partir de début + 10 min ; `null` avant), durée = fin − début, « au moins » si l'un des deux bords n'est pas observé ; `games` (tranches de 2 minutes par jeu, dans l'ordre du live).
- **Total de plusieurs lives** : maximum des pics, moyenne de tous les relevés.
- **Historique** : lives passés (`channel_lives`, 30 jours, 3.22) ; ceux qui chevauchent un live déjà affiché ne sont pas répétés.
- **Limites** : un pic entre deux relevés échappe ; une coupure Twitch de quelques minutes fait deux lives ; un live plus long que la conservation des relevés perd son début.

### 5.18 Onglet « Par chaîne » : indicateurs de la fiche (`renderChannel`)

- **Emplacement** : `legacy.js` lignes 2060-2131 (événement `legacy:channel`).
- **Objectif** : la fiche d'une chaîne : audience, activité, fidélité, modération, live du jour, trajets, raids.
- **Sélection** : `selChan` (chaîne choisie, sinon la première chaîne en direct de la liste affichée).
- **Entrées** : `q.pres`, `q.mins`, `q.events`, `q.snaps` filtrés sur la chaîne ; `DB.presence` (fidélité sur « Aujourd'hui », voir plus bas) ; `DB.words` (types et humeurs).

**Bloc principal (`main`)**

| Indicateur | Règle exacte |
|---|---|
| Viewers actifs uniques | nombre d'empreintes distinctes de la chaîne sur la période |
| Messages | somme des messages (`m`) des minutes de la chaîne ; sous-titre : messages ÷ minutes avec au moins un message (« msg/min en moyenne ») |
| Viewers max | (caché sur « Aujourd'hui » si l'API répond, remplacé par « Live du jour ») maximum des relevés en live ; sous-titre : moyenne des relevés en live |
| Écrivent chaque minute | `perMin` de la fiche 4.25 ; sous-titre : `msgK` (« msg/min pour 1 000 viewers ») et le rang d'implication (5.9) |
| Followers | dernier total de followers ; sous-titre : moyenne des viewers ÷ followers (« % en moyenne devant le live ») |

**Bloc secondaire (`more`)**

| Indicateur | Règle exacte |
|---|---|
| Interactions | (`ad` + `co`) ÷ total des types de messages de la chaîne ; sous-titre : part de réactions (`re` + `va`) |
| Viewers actifs fidèles | `loyal ÷ nombre de viewers` ; `loyal` = viewers ayant écrit sur au moins 2 jours distincts. Sur « Aujourd'hui », calculé sur tout le détail gardé depuis le début commun (`commonStart`), et le libellé le dit ; sous 2 jours de données, « — » |
| Messages du top 10 % | part des messages écrits par les 10 % de viewers les plus bavards (`ceil(10 %)` premiers de la liste triée des messages par personne, sur la somme `presence.n`) |
| Premiers messages | somme des événements `first` |
| Abonnements | somme de `sub` + `gift` ; sous-titre : part offerte (`gift`) |
| Bits | somme des bits |
| Raids reçus | nombre d'événements `raid` ; sous-titre : somme de leurs viewers (« viewers apportés ») |
| Bans et timeouts | `ban` + `timeout` (si un relevé de modération existe) ; sous-titre : détail, et nombre de chats vidés |
| Messages supprimés | somme des `del` (si relevé) |
| Pub déclarée | dernier relevé d'état (`br`) : « Oui » / « Non » ; sous-titre : modes du chat (`chatModeLbl`) |

**Autres blocs de la fiche**

- **Chaînes où écrivent ses viewers** (`also`) : pour chaque autre chaîne, `n` = viewers actifs communs, `share = n ÷ viewers actifs de la chaîne` ; dix premières, triées par part (`alsoBase` = viewers actifs de la chaîne).
- **Jeux** (`games`, huit au plus, sur les relevés en live) : par jeu, nombre d'heures = tranches de 2 minutes distinctes × 2 ÷ 60 ; trié par heures décroissantes.
- **Trajets** (`switches`, 20 au plus) : `switchesOf` (4.34) pour la chaîne.
- **Heures** (`hourChart`) : 24 tranches horaires de Paris ; chaque tranche totalise les messages (`m`) des minutes de la période qui tombent dans l'heure.
- **Types et humeurs** (`talk`) : répartition des types (`KINDS`) en part de `kindsOf` ; humeurs en part des mots `wn` analysés (`DB.words` depuis `d0`, somme des compteurs d'humeur ÷ `wn`).
- **Recommandations de raid** (`raids`) : 5.19, seulement si la chaîne est en direct.
- **Live du jour** (`live`) : 5.17, avec `twitchStart` (début annoncé par Twitch quand il est dans le live en cours) ; `gamesInLive` : vrai quand la période est « Aujourd'hui », car les viewers max sont alors dans « Live du jour ».
- **Graphiques** : `msgChart` (messages par minute, trous de plus de 5 minutes et périodes non écoutées grisées), `viewerChart` (viewers par relevé), `hourChart`.
- **Clé de rafraîchissement** (`raidsKey`) : identifiant de la liste des raids, recalculé toutes les 10 minutes ou quand la liste change ; il permet à React de relire les échanges de raids (5.26) sans les relire à chaque rendu.

**Limites** : les viewers max et moyens ne dépendent que des relevés (un pic entre deux relevés échappe) ; sur « Aujourd'hui », la fidélité porte sur tout le détail gardé, plus long que la journée ; les taux de sanctions et de messages supprimés (fiche 4.29) ne figurent pas dans cette fiche, seulement dans l'onglet Modération.

---

### 5.19 Recommandations de raid (`raidRecommendations`)

- **Emplacement** : `legacy.js` lignes 2136-2210 ; utilisées par `renderChannel` (ligne 2118) et affichées dans « Par chaîne ».
- **Objectif** : indiquer vers quelles chaînes suivies rediriger les viewers, à partir des passages déjà constatés.
- **Entrées** : `flowsOf(q.pres, q.sw)` (4.19), présences de toutes les chaînes affichées, `info`.
- **Règles** :
  1. Rien si la chaîne `c` n'est pas en direct, ni si elle n'a aucun viewer actif affiché.
  2. Pour chaque autre chaîne affichée `target` qui a des viewers actifs : `organicAB` = personnes passées de `c` à `target` ; `organicBA` = personnes passées de `target` à `c` ; une cible avec `organicAB = 0` est écartée.
  3. `score = organicAB × (1 + organicBA ÷ totalA)`, où `totalA` = viewers actifs de `c`.
  4. `viewers` = viewers actifs communs (`sharedCount`), `share = viewers communs ÷ totalA` ; `live` = la cible est en direct.
  5. Tri par score décroissant ; trois meilleures cibles ; score ramené sur 100 par rapport à la meilleure (`round(score ÷ max × 100)`).
- **Raids compris** : le code prend **tous** les passages de `flowsOf`, y compris ceux qui suivent un raid. Les noms internes (`organicAB`, « flux organiques ») sont trompeurs, mais l'écran le dit (« Les passages qui suivent un raid sont comptés ») et c'est la décision consignée dans `CALCULS.md` (problème n° 8). La base, elle, sépare les passages liés à un raid (fiche 3.12).
- **Sortie** : `[{to, name, live, score, viewers, share, organicAB, organicBA}]`.

---

### 5.20 Onglet « Par jeu » (`renderGame`)

- **Emplacement** : `legacy.js` lignes 2214-2232 (fonction `matrixData` lignes 2212-2216) ; événement `legacy:game`.
- **Objectif** : comparer les jeux joués : audience, durée, public, messages, et ce qui se passe quand une chaîne change de jeu.
- **Sans API Twitch** : `hasApi = false` ; aucune donnée.
- **Règles** :
  1. **Jeux connus** : presences dont le jeu n'est ni `?` ni « Hors ligne ». Pour chaque jeu, `users` = empreintes distinctes, `msgs` = somme des `presence.n`, `chans` = chaînes.
  2. **Temps de jeu** (`air`) : pour chaque relevé en live, la tranche (chaîne, tranche de 2 minutes) est comptée une fois pour le jeu du relevé ; `air = nombre de tranches × 2` minutes ; affiché en durée.
  3. **Viewers moyens** (`avgV`) : moyenne des viewers des relevés en live de ce jeu (chaque relevé compte une fois, pas chaque tranche).
  4. **Messages par personne** (`perUser`) = `msgs ÷ users`.
  5. **Chaînes** : triées par viewers en direct (`liveFirst`).
  6. Tri des jeux : nombre de personnes décroissant, puis temps de jeu.
  7. **Changement de jeu** (`switchGames`) : pour chaque changement détecté (4.34) dans les chaînes affichées, groupé par **nouveau** jeu : `n` = nombre de changements, `dv` = médiane de la variation relative des viewers (`vA ÷ vB − 1`), `dm` = médiane de la variation relative des messages par minute (`mA ÷ mB − 1`) ; `null` sans valeur finie.
  8. **Matrice des jeux** (`matrix`) : les huit jeux avec le plus de personnes, si au moins deux ; cellule = part des personnes du jeu `a` qu'on retrouve dans le jeu `b` (4.52 `matrixData`).
- **Limite** : les viewers moyens sont ceux des relevés des chaînes qui jouent ce jeu, pas l'audience de la catégorie Twitch (CALCULS.md, « Par jeu : viewers moyens »).

**`matrixData(keys, sets, photos)`** : pour chaque ligne `a`, `size` = personnes ; pour chaque colonne `b` (≠ `a`), `r = communs ÷ taille de a` et `n = communs` ; `null` sur la diagonale.

---

### 5.21 Audiences : « En commun » et « Répartition » (`renderOverlap`, `moversOf`, `spreadOf`)

- **Emplacement** : `moversOf` lignes 2307-2318 ; filtres lignes 2305-2306 et 2319 ; `spreadOf` lignes 2327-2335 ; `renderOverlap` lignes 2337-2349 ; textes des filtres lignes 2350-2351. Événement `legacy:overlap`.
- **Objectif** : savoir qui écrit où, qui change de chaîne, et quelles paires de chaînes partagent leurs viewers.
- **`moversOf(pres, sw)`** : pour chaque personne, `chans` = chaînes où elle a écrit, `moves` = total des passages (somme de `switches.n` ; à défaut, estimation par présences : passage si son premier message est dans une autre chaîne moins de 3 h après le dernier message précédent) ; `rows` = ses présences triées par premier message. Les passages sont aussi regroupés par route `a > b` (personnes distinctes).
- **Filtres** (`ovKeep`) : « Tous » ; « Sur 2 chaînes ou plus » (`chans ≥ 2`) ; « Ont changé de stream » (`moves ≥ 1`) ; « Souvent » (`moves ≥ 3`, `OV_OFTEN`). Le nombre de personnes par filtre est donné dans `cnt`. Le filtre ne vaut que pour « En commun » (`setOverlapFilter`, gardé dans ce navigateur).
- **En commun** (`renderOverlap`) :
  - paires : `pairsOf` (4.18) sur les chaînes affichées ayant des viewers, sans paire vide ; **sept** paires au plus (`AUD_PAIRS`), classées par part décroissante puis communs ;
  - matrice : les **sept** chaînes les plus actives (`AUD_MATRIX`) ;
  - `filterNote` : pour un filtre non « Tous », nombre de personnes, part sur le total, description ;
  - `spread` : répartition (ci-dessous).
- **Répartition** (`spreadOf`) : `total` = personnes ; `one`, `two`, `more` = personnes sur 1, 2, 3 chaînes et plus ; `single` = personnes ayant écrit un seul message ; `talk3` = personnes ayant écrit au moins 3 messages ; `talk3one` = parmi elles, celles sur une seule chaîne. Ces chiffres sont **sans** le filtre de viewers ; `chans` = nombre de chaînes affichées.
- **Cas limites** : une personne sans passage n'a `moves = 0` ; une chaîne sans personne ne figure dans aucune paire ; une estimation sans `switches` ne voit pas les allers-retours d'une même soirée.

---

### 5.22 Audiences : « Qui va où » (`renderFlows`)

- **Emplacement** : `legacy.js` lignes 2354-2399 ; événement `legacy:flows`.
- **Règles** :
  - `flows` = `flowsOf` (4.19) ; `total` = somme des personnes par trajet (chaque trajet compte une personne une fois) ; `routes` = nombre de trajets ; `medianGap` = délai médian de tous les trajets ;
  - **balance** (`rows`) : pour chaque chaîne affichée ayant un trajet ou au moins **20** viewers actifs (`AUD_MIN_ROW`) : `n` = viewers actifs, `in` = somme des personnes arrivant, `out` = somme des personnes partant, `net = in − out`, `m` = part des viewers actifs qui ont changé de chaîne (seulement si au moins 20 viewers actifs) ; tri par solde décroissant, puis par `n` ;
  - **parcours les plus nomades** (`top`) : 10 personnes les plus mobiles (passages décroissants, puis chaînes décroissantes), avec leur identifiant tronqué à 6 caractères, `moves`, nombre de chaînes, chemin (14 étapes au plus, chaque changement de chaîne compte une étape), durée du parcours (du premier au dernier message) ;
  - **indicateurs** (`detail`) : `actives` (personnes ayant écrit, dans `V`), `move` (personnes ayant changé au moins une fois), `often` (au moins 3 fois), `swStart` (premier jour de la table `switches`, pour dire depuis quand les passages sont comptés exactement), `raidCount` et `raidViewers` (raids reçus, viewers apportés) ;
  - **trajets** (`flows`, 20 au plus) : passages (personnes), délai médian, et `raid = vrai` si un raid de la chaîne source vers la cible figure dans les événements de la période (signe seulement : on ne sait pas quel passage vient du raid) ;
  - **raids** : 50 plus récents, avec origine (pseudo), cible et viewers ;
  - **journée en cours** (`today`) : 5.23 ;
  - **journées passées** (`byDay`) : `flowsByDay` (SQL 3.23), appelé sur la fenêtre (« Aujourd'hui » ou la période, et au plus 90 jours), gardé 10 minutes (2 minutes si vide ou en erreur), sans la journée en cours ; affiché dès réception. Hors base : pas de `byDay`.
- **Limites** : passages et non personnes sur les journées passées ; un raid n'est signalé que par un signe ; `swStart` marque le début de la mesure exacte.

### 5.23 Journée en cours des trajets (`flowsToday`)

- **Emplacement** : `legacy.js` lignes 2402-2408.
- **Règles** : depuis minuit (Paris), présences et passages du jour des chaînes affichées ; `routes` = 12 trajets les plus fréquents de `flowsOf` ; `raid = vrai` si un raid du jour va de la source à la cible.
- **Sortie** : `{d, routes}`.

### 5.24 Fonction de lecture des flux par jour (`flowsByDay`, `flowsDayRows`, `flowsDayCache`)

- **Emplacement** : `legacy.js` lignes 2409-2418.
- **Règles** : `flowsByDay` appelle la fonction SQL `flows_by_day` (3.23) avec le code du tableau ; renvoie `{d, a, b, viewers, passages, organic, raid}` ; `null` hors base ou en erreur. `flowsDayRows` retire les journées d'aujourd'hui et les chaînes non affichées.

---

### 5.25 Onglet « Rosters » : données (`renderRosters`)

- **Emplacement** : `legacy.js` lignes 2522-2530 ; événement `legacy:rosters`.
- **Règle** : pour chaque chaîne suivie, l'ensemble des empreintes actives sur la période (`users`) et la somme des messages (`msgs`), périmètre identique aux recoupements. Les calculs des rosters (réunions, cannibalisation, chevauchement) se font dans React : chapitre 6.

---

### 5.26 Rendu et état : `render`, `periodInfo`, `statusOf`, `explainErr`, `durJ`

- **Emplacement** : `render` lignes 2504-2520 ; `periodInfo` lignes 2494-2503 ; `statusOf` lignes 2467-2491 ; `explainErr` lignes 2450-2466 ; `durJ` ligne 2441 ; `renderSettings` lignes 2422-2438.
- **Règles** :
  - **Anneau des planètes** (`planetRing`) : les trois chaînes qui ont le plus de viewers actifs dans la vue ; aucun anneau si cinq chaînes ou moins (ligne 2517 : `by.size > 3`) ;
  - **Pilule d'état** (`statusOf`) : en mode collecteur, « En ligne » si le collecteur a envoyé un signe depuis moins de 3 minutes, « Hors ligne depuis (durée) » sinon ; en mode navigateur, « En écoute » ou « À l'arrêt » ; faits : chaînes suivies, viewers actifs aujourd'hui (empreintes distinctes du jour), temps d'écoute total (`durJ`), dernier signal, taille de la base (« N Mo sur 500 ») ;
  - **Alertes** : erreur de l'API (titre et action selon le message) ; base presque pleine (400 Mo ou plus) ; erreur de synchronisation ; le message brut reste visible ;
  - **Période affichée** (`periodInfo`) : « Aujourd'hui, JJ mois » ou « Du JJ mois au JJ mois (N jours) » ; le premier jour est le plus ancien jour de présence, ou le début commun si celui-ci est plus récent ;
  - **Réglages** (`renderSettings`) : compteurs de la base locale (lignes de présence, minutes, relevés, événements) et texte décrivant la conservation (durées de `collector_status.retention`, sinon 14/21/30/60 jours). Ce texte est une copie de la règle : il doit rester aligné sur `config.json`.

---

### 5.27 Échanges et suggestions de raids : `raidRows`, `distinctRaids`, `raidSuggestions`, `raidExchanges`

- **Emplacement** : `raidRows` lignes 2640-2648 ; `distinctRaids` lignes 2650-2656 ; `validLogin` ligne 2657 ; `raidSuggestions` lignes 2658-2670 ; `raidExchanges` lignes 2676-2688.
- **Règles communes** :
  - `raidRows` lit `raid_events` des 30 derniers jours, par pages de 1 000 (20 pages au plus), gardé 10 minutes ;
  - `distinctRaids` : une même paire (origine, cible) à moins d'une minute de la précédente est écartée ; un raid = la première ligne d'un groupe.
- **Suggestions** (`raidSuggestions`, bloc « Elles ont raidé tes chaînes » des Réglages) : origines **non suivies** qui ont raidé des chaînes **suivies** ; une origine est retenue si elle a au moins **2 raids** ou **20 viewers** envoyés ; tri par viewers, puis raids, puis nom ; 100 au plus ; `since` = plus ancien raid lu.
- **Échanges** (`raidExchanges`, bloc « Échanges de raids » de « Par chaîne ») : `received` = origines qui ont raidé la chaîne `c` (suivies ou non) ; `sent` = cibles suivies que `c` a raidées ; chaque partenaire porte `raids`, `viewers`, `last`, `both` (vrai s'il figure dans les deux listes sur la fenêtre, sans lien établi entre les deux raids), `open` (fiche cliquable : suivie et affichée). Tri : viewers, raids, nom.
- **Limites écrites** : le collecteur ne relève que les raids reçus par une chaîne suivie ; un raid vers une chaîne non suivie est invisible ; les viewers sont ceux annoncés au moment du raid.

---

### 5.28 Lectures SQL pour les onglets (`channelHistory`, `channelLives`, `channelSticky`, `channelsRhythm`, `periodReach`, `overlapRows`, `networkHistory`)

- **Emplacement** : `legacy.js` lignes 2572-2635.
- **Règles communes** : hors base, `null` (ou `[]` pour `channelLives`) ; fonction absente d'une base pas à jour (`PGRST202`, `404`) : `null` et l'écran explique quoi faire.
- **`channelHistory(c, days)`** : `days` (par jour, viewers actifs, messages, minutes lues, pic, moyenne, passages sortants et entrants), trajets sortants et entrants (8 au plus).
- **`channelLives(c, days)`** : lives passés (`liveView`, 5.17), du plus récent au plus ancien.
- **`channelSticky(c, days)`** : fidélité (3.19) ; le score sur 100 est calculé par React.
- **`channelsRhythm(days)`** : rythme (3.20), limité aux chaînes encore suivies (les rollups gardent les chaînes retirées).
- **`periodReach(chans, days)`** : viewers uniques (3.16).
- **`overlapRows(chans, days)`** : lignes brutes des rollups pour les rosters : `daily_streamer_rollup` (`unique_chatters` par jour et par chaîne) et `daily_overlap_matrix` (communs par paire), journées terminées seulement, pagination de 1 000 lignes (200 pages au plus) ; `PGRST205` ou `42P01` : `null`.
- **`networkHistory(days)`** : historique réseau (3.17) et top 8.

---

### 5.29 Actions sans calcul (liste pour mémoire)

Ces fonctions modifient des réglages ou la base, sans produire d'analyse : `addChans`, `removeChan`, `addChanList`, `runAddSearch` (recherche de chaînes : tri par « pseudo exact, puis en direct par viewers, puis les autres »), `saveChanList`, `saveApi`, `genToken`, `saveSupabase`, `saveBoardCode`, `settingsMode`, `importLocal`, `dropLocal`, `openAddStreamer`, `exportDb` (sauvegarde JSON), `importDbFile`, `resetDb`, `cloudReset`, `forceFullResync`, `setMode`, `applyMode`, `start`, `stop`. Les seuils qu'elles appliquent sont dans le code (par exemple `MAX_CLOUD_CHANS = 100`).

---

## 6. Calculs de la couche React (`app/src/lib`, `app/src/components/rosters`)

Le React ne lit pas la base. Il reçoit les données calculées par `legacy.js` (chapitre 4-5) ou appelle les fonctions SQL par `window.*`. Les calculs qui lui sont propres sont listés ici.

### 6.1 Formats de nombres : `lib/format.ts`

- **Emplacement** : `app/src/lib/format.ts`.
- **Règles** : `fmt(n)` = entier arrondi au format français ; `fmt1` = une décimale ; `pct(x)` = fraction en pourcentage, une décimale sous 10 %, sans décimale au-delà, « — » si absent ou non fini ; `signedPct` = pourcentage précédé de « + » si positif.
- **Identiques à** `legacy.js` lignes 10-12 : les deux doivent rester alignés.

### 6.2 Alerte de rythme : `lib/rhythm.ts`

- **Emplacement** : `app/src/lib/rhythm.ts` (fonction `rhythmOf`, lignes 16-20).
- **Entrées** : une ligne de `channels_rhythm` (`nr`, `recent`, `base`, `sd`), fiche 3.20.
- **Constantes** : `RHYTHM_BASE_MIN = 30` (viewers actifs de base en dessous desquels on ne dit rien), `RHYTHM_REL = 0,15`, `RHYTHM_Z = 2`.
- **Règles** :
  1. Pas d'alerte si `base < 30` ou si `nr < 2`.
  2. `rel = (recent − base) ÷ base` ; `se = sd ÷ √nr` (erreur type de la moyenne récente) ; `z = (recent − base) ÷ se` ; si `se = 0`, `z = ±∞` selon le signe de `rel`.
  3. Pas d'alerte si `|rel| < 0,15` **ou** `|z| < 2`.
  4. Sinon : `up` (hausse, « décolle ») si `rel > 0`, `down` (baisse, « ralentit ») sinon.
- **Sortie** : `{kind, rel, z}` ou `null`.
- **Remarque** : `RHYTHM_BASE_MIN = 30` ici, alors que `CALCULS.md` ne donne que les seuils de 15 % et de 2 écarts types. Le seuil de 30 viewers est une règle de plus, à écrire dans CALCULS.md. Le rapport mensuel recopie la même règle (fiche 11).

### 6.3 Dates à l'heure de Paris : `lib/time.ts`

- **Règles** : `hhmm(t)` (« 18h47 »), `dayLbl(t)` (« mer. 19 nov. »), `dayNum(t)` (« 19/11 »), `dayKey(t)` (« 2026-11-19 »), `when(t)` (jour et heure). Tous en `Europe/Paris`.

### 6.4 Taille des chaînes : `lib/universe.ts`

- **Emplacement** : `app/src/lib/universe.ts`.
- **Entrée** : `period_reach` (fiche 3.16) : viewers actifs uniques sur 30 jours par chaîne.
- **Règles** :
  - `bySize(reach, wanted)` : chaînes suivies et demandées, ayant `n > 0`, triées par taille décroissante ; vide si `reach.days ≤ 0` ;
  - `rankOf` : rang (à partir de 0), −1 si inconnue ;
  - `peersOf(sized, c, k)` : les `k` chaînes les plus proches en taille, au-dessus et au-dessous, **distance logarithmique** `|ln(taille ÷ taille de c)|`, sans la chaîne elle-même ;
  - `quartiles(values, min = 5)` : quartiles par interpolation linéaire (`percentile` de type R-7 : position `(n − 1) × p`) ; `null` s'il y a moins de 5 valeurs.
- **Usage** : « Son univers » (chaînes voisines en taille) et la comparaison de fidélité aux chaînes de taille voisine (fiche 6.9).

### 6.5 Chevauchement sur la durée : `lib/overlap-days.ts`

- **Emplacement** : `app/src/lib/overlap-days.ts` (fonction `overlapDays`, lignes 49-101 ; texte commun, lignes 103-124).
- **Entrées** : `daily_streamer_rollup` (viewers actifs par chaîne et par jour, `unique_chatters`) et `daily_overlap_matrix` (communs par paire et par jour, `shared_viewers`), déjà bornés à la fenêtre (journées terminées, aujourd'hui exclu).
- **Constantes** :
  - `OVERLAP_MIN_ACTIVES = 20` : une journée d'une chaîne ne compte que si elle a au moins 20 viewers actifs ;
  - `OVERLAP_MIN_DAYS = 7` : sous 7 journées, aucun chiffre pour une paire ;
  - `OVERLAP_SCREEN_PAIRS = 5` (écran), `OVERLAP_PDF_PAIRS = 10` (PDF et rapport mensuel) ;
  - `OVERLAP_FRAGILE_SHARED = 20` : viewers en commun par jour (médiane arrondie) sous ce seuil, paire « fragile ».
- **Règles** :
  1. `days` = nombre de journées distinctes présentes dans les lignes des chaînes de la liste ; `from`, `to` = première et dernière.
  2. Pour chaque paire `(a, b)` de la liste (ordre alphabétique) et chaque journée où **les deux** ont une ligne avec au moins 20 viewers actifs : `n` = communs du jour (`shared_viewers`, 0 si la paire est absente de la matrice), `part = n ÷ min(actifs de a, actifs de b)`.
  3. Une paire garde les journées qui comptent. Si elle en a moins de 7 : écartée (`excluded`).
  4. `median` = médiane des parts ; `min`, `max` ; `shared` = médiane des `n` du jour, **arrondie** ; `fragile = shared < 20` ; `days` = nombre de journées qui comptent.
  5. Médiane vraie : moyenne des deux valeurs du milieu quand leur nombre est pair.
  6. Tri : non fragiles d'abord, puis part médiane décroissante, puis communs médians, puis noms.
- **Sortie** : `{days, from, to, pairs, excluded}`. Si `days < 7`, `pairs` reste vide.
- **Textes communs** (`overlapText`) : définition, « N journées agrégées sur 7 nécessaires », couverture, paires écartées, « chiffre fragile », règle du chiffre fragile, texte de la liste coupée (`rest` à l'écran, `cut` au PDF). `higher()` signale qu'une paire fragile non montrée peut avoir une part plus forte qu'une paire montrée.
- **Copie** : la même fonction est recopiée dans `scripts/rapport-mensuel.mjs` (chapitre 11). Les deux doivent changer ensemble (commentaire de `overlap-days.ts` et de `CALCULS.md`).
- **Limites** : viewers actifs seulement ; le seuil de 20 est une règle de prudence, pas un test statistique (dit `CALCULS.md`) ; la plus petite des deux chaînes peut changer d'un jour à l'autre ; la fenêtre se fixe par `win` (7, 30 ou 90 jours, ou 30 si « Période affichée » est choisie, voir fiche 6.7).

### 6.6 Net Reach et cannibalisation d'un roster : `reachOf`, `pairsOf`

- **Emplacement** : `app/src/components/rosters/rosters.tsx` lignes 113-140 (`pairsOf`, `reachOf`).
- **Entrées** : pour chaque chaîne suivie du roster, les empreintes actives de la période (`users`) et les messages (`msgs`) (fiche 5.25).
- **Règles** :
  1. `present` = chaînes du roster encore suivies (les autres sont signalées « plus suivies », `missing`).
  2. **Net Reach** (`net`) = nombre d'empreintes distinctes dans la réunion des chaînes du roster.
  3. **Audience brute** (`gross`) = somme des viewers actifs des chaînes (une personne présente dans deux chaînes compte deux fois).
  4. **Cannibalisation** (`cannibal`) = `1 − net ÷ gross` ; 0 si `gross = 0`.
  5. **Sur 2 chaînes ou plus** (`multi`) = nombre d'empreintes présentes dans au moins deux chaînes du roster.
  6. **Viewers exclusifs** (`exclusive`) par chaîne = empreintes présentes **seulement** dans cette chaîne, parmi le roster. **Part exclusive** = exclusifs ÷ viewers de la chaîne (écrite dans le PDF et le CSV).
  7. **Synergies** (`pairs`) : pour chaque paire, `shared` = communs (boucle sur la plus petite des deux listes) ; `share = communs ÷ viewers de la plus petite` ; triées par communs décroissants.
  8. Tri des chaînes : viewers actifs décroissants.
- **Sortie** : `Reach`.

### 6.7 Net Reach sur 7, 30 ou 90 jours : `reachFromEstimate`, `useEstimate`, `useOverlap`

- **Emplacement** : `rosters.tsx` lignes 142-214 ; carte de roster lignes 594-630 ; choix de fenêtre lignes 443 et 511-522.
- **Choix de fenêtre** : `0` = « Période affichée » (calcul exact sur les viewers en base) ; `7`, `30`, `90` = estimation.
- **Règles** :
  - en fenêtre `0` : Net Reach exact (fiche 6.6) ;
  - en fenêtre `7`, `30` ou `90` : `period_reach(chaînes, jours)` (fiche 3.16). `net` = réunion estimée ; `viewers` par chaîne = estimation de la chaîne ; `gross` = somme des estimations ; `cannibal = max(0, 1 − net ÷ gross)` ; **pas** d'exclusifs, de messages, de paires ni de « sur 2 chaînes » (`multi = null`), parce que la différence de deux estimations serait trop bruitée ;
  - `empty` (0 jour agrégé) : message « les esquisses se calculent chaque nuit pour la veille ».
- **Chevauchement** (`useOverlap`) : fenêtre `days = win || 30` ; `forced = (win === 0)` : le bloc affiche « Sur 30 jours (la période affichée ne s'applique pas à ce bloc) ». Les lignes de `overlap_rows` sont lues puis passées à `overlapDays` (fiche 6.5). Un résultat d'une autre fenêtre ou d'une autre liste n'est jamais affiché ni exporté (clé `days|chaînes`).
- **Export** : pas d'export tant que le chevauchement charge (`ov?.s !== "loading"`), pour que le PDF et le CSV correspondent à l'écran.
- **Sorties** : `Reach` avec `estimated = {days, from, to}` ; `Overlap` avec `s ∈ {loading, none, error, ok}`.

### 6.8 Rosters : stockage

- **Emplacement** : `rosters.tsx` lignes 28-60.
- **Fait** : les rosters (nom, description, liste de chaînes) sont enregistrés dans le **`localStorage`** du navigateur, sous la clé `twitch-overlap-rosters-v2`. Les tables SQL `rosters` et `roster_streamers` (schema.sql) existent avec leurs politiques de lecture, mais **aucun code du tableau de bord ne les lit ni ne les écrit**. Un roster n'est donc pas partagé entre navigateurs, et la base ne les garde pas.

### 6.9 Fidélité du chat : `components/channel/sticky.tsx`

- **Emplacement** : `app/src/components/channel/sticky.tsx` (117 lignes) ; entrée `channel_stickiness` (fiche 3.19) ; utilisé par `history.tsx`.
- **Score** : `100 × (1 − partants ÷ actifs)` (partants et actifs de la période), calculé ici. Les quartiles `net` (chaînes à au moins 200 actifs) situent la chaîne.
- **Limite** : les partants sont plafonnés aux actifs par la base ; les journées avant le 27/11 sont approximées (fiche 3.19).

### 6.10 Historique d'une chaîne : `components/channel/history.tsx`

- **Emplacement** : `app/src/components/channel/history.tsx` (130 lignes).
- **Entrées** : `channel_history(ch, 30 ou 90)` (fiche 3.18) et `period_reach([ch], days)` (fiche 3.16).
- **Affichage et règles** :
  - « ≈ N viewers actifs uniques sur J jours complets » (estimation à ± 2,3 %) ;
  - courbe « Viewers (pic et moyenne par jour) » : `peak` et `avg` (moyenne des viewers moyens des jours en live) ;
  - courbe « Viewers actifs par jour » : `chatters` (`unique_chatters`) ;
  - un seul jour complet : repères au lieu de courbes (`OneDay`) ;
  - « Où vont ses viewers » (`out`) et « D'où ils viennent » (`in`) : huit trajets au plus, avec le total des passages ; « avec raid » si un raid a eu lieu sur le trajet (`raid > 0`).
- **Limite** : le total des passages additionne les jours, donc une même personne revenue compte plusieurs fois (écrit sous les titres).

### 6.11 Live du jour et historique des lives : `components/channel/live.tsx`

- **Emplacement** : `app/src/components/channel/live.tsx` (177 lignes). Données : `liveToday` (fiche 5.17) et `channel_lives` (fiche 3.22).
- **Règles** : affichage des lives (début, fin, durée, pic, moyenne, minimum, jeux). Les textes « En direct », « fin non observée », « au moins » et « Twitch annonce (heure) » viennent de `liveView` (fiche 5.17). Aucun calcul propre au-delà du formatage.

### 6.12 Raids : `components/channel/raids.tsx` et `raid-bilan.tsx`

- **Emplacement** : `raids.tsx` (120 lignes) : « L'ont raidée » (reçus), « Elle a raidé » (envoyés) et le badge « dans les deux sens » (fiche 5.27) ; `raid-bilan.tsx` (202 lignes) : bilan (fiches 3.29, 4.41, 4.42).
- **Règle de `raids.tsx`** : listes issues de `raidExchanges` (fiche 5.27). Pas de calcul propre, sinon l'ordre de tri et les libellés.

### 6.13 Carte des migrations : `components/flows/flows-map.tsx`

- **Emplacement** : `app/src/components/flows/flows-map.tsx` (301 lignes). Données : `flows` (fiche 5.22), `byDay` (fiche 3.23), `today` (fiche 5.23).
- **Règles** : les journées passées viennent de `byDay` ; la journée en cours de `today`. Un arc porte `max(1, arrondi(5 × n ÷ plus gros trajet de toutes les journées))` points, le même rayon pour toutes les journées (fiche CALCULS.md, « Carte des migrations : points sur un arc »). Une journée sans `byDay` n'affiche que la journée en cours.
- **Limite** : ce ne sont pas des personnes (texte à l'écran).

### 6.14 Rapport d'un roster (PDF et CSV) : `components/rosters/roster-report.ts`

- **Emplacement** : `app/src/components/rosters/roster-report.ts` (134 lignes).
- **Règles** :
  - `printRosterReport` : KPI « Net Reach », « Audience brute », « Cannibalisation » (affichée « ≈ » en estimation), « Sur 2 chaînes ou plus » (exact) ou « Jours couverts » (estimation) ; tableau par chaîne (viewers, exclusifs, part exclusive, messages) ; synergies (10 premières paires, en exact seulement) ; section de chevauchement (10 paires au plus) ;
  - en estimation : pas de colonne exclusifs, messages ni synergies (`est`) ; la cannibalisation est annoncée à ± 3 points environ ;
  - `rosterCsv` : mêmes chiffres en CSV ; en estimation, le fichier s'appelle `<nom>-estimation.csv` et porte la ligne « Méthode ».
  - `p1(x)` = pourcentage arrondi à une décimale, pour le CSV.
- **Cas limites** : une chaîne absente du roster est listée à part. Un roster d'une seule chaîne n'a pas de chevauchement.

### 6.15 Rapport général (PDF et CSV) : `lib/export-utils.ts`

- **Emplacement** : `app/src/lib/export-utils.ts` (97 lignes) ; `app/src/components/export/export-report.tsx` (49 lignes) appelle `printGeneralReport` et `flowsCsv`.
- **Entrées** : `legacy:overview` et `legacy:flows` relancés pour la période en cours (`fresh`, qui écoute l'événement de façon synchrone).
- **Contenu du PDF** : quatre KPI de la Vue d'ensemble ; **dix** chaînes les plus actives, triées par viewers actifs (`uniq`), avec messages et viewers (API) ; **dix** trajets les plus fréquents (`n`) avec délai médian ; **quinze** raids les plus récents ; mention « Une migration : quelqu'un qui écrit chez A, puis chez B moins de 3 h après son dernier message chez A » ; total des migrations et nombre de trajets.
- **Contenu du CSV** (`flowsCsv`) : tous les trajets (source, cible, personnes, délai médian, « oui » si un raid a eu lieu sur le trajet), puis tous les raids reçus.

### 6.16 Rapport mensuel d'un client : `scripts/rapport-mensuel.mjs`

- **Emplacement** : `scripts/rapport-mensuel.mjs` (338 lignes). Chapitre 11 pour le détail.
- **Entrée** : `clients/<nom>/config.json` (clé secrète Supabase), `roster.json` (30 chaînes au plus), période (7 à 90 jours, 30 par défaut).
- **Sortie** : `rapports/AAAA-MM-JJ/rapport.html`, `rapport.csv`, et `rapport.pdf` si Chrome ou Edge est présent.

### 6.17 Repères de présentation sans calcul : `lib/planet.ts`, `lib/avatar-color.ts`, `lib/scroll-cue.ts`, `lib/utils.ts`

- **Rôle** : rendu des planètes (SVG et images composées), couleur d'avatar à partir du nom, indicateur de défilement, fusion de classes. Aucune donnée d'analyse n'en sort. Le seul lien avec les analyses : l'anneau de `planetRing` (les trois chaînes les plus fortes de la vue) est calculé par `render()` dans `legacy.js` (fiche 5.26), pas par `planet.ts`.

---

## 7. Calculs des composants React (`app/src/components`)

Les composants affichent les données du chapitre 4-5. Ils ne calculent que ce qui suit : seuils d'affichage, médianes, classements d'affichage, teintes. Les fichiers sans calcul (`landing/`, `intro/`, `ui/`, `map/` hors filtres, `settings/` hors suggestions, `share.tsx`, `app-header.tsx`, `app-sidebar.tsx`) ne portent aucune analyse et ne sont pas détaillés.

### 7.1 Vue d'ensemble : croissance médiane des followers (`overview/phase3-analysis.tsx`)

- **Emplacement** : `phase3-analysis.tsx` lignes 9-17 (constantes), 46-49 (médiane).
- **Constantes** : `GROWTH_BASE_MIN = 100` (followers au premier relevé en dessous desquels une croissance en pourcentage n'est pas affichée) ; `GROWTH_CHANS_MIN = 3` (nombre minimal de chaînes pour donner une médiane).
- **Règle** : `growable` = chaînes dont la croissance existe et dont la base est ≥ 100 ; médiane de leur croissance en pourcentage (fonction `quartiles` de `universe.ts`, fiche 6.4) sur au moins 3 chaînes. Affichée avec la mention « médiane des followers gagnés, sur N chaînes de 100 followers ou plus au départ ».
- **Autres cartes** : total des viewers moyens (somme des `viewers`), pic le plus haut (maximum des `peakViewers`), total des heures de stream (somme des `hours`) ; ces trois sommes ne sont pas dédoublonnées entre chaînes (une personne qui regarde deux lives compte deux fois).

### 7.2 Vue d'ensemble : rythme des chaînes (`overview/rhythm.tsx`)

- **Emplacement** : `rhythm.tsx` lignes 26-42.
- **Règles** : `flags` = chaînes pour lesquelles `rhythmOf` (fiche 6.2) renvoie une alerte, triées par écart relatif absolu décroissant. Colonnes : chaîne, tendance « Décolle » ou « Ralentit », viewers actifs des 7 derniers jours, viewers actifs des jours d'avant (arrondis).
- **Textes d'état** : moins de 14 journées agrégées ⇒ message ; aucune alerte ⇒ « aucune chaîne ne sort de son rythme habituel, sur les N suivies qui ont assez de journées ».
- **Note affichée** : moyenne des 7 dernières journées comparée aux jours d'avant (jusqu'à trois semaines), écart d'au moins 15 % et hors des variations habituelles.

### 7.3 Vue d'ensemble : jour par jour (`overview/day-by-day.tsx`)

- **Emplacement** : `day-by-day.tsx` lignes 19-60.
- **Entrée** : `network_history` (fiche 3.17) pour les journées passées ; `todayData` (fiche 5.13) pour aujourd'hui.
- **Fenêtre** : 7 jours (les sept cases), 30 ou 90 jours (à partir de la première journée qui existe). Une journée sans agrégat reste un trou (`none`), jamais zéro.
- **Cache** : réponse gardée 10 minutes ; une réponse vide n'est pas gardée.
- **Base pas à jour** : si les journées passées ne portent aucune des clés `actives` ou `peak`, le bloc le dit.
- **Constantes d'affichage** : `compact(v)` = milliers à partir de 100 000.

### 7.4 Vue d'ensemble : activité de la période (`overview/activity.tsx`)

- **Emplacement** : `activity.tsx` lignes 13-86.
- **Règles** : phrase « ces chiffres ne couvrent pas toute la journée » (période « Aujourd'hui ») ou « ne couvrent pas les N jours demandés » (7 ou 30 jours) selon `asked` ; trou d'écoute écrit en durée : moins de 60 minutes en minutes, moins de 48 heures en « h mm », au-delà en jours arrondis (`formatGap`).
- **Entrée** : `activityData` (fiche 5.12).

### 7.5 Vue d'ensemble : En ce moment (`overview/live-now.tsx`)

- **Emplacement** : `live-now.tsx` lignes 10-70.
- **Règles** :
  - `rise(r)` : `< 1 %` si la hausse est sous 1 %, sinon `+ N %` ;
  - jeux : colonne « Viewers en direct », teinte proportionnelle au plus gros jeu (`heat(viewers ÷ max × 0,4)`) ;
  - streamers montants : teinte proportionnelle au plus fort taux de hausse (`rate ÷ max × 0,4`) ;
  - messages en phrase : « Personne ne monte en ce moment » si aucune des chaînes classables n'a plus de viewers qu'il y a 30 minutes ; chaînes en live depuis moins de 30 minutes « ne sont pas encore classées ».
- **Entrée** : `liveNowData` (fiche 5.14).

### 7.6 Vue d'ensemble : bandeau des raids (`overview/raid-ticker.tsx`)

- **Emplacement** : `raid-ticker.tsx` lignes 1-61.
- **Règle** : défilement à partir de **4** raids (`SCROLL_FROM`) ; sinon liste fixe. Aucun calcul de donnée.

### 7.7 Vue d'ensemble : carte d'une chaîne (`overview/channel-card.tsx`)

- **Emplacement** : `channel-card.tsx` ligne 91.
- **Règle** : la barre « écrivent pendant le live » est la part `wrote` (fiche 5.4) bornée entre 1 % et 100 %.

### 7.8 Vue d'ensemble : tableaux de participation, followers et modération (`overview/overview.tsx`)

- **Emplacement** : `overview.tsx` lignes 22-120.
- **Colonnes et teintes** (chaque teinte = valeur ÷ maximum de la colonne × 0,4) :
  - « Écrivent chaque minute » (`perMin`, fiche 4.25) ; « Msg/min pour 1 000 viewers » (`msgK`) ; « Interactions » (`inter`, part des types `ad` et `co`) ;
  - « Viewers ÷ followers » = `avgV ÷ fol` (viewers moyens pendant les lives ÷ followers) ;
  - « Followers par jour » = `grow` (fiche 4.27), « après 24 h de relevés » si absent ;
  - « Sanctions / 1 000 msg » = (bans + timeouts) ÷ messages, depuis le début du relevé (fiche 4.29).
- **Sommaire** : les blocs sont liés par des ancres ; un bloc n'apparaît que si la donnée existe.
- **Constante** : `maxOf` retourne au moins 1 pour éviter une division par zéro.

### 7.9 Vue d'ensemble : recoupements (`overview/recoup.tsx`)

- **Emplacement** : `recoup.tsx` lignes 42-122.
- **Règles** : barres de part proportionnelles au maximum (`max(part × 100 ; 3 %)`) ; schéma en orbite limité à **sept** chaînes (`nodes.length + add.length > 7` coupe la boucle) ; les liens relient deux voisines quand c'est possible ; `maxS` = plus forte part de la vue ; placement des chaînes sur une ellipse (`RX = 176`, `RY = 58`).
- **Entrée** : `recoupData` (fiche 5.6). Le schéma ne montre que les paires déjà retenues (au moins 10 communs).

### 7.10 Audiences : « En commun » (`audiences/commun.tsx`)

- **Emplacement** : `commun.tsx` lignes 44-132.
- **Règles** :
  - texte du filtre : « En commun » est calculé sur N viewers actifs qui écrivent sur au moins 2 chaînes (ou autre filtre), soit X % des Y ;
  - matrice : la teinte est `communs ÷ plus forte case` (la plus forte case vaut la teinte maximale), une part entre chaînes est souvent de quelques pour cent ; la couleur du texte passe en clair au-delà de 4,5:1 de contraste ;
  - paires : part (`share`) et nombre de personnes ; la matrice n'apparaît qu'avec au moins deux lignes.
- **Entrée** : `legacy:overlap` (fiches 4.18, 5.21).

### 7.11 Audiences : répartition des viewers (`audiences/audiences.tsx`)

- **Emplacement** : `audiences.tsx` lignes 24-62 (fonction `Spread`) et 14-16 (formats).
- **Règles** :
  - `one = s.one ÷ s.total` (sur une seule chaîne), `single = s.single ÷ s.total` (un seul message), `talk3 = s.talk3one ÷ s.talk3` (sur une seule chaîne, parmi ceux qui ont écrit au moins 3 messages) ;
  - barre à trois segments : 1 chaîne, 2 chaînes, 3 chaînes ou plus ; pourcentages à une décimale, « > 99 % » au-delà de 99,5 % ;
  - texte « Aucun viewer actif relevé » si `total = 0`.
- **Entrée** : `spreadOf` (fiche 5.21).

### 7.12 Audiences : « Qui va où » (`audiences/trajets.tsx`)

- **Emplacement** : `trajets.tsx` lignes 18-135 ; `ENOUGH_DAYS = 14` (ligne 18) ; `ROWS = 12` (ligne 108).
- **Règles** :
  - journée choisie par sa date, ou la dernière (la journée en cours) ; les 12 plus gros trajets de la journée (`routes.sort` par `n`, 12 premiers) ;
  - « Mentions de journées passées » : « une de plus chaque nuit » tant qu'il y a moins de 14 journées passées résumées (`ENOUGH_DAYS`) ;
  - tableau par chaîne : barre de **solde** (`net = arrivées − départs`) proportionnelle à `|net|` maximal, vert à droite si positif, rouge à gauche sinon ; colonne « Ont changé de stream » = part `m` (non calculée sous 20 viewers actifs) ; seules les 12 chaînes les plus actives (arrivées + départs, puis personnes) sont montrées ;
  - indicateur « N personnes, X % des viewers actifs, au moins une fois » = `move ÷ actives`.
- **Entrée** : `legacy:flows` et `byDay` (fiches 5.22 à 5.24).

### 7.13 Audiences : parties communes (`audiences/parts.tsx`)

- **Emplacement** : `parts.tsx` lignes 39-47.
- **Règle** : barre proportionnelle au maximum (`max(v ÷ maximum × 100 ; 3 %)`). Aucun calcul propre.

### 7.14 Par chaîne : univers et voisines en taille (`channel/universe.tsx`)

- **Emplacement** : `universe.tsx` lignes 12-100 ; `bySize` et `rankOf` (fiche 6.4).
- **Constantes** : `MAX_NEAR = 6` (voisines dessinées) ; `C0 = 180` (centre du dessin) ; `ALSO_BASE_MIN = 30` (viewers actifs de la chaîne en dessous desquels un pourcentage « écrivent aussi chez » n'est pas montré).
- **Règles** :
  - tailles : `periodReach(chaînes suivies, 30)` (viewers actifs uniques sur 30 jours) ; `bySize` les trie ;
  - rayon d'une planète = `7 + 11 × √(taille ÷ taille maximale)` ; `10` sans taille connue ;
  - distance au centre = `64 + (1 − part ÷ part maximale) × 70` : plus une chaîne partage de viewers, plus elle est proche ;
  - épaisseur et opacité du lien = proportionnelles à la part partagée ;
  - « chaînes juste au-dessus » : jusqu'à trois chaînes de taille immédiatement supérieure (`rank − 3` à `rank`), le chemin de croissance ;
  - pas de bloc si aucune voisine et aucune taille.
- **Entrée** : `also` (fiche 5.18), `period_reach` (fiche 3.16).

### 7.15 Par chaîne : fidélité comparée (`channel/sticky.tsx`)

- **Emplacement** : `sticky.tsx` lignes 9-100.
- **Constantes** : `STICKY_MIN = 200` (viewers actifs minimum pour un score) ; `NET_MIN = 5` (nombre minimal de chaînes pour une comparaison) ; `PEERS = 8` (voisines en taille interrogées) ; `DAY_MIN = 30` (viewers actifs minimum pour qu'un jour compte dans la mini-courbe).
- **Score** : `stickyScore(partants, actifs) = 100 × (1 − min(1 ; partants ÷ actifs))`, `null` si personne d'actif.
- **Référence** :
  1. si au moins cinq voisines en taille (sur les huit les plus proches, en distance logarithmique, fiche 6.4) ont au moins 200 actifs, leurs scores donnent les quartiles (`peersNet`) ;
  2. sinon, les quartiles du réseau suivi (`channel_stickiness.net`, fiche 3.19).
- **Niveau** (`stickyTier`) : « bon » si le score est au moins le troisième quartile ; « faible » s'il est sous le premier ; « moyen » sinon ; `null` si moins de 5 chaînes.
- **Mini-courbe** : score de chaque jour où la chaîne a au moins 30 viewers actifs.
- **Échantillon trop petit** : sous 200 actifs, le texte donne le nombre de viewers et le minimum.

### 7.16 Par chaîne : historique (`channel/history.tsx`)

- **Emplacement** : `history.tsx`.
- **Règles** : voir la fiche 6.10 (même composant).

### 7.17 Par chaîne : autres blocs (`channel/more.tsx`, `channel/raids.tsx`, `channel/live.tsx`, `channel/channel.tsx`)

- **Emplacement** : `more.tsx` (32 lignes) : liste des autres chiffres, sans calcul ; `raids.tsx` : fiche 6.12 ; `live.tsx` : fiche 6.11 ; `channel.tsx` (224 lignes) : assemblage de la fiche (fiches 5.18 et 5.19), sans calcul propre.

### 7.18 Comparaison de chaînes (`compare/compare.tsx`)

- **Emplacement** : `compare.tsx` lignes 15-60 (fonction `load`) ; `MAX = 4` (quatre chaînes au plus).
- **Règles par chaîne** :
  - `avg` = moyenne des viewers moyens des journées en live (journées avec `avg > 0`), arrondie ; `null` sans journée en live ;
  - `peak` = plus haut pic quotidien ; `msgs` = somme des messages quotidiens ;
  - `uniq` = viewers actifs uniques sur la période (`period_reach`, estimation HyperLogLog) ;
  - `sticky` = score de fidélité (fiche 7.15) si au moins 200 actifs.
- **Règles par paire** : `shared = max(0 ; na + nb − réunion(a, b))`, soit le recoupement par la formule de l'union. `ofSmaller = shared ÷ min(na, nb)`.
- **Total** : `sum` = somme des viewers uniques par chaîne (seulement si toutes les chaînes ont une valeur) ; `net` = réunion estimée.
- **Limite** : le recoupement par différence (na + nb − réunion) amplifie l'erreur de l'estimation HyperLogLog (± 2,3 % sur chaque terme) ; à petite échelle, il peut sortir bruité. Le texte ne le dit pas dans le code examiné.

### 7.19 Par jeu, côté React (`game/game.tsx`)

- **Emplacement** : `game.tsx` (73 lignes).
- **Règles** :
  - colonnes du tableau des jeux : chaînes (avatars, les cinq premières), temps de stream, viewers moyens, viewers actifs, messages, messages par viewer actif (fiche 5.20) ;
  - tableau « Quand une chaîne passe sur ce jeu » : passages, effet médian sur les viewers et sur le chat, présentés par `Delta` = `(1 + x) ÷ 1` (variation relative, fiche 5.20) ;
  - matrice des jeux : fiche 5.20 (`matrixData`).
- **Sans API** : message qui renvoie vers les Réglages.

### 7.20 Suggestions de raids dans les Réglages (`settings/raid-suggestions.tsx`)

- **Emplacement** : `raid-suggestions.tsx` (94 lignes) ; `PAGE = 10` (ligne 13) ; `targets(to)` (ligne 15) : les trois premières cibles puis « et N autre(s) ».
- **Règles** : relecture quand la source change (mode, URL, code) ; ajouter ou retirer une chaîne ne refait pas la requête (la réponse est gardée 10 minutes côté `legacy.js`) ; `full` = la liste est pleine (100 chaînes) ; les origines déjà suivies sont exclues par le calcul lui-même (fiche 5.27).

### 7.22 Blocs partagés : graphiques, courbes et « vs normal »

- **Emplacement** : `shared/blocks.tsx` ligne 162 (colonne « vs normal » de la liste des clips) ; `ui/stat-card.tsx` lignes 104-106 (mini-courbe) ; `charts/bar-chart.tsx` lignes 17-20 (axe) ; `charts/line-chart.tsx` (courbes).
- **Règles** :
  - « vs normal » = score du clip (fiche 4.30) affiché en « ×N » ; teinte = `min(score ÷ 6 ; 1) × 0,5` ;
  - mini-courbe : échelle entre le minimum et le maximum des valeurs affichées (aucune valeur de référence) ;
  - barres horaires : axe arrondi à la valeur « ronde » supérieure (`niceMax`, fiche 4.22) ; 24 barres au plus, de 24 px au plus ;
  - courbes : une planète en bout de courbe pour quatre séries au plus ; périodes non écoutées grisées (`gaps`, fiche 4.21).
- **Aucun calcul propre** : ce sont des mises en forme des séries produites par `lineSpec` (fiche 4.22).

### 7.21 Par chaîne et Chat : tableaux de bord de la page (`chat/chat.tsx`, `clip/clip.tsx`)

- **Emplacement** : `chat.tsx` (165 lignes) : `maxOf` (ligne 13) ; `clip.tsx` (25 lignes).
- **Règles** : `chat.tsx` affiche les humeurs (part des messages), les types de messages, les emotes les plus utilisées (15), les mots (20) et les courbes de la fiche 4.37 ; `clip.tsx` affiche les moments et les clips de la fiche 5.16 (`renderClip`).

---

## 8. Rapport mensuel et outils de la racine

### 8.1 Rapport mensuel d'un client (`scripts/rapport-mensuel.mjs`)

- **Objectif** : un rapport PDF, HTML et CSV pour une agence, lu directement dans la base du client avec sa clé secrète (sans navigateur).
- **Commande** : `node scripts/rapport-mensuel.mjs clients/<nom> [jours=30] [--sans-pdf]`. Les jours sont bornés entre 7 et 90.
- **Période** : `d0 = aujourd'hui − JOURS` (aujourd'hui exclu) ; période précédente `[d00, d0)` avec `d00 = aujourd'hui − 2 × JOURS`.
- **Entrées** : `period_reach` (Net Reach, 3.16), `channels_rhythm` (rythme, 3.20, fenêtre 28 jours), `channel_history` (2 × JOURS jours, 3.18), `channel_stickiness` (JOURS jours, 3.19), `daily_streamer_rollup` et `daily_overlap_matrix` (chevauchement, 6.5).

**Calculs par chaîne** (`lignes`, lignes 87-103 du script) :

| Champ du rapport | Règle |
|---|---|
| Viewers uniques (≈) | `n` de `period_reach` pour la chaîne (estimation HyperLogLog) |
| Pic | maximum des `peak` quotidiens sur la période |
| Viewers moy. | moyenne des `avg` quotidiens **non nuls** de la période (une journée courte pèse autant qu'une longue) |
| Viewers moy. précédents | même calcul sur `[d00, d0)` |
| Messages | somme des `msgs` quotidiens sur la période ; précédents idem |
| Heures en live | somme des `mins` quotidiens ÷ 60 (voir l'écart ci-dessous) |
| Fidélité | `100 × (1 − leavers ÷ actives)` si au moins 200 viewers actifs ; qualification « quart haut », « milieu » ou « quart bas » selon les quartiles de `channel_stickiness.net`, si `net.n ≥ 4` |
| Évolution | `(actuel − précédent) ÷ précédent × 100`, arrondi ; « — » si la période précédente a moins de `max(3 ; ⌊JOURS ÷ 2⌋)` journées, ou si la valeur précédente n'est pas positive |

**Alertes de rythme** (`rythmeRoster`) : mêmes règles que `rhythmOf` (fiche 6.2) : `base ≥ 30`, `nr ≥ 2`, écart d'au moins 15 %, `|z| ≥ 2`. Classement par écart relatif absolu.

**Passages** (`topPaires`, `topAilleurs`) : pour chaque chaîne du roster, les trajets sortants vers une autre chaîne du roster sont additionnés (`k = "a → b"`) ; les trajets vers une chaîne hors du roster sont additionnés par cible (`topAilleurs`, 8 au plus) ; les dix premiers trajets du roster sont montrés.

**Chevauchement** : `overlapDays` (copie de la fiche 6.5) sur les rollups de la fenêtre ; section et CSV identiques au tableau de bord.

**Cartes et totaux** : Net Reach = `reach.net` ; Audience brute = somme des viewers uniques par chaîne ; Cannibalisation = `1 − net ÷ brut`, affichée « ≈ » ; « Jours couverts » = `reach.days`. Une alerte est écrite si moins de 7 journées sont agrégées.

**Sorties** : `clients/<nom>/rapports/AAAA-MM-JJ/rapport.html`, `rapport.csv`, et `rapport.pdf` si Chrome ou Edge est trouvé (`--headless --print-to-pdf`).

**Défauts relevés dans ce script** (à corriger, ou à dire dans le rapport) :

1. **« Heures en live » est mal nommé.** `daily_streamer_rollup.minutes_live` est le nombre de minutes où le chat a eu au moins un message (`run_daily_overlap_rollup`, schema.sql, étape 2 ; une ligne de `minutes` n'existe que pour une minute avec message). Le libellé « heures en live » est donc faux : c'est une durée de chat actif. CALCULS.md dit correctement « minutes où le chat a été lu ».
2. **Seuil de qualification différent du tableau de bord.** Le script qualifie la fidélité à partir de **4** chaînes (`s.net.n >= 4`), alors que `sticky.tsx` exige **5** (`NET_MIN = 5`). Une même chaîne peut donc recevoir un « quart haut » dans le PDF et aucun niveau à l'écran.
3. **Passages incomplets.** `topPaires` ne lit que les **8** premiers trajets sortants de chaque chaîne (`channel_history.out` est limité à 8, fiche 3.18). Un trajet vers une chaîne du roster peut donc manquer, et le total « Passages » est une minoration.
4. **Pic** : le maximum est calculé par chaîne (chaque chaîne à son heure), ce n'est pas le pic du roster.

### 8.2 Estimation de la limite de chaînes (`calculate_limit.mjs`)

- **Objectif** : estimer combien de chaînes la base gratuite (500 Mo) peut porter.
- **Entrées** : nombre de lignes de `presence`, `minutes`, `switches`, `channels` (requêtes `count`), `db_size_mb`.
- **Règles** :
  - `overheadMb = 50` (métadonnées et index, valeur fixée à la main) ; `freeLimitMb = 500` ;
  - `usableMb = 500 − 50 = 450` ; `usedMb = dbMb − 50` ; `usageRatio = usedMb ÷ usableMb` ;
  - **limite conservatrice** `maxStreamers = ⌊nombre de chaînes ÷ usageRatio⌋` (projection linéaire) ; **limite avec optimisations** `⌊maxStreamers × 1,2⌋` (facteur arbitraire, sans mesure) ;
  - projections : `dbMb × n ÷ nombre de chaînes` pour 100, 150, 200, 250 et 300 chaînes, signalées « DÉPASSE » au-delà de 500 Mo.
- **Limites** : projection linéaire à partir d'une seule mesure ; la taille par chaîne ne dépend pas que du nombre de chaînes (le chat d'une grande chaîne pèse plus) ; les variables calculées (`presenceSizePerRow`, ratios) ne servent à rien dans le résultat ; le commentaire « environ 5673 présences par streamer » est une valeur figée. Le conseil imprimé (« réduire `joursEvenements` et `joursReleves` à 7 jours ») est une option de la conservation, à régler dans `config.json`.

### 8.3 Test de montée en charge (`test_charge.mjs`)

- **Objectif** : projeter la taille de la base pour N chaînes supplémentaires.
- **Règles** : `ratio = présences ÷ chaînes` ; pour n chaînes, présences projetées `= ratio × n` ; taille estimée `= dbMb × présences projetées ÷ présences actuelles` ; statut « OK » si plus de 100 Mo restants, « SERRÉ » si moins, « DÉPASSE » au-delà de 500 Mo. Mesure le temps de deux requêtes (10 chaînes, puis 1 000 présences), avec des seuils de 100 et 500 ms.
- **Limites** : mêmes que 8.2 ; le texte de recommandation est périmé (« Retention actuelle : 48h presence, 30j minutes », alors que les défauts du code sont 21 jours pour les présences et 14 jours pour les minutes, fiche 2.21).

### 8.4 Diagnostic de phase 1 (`diagnostic_phase1.mjs`, et sa variante `diagnostic_phase1.js`)

- **Objectif** : relever l'état de la base : taille, nombre de chaînes suivies, nombre de lignes par table (`presence`, `minutes`, `snaps`, `events`, `switches`, `raid_events`), dernière activité du collecteur, temps d'écoute (`tracked_ms`), version, taille de la base.
- **Règle d'estimation** : taille d'un échantillon de 1 000 présences en JSON, multipliée par 1 000 pour « 1 M présences » (estimation grossière, en JSON et non en octets réels sur disque).
- **Variante** : `diagnostic_phase1.js` importe le client Supabase depuis une URL (`esm.sh`) ; elle est identique par ailleurs. Les deux exécutent une lecture de la base avec la clé secrète du `config.json`.

### 8.5 Droit à l'effacement (`oublier.mjs`)

- **Objectif** : retirer un viewer de la base à partir de son pseudo.
- **Règle** : calcule l'empreinte `SHA-256(sel + ':' + pseudo)` tronquée à 12 caractères, comme `hashUser` du collecteur (fiche 2.1), puis appelle `forget_user` (fiche 3.10). Les agrégats n'ont pas d'empreinte.
- **Commentaire du script** : « à garder identique » à `hashUser` ; toute modification du hachage doit être reportée ici.

### 8.6 Audit du dépôt (`scripts/audit-projet.mjs`)

- **Objectif** : vérifier la cohérence de la documentation et du dépôt (liens et chemins cités, réglages Claude, worktrees, branches). Lecture seule, sortie toujours 0. Ce n'est pas une analyse des données : il est listé ici pour être complet.

### 8.7 Création d'un dossier client (`scripts/nouveau-client.mjs`)

- **Objectif** : préparer `clients/<nom>/` (config avec sel et code tirés au hasard, roster, copie du collecteur, de `oublier.mjs` et du schéma, notice d'installation). Ne crée aucune base. Pas d'analyse.

### 8.8 Autres outils sans calcul d'analyse

- `applique_indexs.js` : applique `schema_phase2_indexes.sql` avec la clé secrète (index et `add_streamers_batch`, fiche 3.27 et annexes).
- `neon.ts` : configuration d'un service Neon (dépendance `@neon/config` dans `package.json`). Aucun code de l'application ni des scripts ne le lit ; il n'entre dans aucun calcul.
- `deploy.sh` : déploiement sur un serveur (hors analyse).
- `scripts/hooks/post-merge` : reconstruit le tableau de bord après une fusion qui modifie `app/` (`npm install` puis `npm run build`).
- `app/scripts/publier.mjs` : copie le fichier HTML généré vers `twitch-overlap.html` à la racine (fichier généré, à ne pas éditer).
- `app/scripts/planetes/planetes.py` : rend les images des planètes des chaînes (hors analyse).

---

## 9. Écarts, incohérences et points à traiter

Ce chapitre rassemble ce que la lecture du code a fait apparaître. Chaque point renvoie à sa fiche. Les points sont classés par importance pour la justesse des chiffres affichés ou exportés.

### 9.1 Chiffres affichés ou exportés qui ne disent pas ce qu'ils disent

| N° | Où | Écart | Fiche | Effet |
|---|---|---|---|---|
| E1 | Rapport mensuel (PDF, CSV) | « Heures en live » additionne `daily_streamer_rollup.minutes_live`, qui compte les minutes où le chat a eu **au moins un message**. Ce n'est pas le temps de live. | 8.1, 3.7 | Les heures sont sous-estimées pour les chaînes calmes et ne correspondent pas à la durée de stream affichée ailleurs. |
| E2 | Rapport mensuel | La fidélité est qualifiée à partir de **4** chaînes ; l'écran exige **5** (`NET_MIN = 5`). | 8.1, 7.15 | Un même chiffre peut recevoir un niveau dans le PDF et aucun à l'écran. |
| E3 | Rapport mensuel | Les passages entre chaînes du roster viennent des 8 premiers trajets sortants de chaque chaîne (`channel_history.out`). | 8.1, 3.18 | Le total des passages est une minoration. |
| E4 | Recommandations de raid (Par chaîne) | **Retiré au contrôle (29/11)** : les passages après raid sont comptés, et l'écran le dit (`CALCULS.md`, n° 8). Seuls les noms internes disent « organique ». | 5.19, 3.12 | Aucun. |
| E5 | Comparaison de chaînes (Par chaîne, comparaison) | Le recoupement d'une paire est une différence (na + nb − réunion) de deux estimations HyperLogLog ; l'erreur s'amplifie. | 7.18, 3.16 | À petite échelle, le recoupement peut être bruité. Le code examiné ne l'indique pas. |
| E6 | Rythme | Le seuil de **30 viewers actifs** de base (`RHYTHM_BASE_MIN`) n'est écrit ni dans `CALCULS.md` ni dans le rapport mensuel. | 6.2, 8.1 | Une chaîne de moins de 30 viewers n'est jamais signalée ; la règle n'est pas documentée pour l'utilisateur. |
| E7 | Mode « Ce navigateur » | Les présences sont gardées **60 jours** (`prune`, valeur par défaut `jP = 60`), contre **21 jours** dans le collecteur. | 4.4, 2.21 | Deux modes donnent des « viewers actifs sur 30 jours » ou « Tout » différents, sans que l'écran le dise. |

### 9.2 Écarts entre le code et la documentation

| N° | Sujet | Écart | Référence |
|---|---|---|---|
| D1 | `test_charge.mjs` | Le texte imprimé annonce « Retention actuelle : 48h presence, 30j minutes ». Les défauts réels sont 21 jours (présences) et 14 jours (minutes). | 8.3 |
| D2 | `calculate_limit.mjs` | La projection est linéaire à partir d'une seule mesure. Le facteur « × 1,2 avec optimisations » n'est pas mesuré, et la surcharge de 50 Mo est fixée à la main. Les variables `presenceSizePerRow` et les ratios ne servent pas au résultat. | 8.2 |
| D3 | `diagnostic_phase1` | L'estimation « 1 M présences » multiplie la taille JSON d'un échantillon : c'est une taille de transport, pas une taille sur disque. | 8.4 |
| D4 | Copie du collecteur | `collecteur/collecteur.mjs` (Docker) est en 1.6.13 ; la racine est en 1.6.14. `CLAUDE.md` demande de reporter chaque modification dans les deux copies. | 2 (note) |
| D5 | Rosters | Le schéma SQL prévoit les tables `rosters` et `roster_streamers` avec leurs politiques de lecture. Le tableau de bord ne les lit pas : les rosters sont dans le `localStorage` du navigateur. | 6.8 |
| D6 | Données de collecte locales | La clé de hachage du mode « Ce navigateur » (`cyrb53`) n'est pas celle du collecteur (SHA-256). Les deux bases ne se recoupent donc pas. | 4.8 |
| D7 | Modération locale | Le mode « Ce navigateur » écrit un événement par message supprimé (`del`), le collecteur les regroupe par minute. Les totaux sont les mêmes, la granularité diffère. | 4.10, 2.10 |

### 9.3 Limites de données connues et écrites

Ces points sont fidèles à leur définition, mais peuvent surprendre :

- **Minute recollée** : quand un collecteur redémarre dans une même minute, `minutes.u` garde le plus grand des deux morceaux (on sous-compte légèrement les auteurs de cette minute). Fiche 3.2.
- **Événements sans clé unique** : la table `events` n'a pas de contrainte d'unicité. Un lot rejoué **sans** identifiant ne serait pas dédoublonné ; le collecteur envoie toujours un identifiant, donc le cas ne se présente pas en fonctionnement normal. Fiche 3.2.
- **Départs avant le 27/11** : `daily_streamer_rollup.leavers` est vide pour les journées antérieures ; la fidélité de ces journées est une somme de trajets, marquée « approx ». Fiche 3.19.
- **Passages sans raid** : le rollup donne une **borne haute** du passage lié à un raid (il retient les viewers envoyés, pas les passages précis). Fiche 3.12.
- **Raids non suivis** : un raid vers une chaîne qui n'est pas suivie est invisible ; « Elle a raidé » est donc un minimum. Fiche 5.27.

### 9.4 Vérifications de concordance réussies

Les fonctions dupliquées ou les règles reprises ailleurs ont été comparées. Les résultats sont les suivants.

| Comparaison | Résultat |
|---|---|
| `classify` : collecteur (`collecteur.mjs`) et moteur (`legacy.js`) | Même logique, instruction par instruction. Seule la mise en forme diffère (espaces, `||=`). |
| `analyseText` : collecteur et moteur | Identique ; seul un commentaire diffère. |
| Empreinte des pseudos : collecteur (`hashUser`) et `oublier.mjs` | Identique : SHA-256 de `sel + ':' + pseudo`, base64url, 12 caractères. |
| Définition d'un live : `liveRuns` (moteur) et `build_lives` (SQL) | Concordant : même seuil de 10 minutes, même règle de début observé (écoute du chat ou relevé précédent hors ligne), même règle de fin observée. |
| Chevauchement sur la durée : `overlap-days.ts` et `rapport-mensuel.mjs` | Même fonction, mêmes constantes (20 viewers, 7 journées, fragile sous 20, 10 paires au PDF). |
| Rythme : `rhythmOf` (React) et règle du rapport mensuel | Mêmes seuils : base ≥ 30, au moins 2 journées, écart ≥ 15 %, |z| ≥ 2. |
| Chiffres du pic simultané : `networkPeak` (moteur) et `build_daily_network_peak` (SQL) | Même règle : somme des viewers par heure de relevé, plus grand total, le plus ancien en cas d'égalité. |
| Net Reach : `reachOf` (exact, empreintes de la période) et `period_reach` (estimation HyperLogLog, ± 2,3 %) | Même grandeur, deux précisions. Le texte de l'écran et du rapport indique le mode (« ≈ » pour l'estimation). |

### 9.5 Mesures à faire pour lever un doute

Ces points ne peuvent pas être tranchés à partir du code seul :

1. **Erreur réelle du recoupement par différence** (E5) : mesurer sur une paire de chaînes petites et une paire de chaînes grandes, en comparant le recoupement exact (sur les présences, pour une journée) au recoupement estimé.
2. (E4 retiré au contrôle : rien à mesurer.)
3. **Temps de live réel** (E1) : comparer `minutes_live` au nombre de tranches de 2 minutes avec un relevé en live (`snaps`), pour une chaîne et une semaine.

---

## 10. Index des analyses

Chaque fiche des chapitres 2 à 8 figure ci-dessous, avec son numéro, son nom et son chapitre. Le lien mène à la fiche.

| N° | Analyse ou calcul | Chapitre |
|---|---|---|
| 1.1 | [Ce qui est couvert](#11-ce-qui-est-couvert) | 1 |
| 1.2 | [Ce qui est exclu, et pourquoi](#12-ce-qui-est-exclu-et-pourquoi) | 1 |
| 1.3 | [Méthode](#13-méthode) | 1 |
| 1.4 | [Conventions de lecture](#14-conventions-de-lecture) | 1 |
| 2.1 | [Pseudonymisation des viewers : `hashUser`](#21-pseudonymisation-des-viewers--hashuser) | 2 |
| 2.2 | [Exclusion des bots : `isBot`, `BOTS`](#22-exclusion-des-bots--isbot-bots) | 2 |
| 2.3 | [Analyse du texte des messages : `analyseText`](#23-analyse-du-texte-des-messages--analysetext) | 2 |
| 2.4 | [Type de message : `classify`](#24-type-de-message--classify) | 2 |
| 2.5 | [Compteurs par minute : `onChat`, `curMin`, `flushMinute`](#25-compteurs-par-minute--onchat-curmin-flushminute) | 2 |
| 2.6 | [Présences : `presence`](#26-présences--presence) | 2 |
| 2.7 | [Mots, emotes, humeurs et types par chaîne et par jour : `words`](#27-mots-emotes-humeurs-et-types-par-chaîne-et-par-jour--words) | 2 |
| 2.8 | [Changements de stream : `noteSwitch`, `switches`](#28-changements-de-stream--noteswitch-switches) | 2 |
| 2.9 | [Événements du chat : `events`, `addEvent`, `onNotice`](#29-événements-du-chat--events-addevent-onnotice) | 2 |
| 2.10 | [Modération : `addMod`, `onClearChat`](#210-modération--addmod-onclearchat) | 2 |
| 2.11 | [Raids reçus : `addRaid`, table `raid_events`](#211-raids-reçus--addraid-table-raid_events) | 2 |
| 2.12 | [Emotes externes : `loadEmotes`, `isExt`](#212-emotes-externes--loademotes-isext) | 2 |
| 2.13 | [Viewers, jeux et direct : `pollStreams`, `snaps`, `info`](#213-viewers-jeux-et-direct--pollstreams-snaps-info) | 2 |
| 2.14 | [Jeton Twitch et appels Helix : `getToken`, `helix`](#214-jeton-twitch-et-appels-helix--gettoken-helix) | 2 |
| 2.15 | [Relevés de l'API par chaîne : `meta` (followers, chat, marque)](#215-relevés-de-lapi-par-chaîne--meta-followers-chat-marque) | 2 |
| 2.16 | [Clips : `pollClips`, `clips`](#216-clips--pollclips-clips) | 2 |
| 2.17 | [Replays du live : `findVods`, `vods`](#217-replays-du-live--findvods-vods) | 2 |
| 2.18 | [Périodes d'écoute : `noteListening`, `ecoute`](#218-périodes-découte--notelistening-ecoute) | 2 |
| 2.19 | [Temps d'écoute total : `track`, `trackedInc`](#219-temps-découte-total--track-trackedinc) | 2 |
| 2.20 | [Découpage et envoi des lots : `seal`, `chunks`, `sendInflight`, `flush`](#220-découpage-et-envoi-des-lots--seal-chunks-sendinflight-flush) | 2 |
| 2.21 | [Ménage de la base : `dailyCleanup`](#221-ménage-de-la-base--dailycleanup) | 2 |
| 2.22 | [Taille de la base : `checkDbSize`, `db_mb`](#222-taille-de-la-base--checkdbsize-db_mb) | 2 |
| 2.23 | [Version du tableau de collecte : `statusNow`, `collector_status`](#223-version-du-tableau-de-collecte--statusnow-collector_status) | 2 |
| 2.24 | [Garde-fous de connexion : `watchdog`, `connect`, `restartChat`](#224-garde-fous-de-connexion--watchdog-connect-restartchat) | 2 |
| 2.25 | [Liste des chaînes suivies : `syncChannels`, `applyChannels`](#225-liste-des-chaînes-suivies--syncchannels-applychannels) | 2 |
| 2.26 | [Verrou d'instance et arrêt : `acquireLock`, `shutdown`](#226-verrou-dinstance-et-arrêt--acquirelock-shutdown) | 2 |
| 3.1 | [Table `presence` (qui a écrit, où, quel jour, sur quel jeu)](#31-table-presence-qui-a-écrit-où-quel-jour-sur-quel-jeu) | 3 |
| 3.2 | [Fonction `ingest(p jsonb)` : point d'entrée unique](#32-fonction-ingestp-jsonb--point-dentrée-unique) | 3 |
| 3.3 | [Table `minutes` (activité minute par minute)](#33-table-minutes-activité-minute-par-minute) | 3 |
| 3.4 | [Fonction `ingest_raid(p jsonb)` et table `raid_events`](#34-fonction-ingest_raidp-jsonb-et-table-raid_events) | 3 |
| 3.5 | [Tables `snaps`, `events`, `words`, `vods`, `chan_meta`, `clips`, `ecoute`, `switches`, `channels`, `collector_status`, `private_settings`, `ingested_batches`](#35-tables-snaps-events-words-vods-chan_meta-clips-ecoute-switches-channels-collector_status-private_settings-ingested_batches) | 3 |
| 3.6 | [Table `daily_switches_rollup` (passages par jour et par paire)](#36-table-daily_switches_rollup-passages-par-jour-et-par-paire) | 3 |
| 3.7 | [Tables de rollup par chaîne et par jour : `daily_streamer_rollup`, `daily_overlap_matrix`, `daily_hll`, `daily_network_rollup`, `lives`](#37-tables-de-rollup-par-chaîne-et-par-jour--daily_streamer_rollup-daily_overlap_matrix-daily_hll-daily_network_rollup-lives) | 3 |
| 3.8 | [Fonction `cleanup(days_minutes, days_presence, days_events, days_snaps, max_rows)` : conservation](#38-fonction-cleanupdays_minutes-days_presence-days_events-days_snaps-max_rows--conservation) | 3 |
| 3.9 | [Fonction `rebuild_bloated_rev_indexes()`](#39-fonction-rebuild_bloated_rev_indexes) | 3 |
| 3.10 | [Fonctions `db_size_mb`, `set_board_code`, `check_board_code`, `add_channels`, `remove_channels`, `forget_user`](#310-fonctions-db_size_mb-set_board_code-check_board_code-add_channels-remove_channels-forget_user) | 3 |
| 3.11 | [Fonction `build_daily_network_peak(target_date)` : pic de viewers simultanés du réseau](#311-fonction-build_daily_network_peaktarget_date--pic-de-viewers-simultanés-du-réseau) | 3 |
| 3.12 | [Fonction `run_daily_overlap_rollup(target_date)` : agrégation quotidienne](#312-fonction-run_daily_overlap_rolluptarget_date--agrégation-quotidienne) | 3 |
| 3.13 | [Fonction `backfill_daily_rollup(days)` : rattrapage](#313-fonction-backfill_daily_rollupdays--rattrapage) | 3 |
| 3.14 | [Fonction `build_daily_hll(jour)` : esquisses de viewers uniques](#314-fonction-build_daily_hlljour--esquisses-de-viewers-uniques) | 3 |
| 3.15 | [Fonction `hll_card(inv, zeros)` : estimation HyperLogLog](#315-fonction-hll_cardinv-zeros--estimation-hyperloglog) | 3 |
| 3.16 | [Fonction `period_reach(chans, days)` : viewers uniques sur une période](#316-fonction-period_reachchans-days--viewers-uniques-sur-une-période) | 3 |
| 3.17 | [Fonction `network_history(days)` : historique réseau par jour](#317-fonction-network_historydays--historique-réseau-par-jour) | 3 |
| 3.18 | [Fonction `channel_history(ch, days)` : historique d'une chaîne](#318-fonction-channel_historych-days--historique-dune-chaîne) | 3 |
| 3.19 | [Fonction `channel_stickiness(ch, days)` : fidélité du chat](#319-fonction-channel_stickinessch-days--fidélité-du-chat) | 3 |
| 3.20 | [Fonction `channels_rhythm(days)` : rythme des chaînes](#320-fonction-channels_rhythmdays--rythme-des-chaînes) | 3 |
| 3.21 | [Fonction `build_lives()` : historique des lives](#321-fonction-build_lives--historique-des-lives) | 3 |
| 3.22 | [Fonction `channel_lives(ch, days)` : lives passés](#322-fonction-channel_livesch-days--lives-passés) | 3 |
| 3.23 | [Fonction `flows_by_day(code, d0, d1, top_n)` : trajets par jour](#323-fonction-flows_by_daycode-d0-d1-top_n--trajets-par-jour) | 3 |
| 3.24 | [Lectures directes des tables (sans fonction SQL)](#324-lectures-directes-des-tables-sans-fonction-sql) | 3 |
| 3.25 | [Fonction `board_ok()` : contrôle de lecture](#325-fonction-board_ok--contrôle-de-lecture) | 3 |
| 3.26 | [Politiques RLS (lecture protégée)](#326-politiques-rls-lecture-protégée) | 3 |
| 3.27 | [Règles de jointures et de comptage communes à toutes les lectures](#327-règles-de-jointures-et-de-comptage-communes-à-toutes-les-lectures) | 3 |
| 3.28 | [Vue `pg_cron` : job `daily-overlap-rollup` et `daily-hll`](#328-vue-pg_cron--job-daily-overlap-rollup-et-daily-hll) | 3 |
| 3.29 | [Bilan des viewers après un raid reçu : `build_raid_bilan()`, table `raid_bilan` (ajouté le 29/11, tableau de bord 2.0.19, commit `0100d9c`, fusionné dans `main` par `1760bfb`)](#329-bilan-des-viewers-après-un-raid-reçu--build_raid_bilan-table-raid_bilan-ajouté-le-2911-tableau-de-bord-2019-commit-0100d9c-fusionné-dans-main-par-1760bfb) | 3 |
| 4.1 | [Constantes, unités et formats](#41-constantes-unités-et-formats) | 4 |
| 4.2 | [Bots : `isBot`](#42-bots--isbot) | 4 |
| 4.3 | [Photos de profil et planètes : `setAvatar`, `avUrl`, `av`, `loadAvatars`](#43-photos-de-profil-et-planètes--setavatar-avurl-av-loadavatars) | 4 |
| 4.4 | [Stockage local : `idb`, `freshDB`, `prune`](#44-stockage-local--idb-freshdb-prune) | 4 |
| 4.5 | [Temps d'écoute : `track`, `trackedMs`](#45-temps-découte--track-trackedms) | 4 |
| 4.6 | [Périodes d'écoute (mode navigateur) : `noteListening`, `pageEcoute`](#46-périodes-découte-mode-navigateur--notelistening-pageecoute) | 4 |
| 4.7 | [Sauvegarde : `persist`](#47-sauvegarde--persist) | 4 |
| 4.8 | [Pseudonymisation locale : `cyrb53`, `hashUser`, `hashLegacy`, `restoreDB`](#48-pseudonymisation-locale--cyrb53-hashuser-hashlegacy-restoredb) | 4 |
| 4.9 | [Ingestion du chat (mode navigateur) : `onChat`, `flushOne`, `minuteRec`, `flushMinutes`](#49-ingestion-du-chat-mode-navigateur--onchat-flushone-minuterec-flushminutes) | 4 |
| 4.10 | [Événements du chat (mode navigateur) : `onNotice`, `onClearChat`, `addEvent`](#410-événements-du-chat-mode-navigateur--onnotice-onclearchat-addevent) | 4 |
| 4.11 | [Analyse du texte et type de message (copies locales) : `analyseText`, `classify`](#411-analyse-du-texte-et-type-de-message-copies-locales--analysetext-classify) | 4 |
| 4.12 | [API Twitch depuis le navigateur : `helix`, `pollStreams`, `findVods`](#412-api-twitch-depuis-le-navigateur--helix-pollstreams-findvods) | 4 |
| 4.13 | [Connexion au chat (mode navigateur) : `connect`](#413-connexion-au-chat-mode-navigateur--connect) | 4 |
| 4.14 | [Passerelle Supabase (mode collecteur) : `sbH`, `sbReq`, `CLOUD_TABLES`, `CLOUD_OPTIONAL`](#414-passerelle-supabase-mode-collecteur--sbh-sbreq-cloud_tables-cloud_optional) | 4 |
| 4.15 | [Démarrage et arrêt de la collecte navigateur : `start`, `stop`](#415-démarrage-et-arrêt-de-la-collecte-navigateur--start-stop) | 4 |
| 4.16 | [Périodes et début commun : `periodStart`, `commonStart`, `dataStart`](#416-périodes-et-début-commun--periodstart-commonstart-datastart) | 4 |
| 4.17 | [Instantané filtré : `Q(all)`](#417-instantané-filtré--qall) | 4 |
| 4.18 | [Groupes d'empreintes : `usersBy`, `pairsOf`, `sharedCount`](#418-groupes-dempreintes--usersby-pairsof-sharedcount) | 4 |
| 4.19 | [Trajets entre chaînes : `flowsOf`](#419-trajets-entre-chaînes--flowsof) | 4 |
| 4.20 | [Séries et lissage : `bucket`, `minuteSeries`, `viewerSeries`](#420-séries-et-lissage--bucket-minuteseries-viewerseries) | 4 |
| 4.21 | [Espacements d'écoute : `listenGaps`](#421-espacements-découte--listengaps) | 4 |
| 4.22 | [Graphiques : `lineSpec`, `niceMax`, `meterRows`, `heat`, `showTip`, `legendHtml`](#422-graphiques--linespec-nicemax-meterrows-heat-showtip-legendhtml) | 4 |
| 4.23 | [Chaînes, couleurs et langues : `who`, `colorOf`, `LANG_FIX`, `langsOf`, `spokeOf`, `langOf`, `inLang`, `shown`, `buildLangSeg`](#423-chaînes-couleurs-et-langues--who-colorof-lang_fix-langsof-spokeof-langof-inlang-shown-buildlangseg) | 4 |
| 4.24 | [Métadonnées de chaîne : `metaList`, `metaLast`, `metaAt`, `limited`, `chatModeLbl`, `chatLimitLbl`](#424-métadonnées-de-chaîne--metalist-metalast-metaat-limited-chatmodelbl-chatlimitlbl) | 4 |
| 4.25 | [Participation : `liveSlots`, `participation`, `participationOnce`](#425-participation--liveslots-participation-participationonce) | 4 |
| 4.26 | [Mesures par minute en live : `partBy`](#426-mesures-par-minute-en-live--partby) | 4 |
| 4.27 | [Followers et croissance : `followersData`](#427-followers-et-croissance--followersdata) | 4 |
| 4.28 | [Contenu de marque, avec ou sans : `brandData`](#428-contenu-de-marque-avec-ou-sans--branddata) | 4 |
| 4.29 | [Modération : `MOD_TYPES`, `modStart`, `modData`](#429-modération--mod_types-modstart-moddata) | 4 |
| 4.30 | [Clips et moments forts : `clipStats`, `clipsData` (fiche 5.16), `momentsData` (fiche 5.16)](#430-clips-et-moments-forts--clipstats-clipsdata-fiche-516-momentsdata-fiche-516) | 4 |
| 4.31 | [Moments à clipper : `moments`](#431-moments-à-clipper--moments) | 4 |
| 4.32 | [Humeur dominante d'une minute : `moodOf`](#432-humeur-dominante-dune-minute--moodof) | 4 |
| 4.33 | [Lien horodaté vers le replay : `vodLink`](#433-lien-horodaté-vers-le-replay--vodlink) | 4 |
| 4.34 | [Changements de jeu : `switchesOf`](#434-changements-de-jeu--switchesof) | 4 |
| 4.35 | [Variation relative : `rel`](#435-variation-relative--rel) | 4 |
| 4.36 | [Chaîne en direct : `liveData`, `liveFirst`, `hasApi`, `collectorOnline`](#436-chaîne-en-direct--livedata-livefirst-hasapi-collectoronline) | 4 |
| 4.37 | [Onglet Chat : `renderChat`](#437-onglet-chat--renderchat) | 4 |
| 4.38 | [Types de messages : `KINDS`, `REACT`, `INTER`, `ksum`, `ktot`, `kindsOf`](#438-types-de-messages--kinds-react-inter-ksum-ktot-kindsof) | 4 |
| 4.39 | [Analyse du texte et type de message dans le navigateur : `analyseText`, `classify`, `RX`, `STOP`, `END`, `MOODS`](#439-analyse-du-texte-et-type-de-message-dans-le-navigateur--analysetext-classify-rx-stop-end-moods) | 4 |
| 4.40 | [Emotes externes du navigateur : `loadEmotes`, `isExt`, `getJson`](#440-emotes-externes-du-navigateur--loademotes-isext-getjson) | 4 |
| 4.41 | [Chargement du bilan (JavaScript) : `raidBilans(c)`](#441-chargement-du-bilan-javascript--raidbilansc) | 4 |
| 4.42 | [Affichage du bilan (React) : `components/channel/raid-bilan.tsx`](#442-affichage-du-bilan-react--componentschannelraid-bilantsx) | 4 |
| 4.43 | [Carte : sélection des chaînes, vues, filtres et message « pourquoi vide » : `renderMap(q)`](#443-carte--sélection-des-chaînes-vues-filtres-et-message--pourquoi-vide---rendermapq) | 4 |
| 4.44 | [Liens entre chaînes de la carte : arêtes, Jaccard, limite par chaîne](#444-liens-entre-chaînes-de-la-carte--arêtes-jaccard-limite-par-chaîne) | 4 |
| 4.45 | [Groupes (communautés) : `communities(nodes, edges)`](#445-groupes-communautés--communitiesnodes-edges) | 4 |
| 4.46 | [Passages sur les liens : `pass`, `EDIR`, `passN`, `passWords`](#446-passages-sur-les-liens--pass-edir-passn-passwords) | 4 |
| 4.47 | [Planètes et systèmes : étoile, planètes, anneaux, régularité](#447-planètes-et-systèmes--étoile-planètes-anneaux-régularité) | 4 |
| 4.48 | [Fiche d'une chaîne sur la carte : voisines, parts, passages, texte d'info-bulle](#448-fiche-dune-chaîne-sur-la-carte--voisines-parts-passages-texte-dinfo-bulle) | 4 |
| 4.49 | [Mise en place de la carte (dessin) : `mount(els)`, positions de base, `spread`](#449-mise-en-place-de-la-carte-dessin--mountels-positions-de-base-spread) | 4 |
| 4.50 | [Disposition des ronds : `layoutMap(nodes, edges, gl, R, LW, W, H, full, view)`](#450-disposition-des-ronds--layoutmapnodes-edges-gl-r-lw-w-h-full-view) | 4 |
| 4.51 | [Systèmes : mouvement et profondeur (3D normalisée)](#451-systèmes--mouvement-et-profondeur-3d-normalisée) | 4 |
| 4.52 | [Événements animés : passages, messages, abonnements, dons, raids](#452-événements-animés--passages-messages-abonnements-dons-raids) | 4 |
| 4.53 | [Commandes de la carte et actions : `mapAction`, `zoomIn`, `zoomOut`, `fit`, `recenter`, `select`, `find`, `group`, `stop`](#453-commandes-de-la-carte-et-actions--mapaction-zoomin-zoomout-fit-recenter-select-find-group-stop) | 4 |
| 5.1 | [Vue d'ensemble : indicateurs de tête (`renderOverview`, KPI)](#51-vue-densemble--indicateurs-de-tête-renderoverview-kpi) | 5 |
| 5.2 | [Tendance des messages : `msgTrend`](#52-tendance-des-messages--msgtrend) | 5 |
| 5.3 | [Courbes de la Vue d'ensemble : messages par minute et viewers](#53-courbes-de-la-vue-densemble--messages-par-minute-et-viewers) | 5 |
| 5.4 | [Classement des chaînes de la Vue d'ensemble : `channels`](#54-classement-des-chaînes-de-la-vue-densemble--channels) | 5 |
| 5.5 | [Participation des chaînes : `part`](#55-participation-des-chaînes--part) | 5 |
| 5.6 | [Recoupements : `recoupData`](#56-recoupements--recoupdata) | 5 |
| 5.7 | [Top streamers : `topStreamersData`](#57-top-streamers--topstreamersdata) | 5 |
| 5.8 | [Communautés les plus impliquées : `investedCommunitiesData`](#58-communautés-les-plus-impliquées--investedcommunitiesdata) | 5 |
| 5.9 | [Rang d'implication dans « Par chaîne » : `investedRankLabel`](#59-rang-dimplication-dans--par-chaîne---investedranklabel) | 5 |
| 5.10 | [Bandeau des raids reçus : `raidTickerData`](#510-bandeau-des-raids-reçus--raidtickerdata) | 5 |
| 5.11 | [Pic de viewers simultanés : `networkPeak`](#511-pic-de-viewers-simultanés--networkpeak) | 5 |
| 5.12 | [Activité de la période : `activityData`](#512-activité-de-la-période--activitydata) | 5 |
| 5.13 | [Jour par jour, aujourd'hui : `todayData`](#513-jour-par-jour-aujourdhui--todaydata) | 5 |
| 5.14 | [En ce moment : `liveNowData`](#514-en-ce-moment--livenowdata) | 5 |
| 5.15 | [Alertes de rythme (« décolle » et « ralentit ») : `channels_rhythm` côté React](#515-alertes-de-rythme--décolle--et--ralentit---channels_rhythm-côté-react) | 5 |
| 5.16 | [Blocs « Par chaîne » : `chHead`, `clipsData`, `momentsData`, `msgTrend`](#516-blocs--par-chaîne---chhead-clipsdata-momentsdata-msgtrend) | 5 |
| 5.17 | [Live du jour (« Par chaîne », bloc « Live du jour ») : `liveRuns`, `liveStats`, `liveView`, `liveToday`](#517-live-du-jour--par-chaîne--bloc--live-du-jour---liveruns-livestats-liveview-livetoday) | 5 |
| 5.18 | [Onglet « Par chaîne » : indicateurs de la fiche (`renderChannel`)](#518-onglet--par-chaîne---indicateurs-de-la-fiche-renderchannel) | 5 |
| 5.19 | [Recommandations de raid (`raidRecommendations`)](#519-recommandations-de-raid-raidrecommendations) | 5 |
| 5.20 | [Onglet « Par jeu » (`renderGame`)](#520-onglet--par-jeu--rendergame) | 5 |
| 5.21 | [Audiences : « En commun » et « Répartition » (`renderOverlap`, `moversOf`, `spreadOf`)](#521-audiences---en-commun--et--répartition--renderoverlap-moversof-spreadof) | 5 |
| 5.22 | [Audiences : « Qui va où » (`renderFlows`)](#522-audiences---qui-va-où--renderflows) | 5 |
| 5.23 | [Journée en cours des trajets (`flowsToday`)](#523-journée-en-cours-des-trajets-flowstoday) | 5 |
| 5.24 | [Fonction de lecture des flux par jour (`flowsByDay`, `flowsDayRows`, `flowsDayCache`)](#524-fonction-de-lecture-des-flux-par-jour-flowsbyday-flowsdayrows-flowsdaycache) | 5 |
| 5.25 | [Onglet « Rosters » : données (`renderRosters`)](#525-onglet--rosters---données-renderrosters) | 5 |
| 5.26 | [Rendu et état : `render`, `periodInfo`, `statusOf`, `explainErr`, `durJ`](#526-rendu-et-état--render-periodinfo-statusof-explainerr-durj) | 5 |
| 5.27 | [Échanges et suggestions de raids : `raidRows`, `distinctRaids`, `raidSuggestions`, `raidExchanges`](#527-échanges-et-suggestions-de-raids--raidrows-distinctraids-raidsuggestions-raidexchanges) | 5 |
| 5.28 | [Lectures SQL pour les onglets (`channelHistory`, `channelLives`, `channelSticky`, `channelsRhythm`, `periodReach`, `overlapRows`, `networkHistory`)](#528-lectures-sql-pour-les-onglets-channelhistory-channellives-channelsticky-channelsrhythm-periodreach-overlaprows-networkhistory) | 5 |
| 5.29 | [Actions sans calcul (liste pour mémoire)](#529-actions-sans-calcul-liste-pour-mémoire) | 5 |
| 6.1 | [Formats de nombres : `lib/format.ts`](#61-formats-de-nombres--libformatts) | 6 |
| 6.2 | [Alerte de rythme : `lib/rhythm.ts`](#62-alerte-de-rythme--librhythmts) | 6 |
| 6.3 | [Dates à l'heure de Paris : `lib/time.ts`](#63-dates-à-lheure-de-paris--libtimets) | 6 |
| 6.4 | [Taille des chaînes : `lib/universe.ts`](#64-taille-des-chaînes--libuniversets) | 6 |
| 6.5 | [Chevauchement sur la durée : `lib/overlap-days.ts`](#65-chevauchement-sur-la-durée--liboverlap-daysts) | 6 |
| 6.6 | [Net Reach et cannibalisation d'un roster : `reachOf`, `pairsOf`](#66-net-reach-et-cannibalisation-dun-roster--reachof-pairsof) | 6 |
| 6.7 | [Net Reach sur 7, 30 ou 90 jours : `reachFromEstimate`, `useEstimate`, `useOverlap`](#67-net-reach-sur-7-30-ou-90-jours--reachfromestimate-useestimate-useoverlap) | 6 |
| 6.8 | [Rosters : stockage](#68-rosters--stockage) | 6 |
| 6.9 | [Fidélité du chat : `components/channel/sticky.tsx`](#69-fidélité-du-chat--componentschannelstickytsx) | 6 |
| 6.10 | [Historique d'une chaîne : `components/channel/history.tsx`](#610-historique-dune-chaîne--componentschannelhistorytsx) | 6 |
| 6.11 | [Live du jour et historique des lives : `components/channel/live.tsx`](#611-live-du-jour-et-historique-des-lives--componentschannellivetsx) | 6 |
| 6.12 | [Raids : `components/channel/raids.tsx` et `raid-bilan.tsx`](#612-raids--componentschannelraidstsx-et-raid-bilantsx) | 6 |
| 6.13 | [Carte des migrations : `components/flows/flows-map.tsx`](#613-carte-des-migrations--componentsflowsflows-maptsx) | 6 |
| 6.14 | [Rapport d'un roster (PDF et CSV) : `components/rosters/roster-report.ts`](#614-rapport-dun-roster-pdf-et-csv--componentsrostersroster-reportts) | 6 |
| 6.15 | [Rapport général (PDF et CSV) : `lib/export-utils.ts`](#615-rapport-général-pdf-et-csv--libexport-utilsts) | 6 |
| 6.16 | [Rapport mensuel d'un client : `scripts/rapport-mensuel.mjs`](#616-rapport-mensuel-dun-client--scriptsrapport-mensuelmjs) | 6 |
| 6.17 | [Repères de présentation sans calcul : `lib/planet.ts`, `lib/avatar-color.ts`, `lib/scroll-cue.ts`, `lib/utils.ts`](#617-repères-de-présentation-sans-calcul--libplanetts-libavatar-colorts-libscroll-cuets-libutilsts) | 6 |
| 7.1 | [Vue d'ensemble : croissance médiane des followers (`overview/phase3-analysis.tsx`)](#71-vue-densemble--croissance-médiane-des-followers-overviewphase3-analysistsx) | 7 |
| 7.2 | [Vue d'ensemble : rythme des chaînes (`overview/rhythm.tsx`)](#72-vue-densemble--rythme-des-chaînes-overviewrhythmtsx) | 7 |
| 7.3 | [Vue d'ensemble : jour par jour (`overview/day-by-day.tsx`)](#73-vue-densemble--jour-par-jour-overviewday-by-daytsx) | 7 |
| 7.4 | [Vue d'ensemble : activité de la période (`overview/activity.tsx`)](#74-vue-densemble--activité-de-la-période-overviewactivitytsx) | 7 |
| 7.5 | [Vue d'ensemble : En ce moment (`overview/live-now.tsx`)](#75-vue-densemble--en-ce-moment-overviewlive-nowtsx) | 7 |
| 7.6 | [Vue d'ensemble : bandeau des raids (`overview/raid-ticker.tsx`)](#76-vue-densemble--bandeau-des-raids-overviewraid-tickertsx) | 7 |
| 7.7 | [Vue d'ensemble : carte d'une chaîne (`overview/channel-card.tsx`)](#77-vue-densemble--carte-dune-chaîne-overviewchannel-cardtsx) | 7 |
| 7.8 | [Vue d'ensemble : tableaux de participation, followers et modération (`overview/overview.tsx`)](#78-vue-densemble--tableaux-de-participation-followers-et-modération-overviewoverviewtsx) | 7 |
| 7.9 | [Vue d'ensemble : recoupements (`overview/recoup.tsx`)](#79-vue-densemble--recoupements-overviewrecouptsx) | 7 |
| 7.10 | [Audiences : « En commun » (`audiences/commun.tsx`)](#710-audiences---en-commun--audiencescommuntsx) | 7 |
| 7.11 | [Audiences : répartition des viewers (`audiences/audiences.tsx`)](#711-audiences--répartition-des-viewers-audiencesaudiencestsx) | 7 |
| 7.12 | [Audiences : « Qui va où » (`audiences/trajets.tsx`)](#712-audiences---qui-va-où--audiencestrajetstsx) | 7 |
| 7.13 | [Audiences : parties communes (`audiences/parts.tsx`)](#713-audiences--parties-communes-audiencespartstsx) | 7 |
| 7.14 | [Par chaîne : univers et voisines en taille (`channel/universe.tsx`)](#714-par-chaîne--univers-et-voisines-en-taille-channeluniversetsx) | 7 |
| 7.15 | [Par chaîne : fidélité comparée (`channel/sticky.tsx`)](#715-par-chaîne--fidélité-comparée-channelstickytsx) | 7 |
| 7.16 | [Par chaîne : historique (`channel/history.tsx`)](#716-par-chaîne--historique-channelhistorytsx) | 7 |
| 7.17 | [Par chaîne : autres blocs (`channel/more.tsx`, `channel/raids.tsx`, `channel/live.tsx`, `channel/channel.tsx`)](#717-par-chaîne--autres-blocs-channelmoretsx-channelraidstsx-channellivetsx-channelchanneltsx) | 7 |
| 7.18 | [Comparaison de chaînes (`compare/compare.tsx`)](#718-comparaison-de-chaînes-comparecomparetsx) | 7 |
| 7.19 | [Par jeu, côté React (`game/game.tsx`)](#719-par-jeu-côté-react-gamegametsx) | 7 |
| 7.20 | [Suggestions de raids dans les Réglages (`settings/raid-suggestions.tsx`)](#720-suggestions-de-raids-dans-les-réglages-settingsraid-suggestionstsx) | 7 |
| 7.22 | [Blocs partagés : graphiques, courbes et « vs normal »](#722-blocs-partagés--graphiques-courbes-et--vs-normal) | 7 |
| 7.21 | [Par chaîne et Chat : tableaux de bord de la page (`chat/chat.tsx`, `clip/clip.tsx`)](#721-par-chaîne-et-chat--tableaux-de-bord-de-la-page-chatchattsx-clipcliptsx) | 7 |
| 8.1 | [Rapport mensuel d'un client (`scripts/rapport-mensuel.mjs`)](#81-rapport-mensuel-dun-client-scriptsrapport-mensuelmjs) | 8 |
| 8.2 | [Estimation de la limite de chaînes (`calculate_limit.mjs`)](#82-estimation-de-la-limite-de-chaînes-calculate_limitmjs) | 8 |
| 8.3 | [Test de montée en charge (`test_charge.mjs`)](#83-test-de-montée-en-charge-test_chargemjs) | 8 |
| 8.4 | [Diagnostic de phase 1 (`diagnostic_phase1.mjs`, et sa variante `diagnostic_phase1.js`)](#84-diagnostic-de-phase-1-diagnostic_phase1mjs-et-sa-variante-diagnostic_phase1js) | 8 |
| 8.5 | [Droit à l'effacement (`oublier.mjs`)](#85-droit-à-leffacement-oubliermjs) | 8 |
| 8.6 | [Audit du dépôt (`scripts/audit-projet.mjs`)](#86-audit-du-dépôt-scriptsaudit-projetmjs) | 8 |
| 8.7 | [Création d'un dossier client (`scripts/nouveau-client.mjs`)](#87-création-dun-dossier-client-scriptsnouveau-clientmjs) | 8 |
| 8.8 | [Autres outils sans calcul d'analyse](#88-autres-outils-sans-calcul-danalyse) | 8 |
| 9.1 | [Chiffres affichés ou exportés qui ne disent pas ce qu'ils disent](#91-chiffres-affichés-ou-exportés-qui-ne-disent-pas-ce-quils-disent) | 9 |
| 9.2 | [Écarts entre le code et la documentation](#92-écarts-entre-le-code-et-la-documentation) | 9 |
| 9.3 | [Limites de données connues et écrites](#93-limites-de-données-connues-et-écrites) | 9 |
| 9.4 | [Vérifications de concordance réussies](#94-vérifications-de-concordance-réussies) | 9 |
| 9.5 | [Mesures à faire pour lever un doute](#95-mesures-à-faire-pour-lever-un-doute) | 9 |

---

