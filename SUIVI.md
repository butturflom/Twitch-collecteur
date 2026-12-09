# Suivi du projet Overlap

État au **07/12/2026**. Ce fichier est la référence de suivi : la mémoire de Claude y renvoie. À mettre à jour à chaque PR fusionnée ou décision prise.


## Décision du 30/11/2026 — refonte visuelle Y2K DREAMSCAPE

**Y2K DREAMSCAPE v1.0 devient la direction artistique officielle d'Overlap.** La référence complète est désormais `DESIGN.md`. Elle remplace l'ancienne identité « L'Observatoire » en cas de conflit visuel : Bubble 3D pour le branding et les titres majeurs, Soft 3D / Glossy / Cosmic, palette officielle violette-rose-cyan-or, alternance Dark Cosmic / Light Editorial / Mixed. Les graphiques restent précis et en 2D ; la typographie fonctionnelle reste lisible ; les fonctionnalités, la collecte Twitch, Supabase, les API, les calculs et les modèles de données sont préservés.

Plan de travail détaillé : `PLAN-REFONTE-V2.md`. **Statut : plan validé, pas de refonte massive autorisée.** Prochaine étape : audit des pages et composants de `app/`, matrice page × thème × composants × risques, puis propositions visuelles (Dark Cosmic, Light Editorial, Mixed et mobile) à faire valider avant implémentation.

Ordre : audit → propositions et validation → tokens/thèmes → assets → composants communs → refonte page par page → responsive/motion → tests et documentation. Aucun changement fonctionnel ou de données ne doit être introduit pour des raisons esthétiques.

## 0. Pour reprendre (mis à jour le 08/12)

### ▶ Reprise (état au 09/12)

