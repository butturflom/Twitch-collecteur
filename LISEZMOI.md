# Overlap — guide utilisateur

Petit programme qui tourne en fond sur ton PC Windows. Il écoute les chats Twitch 24h/24, relève les viewers et les jeux, et envoie des compteurs dans une base Supabase. Le tableau de bord `twitch-overlap.html` lit ensuite cette base, depuis n'importe quel navigateur.

Ce qui part dans Supabase : des compteurs (qui a écrit où et combien, emotes, mots, ambiance, viewers, jeux, raids, subs, sanctions). Les pseudos sont remplacés par une empreinte avant l'envoi, et le texte des messages n'est jamais conservé.

Les notes de chaque version sont dans [CHANGELOG.md](CHANGELOG.md).

## 1. Installer

### 1.1 La base Supabase (une seule fois)

1. Sur supabase.com, crée un **nouveau projet** gratuit (région Paris, eu-west-3). Garde-le séparé de tes autres projets.
2. Dans le projet : **SQL Editor** → **New query** → colle tout le contenu de `schema.sql` → **Run**. Fais ensuite de même avec `scripts/cron_rollup.sql` : sans ces calculs de nuit, l'historique se perd (§5).
3. **Project Settings** → **API Keys** : note la **clé publique** (`sb_publishable_…`) et la **clé secrète** (`sb_secret_…`). Dans **Data API**, note l'URL du projet (`https://….supabase.co`).

### 1.2 L'API Twitch (conseillé)

Sur dev.twitch.tv/console/apps → **Enregistrer votre application** (URL de redirection `http://localhost`, catégorie Analytics) → note le **Client ID**, puis **Nouveau secret**. Sans ça, le collecteur n'a que le chat : pas de viewers, de jeux, de clips, de followers ni de liens VOD.

### 1.3 Le collecteur sur ton PC

1. Installe **Node.js LTS** (version 22 ou plus) depuis nodejs.org.
2. Mets ce dossier où tu veux, par exemple `Documents\twitch-collecteur`.
3. Double-clique sur **`lancer.bat`** : il crée `config.json` et l'ouvre dans le Bloc-notes. Remplis `supabaseUrl`, `supabaseSecretKey` (la clé **secrète** : elle ne quitte jamais ton PC), `twitchClientId`, `twitchClientSecret`, et `chainesParDefaut` (la liste de départ ; ensuite tu la gères depuis le tableau de bord).
4. Relance **`lancer.bat`**. Tu dois voir « Connecté au chat Twitch ». Laisse tourner une minute, puis ferme la fenêtre.
5. Double-clique sur **`installer-demarrage.bat`** : le collecteur tourne en arrière-plan, sans fenêtre, et se relance à chaque démarrage de Windows. Une tâche planifiée (« TwitchOverlapCollecteur ») le relance aussi toutes les 5 minutes s'il s'est arrêté ; s'il tourne déjà, elle ne fait rien.

Pour créer l'icône « Overlap » sur le Bureau et dans le menu Démarrer, lance **`creer-raccourci.bat`**. Elle ouvre le tableau de bord et relance le collecteur s'il est arrêté. Si tu déplaces le dossier, relance ce fichier. Il retire aussi l'ancienne icône « Twitch Overlap » une fois la nouvelle créée.

### 1.4 Arrêter

- **`desinstaller-demarrage.bat`** retire le démarrage automatique et la tâche de relance, puis demande au collecteur de s'arrêter. Il a jusqu'à 20 s pour envoyer ses dernières données.
- Si tu l'arrêtes seulement avec le Gestionnaire des tâches, il revient tout seul en 5 minutes au plus.
- La relance ne marche que session Windows ouverte. Si le PC redémarre et reste sur l'écran de connexion, le collecteur attend que tu ouvres ta session.

## 2. Le tableau de bord

Le menu range les neuf pages par groupe :

