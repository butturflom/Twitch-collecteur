# Suivi du projet Overlap

État au **17/12/2026** (le §0 « Reprise » date du 12/12, sauf la décision OPT du 17/12). Ce fichier est la référence de suivi : la mémoire de Claude y renvoie. À mettre à jour à chaque PR fusionnée ou décision prise.


## Décision du 17/12/2026 — « Playful Intelligence » remplace progressivement « Deep Space »

**L'utilisateur fait de « Playful Intelligence » la direction artistique officielle d'Overlap** (D17-1 à D17-4, §4) ; elle remplace progressivement « Deep Space », conservée avec Y2K Dreamscape comme direction historique. Le référentiel OADS est attendu (hors dépôt) ; rien de « Playful » n'est spécifié avant sa réception. Préparation : `DOSSIER-OPT-TRANSITION-PLAYFUL.md`. La section ci-dessous (09/12) reste vraie pour l'existant et pour les parties non visuelles (arbitrages du 17/12, D17-5 à D17-8 : `DESIGN.md` point d'entrée, OADS dans `design/oads/` à sa réception, Deep Space référence de l'existant pendant la migration).

## Décision du 09/12/2026 — nouvelle direction « Deep Space » (référentiel maître)

**L'utilisateur adopte le référentiel « Documentation Complète — Overlap » (PDF du 09/12) comme direction du projet** (décisions D9-13 à D9-20, §4). Pièce d'origine hors dépôt : `overlap-archives/atelier-design-2026-12-09/entrees-utilisateur/referentiel-maitre-2026-12-09.pdf` ; évaluation dans `IDEES.md` (R1).

- **Cible** : le grand public passionné de Twitch et de statistiques **s'ajoute** aux agences (qui restent en sommeil, D9-9, comme piste de revenus).
- **Accès** : l'outil reste **privé** (fichier local, lecture protégée par le code) ; l'ouverture d'un site public est un chantier à part, plus tard.
- **Design** : **Y2K DREAMSCAPE est retirée en entier** ; base neuve « Deep Space + verre sombre », `DESIGN.md` v2.0.
- **Feuille de route** : phase 1 socle et pages, phase 2 Ma Constellation et Faits marquants, phase 3 Partager cette vue, phase 4 Time-Machine (`IDEES.md`, « Plan en cours »).

La décision du 30/11 (Y2K DREAMSCAPE) et `PLAN-REFONTE-V2.md` sont remplacés (§5). Les fonctionnalités, la collecte, Supabase, les calculs et les modèles de données restent préservés ; aucun changement de données pour des raisons esthétiques.

## 0. Pour reprendre (mis à jour le 10/12)

### ▶ Reprise (état au 12/12)

