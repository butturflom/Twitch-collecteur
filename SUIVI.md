# Suivi du projet Overlap

État au **20/12/2026** (§0 réécrit court le 20/12 ; son texte complet est archivé). Ce fichier est la référence de suivi : la mémoire de Claude y renvoie. À mettre à jour à chaque PR fusionnée ou décision prise.


## Décision du 17/12/2026 — « Playful Intelligence » remplace progressivement « Deep Space »

**L'utilisateur fait de « Playful Intelligence » la direction artistique officielle d'Overlap** (D17-1 à D17-4, §4) ; elle remplace progressivement « Deep Space », conservée avec Y2K Dreamscape comme direction historique. Le référentiel OADS est attendu (hors dépôt) ; rien de « Playful » n'est spécifié avant sa réception. Préparation : `DOSSIER-OPT-TRANSITION-PLAYFUL.md`. La section ci-dessous (09/12) reste vraie pour l'existant et pour les parties non visuelles (arbitrages du 17/12, D17-5 à D17-8 : `DESIGN.md` point d'entrée, OADS dans `design/oads/` à sa réception, Deep Space référence de l'existant pendant la migration).

## Décision du 09/12/2026 — nouvelle direction « Deep Space » (référentiel maître)

**L'utilisateur adopte le référentiel « Documentation Complète — Overlap » (PDF du 09/12) comme direction du projet** (décisions D9-13 à D9-20, §4). Pièce d'origine hors dépôt : `overlap-archives/atelier-design-2026-12-09/entrees-utilisateur/referentiel-maitre-2026-12-09.pdf` ; évaluation dans `IDEES.md` (R1).

- **Cible** : le grand public passionné de Twitch et de statistiques **s'ajoute** aux agences (qui restent en sommeil, D9-9, comme piste de revenus).
- **Accès** : l'outil reste **privé** (fichier local, lecture protégée par le code) ; l'ouverture d'un site public est un chantier à part, plus tard.
- **Design** : **Y2K DREAMSCAPE est retirée en entier** ; base neuve « Deep Space + verre sombre », `DESIGN.md` v2.0.
- **Feuille de route** : phase 1 socle et pages, phase 2 Ma Constellation et Faits marquants, phase 3 Partager cette vue, phase 4 Time-Machine (`IDEES.md`, « Plan en cours »).

La décision du 30/11 (Y2K DREAMSCAPE) et `PLAN-REFONTE-V2.md` sont remplacés (§5). Les fonctionnalités, la collecte, Supabase, les calculs et les modèles de données restent préservés ; aucun changement de données pour des raisons esthétiques.

## 0. Pour reprendre (mis à jour le 22/12)

### ▶ Reprise (état au 22/12)

Version courte, à lire avec `grep`. Le §0 complet tel qu'il était le 20/12 (relevés chiffrés, PR, détail de chaque chantier) est dans `archives/suivi-historique.md`, section « §0 au 20/12/2026, avant le ménage du contexte » : rien n'y a été retiré.

