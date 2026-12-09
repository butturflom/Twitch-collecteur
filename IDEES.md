# Boîte à idées

Dépose ici tes idées en vrac, sans te censurer : une ligne chacune. L'orchestrateur les range, les évalue (plus-value sur 25, coût S, M ou L, verdict) et en tire un plan. Méthode et règles : `.claude/agents/orchestrateur.md`, section « Idées et plans » (fusion du skill `contremaitre` le 26/11). Décisions déjà prises : `SUIVI.md` §4, §5 et §11.

## En vrac

- 2026-12-09 · « j'aimerai que tu aies le contrôle de control center afin de relier le suivi des chantiers via cette application. Par exemple, quand on modifie quelque chose, c'est noté dans control center » → Relier le Control Center au travail réel : chaque modification (PR fusionnée, version, lot commencé ou fini, décision) y est notée automatiquement ou par l'orchestrateur. Évaluée plus bas (« CC2 »).
- 2026-12-08 · « Je vais suivre les recommandations sauf pour control-center, j'aimerai que cet outil me sert de tableau de bord pour suivre l'état du projet » → Garder `control-center/` (Overlap Control Center, PR #186 du 07/12) comme tableau de bord de pilotage, au lieu de l'archiver. Évaluée plus bas (« Control Center gardé »).
- 2026-12-05 · « Pourras-tu regarder comment optimiser les rêquetes de journals car je dépasse les limites supabase » → Réduire les journaux Supabase (produits par chaque requête, ou lus). Analyse statique : tableau de bord ouvert, 14 requêtes au moins par minute (environ 20 000 par jour) ; collecteur, environ 4 400 par jour au moins. Valeur 3, cohérence 4, faisabilité 5, risque 3 (synchro de `legacy.js`, collecteur) : **18/25, coût S à M**. **Compteur connu le 05/12 (capture) : journaux lus, 142,67 Go sur 100** : alléger la synchro n'y changerait presque rien, donc **pas de chantier de code**. Aucun code du dépôt ne lit les journaux ; les lectures par les sessions Claude de ce PC n'expliquent pas les pics (0 appel `query_logs` les 23/11, 02/12 et 05/12). Hypothèse : pages du Studio Supabase ou autre accès ; test en cours (Studio fermé 24 h). Ne pas appeler `query_logs` sans accord. **05/12 : accès de Perplexity et ChatGPT à Supabase révoqués par l'utilisateur** ; leur part dans les pics n'est pas établie, à juger sur le graphique des 06 et 07/12.
- 2026-12-05 · D2, sur les erreurs sans bouton : « plus tard » → Ajouter « Réessayer » aux erreurs qui n'en ont pas (historique, comparaison, rythme, lives, fidélité, jour par jour, rosters) ; c'est un changement de comportement, hors liste de la campagne design (coût S, à évaluer après elle).
- 2026-12-05 · « Ecarte cette l'idée du système OSOS mais si tu peux garder des idées intéressantes et pertinentes pour le projet, garde les et construit un nouveau plan qui priorise le chantier design et qui continuera sur l'étude statistique ensuite » (document OSOS, supprimé du dépôt le 05/12 sur demande ; il reste dans l'historique git, commit `6324a85`) → Système d'orchestration écarté ; ses idées utiles reprises dans un plan design puis étude statistique. Évaluée plus bas (« OSOS écarté »).
- 2026-12-05 · « Je veux continuer la refonte et tous les idées visuels pour en finir sur l'aspect design de l'application et ensuite à la fin des chantiers, je proprose d'effectuer un audit complet de mon projet » → Une campagne design à liste fermée (refonte et idées visuelles ouvertes), puis un audit complet. Évaluée plus bas (« Campagne design »).
- 2026-12-04 · « Je veux encore changer la typographie des titres […] je te transmets le zip qui correspond à varsity. » (`C:\Users\User\Downloads\varsity.zip`) → Remplacer Leckerli One par Varsity pour les huit titres de pages. **Remet en cause le choix du 03/12** (lettrage C1). Constats : un seul fichier `Varsity.ttf` (13 Ko), sans licence jointe, métadonnées « James L. DeVries 1989, 1990, All Rights Reserved » ; 102 glyphes, **aucune lettre accentuée** (é, î à dessiner pour « Réglages » et « Par chaîne ») ; minuscules en petites capitales ; contour intégré. Note (orchestrateur) : valeur 3, cohérence 3 (s'éloigne du « Bubble » de `DESIGN.md` §3), faisabilité 4 (`serie_b.py` réutilisable), risque 2 (droits non établis) : **15/25, coût S à M, Prototype d'abord**, après le lot 5 ; pas d'intégration tant que la licence n'est pas réglée. Aperçu à plat fait (pas le rendu Blender) ; en attente : finition, casse, police. **Source donnée le 04/12** : https://www.dafont.com/fr/varsity.font, lue le jour même : aucune licence ni auteur affichés, « mise en ligne avant 2005 » ; 10 commentaires (2014 à 2026) demandant l'usage commercial, aucune réponse de l'auteur sur la page. **Droits non établis.** **Décision de l'utilisateur du 04/12 : « une police sous licence libre au même style », « la finition laqué à face cyan et bord indigo à garder »** (accord de téléchargement compris ; Varsity n'entre pas dans l'application). Casse non précisée : hypothèse = recommandation (grande initiale et petites capitales). **Prototype en file, après le lot 5** (Sonnet 5.5 medium, isolé) : 2 à 3 polices universitaires OFL prises à une source officielle avec leur fichier de licence, gardées hors dépôt ; rendu laqué Blender (`serie_b.py`) de « Vue d'ensemble », « Par chaîne » et « Réglages », planche à côté de Varsity à plat. Go : OFL jointe, é et î natifs, lisible à 278 px, huit titres extrapolés ≤ 303 Ko, rejeu identique. Abandon (on garde Leckerli One) : aucune police ne tient ces critères ou aucune ne te convient. Ensuite seulement : série des huit titres et intégration (nouveau numéro de version, `DESIGN.md` §3). **Prototype rendu le 04/12** (commit `502736e`, 1 agent Sonnet 5.5 medium, environ 265 000 tokens, environ 80 min, estimé M tenu en une session mais bien plus long que prévu) : Quantico Bold, Tourney Black et Graduate, toutes OFL 1.1, contour construit en géométrie ; poids extrapolé des huit titres 158 à 188 Ko, rejeu identique sur « Réglages ». Recommandation : Quantico Bold avec contour, après une retouche des contre-formes de P, R et A (presque réduites à un point) ; repli : Quantico sans contour. En attente du choix de l'utilisateur. **Choix du 04/12 : « Je préfère le Quantico Bold sans contour, pourrais-tu inverser les couleurs ? »** Rendu fait (commit `e2c6f45`) : contraste mesuré de la face sur #090914 : cyan 14,8:1, inversion exacte (#3A22A8) 2,2:1, violet #7045FF 4,0:1. Inversion exacte déconseillée ; couleurs en attente du choix.
- 2026-12-04 · « Recoupements et trajets : je veux des personnes distinctes sur la période. » (7 jours, 30 jours, Tout) → Compter chaque personne une fois sur toute la fenêtre, pas une fois par jour. **Conflit** avec `CONFORMITE.md` (présences purgées au bout de 1 jour) et avec `SUIVI.md` §4 (« sans exclusifs ni paires en estimation ») : évalué plus bas, non tranché.
- 2026-12-04 · Modération et courbes par minute sur les fenêtres 7 jours, 30 jours et Tout, comme Activité et Participation → évalué plus bas ; pas de rollup aujourd'hui.
- 2026-12-04 · Constat de la session « Vue d'ensemble sur les rollups » : l'en-tête de période affiche la plage brute (« Du … (2 jours) ») alors que Activité et Participation couvrent 7 jours ou plus ; la pastille « chat limité » disparaît sur ces fenêtres → évalués plus bas.
- 2026-12-03 · « J'aimerai que le titre soit centré en haut de page. » → **Précisé le 03/12** : « Quand je dis titre centré c'est pour le logo overlap, et les titres comme vue d'ensemble garde les a leur place sur la gauche. » Seul le futur logo sera centré.
- 2026-12-03 · « Je veux créer un logo "Overlap", à ajouter pour la suite. » → Dessiner un vrai logo Overlap, distinct du titre rendu dans la police des pages ; pour plus tard.
- 2026-12-03 · « Pour les titres j'aimerai qu'il n'y ai pas de dégradé, je veux une couleur unique cyan pour les lettres et pour les bords tu peux mettre le bleu du dégradé. » → Titres en cyan uni, bords bleus. **FAIT le 03/12** (bleu indigo choisi ; B3D-9a, 9b, 9c ; tableau de bord 2.0.28 ; réel : 2 agents Sonnet 5.5 medium, environ 45 min dont l'essentiel en rendus, aucun crédit ; estimé M concordant).
- 2026-12-02 · Encadré « asymétrie » de la maquette d'Audiences (exemple xari / etoiles : 6,8 % contre 4,3 %, mêmes 134 personnes, cases cerclées) → « pas maintenant » (utilisateur, 02/12). Il demanderait de choisir une paire réelle d'après les données (contenu nouveau) ; la matrice, elle, reste directionnelle et sa note l'explique déjà. À reprendre seulement si une refonte d'Audiences revient.
- 2026-11-27 · Constat (agent SQL de R3, reproduit en base mémoire sur le code d’avant R3) : « sur une base neuve, `schema.sql` échoue » → `flows_by_day` appelle `board_ok()` avant sa création, et `add_streamers_batch` n’est défini que dans `schema_phase2_indexes.sql`. La base en place n’est pas touchée ; à corriger avant le premier projet Supabase d’un client (coût S).
- 2026-11-25 · « Pour la landing page, entrer avec une animation de la carte : une galaxie des streamers en live, comme les premières secondes d'un jeu vidéo, jusqu'au titre du film. À la fin, le nom de l'application apparaît avec un effet adapté au style et à l'ambiance du site. » → (Intro animée de la page d'accueil : galaxie des chaînes en direct, puis révélation du titre.)
- 2026-11-25 · « Pour la Vue d'ensemble et toutes les statistiques et analyses, les icônes des streamers sont toujours représentées par leur planète. » (avec le texte collé : fond spatial, cartes console, avatars en planètes, Recoupements cosmiques) → (Planète partout, y compris les petits formats et les avatars encore dessinés par `legacy.js`. Le reste du texte collé est déjà livré, voir ci-dessous.)
- 2026-11-25 · Décision sur les outils 3D : Three.js complémentaire (pas un remplaçant de la Carte), autorisé à modifier le code ; ses conseils, ceux de Spline et des derniers skills comptent comme des évaluations légitimes. → (Rangée dans `SUIVI.md` §16 et dans le skill, §3.)
- 2026-11-25 · « Pour la partie flux, construire l'onglet comme une map de flux qui représente les migrations des viewers actifs. » → (Carte animée des passages de viewers entre chaînes, jour par jour, à côté du Sankey existant.)
- 2026-11-25 · « Je voyais la map comme un réseau de tuyaux ou de conduits qui représente les déplacements d'un point A à B, ou C, ou plus encore, avec les planètes des streamers. » → (Variante du chantier C : trajets à plusieurs sauts, dessinés en tuyaux, nœuds = planètes.)
- 2026-11-25 · « Plus tard, l'application sera à télécharger ou consultable sur un site. Après la création d'un contrat, je donne accès à un compte que je prédéfinis avec le client ID et le secret. Le collecteur tourne 24 h/24 en ligne, et la base Supabase reste identique. » → (Hébergement du collecteur et du tableau de bord, comptes par client. Reprend la Client View abandonnée le 24/11 et l'étape 3 du §12.)
- 2026-11-26 · « J'ai déjà regardé l'intro. Pour le moment, je la laisse et la considère comme prototype. J'ajouterai des idées et des inspirations à suivre pour cette animation. » → (L'intro reste en place, au rang de prototype, en attente d'inspirations. Voir « Inspirations pour l'intro ».)
- 2026-11-26 · « Pour les planètes, je pense qu'il faut qu'on revoie comment on définit le design d'une planète comme sa forme ou sa texture, et comment l'icône de profil du streamer se colle à la planète. » → (Redéfinir la planète d'une chaîne : forme, texture, et pose de la photo de profil.)
- 2026-11-26 · « J'aimerais que la recherche de streamers à suivre soit améliorée. » → (Trois pistes, hypothèse faute de précision : gérer la liste suivie, résultats plus parlants, suggestions de chaînes à suivre.)
- 2026-11-27 · Review, général : « J'aimerais que la période affichée soit « Aujourd'hui » pour toutes les informations de l'application. » → (Période par défaut : aujourd'hui.)
- 2026-11-27 · Review, calculs : « Un agent ou un skill pour revoir les calculs des analyses, et la hiérarchie des infos qu'on a et qu'on utilise. » → (Audit des calculs et des sources de données.)
- 2026-11-27 · Review, Carte : « Enlever la légende entourée en rouge ; revoir le fonctionnement des filtres ; générer des modèles 3D des planètes avec Blender et Higgsfield. » → (Légende, filtres (à préciser), planètes 3D.)
- 2026-11-27 · Review, menu : « Fusionner Chevauchement et Flux dans la Vue d'ensemble, retirer les onglets du menu, réutiliser le rangement par chaîne et par jeu. » → (Menu plus court.)
- 2026-11-27 · Review, Vue d'ensemble : « Réutiliser les modèles 3D ; modifier l'emplacement montré sur capture ; afficher « les jeux du moment » et « les streamers du moment ». » → (Nouveaux blocs du présent (capture manquante).)
- 2026-11-27 · Review, Vue d'ensemble : « Remonter le « Tout » et le montrer par jour, en différenciant viewers et viewers actifs. » → (Bloc d'activité en haut, jour par jour.)
- 2026-11-27 · Review, Vue d'ensemble : « Réduire et simplifier « Les chaînes » ; clic sur une planète : détails du streamer avec animation. » → (Chaînes compactes et fiche animée.)
- 2026-11-27 · Review, Vue d'ensemble : « Hors ligne : 5 par défaut puis déroulé ; animation de planète endormie. » → (Liste courte et planète endormie.)
- 2026-11-27 · Review, Vue d'ensemble : « Viewers max à la place de « viewers » ; tableaux de détail à dérouler ou ouvrir au clic. » → (Pic d'abord, détail replié.)
- 2026-11-27 · Review, Vue d'ensemble : « Participation du chat : mettre en avant les communautés les plus impliquées ; classement à mettre dans « Par chaîne ». » → (Classement d'implication.)
- 2026-11-27 · Review, Chevauchement : « Une mascotte (le viewer actif) qui va de planète en planète sur un fond de mini-galaxies ; la ligne « 96 % écrivent sur 1 chat » ; animer le parcours entre chaînes. » → (Parcours animé.)
- 2026-11-27 · Review, Flux : « La carte des migrations dit la même chose que Chevauchement : en garder une ; supprimer le diagramme ; migrations en viewers actifs seulement, avec animation. » → (Une seule lecture des déplacements.)
- 2026-11-27 · Review, Flux : « Bilan par chaîne en carte à collectionner (TCG) animée. » → (Fiche résumé d'un streamer.)
- 2026-11-27 · Review, Raids : « Afficher les raids de la plateforme en global pour en tirer des analyses ; bandeau défilant des raids dans la Vue d'ensemble. » → (Analyse et bandeau des raids.)
- 2026-11-27 · Review, Par chaîne : « Données du jour en priorité ; messages par minute en machine qui produit de l'énergie ; début et fin du live, viewers moyens, pic et minimum ; jeux en badges. » → (Résumé du live du jour.)
- 2026-11-27 · Review, Par chaîne : « « Où vont ses viewers » et « d'où ils viennent » réservés à l'abonnement agences et streamers. » → (Fonction payante.)
- 2026-11-27 · Review, Par jeu : « Modèles 3D de planètes pour les jeux ; une carte des jeux, taille selon les viewers de la catégorie ; retirer « Trouver des streamers ». » → (Carte des jeux.)
- 2026-11-27 · Review, Chat : « Animation de remplissage à la place des tableaux ; types de messages et ambiance par chaîne dans « Par chaîne » ; podium des 3 emotes. » → (Chat lisible.)
- 2026-11-27 · Review, Clip : « « Moments à clipper » dans un onglet à part nommé Clip. » → (Onglet Clip.)
- 2026-11-27 · Review, Réglages : « Source des données visible seulement par moi ; trouver la limite de chaînes suivies et l'afficher. » → (Réglages pour futurs utilisateurs.)
- 2026-11-28 · Vitrine puis application (résumé de la demande) : un site vitrine qui affiche les données analysées ; le collecteur tourne sur un VPS ; une application pour les clients qui paieront. Vitrine avant l'app. → (Vitrine publique en lecture seule sur Supabase, agrégats seulement. À confirmer : le VPS écrit dans Supabase, sans second canal vers le site. L'app payante est la ligne « Application en ligne 24 h/24 », après un premier contrat.)
- 2026-11-29 · Texte « Mission & vision » : « Avant de valider ou de coder une fonctionnalité, vérifier qu'elle rend la data actionnable pour un manager d'agence ou qu'elle protège la fiabilité du collecteur. » → (Règle de tri des idées ; à confirmer avant de l'écrire dans `PRODUCT.md`.)
- 2026-11-29 · Texte « Prise de décision agence » : « Avec qui faire collaborer mon streamer : chevauchement, flux, nomades, raids, montants, modération, Carte. » → (Hiérarchie de lecture pour une agence, et argumentaire de janvier.)
- 2026-11-29 · Texte « Coach data streamer » : « Avec qui faire des raids, quand streamer, ma communauté est-elle à moi ; qui me soutient vraiment. » → (Réciprocité des raids, créneaux, fidélité.)
- 2026-11-29 · « On garde l'idée de mascotte et carte à collectionner de côté pour le moment. J'aimerais que la mascotte devienne en quelque sorte l'identité de mon application. » → (Mascotte d'identité de l'application ; mise de côté, comme la fiche à collectionner. La règle de tri de `PRODUCT.md` est validée.)
- 2026-11-29 · Constat au renommage : la page d'accueil dit « Anonyme par construction » et les rapports « Données anonymisées », alors que les pseudos hachés sont pseudonymisés (`SUIVI.md` §12). → (Corriger le libellé avant de montrer l'outil à une agence ; coût S.)

### Inspirations pour l'intro

À remplir par l'utilisateur : liens, captures, films, jeux, avec une ligne sur ce qui plaît dans chacun.

### Références reçues le 05/12 (logo et intro)

« J'aime bien ces inspirations ». Images d'autrui : on s'en inspire, rien n'est copié ni versionné. Ce qui plaît dans chacune n'est pas encore précisé ; la répartition logo ou intro est mon hypothèse.

