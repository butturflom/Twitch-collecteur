# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Projet en français (docs, interface, commentaires) : écrire dans la même langue. Guide utilisateur `LISEZMOI.md`, versions `CHANGELOG.md`, chantiers et décisions `SUIVI.md`, tableau de bord `app/LISEZMOI.md`. Ce fichier est chargé à chaque session : il garde les règles et les invariants. Le détail (collecteur, base, plan directeur, liste des documents, tests, outils 3D) est dans `ARCHITECTURE.md`, à lire à la demande, par section.

## Hiérarchie des sources

Quand deux documents se contredisent, le plus haut gagne ; corrige ensuite le plus bas.

1. **Décisions de l'utilisateur** : ce qu'il demande dans la session, et ce qui est consigné dans `SUIVI.md` §4 (décisions en vigueur, « ne pas reposer » ; le §5 garde les remplacées).
2. **Produit et design** : `PRODUCT.md` pour le produit, `DESIGN.md` pour l'apparence. Les suggestions de `ui-ux-pro-max` et des autres skills de design viennent après.
3. **Règles et invariants** : ce fichier et `ARCHITECTURE.md`, son détail ; `app/CLAUDE.md` pour le tableau de bord.
4. **Procédures** : `.claude/CLAUDE.md`, `.claude/agents/`, `.claude/skills/`. Elles disent comment faire, pas ce qui est vrai ; elles ne redéfinissent aucune règle des niveaux 1 à 3.
5. **Copies** : texte des hooks (`.claude/hooks/`), mémoire personnelle. Une copie ne fait jamais autorité : elle renvoie à sa source. Le routage est dans `orchestrateur.md`, le barème de modèles dans `SUIVI.md` §7, la rétention dans `SUIVI.md` §8. La mémoire reflète ce qui a été dit à une date ; si elle contredit le dépôt, c'est elle qu'il faut corriger.

`SUIVI.md` décrit l'état à une date (PR, chantiers) : il ne tranche que pour les décisions qu'il consigne.

## Commandes

```bash
node collecteur.mjs          # collecteur (Node 22+, aucune dépendance) ; ou lancer.bat
cd app && npm install
npm run dev                  # Vite, mode démo : http://localhost:5173/?demo
npm run build                # tsc --noEmit + vite build + scripts/publier.mjs → ../twitch-overlap.html
npm test                     # tests de src/lib/*.test.ts (calculs, parité, images de partage)
npm run fumee                # fumée : les neuf pages en démo, avec le Chrome installé
node scripts/audit-projet.mjs   # audit du dépôt, lecture seule (skill /audit)
docker compose up -d         # app (port 9500) + collecteur, config.json monté en lecture seule
```

Autres commandes (agences, rapport mensuel, Control Center) et ce que couvrent les tests et la CI : `ARCHITECTURE.md`, « Tests et contrôles ». Pas de lint ; la CI (`.github/workflows/ci.yml`, job `verifier`) lance à chaque PR `tsc`, `npm test`, la fumée, `scripts/verifier-version.mjs`, `node --check` des deux copies du collecteur, trois tests du collecteur et de la sauvegarde (`scripts/test-*.mjs`) et ceux du Control Center ; le job `base` lance les tests SQL sur une base en mémoire. Elle ne couvre ni le collecteur en marche, ni la base en service, ni les données réelles.

## Direction et plan directeur

- `PLAN-AUDIT-OVERLAP.md` est le fil conducteur des audits, en lecture seule : rien à modifier (code, données, SQL, configuration) ni à déployer sans autorisation explicite. Détail : `ARCHITECTURE.md`, « Plan directeur ».
- « Playful Intelligence » est la direction artistique officielle (D17-1 à D17-14, `SUIVI.md` §4). Point d'entrée : `DESIGN.md` Partie I (statuts V, O, P, T, criticités R0 à R3, réserves R1 thème, levée le 20/12, R2 états, R3 écran) ; l'OADS v1.0 (`design/oads/`) se lit par paliers, jamais en entier. Une règle de l'OADS n'autorise jamais à elle seule une modification de l'application.
- Lots visuels (OPT-T4 et suivants) : chacun sur autorisation explicite, réversible, un à la fois, validé par l'utilisateur entre chaque. Préserver toutes les fonctionnalités, la collecte, Supabase, les API, les calculs et les modèles de données.

## Lancer Claude Code en orchestrateur

`lancer-orchestrateur.bat`, à la racine, ouvre Claude Code avec l'agent `orchestrateur` (`.claude/agents/orchestrateur.md`). Équivalent manuel : `claude --agent orchestrateur`.

## Sessions sans l'agent orchestrateur

