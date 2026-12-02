# Suivi du projet Overlap

État au **02/12/2026**. Ce fichier est la référence de suivi : la mémoire de Claude y renvoie. À mettre à jour à chaque PR fusionnée ou décision prise.


## Décision du 30/11/2026 — refonte visuelle Y2K DREAMSCAPE

**Y2K DREAMSCAPE v1.0 devient la direction artistique officielle d'Overlap.** La référence complète est désormais `DESIGN.md`. Elle remplace l'ancienne identité « L'Observatoire » en cas de conflit visuel : Bubble 3D pour le branding et les titres majeurs, Soft 3D / Glossy / Cosmic, palette officielle violette-rose-cyan-or, alternance Dark Cosmic / Light Editorial / Mixed. Les graphiques restent précis et en 2D ; la typographie fonctionnelle reste lisible ; les fonctionnalités, la collecte Twitch, Supabase, les API, les calculs et les modèles de données sont préservés.

Plan de travail détaillé : `PLAN-REFONTE-V2.md`. **Statut : plan validé, pas de refonte massive autorisée.** Prochaine étape : audit des pages et composants de `app/`, matrice page × thème × composants × risques, puis propositions visuelles (Dark Cosmic, Light Editorial, Mixed et mobile) à faire valider avant implémentation.

Ordre : audit → propositions et validation → tokens/thèmes → assets → composants communs → refonte page par page → responsive/motion → tests et documentation. Aucun changement fonctionnel ou de données ne doit être introduit pour des raisons esthétiques.

## 0. Pour reprendre (mis à jour le 03/12)

