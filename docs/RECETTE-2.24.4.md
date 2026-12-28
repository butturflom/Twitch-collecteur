# Recette du tableau de bord 2.24.4 — 28 décembre 2026

Contrôle sur le fichier installé du PC, version de référence de main au commit 163dd5d. Chrome en profil isolé, 1 440 × 940, heure de Paris, vers 2 h 50. Données réelles de Supabase en lecture seule, 100 chaînes, collecteur 1.6.20. Aucun changement de configuration utilisateur.

## Couverture

Chaque sous-onglet des six premières lignes a été ouvert sur chacune des cinq périodes. Clip possède un sélecteur de période sans sous-onglet. Carte et Réglages sont indépendants de la période.

| Page | Vues contrôlées | Cas réussis |
|---|---|---:|
| Vue d’ensemble | Radar, Trafic, Hall of Fame | 15/15 |
| Audiences | Migrations, En commun, Raids et parcours | 15/15 |
| Rosters | Mes rosters, Comparateur | 10/10 |
| Par jeu | Classement, Changements, Chevauchement | 15/15 |
| Par chaîne | Voisinage, Courbes, Lives et raids | 15/15 |
| Chat | Ambiance, Comparaison, Participation | 15/15 |
| Clip | Moments forts et clips | 5/5 |
| Carte | Carte, menu (Filtres, Vue, Aller à, Journal), aide (Lire, Signaux, Manipuler) | 8/8 |
| Réglages | Chaînes, Source et API, Données | 3/3 |

Les périodes testées sont Aujourd’hui (28/12 en cours), 7 jours (22–28/12), 30 jours (29/11–28/12), 90 jours et Tout. Les deux dernières couvrent le même historique disponible du 23/11 au 28/12 inclus, soit 36 jours. Leur divergence reste à tester avec plus de 90 jours de recul.

## Résultats et limites

- 94 contrôles principaux réussis sur la sélection, la présence du contenu, la correspondance onglet/panneau le cas échéant et l’absence de débordement horizontal de la page. Les sept panneaux supplémentaires de la Carte ont chacun affiché leur contenu après activation. Le Journal peut être vide à l’ouverture.
- Audiences, En commun — les quatre périodes longues donnent les mêmes moyennes journalières. Le calcul indépendant sur les résumés du 25 et du 26 décembre et les présences du 27 confirme 47 197 actifs dont 2 638 sur plusieurs chaînes. La série de cet indicateur commence le 25. Aujourd’hui affiche séparément des résultats provisoires.
- Par chaîne — kamet0 reste sélectionnée pendant les changements de période. Le voisinage évolue avec la fenêtre. Rosters — Comparateur contrôlé à vide puis avec kamet0 et jltomy sur les cinq périodes.
- La profondeur des données varie selon l’indicateur. Le classement des jeux signale le 24/12 comme début sur les fenêtres longues. Le graphique Ambiance remonte au 26/11. La couverture de collecte des 22, 23 et 24/12 est partielle (environ 62 %, 71 % et 19 %). Prudence sur les comparaisons de volume.
- Réglages — « recherche par nom indisponible ici » correspond à l’absence de configuration Twitch locale dans le profil de test. La lecture des données du collecteur fonctionne.

## Points à suivre

Aucune erreur HTTP, exception JavaScript non interceptée ou requête Supabase en échec relevée pendant le parcours.

1. **Sélection du Comparateur.** Changer de période conserve les deux chaînes. Après un détour par Audiences et la Vue d’ensemble, le retour au Comparateur oblige à les choisir de nouveau. La sélection est locale au composant dans `compare.tsx`. Une fois la paire resélectionnée, les audiences nettes obtenues dans l’ordre des périodes sont 2 692 en cours, puis environ 20 789, 69 530, 74 431 et 74 431 sur 5, 28, 33 et 33 journées agrégées jusqu’au 26/12. Décider si la sélection doit persister pendant la session.
2. **Vue d’ensemble.** Au premier passage, le contrôle du Radar a attendu environ 18, 13, 12 et 11 secondes sur 7 jours, 30 jours, 90 jours et Tout. Ce délai inclut la fin des requêtes Supabase et une marge de stabilisation du test. Il ne mesure pas le temps passé devant un écran vide. Au second passage, le libellé de granularité attendu était visible au premier relevé (1,2 à 1,3 s), avec stabilisation en 2,3 à 2,9 s. Mesurer le premier rendu utile en profil neuf avant de conclure à une régression.

Cette recette vérifie la navigation et le rendu avec des recoupements chiffrés ciblés. Elle ne certifie pas chaque formule, les actions d’écriture, le rendu mobile ou les préférences du profil personnel.