- Dossier `C:\Users\User\Desktop\hugo\SCREEN\logo` : planche de 20 logos d'agences spatiales (symbole argent et bleu au-dessus d'un nom en capitales espacées) ; planète blanche à anneau sur bleu ; signe plat blanc sur violet, soucoupe et lettre en creux (marque déposée affichée) ; 12 orbes irisés « Lumière » ; Terre holographique bleue à orbites croisées ; six cubes irisés en couronne ; forme concave rouge aux arêtes irisées ; page enregistrée « Motion inspiration - Shapes » (non ouverte, titre lu seulement).
- https://dribbble.com/shots/6676318-Cosmos-Ecosystem-of-Blockchains (Max Demin, vu dans le navigateur) : vidéo de maquette, grand horizon de Terre photographique sur fond d'espace sombre, la caméra se déplace d'une section à l'autre, texte centré, mot-marque petit et espacé.
- **Trait commun** : fond sombre, un seul objet central, lumière sur les bords, beaucoup de vide.
- **Pistes pour D7** (hypothèses) : A, deux orbes irisés qui se chevauchent (l'intersection dit « overlap ») ; B, signe plat, anneau qui coupe une sphère pour former un O ; C, symbole d'orbite au-dessus du mot espacé. Chacune en version plate (22 px) et rendue.
- **Pour D8** : horizon de planète et caméra lente ; les deux orbes qui se rejoignent amènent le logo.
- **Tensions** : bleu dominant (palette bleutée refusée : reprendre les formes, couleurs de `DESIGN.md`) ; capitales espacées (refusées pour les libellés, à trancher pour le mot-marque) ; Terre photographique et vidéo (poids du HTML unique, `file://`) ; anneau (confusion possible avec l'anneau du top 3).
- **Tranché par l'utilisateur le 05/12** (« Piste de logo A, et ok pour les 5 réponses ») : logo piste A ; dossier surtout pour le logo, vidéo « Cosmos » pour l'intro ; logo centré en haut de l'accueil et des pages, sauf la Carte ; symbole et mot, symbole seul en petit ; capitales espacées pour le logo seulement ; intro de 4 secondes, moment fort à la rencontre des deux orbes. **Critère du prototype D7** : lisible à 22 px en version plate, chevauchement reconnaissable en une seconde, contraste sur #090914, `file://`, sans police non libre ni dépendance ajoutée.

## Évaluées

### CC2 · Control Center relié au travail (09/12)

Proposition : (1) un **journal** `control-center/data/journal.csv`, en ajout seul (date, type, ligne du registre liée, résumé, preuve, auteur) ; (2) un petit outil `scripts/cc.mjs` : `lot L2 "en cours" --preuve "PR #…"` change le statut d'une ligne du registre et écrit le journal ; `sync` lit `git log` (PR fusionnées sur `main`) et `CHANGELOG.md` (versions) et ajoute ce qui manque, sans doublon ; (3) le **hook `post-merge`** existant lance `sync` après chaque `git pull` : toute fusion est notée, même faite hors de Claude (Codex, à la main) ; (4) une vue **Journal** dans le Control Center ; (5) règle de l'orchestrateur : au début et à la fin de chaque lot, passer par `cc.mjs` (plus d'édition du CSV à la main). Limite : les changements faits dans le navigateur restent locaux (IndexedDB) ; ils seront affichés comme « notes locales », jamais réécrits dans le registre.

| Critère | Note | Raison |
|---|---|---|
| Valeur | 3 | Ton pilotage devient fiable sans ressaisie ; le 07/12 aurait été visible tout de suite. Ne sert pas directement les agences. |
| Cohérence | 4 | Reste une vue dérivée (D5) : le journal vient de git et de `CHANGELOG.md`, `SUIVI.md` garde les décisions. |
| Faisabilité | 4 | Node seul, hook déjà en place, application statique déjà lancée par `lancer-control-center.bat`. |
| Risque | 4 | Local, sans accès à la base ni écriture sur GitHub ; le hook ne doit jamais bloquer un `git pull` (échec silencieux noté). |

**Plus-value 18/25, coût M (une session, Sonnet medium). Verdict : Faire**, sur « lance CC2 ». **Fait le 09/12** (« lance CC2 »), avec un écart au point (3) : le hook n'écrit que `journal-auto.csv`, non versionné, car un fichier versionné modifié après un `git pull` aurait sali le dossier principal et bloqué les pulls suivants. Limite : une PR arrivée dans la branche d'une autre (cas de la #192) n'apparaît que par sa version.

### Control Center gardé (08/12)

**Remet en cause [ton choix]** : la règle « il n'y a plus de second suivi » (`orchestrateur.md`). Tu l'acceptes en gardant `control-center/` ; il devient une **vue dérivée** de `SUIVI.md` et `IDEES.md`, pas une seconde source.

| Critère | Note | Raison |
|---|---|---|
| Valeur | 3 | Sert ton pilotage (le 07/12, le travail fait avec Codex n'était visible nulle part côté Claude) ; ne sert pas directement les agences. |
| Cohérence | 3 | Acceptable seulement comme vue dérivée ; l'audit a trouvé 2 lignes fausses sur 6 contrôlées (onglets « à planifier », carte des migrations « à arbitrer »). |
| Faisabilité | 4 | Application et registre existent (`app.js`, `data/registry.csv`, 52 lignes). |
| Risque | 4 | Local, sans accès à la base ; la commande de lancement qui exposait `config.json` est corrigée le 08/12. |

**Plus-value 17/25, coût S. Verdict : Faire** (lot CC1 du plan de l'audit) : registre resynchronisé, mis à jour par l'orchestrateur dans la même PR que `SUIVI.md`, contrôle de cohérence (date et version) dans `scripts/audit-projet.mjs`. Un générateur automatique du registre (coût M) seulement si la tenue à la main dérive. **Dossier `audit/`** (édition 0.1 du 06/12, réconciliation documentaire) : dépassé par l'audit complet ; recommandation : le ranger dans `archives/`. **Fait le 09/12 (CC1, accord de l'utilisateur)** : spécification gardée dans `control-center/SPECIFICATIONS.md`, reste dans `archives/audit-control-center-2026-12-06/`.

### OSOS écarté, idées gardées (05/12)

Audit OSOS-00 fait le 05/12 en lecture seule (analyse statique ; base non consultée). La cible complète est écartée par l'utilisateur ; voici ce qu'on en garde.

| Idée gardée | Valeur | Cohérence | Faisabilité | Risque | Plus-value | Coût | Verdict |
|---|---|---|---|---|---|---|---|
| S1 · inventaire des données (métrique, données requises, disponibles, limites) | 4 : dit ce qu'on peut promettre | 5 : « honnête sur ses limites » | 4 : sources présentes | 5 : lecture seule | **22** | M | **Après l'audit des calculs et du pipeline** |
| S2 · indice de confiance par chiffre (couverture, complétude, volume, fraîcheur), séparé de toute note de performance | 4 : évite de montrer un chiffre fragile | 5 : même principe | 3 : traces à vérifier en S1 | 5 : calcul à part | **21** | M | **Après S1** |
| S3 et S4 · définitions écrites (unités, fenêtres, population, exclusions) puis robustesse, avec une revue contradictoire | 4 : chiffres défendables devant une agence | 5 : prolonge `CALCULS.md` | 3 : historique court | 4 : calculs | **20** | L | **Après S1** |
| Verdict de fin de lot : validé, validé sous conditions, refusé | 2 : outillage | 4 : prolonge « Contrôle » | 5 : convention | 5 : aucun fichier de code | **18** | S | **Faire**, dès D2 |
| Garde-fous : sort du dépôt public ; confirmation avant écriture Supabase ; refus de lecture de `clients/**` et `collecteur/config.json` ; version corrigée dans `CLAUDE.md` | 2 : protection | 4 : niveaux N0 à N3 | 5 : réglages | 4 : réglages Claude | **17** | S | **Faire sur « lance garde-fous »** |
| Cohortes, rétention, structure sociale, raids avancés, détection automatique de changements | 4 : analyses rares | 4 : à ne pas dire causales | 1 : agrégats et historique manquants | 3 : vie privée à revoir | **16** | L | **Pas de date avant S1** |
| Indice communautaire unique (CPI) à six dimensions pondérées | 3 : synthèse parlante | 2 : score fragile | 1 : fidélité, structure et résilience non mesurables à ce jour | 2 : trompeur | **11** | L | **Écarté en l'état** |

Déjà en place, rien à construire : autorisations limitées à une action et un périmètre ; rapports qui séparent vérifié, hypothèse et non vérifié ; un seul chantier à la fois.

### Campagne design (05/12)

**[ton choix]** « En finir avec le design » revient sur Q1 (`SUIVI.md` §4, 02/12) : alterner refonte et échéances de données, limiter la refonte aux premiers lots avant la prospection de janvier. Aussi : mascotte et carte à collectionner mises de côté le 29/11. Notes sur 5, plus-value = Valeur × 2 + Cohérence + Faisabilité + Risque (5 = faible). Faisabilité et risque lus dans les documents, pas mesurés ; l'état visuel actuel de chaque page n'a pas été revu à l'écran.

| Idée | Valeur | Cohérence | Faisabilité | Risque | /25 | Coût | Verdict |
|---|---|---|---|---|---|---|---|
| Défauts d'affichage connus (fil d'Ariane à 1024, barre « Période » à 320, barres de raid à 390, titre orphelin au PDF, boutons des rosters, commandes et légende de la Carte) | 4 : ce qu'un prospect voit casser | 5 : `DESIGN.md` §10 | 4 : listés dans `SUIVI.md` §6 bis, certains peut-être déjà réglés | 4 : retouches locales | 21 | M | **Faire**, en premier |
| Composants communs (cartes, boutons, onglets, tables, badges, états vide, chargement, erreur) | 3 : cohérence, aucune analyse | 5 : `DESIGN.md` §7 | 4 : jetons posés au lot 1 | 3 : touche toutes les pages | 18 | M | **Faire**, maquette choisie d'abord |
| « Par chaîne » en charte Y2K sombre | 4 : page lue par un streamer | 5 | 4 : données inchangées | 3 : page dense | 20 | M | **Faire** |
| Audiences et Rosters, avec graphique de chevauchement au PDF | 4 : ce qu'une agence reçoit | 5 | 4 : calculs existants | 3 : écran, PDF et rapport à aligner | 20 | M | **Faire**, après le 8/12 (sort de la carte des migrations) |
| Vue d'ensemble : analyses sous le hero | 3 | 5 | 5 : lot 4 fait au-dessus | 4 | 20 | M | **Faire** |
| Par jeu, Chat, Clip, Réglages, avec planète endormie (P7) | 2 : pages secondaires | 5 | 5 | 4 | 18 | M | **Faire** |
| Encadré « asymétrie » d'Audiences (« pas maintenant » le 02/12, à reprendre avec Audiences) | 3 : rend la matrice lisible | 4 : note de méthode à garder | 3 : choisir une paire réelle | 5 | 18 | S | **Faire** avec le lot Audiences, si tu le veux |
| Logo « Overlap » | 3 | 4 | 3 : références manquantes | 4 | 17 | L | **Prototype d'abord**, sur tes références |
| Page d'accueil et intro en Bubble 3D (Q2) | 3 : première impression | 4 | 3 : inspirations manquantes | 3 : poids, `file://` | 16 | L | **Prototype d'abord**, après le logo |
| Planète Y2K contre R5 (Q3) | 2 : R5 fonctionne | 4 | 3 | 2 : fluidité à 100 planètes | 13 | L | **Prototype d'abord**, coupé en premier si le temps manque |
| Couleur de chaîne au-delà des 8 premières | 2 | 4 | 5 | 3 : palette à distinguer | 16 | S | **Planifier** avec la planète Y2K |
| Remplissage animé à la place des tableaux du Chat | 3 | 3 : valeurs exactes à garder | 5 | 4 | 18 | M | **Prototype d'abord**, optionnel |
| Carte à collectionner (fiche au clic) | 4 | 4 | 4 | 4 | 20 | M | **Prototype d'abord**, de côté sauf avis contraire [ton choix] |
| Mascotte, identité | 3 | 4 | 3 | 3 : nom et ressemblance à vérifier | 16 | L | **Prototype d'abord**, hors campagne sauf avis contraire [ton choix] |
| Carte et planètes des jeux | 3 | 3 : chaînes suivies seulement | 3 : liens existants, planètes à créer | 2 : moteur de `legacy.js` | 14 | L | **Planifier** après la campagne |
| Bibliothèque d'assets Blender comme chantier à part | 1 : décor sans usage | 3 : `PLAN-REFONTE-V2.md` interdit l'asset décoratif | 3 | 3 : poids | 11 | L | **Écarter** : un asset se crée dans le lot qui en a besoin |
| Anneaux de croissance et lunes de collabs | 2 | 2 : les collabs ne sont pas mesurées | 2 | 3 | 11 | L | **Écarter** : on perd un effet |
| Mascotte qui suit les parcours | 2 | 3 | 3 | 3 | 13 | L | **Écarter** de la campagne |
| Audit complet à la fin | 5 : seule vue d'ensemble avant un client | 5 | 4 : trois skills d'audit en place ; accès à la base sur accord (N2) | 5 : lecture seule | 24 | L | **Faire**, après la campagne |

### Titres et logo (03/12)

| Idée | Valeur | Cohérence | Faisabilité | Risque | Plus-value /25 | Coût | Verdict |
|---|---|---|---|---|---|---|---|
| Titres cyan uni, bords bleus **[ton choix : remplace le dégradé violet → cyan de C1]** | 2 : apparence seule | 3 : palette respectée, mais `DESIGN.md` décrit des dégradés pour le Bubble 3D (à mettre à jour si validé) | 5 : seules les couleurs du script changent | 5 : images seules | 17 | M | Faire, après prototype du bleu (B3D-9a lancé) |
| Titre centré en haut de page | | | | | | | **Précisé le 03/12 : concerne le logo Overlap, pas les titres de pages** (rangé avec le logo) |
| Logo Overlap | 3 : identité du produit | 4 : `DESIGN.md` prévoit le branding | 3 : direction à définir, références à fournir avant de prototyper (leçon du chantier B3D) | 4 : rien d'existant touché au prototype | 17 | L | Prototype d'abord, après les titres ; remplace le placement de la marque « Overlap » en police des titres |

| Idée | Valeur | Cohérence | Faisabilité | Risque | Plus-value /25 | Coût | Verdict | Raison |
|---|---|---|---|---|---|---|---|---|
| Intro animée de la page d'accueil (galaxie en direct puis titre) | 3 : première impression pour la prospection de fin décembre, mais n'ajoute aucune analyse | 4 : lisible avant spectaculaire (`PRODUCT.md` principe 2) si l'intro se passe d'un clic, ne joue qu'une fois et respecte `prefers-reduced-motion` ; « en live » exige de vraies données, sinon on retombe sur l'illustration actuelle, sans nom ni chiffre inventé | 4 : la page d'accueil est une surface neuve posée par-dessus, Three.js y est autorisé ; poids dans le HTML unique à mesurer | 4 : ne touche ni `schema.sql` ni le moteur de la Carte ; le seul risque est le poids et la fluidité | **18** | M (2 à 3 sessions) | **Faire** | Bonne plus-value pour un coût moyen. Première étape = un prototype isolé avec critère go/no-go écrit (plan ci-dessous). |
| Carte des migrations de viewers actifs (onglet Flux, animée) | 4 : répond à « où vont les viewers » par jour, un axe que le Sankey de période ne montre pas ; sert raids et agences | 4 : honnête si libellée « viewers actifs qui écrivent, jour par jour » ; ne change aucune décision de données | 3 : `daily_switches_rollup` existe et n'est jamais purgé, mais il faut une fonction SQL par jour et 14 journées (vers le 8/12) pour que la lecture temporelle vaille quelque chose | 4 : fonction SQL additive et rejouable, composant neuf ; ne touche ni la Carte ni `legacy.js` si on ne réutilise pas son moteur | **19** | M (2 à 3 sessions) | **Planifier à une date (8/12)** | Précision : la rétention des passages bruts est d'un jour, donc l'animation avance par journée, pas en temps réel. Un prototype isolé peut démarrer avant, sur les données actuelles, pour juger la lisibilité. |
| Réseau de tuyaux des déplacements A→B→C, nœuds en planètes (variante du chantier C) | 5 : les trajets à plusieurs sauts montrent où les viewers vont après un passage, donc où un raid ou une collab a le plus de chances de marcher | 2 : `DESIGN.md` réserve l'atmosphère à la Carte (l. 321, état du 25/11 avant la décision levée, voir SUIVI §17 ; dépassé : ciel partout depuis le 02/12) ; les tuyaux lumineux risquent d'être du spectacle qui cache la donnée (`PRODUCT.md` principe 2). À réconcilier avec la règle du ciel étoilé posée par #43 et #44 | 2 : `daily_switches_rollup` donne des paires par jour, pas le parcours d'un viewer. Un trajet A→B→C exige un calcul quotidien sur les passages bruts, qui ne sont gardés qu'un jour : nouvelle étape de la tâche de nuit, à valider contre les délais de purge | 3 : une tâche de nuit de plus touche le pipeline des rollups, déjà source d'incidents (57014, 21000) | **17** | L (plusieurs sessions, une décision de design et une tâche de nuit) | **Prototype d'abord** | Le prototype n'a pas besoin de la nouvelle tâche : il part des paires par jour déjà agrégées (2 à 3 journées aujourd'hui). Critère de réussite : sans survol, on lit les 5 trajets les plus forts et leur sens ; sinon, on garde la carte à plat du chantier C. |
| Application en ligne 24 h/24, comptes clients après contrat (reprend la Client View et l'étape 3 du §12) | 5 : supprime la dépendance au PC et l'installation pour un non-technicien (§12 bis, point 3), ce qui ouvre agences et petits streamers | 2 : remet en cause la Client View abandonnée le 24/11 et renvoie le multi-utilisateur à une demande réelle (§12, étape 3) ; le VPS a été mis de côté (§5) | 2 : hébergement permanent, authentification, isolation des données par client, sauvegardes, et une base Supabase gratuite de 500 Mo qui ne tient pas plusieurs clients (§12) | 1 : le client secret Twitch ne doit jamais sortir du serveur ; `board_ok()` ne suffit pas comme droit par utilisateur ; données personnelles à cadrer (RGPD, `CONFORMITE.md`) et conditions Twitch à relire | **15** | L (plusieurs mois de travail, avec juriste) | **Planifier à une date** : après le premier contrat signé, pas avant janvier | Voir « Chantier D » ci-dessous. Ne pas remettre le secret au client : il reste chez l'opérateur, seul l'accès au tableau de bord est donné. |
| Planète partout (petits formats et avatars de `legacy.js`) | 2 : cohérence visuelle voulue, ne change aucune décision | 5 : prolonge `DESIGN.md` (Cosmic Design) | 5 : `ChannelAvatar` fait déjà la planète dès 20 px et couvre 17 composants | 4 : touche `legacy.js` (3 appels de `av()`) et `legacy.css`, sans toucher au moteur de la Carte | **18** | S (1 session) | **Faire** | Il reste très peu à faire (voir « Ce qui est déjà livré »). |
| Intro d'accueil, suite (prototype) | 3 : première impression pour la prospection, aucune analyse | 4 : lisible avant spectaculaire à vérifier sur chaque inspiration | 4 : le calque Three.js existe | 4 : isolée dans `components/intro/` | **18** | M | **Planifier** : quand les inspirations sont là | [ton choix] Elle reste prototype mais joue déjà une fois chez tout nouveau visiteur : à décider avant de montrer l'outil à une agence (fin décembre). |
| Redéfinir les planètes (forme, texture, pose de la photo) | 3 : reconnaître une chaîne d'un coup d'œil, utile devant une agence, aucune analyse nouvelle | 4 : revient sur la décision du 26/11 qui retirait la photo [ton choix] ; `DESIGN.md` (« Avatar-planète ») est à réécrire | 5 : photos déjà récupérées, source unique `lib/planet.ts` | 3 : touche `planetSvg` dans `legacy.js` et la fluidité de la Carte (une centaine de planètes avec images) | **18** | M (2 sessions) | **Prototype d'abord** | Le design n'est pas encore défini : comparer des pistes côte à côte avant de toucher à l'existant. |
| Gérer les chaînes suivies (liste entière, filtre, retrait avec confirmation, ajout en bloc) | 3 : sans retrait, la limite de 100 chaînes bloque ; aucune analyse nouvelle | 5 : rétablit ce que `app/LISEZMOI.md` décrit déjà | 5 : les actions existent dans `legacy.js` | 4 : le retrait modifie la liste du collecteur, donc confirmation obligatoire | **20** | S (1 session) | **Faire** | Régression du portage React, à traiter en premier. |
| Suggestions « à suivre » d'après les raids reçus | 4 : montre qui amène déjà des viewers vers le réseau suivi sans être mesuré ; aide à choisir les chaînes pour une agence | 4 : à libeller « a raidé une de tes chaînes », rien de plus | 4 : `raid_events` est déjà rempli, lisible et jamais purgé ; volume réel à compter avant | 4 : lecture seule, pas de `schema.sql` ; ne voit que les raids reçus par les chaînes suivies | **20** | M (1 à 2 sessions) | **Faire** | La piste la plus intéressante. D'abord compter les chaînes candidates dans la base. |
| Résultats de recherche plus parlants (viewers en direct, langue, en direct d'abord, clavier) | 2 : confort | 5 | 4 : un appel `streams` de plus, seulement avec l'API | 4 : quota Twitch négligeable | **17** | S (même session que la gestion) | **Faire**, en second | Utile seulement si l'API est configurée dans le navigateur. |
| Audit des calculs et hiérarchie des données (27/11) | 5 : tout chiffre montré à une agence en dépend | 5 : « honnête sur ses limites » | 4 : code et schéma disponibles | 5 : lecture seule | **24** | M (1 session) | **Faire**, en premier | Un document de référence, pas un agent. |
| Raids sortis des migrations (viewers actifs seulement) | 4 : corrige un chiffre faux | 5 : même unité partout | 4 : séparation déjà stockée | 3 : touche les rollups | **20** | S | **Faire** | Part raid surestimée du 23 au 25/11 (`SUIVI.md` §0). |
| Période « Aujourd'hui » par défaut | 4 : on voit le présent | 3 : fidélité (200 actifs) et rythme ne vivent pas sur un jour | 5 : réglage existant | 3 : écrans presque vides après minuit | **19** | S | **Faire** | Les blocs d'historique gardent leur échelle ; pas sur la Carte [ton choix, règle des deux temps]. |
| Rangement : onglet Clip, retrait de « Trouver des streamers », hors ligne à 5, types et ambiance dans Par chaîne, jeux en badges, limite mise en avant, podium d'emotes | 3 : pages plus lisibles | 4 : aucune décision remise en cause | 5 : données présentes | 5 : affichage seul | **20** | M (1 à 2 sessions) | **Faire** | Rapport effet/coût le plus haut. |
| Légende de la Carte déplacée dans l'aide | 3 : Carte dégagée | 4 : seulement si la légende reste accessible | 5 : l'aide existe | 4 : lecture moins immédiate | **19** | S | **Faire** (déplacer, pas supprimer). Remplacé le 02/12 par C1 (légende sur la carte, repliée) | Sans elle, taille, étoile et liens ne se lisent plus. |
| Pic de viewers mis en avant, détails repliés | 3 : chiffre plus parlant | 5 : à libeller « pic » | 5 : donnée relevée | 5 : affichage seul | **21** | S | **Faire** (bloc à confirmer) | Capture ou nom du bloc attendu. |
| Onglet « Audiences » unique (Chevauchement + Flux, diagramme retiré) | 4 : une question, une page | 4 : direction et chevauchement restent distincts | 4 : données présentes | 3 : refonte de deux pages | **19** | M (2 sessions) | **Faire** | Contre-proposition à la fusion dans la Vue d'ensemble. |
| Tout fusionner dans la Vue d'ensemble | 3 : un seul écran | 2 : contredit la demande de simplifier | 4 : données présentes | 3 : page très lourde | **15** | L | **Écarter** (sauf avis contraire) | Page interminable. On perd un seul écran pour tout. |
| Activité jour par jour en haut, viewers distincts des actifs | 4 : tendance lisible | 5 : deux unités nommées | 4 : rollups quotidiens, peu de journées | 4 : lecture seule | **21** | M | **Faire** | Sert aussi la trajectoire. |
| Raids : bandeau défilant dans la Vue d'ensemble | 3 : signal du moment | 3 : pause obligatoire, arrêt si mouvements réduits | 5 : `raid_events` déjà lu | 4 : mouvement permanent | **18** | S | **Faire**. Remplacé le 02/12 par O1 (liste fixe dans le haut de page) | Raids reçus par les chaînes suivies. |
| Raids de toute la plateforme | 3 : analyse neuve | 2 : on ne voit que les raids reçus par les chaînes suivies | 1 : non collecté | 3 : quotas Twitch | **12** | L | **Écarter** sous ce nom | On analyse les raids reçus par le réseau suivi. |
| Résumé du live du jour (début, fin, moyen, pic, minimum) | 5 : lecture d'un live | 5 : mesures directes | 3 : relevés gardés peu de jours, un toutes les 2 min | 3 : `schema.sql` pour garder l'historique | **21** | M (2 sessions) | **Faire** | Minimum mesuré après les 10 premières minutes. |
| Classement des communautés impliquées | 3 : déjà en partie là | 3 : « Communautés investies » existe ; Par chaîne ne montre qu'une chaîne | 5 : calculé | 5 : affichage seul | **19** | S | **Faire** en fusionnant avec l'existant | Rang de la chaîne dans Par chaîne. |
| Fiche « carte à collectionner » (clic sur planète, bilan Flux) | 4 : résumé partageable | 4 : si les chiffres restent lisibles | 4 : données présentes | 4 : composant isolé | **20** | M | **Prototype d'abord** | Un seul composant pour les deux demandes. |
| Planètes 3D Blender (chaînes, jeux, endormie) | 3 : identité forte | 4 : style low-poly du chantier E | 3 : crédits Higgsfield | 2 : poids du HTML unique, fluidité à 100 planètes | **15** | L | **Prototype d'abord** | Images pré-rendues dans Blender, moteur de la Carte inchangé. |
| Animation de remplissage à la place des tableaux du Chat | 3 : plus lisible | 3 : valeurs exactes à garder au clic | 5 : données présentes | 4 : affichage seul | **18** | M | **Prototype d'abord** | Forme à définir. |
| Mascotte qui suit les parcours | 2 : plaisir, aucune analyse | 3 : mouvement qui peut cacher la donnée | 3 : parcours bruts d'un seul jour | 3 : poids et fluidité | **13** | L | **Prototype d'abord**, en dernier | Un seul parcours réel à la fois. |
| Machine à énergie pour les messages par minute | 1 : même chiffre, moins lisible | 2 : la courbe doit rester | 5 : donnée présente | 4 : affichage seul | **13** | M | **Écarter** pour l'instant | On perd un effet, pas une information. |
| Carte des jeux | 3 : vue neuve | 3 : viewers des chaînes suivies seulement, pas de la catégorie Twitch | 3 : liens entre jeux existants | 2 : moteur de `legacy.js` | **14** | L | **Planifier** après les planètes | Pas de logos ni de personnages de jeux (droits). |
| Flux par chaîne et source des données réservés (abonnement) | 4 : modèle payant | 2 : pas de comptes | 1 : droits à construire | 1 : un masquage dans un HTML ne protège rien | **12** | L | **Planifier** avec le chantier D | Après un premier contrat. |
| Site vitrine public : données analysées en lecture seule (agrégats seulement), collecteur sur VPS | 4 : sert la prospection de fin décembre, sans demander de confiance | 3 : « vitrine avant l'app » ; un historique public touche pourtant les deux points juridiques ci-dessous | 3 : vue ou fonction d'agrégats avec clé publique restreinte ; le code du tableau (`codeTableau`) ne peut pas servir sur un site public | 2 : clause de stockage Twitch et données pseudonymisées restant personnelles (CNIL) : aucune publication avant avis juridique | **16** | M (2 sessions, plus avis juridique) | **Prototype d'abord** (données fictives) ; mise en ligne bloquée jusqu'à levée de D0 | Vérifié le 28/11. La clause de stockage des données d'utilisateurs Twitch vise 24 h, sauf accord avec Twitch ; Twitch a répondu sur le forum que la rédaction est plus large et qu'un accord reste possible. Le texte actuel du contrat n'a pas été relu, et l'avis d'un autre développeur (non officiel) dit que la revente demande un accord séparé. Le contrat de sécurité de Twitch range les données dérivées, même anonymisées, parmi les données Twitch (applicable aux prestataires sous MSA, à confirmer). Pas de second canal : le VPS écrit dans Supabase, le site lit Supabase. |
| Chevauchement sur la durée (écran Rosters et rapport mensuel), depuis `daily_overlap_matrix` (29/11) | 5 : la donnée que l'agence regarde en premier manque dès qu'on dépasse le détail gardé | 5 : à libeller « part en commun par jour, médiane sur N jours » | 4 : table remplie chaque nuit depuis le 23/11, jamais purgée, non lue par le tableau | 4 : lecture seule, aucun changement de base | **23** | M | **Faire**, en premier | Les estimations HyperLogLog ne donnent pas de paires fiables. |
| Échanges de raids : qui me soutient, à qui je rends (29/11) | 4 : décision de raid concrète, pour streamer et agence | 5 : fait daté, « parmi les chaînes suivies » | 5 : `raid_events`, jamais purgé | 5 : affichage seul (doublons déjà écartés) | **23** | S | **Faire** | Un raid vers une chaîne non suivie est invisible : à écrire. |
| Fiabilité avant un premier client : `schema.sql` sur base neuve, doublons de raids (29/11) | 4 : sans cela, pas de premier client servi | 5 : seconde moitié de la règle proposée | 5 : constats déjà reproduits | 4 : touche `schema.sql` | **22** | S | **Faire** | Rien en base sans « applique ». |
| « À retenir » : 3 à 5 phrases en tête du rapport (29/11) | 4 : insights directs, sans jargon | 4 : phrases de constat, jamais de conseil garanti | 5 : chiffres déjà calculés | 5 : affichage seul | **22** | S à M | **Faire**, après les deux premières | Garder alignés `roster-report.ts` et `rapport-mensuel.mjs`. |
| Argumentaires agence et streamer, version honnête, dans `VALIDATION-AGENCES.md` (29/11) | 3 : sert les rendez-vous de janvier | 5 : retire les promesses non mesurées | 5 : texte | 5 : aucun code | **21** | S | **Faire** | « Viewers actifs », pas « public » ; ni « à coup sûr » ni « je garantis ». |
| Bilan d'un raid reçu : viewers et messages avant/après, viewers actifs revenus ensuite (29/11) | 5 : seule preuve mesurable qu'un raid a pris | 4 : constat passé, jamais « rentable » | 3 : relevés et présences gardés 2 à 3 jours, présences datées au jour : à vérifier | 3 : calcul de nuit et `schema.sql` | **20** | M | **Prototype d'abord** | Critère : sur les raids encore dans le détail, au moins la moitié ont un avant/après complet. Chaque jour non calculé est perdu. |
| Créneaux : quand les chaînes voisines sont en live (29/11) | 4 : répond en partie à « quand streamer » | 4 : ne dit pas quel créneau maximise l'audience | 3 : table `lives` depuis le 24/11, 2 semaines au moins | 4 : lecture seule | **19** | M | **Planifier (8/12)** | Chaînes suivies seulement. |
| Deux modes d'affichage « Agence » et « Streamer » (29/11) | 2 : même données, ordre différent | 2 : le produit reste mono-utilisateur | 4 | 3 : double interface à tenir | **13** | L | **Écarter** | « Son univers » et le rapport couvrent déjà les deux lectures. |
| Indice de santé du chat, « brand safety » garantie (29/11) | 2 : demandé par les sponsors | 1 : contredit `SUIVI.md` §11 | 2 : ni texte ni toxicité collectés | 2 : une garantie fausse expose | **9** | M | **Écarter** | On montre les sanctions pour 1 000 messages (déjà là), sans les appeler toxicité. |
| Mascotte, identité de l'application (29/11) [ton choix] | 3 : reconnaissable en prospection et sur la vitrine, aucune analyse | 4 : une identité n'est pas une fonctionnalité ; elle ne doit pas cacher la donnée | 3 : personnage à dessiner, aucune donnée requise | 3 : le nom contient « Twitch » (à régler avant) ; ne pas ressembler au logo de Twitch | **16** | L (décision de design) | **Prototype d'abord**, mis de côté | Nom passé à « Overlap » le 29/11 ; vérifier qu'il est libre avant de dessiner. Remplace à terme « Mascotte qui suit les parcours ». |

### Vue d'ensemble sur les rollups : points ouverts (04/12)

Contexte : 2.0.29 (Activité) et 2.0.30 (Participation) lisent les rollups ; restent au brut les recoupements, trajets, modération et courbes. Notes sur 5, plus-value = Valeur × 2 + Cohérence + Faisabilité + Risque (5 = faible), sur 25. Les notes de faisabilité et de risque sont une lecture du dépôt, pas une mesure ; les hypothèses sont dites.

| Idée | Valeur | Cohérence | Faisabilité | Risque | Plus-value /25 | Coût | Verdict |
|---|---|---|---|---|---|---|---|
| **En-tête de période alignée** sur ce que les blocs couvrent vraiment (7 j, 30 j, Tout), ou plage par bloc | 3 : un en-tête qui dit « 2 jours » au-dessus de chiffres sur 7 jours trompe la lecture | 5 : c'est la règle d'honnêteté de `PRODUCT.md` | 4 : `periodInfo` (`legacy.js` ligne 2504) tire sa plage des présences gardées ; il faut y mêler la plage des rollups | 4 : une fonction de `legacy.js`, pas de SQL | 19 | S | **Faire** (lot A) |
| **Pastille « chat limité »** sur les fenêtres rollup : version minimale = dire qu'elle n'est pas prise en compte | 2 : évite une lecture trop confiante | 5 : mieux vaut une phrase qu'une disparition silencieuse | 5 : texte seul | 5 : aucun calcul | 19 | S | **Faire** avec le lot A. Version complète (stocker les modes par jour) : **écarter** pour l'instant (je n'ai pas vérifié que la donnée existe par jour ; aucune demande) |
| **Recoupements : personnes distinctes sur la période**, par HyperLogLog et inclusion-exclusion | 4 : c'est la question d'une agence (« combien de personnes distinctes entre A et B ? ») | 2 : **contredit §4** (« sans exclusifs ni paires en estimation ») ; ne contredit pas `CONFORMITE.md` si seuls des sketchs sont gardés, à vérifier par `overlap-domain-expert` | 3 : `daily_hll` existe ; l'union se calcule, l'intersection s'en déduit | 2 : l'erreur d'une union s'additionne et peut dépasser une petite intersection (chiffre faux affiché sans le savoir) | 15 | L | **ÉCARTÉE le 04/12 par l'utilisateur** : §4 n'est pas rouvert, pas d'estimation, prototype non lancé. Critère go/no-go gardé plus bas pour mémoire |
| **Recoupements : alternative sans estimation** : garder le quotidien exact (`daily_overlap_matrix`) et le nommer « personnes-jours » sur la période | 3 | 5 | 5 : les rollups existent | 5 | 18 | S | **CHOISIE le 04/12 par l'utilisateur : Faire (lot C)** ; le libellé ne dit pas « distinctes » |
| **Trajets : personnes distinctes sur la période** | 3 | 2 : un trajet est ordonné et daté ; aucun sketch n'existe pour lui ; garder des identités viole la purge | 1 : il faudrait une structure nouvelle, démarrant à sa création | 2 | 11 | L | **Écarter** en « distinctes ». Garder les passages par jour (`flows_by_day`, déjà là) et les additionner en les appelant « passages » |
| **Modération** (sanctions) en rollup quotidien par chaîne | 3 : « sanctions pour 1 000 messages » sert une agence | 4 : même motif que Participation (validée) | 3 : même patron que `build_daily_participation` ; source `events` gardée 3 jours, donc historique seulement dès la création | 3 : `schema.sql` à nouveau | 16 | M | **DÉCIDÉ le 04/12 (rollup quotidien) ; planifié en lot B, pas exécuté** : à écrire après la correction du SQL de 2.0.30, pour un seul rejeu ; une semaine utile vers mi-décembre |
| **Courbes par minute** sur 30 jours et Tout | 2 : sur 30 jours, une courbe par heure dit la même chose | 4 | 2 : minutes gardées 7 jours seulement ; un rollup à la minute coûte cher | 2 : stockage (palier 500 Mo, alerte à 400) | 12 | L | **Écarter** par minute (les 7 jours restent au brut). Si le besoin revient : rollup par heure (ordre de grandeur calculé, non mesuré : 100 chaînes × 24 h ≈ 2 400 lignes par jour) |

**Critère go/no-go du prototype « recoupements par HyperLogLog »** (à écrire avant de le lancer) : comparer, sur les jours où la matrice exacte et le sketch existent tous deux (`daily_overlap_matrix` et `daily_hll` du même jour), l'estimation et l'exact pour toutes les paires. GO si, pour les paires d'au moins 200 personnes communes, l'erreur relative médiane est ≤ 10 % et le 90e centile ≤ 25 % ; sous ce seuil, on n'affiche pas de nombre mais « trop peu pour estimer ». NO-GO sinon : retour à l'alternative « personnes-jours ». Les seuils sont ma proposition, à ajuster. Lecture seule en base = accord N2.

### Ce qui est déjà livré du texte collé (PR #43 et #44)

1. Fond spatial, étoiles discrètes : fait, ciel étoilé sur toutes les pages sauf la Carte (`SKY_TABS`) (cible au 02/12 : partout, bande sombre sur les pages claires).
2. Cartes « console spatiale » : fait.
3. Avatars en planètes : fait pour les 17 composants React via `app/src/components/channel-avatar.tsx` (atmosphère et relief dès 20 px).
4. Recoupements cosmiques : fait (constellation des recoupements).
5. Densité conservée : oui.

**Ce qui n'était pas planète le 25/11** (livré depuis, PR #51 et #55) :
- `av()` dans `app/src/legacy/legacy.js:57`, appelée ligne 444 (légende des graphiques), ligne 1459 (info-bulle de la Carte, taille `md`) et ligne 1462 (lignes de l'info-bulle). Rendu en CSS plat (`legacy.css:126-136`).
- Les pastilles de moins de 20 px de `ChannelAvatar` (légende de `line-chart.tsx`, menu de la Carte) : sans relief ni halo par choix de lisibilité. Ce choix peut rester, avec un relief léger sans halo.

## Plan en cours

### Corrections de l'audit complet (08/12 ; décisions D1 à D8 au `SUIVI.md` §4)

Audit du 08/12 : 28 constats (0 critique, 5 hautes, 17 moyennes, 6 basses). Synthèse et rapports hors dépôt : `C:/Users/User/Documents/overlap-archives/audit-2026-12-08/AUDIT-COMPLET.md` (détail de chaque lot, vérification, critère de fin et d'abandon). Un lot à la fois, chacun sur « lance ».

| Ordre | Lot | Contenu | Modèle, effort | Autorisation |
|---|---|---|---|---|
| 1 | L1 (**fait le 09/12, 2.0.54**) | Régression d'Audiences de la 2.0.52 (lit les données de la Vue d'ensemble, périmées après un changement de période ou de langue) ; note « tout le réseau, sans filtre de langue » sur les en-têtes 7 j, 30 j, Tout (2.0.54) | Sonnet high | N3 code |
| 2 | D8 (**fait le 09/12**) | Séance de lecture seule sur la production : droits, politiques, fonctions, cron, tailles des tables (préalable de D1 et L7) | orchestrateur, skill `overlap-supabase-auditor` | N2 (accordé le 08/12) |
| 3 | L2 (**fait le 09/12**) | Test de fumée Playwright de la Carte et d'Audiences en démo ; doit échouer sur le défaut de la #185 | Sonnet medium | N3 |
| 4 | L3 (**codé le 09/12, 1.6.16**) | Collecteur 1.6.16 (deux copies) : lot refusé mis de côté, `en-attente.json` plafonné, seconde instance qui s'arrête (texte de l'alerte fait avec L7) | Sonnet high | N3 ; redémarrage par l'utilisateur |
| 5 | L7 (**code fait le 09/12, 1.6.15 et 2.0.56 ; script des index à lancer par l'utilisateur**) | Rétention et stockage selon D1 (défauts 7, 1, 3, 3 partout ; stockage choisi après D8) | Sonnet high | N3, base sur « oui » |
| 6 | CC1 (**fait le 09/12**) | Control Center : registre resynchronisé, règle de mise à jour, contrôle de cohérence dans `scripts/audit-projet.mjs` | Sonnet medium | N3 |
| 7 | L9 | CI GitHub Actions et protection de `main` (D6) | Sonnet medium | N3 |
| 8+ | L4, L8, L5, L6, L10, L11, L12 | Documentation (`SUIVI.md` sous 50 Ko) ; confidentialité D2 à D4 ; synchro et code mort ; accessibilité ; script de ménage git (D7) ; calculs et libellés (médiane, personnes-jours) ; complétude des journées (avec S2) | voir la synthèse | voir la synthèse |

**Ordre revu après D8 (09/12)** : la base est à 335 Mo et peut atteindre 400 Mo dès le 14 au 17/12 : **L7 passe devant L2**. Toute écriture en base reste sur « oui ».

**Coût estimé** : 12 à 14 sessions d'agent, presque tout en Sonnet, Opus en recours seulement. **On ne fait pas** : sel quotidien (§4), proxy du code, `@ts-check` de `legacy.js`, minification, correctifs Docker (rien n'est déployé).

### Design d'abord, étude statistique ensuite (05/12 ; ordre validé, D0 à D6 livrés)

**Prochaine action (06/12)** : contrôle de nuit et graphique des journaux, puis ton verdict sur D6 à l'écran, puis D7 (logo) sur « lance D7 ». Le 8/12 : alertes de rythme et carte des migrations.

Chapeau des deux sections qui suivent. Ordre : **1. design** (campagne ci-dessous), **2. audit complet** (décidé le 05/12), calculs et pipeline en premier, **3. étude statistique** S1 à S5. Ordre validé par l'utilisateur le 05/12 (« lance D2, audit complet après le design et publie »).

**1. Design, jusqu'au 20/12.** D2 (fait et validé le 05/12, 2.0.44, PR #176) → D3 (fusionné le 05/12, 2.0.45, PR #178) → D5 (05/12, 2.0.46, PR #180) → D4 (05/12, 2.0.47 et 2.0.48, PR #181 et #182) → D6 (05/12, 2.0.49) → échéance du 8/12 (rythme ; carte des migrations) → D7 → D8 → D9. D9 puis D8 sont coupés en premier. Chaque lot finit par un verdict : validé, validé sous conditions, refusé. Les composants de D2 serviront aux futurs écrans statistiques.

**2. Audit complet** (ligne A du tableau de la campagne). **Échéance du 23/12** (trajectoire à 30 jours) maintenue : premier calcul statistique, jamais une prédiction.

**3. Étude statistique.** Un seul document « étude statistique », à la racine, créé à S1. Aucun nouvel agent ni skill.

| Lot | Contenu | Modèle, effort | Vérification | Critère de fin | Abandon |
|---|---|---|---|---|---|
| S1 · inventaire | Matrice métrique, données requises, disponibles, limites, pour les chiffres actuels et les six thèmes (participation, fidélité, structure, croissance, interactions, résilience). Limite à écrire : seuls ceux qui écrivent sont vus | Sonnet 5.5 high, synthèse Opus 5.5 high | Chaque ligne a sa preuve ; base en direct seulement sur accord (lecture seule) | Chaque thème classé possible, partiel ou impossible, avec les données manquantes | Sans objet |
| S2 · indice de confiance | Règle par chiffre et période : couverture d'écoute, complétude, volume, fraîcheur (`ecoute`, `collector_status`, `daily_processing_status`) | Sonnet 5.5, high | Essai sur les trous connus (02/12, 15:09 à 17:53 ; 23 et 24/11 probablement gonflés), si les traces existent encore | Les cas connus sont signalés | Ils ne le sont pas : on affiche seulement la couverture |
| S3 · définitions | Pour les seuls thèmes faisables : formule, unité, fenêtre, population, exclusions, cas limites | Sonnet 5.5, high | Recalcul sur données d'essai ; `CALCULS.md` mis à jour quand un chiffre entre dans l'application | Chaque métrique reproductible | Données absentes : métrique retirée |
| S4 · robustesse | Sensibilité à la période, à la taille des chaînes et au volume ; revue contradictoire par un second agent | Sonnet 5.5 high, revue Opus 5.5 high | Seuils écrits avant les essais et validés par toi | Verdict par métrique | Classement instable : pas de classement affiché |
| S5 · restitution | Ce qui entre dans l'application, prototype d'abord ; un indice composite seulement si S4 tient et si tu le valides, pondérations choisies par toi | Opus 5.5 high (maquette), Sonnet 5.5 high | `/verifier` ; période, confiance et limites affichées | Maquette choisie par toi | Lecture trompeuse : rien n'est ajouté |

**Coût estimé** (fragile) : design restant 11 à 17 sessions (estimation de la campagne moins D0 et D1, coût réel non relu), audit 3 à 5, étude 5 à 8 dont 2 ou 3 avec Opus. **Calendrier** : l'étude déborde sur janvier, à côté de la prospection ; S1 sert l'argumentaire, le reste peut attendre.

**Risque assumé** : les données brutes sont purgées (présences au bout de 1 jour). Un agrégat que S1 jugerait nécessaire ne commencera son historique qu'à sa création.

**Hors plan** : système OSOS, CPI affiché, cohortes et détection automatique (à redater après S1). **Hors file** : les garde-fous (S, une session), sur « lance garde-fous ».

### Campagne design puis audit complet (05/12 ; D0 à D6 livrés)

**Validé par l'utilisateur le 05/12** : butoir au 20/12, D9 puis D8 repoussés si besoin ; mascotte et carte à collectionner hors campagne. Références du logo et de l'intro : reçues, cadre tranché (« Références reçues le 05/12 »).

Liste fermée : ce qui n'est pas ici attend la fin de l'audit. Un lot = une PR réversible, un à la fois, validation à l'écran entre deux.

**Avant de commencer** : lot B (05/12) ; défaut du Net Reach avec une chaîne plus suivie (S, Sonnet 5.5 high) ; taille de la base (347 Mo le 04/12, lecture seule sur accord) ; échéance du 8/12 (rythme ; carte des migrations à garder ou retirer, avant de redessiner Audiences).

| Lot | Contenu et fichiers | Modèle, effort | Vérification | Critère de fin | Abandon |
|---|---|---|---|---|---|
| D0 · état des lieux | Captures de toutes les pages en démo (1440, 390, 320), matrice page × écart à la charte, liste des défauts encore vrais ; aucun code | Sonnet 5.5, medium | Captures lues | Liste fermée validée par toi | Sans objet |
| D1 · défauts | Défauts confirmés par D0 ; `app/src/components`, `legacy.css` | Sonnet 5.5, medium (high si `legacy`) | `/verifier`, `scrollWidth` à 320 et 390 | Aucun défaut de la liste | Un chiffre ou une note disparaît |
| D2 · composants communs | `app/src/components/ui`, `index.css` ; maquette puis application | Opus 5.5 high (maquette), Sonnet 5.5 medium | Contraste 4,5:1, captures avant et après | Variante choisie appliquée | Page moins lisible : retour arrière |
| D3 · Par chaîne | `components/channel/` | Sonnet 5.5, medium | `/verifier` | Charte appliquée, mêmes chiffres | Idem D2 |
| D4 · Audiences et Rosters (après le 8/12) | `components/audiences/`, `rosters/`, `roster-report.ts`, `scripts/rapport-mensuel.mjs` | Sonnet 5.5, high | `/verifier`, PDF relu, base factice | Écran, PDF et rapport alignés | Graphique illisible au PDF : tableaux seuls |
| D5 · Vue d'ensemble, bas de page | `components/overview/` | Sonnet 5.5, medium | `/verifier` | Charte appliquée | Idem D2 |
| D6 · pages secondaires et planète endormie | `components/game/`, `chat/`, `clip/`, `settings/`, `lib/planet.ts` | Sonnet 5.5, medium | `/verifier`, mouvements réduits | Charte appliquée | Animation gênante : image fixe |
| D7 · logo (tes références d'abord) | Prototype isolé `app/src/dev/` | Opus 5.5, high | Lisible à 22 px, `file://`, sans police ajoutée non libre | Une piste choisie | Aucune ne te convient : nom en texte |
| D8 · accueil et intro Bubble 3D (tes inspirations d'abord) | Prototype isolé puis `components/landing/`, `intro/` | Opus 5.5 high puis Sonnet 5.5 high | 60 i/s sur ton PC, poids écrit, `file://`, `prefers-reduced-motion` | Intro choisie et branchée | Critère non tenu : intro actuelle gardée |
| D9 · planète Y2K (coupé en premier) | Prototype isolé, Blender local | Opus 5.5, high | 55 i/s à 100 planètes, lisible à 22 px, `file://` | Choix Y2K ou R5 | R5 reste |
| A · audit complet | Code, calculs, pipeline, sécurité Supabase (statique ; base en direct sur accord), accessibilité, performance, documentation ; lecture seule | Sonnet 5.5 high par domaine, synthèse Opus 5.5 high | Chaque constat avec preuve ; non vérifié dit | Rapport classé par gravité et plan | Sans objet |

Exécutant : un sous-agent par lot. **Coût estimé** : 13 à 19 sessions pour D0 à D9, dont 3 à 5 avec Opus, plus 3 à 5 pour l'audit. Estimation fragile pour D7 à D9 (chantier B3D : six sessions au lieu de trois). **Butoir proposé** : ce qui n'est pas fini au 20/12 passe après la prospection, D9 puis D8 en premier. **Ce qu'on ne fait pas** : thème clair, moteur de la Carte, carte des jeux, bibliothèque d'assets à part, anneaux et lunes, nouveaux calculs.

### Chantier « Vue d'ensemble sur les rollups » (ouvert le 04/12 ; 2.0.29 et 2.0.30 faits en local, la suite attend « lance »)

**Mis en pause le 04/12** après fusion de la PR #153 (tableau de bord 2.0.31), l'utilisateur reprenant la refonte du design ; restent le contrôle de nuit du 05/12 et les lots M, A, B, C. Ordre proposé à l'origine :

| Lot | Contenu | Fichiers | Modèle, effort | Contrôle | Critère de fin |
|---|---|---|---|---|---|
| **0 · boucler 2.0.30** | Relire le diff de `schema.sql` ; pousser et ouvrir la PR (accord) ; **rejouer `schema.sql` (N3, « oui » explicite)** ; remplir par `build_daily_participation` ; comparer 7 jours au brut | `schema.sql` (lecture), base (N3) | Sonnet 5.5 high pour la relecture (code risqué, §7) ; le rejeu et le remplissage par l'utilisateur ou sur son « oui » ; `overlap-supabase-auditor` en lecture statique si tu veux | relecture ligne à ligne ; rejeu sans erreur ; deux chaînes comparées brut contre rollup sur un même jour | Chiffres de Participation 7 jours égaux au brut sur les jours communs (écart expliqué sinon) |
| **A · cohérence de l'affichage** | En-tête de période alignée ; phrase sur « chat limité » ; **2.0.32** (2.0.31 pris par la correction du 04/12) | `legacy.js` (`periodInfo`), `overview.tsx`, démo, `CHANGELOG.md`, `package.json` | Sonnet 5.5 high (touche `legacy.js`) | build ; démo 7 j et 30 j : en-tête et plages des blocs concordent ; `scrollWidth` ; aucun calcul changé | L'en-tête ne contredit plus aucun bloc, sans changer un chiffre |
| **B · modération en rollup** | `build_daily_moderation` sur le patron de participation, colonnes de `daily_streamer_rollup`, lecture et affichage sur 7 j, 30 j, Tout ; **2.0.33** | `schema.sql`, `legacy.js`, `bridge.ts`, `overview.tsx` | Sonnet 5.5 high | idem lot 0 ; un seul rejeu | Sanctions pour 1 000 messages égales au brut sur les jours communs |
| **C · recoupements en « personnes-jours »** (décidé le 04/12) | Lire `daily_overlap_matrix` sur la période et libeller « personnes-jours », sans « distinctes » ; **2.0.34** (ou numéro suivant libre) | à localiser ; le chevauchement sur la durée existe déjà dans `lib/overlap-days.ts` (cité par `bridge.ts`), à réutiliser | Sonnet 5.5 medium (affichage, pas de calcul nouveau) | build ; démo 7 j et 30 j ; libellé relu ; note de méthode qui explique « personne-jour » | Aucune mention « distinctes » sur ces chiffres ; somme des jours égale au détail quotidien |
| ~~R · prototype HyperLogLog~~ | **Non lancé (décision du 04/12)** | | | | |

**Coût estimé** : 4 sessions Sonnet 5.5 (0, A, B en high ; C en medium), aucune part d'Opus. **Lot 0, ajout du 04/12** : la relecture a trouvé un défaut dans `build_daily_participation` (écrase par des zéros une participation correcte sur un rattrapage de jours anciens ; détail et correction dans `SUIVI.md` §0) : le lot 0 devient « corriger puis rejouer ». **Lot 0 : correction faite (`7c2407f`) et rejeu partiel fait le 04/12 par l'utilisateur** (colonnes, `build_daily_participation`, `run_daily_overlap_rollup`, `channel_participation`, droits ; rapporté, non revérifié par moi) ; **remplissage fait le 04/12 (01/12 : 87 lignes, 02/12 : 84 lignes, 03/12 : aucune ligne de rollup encore ; `channel_participation(6)` : 94 chaînes)** ; reste la comparaison au brut sur deux chaînes, puis le lot est clos. **Écart base / `schema.sql`** : relu le 04/12, il est plus large que prévu (couche anti-force-brute de la base absente du fichier : table `board_code_attempts`, `record_board_code_attempt`, et `check_board_code`, `board_ok`, `add_channels`, `remove_channels` définies autrement ; `add_streamers_batch` historique ; `recover_daily_processing` présente dans le fichier ; détail et risque pour un rejeu complet dans `SUIVI.md` §0). **Lot d'alignement de la sécurité du code du tableau : M (et non S), à lancer sur « lance » de l'utilisateur, relecture `overlap-supabase-auditor`, sans rien changer en base ; c'est l'ordre de priorité avant tout rejeu complet.** **Lot B** : rollup de modération planifié, non exécuté, à lancer sur « lance » après le lot 0. **Critère d'abandon** : si le rejeu de `schema.sql` échoue ou si les chiffres du rollup diffèrent du brut sans cause expliquée, on n'enchaîne pas sur B ; la version 2.0.30 n'est pas poussée tant que le contrôle n'est pas fait. **Ce qu'on ne fait pas** : trajets en « personnes distinctes », courbes par minute au-delà de 7 jours, historique des modes de chat par jour, toute identité gardée au-delà de la rétention des présences. **Prochaine action proposée** : lot 0 (relecture du SQL), puis lot A.

**Reprise (pause du 03/12)** : un chantier à la fois, sur « lance » : lot 4b (ci-dessous), puis l'échéance de données du 8/12 ; le logo « Overlap » attend des références. **Depuis le 04/12, le chantier « Vue d'ensemble sur les rollups » ci-dessus passe d'abord.** **Le chantier B3D est clos** : titres de pages en service (2.0.28) ; ses étapes ci-dessous sont l'historique, et l'alphabet Bubble (B3D-3) reste suspendu.

### Chantier B3D : Blender d'abord pour la 3D de l'application (décision du 02/12 ; plan proposé, en attente de « lance »)

**B3D-0 · récupérer l'existant (S, Haiku ou Sonnet low, sans modèle payant) : FAIT le 02/12** (sources versionnées, rejeu identique octet pour octet, 1 session Sonnet low, estimé et réel concordent ; copié : `planetes.py`, `construire.mjs`, `mesurer.mjs`, `gabarit.html`, sans le HTML généré). Énoncé d'origine : copier `app/src/dev/planetes/planetes.py` et `planetes-proto.html` du worktree `r5-planetes` dans `main` (dossier `app/src/dev/planetes/`, hors build), vérifier qu'ils tournent avec Blender 5.3 local (`blender -b -P planetes.py`), noter la commande dans `app/LISEZMOI.md`. À faire **avant** tout ménage de worktrees. Critère de fin : le script est versionné et rejoue au moins une planète.

**B3D-1 : FAIT le 02/12, en attente de B3D-2 (comparaison par l'utilisateur à l'écran).** Estimé M, Sonnet 5.5 high ; réel : 1 session Sonnet high (96 appels, ~40 min dont ~4 min de rendu par rejeu), aucune part d'Opus, aucun crédit. Résultat : 6 critères GO (poids de « Vue d'ensemble » à 2× 30,3 Ko en WebP q80, dix titres au plus 303 Ko soit ~21 % du HTML ; rejeu identique SHA-256 sur 12 fichiers ; `file://` OK ; net à 5× et lisible à 278 px) ; qualité jugée nettement supérieure au SVG (vrai volume, reflets dans la forme, ombre douce ; contreformes e/o/s/a bouchées dans le SVG) **mais** rendu avec Segoe UI Black faute d'Inter en TTF (fontTools et brotli absents, rien installé), donc comparaison faussée par la police ; défaut visible seulement en gros plan : petites fossettes aux angles rentrants. Sources versionnées dans `app/src/dev/bubble-titre/` (`bubble.py`, `construire.mjs`, `gabarit.html`, `LISEZMOI.md`, `jugements.json`) ; rendus et `comparaison.html` régénérables. Énoncé d'origine : **B3D-1 · prototype « Bubble 3D » en Blender (M, Sonnet 5.5 high ; prototype isolé, jetable, rien dans `app/src` hors `dev/`)** : rendre « Vue d'ensemble » en lettres gonflées (matière bulle rose-violet, reflets, ombre douce), fond transparent, à 1× et 2×, exporté en WebP/PNG ; page de comparaison à côté du titre SVG de 4a, même fond. **Critère go/no-go écrit avant de commencer** : poids par titre ≤ 40 Ko en WebP (≈ 10 titres ≤ 400 Ko, soit moins de +25 % du HTML), net à 2×, lisible à 320 px, chargement `file://` du fichier unique, rendu stable (pas d'artefact de bords), texte alternatif exact. En dessous du critère : on garde le SVG. Au-dessus : on décide titre par titre (qualité contre poids). Blender local, **sans crédit Higgsfield** (N1).

**B3D-2 · décision : TRANCHÉE le 02/12, bascule sur Blender** (« Bascule sur Blender », après avoir regardé `comparaison.html`) ; `BubbleTitle` passera sur des images (même interface `text`), jamais dans la Carte. **La PR #131 reste ouverte** : l'utilisateur veut finir tous les prototypes avant de fusionner, donc le SVG y reste provisoire. Énoncé d'origine : l'utilisateur compare à l'écran ; si Blender gagne, `BubbleTitle` bascule sur des images (même interface `text`), un titre par page, jamais dans la Carte ; sinon SVG conservé.

**Idée du 02/12, formulée par l'utilisateur : « établir une typographie spéciale via Blender pour ensuite la réutiliser dans les titres ».** Évaluation (orchestrateur) :

| Critère | Note | Raison |
|---|---|---|
| Valeur | 4 | Identité de marque propre, et tout titre futur (nouvelle page, intro d'accueil Q2) sans nouveau rendu de 4 minutes |
| Cohérence | 4 | Suit `DESIGN.md` (Bubble 3D, jamais dans la Carte) et la décision Blender d'abord ; honnête : aucun chiffre en jeu |
| Faisabilité | 3 | Pipeline Blender et colorisation navigateur (technique des planètes, `gabarit.html`) déjà éprouvés ; reste à écrire la pose des lettres (largeurs, crénage) et un composant ; police de base à fournir en TTF |
| Risque (5 = faible) | 3 | Licence de la police de base (un alphabet réutilisable redistribue le dessin des lettres : exclure Segoe UI, viser une police OFL), poids du jeu de lettres, jointures entre lettres, fossettes aux angles rentrants |
| **Plus-value** | **18/25** | coût **L** (atlas + composant + intégration) donc verdict **Prototype d'abord** |

**Trois lectures possibles de « typographie spéciale », et ma recommandation.** (A) **Alphabet « bulle » pré-rendu** : chaque lettre rendue une fois dans Blender (éclairage neutre, fond transparent, comme les planètes), avec un fichier de mesures (largeurs, crénage) ; le navigateur compose n'importe quel titre en posant les images et applique le dégradé Nebula Dream en couleur, comme pour les planètes. **Recommandé.** (B) Un vrai fichier de police (OTF/WOFF2) à glyphes en couleur : Blender n'exporte pas de police, il faudrait un outil de création de polices non installé, et les glyphes en bitmap pèsent lourd : écarté. (C) Lettres 3D en temps réel (glTF + Three.js) : contraire au choix « images pré-rendues » et plus lourd : écarté, à garder pour l'intro d'accueil seulement.

**B3D-3 : SUSPENDU le 02/12. B3D-3a (test de style) fait, l'utilisateur ne retient AUCUN des deux alphabets (piste S, dessin sur mesure par squelettes ; piste I, Inter Black gonflée) et demande ce que je veux comme exemples : en attente de références visuelles de sa part.** Résultat du test (1 session Sonnet high, ~42 min, 107 appels, aucun crédit ; estimé L pour l'ensemble, 3a seul ≈ M) : poids de 2,6 Ko par glyphe pour S comme pour I (extrapolation 60 glyphes ≈ 155 Ko, soit la moitié des dix titres entiers), rejeu identique (72 fichiers SHA-256), lisibilité GO ; piste S plus légère que les « volumes généreux » de `DESIGN.md`, piste I avec fossettes visibles ; les lettres rendues seules posent des rectangles d'ombre qu'une seconde passe CSS corrige (Chrome seulement vérifié) ; un alphabet complet demanderait en plus un rendu neutre colorié par le navigateur (non testé). Sources dans la branche `b3d-3a` (`app/src/dev/bubble-alphabet/`, **non fusionnée, conservée**), page `comparaison.html` régénérable. Police téléchargée pour le test, avec l'accord de l'utilisateur : Inter Black (dépôt officiel `rsms/inter`, v4.1, TTF de 419 968 octets, SHA-256 `6342d3ea…64da`, licence SIL OFL 1.1), gardée hors dépôt. **Repli en vigueur** : les titres de pages restent des rendus entiers de B3D-1 (un rendu Blender par titre, ≤ 303 Ko pour dix), à reprendre avec Inter Black au lieu de Segoe UI Black (fossettes aux angles rentrants à corriger) une fois le style précisé par les exemples de l'utilisateur. Énoncé d'origine : **B3D-3 · prototype « alphabet Bubble » (L, Sonnet 5.5 high ; prototype isolé dans `app/src/dev/bubble-alphabet/`, rien dans l'application)** : rendre les lettres, chiffres et signes nécessaires (minuscules, majuscules des titres, é è ê î ç, apostrophe, tiret, espace), mesurer, composer en HTML les neuf titres de pages (Carte, Vue d'ensemble, Audiences, Rosters, Par chaîne, Par jeu, Chat, Clip, Réglages) et la marque « Overlap », comparer au rendu titre entier de B3D-1. **Critères go/no-go écrits avant de commencer** : poids de l'ensemble du jeu ≤ 300 Ko (le coût des dix titres entiers de B3D-1, sinon l'atlas ne gagne rien) ; aucune couture ni halo entre lettres à 2× sur fond #090914 ; crénage correct sur les neuf titres (relecture visuelle) ; dégradé appliqué dans le navigateur indiscernable du dégradé rendu dans Blender à l'œil ; lisible à 278 px ; `file://` ; rejeu identique (SHA-256) ; le titre accessible reste un vrai texte (`h1`). En dessous : on garde les titres entiers de B3D-1 (un rendu par titre). **Prérequis à trancher par l'utilisateur** : (1) la police de base, qui devient celle de la marque (Inter 900 pour la cohérence avec l'application, ou une police arrondie libre comme Fredoka ou Baloo 2, plus « bulle » d'origine) ; (2) l'accord pour télécharger son fichier TTF (source officielle ; N2, licence OFL à vérifier). Blender local, sans crédit Higgsfield. L'intro d'accueil en Bubble 3D (Q2) se traite à part (rendu Blender animé ou Three.js, avec son propre critère).

**Suite (02 et 03/12), après le rejet des alphabets.** L'utilisateur a déposé 18 références (`captures-c0/references-bubble/`, non versionnées) : « effet réfléchissant sur la surface », « l'aspect gonflé me dérange », dégradé aux couleurs du site, lettrage de caractère. Retenu : laqué sur lettrage expressif et blocs graphiques, dégradé violet → cyan. **B3D-4** (branche `b3d-4`, non fusionnée) : trois variantes ; V1 seule avec de vrais reflets (« cartes de reflet »), police MV Boli trop faible, pointillés sur les chanfreins. **B3D-5** (branche `b3d-5`, non fusionnée) : Leckerli One, Pacifico, Bowlby One (téléchargées avec accord, OFL) ; quatre variantes A1, A2, B1, C1 ; pointillés réglés ; rejeu identique. **Choix de l'utilisateur le 03/12 : C1.** **B3D-6** (branche `b3d-6`) : affinage de C1 (C1+ et C1+ clair), **non retenu : le 03/12 l'utilisateur garde le C1 d'origine de B3D-5**. **B3D-7 : FAIT et série VALIDÉE le 03/12 ; B3D-7bis (« o » de « Rosters » redessiné) essayé puis NON RETENU le 03/12 (« Garde le o d'avant ») : la série définitive garde le « o » de la police** (environ 25 min de plus avec le même agent). **B3D-8 : FAIT et FUSIONNÉ le 03/12 (PR #131, tableau de bord 2.0.27)** ; réel : 1 session Sonnet 5.5 medium, environ 14 min, aucun crédit, estimé M concordant. **Bilan du chantier B3D** : titres de pages en lettrage laqué rendu dans Blender, huit onglets, 247 ko. Énoncé d'origine (intégration dans `BubbleTitle`, branche de la PR #131, alignement par le manifeste ; M, Sonnet 5.5 medium ; critères : titre accessible en vrai texte, `file://`, build, captures 1440 et 390, images embarquées ≤ 300 ko en base64, aucune page modifiée hors des titres, jamais la Carte). Bilan B3D-7 (branche `b3d-7`, non fusionnée ; 9 titres en C1, 207,6 ko, 4 titres de référence identiques, rejeu identique ; réserve principale : le « o » de « Rosters » peut se lire « œ » ; réel : 1 session Sonnet 5.5 medium, environ 27 min dont environ 22 de rendus, aucun crédit, estimé M concordant). Énoncé d'origine : **B3D-7** (M, Sonnet 5.5 medium) : rendre les 9 titres en C1 sans changer son aspect (adapter `reference_c1.py`, limité aux 4 titres du lot, et écrire le manifeste d'alignement). Critères : les 4 titres déjà vus identiques à C1, même échelle et même ligne de base sur les 9 (écart ≤ 1 px à 2x), poids total ≤ 330 Ko (≈ 317 Ko estimés pour dix), rejeu identique ; relecture à l'écran par l'utilisateur avant toute intégration dans `BubbleTitle`. **Coût réel du chantier B3D, très au-dessus de l'estimation initiale** (3 petites sessions annoncées ; réel : B3D-0, B3D-1, B3D-3a, B3D-4, B3D-5, B3D-6, soit six sessions d'agents, dont cinq en Sonnet high, de 40 minutes à plus de 3 heures chacune avec les rendus) : cause principale, le style n'était pas défini par des références avant le premier prototype. À retenir : pour un style visuel, demander des références avant de prototyper.

**Ce qu'on ne fait pas** : génération Higgsfield (payante, sur accord et devis), moteur de la Carte, dépendance Blender à l'exécution web. **Coût estimé** (à l'origine) : 3 petites sessions, une seule en Sonnet high, aucune en Opus.

### Lot 4 de la refonte : Vue d'ensemble en Dark Cosmic (décidé le 02/12, « tout en sombre » ; **4a fait et fusionné le 03/12, PR #131 ; 4b fait, validé et fusionné le 04/12, PR #160 : lot terminé**)

Reprend l'écran 01 de `captures-c0/propositions/PROPOSITIONS.md` §3 **sans la feuille claire** : le hero change, les analyses du dessous gardent leurs panneaux sombres actuels. Deux étapes, une seule à la fois, validation de l'utilisateur entre les deux (un lot = une PR réversible, `npm run build`, captures avant/après).

| Étape | Contenu | Fichiers probables | Modèle, effort | Contrôle | Coût |
|---|---|---|---|---|---|
| **4a · hero** | Titre « Vue d'ensemble » en Bubble 3D (SVG calculé, sans police ni dépendance ajoutée, moins de 30 Ko, texte accessible masqué, repli en dégradé plat) ; petite composition Soft 3D décorative ; KPI du jour regroupés en deux familles nommées « Sur Twitch · nombre annoncé » et « Dans le chat · viewers actifs » (cyan / violet / rose, chiffres 34 px) ; bloc « En direct » (chaînes en live sur suivies, lien « En ce moment ») avec **raids reçus en liste fixe** déplacés du bandeau actuel (O1) | `components/overview/overview.tsx`, `raid-ticker.tsx`, nouveau composant du titre, cartes KPI | Sonnet 5.5 medium (exécutant) puis relecture Opus 5.5 high sur captures et diff | build ; captures 1440, 768, 390, 320 de `?demo` et `?demo&raidsbande=*` ; `scrollWidth` ; contrastes mesurés ; poids du titre ; les pages sombres autres que la Vue d'ensemble comparées pixel à pixel à `main` ; chargement `file://` du fichier livré (à lancer par l'utilisateur ou serveur local) | M |
| **4b · mobile** | « Aller à » en un bouton « Aller à une section (N) » ; cartes de chaînes compactes (3 premières, puis « Afficher les N autres ») ; « Hors ligne » avec ses trois chiffres sur une deuxième ligne ; sections après « Les chaînes » repliables avec phrase-résumé, « Recoupements » ouvert par défaut (O2) | `components/overview/*` (sections, cartes de chaînes) | Sonnet 5.5 medium ; relecture légère par moi sur captures | build ; captures 390 et 320 ; aucune note de méthode perdue (les sections repliées la gardent au dépliage, cas à signaler) ; `scrollWidth` | M |

**À savoir.** (1) **O3 (Bubble 3D sur ce seul titre) n'était pas tranché** : je pars sur la recommandation (oui, uniquement ce titre, jamais sur la Carte) ; à refuser si tu ne veux pas. (2) Lot 2 a déjà fait le « Jour par jour » transposé et les raids en liste ; 4a ne fait que les déplacer dans le hero. (3) Rien ne touche `legacy.js`, `legacy.css`, `schema.sql`, les calculs ni les données.

**Critère d'abandon** (adapté à « tout en sombre ») : retour à `main` pour l'étape concernée si un KPI, une unité, une période ou une note de méthode disparaît ou change ; si le titre Bubble 3D demande une dépendance, une police téléchargée ou plus de 30 Ko ; si un texte principal passe sous 4,5:1 ; si le build `file://` ou le mode démo casse ; si `legacy.js` ou `legacy.css` doit être modifié ; ou si, après 4a, tu juges le hero moins lisible que l'actuel (on garde alors l'actuel avec seulement les correctifs des lots 1 et 2).

**Coût estimé.** 2 sessions Sonnet medium (4a, 4b) + 1 relecture Opus high (4a) ; part d'Opus : une relecture, pas de code. **Ce qu'on ne fait pas** : feuille claire, Light Editorial, nouveau calcul, redessin de la Carte (lot 5), planète Y2K (Q3, plus tard).

### Textes du 29/11 : agence et streamer (P1 à P6 validés le 29/11, P1 et P2 livrés)

Déjà là : chevauchement et trajets (« Audiences »), part sur 2 chats ou plus, raids reçus, « Les streamers montants », jeux du moment, sanctions pour 1 000 messages, fidélité du chat, recommandations de raid, Carte. À noter : la liste suivie est à 100 sur 100 (26/11) ; suivre les créateurs d'une agence demande d'en retirer.

| Chantier | Contenu | Fichiers | Modèle, effort | Vérification | Abandon |
|---|---|---|---|---|---|
| P1 (1 à 2 sessions) | Chevauchement sur la durée ; mesurer en lecture seule l'écart entre 1 et 2 messages pour être « actif » (proposé le 29/11, sans changer la règle) | `rosters/`, `rapport-mensuel.mjs`, `CALCULS.md` | Sonnet 5.5, high | Chiffres comparés à la base, `/verifier` | Moins de 7 journées agrégées : le dire, ne rien afficher |
| P2 (1 session) | Échanges de raids ; rang d'implication du chat dans « Par chaîne » (ajouté le 29/11) ; boutons PDF et CSV des rosters qui débordent à 1024 px, cartes trop larges à 390 px (ajouté le 29/11) ; chevauchement sur la durée : paires sous 20 viewers en commun par jour (médiane) marquées « peu de viewers en commun, chiffre fragile » et rangées après les autres, tri par part conservé (écran, PDF, CSV, rapport mensuel, `CALCULS.md` ; validé le 29/11) | `legacy.js`, `channel/`, `rosters/`, `lib/overlap-days.ts`, `rapport-mensuel.mjs` | Sonnet 5.5, medium | `/verifier`, base fictive avec raids dans les deux sens ; captures de Rosters à 1024 et 390 px ; paire à 19 et à 20 communs | Trop peu de paires réciproques : liste simple des raids |
| P3 (moins d'1) | Prototype du bilan de raid (lecture seule) | script jetable | Sonnet 5.5, high | Compte des raids exploitables | Critère non tenu : abandon |
| P4 (1 à 2 sessions) | `schema.sql` sur base neuve, doublons de raids ; « Viewers totaux », libellés ⚠️ de `CALCULS.md`, erreur 401, `CLOUD_OPTIONAL` ; mesurer en lecture seule l'erreur du recoupement par différence dans la comparaison de chaînes (E5 de l'audit, ajouté le 29/11) | `schema.sql`, `legacy.js`, `overview/` | Sonnet 5.5, high | Base mémoire neuve | Aucun |
| P5 (1 à 2 sessions) | « À retenir », argumentaires, « anonymisé » corrigé en « pseudonymisé », analyses récentes dans le rapport mensuel et essai sur une vraie base | `roster-report.ts`, `rapport-mensuel.mjs`, `VALIDATION-AGENCES.md` | Sonnet 5.5, medium | Rapport relu avec toi | Phrases creuses : on garde les tableaux |
| P7 (moins d'1) | Planète endormie de la Vue d'ensemble (gardée le 29/11) | `overview/`, `lib/planet.ts` | Sonnet 5.5, medium | `/verifier`, mouvements réduits respectés | Animation gênante : planète endormie fixe |
| P6 (1 à 2 sessions) | Petites chaînes : seuils adaptés à la taille, comparaison aux chaînes voisines | `legacy.js`, `channel/`, `lib/rhythm.ts` | Sonnet 5.5, high | Base fictive avec petites chaînes, `/verifier` | Chiffres trop bruités : écrire « pas assez de données » |

Environ 6 à 9 sessions, sans Opus (estimation grossière). R6 (fiche à collectionner) et la mascotte sont mis de côté (29/11).

**Corrections issues de l'audit des analyses (29/11, avant P4)** : rapport mensuel (heures, fidélité, passages), `CALCULS.md`, audit archivé. Coût réel : moins d'1 session, un agent Sonnet 5.5 medium (environ 100 000 tokens), conforme au coût S. Apporte des libellés justes dans ce qu'une agence recevrait.

**P1 livré (29/11, 2.0.17)** : coût réel 1 session, un agent Sonnet 5.5 high (environ 250 000 tokens), estimé 1 à 2 sessions. Apporte les paires d’un roster au-delà du détail gardé, avec leur variation (minimum, maximum).

**P2 livré (29/11, 2.0.18)** : coût réel 1 session, deux agents Sonnet 5.5 (high puis medium, environ 450 000 tokens), estimé 1 session en medium. Apporte qui a raidé une chaîne et qui elle a raidé, son rang d'implication, et des paires fragiles signalées. Critère d'abandon appliqué : 2 paires réciproques sur 22, liste simple.

**P3 fait (29/11), critère tenu : 156 bilans complets sur 188 raids encore dans le détail (83 %, la moitié exigée).** Coût réel : moins d'1 session, un agent Sonnet 5.5 high (environ 125 000 tokens), conforme. Lecture seule ; SQL du prototype dans `.claude/worktrees/p3-bilan-raid/prototype/` (non versionné). Chiffres rapportés par l'agent, non revérifiés par une seconde requête ; seulement 3 jours de relevés.

- Échecs (32) : live coupé avant +30 min (18), pas en live assez tôt avant (11), relevés manquants (2), écoute incomplète (1).
- **Viewers avant, pic, à +30 min : faisables.** Attribuables au raid seulement s'il fait au moins 10 % de l'audience : pour les raids de plus de 100 viewers, 19 sur 20 dépassent le bruit habituel de la chaîne (0 sur 6 sous 10 %). Sous 100 viewers : pas attribuable (petits échantillons).
- **Messages par minute :** à afficher sans les attribuer au raid.
- **Viewers actifs revenus ensuite :** non mesurable aujourd'hui (un seul raid entre chaînes suivies dans la fenêtre des présences, recul de 2 h 30).

| Chantier | Contenu | Fichiers | Modèle, effort | Vérification | Abandon |
|---|---|---|---|---|---|
| P3 bis (1 session, proposé) | Bilan des viewers d'un raid reçu : table `raid_bilan` calculée chaque nuit (moins de 1 Mo par mois), affichage dans « Par chaîne » ; « lisible » seulement si le raid fait au moins 10 % de l'audience et si la hausse dépasse le bruit de la chaîne ; sans le retour des viewers | `schema.sql`, `scripts/cron_rollup.sql` à vérifier, `channel/`, `legacy.js`, `CALCULS.md` | Sonnet 5.5, high | Base mémoire, `/verifier` ; mêmes chiffres que le prototype sur les vraies lignes ; rien en base sans « applique » | Calcul trop lourd pour la nuit : on s'arrête |

**P3 bis livré (29/11, 2.0.19 et 2.0.20), appliqué en base le 29/11** (187 bilans rattrapés, 20 lisibles). Coût réel 1 session, deux agents Sonnet 5.5 high (environ 385 000 tokens), conforme. Calcul comparé en lecture seule au prototype : mêmes 156 complets sur 188, 21 lisibles, 46 complets sans seuil (moins de 30 instants témoins). Choix gardés : 30 témoins minimum ; la règle des 10 % s'applique aussi sous 100 viewers (1 des 21 lisibles), le texte dit « hausse plus forte que d'habitude » et jamais « grâce au raid ».

Chaque nuit sans ce calcul perd des bilans (relevés gardés 3 jours). Le retour des viewers demanderait une cohorte temporaire (à ajouter à `CONFORMITE.md` et `forget_user`) : pas maintenant.

**P4 livré (29/11, 2.0.21, PR #109)** : coût réel 1 session (coupée une fois par la limite d’usage), quatre agents Sonnet 5.5 high (environ 800 000 tokens), estimé 1 à 2 sessions. Fait : `schema.sql` sur base neuve (constat du 27/11 corrigé), cause des doublons de raids, « Viewers totaux », libellés ⚠️, `CLOUD_OPTIONAL`, E5 (chiffre faux, remplacé). Reste : erreur 401 non identifiée ; « Viewers actifs fidèles » presque vide avec 2 jours de présences ; `schema.sql` à appliquer.

### Plan de départ : relecture du 29/11

Les documents d'origine complets sont dans l'historique git (le commit `db5c19c` du 25/11 les avait allégés) : `git show f5d3f7b:plan.md.txt` et `git show "f5d3f7b:# Twitch Analytics Roadmap - Complet.txt"`. Lus le 29/11 sur demande, sur le Bureau : `fiche technique.txt` (résumé du projet, rien de nouveau pour le plan ; à actualiser avant tout envoi à une agence, avec P5) et « idée.txt » (autre projet, sans rapport avec Overlap, non repris).

| Élément du plan de départ | État réel | Statut |
|---|---|---|
| Un viewer ne compte dans les migrations et le chevauchement qu'avec au moins 2 messages « construits » | Un seul message suffit | Jamais tranché |
| Passer de 100 à 500 chaînes et plus (file d'attente, reprise, supervision, tests de charge) | Limite à 100 ; le collecteur de la racine renvoie les lots en échec, mais file d'attente et supervision ne sont que dans la copie `collecteur/` | Jamais tranché |
| Offres Gratuit, Pro (29 $) et Business (99 $), API pour les clients, rapports automatisés | Rien | Jamais évalué (avec le chantier D et les rendez-vous) |
| Widget de raid sur la Vue d'ensemble quand la chaîne est en live | Seulement dans « Par chaîne » | Jamais fait |
| Graphique de chevauchement dans le rapport PDF | Tableaux seulement | Jamais fait (candidat pour P5) |
| Chronologie des transferts par tranches de 15 minutes | Rien | Jamais fait |
| Réglages : taille de la base, ménage et rollups à la demande | Rien trouvé | Jamais fait |
| Sel quotidien, purge à 48 h, EventSub, Client View, alerte pendant les pubs | Non appliqués | Écartés (`SUIVI.md` §4) |

### Restes hors plan (inventaire du 29/11)

Sources relues : `IDEES.md`, `SUIVI.md`, `CALCULS.md` (§1 et lignes ⚠️), `ROADMAP-COMPLET.txt`, avec quelques contrôles dans le code. Non relus : anciens rapports de `.impeccable/`, `archives/`.

| Reste | Origine | Utile à la règle de tri | Coût | Proposition |
|---|---|---|---|---|
| Petites chaînes sans score (fidélité dès 200 viewers actifs ; rythme et trajectoire auront le même défaut) | `SUIVI.md` §12 bis | Oui : cible streamer | M | Nouveau chantier P6 |
| « Viewers totaux » encore affiché dans les Classements (somme de moyennes), marqué « à retirer » | `CALCULS.md` §3 | Oui : fiabilité | S | Avec P4 |
| Libellés ⚠️ restants (participation au-delà de 100 %, subs pour 1 000 selon la période, messages par minute, avant/après un jeu, comparaison à jours inégaux) | `CALCULS.md` §3 | Oui : fiabilité | S à M | Avec P4 |
| Erreur 401 en console non identifiée ; `CLOUD_OPTIONAL` défini et jamais utilisé | `SUIVI.md` §0 | Oui : fiabilité | S | Avec P4 |
| Copie `collecteur/` (Docker) en retard sur la racine | `SUIVI.md` §5 | Avant un VPS seulement | S à M | Avec le chantier D |
| Étendre les analyses récentes au rapport mensuel ; le tester sur une vraie base | `SUIVI.md` §0 | Oui | M | Avec P5 |
| Rosters gardés dans le navigateur, pas en base | `SUIVI.md` §3 | Avec des comptes | M | Avec le chantier D |
| Critique de design de « Par chaîne » | `SUIVI.md` §13 | Indirecte | M | Sur demande |
| Intro : revue de mouvement (B4) ; la garder ou non devant une agence | Plan du 25/11 | Indirecte | S | Décider avant les rendez-vous |
| Anneaux de croissance, lunes de collabs | `SUIVI.md` §17 | Non | M | De côté |
| Recherche de chaînes côté serveur, followers par résultat | Chantiers F et G | Faible | M | De côté |
| « Source des données » visible seulement par toi | Review du 27/11 | Demande des comptes | L | Avec le chantier D |
| « Modifier l'emplacement montré sur capture » (Vue d'ensemble) | Review du 27/11 | Inconnue | ? | Capture jamais reçue |
| Analyses de `ROADMAP-COMPLET.txt` §4 et §5 jamais évaluées (rythmes jour et nuit surtout) | Feuille de route | Partielle | M | Avec les créneaux (8/12) |

Fait, à retirer des listes : le podium des 3 emotes (onglet Chat), le retrait de « Trouver des streamers ».

**Review du 27/11 contrôlée point par point dans le code (29/11).** Deux demandes retenues n'ont jamais été faites ni planifiées : le rang d'implication du chat dans « Par chaîne » (évalué « Faire », S ; ajouté à P2 le 29/11) et la planète endormie de la Vue d'ensemble (S, confort). Jamais lancé, comme prévu : remplissage du Chat, carte et planètes des jeux, fiche à collectionner, mascotte. Filtres de la Carte validés par l'utilisateur le 29/11.

### Planètes : ce qui reste après R5 (rattrapé le 29/11)

| Élément | Demande d'origine | État | Coût |
|---|---|---|---|
| Fiche au clic sur une planète, avec animation | Review du 27/11 (Vue d'ensemble) | De côté avec R6 (carte à collectionner), à confirmer | M |
| Planète endormie dans la Vue d'ensemble (hors ligne) | Review du 27/11 | Oubliée : seule la Carte a une planète endormie, grise et sans animation | S |
| Couleur de la chaîne au-delà des 8 premières (liseré et halo gris) | Décision du 26/11 (chantier E) | Noté dans `SUIVI.md` §0, hors plan | S |
| Planètes pour les jeux (« Par jeu ») et carte des jeux | Review du 27/11 | Après P1 à P5 | L |
| Mascotte de planète en planète | Review du 27/11 | De côté | L |

### Review du 27/11 (proposé, rien de lancé)

Captures reçues le 27/11 : légende de la Carte (en bas à droite, elle masque une planète) ; Recoupements (constellation à déplacer vers le haut à gauche, phrase à descendre vers les listes, à confirmer).

Réponses de l'utilisateur (27/11), elles priment sur les hypothèses plus haut :
- **Recoupements** : la constellation passe au-dessus du texte, centrée, dans le même bloc.
- **Menu** : onglet « Audiences » retenu (Chevauchement + Flux).
- **Carte** : elle doit refléter le direct. Constat dans `renderMap` (`legacy.js`) : elle montre les chaînes qui ont des viewers actifs sur la période, hors ligne comprises ; « En live » est une option coupée par défaut ; taille, audience minimale et jeu portent sur la période. La règle des deux temps du 26/11 (E3) allait dans ce sens et n'a jamais été codée. Hypothèse : en live par défaut, hors ligne visibles sur demande, en planètes endormies.
- **Viewers max** : à la place de « viewers » dans « Les chaînes » (Vue d'ensemble) et dans « Par chaîne ».
- **96 %** : à mettre en avant, libellé « des viewers actifs n'écrivent que sur une seule de tes chaînes suivies », en tête d'« Audiences ».
- **« Tout »** : confirmé, le bloc d'activité « Tout · du … au … ».

Confirmé ensuite (27/11) : sur la Carte, les hors ligne sont masqués ; « jeux du moment » et « streamers du moment » forment un bloc « En ce moment » au-dessus de « Les chaînes ».

**R3, choix de l'utilisateur (27/11)** sur la maquette (Opus 5.5, high ; prototype jetable, non versionné) : Audiences en **A** (une page, « En commun » puis « Qui va où ») ; « En ce moment » avec **B**, nommé « Les streamers montants » (hausse sur 30 min) ; **oui** aux viewers actifs et au pic de viewers par jour dans `schema.sql` (application en base seulement sur « applique »). Paires les plus proches triées sur le pourcentage affiché ; « emplacement sur capture » : capture manquante, rien déplacé.

**R4 livré (27/11, 2.0.10)** : coût réel 1 session, deux agents Sonnet 5.5 high en parallèle (SQL, interface), environ 490 000 tokens d’agents (estimé : 2 sessions). Apporte début, fin, moyenne, pic et minimum de chaque live, et un historique qui survit à la purge des relevés. Base appliquée le 27/11.

**R2 livré (27/11, 2.0.8)** : coût réel 1 session, Sonnet 5.5, sans sous-agent (estimé : 1 à 2). Vérifié en démo et avec le vrai code sur une base locale fictive, pas sur les vraies données. **Oublié du plan** : le bloc « En ce moment » (jeux et streamers du moment, au-dessus de « Les chaînes »), confirmé par l'utilisateur mais rangé dans aucun chantier ; pas fait, à rattacher (proposé : R3).

**R1 livré (27/11)** : `CALCULS.md`. Huit problèmes classés (§1) et trois décisions à prendre (§4), avant les corrections (R1 corr).

**Carte en direct** (nouveau, reprend E3 sans attendre les planètes 3D) : valeur 4 (la Carte dit le présent), cohérence 5 (règle validée le 26/11), faisabilité 4 (direct et viewers déjà connus), risque 3 (moteur de la Carte). Plus-value 20/25, coût M, **Faire**.

| Chantier | Contenu | Fichiers | Modèle, effort | Vérification | Abandon |
|---|---|---|---|---|---|
| R0 (S, d'abord) | **Bug constaté le 27/11** : aucun raid ne s'affiche (« Dernier raid », Flux, communautés investies, Par chaîne). Le collecteur écrit les raids dans `raid_events` (68 le 26/11, 36 le 27/11 à 15 h 32), le tableau de bord les lit dans `events`, où il n'y en a aucun | `app/src/legacy/legacy.js` | Sonnet 5.5, high | `/verifier`, puis lecture sur les vraies données | Aucun |
| R1 (1 session) | Audit des calculs : chaque chiffre, sa formule, sa source, sa limite ; hiérarchie des données ; raids dans les migrations | `CALCULS.md` (neuf), lecture de `legacy.js` et `schema.sql` | Opus 5.5, high | Relu avec l'utilisateur | Aucun |
| R1 corr (1 à 2 sessions, avant la Carte) | Corrections de `CALCULS.md` §1 : heures, fenêtre commune, raids hors interactions, un seul comptage des migrations, « part en commun » ; fidélité (`schema.sql`) en second | `legacy.js`, `overview/`, `flows/`, `schema.sql` | Sonnet 5.5, high | Chiffres comparés à la base avant et après, `/verifier` | La table `switches` ne couvre pas la période : garder l'estimation et le dire |
| R1 bis (**livré le 27/11, 2.0.7**) | Carte en direct : en live par défaut, taille = viewers en direct, filtres audience et jeu sur le direct, sélecteur de période retiré de la Carte, liens sur tout le détail (date de début dans l'aide) | `legacy.js` (`renderMap`, `liveR`), `map/map.tsx`, `map/menu.tsx`, `DESIGN.md` | Sonnet 5.5, high | `/verifier`, Carte dense dans un vrai navigateur | Carte saccadée ou presque vide hors des heures de live |
| R2 (**livré le 27/11, 2.0.8**, 1 session Sonnet 5.5) | « Aujourd'hui » par défaut, rangement rapide, légende dans l'aide, bandeau des raids, constellation centrée au-dessus du texte, viewers max | `legacy.js`, `legacy-markup.html`, `overview/`, `chat/`, `channel/`, `game/`, `map/map.tsx`, onglet Clip | Sonnet 5.5, medium | `/verifier` | Un bloc vide sur « Aujourd'hui » garde sa période |
| R3 (**livré le 27/11, 2.0.9, PR #81**) | Onglet Audiences, activité jour par jour en haut, bloc « En ce moment » au-dessus de « Les chaînes » | `overlap/`, `flows/`, `overview/`, `app-sidebar.tsx`, `legacy.js` | Opus 5.5 high (maquette), puis Sonnet 5.5 high | Prototype choisi, `/verifier` | Page illisible : deux sections repliables |
| R4 (**livré le 27/11, 2.0.10**) | Résumé du live du jour | `schema.sql`, `legacy.js`, `channel/` | Sonnet 5.5, high | SQL en transaction annulée, `/verifier` | Début ou fin faux sur un live réel |
| R5 (**livré le 27/11, 2.0.13, PR #92**) | Planètes Blender en images (remplace E1), piste B « B2 adouci », photo qui remplit la planète | `lib/planet.ts`, `legacy.js`, `channel-avatar.tsx` | Prototype Opus 5.5 high, intégration Sonnet 5.5 high ; Blender local, sans crédit | Au moins 55 i/s à 100 planètes (tenu en médiane), `file://` | Saccades ou photos illisibles : planètes précédentes |
| R6 (1 à 2 sessions, **mis de côté le 29/11**) | Prototype fiche à collectionner, après R5 | page de démo | Opus 5.5 high puis Sonnet 5.5 high | Choix de l'utilisateur | Fiche moins lisible que le tableau |
| Ensuite | Remplissage du Chat, mascotte, carte des jeux (podium déjà fait) | | | | |

R0 à R4 : 8 à 9 sessions, 2 avec Opus. R5 et R6 : 2 à 4 sessions de plus, et des crédits Higgsfield.

**R5 intégré (27/11)** : détail dans `SUIVI.md` §0 et `DESIGN.md` (« Avatar-planète »). Reste à juger sur les vraies photos. Si elles se lisent mal : retour aux planètes précédentes.

### Plan précédent

**État au 26/11** : A livré (PR #51, puis planètes peintes #55). B livré (PR #52), gardé comme prototype (26/11) ; la revue de mouvement B4 n'a pas été lancée. C livré (PR #53), fonction `flows_by_day` présente en base (vérifié le 26/11), à juger sur 14 journées vers le 8/12 ; C3 abandonné. D dormant. Le détail ci-dessous est le plan d'origine, proposé le 2026-11-25. **Un chantier = une session** (`/clear` entre deux). Rien ne se déploie sans ta demande ; pour les fusions, voir `SUIVI.md` §4.

### Chantiers F et G · Choix des chaînes suivies (F livré le 26/11, PR #71 ; G livré le 26/11, PR #72)

| Chantier | Tâche | Fichiers | Modèle, effort | Vérification | Abandon |
|---|---|---|---|---|---|
| F (S, 1 session) | Liste entière avec filtre, retrait avec confirmation, ajout en bloc ; puis résultats plus parlants (viewers, langue, direct d'abord) | `app/src/components/settings/settings.tsx`, `app/src/legacy/legacy.js` (`runAddSearch`) | Sonnet 5.5, medium | `/verifier`, Playwright sur `?demo=settings` | Les résultats enrichis sautent s'ils demandent un appel par chaîne |
| G (M, 1 à 2 sessions) | Compter les chaînes non suivies présentes dans `raid_events` (lecture seule), puis bloc « Elles ont raidé tes chaînes » avec bouton Ajouter | `legacy.js`, `settings.tsx`, `bridge.ts`, `demo.ts` | Sonnet 5.5, high | `/verifier`, relevé sur la vraie base | Moins de 10 candidates avec au moins 2 raids : on attend plus de données |

Coût estimé : 2 à 3 sessions, sans Opus. Pas fait : recherche côté serveur avec les identifiants du collecteur (demande un déploiement), nombre de followers par résultat (un appel Twitch par chaîne).

### Chantier A · Planète partout (S, 1 session)

| Tâche | Fichiers | Modèle, effort | Vérification |
|---|---|---|---|
| Faire rendre `av()` en planète (relief et halo, même sens que `ChannelAvatar`) ; garder la gestion d'erreur de photo (`legacy.js` écouteur `error`, classe `av` sur `<img>` interdite côté React mais utilisée ici par le legacy) | `app/src/legacy/legacy.js` (lignes 57 à 62, 444, 1459, 1462), `app/src/legacy/legacy.css` (lignes 113 à 136) | Sonnet 5.5, high | `npm run build`, puis Playwright sur `http://localhost:5173/?demo=map&hover=0.4` (info-bulle) et sur un graphique avec légende |
| Relief léger sans halo sous 20 px | `app/src/components/channel-avatar.tsx` | Sonnet 5.5, medium | Légende de `line-chart.tsx` et menu de la Carte lisibles à 16 px |

Critère de fin : plus aucune photo de chaîne plate dans l'info-bulle de la Carte ni dans les légendes ; contraste 4,5:1 conservé. **Abandon** : si le relief rend l'initiale illisible à 16 px, on garde la pastille plate à ce format et on le note dans `DESIGN.md`.

### Chantier B · Intro de la page d'accueil (M, 2 à 3 sessions)

| Étape | Exécutant | Modèle, effort | Sortie |
|---|---|---|---|
| B1. Écrire la séquence (storyboard : durée, mouvement de caméra, apparition du titre, effet du nom, bouton « Passer », rappel `prefers-reduced-motion`). Typographie et lueurs selon `DESIGN.md` | Session | Opus 5.5, high | Storyboard dans `IDEES.md`, accepté par toi avant tout code |
| B2. Prototype isolé (`?intro`, page à part, mode démo, sans toucher à la vraie page d'accueil), moteur Three.js via les skills `three-js` et `react-three-fiber`. Option : maquette de la scène dans Spline | Session | Sonnet 5.5, high | Prototype et mesures. **GO** (fluidité 60 i/s confirmée sur le PC de l'utilisateur, 25/11) : +141 Ko compressés, `file://` OK |
| B3. Décision go/no-go sur mesures, puis branchement sur `landing.tsx` (galaxie des chaînes en direct si des données existent, sinon l'illustration de `landing-map.tsx`) | Session | Sonnet 5.5, medium | Intro intégrée. **Fait, en attente de validation** (25/11) : `app/src/components/intro/intro.tsx` ; `?intro` et le prototype retirés |
| B4. Contrôle du mouvement | Relecture avec `ui-ux-pro-max` (`.claude/skills/ui-ux-pro-max/data/motion.csv`), une seule fois, sans agent | par défaut | Liste de corrections |

#### Storyboard (B1, 25/11, validé avec modifications)

Validé le 25/11 avec les modifications de l'utilisateur (durée de 4,0 s, mot « Observer » comme titre, seulement les chaînes en direct). Rien n'est codé. Le point du nom dans l'en-tête (plan 4) est validé le 25/11. Un choix technique reste à trancher pour B2 (voir les dernières sections).

**Principe.** L'intro est un calque posé au-dessus de la page d'accueil actuelle (`landing.tsx`), qui est déjà dans la page dessous, invisible et `inert` pendant l'intro. La dernière image de l'intro est la page d'accueil elle-même : la galaxie se range à la place de l'illustration (`landing-map.tsx`, même astre central, mêmes trois orbites), le mot « Observer » s'efface et l'en-tête affiche le nom comme aujourd'hui. Il n'y a pas de coupure : on passe du film à la page sans changer de décor.

**Durées.**

| Plan | Début → fin | Durée |
|---|---|---|
| 0 · Nuit | 0,0 → 0,3 s | 0,3 s |
| 1 · Approche | 0,3 → 1,7 s | 1,4 s |
| 2 · Mise en orbite | 1,7 → 2,5 s | 0,8 s |
| 3 · Titre | 2,5 → 3,5 s | 1,0 s |
| 4 · Arrivée sur l'accueil | 3,5 → 4,0 s | 0,5 s |
| **Total** | 0,0 → 4,0 s | **4,0 s** (0,3 + 1,4 + 0,8 + 1,0 + 0,5) |

- **Durée totale : 4,0 s, et c'est aussi la durée maximale.** La séquence suit l'horloge, pas le nombre d'images : si le PC rame, des images sautent mais la fin tombe quand même à 4,0 s.
- **Premier écran final sans attente** : à 4,0 s au plus tard sans rien faire ; 0,2 s après « Passer », Échap ou un clic ; tout de suite (fondu d'opacité de 0,2 s) avec `prefers-reduced-motion`.
- Si l'onglet est en arrière-plan au moment du chargement (`document.hidden`), l'intro attend qu'il redevienne visible, sinon elle serait jouée pour personne.

**Plan 0 · Nuit (0,0 → 0,3 s, 0,3 s)**

| | |
|---|---|
| Mouvement | Aucun. |
| Contenu | Fond ciel profond (#09090b). La poussière d'étoiles de la galaxie apparaît en fondu d'opacité (0 → 100 % en 0,3 s), encore très petite au centre. Le bouton « Passer l'intro » est là dès 0 s. |
| Titre et textes | Aucun, sauf « Passer l'intro ». |
| Son | Aucun (vaut pour tous les plans : pas d'autoplay sonore, outil utilisé au bureau). |
| `prefers-reduced-motion` | Le plan n'existe pas (voir plus bas). |
| Décision de données | À 0,3 s, l'intro regarde une seule fois si des données de chaînes sont déjà chargées. Elle choisit alors le cas illustré ou le cas réel pour toute la séquence ; elle ne bascule jamais en cours de route. |

**Plan 1 · Approche (0,3 → 1,7 s, 1,4 s)**

| | |
|---|---|
| Mouvement | Travelling avant vers le centre de la galaxie : la galaxie passe de 35 % à 85 % de sa taille finale, courbe `cubic-bezier(.32,.72,0,1)` (celle du tiroir, `DESIGN.md`), donc rapide au début puis de plus en plus lent. Le disque est vu incliné : 55° au départ, 20° à la fin du plan (il « se redresse » vers nous). Rotation dans son plan : 4° par seconde au plus, sens horaire. Aucun roulis de caméra, aucune secousse, aucun zoom brusque. Vitesse apparente d'un point au bord : 400 px/s au plus sur un écran de 1 440 px. |
| Contenu | Astre central violet (comme `landing-map.tsx`), poussière d'étoiles en deux bras spiraux, puis les planètes qui s'allument une à une (fondu de 0,3 s chacune, une toutes les 0,08 s : 12 planètes au plus tiennent dans le plan, la dernière finit d'apparaître vers 1,3 s), des orbites internes vers l'externe. Voir « Galaxie » pour ce que représente chaque point. |
| Titre et textes | Aucun. |
| Son | Aucun. |
| `prefers-reduced-motion` | Plan supprimé. |

**Plan 2 · Mise en orbite (1,7 → 2,5 s, 0,8 s)**

| | |
|---|---|
| Mouvement | Fin du travelling : 85 % → 100 %. Le disque finit de se redresser : 20° → 0° (vu de face, comme l'illustration à plat de l'accueil). La rotation ralentit de 4°/s à 1,5°/s, la vitesse exacte de `.landing-orbit` (un tour en 240 s), pour qu'il n'y ait aucun à-coup quand l'illustration prend le relais. |
| Contenu | Les trois orbites (rayons 92, 152 et 214 de `landing-map.tsx`) se dessinent en traits fins (`map-link` à 12 %). Les liens entre planètes se tracent ensuite (0,4 s, `map-link` à 34 %), comme dans l'illustration. |
| Titre et textes | Aucun. |
| Son | Aucun. |
| `prefers-reduced-motion` | Plan supprimé. |

**Plan 3 · Titre (2,5 → 3,5 s, 1,0 s)**

| | |
|---|---|
| Mouvement | La caméra ne bouge plus. La galaxie continue de tourner à 1,5°/s et descend à 30 % d'opacité en 0,3 s, avec le voile radial de la Carte (`map-veil`) derrière le titre. |
| Contenu | Au centre, le mot « Observer », mot court qui invite à observer la carte des streamers. 2,6 → 3,1 s : il se révèle par un masque horizontal, de gauche à droite (0,5 s, même courbe). 3,1 → 3,5 s : il reste à l'écran, immobile et lisible en entier, jusqu'à la fin du plan 3. Logo retiré le 25/11 : le logo à deux cercles n'est pas tracé au plan 3, le mot seul porte le plan. |
| Titre et textes | « Observer » en Inter 600, sans lueur, interlettrage −0,03em (comme le titre de l'accueil), taille `clamp(2.25rem, 7vw, 4rem)`, couleur lumière d'étoile (#f4f4f5). |
| Son | Aucun. |
| `prefers-reduced-motion` | Plan supprimé : l'image fixe porte déjà le nom dans l'en-tête. |

**Plan 4 · Arrivée sur l'accueil (3,5 → 4,0 s, 0,5 s)**

| | |
|---|---|
| Mouvement | Le mot « Observer » s'efface en 0,3 s (opacité seulement, sans déplacement) et l'en-tête affiche « Twitch Overlap » comme aujourd'hui. Validé le 25/11 : le nom de l'outil n'apparaît qu'à ce moment, dans l'en-tête, et non dans le film. Les déplacements n'utilisent que `transform`, jamais `top`, `left`, `width` ni `height` (règle de `DESIGN.md`). Sur écran large, la galaxie glisse et rétrécit jusqu'au cadre de l'illustration (colonne de droite, `transform` en 0,5 s) et remonte à 100 % d'opacité. Sous 1 024 px (`lg`), l'illustration est sous le texte : la galaxie s'efface en fondu (0,3 s) et l'illustration apparaît en fondu à sa place, sans déplacement. |
| Contenu | La poussière d'étoiles s'efface ; il ne reste que la composition de l'illustration. Le titre de la page, le sous-titre et les deux boutons arrivent comme toute vue du site : fondu + montée de 4 px en 0,3 s, décalés de 0,08 s (le dernier élément finit avant 4,0 s). Le bouton principal prend sa lueur d'action à la fin. À 4,0 s, le calque de l'intro est retiré et `LandingMap` (ou sa version réelle, B3) prend le relais, au même angle. Le focus va sur la page d'accueil, comme aujourd'hui. |
| Titre et textes | Ceux de la page d'accueil actuelle, inchangés. « Passer l'intro » s'efface de 3,7 à 3,9 s. |
| Son | Aucun. |
| `prefers-reduced-motion` | Remplacé par l'image fixe. |

**Galaxie : ce que représente chaque point.**

- **Cas illustré** (aucune chaîne suivie en direct, ou données pas encore chargées à 0,3 s ; c'est le cas le plus fréquent puisque la source des données n'est pas encore réglée) : des formes seulement. Les 9 planètes de `landing-map.tsx` (mêmes couleurs : `primary`, `primary-soft`, `map-link`, `star-gold`), l'astre central et la poussière d'étoiles. Aucun nom de chaîne, aucun chiffre, aucun avatar, et pas de rouge live (rien n'est en direct). La légende actuelle « Illustration. La Carte de ton tableau de bord affiche tes vraies chaînes. » apparaît avec l'illustration au plan 4.
- **Cas réel, seulement les chaînes en direct** (la galaxie ne montre que les chaînes en direct à la première visite, jamais les chaînes hors ligne ; si aucune chaîne suivie n'est en direct, on prend le cas illustré, l'illustration de `landing-map.tsx` ; données déjà chargées à 0,3 s, par exemple quand on rouvre l'accueil par `?accueil` une fois le tableau de bord rempli) : chaque planète est une chaîne en direct, dessinée comme `ChannelAvatar` (planète dès 20 px : photo ou initiale, cercle et atmosphère de la couleur de la chaîne, relief). Plafond de 12 planètes, les plus regardées sur l'orbite intérieure. Taille de 20 à 40 px selon la racine carrée des viewers, sans afficher le chiffre. Petit point rouge live posé sur la planète, fixe (pas de pulsation pendant l'intro). Pas de nom pendant le mouvement, pour ne rien donner à lire qui bouge. On n'attend jamais une photo : si elle n'est pas arrivée, l'initiale reste. La légende devient « Tes chaînes en direct à l'ouverture de cette page. »
- **Poussière d'étoiles** (les deux cas) : décor, aucune signification. Environ 180 points dans la variante Three.js, 60 dans la variante S, tons `map-link` et `star-gold` entre 20 et 60 % d'opacité, sans scintillement.

**Titre « Observer » : pourquoi ce choix.**

- **Révélation par masque horizontal** : elle évoque le balayage d'un instrument d'observation et laisse les lettres nettes à chaque image. Un fondu seul ferait passer le titre par un gris peu lisible ; un flou (refusé le 25/11) ou un brouillage de lettres serait du spectacle.
- **Un mot court** : « Observer » invite à observer la carte des streamers et se lit d'un coup d'œil dans un film de 4 s. Le nom vient ensuite, dans l'en-tête (validé le 25/11 ; logo retiré le 25/11).
- **Sobre** : pas d'Orbitron (refusé le 25/11), pas de capitales espacées (règle du libellé en clair), pas de lueur ni d'ombre portée sur le texte. Lueurs maîtrisées (`DESIGN.md` §7) : pendant l'intro, seule l'atmosphère des planètes et de l'astre central brille, en lueur ambiante. La seule lueur vive de la séquence est celle du bouton principal, à la fin.

**Bouton « Passer l'intro ».**

- **Place** : en bas à droite, à 24 px des bords (16 px sous 640 px). Bouton secondaire de `DESIGN.md` (orbite, filet), fond opaque pour que la galaxie ne passe jamais dessous ; 36 px de haut, 44 px sur mobile, comme les boutons de l'accueil.
- **Visible** de 0 s à 3,7 s, puis effacé en 0,2 s.
- **Ce qu'il fait** : saute à l'image finale (fondu d'opacité de 0,2 s, sans déplacement), retire le calque et marque l'intro comme vue. La page d'accueil reste ouverte : passer l'intro n'est pas entrer dans le tableau de bord.
- **Échap** fait la même chose pendant l'intro. Un second Échap, sur la page d'accueil, la ferme comme aujourd'hui. Le premier Échap ne doit donc pas atteindre l'écouteur actuel de `landing.tsx`. Un clic n'importe où sur le calque passe aussi l'intro, comme dans un jeu.
- **Focus** : le bouton reçoit le focus à 0 s (Entrée et Espace le déclenchent) ; à la fin, le focus revient sur la page d'accueil comme aujourd'hui. Il porte `aria-keyshortcuts="Escape"`.

**`prefers-reduced-motion`.** Pas d'intro du tout. On affiche directement l'image fixe de la fin du plan 4 : la page d'accueil actuelle, avec l'illustration (ou la galaxie réelle, en image fixe) et le nom dans l'en-tête. Seul un fondu d'opacité de 0,2 s est permis, aucun déplacement ni rotation (l'illustration ne tourne déjà plus dans ce cas, `index.css`). Pas de bouton « Passer », puisqu'il n'y a rien à passer.

**Lecture unique.**

- Nouveau drapeau `to2-intro-seen`, posé quand l'intro se termine ou est passée.
- L'intro joue seulement si la page d'accueil s'affiche **et** que le drapeau est absent, ou si l'adresse contient `?accueil` (elle rejoue alors à chaque chargement avec `?accueil`).
- Jamais avec `?demo` (l'accueil ne s'y affiche pas). Le prototype `?intro` de B2 a été retiré en B3. Jamais quand on rouvre l'accueil par le lien de l'état vide de la Vue d'ensemble (`to2:landing`) : la personne y cherche l'explication, pas le film.
- Si le stockage est indisponible : pas d'intro (on ne rejoue pas le film à chaque visite).

**Variante S (SVG et CSS, sans Three.js).** Même séquence, mêmes durées, mêmes textes et même bouton. Ce qui change :

- **Inclinaison** : le disque est un SVG aplati par une échelle verticale (45 % → 100 %) au lieu d'une vraie perspective. On voit une ellipse qui s'ouvre en cercle ; pas de vraie profondeur.
- **Profondeur** : deux calques seulement (poussière lointaine et disque) qui grandissent à des vitesses différentes, au lieu d'une parallaxe continue.
- **Poussière** : 60 points au lieu de 180.
- **Animation** : seulement `transform` et `opacity`, en Web Animations API ou en keyframes CSS ; les traits se dessinent par `stroke-dashoffset`.
- **Planètes réelles** : `ChannelAvatar` posé en HTML au-dessus du SVG. C'est aussi ce que je propose pour la variante Three.js, car une photo Twitch chargée comme texture WebGL depuis `file://` risque d'être refusée (règle d'origine croisée), à vérifier en B2.
- **Poids ajouté** : quelques Ko, aucune bibliothèque. Elle suffit si les critères de B2 échouent ; on peut aussi la choisir d'emblée.

**Accessibilité et lisibilité.**

- **Contraste du titre** : lumière d'étoile sur un fond qui, dans la zone du titre, n'est jamais plus clair que la coupole (#121217). Pour ça, la galaxie passe à 30 % d'opacité et le voile `map-veil` est posé derrière le titre. Contraste ≥ 15:1. Le titre ne passe jamais sur l'astre central à pleine intensité : sur le violet profond, la lumière d'étoile tomberait sous 4,5:1.
- **Contraste du bouton** : lumière d'étoile sur orbite opaque, ≥ 15:1, quel que soit le décor derrière. Anneau de focus violet de 3 px, comme partout.
- **Lisible à tout moment** : pendant le masque, les lettres déjà révélées sont à pleine opacité (pas de lettre à moitié transparente) ; pendant le plan 4, « Observer » s'efface sans bouger et le nom apparaît à 14 px dans l'en-tête, comme aujourd'hui.
- **Pas de clignotement** : aucun éclair, aucune variation de luminosité plus de trois fois par seconde (WCAG 2.3.1).
- **Lecteurs d'écran** : le calque de l'intro est `aria-hidden` ; seul « Passer l'intro » est annoncé. La page d'accueil garde son rôle de dialogue et son nom (« Accueil de Twitch Overlap »).
- **Clavier** : tout se fait sans souris (Échap, ou Entrée sur « Passer l'intro »).

**Décisions de l'utilisateur (25/11).**

1. **Durée** : 4,0 s au total, qui est aussi le maximum. Découpage : 0,3 + 1,4 + 0,8 + 1,0 + 0,5 s (tableau ci-dessus).
2. **Titre** : le mot « Observer » (plan 3), qui s'efface au plan 4 pendant que l'en-tête affiche « Twitch Overlap » (validé le 25/11).
3. **Seulement les chaînes en direct** : jamais de chaîne hors ligne dans la galaxie ; sans chaîne en direct, le cas illustré. Plafond de 12 planètes, de 20 à 40 px.
4. **Phrase d'accroche avant le nom** : non retenue (aucun plan supplémentaire).

**Choix à trancher pour B2.**

| | Three.js | Variante S (SVG et CSS) |
|---|---|---|
| Ce qui change visuellement | Profondeur réelle et parallaxe continue | Inclinaison simulée du disque (échelle verticale), deux calques seulement |
| Poids ajouté à `twitch-overlap.html` | Ordre de grandeur à mesurer, quelques centaines de Ko | Quelques Ko, aucune bibliothèque |
| Risque sous `file://` | Réel : chargement du moteur et des textures (photos Twitch refusées par l'origine croisée), à vérifier | Aucun |
| Risque de fluidité pendant le chargement du tableau de bord | Réel : le rendu WebGL se dispute le fil principal avec le chargement | Faible : seulement `transform` et `opacity` |
| Effort | Une session Sonnet high | Une session de prototype plus longue (réglage fin de l'illusion de profondeur) |
| Recommandation | Il serait raisonnable de commencer par la variante S pour la livraison, et de n'ouvrir Three.js que si la capture de la variante S paraît plate. | |

**Critères go/no-go de B2** (à confirmer par toi) : poids ajouté au HTML unique mesuré et écrit (ordre de grandeur à tenir : quelques centaines de Ko, Three.js allégé par import ciblé) ; 60 images par seconde sur ton PC ; chargement correct depuis `file://` ; intro passable en un clic ou à la touche Échap ; une seule lecture par navigateur (`to2-landing-seen`). **Abandon** : poids ou fluidité hors critère, on garde une animation en SVG et CSS (variante S, sans Three.js).

**Spline** : sert à maquetter la scène. Elle n'entre dans la version livrée que si le chargement sans service externe depuis `file://` est démontré à B2 ; c'est un critère de réussite, pas un doute sur ses conseils.

### Chantier C · Carte des migrations (onglet Flux, M, 2 à 3 sessions, dès le 8/12)

| Tâche | Fichiers | Modèle, effort | Vérification |
|---|---|---|---|
| C0. Prototype isolé sur les journées déjà agrégées (mode démo, sans SQL) : disposition des chaînes du Sankey, arcs animés par journée, curseur de date. Mesure la lisibilité avec 2 à 3 journées puis 14 | `app/src/components/flows/` (page de démo seulement) | Opus 5.5, high (c'est une décision de lisibilité) | Capture Playwright sur `npm run dev` |
| C1. Fonction SQL additive `flows_by_day(code, d0, d1)` : passages par jour et par paire, top N, avec part organique et raid. Dans `schema.sql`, rejouable (`create or replace`), derrière `board_ok()` comme les autres | `schema.sql`, `app/src/legacy/legacy.js` (appel RPC, événement `legacy:flows` enrichi) | Sonnet 5.5, high | Test sur la base dans une transaction annulée, avec le bon code et un mauvais code (0 ligne) |
| C2. Composant React « carte des migrations » avec curseur de date, à côté du Sankey (le Sankey reste pour la période) | `app/src/components/flows/flows-map.tsx`, ancien écran Flux (retiré en 2.0.9) | Sonnet 5.5, high | `npm run build`, Playwright `?demo=flows` |

**Statut (26/11)** :
- C0 : prototype isolé livré (démo `?demo=flows-map`), verdict partiel : lisible, pas encore prouvé sur les vraies données.
- C1 : fonction SQL `flows_by_day` et appel dans l'onglet Flux livrés (PR #53). Testée en transaction annulée : mauvais code → 0 ligne. Fonction présente en base et identique à `schema.sql` (vérifié le 26/11). Reste à voir l'onglet Flux avec le bon code.
- C2 : livré (PR #53). Carte masquée tant que `byDay` est absent, Sankey inchangé.

**Variante tuyaux (25/11)** : si le prototype C0 réussit en tuyaux, les trajets A→B→C deviennent une étape C3, après C2 : une tâche de nuit (Sonnet high, `schema.sql` rejouable, testée en transaction annulée) qui calcule, à partir des passages bruts de la veille, les trajets à deux sauts par jour et les garde dans une table agrégée. Sans cette table, on ne montre que des paires, jamais un parcours. Les planètes des nœuds réutilisent `ChannelAvatar` (déjà en planète dès 20 px). Décision prise le 25/11 : `DESIGN.md` l. 321 ne réserve plus l'atmosphère à la Carte ; le ciel étoilé la remplace sur toutes les pages. Les tuyaux peuvent donc être dessinés dans Flux, à condition de passer le critère de lisibilité du prototype.

**Statut C3 (26/11) : abandonné.** Le prototype tuyaux (`?demo=paths`) ne se lit pas : les tuyaux d'un même pivot se superposent et se croisent, et les arcs de C2 restent plus clairs. Le calcul à deux sauts (table `daily_paths`, tests en transaction annulée) n'est pas livré : pas de SQL en production pour ce point. Le travail est gardé sur la branche locale `archive/c3-trajets-deux-sauts` (commit `855717e`), non fusionnée.

Critère de fin : la carte se lit sans survol sur 14 journées, chaque arc donne son nombre de viewers uniques et la part organique, et le libellé dit « viewers actifs qui écrivent, par jour ». **Abandon** : si, sur 14 journées, la carte ne dit rien de plus que le Sankey, on ne la livre pas et on garde le Sankey.

### Chantier D · Hébergement et comptes clients (L, dormant)

Ne se lance qu'après un premier contrat signé, sur ce qui est validé à l'étape 1 de `VALIDATION-AGENCES.md`. Décisions prises le 25/11 :

1. **Base commune avec droits**, sur un plan Supabase payant (augmentation des capacités du compte). Droits par client via RLS. Le palier se choisit selon `COUTS-CLIENTS.md` §5.
2. **Le secret Twitch reste chez l'opérateur**, qui est seul responsable des données. Le client ne reçoit qu'un accès au tableau de bord.
3. **Collecte 24 h/24 : conseil sur les dépenses.** Une seule collecte pour l'union des chaînes de tous les clients, dimensionnée selon `COUTS-CLIENTS.md`. Le serveur reste à chiffrer sur deux ou trois offres avant tout choix.

Étapes, si les trois décisions sont prises :
- D0. Cadre juridique (RGPD, conditions Twitch sur le stockage et la redistribution) validé par un juriste. Bloquant avant tout client payant (§12).
- D1. Collecteur sur serveur, en ligne, avec sauvegarde et alerte de panne. Sonnet high, testé sur une base de test.
- D2. Tableau de bord publié sur un site, derrière une connexion par compte. La clé publique ne doit plus lire toutes les tables (§12, blocages). Opus high pour l'architecture des droits, Sonnet high pour l'implémentation.
- D3. Création d'un compte client avec accès en lecture seule, testé avec un compte de démonstration.

**Critère d'abandon** : si le juriste ne valide pas la base commune, on passe à une base par client, plus lente à monter mais sans droits partagés. Le conseil de coûts est tenu dans `COUTS-CLIENTS.md` : à chaque nouveau client, on remplit le questionnaire de son §6 avant de chiffrer.

### Chantier E · Redéfinir les planètes (proposé le 26/11 ; livré le 27/11 par R5 et la 2.0.7 : voir « Planètes : ce qui reste »)

**Aujourd'hui** : disque rond de la couleur de la chaîne, un motif tiré du nom (bandes, cratères ou taches), l'initiale au centre, un anneau sur les 3 chaînes les plus fortes de la vue. Sur la Carte, ce disque est posé en médaillon sur une sphère à facettes. La photo de profil n'apparaît plus.

**E0, réponses de l'utilisateur (26/11)**
- Priorités : l'absence de la photo et les textures.
- Photo : posée comme un pin's accroché à la planète.
- Forme et texture : seulement pour varier les modèles de la Carte, elles ne portent aucune donnée.
- Références : `C:\Users\User\Desktop\hugo\SCREEN\Mood design` (hors dépôt, images d'autrui : s'en inspirer, ne pas les copier ni les versionner).

**Décisions de l'utilisateur (26/11, second message)**, elles remplacent la lecture « jouet 3D » :
- **Style de référence : low-poly** (`low 2.jpg`), sans détails extérieurs (ni arbres ni maisons).
- **La planète Twitch suit le même style.**
- **Taille d'une planète = viewers sur le live en ce moment.** À changer : aujourd'hui, viewers actifs de la période (`liveR`, `legacy.js` ; légendes de `map.tsx`).
- **Périodes de la Carte à clarifier** : on s'y perd.

**Constats dans le code** : les planètes des chaînes ont déjà une sphère à facettes, mais le médaillon peint en cache les deux tiers du rayon ; la planète Twitch est une icosphère low-poly lisse. La période choisit les chaînes affichées, la taille, l'étoile, l'épaisseur des liens, les groupes, les lueurs de passage et le filtre de jeu ; les signaux du direct (ondes, comètes, pastilles) ne la suivent pas. Au 26/11, avec une rétention de 1 à 2 jours, « 7 jours », « 30 jours » et « Tout » montraient la même chose. Depuis, le détail minute est gardé 7 jours (présences 1 jour).

**Règle des deux temps, validée par l'utilisateur (26/11)** : la planète dit le présent (taille = viewers en direct, hors live = petite et éteinte) ; les liens disent la relation, calculée sur tout le détail disponible, sans sélecteur de période sur la Carte, avec la date de début écrite dans la légende. Conséquence : l'étoile d'un système n'est plus forcément la plus grosse planète.

**Couleurs, décidé (26/11)** : chaque planète est teintée de la couleur de sa chaîne. La variété vient des formes et des reliefs.

**Contrainte** : sur la Carte, une planète fait environ 22 à 48 px de diamètre hors zoom : peu de facettes, de gros reliefs, un pin's lisible. L'écart de taille est à élargir maintenant qu'il porte les viewers en direct.

| Tâche | Fichiers | Modèle, effort | Vérification |
|---|---|---|---|
| E0. Cadrer avec l'utilisateur : références, ce qui gêne, ce que forme et texture doivent dire (identité seule, ou une donnée avec légende) | `IDEES.md` | session | Réponses écrites |
| E1. Prototype isolé (`?demo=planets`) : modèles low-poly (silhouette et relief variés), pin's photo avec images factices, planète Twitch du même style, à 22, 30, 48 et 100 px | page de démo neuve dans `app/src/dev/` | Opus 5.5, high (décision de design) | Captures, choix de l'utilisateur |
| E2. Appliquer la piste retenue partout | `app/src/lib/planet.ts`, `index.css`, `channel-avatar.tsx`, `planetSvg` et `av()` dans `legacy.js`, `DESIGN.md` | Sonnet 5.5, high | Build, `/verifier`, Carte dense testée dans un vrai navigateur |
| E3. **Fait le 27/11 (2.0.7)**. Taille = viewers en direct et périodes de la Carte (validé le 26/11 ; sélecteur retiré de la Carte seulement) | `legacy.js` (`liveR`, `renderMap`), `map.tsx`, `menu.tsx`, `DESIGN.md` | Sonnet 5.5, high | Build, `/verifier`, légende relue |

Critère de réussite : on reconnaît la chaîne sans lire son nom à 40 px, et la Carte reste fluide avec toutes les chaînes. Chargement correct depuis `file://`, initiale en repli si la photo manque. **Abandon** : si la photo est illisible sous 20 px, ce format garde la planète peinte ; si la Carte saccade, la photo reste hors de la Carte.

### Coût estimé

4 à 6 sessions au total : 1 Opus (B1), 3 à 4 Sonnet, 1 sous-agent d'une critique de mouvement. Le chantier A passe d'abord (peu cher, visible tout de suite).

### Ce que je propose de ne pas faire

- Ne pas passer la Carte en Three.js maintenant : ta décision d'aujourd'hui fait de Three.js un complément, pas un remplaçant. La question se reposera si l'intro prouve un gain de rendu.
- Ne pas afficher de noms de chaînes ou de chiffres inventés dans l'intro : si aucune donnée réelle n'est disponible à la première visite, l'intro montre la galaxie illustrée.

**Prochaine action** : cadrer le chantier E (E0), et regarder l'onglet Flux avec le bon code (`SUIVI.md` §0).

### Clarification et réorganisation des onglets (05/12/2026 ; **livrée le 08/12, 2.0.52**)

**Bilan (08/12)** : estimé M (environ 2 sessions, Sonnet). Réel : une session, 3 agents Sonnet (T1 high, environ 150 000 tokens ; T2 medium, environ 90 000 ; T3 high, environ 166 000), plus le contrôle. Estimation tenue. Écarts au plan : paires en personnes-jours (7 j, 30 j, Tout) déplacées dans « En commun » au lieu d'être perdues ; note de *Par jeu* ramenée à 8 jeux (limite déjà dans `legacy.js`) ; une ligne de `legacy.js` pour ouvrir *Chat* depuis un lien ; recommandations de raid toujours affichées hors direct avec leur message, comme avant. Ménage fait le 08/12 (« oui ménage ») : `recoup.tsx` supprimé, `ChannelCard` retirée.

Objectif : supprimer les doublons entre onglets, alléger les pages les plus longues (*Vue d'ensemble* et *Par chaîne*) et donner un foyer unique à chaque donnée. Plan validé par l'utilisateur le 05/12/2026, **planifié à la suite du lot D9** :

| Onglet | Décisions retenues | Fichiers principaux |
|---|---|---|
| **Carte** | Inchangée. | `app/src/components/map/map.tsx` |
| **Vue d'ensemble** | • `HeroLive` : garder le direct seul, **renvoyer le bandeau des raids vers *Audiences*** ;<br>• **Fusionner `LiveNow` (« En ce moment ») et `Les chaînes`** : **mini-cartes pour les chaînes en direct** + **liste simple pour les hors-ligne** (le détail complet reste dans *Par chaîne*) ;<br>• **Retirer `Recoupements`** (`Recoup`) de la *Vue d'ensemble* (foyer unique dans *Audiences*) ;<br>• Garder `Activité`, `Jour par jour`, `Courbes`, `Participation`, `Classements`, `Rythme` et `Extra` (replié). | `app/src/components/overview/overview.tsx`, `hero.tsx`, `live-now.tsx`, `channel-card.tsx`, `recoup.tsx` |
| **Audiences** | Réordonner la page et **ajuster le sous-titre** (mentionner les raids) :<br>1. `Répartition (Spread)` ;<br>2. **Tous les raids mis en avant** (avec le bandeau déroulant des derniers raids) ;<br>3. **Carte des migrations en format horizontal** ;<br>4. **Liste / tableau des trajets** juste en dessous ;<br>5. **En commun** (Filtre + Matrice + Paires proches) **en fin de page**. | `app/src/components/audiences/audiences.tsx`, `commun.tsx`, `trajets.tsx`, `app/src/components/flows/flows-map.tsx`, `app/src/App.tsx` |
| **Rosters** | Inchangé. | `app/src/components/rosters/rosters.tsx` |
| **Par chaîne** | • Garder Sélecteur + Hero + Live du jour, Courbes, Activité par heure + Jeux streamés, Historique & Fidélité ;<br>• **Compacter les KPIs** (`Kpis` + `MoreKpis`) ;<br>• **Remplacer `Talk`** (types de messages & ambiance) par un **lien vers *Chat* pré-sélectionné sur la chaîne** (`data-chat`) ;<br>• **Enlever le tableau `Changements de jeu`** (`Switches`) et le remplacer par un **lien vers *Par jeu*** ;<br>• **Regrouper les 3 blocs Raids** en **un seul bloc « Raids »** (Échanges + Bilan, et Recommandations uniquement quand la chaîne est en direct, comme aujourd'hui) ;<br>• **Mettre en avant et améliorer visuellement `Son univers` + `Écrivent aussi chez`**. | `app/src/components/channel/channel.tsx`, `more.tsx`, `raids.tsx`, `raid-bilan.tsx`, `universe.tsx` |
| **Par jeu** | Garder `Catégories` et `Quand une chaîne passe sur ce jeu` ; **limiter `Chevauchement entre jeux` au Top 10 jeux**. | `app/src/components/game/game.tsx` |
| **Chat** | Inchangé (foyer unique des types de messages, ambiance, emotes, mots et comparaison). | `app/src/components/chat/chat.tsx` |
| **Clip** | Inchangé. | `app/src/components/clip/clip.tsx` |
| **Réglages** | Inchangé, sauf **replier `Elles ont raidé tes chaînes` (`RaidSuggestions`) dans le bloc « Chaînes suivies »**. | `app/src/components/settings/settings.tsx`, `raid-suggestions.tsx` |

## Écartées

| Idée | Raison | Décision ou donnée citée |
|---|---|---|
| Système OSOS : second orchestrateur, 8 skills, 7 agents, registre, graphe et journaux en fichiers à part, phases OSOS-01 à 06, Agent Teams | Doublonne l'orchestrateur et les skills, crée un second suivi, coûte plus qu'il ne rapporte. Perdu : un routage formalisé et des expertises isolées | 05/12, utilisateur ; 26/11 (un seul agent, un seul suivi) |
| Sponsors, deals, brand safety, démographie | On ne collecte pas ces données | 25/11, `SUIVI.md` §11 |
| Découverte pour marques | Produit multi-utilisateurs | 25/11, `SUIVI.md` §11 |
| Prédiction à 90 jours | Pas assez d'historique pour la tenir | 25/11, `SUIVI.md` §11 |
| Réseau de tuyaux A→B→C (C3) | Prototype illisible | 26/11, `SUIVI.md` §16 |
| Tout fusionner dans la Vue d'ensemble | Page surchargée | 27/11, `IDEES.md` |
| Raids de toute la plateforme | Non collectés | 27/11, `IDEES.md` |
| Machine à énergie pour les messages par minute | Écartée par l'utilisateur | 27/11, `IDEES.md` |
| Mode « agence » | Rejoint la Client View, abandonnée (rosters côté serveur et authentification) | 25/11, `SUIVI.md` §11 |
| Passer la Carte en Three.js maintenant | Le moteur impératif de `legacy.js` reste ; Three.js en complément | 25/11, `IDEES.md` |
| Sixième forme de planète, à anneau | Confusion avec l'anneau du top 3 | 27/11, `SUIVI.md` §0 |
| Deux modes Agence et Streamer ; indice de santé du chat | Écartés | 29/11, `SUIVI.md` §0 |
| Bibliothèque d'assets Blender comme chantier à part ; anneaux de croissance et lunes de collabs ; mascotte qui suit les parcours (proposé le 05/12, à confirmer) | Décor sans usage, ou donnée non mesurée | 05/12, « Campagne design » |

## Bilans de chantier (estimé et réel)

| Chantier | Sessions estimées | Sessions réelles | Modèles | Ce que ça a apporté |
|---|---|---|---|---|
| CC2 · Control Center relié au travail (09/12) | 1 (M) | 1 | 1 agent Sonnet 5.5 medium, environ 180 000 tokens d'agent, environ 6 min | Journal des PR, versions et notes de lot sans ressaisie ; statuts changés par un outil qui refuse les valeurs et preuves manquantes. Estimation tenue. À juger à l'usage |
| L7 · rétention et stockage, partie code (09/12) | 1 (M) | 1 | 2 agents Sonnet 5.5 high, environ 330 000 tokens d'agent, environ 5 min chacun | Défauts uniques, alerte juste, script des index prêt. Ne libère aucun Mo tant que le script n'est pas lancé ; solution durable ouverte. Estimation tenue |
| L2 · test de fumée (09/12) | 1 (S) | 1 | 1 agent Sonnet 5.5 medium, environ 160 000 tokens d'agent, environ 10 min | Le défaut des planètes de la PR #185 serait détecté avant fusion, si le test est lancé. Estimation tenue |
| L3 · robustesse du collecteur (09/12) | 1 (M) | 1, longue | 1 agent Sonnet 5.5 high repris deux fois, environ 300 000 tokens d'agent, environ 40 min | Un lot refusé ne bloque plus l'envoi, attente bornée, double écoute et sel protégés. Plus long que prévu : limite d'âge ajoutée au contrôle, puis recherche d'un échec intermittent non élucidé |
| A · Planète partout | 1 | non relevé | | Planètes dans l'info-bulle et les légendes (#51), puis peintes (#55) |
| B · Intro d'accueil | 3 | non relevé | | Intro de 4 s (#52), gardée comme prototype (26/11) |
| F · Gérer les chaînes suivies | 1 | 1 (avec la réparation 2.0.1) | Sonnet 5.5 | Liste entière, retrait, ajout en bloc, résultats avec viewers et langue (#71) |
| G · Suggestions d'après les raids | 1 à 2 | 1 | Sonnet 5.5 | 96 chaînes proposées sur la base (26/11, 4 jours de raids) ; à juger : combien sont réellement ajoutées. Doublons de raids découverts au passage |
| C · Carte des migrations | 2 à 3 | non relevé | | Passages par jour dans Flux (#53), à juger vers le 8/12 |
| R0 · Raids invisibles | moins d'1 | moins d'1 | Sonnet 5.5, dans la session | Raids de nouveau affichés (2.0.4) ; légendes fausses de Flux corrigées au passage |
| Vue d'ensemble sur les rollups (2.0.29, 2.0.30) | non noté | non relevé (deux commits locaux ; coût réel à compléter par la session qui les a faits) | Sonnet (modèle exact non relevé) | Activité et Participation sur 7 j, 30 j, Tout depuis les rollups ; **à juger sur les vraies données après le rejeu de `schema.sql`** (démo seule vérifiée) |
| R1 · Audit des calculs | 1 | moins d'1 | Sonnet 5.5, dans la session (Opus prévu) | `CALCULS.md` : heures environ ×3, fenêtres différentes sous « Tout », raids dominant les interactions, trois comptages des migrations |
| R1 corr · Calculs corrigés | 1 à 2 | 1 | Sonnet 5.5, dans la session | Tableau de bord 2.0.5 ; fidélité du chat corrigée ensuite (2.0.6, `schema.sql`) |
| R1 bis · Carte en direct | 1 | 1 | Sonnet 5.5, dans la session | La Carte dit le présent (2.0.7) ; E3 du chantier E est fait au passage. À juger sur les vraies données |
| R3 · Audiences et Vue d'ensemble | 2 | 1, coupée une fois par la limite de 5 h | 1 agent Opus 5.5 (maquette), 5 agents Sonnet 5.5 (SQL, Audiences, Vue d'ensemble, documentation, correction), environ 1,7 million de tokens d'agents | 2.0.9 : un onglet au lieu de deux, activité par jour avec viewers et actifs séparés, « En ce moment ». À juger sur les vraies données. Découverts au passage : chaînes retirées encore comptées (corrigé), `schema.sql` en échec sur base neuve (noté) |
| R5 · Prototype des planètes | 1 à 2 | 1 | 1 agent Opus 5.5 high en deux passes, environ 570 000 tokens d'agent, aucun crédit Higgsfield | Trois pistes sous les critères, B retenue ; puis photo qui remplit la planète (B1, B2, B3), 126 à 205 Ko, fluidité au moins égale aux planètes actuelles. Photo peu utile à 22 px. Application inchangée |
| R5 · Intégration des planètes | 1 (M) | 1 | 1 agent Sonnet 5.5 high, environ 360 000 tokens d'agent, aucun crédit | Estimation tenue. 100 planètes : 18 à 21 i/s avant, 83 après (médiane, photos fictives) ; 5e centile à 33 à 41 i/s |
| Lot 5 · chrome de la Carte (2.0.32) | 1 (M) | 1 | 1 agent Sonnet 5.5 high, environ 406 000 tokens d'agent, environ 20 min, aucun crédit | Statut sur une ligne, commandes groupées, fiche compacte, légende repliable sur la carte, commandes sous la carte sur téléphone ; page mobile qui ne défile plus. Couture du ciel non traitée (à part) ; validé et fusionné le 04/12 (PR #155) |
| Police de titres (Varsity puis Quantico Bold, 2.0.33) | 1 (M) | 3 passages d'agent le 04/12 | Sonnet 5.5 medium : prototype (environ 265 000 tokens), couleurs inversées (environ 25 000 de plus), intégration (environ 185 000) ; aucun crédit | Titres sous licence libre, crénage corrigé, 133 Ko contre 190. Estimation trop basse : les rendus Blender allongent chaque passage. Validé et fusionné le 04/12 (PR #157) |
| Lot 4b · Vue d'ensemble sur téléphone (2.0.34) | 1 (M) | 1 | 1 agent Sonnet 5.5 medium, environ 230 000 tokens d'agent, environ 12 min, aucun crédit | Page à 390 px raccourcie de 10 894 à 6 534 px, sauts et replis ; bouton des analyses de nouveau lisible. Estimation tenue. Validé et fusionné le 04/12 (PR #160) |
| Rollups A, B, C, couture du ciel et lot M (2.0.35 à 2.0.38, 04/12) | 4 sessions Sonnet prévues pour les rollups, M à part, couture S | 1 session, 5 agents l'un après l'autre | Sonnet 5.5 : A high (environ 215 000 tokens d'agent), B high (300 000), C medium (200 000), couture high (205 000), M high (215 000) ; environ 55 min d'agents ; aucune part d'Opus | En-tête de période cohérent, modération en rollup (SQL non appliqué), paires en personnes-jours, couture corrigée, `schema.sql` aligné sur la sécurité en base. Trouvé : réussite annoncée à tort sur mauvais code. Rien de vu sur vraies données ; PR à fusionner par l'utilisateur |
| Clôture du dossier C2 (04/12) | 1 (S) | 1 | 1 agent Sonnet 5.5 medium pour `SUIVI.md` §0 (environ 170 000 tokens, environ 4 min), le reste dans la session | Rappel de démarrage de nouveau lisible (§0 de 70 695 à environ 4 500 octets) ; deux outils retirés, Playwright fixé, Supabase inventorié |
| D2 · composants communs (2.0.44, 05/12) | non noté par lot | maquettes (coût non relevé) puis 1 agent d'application | Application : 1 agent Sonnet 5.5 high (medium prévu), environ 456 000 tokens d'agent, environ 37 min | Cartes, états et badge de direct unifiés en variante A ; validé par l'utilisateur. Trop large pour un seul agent : découper D3 à D6 plus finement |
| D3 · Par chaîne (2.0.45, 05/12) | non noté par lot | 1 agent de maquettes puis 1 agent d'application | Opus 5.5 high (maquettes, environ 193 000 tokens, environ 18 min) ; Sonnet 5.5 medium (application, environ 223 000 tokens, environ 18 min) | Page à 390 px repliée de 8 675 à 3 552 px, liens « Aller à » sur ordinateur, listes classées. Fusionné le 05/12 (#178) ; à juger sur les vraies données |
| D5 et complément D3 (2.0.46, 05/12) | non noté par lot | 1 passage | 1 agent Sonnet 5.5 medium, environ 314 000 tokens, environ 33 min | Bas de la Vue d'ensemble à la charte, « Aller à » corrigé. À juger sur les vraies données |
| D4 · Audiences et Rosters (2.0.47 et 2.0.48, 05/12) | non noté par lot | 2 agents l'un après l'autre | Sonnet 5.5 high : écran environ 298 000 tokens, environ 22 min ; graphique et PDF environ 304 000 tokens, environ 24 min | Découpage en deux tenu. Graphique à l'écran et dans les deux PDF ; une page en plus sur certains rapports. À juger sur les vraies données |
| D6 · pages secondaires et planète endormie (2.0.49, 05/12) | non noté par lot | 2 agents l'un après l'autre | Sonnet 5.5 medium : pages environ 318 000 tokens, environ 33 min ; planète environ 125 000 tokens, environ 3 min | D4 et D5 validés. Par jeu, Chat, Clip, Réglages à la charte, planètes hors ligne endormies. À juger sur les vraies données |
| Lot B en production et contrôle de nuit (05/12) | non noté | dans la session | Orchestrateur seul | Modération par jour en base, sans écart avec le détail. Écriture refusée à l'agent : trois allers-retours avec l'utilisateur pour le script et le remplissage |
| Audit OSOS-00 et nouveau plan (05/12) | non noté | dans la session | Sonnet 5.5 ; 1 agent de lecture de documentation (environ 139 000 tokens) | Système écarté ; étude statistique S1 à S5 ; dépôt public confirmé voulu |
