# B0 — Vérification des calculs métier et de la parité des exports

**Date : 30 novembre 2026**  
**Périmètre : code versionné `main`, définitions SQL Supabase en production et documentation métier**  
**Mode : audit en lecture seule. Aucun code, SQL, donnée, configuration ou déploiement n'a été modifié.**

## 1. Synthèse

B0 confirme plusieurs points de cohérence :
- le Net Reach exact et le Net Reach estimé HLL sont bien deux modes distincts ;
- les exports PDF et CSV d'un roster réutilisent les mêmes résultats calculés que l'écran ; leurs différences de contenu (nombre de paires, colonnes et détails) sont explicites ;
- le chevauchement sur la durée est calculé par la même fonction pure pour l'écran, le PDF et le CSV du dashboard ; le rapport mensuel en recopie l'algorithme et les seuils ;
- les alertes de rythme utilisent les mêmes seuils dans l'écran et le rapport mensuel ;
- plusieurs fonctions SQL critiques déployées sont identiques à leur définition dans `schema.sql`.

Deux écarts importants sont toutefois établis :
1. **La comparaison de fidélité du chat dans le rapport mensuel n'utilise pas le même groupe de référence que l'écran.** Le score individuel est identique, mais le classement « quart haut / quart bas » peut changer.
2. **Le SQL de production et le SQL versionné ne sont pas totalement synchronisés.** La fonction de récupération `recover_daily_processing` existe en production mais n'est pas présente dans les fichiers SQL versionnés repérés. Deux autres fonctions ont des corps différents entre production et `schema.sql` (`flows_by_day`, `run_daily_overlap_rollup`), même si les différences constatées ne modifient pas les formules métier principales sur des entrées valides.

Aucun test automatisé ni export PDF/CSV réel n'a été exécuté : le dépôt ne fournit pas de commande de test, ni de fixtures de test repérées. B0 est donc un **audit statique et une comparaison de définitions**, pas une certification par exécution de scénarios.

## 2. Sources examinées

- `CALCULS.md`
- `schema.sql`
- fonctions PostgreSQL effectivement déployées, lues avec `pg_get_functiondef`
- `app/src/components/rosters/rosters.tsx`
- `app/src/lib/overlap-days.ts`
- `app/src/lib/rhythm.ts`
- `app/src/components/channel/sticky.tsx`
- `app/src/components/channel/raid-bilan.tsx`
- `app/src/components/channel/history.tsx`
- `app/src/components/export/export-report.tsx`
- `app/src/lib/export-utils.ts`
- `app/src/lib/report.ts`
- `scripts/rapport-mensuel.mjs`
- `app/package.json`

## 3. Net Reach : exact et estimé correctement séparés

### Mode exact — période affichée

`reachOf()` construit l'union des empreintes viewer des chaînes présentes dans le roster :
- Net Reach = nombre d'identités distinctes dans l'union ;
- audience brute = somme des viewers actifs par chaîne, doublons compris ;
- cannibalisation = `1 - Net Reach / audience brute` ;
- viewers multi-chaînes = identités présentes dans au moins deux chaînes ;
- exclusifs = identités d'une chaîne absentes de toutes les autres chaînes du roster.

Le traitement évite de confondre viewers annoncés par Twitch et viewers actifs qui ont écrit dans le chat. Les chaînes non suivies / absentes du détail sont signalées et ne sont pas ajoutées au calcul.

### Mode estimé — 7, 30 ou 90 jours

L'écran et le rapport mensuel appellent `period_reach`, qui lit les esquisses quotidiennes `daily_hll` et fusionne les registres HyperLogLog :
- 2 048 registres ;
- estimation de l'union réseau et estimation par chaîne ;
- aujourd'hui exclu ;
- jours couverts comptés séparément des jours demandés ;
- fenêtre SQL bornée de 1 à 366 jours ;
- au plus 30 chaînes prises en compte par l'appel SQL.

L'interface marque ce mode comme estimation (erreur type annoncée de 2,3 %) et retire les exclusifs, messages, multi-chaînes et paires : ces différences ne peuvent pas être calculées de façon fiable à partir des seules esquisses. La cannibalisation dérivée de deux estimations est présentée avec une marge indicative d'environ ±3 points et le libellé « moins de 3 % » sous ce seuil.

**Parité constatée :** l'écran, le PDF et le CSV du roster reçoivent le même objet `Reach` calculé par `reachOf()` ou `reachFromEstimate()`. Le rapport mensuel utilise également `period_reach` pour le mode estimé.

