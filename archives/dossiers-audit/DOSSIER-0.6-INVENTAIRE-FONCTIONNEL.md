# Dossier 0.6 — Inventaire fonctionnel et certification des calculs

**Date : 30 novembre 2026**  
**État : inventaire consolidé sur les sources versionnées ; certaines zones restent à auditer.**  
**Mode : lecture seule. Aucun code, SQL, donnée, configuration ou déploiement modifié.**

## 1. Périmètre et sources consultées

Sources du dépôt :
- CALCULS.md (audit R1 du 27/11, dictionnaire détaillé des indicateurs et limites).
- schema.sql (tables brutes, rollups, HLL et fonctions référencées).
- app/src/legacy/legacy.js (calculs historiques et orchestration).
- app/src/lib/overlap-days.ts (calcul pur du chevauchement sur la durée).
- app/CLAUDE.md (architecture legacy/React).
- Export HTML twitch-overlap.html transmis pour le dossier.

CALCULS.md est la référence métier détaillée existante. Ce dossier la complète, sans la remplacer. Les mesures de base de l'audit R1 du 27/11 sont historiques et ne décrivent pas nécessairement l'état de production au 30/11.

## 2. Carte des domaines fonctionnels

| Domaine | Fonctionnalités principales | Sources et dépendances dominantes |
|---|---|---|
| Vue d'ensemble | activité, lives, activité journalière, raids, participation, rythme, communautés investies | presence, minutes, snaps, events, raid_events, rollups, RPC SQL |
| Par chaîne | profil, activité, historique, chat, jeux, univers, voisins, fidélité, échanges et bilan de raids | détail collecté, channel_history, channel_lives, channel_stickiness, raid_events, raid_bilan |
| Par jeu | chaînes et viewers actifs par jeu, durée, messages, effets de changement de jeu, matrice | presence, snaps, switches |
| Chat | messages, types, emotes, mots et ambiance | IRC, minutes, words |
| Clips | moments à clipper et clips existants | minutes, snaps, VOD/Clips Helix, clips |
| Audiences | viewers communs, matrices, répartition, filtres multi-chaînes, trajets et flux | presence, switches, daily_overlap_matrix, flows_by_day |
| Carte | graphe de chaînes, liens, groupes, tailles et états | moteur legacy, données d'audience et état live |
| Rosters / comparaisons | groupes, Net Reach, cannibalisation, chevauchement journalier, exports | presence, daily_hll, daily_streamer_rollup, daily_overlap_matrix, React + legacy |
| Réglages / collecte | chaînes suivies, source locale/cloud, API, sauvegarde, import/export, état | Twitch Helix, IRC, Supabase, stockage navigateur |
| Exports | rapports et exports CSV/PDF | logique partagée en partie avec l'interface ; scripts mensuels à garder alignés |

## 3. Règles métier à préserver

### 3.1 Vocabulaire fondamental
- Viewers : nombre annoncé par Twitch.
- Viewers actifs : empreintes de personnes ayant écrit au moins un message.
- Les viewers silencieux ne sont pas observables par la collecte du chat.
- Ne jamais additionner ou diviser ces deux notions sans expliciter les dénominateurs.

### 3.2 Net Reach et cannibalisation
- Sur la période affichée avec détail disponible : Net Reach = union exacte des empreintes actives du groupe.
- Audience brute = somme des viewers actifs par chaîne ; un viewer présent sur plusieurs chaînes est compté plusieurs fois.
- Cannibalisation = 1 - Net Reach / Audience brute.
- Sur 7/30/90 jours et dans certains rapports, le Net Reach s'appuie sur les esquisses HLL quotidiennes fusionnées, et non sur une déduplication exacte des empreintes.
- HLL : 2 048 registres, erreur-type annoncée de 2,3 %. La cannibalisation dérivée de deux estimations est moins précise (ordre de ±3 points selon la documentation). Ne pas confondre mode exact et mode estimé.

