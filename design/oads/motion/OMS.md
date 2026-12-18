# OMS — Overlap Motion System v0.6
TR-03.05 — première spécification candidate, 18 décembre 2026.

## 1. Portée et autorités
Lire la [constitution](../01-CONSTITUTION.md), le [registre DEC](../transfert/REGISTRE-DECISIONS.md), [OUI](../ui/OUI.md), [ODVS](../odvs/ODVS.md) et les annexes REC-05/06 pertinentes. DEC-046–049 sont des orientations O, DEC-050 une proposition P, DEC-057/058 des paramètres T. Les règles OMS détaillées ci-dessous sont des propositions de consolidation, non des décisions nouvelles. Aucun moteur, bibliothèque ou chantier d'implémentation autorisé. Les règles existantes de sécurité et d'intégrité priment.

## 2. DA09.00 — Playful Flow
Doux, ludique, précis, continu, adaptatif. Le mouvement explique une action ou une relation ; il ne retarde pas l'accès aux chiffres. Six familles : fonctionnel (navigation), feedback (action), expressif (identité), analytique (mise à jour), spatial (orientation), ambiant (décor). Intensités candidates M0 statique, M1 discret, M2 fonctionnel, M3 expressif, M4 immersif, M5 démonstration isolée. Intensité distincte du profil de qualité GPU. Functional privilégie M0–2 ; Expressive M1–3 ; Immersive M1–4 ; M5 hors analyse courante. Aucun mouvement permanent obligatoire. La sélection d'une planète ne change pas sa taille analytique. Les anneaux restent décoratifs. Bean conserve silhouette et couleur ; une gestuelle illustrative ne démontre aucun comportement individuel.

## 3. DA09.01 — Motion Tokens
Voir [catalogue candidat](MOTION-TOKENS.md). Les tokens sont une branche logique de l'OTR, non un registre concurrent. Séparer primitives, rôles sémantiques et exceptions documentées. Une animation interrompue repart de l'état visuel courant, mais la cible analytique reste le dernier état validé. Prévoir annulation, inversion, retargeting, pause, reprise, saut à la cible et remplacement. Ne pas empiler des animations à chaque relevé. Ne jamais retarder une erreur, une action destructive ou la disponibilité des contrôles pour finir un effet.

## 4. DA09.02 — Playful Touch
Catalogue de signatures candidates (pas douze composants à créer) :

| Signature | Usage | Garde-fou / alternative statique |
|---|---|---|
| Soft Press | bouton | zone tactile stable, état pressé visible |
| Soft Lift | carte interactive | ombre ou contour, pas de déplacement de la cible |
| Magnetic Dock | panneau/workspace | commande clavier équivalente, pas de capture du pointeur |
| Active Flow | navigation | indicateur actif immédiatement lisible |
| Data Focus | graphique | surbrillance sans déformation des axes |
| Connected Highlight | relation | sélection distincte du filtre, libellé accessible |
| Bean Curiosity | illustration | pose statique, aucun comportement déduit |
| Bean Bounce | illustration | optionnel, hors encodage de population |
| Bean Celebration | confirmation | uniquement succès confirmé, texte équivalent |
| Planet Halo | sélection | contour indépendant du rayon et des anneaux |
| Overlap Reveal | intersection | valeurs et dénominateurs immédiatement accessibles |
| Soft Success | opération confirmée | message textuel, pas de faux succès |

Cycle d'action candidat : repos → focus/survol → pression → accusé de réception → attente éventuelle → succès/erreur confirmé → repos. Survol facultatif ; focus clavier et toucher équivalents. Échec et annulation interrompent le feedback positif. Une requête obsolète ne peut afficher un succès pour la nouvelle sélection. Aucun tilt sur un graphique précis, aucun déplacement du hitbox. Pas de nouvelle animation Bean ou planète avancée autorisée par ce catalogue.

## 5. DA09.03 — Playful Continuity
OTS désigne une responsabilité logique intégrée à OMS, pas un moteur indépendant. Douze familles : page, section, composant, panneau, layout, contexte, workspace, représentation, spatial, système, thème, responsive. Sept continuités : visuelle, spatiale, analytique, temporelle, contextuelle, interactive, workspace.

