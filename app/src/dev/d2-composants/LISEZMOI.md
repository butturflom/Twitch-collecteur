# D2 · composants communs : maquettes (05/12/2026)

Maquettes seulement : rien n'est appliqué au tableau de bord. `maquettes.html` s'ouvre en double-clic (`file://`), sans service externe ni dépendance. Il reprend les polices du tableau de bord (`../../assets/fonts`) et passe à la police système s'il est déplacé. Bascule en haut de page : A, B, C ou « Côte à côte » (grand écran) ; `?v=a|b|c|tout` dans l'adresse.

Le fichier n'entre pas dans le build : rien ne l'importe. Tailwind lisait pourtant tous les fichiers de `src/`, y compris ce HTML, et un mot qui ressemble à une classe ajoutait du CSS au tableau de bord (c'est arrivé avec `ease-in-out`). Depuis l'application (2.0.44), `index.css` exclut ce dossier (`@source not "./dev/d2-composants"`).

Choix de l'utilisateur (05/12), appliqués en 2.0.44 : sélecteur de période, boutons, puces, bouton « i » et notes de méthode inchangés ; cartes, états vide, erreur et chargement, badge de direct en variante A. La colonne « Aujourd'hui » de la maquette reste celle de la 2.0.43.

Contenu commun aux trois : sélecteur de période, échelle de boutons (principale, secondaire, discrète, icône, destructive, désactivée) ; puces avec compteur, bouton « i » ; cartes chiffre, liste classée, court tableau ; états vide, erreur, chargement ; badge de direct ; note de méthode. Chaque élément est montré au repos, au survol, pressé, sélectionné, au focus clavier et désactivé. La colonne « Aujourd'hui » reproduit l'existant (2.0.43).

Règles appliquées aux trois : cibles de 36 px (segments, puces) et 40 px (boutons, « i », icône) sur bureau ; 48 px pour l'action principale, et pour tout contrôle sous 600 px ou sur écran tactile. Deux lueurs seulement : `--glow-action` sur « Démarrer l'écoute », `--glow-ambient` sur l'orbe du hero. Pressé et focus sans lueur ; la puce choisie porte une coche ; l'erreur a un signe, la couleur d'alerte, une action et `role="alert"`. Pas de flou ; immobile avec les mouvements réduits. Le gros chiffre des cartes est en Inter à chiffres tabulaires, comme sur la Vue : en JetBrains Mono, l'espace des milliers prend une case entière. JetBrains Mono reste dans les tableaux et les listes.

## Les trois variantes

| | Principe | Ce que ça coûte à appliquer | Contraste minimum du texte actif |
|---|---|---|---|
| **A · Sobre** | Surfaces pleines `deep-space`, bord `nebula-border`, rayon 16. Aucun reflet ; l'irisé ne vit que dans l'orbe du hero. | Le moins cher : jetons de surface, un composant `Segmented`, des variantes de `Button`, une `Card`, un `EmptyState`/`ErrorState`/`Loading`, un `LiveBadge`. CSS simple, aucune superposition. | **4,69:1** (survol du bouton principal, `#7a52ff`) |
| **B · Glossy** | Contrôles en gel (dégradés, reflet spéculaire), formes pilules, cartes à 24 px dont le bord reçoit une lumière irisée (cyan, violet, rose, or) sur un quart du tour. | Le plus cher : un pseudo-élément masqué (`mask-composite`) par carte, à concilier avec les cartes de `legacy.css` ; des dégradés à recontrôler un par un (le reflet pâlit le haut du bouton) ; plus de risques sur les vieux Chrome. | **4,96:1** (survol du bouton principal, reflet compris ; 5,58 sans reflet) |
| **C · Intermédiaire** | Formes de B (pilules), matière de A (mate). Un filet irisé d'un pixel en haut des cartes, un gel léger sur l'action principale. | Proche de A : les rayons changent et chaque carte reçoit un trait de 1 px en `::before`, sans masque. | **4,69:1** (survol du bouton principal) |
| Aujourd'hui | Cartes gris presque noir (rayon 14), quatre styles de sélecteur, hauteurs de 24 à 48 px, trois badges de direct. | — | 4,59:1 (bouton principal `#6f5ff0`) ; désactivé 2,3:1 |

Mesure faite dans Chrome, texte par texte, formule WCAG 2.x. Fonds semi-transparents composés jusqu'au ciel ; dégradés pris à leur arrêt le plus défavorable ; textes désactivés exclus, comme le permet le WCAG. Hors texte : anneau de focus cyan 11,7:1 sur `deep-space`, liseré de sélection `#8f7bd8` 4,56:1 sur `orbit-surface`.

Communs aux trois :
- **Badge** : « En direct », rouge de direct conservé, point qui bat lentement, sans lueur. Il remplace « LIVE » (vert), « Live » et « En direct ». Son pendant neutre est « Hors ligne » ; une forme réduite (point sur la planète, texte pour les lecteurs d'écran) sert aux endroits étroits.
- **Notes de méthode** : A les pose sur un fond `#120f20`. B et C effacent le ciel sous la note : voile `cosmic-black` à 94 %, bords doux, sans cadre.

## Recommandation : C, avec le ciel atténué sous les notes

- **C garde la donnée mate.** Chiffres, barres et tableaux restent sur des surfaces pleines, comme dans A. La lumière tient à un trait par carte et au bouton principal ; l'orbe garde sa rareté.
- **B dilue l'irisé.** Sur Par chaîne (5 400 px de cartes à 1440), chaque carte aurait sa lumière de bord : l'irisé deviendrait du bruit. C'est le contraire de la planche de référence, où l'irisé vit dans le vide. B coûte aussi le plus et demande de recontrôler chaque dégradé.
- **A frôle le tableau de bord générique** que `DESIGN.md` §1 refuse. C coûte presque le même prix, et ses pilules donnent la signature Y2K.
- **Notes de méthode** : le ciel atténué garde la continuité du ciel sans ajouter de cadre (la page en a déjà beaucoup) ; le texte reste à 10,5:1 même sur une étoile.

## Questions à trancher

1. Variante : C (recommandée), A ou B ? Elles peuvent se combiner : le gel de B réservé à la page d'accueil et au hero, C partout ailleurs.
2. Notes de méthode : ciel atténué (recommandé) ou fond sous la note ?
3. Anneau de focus : cyan de marque (déjà sur la Carte), au risque de le confondre avec la série cyan (« nombre annoncé par Twitch ») ? Sinon blanc.