### 3.3 Matrice instantanée des audiences
Dans legacy.js, matrixData() calcule, pour la ligne A et la colonne B : shared(A,B) / active(A). La diagonale est vide. La matrice est directionnelle/asymétrique : la part A→B peut différer de B→A. Les chaînes sont sélectionnées selon l'activité et les filtres de la vue.

### 3.4 Chevauchement sur la durée
Dans app/src/lib/overlap-days.ts :
- Seules les journées terminées (heure de Paris) sont considérées ; aujourd'hui est exclu.
- Une journée compte pour une paire si les deux chaînes ont au moins 20 viewers actifs.
- Une paire nécessite au moins 7 journées valides.
- Pour chaque journée : communs / minimum des viewers actifs des deux chaînes.
- Le résultat de la paire est la médiane des parts quotidiennes ; les nombres de viewers communs quotidiens sont également résumés par médiane arrondie.
- Une paire dont la médiane arrondie des communs quotidiens est inférieure à 20 est marquée fragile et classée après les autres.
- Présentation : 5 paires à l'écran, 10 dans le PDF, toutes dans le CSV.
- Les journées ne s'additionnent pas : cet indicateur n'est pas le nombre de viewers uniques de toute la période.

### 3.5 Trajets et migrations
- Un switch est le message suivant d'une même empreinte observé sur une autre chaîne, dans les trois heures.
- Depuis la version 1.5, la table switches porte les passages message par message et compte les allers-retours.
- Les données historiques antérieures reposent sur une estimation à partir des présences, avec règles temporelles spécifiques.
- Pour l'affichage, quand des switches existent, le code les utilise ; le comportement historique et la période de transition doivent rester distingués.
- Un trajet observé n'établit pas à lui seul une causalité ni un lien avec un raid.

### 3.6 Fidélité du chat (Sticky-Factor)
- La donnée est calculée côté SQL par channel_stickiness.
- Le score sur 100 est calculé côté React (components/channel/sticky.tsx).
- La documentation métier décrit : 100 × (1 − partants distincts / viewers actifs), avec un minimum de 200 actifs.
- Les partants distincts sont importants : un viewer parti vers plusieurs chaînes ne doit pas être compté plusieurs fois.
- Les journées anciennes peuvent avoir une méthode différente (somme des trajets) ; tenir compte de la date de migration du calcul.

### 3.7 Raids
- Les raids sont stockés dans raid_events, distincts de la table events.
- Les doublons d'une même paire source→destination à moins d'une minute sont dédupliqués à l'affichage dans les analyses concernées.
- Les suggestions portent sur 30 jours et retiennent notamment au moins 2 raids ou 20 viewers envoyés.
- Le bilan des viewers après raid (raid_bilan) est calculé la nuit et lu à la demande ; il compare avant, pic à 10 minutes et environ +30 minutes.
- Le pic comprend les viewers apportés par le raid : constat descriptif, pas preuve d'effet causal.
- Les analyses de raids ne sont pas toujours soumises au même filtre de période/langue que la page principale ; l'interface le signale.

### 3.8 Temps, fenêtres et fuseau
- Les jours sont définis en Europe/Paris.
- Les snapshots Twitch sont espacés d'environ 2 minutes ; les pics brefs peuvent être manqués.
- Les données de détail sont bornées au début commun des sources nécessaires pour éviter de comparer des fenêtres incohérentes.
- Les rollups peuvent survivre à la purge des sources brutes.

## 4. Dépendances d'architecture à préserver

1. Collecteur → Supabase → tableau de bord : IRC/Twitch Helix, lots, RPC d'ingestion, tables brutes, rollups et lecture PostgREST/RPC.
2. Legacy garde une part importante des données, calculs, accès Supabase et le moteur de la Carte.
3. Bridge : les fonctions legacy émettent des événements legacy:* ; React consomme ces données via les stores du bridge.
4. React présente la majorité des vues, mais ne constitue pas encore un moteur autonome.
5. Exports : certains calculs sont partagés avec des modules TypeScript ; scripts/rapport-mensuel.mjs recopie des règles et doit rester aligné.
6. Distribution : vite-plugin-singlefile et le HTML autonome généré sont un invariant du produit.

