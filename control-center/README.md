# Overlap Control Center

Tableau de bord de suivi du projet Overlap. C'est une **vue dérivée** : `SUIVI.md` et `IDEES.md` font foi (décision D5 du 08/12/2026, `SUIVI.md` §4). En cas de désaccord, le registre se corrige, jamais l'inverse. Les spécifications validées le 06/12 sont dans `SPECIFICATIONS.md`.

Registre au 09/12/2026, tableau de bord Overlap 2.0.54, collecteur 1.6.14 (la première ligne du registre, `META-001`, le dit aussi).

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

Colonnes du registre : `id`, `type` (méta, chantier, lot, décision, échéance, attente utilisateur, vérification), `chantier_ou_tache`, `statut_prudent`, `priorite` (P0 à P3), `dependances`, `responsable`, `preuve_disponible`, `validation_utilisateur`, `prochaine_action`. Les identifiants ne sont jamais réutilisés.

## Tenir le registre à jour

L'orchestrateur met `data/registry.csv` à jour **dans la même PR** que `SUIVI.md`, et change la ligne `META-001` (date, versions). `node scripts/audit-projet.mjs` avertit si `SUIVI.md` a été modifié par un commit plus récent que le registre, ou si la version de `app/package.json` n'apparaît ni dans le registre ni dans ce fichier. Un générateur automatique ne serait utile que si la tenue à la main dérivait (`IDEES.md`, « Control Center gardé »).

## Ce que montre l'application

- Vue générale : indicateurs, points en attente (bloqués ou validation attendue), répartition des états.
- Avancement : les chantiers regroupés, avec leurs lots, décisions, échéances et attentes.
- Registre filtrable, extensible ligne par ligne ; modification locale d'un statut et d'une validation, avec historique conservé dans le navigateur.
- Disciplines, triage local des idées, décisions D1 à D8, contradictions, recommandations, références, chronologie.
- Bibliothèque visuelle (PNG gardés dans IndexedDB), synchronisation GitHub en lecture seule (métadonnées publiques de butturflom/Twitch-collecteur, aucun envoi).

Les modifications locales (statuts, propositions, PNG) restent dans le stockage du navigateur de cet appareil : elles ne remplacent pas le CSV versionné et ne se synchronisent pas entre deux ordinateurs. Une proposition retenue doit être reprise dans le registre versionné, après accord de l'utilisateur. L'export CSV crée une copie locale du registre courant.