| Groupe | Pages |
|---|---|
| (en tête) | **Vue d'ensemble** : la journée, le trafic, les classements |
| Observatoire | **Carte** : les chaînes et leurs liens, en direct (page d'ouverture) |
| Audiences | **Audiences** (migrations, viewers en commun, raids), **Rosters** (groupes de chaînes et comparateur), **Par jeu** |
| Détail | **Par chaîne**, **Chat**, **Clip** |
| Configuration | **Réglages** |

En haut de chaque page, sauf la Carte et les Réglages, tu choisis la période : Aujourd'hui (heure par heure), 7 jours (jour par jour), 30 jours (semaine par semaine), 90 jours et Tout (mois par mois). La carte des migrations d'Audiences montre la seule carte du jour sur Aujourd'hui, une carte par jour sur 7 jours, quatre semaines sur 30 jours, et un condensé des plus gros trajets sur 90 jours et Tout. Une semaine ou un mois montre la moyenne par journée terminée. « Le même jour » veut dire qu'une personne compte dans deux chats si elle a écrit dans les deux le même jour. Une pastille « Depuis le… » dit quand un bloc a commencé à compter plus tard que la période choisie. Quand le collecteur n'a pas écouté toute une journée, « Jour par jour » (Vue d'ensemble) et l'historique de Par chaîne le disent : ses chiffres sont plus bas que la réalité.

Pour connecter la page à ta base, ouvre `twitch-overlap.html` → **Réglages** → **Source et API** → **Source des données** → colle l'URL du projet, la clé **publique** et le **code du tableau de bord** → **Se connecter**.

- **Code du tableau** : créé par le collecteur à son premier démarrage, à la ligne `codeTableau` de `config.json`. La clé publique n'est pas un secret ; c'est ce code qui empêche quelqu'un d'autre de modifier ta liste de chaînes. Il fait 16 caractères. Un code plus court (anciennes installations) n'est jamais changé tout seul : le collecteur l'écrit dans `collecteur.log` et envoie chaque jour une notification Windows pour te demander de le remplacer. Pour en changer, efface la ligne `codeTableau`, relance le collecteur, puis colle le nouveau code dans la page.
- **Ajouter un streamer** : bouton **Ajouter un streamer** (barre latérale), ou **Réglages** → **Chaînes**. Tape un pseudo ou colle un lien `twitch.tv/…`, puis **Ajouter**. Avec l'API Twitch renseignée dans les Réglages (Client ID + secret → **Générer un jeton**, valable environ 60 jours), la recherche trouve aussi par nom et indique qui est en direct, avec combien de viewers. **Ajouter plusieurs** prend une liste collée ; la liste des chaînes suivies, en dessous, se filtre et permet d'en retirer. Le bloc **Suggestions d'après les raids** propose des chaînes non suivies d'après les raids reçus.
- **Thème** : **Clair**, **Sombre** ou **Système** (celui de ton ordinateur), en bas du menu. Le tableau de bord s'ouvre en sombre tant que tu n'as rien choisi ; ton choix est gardé dans ce navigateur. La Carte garde son ciel de nuit. Les images de « Partager cette vue » sont en sombre, avec un choix Sombre ou Clair dans la fenêtre de partage ; les rapports PDF sont sur papier blanc.
- **Retirer** : clique sur **×**, puis sur **retirer ?**. Le collecteur suit 100 chaînes au maximum. Les changements sont pris en compte dans la minute.
- **Mode « Ce navigateur »** : sans collecteur, les données sont relevées par la page elle-même, tant qu'elle reste ouverte. Les pseudos y sont aussi remplacés par une empreinte.

## 3. Ce que le collecteur mesure

- **Chat** : emotes 7TV, BTTV et FFZ (listes rechargées toutes les heures) ; type de chaque message (réaction, vague, vers le streamer, entre viewers, commentaire, court, commande) ; participation (part des viewers qui écrivent, messages pour 1 000 viewers). Seuls des compteurs sont envoyés.
- **Audience** : viewers, jeux, langue déclarée par le streamer, followers (relevés chaque heure), raids reçus, changements de jeu.
- **Clips** : les meilleurs clips de chaque chaîne, placés sur la minute exacte du live. Seuls le titre et le nombre de vues sont gardés, jamais le pseudo de celui qui l'a créé.
- **Publicité et métadonnées** : pub déclarée, labels de contenu, tags, réglages du chat (mode lent, abonnés seulement, emotes seulement, messages uniques, followers seulement).
- **Modération** : bans, timeouts, chats vidés et messages supprimés, comptés par chaîne et par minute. Ni le pseudo sanctionné ni le modérateur ne sont gardés.
- **Changements de stream** : quand un même viewer écrit chez une chaîne puis chez une autre moins de 3 h après, c'est compté message par message.
- **Périodes sans écoute** : les moments où le collecteur n'écoutait pas une chaîne (PC éteint, chat coupé, chaîne pas encore ajoutée) sont grisés sur les courbes.

Les états « du moment » (paramètres du chat, pub déclarée, langue) ont un historique qui commence à la mise à jour qui les a introduits : il n'existe pas pour avant.

## 4. Mettre à jour

