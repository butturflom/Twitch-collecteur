# Foundations — Playful Intelligence
TR-03.02 | v0.3 | Spécification candidate de transfert | 17 décembre 2026

## Mode de lecture
DEC-001 (V) fixe la direction officielle. Les orientations O ci-dessous proviennent du registre DEC et des synthèses DA, non d'une vérification exhaustive des réponses originales. P = proposition de conception ; T = test ou arbitrage requis. Les critères sont proposés, non des résultats de tests. Lire la [constitution](../01-CONSTITUTION.md) et le [registre DEC](../transfert/REGISTRE-DECISIONS.md). Aucun changement applicatif ni activation de chantier suspendu n'est autorisé par ce dossier. DESIGN.md demeure la destination de réconciliation de la direction officielle ; ne pas maintenir deux autorités.

## FND-01 — Identité (DEC-001, 013 ; ODC-A01)
**V :** Playful Intelligence remplace progressivement Deep Space. **O :** Soft 3D, stylized low poly, univers de jouets, lumière douce, clarté éditoriale. Les objets expriment une identité, l'interface reste un outil d'analyse. Éviter les formes cellulaires, les mondes organiques envahissants, les îles flottantes et le rétrofuturisme punk. Ne pas réintroduire le Y2K comme cible normative. Les anciennes réalisations restent disponibles pendant la migration.
**P :** trois intensités : fonctionnelle sobre, expressive illustrée, immersive spatiale. Ne pas imposer de parcours entre elles. Réutiliser les composants compatibles.
**Acceptation :** comparer une même information dans les trois représentations ; vérifier que la décoration ne masque ni chiffres ni actions et que la navigation reste utilisable.

## FND-02 — Chromatic Toys (DEC-018, 056 ; ODC-A06, A12)
**O :** violet emblématique, couleurs ludiques principalement solides, identité chromatique des streamers. **T :** palette candidate issue des synthèses, non définitive :

| Rôle indicatif | HEX candidat |
|---|---|
| Violet | #9254E8 |
| Bleu | #5279ED |
| Framboise | #F34D7B |
| Jaune | #FFC64A |
| Turquoise | #45B5A4 |
| Blanc | #FFFFFF |
| Neutre clair | #F7F7F9 |
| Neutre moyen clair | #E9E9EF |
| Neutre secondaire | #72727F |
| Neutre sombre | #20202A |

**P :** séparer identité, état, action et séries analytiques dans les tokens sémantiques. Une couleur communautaire ne signifie pas automatiquement succès, erreur ou catégorie. Prévoir libellés, formes ou motifs en dehors du corps des Bean. Ne pas imposer ces HEX aux identités existantes. **Acceptation :** tester contraste texte/surface, focus, états désactivés et séries voisines, y compris daltonisme ; ne pas déclarer la palette accessible avant tests.

## FND-03 — Fonds et surfaces F03 (DEC-019, 035, 056 ; ODC-A07)
**O :** fond analytique violet désaturé F03 ; immersion sombre. Les surfaces sont adaptées à leur fonction, pas uniformément vitrées. Arrondis modérés, hiérarchie par surface, couleur et profondeur. **T :** candidats F03 : fond #AAA0C5, sidebar #C2B9D7, cartes #F5F2FA, secondaire #E8E2F0, bordure #D3C9E2, texte #211B35, texte secondaire #625B75. Ce ne sont pas des valeurs prélevées sur une planche vérifiée. Le thème immersif exact reste à définir. **P :** limiter transparence et flou derrière les données ; conserver une surface opaque de repli. **Acceptation :** comparer page dense, panneau, tableau, graphique et scène immersive ; vérifier lisibilité avec contenu réel, responsive et focus. F03 désigne ici le fond analytique, pas un identifiant unique de planche.

## FND-04 — Typographie (DEC-020, 056 ; ODC-A08)
**O :** Bricolage Grotesque pour titres ; Manrope pour corps et interface. Le logo relève du lettrage spécifique. **P :** hiérarchie par rôle (titre page, section, carte, KPI, corps, légende, annotation), chiffres alignés si la police le permet, repli système sans rupture de mise en page. Ne pas fixer d'échelle numérique avant essais. **T :** vérifier licences, fichiers, poids disponibles, chargement, chiffres tabulaires, accents français et troncature. **Acceptation :** nombres longs, pourcentages, noms Twitch, zoom texte et petites largeurs sans perte d'information.

## FND-05 — Branding (DEC-021, 055 ; ODC-A09)
**O :** V03 Bold comme inspiration : lettrage blanc épais incliné, planète violette, orbite dorée traversant le lettrage, étoiles discrètes. Les essais antérieurs ne constituent pas un logo final. **P :** préparer variantes principale, compacte, monochrome et petit format, vectoriel et éventuelle version 3D ; conserver le logo actuel jusqu'à validation. **T :** lisibilité, silhouette, orbite, licence et assets sources. **Acceptation :** revue propriétaire sur fond clair/sombre et favicon ; aucun remplacement global avant approbation.

## FND-06 — Iconographie (DEC-022, 056 ; ODC-A10)
**O :** hybride line/filled 2D et 3D, bicolore, icônes libres sans conteneur par défaut ; 3D réservée aux usages expressifs pertinents. **P :** réutiliser la bibliothèque fonctionnelle existante, compléter avec Overlap Signature Icons pour métier/branding ; Phosphor seulement candidat. Cohérence de grille, épaisseur, alignement optique et états. Les actions gardent un nom accessible ; les icônes décoratives sont ignorées par les technologies d'assistance. **Acceptation :** distinguer action, état et illustration ; tester navigation clavier et tailles réduites. Ne pas installer de dépendance sans audit.

