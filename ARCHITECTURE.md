# ARCHITECTURE.md — repères techniques détaillés

Complément de `CLAUDE.md`, au même niveau de la hiérarchie des sources (règles et invariants, niveau 3). `CLAUDE.md` garde les invariants et les renvois ; ce fichier garde le détail, à lire à la demande, par section (`grep -n` puis lecture par plage), quand on touche au collecteur, à la base, au tableau de bord ou à la documentation. Texte déplacé tel quel depuis `CLAUDE.md` le 20/12/2026 (ménage du contexte de démarrage), sans changement de fond.

## Plan directeur Overlap — audits et évolution

Le plan global d'audit et de préparation des chantiers est `PLAN-AUDIT-OVERLAP.md`. Le suivre comme fil conducteur, en lecture seule, sans modifier code, données, SQL, configuration ni déployer sans autorisation explicite. Les dossiers 0.2 à 0.8, A0, B0 et C0 à C3.3 y sont tracés avec leur état réel : le tableau du plan fait foi, pas ce paragraphe. Ce plan ne remplace ni `SUIVI.md` ni le plan de refonte visuelle.

**Direction du projet** : depuis le 17/12/2026 (D17-1 à D17-14, `SUIVI.md` §4), « Playful Intelligence » est la direction artistique officielle. Son référentiel, l'**OADS v1.0**, est dans `design/oads/` depuis le 18/12 : **recevable sous réserves** (porte G1 franchie, validation documentaire seulement, D17-14). C'est le référentiel artistique et fonctionnel spécialisé ; il ne remplace ni `SUIVI.md` (décisions), ni `PRODUCT.md`, ni `CALCULS.md` et `ETUDE-STATISTIQUE.md` (calculs), ni `CONFORMITE.md`. Statuts (V, O, P, T), criticités (R0 à R3), maturité et autorisation : `DESIGN.md` §I.2. `DESIGN.md` est le point d'entrée artistique (Partie I : où lire, réserves R1 thème, R2 états, R3 écran) ; sa Partie II, « Deep Space » v2.0, ne décrit plus que la page d'accueil : les neuf pages, les images de partage et les rapports suivent la version C (2.7.0 à 2.18.0) ; Y2K DREAMSCAPE est historique. Lire l'OADS par paliers (`design/oads/LISEZMOI-INTEGRATION.md`), jamais en entier ; les archives visuelles privées (références, captures T1) restent hors dépôt. Les décisions non visuelles du 09/12 (D9-13 à D9-20) restent applicables ; `PLAN-REFONTE-V2.md`, `ART_DIRECTION.md` et `UI_DESIGN_SYSTEM.md` sont historiques. Préparation et lots : `DOSSIER-OPT-TRANSITION-PLAYFUL.md`, `IDEES.md` (« Plan en cours »). Lots visuels (OPT-T4 et suivants) : chacun sur autorisation explicite, réversibles, un à la fois, validation de l'utilisateur entre chaque, conformité à l'OADS contrôlée par l'orchestrateur existant ; le thème (R1) se tranche avant OPT-T4 et OPT-T5. Préserver toutes les fonctionnalités, la collecte, Supabase, les API, les calculs et les modèles de données. Référence de non-régression avant refonte : `node scripts/reference-t1.mjs` (captures et mesures en démo fictive, hors dépôt).
## Architecture

**Flux de données :** collecteur (PC ou Docker) → RPC Supabase → tableau de bord HTML (une seule page, lit Supabase avec la clé publique).

