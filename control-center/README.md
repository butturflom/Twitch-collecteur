# Overlap Control Center

Tableau de bord de suivi du projet Overlap. C'est une **vue dérivée** : `SUIVI.md` et `IDEES.md` font foi (décision D5 du 08/12/2026, `SUIVI.md` §4). En cas de désaccord, le registre se corrige, jamais l'inverse. Les spécifications validées le 06/12 sont dans `SPECIFICATIONS.md`.

Registre au 09/12/2026, tableau de bord Overlap 2.0.56, collecteur 1.6.16 (la première ligne du registre, `META-001`, le dit aussi).

## Lancer par double-clic

Double-cliquer sur `lancer-control-center.bat` à la racine du dépôt. Il vérifie que Node est installé, démarre `control-center/serveur.mjs` et ouvre le navigateur sur http://127.0.0.1:8787/ (le port suivant si 8787 est pris). Arrêt : Ctrl+C ou fermeture de la fenêtre.

À savoir :

- Le serveur n'écoute que sur 127.0.0.1 (cette machine, jamais le réseau local) et ne sert que le contenu de `control-center/`. Les chemins `..`, encodés ou non, les chemins absolus et les hôtes étrangers sont refusés. La racine du dépôt n'est jamais servie : elle contient `config.json` (clé secrète Supabase, sel, code du tableau).
- Ouvrir `index.html` par double-clic ne marche pas : le navigateur refuse de lire `data/registry.csv` en `file://`. L'application l'affiche alors en haut de page : « Lance lancer-control-center.bat à la racine du projet ».
- À la main, depuis la racine : `node control-center/serveur.mjs` (ajouter `--sans-navigateur` pour ne pas ouvrir de page).

## Règle d'état du registre

Reprise de `SPECIFICATIONS.md` §4. Deux colonnes séparées, que personne ne confond :

- `statut_prudent` : l'**état d'exécution**. Valeurs : `à faire`, `en cours`, `en revue`, `bloqué`, `abandonné`, `terminé techniquement`. « Terminé techniquement » demande un critère d'acceptation et une preuve ; « abandonné » demande une décision sourcée.
- `validation_utilisateur` : la **validation produit**. Valeurs : `non demandée`, `en attente`, `validée`, `validée sous conditions`, `refusée`. Elle ne change que sur une action explicite de l'utilisateur, datée.
- Un état tiré d'un document reste **rapporté** (la colonne `preuve_disponible` commence par « Rapporté : », et l'écran affiche une pastille « rapporté ») tant qu'il n'est pas **recoupé** par une preuve : commit, PR, capture ou décision datée (la preuve commence alors par « Recoupé : »).

### Marqueurs (schéma inchangé)

Le registre garde ses 10 colonnes (D17-13). L'autorisation, la suspension, la cause d'un blocage, la maturité et un rattachement explicite s'écrivent en **marqueurs normalisés**, entre crochets, en tête de `prochaine_action` : `[AUTORISATION : non accordée (D17-14)] [MATURITÉ : documentaire] Texte libre`. La liste des clés et des valeurs, la lecture, l'écriture et la validation sont dans un seul fichier, `marqueurs.js`, partagé par l'écran, `scripts/cc.mjs` (`--marqueur "CLÉ : valeur"`) et l'audit.

- **État** (`statut_prudent`), **validation** (`validation_utilisateur`), **autorisation** et **maturité** sont quatre notions distinctes.
- Autorisation : `accordée`, `non accordée`, `non requise`, `indéterminée`. « Accordée » cite entre parenthèses une **décision** identifiable (Dxx, Dxx-n, DEC-…) ; une référence générique (niveau N0 à N3, paragraphe §…) ne vaut pas permission et ne suffit pas (elle peut justifier « non requise »). **Sans marqueur, l'autorisation est indéterminée : une absence ne veut jamais dire « autorisé ».** Le Control Center représente une autorisation consignée ailleurs (`SUIVI.md`, décision) ; il n'en accorde aucune. Un seul marqueur invalide sur la ligne, quelle que soit sa clé, rend l'autorisation indéterminée.
- `SUSPENDU : <décision>` (avec `REPRISE : <conditions>`) : ni abandonné ni bloqué ; visible et filtrable, exclu des travaux ouverts. La suspension cite une décision.
- `BLOQUÉ PAR : dépendance <id> | autorisation | externe (…)` : la cause d'un état « bloqué ».
- Un marqueur mal formé est une anomalie : l'audit le signale et l'autorisation de la ligne redevient indéterminée.
- Clôture (C-5) : les obligations sont dans la section « Clôture » de `.claude/agents/orchestrateur.md`, seule table. L'écran et l'audit signalent, sans rien corriger, un chantier terminé dont une ligne rattachée (organisationnellement) est ouverte, une attente close sans décision citée, une preuve seulement rapportée et une autorisation consignée « indéterminée ». Un chantier entièrement suspendu affiche « Suspendu — décision consignée ».

Tests : `node --test control-center/tests/*.test.mjs` (registres fictifs pour les cas négatifs), lancés aussi par la CI.

Colonnes du registre : `id`, `type` (méta, chantier, lot, décision, échéance, attente utilisateur, vérification), `chantier_ou_tache`, `statut_prudent`, `priorite` (P0 à P3), `dependances`, `responsable`, `preuve_disponible`, `validation_utilisateur`, `prochaine_action`. Les identifiants ne sont jamais réutilisés.

