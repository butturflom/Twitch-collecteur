# REC-06.11–12 — Protocole de migration

Statut : restitution documentaire candidate, aucune implémentation autorisée. Référence OPT : commit 9a92b27, dossier OPT §2, §10–12 et annexe B ; app/CLAUDE.md et app/LISEZMOI.md de la restitution. Les constats de code sont rapportés par OPT, non revérifiés dans app/src (exclu de l’archive). Les propositions ci-dessous ne remplacent pas les règles existantes.

Respecter OPT §11 : un lot à la fois, autorisation et validation utilisateur entre lots. Aucun déploiement implicite.
| Porte / lot OPT | Travail | Condition de passage |
|---|---|---|
| T0/T1 | sauvegarde, baseline | preuves reçues et relues |
| T2/G1 | recette OADS complet | accord utilisateur |
| T3 | bascule documentaire | autorité unique, audit propre |
| T4 | jetons à apparence constante | captures, tests, exports, rollback |
| T5 | prototype page pilote | choix utilisateur, budgets, accessibilité |
| T6/T7 | pilote puis pages | validation par lot, version/changelog |
| T8 | Carte/3D | options A/B comparées, parité, fallback, budget |
| T9 | exports et vitrine | parité, confidentialité, publication distincte |
| T10 | logo, mascotte, accueil | assets validés |
| T11 | clôture | audit, preuves, archives préservées |

OPT propose Par chaîne ou Réglages pour T5 ; Community Intelligence reste notre piste produit, pas un pilote validé. Comparer couverture analytique, coût, dépendances et risque avant arbitrage. Ne pas déplacer T8 en production avant validation. Prototype isolé possible uniquement sur autorisation dédiée.

Pour chaque lot : commit de référence, périmètre, fichiers, invariants, fixtures, commandes, résultats PASS/FAIL/BLOCKED/NOT RUN/N/A, captures, mesures, diff, risques, retour arrière, validation. En cas de régression arrêter le lot, préserver le travail, proposer correction ou revert autorisé ; pas de Git destructif. SUIVI puis registre Control Center dans la même PR selon D5. Pas de modification collecteur, SQL, Supabase, calculs, pas de réactivation OSOS ni chantier suspendu.

## Couverture REC-06
01–02 cartographie ; 03 jetons ; 04–06 stratégie 3D ; 07–08 cartographie et contrat de frontière ; 09–10 performance ; 11 protocole ; 12 contrat de performance et critères de passage. Douze sujets couverts sur le plan documentaire, vérification source et exécution bloquées par absence app/src et résultats T0/T1.