Aucune migration ou suppression n'est proposée dans ce dossier.

## 5. Registre des risques et limites

| Risque | Conséquence possible | Garde-fou |
|---|---|---|
| Confusion viewers / viewers actifs | indicateurs trompeurs | libellés et dénominateurs explicites |
| HLL pris pour un calcul exact | comparaison faussement précise | conserver le mode estimé et sa marge |
| Matrice rendue symétrique | changement de sens métier | préserver le dénominateur de ligne |
| Trajets estimés mélangés aux switches exacts | rupture de comparabilité historique | documenter date et méthode |
| Données sources purgées | impossibilité de reconstruire certains résultats | distinguer rollup présent et sources disponibles |
| Sticky-Factor et raids interprétés causalement | conclusions abusives | expliciter seuils et limites |
| Calcul recopié entre UI et rapport mensuel | divergences de chiffres | tests de parité et source de vérité documentée |
| Filtres/langue/périodes incohérents | chiffres non comparables entre panneaux | documenter chaque exception |

## 6. Matrice de tests à conserver / construire

Ces scénarios sont des tests recommandés, pas la preuve qu'une suite automatisée existe déjà.

| Domaine | Cas de test de référence | Résultat attendu |
|---|---|---|
| Net Reach exact | mêmes empreintes sur plusieurs chaînes | une seule occurrence dans l'union |
| Net Reach HLL | fusion de deux esquisses avec recouvrement | union estimée, explicitement marquée comme estimation |
| Cannibalisation | audience brute nulle | aucun ratio infini/NaN affiché |
| Matrice | A=100, B=50, communs=25 | A→B=25 %, B→A=50 % |
| Chevauchement journalier | 6 puis 7 journées valides | aucune paire à 6 ; résultat possible à 7 |
| Chevauchement journalier | une chaîne sous 20 actifs un jour | journée exclue pour cette paire |
| Switchs | A→B→A par la même empreinte | deux passages directionnels |
| Switchs historiques | données sans ligne switches | méthode historique identifiée |
| Stickiness | un viewer part vers deux destinations | un seul partant distinct |
| Raids | même paire avec événements espacés de 59 s puis 60 s | déduplication du doublon ; nouvel événement à partir de 60 s |
| Fuseau | événement proche de minuit UTC | date conforme à Europe/Paris |
| Rétention | source supprimée mais rollup présent | historique conservé, reconstruction non présumée |
| Exports | même dataset dans écran/PDF/CSV | formules communes et écarts de limite explicités |

## 7. Zones non certifiées / suite nécessaire

- Vérifier les implémentations SQL exactes des RPC channel_stickiness, period_reach, flows_by_day, build_raid_bilan, channels_rhythm et leurs conditions d'exécution dans la version active de la base.
- Vérifier la parité complète entre exports PDF/CSV, rapport mensuel et interface.
- Auditer les graphiques d'historique, les signaux animés de la Carte, le mode « Ce navigateur » et le panneau d'état.
- Auditer la couverture réelle des tests automatisés ; la documentation du dépôt indique qu'il n'existe pas encore de suite de tests dédiée.
- Revalider sur données réelles les anomalies historiques décrites dans CALCULS.md, sans modifier les données.

## 8. Conclusion

Le dossier 0.6 est consolidé au niveau de l'inventaire métier et des règles documentées. Il ne constitue pas une certification intégrale de toutes les fonctions SQL en production ni des exports. CALCULS.md demeure la référence détaillée des chiffres ; ce dossier donne la carte fonctionnelle, les invariants, les risques et les scénarios de validation.

**Prochaine étape : dossier 0.7 — audit UX et visuel, sans implémentation ni refonte tant que les propositions ne sont pas validées.**