**Limite :** aucune comparaison de valeurs réelles écran/PDF/CSV n'a été exécutée avec un roster de production. La conclusion porte sur le chemin de code et les sources de données.

## 4. Chevauchement sur la durée

### Règles vérifiées

La fonction `app/src/lib/overlap-days.ts` applique :
- journées terminées, heure de Paris ; aujourd'hui exclu ;
- une journée agrégée dès qu'au moins une chaîne du roster a une ligne ;
- une journée de paire valide seulement si les deux chaînes ont au moins 20 viewers actifs ;
- au moins 7 journées valides par paire ;
- ratio quotidien = viewers communs / viewers actifs de la plus petite chaîne ce jour-là ;
- résultat = médiane des ratios quotidiens ; médiane des communs quotidiens arrondie ;
- paire fragile si la médiane arrondie des communs est strictement inférieure à 20 ;
- paires non fragiles avant les fragiles, puis tri par ratio médian et communs.

L'absence d'une ligne de paire dans la matrice signifie zéro viewer commun ce jour-là. Les jours ne sont pas additionnés : le résultat n'est pas un nombre d'identités uniques sur toute la période.

### Écran et exports du dashboard

- L'écran utilise `overlapDays()` directement.
- Le PDF importe la même fonction et le même objet de résultat.
- Le CSV importe la même fonction et le même objet de résultat.
- Écran : 5 paires affichées ; PDF : 10 ; CSV : toutes. Les libellés expliquent les paires non affichées et les paires fragiles.

### Rapport mensuel

Le script `scripts/rapport-mensuel.mjs` recopie la fonction et ses constantes. Comparaison statique du corps de l'algorithme : mêmes critères de journée, ratio, médianes, arrondi, fragilité, classement et seuils 20 / 7 / 10. Les textes de présentation sont également alignés sur les règles du module partagé.