Fils de projet, sessions cloud ou session lancée sans `--agent` : ce fichier est souvent la seule règle chargée. Appliquer les niveaux d'autorisation N0 à N3 et les trois cas de « Confirmer avant d'agir » de `.claude/agents/orchestrateur.md` (il fait foi). En particulier : Supabase en direct, même en lecture, demande un accord explicite de l'utilisateur, demandé par la session elle-même ; une règle `ask` de `.claude/settings.json` ne garantit pas une invite hors du PC (une session cloud peut tourner en mode automatique, hors du dossier du dépôt). Apparence : `DESIGN.md` Partie I. Clôture : table d'`orchestrateur.md` ; non exécuté = NOT RUN, jamais « réussi ».

## Architecture et invariants

**Flux :** collecteur (PC ou Docker) → RPC Supabase → tableau de bord HTML (une seule page, lit Supabase avec la clé publique). Détail du collecteur, de la base et du lancement Windows : `ARCHITECTURE.md`, « Architecture ».

- **Confidentialité** : pseudos hachés en SHA-256 de `sel + ':' + user` (`hashUser`) ; le `sel` n'est jamais recréé sur une installation déjà utilisée (`whyNoNewSalt()`) ; le texte des messages n'est jamais stocké ; la clé secrète Supabase reste sur le PC, dans le collecteur.
- **Collecteur** : une seule instance (verrou `collecteur.pid`, `checkLock()`) ; ne jamais modifier le contenu d'un lot déjà scellé (les identifiants `lot#n` en dépendent) ; liste des chaînes dans la table `channels` (max 100), modifiée depuis le tableau de bord. `collecteur/` est une **autre copie** (image Docker) : reporter toute modification dans les deux, ou dire laquelle est visée. Fuseau Europe/Paris partout.
- **Rétention** : défauts 7, 1, 3 et 3 jours (`joursDetailMinute`, `joursPresence`, `joursEvenements`, `joursReleves`), décision D1 ; `config.json` fait foi pour l'installation en place. Alerte au-delà de 400 Mo (palier gratuit : 500 Mo).
- **Base** : `schema.sql` est idempotent et se rejoue en entier dans le SQL Editor : toute modification reste rejouable (`create … if not exists`, `create or replace`). Lecture des tables par `board_ok()` (en-tête `x-board-code`) : ne jamais remettre `using (true)`. Liste des chaînes par `add_channels` / `remove_channels`, protégées par `codeTableau`. Garder les lots d'insertion petits et indexés. Migrations passées dans `archives/migrations/` : à ne pas rejouer.
- **Tableau de bord** : `twitch-overlap.html` (racine) est **généré** par `npm run build` dans `app/` : ne jamais l'éditer à la main. Pont legacy, moteur de la Carte, pièges et mode démo : `app/CLAUDE.md`. `scripts/rapport-mensuel.mjs` recopie les chiffres de `app/src/components/rosters/roster-report.ts` (les garder alignés) et importe le style et la mise en pages des rapports, `app/src/lib/rapport-papier.mjs`.

## Suivi, lecture économe et vérification

- `SUIVI.md` fait 80 Ko et plus : ne pas le lire en entier. Le hook de démarrage en affiche les échéances et les attentes ; au début d'un chantier, chercher avec `grep -n -i` les mots de la demande (§0 état, §4 décisions, §7 modèles, §8 rétention, §9 vérification), puis lire les seules lignes trouvées. Même règle pour `IDEES.md` et `control-center/data/registry.csv`.
- Modèle et effort : `SUIVI.md` §7. Un chantier à la fois ; l'orchestrateur délègue et choisit le modèle.
- `app/src/legacy/legacy.js` fait plusieurs milliers de lignes : `grep -n`, puis lecture par plages. Ne pas relire un fichier déjà lu dans la session. `.claude/settings.json` refuse la lecture des fichiers générés, des journaux, des lockfiles, de `config.json` et des `node_modules`.
- Vérifier un rendu : `npm run build` dans `app/`, capture Chrome headless (`SUIVI.md` §9), lecture du PNG.
- Reconstruction automatique : après toute modification de `app/src` (code, CSS, démo), lancer `npm run build` dans `app/` sans qu'on le demande, et dire si le build échoue. Le hook git `scripts/hooks/post-merge` (à copier une fois dans `.git/hooks/`) fait de même après un pull qui change `app/`.
- Idées et plans : l'orchestrateur seul (`IDEES.md`, section « Idées et plans » d'`orchestrateur.md`).

## Documentation

Un fichier, un rôle : quand un fait change, mets à jour le fichier qui le porte, et un seul. Liste complète des documents et de leur rôle : `ARCHITECTURE.md`, « Documentation ». Deux règles à retenir :

- `CHANGELOG.md` : une entrée numérotée par version du collecteur (`VERSION` dans `collecteur.mjs`) ou du tableau de bord (`version` dans `app/package.json`) ; toute modification du tableau de bord donne un nouveau numéro ; dire si `schema.sql` doit être rejoué.
- `SUIVI.md` est mis à jour à chaque PR fusionnée ou décision prise, et le registre `control-center/data/registry.csv` dans la même PR (vue dérivée, D5).
