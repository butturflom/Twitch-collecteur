# Prototype OPT-T5 : page « Par chaîne » en clair et en sombre

Prototype isolé, jetable (SUIVI.md D22-2). Il réutilise les vrais composants du tableau de bord avec les données fictives de la démo.
Rien de ce dossier n'entre dans `twitch-overlap.html`.

## Construire et ouvrir

```bash
cd app
npx vite build --config src/dev/t5-par-chaine/vite.config.ts
```

Sortie : `src/dev/t5-par-chaine/dist/index.html` (non versionnée), à ouvrir en double-clic. Sélecteur de thème en bas de page
(Clair, Sombre, Système ; système par défaut, rien n'est enregistré). `?theme=clair|sombre|systeme` force le choix au chargement.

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

## Deuxième version du clair (22/12)

Retour de l'utilisateur sur la première version : « On le garde pour la suite mais je le trouve bien trop pâle » (D22-3). Le prototype
propose deux forces, à choisir en bas de page (`?force=soutenu|vif`). Le sombre n'a pas changé.

| Rôle | Première version | Soutenu (par défaut) | Vif |
|---|---|---|---|
| Fond des pages | #AAA0C5 | #AB94EE | #7440D8 |
| Barre latérale | #C2B9D7, texte sombre | #4B2CA3, texte clair | #32167A, texte clair |
| Cartes et en-tête | #F5F2FA | #FFFFFF | #FFFFFF |
| Texte posé sur le fond | #211B35, #2F2845 | #1A1233, #241748 | #FFFFFF, #F3ECFF |
| Onglet ou bascule choisi | lavande, contour violet | violet plein #9254E8, texte blanc | idem |
| Couleurs des chaînes | 68 % de luminosité | 78 %, plus saturées | idem |

Mesures refaites en clair, pour chaque force : texte, 19 états, 0 raté, minimum 4,51 ; interface, 19 états, 0 raté, minimum 3,06 ; clavier, 0
repère de focus sous 3:1 ; aucun débordement de page à 320 et 390 px ; mêmes chiffres que le sombre ; 0 requête, 0 erreur. Poids :
1 423 400 octets (+59 Kio sur la production). Ces deux palettes s'écartent du « violet désaturé » F03 de l'OADS, à la demande de l'utilisateur.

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

## À reprendre dans le code en OPT-T6

Ces couleurs sont écrites en dur : le prototype les surcharge par CSS (`t5.css`), aucun composant n'a été modifié.

- `charts/line-chart.tsx` (objet `ink`, réticule) et `charts/bar-chart.tsx` : encres, grille, fond des infobulles.
- `channel/history.tsx` : série « Moyenne » en #9a9aa8.
- `channel/channel-switcher.tsx`, `channel/channel.tsx`, `channel/more.tsx`, `ui/page-tabs.tsx`, `global-filters.tsx`,
  `app-header.tsx`, `app-sidebar.tsx`, `overview/parts.tsx` : `text-white`, `bg-white/…`, `border-white/…`, ombres noires.
- `shared/segmented.tsx` : pas de fond propre, à poser sur une surface.
- `channel/raid-reco.tsx` (message « Commande copiée ») : `bg-green-600`, `text-white`.
- `ui/button.tsx` : `text-white` et anneau de focus à 50 % d'opacité, trop pâle en clair.
- `index.css` : `--primary-strong` hérite de l'indigo (le bouton « Démarrer l'écoute » du candidat restait indigo) ; ombres nommées et
  `--state-error-*`, `--live-*`, `--idle` sans valeur claire.
- Couleurs des chaînes : prévoir une variante claire à la source plutôt qu'un filtre.

## Réserves

- Polices de l'OADS (Bricolage Grotesque, Manrope) absentes du dépôt : Inter est gardé.
- Le sombre du prototype a la barre de thème en plus ; le reste vient des feuilles de production.
- Défauts vus, présents aussi en sombre, non corrigés : un nom coupé à gauche dans « Ses voisines » ; la légende « Couleurs du point »
  affiche quatre points gris (la règle `.dot` de l'ancien code l'emporte).
- Seule « Par chaîne » est préparée : la navigation vers les autres pages est refusée. Carte, exports et rapports non traités.
- La liste noire de la vitrine contient aussi des mots du code (Réglages, collecteur, supabase, twitch.tv) et des emotes du classement du
  chat : ils restent dans le fichier, comme en production. Seuls les noms de chaînes ont été retirés.
