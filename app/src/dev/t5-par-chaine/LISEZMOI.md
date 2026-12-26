# Prototype des thèmes : les pages en clair et en sombre (OPT-T5, puis D24-4)

Prototype isolé, jetable (SUIVI.md D22-2). Il réutilise les vrais composants du tableau de bord avec les données fictives de la démo.
Il a servi à montrer chaque page à l'utilisateur avant sa mise en service ; toutes le sont depuis la 2.15.0 (25/12).
Rien de ce dossier n'entre dans `twitch-overlap.html`.

## Construire et ouvrir

```bash
cd app
npx vite build --config src/dev/t5-par-chaine/vite.config.ts
```

Sortie : `src/dev/t5-par-chaine/dist/index.html` (non versionnée), à ouvrir en double-clic. Sélecteur de thème en bas du menu
depuis la 2.7.0, celui de l'application (Clair, Sombre, Système ; sombre par défaut depuis la 2.16.0, rien n'est enregistré). `?theme=clair|sombre|systeme` force le choix au chargement.

## Critères go / no-go (écrits avant la construction, le 22/12)

À vérifier dans chaque thème. Un critère raté reste marqué raté. Le verdict appartient à l'utilisateur.

| Réf. | Critère | Seuil |
|---|---|---|
| C1 | Contraste du texte réellement rendu | 4,5:1 ; 3:1 pour le grand texte (24 px, ou 18,66 px en gras) |
| C2 | Contraste des éléments d'interface et graphiques (focus, contour de sélection, champs, courbes, barres, points d'état) | 3:1 |
| C3 | Lisible sans débordement horizontal à 320 et 390 px | aucun élément hors écran hors zone qui défile |
| C4 | `prefers-reduced-motion` respecté | aucune animation en boucle, transitions de déplacement coupées |
| C5 | Navigation au clavier, focus visible | tout élément atteignable montre un repère de focus |
| C6 | Poids du HTML (budget proposé, à valider) | prototype ≤ production + 100 Kio bruts ; surcharge du thème clair ≤ 20 Kio bruts |
| C7 | Mêmes chiffres dans les deux thèmes | texte de la page identique |
| C8 | États couverts | trois onglets, infobulles, menus ouverts, sélecteur de chaîne, chaîne en direct et hors ligne |
| C9 | Isolement | production identique octet pour octet ; en `file://`, 0 erreur, 0 requête, aucun nom de chaîne réel |

## Résultats mesurés (22/12)

Méthode : Chrome headless sur le HTML produit, ouvert en `file://`. Contrastes calculés sur les styles rendus (pas sur les pixels) : les
dégradés, photos et planètes ne sont pas mesurés, et la saturation d'un filtre est ignorée. Tailles : 1440×900, 390 et 320 px.

