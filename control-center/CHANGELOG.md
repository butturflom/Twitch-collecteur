# Historique Control Center

## 0.8.0 — 18 décembre 2026

- ENV-C, lot C-5 (autorisé seul par l'utilisateur le 18/12, D17-17). Schéma du registre inchangé ; seule la ligne ENV-C est mise à jour (suivi).
- Clôture : table unique des obligations de clôture dans `.claude/agents/orchestrateur.md` (section « Clôture »), renvoi et règle minimale dans `CLAUDE.md`. Tests et build seulement avec des moyens présents et autorisés, ni installation ni réseau pour clore sans accord, sinon NOT RUN ; une décision n'est jamais déduite d'une validation.
- `regroupement.js`, contrôles de clôture en lecture seule : chantier terminé dont une ligne rattachée (rattachement organisationnel ou sous-chantier, jamais une dépendance technique) est ouverte, et attente utilisateur close sans décision citée (« à compléter ») ; ligne terminée sur une preuve seulement rapportée, autorisation consignée « indéterminée » (information). Aucun contrôle ne corrige le registre.
- Écran : un chantier dont toutes les lignes sont suspendues affiche « Suspendu — décision consignée » (règle partagée `etatGroupe`), en violet et en pointillés. Un chantier dont toutes les lignes sont closes, dont au moins une abandonnée, affiche « Clos — avec abandons documentés » (W-04) au lieu de « Réalisé selon les sources » : lecture visuelle seulement, aucun statut modifié.
- `scripts/audit-projet.mjs` : les mêmes contrôles, plus les commits de la branche qui modifient `SUIVI.md` sans le registre (information, D5).
- Tests : 26 (17 conservés, 9 nouveaux : clos avec abandons, 133 lignes uniques, 16 suspensions, S4 en information, rattachements secondaires, cartes suspendues, indéterminées repérables, clôture des chantiers et des attentes, preuve rapportée, lecture seule).

## 0.7.0 — 18 décembre 2026

- ENV-C, lot C-3 (autorisé par l'utilisateur le 18/12, arbitrages du plan C-3 à C-5). Schéma du registre inchangé, registre non modifié.
- `marqueurs.js` (nouveau) : seul endroit qui lit, écrit et valide les marqueurs de `prochaine_action` (AUTORISATION à quatre états, SUSPENDU, REPRISE, BLOQUÉ PAR, MATURITÉ, RATTACHEMENT). Sans marqueur, ou avec un seul marqueur invalide sur la ligne, autorisation indéterminée ; « accordée » exige une décision (Dxx, DEC-…), jamais une référence générique (N0 à N3, §).
- `regroupement.js` : rattachement organisationnel et dépendance technique distingués, règle explicite, rattachements secondaires sans double comptage ; contrôle du registre (`analyser`) : identifiants vides ou en double, dépendances inconnues, auto-dépendances, cycles, alias W invalides, marqueurs mal formés, autorisations indéterminées, exécution non autorisée, blocage sans cause ; dépendances abandonnées et rattachements ambigus pour information ; filtres ouverts, suspendus, historique, terminés, abandonnés, vue complète (`vue`) ; terminé et abandonné restent distincts. Une anomalie ne retire jamais une ligne.
- Écran : filtre de l'Avancement (travaux ouverts par défaut, autorisés ou non), pastilles d'autorisation, de suspension, de blocage et de maturité, dépendances par ligne avec leur état, encadré « Contrôle du registre » ; filtre par catégorie dans le Registre. Les notes locales du navigateur ne masquent plus les marqueurs versionnés.
- `scripts/cc.mjs` : option `--marqueur "CLÉ : valeur"`, validée par `marqueurs.js`. `scripts/cc-registre.mjs` (nouveau) charge les scripts partagés dans Node.
- `scripts/audit-projet.mjs` : même contrôle que l'écran ; identifiants absents du registre cherchés aussi dans `SUIVI.md` §4 et « Plan en cours » d'`IDEES.md` ; décisions de l'OADS (DEC-0xx) citées sans ligne qui les mentionne.
- Tests `control-center/tests/registre.test.mjs` (17, dont 2 de non-régression sur les autorisations, registres fictifs pour les cas négatifs), ajoutés au job `verifier` de la CI.

## 0.6.1 — 18 décembre 2026

- ENV-C, lot C-2 : l'onglet Avancement calcule ses groupes depuis le registre (`regroupement.js`, partagé avec l'audit). Avant, seules les 70 lignes listées à la main dans les groupes W-01 à W-08 de `app.js` étaient visibles : 40 sur 110 manquaient, dont tout le chantier OPT, ATT-13 à ATT-15 et les lots ENV. Désormais 14 groupes, 110 lignes, aucune non rattachée. Les groupes W restent des alias ; un sous-chantier affiche son chantier parent ; un groupe « Non rattachées » apparaît si besoin.
- ENV-C, lot C-1 : `scripts/audit-projet.mjs` signale les lignes du registre sans groupe, les identifiants cités dans `SUIVI.md` §0 absents du registre, et une date de titre de §0 plus ancienne que le dernier commit de `SUIVI.md`.
- Schéma du registre inchangé (10 colonnes).

## 0.6.0 — 9 décembre 2026

- Control Center relié au travail (CC2) : `data/journal.csv` (versionné, notes de lot) et `data/journal-auto.csv` (non versionné, PR fusionnées et versions).
- `scripts/cc.mjs` : `lot` change le statut d'une ligne du registre selon la règle d'état et note le changement ; `sync` régénère le journal automatique.
- Synchronisation au démarrage de `serveur.mjs` et après chaque fusion (`scripts/hooks/post-merge`), sans jamais bloquer ni l'un ni l'autre.
- Vue « Journal » : les deux journaux fusionnés, et à part les notes locales du navigateur.
- `scripts/audit-projet.mjs` signale une note citant un identifiant absent du registre et un hook installé différent du hook versionné.
- Ligne `CC2` ajoutée au registre.

## 0.5.0 — 9 décembre 2026

- Lancement par double-clic : `lancer-control-center.bat` (racine du dépôt) et `serveur.mjs`, serveur Node sans dépendance qui écoute seulement 127.0.0.1 (port 8787 ou le suivant libre), ne sert que `control-center/`, refuse toute traversée de dossier et ouvre le navigateur. Fin de la commande `python -m http.server`.
- Message clair si le registre ne se charge pas (ouverture en `file://`) : « Lance lancer-control-center.bat à la racine du projet ».
- Registre resynchronisé depuis `SUIVI.md` et `IDEES.md` : 69 lignes (chantiers, lots, décisions D1 à D8, échéances, attentes de l'utilisateur, vérifications). Les lignes de réconciliation CC-xxx, sans objet, sortent du registre (elles restent dans l'archive).
- Règle d'état écrite dans le README : exécution et validation produit séparées, état « rapporté » tant qu'il n'est pas recoupé. Les statuts de l'écran suivent cette règle ; pastille « rapporté » dans le registre.
- Regroupements de l'avancement, décisions, contradictions, recommandations et chronologie réécrits sur le nouveau registre.
- Le dossier `audit/` (édition 0.1) est archivé dans `archives/audit-control-center-2026-12-06/` ; ses spécifications deviennent `SPECIFICATIONS.md`.
- Contrôle de cohérence dans `scripts/audit-projet.mjs` : registre plus ancien que `SUIVI.md`, version de `app/package.json` absente du registre et du README.


## 0.4.0 — 6 décembre 2026

- Ajout d'une bibliothèque visuelle dans Références pour les captures actuelles, maquettes et inspirations PNG.
- Ajout de l'import multiple par sélection ou glisser-déposer, de l'aperçu, du contexte et du téléchargement individuel.
- Stockage des images dans IndexedDB du navigateur, sans écriture sur le dépôt ou sur un serveur.
- Limite de 20 Mo par fichier et contrôle de la signature PNG.
- Mise à jour du numéro d'édition affiché dans l'application.

## 0.3.0 — 6 décembre 2026

- Ajout d'une liste de recommandations dans Décisions, avec filtre par niveau d'urgence.
- Chaque recommandation indique son fondement, sa prochaine étape suggérée et les identifiants du registre liés.
- L'urgence est qualifiée selon les dépendances et risques documentés; aucune échéance n'est déduite.

## 0.2.0 — 6 décembre 2026

- Ajout du référentiel de neuf disciplines, de leurs périmètres, spécialités techniques, routages suggérés et preuves utiles.
- Ajout du formulaire de triage local pour les idées, corrections, améliorations et demandes d'analyse.
- Ajout des domaines associés et des statuts d'analyse modifiables dans la file locale.
- Précision que les propositions restent dans le stockage du navigateur et ne se synchronisent pas entre appareils.

## 0.1.0 — 6 décembre 2026

- Première application indépendante Overlap Control Center.
- Tableau de bord synthétique avec métriques du registre et alertes.
- Registre de 50 tâches, filtres, recherche et détails par ligne.
- Vues Décisions, Références et Synchronisation GitHub.
- Synchronisation GitHub strictement en lecture seule.
- Export CSV local du registre.
- Données embarquées dans data/registry.csv; aucune dépendance à Overlap, Supabase ou sources/.
- Vue « Avancement des chantiers » avec regroupement réalisé / en cours ou à confirmer / à réaliser.
- Statuts et validations modifiables localement, avec historique append-only dans le navigateur.
- Responsables et dépendances affichés par chantier.
- Chronologie des jalons documentés.
- Comparaison du dernier instantané GitHub avec le précédent.