### Collecteur — `collecteur.mjs`
- Il lit le chat IRC Twitch en anonyme et interroge l'API Helix toutes les 2 min (`POLL_MS`). Helix demande `twitchClientId` et `twitchClientSecret` dans `config.json`.
- Il bufferise (`emptyBuf` / `mergeBuf` / `bufToPayload`) et envoie toutes les 30 s (`FLUSH_MS`) vers la RPC `ingest(p jsonb)`. Les raids passent par `ingest_raid`.
- Chaque lot a un id. L'idempotence est assurée côté SQL via `ingested_batches`. Les lots non envoyés sont persistés dans `en-attente.json` et renvoyés plus tard. Depuis la 1.6.16 : un morceau refusé définitivement par la base (`refused()`, codes SQL 21, 22, 23, 54000 ; jamais 401, 403, 404, 408, 429, 5xx ni les codes 42) va dans `lots-refuses/` (supprimé au bout de 3 jours : empreintes de viewers) ; les morceaux faits sont notés dans le lot (`done`) ; ne jamais modifier le contenu d'un lot déjà scellé (les identifiants `lot#n` en dépendent) ; les données en attente sont plafonnées (100 Mo, `attenteMaxMo`).
- Il n'accepte qu'une seule instance, via le verrou `collecteur.pid` (pid:heartbeat), revérifié avant chaque écriture et envoi (`checkLock()`) : l'instance qui l'a perdu s'arrête sans rien écrire. L'arrêt propre se demande en créant `arreter.flag`.
- La liste des chaînes vient de la table `channels`, resynchronisée toutes les 60 s (max 100). Elle est modifiée depuis le tableau de bord, pas dans config.json.
- La rétention est réglée dans config (`joursDetailMinute`, `joursPresence`, `joursEvenements`, `joursReleves`) et appliquée par la fonction SQL `cleanup`. Défauts du code depuis la 1.6.15 : 7, 1, 3 et 3 jours, dans cet ordre (avant : 14, 21, 60 et 30), les mêmes dans `config.exemple.json` et `cleanup()` ; 7, 1, 3, 3 est confirmé le 09/12 (décision D1, `SUIVI.md` §4 et §8). `config.json`, non relu ici, fait foi pour l'installation en place. La recommandation 2, 1, 2, 2 de la 1.6.11 est abandonnée. Une alerte se déclenche au-delà de 400 Mo (palier gratuit Supabase : 500 Mo).
- Le fuseau horaire est Europe/Paris partout (seule exception connue : `cleanup()` compte ses jours dans le fuseau de la base, UTC). `collecteur.log` tourne à 5 Mo.
- Depuis la 1.6.20, il lance chaque semaine `sauvegarder.mjs --si-ancienne` : copie compressée des résumés quotidiens et mensuels, des lives, des raids et de la liste des chaînes (aucune empreinte ; mots additionnés par mois seulement) dans `sauvegardes/` ou `dossierSauvegarde`, 8 gardées ; `--restaurer <fichier> --oui` remet les seules lignes manquantes.
- `collecteur/` contient une **autre copie** du collecteur, utilisée par l'image Docker (`collecteur/Dockerfile`, avec metrics, retry-handler et task-queue). Une modification du collecteur doit être reportée dans les deux copies, ou alors il faut préciser laquelle est visée.

**Invariants de confidentialité :** les pseudos sont hachés en SHA-256 de `sel + ':' + user` (`hashUser`). Le `sel` n'est jamais recréé sur une installation déjà utilisée (1.6.16, `whyNoNewSalt()`). Le texte des messages n'est jamais stocké. La clé secrète Supabase reste sur le PC, dans le collecteur.

### Base — `schema.sql`
- Le script est idempotent. Après chaque mise à jour, on le relance en entier dans le SQL Editor de Supabase, sans rien supprimer. Toute modification doit donc rester rejouable (`create … if not exists`, `create or replace`).
- Il contient les tables brutes (presence, minutes, snaps, events, words, switches…), les rollups quotidiens (`daily_*_rollup`, `daily_overlap_matrix`), les rosters, `raid_events`, `collector_status` et `collector_alert`.
- Alerte d'arrêt (26/12) : le job pg_cron `collector-alert` (`scripts/cron_rollup.sql`, toutes les 10 min) prévient un salon Discord par `pg_net` quand la base ne reçoit plus rien depuis 30 min, puis à la reprise. L'adresse du webhook est un secret saisi par `set_alert_url()` : jamais dans le dépôt, jamais lue ni affichée.
- Couverture d'écoute : `daily_coverage`, une ligne par chaîne et par jour, lue par le tableau de bord depuis la 2.17.0 (`CALCULS.md`).
- Résumés par période (26/12) : `build_period_rollups()`, jobs `daily-periodes`, `daily-periodes-2` et `daily-retours` (`scripts/cron_rollup.sql`), remplit chaque nuit ce que le détail ne garde pas : heures, jeux, changements de jeu, moments forts, ambiance, publicité, répartition des viewers, retours d'un jour sur l'autre, clips, mots par mois. Tout vient de la veille : une journée jamais résumée ne se rattrape plus une fois son détail purgé. Test : `scripts/test-resumes-periodes.mjs`.
- Niveaux de suivi (26/12, D26-11) : `channels.niveau` (`coeur`, 100 au plus, ou `peripherie`) et `channels.actif` (pause). `add_channels` ajoute au cœur ; `add_periphery_channels` et `set_channels_level` demandent aussi le code du tableau. Plafond de la périphérie : clé `peripherie_max` de `private_settings`, 0 tant qu'elle n'est pas posée. Ni le collecteur ni le tableau de bord ne lisent encore ces colonnes : n'ajouter aucune chaîne de périphérie avant. Test : `scripts/test-niveaux.mjs`.
- Les migrations ponctuelles déjà passées sont rangées dans `archives/migrations/` (historique, à ne pas rejouer : `schema.sql` les contient). Seul `scripts/cron_rollup.sql` reste actif.
- Sécurité : la clé publique du tableau de bord n'est pas secrète, mais depuis le 25/11 la lecture des tables passe par `board_ok()` (en-tête `x-board-code` = `codeTableau`) : ne jamais remettre `using (true)` dans `schema.sql`, il rouvrirait la lecture à tous. Voir `CONFORMITE.md`. Les modifications de la liste de chaînes passent par `add_channels(code, list)` et `remove_channels(code, list)`, protégées par `codeTableau` (`set_board_code` / `check_board_code`).
- Problème connu, résolu le 24/11 (plus de 57014 depuis 01 h UTC, 21000 arrêtées avec le collecteur 1.6.13) : `ON CONFLICT` touchant deux fois la même ligne dans un lot trop gros. Garder les requêtes et les lots d'insertion petits et indexés.

