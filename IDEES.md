# Boîte à idées

Dépose ici tes idées en vrac, sans te censurer : une ligne chacune. L'orchestrateur les range, les évalue (plus-value sur 25, coût S, M ou L, verdict) et en tire un plan. Méthode et règles : `.claude/agents/orchestrateur.md`, section « Idées et plans » (fusion du skill `contremaitre` le 26/11). Décisions déjà prises : `SUIVI.md` §4 et §5.

**Archive** : les sections terminées ou dépassées (campagne design, B3D, plan du 27/11, textes du 29/11, anciens chantiers A à G, tableaux d'évaluation, lignes « En vrac » traitées) sont dans `archives/idees-historique.md` depuis le 09/12/2026 (lot L4). Historique seulement.

## En vrac

- 2026-12-10 · **Chat partagé de Twitch** (constat du prototype des Faits marquants ; **évalué et planifié le 11/12, voir « Plan en cours », chantier « Chat partagé »**) : quand plusieurs chaînes partagent leur chat, les mêmes personnes sont comptées partout. Le 08/12, 3 250 des 3 276 viewers actifs de littlebigwhale, dfg, florence et ultia ont écrit sur les quatre chaînes ; sur la semaine, 19 paires-jours dépassent 80 % de viewers en commun. Gonfle les passages, les recoupements, les liens de la Carte et les recommandations de Ma Constellation. Rien n'est corrigé.
- 2026-12-09 · « J'ai réfléchi un peu plus de mon côté et j'en ai tiré de vraies conclusions […] je souhaite qu'on [prenne] cette nouvelle direction pour la suite du projet » (PDF « Documentation Complète — Overlap », 11 pages) → Référentiel maître : cible grand public passionné, 4 piliers (Faits marquants, Ma Constellation, Partager cette vue, Time-Machine), Deep Space + verre sombre, Carte en accueil, 9 pages annotées (reprend A1). Évalué ci-dessous (R1) ; adopté (D9-13 à D9-20). Choix de l'utilisateur : le grand public **s'ajoute** aux agences ; site public **plus tard** ; **Y2K retirée en entier**, base neuve. Pièce : `overlap-archives/atelier-design-2026-12-09/entrees-utilisateur/referentiel-maitre-2026-12-09.pdf`.
- 2026-12-09 · Vue d'ensemble, deux refontes proposées par l'utilisateur : (1) remplacer la Hero Card par une barre d'outils compacte (titre et date à gauche, Période et Langue en menus déroulants à droite, ambiance cosmique portée par le fond global) ; (2) KPI en grille Bento asymétrique (Pic de viewers simultanés et Viewers actifs uniques en grand avec sparkline ou badge `+X %`, les autres en compact ; phrases explicatives et avertissement du collecteur déplacés dans des infobulles au survol) → évaluée ci-dessous (« Évaluées », 09/12) : (1) prototype d'abord, (2) écartée telle quelle.
- 2026-12-09 · Vue d'ensemble en « scène plein viewport » : fond cosmique et visualisation centrale (système planétaire, galaxie d'overlaps, flux) sur 100 % de l'écran ; Hero Card remplacée par une barre flottante en verre sombre (titre, badge `20/100 live`, Période et Langue en menus, bouton Zen) ; indicateurs en panneaux latéraux flottants et rétractables (chiffre, sparkline, détails en infobulles) ; Jour par jour, Graphique/Tableau et détails par chaîne dans un tiroir inférieur → évaluée ci-dessous (V2) : écartée.
- 2026-12-09 · « J'aimerais qu'on revoie mes refus et mes décisions [de design], car je ne suis pas satisfait de l'aspect de l'interface actuelle » → **Atelier design** (choix de l'utilisateur, 09/12). Ce qui déplaît (les quatre cochés) : trop dense et trop de texte ; hiérarchie floue des chiffres ; pas assez immersif ni vivant ; rendu des cartes et des boîtes. Plan : (1) l'utilisateur annote les captures de l'état actuel (page par page) et donne 3 à 5 références ; (2) 2 ou 3 variantes de la Vue d'ensemble en prototype isolé (Opus high), choix à l'écran ; (3) une seule PR qui met à jour `SUIVI.md` §4 et `DESIGN.md` avec les refus levés ou gardés. Aucun refus n'est levé avant l'étape 3 ; V1 et V2 (« Évaluées ») y sont absorbées. L6a peut partir avant ; L6c et L6d attendent l'atelier (mêmes composants). **Étape 1 faite le 09/12 (L6a fusionné, PR #209)** : annotations des 9 pages, dossier de références et maquette de la Carte reçus ; évaluation dans « Évaluées », section A1. Pièces d'origine : `overlap-archives/atelier-design-2026-12-09/entrees-utilisateur/`.
- 2026-12-09 · Vercel : « je voulais voir si je pouvais relier l'application dans Vercel pour plus tard si jamais c'est intéressant » → Le projet Vercel `overlap` (compte de l'utilisateur) génère une préversion à chaque PR. Piste d'hébergement du tableau de bord pour le chantier D (dormant, après un premier contrat) : à évaluer plus tard (préversions publiques ou non, domaine, protection par mot de passe). Rien à faire maintenant. `SUIVI.md` disait « rien n'est déployé » : les préversions Vercel sont une exception.
- 2026-12-09 · « lot4b-mobile : on peut le garder pour un chantier qui s'occupera des visuels mobiles » → Chantier futur « visuels mobiles » (à évaluer : valeur, coût, verdict). Le worktree et la branche `lot4b-mobile` sont gardés ; ils ont 3 commits propres (Vue d'ensemble sur téléphone, lot 4b, tableau de bord 2.0.34, dont le contenu est en grande partie dans `main`) et un dossier non suivi `captures-c0/lot4b/`. Voir aussi les restes mobiles du `SUIVI.md` §0 (« Restes de D4 à D6 »)./
Seules les entrées encore ouvertes sont gardées ici ; les autres sont dans l'archive.

- 2026-12-05 · « Pourras-tu regarder comment optimiser les rêquetes de journals car je dépasse les limites supabase » → Réduire les journaux Supabase (produits par chaque requête, ou lus). Analyse statique : tableau de bord ouvert, 14 requêtes au moins par minute (environ 20 000 par jour) ; collecteur, environ 4 400 par jour au moins. Valeur 3, cohérence 4, faisabilité 5, risque 3 (synchro de `legacy.js`, collecteur) : **18/25, coût S à M**. **Compteur connu le 05/12 (capture) : journaux lus, 142,67 Go sur 100** : alléger la synchro n'y changerait presque rien, donc **pas de chantier de code**. Aucun code du dépôt ne lit les journaux ; les lectures par les sessions Claude de ce PC n'expliquent pas les pics (0 appel `query_logs` les 23/11, 02/12 et 05/12). Hypothèse : pages du Studio Supabase ou autre accès ; test en cours (Studio fermé 24 h). Ne pas appeler `query_logs` sans accord. **05/12 : accès de Perplexity et ChatGPT à Supabase révoqués par l'utilisateur** ; leur part dans les pics n'est pas établie, à juger sur le graphique des 06 et 07/12.
- 2026-12-05 · D2, sur les erreurs sans bouton : « plus tard » → Ajouter « Réessayer » aux erreurs qui n'en ont pas (historique, comparaison, rythme, lives, fidélité, jour par jour, rosters) ; c'est un changement de comportement, hors liste de la campagne design (coût S, à évaluer après elle).
- 2026-12-02 · Encadré « asymétrie » de la maquette d'Audiences (exemple xari / etoiles : 6,8 % contre 4,3 %, mêmes 134 personnes, cases cerclées) → « pas maintenant » (utilisateur, 02/12). Il demanderait de choisir une paire réelle d'après les données (contenu nouveau) ; la matrice, elle, reste directionnelle et sa note l'explique déjà. À reprendre seulement si une refonte d'Audiences revient.
- 2026-11-25 · « Plus tard, l'application sera à télécharger ou consultable sur un site. Après la création d'un contrat, je donne accès à un compte que je prédéfinis avec le client ID et le secret. Le collecteur tourne 24 h/24 en ligne, et la base Supabase reste identique. » → (Hébergement du collecteur et du tableau de bord, comptes par client. Reprend la Client View abandonnée le 24/11 et l'étape 3 du §12.)
- 2026-11-27 · Review, Flux : « Bilan par chaîne en carte à collectionner (TCG) animée. » → (Fiche résumé d'un streamer.)
- 2026-11-27 · Review, Par chaîne : « « Où vont ses viewers » et « d'où ils viennent » réservés à l'abonnement agences et streamers. » → (Fonction payante.)
- 2026-11-27 · Review, Par jeu : « Modèles 3D de planètes pour les jeux ; une carte des jeux, taille selon les viewers de la catégorie ; retirer « Trouver des streamers ». » → (Carte des jeux.)
- 2026-11-27 · Review, Chat : « Animation de remplissage à la place des tableaux ; types de messages et ambiance par chaîne dans « Par chaîne » ; podium des 3 emotes. » → (Chat lisible.)
- 2026-11-27 · Review, Réglages : « Source des données visible seulement par moi ; trouver la limite de chaînes suivies et l'afficher. » → (Réglages pour futurs utilisateurs.)
- 2026-11-28 · Vitrine puis application (résumé de la demande) : un site vitrine qui affiche les données analysées ; le collecteur tourne sur un VPS ; une application pour les clients qui paieront. Vitrine avant l'app. → (Vitrine publique en lecture seule sur Supabase, agrégats seulement. À confirmer : le VPS écrit dans Supabase, sans second canal vers le site. L'app payante est la ligne « Application en ligne 24 h/24 », après un premier contrat.)
- 2026-11-29 · « On garde l'idée de mascotte et carte à collectionner de côté pour le moment. J'aimerais que la mascotte devienne en quelque sorte l'identité de mon application. » → (Mascotte d'identité de l'application ; mise de côté, comme la fiche à collectionner. La règle de tri de `PRODUCT.md` est validée.)
- 2026-11-29 · Constat au renommage : la page d'accueil dit « Anonyme par construction » et les rapports « Données anonymisées », alors que les pseudos hachés sont pseudonymisés (`SUIVI.md` §12). → (Corriger le libellé avant de montrer l'outil à une agence ; coût S.) **Partiellement fait** : le pied de page des rapports et l'encart du menu disent « Données pseudonymisées » (`CHANGELOG.md`) ; **la page d'accueil dit encore « Anonyme par construction »** (`app/src/components/landing/landing.tsx`, ligne 76, vérifié le 09/12) : à corriger avec L8 ou L4.
- 2026-11-29 · Créneaux : quand les chaînes voisines sont en live (évaluée le 29/11 : plus-value 19/25, coût M, « Planifier (8/12) » ; table `lives` depuis le 24/11 ; chaînes suivies seulement ; analyses de `ROADMAP-COMPLET.txt` §4 et §5 jamais évaluées). Non planifiée depuis ; à reprendre avec l'étude statistique ou les agences.

## Évaluées

### R1 · Référentiel maître « Deep Space » (09/12 ; adopté, D9-13 à D9-20)

Les parties II (9 pages) et III (références) reprennent l'atelier évalué en A1 ; A1 reste valable pour les pages, avec les décisions D9-15 à D9-18 à la place de ses « décisions à lever ». Nouveau : la cible, les 4 piliers, les jetons verrouillés, la Carte en accueil.

**Ce que le PDF remet en cause** (choix de l'utilisateur, accepté le 09/12) : cible « agences d'abord » (complétée, pas remplacée) ; charte Y2K, titres, logo, intro (retirés) ; « Carte en Three.js maintenant » écartée (devient : prototype isolé de la sphère) ; Vue d'ensemble comme onglet d'ouverture.

**Point non couvert par le PDF** : l'accès du public. Aujourd'hui l'outil est un fichier local, la base est fermée par le code du tableau, le collecteur tourne sur le PC, la base gratuite plafonne à 500 Mo. Un site public demande hébergement, collecteur 24 h/24, lecture sans code, revue de `CONFORMITE.md` (conditions de Twitch) et un coût sans revenu tant que les agences dorment. Décision : plus tard, chantier « ouverture publique » à évaluer avant la phase 3.

**Réserves d'honnêteté (D9-18)** : arcs entre deux chaînes, jamais vers Twitch ; pas de « taux d'overlap » d'une chaîne seule ; « des viewers actifs du chat », pas « de l'audience » ; notes qui changent la lecture visibles sur une ligne ; seuils calés sur les données ; ni emotes 7TV/BTTV/FFZ en images, ni « Équipe Esport », ni jauge des Mo.

| Élément | Valeur | Cohérence | Faisabilité | Risque | Plus-value /25 | Coût | Verdict |
|---|---|---|---|---|---|---|---|
| Carte en onglet d'ouverture | 4 | 5 | 5 | 4 | 22 | S | **Faire**, dans le lot du socle |
| Socle Deep Space (fond, verre, barre compacte, onglets, ⓘ cliquable, Bento) | 4 | 4 | 4 | 3 | 19 | L | **Prototype d'abord** (Vue d'ensemble) |
| B · Ma Constellation (1 à 3 chaînes, surbrillance, recommandations par recoupement) | 5 | 4 | 4 | 3 | 21 | M | **Faire** (phase 2) : `daily_overlap_matrix` suffit |
| C · Partager cette vue (image HD) | 3 | 3 | 4 | 4 | 17 | M | **Faire** (phase 3), après l'évaluation de l'ouverture publique |
| A · Faits marquants (`narrative_events`, bandeau, caméra) | 4 | 3 | 3 | 2 | 16 | L | **Prototype d'abord** : détecteur en lecture seule sur une semaine ; go si ≥ 3 vrais faits par jour et < 20 % de bruit |
| D · Time-Machine 24 h | 4 | 4 | 2 | 2 | 16 | L | **Planifier** (phase 4) : table horaire nouvelle, place en base à mesurer ; présences gardées 1 jour |
| Sphère de flux 3D | 4 | 3 | 2 | 1 | 14 | L | **Prototype isolé**, go/no-go (poids, 55 i/s à 100 planètes, `file://`, contraste) |
| Tables pré-calculées et Zod en chantier à part | 3 | 4 | 3 | 2 | 15 | L | **Écarter comme chantier** : chaque table arrive avec la fonction qui la demande |

### R2 · Ouverture publique (10/12)

Évaluation écrite demandée par D9-14 avant « Partager cette vue » (aucun code, aucune base, aucun déploiement). Détail, sources et calculs : `C:/Users/User/Documents/overlap-archives/ouverture-publique-2026-12-10/EVALUATION.md` (hors dépôt).

**Faits de départ.** Base 311,2 Mo sur 500 le 10/12 à 11:38 UTC (267,0 le 09/12 à 14:04 : ≈ +49 Mo par 24 h, dont +31 Mo d'index de `presence` revenus à deux fois leur taille malgré des jobs de nuit en `succeeded` ; le reste ≈ +13 Mo/j). Sur deux relevés : 400 Mo entre le 12 et le 17/12. **Dépassement des 500 Mo** (documentation Supabase, lue le 10/12) : pas de lecture seule (elle vient à 95 % du disque de 2 Go), mais des réponses « 402 » calculées sur la taille moyenne du mois : collecte et tableau bloqués si la moyenne dépasse. Collecteur sur le PC, pas 24 h/24. **Vercel** : rien dans le dépôt (ni fichier de réglages Vercel, ni dossier .vercel, ni action GitHub) : intégration configurée côté Vercel. Si son « Root Directory » est `app/`, chaque fusion sur `main` publie la **coquille vide** du tableau de bord (aucune URL ni clé dans `app/src` ; connexion dans le `localStorage`). D'après la documentation de Vercel, les adresses de production ne sont pas protégées par la protection standard, et le palier Hobby est réservé à un usage « personal or non-commercial » (conditions, §4). À vérifier par l'utilisateur dans le projet. Bouton « Partager » actuel (`share.tsx`) : copie un texte ; il calcule une adresse depuis `window.location` (en `file://`, le chemin local), non copiée aujourd'hui.

| Option | Public | Base | Twitch (contrat **non lu** : page illisible par l'outil, à vérifier) | Vie privée | Coût (estimations) | Effort | Réversible |
|---|---|---|---|---|---|---|---|
| A · privé + images HD composées en local | images sur X, Discord, Reddit | aucun accès, aucune charge | diffusion ponctuelle d'agrégats : risque le plus faible | aucune empreinte ; streamers nommés ; seuil ≥ 10 en commun | 0 € | 2 sessions Sonnet high (+ logo à part) | code oui ; image publiée non |
| B · site statique d'instantanés (script local → JSON → hébergeur statique) | site consultable, liens | aucun accès public ; une lecture d'agrégats par jour | publication durable d'analyses : question 5 de `CONFORMITE.md` §5 | liste blanche de champs ; page d'information et sortie du suivi | 0 € (Hobby si non commercial) ; serveur 4 à 8 €/mois si 24 h/24 ; domaine ≈ 10 à 15 €/an | 3 à 5 sessions | site oui ; copies non |
| C · site complet, lecture sans code | tableau de bord en ligne | `board_ok()` retiré : `presence`, `events`, `words` lisibles par tous | cas le plus exposé | empreintes publiques (recoupables, `CONFORMITE.md` §1) | Supabase Pro 25 $ + serveur : ≈ 35 à 45 $/mois | 4 à 6 sessions + juriste | non |
| D · API publique d'agrégats (fonctions `security definer` pour `anon`) | site en direct | tables fermées, mais base exposée sans limite de débit | comme B, en direct | comme B | gratuit puis Pro au premier trafic (5 Go sortants) | 3 à 4 sessions, `schema.sql` (N3) | oui ; données servies non |

| Option | Valeur | Cohérence | Faisabilité | Risque | Plus-value /25 | Coût | Verdict |
|---|---|---|---|---|---|---|---|
| **A · images seules** | 4 : pilier C sans rien ouvrir | 5 : D9-14 et vie privée tenus | 4 : données déjà chargées ; Carte en SVG sur canvas, photos en CORS ouvert | 4 : seuils et chat partagé à traiter | **21** | M par lot | **Faire** (phase 3, deux lots) |
| B · instantanés statiques | 4 : site et liens | 3 : contredit D9-14 tant qu'il n'est pas levé | 3 : script, page, publication, tâche planifiée ; collecte avec trous | 3 : streamers nommés en continu ; contrat non lu | **17** | L | **Planifier**, pas avant janvier 2027 : après A, contrat de Twitch lu, base stable sous 400 Mo, couverture affichable |
| C · site complet | 4 | 1 : contredit `CLAUDE.md` (`board_ok()`), `PRODUCT.md`, D9-14 | 2 : palier gratuit insuffisant, 24 h/24 requis | 0 : empreintes publiques, base partagée avec la collecte | **11** | L | **Écarter** : on perd un tableau en ligne interactif ; B en donne l'essentiel |
| D · API d'agrégats | 4 | 3 | 2 : fonctions nouvelles, pas de limite de débit | 2 : un abus ralentit la collecte | **15** | L | **Écarter** sur le palier gratuit ; à revoir si B ne suffit plus et qu'un palier payant est pris |

**Recommandation : A maintenant, B planifié sous conditions, C et D écartés.** « Partager cette vue » compose l'image en local à partir des données déjà chargées, sans lien ni donnée brute ; le site public attend le contrat de Twitch et une base stable. **Pour le lot suivant** : 3a Carte (constellation filtrée : SVG de `legacy.js` sur le fond de `galaxy.tsx` → PNG 2× ou 3×), 3b Rosters (Net Reach) et Comparateur (Versus) en mise en page dédiée, cartouche commun ; garde-fous dans le brief : ni URL, ni code, ni chemin local, ni métadonnée dans l'image ; paires sous 10 viewers en commun retirées ; paires au **chat partagé** (> 80 % en commun) exclues ou marquées, sinon l'image publie un chiffre faux ; vocabulaire D9-18 ; période, date et « données incomplètes » sur l'image ; aperçu avant téléchargement ; test qui cherche `supabase.co`, `file:` et le code dans le SVG produit. Branding : mot-symbole « Overlap » en texte, une constante, en attendant le logo Deep Space (D9-15) ; aucune marque Twitch dessinée. Le bouton texte actuel ne copie jamais `window.location`.

**Décisions à demander** (choix fermés) : (1) **accès du public** : (a) A seul, B réévalué en janvier *(recommandé)* ; (b) A, puis B dès les trois préalables remplis ; (c) A, puis D avec palier payant. (2) **contenu des images** : (a) noms et planètes avec photo de profil ; (b) noms, planètes de couleur sans photo *(recommandé tant que le guide de marque et le contrat ne sont pas lus)* ; (c) noms pour la sélection seulement, les autres anonymisées. (3) **projet Vercel « overlap »**, après vérification de ses réglages : (a) le garder tel quel ; (b) couper la production, garder les préversions *(recommandé)* ; (c) déconnecter le dépôt jusqu'à B.

**Décisions de l'utilisateur (10/12)** : (1) **A seul**, B réévalué en janvier ; (2) images avec **noms et planètes de couleur, sans photo de profil** ; (3) **déconnecter le dépôt du projet Vercel** jusqu'à B (action de l'utilisateur côté Vercel). Voir `SUIVI.md` §4, D10-1 à D10-3.

**Non vérifié** : texte du contrat de Twitch et guide de marque (non lus) ; réglages réels du projet Vercel ; trafic sortant d'une ouverture du tableau de bord (jamais mesuré) ; prix des serveurs et domaines ; cause du regonflement de l'index de `presence` ; aucun avis juridique.

### V1 · Vue d'ensemble : barre d'outils compacte et KPI en Bento (09/12)

État réel avant de juger (`hero.tsx`, `activity.tsx`, 2.0.57) : l'en-tête de la Vue d'ensemble porte déjà le titre et les filtres sous le titre, sur un ciel étoilé avec une composition Soft 3D (visible dès 1320 px) et un bloc « En direct » ; les KPI sont déjà en **deux groupes par source** (« Sur Twitch · nombre annoncé » : pic et chaînes passées en live ; « Dans le chat · viewers actifs » : actifs uniques, actifs dans 2 chats ou plus, messages), avec une tendance (`trend`) par carte quand elle existe. Les phrases sous les chiffres sont des **repères d'interprétation** (dates, filtre de langue, « tout le réseau collecté »), pas du texte décoratif.

**Partie 1 : barre d'outils à la place de la Hero Card**

| Critère | Note | Raison |
|---|---|---|
| Valeur | 3 | Libère de la hauteur sur la page où tout commence ; ne change pas une décision d'analyse. |
| Cohérence | 3 | Remet en cause un choix validé : propositions C0 du 02/12 (Vue d'ensemble « Mixed »), orbe du hero qui porte seul la lueur ambiante (`DESIGN.md` §7), titres en images (04/12). [ton choix] : tu l'acceptes ou non. |
| Faisabilité | 4 | React et CSS seulement, aucune donnée nouvelle. |
| Risque | 4 | Touche `App.tsx` (en-tête commun à tous les onglets) ; pas la Carte, pas `legacy.js`. |

**Plus-value 17/25, coût M. Verdict : Prototype d'abord** : c'est un choix de design, pas une retouche. Avant de coder : références demandées, 2 ou 3 variantes montrées à l'écran à 390 et 1440 px (Opus high), critère de réussite écrit (hauteur gagnée au-dessus de la première carte, filtres atteignables au clavier et au toucher, une seule interaction par filtre).
Point de vigilance : des **menus déroulants** pour Période et Langue ajoutent un clic là où le contrôle segmenté actuel en demande un seul ; à garder en segmenté pour 3 à 4 choix.

**Partie 2 : grille Bento et infobulles**

| Critère | Note | Raison |
|---|---|---|
| Valeur | 2 | La hiérarchie grand/petit est utile, mais le vrai gain (lire d'abord le pic et les actifs) se fait déjà par les deux groupes. |
| Cohérence | 2 | Met côte à côte, en « primaires », un chiffre **annoncé par Twitch** (pic) et un chiffre **compté dans le chat** (actifs uniques) : on perd la séparation par source de `CALCULS.md`. Cacher l'avertissement du collecteur (« le pic a pu être manqué, les totaux sont plus bas ») dans une infobulle va contre « honnête sur ce qu'on mesure ». |
| Faisabilité | 3 | Le badge de variation existe ; la sparkline demande une série par jour pour chaque indicateur, donc un nouvel événement `legacy:overview` (calcul dans `legacy.js`). |
| Risque | 3 | Nouvelle donnée à travers le pont legacy ; les infobulles au survol ne marchent ni au toucher ni au clavier, ce que l'état des lieux du 09/12 vient de relever comme défaut. |

**Plus-value 12/25, coût M à L. Verdict : Écarter tel quel.** On perd la possibilité de gros chiffres pour les deux indicateurs phares et la sparkline. Ce qui peut être repris dans le prototype de la partie 1 : tailles différentes **à l'intérieur de chaque groupe**, repères longs rangés dans le bouton « i » existant (`Hint`, accessible au clavier et au toucher), avertissement du collecteur et mention « Données incomplètes » **toujours visibles**. Sparkline : à replanifier seulement après S1 (séries par jour), si l'utilisateur la veut encore.

Ce qu'on ne fait pas : pas de changement de la Hero tant que le prototype n'est pas validé ; pas de lot avant la fin de L6a si les deux touchent `App.tsx` (même fichier, l'un après l'autre).

### A1 · Atelier design : annotations des 9 pages et dossier de références (09/12)

Entrées : le fichier d'annotations (9 pages, statut « validée pour atelier »), dossier de références, maquette de la Carte sphérique (image `.webp`, **pas un prototype** : aucune preuve de faisabilité, de poids ni de fluidité). Direction commune : fond « espace profond », surfaces en verre sombre (`backdrop-blur`, bordure 1 px), plus de titres arcade ni de Hero, barre supérieure compacte, KPI en Bento avec sparklines et odomètre, **3 onglets par page à la place du défilement**, sélecteur de chaîne avec recherche, explications déplacées dans des « ⓘ ».

**Décisions du §4 qu'il faut lever pour avancer (oui explicite de l'utilisateur, une par une)** : (1) flou derrière les cartes et verre translucide (refus du 25/11, panneaux « console » remplacés le 02/12) ; (2) fond « espace profond » sur toutes les pages (le refus vise le **canvas 3D** de la Carte sur les autres pages : ici, image ou CSS statique, pas de canvas) ; (3) titres Quantico laqués supprimés (décision du 04/12, la tienne) ; (4) Hero et Vue d'ensemble « Mixed » (C0, 02/12) ; (5) fond `#080918` : c'est un bleu nuit, proche de la **palette bleutée refusée le 25/11** ; les jetons du dépôt sont `--background` #09090b et `--deep-space` #171426 ; (6) lueurs : la « bordure spéculaire qui suit le curseur » et le « bloom » rompent la convention de `DESIGN.md` §7 (aucune lueur sur les données) ; (7) planètes : anneaux supprimés partout et planètes agrandies (R5 « B2 » du 27/11, « ne pas y toucher sans demande ») ; (8) moteur de la Carte : une sphère 3D en Three.js demande une décision à part (le moteur impératif de `legacy.js` reste la règle).

**Points que je ne suis pas tels quels, et pourquoi**
- **Notes « tout en ⓘ au survol »** : le survol n'existe ni au toucher ni au clavier (constat de l'état des lieux du 09/12), et certaines notes font l'honnêteté des chiffres (période couverte, « sans filtre de langue », « le collecteur n'a rien écouté : le pic a pu être manqué »). Règle proposée : une note qui change la lecture d'un chiffre reste visible, en **une ligne** ; le reste va dans un « ⓘ » qui s'ouvre au clic, au toucher et au clavier (composant `Hint` existant).
- **Carte sphérique** : la maquette montre des arcs « convergeant vers Twitch ». Dans la vraie Carte, les liens relient **deux chaînes** (ressemblance d'audience, épaisseur = communs ÷ la plus petite, `CALCULS.md`) ; Twitch au centre est un repère, pas une destination. Des arcs vers Twitch diraient des flux qui n'existent pas. La maquette affiche aussi « 87 % overlap » par chaîne : cette valeur n'existe pas pour une chaîne seule.
- **Podium d'emotes avec images 7TV, BTTV, FFZ** : la base ne garde que les **noms** d'emotes comptés par chaîne et par jour (30 jours). Les images demanderaient des appels à des services tiers (un par fournisseur, jeux d'emotes par chaîne) : dépendance et vie privée (`CONFORMITE.md`). Retenu : prototype limité aux emotes Twitch ; 7TV, BTTV et FFZ écartés pour l'instant.
- **Suggestion « Équipe Esport » (Rosters)** : aucune donnée de catégorie d'équipe ; retirée. « Top 5 FR » et « Duos fréquents » s'appuient sur la langue et les recoupements : gardées.
- **Jauge « Base 274/500 Mo » (Réglages)** : la taille de la base n'est pas lue par le tableau de bord (nouvelle RPC dans `schema.sql`, niveau N3) : écartée pour l'instant ; le reste de la page se fait sans.
- **Seuils (≥ 50 msg/min, ≥ 100 messages, ≥ 2 passages)** : à caler sur les données, pas à figer d'avance (lien avec S1 à S5).
- **Déplacer « Participation / Modération / Pub déclarée » de la Vue d'ensemble vers Chat** : accepté (réorganisation, aucun calcul changé) ; à faire dans le même lot que l'onglet Chat, sinon les tableaux disparaissent entre deux lots.
- **Onglets à la place du défilement** : accepté, avec un vrai composant d'onglets accessible (`radix-ui` est déjà là), lien direct vers un onglet, et PDF et rapports qui continuent de sortir **toutes** les sections.
- **Odomètre, sparkline au survol** : séries par jour à fournir par `legacy.js` (nouvel événement) ; `prefers-reduced-motion` coupe l'odomètre.

| Lot | Valeur | Cohérence | Faisabilité | Risque | Plus-value /25 | Coût | Verdict |
|---|---|---|---|---|---|---|---|
| **Socle** : fond, surfaces en verre, barre compacte, ⓘ cliquable, onglets, KPI Bento | 4 | 3 | 4 | 3 | 18 | L | **Prototype d'abord**, sur la Vue d'ensemble, après la levée des décisions 1 à 6 |
| **Vue d'ensemble** | 4 | 3 | 3 | 3 | 17 | L | Planifier après le socle |
| **Par chaîne** (8 écrans à 3 onglets, sélecteur à recherche) | 5 | 4 | 3 | 3 | 20 | L | Planifier après le socle (premier gain de lecture) |
| **Audiences** (3 onglets, migrations plein cadre, heatmap) | 4 | 4 | 3 | 3 | 18 | L | Planifier après le socle |
| **Carte, partie 2D** (fond, étiquettes décalées, planètes agrandies sans anneaux, fiche à 3 infos, ouverture en deux temps) | 4 | 4 | 4 | 2 | 18 | M | **Faire** après le socle (touche `legacy.js` et `map.tsx`, Sonnet high) |
| **Carte, sphère de flux 3D** | 4 | 2 | 2 | 1 | 13 | L | **Prototype d'abord**, isolé, go/no-go : poids dans le HTML unique, 55 images/s à 100 planètes, `file://`, contraste des étiquettes, sens des arcs inchangé |
| **Par jeu** (podium, Top 10, 3 onglets) | 3 | 4 | 4 | 4 | 18 | M | Faire après le socle |
| **Chat** (3 onglets, seuil de volume, tableaux venus de la Vue d'ensemble) | 3 | 4 | 3 | 4 | 17 | M | Faire après le socle, sans images d'emotes |
| **Clip** (KPI en tête, filtre anti-bruit, badges d'intensité) | 3 | 4 | 4 | 4 | 18 | S à M | Faire après le socle |
| **Rosters** (2 onglets, état vide actif) | 3 | 3 | 4 | 4 | 17 | M | Faire après le socle, sans « Équipe Esport » |
| **Réglages** (navigation latérale, danger isolé) | 2 | 4 | 3 | 3 | 14 | S à M | Planifier en fin de campagne, sans jauge de Mo |
| **Podium d'emotes en images** | 3 | 2 | 2 | 2 | 12 | M | Prototype limité aux emotes Twitch ; 7TV, BTTV, FFZ écartés |
| **Odomètre, bordure qui suit le curseur** | 2 | 3 | 4 | 4 | 15 | S | Planifier après le socle (décision 6 d'abord) |

**Plan, un chantier à la fois** (modèle d'après `SUIVI.md` §7)
1. **Décisions** (toi et moi, pas de code) : les 8 points ci-dessus, consignés dans `SUIVI.md` §4 et `DESIGN.md` en une PR. Critère de fin : chaque point porte « levé », « gardé » ou « levé sous condition ».
2. **Socle et prototype de la Vue d'ensemble** : tokens et fond (statique), surfaces en verre, barre compacte, `Hint` cliquable, composant d'onglets, KPI Bento ; Opus high pour la direction (2 variantes d'opacité du verre à l'écran), puis Sonnet high. Critères écrits : contraste ≥ 4,5:1 **mesuré au pire point du fond** sous chaque panneau ; premier écran avec KPI et « En direct » sans défilement à 1440×900 et 390×844 ; `prefers-reduced-motion` ; coût du flou mesuré sur un profil mobile ralenti ; poids du HTML ; onglet atteignable par lien. Abandon : si le contraste ne tient pas sur le verre, panneaux à fond opaque à 85 % sans flou.
3. **Vue d'ensemble complète** (avec le déplacement des tableaux vers Chat), puis **Carte 2D**, **Par chaîne**, **Audiences**, **Chat, Clip, Par jeu**, **Rosters et Réglages**. L6c et L6d se font dans ces lots, pas à part.
4. **Carte 3D** : prototype isolé, après les autres, go/no-go écrit.

Coût estimé : 12 à 15 sessions (environ 3 à 4 d'Opus pour les directions : socle, Par chaîne, Audiences, Carte 3D ; le reste en Sonnet high ou medium). Barème à corriger après le socle. Ce qu'on ne fait pas : images d'emotes tierces, « Équipe Esport », jauge de Mo, arcs vers Twitch, notes uniquement au survol, valeurs de seuil figées avant les données.

### V2 · Vue d'ensemble en scène plein viewport avec HUD flottant (09/12)

Elle reprend la barre d'outils et les infobulles de V1 (mêmes réserves), et y ajoute une scène plein écran, du verre sombre, des panneaux latéraux et un tiroir pour l'analyse.

**Conflit avec des décisions en vigueur** (`SUIVI.md` §4, ligne « Design » du 25/11, maintenue le 02/12 ; à ne pas reproposer sans l'utilisateur) : **flou derrière les cartes** refusé (le verre dépoli du HUD en est un) ; **ciel 3D de la Carte sur les autres pages** refusé (canvas trop lourd) ; **panneaux « console » translucides** remplacés par les cartes Y2K (C0, 02/12) ; **lueurs** limitées à une convention (`DESIGN.md` §7 : aucune lueur diffuse sur les données, le « bloom » demandé la rompt). [ton choix] : ces refus sont les tiens ; si tu veux les rouvrir, dis-le, je n'ai pas de raison de les lever seul.

| Critère | Note | Raison |
|---|---|---|
| Valeur | 2 | Fort effet visuel, mais la scène centrale reproduit la Carte, qui existe déjà comme onglet ; aucune décision d'analyse ne change. Cacher « Jour par jour » dans un tiroir rend le contenu central moins trouvable. |
| Cohérence | 1 | Contredit les refus ci-dessus, l'honnêteté de mesure (avertissement du collecteur en infobulle) et `DESIGN.md` §10 (mobile : corriger, pas de fonctions propres au téléphone). |
| Faisabilité | 2 | Données déjà là, mais un canvas plein écran, deux panneaux latéraux qui ne tiennent pas à 390 px, un tiroir et une scène à brancher sur le moteur de la Carte (`legacy.js`). |
| Risque | 1 | Poids dans le fichier HTML unique, performance sur téléphone, contraste 4,5:1 non garanti sur un fond animé et translucide, `prefers-reduced-motion`, moteur de la Carte. |

**Plus-value 8/25, coût L. Verdict : Écarter.** Ce qu'on perd en n'agissant pas : un effet de profondeur et une première impression plus forte, mais la Carte (l'onglet d'ouverture du groupe « Observatoire ») la donne déjà. À reprendre sans rouvrir de refus : le badge « N/100 live » à côté du titre (déjà dans le bloc « En direct », à ranger dans le prototype de V1). Piste à part, si le goût du « HUD » persiste : deux ou trois KPI en surimpression de la **Carte** (qui a déjà sa propre scène), en prototype isolé, critère go/no-go écrit (poids, images par seconde, contraste mesuré) ; à n'évaluer qu'à ta demande.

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

### Stockage durable (09/12)

**Choix fait le 09/12 : A puis B (voir plus bas).** Options préparées le 09/12. Base : 335 Mo sur 500 le 09/12 ; +8 à +13 Mo par jour (400 Mo vers le 14 au 17/12, 500 Mo vers le 22 au 29/12 sans action ; trois mesures seulement). Tailles (D8) : `presence` 120 Mo dont 76 d'index ; `minutes` 70 ; `events` 41 dont 26 d'index ; `clips` 26 dont 19 d'index ; `words` 20 ; `chan_meta` 14 ; `snaps` 13 ; `daily_*` 6 Mo au total.

| Option | Effet | Durée de l'effet | Coût | Risque | Qui, autorisation |
|---|---|---|---|---|---|
| A · Lancer `scripts/reindex-index-gonfles.sql` (prêt, une instruction à la fois) | −60 à −70 Mo (estimation D8, non mesurée) ; repousse 400 Mo de 5 à 8 jours | Courte : index de presence 35 Mo (05/12, après reconstruction) → 76 Mo (09/12) | 0 | Faible ; le plan B bloque brièvement les écritures | L'utilisateur, SQL Editor, N3 base ; après la remesure du 11 ou 12/12 |
| B · Reconstruction automatique étendue : faire reconstruire par `cleanup()` les index de presence, events et clips (aujourd'hui seuls les index `*_rev` de plus de 16 Mo sont couverts, et aucun n'atteint ce seuil) ; supprimer le doublon `snaps_c_t_idx` (3 Mo) | Empêche le regonflement. Cause supposée, non mesurée : chaque envoi met `rev` à jour, donc toutes les entrées d'index de la ligne | Durable | 0 $ ; coût M (schema.sql, Sonnet high, essai PGlite) | Moyen : travail fait la nuit par la base ; rejeu de `schema.sql` sur « oui » | Orchestrateur + agent ; N3 code puis N3 base |
| C · Raccourcir les durées que D1 n'a pas fixées : clips 30 → 14 j (≈ −14 Mo), words 30 → 14 j (≈ −9 Mo), chan_meta 60 → 30 j (≈ −7 Mo). Estimations proportionnelles, non mesurées | Immédiat à la purge suivante. On perd l'historique plus ancien de ces tables | Durable | 0 ; durées en dur dans `cleanup()` : modification de `schema.sql` | Moyen : perte d'historique de clips, de mots, d'état de chaîne | L'utilisateur choisit ; N3 code et base |
| D · Palier Pro de Supabase (25 $/mois indicatif, 8 Go de base ; source tierce de `COUTS-CLIENTS.md` §3, à vérifier sur la page officielle) | Supprime la contrainte | Immédiat | ≈ 25 $/mois | Contredit « on paie ce qui sert un client » (`COUTS-CLIENTS.md` §1) : aucune valeur produit tant qu'il n'y a pas de client | L'utilisateur (compte) |
| Écartées | Compactage des rollups `daily_*` : 6 Mo au total, rien à gagner. Minutes à 7 jours (70 Mo) : c'est D1, non rouvert | | | | |

**L7b livré le 09/12 (PR #202), rien n'est appliqué en production. Ordre, par l'utilisateur :** (1) option A après la remesure du 11 ou 12/12 (`scripts/reindex-index-gonfles.sql`, une instruction à la fois) ; (2) rejeu de `schema.sql` en entier, sur « oui » (contrôle : `select rebuild_bloated_indexes(100000, 'snaps');` renvoie 0) ; (3) les quatre `cron.schedule` de `scripts/cron_rollup.sql` (quatre numéros de job), puis, le lendemain, la requête de vérification en commentaire du fichier : `status = succeeded`, **durée de presence à noter (la mesure manquante)** ; (4) `scripts/suppression-index-doublon.sql`, une instruction à la fois (indépendant des trois autres). Essai PGlite rejoué par l'orchestrateur : index de presence gonflés ramenés de 72 à 2,5 Mo, second appel = 0, erreur d'un index sans effet sur les autres, droits refusés à `anon` et `authenticated`. **Non vérifié** : durée réelle du blocage d'écriture sur 76 Mo, verrous réels, `pg_cron`, la cause supposée (gonflement des index, non mesurée). Écart à la demande initiale, voulu : un job par table (le verrou d'un `reindex` dure jusqu'à la fin de la transaction). **Choix de l'utilisateur (09/12) : A puis B** ; B devient le lot « L7b », placé juste après L10 (avant L9) à cause de l'échéance du 14/12. C et D restent en réserve. Recommandation d'origine de l'orchestrateur : A le 11 ou 12/12 après la remesure, puis B avant que le gain de A ne se reperde ; C seulement si la remesure après A et B dépasse encore +5 Mo/j ; D en filet seulement si 400 Mo est atteint avant la mise en production de B. **Non vérifié** : le comportement de Supabase en cas de dépassement des 500 Mo du palier gratuit (risque : base en lecture seule, donc collecte à l'arrêt) est à vérifier sur la page officielle.

**Mise en production commune L7b + L8 (un seul rejeu de `schema.sql`), par l'utilisateur, dans cet ordre :** (0) remesure de la base le 11 ou 12/12, puis option A (script des index) ; (1) **longueur du code du tableau**, dans le dossier du collecteur : `(Get-Content .\config.json -Raw | ConvertFrom-Json).codeTableau.Length` (n'affiche que la longueur ; attendu : 16 ou plus ; sinon supprimer la ligne `codeTableau`, relancer le collecteur, puis coller le nouveau code dans le tableau) ; (2) `git pull` du dossier principal et redémarrage du collecteur (1.6.17 : arrondi, filtres de mots, code court gardé ; attendu : `collecteur.log` affiche 1.6.17) ; (3) rejeu de `schema.sql` en entier, sur « oui » (attendu : aucune erreur ; empreintes `md5(prosrc)` après : `set_board_code` 97f19e7f7023b339b0865760a6613830, `check_board_code` 23705c97d47403280acec9c9c3b5909a, `ingest` 5dc8f11423fb00e220cf34e96e739874, `purge_rare_words` eaeb4c5a068a819a3e559c29f6944e84, `purge_board_code_attempts` fbe6cf1c7a162d769374bea97fec9db0 ; avant : 3ef833679e662a55d0cb31ee91b14f27, 63ffd5534f2f58af6f7240f63a35468f, 54a2e6449fa1d28e16c56d7dcf53ba12, mesurées sur PGlite, à comparer à la production) ; (4) rattrapage `select public.purge_rare_words(3, 1);` (un nombre de lignes ; second appel = 0) ; (5) `scripts/cron_rollup.sql` : six jobs (quatre de L7b, `purge-rare-words` 05:00 UTC, `purge-board-attempts` 05:05 UTC) ; (6) `scripts/suppression-index-doublon.sql`, une instruction à la fois ; (7) le lendemain : `cron.job_run_details` en `succeeded`, durée du job de `presence` à noter. **Non vérifié** : `pg_cron`, droits Supabase réels, fuseau de `now()`, durée du rattrapage. **Restes de L8** : `record_board_code_attempt` garde « >=8 » (un code de 8 à 15 caractères déjà enregistré passe encore `add_channels`) ; les essais de lecture ne sont pas comptés (un code généré de 16 caractères = 96 bits) ; l'empreinte d'adresse reste non salée ; règle R6 (numéros de téléphone) non appliquée aux mots ; `legacy.js` (mode « Ce navigateur ») garde son ancien filtre de mots.

**État réel au 09/12, 13:48 UTC (relevé en base par l'orchestrateur, lecture seule) :** fait et vérifié : collecteur 1.6.17 en service (`collector_status.version`, dernière vue il y a 25 s) ; **rejeu PARTIEL** de `schema.sql` (extraction par script, octet pour octet, des seuls objets de L7b et L8 : `ingest`, `set_board_code`, `check_board_code`, `rebuild_bloated_indexes`, `purge_rare_words`, `purge_board_code_attempts` et leurs droits ; une transaction, validé d'abord sur PGlite) ; empreintes en production : `set_board_code` 97f19e7f…, `check_board_code` 23705c97…, `ingest` 5dc8f114…, `purge_rare_words` eaeb4c5a…, `purge_board_code_attempts` fbe6cf1c…, `rebuild_bloated_indexes` 422c828b…, `board_ok` inchangée ; droits conformes (`anon` n'exécute que `board_ok`). Les huit empreintes d'avant étaient celles attendues. Les présences gardent leurs millisecondes jusqu'à leur purge (273 407 sur 274 505 le 09/12 à 13:48) : seules les lignes reçues après le rejeu sont à la minute. **Restant** : étape (4) `purge_rare_words(3, 1)` (1 528 lignes de `words` avec mots rares), (5) les six jobs (seuls `daily-hll`, `daily-overlap-recovery` et `daily-overlap-rollup` existent), option A (index de `presence` : 43,0 + 11,4 + 8,4 + 7,7 + 5,2 = 75,7 Mo), (6) doublon `snaps_c_t_idx`. Base : 336,4 Mo. **Écart au plan écrit** : un rejeu partiel et non complet, parce qu'un rejeu complet aurait demandé de recopier 100 Ko de SQL par l'agent ; un rejeu complet de `schema.sql` reste possible et idempotent. Le contrôle de sécurité de l'environnement a refusé à l'agent le `git pull` du dossier principal (« Production Deploy ») et, un moment, une requête de vérification : l'utilisateur a lancé ces commandes lui-même.

**Mise à jour du 09/12, 14:04 UTC (relevé en base, lecture seule après chaque étape) :** tout est appliqué. Purge : plus aucune ligne de `words` avec mot rare (la purge a fait monter la base de 336,4 à 342,1 Mo en 11 minutes : anciennes versions de lignes, hypothèse non mesurée). Six jobs posés (neuf au total : `daily-hll`, `daily-overlap-recovery`, `daily-overlap-rollup`, quatre `daily-index-rebuild*`, `purge-rare-words`, `purge-board-attempts`). Doublon `snaps_c_t_idx` supprimé (contrôle : double la clé primaire, ni unique ni contrainte). Option A : 14 `reindex index concurrently`, un par appel, aucune erreur, aucun index invalide ni résiduel (`_ccnew`, `_ccold`). **Avant → après** : base **342,1 → 267,0 Mo** ; index de `presence` 75,8 → 30,2 Mo (`presence_pkey` 43,0 → 18,5) ; `events` 26,0 → 12,8 ; `clips` 19,4 → 6,2 ; `snaps` 4,9 après la suppression du doublon. Collecteur 1.6.17, dernière vue il y a 7 s. **Reste à lire demain après 05:10 UTC** : `select j.jobname, d.status, d.end_time - d.start_time as duree from cron.job_run_details d join cron.job j on j.jobid = d.jobid where j.jobname like 'daily-index-rebuild%' or j.jobname like 'purge-%' order by d.start_time desc limit 12;` (tout `succeeded`, durée du job de `presence` à noter : la mesure manquante) et la taille des index de `presence` (si elle repasse vers 45 Mo dans la semaine sans que le job la ramène, le seuil de 1,5 est trop haut). L'option A a été lancée par l'orchestrateur sur accord de l'utilisateur (« Tu peux le lancer »), par le connecteur, une instruction par appel.

## Plan en cours

### Chantier « Débit disque » (11/12 ; lancé par l'utilisateur le 11/12 : « lance IO-1 puis IO-2 »)

Mail Supabase du 11/12 : budget de débit disque en voie d'épuisement. Mesure en lecture seule (accord du 11/12) : `ingest` 94 % des écritures (mises à jour de `presence` et `ecoute` jamais « HOT », `rev` indexé) ; `period_reach` 50 Go de fichiers temporaires en 557 appels ; ménage horaire et tâches de nuit mineurs.

| Lot | Contenu | Note | Modèle, effort | Vérification | État |
|---|---|---|---|---|---|
| IO-1 | `period_reach` sans débordement sur disque (`schema.sql`, tableau de bord 2.5.2) | 21/25, S | Sonnet high | PGlite 120 jeux sans écart ; production en lecture seule : résultat identique, 0,29 s, 0 fichier temporaire | **En revue le 11/12** ; rejeu de la seule fonction sur « oui » |
| IO-2 | Présences, mots et clips retenus 5 min, écoute 1 min (collecteur 1.6.19) | 20/25, M | Sonnet high | `scripts/test-envois-retenus.mjs` (45 vérifications), `node --check`, deux copies | **En revue le 11/12** (collecteur 1.6.19 ; écoute retenue 1 min seulement, à cause du seuil de 3 min de `listenGaps` ; clips sans gain) ; estimation −58 % de présences envoyées, à mesurer |

### Chantier « Chat partagé » (11/12 ; choisi par l'utilisateur le 11/12)

Évaluation : valeur 5 (fausse les recoupements, cœur du produit, et ce qui est partagé en images), cohérence 5 (honnêteté de la mesure), faisabilité 4 (le collecteur lit déjà les tags IRC ; correction pour l'avenir seulement), risque 3 (collecteur, deux copies) : **22/25, coût M, verdict Faire**.

| Étape | Contenu | Modèle, effort | Vérification | État |
|---|---|---|---|---|
| 1 | Écoute IRC anonyme, sans base (`scripts/prototypes/chat-partage/ecoute.mjs`) ; critère : copies marquées par `source-room-id` et reliées à leur original | Sonnet high | écoute réelle | **Fait le 11/12** : 1er essai sans session ; 2e (15:16 UTC) : 297 copies sur 524 messages chez hiro_llol, toutes marquées, 155 personnes sur 252 en trop ; lien `source-id` → `id` invérifiable (chaînes d'origine non écoutées). Accepté par l'utilisateur **avec réserve** |
| 2 | Collecteur 1.6.18 (deux copies) : copie ignorée dans la chaîne qui la reçoit ; test en CI ; `CHANGELOG.md`, `CALCULS.md`, `DOCKER.md` | Sonnet high | `scripts/test-chat-partage.mjs` (25 cas), `node --check`, `verifier-version.mjs` | **Fait le 11/12** (PR #227, fusionnée) ; en service depuis le 11/12, 16:53 |
| 3 | Tableau de bord 2.5.1 : paires-jours d'avant le 12/12 à plus de 50 % en commun (plus petite chaîne ≥ 10) signalées « chat partagé probable », gardées dans les chiffres, retirées des recommandations de Ma Constellation (option B ; seuil de 50 % choisi par l'utilisateur le 11/12 après lecture seule N2 : 27 paires-jours sur 14 190 au-dessus de 50 %, 18 au-dessus de 80 %, plafond naturel vers 45 %) | Sonnet high | 73 tests, fumée, build, captures `overlap-archives/chat-partage-2026-12-11/` | **Fait le 11/12** (PR #228, fusionnée) ; vraies données non vues ; images partagées et PDF non regardés |

Coût réel des étapes 1 à 3 : 3 agents Sonnet high (estimé : 2 sessions Sonnet high, plus l'étape 3 estimée M : idem). Collecteur 1.6.18 en service depuis le 11/12, 16:53. **Chantier clos techniquement le 11/12** ; reste : vérification sur les vraies données (ATT-00) et, au prochain chat partagé repéré, confirmer le lien `source-id` → `id` avec le script d'écoute en ajoutant les chaînes d'origine. Apport : les recoupements à partir du 12/12 ne sont plus gonflés (jusqu'à 62 % de personnes en trop mesurés chez hiro_llol).

### Chantier « Deep Space » (09/12 ; D9-13 à D9-20 ; un lot à la fois, chacun sur « lance »)

| Phase | Lot | Modèle, effort | Vérification | Critère de fin ou d'abandon |
|---|---|---|---|---|
| 0 | Décisions consignées : `SUIVI.md`, `DESIGN.md` v2.0, `PRODUCT.md`, `IDEES.md`, registre | session + Sonnet medium (`DESIGN.md`) | relecture, ratios de contraste recalculés | **fait le 09/12** (cette PR) |
| 1 | **Fait le 09/12** (2.1.0, PR #213 ; palette des rapports 2.1.1, PR #214) : Socle + prototype de la Vue d'ensemble ; Carte en ouverture | Opus high (direction, 2 opacités de verre), puis Sonnet high | `/verifier`, contraste mesuré au pire point, 1440×900 et 390×844 sans défilement, `prefers-reduced-motion`, coût du flou, poids du HTML | abandon du verre si le contraste ne tient pas : repli opaque 85 % |
| 1 | Carte 2D (planètes agrandies, étiquettes, fiche à 3 infos, ouverture en deux temps) | Sonnet high (`legacy.js`, `map.tsx`) | `npm run fumee`, captures | **fait le 09/12** (2.1.2, PR #215) : 138 à 144 i/s à 100 planètes ; 3 passes Sonnet high (estimé : 1) |
| 1 | Pages : Par chaîne, Audiences, Chat (avec les tableaux venus de la Vue d'ensemble), Clip, Par jeu, Rosters, Réglages | Opus high pour Par chaîne et Audiences, Sonnet medium à high sinon | `/verifier` par page | **fait le 09/12** (2.1.3, PR #216, fusionné sur feu vert de l'utilisateur, choix par défaut gardés) : 7 pages en 5 agents (Opus high ×2, Sonnet high ×1, Sonnet medium ×2 ; estimé : idem), PDF de roster complet |
| 2 | Ma Constellation | Sonnet high | démo + vraies données | **fait le 10/12** (2.2.0, PR #217) : calque de 1 à 3 chaînes (distinct de « Ma sélection »), recommandations lues dans `daily_overlap_matrix` (seuil d'une journée à 10), 29 tests, fumée verte, 124 à 143 i/s à 100 planètes ; vraies données non vues ; 1 agent Sonnet high (estimé : idem) |
| 2 | Faits marquants : prototype du détecteur (lecture seule) | Sonnet high | une semaine de données (accord N2) | **passage fait le 10/12** (accord N2 du 10/12 ; requêtes dans `scripts/prototypes/faits-marquants/`, rapport et échantillon de 30 faits dans `overlap-archives/faits-marquants-2026-12-10/`). Verdict proposé, **à confirmer par l'utilisateur sur l'échantillon** : raids go sous condition (≈ 3,3 vrais faits par jour, bruit ≈ 20 %, garde « hausse > 1,5 × le raid » à essayer) ; pics de chat go partiel (120 par jour : plafond à fixer) ; migrations no-go en l'état (chat partagé, parts > 100 %) ; changements de jeu en appoint seulement. **Verdict de l'utilisateur sur l'échantillon (10/12)** : migrations 1 vrai sur 8 et changements de jeu 2 sur 4 → **écartés** ; pics de chat 9 sur 10 ; raids 6 sur 8, les 2 bruits étant ceux de la garde. **Second passage (10/12, seuils fixés avant)** : raids avec la garde « hausse > 1,5 × le raid » → 4,4 faits par jour sur 12 jours, les 2 bruits écartés, les 6 vrais gardés (go proposé) ; pics avec ≥ 50 écrivains et 3 par jour au plus → 17 sur 21 sont des débuts de live et aucun des 9 vrais de l'échantillon 1 n'est retenu (no-go proposé sous cette forme ; piste : écarter les 15 premières minutes d'un live). **Verdict de l'utilisateur sur l'échantillon 2 (10/12)** : raids 8 vrais sur 8 → **go pour les raids** (4,4 faits par jour, critère tenu à eux seuls) ; pics plafonnés 1 sur 7, **un début de live n'est pas un fait marquant** (décision de l'utilisateur) → no-go sous cette forme. **Bandeau des raids (2.3.0) : fait le 10/12 (PR #221)** (choix de l'utilisateur ; 1 agent Sonnet high). 1 agent Sonnet high (estimé : idem) |
| 3 | Ouverture publique (évaluation), puis Partager cette vue | Opus high (évaluation), Sonnet medium | — | **Évaluation faite le 10/12** (R2, PR #222) : recommandé A (images HD composées en local, outil privé), B (site d'instantanés) planifié sous conditions, C et D écartés ; **décidé le 10/12** : A seul (B en janvier), images sans photo de profil, dépôt déconnecté de Vercel (D10-1 à D10-3). **Partager cette vue : fait le 10/12**, lot 3a Carte (2.4.0, PR #223) et lot 3b Rosters et Comparateur (2.5.0, PR #224), Sonnet high ×2 (estimé : idem). 1 agent Opus high (estimé : idem) |
| 3 bis | Sphère de flux 3D : prototype isolé | Opus high puis Sonnet high | go/no-go D9-16 | — |
| 4 | Time-Machine 24 h | Sonnet high (`schema.sql` : N3) | mesure de la place en base | rejeu `schema.sql` sur « oui » explicite |

Coût estimé : 20 à 28 sessions, dont 4 à 5 avec Opus. Ce qu'on ne fait pas : voir R1 (réserves). Les échéances de données (remesure de la base le 10/12, S2 avant ~22/01) passent avant un lot si elles tombent.

### Corrections de l'audit complet (08/12 ; décisions D1 à D8 au `SUIVI.md` §4 ; ordre validé le 09/12)

Audit du 08/12 : 28 constats (0 critique, 5 hautes, 17 moyennes, 6 basses). Synthèse et rapports hors dépôt : `C:/Users/User/Documents/overlap-archives/audit-2026-12-08/AUDIT-COMPLET.md` (détail de chaque lot, vérification, critère de fin et d'abandon). Un lot à la fois, chacun sur « lance ». **L'ordre ci-dessous a été validé par l'utilisateur le 09/12 et remplace celui du plan de l'audit** (la version d'origine est dans `archives/idees-historique.md`). Il se retrouve au `SUIVI.md` §0.

| Rang | Lot | Contenu | État au 09/12 | Modèle, effort | Autorisation |
|---|---|---|---|---|---|
| fait | L1 | Audiences indépendante de la Vue d'ensemble ; note « tout le réseau, sans filtre de langue » (2.0.54) | **Fait le 09/12** (PR #192) | Sonnet high | N3 code |
| fait | D8 | Séance de lecture seule sur la production : droits, politiques, fonctions, cron, tailles des tables | **Fait le 09/12** (rapport hors dépôt) | orchestrateur, skill `overlap-supabase-auditor` | N2 (accordé le 08/12) |
| fait | L2 | Test de fumée de la Carte et d'Audiences en démo (`npm run fumee`) | **Fait le 09/12** (PR #198) | Sonnet medium | N3 |
| fait | CC1, CC2 | Control Center : registre, règle d'état, contrôle de cohérence ; journal et `scripts/cc.mjs` | **Faits le 09/12** (PR #193, #195) | Sonnet medium | N3 |
| fait | L3 | Collecteur 1.6.16 (deux copies) : lot refusé mis de côté, `en-attente.json` plafonné, seconde instance qui s'arrête | **Fusionnée le 09/12** (PR #199, `40b88ec`) ; essayée sur fausse base seulement ; collecteur en service pas redémarré | Sonnet high | N3 ; pull et redémarrage par l'utilisateur |
| en attente | L7 | Rétention et stockage selon D1 | **Code fait le 09/12** (1.6.15, 2.0.56, PR #197). **Base en attente** : script des index (option A) à lancer par l'utilisateur ; option B = lot L7b ; stockage choisi le 09/12 (« Stockage durable (09/12) ») | Sonnet high | N3, base sur « oui » |
| 1 | L4 élargi | Documents : `SUIVI.md` sous 50 Ko, `IDEES.md` archivé, registre resynchronisé, faits faux de la documentation | Fait le 09/12 (PR #200) | Sonnet medium | N3 |
| 2 | L10 | Script de ménage git (branches et worktrees, D7 ; `b3d-9` et `lot4a-hero` gardés) ; **absorbe ATT-10 et le « Ménage » de l'ancien §0** | **Fait le 09/12** (PR #201) ; script lancé par l'utilisateur ; 13 branches archivées en tags `archive/*` | Sonnet medium | N3 ; suppression en masse par l'utilisateur |
| 2 bis | L7b | Stockage durable, option B choisie le 09/12 : `cleanup()` reconstruit aussi les index de `presence`, `events` et `clips` ; doublon `snaps_c_t_idx` supprimé (`schema.sql`, essai PGlite) | **Code livré le 09/12** (PR #202) ; rien n'est appliqué en production | Sonnet high | N3 code ; rejeu de `schema.sql` sur « oui » |
| 3 | L9 | CI GitHub Actions et protection de `main` (D6) | **CI livrée le 09/12** (PR #203) ; protection de `main` posée après la fusion | Sonnet medium | N3 |
| 4 | L8 élargi | Confidentialité D2 à D4 (horaires arrondis, `words` filtrée, code du tableau de 16 caractères) ; **absorbe** les garde-fous (ATT-05 : confirmation avant écriture Supabase, refus de lecture de `clients/**` et `collecteur/config.json`), le point « code du tableau, essais par la lecture non comptés », les faiblesses a, b, c de l'ancien `SUIVI.md` §6 bis (maintenant résumées au §6 bis) et le point de conformité de L7 (l'empreinte d'un viewer reste jusqu'à environ 2 jours avec `joursPresence` = 1, au-delà de la règle de 24 h de `CONFORMITE.md`) | **Code livré le 09/12** (PR #204, collecteur 1.6.17) ; rien n'est appliqué en base | Sonnet high | N3 ; base sur « oui » |
| 5 | L11 | Calculs et libellés (médiane, personnes-jours) ; passée de P3 à P2 | **Fait le 09/12** (PR #205, 2.0.57) ; médiane alignée sur la vraie médiane (décision du 09/12) | Sonnet high | N3 |
| repoussé | Agences | Voir « Chantier Agences » plus bas | **Repoussé le 09/12 jusqu'au début réel de la prospection** (décision de l'utilisateur) | | |
| 7 | S1 puis S2 | Étude statistique ; **S2 absorbe L12** (complétude des journées) ; S2 avant la purge de `ecoute` (vers le 22/01 si l'écoute date du 23/11 : déduit, non vérifié) | À faire | voir S1 à S5 | lecture seule sur accord (N2) |
| 8 | L5, L6, puis S3 à S5 | L5 synchro et code mort ; L6 accessibilité. **L5 n'est pas la réponse au dépassement des journaux Supabase** : le compteur dépassé est celui des journaux lus, pas de ceux produits par les requêtes du tableau de bord (voir « En vrac », 05/12) | À faire | Sonnet medium | N3 |
| dormant | Chantier D | Hébergement et comptes clients | Après un premier contrat | | |

En parallèle, à l'utilisateur : remesure de la base le 11 ou 12/12 (335 Mo le 09/12), script `scripts/reindex-index-gonfles.sql`, choix du stockage durable avant le 14/12, séance unique de verdict à l'écran sur les vraies données (ATT-01, ATT-02, ATT-03, ATT-09, DEC-CARTE, verdicts CC1 et CC2, L1 ; ligne ATT-00 du registre).

**Restes signalés par L4 (09/12), non traités** : `recoupData()` tourne encore dans `legacy.js` sans consommateur (avec L5) ; `app/scripts/planetes/planetes.py` et `app/src/dev/planetes/planetes.py` existent tous deux et diffèrent ; `app/src/dev/planetes/rendus/` n'est ignoré par aucun `.gitignore` alors que le document le dit « non versionné » ; le `CHANGELOG.md` 2.0.52 dit `channel-card.tsx` retirée alors que le fichier existe (seule `ChannelCard` l'est) ; la page d'accueil dit encore « Anonyme par construction » (`landing.tsx`, ligne 76 ; avec L8) ; la ligne « Conservation observée le 27/11 » de `CALCULS.md` est datée (à relire avec `SUIVI.md` §8).

**Coût estimé** : 12 à 14 sessions d'agent, presque tout en Sonnet, Opus en recours seulement. **On ne fait pas** : sel quotidien (§4), proxy du code, `@ts-check` de `legacy.js`, minification, correctifs Docker (rien n'est déployé).

### Suites de l'étude statistique (11/12 ; lancé par l'utilisateur : « les étapes a à d une par une »)

| Étape | Contenu | État |
|---|---|---|
| a · A10 | `kind_*` du 24 au 30/11 écrits en base (écriture N3, accord du 11/12) | **Fait le 11/12** (99,3 à 100 % des messages ; fonction contournée à cause d'une ligne de test) |
| b · A1 + A2 | Résumés quotidiens des événements et des followers (`schema.sql`, 2.5.3), correctif de `build_daily_participation` | **En revue le 11/12** ; rejeu en base sur « oui » avant le 17/01 pour les followers |
| c · S2 | Indice de confiance : couverture d'écoute par jour (requête R11 corrigée, `ETUDE-STATISTIQUE.md` §9), complétude, volume, fraîcheur | à faire, avant ~17/01 (purge d'`ecoute`) |
| d | Resynchronisation du registre (lignes en retard : D2, D3, D4, D6, D7, ATT-12, L6…) | à faire |

### Étude statistique S1 à S5 (ordre validé le 05/12 ; S1 ne dépend plus que de l'audit, qui est fait)

Ordre d'origine : design (fait), audit complet (fait le 08/12), puis étude statistique. **S1 dépend seulement de l'audit, fait ; elle ne dépend pas de la fin des lots L.** Un seul document « étude statistique », à la racine, créé à S1. Aucun nouvel agent ni skill. **S2 absorbe L12** (complétude des journées). **S4 absorbe P6** (petites chaînes : seuils adaptés à la taille, comparaison aux chaînes voisines ; jamais livré, aucune trace au `CHANGELOG.md` ; critère d'abandon de P6 gardé : chiffres trop bruités, écrire « pas assez de données »).

| Lot | Contenu | Modèle, effort | Vérification | Critère de fin | Abandon |
|---|---|---|---|---|---|
| S1 · inventaire | Matrice métrique, données requises, disponibles, limites, pour les chiffres actuels et les six thèmes (participation, fidélité, structure, croissance, interactions, résilience). Limite à écrire : seuls ceux qui écrivent sont vus | Sonnet 5.5 high, synthèse Opus 5.5 high | Chaque ligne a sa preuve ; base en direct seulement sur accord (lecture seule) | Chaque thème classé possible, partiel ou impossible, avec les données manquantes | Sans objet | **Fait le 11/12** (`ETUDE-STATISTIQUE.md` ; Sonnet high puis Opus high : relecture contradictoire, 52 preuves vérifiées, 14 corrigées ; thèmes : 1 possible, 1 possible pour le réseau, 3 partiels, 1 impossible en l'état ; 15 requêtes de lecture non lancées ; 11 arbitrages dont 3 urgents).
| S2 · indice de confiance | Règle par chiffre et période : couverture d'écoute, complétude, volume, fraîcheur (`ecoute`, `collector_status`, `daily_processing_status`) | Sonnet 5.5, high | Essai sur les trous connus (02/12, 15:09 à 17:53 ; 23 et 24/11 probablement gonflés), si les traces existent encore | Les cas connus sont signalés | Ils ne le sont pas : on affiche seulement la couverture |
| S3 · définitions | Pour les seuls thèmes faisables : formule, unité, fenêtre, population, exclusions, cas limites | Sonnet 5.5, high | Recalcul sur données d'essai ; `CALCULS.md` mis à jour quand un chiffre entre dans l'application | Chaque métrique reproductible | Données absentes : métrique retirée |
| S4 · robustesse | Sensibilité à la période, à la taille des chaînes et au volume ; revue contradictoire par un second agent | Sonnet 5.5 high, revue Opus 5.5 high | Seuils écrits avant les essais et validés par toi | Verdict par métrique | Classement instable : pas de classement affiché |
| S5 · restitution | Ce qui entre dans l'application, prototype d'abord ; un indice composite seulement si S4 tient et si tu le valides, pondérations choisies par toi | Opus 5.5 high (maquette), Sonnet 5.5 high | `/verifier` ; période, confiance et limites affichées | Maquette choisie par toi | Lecture trompeuse : rien n'est ajouté |

**Coût estimé** (fragile) : étude 5 à 8 sessions dont 2 ou 3 avec Opus ; le design et l'audit sont faits. **Calendrier** : l'étude déborde sur janvier, à côté de la prospection ; S1 sert l'argumentaire, le reste peut attendre.

**Risque assumé** : les données brutes sont purgées (présences au bout de 1 jour). Un agrégat que S1 jugerait nécessaire ne commencera son historique qu'à sa création.

**Hors plan** : système OSOS, CPI affiché, cohortes et détection automatique (à redater après S1). Les garde-fous ne sont plus « hors file » : L8 les absorbe (rang 4).

### Chantier « Agences » (09/12 ; **repoussé jusqu'au début réel de la prospection**, décision de l'utilisateur le 09/12)

Regroupe ce qui préparait la prospection et qui était dispersé (`SUIVI.md` §0 de l'ancien état, `VALIDATION-AGENCES.md`). Fin décembre à janvier. Un lot à la fois, sur « lance ».

| Élément | Contenu | État | Vérification |
|---|---|---|---|
| Rapport mensuel avec les analyses récentes | Intégrer au rapport mensuel (`scripts/rapport-mensuel.mjs`, aligné sur `app/src/components/rosters/roster-report.ts`) les analyses ajoutées depuis le 25/11 ; chaque nouvelle analyse se demande si elle y entre aussi | À faire | PDF relu avec l'utilisateur ; chiffres comparés à l'écran |
| Essai sur une vraie base | Lancer le rapport mensuel contre une vraie base (jamais fait : testé le 25/11 contre un faux serveur de données fictives seulement) | À faire | Lecture seule ; accord N2 |
| Rendez-vous de 3 à 5 agences | Selon `VALIDATION-AGENCES.md` (quoi montrer, déroulé, grille de suivi, critères de décision) ; ajouter les chaînes de l'agence et attendre 7 jours de données avant de montrer un rapport | À faire, par l'utilisateur | Grille de suivi remplie |
| Trajectoire à 30 jours | Tendance sur 30 jours dite comme une tendance (**pente, écart à la moyenne, jamais une prédiction**), à l'écran et dans le rapport mensuel. **Glissée de l'échéance du 23/12 à janvier le 09/12** : l'historique de 30 jours est à juger d'abord | À faire, janvier | Comparée aux rollups quotidiens ; texte sans « prédit » ni « garanti » |

Hors de ce chantier : projet Supabase d'un premier client (coût, RGPD, `COUTS-CLIENTS.md`), chantier D (dormant). **Abandon** : si les rendez-vous ne montrent aucune demande, on ne construit rien de plus (`SUIVI.md` §4, ligne « Produit »).

### Chantier D : hébergement et comptes clients (L, dormant, après un premier contrat)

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
| Sixième forme de planète, à anneau | Confusion avec l'anneau du top 3 | 27/11, ancien `SUIVI.md` §0 (archive) |
| Deux modes Agence et Streamer ; indice de santé du chat | Écartés | 29/11, ancien `SUIVI.md` §0 (archive) |
| Bibliothèque d'assets Blender comme chantier à part ; anneaux de croissance et lunes de collabs ; mascotte qui suit les parcours (proposé le 05/12, à confirmer) | Décor sans usage, ou donnée non mesurée | 05/12, « Campagne design » |
| Alphabet « bulle » pré-rendu (B3D-3) | L'utilisateur n'en retient aucun des deux essais (piste S, piste I) le 02/12 ; titres rendus entiers à la place (lettrage laqué, 2.0.28) | 02/12 et 03/12, chantier B3D (`archives/idees-historique.md`) |

## Bilans de chantier (estimé et réel)

| Chantier | Sessions estimées | Sessions réelles | Modèles | Ce que ça a apporté |
|---|---|---|---|---|
| L6a · accessibilité, structure et clavier (09/12) | 1 (S à M) | 1 | 1 agent Sonnet 5.5 medium (environ 122 000 tokens d'agent, environ 5 min), plus l'état des lieux : 2 agents Sonnet 5.5 medium (environ 240 000 tokens, environ 10 à 15 min) et 1 agent de captures (environ 63 000 tokens) | Lien d'évitement, `main` ciblable, `h1` de la Carte, zones défilantes au clavier avec leur nom, repli du focus (2.0.58, PR #209). Estimation juste. Écart de périmètre signalé et accepté : `lib/scroll-cue.ts` et un contexte `TableLabel`. L'état des lieux a retiré 4 constats de l'audit du 08/12 (zone de 24 px du bouton « Définition » par `::before`, contraste de « Générer un jeton », intro non Three.js, `100vh` mort) ; il a aussi conduit à l'atelier design (A1) |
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