Le rapport mensuel lit les rollups par pagination (PostgREST, pages jusqu'à réponse vide), puis passe ces lignes à la copie de l'algorithme. Son PDF montre jusqu'à 10 paires ; son CSV reprend toutes les paires.

**Parité statique : cohérente sur les règles métier contrôlées.** Risque de maintenance restant : deux implémentations séparées devront être mises à jour ensemble.

## 5. Rythme des chaînes

La fonction SQL `channels_rhythm(28)` retourne les chaînes disposant d'au moins 7 journées récentes et 7 journées de référence. Elle calcule la moyenne des 7 dernières journées agrégées, la moyenne de référence et l'écart type de cette référence.

L'écran applique `rhythmOf()` ; le rapport mensuel recopie le même test :
- référence moyenne au moins 30 viewers actifs ;
- au moins 2 jours récents côté fonction de présentation (la requête SQL impose déjà 7) ;
- écart relatif d'au moins 15 % ;
- écart normalisé d'au moins 2 erreurs types, avec le même cas particulier si l'écart type est nul.

L'écran et le rapport mensuel demandent tous deux `channels_rhythm(28)`. La copie du rapport mensuel est cohérente sur les seuils et le calcul du score.

## 6. Écart confirmé — classement de fidélité dans le rapport mensuel

Le score individuel est le même :
`100 × (1 − partants / viewers actifs)`, affiché seulement à partir de 200 viewers actifs. La fonction SQL `channel_stickiness` est identique entre production et `schema.sql`.

En revanche, le groupe de comparaison diffère :

- **Écran de la chaîne :** lorsque la liste des chaînes suivies est disponible et suffisamment fournie, l'application choisit jusqu'à 8 chaînes de taille proche (via les estimations de taille sur 30 jours), calcule leurs scores et en déduit les quartiles. Si moins de 5 chaînes comparables ont un échantillon suffisant, elle revient aux quartiles de l'ensemble du réseau.
- **Rapport mensuel :** utilise directement les quartiles `s.net.q1/q3` retournés par `channel_stickiness`, qui sont calculés sur l'ensemble des chaînes ayant au moins 200 actifs, sans sélection des chaînes de taille voisine.

Conséquence : le score de fidélité numérique peut être identique, mais la mention « quart haut », « quart bas » ou « milieu » peut différer de celle de l'écran pour une même chaîne.

**Qualification : écart de comparaison / libellé, pas écart de formule du score.** La documentation `CALCULS.md` indique que le rapport mensuel suit la règle de l'écran ; le code examiné ne le fait pas lorsque l'écran dispose d'un groupe de pairs de taille suffisante.

Aucun choix n'a été fait sur la règle à retenir. Il faut arbitrer si le rapport mensuel doit :
- reprendre les pairs de taille voisine de l'écran ;
- ou conserver volontairement le classement réseau global et l'indiquer explicitement.

## 7. Fidélité du chat — règles du score

La fonction SQL de production `channel_stickiness` est identique à la fonction de `schema.sql` après normalisation des espaces.

Elle :
- agrège les jours de la période ;
- utilise les partants distincts lorsque `daily_streamer_rollup.leavers` est renseigné ;
- utilise une approximation fondée sur la somme des trajets pour les anciennes journées où `leavers` est nul ;
- plafonne les partants au nombre d'actifs ;
- calcule le score seulement à partir de 200 actifs cumulés ;
- retourne les quartiles réseau calculés sur les chaînes éligibles.

L'écran indique explicitement les journées anciennes approximatives. Le rapport mensuel calcule le même score individuel, mais n'expose pas le même détail de comparaison par taille.

## 8. Bilan des raids — SQL et affichage

La définition de production de `build_raid_bilan()` est identique à celle de `schema.sql` après normalisation des espaces.

Les règles principales sont cohérentes entre SQL, documentation et interface :
- 15 minutes avant et 30 minutes après ;
- au moins 5 relevés avant et 10 après ;
- aucune coupure du live dans la fenêtre après ;
- écoute du chat sur au moins 44 minutes de la fenêtre de 45 minutes ;
- pic dans les 10 premières minutes, viewers du raid inclus ;
- moyenne de référence avant raid ;
- seuil du 90e centile à partir d'au moins 30 moments de comparaison sans raid ;
- « hausse plus forte que d'habitude » uniquement si le bilan est complet, le raid représente au moins 10 % de la moyenne avant, le pic dépasse cette moyenne et dépasse le seuil.

L'interface n'affiche les chiffres que pour les bilans complets et regroupe les bilans incomplets par cause. Elle rappelle que le constat n'établit pas une causalité et que le pic inclut les viewers du raid.

Le rapport général PDF/CSV et le rapport mensuel n'exportent pas ce bilan détaillé : il reste consultable dans la fiche chaîne. Les exports de roster ne prétendent pas non plus fournir cette analyse.

## 9. Exports : périmètre et différences constatées

### Rapport général — Réglages

- Le PDF recalcule au clic les données de la Vue d'ensemble et des flux via les événements synchrones `legacy:overview` et `legacy:flows`.
- Le PDF présente les KPI, les 10 chaînes les plus actives, les 10 principales migrations et jusqu'à 15 raids reçus.
- Le CSV intitulé « Flux en CSV » ne constitue pas un export complet du PDF : il contient les trajets et les raids reçus, avec la période.
- Le CSV est donc un export spécialisé des flux, et non une parité de contenu avec le PDF. Le libellé de l'interface le décrit comme tel.

### Rapport de roster

- L'écran et les exports utilisent le même objet `Reach` et le même résultat de chevauchement.
- Le PDF et le CSV présentent les mêmes principaux KPI et détails adaptés au mode exact ou estimé.
- Le PDF limite la liste de synergies à 10 paires ; le CSV les conserve toutes.
- En mode estimé, les exclusifs, les messages et les synergies ne sont pas affichés, conformément aux limites HLL.

### Format des fichiers

Le PDF est produit via la boîte d'impression du navigateur (iframe isolée et `window.print()`), puis « Enregistrer en PDF ». Ce n'est pas un moteur PDF automatisé. Le CSV est produit côté navigateur avec BOM UTF-8, séparateur point-virgule et virgule décimale.

Aucun fichier PDF/CSV réel n'a été généré ou comparé dans cet audit.

## 10. SQL de production et fichiers versionnés — dérives identifiées

Comparaison des définitions récupérées en lecture seule via `pg_get_functiondef` avec les fonctions de `schema.sql` :

| Fonction | Comparaison | Observation |
|---|---|---|
| `period_reach` | Identique après normalisation | HLL et fenêtre cohérents |
| `build_daily_hll` | Identique après normalisation | Esquisses quotidiennes cohérentes |
| `channel_history` | Identique après normalisation | Historique et top 8 des destinations cohérents |
| `channel_stickiness` | Identique après normalisation | Score et quartiles réseau cohérents |
| `channels_rhythm` | Identique après normalisation | Fenêtres et seuils de données cohérents |
| `build_raid_bilan` | Identique après normalisation | Bilan de raid cohérent |
| `flows_by_day` | Corps différent | Production utilise `public.check_board_code(code)` et ajoute des gardes sur les dates nulles/inversées ; le tri et les colonnes de résultats sont les mêmes pour des dates valides |
| `run_daily_overlap_rollup` | Corps différent | Production utilise une construction par tableaux pour les paires ; `schema.sql` utilise une auto-jointure. Les agrégations de switches, streamers, partants et viewers communs sont équivalentes sur le plan logique, mais les implémentations ne sont pas identiques |
| `recover_daily_processing` | Présente en production, absente des fichiers SQL versionnés repérés | La tâche cron de récupération dépend donc d'une fonction non reconstruite par les fichiers SQL identifiés |

La dérive `run_daily_overlap_rollup` n'indique pas en soi une différence de métrique sur les données valides, mais empêche de traiter le fichier versionné comme une copie exacte de la fonction active. La fonction `recover_daily_processing` manquante est un problème de reproductibilité plus net.

Le dépôt contient un inventaire de schéma signalant déjà que les migrations et fichiers versionnés ne garantissent pas une reconstruction identique de la base. B0 confirme concrètement cette limite sur les fonctions ci-dessus.

## 11. Tests et limites de certification

- Aucun fichier de test unitaire/intégration identifiable (`*.test.*`, `*.spec.*`, `__tests__`, Playwright, Cypress ou Vitest/Jest) n'a été trouvé dans l'arbre GitHub parcouru.
- `app/package.json` définit `dev`, `build` et `preview`, mais aucune commande `test`.
- Le mode démo de l'application n'est pas un substitut à des tests automatisés de calcul.
- Aucun build, scénario de test, export PDF/CSV, ou rapport mensuel réel n'a été exécuté.
- Aucun jeu de données client ou fichier de configuration local n'a été consulté.
- Les autres sections du rapport mensuel (moyennes d'audience, heures avec messages, scores d'activité, recommandations et passages) ne sont pas toutes certifiées par comparaison d'un export réel.

Scénarios à automatiser avant toute évolution :
1. Net Reach exact : identité partagée entre 2/3 chaînes, viewers exclusifs, chaîne manquante, audience brute nulle.
2. HLL : fusion de deux journées et de plusieurs chaînes, absence de sketch, exclusion du jour courant, limite 30 chaînes, distinction exact/estimé.
3. Chevauchement : 6/7 jours valides, 19/20 actifs, 19/20 communs pour la fragilité, zéro commun absent de la matrice, nombre pair/impair pour médiane.
4. Rythme : seuil 14 jours, base à 29/30, écart à 14,9/15 %, z-score à 1,99/2, écart type nul.
5. Fidélité : partant unique vers plusieurs destinations, journées anciennes approximatives, score à 199/200 actifs, comparaison par pairs et réseau.
6. Raids : limites temporelles 15/30 min, seuil écoute 44 min, seuil de 30 témoins, raid supplémentaire dans la fenêtre, bilan incomplet.
7. Parité écran/PDF/CSV/rapport mensuel avec les mêmes fixtures et mêmes paramètres de période.

## 12. Conclusion et recommandations

### P0 — Préserver les calculs existants
Aucune formule n'est recommandée à changer sur la base de cet audit. Les distinctions exact/estimé, les seuils et les limites doivent rester explicites.

### P1 — Arbitrer le classement de fidélité
Décider si le rapport mensuel doit reproduire la comparaison aux chaînes de taille voisine de l'écran, ou assumer le classement global. Ensuite seulement, mettre à jour le code et `CALCULS.md` avec accord explicite.

### P1 — Réconcilier le SQL de production
Versionner la fonction `recover_daily_processing` active et réconcilier les différences de `flows_by_day` et `run_daily_overlap_rollup`. Toute modification de SQL nécessitera une autorisation séparée, une migration traçable et une vérification sur un environnement isolé.

### P1 — Ajouter une base de tests
Créer des tests unitaires des fonctions pures et des fixtures partagées entre l'application et le rapport mensuel. Ajouter ensuite des tests d'intégration SQL et des comparaisons d'exports.

## 13. Actions effectuées / non effectuées

Effectué : lecture des sources GitHub, lecture de `CALCULS.md`, extraction des fonctions SQL de production, comparaison des corps SQL avec `schema.sql`, lecture des composants et scripts d'export.

Non effectué : aucune écriture SQL, aucun RPC de modification, aucune mise à jour de donnée, aucun changement de code, aucune génération d'export, aucun build, aucun test automatisé, aucun déploiement.