Dans PowerShell, une ligne après l'autre (adapte le chemin du dossier) :

```powershell
cd C:\Users\User\Documents\twitch-collecteur
git pull
```

Ensuite, selon ce qui a changé :

- **Tableau de bord** : `git pull` n'apporte pas la page elle-même, elle se construit sur ton PC. Lance `npm --prefix app install` (la première fois, et quand la note de version parle de nouvelles dépendances), puis `npm --prefix app run build`, et recharge la page.
- **Collecteur** : il continue avec l'ancienne version tant qu'il n'est pas relancé. Lance `New-Item arreter.flag`, attends une vingtaine de secondes qu'il s'arrête, puis `wscript relancer.vbs`.
- **Base** : seulement si la note de version le demande, rejoue **tout** `schema.sql` dans le SQL Editor. Le script est idempotent : il ajoute ce qui manque et ne supprime rien.

Chaque entrée de [CHANGELOG.md](CHANGELOG.md) dit ce qui change et si `schema.sql` doit être rejoué.

Pour que le tableau de bord se reconstruise tout seul après chaque `git pull`, lance une fois : `Copy-Item "scripts\hooks\post-merge" ".git\hooks\post-merge" -Force`.

## 5. Stockage et conservation

Supabase gratuit s'arrête à **500 Mo**. Le collecteur avertit dans son journal et sur le tableau de bord dès **400 Mo**. La taille actuelle s'affiche dans **Réglages** → **Source et API** → **Source des données**.

Les durées se règlent dans `config.json` :

| Clé | Défaut du code | Rôle |
|---|---|---|
| `joursDetailMinute` | 7 | Détail minute par minute (courbes fines) |
| `joursPresence` | 1 | Présences et passages des viewers, en plus du jour en cours : la donnée la plus lourde (environ 0,3 Ko par viewer, par chaîne et par jour). 1 est le minimum |
| `joursEvenements` | 3 | Bans, timeouts, chats vidés, messages supprimés |
| `joursReleves` | 3 | Relevés de viewers |
| `alertes` | `true` | Notifications Windows en cas d'envois bloqués ; `false` les coupe |

Depuis le collecteur 1.6.15, les défauts sont **7, 1, 3 et 3 jours** (avant : 14, 21, 60 et 30), et `config.exemple.json` écrit les mêmes. Une valeur écrite dans `config.json` fait toujours foi. **Attention en mettant à jour** : une clé absente de ton `config.json` prend le nouveau défaut, et le détail plus ancien est effacé dès le ménage suivant, sans retour possible. Pour garder plus longtemps, écris la clé avant de redémarrer le collecteur. Un `config.json` créé avec l'ancien exemple écrit 14 et 21 : il garde ces deux durées, plus lourdes.

Les résumés quotidiens, jamais purgés, nourrissent l'historique et les périodes longues. Ils sont calculés chaque nuit par la base : lance une fois `scripts/cron_rollup.sql` dans le SQL Editor, après `schema.sql`. Avec 1 jour de présences, une journée qui n'est pas résumée le lendemain est perdue. Depuis le 26/12/2026, ils couvrent presque tout le tableau de bord ; seuls la Carte et les parcours nomades se lisent encore dans le détail et ne remontent pas plus loin que les durées ci-dessus.

### Quand la base est presque pleine

**Vérifie d'abord que le ménage passe.** Le collecteur le lance toutes les heures, mais Supabase coupe toute demande de plus de 8 secondes : du 17 au 20/12/2026, il a échoué à chaque fois (`Ménage impossible` dans `collecteur.log`) et la base est montée à 426 Mo, dont trois quarts de lignes déjà périmées. Depuis le 20/12, la base refait aussi le ménage chaque nuit à 04:20 UTC (job `daily-cleanup` de `scripts/cron_rollup.sql`, durées 7, 1, 3, 3 écrites en dur : à changer si tu modifies les durées de `config.json`). Après un gros ménage, la taille annoncée ne baisse qu'avec un `vacuum full` de la table, qui la bloque quelques secondes.

Les durées par défaut sont déjà courtes, et `joursPresence` est à son minimum. Les leviers restants :

- **Suivre moins de chaînes** (**Réglages** → **Chaînes** → **Chaînes suivies**).
- **Reconstruire les index gonflés**. Le ménage ne reconstruit tout seul que les index des colonnes `rev`. Pour les autres (surtout ceux de `presence`, la plus grosse table), suis `scripts/reindex-index-gonfles.sql` dans le **SQL Editor**, une instruction à la fois : jamais le fichier entier. La reconstruction prend de la place le temps de l'opération, et les index peuvent regonfler ensuite.
- **Passer à une offre payante** de Supabase.