| Réf. | Clair | Sombre |
|---|---|---|
| C1 texte | **réussi** : 0 raté sur 19 états, minimum 4,51 (bouton « Démarrer l'écoute ») | **réussi** : 0 raté sur 19 états, minimum 4,58 |
| C2 interface | **réussi** : 0 raté, minimum relevé 3,26 | **raté** (valeurs de production, inchangées) : contour des bascules 30 jours, Graphique, Tableau 1,32 à 1,37 ; bord du sélecteur de chaîne 1,30 ; points d'état gris 1,95 à 2,08 |
| C3 320 et 390 px | **réussi** : aucun débordement de page ; à 320 px les onglets défilent de 16 px dans leur zone | idem |
| C4 mouvement réduit | **raté, mineur** : aucune boucle, mais 2 chevrons « Afficher les autres » gardent une rotation de 200 ms (`overview/parts.tsx`) | idem |
| C5 clavier et focus | **réussi** : 54 à 65 arrêts par onglet, tous à 3:1 au moins | **réussi** |
| C6 poids | **réussi** : 1 418 667 octets contre 1 362 995 (+55 Kio) ; surcharge claire 8,6 Kio | même fichier |
| C7 mêmes chiffres | **réussi** : texte identique avant et après la bascule | |
| C8 états | trois onglets, infobulles (courbe, barres, définition), vue tableau, menu d'état, sélecteur ouvert et filtré, indicateurs dépliés, lives précédents, navigation mobile, chaîne en direct et hors ligne | |
| C9 isolement | **réussi** : `twitch-overlap.html` identique octet pour octet ; 0 requête, 0 erreur ; 51 noms réels cherchés, 0 trouvé | |

## Version retenue du clair : « Vif » (22/12)

Première version : « On le garde pour la suite mais je le trouve bien trop pâle » (D22-3). Deux forces ont alors été proposées, Soutenu et
Vif ; l'utilisateur a choisi **Vif** et demandé d'harmoniser le haut et le bas de page, qui étaient blancs, avec le violet (D22-4). La force
Soutenu a été retirée du prototype (elle reste dans l'historique, commit 8f80f5c). Le sombre n'a pas changé.

| Rôle | Première version | Vif, retenu |
|---|---|---|
| Fond des pages | #AAA0C5 | #7440D8 |
| Barre latérale, haut et bas de page | #C2B9D7 et #F5F2FA, texte sombre | #32167A, texte clair |
| Champs et boutons posés dessus | blanc ou lavande | #472596, bord #A78BE8 |
| Cartes | #F5F2FA | #FFFFFF |
| Texte posé sur le fond | #211B35, #2F2845 | #FFFFFF, #F3ECFF |
| Onglet choisi | lavande, contour violet | violet plein #9254E8, texte blanc |
| Période et thème choisis (haut et bas de page) | lavande, contour violet | violet plein #9254E8, contour blanc |
| Couleurs des chaînes | 68 % de luminosité | 78 %, plus saturées |

Le bas de page (choix du thème) n'existe que dans le prototype.

Mesures refaites en clair : texte, 19 états, 0 raté, minimum 4,51 ; interface, 19 états, 0 raté, minimum 3,06 ; clavier, 0 repère de focus
sous 3:1 (54, 65 et 65 arrêts) ; aucun débordement de page à 320 et 390 px ; 0 requête, 0 erreur. Poids : 1 424 068 octets. Cette palette
s'écarte du « violet désaturé » F03 de l'OADS, à la demande de l'utilisateur.

Les tableaux au-dessus et au-dessous décrivent la première version.

## Ajustements de couleurs (thème clair)

Contraste donné face au fond le plus défavorable où la couleur sert. « — » : l'OADS ne donne pas de valeur pour ce rôle.

| Rôle | Valeur OADS | Valeur retenue | Raison | Avant → après |
|---|---|---|---|---|
| Texte secondaire hors carte (fond #AAA0C5) | #625B75 | #2F2845 (#625B75 gardé dans les cartes) | illisible sur le fond | 2,6 → 5,7 |
| Texte de la barre latérale (#C2B9D7) | #625B75 | #2F2845 | illisible | 3,4 → 7,4 |
| Bouton d'action (texte blanc) | #9254E8 | #9254E8, inchangé (D22-1) | passe de justesse : ne pas l'éclaircir | 4,51 |
| Contour de sélection | #9254E8 | #9254E8 gardé, posé sur carte ou lavande (bascules posées sur le fond : fond de carte ajouté) ; #7C3AED dans la barre latérale et le menu | 1,8 sur le fond | 1,8 → 4,1 |
| Anneau de focus, liens | — (#9254E8 dans le candidat) | #5B21B6 | violet trop clair sur le fond | 1,8 → 3,7 |
| Élément choisi (remplissage) | — (indigo sombre) | #E4D7FB, texte #211B35 | texte sombre lisible | — |
| Erreur, alerte, succès | — (valeurs sombres) | #A81B12, #7C4300, #11603A | sur carte | 1,5 à 2,5 → 6,7 et plus |
| Données Twitch, chat, messages | — | #2F55C4, #0D6B55, #565B85 | même raison | 1,8 à 2,8 → 5,8 et plus |
| Rampe de données 1, 2, 3 | — | #2D3566, #4D5A94, #6C79B0 | ordres de grandeur plus soutenus | 1,4 à 4,6 → 3,8 et plus |
| Couleurs des chaînes (données) | — | affichées à 68 % de luminosité, teinte gardée | marge sur carte et sur les pistes des barres | 2,8 à 3,6 → 5,4 et plus |

## Repris dans le code (OPT-T6, 2.6.3)

Le prototype affiche maintenant les vrais composants avec la feuille `themes/clair-candidat.css` ; `t5.css` ne porte plus que la barre du prototype.

- [x] `charts/line-chart.tsx` et `charts/bar-chart.tsx` : encres, grille, réticule, barre survolée (rôles `--graphe-*`).
- [x] `channel/history.tsx` : série « Moyenne » (`--serie-moyenne`).
- [x] `channel/channel-switcher.tsx`, `channel/channel.tsx`, `channel/more.tsx`, `channel/raid-bilan.tsx`, `ui/page-tabs.tsx`,
  `global-filters.tsx`, `app-header.tsx`, `app-sidebar.tsx`, `overview/parts.tsx` : rôles à la place des blancs translucides.
- [x] `shared/segmented.tsx` et `charts/frame.tsx` : fond propre en clair (`--bascule-fond`).
- [x] `channel/raid-reco.tsx` : message « Commande copiée » (`--retour-fond`).
- [x] `index.css` : ombres nommées en rôles ; `--primary-strong`, `--state-error-*`, `--live-*`, `--idle` ont leur valeur claire.
- [x] Couleurs des chaînes : variante claire à la source (`lib/teinte.ts`), plus de filtre CSS. Planètes (images) inchangées.
- [x] Chevrons « Afficher les autres » : immobiles en mouvement réduit (C4 réussi).
- [ ] `ui/button.tsx` : non modifié ; l'anneau de focus du clair vient de la feuille (`data-slot="button"`).
- [ ] Autres pages (Audiences, Rosters, Par jeu, Chat, Clip, Vue d'ensemble, Réglages, panneaux de la Carte), matrices, exports et rapports : non repris.

Mesures refaites en clair après la reprise : texte et interface, 0 raté sur 19 états (minimum 4,51 et 3,58) ; 0 repère de focus sous 3:1
(54, 65 et 65 arrêts) ; aucun débordement de page à 320 et 390 px ; aucune boucle ni transition de déplacement en mouvement réduit.
Écarts de rendu avec le prototype d'avant : barres non survolées un peu moins estompées (0,8 au lieu de 0,7), ombre parasite disparue sous
le groupe « Sur Twitch » à 390 px, ombre de l'infobulle adoucie, ombres de cartes à peine différentes.

## Réserves

- Polices de l'OADS (Bricolage Grotesque, Manrope) absentes du dépôt : Inter est gardé.
- Le sombre du prototype a la barre de thème en plus ; le reste vient des feuilles de production.
- Défauts vus, présents aussi en sombre, non corrigés : un nom coupé à gauche dans « Ses voisines » ; la légende « Couleurs du point »
  affiche quatre points gris (la règle `.dot` de l'ancien code l'emporte).
- Seule « Par chaîne » est préparée : la navigation vers les autres pages est refusée. Carte, exports et rapports non traités.
- La liste noire de la vitrine contient aussi des mots du code (Réglages, collecteur, supabase, twitch.tv) et des emotes du classement du
  chat : ils restent dans le fichier, comme en production. Seuls les noms de chaînes ont été retirés.

## Lot Audiences (OPT-T7, 2.6.4, 22/12)

Le prototype s'ouvre sur **Audiences** ; la navigation passe à **Par chaîne** et revient. Les autres entrées sont grisées et sans effet.
`?page=channel` (ou `?profil=…`) ouvre Par chaîne, `?audiences=migrations|commun|raids` choisit l'onglet. Le titre visible est « Prototype
thème clair » ; le dossier garde son nom. Les paramètres de la démo (`&aud=vide`, `&beaucoup`, `&byday=non`…) marchent aussi.

Mesuré en clair sur Audiences : texte à 4,5:1 au moins, interface à 3:1 au moins, repères de focus à 3:1 au moins, aucun débordement de
page à 320 et 390 px, aucun mouvement en mouvement réduit, 0 requête, 0 erreur. Exception voulue : au survol d'un trajet, les autres arcs
s'effacent (leurs nombres restent lisibles).

## Lot Par jeu (OPT-T7, 2.6.5, 22/12)

Le prototype s'ouvre sur **Par jeu** ; la navigation passe à **Audiences** et **Par chaîne**, les autres entrées sont grisées.
`?page=audiences|channel|game` choisit la page, `?jeu=classement|changements|chevauchement` l'onglet de Par jeu.

Mesuré en clair sur Par jeu, démo et états fictifs (30 catégories, matrice 8 × 8, vide, sans API, chargement, erreur) : texte à 4,5:1 au
moins, interface à 3:1 au moins (les petites barres de repère sous les valeurs et les hachures, décoratives, ne sont pas mesurées), repères
de focus à 3:1 au moins, aucun débordement de page à 320 et 390 px (les onglets défilent dans leur zone : 84 px à 320, 14 px à 390),
aucun mouvement en mouvement réduit, 0 requête, 0 erreur.

## Lot Clip (OPT-T7, 2.6.6, 22/12)

**Clip** rejoint le prototype (`?page=clip`). Mesuré en clair, démo et états fictifs (une chaîne, hors live, sans moment, sans clip, clips non
couverts, chargement, erreur) : texte à 4,5:1 au moins, interface et repères de focus à 3:1 au moins, aucun débordement de page à 320 et
390 px, 0 requête, 0 erreur.

## Lot Chat (OPT-T7, 2.6.7, 22/12)

**Chat** rejoint le prototype (`?page=chat`, onglets `?chat=ambiance|comparaison|participation`). Mesuré en clair, démo et états fictifs (une
chaîne en direct ou hors ligne, vide, sans API, chargement, erreur) : texte à 4,5:1 au moins, interface et repères de focus à 3:1 au moins,
aucun débordement de page à 320 et 390 px (à 320, les onglets défilent de 45 px dans leur zone ; les tableaux de Participation défilent dans la
leur), aucun mouvement en mouvement réduit, 0 requête, 0 erreur.

## Lot Rosters (OPT-T7, 2.6.8, 22/12)

**Rosters** rejoint le prototype (`?page=rosters`, onglets `?rosters=mes-rosters|comparateur` ; `&exemples=non` : aucun roster). Les rosters
créés, modifiés ou supprimés ici restent en mémoire : un rechargement les oublie. PDF, CSV et image sortent de données fictives (la règle
`base-uri` du prototype accepte `file:`, sinon le PDF laissait une erreur dans la console). Mesuré en
clair, démo et états fictifs (vide, attente, estimation en cours, en erreur ou absente, chevauchement illisible ou trop court, roster coupé à
30 chaînes, Comparateur, chaque fenêtre) : texte à 4,5:1 au moins, interface à 3:1 au moins, aucun débordement de page à 390 px, 0 requête,
0 erreur. Restent, identiques en sombre : à 320 px, le bouton « 90 jours » de la fenêtre des chiffres est coupé ; au clavier, la liste des
onglets peut recevoir un arrêt sans repère visible.

## Lot Vue d'ensemble (OPT-T7, 2.6.9, 22/12)

Le prototype s'ouvre sur la **Vue d'ensemble** (`?page=overview`, onglets `?ensemble=radar|trafic|hall-of-fame` ; `&accueil` : la page d'accueil).
Mesuré en clair à 1440, 390 et 320 px, démo et états fictifs : texte à 4,5:1 au moins, interface et repères de focus à 3:1 au moins, texte
sélectionné à 4,5:1 au moins, aucun débordement de page, aucune animation en boucle en mouvement réduit, 0 requête, 0 erreur. Identiques
en sombre : à 320 px l'infobulle d'une courbe peut dépasser le bord du graphique, et les tableaux du Hall of Fame défilent dans leur zone.

## Lot Réglages (OPT-T7, 2.6.10, 22/12)

**Réglages** rejoint le prototype (`?page=settings`, onglets `?reglages=chaines|connexions|donnees`) : seule la **Carte** reste grisée. La démo
de l'application montre là de vrais noms de chaînes (anomalie OPT-A1) ; le prototype garde sa liste fictive (orbitale, perseide, cassiope,
novae). Rien n'est enregistré : stockage en mémoire, réseau coupé ; « Générer un jeton » échoue donc volontairement, sans requête. Ne saisis
pas de vraie clé. Mêmes mesures et mêmes résultats qu'au lot précédent ; à 320 px les trois onglets défilent de 10 px (identique en sombre).

## Menu, en-tête et Vue d'ensemble d'après la version C (2.7.0, D24-4, 25/12)

Le prototype montre le menu, l'en-tête et la **Vue d'ensemble** Playful Intelligence, en clair et en sombre ; les autres pages gardent leur
contenu actuel dans ce cadre, et la **Carte** reste grisée. L'ancienne barre du bas est retirée : le choix du thème est celui du menu.
Mesures de ce lot, faites en démo dans les deux thèmes : `CHANGELOG.md`, « Tableau de bord 2.7.0 ».

## Audiences d'après la version C (2.8.0, D25-1, 25/12)

Le prototype montre **Audiences** (`?page=audiences`, onglets `?audiences=migrations|commun|raids`), en clair et en sombre. Mesures de ce
lot, faites en démo dans les deux thèmes : `CHANGELOG.md`, « Tableau de bord 2.8.0 ».

## Rosters d'après la version C (2.9.0, D25-2, 25/12)

Le prototype montre **Rosters** (`?page=rosters`, onglets `?rosters=mes-rosters|comparateur`), en clair et en sombre. Mesures de ce lot,
faites en démo dans les deux thèmes : `CHANGELOG.md`, « Tableau de bord 2.9.0 ».

## Par chaîne d'après la version C (2.10.0, D25-3, 25/12)

Le prototype montre **Par chaîne** (`?page=channel`, onglets `?profil=voisinage|courbes|lives`), en clair et en sombre. Mesures de ce
lot, faites en démo dans les deux thèmes : `CHANGELOG.md`, « Tableau de bord 2.10.0 ».

## Par jeu d'après la version C (2.11.0, D25-4, 25/12)

Le prototype montre **Par jeu** (`?page=game`, onglets `?jeu=classement|changements|chevauchement`), en clair et en sombre. Mesures de
ce lot, faites en démo dans les deux thèmes : `CHANGELOG.md`, « Tableau de bord 2.11.0 ».

## Chat d'après la version C (2.12.0, D25-5, 25/12)

Le prototype montre **Chat** (`?page=chat`, onglets `?chat=ambiance|comparaison|participation`), en clair et en sombre. Mesures de
ce lot, faites en démo dans les deux thèmes : `CHANGELOG.md`, « Tableau de bord 2.12.0 ».

## Clip d'après la version C (2.13.0, D25-6, 25/12)

Le prototype montre **Clip** (`?page=clip`), en clair et en sombre. Mesures de ce lot, faites en démo dans les deux thèmes :
`CHANGELOG.md`, « Tableau de bord 2.13.0 ».

## Réglages d'après la version C (2.14.0, D25-7, 25/12)

Le prototype s'ouvre sur **Réglages** (`?page=settings`), en clair et en sombre. Mesures de ce lot, faites en démo dans les deux
thèmes : `CHANGELOG.md`, « Tableau de bord 2.14.0 ».

## La Carte d'après la version C (2.15.0, D25-8, 25/12)

Le prototype s'ouvre sur la **Carte** (`?page=map`), en clair et en sombre : plus aucune page n'est grisée. Le moteur y dessine 12 chaînes et
3 000 viewers fictifs (`&planetes=N` : N chaînes en direct). Mesures de ce lot, faites en démo dans les deux thèmes : `CHANGELOG.md`,
« Tableau de bord 2.15.0 ».