### Tableau de bord — `app/`
- `twitch-overlap.html` (racine) est **généré** par `npm run build` dans `app/` : ne jamais l'éditer à la main.
- Le pont legacy, le moteur de la Carte, les pièges et le mode démo sont décrits dans `app/CLAUDE.md` (chargé quand on travaille dans `app/`).

### Lancement Windows
- `installer-demarrage.bat` ajoute le démarrage automatique et la tâche planifiée « TwitchOverlapCollecteur » toutes les 5 min, qui relance le collecteur s'il est tombé. `desinstaller-demarrage.bat` les retire.

## Documentation

Un fichier, un rôle. Quand un fait change, mets à jour le fichier qui le porte, et un seul.

- `LISEZMOI.md` : guide utilisateur (installer, tableau de bord, mise à jour, conservation).
- `CHANGELOG.md` : notes de version, de la plus ancienne à la plus récente. Une entrée par version du collecteur (`VERSION` dans `collecteur.mjs`) ou du tableau de bord (`version` dans `app/package.json`). Toute entrée porte son numéro ; une entrée datée sans numéro n'est pas acceptée. Une modification du tableau de bord donne lieu à un nouveau numéro dans `app/package.json` et à une entrée numérotée. Dire si `schema.sql` doit être rejoué.
- `SUIVI.md` : état des chantiers, PR, décisions. À mettre à jour à chaque PR fusionnée ou décision prise.
- `CLAUDE.md` et `.claude/CLAUDE.md` : repères pour Claude Code, chargés à chaque session ; `ARCHITECTURE.md` : leur détail, lu à la demande.
- `app/CLAUDE.md` et `app/LISEZMOI.md` : tableau de bord (code, ponts, mode démo).
- `DOCKER.md` : conteneurs. La copie `collecteur/` suit la version de la racine (`VERSION` de `collecteur.mjs`), qui fait foi ; à reporter à chaque version.
- `DESIGN.md` et `PRODUCT.md` (racine) : design et produit, ils font foi. `DESIGN.md` est le point d'entrée artistique et renvoie à `design/oads/` (OADS v1.0, référentiel spécialisé, copié tel quel ; état actuel et lecture par paliers : `design/oads/LISEZMOI-INTEGRATION.md` ; valeurs et règles visuelles à viser depuis le 22/12 (D22-9) : `design/oads/REFERENCE-VISUELLE-C.md`). `.impeccable/` garde les anciens rapports de l'outil Impeccable (retiré le 26/11) : historique seulement, ne pas s'y fier sans comparaison.
- `IDEES.md` : boîte à idées et plans, tenue par l'orchestrateur.
- `control-center/` et `lancer-control-center.bat` : tableau de bord de suivi du projet, **vue dérivée** de `SUIVI.md` et `IDEES.md` (décision D5 du 08/12), lancé en local par double-clic. Le registre `control-center/data/registry.csv` est mis à jour dans la même PR que `SUIVI.md` ; la règle d'état est dans `control-center/README.md`, les spécifications dans `control-center/SPECIFICATIONS.md`.
- `ETUDE-STATISTIQUE.md` : étude statistique (S1 à S5) : inventaire des données et des chiffres, six thèmes classés possible, partiel ou impossible, échéances de données, arbitrages. Tenu par l'orchestrateur, un lot à la fois.
- `CALCULS.md` : chaque chiffre du tableau de bord (formule, source, limite) et la hiérarchie des données. À mettre à jour quand un calcul change.
- `CONFORMITE.md`, `COUTS-CLIENTS.md`, `VALIDATION-AGENCES.md` : vie privée et conditions Twitch, coûts par client, kit de validation des agences.
- `ROADMAP-COMPLET.txt` : analyses prévues. Les sections 4 et 5 ne sont pas commencées.
- `archives/` : anciens plans et ancienne copie de la mémoire. Historique seulement, à ne pas mettre à jour.

