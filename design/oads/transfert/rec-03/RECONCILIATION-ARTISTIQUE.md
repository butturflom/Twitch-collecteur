# REC-03 — Réconciliation artistique v0.5.2
17 décembre 2026. Première analyse documentaire, pas une autorisation de refonte.

Sources relues : restitution OPT, `02-documentation/DESIGN.md` v2.0 §§1–13 ; `01-resultats-opt/DOSSIER-OPT-TRANSITION-PLAYFUL.md` (C14, §§10–14 et inventaire) ; OADS v0.5.1, Foundations, OUI et ODVS. Les constats de code OPT sont rapportés, non reproduits. Les décisions A–D autorisent la transition, pas chaque paramètre candidat. Les règles historiques restent applicables à l’existant jusqu’au lot autorisé. Ce dossier est une matrice de transfert, pas une seconde charte normative.

## REC-03.01–08 — Matrice des écarts
| ID | Existant / source | Cible / référence | Traitement et preuve attendue |
|---|---|---|---|
| A01 | DESIGN §1 immersion au service de la lecture | FND-01 Playful Intelligence | ADAPT identité ; KEEP priorité donnée et public ; comparaison même tâche |
| A02 | §2 fond #080918, verre 65 %, blur 16px | FND-03 F03 analytique, sombre immersif | ADAPT par contexte ; KEEP repli opaque ; contraste sur surfaces composées |
| A03 | §3 cyan/indigo verrouillés | FND-02 Chromatic Toys | REPLACE par lot validé ; pas de substitution globale par HEX ; inventaire usages |
| A04 | §8 azur Twitch, sarcelle chat, ardoise messages | ODVS-08 | KEEP distinction des sources ; REVIEW valeurs sur F03 ; libellés explicites |
| A05 | §3/8 identité couleur chaîne D9-15 | FND-10 | KEEP identités existantes ; adaptation contrastée non destructive ; parité légendes |
| A06 | §4 Inter embarquée, Mono technique | FND-04 Bricolage Grotesque / Manrope | ADAPT ; KEEP chiffres tabulaires, casse de phrase, fonctionnement hors réseau ; vérifier licences et poids |
| A07 | §5 Bento, sparkline, barre globale | OUI-03/04 | KEEP fonctions ; ADAPT surfaces ; vérifier filtre unique global et liens |
| A08 | §5 trois onglets max, deux hauteurs écran | OUI-10 adaptatif | REVIEW contraintes de composition ; ne pas les supprimer sans prototype et arbitrage |
| A09 | §5 note déterminante visible, info au clic/toucher/clavier | OUI-06/09 | KEEP ; test notes et focus |
| A10 | §5 gagnant cyan, heatmap proportionnelle | ODVS-04/08 | ADAPT accent ; KEEP proportion et restrictions statistiques ; aucun classement fragile |
| A11 | §6 planètes agrandies sans anneaux | FND-07 / ODVS-04 | ADAPT quasi-sphère, anneaux décoratifs permis ; taille analytique viewers simultanés, formule candidate ; test perspective |
| A12 | §6 planète Twitch repère, aucun arc vers Twitch | ODVS-03 | KEEP repère non analytique ; distinguer des planètes chaînes ; pas de taille métrique implicite |
| A13 | §6 fiche trois infos + micro-courbe | OUI-07 Inspector | EXTEND progressivement ; conserver accès rapide et micro-courbe ; prototype |
| A14 | §6 sphère flux soumise à go/no-go | ODVS-03/07 | REVIEW ; OPT rapporte Canvas actuel et Three.js Art Lab ; pas de migration imposée |
| A15 | §7 odomètre, impulsion 600 ms, bordure animée | OMS futur | REVIEW, pas d’activation anticipée ; KEEP reduced motion et interaction sparkline |
| A16 | §8 épaisseur proportionnelle des flux | ODVS-04 | KEEP sens existant ; documenter métrique, dénominateur, direction ; pas de nouvelle signification implicite |
| A17 | §9/10 contraste, cibles, clavier, 320/390 px | OUI/ODVS | KEEP seuils existants ; tests réels |
| A18 | OPT inventaire : logo texte Inter, pas de mascotte | FND-05/09 | EXTEND expérimental ; V03 inspiration, Bean sans visage couleur seule ; aucun asset final validé |
| A19 | OPT §10 : palettes Canvas/rapports et ~85 jetons par valeur | OTR futur | ADAPT via inventaire et alias ; refactor à apparence inchangée avant migration |
| A20 | §11 HTML unique file://, confidentialité, calculs | Constitution | KEEP ; build hors réseau et non-régression |

