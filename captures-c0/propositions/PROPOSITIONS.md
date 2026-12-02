# C0 — Propositions visuelles Y2K DREAMSCAPE (02/12/2026)

**Statut : maquettes statiques à valider. Rien n'est branché sur `app/`, aucun code, SQL, réglage ni document existant n'a été modifié.**
Sources : `DESIGN.md` v1.0, `PRODUCT.md`, `PLAN-REFONTE-V2.md`, `DOSSIER-C0-BASELINE-VISUELLE-PROTOTYPES.md` (§4 à §9), `captures-c0/` (baseline du 02/12), `CALCULS.md` (libellés), `SUIVI.md` §4, §7 et §17. `ui-ux-pro-max` consulté comme outil (graphiques en matrice, tableaux sur mobile, puces qui passent à la ligne) ; `DESIGN.md` a primé.

## 0. Contenu du dossier et lecture

| Fichier | Rôle |
|---|---|
| `tokens.css` | Jetons communs : palette de `DESIGN.md`, encres pour le clair (proposées), surfaces, typographie, espacements 4 px, rayons, deux niveaux de lueur, mouvement, thèmes `.theme-dark` / `.theme-light`. |
| `shell.css` | Planche de présentation, shell partagé (barre latérale, en-tête, barre d'état mobile, tiroir) et composants (boutons, segments, puces, cartes, notes, tableaux, planètes). |
| `common.js`, `defs.js`, `board.js` | Petits scripts locaux, sans dépendance ni réseau : icônes et filtres SVG, shell recopié dans chaque cadre, titre Bubble 3D, graphiques 2D, espaces fines insécables. |
| `01-overview-mixed.html` | Vue d'ensemble, Mixed : 1440 (page entière), 768 (haut), 390 (page entière), 320 (haut + « Jour par jour »), 390 tiroir ouvert. |
| `02-audiences-light.html` | Audiences, Light Editorial : 1440, 768, 390, 320. |
| `03-carte-dark.html` | Carte, Dark Cosmic : 1440 × 900, 390 × 844 (fiche repliée), 390 × 844 (menu ouvert), trois états (préparation, filtres trop stricts, ciel fixe). |
| `rendus/*.png` | 18 rendus Chrome headless de ces cadres. |

Ouvrir un fichier `.html` dans Chrome (`file://`) montre la planche entière. `?only=d|t|m|s|dr` (01), `d|t|m|s` (02), `d|m|mm|e1|e2|e3` (03) n'affiche qu'un cadre ; `&y=<px>` décale la vue (captures par tranches).

Chaque cadre est un **conteneur CSS** (`container-type: inline-size`) : la mise en page change selon la largeur du cadre, comme la vraie zone de contenu. C'est aussi la recommandation d'implémentation : la barre latérale change la largeur utile, une requête de conteneur (Tailwind v4 : `@container`, variantes `@md:`…) suit la zone de contenu, une media query suit la fenêtre.

Toutes les maquettes portent un bandeau jaune « Démonstration · chiffres fictifs ». Les chiffres sont recopiés des captures de démo ; ceux qui manquaient (Net Reach, voisines de la fiche de la Carte, compteurs des filtres de la Carte, texte de l'état vide) sont inventés pour l'illustration et signalés comme tels ci-dessous.

## 1. Jetons (`tokens.css`) et contrastes

**Palette** : les six couleurs de marque, les quatre sombres et les quatre claires de `DESIGN.md` §4, les quatre dégradés. Les composants n'utilisent que des variables sémantiques (`--bg`, `--surface`, `--text`, `--text-muted`, `--accent-text`, `--data-viewers`…) : une page change de thème par une seule classe sur son conteneur.

**Séries de données, mêmes rôles dans les deux thèmes** : cyan = nombre annoncé par Twitch (viewers) ; violet = viewers actifs (chat) ; rose = messages. Les groupes de KPI portent ce repère de couleur et leur libellé (« Sur Twitch · nombre annoncé », « Dans le chat · viewers actifs ») : la distinction de `CALCULS.md` (« ne jamais les additionner ni les diviser ») se lit sans légende.

**Deux niveaux de lueur, et pas un de plus** (`SUIVI.md` §17) : `--glow-action` (vive) seulement sur l'action principale « Démarrer l'écoute » ; `--glow-ambient` seulement sur l'orbe décoratif du hero. Le bouton pressé de la Carte, la sélection de navigation et le focus n'ont pas de lueur (fond + liseré). Aucune lueur sur chiffres, tableaux ou traits de données.

**Contrastes calculés** (formule WCAG 2.x, pas à l'œil) :

| Texte | Fond | Ratio |
|---|---|---|
| `--text` #F4F1FF | Cosmic Black #090914 | 17,8:1 |
| `--text-muted` #C9C2DE | Orbit Surface #261C3C | 9,3:1 |
| `--text-subtle` #ABA3C4 (notes, sous-libellés) | Orbit Surface #261C3C | 6,7:1 |
| Blanc | Orbit Purple #7045FF (bouton) | 5,3:1 |
| `--accent-text` sombre #C58BFF | Deep Space #171426 | 7,3:1 |
| `--live` sombre #FF6B85 | Deep Space | 6,6:1 |
| `--text` clair #1B1530 | Dream White #F7F5FC | 16,2:1 |
| `--text-muted` clair #4A4362 | Soft Lavender #EEEAF6 | 7,8:1 |
| `--text-subtle` clair #5F5878 | Soft Lavender #EEEAF6 | 5,6:1 |
| Orbit Purple #7045FF (texte d'accent) | Dream White | 4,9:1 |
| encre violette #5B32E8 | Dream White | 6,3:1 |
| encre cyan #0A6F90 / rose #A62D82 / or #8A6100 | Dream White | 5,3 / 5,9 / 5,1:1 |
| `--live` clair #C21E45 / hausse #0F7A55 / baisse #B3261E | blanc | 5,9 / 5,3 / 6,5:1 |
| Texte des cases de la matrice #1B1530 | case la plus foncée (#A98FFF) | 6,7:1 |
| Bandeau démo #241A00 | Stardust Gold #FFE08A | 13,3:1 |
| Titre Bubble 3D, arrêt le plus sombre #6234F0 | #100C24 | ≈ 3,3:1 (texte décoratif de grande taille ; le vrai titre est en texte masqué pour les lecteurs d'écran) |

Ce qui ne passe pas et a été écarté : les pastels de marque **en texte ou en trait de donnée sur fond clair** (Dream Cyan 1,6:1, Stardust Gold 1,3:1, Bubble Pink 2,4:1) ; du texte blanc sur les cases moyennes de la matrice (2,4:1 à 55 % d'intensité) ; la pastille « Live » sur fond rose à 16 % (4,45:1, ramenée à 10 %).

## 2. Shell partagé

- **Barre latérale toujours Dark Cosmic**, sur toutes les pages, y compris les pages claires : c'est l'ancre de la marque (orbe à deux bulles cyan et rose, rappel du logo actuel), elle ne change pas d'une page à l'autre. Mêmes quatre groupes, mêmes neuf onglets, « Données anonymisées » et « Ajouter un streamer » gardés.
- **En-tête** : il suit le thème du haut de la page (sombre sur la Vue d'ensemble et la Carte, clair sur Audiences). Desktop : fil d'Ariane complet, pastille « Collecteur en ligne », « Démarrer l'écoute », « Arrêter ».
- **Tablette (< 1024)** : bouton de menu, le fil d'Ariane ne garde que le nom de la page et cède la place (`minmax(0, 1fr)` + points de suspension) au lieu de passer sous la pastille.
- **Mobile (< 600)** : une ligne (menu, page, deux boutons icône de 44 px avec libellé accessible) et, dessous, une **barre d'état pleine largeur** avec la pastille en toutes lettres et l'heure du dernier relevé. La pastille n'est plus jamais réduite à un point.
- **Tiroir** : barre latérale en plein écran partiel (84 %), entrées de 48 px, bouton Fermer.

## 3. Écran 01 — Vue d'ensemble en Mixed

**Intention.** Le haut de la page dit « où en est-on, maintenant » sur un fond cosmique (marque, KPI du jour, direct, raids) ; dès qu'on lit le détail, une feuille claire éditoriale glisse par-dessus le cosmos et porte toutes les analyses. Le Bubble 3D n'apparaît qu'une fois, sur le titre de la page.

**Ce qui change par rapport à la baseline**
- Hero Dark Cosmic : titre « Vue d'ensemble » en Bubble 3D (texte SVG gonflé, dégradé Nebula Dream, reflet spéculaire, ombre douce ; aucune police ni dépendance ajoutée), petite composition Soft 3D décorative (planète à anneau, bulle, capsule, étoile), sélecteur de période et « Aller à » sous le titre.
- KPI du jour regroupés en deux familles nommées et colorées (Twitch / chat), chiffres à 34 px. La mini-courbe des messages passe dans le sous-libellé (elle débordait sur la colonne voisine).
- Nouveau bloc « En direct » dans le hero : 11 chaînes en live sur 14, relevé, lien vers « En ce moment », et **les raids reçus en liste fixe** (deux colonnes sur desktop, trois lignes + « Afficher les 2 autres raids » sur mobile) à la place du bandeau qui défilait.
- Feuille Light Editorial : « Jour par jour », « En ce moment », « Les chaînes », « Recoupements », « Courbes », « Participation », « Classements », « Rythme », « Afficher les analyses (3) », dans le même ordre qu'aujourd'hui. Notes de méthode en texte courant sous chaque bloc, à 13 px, largeur limitée à 78 caractères.
- Mobile : « Aller à » devient un seul bouton « Aller à une section (8) » ; « Jour par jour » est **transposé** (une ligne par jour, journée en cours en haut, trois colonnes Viewers / Viewers actifs / Messages, barre proportionnelle sous chaque valeur) ; cartes de chaînes compactes (3 premières, puis « Afficher les 8 autres ») ; « Hors ligne » garde ses trois chiffres sur une deuxième ligne ; les sections après « Les chaînes » sont repliables, avec une phrase-résumé (« Recoupements » ouvert par défaut).

**Anomalies du §9 traitées ici**
| Anomalie | Traitement | Visible dans |
|---|---|---|
| 768 : fil d'Ariane sous la pastille | fil réduit au nom de la page sous 1024, colonne flexible | `01-overview_tablette-768_haut.png` |
| 390 : « Jour par jour » illisible, « pas de données » qui déborde | tableau transposé ; une journée sans aucune donnée s'écrit une fois, sur toute la ligne | `01-overview_mobile-390_page.png`, `…-320_haut.png` |
| 320 : pastille réduite à un point, Période qui dépasse | barre d'état en toutes lettres ; segment de période en grille pleine largeur (`auto 1fr auto auto`), « Aujourd'hui » jamais abrégé | `01-overview_mobile-320_haut.png` |
| Bandeau raids : premier raid coupé par le fondu, petit contrôle vertical (1440), barre de défilement native (390) | plus de défilement ni de fondu : liste statique ; au-delà de 5 raids (15 au plus, `CALCULS.md`), « Afficher les N autres » | `01-overview_desktop-1440_haut.png`, mobile |
| 1440 : étiquettes d'axe qui se touchent (vu sur Par chaîne) | règle posée dans « Courbes » : une étiquette d'axe n'est dessinée que si elle est à 64 px au moins de la précédente ; on en saute plutôt que de les coller. À reporter dans les historiques de Par chaîne (même composant de graphique ? non vérifié) | `01-overview_desktop-1440_page.png` |

**Contenu préservé (grille §7)**
- [x] Sections, KPI, unités, périodes, définitions : tous présents, libellés recopiés des captures (y compris « à 0 h 29 · toutes tes chaînes ensemble », « ≈ » des journées estimées, hachures d'aujourd'hui, « 4 journées terminées… », « ≈ 72 300 viewers actifs uniques », filtres 7/30/90 jours et Graphique/Tableau, « Partager », onglets de Classements, état « Rythme » sans base à jour).
- [x] Aucune donnée fictive présentée comme réelle (bandeau).
- [~] Notes méthodologiques visibles : oui sur desktop et tablette ; sur mobile, celles des sections repliées ne se lisent qu'après dépliage (décision O2).
- [~] Desktop, tablette, mobile vérifiés **sur maquette** seulement.
- [ ] Interactions, raccourcis, infobulles, tri, « Partager », « Afficher les analyses » : dessinés, pas fonctionnels ; à juger sur le vrai code.
- [ ] États chargement, vide, erreur de la Vue d'ensemble : non dessinés (hors « Rythme »).
- [ ] Clavier, focus, lecteur d'écran, réduction des animations : non testés (les animations de l'orbe s'arrêtent avec `prefers-reduced-motion`, réglé dans `tokens.css`).

**Composition.** Desktop 1440 : hero de 2 rangées + KPI 2/6 colonnes + bloc direct 250 px / raids, feuille en 1 à 4 colonnes. Tablette 768 : orbes réduits, KPI en deux rangées (2 puis 4), cartes de chaînes en 2 colonnes, « En ce moment » en une colonne. Mobile 390 et 320 : une colonne, KPI en 2 × 3, sections repliables.

**Risques techniques**
- **Bubble 3D** : texte SVG + `feSpecularLighting` ; environ 1 Ko de balisage, aucune police nouvelle (Inter 900 est déjà dans `app/src/assets/fonts`, police variable 100-900). Rendu calculé une fois, rien d'animé. Le cadrage dépend de la police chargée : le recalculer après `document.fonts.ready`. Dégradé de repli si le filtre n'est pas pris en charge : le texte reste lisible en dégradé plat.
- **SVG dans React** : un dégradé ou un marqueur défini dans un élément masqué (`display: none`) ne s'affiche pas dans Chrome, et deux instances avec le même `id` se volent leurs définitions (constaté pendant la maquette). Définitions communes une seule fois à la racine, `useId()` pour les autres.
- **Thème par page sur un socle `index.css` sombre seulement** : il faut une classe `.theme-light` qui redéfinit les variables shadcn (`--background`, `--card`, `--foreground`, `--muted-foreground`, `--border`…) sur le conteneur de la feuille, et retirer le ciel étoilé (`to2-sky`, `SKY_TABS` dans `App.tsx`) sous la feuille. Relevé rapide : `components/overview` utilise surtout des classes sémantiques (≈ 113) mais aussi 26 classes `zinc`/`white`/`black` codées en dur, à remplacer avant d'éclaircir.
- **Pont legacy** : la Vue d'ensemble reçoit ses données par `legacy:*` ; la maquette ne change ni l'ordre des données ni les calculs. Le déplacement des raids dans le hero est un déplacement de composant (`raid-ticker.tsx` → bloc « En direct »), pas de données.
- `file://` : la maquette s'ouvre en `file://` et charge Inter par chemin relatif ; le vrai build intègre déjà ses polices.

**Coût estimé : L.** Socle de thème (commun aux trois écrans) M + hero et Bubble M + feuille claire M + mobile (transposition, replis) M. Modèle conseillé (`SUIVI.md` §7) : Sonnet 5.5, effort medium (affichage cadré) ; une relecture de design Opus 5.5 high sur captures avant fusion.

**Décisions à trancher**
- **O1 — Raids dans le hero, en liste fixe.** Aujourd'hui le bandeau défile entre « Jour par jour » et « En ce moment ». *Recommandation : oui* ; c'est un signal du direct, et la liste règle les trois défauts du bandeau. Si non : garder la place actuelle mais adopter quand même la liste fixe.
- **O2 — Mobile : sections du bas repliées.** *Recommandation : oui*, avec « Recoupements » ouvert ; sinon la page mobile actuelle fait 10 440 px. À noter : `SUIVI.md` §4 dit « Téléphone : hors usage » (voir T2).
- **O3 — Bubble 3D en SVG calculé, sur ce seul titre.** *Recommandation : oui*, et ne pas le mettre sur les pages claires ni sur la Carte. Alternative : un mot-symbole pré-rendu (Blender, PNG/SVG) plus riche mais figé, plus lourd et non traduisible.

## 4. Écran 02 — Audiences en Light Editorial

**Intention.** Une page de lecture : fond clair, une idée forte en tête (« 96 % n'écrivent que sur une chaîne »), puis deux chapitres nets, « En commun » (sans sens) et « Qui va où » (avec sens). Le cosmique se limite au pictogramme de deux bulles qui se chevauchent à côté du titre et à la barre latérale.

**Ce qui change**
- Fond Dream White, cartes blanches, titres de chapitre à 26 px avec pictogramme, phrases d'intention mises en gras sur le point clé (« sans ordre ni sens », « Ici le sens compte »).
- Le chiffre 96 % passe en Orbit Purple 64 px, la répartition 1 / 2 / 3+ chaînes devient une barre empilée + un tableau aligné.
- **Matrice « Entre chaînes »** : cases teintées d'Orbit Purple selon le pourcentage (intensité plafonnée pour garder le texte foncé lisible), diagonale hachurée, en-tête d'angle « Viewers actifs de ↓ / vus aussi chez → », et un encadré qui montre l'asymétrie sur l'exemple xari/etoiles (6,8 % contre 4,3 %, mêmes 134 personnes). Les deux cases de l'exemple sont cerclées.
- « Carte des migrations » redessinée en 2D : planètes en colonne, arcs à droite vers le bas, à gauche vers le haut (même règle que la note existante), épaisseur selon le nombre de personnes, flèches, nombre et « raid » écrits sur l'arc ; barres des journées en boutons sélectionnables.
- « Solde » en barre divergente autour d'un axe zéro, avec le signe écrit (+35, −8) : la couleur n'est jamais la seule information.
- **Bloc Net Reach en pointillés : proposition, pas l'existant** (voir A1). Il montre comment distinguer le compte exact (pastille verte « Compte exact », sans ≈) de l'estimation (pastille or « Estimation », ≈ en tête, ± 2,3 %, « aujourd'hui exclu », cannibalisation « ± 3 points »).
- Mobile : chiffre au-dessus de la phrase ; filtre « Viewers » en grille 2 × 2 ; matrice remplacée par « Viewers actifs de [chaîne ▾] » et la liste de ses cases (le sens reste ligne → colonne), plus un lien vers la matrice entière à faire défiler ; « Chaîne par chaîne » et « Raids reçus » en cartes et lignes ; diagramme des migrations redessiné à la largeur du téléphone (police à 13 px, étiquettes ramenées à l'intérieur de l'arc si elles sortiraient de l'écran).

**Anomalies du §9 traitées ici**
| Anomalie | Traitement |
|---|---|
| 390 : contenu rogné à droite (`scrollWidth` 404) dans la matrice, « Chaîne par chaîne », « Raids reçus » | plus aucun tableau large sur mobile : matrice en liste par ligne choisie, tableaux en cartes. L'élément fautif du vrai code reste à identifier (probablement une largeur minimale de tableau) ; la maquette évite le problème, elle ne le diagnostique pas. |
| 320 : pastille « En… », texte en colonne d'un ou deux mots à côté de « 96 % » | barre d'état en toutes lettres ; chiffre au-dessus de la phrase (`02-audiences_mobile-320_haut.png`) |
| 768 : chevauchement d'en-tête | correctif du shell (`02-audiences_tablette-768_haut.png`) |

**Contenu préservé (grille §7)**
- [x] Toutes les sections, la phrase-clé et sa note (38 %, 91 %, « seules les chaînes suivies »), « Aller à » avec ses compteurs, filtre « Viewers » (4 choix) et sa portée, 7 paires, matrice 7 × 7 avec ses deux nombres par case, 4 KPI de « Qui va où » et la date du 24/11, note des 14 journées, 5 trajets, 5 journées, 8 lignes de « Chaîne par chaîne », raids, parcours nomades repliés, toutes les notes.
- [x] Matrice directionnelle, non symétrisée (desktop et mobile).
- [x] Exact et estimé explicitement distincts (bloc proposé).
- [~] Navigation vers les chaînes, tri, états vides (`byday=non`) et erreur : non dessinés ; la note « 4 journées passées… » est conservée.
- [ ] Clavier (sélecteur de ligne de la matrice, journées), lecteur d'écran (la matrice a une légende masquée et des en-têtes de ligne et de colonne) : non testés.

**Composition.** Desktop : 2 colonnes (paires / matrice, diagramme / trajets, raids / parcours), tableau pleine largeur. Tablette : une colonne, KPI 2 × 2. Mobile 390 et 320 : une colonne, cartes.

**Risques techniques**
- **Premier écran clair d'une application sombre** : même socle `.theme-light` que la feuille de l'écran 01. `components/audiences` : 39 classes sémantiques, 11 classes `zinc`/`white`/`black` en dur. Le ciel étoilé est retiré de cet onglet (conflit, voir T4).
- La carte des migrations actuelle anime des points le long des arcs : la maquette ne dessine que l'état figé ; les arcs et les flèches doivent rester lisibles sur fond clair (épaisseur minimale 1,5 px, encre violette).
- Le bloc Net Reach, s'il est retenu, n'est **pas** un changement visuel : il faut brancher Audiences sur les calculs de Rosters (`reachOf`, `period_reach`). Hors périmètre de la refonte graphique sans décision.

**Coût estimé : M** (L si A1 est accepté). Sonnet 5.5 medium ; Sonnet 5.5 high pour le diagramme des migrations s'il vit dans `legacy.js` (non vérifié).

**Décisions à trancher**
- **A1 — Net Reach dans Audiences ?** Le dossier C0 (§4, §7) le range dans le contenu d'Audiences, mais la page actuelle n'en a pas : il vit dans Rosters et dans la comparaison de chaînes (`CALCULS.md`). *Recommandation : non pour la refonte* ; garder Net Reach dans Rosters, mais y appliquer le motif « Compte exact / Estimation » de la maquette, et corriger le dossier C0. L'ajouter à Audiences serait une nouvelle fonction (règle de tri de `PRODUCT.md`).
- **A2 — Matrice sur mobile en liste par ligne choisie**, matrice entière en option. *Recommandation : oui.* Alternative : garder la matrice entière avec défilement horizontal annoncé et première colonne fixe (plus fidèle, moins lisible).
- **A3 — Diagramme des migrations en arcs 2D** à la place de la mise en page actuelle (planètes en colonne et flèches courtes). *Recommandation : à juger sur le vrai code* ; c'est la même règle de lecture, mais si le dessin est dans `legacy.js`, le coût monte.

## 5. Écran 03 — Carte en Dark Cosmic (chrome seulement)

**Intention.** La Carte reste le cœur et le moteur ne bouge pas : planètes, traits, noms, lueurs et la scène viennent de la capture actuelle, recadrée. Le chrome se fait plus discret et plus lisible : une ligne de statut, des commandes groupées par usage, une fiche compacte, une légende qu'on peut replier.

**Ce qui change**
- **Statut sur une ligne** : « 8 chaînes en direct · calme · liens depuis le 2 décembre · ⓘ ». L'humeur devient une petite étiquette ; le bouton ⓘ ouvre l'explication des « deux temps » (la planète dit le présent, les liens tout le détail gardé). « Passage · mynthos → etoiles » reste une bulle séparée, annoncée aux lecteurs d'écran.
- **Commandes en quatre groupes** : Menu | Pause, Globe | Zoomer, Dézoomer, Tout afficher, Recentrer, Remettre les chaînes à leur place | Aide. Boutons de 40 px, infobulle avec la touche (montrée au focus clavier sur Globe). Le bouton pressé a un fond et un liseré, pas de lueur.
- **Fiche** : nom, état, viewers et jeu, « Ouvrir dans Par chaîne », puis les voisines (part, personnes, sens « 612 vers xari · 548 depuis xari », « moins de 10 passages : sens non dit »). Hauteur limitée à 46 % de la scène comme aujourd'hui, avec un fondu qui signale qu'elle défile.
- **Légende** de retour sur la carte, en bas à droite, repliable (elle avait été rangée dans l'aide parce qu'elle masquait une planète, voir C1).
- **Mobile** : commandes dans une barre sous la carte (Menu, Pause, Globe, Tout voir, Recentrer, Aide, avec libellés), + et − flottants, fiche en feuille du bas (repliée par défaut), menu en feuille avec ses rubriques (Filtres, Vue, Aller, Journal, Outils), filtres actifs en puces retirables.
- **États** : préparation (anneau qui tourne, arrêté si « réduire les animations »), filtres trop stricts (le menu reste accessible, deux sorties), ciel fixe quand WebGL manque ou que le mouvement est réduit.

**Anomalies du §9 traitées ici**
| Anomalie | Traitement |
|---|---|
| 390 : pastille de statut sur 3 lignes, recouvre la carte | une ligne, largeur entière libérée par le départ des commandes vers la barre du bas ; « liens depuis le… » passe dans la bulle ⓘ et la légende (`03-carte_mobile-390.png`) |
| 1440 : couture horizontale vers y ≈ 790 | **non traitée** : c'est le fond (ciel), pas le chrome. La maquette la recadre hors champ. Cause probable : le ciel dessiné à une hauteur fixe ; à corriger à part, avant ou avec ce lot. |

**Contenu préservé (grille §7)**
- [x] Toutes les commandes et leurs raccourcis (M, P, G, +, −, 0, C, ?, Échap), fiche et voisines, menu et ses cinq rubriques, filtres (Statut, Langue, Jeu en cours, Audience minimale) avec leurs indications, légende (taille, étoile, trait 10 % → 50 %, date), états vide et chargement.
- [x] Moteur, positions, zoom, rotation, Globe, glisser-déposer : non touchés (la maquette ne les dessine pas, elle les montre en image).
- [ ] Lisibilité réelle des traits et des noms sous le nouveau chrome, en mouvement : à juger sur le vrai code. Le cercle pointillé « sélection (moteur) » est un repère de maquette.
- [ ] « Jeu en cours » n'est pas dessiné dans le menu mobile (manque de place dans le cadre) ; « Vue », « Aller », « Journal », « Outils » non dessinés.
- [ ] Les compteurs des filtres, les voisines de la fiche et le texte de l'état vide sont inventés pour l'illustration.

**Composition.** Desktop : scène pleine hauteur, statut en haut à gauche, commandes à droite, fiche en bas à gauche, légende en bas à droite. Mobile : scène de 594 px, statut en haut, zoom à droite, fiche en bas, barre de commandes hors de la scène. Tablette non dessinée : même disposition que desktop, la fiche passant à 360 px.

**Risques techniques**
- `map.tsx` (38 Ko) et le moteur dans `legacy.js` : barème « code risqué » de `SUIVI.md` §7. Déplacer les commandes sous la carte sur mobile change la hauteur de la scène : le moteur doit se recalculer (`fit`) sans saut.
- Flou de fond (`backdrop-filter`) sur le chrome : déjà utilisé aujourd'hui par la Carte ; coût GPU sur de grandes surfaces, à garder sur de petits panneaux.
- WebGL : le ciel actuel (`Galaxy`) a-t-il un repli ? Non vérifié ; l'état « ciel fixe » propose ce repli.
- Légende repliable : il faut mémoriser son état (stockage local), sinon elle masque de nouveau une planète à chaque visite.

**Coût estimé : M.** Sonnet 5.5 high (fichiers de la Carte). La couture du ciel : S, à part.

**Décisions à trancher**
- **C1 — Légende sur la carte, repliable**, ou seulement dans l'aide comme aujourd'hui. *Recommandation : sur la carte, repliée par défaut* (une puce « Légende »), dépliée à la première visite seulement.
- **C2 — Mobile : commandes sous la carte** (la scène perd environ 64 px) plutôt qu'en colonne par-dessus. *Recommandation : oui*, c'est ce qui libère la ligne de statut.
- **C3 — Fiche par-dessus la carte**, comme aujourd'hui, ou panneau latéral qui la pousse (rien n'est jamais masqué, mais la carte se recadre à chaque sélection). *Recommandation : par-dessus*, compacte et limitée à 46 %.

## 6. Décisions transversales (et critiques de `DESIGN.md` / du plan)

- **T1 — Encres pour le clair.** `DESIGN.md` §4 ne donne que des pastels de marque ; trois sur six sont illisibles en texte sur fond clair. *Recommandation : ajouter à la charte quatre encres* (violet #5B32E8, cyan #0A6F90, rose #A62D82, or #8A6100) pour le texte, les traits et les séries de données en Light Editorial ; les pastels restent pour les fonds, le décor et le sombre.
- **T2 — Investissement mobile.** `SUIVI.md` §4 : « Téléphone : hors usage, ordinateur seulement » ; `DESIGN.md` §10 demande des compositions mobiles réelles. Les deux sont des décisions de l'utilisateur. *Recommandation : corriger les défauts mobiles (pages lisibles à 320 et 390, plus rien de rogné) mais ne pas construire de fonctions propres au téléphone* (feuilles, barres dédiées) avant que l'usage mobile soit décidé. Les maquettes montrent la cible complète pour que tu choisisses en connaissance de cause.
- **T3 — Boutons de 48 px.** `DESIGN.md` §7 dit « boutons d'environ 48 px ». Sur un tableau de bord dense, 48 px partout gonfle chaque barre d'outils. *Recommandation : 48 px pour l'action principale et sur mobile (44 px minimum), 36 à 40 px pour les contrôles desktop* (segments, filtres, commandes de la Carte). C'est ce que montrent les maquettes.
- **T4 — Ciel étoilé et pages claires.** `SUIVI.md` §4 (25/11) : « le ciel étoilé porte l'atmosphère sur toutes les pages ». `DESIGN.md` (30/11) fait d'Audiences une page claire. Un ciel étoilé sous une page claire n'a pas de sens. *Recommandation : ciel sur les surfaces sombres seulement* (hero de la Vue d'ensemble, Carte, pages sombres) ; la charte la plus récente l'emporte, mais la décision du 25/11 doit être réécrite, pas contournée.
- **T5 — Barre latérale toujours sombre.** *Recommandation : oui* (repère stable, marque). Alternative : barre claire sur les pages claires (plus homogène, moins reconnaissable).

**Décisions de l'utilisateur du 02/12/2026 sur T1 à T5 et les points O/A/C** : propositions validées. T1 oui (quatre encres ajoutées à `DESIGN.md` §4). T2 : corriger les défauts mobiles sans fonctions propres au téléphone. **T4 modifiée** : le ciel étoilé s'applique **partout dans Overlap**, pas seulement sur les surfaces sombres ; pour rester lisible sous une page claire, il occupe une bande sombre en tête de page (en-tête et titre) et la feuille claire des analyses vient par-dessus. La maquette 02 (Audiences) n'a pas cette bande : à ajouter à l'étape 3 de l'implémentation. T3 : 48 px pour l'action principale et sur mobile, 36 à 40 px pour les contrôles desktop. T5 : barre latérale toujours sombre. Reportées dans `DESIGN.md` (v1.1).

## 7. Ordre d'implémentation proposé

Chaque étape est un lot réversible, avec `npm run build`, captures avant/après aux mêmes tailles que la baseline, et validation de l'utilisateur avant l'étape suivante.

1. **Socle et shell** : jetons dans `index.css` (sans changer l'existant sombre), classe `.theme-light` scopée, correctifs d'en-tête 768 et 320, barre d'état mobile. Règle les anomalies d'en-tête et de pastille sur toutes les pages. *S-M, Sonnet medium.*
2. **Correctifs mobiles sans changement de thème** : « Jour par jour » transposé, raids en liste fixe, Audiences sans tableau large à 390, étiquettes d'axe espacées. *M, Sonnet medium.*
3. **Audiences en Light Editorial** : premier écran clair, le plus simple à juger (une seule page, pas de moteur). *M, Sonnet medium, relecture Opus high.*
4. **Vue d'ensemble Mixed** : hero, titre Bubble 3D, bloc « En direct », feuille claire. *M-L, Sonnet medium, relecture Opus high.*
5. **Chrome de la Carte** puis, à part, la couture du ciel. *M + S, Sonnet high.*

**Critère d'abandon.** On revient au lot précédent (et au sombre pour la page concernée) si l'un de ces points se présente :
- une capture avant/après montre un KPI, une unité, une période ou une note de méthode disparus ou modifiés ;
- le thème clair exige de modifier `legacy.js` ou `legacy.css`, ou plus d'une trentaine de couleurs codées en dur par écran ;
- un texte principal reste sous 4,5:1 après correction des jetons ;
- le titre Bubble 3D demande une dépendance, une police téléchargée ou plus de 30 Ko ;
- le build `file://` ou le mode démo cesse de fonctionner ;
- après l'étape 3, l'utilisateur juge Audiences en clair moins lisible que la version sombre actuelle : on garde alors le sombre partout et seulement les correctifs des étapes 1 et 2.

## 8. Ce qui n'a pas été vérifié

- Clavier, ordre de tabulation, focus visible en situation, lecteur d'écran : non testés (rôles, libellés et `aria-*` sont posés dans les maquettes, sans essai).
- Performance (filtres SVG, flou de la Carte, poids réel), rendu sur le vrai code, comportement du moteur sous le nouveau chrome, animations réelles : non mesurés.
- Tablette de la Carte et des pages autres que les trois écrans : non dessinées.
- Les chiffres sont fictifs ; quelques-uns sont inventés pour l'illustration (bloc Net Reach, voisines de la fiche, compteurs des filtres de la Carte, texte de l'état vide). Rien ici ne valide un calcul.
- Rendus faits avec Chrome headless sur Windows (Inter chargé par chemin relatif) ; non essayés dans un autre navigateur.