## Tenir le registre à jour

L'orchestrateur met `data/registry.csv` à jour **dans la même PR** que `SUIVI.md`, et change la ligne `META-001` (date, versions). **Une fois l'écriture acceptée par l'utilisateur, le statut passe par `scripts/cc.mjs`, jamais à la main** (D21-1). Les autres colonnes (prochaine action, dépendances) et les lignes nouvelles s'écrivent encore à la main. `node scripts/audit-projet.mjs` avertit si `SUIVI.md` a été modifié par un commit plus récent que le registre, ou si la version de `app/package.json` n'apparaît ni dans le registre ni dans ce fichier. Un générateur automatique ne serait utile que si la tenue à la main dérivait (`IDEES.md`, « Control Center gardé »).

## Journaux et `scripts/cc.mjs`

Deux fichiers dans `data/`, mêmes colonnes : `date`, `type`, `ligne_registre`, `resume`, `preuve`, `auteur`.

- `journal.csv` : **versionné**, en ajout seul. Les notes de lot, écrites par `cc.mjs lot` ; il part dans la même PR que le registre.
- `journal-auto.csv` : **non versionné** (`.gitignore`), entièrement régénéré par `cc.mjs sync`. Il n'est pas versionné pour qu'un `git pull` suivi du hook ne salisse jamais le dossier.

Commandes, à lancer avec le script du dossier à modifier (le worktree du lot, pas le dossier principal) :

```bash
node scripts/cc.mjs lot L2 "en cours" --auteur "Orchestrateur"
node scripts/cc.mjs lot L2 "terminé techniquement" --preuve "PR #200, npm test 14/14" --resume "Test de fumée ajouté" --auteur "Orchestrateur"
node scripts/cc.mjs sync
```

`lot` applique la règle d'état : identifiant existant, valeurs de la liste, `--preuve` obligatoire pour « terminé techniquement » et « abandonné », validation produit changée seulement avec `--validation`. La preuve remplace celle de la ligne (l'ancienne reste dans l'historique git), sauf une preuve seulement rapportée sur une ligne déjà recoupée, qui s'ajoute à la suite ; elle est préfixée « Recoupé : » si elle cite une PR, un commit, une capture ou une décision datée, « Rapporté : » sinon (un préfixe écrit à la main est gardé). `--auteur` absent donne « non précisé ».

`sync` lit les commits « Merge pull request #N » de `origin/main` (à défaut `HEAD`), donc l'état du dernier `git fetch`, et les titres de version de `CHANGELOG.md`. Une version sans date écrite reste « sans date ». Une PR intégrée sans commit de fusion de ce nom (écrasement, ou branche fusionnée à la main dans une autre) n'apparaît pas. Il tourne au démarrage du serveur et après chaque fusion par le hook `scripts/hooks/post-merge`, à recopier dans `.git/hooks/` après un changement (`node scripts/audit-projet.mjs` le signale). Un `git pull --rebase` ne déclenche pas ce hook.

## Ce que montre l'application

- Vue générale : indicateurs, points en attente (bloqués ou validation attendue), répartition des états.
- Avancement : les chantiers regroupés, avec leurs lots, décisions, échéances et attentes. Les groupes se calculent depuis le registre (`regroupement.js`) : un groupe par chantier, les anciens groupes W-01 à W-08 restent des alias (titre, description), toute autre ligne suit sa colonne `dependances`. Une ligne sans rattachement va dans « Non rattachées », et `node scripts/audit-projet.mjs` la signale : aucune ligne du registre ne disparaît de l'écran. Depuis l'édition 0.7 (ENV-C, C-3), l'onglet distingue le rattachement **organisationnel** (groupe W, marqueur RATTACHEMENT, dépendance vers un chantier) de la dépendance **technique** (dépendance vers une autre ligne) ; la règle complète est en tête de `regroupement.js`. Les rattachements secondaires sont affichés (« aussi lié à »), jamais comptés deux fois. Un filtre montre les travaux ouverts (par défaut ; ouverts ne veut pas dire autorisés), les chantiers suspendus, l'historique, les terminés, les abandonnés ou la vue complète ; terminé et abandonné restent deux catégories distinctes ; les compteurs suivent le filtre, et l'état d'un chantier reste celui de toutes ses lignes. Un encadré « Contrôle du registre » liste les anomalies, comme l'audit.
- Journal : les deux fichiers fusionnés, du plus récent au plus ancien, avec leur origine (git ou note) ; les modifications faites dans le navigateur y sont listées à part, en « notes locales », et ne sont jamais écrites dans les fichiers.
- Registre filtrable, extensible ligne par ligne ; modification locale d'un statut et d'une validation, avec historique conservé dans le navigateur.
- Disciplines, triage local des idées, décisions D1 à D8, contradictions, recommandations, références, chronologie.
- Bibliothèque visuelle (PNG gardés dans IndexedDB), synchronisation GitHub en lecture seule (métadonnées publiques de butturflom/Twitch-collecteur, aucun envoi).

Les modifications locales (statuts, propositions, PNG) restent dans le stockage du navigateur de cet appareil : elles ne remplacent pas le CSV versionné et ne se synchronisent pas entre deux ordinateurs. Une proposition retenue doit être reprise dans le registre versionné, après accord de l'utilisateur. L'export CSV crée une copie locale du registre courant.