**État**
- Tableau de bord **2.6.1** (12/12, tri de la participation ; vitrine démo en 2.6.0 ; chantier « Deep Space » : phases 1, 2 et 3 livrées en 2.5.0, PR #213 à #224). Collecteur **1.6.19** **en service sur ce PC** depuis environ 23:40 UTC le 11/12 (vu dans `collector_status` le 12/12). L7b et L8 appliqués en base le 09/12 (rejeu partiel, jobs `pg_cron`, index reconstruits).
- Base : **364 Mo sur 500** (17/12, 22:38 UTC, avant les jobs de nuit, donc proche du pic). Relevés, pas pris à la même heure : 267,0 (09/12 14:04), 311,2 (10/12 11:38), 333,8 (11/12 05:12), **389,1 (12/12 01:16, avant les jobs de nuit)**, 358,5 (12/12 14:07), 364 (17/12 22:38) ; aucune mesure à 05:10 le 12/12. Index de `presence` : 69,9 Mo (11/12 05:12), 107,6 (12/12 01:16), **78,2 à 14:07** (`pkey` 38,8, `c_g` 11,4, `rev` 10,8, `c_d` 9,8, `d` 7,3) : au moins un index a été reconstruit dans la nuit (déduit : un index ne rétrécit pas seul ; détail du job non lu). Il est sous les 100 Mo, donc la règle « pas de reconstruction sous 1,5 fois la taille estimée » (L7b) n'est pas à revoir pour l'instant. Les 9 jobs de la nuit du 12/12 sont en `succeeded` (`daily-overlap-rollup` 39,9 s, index de `presence` 5,9 s). `presence` : 292 920 lignes le 11/12 (80 chaînes), 99 897 le 12/12 à 14:07. **Plateau non prouvé** : le pic tombe avant les jobs, et celui du 12/12 passait à 11 Mo du seuil d'alerte de 400 Mo ; la taille suit surtout le nombre de chaînes et de viewers. Au-delà de 500 Mo : erreurs 402 sur la moyenne du mois, pas de lecture seule (doc Supabase lue le 10/12). Rétention **7, 1, 3, 3** (D1).
- Livré : campagne design D0 à D9, onglets réorganisés (2.0.52), Carte corrigée (2.0.53), audit du 08/12 (D1 à D8, §4). Faits le 09/12 : L1 (2.0.54), D8, L2, CC1, CC2, L3, L4, L7, L10, L7b, L9, L8, L11, L6a (2.0.58, PR #209) ; atelier design ouvert (PR #210).
- Option A faite le 09/12 (14 index reconstruits, gain 75 Mo : `presence` 75,8 → 30,2, `events` 26,0 → 12,8, `clips` 19,4 → 6,2). Le gain ne durera pas seul (35 → 76 Mo en 4 jours) : les jobs de L7b le tiennent. C et D en réserve (`IDEES.md`).
- Journaux Supabase : le compteur dépassé est celui des journaux **lus** (142,67 Go sur 100) ; aucun code du dépôt ne les lit ; pas de `query_logs` sans accord.
- Dépôt GitHub public : voulu. OSOS écarté. Control Center : vue dérivée, statuts par `node scripts/cc.mjs lot`.

**Prochaines actions (ordre validé par l'utilisateur le 09/12, remplace celui du plan de l'audit du 08/12)**
1. **L4 élargi : fait le 09/12** (PR #200) : ce fichier sous 50 Ko, `IDEES.md` archivé, registre resynchronisé, faits faux et chemins cassés corrigés.
2. **L10 : fait le 09/12** (PR #201, `scripts/menage-git.mjs`) : worktrees rangés, branches non fusionnées archivées en tags `archive/*` (locaux). Gardés : `b3d-9`, `lot4a-hero` (D7), `lot4b-mobile` (futur chantier des visuels mobiles).
3. **L7b : fait le 09/12** (PR #202), **en base** ; reste à lire le premier passage des jobs (durée du job de `presence`).
4. **L9 : fait le 09/12** (PR #203, job `verifier` vert sur Linux) ; protection de `main` : D9-7.
5. **L8 : fait le 09/12** (PR #204), **en base**. Restes : lecture du code non comptée, `record_board_code_attempt` à 8, IP non salée.
6. **L11 : fait le 09/12** (PR #205, 2.0.57) : médiane alignée (décision de l'utilisateur), personnes-jours, `pct()` unique, 24 tests.
7. **L6a : fait le 09/12** (2.0.58) : lien d'évitement, `main` ciblable, `h1` de la Carte, zones défilantes au clavier, repli du focus. État des lieux mobile et accessibilité du 09/12 (mesures en démo + lecture du code) : rapports dans `overlap-archives/etat-mobile-a11y-2026-12-09/`. **Nouvelle direction « Deep Space » adoptée le 09/12** (D9-13 à D9-20 ; `IDEES.md` R1) : Y2K retirée, `DESIGN.md` v2.0. **Prochain lot : phase 1, socle et prototype de la Vue d'ensemble** (sur « lance » ; Opus high) ; la Carte devient l'accueil dans le même lot. **L6b à L6d** : fondus dans la phase 1 (l'intro de L6b est retirée avec Y2K).
8. **Autres chantiers actifs, ordre à fixer avec l'utilisateur** : restes de D4 à D6, **S1 puis S2** (S2 absorbe L12 ; avant ~22/01 si l'écoute date du 23/11 : déduit, non vérifié), L5, puis S3 à S5 (S4 absorbe P6). L5 ne répond pas au dépassement des journaux Supabase.

Repoussés : **Agences** (rapport mensuel avec analyses récentes, essai sur vraie base, rendez-vous, trajectoire à 30 jours) jusqu'au début réel de la prospection (D9-9) ; chantier D (hébergement), après un premier contrat ; **ouverture publique** (site pour le grand public, D9-14), à évaluer avant la phase 3. En parallèle, une séance unique de verdict à l'écran sur les vraies données (ATT-00).

**Échéances**
- **À partir du 26/12** : rejugement S4 (S1, C2 tel que défini, chat partagé), avec S2 et S3 sur la période entière (lecture seule, sur accord). **09/01/2027** : premières périodes disjointes pour C1 et C2.
- **17/01/2027** : première purge d'`ecoute` et de `chan_meta` (60 jours). **Les deux sont maintenant résumées** (`daily_coverage`, `daily_followers`, rattrapées le 11/12) : plus d'échéance bloquante de ce côté. Reste, avant le **25/12**, la purge des mots du 23 au 30/11 : les `kind_*` du 24 au 30/11 sont déjà écrits.

**Attend l'utilisateur**
- **Chantier OPT, Overlap Playful Transition (17/12)** : arbitrages D17-5 à D17-12 (Q5, Q9, Q11 tranchées le 17/12). PR #248 fusionnée (`ff604dc`). Clôture de T0 et T1 le 17/12 (annexe C du dossier, C.6) : tag `archive/avant-opt-2026-12-17` (sur `ff604dc`) et 13 tags `archive/*` publiés sur GitHub depuis le PC le 17/12, SHA vérifiés, règle `ask` Supabase étendue à `mcp__Supabase` (configurée, demande d'accord non observée). Référence OPT-T1 : commit `ee25263`, captures hors dépôt (dossier du projet `opt-t1/`). Anomalies OPT-A1 à A3 ouvertes, protocoles prêts, aucune correction sans autorisation séparée. Liens avec les lots d'environnement ENV-A à ENV-D (restitution REC-07 à REC-09, alias ENV-07 à ENV-09, hors dépôt) : C12 → ENV-B, chantiers suspendus et META-001 → ENV-C, worktrees et tags → ENV-D. **À fournir : l'OADS complet** et la roadmap commune validée (porte G1, ATT-13) : OPT-T2 reste bloqué, aucun lot visuel avant.
- **Environnement Claude, ENV-A fait (17/12, D17-13)** : PR #249 fusionnée (`734e13f`) : hook de démarrage de 21 610 à environ 8 000 octets, hook de message de 436 à 291 octets, contexte à paliers et règle d'autonomie dans `orchestrateur.md`. Banc : tokens −7,5 % (−24 % sur la part contrôlable), temps −9 %, 0 accès N2 ou N3 sur 59 exécutions. Le texte de l'agent a été testé par injection dans le prompt : **reste à confirmer qu'une vraie session charge le nouveau point 1**. Restitution et mesures hors dépôt (fichiers du projet, `rec-07-09/`). **ENV-B préparé, attend ton feu vert** ; ENV-C et ENV-D ensuite.
- **Vitrine démo (12/12, lots V0 et V1 faits, non publiée)** : tableau de bord **2.6.0**, build séparé `npm run build:vitrine` (dossier `app/dist-vitrine`, rien recopié vers `twitch-overlap.html`), 12 chaînes, jeux et emotes fictifs, aucun lien ni logo de Twitch, bandeau « Démo : données fictives » et panneau « À propos », Réglages et connexion absents. **Contrôlé par `npm run verifier:vitrine`** (relancé par l'orchestrateur le 12/12) : 0 erreur console sur 9 pages et les 12 chaînes, 0 requête hors hôte local, liste noire absente du texte rendu, bandeau et panneau au clavier ; `npm test` 73/73 ; `npm run fumee` réussi ; build normal sans la démo ; +3,2 % de poids. **Limites** : (1) le **code** du bundle vitrine contient encore de vrais noms jamais affichés (défaut de `cfg.chans`, table `LANG_FIX`) : un plugin de build les retirerait, non fait ; (2) le mot « Twitch » reste dans des libellés (« Sur Twitch · nombre annoncé », « viewers Twitch ») ; (3) rendu mobile contrôlé sur captures Chrome seulement, ni lecteur d'écran ni vrai téléphone ; (4) la phrase « aucun cookie » du panneau est à revérifier avec la mesure d'audience de V2. **Reste** : V2 (projet Vercel dédié créé par l'utilisateur, mesure d'audience sans cookie, texte de vie privée), V3 (durée du test et seuils de décision à fixer avant). Le Réglage « Vercel » actuel n'est pas touché.
- **B0, contrat de Twitch et base (12/12)** : à ta demande (B rouvert plus tôt pour tester le trafic), contrat de développeurs lu en entier ; détail dans `CONFORMITE.md` §2 et `IDEES.md` (R2). **No-go sur B tel que décrit sans permission écrite de Twitch** (§ VI.C : pas de partage à des tiers de données de l'API, analyses dérivées comprises ; Annexe 1 : redistribution interdite, cache de 24 h). Le contrat n'indique aucune procédure de demande. **À trancher** : (1) demander la permission à Twitch ; (2) vitrine « démo » publique sans donnée de Twitch (test de trafic) ; (3) rester sur A. La même lecture vaut pour A (images publiées), risque pratique plus faible : à regarder. Base mesurée le 12/12 à 01:16 UTC et à 14:07 : voir « État ».
- **S4, robustesse : faite, relecture contradictoire par Opus le 12/12** (`ETUDE-STATISTIQUE.md` §12.8). Chiffres archivés identiques aux réponses de la base (184 lignes, 0 écart) ; 2 défauts du script corrigés, aucun verdict changé. **Aucune métrique robuste.** Conditionnelles : P1, P2, C1, C2, I2 ; instables : S1 (provisoire), S2, S3, S5, C5, I1 ; non jugeables : P3, F2. Aucun classement de S1, S2, S3, S5, C5 ou I1 ne s'affiche. **Six arbitrages validés le 12/12** (D12-3, §4). S5 (restitution) sur décision. **Écrans existants** : Chat → Participation est trié par viewers moyens depuis la 2.6.1 (demandé le 12/12). **À trancher** : « Communautés les plus impliquées » (Vue d'ensemble, choix du 27/11) et le rang « Nᵉ sur M » de Par chaîne classent toujours par la part qui écrit ; le bilan des raids écrit toujours « Hausse plus forte que d'habitude » (inchangé, pas tranché explicitement).
- **S3, définitions (11/12, en revue)** : §11 de `ETUDE-STATISTIQUE.md` : **13 métriques définies** (P1, P2, P3, F2, S1, S5, C1, C2, C5, I1, I2, S2 densité, S3 centralité), 1 reportée (groupes du réseau : choix d'algorithme), aucune retirée ; références SQL `scripts/metriques-reference.sql` et test `scripts/test-definitions.mjs` (190 vérifications sur données d'essai calculées à la main). P2 recalculée sur une vraie chaîne en lecture seule : même valeur par deux routes (7,089). **Cinq choix à trancher** (§11.6) : règle des jours écartés (lacunaires écartées ; marquées à la main écartées pour le chat ; partielles gardées ; chat partagé gardé sauf `exclure_cp`) ; liste de marques à la main (dont 29/11) ; seuils nouveaux (n_min 5 pour I1 et I2, 7 jours avec 4 jours de live pour C1 et C2, 10 personnes-jours pour S5, pic de C1 = moyenne des pics quotidiens, F2 normalisé, 7 journées pour P2 et F2) ; règle de doublon des raids (trois versions existent) ; algorithme des groupes de S2. **C2 (base de comparaison) ne sort rien avant le 25/12** si le chat partagé est exclu. 10 écarts avec l'existant (§11.4), non tranchés.
- **Résumés quotidiens (11/12, fusionnés PR #234, appliqués en base le même soir)** : `daily_followers` rattrapée depuis le 18/11 (2 202 lignes, 23 jours, 100 chaînes, avant la purge du 17/01/2027) et colonnes `ev_sub`, `ev_gift`, `ev_bits`, `ev_first` (rattrapage : 09 et 10/12 ; les jours plus anciens restent inconnus) ; correctif de `build_daily_participation` (ligne de test `c = 'test'`, 29/11, non supprimée). Tableau de bord 2.5.3. **A10 fait** : `kind_*` du 24 au 30/11 écrits (99,3 à 100 % des messages) ; le 23/11 reste vide. **Première nuit vérifiée le 12/12** (lecture seule) : pour le 11/12, `daily_followers` 100 chaînes, `daily_coverage` 100 chaînes (toutes complètes), `daily_streamer_rollup` 80 chaînes avec les quatre colonnes d'événements.
- **S2, couverture d'écoute (11/12, appliquée en base)** : table `daily_coverage` (union des périodes d'`ecoute` par chaîne et par jour de Paris, plafonnée à la durée du jour) et §10 de `ETUDE-STATISTIQUE.md` (règles de confiance, journées à marquer). Seuils proposés, **à valider par l'utilisateur** : complète ≥ 95 %, partielle de 80 à 95 %, lacunaire < 80 %. Validation sur les vraies périodes en lecture seule : en union, **23/11 = 59,7 % et 24/11 = 49,0 %** (la somme du §9 était fausse, double écoute), 29/11 = 100 % ; sur 23 jours : 15 complets, 1 partiel (02/12), 7 lacunaires (18, 19, 20, 23, 24, 26/11 et 09/12). Tableau de bord 2.5.4, test 121/121. **Appliqué en base le 11/12 sur « oui » (PR #235 fusionnée)** : table, fonctions, routine de nuit, puis rattrapage : 2 202 lignes (23 jours du 18/11 au 10/12), identiques aux mesures en lecture seule ; second passage : 0 ligne. Les seuils de couverture (95 % et 80 %) restent **à valider**.
- **Étude statistique, S1 faite (11/12, fusionnée PR #232)** : `ETUDE-STATISTIQUE.md` (inventaire, 89 chiffres, six thèmes, relecture contradictoire par Opus : 52 preuves vérifiées, 14 corrigées). Classement : participation **possible**, structure **possible** pour le réseau de chaînes, fidélité, croissance et interactions **partiels**, résilience **impossible en l'état**. **Trois décisions à prendre, par urgence** (détail et recommandations dans la « Synthèse » du document) : (1) **A1 + A2** : un résumé quotidien des événements (subs, dons, bits, premiers messages) et des followers dans `schema.sql` (N3) : les événements perdent un jour d'historique chaque jour ; les followers ne commencent à être purgés que le 17/01 (`chan_meta`, 60 jours glissants, premier relevé le 18/11) ; (2) **A11 : faite le 11/12** pour R8, R15, R11 (§9 du document : followers depuis le 18/11, purge à partir du 17/01 ; mots du 23/11 au 01/12 présents ; couverture d'écoute par jour ; nouveaux trous 24/11, 26/11, 09/12) ; **reste R10 à relire entre 23:00 et 23:59 UTC** (fenêtre de A4 a) ; (3) **A10** : écrire les `kind_*` des 24 au 30/11 avant le 25/12 (les `words` correspondants sont purgés du 24 au 31/12). Écart relevé : `raid_events.unique_raiders` vaut toujours 1 (codé en dur dans le collecteur).
- **Débit disque Supabase (11/12)** : mail « depleting its Disk IO budget ». Mesure en lecture seule (`pg_stat_statements` depuis le 18/11) : les envois du collecteur (`ingest`) font 94 % des écritures (130 Go sur 138 ; `presence` : 25,4 M mises à jour, 0 « HOT », `rev` indexé ; idem `ecoute`) ; `period_reach` a produit 50 Go de fichiers temporaires en 557 appels. **IO-1** (PR #230, 2.5.2) **fusionnée et en base** (source de `period_reach` relue le 12/12). **IO-2** (collecteur 1.6.19, PR #231 : présences, mots et clips envoyés au plus toutes les 5 min, écoute toutes les minutes) **fusionnée et en service**. **Second relevé, 17/12 22:38 UTC** (lecture seule, accord du 17/12 ; celui du 13/12 n'a pas été fait), 5,35 jours après le point de départ : **les mises à jour baissent, les écritures disque non**. Par jour, avant → après : `presence` 1,08 M → 358 k mises à jour (−67 %), `ecoute` 246 k → 125 k (−49 %), `clips` 40,5 k → 33,4 k (−18 %), `words` 6,6 k → 6,3 k (−5 %) ; blocs salis par `ingest` 5,60 → 6,45 Go (+15 %), total 5,97 → 6,84 Go (+15 %) ; WAL de `ingest` 2,62 → 3,26 Go (+25 %). Cumuls au 17/12 : `shared_blks_dirtied` 179,19 Go dont `ingest` 168,22 ; WAL 84,70 dont `ingest` 79,98 ; `n_tup_upd` : `presence` 27 715 986, `ecoute` 6 530 934, `words` 191 870, `clips` 1 145 328 ; aucune entrée évincée de `pg_stat_statements` (`dealloc` 0). **IO-1 non chiffrable** : 25 appels de `period_reach` depuis le 11/12, fichiers temporaires du point de départ non notés ; l'appel de contrôle n'en écrit aucun. **Cause probable (hypothèse, non vérifiée)** : `checkpoint_timeout` vaut 5 min, le rythme des envois retenus ; chaque envoi tombe sur des pages déjà écrites au point de contrôle et les réécrit en entier (pages complètes dans le WAL), là où plusieurs envois de 30 s touchaient la même page entre deux points de contrôle. L'activité des chaînes n'est pas neutralisée. Suite : IO-3 (`IDEES.md`), à évaluer. **Point de départ, 12/12 14:07:40 UTC**, cumuls `pg_stat_statements` depuis le 18/11 : `shared_blks_dirtied` 142,58 Go au total dont `ingest` 133,70 (le « 130 sur 138 » du 11/12 correspond à cette colonne : déduit des ordres de grandeur) ; WAL 66,51 Go dont `ingest` 62,51 ; `n_tup_upd` : `presence` 25 797 631, `ecoute` 5 862 634, `words` 158 168, `clips` 966 591. Moyenne d'avant : environ 5,7 Go salis par jour (130 Go en 23 jours).
- **Chat partagé (11/12)** : collecteur **1.6.18 fusionné (PR #227) et en service depuis le 11/12, 16:53** (processus vu sur ce PC) ; les copies du chat partagé ne comptent plus que dans leur chaîne d'origine. Tableau de bord **2.5.1 fusionné (PR #228)** : paires-jours d'avant le 12/12 à plus de 50 % en commun signalées « chat partagé probable » (Audiences, Carte, Rosters, Comparateur, rapport mensuel, images), retirées des recommandations de Ma Constellation (seuil choisi par l'utilisateur après lecture seule de `daily_overlap_matrix` : 27 paires-jours sur 14 190, recoupements naturels plafonnant vers 45 %). Réserve : lien `source-id` → `id` non vérifié. Vu en démo seulement : **à voir sur les vraies données** (Audiences, 30 jours : le groupe littlebigwhale, dfg, florence, ultia du 08/12 doit être signalé), s'ajoute à ATT-00.
- **Voir sur les vraies données** les nouveautés 2.2.0 à 2.5.0 (Ma Constellation, migrations couchées, bandeau des raids, images partagées) : s'ajoute à la séance de verdict ATT-00.
- **Chantier « Deep Space », phases 1 à 3 : fusionnées** (détail par version au `CHANGELOG.md`, état par lot dans `IDEES.md`, « Plan en cours »). Phase 1 (09/12) : socle 2.1.0, palette des rapports 2.1.1, Carte 2D 2.1.2, pages 2.1.3 (PR #213 à #216). Phase 2 (10/12) : **Ma Constellation 2.2.0** (PR #217) ; **carte des migrations couchée 2.2.1** (PR #219, demande de l'utilisateur) ; Faits marquants : prototype en lecture seule (PR #218, #220), deux échantillons jugés par l'utilisateur (migrations, changements de jeu et pics de chat plafonnés écartés ; un début de live n'est pas un fait), **bandeau des raids 2.3.0** (PR #221). Phase 3 (10/12) : évaluation de l'ouverture publique (R2) et décisions D10-1 à D10-3 (PR #222) ; **Partager cette vue** sur la Carte 2.4.0 (PR #223) puis Rosters et Comparateur 2.5.0 (PR #224). Tout est vérifié en démo (build, 62 tests, fumée, captures dans `overlap-archives/`), **rien n'a été vu sur les vraies données**. **Prochain, au choix de l'utilisateur** : phase 3 bis (sphère de flux 3D, prototype isolé), phase 4 (Time-Machine, `schema.sql` en N3), chantier du chat partagé (`IDEES.md`, En vrac, 10/12), ou troisième passage des pics de chat (15 premières minutes d'un live écartées). Dépôt GitHub déconnecté du projet Vercel « overlap » par l'utilisateur le 12/12 (D10-3).
- **Une séance unique de verdict à l'écran sur les vraies données** (ATT-00) : 2.0.52 (Vue d'ensemble, Audiences, Par chaîne, Réglages), 2.0.43 à 2.0.49 (planètes hors ligne, Par jeu, Chat, Clip, Réglages sur téléphone, graphique de chevauchement, PDF de roster, rapport mensuel), logo, intro et planète de la 2.0.50, alertes de rythme sur 14 journées, carte des migrations gardée, Control Center (CC1, CC2), Audiences de L1.
- **Rendez-vous** avec 3 à 5 agences et projet Supabase d'un premier client : repoussés avec Agences (D9-9).
- Décisions : une paire n'est retenue qu'avec au moins une journée à 10 personnes en commun (lot C) ; écriture des `kind_*` du 24 au 30/11 en base.

**Ouvert** (les points de confidentialité et de sécurité sont dans L8)
- **Plantage natif de Node (L3)** : `node.exe` meurt parfois sans message (code 0xC0000409) dans le harnais, sous charge : 4 passages sur 140 en 1.6.16, 1 sur 116 en 1.6.15. Origine inconnue ; non exclu que la 1.6.16 le rende plus fréquent. La tâche planifiée relance en 5 min au plus.
- **Restes de L3** : pas d'outil pour renvoyer `lots-refuses/` ; un arrêt brutal pourrait compter un lot deux fois si un autre programme tient `en-attente.json` ouvert (défaut antérieur) ; pas de limite d'âge sur `en-attente.json`.
- Net Reach : sans chaîne suivie, aucun chiffre ; au-delà de 30 chaînes, il ne porte que sur les 30 premières, et c'est dit. Reporté : « Réessayer » sur les erreurs. Écart assumé : sélecteurs, puces et « i » sous 48 px sur mobile.
- **Restes de D4 à D6** : à 320 px, boutons du filtre « Viewers » à 46 px ; défauts de PDF antérieurs (pied de page seul, tableau du mensuel coupé à 16 chaînes, marge haute, note séparée de son tableau) ; « Types de messages » du Chat défile de 640 à 1024 px ; Par jeu à 640 px juste ; Clip dès 1200 px avec des titres longs ; « — » quand rien n'est relevé (D5).
- Erreur 401 en console non identifiée (jeton Twitch expiré dans les réglages du navigateur ?). Début et fin d'un vrai live à confirmer.
- Écarts de la base et des rollups : §6 bis.

**Non vérifié et limites**
- Interface récente : vrai téléphone, fort ratio de pixels, Firefox, Safari, lecteur d'écran, clavier, performance ; beaucoup de blocs depuis le 27/11 jamais vus sur vraies données.
- Collecteur : relance automatique jamais éprouvée ; non recontrôlé comme processus depuis le 02/12. Comportement de Supabase au-delà de 500 Mo (palier gratuit) à vérifier sur la page officielle (risque : lecture seule, donc collecte à l'arrêt).
- `schema.sql` jamais essayé sur un vrai projet Supabase neuf. **Pas de rejeu complet en production sans « oui » explicite.**
- Données : trou de collecte du 02/12 (15:09 à 17:53) ; participation du 01/12 sans doute partielle ; 23 et 24/11 probablement gonflés.

**Dossiers et pièges**
- Le contrôle d'auto-mode a refusé le 05/12 des écritures en base, une fusion, un push, une branche et un agent : ne pas contourner. Un accord qui nomme les actions (« lance D4 : agents, branche, commit, push, PR et fusion ») a suffi ; sinon, donner la commande à l'utilisateur.
- Worktrees `lot4a-hero`, `b3d-9` (D7) et `lot4b-mobile` gardés ; titres en service : `app/src/dev/titres-college/LISEZMOI.md`.
- Archives hors dépôt : `C:/Users/User/Documents/overlap-archives/` (rapports de l'audit du 08/12 dans `audit-2026-12-08/`).
- Suppressions en masse refusées ; dans l'outil Bash, un heredoc perd les doubles barres obliques inverses ; ne jamais arrêter `node` par son nom (le collecteur tourne sur ce PC).

Historique : `archives/suivi-historique.md` (§0 antérieurs, §1, §2, §6 à §17 archivés le 09/12/2026).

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