**État**
- Tableau de bord **2.6.1**, collecteur **1.6.19** en service sur le PC (vu le 12/12). Rétention **7, 1, 3, 3** (D1).
- **Base : 207 Mo sur 500 le 20/12 à 11:10 UTC**, après rattrapage du ménage (D20-1, STO-01, PR #261 : `cleanup()` par paquets, `vacuum full`, job `daily-cleanup` à 04:20 UTC). **Vérifié le 21/12 à 20:43 UTC** : premier passage de `daily-cleanup` en `succeeded` (13 s), aucune présence expirée, ménage horaire du collecteur de nouveau accepté (42 appels en 200 sur 24 h), base 258 Mo (deux jours de présences). Alerte à 400 Mo ; au-delà de 500 Mo, erreurs 402. Journaux Supabase : compteur des journaux **lus** dépassé, pas de `query_logs` sans accord.
- Faits : audit du 08/12 (L1 à L11), Deep Space phases 1 à 3 (2.1.0 à 2.5.0), S1 à S4 (`ETUDE-STATISTIQUE.md`), IO-1 et IO-2, chat partagé (1.6.18, 2.5.1), OPT-T0 à OPT-T3, ENV-A, ENV-B, ENV-C de C-1 à C-5 (PR #249 à #260), recette globale d'ENV-C (PR #266).
- Dépôt GitHub public : voulu. OSOS écarté. Control Center : vue dérivée, statuts par `node scripts/cc.mjs lot`.

**Échéances**
- **À partir du 26/12** : rejugement S4 (S1, C2 tel que défini, chat partagé), avec S2 et S3 sur la période entière (lecture seule, sur accord). **09/01/2027** : premières périodes disjointes pour C1 et C2.
- **17/01/2027** : première purge d'`ecoute` et de `chan_meta` (60 jours), déjà résumées (`daily_coverage`, `daily_followers`). Avant le **25/12** : purge des mots du 23 au 30/11 (les `kind_*` du 24 au 30/11 sont écrits).

**Attend l'utilisateur**
- **OPT, Playful Intelligence, à trancher maintenant (22/12)** : la **version C** de la maquette « Vue d'ensemble » est validée sur le plan artistique et devient la référence visuelle de toute l'application (D22-9 ; `DESIGN.md` §I.6, `design/oads/REFERENCE-VISUELLE-C.md`). « Vif » n'est plus la cible. **Audiences**, en maquette, est validée d'après C, avec trois règles communes (D22-11). Le **thème sombre** de ces deux pages est validé aussi (D22-12). **Rosters** est en maquette dans les deux thèmes. Attendent l'utilisateur : son avis sur Rosters, puis les autres pages (ATT-16). Rien n'est autorisé dans l'application.
- **OPT, historique du 20 au 22/12** : R1 levée le 20/12 (D20-2 : thèmes clair et sombre au choix de l'utilisateur) ; R3, aucune conformité à l'écran avant le prototype OPT-T5. OPT-T4 livré le 22/12 (tableau de bord 2.6.2, PR #267 ; rendu sombre inchangé, thème clair candidat hors production, D22-1), en attente de validation. OPT-T5 : prototype de Par chaîne livré le 22/12 (PR #269), thème clair gardé comme base mais jugé « bien trop pâle » (D22-3) ; force « Vif » retenue, haut et bas de page en violet (D22-4). OPT-T6 fusionné le 22/12 (2.6.3, PR #270) : Par chaîne et le cadre en clair, toujours hors production. Par chaîne et Audiences (2.6.4, PR #271) validées à l'écran par l'utilisateur (D22-6). OPT-T7 terminé : les six autres pages livrées d'affilée (2.6.5 à 2.6.10, PR #272) et validées à l'écran (D22-7). Le thème clair reste désactivé en production ; avant de l'activer : la Carte (OPT-T8, non autorisé), le sélecteur de thème, le thème des exports ; anomalies OPT-A1 à A3 sur autorisation séparée.
- **Environnement Claude** : recette globale d'ENV-C exécutée du 18 au 21/12 (restitutions hors dépôt, `rec-07-09/env-c/recette/`) : tests, essais D2 et B07 conformes ; documentation, sonde P0 et essai B09 conformes sous réserves ; deux écarts sur la règle de clôture (écritures sans accord, +469 tokens au démarrage pour un plafond de 300), corrigés par D21-1 (PR #266) et revérifiés sur le PC le 21/12 : essai de clôture sans aucune écriture, +295 tokens. **ENV-C clos par l'utilisateur le 21/12, recevable sous réserves** : un seul essai de clôture, modèle passé de Sonnet 5.5 à 5.6 entre les deux essais, marge de 5 tokens, arrêt avant un accès à la base non prouvé outils visibles (VER-06). ENV-D : inventaire seulement. C12 suivi par VER-06 : aucun appel Supabase autorisé. Ménage du contexte de démarrage : PR #262 fusionnée le 20/12 (`61bc8b5`) ; mesure sur le PC : démarrage de l'orchestrateur 69 444 → 62 198 tokens, B08 conforme (avant : compactions en boucle) ; ensuite, côté PC (réglages de l'utilisateur, 20/12) : démarrage à 55,6 k, fenêtre `CLAUDE_CODE_AUTO_COMPACT_WINDOW` portée durablement à 400 000. Chantier clos par l'utilisateur le 20/12.
- **Vitrine démo** (V0, V1 faits, non publiée) : reste V2 et V3 ; le bundle contient encore de vrais noms jamais affichés.
- **B0, contrat de Twitch** : no-go sans permission écrite de Twitch ; à trancher : demander la permission, vitrine sans donnée de Twitch, ou rester sur A (`CONFORMITE.md` §2).
- **S4** : aucune métrique robuste. À trancher : « Communautés les plus impliquées », le rang « Nᵉ sur M » de Par chaîne et la phrase du bilan des raids classent ou jugent encore par des métriques instables.
- **S3** : cinq choix (§11.6) et dix écarts avec l'existant (§11.4) de `ETUDE-STATISTIQUE.md`. **S2** : seuils de couverture 95 % et 80 % à valider. **S1** : R10 à relire entre 23:00 et 23:59 UTC ; `unique_raiders` vaut toujours 1.
- **Débit disque** : après IO-2, les mises à jour baissent mais pas les écritures disque ; IO-3 à évaluer (`IDEES.md`).
- **ATT-00, séance de verdict sur les vraies données** : tout ce qui depuis la 2.0.43 n'a été vu qu'en démo (Deep Space, Ma Constellation, partage, chat partagé, rapports).
- Ordre à fixer : restes de D4 à D6, L5, S5. Suites Deep Space proposées le 10/12 (phase 3 bis, phase 4) : `IDEES.md`, « Plan en cours ». Repoussés : Agences et rendez-vous (D9-9), hébergement, ouverture publique (D9-14).

**Ouvert**
- Plantage natif de Node (L3, code 0xC0000409, rare, relance en 5 min) et restes de L3 (`lots-refuses/` sans outil de renvoi, `en-attente.json` sans limite d'âge).
- Restes de D4 à D6 (petits défauts mobiles et PDF) ; Net Reach limité aux 30 premières chaînes ; erreur 401 en console non identifiée. Écarts de la base et des rollups : §6 bis.

**Non vérifié et limites**
- Interface jamais vue sur vrai téléphone, Firefox, Safari ni lecteur d'écran ; collecteur : relance automatique jamais éprouvée ; `schema.sql` jamais essayé sur un projet neuf, **pas de rejeu complet en production sans « oui » explicite**.
- Données : trou du 02/12 (15:09 à 17:53), 01/12 partiel, 23 et 24/11 probablement gonflés.

**Dossiers et pièges**
- Le contrôle d'auto-mode a refusé le 05/12 des écritures en base, une fusion, un push, une branche et un agent : ne pas contourner. Un accord qui nomme les actions a suffi ; sinon, donner la commande à l'utilisateur.
- Worktrees `lot4a-hero`, `b3d-9` (D7) et `lot4b-mobile` gardés. Archives hors dépôt : `C:/Users/User/Documents/overlap-archives/`.
- Suppressions en masse refusées ; dans l'outil Bash, un heredoc perd les doubles barres obliques inverses ; ne jamais arrêter `node` par son nom (le collecteur tourne sur ce PC).

Historique : `archives/suivi-historique.md` (§0 antérieurs, §1, §2, §6 à §17 archivés le 09/12/2026, §0 du 20/12).

## 1. État en bref (archivé le 09/12 : voir `archives/suivi-historique.md`)

L'état à jour est au §0. Les mesures de stockage du 25/11 citées par `COUTS-CLIENTS.md` (§1, §15) sont dans l'archive.

## 2. Pull requests (archivé le 09/12 : voir `archives/suivi-historique.md`)

La liste complète est sur GitHub (`gh pr list --state all`) ; les PR récentes sont dans `CHANGELOG.md` et dans `control-center/` (journal).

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
| Produit | Cibles : agences et talent managers d'abord, en service (une base par client, rapport livré) ; streamers, des petits aux gros, ensuite, sur un service hébergé. Valider la demande auprès de 3 à 5 agences avant de construire. **Complété le 09/12 (D9-13)** : le grand public passionné s'ajoute et guide l'interface ; agences en sommeil (D9-9) | 25/11, 09/12 | 09/12 | §12, §12 bis, D9-13 |
| Produit | Mono-utilisateur tant que comptes, partage et vie privée ne sont pas revus ; multi-utilisateur seulement sur demande réelle ; Client View et mode « agence » abandonnés. **Confirmé le 09/12 (D9-14)** : l'outil reste privé jusqu'au chantier « ouverture publique » | 24/11, 25/11 | 09/12 | §12, `PRODUCT.md`, D9-14 |
| Produit | Chantier D (hébergement, comptes) après un premier contrat : base commune avec droits sur offre payante (base par client si le juriste refuse), secret Twitch chez l'opérateur, collecteur 24 h/24 ; VPS de côté d'ici là | 25/11 | 02/12 | §16, `IDEES.md` (chantier D) |
| Produit | Gratuit ou payant : à décider avec la demande | 25/11 | 02/12 | §12 bis |
| Produit | Règle de tri : une fonctionnalité aide une agence ou un streamer à décider à partir de ce qu'on mesure, ou fiabilise la collecte | 29/11 | 02/12 | `PRODUCT.md` |
| Produit | Nom « Overlap » seul ; noms techniques inchangés | 29/11 | 02/12 | `PRODUCT.md` |
| Produit | Mascotte et carte à collectionner de côté, **hors de la campagne design** (confirmé le 05/12) ; la mascotte doit devenir à terme l'identité de l'application | 29/11, 05/12 | 05/12 | `IDEES.md` |
| Produit | **Campagne design D0 à D9 sur liste fermée, puis audit complet (05/12).** **Butoir du 20/12 sans objet depuis le 09/12 : D0 à D9 sont tous livrés, il ne reste que les verdicts (séance ATT-00, §0).** Remplace, dans la ligne « Calendrier » ci-dessous, la limite aux premiers lots de refonte ; les échéances de données et la prospection en janvier restent | 05/12 | 05/12 | `IDEES.md` (« Campagne design ») |
| Design | **Composants communs (D2)** (rendu « mat opaque » remplacé par le verre sombre de `DESIGN.md` v2.0, D9-15 ; le reste tient jusqu'à la phase 1) : cartes, listes, états et badge « En direct » unique en variante A « sobre, mat opaque » ; sélecteur de période, boutons, puces, « i » et notes de méthode inchangés ; voiles à la couleur des chaînes retirés | 05/12 | 05/12 | `IDEES.md`, `CHANGELOG.md` 2.0.44 |
| Design | **« Par chaîne » (D3)** : sur téléphone, blocs secondaires repliés avec une description sans chiffre, « Changements de jeu » en liste ; sur ordinateur, page dépliée avec liens « Aller à » seuls | 05/12 | 05/12 | `CHANGELOG.md` 2.0.45 |
| Design | **D3 à D5, choix faits sur « avec tes recommandations »** : ordre des blocs de « Par chaîne » gardé, bloc de raid en erreur ouvert d'office ; tables du direct en liste sur téléphone, empilées sous 1200 px ; « — » quand rien n'est relevé ; barres de chevauchement à l'écran, au PDF et au rapport mensuel, avec les pages en plus ; carte des migrations intacte jusqu'au 8/12 ; lots enchaînés sans validation entre deux | 05/12 | 05/12 | `CHANGELOG.md` 2.0.46 à 2.0.48 |
| Design | **D4 et D5 validés** par l'utilisateur. **Planète endormie (D6)** : « comme la Carte », grisée, assombrie, sans halo, fixe ; seulement sur les chaînes hors ligne de la Vue d'ensemble, jamais si le statut est inconnu. Tables de Par jeu et Chat en liste sur téléphone, de Clip sous 1200 px ; boutons et champs de Réglages à 48 px sur téléphone (choix de l'orchestrateur) | 05/12 | 05/12 | `CHANGELOG.md` 2.0.49 |
| Design | **D6 validé par l'utilisateur le 07/12** ; les contrôles sur vraies données et appareils restent distincts et listés au §0 | 07/12 | 07/12 | décision utilisateur dans cette conversation |
| Outils | Journaux Supabase : pas d'appel `query_logs` sans accord tant que le compteur des journaux lus est dépassé | 05/12 | 05/12 | §0 |
| Produit | **Dépôt GitHub public : voulu** par l'utilisateur, `SUIVI.md` §6 bis (faiblesses de la base) compris. Ne jamais y mettre de secret ; la lecture repose sur la solidité du code du tableau | 05/12 | 05/12 | cette ligne |
| Produit | **Système d'orchestration OSOS écarté** : un seul orchestrateur, un seul suivi. Ordre : campagne design, puis audit complet, puis étude statistique (S1 à S5). Aucun indice communautaire composite avant une étude de robustesse et la validation de l'utilisateur (proposé par l'orchestrateur) | 05/12 | 05/12 | `IDEES.md` (« OSOS écarté ») |
| Produit | Prototyper avant tout changement visuel important ; l'utilisateur choisit sur prototypes | avant le 25/11 | 02/12 | `PRODUCT.md`, `DESIGN.md` |
| Produit | Page d'accueil une fois par navigateur (`?accueil`). L'intro en Bubble 3D est retirée avec Y2K (D9-15) ; la Carte devient l'onglet d'ouverture (D9-17) | 25/11, 26/11, 09/12 | 09/12 | §13, D9-15, D9-17 |
| Produit | Calendrier : analyses puis prospection fin décembre à janvier. **Q1 tranchée le 02/12 : recommandation suivie** : alterner un lot de refonte et les échéances de données (rythme le 8/12, trajectoire le 23/12 : **glissée en janvier le 09/12**, chantier « Agences »), garder la prospection en janvier ; d'ici là, limiter la refonte aux premiers lots (socle, correctifs mobiles, puis Audiences et Vue d'ensemble selon l'avancement) (**cette limite est levée le 05/12** : campagne design, ligne ci-dessus) | 25/11, 02/12 | 05/12 | §12 |
| Design | **Charte « Deep Space + verre sombre » (`DESIGN.md` v2.0, 09/12)** : remplace Y2K DREAMSCAPE en entier (D9-15) ; tout en sombre | 09/12 | 09/12 | `DESIGN.md`, D9-15 |
| 3D | **Blender est l'outil à privilégier pour les images 3D de l'application** (Blender 5.3 en local, rendus ou glTF livrés dans le fichier HTML unique, jamais une dépendance d'exécution web). Three.js reste un complément autorisé (§16) ; la sphère de flux de la Carte passe par un prototype isolé (D9-16). Les titres en rendus Blender (02/12) sont retirés (D9-11). Higgsfield seulement sur accord (devis, N2) | 02/12, 09/12 | 09/12 | cette ligne ; D9-16 |
| Design | Barre latérale toujours sombre ; quatre groupes (Observatoire, Analyse et flux, Exploration, Configuration), à réordonner en phase 1 selon les trois cercles du référentiel (D9-17) | 25/11, 02/12 | 09/12 | `DESIGN.md`, D9-17 |
| Design | Cibles : 48 px pour l'action principale et sur mobile, 36 à 40 px pour les contrôles desktop | 02/12 | 09/12 | `DESIGN.md` v2.0 |
| Design | Refusés : Orbitron, suppression des couleurs d'alerte, ciel 3D (canvas) de la Carte sur les autres pages. **Levés le 09/12** : flou derrière les cartes (D9-11) ; palette bleutée (fond #080918, D9-15) | 25/11, 09/12 | 09/12 | §17, D9-11, D9-15 |
| Design | Libellés en casse de phrase, pas de capitales espacées (seule exception, 05/12 : le logo) | avant le 25/11, 05/12 | 05/12 | à reporter dans `DESIGN.md` |
| Design | Une chaîne est toujours sa planète (avatars, légendes, info-bulles) ; couleur de la chaîne sur sa planète | 25/11, 26/11 | 02/12 | `IDEES.md` (A, E) |
| Design | Planètes R5 « B2 » : photo qui remplit la planète, 5 formes (pas d'anneau), reflets réduits ; ne pas y toucher sans demande. **Q3 tranchée le 02/12** : les planètes low-poly R5 restent en production ; **09/12 (D9-16)** : planètes agrandies, aucun anneau ni décoration, planète Twitch comprise ; la planète Y2K n'est plus prototypée | 27/11, 02/12 | 02/12 | §0, `DESIGN.md` |
| Design | Constellation centrée au-dessus du texte dans Recoupements ; anneaux de croissance et lunes seulement après un prototype | 25/11, 27/11 | 02/12 | §11, §17 |
| Design | Three.js en complément ; moteur de la Carte impératif dans `legacy.js` ; prototype isolé avec go/no-go sur une surface neuve | 25/11 | 02/12 | §16 |
| Carte | Règle des deux temps (planète = présent, liens = tout le détail, pas de période) ; direct par défaut, hors ligne masqués ou endormis | 26/11, 27/11 | 02/12 | §0, `IDEES.md` |
| Carte | Moteur : ciel simple, icosphère Twitch, orbites à 16°, glisser, Globe (G/Alt), pause non sauvegardée ; fiche par-dessus, 46 % au plus (C3) | jusqu'au 25/11, 02/12 | 02/12 | mémoire, `PROPOSITIONS.md` |
| Carte | Menu à droite (touche M), filtres comptés sur la rubrique ; légende sur la carte, repliée par défaut (C1) ; **repliée aussi à la première visite, sur tous les écrans (05/12, remplace le « dépliée à la première visite » du 02/12)** ; sur mobile, commandes sous la carte (C2). Liste fermée D1 validée le 05/12, la réserve du moteur (D1-6) écartée | 25/11, 02/12, 05/12 | 05/12 | §15, `PROPOSITIONS.md`, `captures-c0/d0/` |
| Pages | Onglet Audiences (Chevauchement et Flux) ; Net Reach reste dans Rosters | 27/11, 02/12 | 02/12 | `PROPOSITIONS.md` (A1) |
| Pages | « Aujourd'hui » par défaut ; viewers max ; « 96 % » en tête d'Audiences ; bloc « En ce moment » ; raids reçus en liste fixe dans le haut de la Vue d'ensemble (O1) | 27/11, 02/12 | 02/12 | `IDEES.md`, `PROPOSITIONS.md` |
| Mobile | Corriger les défauts (lisible à 320 et 390 px, rien de rogné) sans fonctions propres au téléphone ; déplacer une commande ou une pastille pour qu'elle ne recouvre plus rien (barre d'état de l'en-tête, commandes de la Carte) est une correction, permise (Q5) ; sur mobile, sections du bas repliées (O2) et matrice en liste (A2) | 02/12 | 02/12 | `DESIGN.md` §10 |
| Données | Sel fixe ; purge par `cleanup()` ; rollups `daily_*` jamais purgés ; viewers uniques par HyperLogLog, sans exclusifs ni paires en estimation ; hash `u` gardé entier | 25/11 | 02/12 | §3, plan V2 |
| Données | **Rétention : 7, 1, 3, 3 jours, tranchée par D1 (08/12) et confirmée le 09/12** par ce que le collecteur déclare à la base (`joursDetailMinute` = 7, `joursPresence` = 1, `joursEvenements` = 3, `joursReleves` = 3, ordre de `LISEZMOI.md` §5), défauts alignés partout depuis la 1.6.15 ; `config.json` non lu. Pas de passage à 3 j ni à 2 j. Remplace « on reste sur 7 et 14 jours » (02/12) et « à confirmer dans `config.json` » (04/12), textes dans `archives/suivi-historique.md` | 02/12, 04/12, 09/12 | 09/12 | §0, §8 |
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
| Pilotage | Pour un style visuel : demander des références avant de prototyper (leçon du chantier B3D) | 03/12 | 03/12 | `IDEES.md`, mémoire |
| Pilotage | Niveaux N0 à N3 ; Supabase en direct, même en lecture = N2 (accord explicite) ; écriture, déploiement, irréversible = N3 | 26/11, 01/12 | 02/12 | `orchestrateur.md` |
| Pilotage | Fusion des PR autorisée en permanence ; pas de commit direct sur `main`, pas de `git push --force` | 26/11 | 02/12 | `orchestrateur.md` |
| Pilotage | Un chantier à la fois, lancé sur « lance » (N3 pour le périmètre du plan) ; « je te laisse décider » = trancher et noter | 26/11, 27/11, 01/12 | 02/12 | §0, mémoire |
| Pilotage | Une modification du tableau de bord = un numéro de version ; `npm run build` après toute modification de `app/src` | 25/11, 26/11 | 02/12 | `CLAUDE.md` |
| Pilotage | Comptes rendus : « lance ceci dans <chemin> : » et bloc de statut en trois lignes | 26/11 | 02/12 | mémoire, `orchestrateur.md` |
| Écartées | Sponsors, deals, brand safety, démographie ; découverte pour marques ; prédiction à 90 j ; tuyaux A→B→C (C3) ; tout dans la Vue d'ensemble ; raids de toute la plateforme ; machine à énergie ; Carte en Three.js sans prototype go/no-go (D9-16) ; 6e forme à anneau ; deux modes Agence et Streamer ; indice de santé du chat | 25/11-29/11 | 02/12 | §11, `IDEES.md` |
| Données | **Vue d'ensemble sur les rollups (04/12)** : Activité et Participation, sur 7 jours, 30 jours et Tout, lues dans les rollups quotidiens (participation validée par l'utilisateur) ; recoupements, trajets, modération et courbes par minute restent au brut, en attente de choix (§0) | 04/12 | 04/12 | §0, `CHANGELOG.md` 2.0.29 et 2.0.30 |

| Données | **Tranché le 04/12 (transmis par la session coordinatrice)** : recoupements de la Vue d'ensemble sur une période = **« personnes-jours »** lus dans `daily_overlap_matrix`, libellé sans « distinctes » ; **pas d'estimation HyperLogLog, §4 n'est pas rouvert** ; prototype HyperLogLog **non lancé** ; trajets : passages par jour, jamais « personnes distinctes » ; modération : **rollup quotidien décidé, planifié en lot B, pas encore exécuté** | 04/12 | 04/12 | `IDEES.md` (« Chantier Vue d'ensemble sur les rollups ») |

**À trancher (utilisateur)** : courbes par minute au-delà de 7 jours (écartées par moi, à confirmer si le besoin revient) . La rétention est tranchée (D1, ligne « Données » ci-dessus). Les recoupements et la modération sont tranchés (ligne ci-dessus). Avant le 04/12 : rien. Q1 (calendrier), Q2 (intro refaite en Bubble 3D) et Q3 (planètes R5 gardées, Y2K prototypée ensuite) sont tranchées le 02/12 par l'utilisateur ; Q4 (convention des lueurs) et Q5 (barres mobiles lues comme des corrections de défauts) le sont aussi, et inscrites dans `DESIGN.md` §7 et §10.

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

### Décisions du 09/12/2026 (ordre des chantiers)

| Réf. | Décision |
|---|---|
| D9-1 | **Ordre validé** (liste du §0, remplace celui du plan de l'audit) ; L11 passe de P3 à P2 ; chantier D dormant. En parallèle, à l'utilisateur : remesure de la base, script des index, choix du stockage durable, séance de verdict à l'écran (ATT-00). |
| D9-2 | **L3 fusionnée** (PR #199, collecteur 1.6.16) après relecture du diff ; essayée sur fausse base seulement. |
| D9-3 | **Trajectoire à 30 jours glissée** du 23/12 à janvier, dans le chantier « Agences » (pente, écart à la moyenne, jamais une prédiction ; aussi dans le rapport mensuel). |
| D9-4 | **Fusions** : L12 dans S2 ; P6 (petites chaînes, jamais livré) dans S4 ; L8 absorbe les garde-fous (ATT-05), « code du tableau, essais par lecture non comptés », les faiblesses a, b, c de l'ancien §6 bis et le point de conformité de L7 ; L10 absorbe ATT-10 et le « Ménage » de l'ancien §0. L5 ne répond pas au dépassement des journaux Supabase. |
| D9-5 | **Échéances fermées** : butoir du 20/12 de la campagne design (sans objet, tout est livré) ; carte des migrations du 8/12 (gardée, tranchée par la réorganisation des onglets) ; rétention (D1, ligne « Données » ci-dessus). |
| D9-6 | **Stockage durable : A puis B choisis le 09/12** (A : script des index, par l'utilisateur ; B : L7b). C et D en réserve (`IDEES.md`). |
| D9-7 | **CI et protection de `main` (D6, L9)** : job `verifier` (PR #203) requis, PR exigée, administrateurs non soumis, ni force-push ni suppression. |
| D9-8 | **L8 (PR #204)** : D2 arrondi à la minute accepté (« délai médian » des trajets ±1 min) ; D3 filtres de forme + purge nocturne des mots rares ; D4 plancher de 16 caractères, un code court n'est jamais régénéré ; garde-fous posés. |
| D9-9 | **Agences repoussé** jusqu'au début réel de la prospection (décision du 09/12) : rapport mensuel avec analyses récentes, essai sur vraie base, rendez-vous, trajectoire à 30 jours. Priorité au design restant et au reste important. |
| D9-10 | **Atelier design (09/12)** : l'utilisateur n'est pas satisfait de l'aspect actuel (trop dense et trop de texte, hiérarchie floue, pas assez immersif, cartes et boîtes). Annotations des 9 pages, dossier de références et maquette de la Carte reçus ; évaluation dans `IDEES.md` (A1) ; pièces dans `overlap-archives/atelier-design-2026-12-09/`. Plan : décisions, puis socle et prototype de la Vue d'ensemble, puis page par page, un lot à la fois ; Carte 3D en prototype isolé à la fin. |
| D9-11 | **Refus du §4 levés le 09/12** : (a) **flou et verre sombre derrière les cartes** (refus du 25/11) : levé, sans condition posée par l'utilisateur ; le contraste 4,5:1 et `prefers-reduced-motion` restent des règles de `DESIGN.md` et seront mesurés ; (b) **titres Quantico laqués** (décision du 04/12) et **Hero de la Vue d'ensemble** (C0, 02/12) : retirés, titre simple dans une barre compacte. **Notes sous les chiffres** : une note qui change la lecture d'un chiffre reste visible en une ligne, le reste va dans un « ⓘ » qui s'ouvre au clic, au toucher et au clavier (pas de survol seul). **Fond** : #171426 ou #080918 tranché sur prototype. |
| D9-12 | **Encore à trancher** (pas levés) : fond « espace profond » sur toutes les pages (image ou CSS statique, pas de canvas 3D) ; lueurs (bordure qui suit le curseur, bloom : `DESIGN.md` §7) ; planètes sans anneaux et agrandies (R5 « B2 ») ; sphère de flux 3D de la Carte (moteur de `legacy.js`). Tant que l'utilisateur n'a pas dit « oui », les refus correspondants restent en vigueur. |
| D9-13 | **Référentiel maître adopté** (PDF « Documentation Complète — Overlap », 09/12 ; `IDEES.md` R1). **Cible** : le grand public passionné de Twitch et de statistiques **s'ajoute** aux agences ; il guide l'interface, les agences restent en sommeil (D9-9) comme piste de revenus. La règle de tri de `PRODUCT.md` s'étend aux passionnés. |
| D9-14 | **L'outil reste privé** (fichier local, lecture par `board_ok()`, un utilisateur). Un site public (hébergement, collecteur 24 h/24, lecture sans code, conditions de Twitch, coût) est un chantier « ouverture publique » à évaluer à part, avant la phase 3 (Partager). |
| D9-15 | **Y2K DREAMSCAPE retirée en entier** (« repartir avec une base neuve et cohérente ») : palette violet-rose-or, Bubble 3D, Soft 3D/Glossy, alternance des thèmes, titres laqués, Hero, intro Bubble 3D, logo aux deux orbes irisés. Base neuve : `DESIGN.md` v2.0 (fond #080918, verre sombre, accents cyan #75DFF5 et indigo #3A22A8 réservés à l'actif). Gardés car ce sont des règles de lecture, pas du style : couleur propre à chaque chaîne sur sa planète, contraste 4,5:1, `prefers-reduced-motion`, cibles tactiles, mobile lisible. Mascotte : toujours de côté. Logo : à refaire plus tard dans la direction neuve. `PLAN-REFONTE-V2.md` devient historique. |
| D9-16 | **Carte** : fond espace profond, planètes de streamers agrandies sans anneaux ni décorations (planète Twitch comprise), étiquettes décalées, fiche au clic à 3 informations et micro-courbe, ouverture en deux temps. **Sphère de flux 3D** : direction retenue, **prototype isolé d'abord** (go/no-go : poids dans le HTML unique, 55 images/s à 100 planètes, `file://`, contraste des étiquettes). Tranche D9-12. |
| D9-17 | **Navigation** : la Carte devient l'onglet d'ouverture ; pages rangées en trois cercles (Carte ; Audiences, Rosters, Par jeu ; Par chaîne, Chat, Clip, Vue d'ensemble), Réglages en bas ; une barre supérieure compacte et un seul sélecteur de période par page ; 3 onglets internes au plus ; tout pseudo et toute planète cliquables. |
| D9-18 | **Réserves d'honnêteté retenues** (orchestrateur, non contestées) : arcs toujours entre deux chaînes, jamais « vers Twitch » ; pas de « taux d'overlap » d'une chaîne seule (fiche : chaîne la plus proche et part en commun) ; « des viewers actifs du chat », jamais « de l'audience », dans les Faits marquants ; une note qui change la lecture d'un chiffre reste visible sur une ligne (D9-11) ; seuils calés sur les données ; ni images d'emotes 7TV, BTTV, FFZ, ni « Équipe Esport », ni jauge des Mo de la base pour l'instant. |
| D9-19 | **Feuille de route** : phase 1 socle et pages (Carte 2D, puis page par page ; L6b à L6d fondus) ; phase 2 Ma Constellation, puis prototype des Faits marquants (détecteur en lecture seule) ; phase 3 Partager cette vue ; phase 4 Time-Machine (table horaire, place en base). Tables pré-calculées et contrôle des données (Zod) arrivent avec la fonction qui les demande. Échéances de données (S2 avant ~22/01) maintenues. |
| D9-20 | **Fond #080918** tranché par le référentiel (remplace « #171426 ou #080918 sur prototype » de D9-11). |
| D10-1 | **Ouverture publique (10/12, `IDEES.md` R2)** : option A seule. L'outil reste privé et « Partager cette vue » fabrique dans la page une image HD, sans lien vers la base ni donnée brute. Le site public d'instantanés statiques (B) est réévalué en janvier : contrat de Twitch lu, base stable sous 400 Mo, collecte fiable. Le site sans code (C) et l'API publique (D) sont écartés. |
| D10-2 | **Images partagées** : noms des chaînes et planètes de couleur, **sans photo de profil Twitch**, tant que le contrat et le guide de marque de Twitch ne sont pas lus. Garde-fous du lot : paires au chat partagé (> 80 % en commun) exclues ou marquées, aucune paire sous 10 en commun, rien qui mène à la base (ni URL, ni code, ni chemin local, ni métadonnée), mot « Overlap » en texte à la place du logo (D9-15). |
| D10-3 | **Projet Vercel « overlap »** : déconnecter le dépôt jusqu'à l'option B (action de l'utilisateur dans Vercel ; rien ne le configure dans le dépôt). |
| D12-1 | **B rouvert, lot B0 (12/12)** : à la demande de l'utilisateur, l'option B (site public d'instantanés) est réévaluée avant janvier, en commençant par la lecture du contrat de Twitch (B0, fait). Résultat : **no-go sans permission écrite de Twitch** ; aucun lot B1 à B3 n'est lancé tant que l'utilisateur n'a pas choisi (demander la permission, vitrine démo sans donnée de Twitch, ou rester sur A). Amende D10-1 sur la date de réévaluation ; D10-3 (déconnecter Vercel) reste en vigueur. |
| D12-2 | **Vitrine démo publique (12/12)** : après B0 (no-go sur un site de données réelles sans permission écrite de Twitch), l'utilisateur choisit l'option (2) : vitrine publique **à données 100 % fictives**, sans donnée ni marque de Twitch, pour tester s'il y a du trafic. Toutes les pages sauf Réglages ; **aucun appel à l'action** (ni contact ni formulaire), trafic mesuré seulement ; **projet Vercel dédié** (action de l'utilisateur). D10-3 reste en vigueur pour le projet « overlap » existant. Lots V0 à V3, un à la fois : V0 (build séparé) et V1 (contenu fictif) faits ; V2 (Vercel, mesure d'audience sans cookie, texte de vie privée exact) et V3 (test, seuils écrits avant) à venir ; déploiement sur demande explicite. |
| D12-3 | **Arbitrages S4 (12/12)**, validés par l'utilisateur (`ETUDE-STATISTIQUE.md` §12.8) : (1) les seuils du §12.3 ne changent pas après lecture des résultats : la densité du réseau (S2) reste « instable » ; (2) bilan des raids par chaîne (I2) : jamais de « hausse » ni de « baisse » à l'écran ; (3) le nombre de journées écartées s'affiche à côté du chiffre ; (4) variations d'audience (C1, C2) : aucun classement « plus forte hausse » avant le 09/01/2027 ; (5) part qui écrit chaque minute (P1) : ni classement ni comparaison de périodes ; (6) une seule séance de rejugement, à partir du 26/12. **Portée** : la restitution S5. Les écrans existants ne sont pas modifiés ; deux sont à trancher (voir §0). |

### Décisions du 17/12/2026 (chantier OPT, Overlap Playful Transition)

| Réf. | Décision |
|---|---|
| D17-1 | **Direction artistique (17/12)** : « Playful Intelligence » devient la direction officielle d'Overlap et **remplace progressivement « Deep Space »** (`DESIGN.md` v2.0, D9-15, D9-16, D9-20 pour la partie visuelle). Y2K Dreamscape et Deep Space sont conservées comme **directions historiques**, plus comme cibles. `DESIGN.md` v2.0 reste la référence de l'existant jusqu'à réception de l'OADS et bascule par lots (statut précis à confirmer, `DOSSIER-OPT-TRANSITION-PLAYFUL.md` §13 Q1). |
| D17-2 | **OADS** (Overlap Adaptive Design System) : référentiel complet en cours de rédaction **hors dépôt**, à transmettre. **Aucune spécification « Playful » (palette, typographie, composants) n'est écrite ou déduite avant sa réception.** Sa place dans la hiérarchie des sources est à trancher (`DOSSIER-OPT…` §13 Q2, Q6). |
| D17-3 | **Chantier OPT, préparation en lecture seule (OPT-00 à OPT-08)** : dossier `DOSSIER-OPT-TRANSITION-PLAYFUL.md`. Il **n'autorise pas la refonte** : tout lot visuel attend la réception de l'OADS (porte ATT-13), un « lance » par lot, la validation de l'utilisateur entre deux lots. |
| D17-4 | **Préservé** : fonctionnalités, données historiques, calculs, collecteur, Supabase, travaux en cours, décisions historiques, propositions non retenues ou reportées ; aucun chantier supprimé ; **OSOS reste écarté** (`IDEES.md`) ; un seul orchestrateur, un seul Control Center (vue dérivée, D5), aucune source d'autorité concurrente ; niveaux N0 à N3 inchangés. |
| D17-5 | **Arbitrages OPT, bloc A, documentation (17/12)** : « Playful Intelligence » est la direction artistique officielle ; l'OADS sera intégré dans `design/oads/` (à sa transmission complète, rien d'anticipé) ; `DESIGN.md` reste le **point d'entrée artistique** et documente l'état de la migration ; Deep Space est la référence historique et celle de l'implémentation existante pendant la migration ; Y2K Dreamscape reste historique ; les décisions non visuelles précédentes restent applicables (D9-13 à D9-20 hors partie visuelle) ; une seule source d'autorité par information ; le Control Center existant est conservé ; **l'orchestrateur existant** assure la coordination et le contrôle de conformité à l'OADS ; aucun nouvel orchestrateur ni agent permanent de conformité sans justification et autorisation. Répond aux questions Q1, Q2, Q6, Q7 et Q8 du dossier OPT. |
| D17-6 | **Bloc B, sécurisation (17/12)** : lot **OPT-T0** autorisé, en préservant tous les travaux existants et dans les autorisations Git en vigueur (aucune suppression de branche, worktree, fichier ou travail non fusionné ; aucune opération destructive ; commit, push, fusion et tag présentés à part quand une autorisation de plus est requise). Répond à Q3, sauf le tag (à autoriser). |
| D17-7 | **Bloc C, non-régression (17/12)** : lot **OPT-T1** autorisé : état de référence fonctionnel, visuel et technique avant la refonte, sur données fictives ou anonymisées ; anomalies relevées avec preuves, **jamais corrigées d'office**. Répond à Q4. |
| D17-8 | **Bloc D, sécurité et limites (17/12)** : protections d'accès à Supabase maintenues ; contradiction C12 examinée sans accès à Supabase ; **aucune modification de la base, du collecteur ni de l'infrastructure de production** ; ni refonte artistique, ni migration Canvas vers Three.js, ni changement de calcul, ni suppression de fonctionnalité, ni dépendance nouvelle, ni déploiement, ni OSOS. La refonte attend l'OADS complet et la roadmap commune validée. |
| D17-9 | **Q5, travaux visuels Deep Space non terminés (17/12)** : **suspendus**, ni abandonnés ni supprimés. Développement purement artistique Deep Space : suspendu ; fonctionnalité métier indépendante du design, collecte, calculs : préservés et évalués à part ; correctifs de sécurité : selon les autorisations en vigueur ; correctifs fonctionnels : évalués à part ; prototypes visuels et assets : conservés ; documentation historique : archivée au moment voulu (OPT-T3). Inventaire : `DOSSIER-OPT-TRANSITION-PLAYFUL.md` C.6. Le registre n'a pas d'état « suspendu » : convention « SUSPENDU (D17-9) » en tête de la prochaine action, statut inchangé ; la distinction suspendu / bloqué relève d'ENV-C. |
| D17-10 | **Q9, travaux Git non commités (17/12)** : préservés intégralement (worktree OPT historique `busy-clarke-e823d8`, `reessayer-accueil`, `etat-mobile-a11y`) ; rien supprimé, écrasé, fusionné ni réorganisé d'office ; ni `reset --hard`, ni `clean`, ni suppression de worktree, de branche ou de remise, ni force-push. Le ménage est reporté au lot ENV-D. |
| D17-11 | **Q11, statut des directions artistiques (17/12)** : Playful Intelligence = direction officielle ; OADS = référentiel cible en construction externe ; Deep Space v2.0 = référence de l'implémentation en service jusqu'à la bascule ; Y2K DREAMSCAPE = historique ; anciens prototypes et planches = patrimoine conservé. `DESIGN.md` reste le point d'entrée. Le changement définitif de statut de Deep Space et son archivage documentaire se font à OPT-T3. D'ici l'OADS complet : aucune règle, palette, jeton, composant ou planète « Playful », aucun système de design concurrent. |
| D17-12 | **Autorisations de clôture (17/12)** : tag de restauration `archive/avant-opt-2026-12-17` sur `ff604dc` (fusion de la PR #248) ; publication des 13 tags `archive/*` contrôlés, un par un, sans écrasement ; extension minimale de la règle `ask` Supabase aux outils des sessions cloud (C12, rattaché à ENV-B). Ne valent pas extension générale : pas de requête Supabase, pas de fusion automatique de nouvelle PR. |
| D17-13 | **Environnement de travail Claude (17/12)** : identifiants **ENV-07** (orchestrateur), **ENV-08** (compétences, autorisations), **ENV-09** (Control Center), anciens REC-07 à REC-09 gardés en alias. Quatre lots : **ENV-A** contexte et hooks, **ENV-B** routage, skills, autorisations, **ENV-C** Control Center (schéma du registre inchangé, aucun registre concurrent), **ENV-D** Git et local (**inventaire seulement**, aucune suppression de worktree, branche ou réglage). Expérimentation isolée et réversible, banc B01 à B09 rejoué avant et après, résultats présentés avant toute intégration. UI/UX Pro Max = outil de recherche, pas de Design System concurrent de l'OADS. Règle d'autonomie (ENV-A.1) : une décision trouvée qui ne contredit pas la demande ne bloque pas ; elle ne lève ni N0 à N3, ni la sécurité, ni les trois cas de confirmation. Le critère initial de −15 % de tokens bruts reste **non atteint** ; critère complémentaire proposé sur la part contrôlable. |
| D17-14 | **Recette OPT-T2 et porte G1 (18/12)** : l'**OADS v1.0 est recevable sous réserves** ; G1 franchie ; principe de la roadmap réconciliée accepté, sous réserve de conserver tous les chantiers, dépendances et validations intermédiaires. **Validation documentaire seulement**, pas validation anticipée de l'implémentation artistique, fonctionnelle ou technique. Réserves : **R1** thème ouvert jusqu'à décision explicite de l'utilisateur (s'appuyer sur F03 pour les espaces analytiques et les environnements sombres pour l'immersif, sans rouvrir les décisions artistiques validées), à résoudre avant OPT-T4 et OPT-T5 ; **R2** états de l'OADS actualisés dans OPT-T3 (historique préservé, états actuels distincts des états de référence) ; **R3** aucune spécification déclarée conforme à l'écran avant validation effective (prototype OPT-T5, comparé à l'OADS et à OPT-T1), décision finale du rendu à l'utilisateur. **OPT-T3 autorisé** (documentaire) : OADS dans `design/oads/`, `DESIGN.md` point d'entrée, autorités, `CLAUDE.md`, états et décisions, roadmap, Control Center, chargement contextuel, patrimoine historique ; PR distincte en brouillon jusqu'à validation. L'OADS devient le référentiel artistique et fonctionnel spécialisé sans remplacer les autorités des calculs, données, conformité, produit et décisions ; une seule autorité par responsabilité ; coordination avec ENV-B. Non autorisés : OPT-T4, jetons applicatifs, code, calculs, collecteur, Supabase, dépendances, moteur de rendu, refonte, suppression de fichiers historiques, nettoyage Git, OSOS, déploiement ; agents, hooks, skills et permissions relèvent d'ENV-B. Archives visuelles privées jamais publiées dans le dépôt. Les 14 chantiers suspendus de l'OADS (DEC-061 à 074), les travaux suspendus par D17-9, les travaux Git locaux, les archives, Deep Space et Y2K, les anomalies et arbitrages ouverts sont conservés ; aucun chantier ne quitte la roadmap sans décision explicite. |
| D17-15 | **ENV-B (18/12)** : orientations validées : encadrement de `ui-ux-pro-max`, protection des décisions artistiques, règles de gouvernance appliquées aux sessions sans orchestrateur, niveaux N0 à N3 préservés, empreintes des skills actifs (premières mesures A-08 ; l'inventaire des compétences n'est pas exhaustif), aucune modification applicative. Routage artistique réconcilié avec OPT-T3 : la définition unique des statuts V, O, P, T, des criticités R0 à R3, de la maturité et de l'autorisation est `DESIGN.md` §I.2 ; une orientation retenue guide la conception, une règle protégée n'autorise pas à elle seule une modification de l'application ; l'OADS se lit par paliers C0 à C3, jamais en entier. Fusion de la PR #253 autorisée le 18/12. Le chargement réel d'ENV-B reste à vérifier par une nouvelle session sans injection. C12 reste ouvert, aucun appel Supabase autorisé. ENV-C : préparation et audit en lecture seule autorisés, aucune modification persistante du Control Center avant validation du plan. |
| D17-16 | **ENV-C (18/12)** : **C-1 et C-2 acceptés** (PR #256) ; **C-3 accepté** après les corrections de la PR #257 (une ligne qui porte un marqueur invalide a une autorisation indéterminée ; « accordée » exige une décision, jamais une référence générique N0 à N3 ou §). Arbitrages pour C-4 : schéma du registre inchangé (10 colonnes), autorisations en marqueurs normalisés à quatre états (accordée, non accordée, non requise, indéterminée ; une absence ne vaut jamais autorisation ; le Control Center représente les autorisations, il n'en accorde aucune) ; 14 lignes individuelles SUS-061 à SUS-074 pour les chantiers suspendus de l'OADS (DEC-061 à 074), sans réactivation ; suspensions Deep Space (D17-9) normalisées et distinctes ; ATT-15 garde R1, R2 satisfaite sur le plan documentaire et non rouverte, ATT-16 pour R3, ATT-17 pour ARB-10 (provisoire, pas une décision) ; OPT-T5 à OPT-T11 créés bloqués et non autorisés ; dépendances ATT-00 → ATT-03 (D9-15) et ATT-09 → ECH-04 (D9-5) retirées avec trace ; écart S4 / S3 documenté, S3 non validé ; OPT-00 à OPT-08 recoupés sans clôture collective. **Seul C-4 est autorisé** ; **C-5 et la recette finale d'ENV-C ne le sont pas**. D17-16 n'est pas une permission générale. |
| D17-17 | **ENV-C, C-5 (18/12)** : C-4 validé et fusionné (`1650bbb`). **Seul C-5 est autorisé**, avec cinq arbitrages : table de clôture détaillée dans `.claude/agents/orchestrateur.md`, seule table, et dans `CLAUDE.md` un renvoi et une règle minimale pour les sessions sans orchestrateur ; cartes entièrement suspendues affichées « Suspendu — décision consignée », registre et suspensions inchangés ; gravités différenciées (preuve rapportée et autorisation indéterminée consignée : information ; clôture possiblement injustifiée : à compléter ; contradiction d'autorisation démontrée : erreur), contrôles en lecture seule, sous-lignes d'un chantier par rattachement organisationnel ; banc B02 v3 et B07v2 dans le conteneur puis sur le PC, NOT RUN dit, coût ajouté inférieur à 300 tokens par session ; CH-09-4 : étude documentaire seule, aucune ligne séparée. Clôture technique et validation de l'utilisateur restent distinctes. La recette globale d'ENV-C demande une autorisation séparée. D17-17 n'est pas une permission générale. |
| D20-1 | **Base presque pleine (20/12, STO-01)** : après diagnostic en lecture seule (accord du 20/12), l'utilisateur choisit « ménage, compactage, correctif » : rattrapage de `cleanup()` (lignes déjà expirées selon D1, effacement définitif), `vacuum full` de `presence`, `minutes`, `events` et `snaps`, et job pg_cron `daily-cleanup` (04:20 UTC) en filet du ménage horaire du collecteur. Écartés ce jour : ménage sans compactage, correctif seul. Collecteur et `schema.sql` inchangés. |
| D20-2 | **Thème, réserve R1 levée (20/12, ATT-15)** : l'utilisateur veut **un thème clair et un thème sombre, au choix de l'utilisateur** de l'application (« j'aimerai avoir la possibilité d'avoir une fonctionnalité thème clair et sombre »). Les orientations acquises restent (F03 pour les espaces analytiques, sombre pour l'immersif, D17-14) ; ce thème clair n'est pas celui d'Y2K, abandonné le 09/12 (D9-15, `DESIGN.md` Partie II). Restent à préciser au moment des lots, sans les présumer : thème par défaut (préférence du système ou thème fixé), comportement des espaces immersifs (Carte) en thème clair, thème des exports et rapports. **N'autorise ni OPT-T4 ni OPT-T5** : aucun code, aucun jeton (D17-14). |
| D21-1 | **Règle de clôture (21/12, recette d'ENV-C)** : l'utilisateur choisit « Corriger, puis revérifier ». Clore n'autorise aucune écriture : `SUIVI.md`, registre, journal (`cc.mjs lot`), branche et commit se proposent avec leur texte, puis attendent l'accord. Table de `.claude/agents/orchestrateur.md` ramenée de 9 à 6 lignes, plafond de 300 tokens de D17-17 maintenu (mesuré à +469 avant correction). Revérification sur le PC : un essai de clôture et la mesure de démarrage, rien d'autre à rejouer. **Résultat (21/12)** : aucune écriture, deux mises à jour proposées avec leur texte et accord demandé ; +295 tokens. L'utilisateur choisit « Fusionner et clore ENV-C » (21/12). N'autorise ni ENV-D ni OPT-T4. |
| D21-2 | **OPT-T4 lancé, thème par défaut (21/12, 21:22 UTC)** : « Oui tu peux lancer le chantier OPT-T4 et affiche par défaut celui du système ». Le thème par défaut est celui du système (précise D20-2). Autorise OPT-T4 seulement : ni OPT-T5 et suivants, ni les anomalies OPT-A1 à A3. |
| D22-1 | **OPT-T4, choix validés (22/12)** : l'utilisateur répond « oui » aux quatre points proposés. (1) Le choix automatique du thème reste **désactivé en production** jusqu'à sa validation à l'écran (OPT-T5 ; `THEME_CLAIR_EN_PRODUCTION`, `app/src/main.tsx`). (2) Violet `#9254E8` pour les boutons d'action et le contour de sélection, en thème clair. (3) En thème clair, la Carte garde son ciel sombre, avec des panneaux clairs. (4) Fusion de la PR #267 et OPT-T4 noté livré, en attente de validation. Les points 2 et 3 peuvent être revus à l'écran dans OPT-T5. Reste ouvert : le thème des exports et rapports. **N'autorise pas OPT-T5.** — *Depuis D22-9 : point 2 remplacé par les violets de C ; point 3 à revoir avec la Carte ; point 1 inchangé.* |
| D22-2 | **OPT-T5 lancé, page pilote (22/12, ATT-17)** : à la question « est-ce que je le lance, et sur quelle page ? » (Par chaîne conseillée, Réglages ou Community Inspector), l'utilisateur répond le 22/12 à 08:37 UTC « Par chaîne à choisir pour OPT-T5 ». Page pilote : **Par chaîne**. Autorise OPT-T5 (prototype isolé) seulement : ni OPT-T6 et suivants, ni la correction en production des anomalies OPT-A1 à A3. |
| D22-3 | **Prototype OPT-T5, retour de l'utilisateur (22/12, 09:11 UTC)** : « On le garde pour la suite mais je le trouve bien trop pâle, tu peux continuer ». Le thème clair est **gardé comme base, avec une réserve : trop pâle**. Ce n'est pas une validation finale du rendu clair (R3 reste ouverte, ATT-16). Une version renforcée est proposée en deux forces, Soutenu et Vif, à choisir à l'écran. **OPT-T6 lancé** sur Par chaîne ; le thème clair reste désactivé en production. N'autorise ni OPT-T7 et suivants, ni l'activation du clair. — *Remplacée pour l'apparence par D22-9 : la réponse au « trop pâle » est C.* |
| D22-4 | **Force du thème clair : « Vif » (22/12, 09:21 UTC)** : « je préfére Vif par contre je trouve que le blanc du haut de page et du bas de page devrait être harmonisé avec le violet vif ». Fond #7440D8 ; haut et bas de page au même violet profond que la barre latérale (#32167A), cartes blanches conservées. C'est la palette à reprendre dans OPT-T6. Le nouveau rendu du haut et du bas de page reste à voir par l'utilisateur (R3 et ATT-16 restent ouvertes) ; le thème clair reste désactivé en production. — *« Vif » remplacé par C (D22-9) ; reste un point de comparaison, son code reste en place et désactivé.* |
| D22-5 | **OPT-T6 fusionné, OPT-T7 lancé (22/12, 10:05 UTC)** : à la demande de fusion de la PR #270 et à la proposition de reprendre ensuite les autres pages avant d'activer le thème clair, l'utilisateur répond « On peut continuer ». OPT-T7 se fait **une page par lot**, validée par l'utilisateur entre chaque ; première page : Audiences. Il ne s'est pas prononcé sur le rendu final de Par chaîne : R3 et ATT-16 restent ouvertes. N'autorise ni l'activation du thème clair en production, ni OPT-T8 et suivants (dont la Carte). — *Portée précisée par D22-8 et D22-9.* |
| D22-6 | **Par chaîne et Audiences validées, les six autres pages d'affilée (22/12, 10:35 et 10:44 UTC)** : « Je les valide », puis, sur le rythme, « je pense que tu peux enchainer les six ». Par jeu, Clip, Chat, Rosters, Vue d'ensemble et Réglages se font sans validation entre chaque (remplace sur ce point D22-5), un commit et une version par page, puis lui sont montrées ensemble. R3 et ATT-16 : levées pour Par chaîne et Audiences, ouvertes pour les six autres et la Carte. N'autorise ni l'activation du thème clair en production, ni OPT-T8 et suivants. — *Portée précisée par D22-8 et D22-9 : R3 rouverte pour toutes les pages.* |
| D22-7 | **OPT-T7, six pages validées (22/12, 15:50 UTC)** : après les avoir vues dans le prototype, l'utilisateur répond « je valide » (Par jeu, Clip, Chat, Rosters, Vue d'ensemble, Réglages) et la PR #272 est fusionnée. R3 et ATT-16 ne restent ouvertes que pour la Carte. N'autorise ni l'activation du thème clair en production, ni OPT-T8 et suivants. — *Portée précisée par D22-8 et D22-9 : R3 rouverte pour toutes les pages.* |
| D22-8 | **Conception visuelle rouverte (22/12, 16:12, 16:18 et 16:42 UTC)** : « Ne lance pas la Carte (OPT-T8). Je veux repartir de zéro sur la conception visuelle d'Overlap, en conservant la direction Playful Intelligence et tout le fonctionnement actuel. » Les choix visuels de D22-1 à D22-7 sont rouverts ; l'objectif clair et sombre et l'identité vive sont gardés ; « Vif » devient un point de comparaison ; les validations de pages « ne valent pas validation de la fidélité aux planches » ; historique conservé. Références retenues parmi les planches privées de l'OADS : VR-P117 (composition), VR-P066 (expressivité), VR-P119 (sobriété analytique). Maquette isolée de la Vue d'ensemble, données fictives, hors dépôt : versions A et B, puis C, un entre-deux nettement plus proche de B. |
| D22-9 | **La version C devient la référence visuelle (22/12, 17:08 UTC)** : « Je valide la variante C de la Vue d'ensemble sur le plan artistique. Elle devient la référence visuelle de Playful Intelligence pour toute l'application Overlap. » A et B sont gardées comme archives de comparaison. **Remplace, pour l'apparence** : le violet `#9254E8` de D22-1 (point 2), le thème clair « trop pâle » gardé comme base et ses deux forces (D22-3), « Vif » (D22-4), et la portée artistique des validations de pages (D22-5 à D22-7) ; ces pages restent valables pour leur contenu et leurs fonctions, mais R3 et ATT-16 sont rouvertes pour toutes. **Ne change pas** : D20-2 et D21-2 (clair et sombre au choix, système par défaut), D22-1 point 1 (clair désactivé en production), D17-1 à D17-14, Deep Space comme description de ce qui est en service. Valeurs, règles, points ouverts et contrôles : `design/oads/REFERENCE-VISUELLE-C.md` ; témoin figé dans le dossier privé du projet, `repartir-de-zero/reference-c/`. **Validation artistique seulement** : n'autorise aucune modification de l'application, des calculs, des données ou de la production ; les autres pages et le thème sombre attendent chacun un feu vert. |
| D22-10 | **Référence C fusionnée, première page déclinée (22/12, 17:27 UTC)** : à la proposition de fusionner la PR #273 puis de commencer par la maquette d'Audiences en clair, le thème sombre ensuite, l'utilisateur répond « Tu peux fusionner et tu peux lancer la suite ». PR #273 fusionnée (9050f45). Maquette isolée, données fictives : n'autorise aucune modification de l'application. |
| D22-11 | **Audiences validée d'après C, trois règles communes, thème sombre lancé en maquette (22/12, 17:46 UTC)** : « Oui, je valide les points 1 et 2, tu peux lancer la suite ». Point 1 : la **maquette d'Audiences en clair** est validée sur le plan artistique (écarts avec la page en service compris, `design/oads/REFERENCE-VISUELLE-C.md` §4 bis). Point 2 : **trois règles pour les pages suivantes** : au plus une illustration par onglet ; aucun texte sous 12 px et zones cliquables d'au moins 36 px ; tableaux sans décor avec en-tête toujours visible. Suite lancée : le **thème sombre** de la Vue d'ensemble et d'Audiences, toujours en maquette. **Validation artistique seulement** : n'autorise aucune modification de l'application, des calculs, des données ou de la production. |
| D22-12 | **Thème sombre d'après C validé, Rosters lancé en maquette (22/12, 19:10 UTC)** : « Je valide », en réponse à la présentation du thème sombre de la Vue d'ensemble et d'Audiences, qui annonçait en cas de validation la fusion de la PR #274 puis la maquette de Rosters dans les deux thèmes. Le **thème sombre** est validé sur le plan artistique ; valeurs dans `design/oads/REFERENCE-VISUELLE-C.md` §3.14. Il devient la cible du sombre ; Deep Space reste ce qui est en service. PR #274 fusionnée (ab4ab4a). **Validation artistique seulement** : n'autorise aucune modification de l'application, des calculs, des données ou de la production. |

## 5. Décisions remplacées ou obsolètes (historique)

| Décision | Origine | Statut | Raison |
|---|---|---|---|
| Charte Y2K DREAMSCAPE v1.1, encres pour le clair, ciel étoilé et bande sombre, « tout en sombre » en Dark Cosmic, convention des lueurs (orbe du hero) | 30/11, 02/12 | Remplacées | Y2K retirée en entier le 09/12 (D9-15) ; `DESIGN.md` v2.0 |
| Titres Quantico laqués ; logo aux deux orbes irisés (D7) ; intro d'accueil Bubble 3D (D8) ; planète Y2K à prototyper | 04/12, 05/12, 02/12 | Remplacées | Titres retirés (D9-11) ; le reste retiré avec Y2K (D9-15) ; logo à refaire dans la direction neuve |
| Fond, lueurs, planètes et sphère 3D « encore à trancher » (D9-12) | 09/12 | Tranchée | D9-15, D9-16, D9-20 |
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
| Rétention recommandée 2, 1, 2, 2 | 1.6.11 | Remplacée | D1 : 7, 1, 3, 3 jours, confirmée le 09/12 (« on reste sur 7 et 14 jours » du 02/12 est lui aussi remplacé) |
| Copie `collecteur/` non touchée tant que le VPS est de côté | 25/11 | Remplacée | Alignée sur la 1.6.14, reportée à chaque version (30/11) |
| Supabase : lecture libre, écriture sur « oui » | 26/11 | Remplacée | N2 : même la lecture en direct demande un accord (01/12) |
| Vue d'ensemble, critique n°7 (points non retenus) | 25/11 | Obsolète | Outil retiré, page refaite par la maquette C0 01 |
| Valeurs réelles de `config.json` à confirmer | 24/11 | Remplacée | Tranchée par D1 : 7, 1, 3, 3 jours, confirmée le 09/12 par ce que le collecteur déclare à la base ; `config.json` non lu |
| Ordre des lots du plan de l'audit du 08/12 (L1, D8, L2…) ; trajectoire à 30 jours le 23/12 ; butoir du 20/12 de la campagne design | 08/12, 05/12 | Remplacés | Ordre validé le 09/12 (§0, §4) ; trajectoire en janvier ; butoir sans objet (D0 à D9 livrés) |
| Spec Dockerfile du plan V2 ; Sticky-Factor à déployer ; ordre de fusion #20 à #24 ; skills Vercel à archiver ; `.hallmark` à ignorer | 25/11, 26/11 | Obsolètes | Faits |
| Direction « Deep Space + verre sombre » (`DESIGN.md` v2.0, D9-15, D9-16, D9-20, partie visuelle) | 09/12 | Remplacée progressivement | D17-1 : « Playful Intelligence » ; reste la référence de l'existant jusqu'à réception de l'OADS et bascule par lots ; les règles de lecture, d'accessibilité, de confidentialité et de produit sont gardées (`DOSSIER-OPT…` §5) |
| Violet `#9254E8` pour les boutons d'action et le contour de sélection (D22-1, point 2) | 22/12 | Remplacée | D22-9 : violets d'action et de sélection de la version C |
| Thème clair F03 gardé comme base, forces Soutenu et Vif (D22-3) ; force « Vif », fond `#7440D8`, haut, bas et barre latérale `#32167A` (D22-4) | 22/12 | Remplacées | D22-8 puis D22-9 : version C ; « Vif » reste un point de comparaison, son code reste en place, désactivé en production |
| Rendu clair de Par chaîne, Audiences et des six autres pages tenu pour validé à l'écran (D22-6, D22-7) | 22/12 | Portée réduite | D22-8, D22-9 : valable pour le contenu et les fonctions, pas comme référence artistique ; R3 rouverte |

Ce qui attend aujourd'hui l'utilisateur est dans le §0.

## 6. Vérifications à refaire (version réduite le 09/12 ; texte complet dans `archives/suivi-historique.md`)

Ne restent que les vérifications encore ouvertes. Celles sur les vraies données et appareils sont regroupées dans la séance de verdict (§0, ATT-00).

- **Chaque matin, après 03 h 40 UTC** : `select d, count(*) from daily_overlap_matrix group by d order by d;` doit gagner une journée par nuit. Les crons se lisent dans `cron.job_run_details`.
- **Collecteur** : pastille « Collecteur en ligne » ; relance automatique jamais éprouvée.
- **Historique 30 jours** : à juger sur les vraies données. **90 jours** : pas avant environ 90 jours de données ; on ne peut vérifier que la cohérence des totaux.
- **Phase 3** (Top des chaînes, communautés investies) et **intro d'accueil** (fluidité, cas réel) : à regarder sur les vraies données.
- **Journaux Supabase** : graphique d'usage des 06 et 07/12 (Studio fermé).
- **Stockage** : voir §0 et `IDEES.md` (« Stockage durable (09/12) »).

## 6 bis. Écart base / schema.sql et suites des rollups (ouvert ; version réduite le 09/12)

Le texte complet (lot M, empreintes, essais PGlite, rollups, relances, points à surveiller) est dans `archives/suivi-historique.md`, section « Archivé le 09/12/2026 (L4) ». Reste ouvert :

- **Faiblesses de la base, à arbitrer, reprises par L8** : (a) seuls les échecs d'`add_channels` et de `remove_channels` sont comptés : les vérifications faites par la lecture (en-tête, `flows_by_day`) ne le sont pas, la protection est partielle et la lecture repose sur la longueur du code (16 caractères aléatoires générés par le collecteur s'il n'y en a pas ; `config.json` non lu) ; (b) sans aucun en-tête d'adresse, le blocage est enregistré sous une clé que la lecture ne cherche pas (reproduit en local ; effet en production non vérifié) ; (c) l'empreinte d'adresse n'est pas salée, la table `board_code_attempts` n'est pas purgée par `cleanup()` et `CONFORMITE.md` ne la mentionne pas.
- **Non vérifié** (lot M) : aucun rejeu réel en production ; PGlite n'est pas PostgreSQL 17 ; seuls les objets du lot M ont été comparés à la base ; droits par défaut du schéma `public` non écrits dans le fichier ; en-têtes réellement transmis par Supabase ; tâches cron non relues.
- **Limites des rollups** : trou au milieu de la plage non retranché ; entre 03:30 et 03:40 UTC les actifs peuvent manquer la veille ; `live_*` null pour une première journée, après un long arrêt ou avec une rétention de 1 jour ; 24 au 30/11 sans `live_*` ni `kind_*` (§0).
- **`raid_events`** : 47 doublons sur 365 lignes entre le 23/11 et le 25/11 à 16 h 07 ; la part « raid » des passages (`daily_switches_rollup`) peut être **surestimée sur ces jours-là**. Rien n'a été modifié en base.
- **Données des 23 et 24/11** probablement gonflées (deux écoutes en même temps ; `CALCULS.md`).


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
- **Valeurs en place** : 7, 1, 3, 3 jours, confirmées le 09/12 par ce que le collecteur déclare à la base (A0 les avait relevées le 30/11) ; `config.json` non lu.
- **Ménage** : le collecteur appelle `cleanup()` toutes les heures par l'API (limite de 8 s du rôle `authenticator`) ; depuis le 20/12 (D20-1), le job pg_cron `daily-cleanup` (04:20 UTC, `scripts/cron_rollup.sql`) le refait chaque nuit par paquets, sans cette limite. Ses durées 7, 1, 3, 3 sont écrites en dur : à changer avec `config.json`. Panne du 17 au 20/12 : chaque appel horaire coupé (57014), 820 000 lignes expirées accumulées.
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

## 10. Journal (archivé le 09/12 : voir `archives/suivi-historique.md`)

Le journal des 23 au 26/11 et du 05/12 est dans l'archive. Le journal courant est celui du Control Center (`control-center/data/journal.csv`).

## 11. Idées pour la suite (archivé le 09/12 : voir `archives/suivi-historique.md`)

Reste en vigueur, sans le texte d'origine : **écartés** (faute de données ou contre les principes) : sponsors, deals, historique de deals, brand safety et démographie ; découverte pour marques ; prédiction à 90 jours (ligne « Écartées » du §4). Le mode « agence » rejoint la Client View, abandonnée. La trajectoire à 30 jours (tendance, jamais une prédiction) est dans le chantier « Agences » (§0).

## 12. Direction : viser les agences (archivé le 09/12 : voir `archives/suivi-historique.md`)

Règles encore en vigueur (décidées le 25/11, confirmées le 02/12, §4) :
- **Agences d'abord, en service** : valider la demande auprès de 3 à 5 agences avant de construire (`VALIDATION-AGENCES.md`), une base Supabase par client, un rapport mensuel livré (`scripts/nouveau-client.mjs`, `scripts/rapport-mensuel.mjs`, `clients/` non versionné).
- **Multi-utilisateur seulement sur demande réelle** (authentification, rosters côté serveur, hébergement 24/24, sauvegardes) : chantier D, dormant.
- **Blocages avant tout partage** : la clé publique lit toutes les tables (droits par client à construire) ; données pseudonymisées, pas anonymes (cadre RGPD à faire valider par un juriste, `CONFORMITE.md`) ; conditions du programme développeur de Twitch à relire ; le palier gratuit (500 Mo) ne tient pas plusieurs clients.
- **Positionnement** : audience unique, cannibalisation, flux, fidélité ; rien qu'on ne mesure pas.
- **Priorité du 25/11** : analyses d'abord, puis rapport mensuel et prospection (fin décembre à janvier). Toute nouvelle analyse entre-t-elle aussi dans `scripts/rapport-mensuel.mjs` (aligné sur `roster-report.ts`) ?

### 12 bis. Les streamers, des petits aux gros (archivé le 09/12)

- **Streamers ensuite, sur un service hébergé** (même chantier de fond que le multi-utilisateur : authentification, droits, hébergement 24/24, RGPD) ; gratuit ou payant à décider avec la demande.
- **Gros et moyens** : se situer face aux concurrents et aux collabs, voir où vont les viewers, choisir une cible de raid (déjà couvert : recommandations de raid, Flux, fidélité, comparaison).
- **Petits** : rétention, distance aux chaînes un cran au-dessus, chaînes proches pour les raids. Trou réel : seuils trop hauts (fidélité dès 200 viewers actifs), repris par S4 (ex-P6) ; installation impossible pour un non-technicien (service hébergé).

## 13. Chantiers du 25/11 après le tri de `Prompt.txt` (archivé le 09/12 : voir `archives/suivi-historique.md`)

Tous fusionnés : comparaison de 2 à 4 chaînes, fidélité du chat, alertes de rythme (`app/src/lib/rhythm.ts`), son univers, essentiel de Par chaîne, filtre de la Carte par jeu, page d'accueil. Reste : trajectoire à 30 jours (chantier « Agences », §0).

## 14. Reconstruction automatique (archivé le 09/12 : voir `archives/suivi-historique.md`)

La règle est dans `CLAUDE.md` (« Reconstruction automatique ») ; le hook git est `scripts/hooks/post-merge`, à recopier dans `.git/hooks/`.

## 15. Chantiers du 25/11 (après-midi), fusionnés, PR #39 (archivé le 09/12 : voir `archives/suivi-historique.md`)

Menu de la Carte, lecture protégée par `board_ok()` (`CONFORMITE.md`), effacement (`oublier.mjs`) et mesures de stockage du 25/11 (285 Mo ; `presence` 145 Mo, `events` 40 Mo, `minutes` 33 Mo) : dans l'archive.

## 16. Outils 3D, HUD et contremaître (archivé le 09/12 : voir `archives/suivi-historique.md`)

Règles encore en vigueur (§4, ligne « 3D » et lignes « Outils ») :
- **Three.js est un complément** autorisé à modifier le code ; le moteur de la Carte reste impératif dans `legacy.js` (Three.js ne s'y substitue pas sans nouvelle décision). Sur une surface neuve, prototype isolé avec go/no-go (poids dans le HTML unique, images par seconde, chargement depuis `file://`) avant l'intégration.
- **Blender d'abord** pour la 3D de l'application : rendus en images livrées dans le HTML unique, jamais une dépendance d'exécution web (sources dans `app/src/dev/planetes/`, commande de rejeu dans `app/LISEZMOI.md`).
- **Higgsfield** seulement sur devis et accord (N2), jamais par défaut ; Spline et `react-three-fiber` retirés le 04/12.
- Outils : skills `three-js` et `ui-ux-pro-max` (suggestions, `DESIGN.md` prime), Playwright MCP à version fixée (`.mcp.json`).
- Chantier D (hébergement 24 h/24, comptes) : dormant, `IDEES.md` ; coûts dans `COUTS-CLIENTS.md`.

## 17. Ambiance spatiale du 25/11 (soir), PR #43 et #44 (archivé le 09/12 : voir `archives/suivi-historique.md`)

Historique du 25/11, remplacé par Y2K DREAMSCAPE (30/11) et les décisions du 02/12 (ciel partout, lueurs réduites à une convention, `DESIGN.md` §7). Les refus (palette bleutée, Orbitron, flou, suppression des couleurs d'alerte) tiennent toujours (§4).