**État**
- Tableau de bord **2.0.56** (09/12, L7), collecteur **1.6.16** (09/12, L3 ; le processus en service ne change qu'après redémarrage). Avant : 2.0.53 (correctif des planètes de la Carte, 08/12 ; 2.0.52 : réorganisation des onglets ; la 2.0.51 du 07/12 porte les orbites de la Carte, PR #185 et #187). Rien n'est déployé ailleurs.
- **Campagne design : D0 à D9 livrés** (D1 2.0.43 à D6 2.0.49 ; retouches D6 + D7 logo A3 plat + D8 intro 4 s + D9 planète Y1 Soft 3D Glossy avec photo fusionnée en 2.0.50). **D6 validé par l'utilisateur le 07/12 ; D7, D8 et D9 validés sur prototypes et intégrés le 06/12.** **Réorganisation des onglets livrée le 08/12 (2.0.52, branche `onglets`, PR #189)** : début écrit par l'utilisateur le 06/12 sur `main` sans commit (copie gardée dans un stash « reorg-onglets-06-12 »), terminé par 3 agents Sonnet (T1 high, T2 medium, T3 high). Carte des migrations **gardée** (échéance du 8/12 tranchée par la réorganisation). Ensuite : audit complet, puis étude statistique S1 à S5 (`IDEES.md`).
- **Ménage & tests (05–06/12)** : anciens dossiers (`DOSSIER-*`, `UI_REDESIGN_*`, `BACKUP-*`, anciens `.html`) rangés dans `archives/` ; suite de tests unitaires sur les calculs ajoutée (`app/src/lib/calculs.test.ts`, 13/13 passés via `npm test`).
- **Base : lot B (2.0.36) en production depuis le 05/12** (script lancé par l'utilisateur dans le SQL Editor, `apply_migration` refusé à l'agent). Contrôlé en lecture seule : fonctions identiques au script, sécurité du code inchangée, modération des 03 et 04/12 sans écart avec le détail. 283 Mo sur 500. Retour arrière : `scripts/retour-arriere-moderation.sql`, non essayé.
- **Contrôle de nuit du 05/12 réussi** (calculs de 03:30, 03:40 et 04:00 UTC ; 04/12 agrégé).
- **Journaux Supabase** : le compteur dépassé est celui des journaux **lus** (142,67 Go sur 100 ; limites pas encore appliquées d'après la documentation). Aucun code du dépôt ne les lit ; les appels `query_logs` des sessions de ce PC n'expliquent pas les pics. Accès de Perplexity et ChatGPT révoqués par l'utilisateur le 05/12, leur part non établie. Test : Studio fermé, graphique des 06 et 07/12.
- **Dépôt GitHub public : voulu.** Système OSOS écarté.

**Prochaines actions (08/12)**
1. **Verdict sur la 2.0.52** à l'écran (Vue d'ensemble, Audiences, Par chaîne, Réglages) sur les vraies données.
2. **Ménage du code mort fait** (« oui ménage » du 08/12) : `recoup.tsx` supprimé, `ChannelCard` retirée, dans la même PR.
3. **Alertes de rythme sur 14 journées** (`rhythm.ts`) à regarder sur les vraies données.
4. Toujours ouverts depuis le 06/12 : contrôle de nuit du lot B (N2), graphique des journaux Supabase.
5. **Fragilité notée pour l'audit** : dans *Audiences*, le bandeau des raids et les paires en personnes-jours lisent les données de la Vue d'ensemble ; ils n'apparaissent que si elle a été rendue une fois (toujours vrai au démarrage).
6. **Carte sans planètes (08/12) corrigée en 2.0.53** : défaut introduit par la PR #185 (fusionnée sans test), distance des planètes en `NaN` ; reproduit et corrigé, confirmé par l'utilisateur sur ses vraies données.
8. **Audit complet fait le 08/12** : décisions D1 à D8 au §4, plan de correction L1 à L12 dans `IDEES.md` (« Corrections de l'audit complet »). **L1 livré le 09/12 (2.0.54)** : Audiences reçoit son propre contexte (`ctx` dans `legacy:overlap`) et ne dépend plus de la Vue d'ensemble ; note « tout le réseau collecté, sans filtre de langue » sur l'activité 7 j, 30 j, Tout. **CC1 livré le 09/12** : Control Center lancé par `lancer-control-center.bat` (serveur Node sur 127.0.0.1, dossier `control-center/` seul), registre resynchronisé (69 lignes, règle d'état : exécution et validation produit séparées), `audit/` archivé, contrôle de cohérence dans `scripts/audit-projet.mjs`. Titre « Derniers raids » du bandeau d'Audiences (2.0.55, plus de double « Raids reçus »). **CC2 livré le 09/12** : journal du Control Center (notes de lot versionnées dans `journal.csv` ; PR et versions régénérées par `scripts/cc.mjs sync` dans `journal-auto.csv`, non versionné), vue « Journal », synchronisation au lancement et après chaque `git pull` (hook à recopier une fois dans `.git/hooks/`). Les statuts de lot passent par `node scripts/cc.mjs lot`. **D8 fait le 09/12** (lecture seule, aucune écriture ; rapport hors dépôt `C:/Users/User/Documents/overlap-archives/audit-2026-12-08/D8-lecture-base.md`) : **base 335 Mo sur 500** (283 le 05/12), 400 Mo possible dès le 14 au 17/12 au rythme récent (estimation sur trois mesures) ; environ 60 à 70 Mo d'index récupérables (estimation) ; rétention réelle confirmée 7, 1, 3, 3 ; tâches de nuit 7 sur 7. **L7 : partie code livrée le 09/12** (« Lance C7 », confirmé comme L7 ; collecteur 1.6.15, tableau de bord 2.0.56, PR #197) : défauts 7, 1, 3, 3 partout, alerte de stockage réécrite, `schema.sql` pas à rejouer. **Partie base non faite** : `scripts/reindex-index-gonfles.sql` est à lancer par l'utilisateur, une instruction à la fois (essayé sur PGlite seulement). **Le gain ne durera probablement pas** : index de `presence` 35 Mo le 05/12 après reconstruction, 76 Mo le 09/12 (rapprochement de deux relevés, cause non mesurée). Le choix durable du stockage reste ouvert. PR fusionnée le 09/12. **L2 fait le 09/12** (PR #198) : `npm run fumee` (dans `app/`) contrôle la Carte et le bandeau des raids d'Audiences en démo ; passe sur `main`, échoue quand le défaut des planètes est réintroduit. Lancé à la main (skill `/verifier`), ni hook ni CI. **L3 codé le 09/12** (PR #199, collecteur 1.6.16, `schema.sql` inchangé) : morceau refusé mis de côté dans `lots-refuses/` (gardé 3 jours, sans outil de renvoi), attente plafonnée à 100 Mo (au-delà, les plus anciennes données sont perdues), arrêt d'une instance qui a perdu le verrou, sel jamais recréé sur une installation utilisée. Vérifié avec une fausse base seulement. Ensuite : L9.
7. **Travail du 07/12 hors session** (PR #185 à #188, faites avec Codex) : orbites de la Carte, `control-center/` et `audit/` (Overlap Control Center ; `audit/` archivé le 09/12 dans `archives/audit-control-center-2026-12-06/`, spécification dans `control-center/SPECIFICATIONS.md`), verdict D6. Non relus en détail par l'orchestrateur.

**Échéances**
- **11 ou 12/12** : remesurer la base (335 Mo le 09/12) ; **avant le 14/12** : lancer le script des index et décider du stockage durable (L7).
- **8/12** : carte des migrations à garder ou retirer (§6 ; D4 livré sans y toucher ; si elle reste, ramener son titre au rang de sous-bloc). Les alertes de rythme sur 14 journées sont présentes dans `main` (interface et `channels_rhythm` dans `schema.sql`) ; déploiement en production non vérifié.
- **20/12** : butoir de la campagne design (D9 puis D8 coupés en premier).
- **23/12** : trajectoire à 30 jours (pente, écart à la moyenne, jamais une prédiction), aussi dans le rapport mensuel.
- **Fin décembre à janvier** : analyses récentes dans le rapport mensuel, essai sur une vraie base (jamais fait), puis prospection.

**Attend l'utilisateur**
- **Regarder sur ses vraies données** : 2.0.43 à 2.0.49 (planètes hors ligne endormies avec de vraies photos, Par jeu, Chat, Clip, Réglages sur téléphone, cartes, badge « En direct », « Par chaîne » et tables du direct aussi sur un vrai téléphone, graphique de chevauchement, un PDF de roster par la vraie boîte d'impression, un rapport mensuel), « Modération du chat » sur 7 jours, Flux et carte des migrations, Vue d'ensemble sur 7 et 30 jours.
- **Revoir les prototypes D7, D8 et D9** (logo, intro, planète Y2K) : intégrés en 2.0.50 ; validation de l'utilisateur non consignée.
- **Rendez-vous** avec 3 à 5 agences (`VALIDATION-AGENCES.md`) ; projet Supabase d'un premier client (coût, RGPD).
- Rétention 7, 1, 3, 3 (minutes, présences, événements, relevés) : **confirmée le 09/12** par ce que le collecteur déclare à la base et par l'âge des données ; `config.json` non lu.

**Ouvert, à arbitrer ou à confirmer** (détail au §6 bis)
- **Plantage natif de Node (L3, 09/12)** : `node.exe` meurt parfois sans message (code 0xC0000409) dans le harnais, sous charge : 4 passages sur 140 en 1.6.16, 1 sur 116 en 1.6.15. Origine inconnue (Node 24.15 sous Windows ou harnais) ; non exclu que la 1.6.16 le rende plus fréquent. La tâche planifiée relance en 5 min au plus.
- **Restes de L3** : pas d'outil pour renvoyer `lots-refuses/` ; si un autre programme tient `en-attente.json` ouvert, un arrêt brutal pourrait compter un lot deux fois (défaut antérieur à la 1.6.16) ; `en-attente.json` n'a pas de limite d'âge.
- **Conformité (L7, 09/12)** : avec `joursPresence` = 1, l'empreinte d'un viewer reste jusqu'à environ deux jours, et seulement tant que le collecteur tourne ; au-delà de la règle de 24 h citée par `CONFORMITE.md`. À revoir avec le point juridique (L8).
- **Garde-fous proposés, non lancés** (« lance garde-fous ») : confirmation avant écriture Supabase, refus de lecture de `clients/**` et `collecteur/config.json`.
- **Lot C** : une paire n'est retenue qu'avec au moins une journée à 10 personnes en commun : à confirmer.
- **Code du tableau** : les essais par la lecture ne sont pas comptés ; avec un dépôt public, la lecture repose sur la longueur du code.
- **`kind_*` du 24 au 30/11** : à décider (écriture en base).
- Net Reach : un roster sans chaîne suivie n'affiche aucun chiffre (choix de l'agent) ; au-delà de 30 chaînes, il ne porte que sur les 30 premières, et c'est dit.
- Reporté : « Réessayer » sur les erreurs qui n'en ont pas. Écart assumé : sélecteurs, puces et « i » sous 48 px sur mobile.
- **D5** : « — » quand rien n'est relevé ; sans l'API, une écoute sans aucun message affiche aussi « — », et une chaîne seule sans donnée, quand d'autres en ont, garde « 0 ».
- **D4** : à 320 px, les boutons du filtre « Viewers » passent à 46 px de haut. Rapports avec graphique (données fictives) : roster exact de 6 à 8 chaînes 2 → 3 pages, mensuel à 16 chaînes 4 → 5. Défauts antérieurs vus au PDF : pied de page seul en page 2 (roster à 2 chaînes), tableau « Détail par chaîne » du mensuel coupé à 16 chaînes, pas de marge haute à partir de la page 2, note parfois séparée de son tableau.
- **D6, validé le 07/12 ; restes suivis séparément** : « Types de messages » du Chat défile encore de 640 à 1024 px ; Par jeu à 640 px juste ; Clip dès 1200 px avec des titres très longs. Pages plus longues sur téléphone et tablette (listes). P6 (petites chaînes) : livraison non tracée. Erreur 401 en console non identifiée ; petits défauts anciens non revérifiés.
- `daily_processing_status` après `recover_daily_processing(1)` : contrôle non tracé (statuts des 01 au 04/12 complets). Historique 30 jours à juger ; début et fin d'un vrai live à confirmer.
- **Ménage** : `/audit` n'est pas propre (11 chemins cités introuvables, des worktrees non commités, de nombreuses branches fusionnées). Les suppressions en masse sont à lancer par l'utilisateur.

**Non vérifié et limites**
- Interface récente : vrai téléphone, écran à fort ratio de pixels, Firefox, Safari, lecteur d'écran, clavier, performance ; beaucoup de blocs depuis le 27/11 jamais vus sur vraies données.
- Collecteur : relance automatique jamais éprouvée ; non recontrôlé comme processus depuis le 02/12 (la base reçoit des données).
- `schema.sql` jamais essayé sur un vrai projet Supabase neuf. **Pas de rejeu complet en production sans « oui » explicite.**
- Données : trou de collecte du 02/12 (15:09 à 17:53) ; participation du 01/12 sans doute partielle ; 23 et 24/11 probablement gonflés.

**Dossiers et pièges**
- Le contrôle d'auto-mode a refusé le 05/12 des écritures en base, une fusion de PR, puis un push, une création de branche et un lancement d'agent : ne pas contourner. Un accord qui nomme les actions (« lance D4 : agents, branche, commit, push, PR et fusion autorisés ») a suffi ; sinon, donner la commande ou le script à l'utilisateur.
- `.claude/worktrees/lot4a-hero` et `b3d-9` (rendus des anciens titres) ; `period-reach` a servi à D2 à D6. Titres en service : `app/src/dev/titres-college/LISEZMOI.md` (police non versionnée).
- Archives hors dépôt : `C:/Users/User/Documents/overlap-archives/`.
- Suppressions en masse refusées ; dans l'outil Bash, un heredoc perd les doubles barres obliques inverses ; ne jamais arrêter `node` par son nom (le collecteur tourne sur ce PC).

Détail du 05/12 : §10. Historique complet jusqu'au 04/12 : `archives/suivi-historique.md`.

## 1. État en bref

- **Au 05/12** : collecteur 1.6.14 ; tableau de bord 2.0.49 ; base 283 Mo sur 500. Les autres puces de ce §1 datent du 25/11 ou du 26/11 : en cas de doute, §0.
- **Collecteur (le 25/11)** : version 1.6.13 alors ; une lecture de `collector_status` indiquait une API Twitch « ok ».
- **Base** : 285 Mo sur 500 Mo le 25/11 (§15, palier gratuit). Le collecteur alerte au-delà de 400 Mo.
- **Rollups** : les crons `daily-overlap-rollup` (03 h 30 UTC) et `daily-hll` (03 h 40 UTC) sont actifs ; leurs derniers passages ont réussi le 25/11. Journées agrégées : 23/11 et 24/11 (1 915 lignes de chevauchement ; esquisses HyperLogLog pour le 24/11 seul).
- **Historique 30 et 90 jours, viewers uniques, historique du réseau** : en production (PR #11, #12, #13). Les trois fonctions répondent sur la base (testé le 25/11). Sur deux journées, les courbes restent courtes : voir §6.
- **Raid Recommender** : fait, section « Recommandations de raid » dans Par chaîne.
- **Barre latérale** : quatre groupes selon le plan (Observatoire, Analyse et flux, Exploration, Configuration), fusionnée le 25/11 (PR #24).
- **Export PDF et CSV, Net Reach des rosters, onglet Flux** : faits (PR #10, #8, #7).
- **Nouveautés du 25/11** : page d'accueil (une fois par navigateur), fidélité du chat (Sticky-Factor, comparée aux chaînes de taille voisine), comparaison de 2 à 4 chaînes (Rosters), alertes de rythme (Vue d'ensemble), « Son univers » et 5 indicateurs de tête (Par chaîne), filtre de la Carte par jeu principal. Détail : §13.
- **Soir du 25/11 et nuit du 26/11** (PR #46 à #58) : intro animée de l'accueil, planètes peintes à la place des photos, carte des migrations dans Flux, corrections de justesse, outils et skills, documentation nettoyée.
- **Aspect** : en production, ambiance spatiale des PR #43 et #44 (ciel sauf sur la Carte, panneaux « console », avatars en planètes, constellation des recoupements) ; cible : Y2K DREAMSCAPE, ciel partout avec bande sombre sur les pages claires (`DESIGN.md`, 02/12). Voir §17.
- **Fonctions SQL déployées en base le 25/11** : `channel_stickiness` et `channels_rhythm` (ajouts seuls). Elles sont aussi dans `schema.sql`, à rejouer sur toute nouvelle base.
- **Agences** : étape 1 (kit d'entretien) et étape 2 (dossier client, rapport mensuel PDF/CSV) préparées le 25/11, PR #42 ; rien n'est créé chez Supabase. Voir §12.
- **Docker** : build réparé (PR #5). **VPS** : mis de côté par l'utilisateur.
- **Carte** : critique n°7 à 28/40, aucune modification retenue. **Vue d'ensemble** : critique n°7 à 27/40, seul le bug Phase 3 traité (PR #22, fusionnée).

**Incidents passés** : timeouts 57014 et conflits 21000 (`ON CONFLICT`) corrigés le 24/11 (PR #3 pour les doublons, PR #6 pour les index et les rollups). Aucun 57014 depuis le 24/11 à 01 h UTC ; les 21000 se sont arrêtés le 24/11 à 22 h 06 UTC. La page « Par chaîne » noire et la vue d'ensemble bloquée sont revenues avec la PR #4.

## 2. Pull requests

*Ce tableau n'est plus tenu ligne à ligne : la liste complète est sur GitHub (`gh pr list --state all`).*

| PR | Branche | Objet | État |
|---|---|---|---|
| #20 | `carte-noms-masques` | Carte : noms masqués dits dans le bandeau | fusionnée le 25/11 |
| #21 | `hallmark-redesign` | Retrait du carré violet devant les titres de section | fusionnée le 25/11 |
| #22 | `vue-ensemble-critique-7` | Phase 3 : noms de chaîne et croissance moyenne corrigés | fusionnée le 25/11 |
| #23 | `suivi-2026-11-25` | Ce fichier, règles de lecture, permissions | fusionnée le 25/11 (après #24) |
| #24 | `sidebar-plan-3` | Barre latérale : groupes selon le plan V2 (§3) | fusionnée le 25/11 |
| #25 | `sticky-factor` | Fidélité du chat (Sticky-Factor) | fusionnée le 25/11 |
| #26 | `landing-page` | Page d'accueil (plan §4) | fusionnée le 25/11 |
| #27 | `suivi-landing-fusionnee` | Direction agences et streamers (PRODUCT.md, §12) | fusionnée le 25/11 |
| #28, #29 | `comparer-chaines`, `fidelite-petites-chaines` | Comparer 2 à 4 chaînes ; fidélité dès 30 viewers actifs | fusionnées le 25/11 |
| #30 à #35 | `alertes-rythme`, `mon-univers`, `par-chaine-essentiel`, `fidelite-voisines`, suivi | Alertes de rythme, son univers, l'essentiel de Par chaîne, fidélité comparée aux voisines (#33 est passée par #35) | fusionnées le 25/11 |
| #36 | `carte-filtre-jeu` | Carte : filtre par jeu principal | fusionnée le 25/11 |
| #37 | `regle-build-auto` | CLAUDE.md : reconstruction automatique du tableau de bord | fusionnée le 25/11 |
| #38 | `docs-maj-25-11` | Cette mise à jour de la documentation | fusionnée le 25/11 (après #37) |
| #39 | `carte-menu-lecture-protegee` | Menu de la Carte, classements, lecture protégée par code, effacement, CONFORMITE.md | fusionnée le 25/11 (§15) |
| #40, #41 | `suivi-39-fusionnee`, `carte-sans-pastilles` | Suivi de #39 ; Carte : retrait des pastilles de filtres actifs | fusionnées le 25/11 |
| #43 | `vue-ensemble-spatiale` | Vue d'ensemble spatiale : ciel étoilé, cartes console, avatars en planètes, constellation des recoupements (choix de l'utilisateur, DESIGN.md mis à jour) | fusionnée le 25/11, sur demande (la règle des lueurs de DESIGN.md est devenue « deux niveaux ») |
| #44 | `ciel-toutes-pages` | Ciel étoilé étendu à toutes les pages sauf la Carte (`SKY_TABS`) | fusionnée le 25/11, sur demande |
| #42 | `agences-validation-et-clients` | Direction agences : kit de validation, dossier client, rapport mensuel (§12) | fusionnée le 25/11, sur demande |
| #45 | `suivi-pause-25-11` | Documentation : reprise après la pause | fermée sans fusion le 26/11, contenu repris par #59 |
| #46, #47 | `worktree-skills-3d-hud-contremaitre` (comme les suivantes) | Skills 3D et HUD, `/contremaitre`, `IDEES.md`, coûts clients, écran vide | fusionnées le 25/11 |
| #48 à #50 | | Page d'accueil : corrections de la critique | fusionnées le 25/11 |
| #51 | | Chantier A : planète partout | fusionnée le 25/11 |
| #52 | | Chantier B : intro d'accueil (Three.js) | fusionnée le 25/11 |
| #53 | | Chantier C : fonction `flows_by_day` et carte des migrations dans Flux | fusionnée le 26/11 ; fonction vérifiée en base |
| #54 | | Chantier C3 abandonné (documentation) | fusionnée le 26/11 |
| #55 | | Planètes peintes et corrections de justesse | fusionnée le 26/11 |
| #56, #57 | | Hook post-merge versionné, skill `/verifier` | fusionnées le 26/11 |
| #58 | | Documentation nettoyée, agent et lanceur orchestrateur | fusionnée le 26/11 |
| #59 | `docs-26-11` | Documentation à jour ; rapport mensuel : fidélité à partir de 200 viewers actifs | fusionnée le 26/11, sur demande |
| #60 | `corrections-affichage` | Rosters : un seul titre et tutoiement ; « 1 000 » insécable dans Par chaîne | fusionnée le 26/11, sur demande |
| #61 | `idees-intro-planetes` | Notes : intro prototype, cadrage des planètes low-poly, règle des deux temps de la Carte | fusionnée le 26/11, sur demande |
| #62 | `organisation-agents` | Organisation des outils : rappels de session (hooks), Impeccable archivé (`ui-ux-pro-max` pour le design), skills Vercel et agents morts archivés, routage de l'orchestrateur, Higgsfield et Spline pour la 3D | fusionnée le 26/11, sur demande |
| #63 | `worktree-audit-projet` | Audit du dépôt (`scripts/audit-projet.mjs`), skill `/audit`, archivage des agents `analyste` et `app-developer` et des skills `web-design-guidelines` et `writing-guidelines`, liens corrigés | fusionnée le 26/11, sur demande |
| #64 | `worktree-supprime-impeccable-restes` | Suppression des cinq fichiers de configuration Impeccable restants | fusionnée le 26/11, sur demande |
| #65 | `worktree-hierarchie-docs` | Hiérarchie des sources dans `CLAUDE.md`, copies renvoyées à leur source, pointeurs corrigés | fusionnée le 26/11, sur demande |
| #66 | `worktree-fusion-orchestrateur-contremaitre` | Orchestrateur et contremaître fusionnés en un seul agent ; skill `contremaitre` archivé | fusionnée le 26/11, sur demande |
| #67 | `worktree-changelog-version-tableau` | Entrées du tableau de bord numérotées en 2.0.0 ; règle de numérotation dans `CLAUDE.md` | fusionnée le 26/11, sur demande |
| #68 | `suivi-pr67-fusionnee` | Suivi : statut de la PR #67 | fusionnée le 26/11 |
| #69 | `worktree-regle-fusions` | Règle des fusions : copies alignées sur le §4 | fusionnée le 26/11, sur demande |
| #73 | `raids-affichage` | R0 : raids de nouveau affichés (2.0.4) ; review du 27/11 rangée dans `IDEES.md` | fusionnée le 27/11 |
| #74 | `audit-calculs` | R1 : audit des calculs (`CALCULS.md`), documentation seule | fusionnée le 27/11 |
| #75 | `calculs-corriges` | R1 corr : calculs corrigés (2.0.5) | fusionnée le 27/11 |
| #76 | `fidelite-partants` | Fidélité du chat : partants distincts (2.0.6, appliquée en base) | fusionnée le 27/11 |
| #78 | `carte-direct` | Carte en direct (2.0.7) | fusionnée le 27/11 |
| #92 | `planetes-integration` | R5 : planètes avec photo (2.0.13) | fusionnée le 27/11 |
| #110 | `menage-audit-30-11` | Ménage après l'audit : index, droits publics, copie Docker 1.6.14, migrations archivées | fusionnée le 30/11 |
| #123 | `c0-captures` | C0 : captures de référence, propositions visuelles validées, `DESIGN.md` v1.1, décisions ramenées au 02/12 (documents seulement) | fusionnée le 02/12 |
| #124 | `decisions-q1-q3` | Q1 à Q3 tranchées par l'utilisateur (calendrier, intro en Bubble 3D, planètes R5 gardées) | fusionnée le 02/12 |
| #125 | `decisions-versionnees` | Décisions ramenées au 02/12, maquettes C0 et index des captures versionnés (`captures-c0/`) | fusionnée le 02/12 |
| #126 | `lot1-socle-shell` | Refonte lot 1 : jetons de `DESIGN.md` et `.theme-light` dans `index.css`, en-tête (768, 320, barre d'état mobile), tiroir mobile, « Données pseudonymisées » (2.0.24) | fusionnée le 02/12 |

Le 25/11, l'utilisateur a demandé de fusionner dans l'ordre #20, #21, #22, #24, puis #23 : c'est fait. La règle actuelle des fusions est au §4 (autorisation permanente du 26/11).

## 3. Plan V2 (archivé : `archives/plan-v2.md.txt`)

| Élément | État | Note |
|---|---|---|
| Étape 1 : base et rollups | Fait (PR #6) | Les brutes sont purgées par `cleanup()`, pas à 48 h (choix voulu). |
| Étape 2 : raids | Partiel | Raids reçus par IRC (USERNOTICE), 279 lignes dans `raid_events`. EventSub non utilisé (webhook public requis). Le marquage `is_raid` à ±10 min n'est pas faisable : `switches` est agrégé par jour. |
| Étape 3 : Flux (Sankey) | Fait (PR #7) | Bug de hooks corrigé. |
| Étape 4 : Rosters et Net Reach | Fait (PR #8) | Rosters encore dans le navigateur (localStorage), pas en base. |
| Étape 5 : export | Fait (PR #10) | PDF par impression du navigateur ; CSV compatible Excel français. |
| Étape 6 : Docker | Fait pour le build (PR #5) | VPS non déployé. |
| Fonctionnalité 1 : Raid Recommender | Fait | Score = passages organiques A→B × (1 + réciprocité B→A / total). |
| Fonctionnalité 2 : Client View | Abandonnée | Il faudrait des rosters côté serveur et une authentification. |
| Fonctionnalité 3 : Sticky-Factor | Fait (PR #25), fonction déployée | Score sur 100 dans Par chaîne → Historique, comparé aux quartiles des chaînes suivies : les seuils du plan (70 et 40) colorieraient tout en vert (minimum observé le 24/11 : 72). L'alerte « fuite pendant les pubs » est impossible sans jeton du diffuseur. |
| §3 : barre latérale | Fait (PR #24) | Observatoire, Analyse et flux, Exploration, Configuration. La Carte est en tête. « Par jeu » est rangé dans Exploration, que le plan ne prévoyait pas. |
| §4 : landing page | Fait (PR #26) | Posée par-dessus le tableau de bord, une seule fois (drapeau `to2-landing-seen`, `?accueil` la rouvre). Texte du plan mis au tutoiement, sans chiffre ni fonction inventés. |
| `ROADMAP-COMPLET.txt`, §4 et §5 | Non commencé | Reporté par l'utilisateur. |

## 4. Décisions en vigueur au 02/12/2026 (ne pas reposer)

Revue du 02/12/2026, sur mandat de l'utilisateur : toutes les décisions d'avant le 28/11 ont été relues et ramenées à cette date (détail : `captures-c0/decisions/DECISIONS-02-12.md`). « Origine » = date de la première décision ; « Confirmée » = 02/12/2026 pour toutes. Les remplacées et obsolètes sont au §5. Les renvois « §0 » antérieurs au 04/12 se lisent dans `archives/suivi-historique.md`. La décision D6 du 07/12 est ajoutée ci-dessous après la revue du 02/12. Les critiques peuvent toujours remettre en cause ces choix (« [ton choix] »).

| Thème | Décision | Origine | Confirmée | Source |
|---|---|---|---|---|
| Produit | Cibles : agences et talent managers d'abord, en service (une base par client, rapport livré) ; streamers, des petits aux gros, ensuite, sur un service hébergé. Valider la demande auprès de 3 à 5 agences avant de construire | 25/11 | 02/12 | §12, §12 bis |
| Produit | Mono-utilisateur tant que comptes, partage et vie privée ne sont pas revus ; multi-utilisateur seulement sur demande réelle ; Client View et mode « agence » abandonnés | 24/11, 25/11 | 02/12 | §12, `PRODUCT.md` |
| Produit | Chantier D (hébergement, comptes) après un premier contrat : base commune avec droits sur offre payante (base par client si le juriste refuse), secret Twitch chez l'opérateur, collecteur 24 h/24 ; VPS de côté d'ici là | 25/11 | 02/12 | §16, `IDEES.md` (chantier D) |
| Produit | Gratuit ou payant : à décider avec la demande | 25/11 | 02/12 | §12 bis |
| Produit | Règle de tri : une fonctionnalité aide une agence ou un streamer à décider à partir de ce qu'on mesure, ou fiabilise la collecte | 29/11 | 02/12 | `PRODUCT.md` |
| Produit | Nom « Overlap » seul ; noms techniques inchangés | 29/11 | 02/12 | `PRODUCT.md` |
| Produit | Mascotte et carte à collectionner de côté, **hors de la campagne design** (confirmé le 05/12) ; la mascotte doit devenir à terme l'identité de l'application | 29/11, 05/12 | 05/12 | `IDEES.md` |
| Produit | **Campagne design D0 à D9 sur liste fermée, puis audit complet (05/12).** Butoir au 20/12 : ce qui n'est pas fini passe après la prospection, **D9 puis D8 repoussés d'abord**. Remplace, dans la ligne « Calendrier » ci-dessous, la limite aux premiers lots de refonte ; les échéances de données et la prospection en janvier restent. D0 à D3 livrés le 05/12 | 05/12 | 05/12 | `IDEES.md` (« Campagne design ») |
| Design | **Composants communs (D2)** : cartes, listes, états et badge « En direct » unique en variante A « sobre, mat opaque » ; sélecteur de période, boutons, puces, « i » et notes de méthode inchangés ; voiles à la couleur des chaînes retirés | 05/12 | 05/12 | `IDEES.md`, `CHANGELOG.md` 2.0.44 |
| Design | **« Par chaîne » (D3)** : sur téléphone, blocs secondaires repliés avec une description sans chiffre, « Changements de jeu » en liste ; sur ordinateur, page dépliée avec liens « Aller à » seuls | 05/12 | 05/12 | `CHANGELOG.md` 2.0.45 |
| Design | **D3 à D5, choix faits sur « avec tes recommandations »** : ordre des blocs de « Par chaîne » gardé, bloc de raid en erreur ouvert d'office ; tables du direct en liste sur téléphone, empilées sous 1200 px ; « — » quand rien n'est relevé ; barres de chevauchement à l'écran, au PDF et au rapport mensuel, avec les pages en plus ; carte des migrations intacte jusqu'au 8/12 ; lots enchaînés sans validation entre deux | 05/12 | 05/12 | `CHANGELOG.md` 2.0.46 à 2.0.48 |
| Design | **D4 et D5 validés** par l'utilisateur. **Planète endormie (D6)** : « comme la Carte », grisée, assombrie, sans halo, fixe ; seulement sur les chaînes hors ligne de la Vue d'ensemble, jamais si le statut est inconnu. Tables de Par jeu et Chat en liste sur téléphone, de Clip sous 1200 px ; boutons et champs de Réglages à 48 px sur téléphone (choix de l'orchestrateur) | 05/12 | 05/12 | `CHANGELOG.md` 2.0.49 |
| Design | **D6 validé par l'utilisateur le 07/12** ; les contrôles sur vraies données et appareils restent distincts et listés au §0 | 07/12 | 07/12 | décision utilisateur dans cette conversation |
| Outils | Journaux Supabase : pas d'appel `query_logs` sans accord tant que le compteur des journaux lus est dépassé | 05/12 | 05/12 | §0 |
| Produit | **Dépôt GitHub public : voulu** par l'utilisateur, `SUIVI.md` §6 bis (faiblesses de la base) compris. Ne jamais y mettre de secret ; la lecture repose sur la solidité du code du tableau | 05/12 | 05/12 | cette ligne |
| Produit | **Système d'orchestration OSOS écarté** : un seul orchestrateur, un seul suivi. Ordre : campagne design, puis audit complet, puis étude statistique (S1 à S5). Aucun indice communautaire composite avant une étude de robustesse et la validation de l'utilisateur (proposé par l'orchestrateur) | 05/12 | 05/12 | `IDEES.md` (« OSOS écarté ») |
| Produit | Prototyper avant tout changement visuel important ; l'utilisateur choisit sur prototypes | avant le 25/11 | 02/12 | `PRODUCT.md`, `DESIGN.md` |
| Produit | Page d'accueil une fois par navigateur (`?accueil`) ; intro d'accueil à **refaire en Bubble 3D** (décision de l'utilisateur, 02/12 ; Q2 tranchée). Elle reste telle quelle jusqu'à ce lot de marque ; prototype isolé d'abord (poids, `file://`, pas de dépendance ni de police téléchargée, `prefers-reduced-motion`) | 25/11, 26/11, 02/12 | 02/12 | §13, `IDEES.md` |
| Produit | Calendrier : analyses puis prospection fin décembre à janvier. **Q1 tranchée le 02/12 : recommandation suivie** : alterner un lot de refonte et les échéances de données (rythme le 8/12, trajectoire le 23/12), garder la prospection en janvier ; d'ici là, limiter la refonte aux premiers lots (socle, correctifs mobiles, puis Audiences et Vue d'ensemble selon l'avancement) (**cette limite est levée le 05/12** : campagne design, ligne ci-dessus) | 25/11, 02/12 | 05/12 | §12 |
| Design | Charte Y2K DREAMSCAPE (`DESIGN.md` v1.1) : elle remplace l'identité « L'Observatoire » ; jetons, Dark Cosmic, Light Editorial, Mixed | 30/11 | 02/12 | `DESIGN.md` |
| Design | Encres pour le clair (#5B32E8, #0A6F90, #A62D82, #8A6100) ; jamais un pastel en texte ou en trait de donnée sur fond clair | 02/12 | 02/12 | `DESIGN.md` §4 |
| Design | Ciel étoilé partout, Carte comprise (fond de son moteur) ; sur page claire, bande sombre en tête, aucune étoile sous les données | 25/11, refait le 02/12 | 02/12 | `DESIGN.md` §5 |
| Design | **Tout en sombre** : Audiences essayée en Light Editorial, refusée (lot 3 abandonné, PR #128 fermée), puis toutes les pages gardées en Dark Cosmic ; Light Editorial et Mixed suspendus, à rouvrir seulement sur nouvelle décision. Remplace les lignes « quatre encres pour le clair » et « bande sombre sur page claire » ci-dessus, qui n'ont plus de page où s'appliquer | 02/12 | 02/12 | `DESIGN.md` §5 |
| 3D | **Blender est l'outil à privilégier pour la 3D de l'application** (« on a déjà utilisé Blender pour les planètes ») : Blender 5.3 installé en local, rendu en images (ou export glTF) livrées dans le fichier HTML unique, jamais une dépendance d'exécution web. Three.js reste un complément autorisé (§16), pas le premier choix. Le Bubble 3D des titres, livré en SVG calculé en 4a (PR #131), a été comparé à un rendu Blender (B3D-1) : **tranché le 02/12, les titres de pages passent en rendus Blender**, jamais dans la Carte ; PR #131 gardée ouverte jusqu'à la fin des prototypes. Higgsfield seulement sur accord (devis, N2) | 02/12 | 02/12 | cette ligne ; `PLAN-REFONTE-V2.md` §Blender |
| Design | Barre latérale toujours sombre ; quatre groupes (Observatoire, Analyse et flux, Exploration, Configuration) | 25/11, 02/12 | 02/12 | `DESIGN.md` §5, §1 de ce fichier |
| Design | Lueurs : convention de mise en œuvre de « glow maîtrisé » (deux niveaux seulement ; vive sur l'action principale « Démarrer l'écoute », ambiante sur l'orbe du hero, aucune sur les données) ; la règle de `SUIVI.md` reste retirée (Q4 tranchée le 02/12) | 02/12 | 02/12 | `DESIGN.md` §7 |
| Design | Cibles : 48 px pour l'action principale et sur mobile, 36 à 40 px pour les contrôles desktop | 02/12 | 02/12 | `DESIGN.md` §7 |
| Design | Refusés : palette bleutée, Orbitron, flou derrière les cartes, suppression des couleurs d'alerte, ciel 3D de la Carte sur les autres pages | 25/11 | 02/12 | §17 |
| Design | Libellés en casse de phrase, pas de capitales espacées (seule exception, 05/12 : le logo) | avant le 25/11, 05/12 | 05/12 | à reporter dans `DESIGN.md` |
| Design | Une chaîne est toujours sa planète (avatars, légendes, info-bulles) ; couleur de la chaîne sur sa planète | 25/11, 26/11 | 02/12 | `IDEES.md` (A, E) |
| Design | Planètes R5 « B2 » : photo qui remplit la planète, 5 formes (pas d'anneau), reflets réduits ; ne pas y toucher sans demande. **Q3 tranchée le 02/12** : les planètes low-poly R5 restent en production ; la planète Y2K (Soft 3D, Glossy) sera prototypée ensuite (chantier assets), comparée à R5 sur ses critères (55 i/s à 100 planètes, `file://`, lecture à 22 px) | 27/11, 02/12 | 02/12 | §0, `DESIGN.md` |
| Design | Constellation centrée au-dessus du texte dans Recoupements ; anneaux de croissance et lunes seulement après un prototype | 25/11, 27/11 | 02/12 | §11, §17 |
| Design | Three.js en complément ; moteur de la Carte impératif dans `legacy.js` ; prototype isolé avec go/no-go sur une surface neuve | 25/11 | 02/12 | §16 |
| Carte | Règle des deux temps (planète = présent, liens = tout le détail, pas de période) ; direct par défaut, hors ligne masqués ou endormis | 26/11, 27/11 | 02/12 | §0, `IDEES.md` |
| Carte | Moteur : ciel simple, icosphère Twitch, orbites à 16°, glisser, Globe (G/Alt), pause non sauvegardée ; fiche par-dessus, 46 % au plus (C3) | jusqu'au 25/11, 02/12 | 02/12 | mémoire, `PROPOSITIONS.md` |
| Carte | Menu à droite (touche M), filtres comptés sur la rubrique ; légende sur la carte, repliée par défaut (C1) ; **repliée aussi à la première visite, sur tous les écrans (05/12, remplace le « dépliée à la première visite » du 02/12)** ; sur mobile, commandes sous la carte (C2). Liste fermée D1 validée le 05/12, la réserve du moteur (D1-6) écartée | 25/11, 02/12, 05/12 | 05/12 | §15, `PROPOSITIONS.md`, `captures-c0/d0/` |
| Pages | Onglet Audiences (Chevauchement et Flux) ; Net Reach reste dans Rosters | 27/11, 02/12 | 02/12 | `PROPOSITIONS.md` (A1) |
| Pages | « Aujourd'hui » par défaut ; viewers max ; « 96 % » en tête d'Audiences ; bloc « En ce moment » ; raids reçus en liste fixe dans le haut de la Vue d'ensemble (O1) | 27/11, 02/12 | 02/12 | `IDEES.md`, `PROPOSITIONS.md` |
| Mobile | Corriger les défauts (lisible à 320 et 390 px, rien de rogné) sans fonctions propres au téléphone ; déplacer une commande ou une pastille pour qu'elle ne recouvre plus rien (barre d'état de l'en-tête, commandes de la Carte) est une correction, permise (Q5) ; sur mobile, sections du bas repliées (O2) et matrice en liste (A2) | 02/12 | 02/12 | `DESIGN.md` §10 |
| Données | Sel fixe ; purge par `cleanup()` ; rollups `daily_*` jamais purgés ; viewers uniques par HyperLogLog, sans exclusifs ni paires en estimation ; hash `u` gardé entier | 25/11 | 02/12 | §3, plan V2 |
| Données | Rétention : on reste sur 7 et 14 jours (propos de l'utilisateur le 02/12). **Précisé le 04/12 par l'utilisateur (transmis par la session coordinatrice), dans l'ordre de `LISEZMOI.md` §5 : `joursDetailMinute` = 7, `joursPresence` = 1, `joursEvenements` = 3, `joursReleves` = 3**, ce qui concorde avec l'état observé le 30/11 (A0) ; le « 14 » du 02/12 n'a pas de clé correspondante dans cette liste (à lever : peut-être l'ancien défaut de `joursDetailMinute`). **À confirmer dans `config.json`, dont la lecture est refusée ici** (ces valeurs diffèrent des défauts du code, 14, 21, 60 et 30, donc elles doivent y être écrites). Pas de passage à 3 j ni à 2 j | 02/12, 04/12 | 04/12 | §0, §8 |
| Données | Récupération quotidienne : `recover_daily_processing(1)`, alignée sur la rétention des présences | 02/12 | 02/12 | §0 |
| Données | Fidélité du chat : dès 200 viewers actifs, comparée aux 8 voisines de taille (sinon le réseau), écran et rapport mensuel ; partants distincts | 25/11-27/11, 02/12 | 02/12 | §0, §13 |
| Données | Décisions de `CALCULS.md` §4 ; « Heures avec messages » ; minimum de 30 moments pour le bilan des raids | 27/11, 29/11 | 02/12 | §0 |
| Données | Lecture protégée par `board_ok()` ; jamais `using (true)` | 25/11 | 02/12 | §15, `CONFORMITE.md` |
| Collecte | Raids par l'IRC ; pas d'alerte pendant les pubs ; pseudos hachés, aucun texte stocké | 25/11 | 02/12 | §3, `CLAUDE.md` |
| Collecte | `collecteur.mjs` fait foi ; la copie `collecteur/` est reportée à chaque version (alignée en 1.6.14 le 30/11) | 25/11, refait le 30/11 | 02/12 | `CLAUDE.md`, `DOCKER.md` |
| Outils | `ui-ux-pro-max` seul skill de design (Impeccable retiré), suggestions, `DESIGN.md` prime ; Higgsfield pour la 3D (Spline retiré le 04/12), devis avant génération ; conseils d'outils = avis légitimes ; Playwright MCP à version fixée | 25/11, 26/11, 04/12 | 04/12 | §16, `DOSSIER-C2…` §12 |
| Outils | Un seul agent `orchestrateur` (routage, idées, plans) ; hooks de rappel sans skill | 26/11 | 02/12 | `orchestrateur.md` |
| Outils | Modèle et effort choisis par l'orchestrateur, délégation d'office (barème §7 validé) ; Haiku par défaut en session ; auto-compact coupé | 25/11, 27/11, 02/12 | 02/12 | §7 |
| Outils | Agents : tâches ciblées, fichiers réservés, jamais deux chantiers en parallèle | 26/11, 01/12 | 02/12 | `orchestrateur.md` |
| Outils | Refus de lecture versionnés ; `git push` et `gh pr create` en local | 25/11 | 02/12 | `.claude/settings.json` |
| Design | **Titres de pages** : Quantico Bold (OFL 1.1) en bloc laqué, grande initiale et petites capitales, **sans contour**, face cyan unie #75DFF5, bords indigo #3A22A8, reflets discrets, **alignés à gauche**, jamais sur la Carte. Refusés le 04/12 : versions avec contour, couleurs inversées ; Varsity écartée (droits non établis) | 04/12 | 04/12 | `DESIGN.md` §3, `IDEES.md` |
| Design | **Logo « Overlap »** à créer à part ; la marque écrite dans la police des titres n'est pas placée. **Tranché le 05/12, sur références : piste A, deux orbes irisés qui se chevauchent** ; centré en haut de l'accueil et des pages, **sauf la Carte** ; symbole et mot « Overlap », symbole seul en petit ; **capitales espacées permises pour le logo seulement** ; couleurs de `DESIGN.md` (pas de bleu dominant). Références : dossier `Desktop\hugo\SCREEN\logo` (logo) et vidéo « Cosmos » sur Dribbble (intro). Prototype d'abord (D7), rien de lancé | 03/12, 05/12 | 05/12 | `IDEES.md` |
| Design | **Intro d'accueil (D8), cadre du 05/12** : 4 secondes ; caméra lente le long d'un horizon de planète, moment fort : les deux orbes se rejoignent et le logo apparaît. Prototype isolé d'abord | 05/12 | 05/12 | `IDEES.md` |
| Pilotage | Pour un style visuel : demander des références avant de prototyper (leçon du chantier B3D) | 03/12 | 03/12 | `IDEES.md`, mémoire |
| Pilotage | Niveaux N0 à N3 ; Supabase en direct, même en lecture = N2 (accord explicite) ; écriture, déploiement, irréversible = N3 | 26/11, 01/12 | 02/12 | `orchestrateur.md` |
| Pilotage | Fusion des PR autorisée en permanence ; pas de commit direct sur `main`, pas de `git push --force` | 26/11 | 02/12 | `orchestrateur.md` |
| Pilotage | Un chantier à la fois, lancé sur « lance » (N3 pour le périmètre du plan) ; « je te laisse décider » = trancher et noter | 26/11, 27/11, 01/12 | 02/12 | §0, mémoire |
| Pilotage | Une modification du tableau de bord = un numéro de version ; `npm run build` après toute modification de `app/src` | 25/11, 26/11 | 02/12 | `CLAUDE.md` |
| Pilotage | Comptes rendus : « lance ceci dans <chemin> : » et bloc de statut en trois lignes | 26/11 | 02/12 | mémoire, `orchestrateur.md` |
| Écartées | Sponsors, deals, brand safety, démographie ; découverte pour marques ; prédiction à 90 j ; tuyaux A→B→C (C3) ; tout dans la Vue d'ensemble ; raids de toute la plateforme ; machine à énergie ; Carte en Three.js maintenant ; 6e forme à anneau ; deux modes Agence et Streamer ; indice de santé du chat | 25/11-29/11 | 02/12 | §11, `IDEES.md` |
| Données | **Vue d'ensemble sur les rollups (04/12)** : Activité et Participation, sur 7 jours, 30 jours et Tout, lues dans les rollups quotidiens (participation validée par l'utilisateur) ; recoupements, trajets, modération et courbes par minute restent au brut, en attente de choix (§0) | 04/12 | 04/12 | §0, `CHANGELOG.md` 2.0.29 et 2.0.30 |

| Données | **Tranché le 04/12 (transmis par la session coordinatrice)** : recoupements de la Vue d'ensemble sur une période = **« personnes-jours »** lus dans `daily_overlap_matrix`, libellé sans « distinctes » ; **pas d'estimation HyperLogLog, §4 n'est pas rouvert** ; prototype HyperLogLog **non lancé** ; trajets : passages par jour, jamais « personnes distinctes » ; modération : **rollup quotidien décidé, planifié en lot B, pas encore exécuté** | 04/12 | 04/12 | `IDEES.md` (« Chantier Vue d'ensemble sur les rollups ») |

**À trancher (utilisateur)** : courbes par minute au-delà de 7 jours (écartées par moi, à confirmer si le besoin revient) ; confirmation de la rétention dans `config.json`. Les recoupements et la modération sont tranchés (ligne ci-dessus). Avant le 04/12 : rien. Q1 (calendrier), Q2 (intro refaite en Bubble 3D) et Q3 (planètes R5 gardées, Y2K prototypée ensuite) sont tranchées le 02/12 par l'utilisateur ; Q4 (convention des lueurs) et Q5 (barres mobiles lues comme des corrections de défauts) le sont aussi, et inscrites dans `DESIGN.md` §7 et §10.

### Décisions du 08/12/2026 (audit complet)

Audit complet du 08/12 (5 domaines en lecture seule, synthèse : 28 constats, 0 critique, 5 hautes). Rapports hors dépôt (dépôt public) : `C:/Users/User/Documents/overlap-archives/audit-2026-12-08/`. L'utilisateur suit les recommandations, sauf D5.

| Réf. | Décision |
|---|---|
| D1 | Rétention : aligner partout les défauts sur 7, 1, 3, 3 jours (minutes, présences, événements, relevés) et corriger le texte de l'alerte de stockage. Le choix du stockage (palier, compactage des rollups, durées de `words` et `ecoute`) se fait après la mesure des tables (D8). |
| D2 | Horaires de présence : arrondis à la minute à l'ingestion, après vérification en lecture seule que `build_lives` n'a pas besoin de la milliseconde. Le sel quotidien reste écarté. |
| D3 | Table `words` : filtrée à l'ingestion (adresses, mélanges lettres-chiffres, mots rares) et citée dans `CONFORMITE.md` §1. |
| D4 | Code du tableau : 16 caractères au moins, après vérification que le code en service les a. |
| D5 | **`control-center/` gardé** comme tableau de bord de suivi du projet (choix de l'utilisateur, contre la recommandation d'archiver). C'est une **vue dérivée** : `SUIVI.md` et `IDEES.md` font foi ; l'orchestrateur met le registre à jour dans la même PR que `SUIVI.md`. Lancement réservé à la machine (`--bind 127.0.0.1`, dossier `control-center/` seul). Le dossier `audit/` (édition 0.1 du 06/12) est archivé le 09/12 (CC1) : spécification déplacée dans `control-center/SPECIFICATIONS.md`, reste dans `archives/audit-control-center-2026-12-06/`. |
| D6 | CI GitHub Actions (`npm ci`, `tsc`, `npm test`, test de fumée de la Carte, numéro de version) et protection de `main` (PR et CI verte exigées), compatible avec l'autorisation permanente de fusion. |
| D7 | Ménage des branches et worktrees par un script que l'utilisateur lance (`b3d-9` et `lot4a-hero` gardés). |
| D8 | Accord pour une séance de lecture seule sur la base de production (transaction `read only`, `statement_timeout`, sans `query_logs`) : droits, politiques, fonctions, cron, tailles des tables, `daily_processing_status`. Le test d'en-têtes par RPC demande un accord à part. |

## 5. Décisions remplacées ou obsolètes (historique)

| Décision | Origine | Statut | Raison |
|---|---|---|---|
| Titres de pages en Leckerli One (« Rosters » avec le « o » de la police) | 03/12 | Remplacée | Quantico Bold sans contour (04/12) ; images `c1-*` gardées dans le dépôt |
| Spline pour la 3D à côté de Higgsfield ; skill `react-three-fiber` actif | 25/11, 26/11 | Remplacées | Retirés le 04/12 (clôture du dossier C2) : aucun usage dans l'application |
| Ciel sur toutes les pages sauf la Carte | 25/11 (#44) | Remplacée | Ciel partout, bande sombre sur les pages claires (02/12) |
| Deux niveaux de lueur ; « une lueur n'est jamais décorative » | 25/11 | Remplacées | Retirée de `DESIGN.md` par la charte du 30/11 (constat acté le 02/12) ; « glow maîtrisé » de `DESIGN.md` §7, avec sa convention de mise en œuvre (Q4, 02/12) |
| Panneaux « console » translucides | 25/11 | Remplacée | Cartes Y2K, Dark Cosmic ou feuille claire (C0, 02/12) |
| Identité sombre monochrome « L'Observatoire » | avant le 30/11 | Remplacée | Y2K DREAMSCAPE (30/11) |
| Téléphone hors usage | avant le 25/11 | Remplacée | `DESIGN.md` §10 (02/12) |
| Planètes peintes sans photo ; photo en pin's ; mosaïque à facettes avec photo au survol | 25/11, 26/11 | Remplacées | R5 B2 (27/11) |
| Carte : « rien à changer » (critique n°7) | 25/11 | Remplacée | C1, C2, C3 validés (02/12) |
| Légende de la Carte dans l'aide | 27/11 | Remplacée | C1 : sur la carte, repliée (02/12) |
| Bandeau défilant des raids | 27/11 | Remplacée | O1 : liste fixe dans le haut de page (02/12) |
| Rétention recommandée 2, 1, 2, 2 | 1.6.11 | Remplacée | « On reste sur 7 et 14 jours » (propos du 02/12, correspondance avec `config.json` à confirmer) |
| Copie `collecteur/` non touchée tant que le VPS est de côté | 25/11 | Remplacée | Alignée sur la 1.6.14, reportée à chaque version (30/11) |
| Supabase : lecture libre, écriture sur « oui » | 26/11 | Remplacée | N2 : même la lecture en direct demande un accord (01/12) |
| Vue d'ensemble, critique n°7 (points non retenus) | 25/11 | Obsolète | Outil retiré, page refaite par la maquette C0 01 |
| Valeurs réelles de `config.json` à confirmer | 24/11 | Remplacée en partie | Relevées le 30/11 par A0 (1, 7, 3, 3 j) ; confirmation exacte de `config.json` toujours à faire |
| Spec Dockerfile du plan V2 ; Sticky-Factor à déployer ; ordre de fusion #20 à #24 ; skills Vercel à archiver ; `.hallmark` à ignorer | 25/11, 26/11 | Obsolètes | Faits |

Ce qui attend aujourd'hui l'utilisateur est dans le §0.

## 6. Vérifications à refaire

- **Tableau de bord 2.0.29 à 2.0.31 (PR #153 fusionnée ; journées du 01 au 03/12 remplies)** : comparer à l'écran, sur les vraies données, les chiffres de Participation sur 7 jours (journée du 04/12 bien ajoutée au calcul de nuit du 05/12).
- **Lot B (05/12)** : « Modération du chat » à regarder sur les vraies données ; contrôle de nuit du 06/12.
- **Tableau de bord 2.0.43 à 2.0.45** : à regarder sur les vraies données et sur un vrai téléphone.
- **Journaux Supabase** : graphique d'usage des 06 et 07/12.
- **Tableau de bord 2.0.28** : titres et Vue d'ensemble sur un vrai téléphone, un écran à fort ratio de pixels, Firefox ou Safari, avec les vraies données.
- **Collecteur** : pastille « Collecteur en ligne » à regarder à la reprise (relance automatique jamais éprouvée après la mort du processus).
- **Chaque matin, après 03 h 40 UTC** : `select d, count(*) from daily_overlap_matrix group by d order by d;` doit gagner une journée par nuit. Les crons se lisent dans `cron.job_run_details`.
- **Historique 30 jours** : à juger quand 7 journées sont agrégées (vers le 30/11). **90 jours** : pas avant environ 90 jours de données ; on ne peut vérifier que la cohérence des totaux.
- **Phase 3 (Top des chaînes, communautés investies)** : le rendu réel n'a pas été vu, les données de démo sont vides. À regarder dans votre navigateur (#22 est fusionnée).
- **Alertes de rythme** : vers le 8/12 (14 journées agrégées), vérifier que les alertes sont plausibles et ajuster `lib/rhythm.ts`.
- **Stockage** : 260 Mo le 30/11 après le ménage des index (345 Mo avant). Alerte à 400 Mo. Si les index regonflent, refaire `reindex table concurrently` sur `presence`.
- **Carte des migrations** : vérifier que l'onglet Flux l'affiche avec le bon code et que le Sankey est inchangé. Vers le 8/12, juger sur 14 journées : si elle ne dit rien de plus que le Sankey, la retirer (critère de `IDEES.md`).
- **Intro d'accueil** : fluidité avec le tableau de bord qui charge dessous, et cas réel avec des chaînes en direct.

## 6 bis. Écart base / schema.sql et suites des rollups (ouvert)

Détails des points ouverts, repris mot pour mot de l'ancien §0 (04/12), sauf le lot M, réécrit après son alignement ; « ci-dessus », « plus bas » ou « §0 » y renvoient à `archives/suivi-historique.md`.

### Écart base / `schema.sql` (lot M)

- **Constat (04/12)** : la base portait depuis le 30/11 une limite des essais du code (`docs/SECURITE-SUPABASE-2026-11-30.md`) absente de `schema.sql` : un rejeu complet aurait échoué sur le type de retour de `check_board_code` et, sinon, retiré la protection.
- **Lot M, fait le 04/12 : le fichier a rejoint la base ; rien n'a été changé en base** (relevé en lecture seule, transactions `read only`, catalogues seulement). Écrits dans `schema.sql` : table `board_code_attempts` (RLS sans politique, propriétaire seul), `record_board_code_attempt`, `check_board_code` (booléen ; supprimée puis recréée seulement si l'ancienne version `void` est là), `board_ok`, `add_channels`, `remove_channels`, et **`flows_by_day`, qui différait aussi** (vérification par `check_board_code`, dates nulles ou inversées : zéro ligne). Droits repris : `authenticated` n'exécute plus `board_ok`, `add_channels`, `remove_channels`, `flows_by_day` ; `check_board_code` et `record_board_code_attempt` réservées au propriétaire. `set_board_code` était déjà identique (corps et droits). Les corps repris sont à l'octet près, sur une ligne : les reformater change leur empreinte.
- **Empreintes** `md5(prosrc sans CR)`, identiques entre une base construite par le fichier et la production : `add_channels` `e77aa882602072a8e653e257dec77770`, `board_ok` `9768bdfdc553d24df8d353c4f34806f6`, `check_board_code` `63ffd5534f2f58af6f7240f63a35468f`, `flows_by_day` `0b346b8e04b2a37a988435c81372ba49`, `record_board_code_attempt` `69a29377075733054b8feed6d59a4c05`, `remove_channels` `741e626dd0ea9d91360690badf454a15`, `set_board_code` `3ef833679e662a55d0cb31ee91b14f27`.
- **Autres écarts cités, vérifiés, non modifiés** : `recover_daily_processing` est dans `schema.sql` ; le corps diffère par les commentaires et les blancs seulement (sans eux, même empreinte `52409e76355e25ce2f374d620ba660e7`) ; sur une base Supabase neuve, `service_role` pourrait aussi l'exécuter (en production : propriétaire seul ; un rejeu ne change pas les droits existants). `add_streamers_batch` reste hors du fichier (historique, voulu) ; corps en base identique à `archives/migrations/schema_phase2_indexes.sql`.
- **Essais (PostgreSQL en mémoire, PGlite, données fictives, 69 vérifications)** : base neuve (droits par défaut d'un projet neuf et droits relevés en production), ancienne définition, production reconstituée (schéma de `61dacbd` plus la couche relevée) ; au moins deux rejeux chacune, données conservées ; bon code accepté, mauvais code refusé sans ligne lue, blocage de 30 minutes au 10e échec ; aucun droit sur la table pour les clés de l'API. `scripts/rejeu-partiel-moderation.sql` passe toujours sans toucher la sécurité ; l'essai du lot B repasse (48 vérifications) avec sa référence ramenée avant le lot B.
- **Non vérifié** : aucun rejeu réel en production ni sur un vrai projet Supabase ; le moteur d'essai n'est pas la version de production (PostgreSQL 17) ; seuls les objets nommés ci-dessus ont été comparés à la base (un rejeu complet appliquerait aussi le lot B et tout autre écart non recherché) ; les droits par défaut du schéma `public`, resserrés en production, ne sont pas écrits dans le fichier ; en-têtes réellement transmis par Supabase ; tâches cron non relues ; relecture `overlap-supabase-auditor` non faite.
- **Faiblesses de la base, reproduites telles quelles, à arbitrer** : (a) seuls les échecs d'`add_channels` et de `remove_channels` sont comptés : les vérifications faites par la lecture (en-tête, `flows_by_day`) ne le sont pas, la protection est donc partielle et la lecture repose sur la solidité du code (le collecteur en génère un aléatoire de 16 caractères s'il n'y en a pas ; `config.json` non lu) ; (b) sans aucun en-tête d'adresse, le blocage est enregistré sous une clé que la lecture ne cherche pas (reproduit en local ; effet en production non vérifié) ; (c) l'empreinte d'adresse n'est pas salée et la table n'est pas purgée par `cleanup()` ; `CONFORMITE.md` ne la mentionne pas.
- **Défaut du tableau de bord, corrigé en 2.0.39 (branche `fix-chaines-code`)** : `add_channels` et `remove_channels` renvoient 0 sans erreur sur mauvais code ou adresse bloquée, et `addChans`, `removeChan` et `saveChanList` annonçaient la réussite. Désormais (`cloudEditChans`, `app/src/legacy/legacy.js`) : `board_ok` est demandé avant d'écrire (refus : aucune écriture, aucun essai compté) ; le message vient de la liste `channels` relue avant et après ; la liste locale revient à celle de la base ; le message de synchro nomme le code refusé ou l'adresse bloquée et déclenche « Code du tableau refusé ». **Vérifié** : le vrai `legacy.js` (avant et après) contre une base simulée (bon et mauvais code, adresse bloquée, base sans `board_ok`, réseau coupé, chaîne déjà suivie ou absente, liste pleine, `saveChanList`), `npm run build`, une capture Chrome du refus. **Non vérifié** : la vraie base et ses en-têtes ; le blocage sans en-tête d'adresse (point b) donne seulement « la base n'a rien changé et n'en donne pas la raison ». Le collecteur n'appelle que `set_board_code` : rien à signaler.

Voir aussi `docs/SECURITE-SUPABASE-2026-11-30.md`.

### Rollups : état de la base, retour arrière, limites

- **Contrôle en lecture seule de la base, accord de l'utilisateur (12:24 Paris, transactions `read only`)** : 03/12 agrégé (83 lignes, `live_*` et `kind_*` remplis), les trois crons de la nuit réussis ; **02 et 03/12 : aucun écart sur 167 lignes** entre le rollup et un recalcul du détail brut avec la règle de `participation()` (relevés, viewers, minutes, auteurs, messages, types) ; zackrawrr et hasanabi identiques. Le rendu à l'écran sur les vraies données n'a pas été vu.
- **Deux défauts trouvés** : (a) « actifs de la période » comptés sur toute la fenêtre alors que la participation commence au 01/12 (7 j : 55 chaînes sur 56, gonflement médian 47 %, 90e centile 121 %) ; (b) la protection `7c2407f` ne couvrait pas une journée à moitié purgée. **01/12 sans doute partiel en base** (déduit : 82 % des messages comptés en live contre 97 et 95 % ; environ les 3 premières heures déjà purgées au remplissage) : non rattrapable, laissé tel quel.
- **Base à jour pour 2.0.31 : `build_daily_participation` et `run_daily_overlap_rollup` remplacées en production le 04/12 sur « oui pour remplacer ces deux fonctions seulement »** (projet `twitch-overlap`, migration `participation_journees_entamees_2_0_31`, rien d'autre). Avant : clé primaire `(d, c)` et rétention annoncée (relevés 3, minutes 7, présences 1, événements 3) vérifiées ; code en base identique à celui de `e47d5bb`, commentaires à part. Après (lecture seule) : corps des deux fonctions identiques à `schema.sql` de `61dacbd` (empreintes), droits, réglages et crons inchangés, valeurs des 01 au 03/12 inchangées ; la nouvelle garde refuserait de réécrire les `live_*` du 01/12. Retour arrière : `C:/Users/User/Documents/overlap-archives/2026-12-04-fonctions/retour-arriere.sql` (non essayé). **Aucune des deux fonctions n'a été exécutée en production** : premier passage au calcul de nuit du 05/12 (**réussi**, voir §0) à 03:30 UTC. La rétention annoncée par le collecteur confirme 7, 1, 3, 3 (§4), `config.json` non lu.
- **Limites connues** : trou au milieu de la plage non retranché ; entre le rollup (03:30 UTC) et les esquisses (03:40 UTC), les actifs peuvent manquer la veille jusqu'au rechargement ; `live_*` null pour une première journée d'installation, après un long arrêt ou avec une rétention de 1 jour ; cas non détecté : journée jamais calculée et entamée avec résidus et durée rallongée ; hors périmètre : si les présences durent plus que relevés ou minutes, un recalcul écrase encore `minutes_live`, pic et moyenne de viewers.
- **Non traités** : 24 au 30/11 (pas de relevés, donc `live_*` null ; des mots existent pour ces jours mais je n'ai pas lancé la fonction, hors de la liste demandée : `kind_*` y reste null).
- **Écarts visibles ou connus** : (a) l'en-tête de période (`periodInfo`, `legacy.js` ligne 2504) affiche toujours la plage brute (« Du … (N jours) », bornée par les présences gardées, soit environ 2 jours) alors que Activité et Participation couvrent 7 jours ou plus : incohérence à traiter ; (b) sur ces fenêtres, la pastille « chat limité » disparaît et la participation porte sur les jours terminés (aujourd'hui exclu) ; (c) recoupements, trajets, modération et courbes par minute restent au brut ; (d) l'étiquette de plage de chaque chiffre dit la vérité, pas l'en-tête.
- **À confirmer** : la rétention (7, 1, 3, 3, voir §4) contre `config.json`, dont la lecture est refusée ici ; collecteur non recontrôlé depuis le 02/12.

### Autres détails ouverts

- Limites : la colonne de commandes (372 à 412 px) dépasse la zone réservée par le moteur (286 à 324 px) ; légende dépliée à la première visite sur des planètes à 1024. Couture du ciel corrigée en 2.0.38 (hauteur de `.radar` fixée au montage).
- **`period_reach` et la limite de 30 (corrigé en 2.0.41)** : le SQL ne lit que `chans[1:30]` (inchangé). L'écran et le rapport mensuel lisent les tailles par lots de 30 (`app/src/lib/reach.ts`) ; la réunion ne se recompose pas par lots, donc un Net Reach de plus de 30 chaînes reste partiel et annoncé.
- **À contrôler après le prochain passage de 04:00 UTC (02/12, soit 05:00 à Paris ; la table s'arrêtait alors au 30/11)** : `daily_processing_status` doit gagner la ligne du 01/12, avec un statut cohérent et sans `source_missing` à tort.
- **Vérifié** : tâche créée (état Ready, répétition PT5M, code 0), déclenchée à la main pendant que le collecteur tournait : toujours un seul processus, même PID. **Non vérifié** : la relance réelle après la mort du processus (il aurait fallu l'arrêter, donc créer un nouveau trou ; elle doit se produire sous 5 minutes) et le démarrage après un redémarrage de Windows. **Retour arrière** : `schtasks /Delete /TN "TwitchOverlapCollecteur" /F` et suppression du `.vbs` du dossier Démarrage.
- **Données des 23 et 24/11 probablement gonflées** (deux écoutes en même temps ; messages, mots, emotes, passages ; `CALCULS.md`).
- **Erreur 401 toujours non identifiée** : candidat, un jeton Twitch expiré gardé dans les réglages du navigateur (`api.twitch.tv/helix/users`), à confirmer dans l’onglet Réseau.
- (2) `raid_events` contient **47 doublons** sur 365 lignes (même paire, même nombre de viewers, souvent à 1 ms), entre le 23/11 et le 25/11 à 16 h 07, aucun ensuite, cause non cherchée. Le bloc des raids les écarte à l'affichage, mais la part « raid » des passages (`daily_switches_rollup`, Flux et carte des migrations) additionne les viewers des raids : elle peut être **surestimée sur ces jours-là**. Rien n'a été modifié en base. (45 raids en double supprimés le 30/11.)
- À surveiller : le rang ajoute 0,15 à 0,2 s à chaque rendu de « Par chaîne » (mesure sur volume fictif). Vu au passage, non corrigé : fil d'Ariane tronqué à 1024 px, barre « Période » qui dépasse de 1 px à 320 px, titre du chevauchement parfois seul en bas de page dans le PDF mensuel.
- Vu au passage, antérieur et non corrigé : boutons PDF et CSV des rosters qui débordent à 1024 px.
- Restent à contrôler : lives du soir ajoutés par le calcul de nuit (lecture seule, le 28/11) et début et fin d’un live réel (utilisateur). Avant un premier client : `CLOUD_OPTIONAL`, `schema.sql` sur base neuve. Vu à 390 px : barres du bloc raid très courtes (défaut mobile à corriger, `DESIGN.md` §10). (Relu le 04/12 : `CLOUD_OPTIONAL` est utilisé dans `legacy.js` ; `schema.sql` passe sur base neuve en mémoire depuis P4, jamais essayé sur un vrai projet neuf.)

## 7. Modèles, effort et tokens

Ce qui compte : un modèle par type de tâche, un effort par difficulté, un chantier à la fois.

L'effort suit la difficulté et le risque de chaque tâche, pas seulement le modèle (demande de l'utilisateur, 27/11). On part du niveau le plus bas raisonnable, on ne monte que si le résultat ne suffit pas, et chaque choix est annoncé en une ligne avec sa raison. Un fork garde l'effort de la session.

| Tâche | Modèle | Effort |
|---|---|---|
| Lire, chercher, répondre, petite retouche (un texte, une valeur) | Haiku 5.5 | low |
| La même chose sur plusieurs fichiers, mise à jour de documents | Haiku 5.5 | medium |
| Code cadré : affichage, rangement, démo | Sonnet 5.5 | medium |
| Code risqué : calculs, `schema.sql`, `legacy.js`, moteur de la Carte | Sonnet 5.5 | high |
| Décider d'un design, critiquer une page, refactoriser un gros fichier | Opus 5.5 | high |
| Problème resté sans solution après un essai | Opus 5.5 | xhigh ; max seulement en dernier recours |

**Ce qui coûte le plus cher ici**
- L'effort `max` : beaucoup de réflexion à chaque réponse.
- Les relectures de design en sous-agent : à la demande seulement (`ui-ux-pro-max` se lit comme un outil, sans agent).
- Les sous-agents en général : chacun repart de zéro et relit le contexte.
- Les gros fichiers : `legacy.js` (2 562 lignes, 229 Ko), `map.tsx` (38 Ko), `legacy.css` (31 Ko), `demo.ts` (30 Ko).
- `/fast` : peut faire basculer la session sur Opus si le modèle courant ne le prend pas en charge.

**Réflexes** (27/11 : c'est l'orchestrateur qui les applique, pas l'utilisateur)
1. Un chantier à la fois ; chaque tâche dans un sous-agent au modèle du tableau, donc avec un contexte neuf.
2. La session principale garde les comptes rendus, pas les gros fichiers.
3. `/clear` seulement quand l'orchestrateur le demande. `/compact` automatique : réglage « Auto-compact » de `/config` (désactivé au 27/11, au choix de l'utilisateur).
4. `/cost` pour le coût d'une session, `/context` pour voir ce qui remplit la fenêtre.
5. Agent du projet : `orchestrateur` en session (les gabarits inutilisés sont dans `archives/outils-claude/`).

**Réglages actuels**
- Session d'orchestration (`lancer-orchestrateur.bat`, agent `orchestrateur`) : Sonnet 5.5. Le design part en sous-agent Opus 5.5.
- Défaut : Haiku 5.5 (choisi le 25/11 pour les nouvelles sessions). Bon pour les lectures et les petites retouches. Pour le code de l'application, Sonnet est le minimum conseillé.
- `.claude/settings.json` refuse la lecture des fichiers générés (`twitch-overlap*.html`), des journaux, des lockfiles, de `config.json` et des `node_modules`.
- Piste à tester avant d'appliquer : `skillOverrides` (valeur `name-only`) pour alléger la liste des skills chargée à chaque session.

## 8. Rétention et données

- **Défauts uniques depuis le collecteur 1.6.15** (décision D1 du 08/12, §4 ; 7, 1, 3, 3 confirmé le 09/12) : détail minute 7 j, présences 1 j, événements 3 j, relevés 3 j, dans `collecteur.mjs`, la copie `collecteur/`, `config.exemple.json` et les paramètres de `cleanup()` (`schema.sql`, pas à rejouer : le collecteur passe ses quatre durées). Avant : 14, 21, 60 et 30 j. La recommandation 2, 1, 2 et 2 j de la 1.6.11 est abandonnée (elle réduit la période « 7 jours » à 2 jours).
- **Valeurs en place au 30/11 d'après A0** (relevées par `collector_status`) : présences 1 j, minutes 7 j, événements 3 j, relevés 3 j. Lecture directe de `config.json` refusée ici : à confirmer par le propriétaire du dossier.
- Les brutes `switches` suivent la présence.
- `cleanup()` ne supprime pas les rollups quotidiens (`daily_*`) : c'est ce qui permet l'historique sur 30 et 90 jours.
- Paliers : alerte du collecteur au-delà de 400 Mo ; palier gratuit Supabase à 500 Mo. Depuis la 1.6.15, l'alerte renvoie à `LISEZMOI.md` §5 (moins de chaînes, index gonflés, offre payante) et ne conseille plus de baisser `joursPresence`.

## 9. Méthode de vérification

- **Mise en page** (testée le 25/11, après `npm run build` dans `app/`) : capture du fichier construit, sans données.
  `chrome.exe --headless=new --disable-gpu --hide-scrollbars --window-size=1440,1000 --virtual-time-budget=6000 --screenshot=<png> "file:///C:/Users/User/Documents/twitch-collecteur/twitch-overlap.html"`
  Attention (04/12) : avec `--screenshot`, la page peut être mise en page sur une hauteur plus petite que la photo ; une bande en bas de la Carte peut venir de la méthode, à confirmer par le protocole DevTools.
  Puis lire le PNG avec l'outil Read. Sans base, la page affiche « Les données n'arrivent pas » après environ 10 s : c'est normal.
- **Données fictives** : `?demo` n'existe que dans le serveur de développement (`import.meta.env.DEV`, voir `app/src/main.tsx`). Lancer `npm run dev` dans `app/`, puis capturer `http://localhost:5173/?demo` (ou `?demo=<onglet>`). Vérifié le 26/11 : le skill `/verifier` enchaîne build, diff et captures sur le serveur de développement.
- Limites : pas de données réelles (la configuration vit dans le navigateur de l'utilisateur). Le navigateur intégré ne déroule pas les animations (`requestAnimationFrame`) : préférer la capture Chrome.

## 10. Journal

- **05/12** (détail repris mot pour mot de l'ancien §0 ; l'état à jour est au §0) :
  - Tableau de bord **2.0.42** (PR #163 à #170 et celle du Net Reach : lots A, B, C des rollups, couture du ciel, lot M, correctifs de l'ajout de chaînes, `period_reach` au-delà de 30 chaînes, Net Reach sans les chaînes retirées). Collecteur **1.6.14**. Rien n'est déployé ailleurs.
  - **05/12, campagne design puis audit complet** : plan D0 à D9 dans `IDEES.md`, butoir 20/12, rien de lancé ; références du logo et de l'intro reçues, piste de logo A choisie (§4). Ordre : D7 reste après D6 sauf demande de l'avancer après D0.
  - **Réglages** : le 05/12 à 00:23, la liste `deny` de `.claude/settings.json` a été vidée dans le dossier principal (non commité). Rétablie vers 00:30 par l'utilisateur (`git checkout`), contrôlée : 9 refus présents. **Modification faite par l'utilisateur lui-même** (confirmé le 05/12) : rien à chercher, ni l'agent ni la session en cause.
  - **Le 05/12, « lance les chantiers prêts à lancer un par un »** : `period_reach`, contrôle de nuit (programmé à 05 h 07 dans la session, lecture seule ; relevé « avant » dans `overlap-archives/2026-12-04-fonctions/releve-avant-nuit-05-12.txt`), puis lot B.
  - **05/12, « lance le point 3, 4 et 5 à la suite »** : Net Reach corrigé, base réindexée, D0 fait (`captures-c0/d0/ETAT-DES-LIEUX.md`, captures hors dépôt ; liste fermée validée). **D1 fait et fusionné (tableau de bord 2.0.43, PR #174)** ; démo seulement. Tranché le 05/12 : légende repliée à la première visite partout ; PDF mensuel à 6 ou 7 chaînes sur 3 pages accepté. **D2 (« D2 sur ma charte ») : maquettes prêtes** (`app/src/dev/d2-composants/maquettes.html`, branche `d2-maquettes` ; captures hors dépôt `2026-12-05-d2/`), **choix de l'utilisateur le 05/12** : sélecteur de période, échelle de boutons, puces et bouton « i » : **on reste avec l'existant** ; cartes (chiffre, liste classée, tableau), états vide, erreur, chargement et badge unique de direct : **variante A, sobre mat opaque** ; notes de méthode : **texte laissé sur les étoiles** (lecture : l'existant). **Appliqué en 2.0.44 et validé par l'utilisateur le 05/12** (PR #176 ; vérifié en démo seulement par les agents). Tranché : boutons secondaires gardés tels quels ; voiles à la couleur des chaînes retirés ; « Réessayer » sur les erreurs qui n'en ont pas : plus tard. Écart assumé à signaler : les cibles de 48 px sur mobile (02/12) ne sont pas atteintes par ces contrôles. Attention : Tailwind lit ce HTML (voir son `LISEZMOI.md`). L'échéance du 8/12 attend ses données ; **D3 (Par chaîne) appliqué en 2.0.45, PR ouverte, à regarder avant fusion** (choix du 05/12 sur maquettes : sur téléphone, blocs secondaires repliés avec une description sans chiffre ; sur ordinateur, liens « Aller à » seuls ; « Changements de jeu » en liste sur téléphone ; vérifié en démo seulement). À trancher : ordre des blocs sur téléphone, erreur de raid cachée dans un bloc replié. Vu, non corrigé : sur la Vue d'ensemble sur ordinateur, « Aller à » place le titre visé sous l'en-tête. D7, D8 et D9 attendent des choix ; l'audit reste après le design.
  - **Lot B appliqué en base le 05/12 vers 15:45 UTC, lancé par l'utilisateur dans le SQL Editor** (`scripts/rejeu-partiel-moderation.sql`, puis `build_daily_moderation` pour les 03 et 04/12) : `apply_migration` avait été refusé à l'agent par le contrôle d'auto-mode malgré le « vas-y lot B ». **Contrôle en lecture seule** : six colonnes `mod_*` ; empreintes des trois fonctions identiques au script ; droits attendus ; RLS et sept fonctions de sécurité du code inchangées ; anciennes colonnes du 01 au 04/12 inchangées ; **modération des 03 et 04/12 sans écart avec le détail brut** (83 et 76 chaînes ; 209 et 124 bans, 2 878 et 1 406 timeouts, 861 et 439 messages supprimés). Rendu à l'écran sur les vraies données non vu.
  - **Contrôle de nuit du 05/12 réussi** (lecture seule) : calculs de 03:30, 03:40 et 04:00 UTC réussis ; 04/12 agrégé (76 chaînes) sans écart avec le détail sur les minutes et relevés en live et la somme des viewers ; statut du 04/12 complet.
  - Base : **348 → 288 Mo** le 05/12 à 00:01 UTC. Les cinq index de `presence` réindexés un par un (`reindex index concurrently`, « oui réindexe » puis « je t'y autorise une par une ») : 96 → 35 Mo, tous valides, collecte active juste après. Le contrôle d'auto-mode a refusé deux appels avant l'autorisation répétée : une écriture en base (lot B compris) peut être refusée ; ne pas contourner.
  - **Le 04/12, « lance les chantiers restants un par un »** : ordre retenu A, B, C, couture du ciel, M. **Accord N2 donné** : lecture seule de la base `twitch-overlap` pour le lot M et le contrôle de nuit du 05/12 ; aucune écriture.
  - **Pas de rejeu complet de `schema.sql` en production sans « oui » explicite** : la sécurité du code du tableau est alignée dans le fichier (lot M, sur `main`, essais locaux seulement), mais un rejeu réel n'a jamais été essayé, et les objets hors de ce lot n'ont pas été comparés à la base (§6 bis). Les fonctions de 2.0.30, 2.0.31 et 2.0.36 (lot B) sont déjà en base.
  - « Vue d'ensemble sur les rollups » : en pause depuis le 04/12 (refonte reprise), livrée jusqu'à 2.0.31.
  - `lancer-orchestrateur.bat` réparé le 04/12 (PR #162) : redirection `>nul` à la place de `/dev/null` ; double-clic à confirmer par l'utilisateur.
  - Outils : dossier C2 clos le 04/12 (`react-three-fiber` et Spline retirés, Playwright MCP fixé à 0.0.86, Supabase inventorié).
  - **05/12, OSOS écarté** : audit en lecture seule fait, système non retenu, document retiré du dépôt sur demande. Plan dans `IDEES.md` (« Design d'abord, étude statistique ensuite ») : ordre design, audit complet, étude statistique validé ; D2 lancé. **Dépôt GitHub public : voulu** (05/12). Restent proposés, non lancés : confirmation avant écriture Supabase, refus de lecture des secrets clients.
  **À lancer sur « lance », un chantier à la fois**
  - **Contrôle du calcul de nuit du 06/12** (03:30 UTC), lecture seule de la base, accord requis (N2) : premier passage en production de la fonction de nuit du lot B ; 05/12 agrégé, `mod_*` remplis, crons réussis.
  - **Lot M livré le 04/12** (sur `main`) : `schema.sql` aligné sur la sécurité en base, rien changé en base. Relecture statique `overlap-supabase-auditor` faite dans la session ; les 7 empreintes (fichier et base) recontrôlées identiques. **Correctif de l'ajout et du retrait de chaînes (2.0.39, sur `main`)** : le tableau de bord ne les annonce plus réussis après un mauvais code ou une adresse bloquée ; vérifié contre une base simulée, pas sur la vraie base (§6 bis). **« Ajouter plusieurs » (2.0.40, PR #169 fusionnée)** : le champ garde ce qui n'a pas été ajouté et le message sous le formulaire nomme les chaînes ; vérifié contre une base simulée (code et Chrome), pas sur la vraie base. **À arbitrer** : les essais du code par la lecture ne sont pas comptés (la solidité repose sur la longueur du code).
  - **Lots A (2.0.35) et C (2.0.37) livrés** (sur `main`), vérifiés en démo seulement. Lot C : paires en « personnes-jours » sur 7 jours, 30 jours et Tout ; trajets et dernier raid restent au brut. **À confirmer par l'utilisateur** : une paire n'est retenue qu'avec au moins une journée à 10 personnes en commun (de petites paires visibles au brut peuvent disparaître).
  - **Lot B (2.0.36) : en base depuis le 05/12** (voir « État »). Retour arrière : `scripts/retour-arriere-moderation.sql`, non essayé en production ; avant le lot, la fonction de nuit avait l'empreinte exacte de celle qu'il remet.
  - **`kind_*` du 24 au 30/11** : à décider (écriture en base).
  - **Couture du ciel de la Carte : corrigée (2.0.38, sur `main`)** : le voile du radar suit la scène quand la fenêtre grandit. Non vérifié à la souris sur un vrai navigateur.
  - **Fin de journée** : D3 fusionnée (PR #178, 2.0.45) ; journaux Supabase analysés ; accès de Perplexity et ChatGPT révoqués.
  - **Soir, « finir les chantiers D3 à D5 avec tes recommandations »** : complément D3 et D5 (2.0.46, PR #180, poussée et fusionnée par l'utilisateur après trois refus du contrôle d'auto-mode), puis « lance D4 : agents, branche, commit, push, PR et fusion autorisés » : D4 écran (2.0.47, PR #181) et graphique de chevauchement (2.0.48, PR #182). Aucun calcul changé, `schema.sql` pas à rejouer. Vérifié en démo et, pour les PDF, sur base factice ; l'orchestrateur a relu les diffs, relancé les builds et regardé une partie des captures.
  - **« Je valide D4 et D5, tu peux lancé D6 »** : D6 en deux agents (pages, puis planète endormie), tableau de bord 2.0.49. Vérifié en démo seulement ; aucun calcul changé, `schema.sql` pas à rejouer.
- **26/11** : documentation nettoyée. `LISEZMOI.md` ne garde que le guide ; l'historique des versions passe dans `CHANGELOG.md`. Les anciens plans (`archives/plan-v2.md.txt`, `archives/phase2-architecture.md`) et l'ancienne copie de la mémoire (`memory/`, liens morts) passent dans `archives/`, sans suppression. La roadmap devient `ROADMAP-COMPLET.txt`. `CLAUDE.md`, `.claude/CLAUDE.md`, `DOCKER.md` et `README.md` (encodé en UTF-16, illisible) sont réécrits ; `app/CLAUDE.md` perd les renvois à des fichiers qui n'existent plus. Ajout de l'agent `orchestrateur` (`.claude/agents/orchestrateur.md`) et du lanceur `lancer-orchestrateur.bat`. Chantier C3 abandonné (§16, `IDEES.md`).
- **26/11 (nuit)** : #53 (carte des migrations), #54 (C3 abandonné), #55 (planètes peintes, justesse), #56 et #57 (hook, `/verifier`), #58 (documentation).
- **26/11 (journée)** : documentation remise à jour, #45 fermée, rapport mensuel aligné sur le seuil de 200 viewers actifs pour la fidélité (#59). Build vérifié ; le rapport n'a pas été relancé sur des données.
- **25/11 (soir)** : #43 (Vue d'ensemble spatiale, constellation) et #44 (ciel sur toutes les pages sauf la Carte) fusionnées sur demande ; règle des lueurs de `DESIGN.md` modifiée. Puis #46 à #52 : skills 3D, `/contremaitre`, page d'accueil, planète partout, intro animée.
- **25/11** : PR #11 à #14 fusionnées (historique 30 et 90 jours, viewers uniques, historique du réseau, accessibilité) ; PR #16 à #19 fusionnées (Carte, Vue d'ensemble, critique n°6). Critiques n°7 : Carte 28/40, Vue d'ensemble 27/40. PR #20, #21, #22 et #24 fusionnées à 11 h 31 UTC sur demande de l'utilisateur, puis #23 (ce suivi). Sticky-Factor : fonction déployée, PR #25 fusionnée. Landing page : PR #26 fusionnée. Puis #27 à #36 : direction agences et streamers, comparaison de chaînes, fidélité (voisines, petites chaînes), alertes de rythme (fonction déployée), son univers, essentiel de Par chaîne, filtre de la Carte par jeu. Hook de build local. Puis #37 à #41 (règle de build, documentation, menu de la Carte et lecture protégée, pastilles retirées) et #42 : kit de validation des agences, `scripts/nouveau-client.mjs` et `scripts/rapport-mensuel.mjs`.
- **24/11** : collecteur 1.6.13 (doublons, PR #3), tableau de bord de nouveau affiché (PR #4), Docker (PR #5), stockage et rollups (PR #6), onglet Flux (PR #7), Net Reach (PR #8), notes de plan (PR #9), export (PR #10).
- **23/11** : Raid Recommender implémenté, build OK.

## 11. Idées pour la suite (lecture de `Prompt.txt`, 25/11)

Le texte décrit un cockpit spatial pour agences, marques et streameurs. La Carte en est déjà la moitié : planètes, taille, liens, système d'une chaîne choisie. Tri fait le 25/11.

**À développer, dans cet ordre** (tout repose sur des données qu'on a déjà) :
1. **Alertes de rythme** (fait, §13) : une chaîne qui stagne ou qui décolle, calculée sur les rollups quotidiens (`daily_streamer_rollup`). À montrer dans la Vue d'ensemble et sur la planète. Il faut d'abord 14 journées agrégées pour que le signal compte (vers le 8/12).
2. **Comparaison de 2 à 4 chaînes côte à côte** (fait, §13) : viewers, messages, fidélité du chat, croissance, recoupement entre elles. N'existe pas encore (les Rosters comparent des groupes, pas des chaînes).
3. **Trajectoire simple** : la tendance sur 30 jours, dite comme une tendance (pente, écart à la moyenne), pas comme une prédiction. À faire quand l'historique a 30 jours (vers le 23/12).
4. **Moins de chiffres au premier regard** : 3 à 5 indicateurs en tête de « Par chaîne », le reste replié. À passer par une critique de design.
5. **Filtres de la Carte par langue et par jeu principal** (le filtre par jeu est fait, §13) : les langues sont déjà connues ; la Carte a déjà des groupes.

**À retenir comme direction, sans l'appliquer tel quel** :
- « Rendre la donnée désirable » : c'est le rôle de la Carte, qui doit rester lisible avant d'être spectaculaire (principe 2 de `PRODUCT.md`). Les anneaux de croissance et les lunes de collabs ne se rajoutent que si la lecture n'en souffre pas, et après un prototype.
- Le mode « agence » rejoint la Client View, abandonnée le 24/11 : il faudrait des rosters côté serveur et une authentification.

**À écarter, faute de données ou contre les principes** :
- **Sponsors, deals, historique de deals, brand safety, audience démographique** : on ne les collecte pas et Twitch ne les donne pas. Un score inventé contredit « honnête sur ses limites ».
- **Découverte pour marques** (« Affiliates ouverts aux deals ») : c'est un produit multi-utilisateurs avec comptes, hors du périmètre actuel (« une seule personne »).
- **Prédiction à 90 jours** : trop de bruit sur des données vieilles de quelques semaines.


## 12. Direction : viser les agences (décidée par l'utilisateur le 25/11)

**Ce qu'on a déjà et que les agences n'ont pas ailleurs** : l'audience réellement unique d'un groupe de chaînes (Net Reach par esquisses HyperLogLog), le chevauchement et la cannibalisation entre créateurs, les flux de viewers entre chaînes, la fidélité du chat, des rapports PDF et CSV. Les sites publics ne donnent pas cela. C'est le point d'entrée.

**Conseil, dans l'ordre**
1. **Valider la demande avant de construire.** Montrer le rapport de roster (PDF) à 3 à 5 agences ou talent managers, avec des données réelles de leurs créateurs, et noter ce qu'ils demandent en plus. Un bon test : « ce rapport vous ferait-il payer ou changer une décision ? » C'est le chantier le moins cher et il évite de bâtir un SaaS sans client.
2. **Commencer en service, pas en SaaS.** Pour un premier client : une base Supabase dédiée (une par agence), son roster, un rapport mensuel livré par vous. Pas de comptes ni de multi-utilisateur au départ : le code actuel reste valable.
3. **Ne passer au multi-utilisateur que sur demande réelle**, avec ce qu'il faut : authentification, rosters côté serveur, une base ou un schéma par client, hébergement 24/24 du collecteur (le VPS mis de côté redevient nécessaire), sauvegardes.

**Blocages à lever avant tout partage** (dans l'état actuel du code)
- **La clé publique lit toutes les tables** : donner l'accès à quelqu'un, c'est lui donner tout. À remplacer par des droits par client (RLS, ou une base par client).
- **Vie privée** : les pseudos sont remplacés par une empreinte avec un sel fixe, ce qui est de la donnée pseudonymisée, pas anonyme. Suivre des chaînes tierces au profit d'un client commercial demande de vérifier le cadre RGPD (base légale, information, durées) avec un juriste.
- **Conditions de Twitch** : relire les conditions du programme développeur sur le stockage, l'agrégation et la redistribution des données avant de vendre un service qui s'appuie dessus.
- **Coûts et limites** : le palier gratuit Supabase (500 Mo) ne tient pas plusieurs clients ; l'API Twitch a des quotas ; un collecteur par client ou une base commune partitionnée.
- **Positionnement** : ne pas promettre ce qu'on ne mesure pas (sponsors, deals, brand safety, démographie). Promettre l'audience unique, la cannibalisation, les flux et la fidélité.

**Effet sur les chantiers** : les alertes de rythme, la comparaison de chaînes et le rapport de roster servent déjà les agences. Les filtres de Carte et la trajectoire aussi. Les comptes et le multi-utilisateur attendent le résultat de l'étape 1.

**État (25/11)** : étape 1 lancée. Le kit est dans `VALIDATION-AGENCES.md` (quoi montrer, préparation du rapport, déroulé d'entretien, grille de suivi, critères de décision). Les rendez-vous restent à prendre par l'utilisateur ; il faut aussi ajouter les chaînes de l'agence et attendre 7 jours de données avant de montrer un rapport. Étape 2 préparée sans rien engager (25/11) : `node scripts/nouveau-client.mjs "Agence" chaine1 chaine2 …` crée `clients/<agence>/` (config avec sel et code du tableau propres au client, roster, copie du collecteur, schéma, `INSTALLATION.md`) ; `node scripts/rapport-mensuel.mjs clients/<agence> [jours]` écrit `rapport.pdf`, `.html` et `.csv` (Net Reach, cannibalisation, détail par chaîne avec évolution, fidélité, alertes de rythme, passages entre chaînes). Testé le 25/11 contre un faux serveur de données fictives, pas contre une vraie base : la création du projet Supabase du client reste à faire à la main et à décider (coût, cadre RGPD). `clients/` est ignoré par git (secrets). L'étape 3 (multi-utilisateur) attend une demande réelle.

**Priorité décidée par l'utilisateur le 25/11** : continuer à améliorer les fonctionnalités et les capacités d'analyse pendant 1 à 2 mois, le temps d'accumuler des données sur une période significative, puis intégrer ces analyses au rapport mensuel et commencer la vraie prospection (fin décembre à janvier). Toute nouvelle analyse se demande si elle doit aussi entrer dans `scripts/rapport-mensuel.mjs` (même rendu que le rapport de roster du tableau de bord, `app/src/components/rosters/roster-report.ts` : les deux copient les mêmes chiffres et le même style, à garder alignés).

### 12 bis. Les streamers, des petits aux gros (précision de l'utilisateur, 25/11)

Les conseils du §12 étaient écrits pour les agences seules : c'était incomplet. Les streamers sont une seconde cible, avec d'autres besoins et d'autres freins.

**Ce qui change selon la taille**
- **Gros et moyens streamers** : se situer face à leurs concurrents directs et à leurs collabs, voir où vont leurs viewers à la fin d'un live, choisir une cible de raid. Déjà couvert : Recommandations de raid, Flux, fidélité du chat, comparaison de chaînes.
- **Petits streamers** : comprendre où ils en sont et quoi améliorer. Ce qui leur parle : rétention (fidélité du chat), part de viewers qui reviennent, distance aux chaînes un cran au-dessus, chaînes proches où chercher des raids. Même base de données, mais lecture simplifiée.

**Trois trous réels**
1. **Seuils trop hauts pour les petites chaînes.** La fidélité du chat exige 200 viewers actifs sur la période (`STICKY_MIN`) et se compare au quart du réseau suivi : une petite chaîne n'a donc aucun score. Les alertes et la trajectoire auront le même défaut. À prévoir : seuils qui s'adaptent à la taille, et une comparaison « chaînes de taille voisine » plutôt qu'avec tout le réseau.
2. **Une vue « mon univers ».** La Carte et Par chaîne montrent les chaînes suivies. Il manque un point d'entrée « ma chaîne » : elle au centre, ses voisines, les chaînes un peu plus grosses, une progression lisible.
3. **Installation impossible pour un non-technicien.** Aujourd'hui, il faut une base Supabase à soi, une clé Twitch et un collecteur qui tourne sur un PC. Un petit streamer n'y arrivera pas. Il faudrait un service hébergé : on entre sa chaîne et quelques chaînes voisines, rien à installer.

**Ordre conseillé (mis à jour)**
1. **Agences d'abord, en service** (§12 : valider la demande, une base par client). Elles tolèrent l'installation, payent, et sont peu nombreuses à servir à la main.
2. **Streamers ensuite, sur un service hébergé**, quand il existe : un collecteur et une base partagés, des droits par utilisateur. C'est le même chantier de fond que le multi-utilisateur des agences (authentification, droits par client, hébergement 24/24, RGPD). Le faire une fois pour les deux cibles.
3. **En attendant**, rendre le produit lisible pour une petite chaîne : seuils adaptés, vue « mon univers ». Cela se code sans attendre l'hébergement et sert aussi aux gros.
4. **Gratuit ou payant** : à décider avec la demande. Les streamers payent peu : l'outil des agences peut financer le service, les streamers en bénéficient en version simple.

## 13. Chantiers du 25/11 après le tri de `Prompt.txt` (tous fusionnés)

| Chantier | Où | Notes |
|---|---|---|
| Comparer 2 à 4 chaînes | Rosters → « Comparer des chaînes » | Audience nette du groupe, doublons, tableau côte à côte, recoupements deux à deux. `?compare=a,b` en démo |
| Fidélité du chat (Sticky-Factor) | Par chaîne → Historique | Score affiché à partir de 200 viewers actifs depuis le 26/11 (#55 ; avant : dès 30, fragile sous 200). Comparée aux 8 chaînes de taille voisine (sinon au réseau). Vert dans le quart haut, ambre dans le quart bas |
| Alertes de rythme | Vue d'ensemble → « Rythme des chaînes » | Écart ≥ 15 % et hors variations habituelles (2 erreurs types), 30 viewers actifs par jour minimum. Il faut 14 journées agrégées : premières alertes vers le 8/12. Seuils dans `app/src/lib/rhythm.ts` |
| Son univers | Par chaîne | Voisines autour de la chaîne, rang par taille, 3 chaînes juste au-dessus. `app/src/lib/universe.ts` |
| L'essentiel de Par chaîne | Par chaîne | 5 indicateurs de tête ; « Communauté et événements » replié (`to2-ch-more`) |
| Filtre par jeu principal | Carte → menu de filtres | Jeu le plus relevé de chaque chaîne sur la période ; 8 jeux proposés ; `cfg.mapGame`. Clic non testé au rendu |
| Page d'accueil | Au premier chargement | Posée par-dessus le tableau de bord (`to2-landing-seen`, `?accueil` la rouvre, jamais en démo) |

**Reste** : trajectoire à 30 jours (vers le 23/12, il faut l'historique) ; comparer le résultat des alertes de rythme aux vraies chaînes quand elles apparaîtront (vers le 8/12) et ajuster les seuils ; critique de design de « Par chaîne » (non lancée, coût) ; essayer le filtre par jeu de la Carte dans un vrai navigateur.
**Piège de fusion** : une PR dont la base est une autre branche déjà fusionnée (#33) est fusionnée dans cette branche, pas dans `main`. Viser `main`, ou fusionner la PR de base en dernier avant de retarder la suivante.

## 14. Reconstruction automatique

Après toute modification de `app/src`, Claude lance `npm run build` dans `app/` (règle de `CLAUDE.md`, PR #37). Un hook git le fait aussi après un `git pull` qui change `app/`, et lance `npm install` si les dépendances changent. Il est versionné dans `scripts/hooks/post-merge` (#56) et s'installe une fois : `Copy-Item "scripts\hooks\post-merge" ".git\hooks\post-merge" -Force`. Installé sur le PC de l'utilisateur le 26/11.

## 15. Chantiers du 25/11 (après-midi), fusionnés (PR #39)

- **Menu de la Carte** : la colonne de filtres est remplacée par un menu façon jeu vidéo (`app/src/components/map/menu.tsx`), ouvert par le bouton « Menu » (touche M), premier bouton de la colonne de droite (pause, globe, zoom, aide) ; le panneau s'ouvre à gauche de cette colonne, l'aide et le menu ne s'ouvrent pas ensemble, et le bouton reste là quand les filtres vident la carte. La carte garde toute sa largeur. Emplacement choisi par l'utilisateur le 25/11 (après un premier essai en haut à gauche). Rubriques : Filtres, Vue (modes, chaînes cochées, groupes), Aller à (recherche), Journal, Outils. Les filtres actifs sont comptés sur la rubrique Filtres du menu (les pastilles posées sur la carte ont été retirées à la demande de l'utilisateur le 25/11). Nouveau filtre « Audience minimale » (10+, 50+, 200+, seulement les seuils qui laissent 3 chaînes ou plus) ; effectifs par langue comptés sur les chaînes actives de la période ; action `reset`. Démo : `?demo=map&menu=filtres|vue|aller|journal|outils` (dev seulement).
- **Vue d'ensemble** : Phase 3 sortie du repli, rebaptisée « Classements · audience et communautés » (deux onglets, 10 lignes visibles), placée après la Participation ; barre « Aller à » en tête de page.
- **Lecture protégée par le code du tableau** : `schema.sql` (et `archives/migrations/migration_lecture_protegee.sql`) remplacent les politiques `read_all using (true)` par `board_ok()`, qui compare l'en-tête `x-board-code` à l'empreinte `board_code` de `private_settings`. Testé le 25/11 sur la base réelle dans une transaction annulée : bon code, toutes les lignes ; mauvais code ou aucun, zéro ligne. Le tableau envoie l'en-tête (`sbH`) et dit « Code du tableau manquant ou incorrect » si la base le refuse. Réglages → Source des données a de nouveau les champs URL, clé publique et code. **Appliquée en base le 25/11 à 13 h 20 UTC**, sur accord de l'utilisateur : 19 politiques, `board_ok` et `forget_user` créées, deux fonctions avec chemin de recherche fixé. Vérifié de l'extérieur : clé publique sans code ou avec un mauvais code, 0 ligne ; `forget_user` refusée à la clé publique ; collecteur toujours vu à jour. Le bon code a été essayé par l'utilisateur dans son navigateur le 25/11 : le tableau affiche « Connecté ». Retour : `archives/migrations/migration_lecture_protegee_retour.sql`.
- **Effacement** : `node oublier.mjs pseudo` (fonction SQL `forget_user`, avec la même migration).
- **Conformité** : `CONFORMITE.md` (données, mesures, points à faire valider par un juriste, règle de 24 h de Twitch à vérifier).
- **Stockage** (25/11) : 285 Mo (272 MB affichés), `presence` 145 Mo, `events` 40 Mo, `minutes` 33 Mo. Rollups : 23/11 et 24/11, 958 et 957 lignes, crons réussis à 03 h 30 et 03 h 40 UTC.

## 16. Outils 3D, HUD et contremaître (25/11, soir)

**Mise à jour du 02/12** : Blender est l'outil à privilégier (§4, ligne « 3D »). **Point fragile constaté, réglé le 02/12 (B3D-0)** : le script qui a produit les planètes R5 n'existait que dans le worktree `r5-planetes`, non versionné ; `planetes.py`, `construire.mjs`, `mesurer.mjs` et `gabarit.html` sont maintenant dans `app/src/dev/planetes/` (le HTML généré de 532 Ko et le dossier `rendus/` restent non versionnés, régénérables). **Rejeu vérifié** avec Blender 5.3.0 : 22 s, sortie 0, et les empreintes SHA-256 des rendus `c1`, `c3`, `c5` et `c2-uv` sont identiques à celles des PNG livrés (contrôlé deux fois, par l'exécutant puis par moi). Non rejoués : `construire.mjs` et `mesurer.mjs`. Commande de rejeu dans `app/LISEZMOI.md`. La branche `r5-planetes` peut maintenant être supprimée sans perte. Les images livrées (`app/src/assets/planetes/`, 10 PNG d'environ 10 Ko chacun) sont, elles, dans `main`. **B3D-1 fait (02/12)** : prototype du titre « Bubble 3D » rendu dans Blender (`app/src/dev/bubble-titre/`, page de comparaison avec le SVG de la PR #131 en `comparaison.html`, régénérable par `node construire.mjs` après `bubble.py`) ; six critères go/no-go mesurés GO (30,3 Ko à 2× pour le titre le plus long, dix titres ≤ 303 Ko, rejeu identique, `file://` OK), rendu visuellement supérieur au SVG selon l'exécutant, **avec la réserve que la police est Segoe UI Black et non Inter** (comparaison de forme faussée). Mon contrôle : poids recalculés sur les fichiers, page finale relue, capture lue ; **non vérifié par moi** : le rejeu du rendu (≈ 4 min) et la qualité à q70 contre q80. **B3D-2 (décision) revient à l'utilisateur** : comparer à l'écran, puis garder le SVG ou basculer `BubbleTitle` sur des images (jamais dans la Carte).

| Outil | Rôle | Installé comme | Points d'attention |
|---|---|---|---|
| `three-js` (Mindrally) | Conseils Three.js et React Three Fiber | skill, `.claude/skills/three-js` | Court et générique (suppose Tailwind, TypeScript). `three` est dans `app/package.json` depuis #52 (intro) ; `@react-three/fiber` n'y est pas |
| `ui-ux-pro-max` (nextlevelbuilder) | Typographie, palettes, glassmorphism, accessibilité, base de règles interrogeable | skill, `.claude/skills/ui-ux-pro-max` | Demande Python 3 (testé : `search.py` répond). Tests retirés (387 Ko). Ses sorties sont des suggestions : `DESIGN.md` prime |
| Playwright MCP | Piloter un vrai navigateur pour vérifier un rendu | `.mcp.json`, `npx @playwright/mcp@0.0.86 --browser chrome` (version fixée le 04/12) | À viser sur `npm run dev` (`?demo=`), pas sur le HTML en `file://`. Premier lancement : Claude demande d'approuver le serveur |
| Orchestrateur, section « Idées et plans » (ex-`/contremaitre`, fusionné le 26/11) | Boîte à idées (`IDEES.md`), évaluation de la plus-value, plan et délégation par modèle | agent `.claude/agents/orchestrateur.md` (plus de skill) | Plus-value /25, coût S, M, L, verdict faire, planifier, prototype ou écarter |
| Connecteur Higgsfield | Génération et scènes 3D (`generate_3d`, `scene_builder_3d_*`), flux Blender | connecteur claude.ai (rien dans le dépôt) | Charger les instructions du preset (`get_preset_instructions` ; `/3d-jutsu` hors Blender Studio) avant le premier appel. Devis avant chaque génération (crédits) |

**Mise à jour du 04/12 (clôture C2)** : le skill `react-three-fiber` (archivé dans `archives/outils-claude/skills/`) et le serveur Spline sont retirés ; la décision ci-dessous les cite encore, à titre d'historique.

**Décision de l'utilisateur, 25/11 (soir)** : Three.js est un **complément** autorisé à modifier le code ; ses conseils, ceux de Spline et des derniers skills (`three-js`, `react-three-fiber`, `ui-ux-pro-max`, Playwright, Higgsfield) comptent comme des évaluations légitimes. Le moteur de la Carte reste impératif dans `legacy.js` (Three.js ne s'y substitue pas sans nouvelle décision). Sur une surface neuve, un prototype isolé avec critère go/no-go (poids dans le HTML unique, images par seconde sur le PC de l'utilisateur, chargement depuis `file://`) précède l'intégration. Ancienne règle (« décision à prendre avant tout code 3D ») levée.

**Idées déposées le 25/11 (évaluées dans `IDEES.md`)**. État au 26/11 : A livré (#51, puis planètes peintes #55), B livré (#52, gardé comme prototype), C livré (#53, fonction en base), C3 abandonné, D dormant. Détail d'origine :
- **Chantier A, planète partout** (plus-value 18/25, S) : le texte collé (fond, cartes console, avatars en planètes, Recoupements) est déjà livré par les PR #43 et #44. Reste : `av()` de `legacy.js` (info-bulle de la Carte, légendes) et les pastilles de moins de 20 px.
- **Chantier B, intro d'accueil** (plus-value 18/25, M) : séquence façon générique de jeu, galaxie des chaînes en direct puis révélation du nom, avec prototype Three.js isolé et critères go/no-go.
- **Chantier C, carte des migrations de l'onglet Flux** (19/25, M) : planifié au 8/12, prototype C0 par Opus. Variante tuyaux A→B→C avec planètes (C3, 17/25, L) : prototype d'abord, calcul nocturne à deux sauts avant la purge des brutes. **C3 abandonné le 26/11** : prototype illisible, arcs de C2 conservés ; travail archivé sur la branche locale `archive/c3-trajets-deux-sauts`.
- **Chantier D, hébergement 24 h/24 et comptes clients** (16/25, L) : planifié après le premier contrat signé. Décisions de l'utilisateur, 25/11 : base commune avec droits sur un plan Supabase payant ; secret Twitch chez l'opérateur, seul maître des données ; collecteur 24 h/24 dimensionné par conseil. Le détail des paliers et des coûts est dans `COUTS-CLIENTS.md` (prix Supabase à vérifier sur la page officielle, serveur non chiffré).
- **Écran vide du tableau de bord** : « Les données n'arrivent pas » propose de revoir la page d'accueil (événement `to2:landing`, sans toucher au drapeau « déjà vue »). Build et types vérifiés ; rendu visuel non vérifié.

## 17. Ambiance spatiale du 25/11 (soir), PR #43 et #44

Historique du 25/11. Remplacé par Y2K DREAMSCAPE (30/11) et les décisions du 02/12 : ciel partout, lueurs retirées puis réduites à une convention (`DESIGN.md` §7), cartes Y2K. Les refus (palette bleutée, Orbitron, flou, alertes) tiennent toujours.

L'utilisateur a collé un texte « DESIGN.md univers spatial » et demandé de faire évoluer la Vue d'ensemble.
- **Pas adopté tel quel** : palette bleutée, police Orbitron, flou sur les cartes, suppression des couleurs d'alerte. Les jetons du `DESIGN.md` du dépôt restent la référence.
- **Adopté** : ciel étoilé (`.to2-sky`, CSS pur, statique, onglets de `SKY_TABS` dans `App.tsx`, tous sauf la Carte) ; cartes « console » (`shadow-console`, légèrement translucides, sans flou) ; avatars en planètes (remplacés le 26/11 par les planètes peintes de `lib/planet.ts`) ; constellation en tête de « Recoupements » (`recoup.tsx`, 7 chaînes au plus, masquée aux lecteurs d'écran).
- **Règle modifiée à la demande de l'utilisateur** : « une lueur n'est jamais décorative » est devenue « deux niveaux de lueur » (vive pour l'action, ambiante pour l'ambiance).
- **Non fait** : anneaux de croissance et lunes de collabs (prototype d'abord, §11) ; boutons « Tout le chevauchement… » sans marge à gauche dans Recoupements (écarté par la critique n°7).