Une ligne supprimée ne fait pas baisser la taille annoncée tout de suite : la place est réutilisée pour les nouvelles données.

Le bilan des viewers des raids reçus (`raid_bilan`) est calculé chaque nuit avant le ménage et n'est jamais purgé (environ 0,5 Mo par mois, estimé).

Les champs `sel` et `codeTableau` sont créés automatiquement. **Ne modifie jamais `sel`** : toutes les empreintes changeraient et les viewers ne seraient plus reconnus d'un jour à l'autre. Garde une copie de `config.json` en lieu sûr : le sel n'existe nulle part ailleurs.

### Sauvegarde des résumés

L'offre gratuite de Supabase ne fait pas de sauvegarde. Depuis le collecteur 1.6.20, une copie des résumés part chaque semaine dans le dossier `sauvegardes/` ; les 8 dernières sont gardées. Elle contient les résumés quotidiens et mensuels, les lives, les raids et la liste des chaînes, sans aucune empreinte de viewer.

- **Tout de suite** : `node sauvegarder.mjs`.
- **Hors du PC** : ajoute `"dossierSauvegarde": "C:\\Users\\…\\OneDrive\\Overlap"` dans `config.json`. Sinon, la copie disparaît avec le PC.
- **Remettre ce qui manque** : `node sauvegarder.mjs --restaurer sauvegardes/overlap-AAAA-MM-JJ.json.gz` montre le contenu ; ajoute `--oui` pour écrire. Les lignes déjà en base ne changent pas.

`config.json` n'est pas dans la copie : garde-le à part (il contient le `sel` et tes clés).

### Alerte si la collecte s'arrête

La base peut prévenir un salon Discord quand elle ne reçoit plus rien depuis 30 minutes, même PC éteint, puis quand la collecte reprend. Crée un webhook dans les réglages du salon, puis lance dans le SQL Editor `select set_alert_url('adresse du webhook');`. Pour essayer : `select send_collector_alert('Essai');`. Pour couper : `select set_alert_url('');`. L'adresse est un secret : ne la publie pas.

Sur une base neuve, `schema.sql` puis `scripts/cron_rollup.sql` sont nécessaires.

## 6. Bon à savoir

- **PC éteint ou en veille** : rien n'est collecté pendant ce temps. Règle la mise en veille sur « Jamais » (Paramètres → Système → Alimentation) : c'est la cause la plus probable des nuits sans données de décembre 2026.
- **Coupure internet** : le collecteur garde les données et les envoie au retour du réseau. Ce qui n'est pas encore parti est recopié dans `en-attente.json` toutes les 30 s. Ce fichier est donc presque toujours présent : ne le supprime pas.
- **Panne très longue** : les données en attente sont plafonnées à 100 Mo, soit environ 8 à 9 heures aux heures chargées avec 100 chaînes (estimation), davantage avec moins d'activité. Au-delà, des données sont **perdues** : d'abord les clips (redemandés à Twitch) et les mots rares, puis les plus anciens événements, relevés, minutes, passages et présences. Le journal le dit (« PERDUES ») et une notification s'affiche. Pendant une telle panne, le collecteur peut occuper près de 1 Go de mémoire.
- **Arrêt brutal** (Gestionnaire des tâches, coupure de courant) : seules les dernières secondes peuvent se perdre.
- **Une seule instance** : même si Windows lance le collecteur deux fois, la seconde se ferme. Après une veille, si une nouvelle instance a pris la suite, l'ancienne s'arrête d'elle-même (« a repris le verrou » dans le journal) : rien à faire.
- **Envois bloqués** : après 3 envois refusés de suite, une notification Windows s'affiche, puis un rappel toutes les 30 minutes. Si le collecteur lui-même est arrêté, c'est le tableau de bord qui l'indique, et l'alerte Discord si tu l'as activée (§5).
- **Données mises de côté** : si la base refuse une donnée pour de bon, ce morceau va dans le dossier `lots-refuses/` et le reste continue de partir ; une notification s'affiche. Il n'y a pas de renvoi automatique : ces chiffres manquent au tableau de bord. **Les fichiers sont supprimés au bout de 3 jours** (tant que le collecteur tourne), avec une ligne au journal : pour faire corriger la cause, note la ligne « Morceau refusé » de `collecteur.log` et agis dans ce délai. Tu peux aussi supprimer le dossier toi-même. Ils contiennent des empreintes de viewers et des compteurs de mots (jamais le texte des messages) : ne les partage pas publiquement ; `oublier.mjs` ne les nettoie pas. Au-delà de 200 fichiers ou 50 Mo, les plus anciens partent plus tôt.
- **« la base refuse tous les morceaux »** : plus rien n'est écarté, tout attend sur le PC. Rejoue `schema.sql` (§4) : l'envoi reprend tout seul. Si le message reste, garde `collecteur.log` pour faire corriger la cause ; un redémarrage ferait écarter jusqu'à 5 morceaux de plus.
- **Le collecteur refuse de démarrer, « "sel" manque dans config.json »** : le `config.json` a été recréé ou modifié. Retrouve l'ancien (ancien dossier, sauvegarde, corbeille) et recopie sa ligne `"sel": "…"`, ainsi que `codeTableau`. Seulement si le sel est vraiment perdu : ajoute `"nouveauSel": true` dans `config.json` et relance. Les viewers déjà vus compteront alors comme de nouveaux, et les recoupements à cheval sur ce jour seront faux.
- **« Premier démarrage : impossible de vérifier que la base est vide »** : sur une installation neuve, le collecteur ne crée le sel qu'après avoir joint la base. Vérifie la connexion, l'URL et la clé secrète, puis relance.
- **Positions des chaînes sur la carte** : celles que tu déplaces à la souris sont gardées dans le navigateur où tu les as déplacées, pas dans Supabase.
- **Projet gratuit en pause** : Supabase met en pause un projet gratuit inactif pendant 7 jours. Tant que le collecteur tourne, ça n'arrive pas.
- **Journal** : `collecteur.log`, dans ce dossier.

