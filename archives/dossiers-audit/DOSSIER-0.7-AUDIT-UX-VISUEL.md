# DOSSIER 0.7 — AUDIT UX ET VISUEL

**Date : 30 novembre 2026**  
**Périmètre :** sources versionnées de `app/src/`, `DESIGN.md`, `PRODUCT.md`, `PLAN-REFONTE-V2.md` et `app/CLAUDE.md`.  
**Méthode :** audit statique du code et des règles CSS/React. Aucun lancement du dashboard avec données réelles ni campagne de captures multi-écrans n'a été effectué dans ce dossier. Les constats de rendu visuel réel restent donc à confirmer par captures.  
**Statut :** audit terminé, recommandations seulement. Aucun code, donnée, réglage, base ou déploiement modifié.

---

## 1. Synthèse exécutive

La base produit est solide : navigation structurée, pages spécialisées, tableaux et graphiques dédiés, composants partagés, états de chargement/vide, attention portée aux lecteurs d'écran et à la réduction des mouvements. La Carte conserve une place singulière et une aide détaillée. Le laboratoire Art Lab prouve que les éléments essentiels de Y2K DREAMSCAPE ont commencé à être explorés.

**L'écart principal est entre la charte officielle et l'application de production :**
- les tokens globaux de `app/src/index.css` restent construits autour d'un thème sombre unique et d'une ancienne palette (fond #09090b, surfaces zinc, violet #8b7cff) ;
- la structure `App.tsx` applique un ciel étoilé à presque tous les onglets et ne définit pas de composition Light Editorial ;
- la typographie de production reste Inter + JetBrains Mono ; le wordmark Bubble est dans l'Art Lab et la prévisualisation, pas dans la navigation de production ;
- le Light Editorial, le Mixed et les traitements glossy Y2K sont démontrés dans le laboratoire, mais ne constituent pas encore un système de thèmes opérationnel pour les pages de production.

Il ne s'agit pas d'un défaut de fonctionnement : c'est un **écart de maturité d'intégration de la nouvelle identité**. La priorité n'est pas d'ajouter des effets partout, mais de construire un langage visuel cohérent sans affaiblir la lecture des données.

## 2. Constats transversaux

### 2.1 Identité et système visuel

**Constaté**
- `DESIGN.md` définit explicitement Dark Cosmic, Light Editorial et Mixed, avec une typographie Bubble 3D réservée à la marque et aux grands titres.
- `index.css` déclare essentiellement un thème sombre à la racine. Les commentaires parlent eux-mêmes de thème sombre uniquement.
- Les composants de navigation utilisent des valeurs zinc/noir et l'ancien violet, et le fond étoilé est activé pour les onglets d'analyse.
- `BubbleWordmark`, `Soft3DScene`, les variantes de couleurs, le laboratoire WCAG et le Dashboard Preview sont confinés à `src/dev/art-lab` et chargés uniquement via `?artlab` en développement.
- La prévisualisation Art Lab met en scène un dashboard Mixed, mais ce n'est pas la page de production.

**Évaluation**
- Identité actuelle de production : cohérente et soignée dans son langage sombre, mais pas encore conforme à la direction Y2K DREAMSCAPE v1.0.
- Risque de patchwork si des éléments glossy/bubble sont ajoutés isolément avant les tokens et les règles de composition.
- Le logo actuel (deux cercles) est un signe fonctionnel ; il ne remplace pas le wordmark expressif demandé pour la marque.

### 2.2 Lisibilité des données et densité

**Points positifs**
- Inter et JetBrains Mono sont adaptés à l'interface fonctionnelle et aux chiffres tabulaires.
- Les composants partagés `Section`, `DataTable`, `Empty`, `Pending`, `Hero`, `Kpis` et les graphiques donnent une base de cohérence.
- Les notes méthodologiques et les limites de mesure sont présentes dans plusieurs parcours ; elles doivent être conservées lors de toute refonte.
- La Vue d'ensemble possède une navigation par sauts vers les grandes sections, ce qui répond à sa longueur.

**Points à vérifier**
- La Vue d'ensemble est volontairement longue et dense : vérifier la hiérarchie des sections, la visibilité des filtres et l'accès aux classements sur laptop et mobile.
- Les tables riches (Par jeu, Chat, historique de chaîne, rosters) doivent faire l'objet d'un contrôle réel à 320/375/768 px : débordement horizontal, colonnes prioritaires, actions et en-têtes.
- Les KPI de grande taille, notamment le pourcentage à 52 px dans Audiences, doivent être vérifiés avec les libellés français longs et les largeurs intermédiaires.
- Les surfaces translucides et le blur de l'en-tête/sidebar doivent être vérifiés sur les appareils modestes ; aucun benchmark n'a été fait ici.

### 2.3 Navigation et responsive

**Constaté**
- Sidebar fixe de 248 px sur desktop, navigation mobile en tiroir avec voile, fermeture par Échap, et fermeture lors du choix d'un onglet.
- Header collant, état du collecteur consultable dans une popover, boutons démarrer/arrêter.
- Les libellés des actions du header sont masqués sur petit écran ; le statut dispose d'un libellé court mobile.
- La Carte adapte l'ouverture de sa fiche chaîne sur mobile et propose gestes tactiles, zoom, aide et commandes.
- La landing a une composition responsive distincte et une action d'entrée claire.

**Risques à contrôler**
- Sur mobile étroit, le header cumule menu, statut et deux commandes ; vérifier que le statut ne devient pas trop comprimé et que les actions restent compréhensibles.
- Le tiroir de navigation devrait être contrôlé en parcours clavier/lecteur d'écran : annonce de l'état ouvert, ordre de focus, retour du focus au déclencheur et blocage du focus derrière le voile.
- Les éléments de navigation doivent être testés avec zoom navigateur à 200 % et textes de chaîne très longs.
- Le dashboard desktop ne doit pas être simplement réduit : la charte demande une recomposition éditoriale réelle.

### 2.4 Accessibilité et mouvement

**Points positifs observés dans le code**
- États `focus-visible` sur plusieurs contrôles et navigation.
- `aria-current`, labels de navigation, régions nommées, textes SR-only et annonces `role=status` présents.
- L'intro est désactivée en `prefers-reduced-motion` et en mode démo ; la Carte consulte également la préférence de mouvement réduit.
- Les transitions de navigation ont une variante `motion-reduce`.
- Les couleurs sémantiques et les commentaires de contraste montrent une intention de maintenir la lisibilité.

**À certifier**
- Le calculateur WCAG de l'Art Lab est un outil de prototype ; il ne prouve pas que toutes les combinaisons de production respectent les seuils.
- Vérifier contraste des textes secondaires, badges, états de graphiques, liens, focus et couleurs sur chaque futur thème.
- Vérifier navigation clavier complète, focus trap/retour de focus dans dialogues et tiroirs, lecteurs d'écran et zoom.
- Auditer les animations et transitions de l'ensemble de la Carte et des pages, pas seulement l'intro.

### 2.5 Architecture UI et risque de régression

- `App.tsx` orchestre les pages React mais conserve les filtres et sections legacy injectés via `dangerouslySetInnerHTML`.
- Les pages React consomment les événements `legacy:*` ; le moteur de données/calcul et le moteur de la Carte ne sont donc pas découplés.
- Les classes CSS historiques sont encapsulées en partie sous `.legacy`, mais les variables et surfaces restent partagées.
- Toute refonte du shell, des filtres ou de la Carte doit éviter de casser les éléments DOM attendus par legacy.
- Le HTML standalone produit par Vite et le script de publication restent des invariants. L'Art Lab est explicitement exclu du build de production : conserver cette séparation.

## 3. Matrice pages × thèmes × responsive

La colonne « thème cible » est une **recommandation issue de DESIGN.md**, pas un état actuellement implémenté.

| Page / zone | Rôle UX dominant | Thème cible | Points d'attention desktop | Points d'attention mobile |
|---|---|---|---|---|
| Landing / Intro | Découverte, marque | Dark Cosmic + accents Bubble | Hiérarchie hero, illustration et CTA | Texte avant illustration, intro désactivée si mouvement réduit |
| Shell / Navigation | Orientation et actions globales | Dark Cosmic compact | Sidebar 248 px, état actif, statut | Tiroir, focus, statut et commandes compactes |
| Vue d'ensemble | Synthèse + exploration | Mixed | Longueur, sauts, densité des KPI et sections | Réordonner les blocs, éviter les rangées de cartes trop longues |
| Carte | Exploration signature | Dark Cosmic | Lisibilité des orbites, liens, étiquettes et HUD | Gestes, fiche repliée, contrôles accessibles et lisibles |
| Audiences | Analyse et flux | Light Editorial | Matrices, comparaisons, notes de méthode | Matrices/graphes, grands KPI et sections longues |
| Rosters / Comparaison | Décision et rapport | Light Editorial | Net Reach, incertitude, tables et exports | Sélection de chaînes, tableaux et dialogues |
| Par chaîne | Analyse approfondie | Light Editorial avec identité de chaîne | Nombreux blocs, historique, raids, fidélité | Priorisation des sections et tables |
| Par jeu | Exploration comparative | Light Editorial | Tables et comparaison des catégories | Colonnes, labels de jeux longs |
| Chat | Analyse détaillée | Light Editorial | Tables multi-indicateurs, emotes, graphiques | Tables denses, filtres et légendes |
| Clip | Exploration de moments | Mixed léger ou Light Editorial | VOD, moments et clips | Cartes empilées, commandes et textes descriptifs |
| Réglages | Configuration | Light Editorial | Formulaires, sauvegardes, actions sensibles | Champs, confirmations et retours d'état |

**Lecture de la matrice :** le code actuel ne possède pas encore la bascule ou l'application systématique de ces thèmes par page. Il faut d'abord définir les règles de thème et de surface, puis les appliquer page par page.

## 4. Problèmes hiérarchisés

### P0 — à résoudre avant une généralisation visuelle
1. **Écart charte / production.** Pas de système complet Dark Cosmic / Light Editorial / Mixed opérationnel malgré la charte validée.
2. **Contrat de préservation.** Documenter les composants et zones legacy qui ne doivent pas être déplacés/supprimés pendant la refonte.
3. **Référence visuelle manquante.** Pas de baseline de captures vérifiées par page et viewport dans cet audit ; sans elle, les comparaisons avant/après seront subjectives.

### P1 — à traiter dans les prototypes et le design system
4. **Identité de marque pas encore intégrée.** Bubble Wordmark et assets 3D restent dans Art Lab.
5. **Responsive des vues denses non certifié.** Tables, filtres, KPI et header doivent être vérifiés sur petits écrans et zoom.
6. **Accessibilité multi-thèmes non certifiée.** Le laboratoire de contraste ne vaut pas validation de l'application entière.
7. **Densité de la Vue d'ensemble.** Confirmer les priorités et les sauts de section sur les usages réels, sans retirer de contenu.

### P2 — amélioration progressive
8. Harmoniser les états chargement/vide/erreur/succès dans les deux thèmes.
9. Définir les règles de motion et de 3D (où cela apporte du sens, où cela n'en apporte pas).
10. Vérifier les performances des surfaces floutées, assets et visualisations sur matériel modeste.

## 5. Prototypes à présenter avant toute implémentation

Ordre recommandé, aligné avec PLAN-REFONTE-V2.md :

1. **Vue d'ensemble Mixed** : première impression de marque + KPI et sections analytiques lisibles.
2. **Audiences Light Editorial** : matrice, flux, graphiques et notes méthodologiques.
3. **Carte Dark Cosmic** : conserver le moteur et les interactions ; ne travailler que l'habillage après captures de référence.
4. **Shell commun** : wordmark, sidebar, header, statut et navigation mobile.
5. **Écran mobile dense** : Par chaîne ou Chat, avec tables et filtres réels.

Chaque proposition devra montrer les états normal, chargement, vide et erreur, ainsi que les tailles desktop/tablette/mobile. Les visuels majeurs doivent être présentés pour validation avant intégration.

## 6. Plan de vérification visuelle

Captures à produire sur mode démo, sans toucher aux données de production :
- Desktop : 1440 × 900 et 1280 × 800.
- Tablette : 768 × 1024.
- Mobile : 390 × 844 et 320 × 720.
- Zoom navigateur : 200 % sur shell, dialogues et tableaux.
- États : chargement, vide, données longues, erreur/API indisponible, collecteur en alerte.
- Préférences : mouvement réduit, clavier seul, focus visible.
- Thèmes : Dark Cosmic, Light Editorial, Mixed.

Scénarios démo disponibles dans `app/CLAUDE.md` et `app/src/dev/demo.ts`. Ne pas utiliser de données réelles pour fabriquer les premières références visuelles.

## 7. Critères d'acceptation d'un futur lot UI

- Les fonctionnalités, calculs, filtres, interactions, données, API et exports sont inchangés.
- Les notes méthodologiques et limites de mesure restent visibles.
- Les pages utilisent le thème prévu et les composants partagés validés.
- Contrastes AA vérifiés pour texte normal, contrôles et graphiques.
- Navigation clavier, focus, lecteur d'écran et mouvement réduit testés.
- Captures avant/après aux mêmes viewports et états.
- Responsive vérifié sur les tailles définies, sans débordement non intentionnel.
- Build TypeScript/Vite et publication single-file préservés.
- Aucun asset/dépendance lourde ajouté sans justification et accord.
- Chaque lot est réversible et documenté.

## 8. Limites de cet audit

- Audit statique du code versionné, pas un audit complet de rendu navigateur.
- Pas de captures visuelles, de tests clavier réels, de test lecteur d'écran ou de mesures de performance réalisés dans ce dossier.
- Les données de démonstration peuvent ne pas représenter tous les cas de production.
- Le comportement du collecteur et les métriques sont hors périmètre, sauf pour identifier les invariants UI à préserver.
- Les constats de contraste issus des commentaires CSS n'ont pas été recalculés exhaustivement.

## 9. Conclusion et prochaine étape

Le produit dispose d'une bonne base fonctionnelle UI et d'un laboratoire visuel suffisamment avancé pour préparer les premières propositions. La refonte ne doit pas commencer par un remplacement global de CSS ou par l'ajout de 3D sur toutes les pages.

**Prochaine étape recommandée : dossier 0.8 — priorisation et plan de mise en œuvre**, en conservant une étape de validation utilisateur des prototypes avant tout changement. Le premier lot visuel à présenter devrait être la Vue d'ensemble Mixed, puis Audiences Light Editorial et la Carte Dark Cosmic.

Aucune modification applicative n'a été effectuée dans le cadre du dossier 0.7.