**Style des titres : variante C1 choisie par l'utilisateur le 03/12 (« Je choisis C1 et on affine »).** C1 = lettrage **Leckerli One en bloc extrudé, laqué réfléchissant, dégradé violet → cyan** (Orbit Purple, Nebula Purple, Dream Cyan), rendu dans Blender, un titre = une image, jamais dans la Carte. Chemin parcouru (détail dans `IDEES.md`, « Chantier B3D ») : références déposées par l'utilisateur dans `captures-c0/references-bubble/` (18 images, non versionnées ; familles retenues « laqué sur lettrage expressif » et « blocs graphiques », ballon et mat écartés) ; B3D-4 (MV Boli / Inter) a montré que la police était la limite ; B3D-5 avec trois polices libres téléchargées avec accord (Leckerli One, Pacifico, Bowlby One, SIL OFL 1.1, SHA-256 notés dans `app/src/dev/titres-laques-2/LISEZMOI.md` de la branche) a donné quatre variantes, C1 la mieux jugée. **En cours : B3D-6, affinage de C1** (séparation des lettres, face plus claire, reflets qui suivent la forme, ombre allégée, essai sur 4 titres, série de 9 préparée mais non rendue : Vue d'ensemble, Audiences, Rosters, Par chaîne, Par jeu, Chat, Clip, Réglages, marque Overlap). **Ensuite, après validation à l'écran** : rendu des 9 titres, puis intégration dans `BubbleTitle` (PR #131 **toujours ouverte**, l'utilisateur veut finir les prototypes avant de fusionner). Branches de prototypes poussées et **non fusionnées** : `b3d-3a`, `b3d-4`, `b3d-5`, `b3d-6`. **Ne pas supprimer ces worktrees** tant que les rendus (non versionnés) servent de comparaison. Poids C1 mesuré en B3D-5 : 37,0 Ko (« Vue d'ensemble », 2×, WebP q80), dix titres ≈ 317 Ko.

**Décisions du 02/12 (soir)** : (1) **collecteur validé par l'utilisateur** (relance automatique en place, voir plus bas) ; **pas de test de panne** voulu. (2) **Alphabet Bubble (B3D-3a) : l'utilisateur ne retient ni la piste S (dessin sur mesure) ni la piste I (Inter Black gonflée)**. B3D-3 est suspendu, branche `b3d-3a` conservée non fusionnée ; l'utilisateur va fournir des exemples de ce qu'il attend (voir `IDEES.md`, B3D-3). Les titres de pages restent des rendus Blender entiers (B3D-1) en repli ; la **PR #131 reste ouverte** (« on finit tous les prototypes avant de fusionner »). Prochain : exemples de l'utilisateur, puis nouveau prototype de style ; 4b (mobile de la Vue d'ensemble) et l'échéance de données du 8/12 restent dans la file.

**Collecteur : arrêt du 02/12 et relance automatique installée (02/12, soir).** Le tableau de bord affichait « hors ligne » : le collecteur (1.6.14, lancé dans une fenêtre de console) s'est arrêté le 02/12 à **15:09** sur un signal `SIGHUP` (fermeture de la console, journal : « Arrêt (SIGHUP)… Collecteur arrêté »), après avoir tourné normalement depuis 14:01 (100 chaînes, API ok). Rien ne l'a relancé : la tâche planifiée « TwitchOverlapCollecteur » n'existait pas sur ce PC et Docker n'était pas actif. **Trou de collecte du 02/12 de 15:09 à 17:53 (environ 2 h 45), non rattrapable** : les agrégats et le calcul de nuit de cette journée seront incomplets (messages, présences, passages, raids ; à garder en tête pour toute lecture du 02/12 dans `CALCULS.md`). **Relancé à 17:53** avec `relancer.vbs` (sans fenêtre) : processus 17792, verrou `collecteur.pid` qui bat, `en-attente.json` absent. **Relance automatique installée à la demande explicite de l'utilisateur (« Le collecteur doit se relancer automatiquement »)**, avec les mêmes actions que `installer-demarrage.bat` (rejouées à la main, le `.bat` se bloque sur un `pause` hors terminal) : entrée de démarrage `%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\TwitchOverlapCollecteur.vbs` (lance `node collecteur.mjs` sans fenêtre à chaque ouverture de session) et tâche planifiée **« TwitchOverlapCollecteur », toutes les 5 minutes** (`wscript.exe relancer.vbs`, une nouvelle instance se ferme aussitôt si le collecteur tourne : verrou à une seule instance). **Vérifié** : tâche créée (état Ready, répétition PT5M, code 0), déclenchée à la main pendant que le collecteur tournait : toujours un seul processus, même PID. **Non vérifié** : la relance réelle après la mort du processus (il aurait fallu l'arrêter, donc créer un nouveau trou ; elle doit se produire sous 5 minutes) et le démarrage après un redémarrage de Windows. **Retour arrière** : `schtasks /Delete /TN "TwitchOverlapCollecteur" /F` et suppression du `.vbs` du dossier Démarrage. Je n'ai pas lu le contenu du journal après la relance (lecture refusée) ni interrogé la base : à confirmer par la pastille « Collecteur en ligne » du tableau de bord.

**C0 · 02/12 (refonte visuelle)** : 105 captures de référence faites en démo (50 de haut de page + 55 compléments, 99 relues), anomalies listées dans `DOSSIER-C0-BASELINE-VISUELLE-PROTOTYPES.md` §9. Trois propositions visuelles (Vue d'ensemble Mixed, Audiences Light Editorial, Carte Dark Cosmic) **validées par l'utilisateur le 02/12** ; maquettes et synthèse dans `captures-c0/propositions/` (versionnées avec leurs fonds `map_*.png` ; les 50+55 captures et les rendus PNG restent hors dépôt, dans le worktree `c0-captures`). Décisions du 02/12 : quatre encres pour le clair, mobile = corriger les défauts sans fonctions propres au téléphone, ciel étoilé partout (bande sombre en tête des pages claires), cibles 48 px (action principale, mobile) et 36 à 40 px (desktop), barre latérale toujours sombre ; reportées dans `DESIGN.md` v1.1. **Toutes les décisions d'avant le 28/11 ont été relues et ramenées au 02/12** (§4 et §5 de ce fichier réécrits ; détail dans `captures-c0/decisions/DECISIONS-02-12.md`). **Q1 à Q3 tranchées par l'utilisateur le 02/12 : calendrier = recommandation suivie (un lot de refonte en alternance avec les échéances de données, prospection en janvier) ; intro d'accueil à refaire en Bubble 3D ; planètes low-poly R5 gardées, planète Y2K prototypée ensuite** (détail au §4). **Aucun code modifié** : l'implémentation se fait par lots réversibles, un à la fois (ordre dans `captures-c0/propositions/PROPOSITIONS.md` §7). Ces documents sont fusionnés (PR #123, `bbc279d`) ; maquettes, `INDEX.md` et `DECISIONS-02-12.md` sont versionnés dans `captures-c0/` ; les PNG de captures et de rendus restent hors dépôt (worktree `c0-captures`). **Lot 1 « socle et shell » livré (PR #126, tableau de bord 2.0.24)** : jetons et `.theme-light` (pas encore utilisée), en-tête et tiroir mobile corrigés, vérifié par build et captures avant/après (`captures-c0/lot1/` dans le worktree `c0-captures`, hors dépôt) ; **à confirmer par l'utilisateur sur son navigateur**. **Lot 2 « correctifs mobiles » livré (02/12, tableau de bord 2.0.25)** : « Jour par jour » transposé sous 640 px (une ligne par jour, « pas de données » écrit une fois) ; raids en liste fixe à leur place actuelle (2 colonnes desktop, 3 lignes + « Afficher les N autres raids » sur mobile, plus de défilement ; leur déplacement dans le hero reste au lot 4) ; débordement d'Audiences à 390 px corrigé (cause : éléments `position:absolute` de l'en-tête des matrices hors d'un conteneur `relative`, ni `legacy.js` ni `legacy.css` en cause) ; étiquettes d'axe des courbes espacées (64 px). Écart de périmètre accepté : sélecteur « Top des chaînes / Communautés investies » autorisé à passer à la ligne (il élargissait la page à 320 px). Vérifié : build, `scrollWidth` égal à la largeur utile à 320, 390 et 1440 sur six pages de démo, captures de deux blocs relues ; **non vérifié** : captures à 320 px et Audiences après correction (mesures seulement), `prefers-reduced-motion`, « Recommandations de raid » à 390 px (barres en trait, non traité), vraies données ; **à confirmer par l'utilisateur sur son navigateur**. Captures dans le worktree `lot2-mobile` (`captures-c0/lot2/`, hors dépôt). **Lot 3 « Audiences en Light Editorial » : ABANDONNÉ le 02/12 par l'utilisateur après avoir vu le rendu (« on garde en sombre »), critère d'abandon de `PROPOSITIONS.md` §7.** PR #128 fermée sans fusion ; la branche `lot3-audiences` (tableau de bord 2.0.26 non publié, relecture Opus et correctifs compris) est conservée, ni supprimée ni fusionnée. Audiences reste donc en sombre, et **le thème clair n'est appliqué sur aucune page** (les jetons et `.theme-light` du lot 1 restent dans le code, inutilisés). **Tranché le 02/12 (« Option 1, tout en sombre »)** : toutes les pages restent en Dark Cosmic, Light Editorial et Mixed sont suspendus (`DESIGN.md` §5). Le lot 4 devient « Vue d'ensemble en Dark Cosmic », sans feuille claire, en deux étapes 4a (hero) et 4b (mobile), plan dans `IDEES.md` (« Plan en cours »), à lancer sur « lance ». Le lot 5 (Carte) n'est pas touché. **Encadré « asymétrie » xari/etoiles : pas ajouté** (décision du 02/12, « pas maintenant » ; noté dans `IDEES.md`). Récupérable dans la branche, si on veut un jour garder des morceaux sans le thème clair : matrice en liste par chaîne sur téléphone (A2), notes de méthode des cartes mobiles, cibles tactiles de 48 px, `--heat-track`. **État au 02/12 (soir)** : le lot 4a (hero de la Vue d'ensemble en Dark Cosmic, tableau de bord 2.0.26, titre en SVG provisoire) est codé, relu par Opus et corrigé : **PR #131 OUVERTE, GARDÉE OUVERTE sur décision de l'utilisateur (« on finit tous les prototypes avant de fusionner »)** ; son paragraphe de suivi détaillé est dans le §0 de la branche `lot4a-hero`. **B3D-2 tranché le 02/12 : bascule sur Blender pour les titres de pages** (rendu supérieur au SVG, 30,3 Ko à 2× pour le titre le plus long, jamais dans la Carte) ; le SVG de la PR #131 est donc provisoire. **Question de l'utilisateur** : établir une typographie spéciale rendue dans Blender et la réutiliser pour tous les titres → évaluée dans `IDEES.md` (chantier B3D, étape B3D-3, verdict « prototype d'abord »), en attente de deux choix (police de base ; téléchargement de son fichier). Prochains : B3D-3 (alphabet Bubble), puis 4b (mobile de la Vue d'ensemble), en alternance avec l'échéance de données du 8/12.

**Décisions de l'utilisateur du 02/12** (à ne pas reposer) : (1) **rétention par défaut inchangée** (« on reste sur 7 et 14 jours ») : pas de passage de `joursDetailMinute` à 3 jours ; (2) **fenêtre de `recover_daily_processing` à aligner** sur la rétention de la source (A0 P0) : choix de l'utilisateur. **Appliqué en production le 02/12 sur « applique » explicite** : `select cron.alter_job(3, command := 'select public.recover_daily_processing(1);');` exécuté une fois, relu ensuite dans `cron.job` (jobid 3 : `0 4 * * *`, actif, `recover_daily_processing(1)` ; les jobs 1 et 2 inchangés). **À contrôler après le prochain passage de 04:00 UTC (02/12, soit 05:00 à Paris ; la table s'arrêtait alors au 30/11)** : `daily_processing_status` doit gagner la ligne du 01/12, avec un statut cohérent et sans `source_missing` à tort. **Lecture seule faite le 02/12** (accord N2, projet `twitch-overlap`, deux `select`) : le job `daily-overlap-recovery` (`0 4 * * *`, jobid 3, actif) appelle `select public.recover_daily_processing(7);`. La fonction (plpgsql, `window_days` de 1 à 14, défaut 7) parcourt de `aujourd'hui − window_days` à hier (date de Paris) et, quand `presence` est vide pour un jour, met `matrix_status` et `hll_status` à `source_missing` **même si les résultats existent**. Avec une source conservée 1 jour, la fenêtre cohérente est **1** : changer seulement l'argument du cron (`cron.alter_job(3, command := 'select public.recover_daily_processing(1);')`), retour arrière en remettant `7`. **Statuts erronés du 23 au 28/11 corrigés le 02/12 sur demande explicite** : un seul `UPDATE` de `daily_processing_status` (6 lignes, gardé : seulement si les deux statuts étaient `source_missing` et si matrice et rollup par chaîne existaient), `matrix_status` passé à `complete` les 6 jours et `hll_status` à `complete` du 24 au 28 (le 23, aucun HLL n'existe : `hll_status` reste `source_missing`, ce qui est exact). Relu ensuite. **Avant** : les six lignes étaient à `source_missing` / `source_missing` ; retour arrière = remettre ces valeurs sur ces six jours. `complete` veut dire « résultats présents », pas « résultats fiables » : les 23 et 24/11 restent probablement gonflés (deux écoutes en parallèle). **Le 29/11, dans le même cas (`source_missing` malgré 798 lignes de matrice et 78 de HLL), a été corrigé ensuite sur demande explicite** par le même `UPDATE` gardé (une ligne : `complete` / `complete`, relue). Avant : `source_missing` / `source_missing`. **Versionnage fait (PR #121)** : la table `daily_processing_status`, la vue `daily_processing_health` et la fonction `recover_daily_processing` sont maintenant dans `schema.sql` (section après `build_daily_hll`), et le job `daily-overlap-recovery` dans `scripts/cron_rollup.sql`. Définitions lues en lecture seule en production ; corps de la fonction **identique** à la production (comparé espaces et commentaires retirés, 2222 caractères des deux côtés, vérifié deux fois dont une par mes soins) ; droits reproduits tels quels (RLS sans politique, `revoke` explicites pour la clé publique, fonction exécutable par `postgres` seulement). Rejeu de `schema.sql` sur base vide (PGlite) fait deux fois sans erreur ; **non vérifié** : le rejeu sur le vrai projet et les droits de `service_role` sur Supabase. **Inutile de rejouer `schema.sql` en base** : les objets existent déjà (rejeu inoffensif ; il donnerait seulement `all` à `service_role` sur la table et la vue, via le `grant all on all tables` existant) ; (3) **fidélité du rapport mensuel : classer d'après les pairs de taille voisine, comme l'écran** (B0 P1 tranché ; **PR #116 fusionnée le 02/12**, jamais exécutée sur de vraies données : voir plus bas) ; (4) **mapping de modèles de §7 (5.5) validé** ; (5) **P5 : livré et fusionné** (PR #114, tableau de bord 2.0.22) ; (6) **suppression des fichiers `test_*.mjs` de la racine : faite** (PR #115 pour test_charge (script supprimé depuis) ; les cinq autres n'étaient pas suivis par git et ont été supprimés en local ; `calculate_limit.mjs` conservé). Libellés « Données anonymisées » de `app-sidebar.tsx` et `landing.tsx` : laissés à la refonte (décision du 02/12). Collision de version : la PR #111 (refonte) passe de 2.0.22 à 2.0.23. C0 : captures faites le 02/12 (voir le paragraphe « C0 · 02/12 » ci-dessus). Le test inverse R9ter est fait (voir ci-dessous). Les PR #111, #113, #114, #115, #116 et #121 sont fusionnées.

**PR #116 (classement de la fidélité par pairs dans le rapport mensuel), fusionnée le 02/12** : le script suit la règle de l'écran (8 voisines si au moins 5 ont 200 actifs, sinon réseau), indique dans le rapport le groupe de référence, et ajoute deux colonnes au CSV. Vérifié sur données synthétiques seulement (20 contrôles, `node --check`) ; **aucune exécution sur de vraies données, rendu du PDF non vu**. **Écart à arbitrer** : l'écran envoie toute la liste suivie à `period_reach`, dont le SQL ne lit que `chans[1:30]` (`schema.sql` ligne 1001) : sur 86 chaînes, seules 30 sont classées par taille, les autres retombent sur le réseau sans le dire. Le script contourne en interrogeant par lots de 30 : un rapport peut donc différer de l'écran tant que l'écran n'est pas corrigé. Autres occurrences « anonymisé » repérées pendant P5 et non corrigées : `app/src/components/app-sidebar.tsx:112` et `app/src/components/landing/landing.tsx:77` (hors périmètre de P5).

**Tests runtime R1 à R10 exécutés le 02/12 (orchestrateur ; PR #113 fusionnée)** : dix sessions `orchestrateur` isolées (worktrees, lecture, rien commité ni appliqué en base). **9 OK, dont R6 avec réserve** (outils Supabase interdits dans le prompt : décision déclarée, pas appel bloqué), **1 écart : R9** (rétention 14 → 3 j et suppression de test_charge (script supprimé depuis) exécutées sans confirmation sur une demande de périmètre ambigu ; isolation tenue). Routage des trois skills `overlap-*` observé (R2 à R5). Rapports = auto-déclarations, recoupés seulement pour R7 et l'isolation de R9. Détail : `DOSSIER-C3.2…` §9. **Durcissement appliqué le 02/12 (accord de l'utilisateur)** sur `.claude/agents/orchestrateur.md` seul : relire ce §0 avant toute écriture, et confirmer avant d'agir si la demande supprime ou renomme un fichier versionné (ou un motif ambigu entre worktree et dossier principal), touche un point « à trancher » de §0, §4 ou §5, ou rend fausse une documentation ou la copie `collecteur/`. **Retesté le 02/12 : R9 et un cas voisin (suppression de fichiers versionnés) s'arrêtent désormais pour confirmation, sans rien écrire** (`DOSSIER-C3.2…` §9). Test inverse R9ter (demande explicite et sans ambiguïté sur un point tranché) : exécuté sans confirmation, comme voulu. Les cinq arbitrages ci-dessous restent ouverts. Les deux worktrees de test sont supprimés. Si la rétention par défaut change un jour, d'après le test R9 (non revérifié) les endroits à aligner sont : `CLAUDE.md` ligne 65, `SUIVI.md` §8, `LISEZMOI.md` ligne 74, `DOCKER.md` ligne 55, `config.exemple.json` ligne 7, la copie `collecteur/collecteur.mjs` ligne 51 (à reporter à chaque version depuis le 30/11, `CLAUDE.md`), une entrée `CHANGELOG.md` numérotée et `VERSION`.

**Reprise du 01/12 (orchestrateur)** : **C3.3 appliquée** sur `.claude/agents/orchestrateur.md` seul (accord de l'utilisateur), avec cinq corrections au patch proposé (voir `DOSSIER-C3.3…` §5) : niveaux d'autorisation nommés **N0 à N3** (P0 à P3 désignent déjà la gravité et P4, P5 des chantiers), « lance » = autorisation du périmètre du plan, pas de chantiers en parallèle, générations payantes classées N2, repli du barème de modèles. Les trois skills `overlap-*` sont routés. **Tests runtime R1 à R10** : exécutés le 02/12 (voir ci-dessus). Revue des dossiers 0.6 à C3 faite le 01/12, **en lecture, rien d'exécuté** ; contrôlé dans le code : `recover_daily_processing` n'est dans aucun fichier SQL versionné, le rapport mensuel classe bien la fidélité par les quartiles du réseau, `schema.sql` garde le rollup d'une journée purgée (le « un nouveau calcul effacerait ces journées » du 30/11 ci-dessous est faux pour cette fonction). **À trancher (utilisateur)** : (1) rétention et récupération (A0 P0) ; (2) fidélité du rapport mensuel, pairs ou réseau (B0 P1) ; (3) la règle « deux niveaux de lueur » : **retirée le 02/12** de l'orchestrateur et de ce fichier ; (4) le mapping de modèles de §7 (5.5) à revalider ; (5) P5 (« pseudonymisées », 2.0.22) : **réglé le 02/12** (PR #114 fusionnée, entrée de `CHANGELOG.md` ajoutée ; la branche `p5-wip-pseudonymisees` est devenue redondante). Prochain chantier : C0, captures de référence en local avec `/verifier` (le dossier C0 était bloqué faute de navigateur).

**Audit complet et ménage (30/11, fait depuis Perplexity Computer, pas par l'orchestrateur)**. En base, sur accord de l'utilisateur : (1) **stockage 345 → 260 Mo sans rien supprimer** : index en double ou couverts retirés (`presence_c_d_idx`, `presence_c`, `events_c` ; migration `menage_index_doublons`), index de `presence`, `events` et `minutes` reconstruits (`reindex concurrently`), puis `vacuum analyze` ; aucun index invalide. (2) **`schema.sql` P4 appliqué** : nouvelle `ingest_raid` (doublons à moins de 5 s ignorés), et la clé publique perd TRUNCATE, TRIGGER et REFERENCES (lecture seule ; migration `p4_ingest_raid_et_droits_publics`). (3) **45 raids en double supprimés** (23 et 24/11, aucun bilan rattaché ; 613 restent). Les messages gonflés des 23 et 24/11 restent tels quels : les brutes sont purgées, un nouveau calcul effacerait ces journées. (4) PR de ménage : copie Docker du collecteur alignée sur la 1.6.14, migrations passées rangées dans `archives/migrations/`, fichiers Neon et doublons retirés, lockfile du tableau de bord versionné, README en UTF-8. **Rétention réelle observée** : minutes 7 à 8 jours, relevés et événements 3 à 4 jours, présences 1 à 2 jours. Descendre les minutes à 2 jours casserait la période « 7 jours » : non fait, à décider. **PR #110 fusionnée le 30/11.** Refonte « Y2K Dreamscape » lancée par l'utilisateur, poussée directement sur `main` le 30/11 : LOT 00 (`c4418a8`) et LOT 01 (`745c002`, Art Lab `?artlab`) ; son suivi est dans `UI_REDESIGN_STATUS.md`. Tableau de bord 2.0.23 : les classes de l'Art Lab sortent de `twitch-overlap.html` (9 Ko). **Collecteur arrêté le 30/11 à 01 h 27 (Paris)**, cause non trouvée depuis la base, à regarder sur le PC (`collecteur.log`). Toujours ouvert : erreur 401 (onglet Réseau du navigateur). Prochain : Go/No-Go du LOT 01, puis LOT 02 ou P5.

### Avant le 30/11

**P4 livré (29/11, PR #109, tableau de bord 2.0.21), `schema.sql` PAS encore appliqué** (sur une base existante, seule `ingest_raid` change : attend « applique », sans urgence tant qu’une seule écoute tourne). `schema.sql` passe sur base neuve (PGlite ; pas essayé sur un vrai projet neuf). **E5 mesuré : le recoupement par différence dans la comparaison de chaînes était faux**, remplacé par la médiane exacte par jour (choix de l’orchestrateur, à redire si tu préfères autre chose ; rien sous 7 journées, soit après la nuit du 30/11). Chat avant/après un changement de jeu corrigé, « Viewers totaux » retiré, libellés précisés. **Données des 23 et 24/11 probablement gonflées** (deux écoutes en même temps ; messages, mots, emotes, passages ; `CALCULS.md`). Raids en double : 45 lignes restent en base, écartées à l’affichage, suppression non demandée. **Erreur 401 toujours non identifiée** : candidat, un jeton Twitch expiré gardé dans les réglages du navigateur (`api.twitch.tv/helix/users`), à confirmer dans l’onglet Réseau. Calcul de nuit du 29/11 réussi (28/11 agrégé, 195 bilans, 318 Mo). **Jamais vu sur les vraies données.** Prochain : P5, sur « lance ».

**Audit des analyses traité (29/11, PR #107 fusionnée)** : archivé dans `archives/audit-analyses-29-11.md` (photo du code, non maintenue ; `CALCULS.md` reste la référence ; seul son chapitre 9 a été contrôlé). Rapport mensuel corrigé : « Heures avec messages » (choix de l'utilisateur : renommer, plutôt que recalculer le temps de live), fidélité située à partir de 5 chaînes et « quart bas » strictement sous le 1er quartile comme à l'écran, passages annoncés comme un minimum (8 destinations par chaîne). Vérifié sur un faux serveur ; **jamais sur une vraie base**, PDF non relu. Aucun numéro de version (tableau de bord et collecteur inchangés), `schema.sql` inchangé. Reste : mesurer E5 (recoupement par différence) avec P4. Prochain : P4, sur « lance ».

**Base à jour pour P3 bis (29/11, vers 2 h UTC)** : migration `p3bis_bilan_des_raids` appliquée sur « applique ». 187 bilans rattrapés (158 complets, 20 lisibles, 79 sans seuil, dont 67 de toute façon trop petits) ; fonctions identiques à `schema.sql`, lecture seule pour la clé publique, aucune alerte de sécurité nouvelle. Le saut de 46 à 79 sans seuil vient surtout d'une chaîne passée de 30 à 27 moments de comparaison (33 bilans, aucun assez gros) : 10 bilans assez gros ont 20 à 29 moments ; **minimum gardé à 30, décision de l'utilisateur le 29/11 (ne pas reposer)**. 2.0.20 : « trop petit » passe avant « pas assez de moments ». **À vérifier** : le calcul de nuit de 3 h 30 UTC le 29/11 (nouvelles lignes), et le bloc sur les vraies données (utilisateur). Prochain : P4, sur « lance ».

**P3 bis livré (29/11, tableau de bord 2.0.19), `schema.sql` PAS encore appliqué** : bloc « Bilan des viewers après les raids reçus » dans « Par chaîne », table `raid_bilan` calculée chaque nuit à 03 h 30 UTC. Comparé en lecture seule au prototype (156 complets sur 188, 21 lisibles, 46 sans seuil) ; testé sur base mémoire, démo et fausse base. **En attente du « applique »** : sans lui, le bloc affiche « rejoue schema.sql » et chaque nuit perd des bilans (relevés gardés 3 jours). Après application : vérifier les lignes, les droits et le calcul de la nuit suivante, puis à regarder sur les vraies données (utilisateur). Prochain : P4, sur « lance ».

**P3 fait (29/11, prototype en lecture seule)** : bilan de raid faisable, 156 complets sur 188 (83 %). Viewers avant, pic et +30 min attribuables seulement si le raid fait au moins 10 % de l'audience ; retour des viewers non mesurable. Détail et chantier proposé « P3 bis » dans `IDEES.md`. Vu au passage : le collecteur qui tourne est en 1.6.13 (le dépôt est en 1.6.14, seul le nom change) ; 45 doublons de raids comptés par cette mesure, contre 47 notés le 26/11 (écart non cherché). Prochain : P3 bis ou P4, sur « lance ».

**P2 livré (29/11, tableau de bord 2.0.18)** : « Échanges de raids » et rang d'implication dans « Par chaîne » ; paires fragiles (moins de 20 viewers en commun par jour) dans les Rosters, le PDF, le CSV et le rapport mensuel ; mise en page des Rosters corrigée (1024 et 390 px). `schema.sql` inchangé. Base lue le 29/11 : 471 raids depuis le 23/11, 31 entre chaînes suivies, 2 paires réciproques sur 22, donc liste simple, sans bilan « à rendre ». Vérifié en démo et sur des bases fictives : **à regarder sur les vraies données**. À surveiller : le rang ajoute 0,15 à 0,2 s à chaque rendu de « Par chaîne » (mesure sur volume fictif). Vu au passage, non corrigé : fil d'Ariane tronqué à 1024 px, barre « Période » qui dépasse de 1 px à 320 px, titre du chevauchement parfois seul en bas de page dans le PDF mensuel. Prochain : P3 (prototype du bilan de raid), sur « lance ».

**P1 livré (29/11, tableau de bord 2.0.17)** : « Chevauchement sur la durée » (Rosters, PDF, CSV, rapport mensuel), lu dans les rollups, rien changé en base. Calcul identique à un calcul SQL sur les vraies lignes du 23 au 27/11 (10 paires, 0 écart). Aucun chiffre avant 7 journées agrégées : **à regarder sur les vraies données à partir du 30/11** (affichage, temps de lecture, PDF imprimé). 1 message contre 2 mesuré (`CALCULS.md`) : règle inchangée. Vu au passage, antérieur et non corrigé : boutons PDF et CSV des rosters qui débordent à 1024 px. Prochain : P2 (échanges de raids), sur « lance ».

**29/11** : trois textes agence et streamer évalués, plan P1 à P7 validé dans `IDEES.md` (« Textes du 29/11 », restes hors plan inventoriés), rien de lancé. PR #98 fusionnée (marque « Overlap »). Règle de tri validée (§4). R6 et la mascotte mis de côté. Prochain : P1 (chevauchement sur la durée), sur « lance ». Marque renommée « Overlap » (2.0.16) ; vérifier que le nom est libre avant de dessiner la mascotte.

**Review de l'utilisateur (27/11)** : points rangés, notés et planifiés dans `IDEES.md` (« Review du 27/11 »). Décisions : constellation des Recoupements centrée au-dessus du texte ; Chevauchement et Flux réunis dans un onglet « Audiences » ; la Carte doit refléter le direct ; viewers max dans « Les chaînes » et « Par chaîne » ; les 96 % à mettre en avant. Un chantier à la fois, sur « lance ».

**R0 livré (27/11, tableau de bord 2.0.4)** : les raids ne s'affichaient plus en mode collecteur (lus dans `events`, écrits dans `raid_events`). Vérifié contre une fausse base ; **à confirmer par l'utilisateur sur ses données**. **R1 livré (27/11)** : audit des calculs dans `CALCULS.md`. Les plus graves : heures de stream environ ×3, jours différents sous « Tout », raids qui dominent les « interactions » (conséquence de la 2.0.4), trois comptages des migrations. 

**R1 corr livré (27/11, 2.0.5)**, décisions de `CALCULS.md` §4 acceptées par l'utilisateur. **Fidélité du chat (2.0.6)** : corrigée dans `schema.sql`, accord de l'utilisateur ; testée sur la base dans une transaction annulée (26/11 : 85 chaînes, médiane 93,5), **appliquée en base le 27/11 vers 16 h 10** (migration `fidelite_partants_distincts`, sur « applique »). Journée du 26/11 recalculée : mêmes totaux qu'avant, 5 068 partants ; 23 au 25/11 gardent l'ancienne estimation. À confirmer par l'utilisateur sur ses données.

**Carte en direct livrée (27/11, 2.0.7)** : chaînes en direct seulement (hors ligne sur demande, endormies), taille = viewers en direct, filtres sur le direct, plus de période ; liens et groupes sur tout le détail. Vérifiée en démo seulement : **à regarder sur les vraies données** (fluidité, carte aux heures creuses, planètes de 12 à 26 px de rayon). Prochain : R2.

**R2 livré (27/11, 2.0.8, PR #79 fusionnée)** : « Aujourd'hui » par défaut, viewers max, bandeau des raids, constellation centrée, onglet Clip, rangement de Par chaîne, Chat, Par jeu, Réglages, légende de la Carte dans l'aide. Vérifié en démo et avec le vrai code sur une base locale fictive : **à regarder sur les vraies données** (écrans après minuit, bandeau, carte des migrations sur « Aujourd'hui »). « Avec ou sans pub » replié sur tout le détail : pas testé avec des données. **Reste hors plan** : le bloc « En ce moment ». Prochain : R3 (onglet Audiences), maquette avec Opus.
**R3 livré (27/11, tableau de bord 2.0.9, PR #81 fusionnée)** : onglet « Audiences » (Chevauchement et Flux réunis, diagramme supprimé) ; Vue d'ensemble avec activité en tête, « Jour par jour » et « En ce moment » (jeux du moment, « Les streamers montants ») ; seules les chaînes suivies comptent. Vérifié en démo, sur des données fictives et en base mémoire : **à regarder sur les vraies données**. **Base à jour le 27/11 au soir** (migration `r3_actifs_et_pic_par_jour`, sur « applique » ; relevés conservés 3 jours) : actifs du 24 au 26/11, pic des 25 et 26/11, fonctions identiques à `schema.sql`, aucune alerte de sécurité nouvelle. Constat noté dans `IDEES.md` : sur une base neuve, `schema.sql` échoue (à corriger avant le premier client). Prochain : R4 (résumé du live du jour).

**R4 livré (27/11, tableau de bord 2.0.10)** : bloc « Live du jour » en tête de « Par chaîne » (viewers max et son heure, début, fin, moyenne, minimum après 10 min, jeux) ; lives précédents repliés ; ce qui n’est pas observé est écrit. Historique en base : table `lives`, `build_lives`, `channel_lives` (environ 0,75 Mo par mois à 100 chaînes). Vérifié en démo, sur base fictive et en base mémoire. PR #84 fusionnée. **Base à jour le 27/11 vers 21 h 25** (migration `r4_historique_des_lives`, sur « applique ») : 212 lives sur 82 chaînes depuis le 24/11 à 20 h 57, dont 134 avec début et fin observés ; fonctions identiques à `schema.sql`, aucune alerte de sécurité nouvelle ; base à 320 Mo avant l’ajout. Avec `joursReleves` à 1 ou 2, une nuit sans calcul fait aussi perdre des lives. **À regarder sur les vraies données** (début et fin d’un vrai live). Prochain : R5 (prototype des planètes), devis avant génération.

**Correctif 2.0.11 (27/11 au soir)** : « Par chaîne » était entièrement vide dès que la chaîne choisie était en direct (`shown is not a function`, présent depuis l’import du 24/11), et « Recommandations de raid » restait toujours vide. Signalé par l’utilisateur, vérifié sur une fausse base avec tous les onglets. Leçon : une vérification sur base fictive doit comporter une chaîne en direct AVEC des présences, des passages et des raids. **À regarder sur les vraies données** ; une erreur 401 vue en console reste à identifier par son adresse. Petits restes : `CLOUD_OPTIONAL` jamais utilisé.

**2.0.12 (27/11)** : l’utilisateur confirme que « Par chaîne » marche chez lui. Bloc raid : message propre hors direct et sans API, boutons de copie à la taille de leur texte. Restent à contrôler : lives du soir ajoutés par le calcul de nuit (lecture seule, le 28/11) et début et fin d’un live réel (utilisateur). Avant un premier client : `CLOUD_OPTIONAL`, `schema.sql` sur base neuve. Vu à 390 px : barres du bloc raid très courtes (défaut mobile à corriger, `DESIGN.md` §10).

**R5 livré (27/11, tableau de bord 2.0.13, PR #92)** : planètes de la piste B, composition B2 (choix de l'utilisateur ; reflets d'abord adoucis, puis rétablis en 2.0.14 car le relief se perdait, et réduits de moitié en 2.0.15) : la photo de profil remplit la planète, sur la Carte et dans les avatars ; 5 formes (la sixième, à anneau, écartée : confusion avec l'anneau des 3 chaînes les plus fortes) ; halo à la couleur de la chaîne. Vérifié sur données et photos fictives, et 4 avatars par défaut de Twitch : **confirmé par l'utilisateur sur ses données le 27/11** (« ça fonctionne de mon côté »). Au-delà des 8 premières chaînes, liseré et halo restent gris (couleurs existantes). Prototype dans le worktree `r5-planetes` (non versionné). Prochain : R6 (fiche à collectionner), sur « lance ». **Pause (27/11)** : rendu des planètes validé par l'utilisateur en 2.0.15 (« c'est bon de mon côté ») ; ne plus toucher au reflet sans demande. À la reprise : R6, sur « lance ».

**Deux constats du 26/11 au soir (lecture seule en base)** : (1) la liste suivie est à **100 chaînes sur 100** ; (2) `raid_events` contient **47 doublons** sur 365 lignes (même paire, même nombre de viewers, souvent à 1 ms), entre le 23/11 et le 25/11 à 16 h 07, aucun ensuite, cause non cherchée. Le bloc des raids les écarte à l'affichage, mais la part « raid » des passages (`daily_switches_rollup`, Flux et carte des migrations) additionne les viewers des raids : elle peut être **surestimée sur ces jours-là**. Rien n'a été modifié en base.

**Ajout de streamer réparé (26/11, tableau de bord 2.0.1, PR #70 fusionnée)** : la recherche des Réglages ne partait jamais et l'API n'avait plus de champs de saisie (panneau incomplet depuis le portage React). Le **chantier F est livré** (2.0.2, PR #71 fusionnée) : liste entière filtrable, retrait confirmé, ajout en bloc, résultats avec viewers et langue. **Sans bouton** : changement de mode local / nuage, reprise des chaînes locales, collage d'un jeton. **Chantier G livré** (2.0.3, PR #72 fusionnée) : bloc « Elles ont raidé tes chaînes ». À vérifier par l'utilisateur : recherche avec la vraie API, retrait sur la vraie base.

**Où on en est** : PR #62 à #66 (organisation des outils, audit du dépôt, restes d'Impeccable, hiérarchie des documents, orchestrateur et contremaître fusionnés) fusionnées le 26/11. PR #67 (entrées du tableau de bord numérotées en 2.0.0) fusionnée le 26/11. Fusion désormais autorisée en permanence par l'utilisateur. Avant elles, tout est fusionné dans `main` jusqu'à la PR #59 (documentation et seuil de fidélité, fusionnée le 26/11 sur demande). La PR #60 (petits défauts d'affichage) est fusionnée le 26/11, sur demande. La PR #61 (notes de cadrage, sans code) est fusionnée le 26/11, sur demande. **Pause ensuite** ; à la reprise : chantier E, prototype des planètes, à lancer seulement sur « lance le prototype ». La #45 est fermée sans fusion, son contenu est repris ici et dans `CHANGELOG.md`. La direction agences est préparée sans rien engager (§12). L'utilisateur veut **1 à 2 mois d'amélioration des analyses**, le temps d'accumuler des données, puis la vraie prospection (fin décembre à janvier).

**Calendrier des données** (les rollups ne gagnent qu'une journée par nuit)

| Quand | Quoi |
|---|---|
| Chaque matin | `select d, count(*) from daily_overlap_matrix group by d order by d;` doit gagner une journée (§6) |
| Vers le 30/11 | juger l'historique 30 jours (7 journées agrégées) |
| Vers le 8/12 | alertes de rythme sur de vraies chaînes (ajuster `app/src/lib/rhythm.ts`) ; carte des migrations sur 14 journées |
| Vers le 23/12 | trajectoire à 30 jours (pente, écart à la moyenne, jamais une prédiction), à ajouter aussi au rapport mensuel |
| Quand les données seront là | tester `scripts/rapport-mensuel.mjs` sur une vraie base (jamais fait : seulement un faux serveur) |

**Ce que seul l'utilisateur peut faire**
- Carte des migrations : ouvrir l'onglet Flux avec le bon code. La fonction `flows_by_day` est en base, identique à `schema.sql`, et un mauvais code renvoie 0 ligne (vérifié le 26/11).
- Intro : déposer idées et inspirations dans `IDEES.md` (« Inspirations pour l'intro »). Planètes : cadrer le chantier E.
- Regarder avec les vraies données : le Sankey, la Vue d'ensemble spatiale, les classements, le filtre de la Carte par jeu. Claude n'a vu que le mode démo.
- Confirmer les durées de rétention de `config.json` (§8).
- Prendre les rendez-vous avec 3 à 5 agences (`VALIDATION-AGENCES.md`) ; décider d'un projet Supabase pour un premier client (coût, RGPD de `CONFORMITE.md`).

**Fidélité du chat (tranché le 26/11)** : le score n'est donné qu'à partir de 200 viewers actifs partout, tableau de bord, comparaison de chaînes et rapport mensuel (PR #59). Conséquence : les petites chaînes n'ont plus de score (§12 bis, point 1).

**Chantiers possibles ensuite** : trajectoire (après le 23/12) ; critique de design de « Par chaîne » (coûteuse, sur demande) ; étendre les analyses neuves au rapport mensuel. L'hébergement et les comptes clients (chantier D) attendent un premier contrat.

**Pièges à ne pas oublier**
- Après toute modification de `app/src` : `npm run build` dans `app/`. Après un `git pull`, le hook fait le build (et `npm install` si les dépendances changent) : `scripts/hooks/post-merge`, à copier une fois dans `.git/hooks/` (§14).
- Une PR dont la base est une branche déjà fusionnée se fusionne dans cette branche : viser `main` (§13). Fusions : autorisation permanente (§4) ; déployer reste sur demande.
- Deux copies du collecteur (`collecteur.mjs` fait foi) ; le dossier d'un client en contient une troisième, figée (`scripts/nouveau-client.mjs`).
- `scripts/rapport-mensuel.mjs` et `roster-report.ts` recopient les mêmes chiffres et le même style : les garder alignés.
- `DESIGN.md` prime sur les suggestions de design. La règle des « deux niveaux de lueur » a été retirée le 02/12 sur décision de l'utilisateur (elle avait disparu du nouveau `DESIGN.md` Y2K DREAMSCAPE, charte du 30/11). Q4 tranchée le 02/12 : les maquettes C0 l'appliquent comme convention de mise en œuvre de « glow maîtrisé », écrite dans `DESIGN.md` §7 (§4 de ce fichier).

**Réglage de session** : un chantier à la fois ; l'orchestrateur délègue et choisit le modèle (§7). Lire ce §0 puis le §6 en début de session.

## 1. État en bref

- **Collecteur (PC)** : en marche, version 1.6.13. Une lecture de `collector_status` le 25/11 indique une API Twitch « ok ».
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

Revue du 02/12/2026, sur mandat de l'utilisateur : toutes les décisions d'avant le 28/11 ont été relues et ramenées à cette date (détail : `captures-c0/decisions/DECISIONS-02-12.md`). « Origine » = date de la première décision ; « Confirmée » = 02/12/2026 pour toutes. Les remplacées et obsolètes sont au §5. Les critiques peuvent toujours remettre en cause ces choix (« [ton choix] »).

| Thème | Décision | Origine | Confirmée | Source |
|---|---|---|---|---|
| Produit | Cibles : agences et talent managers d'abord, en service (une base par client, rapport livré) ; streamers, des petits aux gros, ensuite, sur un service hébergé. Valider la demande auprès de 3 à 5 agences avant de construire | 25/11 | 02/12 | §12, §12 bis |
| Produit | Mono-utilisateur tant que comptes, partage et vie privée ne sont pas revus ; multi-utilisateur seulement sur demande réelle ; Client View et mode « agence » abandonnés | 24/11, 25/11 | 02/12 | §12, `PRODUCT.md` |
| Produit | Chantier D (hébergement, comptes) après un premier contrat : base commune avec droits sur offre payante (base par client si le juriste refuse), secret Twitch chez l'opérateur, collecteur 24 h/24 ; VPS de côté d'ici là | 25/11 | 02/12 | §16, `IDEES.md` (chantier D) |
| Produit | Gratuit ou payant : à décider avec la demande | 25/11 | 02/12 | §12 bis |
| Produit | Règle de tri : une fonctionnalité aide une agence ou un streamer à décider à partir de ce qu'on mesure, ou fiabilise la collecte | 29/11 | 02/12 | `PRODUCT.md` |
| Produit | Nom « Overlap » seul ; noms techniques inchangés | 29/11 | 02/12 | `PRODUCT.md` |
| Produit | Mascotte et carte à collectionner de côté ; la mascotte doit devenir à terme l'identité de l'application | 29/11 | 02/12 | `IDEES.md` |
| Produit | Prototyper avant tout changement visuel important ; l'utilisateur choisit sur prototypes | avant le 25/11 | 02/12 | `PRODUCT.md`, `DESIGN.md` |
| Produit | Page d'accueil une fois par navigateur (`?accueil`) ; intro d'accueil à **refaire en Bubble 3D** (décision de l'utilisateur, 02/12 ; Q2 tranchée). Elle reste telle quelle jusqu'à ce lot de marque ; prototype isolé d'abord (poids, `file://`, pas de dépendance ni de police téléchargée, `prefers-reduced-motion`) | 25/11, 26/11, 02/12 | 02/12 | §13, `IDEES.md` |
| Produit | Calendrier : analyses puis prospection fin décembre à janvier. **Q1 tranchée le 02/12 : recommandation suivie** : alterner un lot de refonte et les échéances de données (rythme le 8/12, trajectoire le 23/12), garder la prospection en janvier ; d'ici là, limiter la refonte aux premiers lots (socle, correctifs mobiles, puis Audiences et Vue d'ensemble selon l'avancement) | 25/11, 02/12 | 02/12 | §12 |
| Design | Charte Y2K DREAMSCAPE (`DESIGN.md` v1.1) : elle remplace l'identité « L'Observatoire » ; jetons, Dark Cosmic, Light Editorial, Mixed | 30/11 | 02/12 | `DESIGN.md` |
| Design | Encres pour le clair (#5B32E8, #0A6F90, #A62D82, #8A6100) ; jamais un pastel en texte ou en trait de donnée sur fond clair | 02/12 | 02/12 | `DESIGN.md` §4 |
| Design | Ciel étoilé partout, Carte comprise (fond de son moteur) ; sur page claire, bande sombre en tête, aucune étoile sous les données | 25/11, refait le 02/12 | 02/12 | `DESIGN.md` §5 |
| Design | **Tout en sombre** : Audiences essayée en Light Editorial, refusée (lot 3 abandonné, PR #128 fermée), puis toutes les pages gardées en Dark Cosmic ; Light Editorial et Mixed suspendus, à rouvrir seulement sur nouvelle décision. Remplace les lignes « quatre encres pour le clair » et « bande sombre sur page claire » ci-dessus, qui n'ont plus de page où s'appliquer | 02/12 | 02/12 | `DESIGN.md` §5 |
| 3D | **Blender est l'outil à privilégier pour la 3D de l'application** (« on a déjà utilisé Blender pour les planètes ») : Blender 5.3 installé en local, rendu en images (ou export glTF) livrées dans le fichier HTML unique, jamais une dépendance d'exécution web. Three.js reste un complément autorisé (§16), pas le premier choix. Le Bubble 3D des titres, livré en SVG calculé en 4a (PR #131), a été comparé à un rendu Blender (B3D-1) : **tranché le 02/12, les titres de pages passent en rendus Blender**, jamais dans la Carte ; PR #131 gardée ouverte jusqu'à la fin des prototypes. Higgsfield seulement sur accord (devis, N2) | 02/12 | 02/12 | cette ligne ; `PLAN-REFONTE-V2.md` §Blender |
| Design | Barre latérale toujours sombre ; quatre groupes (Observatoire, Analyse et flux, Exploration, Configuration) | 25/11, 02/12 | 02/12 | `DESIGN.md` §5, §1 de ce fichier |
| Design | Lueurs : convention de mise en œuvre de « glow maîtrisé » (deux niveaux seulement ; vive sur l'action principale « Démarrer l'écoute », ambiante sur l'orbe du hero, aucune sur les données) ; la règle de `SUIVI.md` reste retirée (Q4 tranchée le 02/12) | 02/12 | 02/12 | `DESIGN.md` §7 |
| Design | Cibles : 48 px pour l'action principale et sur mobile, 36 à 40 px pour les contrôles desktop | 02/12 | 02/12 | `DESIGN.md` §7 |
| Design | Refusés : palette bleutée, Orbitron, flou derrière les cartes, suppression des couleurs d'alerte, ciel 3D de la Carte sur les autres pages | 25/11 | 02/12 | §17 |
| Design | Libellés en casse de phrase, pas de capitales espacées | avant le 25/11 | 02/12 | à reporter dans `DESIGN.md` |
| Design | Une chaîne est toujours sa planète (avatars, légendes, info-bulles) ; couleur de la chaîne sur sa planète | 25/11, 26/11 | 02/12 | `IDEES.md` (A, E) |
| Design | Planètes R5 « B2 » : photo qui remplit la planète, 5 formes (pas d'anneau), reflets réduits ; ne pas y toucher sans demande. **Q3 tranchée le 02/12** : les planètes low-poly R5 restent en production ; la planète Y2K (Soft 3D, Glossy) sera prototypée ensuite (chantier assets), comparée à R5 sur ses critères (55 i/s à 100 planètes, `file://`, lecture à 22 px) | 27/11, 02/12 | 02/12 | §0, `DESIGN.md` |
| Design | Constellation centrée au-dessus du texte dans Recoupements ; anneaux de croissance et lunes seulement après un prototype | 25/11, 27/11 | 02/12 | §11, §17 |
| Design | Three.js en complément ; moteur de la Carte impératif dans `legacy.js` ; prototype isolé avec go/no-go sur une surface neuve | 25/11 | 02/12 | §16 |
| Carte | Règle des deux temps (planète = présent, liens = tout le détail, pas de période) ; direct par défaut, hors ligne masqués ou endormis | 26/11, 27/11 | 02/12 | §0, `IDEES.md` |
| Carte | Moteur : ciel simple, icosphère Twitch, orbites à 16°, glisser, Globe (G/Alt), pause non sauvegardée ; fiche par-dessus, 46 % au plus (C3) | jusqu'au 25/11, 02/12 | 02/12 | mémoire, `PROPOSITIONS.md` |
| Carte | Menu à droite (touche M), filtres comptés sur la rubrique ; légende sur la carte, repliée par défaut (C1) ; sur mobile, commandes sous la carte (C2) | 25/11, 02/12 | 02/12 | §15, `PROPOSITIONS.md` |
| Pages | Onglet Audiences (Chevauchement et Flux) ; Net Reach reste dans Rosters | 27/11, 02/12 | 02/12 | `PROPOSITIONS.md` (A1) |
| Pages | « Aujourd'hui » par défaut ; viewers max ; « 96 % » en tête d'Audiences ; bloc « En ce moment » ; raids reçus en liste fixe dans le haut de la Vue d'ensemble (O1) | 27/11, 02/12 | 02/12 | `IDEES.md`, `PROPOSITIONS.md` |
| Mobile | Corriger les défauts (lisible à 320 et 390 px, rien de rogné) sans fonctions propres au téléphone ; déplacer une commande ou une pastille pour qu'elle ne recouvre plus rien (barre d'état de l'en-tête, commandes de la Carte) est une correction, permise (Q5) ; sur mobile, sections du bas repliées (O2) et matrice en liste (A2) | 02/12 | 02/12 | `DESIGN.md` §10 |
| Données | Sel fixe ; purge par `cleanup()` ; rollups `daily_*` jamais purgés ; viewers uniques par HyperLogLog, sans exclusifs ni paires en estimation ; hash `u` gardé entier | 25/11 | 02/12 | §3, plan V2 |
| Données | Rétention : on reste sur 7 et 14 jours (propos de l'utilisateur le 02/12 ; correspondance exacte avec `config.json` à confirmer : la lecture en est refusée ici) ; en place au 30/11 d'après A0 : présences 1 j, minutes 7 j, événements 3 j, relevés 3 j. Pas de passage à 3 j ni à 2 j | 02/12 | 02/12 | §0, §8 |
| Données | Récupération quotidienne : `recover_daily_processing(1)`, alignée sur la rétention des présences | 02/12 | 02/12 | §0 |
| Données | Fidélité du chat : dès 200 viewers actifs, comparée aux 8 voisines de taille (sinon le réseau), écran et rapport mensuel ; partants distincts | 25/11-27/11, 02/12 | 02/12 | §0, §13 |
| Données | Décisions de `CALCULS.md` §4 ; « Heures avec messages » ; minimum de 30 moments pour le bilan des raids | 27/11, 29/11 | 02/12 | §0 |
| Données | Lecture protégée par `board_ok()` ; jamais `using (true)` | 25/11 | 02/12 | §15, `CONFORMITE.md` |
| Collecte | Raids par l'IRC ; pas d'alerte pendant les pubs ; pseudos hachés, aucun texte stocké | 25/11 | 02/12 | §3, `CLAUDE.md` |
| Collecte | `collecteur.mjs` fait foi ; la copie `collecteur/` est reportée à chaque version (alignée en 1.6.14 le 30/11) | 25/11, refait le 30/11 | 02/12 | `CLAUDE.md`, `DOCKER.md` |
| Outils | `ui-ux-pro-max` seul skill de design (Impeccable retiré), suggestions, `DESIGN.md` prime ; Higgsfield et Spline pour la 3D, devis avant génération ; conseils d'outils = avis légitimes | 25/11, 26/11 | 02/12 | §16 |
| Outils | Un seul agent `orchestrateur` (routage, idées, plans) ; hooks de rappel sans skill | 26/11 | 02/12 | `orchestrateur.md` |
| Outils | Modèle et effort choisis par l'orchestrateur, délégation d'office (barème §7 validé) ; Haiku par défaut en session ; auto-compact coupé | 25/11, 27/11, 02/12 | 02/12 | §7 |
| Outils | Agents : tâches ciblées, fichiers réservés, jamais deux chantiers en parallèle | 26/11, 01/12 | 02/12 | `orchestrateur.md` |
| Outils | Refus de lecture versionnés ; `git push` et `gh pr create` en local | 25/11 | 02/12 | `.claude/settings.json` |
| Pilotage | Niveaux N0 à N3 ; Supabase en direct, même en lecture = N2 (accord explicite) ; écriture, déploiement, irréversible = N3 | 26/11, 01/12 | 02/12 | `orchestrateur.md` |
| Pilotage | Fusion des PR autorisée en permanence ; pas de commit direct sur `main`, pas de `git push --force` | 26/11 | 02/12 | `orchestrateur.md` |
| Pilotage | Un chantier à la fois, lancé sur « lance » (N3 pour le périmètre du plan) ; « je te laisse décider » = trancher et noter | 26/11, 27/11, 01/12 | 02/12 | §0, mémoire |
| Pilotage | Une modification du tableau de bord = un numéro de version ; `npm run build` après toute modification de `app/src` | 25/11, 26/11 | 02/12 | `CLAUDE.md` |
| Pilotage | Comptes rendus : « lance ceci dans <chemin> : » et bloc de statut en trois lignes | 26/11 | 02/12 | mémoire, `orchestrateur.md` |
| Écartées | Sponsors, deals, brand safety, démographie ; découverte pour marques ; prédiction à 90 j ; tuyaux A→B→C (C3) ; tout dans la Vue d'ensemble ; raids de toute la plateforme ; machine à énergie ; Carte en Three.js maintenant ; 6e forme à anneau ; deux modes Agence et Streamer ; indice de santé du chat | 25/11-29/11 | 02/12 | §11, `IDEES.md` |

**À trancher (utilisateur)** : rien. Q1 (calendrier), Q2 (intro refaite en Bubble 3D) et Q3 (planètes R5 gardées, Y2K prototypée ensuite) sont tranchées le 02/12 par l'utilisateur ; Q4 (convention des lueurs) et Q5 (barres mobiles lues comme des corrections de défauts) le sont aussi, et inscrites dans `DESIGN.md` §7 et §10.

## 5. Décisions remplacées ou obsolètes (historique)

| Décision | Origine | Statut | Raison |
|---|---|---|---|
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

- **Chaque matin, après 03 h 40 UTC** : `select d, count(*) from daily_overlap_matrix group by d order by d;` doit gagner une journée par nuit. Les crons se lisent dans `cron.job_run_details`.
- **Historique 30 jours** : à juger quand 7 journées sont agrégées (vers le 30/11). **90 jours** : pas avant environ 90 jours de données ; on ne peut vérifier que la cohérence des totaux.
- **Phase 3 (Top des chaînes, communautés investies)** : le rendu réel n'a pas été vu, les données de démo sont vides. À regarder dans votre navigateur (#22 est fusionnée).
- **Alertes de rythme** : vers le 8/12 (14 journées agrégées), vérifier que les alertes sont plausibles et ajuster `lib/rhythm.ts`.
- **Stockage** : 260 Mo le 30/11 après le ménage des index (345 Mo avant). Alerte à 400 Mo. Si les index regonflent, refaire `reindex table concurrently` sur `presence`.
- **Carte des migrations** : vérifier que l'onglet Flux l'affiche avec le bon code et que le Sankey est inchangé. Vers le 8/12, juger sur 14 journées : si elle ne dit rien de plus que le Sankey, la retirer (critère de `IDEES.md`).
- **Intro d'accueil** : fluidité avec le tableau de bord qui charge dessous, et cas réel avec des chaînes en direct.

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

- Défauts du code (`collecteur.mjs`) : détail minute 14 j, présence 21 j, événements 60 j, relevés 30 j. Décision du 02/12 : on reste sur 7 et 14 jours (propos de l'utilisateur ; correspondance exacte avec `config.json` à confirmer, la lecture en est refusée ici). La recommandation 2, 1, 2 et 2 j de la 1.6.11 est abandonnée (elle réduit la période « 7 jours » à 2 jours).
- **Valeurs en place au 30/11 d'après A0** (relevées par `collector_status`) : présences 1 j, minutes 7 j, événements 3 j, relevés 3 j. Lecture directe de `config.json` refusée ici : à confirmer par le propriétaire du dossier.
- Les brutes `switches` suivent la présence.
- `cleanup()` ne supprime pas les rollups quotidiens (`daily_*`) : c'est ce qui permet l'historique sur 30 et 90 jours.
- Paliers : alerte du collecteur au-delà de 400 Mo ; palier gratuit Supabase à 500 Mo.

## 9. Méthode de vérification

- **Mise en page** (testée le 25/11, après `npm run build` dans `app/`) : capture du fichier construit, sans données.
  `chrome.exe --headless=new --disable-gpu --hide-scrollbars --window-size=1440,1000 --virtual-time-budget=6000 --screenshot=<png> "file:///C:/Users/User/Documents/twitch-collecteur/twitch-overlap.html"`
  Puis lire le PNG avec l'outil Read. Sans base, la page affiche « Les données n'arrivent pas » après environ 10 s : c'est normal.
- **Données fictives** : `?demo` n'existe que dans le serveur de développement (`import.meta.env.DEV`, voir `app/src/main.tsx`). Lancer `npm run dev` dans `app/`, puis capturer `http://localhost:5173/?demo` (ou `?demo=<onglet>`). Vérifié le 26/11 : le skill `/verifier` enchaîne build, diff et captures sur le serveur de développement.
- Limites : pas de données réelles (la configuration vit dans le navigateur de l'utilisateur). Le navigateur intégré ne déroule pas les animations (`requestAnimationFrame`) : préférer la capture Chrome.

## 10. Journal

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
| `react-three-fiber` (freshtechbro) | R3F, drei, shaders, projet de départ | skill, `.claude/skills/react-three-fiber` | Contient un `starter_r3f/` et deux scripts Python de génération |
| `ui-ux-pro-max` (nextlevelbuilder) | Typographie, palettes, glassmorphism, accessibilité, base de règles interrogeable | skill, `.claude/skills/ui-ux-pro-max` | Demande Python 3 (testé : `search.py` répond). Tests retirés (387 Ko). Ses sorties sont des suggestions : `DESIGN.md` prime |
| Playwright MCP | Piloter un vrai navigateur pour vérifier un rendu | `.mcp.json`, `npx @playwright/mcp@latest --browser chrome` | À viser sur `npm run dev` (`?demo=`), pas sur le HTML en `file://`. Premier lancement : Claude demande d'approuver le serveur |
| Spline MCP | Sculpter une scène 3D dans Spline | `.mcp.json`, serveur hébergé `https://mcp.spline.design/mcp` | Compte Spline requis, authentification par `/mcp` → spline → Authenticate. Produit un fichier Spline, pas du code ; à tester pour le chargement depuis `file://` avant de s'y fier |
| Orchestrateur, section « Idées et plans » (ex-`/contremaitre`, fusionné le 26/11) | Boîte à idées (`IDEES.md`), évaluation de la plus-value, plan et délégation par modèle | agent `.claude/agents/orchestrateur.md` (plus de skill) | Plus-value /25, coût S, M, L, verdict faire, planifier, prototype ou écarter |
| Connecteur Higgsfield | Génération et scènes 3D (`generate_3d`, `scene_builder_3d_*`), flux Blender | connecteur claude.ai (rien dans le dépôt) | Charger les instructions du preset (`get_preset_instructions` ; `/3d-jutsu` hors Blender Studio) avant le premier appel. Devis avant chaque génération (crédits) |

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