## 7. Réglages de `config.json`

| Clé | Rôle |
|---|---|
| `supabaseUrl` | URL du projet Supabase |
| `supabaseSecretKey` | Clé secrète : reste sur ce PC |
| `twitchClientId`, `twitchClientSecret` | API Twitch (viewers, jeux, clips, followers, VOD) |
| `chainesParDefaut` | Liste de départ, uniquement pour le premier démarrage |
| `codeTableau` | Créé automatiquement (16 caractères) ; à coller dans le tableau de bord. Un code plus court est gardé, avec un avertissement |
| `sel` | Créé automatiquement ; ne jamais le modifier |
| `nouveauSel` | `true` seulement si le sel est perdu et que tu acceptes d'en créer un autre (§6) ; la ligne s'efface ensuite |
| `attenteMaxMo` | Plafond des données en attente pendant une panne, en Mo (100 par défaut, 200 au plus) |
| `joursDetailMinute`, `joursPresence`, `joursEvenements`, `joursReleves` | Durées de conservation (§5) |
| `alertes` | Notifications Windows (§6) |
| `dossierSauvegarde` | Dossier des sauvegardes hebdomadaires (§5) ; `sauvegardes/` par défaut |

## 8. Agences

Pour servir une agence à la main : une base Supabase par client, son collecteur, et un rapport livré chaque mois.

- `node scripts/nouveau-client.mjs "Agence" chaine1 chaine2 …` prépare `clients/<agence>/` (config avec sel et code propres au client, roster, copie du collecteur, schéma, `INSTALLATION.md`). Il ne crée rien chez Supabase ni chez Twitch. Le dossier `clients/` n'est pas versionné : il contient des clés.
- `node scripts/rapport-mensuel.mjs clients/<agence> [jours]` écrit `rapport.pdf`, `rapport.html` et `rapport.csv` dans `clients/<agence>/rapports/<AAAA-MM-JJ>/`. Le PDF vient de Chrome ou d'Edge en mode sans fenêtre ; `--sans-pdf` saute cette étape.
- Avant de montrer un rapport, laisse tourner le collecteur au moins 7 jours. Le rapport signale lui-même une couverture trop courte.

Démarche et limites : [VALIDATION-AGENCES.md](VALIDATION-AGENCES.md), [COUTS-CLIENTS.md](COUTS-CLIENTS.md), [CONFORMITE.md](CONFORMITE.md).

## 9. Développer avec Claude Code

Pour le travail sur le code : [CLAUDE.md](CLAUDE.md) (règles et architecture), [SUIVI.md](SUIVI.md) (état des chantiers), [app/LISEZMOI.md](app/LISEZMOI.md) (tableau de bord), [DOCKER.md](DOCKER.md) (conteneurs). Pour lancer Claude Code en orchestrateur depuis ce dossier, double-clique sur **`lancer-orchestrateur.bat`**.