## REC-03.02 — Contraste calculé sur candidats
Ratios WCAG de couleurs sRGB opaques, calculés par luminance relative ; seuil 4,5 texte normal, 3 grands textes et éléments graphiques. Ce tableau ne teste ni transparence, ni état interactif, ni rendu réel. Les trois dernières lignes sont les couleurs analytiques historiques, pas des couleurs de texte proposées.

| Texte / surface | #AAA0C5 | #C2B9D7 | #F5F2FA | #E8E2F0 |
|---|---:|---:|---:|---:|
| #211B35 | 6.71 | 8.81 | 14.90 | 13.02 |
| #625B75 | 2.61 | 3.43 | 5.79 | 5.06 |
| #9254E8 | 1.84 | 2.41 | 4.07 | 3.56 |
| #6B8FEA | 1.27 | 1.66 | 2.81 | 2.46 |
| #2EAD8E | 1.14 | 1.50 | 2.53 | 2.21 |
| #B0B8DE | 1.26 | 1.04 | 1.76 | 1.54 |

Le texte secondaire F03 doit être réservé aux surfaces où son ratio convient, ou ajusté après validation OTR. Les couleurs de sources historiques ne peuvent pas être transférées automatiquement sur F03. Conserver la sémantique et tester une rampe dédiée par contexte ; aucun HEX nouveau n’est adopté ici.

## REC-03.05–06 — Contrat 3D et assets
Conserver le rendu Canvas et les interactions tant que le prototype n’a pas passé le go/no-go. Le seuil historique de DESIGN §6 est 55 images/s à 100 planètes, poids HTML ajouté à mesurer, file:// et contraste des étiquettes. Il reste référence de comparaison, pas preuve de performance. Tester caméra, sélection sans grossissement analytique, valeurs égales, hors ligne et inconnu. Les cinq matériaux FND-08 restent candidats à implémentation ; affectation catégorie/profil non validée. Bean : modèle, rig, agrégation et couleur à prototyper ; aucun comportement individuel inventé. Pas de relance DA09.04–11 ni DA10–15. Vérifier droits et sources Blender avant publication.

## REC-03.07–08 — UI et ODVS
Functional F03, Expressive illustré, Immersive sombre : mêmes contrats analytiques, contexte compatible, valeurs exactes accessibles. Ne pas imposer trois moteurs ou trois pages. Le filtre global unique historique reste référence ; les filtres locaux candidats doivent indiquer leur portée et ne pas dupliquer silencieusement le filtre global. Les neuf pages et les exports restent dans le périmètre de non-régression. Toute évolution mobile spécifique reste soumise à décision ; corriger les défauts de lisibilité dans le périmètre autorisé.

## REC-03.11–12 — Registre et recette
A01–A20 sont des écarts documentaires, pas des bugs confirmés. Pour chaque lot : identifiant, source historique, cible, décision, état de migration, commit, capture avant/après, contexte, test et résultat. Échec si donnée modifiée, fonctionnalité perdue, contraste insuffisant, navigation inaccessible ou preuve absente. Comparer OPT-T1 quand disponible ; aucune clôture sans preuve. Les contraintes de composition, palette finale, logo, échelle planète, matériaux, moteur et thème export restent ouverts. Voir également les deux annexes candidates.