Contrat candidat : capturer le contexte appliqué (identifiants, période/fuseau, filtres, sélection, instant de référence, mode temporel, préférences) ; distinguer brouillons et valeurs appliquées ; classer chaque champ conservé/adapté/partiel/non supporté/restaurable ; annoncer les incompatibilités avant application ; charger la cible ; confirmer les données et transférer le focus si nécessaire ; restaurer l'ancien contexte en cas d'échec. Ne pas élargir silencieusement une population. Le changement de représentation peut être direct ; aucun parcours 2D→expressif→3D obligatoire. Le gel de consultation ne stoppe pas le collecteur. Le zoom caméra ne représente pas une hausse d'audience.

| Transition | Comportement candidat |
|---|---|
| Page/section | navigation immédiatement utilisable, focus logique |
| Panneau | entrée/sortie interruptible, retour du focus au déclencheur |
| Filtre/période | anciennes valeurs identifiées comme telles jusqu'à confirmation |
| Sélection | identité stable, pas de filtrage implicite |
| Responsive/workspace | préserver contrôles et sélection, alternative clavier au drag |
| ODVS | même valeur à contexte égal, alternative 2D disponible |
| Plein écran/caméra | retour explicite, position locale restaurable |
| Thème | contraste maintenu, pas de flash imposé |
| Erreur/annulation | interrompre l'effet et afficher l'état réel |

## 6. Fondamentaux DA09.10 — accessibilité et performance
Respecter prefers-reduced-motion et permettre une réduction manuelle ; si le système demande une réduction, ne pas réactiver automatiquement les effets. Réduction : pas de parallaxe, déplacement caméra automatique, roulement, rebond, impulsion ou boucle décorative ; valeur finale et focus disponibles immédiatement. Les états restent distinguables par texte/forme, pas seulement mouvement. Pas de clignotement dangereux. Ne pas annoncer chaque frame au lecteur d'écran ; annoncer les changements utiles. Pause des décors hors écran et onglet masqué ; annuler RAF, timers et abonnements au démontage ; libérer ressources GPU si un prototype en utilise. Dégrader décor, ombres et détails avant données ; fallback 2D avec contexte conservé. Profils candidats réduit, minimal, standard, expressif, immersif, adaptatif ; le profil réduit prime sur la qualité graphique. Les budgets avancés restent suspendus (DEC-067).

## 7. Réconciliation technique
REC-06 rapporte React 19, pont CustomEvent/bridge.ts, Carte SVG/DOM, images Canvas et Three.js dans Art Lab. Vérifier le code avant choix d'API. CSS transitions pour états simples si compatible ; animation JS/RAF uniquement pour besoin démontré ; pas de deuxième boucle globale ni nouvelle bibliothèque imposée. Les événements existants et calculs restent sources ; animation consomme un snapshot, jamais l'inverse. Ne pas éditer le HTML généré. Tester le build autonome file:// sans CDN graphique. Les animations Deep Space documentées dans DESIGN.md §7 (odomètre, ease-out 0.16/1/0.3/1, impulsion 600 ms, sparkline clavier/toucher, bordure éclairée) sont références historiques à inventorier, pas preuves d'implémentation. Préserver l'accès clavier/toucher et la réduction ; réexaminer les effets visuels après baseline. Aucun remplacement automatique.

## 8. Validation et travaux suspendus
Voir [contrat de validation](VALIDATION-MOTION.md) et [passports suspendus](CHANTIERS-SUSPENDUS.md). Les scénarios sont NOT RUN. REC-04/05/06 restent applicables. Aucun classement statistique interdit ne doit être suggéré par animation, badge, couleur ou célébration. Les données manquantes ne deviennent pas zéro ; interpolation éventuelle identifiée comme telle. Les animations avancées DA09.04–09, .10 avancé et .11 restent suspendues. Aucun questionnaire ou planche relancé.

## 9. Transfert
Avant implémentation : baseline OPT-T1, cartographie réelle des composants, validation propriétaire des paramètres, pilote autorisé, tests comparatifs et retour arrière. REC-07–09 délégués à Claude Code ; aucune approbation des lots ENV déduite de leur restitution. Charger OMS seulement pour les missions concernées. Prochaine consolidation : Analytics v0.7, puis OTR/OMR v0.8.