## Tests et contrôles

Depuis le 26/12, la CI a un second job, `base` : les tests SQL (`scripts/test-{alerte,couverture,definitions,resumes-quotidiens,resumes-periodes,essais-robustesse,period-reach}.mjs`) sur une base en mémoire (PGlite 0.6.4, installé hors du dépôt). Le job `verifier` lance aussi `scripts/test-sauvegarde.mjs`.

Commandes complètes (copie du bloc d'origine de `CLAUDE.md`) :

```bash
# Collecteur (Node 22+, aucune dépendance — WebSocket natif)
node collecteur.mjs          # ou lancer.bat (crée config.json depuis config.exemple.json si absent)

# Tableau de bord (React)
cd app
npm install
npm run dev                  # Vite, avec mode démo : http://localhost:5173/?demo
npm run build                # tsc --noEmit + vite build + scripts/publier.mjs → ../twitch-overlap.html
npm run preview
npm test                      # tests de src/lib/*.test.ts (calculs, parité des thèmes, partage, rapports, relecture)
npm run fumee                 # fumée : les neuf pages en démo, avec le Chrome installé (scripts/fumee.mjs)

# Agences : dossier d'un client (clients/, non versionné) et rapport mensuel PDF/CSV
node scripts/nouveau-client.mjs "Agence" chaine1 chaine2
node scripts/rapport-mensuel.mjs clients/<agence> [jours]

# Audit du dépôt : liens, réglages, worktrees, branches (lecture seule ; skill /audit)
node scripts/audit-projet.mjs

# Control Center (suivi du projet, vue dérivée de SUIVI.md et IDEES.md) : double-clic sur lancer-control-center.bat,
# ou node control-center/serveur.mjs (127.0.0.1:8787 seulement, sert control-center/ seul)

# Sauvegarde des résumés (le collecteur la lance déjà chaque semaine)
node sauvegarder.mjs

# Docker (app sur le port 9500 via app/server.js + collecteur, config.json monté en lecture seule)
docker compose up -d
```

Pas de lint. Seul le contrôle de types `tsc --noEmit` se lance tout seul, avec `npm run build` ; `npm test` (calculs) et `npm run fumee` (les neuf pages en démo) se lancent à la main ; depuis le 09/12, la CI GitHub (`.github/workflows/ci.yml`, job `verifier`) les lance aussi à chaque PR, avec `tsc`, `scripts/verifier-version.mjs` et `node --check` du collecteur. Le même job lance trois tests du collecteur et de la sauvegarde (`scripts/test-chat-partage.mjs`, `test-envois-retenus.mjs`, `test-sauvegarde.mjs`) et ceux du Control Center ; le job `base`, les tests SQL ci-dessus. Rien ne couvre le collecteur en marche, la base en service ni les données réelles. Les scripts racine `diagnostic_phase1.mjs` et `calculate_limit.mjs` sont des outils de diagnostic et de charge lancés à la main avec `node`, après un `npm install` à la racine (`@supabase/supabase-js`). Ce ne sont pas des suites de tests. `scripts/rapport-mensuel.mjs` (rapport d'un client) recopie les chiffres de `app/src/components/rosters/roster-report.ts` (les garder alignés) et importe le style et la mise en pages d'`app/src/lib/rapport-papier.mjs`.

## Outils 3D et design

- Outils 3D et design (`SUIVI.md` §16) : skills `three-js`, `ui-ux-pro-max` (seul skill de critique de design depuis le 26/11 : Impeccable est archivé) ; connecteur Higgsfield (génération et scènes 3D, flux Blender) ; serveur MCP `playwright`, à version fixée (`.mcp.json`). Le skill `react-three-fiber` (archivé dans `archives/outils-claude/skills/`) et le serveur Spline ont été retirés le 04/12. Le moteur de la Carte reste impératif dans `legacy.js` ; depuis le 25/11 (décision de l'utilisateur), Three.js est un complément autorisé à modifier le code, et les évaluations de ces outils comptent comme légitimes. Sur une surface neuve, prototype isolé avec critère go/no-go d'abord. `DESIGN.md` prime sur les suggestions de `ui-ux-pro-max`.
