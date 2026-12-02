# Décisions d'Overlap ramenées au 02/12/2026


> **Mise à jour du 02/12 (orchestrateur)** : Q1 à Q5 sont toutes tranchées le 02/12 (Q1 recommandation suivie ; Q2 intro à refaire en Bubble 3D ; Q3 planètes R5 gardées, Y2K prototypée ensuite ; Q4 convention des lueurs dans `DESIGN.md` §7 ; Q5 barre d'état mobile et commandes de la Carte permises par `DESIGN.md` §10). Le texte du §4 de ce fichier a été appliqué à `SUIVI.md` avec les ajustements de rétention et de dates de lueur ; en cas d'écart, `SUIVI.md` fait foi.

**Audit de cohérence, en lecture seule.** Mandat de l'utilisateur du 02/12/2026 : remettre en question toutes ses décisions d'avant le 28/11/2026 pour que toutes les décisions correspondent à un même jour, le 02/12/2026. Rien n'a été modifié en dehors de ce fichier.

**Décisions récentes qui font foi** (aucune n'est rediscutée ici) : charte Y2K DREAMSCAPE (`DESIGN.md`, 30/11, v1.1 amendée le 02/12) ; rétention inchangée « 7 et 14 jours » (02/12) ; `recover_daily_processing(1)` (02/12) ; décisions C0 du 02/12 (T1 encres pour le clair ; T2 mobile : corriger les défauts sans fonctions propres au téléphone ; T3 cibles de 48 px pour l'action principale et sur mobile, 36 à 40 px pour les contrôles desktop ; T4 ciel étoilé partout, avec une bande sombre en tête des pages claires ; T5 barre latérale toujours sombre ; A1 Net Reach reste dans Rosters ; points O, A et C validés, `captures-c0/propositions/PROPOSITIONS.md:197`).

**Lecture retenue de « 7 et 14 jours »** : détail minute par minute gardé **7 jours** dans `config.json` (valeur relevée par `collector_status` le 30/11, `DOSSIER-A0…:25`), défaut du code **14 jours** (`collecteur.mjs:48`), sans passer à 3 jours (`SUIVI.md:16`, test R9). Valeurs en place le 30/11 : présences 1 j, minutes 7 j, événements 3 j, relevés 3 j. **À confirmer** : c'est une déduction, la phrase de l'utilisateur ne nomme pas les clés.

Sources lues : `SUIVI.md` (en entier, sauf le tableau des PR lu en partie), `DESIGN.md` (worktree, v1.1), `PRODUCT.md`, `PLAN-REFONTE-V2.md`, `CLAUDE.md`, `.claude/CLAUDE.md`, `app/CLAUDE.md`, `.claude/agents/orchestrateur.md`, `.claude/hooks/*.sh`, `IDEES.md` (« En vrac », « Évaluées », plans, « Écartées »), `CONFORMITE.md` (passages datés), `ART_DIRECTION.md` (extraits), `captures-c0/propositions/PROPOSITIONS.md` et `tokens.css` (extraits), `DOSSIER-A0…` (début), les 15 fichiers de mémoire. Les numéros de ligne renvoient au worktree `c0-captures` au 02/12. Les fichiers de mémoire sont cités par section, sans numéro de ligne.

---

## 1. Inventaire des décisions d'avant le 28/11, avec statut

Statuts : **M** maintenue, **R** remplacée (par quoi), **O** obsolète, **?** à reposer à l'utilisateur.

### 1.1 Produit et cible

| # | Date | Décision (formulation fidèle ou resserrée) | Source | Statut |
|---|---|---|---|---|
| P1 | 25/11 | Viser les agences et les talent managers ; valider la demande auprès de 3 à 5 agences avant de construire | `SUIVI.md:315-320` | M |
| P2 | 25/11 | Les streamers, des petits aux gros, sont une seconde cible, avec une lecture simplifiée pour les petits | `SUIVI.md:337-343` | M |
| P3 | 25/11 | Agences d'abord, en service (une base par client, rapport livré à la main) ; streamers ensuite, sur un service hébergé | `SUIVI.md:321`, `:351-352` | M |
| P4 | 25/11 | Multi-utilisateur seulement sur demande réelle ; le produit reste mono-utilisateur d'ici là | `SUIVI.md:322`, `PRODUCT.md:11`, `:46` | M. `PLAN-REFONTE-V2.md:125` le confirme (comptes hors périmètre de la refonte) |
| P5 | 25/11 | « Continuer à améliorer les fonctionnalités et les capacités d'analyse pendant 1 à 2 mois », puis la prospection fin décembre à janvier | `SUIVI.md:335`, `:67` | **?** La refonte Y2K (30/11), qui avance par lots, prend maintenant ce créneau |
| P6 | 25/11 | Gratuit ou payant : à décider avec la demande | `SUIVI.md:354` | M (reste ouvert) |
| P7 | 25/11 | Chantier D : base commune avec des droits, sur une offre Supabase payante ; secret Twitch chez l'opérateur ; collecteur 24 h/24 ; après un premier contrat | `SUIVI.md:402`, `IDEES.md:55` | M (en sommeil) |
| P8 | 24/11 | Client View abandonnée (il faudrait des rosters côté serveur et une authentification) | `SUIVI.md:182`, `:192` | M |
| P9 | 25/11 | Page d'accueil affichée une fois par navigateur, `?accueil` la rouvre | `SUIVI.md:216` | M (livrée) |
| P10 | 26/11 | Intro d'accueil « gardée en place, considérée comme un prototype » ; l'utilisateur apportera des inspirations | `SUIVI.md:198`, `IDEES.md:14` | **?** Elle a été conçue avant Y2K et joue déjà chez tout nouveau visiteur |
| P11 | non datée (avant le 28/11) | « Prototyper avant de toucher au code » pour tout changement visuel important | `PRODUCT.md:69` | M (`DESIGN.md:178` dit la même chose) |

### 1.2 Design et ambiance

| # | Date | Décision | Source | Statut |
|---|---|---|---|---|
| D1 | 25/11 | Le ciel étoilé porte l'atmosphère « sur toutes les pages sauf la Carte » (PR #44, `SKY_TABS`) | `SUIVI.md:193`, `:110`, `:138`, `:409`, `IDEES.md:96` | **R** : `DESIGN.md:95` (02/12), le ciel est partout, Carte comprise (elle garde le fond de son moteur), avec une bande sombre en tête des pages claires |
| D2 | 25/11 | « Deux niveaux de lueur » (vive pour l'action, ambiante pour l'ambiance) | `SUIVI.md:410`, mémoire `ambiance-spatiale-decisions` | **R** : retirée le 02/12 (`SUIVI.md:95`). Elle reste pourtant dans les maquettes validées, voir §3 point Q4 |
| D3 | avant le 25/11 | « Une lueur n'est jamais décorative » | `SUIVI.md:410` | O (remplacée par D2, puis par « glow maîtrisé », `DESIGN.md:113`) |
| D4 | 25/11 | Palette bleutée (#070A12) refusée ; « les jetons du `DESIGN.md` du dépôt restent la référence » | `SUIVI.md:408` | M. Les jetons de référence sont maintenant ceux de Y2K (`DESIGN.md` §4) |
| D5 | 25/11 | Police Orbitron refusée | `SUIVI.md:408`, `IDEES.md:351` | M. Y2K ne la demande pas : Bubble 3D pour la marque, Inter, Manrope ou Plus Jakarta Sans pour le reste |
| D6 | 25/11 | Pas de flou derrière les cartes | `SUIVI.md:408-409` | M. Les maquettes C0 validées n'utilisent pas de `backdrop-filter`. `ART_DIRECTION.md:91` (« HUDs en verre cosmique ») est à aligner |
| D7 | 25/11 | Couleurs d'alerte conservées | `SUIVI.md:408` | M (`DESIGN.md:83` : couleurs sémantiques conservées) |
| D8 | 25/11 | Ne pas réutiliser le ciel 3D de la Carte sur les autres pages (canvas trop lourd) | mémoire `ambiance-spatiale-decisions` (« Refusé ») | M (le ciel des autres pages reste en CSS) |
| D9 | 25/11 | Panneaux « console » (`shadow-console`, translucides à 85-90 %) | `SUIVI.md:409` | **R** : cartes Y2K, Dark Cosmic ou feuille Light Editorial (`DESIGN.md` §5 et §7, maquettes C0 du 02/12) |
| D10 | 25/11 | Les icônes des streamers sont toujours leur planète, dans toutes les analyses | `IDEES.md:9`, `:56` | M (Cosmic Design, `DESIGN.md:26`) |
| D11 | 25/11, 27/11 | Constellation en tête de « Recoupements », centrée au-dessus du texte | `SUIVI.md:409`, `:44`, `IDEES.md:202` | M |
| D12 | 25/11 | Anneaux de croissance et lunes de collabs : seulement après un prototype, si la lecture n'en souffre pas | `SUIVI.md:306`, `:411` | M |
| D13 | avant le 25/11 | Libellés en casse de phrase, pas de capitales espacées | mémoire `dashboard-react-migration` (« Carte : décisions à ne pas défaire ») | M. N'est plus écrite dans `DESIGN.md` (Y2K ne la reprend pas) : à y remettre, voir §5 |
| D14 | 26/11 | Les planètes peintes remplacent les photos de profil | `SUIVI.md:197` | **R** : par R5 du 27/11 (la photo remplit la planète), `SUIVI.md:61` |
| D15 | 26/11 | Photo de profil posée « comme un pin's » | `SUIVI.md:199`, `IDEES.md:451` | **R** : par R5 B2 du 27/11 (la photo remplit la planète) |
| D16 | 26/11-27/11 | Planètes **low-poly** sans décor, planète Twitch du même style ; R5 « B2 », 5 formes ; « ne plus toucher au reflet sans demande » | `SUIVI.md:199`, `:61`, `IDEES.md:456-457` | **?** Ça frotte avec le pilier Soft 3D et Glossy de Y2K (« volumes doux », « gel ») et avec l'asset « Planet » à créer (`DESIGN.md` §6) |
| D17 | 26/11 | Chaque planète prend la couleur de sa chaîne ; la variété vient des formes | `IDEES.md:465`, `SUIVI.md:197` | M. La palette des chaînes (8 couleurs, puis gris) reste à tirer des jetons Y2K pendant le lot des jetons. Ce n'est pas un choix pour l'utilisateur |
| D18 | jusqu'au 25/11 | Moteur de la Carte : ciel simple et clair, icosphère Twitch avec logo, orbites sur un plan incliné de 16°, glisser pour déplacer, Globe (G ou Alt), pause non sauvegardée | mémoire `dashboard-react-migration` | M. **Sauf** « mosaïque en facettes, vraie photo au survol », remplacée par R5 (voir D14) |
| D19 | 26/11 | Règle des deux temps : la planète dit le présent, les liens couvrent tout le détail, pas de période sur la Carte | `SUIVI.md:200` | M (codée en 2.0.7) |
| D20 | 27/11 | La Carte reflète le direct ; les chaînes hors ligne sont masquées (affichables sur demande, endormies) | `IDEES.md:204`, `:209`, `SUIVI.md:50` | M |
| D21 | 25/11 | Carte, critique n°7 : « 28/40, rien à changer », reste en « Explorer seulement » | `SUIVI.md:190`, `:114` | **R** : par C0 du 02/12 (C1 légende sur la carte, C2 commandes sous la carte sur mobile, C3 fiche par-dessus). La note /40 venait d'Impeccable, retiré |
| D22 | 25/11 | Vue d'ensemble, critique n°7 : seul le bug Phase 3 traité ; non retenus : boutons des Recoupements, grille de chaînes, tri de Participation, pulse, chargement de Phase 3 | `SUIVI.md:191` | O. L'outil est retiré et la page est refaite par la maquette C0 01 (validée le 02/12) |
| D23 | 27/11 | Légende de la Carte déplacée dans l'aide (« déplacer, pas supprimer ») | `IDEES.md:66`, `SUIVI.md:52` | **R** : par C1 (02/12), légende sur la carte, repliée par défaut |
| D24 | 27/11 | Bandeau défilant des raids dans la Vue d'ensemble | `IDEES.md:71`, `SUIVI.md:52` | **R** : par O1 (02/12), raids en liste fixe dans le haut de page « En direct » |
| D25 | 25/11 | Menu de la Carte en jeu vidéo, ouvert par le bouton à droite (touche M) ; pastilles de filtres retirées, compte sur la rubrique Filtres | `SUIVI.md:377` | M sur desktop. Sur mobile, C2 (02/12) passe les commandes sous la carte |
| D26 | 25/11 | Barre latérale en quatre groupes : Observatoire, Analyse et flux, Exploration, Configuration | `SUIVI.md:106`, `:184`, `PRODUCT.md:18` | M comme libellés de navigation. L'identité « L'Observatoire », elle, est remplacée (D30) |
| D27 | 27/11 | Onglet « Audiences » (Chevauchement et Flux réunis, diagramme retiré) | `SUIVI.md:44`, `IDEES.md:203` | M (A1 du 02/12 : Net Reach reste dans Rosters) |
| D28 | 27/11 | Période « Aujourd'hui » par défaut (sauf la Carte et les blocs d'historique) | `IDEES.md:17`, `:64` | M |
| D29 | 27/11 | Viewers max dans « Les chaînes » et « Par chaîne » ; « 96 % » mis en avant ; bloc « En ce moment » | `SUIVI.md:44`, `IDEES.md:205-209` | M (présents dans les maquettes 01 et 02) |
| D30 | avant le 30/11 | Identité sombre monochrome « L'Observatoire » (ancien `DESIGN.md`) | `DESIGN.md:176`, `PLAN-REFONTE-V2.md:38` | **R** : par Y2K DREAMSCAPE (30/11) |
| D31 | 25/11 | Three.js est un complément autorisé ; le moteur de la Carte reste impératif dans `legacy.js` ; prototype isolé avec go/no-go sur une surface neuve | `SUIVI.md:396`, `orchestrateur.md:99-100` | M (`PLAN-REFONTE-V2.md:126` : remplacer le moteur est hors périmètre) |

### 1.3 Mobile

| # | Date | Décision | Source | Statut |
|---|---|---|---|---|
| M1 | avant le 25/11 | « Téléphone : hors usage, ordinateur seulement » | `SUIVI.md:196`, `:59`, mémoire `critiques-carte-vue-ensemble` | **R** : par `DESIGN.md:133` (02/12), pages lisibles à 320 et 390 px, rien de rogné, pas de fonctions propres au téléphone |

### 1.4 Données et rétention

| # | Date | Décision | Source | Statut |
|---|---|---|---|---|
| R1 | 25/11 | Sel fixe, pas de sel quotidien (il casserait les viewers sur plusieurs jours) | `SUIVI.md:192`, mémoire `plan-v2-points` | M |
| R2 | 25/11 | Purge par `cleanup()`, pas à 48 h dans le rollup | `SUIVI.md:175`, `:192` | M |
| R3 | jusqu'au 25/11 | Viewers uniques par esquisses HyperLogLog (≈ 2,3 %) ; pas d'exclusifs ni de paires en estimation | `SUIVI.md:194` | M |
| R4 | jusqu'au 25/11 | Hash `u` raccourci déconseillé pour l'instant | `SUIVI.md:195` | M (260 Mo le 30/11) |
| R5 | 1.6.11 (avant le 25/11) | « Valeurs recommandées à 86 chaînes : 2, 1, 2 et 2 » | `CLAUDE.md:65`, `SUIVI.md:270`, `LISEZMOI.md:80` | **R** : par la décision du 02/12 (« on reste sur 7 et 14 jours ») et le constat du 30/11 (« descendre les minutes à 2 jours casserait la période 7 jours », `SUIVI.md:24`) |
| R6 | 24/11 | Valeurs réelles de `config.json` « à confirmer par le propriétaire » | `SUIVI.md:271`, `:83` | O. Relevées le 30/11 par `collector_status` (1, 7, 3 et 3 j), confirmées le 02/12 pour le détail minute |
| R7 | jusqu'au 25/11 | `cleanup()` ne purge pas les rollups `daily_*` | `SUIVI.md:273`, `.claude/CLAUDE.md` | M |
| R8 | 26/11 | Fidélité du chat seulement à partir de 200 viewers actifs, partout | `SUIVI.md:86` | M |
| R9 | 25/11 | Fidélité comparée aux 8 chaînes de taille voisine, sinon au réseau | `SUIVI.md:361` | M (étendue au rapport mensuel le 02/12, PR #116) |
| R10 | 25/11 | Lecture protégée par le code du tableau (`board_ok()`), jamais `using (true)` | `SUIVI.md:379`, `CLAUDE.md` (Base) | M |
| R11 | 27/11 | Décisions de calcul de `CALCULS.md` §4 acceptées (R1 corr) | `SUIVI.md:48` | M |
| R12 | 27/11 | Fidélité calculée sur les partants distincts (`schema.sql`, appliqué en base) | `SUIVI.md:48` | M |
| R13 | 25/11 (délégation) | Déployer `channel_stickiness` et fusionner la PR #25 | `SUIVI.md:215` | O (fait) |

### 1.5 Collecte

| # | Date | Décision | Source | Statut |
|---|---|---|---|---|
| C1 | 25/11 | Raids lus sur l'IRC (USERNOTICE), ni Helix ni EventSub | `SUIVI.md:176`, `:192` | M |
| C2 | 25/11 | Pas d'alerte « fuite pendant les pubs » (il faudrait le jeton du diffuseur) | `SUIVI.md:183`, `:192` | M |
| C3 | 25/11 | Spec Dockerfile du plan V2 obsolète | `SUIVI.md:192` | O |
| C4 | 25/11 (délégation) | La copie `collecteur/` « n'est pas touchée tant que le VPS est de côté » | `SUIVI.md:217`, `:20` | **R** : alignée sur la 1.6.14 le 30/11 (PR #110) ; `CLAUDE.md` (Documentation, `DOCKER.md`) dit maintenant « la racine fait foi, à reporter à chaque version » |
| C5 | jusqu'au 25/11 | VPS mis de côté | `SUIVI.md:113`, `IDEES.md:55` | M (lié au chantier D, après un contrat ; l'idée « vitrine » du 28/11 reste bloquée par D0) |
| C6 | invariant | Pseudos hachés (`sel:pseudo`), aucun texte de message stocké, clé secrète sur le PC | `CLAUDE.md:69`, `PRODUCT.md:51` | M |

### 1.6 Outils, agents et modèles

| # | Date | Décision | Source | Statut |
|---|---|---|---|---|
| O1 | 26/11 | Impeccable retiré (« AI slop ») ; `ui-ux-pro-max` seul skill de design, suggestions seulement | `SUIVI.md:201` | M |
| O2 | 26/11 | Higgsfield et Spline pour la 3D ; devis avant chaque génération | `SUIVI.md:201`, `:394` | M (génération payante = N2 depuis le 01/12) |
| O3 | 25/11 | Les conseils des outils 3D et de design comptent comme des évaluations légitimes | `SUIVI.md:193`, `:396` | M (`DESIGN.md:10` prime sur eux) |
| O4 | 26/11 | « Supabase reste en lecture seule sans "oui" explicite » (la lecture restait libre) | `SUIVI.md:201`, mémoire `outils-design-3d-26-11` | **R** : par N2 (01/12, accord de l'utilisateur), où Supabase en direct, même en lecture, demande un accord explicite (`orchestrateur.md:123`) |
| O5 | 26/11 | Rappels par hooks au démarrage et à chaque prompt, sans lancer de skill | `SUIVI.md:201` | M |
| O6 | 26/11 | Orchestrateur et contremaître fusionnés en un seul agent | `SUIVI.md:202` | M |
| O7 | 27/11 | L'orchestrateur choisit le modèle et délègue d'office chaque tâche au modèle du §7 | `SUIVI.md:205`, `orchestrateur.md:79` | M (barème 5.5 validé le 02/12) |
| O8 | 27/11 | L'effort suit la difficulté et le risque ; on part du plus bas raisonnable | `SUIVI.md:237` | M |
| O9 | 25/11 | Haiku 5.5 par défaut pour les nouvelles sessions | `SUIVI.md:264` | M |
| O10 | 27/11 | Auto-compact désactivé | `SUIVI.md:258` | M (réglage personnel) |
| O11 | 26/11 | Skills Vercel et agents morts archivés | `SUIVI.md:201` | O (fait) |
| O12 | 25/11 (délégation) | Refus de lecture versionnés, `git push` et `gh pr create` en local | `SUIVI.md:218` | M |
| O13 | 25/11 (délégation) | `.hallmark/run.txt` ignoré | `SUIVI.md:219` | O |
| O14 | 26/11 | Agents en parallèle : fichiers réservés ; tâches ciblées plutôt qu'un chantier entier | mémoire `agents-parallele-fichiers-reserves`, `budget-agents-taches-ciblees` | M (durcie le 01/12 : jamais deux chantiers en parallèle) |
| O15 | 21/11, 25/11 | Les critiques peuvent remettre en cause les choix de l'utilisateur (« [ton choix] ») | `SUIVI.md:206`, mémoire `critique-own-choices` | M (étendue par le mandat du 02/12) |

### 1.7 Pilotage

| # | Date | Décision | Source | Statut |
|---|---|---|---|---|
| G1 | 26/11 | Fusion des PR autorisée en permanence, sans redemander | `SUIVI.md:204` | M |
| G2 | 26/11 | Déploiement, écriture en base et action irréversible sur demande ; pas de commit direct sur `main`, pas de `git push --force` | `SUIVI.md:204` | M (précisée par N0 à N3 le 01/12) |
| G3 | 26/11-27/11 | Un chantier à la fois, lancé sur « lance » | `SUIVI.md:44`, `:97` | M (« lance » = N3 dans le périmètre du plan, 01/12) |
| G4 | 26/11 | « Je te laisse décider » veut dire trancher, le noter dans `SUIVI.md` et le dire | mémoire `pilotage-delegation` | M |
| G5 | 26/11 | Chaque entrée du tableau de bord porte un numéro, une modification = un nouveau numéro | `SUIVI.md:203` | M |
| G6 | 25/11 | `npm run build` après toute modification de `app/src`, sans qu'on le demande | `SUIVI.md:373` | M |
| G7 | 26/11 | Format « lance ceci dans <chemin> : » ; bloc de statut en trois lignes | mémoire `commandes-a-lancer-par-utilisateur`, `bloc-de-statut-fin-de-rapport` | M |
| G8 | 25/11 | Fusionner #20, #21, #22, #24 puis #23, dans cet ordre | `SUIVI.md:169` | O (fait) |

### 1.8 Idées écartées

| # | Date | Idée écartée | Source | Statut |
|---|---|---|---|---|
| E1 | 25/11 | Sponsors, deals, brand safety, démographie (on ne les collecte pas) | `SUIVI.md:310`, `IDEES.md:91` | M |
| E2 | 25/11 | Découverte pour marques (produit multi-utilisateurs) | `SUIVI.md:311` | M |
| E3 | 25/11 | Prédiction à 90 jours | `SUIVI.md:312` | M |
| E4 | 26/11 | C3, réseau de tuyaux A→B→C (prototype illisible) | `SUIVI.md:401` | M |
| E5 | 27/11 | Tout fusionner dans la Vue d'ensemble | `IDEES.md:69` | M |
| E6 | 27/11 | Raids de toute la plateforme (non collectés) | `IDEES.md:72` | M |
| E7 | 27/11 | Machine à énergie pour les messages par minute | `IDEES.md:79` | M |
| E8 | 25/11 | Mode « agence » (rejoint la Client View) | `SUIVI.md:307` | M |
| E9 | 25/11 | Passer la Carte en Three.js maintenant | `IDEES.md:484` | M |
| E10 | 27/11 | Sixième forme de planète, à anneau (confusion avec l'anneau du top 3) | `SUIVI.md:61` | M |

**Total : 95 décisions d'avant le 28/11.** 71 maintenues, 13 remplacées, 8 obsolètes, 3 à reposer (P5, P10, D16). S'ajoutent deux points à confirmer, nés des décisions du 02/12 entre elles (§3, Q4 et Q5).

---

## 2. Conflits relevés (vérifiés)

1. **Téléphone hors usage contre `DESIGN.md` §10** : réglé par T2 (02/12). La phrase reste dans `SUIVI.md:196`, `:59` et dans la mémoire `critiques-carte-vue-ensemble`. Dans le même temps, `DESIGN.md:131`, `PLAN-REFONTE-V2.md:36` et `:93` (« compositions réellement adaptées », « recomposer ») vont au-delà du périmètre de T2.
2. **Ciel « sauf la Carte » (PR #44) contre ciel partout** : réglé par T4 (02/12). L'ancien texte reste dans `SUIVI.md:110`, `:193`, `:409`, `IDEES.md:96`, la mémoire (`ambiance-spatiale-decisions`, `dashboard-react-migration`) et `CHANGELOG.md:250` (historique, à ne pas toucher). La maquette 02 n'a pas encore la bande sombre (`PROPOSITIONS.md:197`).
3. **Deux niveaux de lueur contre les maquettes** : la règle est retirée le 02/12, mais `captures-c0/propositions/tokens.css:5` et `:77-83` la gardent telle quelle (« Deux niveaux de lueur, et pas un de plus », avec renvoi à `SUIVI.md` §17), dans des maquettes validées le même jour. Elle reste aussi dans `IDEES.md:56`, `:351` et la mémoire (« Ne pas la durcir »). Voir Q4.
4. **Orbitron, palette bleutée, flou (25/11) contre Y2K** : pas de conflit sur le fond, les trois refus tiennent. Seul le motif de D4 change : les jetons de référence sont maintenant ceux de Y2K. `ART_DIRECTION.md:91` (« HUDs en verre cosmique translucide ») contredit le refus du flou, et les maquettes validées n'en ont pas.
5. **« Observatoire » sombre monochrome contre Y2K** : l'identité est remplacée (`DESIGN.md:176`). Le nom de groupe « Observatoire » de la barre latérale survit comme libellé (`PRODUCT.md:18`, `SUIVI.md:106`) ; rien n'oblige à le changer.
6. **`PRODUCT.md` et l'apparence** : il ne dit rien qui contredise Y2K (principes 2 et 5 compatibles, Carte en galaxie). En revanche, il ne renvoie pas à `DESIGN.md`, et sa ligne 45 date la rétention « du 24/11, voir `config.json` ».
7. **Cible « une seule personne » contre la refonte** : pas de contradiction. `PRODUCT.md:11` dit « aujourd'hui une seule personne » et la refonte exclut les comptes (`PLAN-REFONTE-V2.md:125`). Seuls les mots « par curiosité » sont dépassés depuis la direction agences et la prospection de janvier.
8. **Rétention** : `SUIVI.md:270-271`, `CLAUDE.md:65` et `LISEZMOI.md:80` recommandent encore 2, 1, 2 et 2, et disent les valeurs réelles inconnues. C'est contraire à la décision du 02/12 et au constat du 30/11. `IDEES.md:461` (« rétention de 1 à 2 jours ») est faux pour les minutes (7 j).
9. **Copie Docker** : `SUIVI.md:217` (§5.3) et `:20` disent de ne pas toucher à `collecteur/` ; `CLAUDE.md` (Documentation, `DOCKER.md`) dit de la reporter à chaque version. Le second est plus récent (30/11).
10. **Supabase en lecture** : `orchestrateur.md:31` (« Base Supabase | Lecture seule. Aucune écriture… ») laisse croire que la lecture est libre. `orchestrateur.md:35` et `:123` (N2) exigent un accord, même pour lire. Même écart dans la mémoire `outils-design-3d-26-11`.
11. **Légende de la Carte et bandeau des raids (27/11)** : remplacés par C1 et O1 (02/12). `IDEES.md:66` et `:71` les donnent encore comme « Faire ».
12. **Barre latérale** : `ART_DIRECTION.md:100` (« Adaptatif contextuel… surface flottante légère sur Light Editorial ») contredit T5 (toujours sombre).
13. **« Données anonymisées »** : la maquette garde ce libellé dans la barre latérale (`PROPOSITIONS.md:57`), alors que les données sont pseudonymisées (`SUIVI.md:326`, P5 livré). Le 02/12, il a été laissé « à la refonte » : le lot qui touche la barre latérale doit donc le corriger (`app/src/components/app-sidebar.tsx:112`, `landing.tsx:77`). Ce n'est pas un choix à reposer.
14. **Planètes** : low-poly et facettes (26/11, R5) contre Soft 3D et Glossy (Y2K). Voir Q3.
15. **Routage et hooks** : `rappel-prompt.sh` et `rappel-session.sh` ne contredisent rien. Le rappel « base sur demande » peut rester, mais il ne dit pas que la lecture en direct est N2.
16. **Mascotte (29/11, après le 28/11, non réexaminée)** : « la mascotte doit devenir l'identité de l'application » (`SUIVI.md:211`) et Y2K, où la Bubble 3D est la « signature majeure du branding » (`DESIGN.md:23`), peuvent coexister. À préciser le jour où la mascotte sort du placard.

---

## 3. Points à reposer à l'utilisateur

| # | Décision et conflit | Recommandation (3 lignes au plus) |
|---|---|---|
| Q1 (P5) | « 1 à 2 mois d'analyses, puis prospection fin décembre-janvier » (25/11), alors que la refonte Y2K par lots (30/11) occupe maintenant le créneau | Garder la date de prospection (janvier). Alterner : un lot de refonte, puis les rendez-vous de données (rythme le 8/12, trajectoire le 23/12). Avant janvier, ne faire que les lots 1 à 3 (socle, correctifs mobiles, Vue d'ensemble et Audiences) |
| Q2 (P10) | Intro d'accueil (galaxie puis nom) gardée comme prototype (26/11). Elle est antérieure à Y2K et joue chez tout nouveau visiteur | Garder le principe, mais redessiner la révélation du nom en Bubble 3D au lot de marque. Décider avant les rendez-vous de janvier : refaite, ou coupée par défaut |
| Q3 (D16) | Planètes low-poly R5 B2, validées le 27/11 sur les vraies données (« ne plus toucher au reflet »), contre l'asset « Planet » Soft 3D et Glossy de Y2K | Garder R5 en production (fluidité mesurée, photo lisible). Traiter la planète Y2K comme un prototype du chantier 4 (assets), comparé à R5 sur les critères de R5 (55 i/s à 100 planètes, `file://`, lecture à 22 px) |
| Q4 (02/12 contre 02/12) | Règle des deux niveaux de lueur retirée, mais appliquée telle quelle dans `tokens.css` des maquettes validées | La garder comme **convention de mise en œuvre** de « glow maîtrisé » (`DESIGN.md` §7), écrite dans `DESIGN.md`, et non comme règle de `SUIVI.md`. Sinon, retirer `--glow-ambient` des jetons avant le lot 1 |
| Q5 (02/12 contre 02/12) | T2 interdit les « barres dédiées » au téléphone, mais C2 (commandes de la Carte sous la scène) et la « barre d'état mobile » de l'en-tête (`PROPOSITIONS.md:60`) ont été validés le même jour | Les lire comme des corrections de défauts (pastille sur 3 lignes, recouvrement), donc permises par T2. Le confirmer en une ligne dans `DESIGN.md` §10 pour éviter qu'un agent les refuse |

---

## 4. Texte de remplacement des §4 et §5 de `SUIVI.md`

> À coller à la place des sections « 4. Décisions prises (ne pas reposer) » et « 5. Décisions prises le 25/11, sur délégation de l'utilisateur ». Le §0 garde le détail daté des décisions du 02/12 ; ce §4 n'en donne que l'énoncé.

```markdown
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
| Produit | Page d'accueil une fois par navigateur (`?accueil`) | 25/11 | 02/12 | §13 |
| Design | Charte Y2K DREAMSCAPE (`DESIGN.md` v1.1) : elle remplace l'identité « L'Observatoire » ; jetons, Dark Cosmic, Light Editorial, Mixed | 30/11 | 02/12 | `DESIGN.md` |
| Design | Encres pour le clair (#5B32E8, #0A6F90, #A62D82, #8A6100) ; jamais un pastel en texte ou en trait de donnée sur fond clair | 02/12 | 02/12 | `DESIGN.md` §4 |
| Design | Ciel étoilé partout, Carte comprise (fond de son moteur) ; sur page claire, bande sombre en tête, aucune étoile sous les données | 25/11, refait le 02/12 | 02/12 | `DESIGN.md` §5 |
| Design | Barre latérale toujours sombre ; quatre groupes (Observatoire, Analyse et flux, Exploration, Configuration) | 25/11, 02/12 | 02/12 | `DESIGN.md` §5, §3 de ce fichier |
| Design | Cibles : 48 px pour l'action principale et sur mobile, 36 à 40 px pour les contrôles desktop | 02/12 | 02/12 | `DESIGN.md` §7 |
| Design | Refusés : palette bleutée, Orbitron, flou derrière les cartes, suppression des couleurs d'alerte, ciel 3D de la Carte sur les autres pages | 25/11 | 02/12 | §17 |
| Design | Libellés en casse de phrase, pas de capitales espacées | avant le 25/11 | 02/12 | à reporter dans `DESIGN.md` |
| Design | Une chaîne est toujours sa planète (avatars, légendes, info-bulles) ; couleur de la chaîne sur sa planète | 25/11, 26/11 | 02/12 | `IDEES.md` (A, E) |
| Design | Planètes R5 « B2 » : photo qui remplit la planète, 5 formes (pas d'anneau), reflets réduits ; ne pas y toucher sans demande | 27/11 | 02/12 (voir Q3) | §0, `DESIGN.md` |
| Design | Constellation centrée au-dessus du texte dans Recoupements ; anneaux de croissance et lunes seulement après un prototype | 25/11, 27/11 | 02/12 | §11, §17 |
| Design | Three.js en complément ; moteur de la Carte impératif dans `legacy.js` ; prototype isolé avec go/no-go sur une surface neuve | 25/11 | 02/12 | §16 |
| Carte | Règle des deux temps (planète = présent, liens = tout le détail, pas de période) ; direct par défaut, hors ligne masqués ou endormis | 26/11, 27/11 | 02/12 | §0, `IDEES.md` |
| Carte | Moteur : ciel simple, icosphère Twitch, orbites à 16°, glisser, Globe (G/Alt), pause non sauvegardée ; fiche par-dessus, 46 % au plus (C3) | jusqu'au 25/11, 02/12 | 02/12 | mémoire, `PROPOSITIONS.md` |
| Carte | Menu à droite (touche M), filtres comptés sur la rubrique ; légende sur la carte, repliée par défaut (C1) ; sur mobile, commandes sous la carte (C2) | 25/11, 02/12 | 02/12 | §15, `PROPOSITIONS.md` |
| Pages | Onglet Audiences (Chevauchement et Flux) ; Net Reach reste dans Rosters | 27/11, 02/12 | 02/12 | `PROPOSITIONS.md` (A1) |
| Pages | « Aujourd'hui » par défaut ; viewers max ; « 96 % » en tête d'Audiences ; bloc « En ce moment » ; raids reçus en liste fixe dans le haut de la Vue d'ensemble (O1) | 27/11, 02/12 | 02/12 | `IDEES.md`, `PROPOSITIONS.md` |
| Mobile | Corriger les défauts (lisible à 320 et 390 px, rien de rogné) sans fonctions propres au téléphone ; sur mobile, sections du bas repliées (O2) et matrice en liste (A2) | 02/12 | 02/12 | `DESIGN.md` §10 |
| Données | Sel fixe ; purge par `cleanup()` ; rollups `daily_*` jamais purgés ; viewers uniques par HyperLogLog, sans exclusifs ni paires en estimation ; hash `u` gardé entier | 25/11 | 02/12 | §3, plan V2 |
| Données | Rétention : on reste sur 7 j de détail minute (défaut du code 14 j) ; en place au 30/11 : présences 1 j, événements 3 j, relevés 3 j. Pas de passage à 3 j ni à 2 j | 02/12 | 02/12 | §0, §8 |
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

**À trancher (utilisateur)** : Q1 calendrier refonte et analyses ; Q2 intro d'accueil ; Q3 planètes R5 et Y2K ; Q4 convention des lueurs ; Q5 lecture de T2 sur les barres mobiles (`captures-c0/decisions/DECISIONS-02-12.md` §3).

## 5. Décisions remplacées ou obsolètes (historique)

| Décision | Origine | Statut | Raison |
|---|---|---|---|
| Ciel sur toutes les pages sauf la Carte | 25/11 (#44) | Remplacée | Ciel partout, bande sombre sur les pages claires (02/12) |
| Deux niveaux de lueur ; « une lueur n'est jamais décorative » | 25/11 | Remplacées | Retirée le 02/12 ; « glow maîtrisé » de `DESIGN.md` §7 (voir Q4) |
| Panneaux « console » translucides | 25/11 | Remplacée | Cartes Y2K, Dark Cosmic ou feuille claire (C0, 02/12) |
| Identité sombre monochrome « L'Observatoire » | avant le 30/11 | Remplacée | Y2K DREAMSCAPE (30/11) |
| Téléphone hors usage | avant le 25/11 | Remplacée | `DESIGN.md` §10 (02/12) |
| Planètes peintes sans photo ; photo en pin's ; mosaïque à facettes avec photo au survol | 25/11, 26/11 | Remplacées | R5 B2 (27/11) |
| Carte : « rien à changer » (critique n°7) | 25/11 | Remplacée | C1, C2, C3 validés (02/12) |
| Légende de la Carte dans l'aide | 27/11 | Remplacée | C1 : sur la carte, repliée (02/12) |
| Bandeau défilant des raids | 27/11 | Remplacée | O1 : liste fixe dans le haut de page (02/12) |
| Rétention recommandée 2, 1, 2, 2 | 1.6.11 | Remplacée | « On reste sur 7 et 14 jours » (02/12) |
| Copie `collecteur/` non touchée tant que le VPS est de côté | 25/11 | Remplacée | Alignée sur la 1.6.14, reportée à chaque version (30/11) |
| Supabase : lecture libre, écriture sur « oui » | 26/11 | Remplacée | N2 : même la lecture en direct demande un accord (01/12) |
| Vue d'ensemble, critique n°7 (points non retenus) | 25/11 | Obsolète | Outil retiré, page refaite par la maquette C0 01 |
| Valeurs réelles de `config.json` à confirmer | 24/11 | Obsolète | Relevées le 30/11 (1, 7, 3, 3 j) |
| Spec Dockerfile du plan V2 ; Sticky-Factor à déployer ; ordre de fusion #20 à #24 ; skills Vercel à archiver ; `.hallmark` à ignorer | 25/11, 26/11 | Obsolètes | Faits |
```

---

## 5. Autres fichiers à corriger pour qu'ils disent la même chose

Rien n'a été modifié. « Proposé » = texte de remplacement suggéré.

### `SUIVI.md`
| Ligne | Texte actuel | Proposé |
|---|---|---|
| 20 | « …la copie `collecteur/collecteur.mjs` ligne 51 (`SUIVI.md` §5.3 dit de ne pas y toucher tant que le VPS est de côté)… » | « …la copie `collecteur/collecteur.mjs` ligne 51 (à reporter à chaque version depuis le 30/11, `CLAUDE.md`)… » |
| 59 | « Vu à 390 px : barres du bloc raid très courtes (téléphone hors usage). » | « Vu à 390 px : barres du bloc raid très courtes (défaut mobile à corriger, `DESIGN.md` §10). » |
| 95 | « La règle des « deux niveaux de lueur » a été retirée le 02/12… » | Ajouter : « Les maquettes C0 l'appliquent encore (`tokens.css`) : à trancher (Q4 de `captures-c0/decisions/DECISIONS-02-12.md`). » |
| 110 | « **Aspect** : ambiance spatiale sur toutes les pages sauf la Carte (ciel étoilé, panneaux « console »…), PR #43 et #44. Voir §17. » | « **Aspect** : en production, ambiance spatiale des PR #43 et #44 (ciel sauf sur la Carte, panneaux « console ») ; cible : Y2K DREAMSCAPE, ciel partout avec bande sombre sur les pages claires (`DESIGN.md`, 02/12). » |
| 188-221 | §4 et §5 actuels | Texte du §4 ci-dessus |
| 270-271 | « Valeurs recommandées à 86 chaînes (collecteur 1.6.11) : 2, 1, 2 et 2 j. » / « Valeurs réellement en place… inconnues ici… À confirmer par le propriétaire du dossier. » | « Décision du 02/12 : on reste sur 7 j de détail minute (défaut du code 14 j) ; la recommandation 2, 1, 2, 2 de la 1.6.11 est abandonnée (elle casse la période « 7 jours »). Valeurs en place relevées le 30/11 par `collector_status` : présences 1 j, minutes 7 j, événements 3 j, relevés 3 j. » |
| 405-411 (§17) | « tous sauf la Carte » ; « Règle modifiée… deux niveaux de lueur » | Ajouter en tête : « Historique du 25/11. Remplacé par Y2K DREAMSCAPE (30/11) et les décisions du 02/12 : ciel partout, lueurs retirées, cartes Y2K. Les refus (palette bleutée, Orbitron, flou, alertes) tiennent toujours. » |

### `PRODUCT.md`
| Ligne | Texte actuel | Proposé |
|---|---|---|
| 11 | « …une seule personne : le propriétaire du projet, qui l'utilise pour lui-même, par curiosité. » | « …une seule personne : le propriétaire du projet, qui prépare l'outil pour des agences et des streamers (prospection à partir de janvier 2027). » |
| 45 | « Limites de rétention : détail minute par minute gardé 7 jours, présences 1 jour (valeurs du 24/11, voir `config.json`). » | « Limites de rétention : détail minute par minute 7 jours (défaut du code 14), présences 1 jour, événements et relevés 3 jours (relevé du 30/11, confirmé le 02/12). » |
| 46 | « Un utilisateur, un ordinateur. Pas de comptes, pas de partage. » | Ajouter : « Sur téléphone, les pages doivent rester lisibles (320 et 390 px), sans fonctions propres au mobile (`DESIGN.md` §10). » |
| après 52 | (absent) | « Apparence : `DESIGN.md` (Y2K DREAMSCAPE) fait foi. » |

### `CLAUDE.md` (racine)
| Ligne | Texte actuel | Proposé |
|---|---|---|
| 50 | « `DESIGN.md` contient Y2K DREAMSCAPE v1.0… Prochaine étape autorisée : audit UI/UX et propositions visuelles seulement ; attendre la validation explicite avant une refonte massive. » | « `DESIGN.md` contient Y2K DREAMSCAPE v1.1 (amendée le 02/12)… Propositions C0 validées le 02/12 : implémentation par lots réversibles, un à la fois, avec validation de l'utilisateur entre chaque. » |
| 65 | « Valeurs recommandées à 86 chaînes : 2, 1, 2 et 2 (`CHANGELOG.md`, 1.6.11). Les valeurs réelles de `config.json` ne sont pas relues ici. » | « Décision du 02/12 : 7 j de détail minute (pas de baisse) ; en place au 30/11 : 1, 7, 3 et 3 j (présences, minutes, événements, relevés), d'après `collector_status`. La recommandation 2, 1, 2, 2 de la 1.6.11 est abandonnée. » |

### `.claude/agents/orchestrateur.md`
| Ligne | Texte actuel | Proposé |
|---|---|---|
| 31 | « Base Supabase \| Lecture seule. Aucune écriture, aucune migration sans « oui » explicite » | « Base Supabase \| Accès en direct, même en lecture : accord explicite (N2). Écriture ou migration : N3, « oui » explicite » |
| 12 | « §4 et §5 (décisions à ne pas reposer) » | « §4 (décisions en vigueur au 02/12, à ne pas reposer) et §5 (remplacées) » |

### `.claude/hooks/rappel-prompt.sh`
| Ligne | Texte actuel | Proposé |
|---|---|---|
| 5 | « …déploiement et base sur demande. » | « …déploiement sur demande ; base : lecture en direct sur accord (N2), écriture sur « oui » (N3). » |

### `PLAN-REFONTE-V2.md`
| Ligne | Texte actuel | Proposé |
|---|---|---|
| 5 | « Statut : planification validée, implémentation visuelle non autorisée à grande échelle… » | « Statut (02/12) : propositions C0 validées ; implémentation par lots réversibles, un à la fois, validation entre chaque. » |
| 25 | « Y2K DREAMSCAPE v1.0 » | « Y2K DREAMSCAPE v1.1 (amendée le 02/12) » |
| 36, 93 | « Desktop, tablette et mobile doivent avoir des compositions réellement adaptées. » / « Recomposer les écrans pour desktop, tablette et mobile. » | « Mobile : corriger les défauts (320 et 390 px), sans fonctions propres au téléphone tant que l'usage mobile n'est pas décidé (`DESIGN.md` §10). » |

### `DESIGN.md` (worktree)
| Ligne | Texte actuel | Proposé |
|---|---|---|
| 113 | « bordures discrètes, ombres douces et glow maîtrisé ; » | Selon Q4 : « glow maîtrisé : une lueur vive pour l'action principale et la sélection, une lueur ambiante pour le décor, aucune sur les chiffres, tableaux et traits de données ; » |
| 35 | (fin du paragraphe « Functional typography ») | Ajouter : « Libellés en casse de phrase, sans capitales espacées. » |
| 131 | « Ne pas réduire simplement le dashboard desktop : repenser la composition… » | Ajouter : « dans le périmètre du paragraphe suivant ». Et à la ligne 133, ajouter selon Q5 : « Déplacer une commande ou une pastille pour qu'elle ne recouvre plus rien (barre d'état, commandes de la Carte sous la scène) est une correction, pas une fonction propre au téléphone. » |

### `ART_DIRECTION.md` (LOT 00, 30/11)
| Ligne | Texte actuel | Proposé |
|---|---|---|
| 3 | « Spécification officielle de la refonte visuelle et UX… » | « Spécification de travail du LOT 00 ; en cas d'écart, `DESIGN.md` fait foi. » |
| 91 | « HUDs en verre cosmique (`Orbit Surface` translucide) » | « HUDs sur `Orbit Surface`, sans flou d'arrière-plan » |
| 100 | « Adaptatif contextuel… (ou surface flottante légère cohérente sur Light Editorial) » | « Toujours Dark Cosmic, quel que soit le thème de la page (décision du 02/12) » |

### `IDEES.md`
| Ligne | Texte actuel | Proposé |
|---|---|---|
| 54 | « `DESIGN.md` réserve l'atmosphère à la Carte (l. 321…) » | Ajouter : « (dépassé : ciel partout depuis le 02/12) » |
| 56 | « prolonge `DESIGN.md` et la règle des deux niveaux de lueur » | « prolonge `DESIGN.md` (Cosmic Design) » |
| 66, 71 | « Légende de la Carte déplacée dans l'aide… **Faire** » ; « Raids : bandeau défilant… **Faire** » | Ajouter : « Remplacé le 02/12 par C1 (légende sur la carte, repliée) » / « par O1 (liste fixe dans le haut de page) » |
| 96 | « ciel étoilé sur toutes les pages sauf la Carte (`SKY_TABS`) » | Ajouter : « (cible au 02/12 : partout, bande sombre sur les pages claires) » |
| 351 | « Règle des deux niveaux de lueur : pendant l'intro… » | « Lueurs maîtrisées (`DESIGN.md` §7) : pendant l'intro… » (selon Q4) |
| 461 | « Avec une rétention de 1 à 2 jours, « 7 jours », « 30 jours » et « Tout » montrent la même chose. » | « Au 26/11. Depuis, le détail minute est gardé 7 jours (présences 1 jour). » |
| 489-492 | Table « Écartées » vide | La remplir avec E1 à E10, et les deux modes Agence et Streamer et l'indice de santé du chat (29/11), en citant leur source |

### `LISEZMOI.md`
| Ligne | Texte actuel | Proposé |
|---|---|---|
| 80 | « …recommande pour l'offre gratuite **2, 1, 2, 2**… » | Ajouter : « Ce réglage n'est pas retenu : il réduit « 7 jours » à 2 jours. Réglage en place : 7 jours de détail minute, 1 de présences, 3 d'événements et de relevés. » |

### `captures-c0/propositions/` (hors dépôt)
| Fichier:ligne | Texte actuel | Proposé |
|---|---|---|
| `tokens.css:5`, `:77` | « règle des deux niveaux de lueur (SUIVI.md §17) » | Selon Q4 : « convention de lueur (`DESIGN.md` §7) », ou retrait de `--glow-ambient` |
| `PROPOSITIONS.md:57` | « « Données anonymisées » et « Ajouter un streamer » gardés » | « « Données pseudonymisées » (libellé corrigé au lot de la barre latérale) » |

### Mémoire de l'utilisateur (`C:\Users\User\.claude\projects\C--Users-User-Documents-twitch-collecteur\memory\`)
| Fichier (section) | Texte actuel | Proposé |
|---|---|---|
| « ambiance-spatiale-decisions » (mémoire) (tout le fichier) | Ciel « tous sauf la Carte » ; « deux niveaux de lueur… Ne pas la durcir » ; « les jetons de `DESIGN.md` du dépôt font foi » | Réécrire : « Historique du 25/11. Au 02/12 : Y2K DREAMSCAPE (`DESIGN.md` v1.1) fait foi ; ciel partout avec bande sombre sur les pages claires ; règle des lueurs retirée (voir Q4) ; refus maintenus : palette bleutée, Orbitron, flou, ciel 3D de la Carte ailleurs. » Changer la ligne de `MEMORY.md` en conséquence |
| « critiques-carte-vue-ensemble » (mémoire) (« Décisions générales ») | « téléphone hors usage » ; Carte « aucune modification retenue » | « Mobile : défauts à corriger, sans fonctions propres (02/12). Carte : C1 à C3 validés le 02/12. Les notes /40 viennent d'Impeccable (retiré) : historique » |
| « dashboard-react-migration » (mémoire) (« Carte : décisions à ne pas défaire », « Ajouts du soir ») | « mosaïque en facettes… vraie photo au survol » ; « ciel étoilé sur toutes les pages sauf la Carte » ; « Libellés : … Inter… (DESIGN.md) » | « Planètes R5 B2 : photo qui remplit la planète (27/11) » ; « ciel partout (02/12) » ; « casse de phrase, sans capitales espacées (police fonctionnelle : `DESIGN.md` §3) » |
| « outils-design-3d-26-11 » (mémoire) (« Supabase ») | « lecture seule par défaut ; écriture seulement sur « oui » explicite » | « accès en direct, même en lecture, sur accord (N2, 01/12) ; écriture sur « oui » (N3) » |
| « roadmap-v2-current » (mémoire) | État au 26/11 (« fusionné jusqu'à #68 ») | « Historique du 26/11 ; état courant dans `SUIVI.md` §0 » (ou supprimer l'entrée) |
| « plan-v2-points » (mémoire) (« À garder ») | « Sticky-Factor… (à faire) », « landing page (à faire) » | « faits (PR #25, #26) » |
| « commandes-a-lancer-par-utilisateur » (mémoire) (« Why ») | « Cette session n'a accès qu'au worktree `skills-3d-hud-contremaitre`… » | Retirer le nom du worktree (détail périmé) ; garder le format |

---

## 6. Limites de cet audit

- **Non lus** : le tableau des PR de `SUIVI.md` en dehors des lignes 120 à 169, `CALCULS.md`, `UI_REDESIGN_STATUS.md`, les dossiers 0.x et C1 à C3 (sauf A0 lu en partie et C0 par recherche), `app/LISEZMOI.md`, `DOCKER.md` (vu seulement à la ligne 55), `COUTS-CLIENTS.md`, `VALIDATION-AGENCES.md` et `archives/`. Des décisions peuvent y dormir.
- La date exacte de « Téléphone hors usage » et de la recommandation 1.6.11 n'est pas écrite à côté de la décision (« avant le 25/11 » est une déduction).
- La lecture de « 7 et 14 jours » est une déduction (voir l'en-tête).
- Les numéros de ligne de la mémoire ne sont pas donnés, faute de lecture numérotée.
- Les fichiers modifiés et non commités du dossier principal (`DESIGN.md`, `PLAN-AUDIT-OVERLAP.md`…) n'ont pas été comparés au worktree ; ce document s'appuie sur le worktree `c0-captures`.