## FND-07 — Planètes (DEC-014, 025–028, 051, 053 ; ODC-A02)
**O :** quasi-sphères, relief faible, décor discret, pas d'îles flottantes. Couleur et matériau dominent. Anneaux, relief et décor non quantitatifs. Taille analytique liée aux viewers simultanés en direct ; pas de rotation permanente par défaut. Une miniature décorative ne porte pas implicitement cette échelle.
**P/T :** comparer une aire apparente proportionnelle à l'audience (rayon candidat proportionnel à la racine carrée de la valeur) aux contraintes de perspective et de lisibilité ; aucune formule adoptée. Documenter caméra, domaine, unité, minimum visuel, hors ligne et inconnu ; ne jamais assimiler inconnu à zéro. Sélection par halo/contour plutôt que grossissement de la géométrie analytique. Les relations et distances ne portent aucun sens non documenté.
**Acceptation :** jeux synthétiques étiquetés avec valeurs égales, ratios connus, zéro, hors ligne, inconnu ; comparer à la valeur exacte, tester sélection et caméra. Auditer moteur existant et repli 2D avant tout remplacement.

## FND-08 — Matériaux (DEC-015, 027, 054 ; ODC-A03, A11)
**O :** cinq familles retenues. Les descriptions suivantes sont des guides P, pas des réglages PBR validés.

| Famille | Aspect recherché | Risque à tester |
|---|---|---|
| Soft Clay | Mat doux, volumes modelés | Relief trop organique |
| Soft Plastic | Surface lisse, reflets souples | Brillance excessive |
| Stylized Stone | Minéral stylisé, facettes discrètes | Relief déformant la sphère |
| Soft Glass | Translucidité douce | Occlusion, contraste, coût GPU |
| Ceramic | Émail doux, surface homogène | Reflets durs |

Textile, bois et matériaux naturels envahissants hors cible. **O/T :** attribution liée au profil communautaire et à la catégorie Twitch ; aucune correspondance catégorie→matériau validée. **P :** fiche par matériau (asset, licence, paramètres, éclairage, variante légère, coût, règle d'affectation versionnée). Ne pas inventer un profil comportemental pour choisir un matériau. **Acceptation :** même sphère et éclairage comparables, lisibilité des labels, test de repli et mesure GPU. Pipeline Blender/Three.js à auditer ; éclairage avancé DA10 reste suspendu.

## FND-09 — Bean (DEC-016, 017, 052 ; ODC-A04, A05)
**O :** humanoïde simplifié, mignon, sans visage, silhouette et proportions communes ; couleur seule différencie. Pas d'yeux, bouche, accessoires, costumes ou matériaux distinctifs. Déformation temporaire illustrative distincte d'un changement d'identité. Les gestes illustratifs ne constituent pas des observations de viewers.
**T :** modèle, rig, échelle, agrégation, attribution des couleurs et densité restent à définir. **P :** un asset partagé, instances si compatible, alternative textuelle et population agrégée explicitement légendée. Pas de correspondance un Bean = un viewer implicite ; pas de trajectoires individuelles inventées. **Acceptation :** comparer silhouettes, couleurs, lisibilité et performance ; vérifier que le mode analytique n'attribue aucun comportement non observé. DA09.04 reste suspendu.

## FND-10 — Identité communautaire (DEC-018, 027, 052–054)
**O :** identité par couleur, planète et matériau ; différenciation Bean par couleur seule. **P :** identité stable par identifiant métier existant, indépendante du classement, du filtre ou de l'ordre d'affichage. Distinguer streamer, communauté et catégorie Twitch ; ne pas présumer leur équivalence. Une fiche identité peut référencer couleur, asset, matériau, provenance et version, sans créer une nouvelle table de production. **T :** règle de collision chromatique, attribution et évolution temporelle ; identité générative DA13 suspendue. **Acceptation :** même entité reconnaissable entre tableau, carte et immersion ; libellé disponible si couleur ambiguë ; aucun changement de calcul ou de population.

## FND-11 — Références visuelles
Les planches illustrent l'intention, ne valident ni formule, ni police exacte, ni animation, ni performance. Repères logiques : Playful Intelligence, Chromatic Toys, F03, T03, V03, planètes, matériaux, Bean, iconographie. Les correspondances avec les fichiers image seront établies dans TR-03.09 ; aucune image n'est incluse ni déclarée individuellement vérifiée ici. Si une planche montre un visage Bean, une île flottante, un encodage contradictoire ou des données fictives, ne pas reproduire ces détails. Conserver la planche et documenter l'écart. Aucun nouveau questionnaire ou planche demandé.

## FND-12 — Validation et transfert
Avant intégration : lire retour OPT, comparer DESIGN.md et styles/actifs existants, mapper DEC/ODC vers les décisions du dépôt, relever contradictions et conserver les références historiques. Chaque prototype autorisé fournit capture, version/commit, contexte, données de test, critères, résultats et limites. Ne pas confondre spécification écrite, prototype et réalisation validée.

| Sujet | Dépendance / décision attendue | Statut |
|---|---|---|
| Palette et typo | Contraste, licences, tokens TR-03.07 | T |
| Logo | Asset final et validation propriétaire | T |
| Icônes | Inventaire bibliothèque et accessibilité | T |
| Planètes | Contrat métrique CALCULS, ODVS, caméra | T |
| Matériaux | Attribution, pipeline et budgets | T |
| Bean | Modèle, agrégation, couleurs | T |
| Identité | Identifiants métier et stabilité | T |
| Références | Index TR-03.09 | En attente |
| Migration | Retour OPT et autorisation | Bloquée pour implémentation |

La validation documentaire de ces douze sections n'autorise ni refonte, ni modification du collecteur, de Supabase ou des calculs. OSOS reste hors périmètre.
