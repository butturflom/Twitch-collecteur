# Dossier OPT — Overlap Playful Transition : préparation de la transition « Deep Space » vers « Playful Intelligence »

**Date : 17/12/2026. Statut : préparation en lecture seule (N0, quelques commandes N1). Aucune refonte, aucun fichier du dépôt modifié hors ce dossier.**
**Livrable de** : OPT-00 à OPT-08 (décision de l'utilisateur du 17/12/2026). Même forme que les dossiers de `archives/dossiers-audit/`. Une fois contrôlé, ce dossier se range là et le lien du tableau de `PLAN-AUDIT-OVERLAP.md` suit.

## Légende et méthode

| Étiquette | Sens |
|---|---|
| **[vérifié]** | Commande ou fichier:ligne donné, relu ou relancé par l'orchestrateur de cette mission |
| **[vérifié (sa)]** | Constat d'un sous-agent avec sa preuve, non rejoué en entier ici (recoupé par sondage : `orchestrateur.md:15,26,56,93,100`, `index.css:22-24,112`, `legacy.js:1065`, `landing.tsx:6`, `app-sidebar.tsx:76-78` relus : exacts) |
| **[déduit]** | Conclusion tirée de faits vérifiés |
| **[hypothèse]** | Non vérifié, à confirmer |
| **[proposition]** | Ce que je suggère ; rien n'est appliqué |
| **[décision utilisateur]** | Dit par l'utilisateur le 17/12/2026 |

**Comment j'ai procédé.** Orchestrateur Sonnet 5.5 pour la session. Quatre sous-agents en lecture seule, lancés en parallèle (aucun ne partageait un fichier, aucun n'a écrit) : Haiku medium (OPT-01, inventaire documents, scripts, tests, assets), Sonnet medium × 3 (OPT-04 et OPT-05 orchestrateur et compétences ; OPT-07 Control Center ; OPT-06 audit technique de `app/src`). J'ai fait moi-même OPT-00 (git, `gh`, audit), OPT-02 (`git grep`), OPT-03, OPT-08 et la synthèse. Un sous-agent a écrit que `DESIGN.md` §11 contient « Orbitron refusé » et « pas de canvas 3D hors Carte » : **faux**, relu ; §11 n'en parle pas, la règle du canvas est `DESIGN.md:26` et le refus d'Orbitron est `SUIVI.md:138`. Corrigé ci-dessous.
**Non fait** : `npm test`, `npm run fumee`, `npm run verifier:vitrine`, `scripts/test-definitions.mjs` (aucune installation ni build dans cette mission : N0 ; `node_modules` absent du worktree et lecture refusée par les réglages), aucune capture d'écran, rien sur Supabase, aucune lecture de `config.json`, `.env`, `twitch-overlap*.html`.

---

## 1. État de référence (OPT-00)

### 1.1 Versions et dépôt

| Élément | Valeur | Preuve |
|---|---|---|
| `main` (local et origin) | `9a92b27` « Merge pull request #246 … tri-participation » | [vérifié] `git rev-parse --short main` ; `git log -1` du worktree |
| Branche de cette mission | `claude/busy-clarke-e823d8` @ `9a92b27`, propre au départ | [vérifié] `git status` |
| Collecteur racine | 1.6.19 | [vérifié] `collecteur.mjs:12` |
| Collecteur `collecteur/` (Docker) | 1.6.19 | [vérifié] `collecteur/collecteur.mjs:15` |
| Tableau de bord | 2.6.1 | [vérifié] `app/package.json:4` |
| `CHANGELOG.md` | 1072 lignes, 87 entrées `##` | [vérifié (sa)] |
| PR ouvertes | aucune | [vérifié] `gh pr list --state open` : sortie vide |
| Worktrees | 49 (dossier principal compris), aucun « prunable » | [vérifié] `git worktree list \| wc -l` ; `grep -c prunable` = 0 |
| Branches | 54 locales, 197 distantes | [vérifié] `git branch`, `git branch -r` |
| Non fusionnées dans `origin/main` | 5 locales : `archive/c3-trajets-deux-sauts`, `b3d-9`, `docs-pause`, `lot4a-hero`, `lot4b-mobile` ; 60 distantes | [vérifié] `git branch --no-merged origin/main`. `b3d-9`, `lot4a-hero`, `lot4b-mobile` : gardées volontairement (`SUIVI.md:31`, D7) |
| Tags | 13, tous `archive/*` (`archive/b3d-3a` … `archive/worktree-agent-a7ee99e28440f6db2`) | [vérifié] `git tag -l`. `SUIVI.md:31` les dit « locaux » : [hypothèse] non poussés, `git ls-remote --tags` non lancé |
| Branches locales déjà fusionnées | 47 (liste par `audit-projet.mjs`) | [vérifié] sortie du script. Ménage = lot L10, `scripts/menage-git.mjs`, par l'utilisateur ; hors OPT |

### 1.2 Modifications non commitées (le script d'audit en signale 6)

| Worktree | Branche | État | Risque pour OPT |
|---|---|---|---|
| dossier principal | `main` | ` M .claude/settings.json` ; non suivis : `package-lock.json` (racine), `captures-c0/references-bubble/` | **Voir C-12 (§4)** : le diff **supprime la règle `ask` sur `mcp__claude_ai_Supabase`** (`"ask": []`). Je ne conclus rien sur l'intention ; à signaler à l'utilisateur |
| `reessayer-accueil` | `reessayer-accueil` | ` M app/src/components/landing/landing.tsx`, ` M control-center/data/journal.csv`, ` M control-center/data/registry.csv` | **Conflit probable** avec toute PR OPT qui écrit le registre. À traiter avant (§13 Q9) |
| `etat-mobile-a11y` | idem | ` M IDEES.md` | Conflit possible avec les lignes `IDEES.md` d'OPT |
| `lot4a-hero` | `docs-pause` | non suivis `captures-c0/{b3d-8,b3d-9c,lot4a}/` | Aucun |
| `lot4b-mobile` | idem | non suivis `captures-c0/lot4b/` | Aucun |
| `phase1-pages` | idem | ` M app/package-lock.json` | Aucun |

Tout est [vérifié] (`git -C <worktree> status --short`). **Règle pour OPT : ne rien committer, nettoyer ni jeter dans ces dossiers** ; seul leur propriétaire (l'utilisateur) tranche.

### 1.3 CI et tests

| Élément | État | Preuve |
|---|---|---|
| CI GitHub, job `verifier` | dernière exécution **réussie** le 12/12 16:55 UTC (push `main`, run 49000495346, 25 s) ; PR #246 aussi verte | [vérifié] `gh run list --limit 5` |
| Étapes du job | `npm ci`, `tsc --noEmit`, `npm test`, Chrome, `npm run fumee`, `verifier-version.mjs`, `node --check` des deux collecteurs, `test-chat-partage.mjs`, `test-envois-retenus.mjs` | [vérifié (sa)] `.github/workflows/ci.yml` (66 lignes ; déclencheurs `pull_request` et `push` sur `main`, lignes 6-8) |
| `npm test` | `node --test "src/lib/*.test.ts"` : **4 fichiers** (`calculs`, `parite`, `share-cards`, `share-image`) ; `CLAUDE.md:31` ne cite que `calculs.test.ts` | [vérifié (sa)] `app/package.json` ; `CLAUDE.md:31,48` |
| `npm run fumee` | Carte et Audiences en démo, structure (8 planètes, 5 raids, pas de NaN) : **pas visuel** | [vérifié (sa)] `app/scripts/fumee.mjs` |
| `npm run verifier:vitrine` | 344 lignes ; **pas en CI** ; contrôle textes, réseau, poids, bandeau | [vérifié (sa)] |
| `scripts/test-definitions.mjs` et 4 autres tests PGlite (`couverture`, `essais-robustesse`, `period-reach`, `resumes-quotidiens`) | **ni en npm ni en CI**, dossier PGlite en argument | [vérifié (sa)] |
| Dernier résultat connu de ces tests | `SUIVI.md:47` : `npm test` 73/73, fumée réussie, `verifier:vitrine` vert le 12/12 (par l'orchestrateur d'alors) | [vérifié] lecture ; **non rejoué le 17/12** |
| Régression visuelle (captures de référence, contraste automatique) | **aucune** | [vérifié (sa)] `wcag.ts` n'existe qu'en dev (`app/src/dev/art-lab/`), hors CI |

### 1.4 Mécanismes de restauration

| Mécanisme | Couvre | Limite |
|---|---|---|
| Git, `main` protégé (PR et CI exigées, pas de force-push) | Tout le code et les documents versionnés | [vérifié] `SUIVI.md` D9-7 ; vérification de la protection côté GitHub non refaite |
| Tags `archive/*` | Branches abandonnées (travail de design B3D, lots) | Locaux d'après `SUIVI.md:31` |
| `archives/` (dépôt, 383 fichiers dont `outils-claude/` 375) | Anciens plans, agents, skills, migrations SQL, suivi | « Historique seulement » (`CLAUDE.md`) ; restauration d'un skill par `git mv` (`archives/outils-claude/README.md:16`, [vérifié (sa)]) |
| `overlap-archives/` hors dépôt (`C:/Users/User/Documents/overlap-archives/`, au moins 20 dossiers datés du 03 au 12/12) | Pièces d'origine, rapports d'audit, PDF du référentiel Deep Space | [vérifié] `ls`. Hors dépôt : ni CI ni autre machine n'y accèdent |
| `schema.sql` idempotent | Reconstruire la base | « jamais essayé sur un vrai projet Supabase neuf », pas de rejeu complet sans « oui » (`SUIVI.md:73`) [vérifié] |
| Sauvegarde de la base | — | **Non vérifié dans cette mission** (N2 non accordé) |
| Retour à l'état avant OPT | — | **Absent** : aucun tag marque l'état du 17/12. [proposition] tag local `archive/avant-opt-2026-12-17` sur `9a92b27` (N3 léger, sur « oui ») |

---

## 2. Inventaire de l'existant (OPT-01)

Détail des métriques : renvois seulement (`CALCULS.md` pour chaque chiffre du tableau, `ETUDE-STATISTIQUE.md` pour S1 à S5, 13 métriques définies, aucune « robuste »).

### 2.1 Systèmes

| Système | Rôle | Dépendances | État réel |
|---|---|---|---|
| Collecteur (`collecteur.mjs` + copie `collecteur/` Docker) | IRC + Helix → RPC `ingest` toutes les 30 s | Supabase, `config.json` (non lu), verrou `collecteur.pid` | 1.6.19 en service sur ce PC depuis le 11/12 (`SUIVI.md:22`, [vérifié] lecture ; **pas revérifié le 17/12**) |
| Base Supabase (`schema.sql`, `scripts/cron_rollup.sql`) | Tables brutes, rollups `daily_*`, RPC, `board_ok()` | Collecteur | 358,5 Mo sur 500 le 12/12 (`SUIVI.md:23`) ; **non remesurée** (N2) |
| Tableau de bord `app/` (React 19, Vite, Tailwind v4, fichier HTML unique) | 9 pages + accueil | Supabase en lecture, `legacy.js` (moteur de la Carte, 3065 lignes) | 2.6.1 ; **« rien n'a été vu sur les vraies données »** pour 2.2.0 à 2.5.0 (`SUIVI.md:57`) |
| Rapports | PDF roster (`lib/report.ts`, `roster-report.ts`), rapport mensuel (`scripts/rapport-mensuel.mjs`) | palette sombre en dur, à garder alignée (`CLAUDE.md`) | en service |
| Vitrine démo | `npm run build:vitrine` → `app/dist-vitrine`, 12 chaînes fictives | Vercel (V2 non faite) | V0 et V1 faits, **non publiée** |
| Control Center | vue dérivée de `SUIVI.md` et `IDEES.md` | `scripts/cc.mjs`, `serveur.mjs` (127.0.0.1:8787) | 81 lignes de registre, 95 lignes de journal |
| Orchestrateur | agent de session | `SUIVI.md`, `IDEES.md`, skills | 145 lignes, seul agent actif |
| CI | `.github/workflows/ci.yml` | npm, Chrome | verte |

### 2.2 Pages et fonctions du tableau de bord [vérifié (sa)] `app/src/components/`

| Dossier | Lignes | Notes |
|---|---|---|
| `overview/` (Vue d'ensemble) | 1763 | Bento, KPI, bandeau des raids lu dans la page |
| `channel/` (Par chaîne) | 1576 | |
| `map/` (Carte, Ma Constellation, Partager cette vue, bandeau des raids) | 1559 | calque sur `legacy.js` |
| `rosters/` | 1094 | `rosters.tsx` 851 lignes |
| `audiences/` | 821 | Chevauchement, Flux, Trajets |
| `settings/`, `shared/`, `chat/`, `charts/`, `flows/`, `ui/` (shadcn), `compare/`, `game/`, `clip/`, `landing/`, `vitrine/`, `export/` | 11 791 lignes TS/TSX au total | |

### 2.3 Documents (racine, `app/`, `docs/`, `captures-c0/`, `archives/`) [vérifié (sa)]

Voir §3 (cartographie) : la table y porte rôle, statut et action. À part : `docs/` ne contient que `SECURITE-SUPABASE-2026-11-30.md` ; `captures-c0/` : 2 PNG, `INDEX.md`, `d0/`, `decisions/`, `propositions/`, pas de README ; `app/src/dev/` : bancs d'essai Y2K (`art-lab`, `d2-composants`, `d7-logo`, `d9-planet`, `bubble-titre`, `titres-*`), **exclus du build** (`@source not`).

### 2.4 Assets

| Asset | Contenu | Preuve |
|---|---|---|
| Polices | Inter (variable, woff2 latin, 48 Ko) et JetBrains Mono (31 Ko), incluses dans le HTML unique ; 9 `@font-face` dans 7 fichiers dont 6 en `dev/` ou `report.ts` | [vérifié (sa)] `index.css:14-15`, `app/src/assets/fonts/` |
| Images | 10 PNG de planètes R5 (`assets/planetes/c1..c5` et `-uv`), **plus importées** (`app/CLAUDE.md:21`) ; planète réelle dessinée en canvas par `lib/planet.ts` | [vérifié (sa)] |
| 3D | aucun `.glb`, `.gltf`, `.blend` versionné ; `three` ^0.187 en dépendance, importé **seulement** par `dev/art-lab/Soft3DScene.tsx:18` (hors build) | [vérifié (sa)] `package.json:23` ; `git ls-files` |
| Logo, mascotte | aucun fichier ; mot « Overlap » en Inter (`app-sidebar.tsx:76-78`, `landing.tsx:6`) « en attendant le nouveau logo » ; `grep -rni mascot app/src` : rien | [vérifié] |
| Titres | prototype Blender `app/src/dev/titres-college/` ; retiré du produit (D9-11) | [vérifié (sa)] |

### 2.5 Agents, skills, plugins, hooks, scripts, suivi

| Catégorie | Contenu | Preuve |
|---|---|---|
| Agents actifs | **un seul** : `orchestrateur.md` (les autres sont dans `archives/outils-claude/agents/`) | [vérifié (sa)] `ls .claude/agents` |
| Skills actifs (7) | `audit`, `verifier`, `ui-ux-pro-max`, `three-js`, `overlap-domain-expert`, `overlap-data-engineer`, `overlap-supabase-auditor` ; aucun ne déclare `model` ni `allowed-tools` | [vérifié (sa)] |
| MCP / plugins du dépôt | `.mcp.json` : un serveur `playwright` (`@playwright/mcp@0.0.86`, version fixée). Higgsfield, Blender, Supabase : connecteurs du compte, **non versionnés** | [vérifié (sa)] ; [déduit] pour les connecteurs |
| `skills-lock.json` | 11 entrées épinglées par commit et hash, dont 9 archivés ; ne liste pas `audit`, `verifier`, `overlap-*` | [vérifié (sa)] |
| Hooks | `rappel-session.sh` (SessionStart : §0 de `SUIVI.md`, `git status`, audit court), `rappel-prompt.sh` (UserPromptSubmit : copie du routage) | [vérifié] lu en entier |
| Réglages | `.claude/settings.json` : refus de lecture (`twitch-overlap*.html`, `*.log`, `config.json`, `.env`, lockfiles, `node_modules`, `clients/**`), `ask` sur Supabase (dans le worktree), aucun `allow` | [vérifié (sa)] |
| Scripts | `scripts/` : 25 entrées (audit, `cc.mjs`, ménage git, rapport mensuel, 8 tests, 7 SQL) ; `app/scripts/` : `fumee`, `publier`, `verifier-vitrine`, `planetes.py` ; racine : `diagnostic_phase1.mjs`, `calculate_limit.mjs`, **`oublier.mjs` (non cité dans `CLAUDE.md`)**, `deploy.sh` | [vérifié (sa)] |
| Suivi | `SUIVI.md` 370 l, `IDEES.md` 412 l, `registry.csv` 82 l, `journal.csv` 95 l, `CHANGELOG.md` 1072 l | [vérifié (sa)] |

Points surprenants (inventaire) : `captures-c0/INDEX.md` cite des PNG absents ; `app/src/dev/titres-college/LISEZMOI.md` annonce un dossier `assets/titres/` absent ; `app/Dockerfile` en Node 20 contre Node 22 pour `collecteur/Dockerfile` [hypothèse : voulu ?] ; `.claude/settings.json.bak` et `settings.local.json.bak-doctor` présents ; `three-js` conseille Next et Tailwind (absents ou autres que ceux du projet).

---

## 3. Cartographie documentaire (OPT-02, partie 1)

Niveaux de la hiérarchie de `CLAUDE.md` : 1 décisions de l'utilisateur ; 2 produit et design ; 3 règles ; 4 procédures ; 5 copies.

| Document | Rôle | Niveau | Mentionne Deep Space / Y2K | Statut visible | Action proposée |
|---|---|---|---|---|---|
| `SUIVI.md` | décisions, état | 1 | oui (16 lignes) | « État au 10/12 » (`:3`) alors que §0 dit 12/12 | Rester ; ajouter D17-x (annexe A) |
| `IDEES.md` | idées, plans | 1 (plans) | oui (7) | section « Chantier Deep Space » (`:257`) | Rester ; ajouter « Chantier OPT » ; garder l'historique |
| `PRODUCT.md` | produit | 2 | 1 (`:53`) | aucun | Rester ; `:53` à reformuler à la bascule |
| `DESIGN.md` | apparence officielle v2.0 | 2 | oui (titre, `:3,7,10,26,104,201`) | « officielle » | Voir §6 et §13 Q1/Q2 : rester **tel quel** jusqu'à l'OADS, puis v3 ou renvoi |
| `CLAUDE.md` | règles, hiérarchie | 3 | `:55` « référentiel maître Deep Space » | — | Modifier à la bascule seulement |
| `app/CLAUDE.md`, `app/LISEZMOI.md` | tableau de bord | 3 | `:19,22` ; `:32` | — | Mises à jour à la bascule |
| `CALCULS.md`, `CONFORMITE.md`, `ETUDE-STATISTIQUE.md` | calculs, vie privée, étude | 3 | `CALCULS.md:65` (une mention de phase) | — | Rester, **non touchés** |
| `.claude/agents/orchestrateur.md`, skills, hooks | procédures | 4 | **aucune** mention de Deep Space ou Y2K ; renvois à `DESIGN.md` (§7) | — | Adaptations mineures à la bascule (§7) |
| `PLAN-AUDIT-OVERLAP.md` | plan directeur d'audit | 2-3 | `:54,111,124` décrivent Y2K comme cible | « 2 décembre » (`:3`) | Rester ; bandeau d'historique sur les sections visuelles ; ajouter OPT |
| `PLAN-REFONTE-V2.md`, `ART_DIRECTION.md`, `UI_DESIGN_SYSTEM.md` | Y2K | 5 (historiques) | partout | **bandeau « Historique depuis le 09/12 »** déjà en `:3` | Rester à la racine avec le bandeau, ou `archives/` (§6) |
| `PACK-REPRISE-CLAUDE.md` | guide de reprise | 4 | `:13` « DESIGN.md v2.0, Deep Space » | « ne vaut aucune autorisation » | Mettre à jour `:13` à la bascule |
| `CHANGELOG.md` | versions | 3 | historique | — | **Jamais réécrit** : l'histoire reste |
| `README.md`, `LISEZMOI.md`, `DOCKER.md`, `COUTS-CLIENTS.md`, `VALIDATION-AGENCES.md`, `ROADMAP-COMPLET.txt` | guides | 3-4 | non | — | Aucune |
| `captures-c0/` (`decisions/DECISIONS-02-12.md` 29 mentions, `propositions/PROPOSITIONS.md` 3, `tokens.css` 1) | baseline Y2K et décisions du 02/12 | 5 | oui | « mise à jour du 02/12 » | Rester, bandeau dans `INDEX.md` |
| `control-center/app.js:23,29,34,37` ; `registry.csv` (3), `journal.csv` (2) | vue dérivée | — | oui (textes en dur) | — | Se corrige **après** `SUIVI.md`, jamais avant (D5) |
| `archives/` | historique | — | oui | « ne pas mettre à jour » | Rester |
| `app/src/dev/*` (Y2K) | bancs d'essai hors build | — | oui | — | `ARCHIVE` à terme (§6, §OPT-06) |

---

## 4. Registre des contradictions (OPT-02, partie 2)

Sévérité : H = fausse une règle ou une décision, M = trompe un lecteur ou un agent, B = cosmétique.

| # | Contradiction | Preuve | Sév. | Traitement proposé |
|---|---|---|---|---|
| C-1 | Décision du 17/12 absente de tous les documents : `CLAUDE.md:55` et `SUIVI.md:6` déclarent Deep Space « direction du projet ». `grep OPT\|Playful\|OADS` sur les fichiers Markdown, CSV, shell et JSON (hors archives d'outils et `ui-ux-pro-max`) : 0 résultat | [vérifié] | H | Annexe A (D17-1 à D17-4) |
| C-2 | `DESIGN.md` « officielle », « fait foi à compter du 09/12 » (`:3,201`) et `PRODUCT.md:53` vs décision du 17/12 : deux directions déclarées en vigueur | [vérifié] | H | §13 Q1 : statut « référence de l'existant, non cible » |
| C-3 | `CLAUDE.md:55` fixe la feuille de route « 4 phases » Deep Space ; `IDEES.md:257` : phases 3 bis (sphère 3D) et 4 (Time-Machine) non faites, bâties sur Deep Space | [vérifié] | H | §13 Q5 : geler les lots visuels neufs |
| C-4 | `SUIVI.md:3` « État au 10/12 » vs §0 « état au 12/12 » (`:19`) ; `META-001` du registre « au 12/12 » : l'audit signale déjà un retard probable | [vérifié] ; [déduit] pour le retard | M | Corriger la date en annexe A |
| C-5 | `PLAN-AUDIT-OVERLAP.md:3` « Dernière mise à jour : 2 décembre » ; son tableau (`:21-34`) s'arrête à C3.2 alors que `CLAUDE.md:51` annonce « C0 à C3.3 » ; `:54,111,124` traitent Y2K comme cible sans bandeau | [vérifié] | M | Annexe A (ligne OPT + date) ; bandeau d'historique |
| C-6 | `CLAUDE.md:31,48` : `npm test` = « calculs » ; le glob exécute 4 fichiers (partage inclus) | [vérifié (sa)] | B | Corriger à la prochaine retouche de `CLAUDE.md` |
| C-7 | La liste « Documentation » de `CLAUDE.md` omet `ART_DIRECTION.md`, `UI_DESIGN_SYSTEM.md`, `PLAN-REFONTE-V2.md`, `PACK-REPRISE-CLAUDE.md`, `README.md`, `docs/`, `captures-c0/` ; `oublier.mjs` n'est cité nulle part | [vérifié (sa)] | B | Idem |
| C-8 | Règles visuelles liées à Deep Space inscrites au niveau « décisions » : refus d'Orbitron et du canvas 3D hors Carte (`SUIVI.md:138`, `DESIGN.md:26`), « barre latérale toujours sombre » (`:136`), « tout en sombre » (`:134`), cibles tactiles (`:137`). Une direction « Playful » peut les contredire | [vérifié] | H | §5 : chaque règle à statut ; aucune levée sans « oui » |
| C-9 | `orchestrateur.md:100` « `DESIGN.md` prime » et `rappel-prompt.sh:5` (copie du routage) : deux endroits à changer ensemble ; l'OADS étant hors dépôt, `DESIGN.md` ne le contient pas | [vérifié] | M | §7 |
| C-10 | « `ui-ux-pro-max` seul skill de critique » (`CLAUDE.md:98`, `SUIVI.md:158`) alors que `verifier` lit les captures et `SUIVI.md` §7 confie la critique de page à Opus high | [vérifié (sa)] | B | Vocabulaire à préciser |
| C-11 | `ui-ux-pro-max` embarque 51 styles actifs, 194 palettes, 74 polices, un mode `--design-system`, et `--persist` écrit un fichier maître sous `design-system/` « Global Source of Truth » ; le catalogue contient « Y2K Aesthetic » (`data/styles.csv:41`) et le mot « playful » avec sa propre définition (`SKILL.md:72,173`) | [vérifié] pour `styles.csv:41` ; [vérifié (sa)] pour le reste | M | Règle d'usage : voir §8 ; dossier `design-system/` absent aujourd'hui [vérifié (sa)] |
| C-12 | Dossier principal : `.claude/settings.json` modifié, **règle `ask` sur le connecteur Supabase supprimée** ; `SUIVI.md` §4 (« Supabase en direct = accord, N2 ») s'appuie sur la discipline de l'orchestrateur, mais cette règle technique en était le garde-fou. Le nom `mcp__claude_ai_Supabase` ne correspond peut-être pas au connecteur actuel (`mcp__5ce1566f-…`) | [vérifié] `git diff -- .claude/settings.json` ; [déduit] pour le nom | **H** | **À signaler** à l'utilisateur (§13 Q10) ; rien touché |
| C-13 | `DESIGN.md:112-124` spécifie odomètre, impulsion 600 ms, bordure qui s'éclaire ; `grep odom` dans `app/src` : rien | [vérifié (sa)] | M | À ne pas réutiliser comme acquis (§5) |
| C-14 | Noms trompeurs de jetons : `--deep-space` (= verre), `--dream-cyan`, `--violet-ink`, `--lavender-gray`, 22 occurrences de `--dream-*` ; bloc `--rgb-*` / `--c-*` (≈ 85 jetons nommés par la valeur) issu de l'ancienne charte | [vérifié (sa)] `index.css:112-235` | M | OPT-06 (REPLACE/ADAPT) |
| C-15 | Résidus Y2K en commentaires ou code : `planet.ts:1,143` (« reflet spéculaire Y2K »), ~25 en-têtes « Phase 1 Deep Space » dans les TSX | [vérifié (sa)] | B | Après la bascule |
| C-16 | `skills-lock.json` liste 9 skills archivés, pas les 7 actifs | [vérifié (sa)] | B | Hors périmètre ; à noter |
| C-17 | `control-center/app.js:23-37` : chronologie et références écrites en dur (Deep Space) ; `app.js:67-76` : jeux de lots par groupe « W-xx » en dur, un lot absent n'apparaît pas dans « Avancement » | [vérifié (sa)] | M | §9 |
| C-18 | `captures-c0/INDEX.md` cite des PNG absents ; `titres-college/LISEZMOI.md` un dossier absent | [vérifié (sa)] | B | Corriger lors de l'archivage |

---

## 5. Registre des anciennes règles artistiques (OPT-02, partie 3)

Statuts proposés : **GARDER** (règle de lecture, d'accessibilité, de donnée ou de produit : indépendante de l'esthétique) ; **EXAMEN OADS** (style ou structure ; jugement impossible tant que l'OADS manque) ; **HISTORIQUE** (déjà retirée, reste dans l'histoire) ; **RETIRER À LA BASCULE** (propre à Deep Space, sans valeur hors de lui). Aucune règle n'est retirée avant réception de l'OADS et « oui » de l'utilisateur [proposition].

### 5.1 Deep Space (`DESIGN.md` v2.0 et décisions associées)

| Règle | Fichier:ligne | Statut proposé |
|---|---|---|
| Fond #080918, nébuleuse, étoiles ; fond statique sur les pages | `DESIGN.md:26` ; D9-20 `SUIVI.md:214` | EXAMEN OADS |
| « Jamais de canvas 3D hors de la Carte » | `DESIGN.md:26` ; `SUIVI.md:138` | EXAMEN OADS (conflit possible) |
| Verre sombre (`rgba(19,21,48,.65)`, flou 16 px, bordure), repli opaque 85 % | `DESIGN.md:28-33` ; `index.css:101-106,405` | EXAMEN OADS ; **le repli opaque est une règle d'accessibilité : GARDER le principe** |
| Jetons de couleur, cyan #75DFF5 réservé à l'actif, au pic, au gagnant ; indigo #3A22A8 ; alertes | `DESIGN.md` §3 (`:35-71`) | EXAMEN OADS |
| Contrastes 4,5:1 et 3:1, cibles 48 px mobile et 36-40 px bureau, focus visible, clavier = survol | `DESIGN.md:158-164` ; `SUIVI.md:137` | **GARDER** (sauf seuils plus stricts de l'OADS) |
| `prefers-reduced-motion` coupe tout | `DESIGN.md:122-124` | **GARDER** |
| Inter + JetBrains Mono ; `tabular-nums` obligatoire ; casse de phrase | `DESIGN.md` §4 (`:72-80`) ; `SUIVI.md:139` | Police : EXAMEN OADS ; tabular-nums : **GARDER** (lecture des chiffres) |
| Barre supérieure compacte, KPI Bento, 3 onglets max, hauteur ≤ 2 écrans, notes en « ⓘ » (clic, toucher, clavier), états vides actifs, tout cliquable | `DESIGN.md` §5 (`:82-100`) ; D9-11, D9-17 | Structure : EXAMEN OADS ; accessibilité du « ⓘ » : **GARDER** |
| Carte : plein écran, planètes agrandies sans anneaux, fiche à 3 informations, arcs toujours entre deux chaînes (jamais « vers Twitch ») | `DESIGN.md` §6 (`:102-110`) ; D9-16, D9-18 | Habillage : EXAMEN OADS ; arcs et honnêteté : **GARDER** |
| Sphère de flux 3D : prototype isolé, go/no-go (poids, 55 images/s à 100 planètes, `file://`, contraste) | `DESIGN.md:110` ; D9-16 | **GARDER** les critères ; la sphère elle-même : EXAMEN OADS ; `BLOCKED` |
| Mouvement : odomètre, ease-out, impulsion 600 ms, bordure éclairée ; lueurs sur l'actif et les pics | `DESIGN.md` §7 (`:112-124`) | EXAMEN OADS ; non implémenté (C-13) |
| Une source, une teinte (azur annoncé, sarcelle chat, ardoise messages) ; couleurs propres des chaînes = identité de donnée | `DESIGN.md:125-156` | Principe : **GARDER** ; teintes : EXAMEN OADS ; couleurs des chaînes : EXAMEN OADS (`legacy.js:2`, `PAL`) |
| Impression : fond sombre forcé (`print-color-adjust`) | `DESIGN.md:~150-156` | EXAMEN OADS |
| Mobile lisible à 320 et 390 px, sans fonctions propres au téléphone | `DESIGN.md:165` ; `SUIVI.md:149` | **GARDER** |
| Non négociables : fichier HTML unique en `file://`, honnêteté, préserver fonctionnalités et données, confidentialité | `DESIGN.md:169-175` | **GARDER** (ce sont des règles de produit) |
| Prototyper avant tout changement visuel important ; lots réversibles validés entre chaque ; vérifier par build, captures, contraste | `DESIGN.md:193-197` ; `SUIVI.md:131` | **GARDER** (reprises en §11) |
| Barre latérale toujours sombre ; trois cercles de navigation ; Carte = accueil | `SUIVI.md:136` ; D9-17 | EXAMEN OADS |
| Orbitron, suppression des couleurs d'alerte refusés | `SUIVI.md:138` | Alertes : **GARDER** ; Orbitron : EXAMEN OADS |
| Planètes : photo qui remplit la planète, 5 formes, pas d'anneau ; planète endormie D6 ; une chaîne = sa planète | `SUIVI.md:126,140,141` | « Une chaîne = sa planète » : GARDER si l'OADS le garde (identité de donnée) ; le rendu : EXAMEN OADS |
| Blender privilégié pour les images 3D ; Three.js complément ; Higgsfield sur accord et devis | `SUIVI.md:135,143,158` | Garde-fous (devis, N2, prototype isolé) : **GARDER** ; choix d'outil : EXAMEN OADS |

### 5.2 Y2K Dreamscape (déjà retirée le 09/12, D9-15)

| Règle | Fichier:ligne | Statut proposé |
|---|---|---|
| Direction, six piliers, palette violet-rose-or-corail, `--y2k-*` | `ART_DIRECTION.md:29-52,58,116` | HISTORIQUE (bandeau `:3`) |
| Système de composants (`--brand-pink`, Bubble 3D, vernis spéculaire, `BAND` de `galaxy.tsx`) | `UI_DESIGN_SYSTEM.md:31-44,89-99` | HISTORIQUE (bandeau `:3`) |
| « Référence obligatoire : `DESIGN.md` Y2K v1.1 » | `PLAN-REFONTE-V2.md:18,27,30` | HISTORIQUE (bandeau `:3`) |
| Décisions du 30/11 et 02/12 (Y2K, lueurs, ciel, titres laqués, logo aux orbes, intro Bubble 3D, planète Y2K) | `SUIVI.md:226-233` (§5) | HISTORIQUE, déjà au §5 |
| Prototypes `app/src/dev/art-lab`, `d7-logo`, `d9-planet`, `d2-composants`, `bubble-titre`, `titres-*` | `git grep` (art-lab.css : 6, D9PlanetProto : 12) | `ARCHIVE` à terme (hors build) |
| Reflet « spéculaire Y2K » de la planète canvas | `lib/planet.ts:143` | À réexaminer avec l'OADS (REVIEW) |

---

## 6. Plan d'archivage (OPT-02, partie 4) — sans suppression

Principe [proposition] : **on ne supprime rien et on ne déplace rien avant la bascule** ; on étiquette d'abord, on range ensuite, en un lot de documentation séparé, avec les liens corrigés et `node scripts/audit-projet.mjs` propre.

| Document | Maintenant (avant OADS) | À la bascule | Retour arrière |
|---|---|---|---|
| `DESIGN.md` v2.0 | Reste, **inchangé** ; ajouter un bandeau : « Référence de l'existant pendant la transition OPT (décision du 17/12) ; non cible » (si Q1 = a) | Copie intégrale vers le dossier `archives/` (sous-dossier « design » à créer) ; `DESIGN.md` devient v3 ou renvoi (§OPT-03) | `git` + tag |
| `PLAN-REFONTE-V2.md`, `ART_DIRECTION.md`, `UI_DESIGN_SYSTEM.md` | Restent (bandeau déjà posé) | `archives/design/` (git mv), liens mis à jour ; `CLAUDE.md` n'y renvoie plus | `git mv` inverse |
| `PLAN-AUDIT-OVERLAP.md` | Reste ; ligne OPT ; bandeau sur les sections C0 à C3 qui décrivent Y2K comme cible | Reste | — |
| `captures-c0/` | Reste ; bandeau dans `INDEX.md` : « baseline Y2K, historique » | Reste (baseline utile pour la non-régression : à comparer, pas à jeter) | — |
| `app/src/dev/*` Y2K | Restent (hors build) | Sur « oui » : `git mv` vers `archives/` ou suppression **par l'utilisateur** (suppression en masse refusée à l'agent, `MEMORY.md`) | tag `archive/…` |
| `IDEES.md` § « Chantier Deep Space » | Reste ; phases non faites annotées « suspendues par OPT » (si Q5 = a) | Section close, déplacée vers `archives/idees-historique.md` par le même mécanisme que le 09/12 | — |
| `CHANGELOG.md` | **Jamais modifié** hors nouvelles entrées | idem | — |
| `control-center/app.js:23-37` | Reste jusqu'à ce que `SUIVI.md` soit à jour | Textes réalignés par une petite PR de code (N3) | — |
| `PACK-REPRISE-CLAUDE.md:13`, `CLAUDE.md:55,98`, `PRODUCT.md:53`, `app/CLAUDE.md:19,22` | Reste | Mises à jour une à une, dans la même PR que la bascule de `DESIGN.md` | — |

Avant tout rangement : tag `archive/avant-opt-2026-12-17` (§1.4) [proposition].

---

## 7. Analyse de l'orchestrateur (OPT-04)

Fichiers : `.claude/agents/orchestrateur.md` (145 lignes), `lancer-orchestrateur.bat`, `rappel-prompt.sh`. [vérifié (sa)] sauf mention.

### 7.1 Constat

| Sujet | Constat |
|---|---|
| Forces | Routage de 14 lignes, composite cadré, évaluation à 4 critères, délégation avec fichiers réservés, niveaux N0 à N3, confirmations renforcées (`:126-131`), compte rendu en trois lignes |
| Neutralité | `orchestrateur.md` **ne cite ni Deep Space ni Y2K** ; il cite `DESIGN.md` : il « suit » un changement de contenu de `DESIGN.md` sans retouche. **Faux dès que l'OADS est hors dépôt ou dans un autre fichier** [déduit] |
| Modèle | `model: sonnet` (`:4`) ; `SUIVI.md:160,303` « Haiku par défaut » : écart plutôt apparent (défaut de session sans agent) [déduit] |
| Lacunes pour une refonte | (1) aucune règle pour un référentiel externe (chemin, version, autorité) ; (2) aucune porte de validation visuelle par l'utilisateur dans l'agent (elle est dans `DESIGN.md:194` et `CLAUDE.md`) ; (3) aucun modèle de migration progressive (coexistence, périmètre par lot, retour arrière) ; (4) pas de fichiers réservés pour les fichiers partagés par toutes les pages (`index.css`, jetons) : risque de collision entre lots ; (5) le brief des sous-agents ne dit pas de transmettre le référentiel actif (`:15` ne le charge que « pour une question d'apparence ») ; (6) `/verifier` ne compare à aucune référence (`verifier/SKILL.md:19-31`) |

### 7.2 Lignes à adapter à la bascule (aucune modification maintenant)

| Ligne | Texte | Adaptation proposée |
|---|---|---|
| `:15` | « Pour une question d'apparence, lis `DESIGN.md` » | Ajouter : « et le référentiel de design actif nommé dans `DESIGN.md` » (chemin unique) |
| `:26` | Design : `ui-ux-pro-max` « en tenant compte de `DESIGN.md` » | Idem ; préciser que le skill ne définit pas la direction |
| `:56` | Cohérence : `PRODUCT.md`, `DESIGN.md`, `SUIVI.md` | Mentionner le référentiel actif |
| `:93` | « Pas d'agent de critique de design » | **Décision à poser** : garder, ou grille de conformité à l'OADS (§8, D1) |
| `:98-102` | Three.js, Higgsfield, Blender, `ui-ux-pro-max : DESIGN.md prime` | Réexaminer selon la place de la 3D dans l'OADS ; « DESIGN.md prime » à reformuler |
| `:104-113` | Contrôle | Ajouter : porte « validation visuelle de l'utilisateur sur captures » entre deux lots visuels |
| `rappel-prompt.sh:5` | « Design -> ui-ux-pro-max (DESIGN.md prime) » | Même formule que `:26` ; sinon deux sources divergent (C-9) |

**Rien à changer pour les lots OPT-00 à OPT-08** : la mission se déroule sous le routage actuel (« Idée nouvelle », « Chantier sur plusieurs sessions », « Audit »). [proposition] Les ajouts de `:15`, `:26`, `:56`, `:93`, `:98-102` et du hook se font **en une seule PR de procédure**, après réception de l'OADS, avec « oui » (le fichier `orchestrateur.md` fait foi pour le routage, `CLAUDE.md` niveau 4).

### 7.3 Autorisations et validation
Les niveaux N0 à N3 suffisent : lire l'OADS = N0 ; créer un prototype dans un worktree = N1 ; modifier `app/src` ou un document de référence = N3 sur « lance » ; génération Higgsfield = N2 (devis). **Aucun niveau nouveau.** La porte « OADS reçu » est une décision de l'utilisateur, pas une autorisation technique.

---

## 8. Analyse des agents et skills (OPT-05)

| Élément | Rôle | Dépendance à Deep Space / DESIGN.md | Redondance | Adaptation à l'OADS |
|---|---|---|---|---|
| `orchestrateur` | routage, plans | `DESIGN.md` (lignes §7.2) | routage copié dans le hook | Majeure (§7) |
| `ui-ux-pro-max` | moteur de recommandations (styles, palettes, polices) | aucune explicite | chevauche l'OADS : palettes, polices | **Majeure sur l'usage** : règle « il propose, l'OADS dispose » ; **interdire `--persist` et `--design-system`** (créent un fichier maître concurrent, `SKILL.md:90-137`) ; garder les planchers d'accessibilité (`SKILL.md:24-26`) |
| `three-js` | conseils Three.js/R3F génériques | aucune | `react-three-fiber` archivé pour redondance | Mineure ; reconsidérer selon la place de la 3D |
| `verifier` | build, fumée, diff, captures démo | aucune | complète Playwright | Mineure : grille de lecture |
| `audit` | liens, réglages, worktrees | aucune | — | Mineure : le script pourrait contrôler la présence du référentiel [proposition] |
| `overlap-domain-expert`, `-data-engineer`, `-supabase-auditor` | métier, données, sécurité | `PRODUCT.md` seulement | — | **Aucune** (les calculs ne changent pas) |
| Hooks | rappels | `rappel-prompt.sh:5` | copie du routage | Une ligne |
| `.mcp.json` | Playwright 0.0.86 | — | — | Aucune |
| `skills-lock.json` | épingles | — | périmé (C-16) | Hors périmètre |
| `archives/outils-claude/` | agents `impeccable-*`, `analyste`, `app-developer`, skills Vercel, `web-design-guidelines`, `writing-guidelines` | — | précédents de retrait « sur demande » | **Ne pas réactiver** pour OPT |

**Besoins identifiés (sans installer)** [déduit] :
D1 grille de conformité à un référentiel, page par page, avec verdict par critère ; D2 comparaison capture contre référence ; D3 inventaire des anciens jetons et mappage vers les nouveaux ; D4 gestion « ancien et nouveau côte à côte » (liste des pages migrées, retour arrière) ; D5 règle d'usage de `ui-ux-pro-max` (pas un outil à installer). Le plus probable : **D1 à D4 se couvrent par une procédure écrite dans l'orchestrateur et un script d'audit**, pas par un nouvel agent (principe « un seul orchestrateur », D5/OSOS). Réponse à décider après l'OADS, dans un lot dédié.

**Mini-exemple de cohérence avec les décisions** : OSOS écarté (`SUIVI.md:130`) comportait 8 skills et 7 agents ; **OPT n'en crée aucun** [décision utilisateur : « pas de second orchestrateur »].

---

## 9. Analyse du Control Center (OPT-07)

### 9.1 Capacités réelles [vérifié (sa)]

| Fonction | Preuve |
|---|---|
| Serveur local GET/HEAD seul, 127.0.0.1:8787, sert `control-center/` seul, aucune route d'écriture | `serveur.mjs:12-13,43-46,65` |
| `cc.mjs lot <ID> "<statut>"` modifie `statut_prudent`, `preuve_disponible`, `validation_utilisateur` d'une ligne **existante** et ajoute une note au journal | `cc.mjs:79-142` |
| Création d'une ligne : **impossible par `cc.mjs`** (ajout à la main dans `registry.csv`) | `cc.mjs:63-66`, `README.md:29` |
| `cc.mjs sync` : `journal-auto.csv` (non versionné) depuis git et `CHANGELOG.md` | `cc.mjs:198-207` |
| Interface : vue générale, « Avancement » par groupes `W-01` à `W-08` **codés en dur**, journal, registre filtrable | `app.js:13-80,166-167` |
| Contrôles d'audit : `SUIVI.md` plus récent que le registre, version absente, ids de journal inconnus | `audit-projet.mjs:138-185` |
| Tests de `cc.mjs` / `cc-csv.mjs` | **aucun** (ni CI) |

### 9.2 Schéma du registre

10 colonnes : `id, type, chantier_ou_tache, statut_prudent, priorite, dependances, responsable, preuve_disponible, validation_utilisateur, prochaine_action`. 81 lignes de données, aucun doublon. Seuls `statut_prudent` (`à faire`, `en cours`, `en revue`, `bloqué`, `abandonné`, `terminé techniquement`) et `validation_utilisateur` (`non demandée`, `en attente`, `validée`, `validée sous conditions`, `refusée`) sont validés ; `terminé` et `abandonné` exigent une preuve (`cc.mjs:87`) ; préfixe « Rapporté : » jusqu'à recoupement « Recoupé : » (PR, commit, décision datée). Ni « domaine », ni « phase », ni « porte » : le regroupement vient du type, du préfixe d'id et des listes d'app.js. Prochains ids libres : `CH-13`, `ATT-13`.

### 9.3 Comment suivre OPT en restant vue dérivée (D5)

[proposition]
1. Un **chantier** `CH-13` (type `chantier`, dépend de `CH-09`) et des **lots** `OPT-00` à `OPT-08` (type `lot`, comme `S1`–`S5`) ; la future refonte = lots `OPT-T1`… (préfixe T pour « transition ») : aucun schéma nouveau, `cc.mjs` les accepte.
2. La **porte « OADS reçu »** = ligne `attente utilisateur` `ATT-13` ; tout lot visuel la cite en `dependances`. Convention seulement : rien ne bloque techniquement ; l'agent ne passe jamais `validation_utilisateur` à « validée » seul (`README.md:22`).
3. **Ordre D5** : décision datée dans `SUIVI.md` d'abord, registre dans la même PR, jamais l'inverse.
4. Affichage : sans un groupe `W-09` dans `app.js:67-76`, OPT n'apparaît que dans « Registre ». Petite PR de code **séparée**, N3 (noter dans `control-center/CHANGELOG.md`). Les textes en dur Deep Space (`app.js:23-37`) se réalignent à la bascule.
5. Ne **pas** ajouter de colonne `phase` (touche `app.js:222`, `README.md:25`).

Risques : conflit avec les modifications non commitées de `reessayer-accueil` (§1.2) ; `META-001` déjà en retard ; création des lignes à la main (erreur de virgule : ligne mal formée) ; pas de test de `cc.mjs`. Lignes proposées : annexe A.4.

---

## 10. Cartographie des dépendances

| Depuis | Dépend de | Nature |
|---|---|---|
| Toute modification visuelle | **OADS** (porte ATT-13) | bloquante |
| OPT-T (lots d'implémentation) | filet de captures (OPT-T1), décision Q1-Q5 | bloquante |
| `DESIGN.md` v3 | OADS reçu et lu | bloquante |
| Jetons (`index.css:22-292`) | OADS (noms et valeurs) | bloquante pour renommer ; **non bloquante pour mesurer** |
| `legacy.css` (jeu `--acc:#8b7cff`) et `legacy.js` (`PAL :2`, `MAP_COL :1011`, 46 hex) | jetons communs | ils ne lisent pas les jetons principaux ; couplage à créer avant tout thème |
| Canvas (partage `share-dialog.tsx:13`, `galaxy.tsx`, `planet.ts`) | source de constantes commune | CSS non lisible depuis un canvas |
| Rapports (`report.ts`, `roster-report.ts`, `rapport-mensuel.mjs`) | une palette commune, trois copies | à aligner |
| Vitrine V2/V3, bandeau, pages | apparence finale | publier **après** bascule ou accepter deux looks |
| Fumée (`fumee.mjs`) | DOM de la Carte, du bandeau, des planètes | casse si le DOM change |
| Orchestrateur, hook, `CLAUDE.md`, `PRODUCT.md`, PACK | statut de `DESIGN.md` | à la bascule |
| Control Center | `SUIVI.md` | dérivé |
| Calculs, collecteur, Supabase | **rien de l'OPT** | indépendants ; ne pas toucher |

Chantiers en cours à croiser : S5 (restitution de l'étude : écrans neufs à bâtir sur la direction courante), échéances de données (26/12, 09/01, 17/01, `SUIVI.md:43-44`), vitrine V2/V3, phases 3 bis et 4 (§13 Q5). **Rien d'OPT ne retarde les échéances de données** (lecture seule, non liées à l'apparence) [déduit].

---

## 11. Proposition de roadmap (OPT-08)

Principes : lots réversibles, **un seul à la fois**, chaque lot sur « lance », validation de l'utilisateur entre deux lots, prototype avant tout changement visuel important (`DESIGN.md:194`, `SUIVI.md:131`), version et `CHANGELOG.md` pour chaque modification du tableau de bord, `npm run build` après `app/src`. Barème de modèles : `SUIVI.md` §7 (non recopié). [proposition]

### 11.1 Phase P — préparation (sans OADS)

| Lot | Contenu | Livrable et critère de fin | Exécutant | Niveau |
|---|---|---|---|---|
| OPT-00 à OPT-08 | **ce dossier** | contrôle par l'orchestrateur, PR documentation (annexe A) ; critère : `audit-projet.mjs` propre | fait (rédaction) | N0, N3 pour la PR |
| OPT-T0 | Consigner : annexe A dans `SUIVI.md`, `IDEES.md`, `PLAN-AUDIT-OVERLAP.md`, registre ; tag `archive/avant-opt-2026-12-17` | une PR docs ; critère : D5 respecté, audit propre | orchestrateur (Haiku medium pour le texte) | N3 |
| OPT-T1 | **Filet de non-régression visuelle** : captures de référence des 9 pages à 1440×900 et 390×844 en démo (méthode `SUIVI.md` §9, Chrome headless), script de comparaison de pixels, calcul de contraste automatique des jetons actuels (`wcag.ts` sorti de `dev/`) | dossier de captures hors dépôt ou léger ; critère : deux exécutions identiques donnent 0 écart ; **aucun effet visuel** | Sonnet high | N1 puis N3 |

### 11.2 Porte G1 — réception de l'OADS (bloquante)

| Lot | Contenu | Critère |
|---|---|---|
| OPT-T2 | **Lecture et recette de l'OADS** : le comparer à la liste du §14, lister manques et contradictions avec `PRODUCT.md`, `CALCULS.md`, les non négociables (§5), la CI, le HTML unique ; aucune implémentation | rapport ; l'utilisateur dit « OADS recevable » (ATT-13 → validée) |
| OPT-T3 | **Bascule documentaire** : emplacement de l'OADS (§12, options), `DESIGN.md` v3 ou renvoi, archivage de v2.0, une PR de procédures (orchestrateur, hook, `CLAUDE.md`, `PRODUCT.md`, PACK, app/CLAUDE) | audit propre ; hiérarchie sans source concurrente |

### 11.3 Phase T — implémentation (après G1, un lot par « lance »)

| Lot | Contenu | Pourquoi dans cet ordre |
|---|---|---|
| OPT-T4 | **Couche de jetons** : nouveaux noms et valeurs de l'OADS dans `index.css`, anciens noms en alias, relier `legacy.css` et un module de constantes pour les canvas et les rapports ; **apparence inchangée** (captures du T1 identiques) ou écart justifié | réduit le risque avant tout changement de rendu ; refactor prouvé |
| OPT-T5 | **Prototype isolé** d'une page pilote (candidate : Par chaîne ou Réglages, pas la Carte) avec critères go/no-go écrits (contraste, poids du HTML, 390 px, `prefers-reduced-motion`) | un prototype, l'utilisateur choisit sur écran |
| OPT-T6 | Pilote en production derrière un indicateur de thème si l'OADS prévoit la coexistence ; sinon bascule page par page | retour arrière par `git revert` d'un lot |
| OPT-T7 | Pages par cercles de la navigation : une page par lot, version et `CHANGELOG.md` à chaque fois | un lot = une page |
| OPT-T8 | **Carte et 3D** : planètes, fond, sphère de flux (prototype go/no-go de D9-16), moteur de `legacy.js` | le plus risqué ; moteur impératif non remplacé sans nouvelle décision |
| OPT-T9 | Partager cette vue, rapports PDF, rapport mensuel (trois copies de palette alignées), vitrine | consomment la palette finale |
| OPT-T10 | Logo, mascotte, landing | seulement si l'OADS les fournit |
| OPT-T11 | Clôture : `/audit` propre, ménage des alias, archivage des bancs d'essai Y2K, mise à jour de la documentation, bilan réel contre estimé dans `IDEES.md` | |

**Critères d'acceptation communs** : `npm run build` ; `npm test` ; `npm run fumee` ; `npm run verifier:vitrine` si la vitrine est touchée ; `/verifier` ; contraste 4,5:1 mesuré sur les nouvelles valeurs ; lisible à 320 et 390 px ; `prefers-reduced-motion` ; aucun calcul, aucune requête ni donnée modifiés ; poids du HTML unique dans la limite posée au T5. **Critère d'abandon** : un lot qui casse un calcul, la fumée ou le contraste, ou ne tient pas dans le HTML unique, est annulé par `git revert` et reporté à l'utilisateur.

**Ce que la roadmap ne fait pas** : ne touche ni collecteur, ni `schema.sql`, ni Supabase, ni calculs ; ne réactive pas OSOS ; ne crée ni second orchestrateur, ni second Control Center ; ne supprime aucun chantier (S2 à S5, vitrine, chat partagé, agences, Time-Machine restent, avec leur statut).

---

## 12. Registre des risques

| # | Risque | Prob. | Impact | Atténuation |
|---|---|---|---|---|
| R-1 | Deviner l'OADS (palette, typo, composants) | M | H | Règle absolue : rien d'inventé ; porte G1 ; REVIEW / BLOCKED (§OPT-06) |
| R-2 | Deux sources d'autorité de design (DESIGN.md + OADS + `ui-ux-pro-max --persist`) | H | H | §13 Q2 ; interdire `--persist` ; hiérarchie écrite |
| R-3 | Dérive silencieuse du rendu pendant les lots (aucune régression visuelle automatisée) | H | M | OPT-T1 avant tout lot visuel |
| R-4 | Conflit de fusion sur `registry.csv`, `journal.csv`, `IDEES.md` avec `reessayer-accueil` et `etat-mobile-a11y` | H | M | §13 Q9 : l'utilisateur tranche avant la PR de T0 |
| R-5 | Perte de travail dans les 6 worktrees sales ou les 5 branches non fusionnées | B | M | Ne rien nettoyer ; tag avant OPT |
| R-6 | Tags `archive/*` locaux seulement (hypothèse) et `overlap-archives/` hors dépôt : pas de copie si le disque tombe | M | M | Vérifier `git ls-remote --tags` ; copie à décider par l'utilisateur |
| R-7 | Règle `ask` Supabase retirée dans le dossier principal (C-12) | M | H | Signaler ; ne rien modifier ; l'utilisateur confirme que c'est voulu |
| R-8 | Dépôt GitHub public : OADS, polices, logo ou mascotte (licences, propriété) publiés par accident | M | M | §13 Q6 ; rien n'entre sans accord ; vérifier les licences des polices |
| R-9 | Poids du HTML unique (nouvelles polices, images, 3D) | M | M | Go/no-go de poids avant T5 (mesurer l'existant) |
| R-10 | Trois copies de palette (PDF, rapport mensuel, partage) désalignées | M | M | Un module de constantes (T4) |
| R-11 | Canvas et SVG ne lisent pas les variables CSS : changement de thème incomplet | H | M | Constantes partagées ; fumée étendue |
| R-12 | Régressions d'accessibilité avec un style « ludique » (mouvement, contraste) | M | H | Planchers gardés (§5) ; contraste automatique ; `reduced-motion` |
| R-13 | Lots visuels neufs (S5, phases 3 bis et 4, vitrine publiée) bâtis sur Deep Space puis refaits | H | M | §13 Q5 |
| R-14 | Glissement vers OSOS (fichiers de suivi parallèles, agents multiples) | B | H | Un seul registre, un seul orchestrateur ; revue à chaque PR OPT |
| R-15 | Confusion entre échéances de données et chantier visuel (26/12, 09/01, 17/01) | B | H | Aucune décision d'OPT ne touche les données ; garder l'ordre de `SUIVI.md:43-44` |
| R-16 | Documents mis à jour avant `SUIVI.md` (D5 inversé) | M | M | Ordre : `SUIVI.md`, puis registre, même PR |
| R-17 | `cc.mjs` sans test : écriture CSV fausse | B | M | Relire le diff du registre à la main |

---

## 13. Décisions nécessitant l'utilisateur (questions fermées)

| # | Question | Options | Recommandation |
|---|---|---|---|
| Q1 | Statut de `DESIGN.md` v2.0 (Deep Space) entre aujourd'hui et la bascule | (a) **reste en vigueur pour ce qui existe et pour tout code neuf**, bandeau « référence de l'existant, non cible » ; (b) passe « historique » dès maintenant ; (c) gelée : ni appliquée, ni modifiée | **(a)** : (b) laisse le dépôt sans règle visuelle pour S5 et les correctifs ; (c) bloque tout |
| Q2 | Où entre l'OADS | (A) **devient `DESIGN.md` v3** (remplacement en place, v2.0 archivée) ; (B) **fichier séparé de même rang** que `DESIGN.md` ; (C) **fichier séparé subordonné** : l'OADS reste intact dans un dossier dédié, `DESIGN.md` v3 devient court (état en vigueur dans le code, migration par page, règle d'arbitrage) et le déclare comme source de ses valeurs | Voir §OPT-03 ci-dessous ; **(C) si l'OADS est volumineux ou contient des ressources, (A) s'il tient en un document** : à trancher à réception ; **éviter (B)** (deux autorités) |
| Q3 | Lot T0 (consigner D17 dans `SUIVI.md`, `IDEES.md`, `PLAN-AUDIT-OVERLAP.md`, registre) et tag `archive/avant-opt-2026-12-17` : autoriser maintenant ? | oui / non / oui sans le tag | **Oui avec le tag** (N3 léger, réversible) |
| Q4 | OPT-T1 (filet de captures et de contraste, **sans effet visuel**) avant l'OADS ? | oui / non | **Oui** : seul lot utile sans connaître l'OADS ; le renommage des jetons attend l'OADS (ses noms peuvent changer) |
| Q5 | Lots visuels neufs déjà prévus : phase 3 bis (sphère 3D), phase 4 (Time-Machine, partie écran), vitrine V2 (publication) | (a) **suspendre la partie visuelle**, garder le travail de données (`schema.sql` de la phase 4, étude S5 en sortie de texte) ; (b) continuer sur Deep Space ; (c) tout suspendre | **(a)** : évite de payer deux fois |
| Q6 | Où vit l'OADS une fois reçu (le dépôt GitHub est public, `SUIVI.md:129`) | (a) intégral dans le dépôt ; (b) hors dépôt (`overlap-archives/`), résumé et règles dans le dépôt ; (c) dépôt pour les règles et jetons, hors dépôt pour les ressources sous licence (logo, mascotte, polices) | **(c)** : les agents, la CI et les autres machines lisent le dépôt ; ne pas publier sans accord ce qui a une licence ou une valeur de marque |
| Q7 | Les parties non visuelles de D9-13 à D9-20 (cible grand public, outil privé, navigation en trois cercles, réserves d'honnêteté, feuille de route) | (a) **restent en vigueur** sauf contradiction avec l'OADS ; (b) toutes rouvertes | **(a)** (ton message ne remet en cause que la direction artistique) |
| Q8 | Garder ou non une grille de conformité à l'OADS (remplaçant « pas d'agent de critique de design », `orchestrateur.md:93`) | (a) procédure écrite dans l'orchestrateur, pas d'agent ; (b) nouvel agent ; (c) rien | **(a)** après réception de l'OADS (un seul orchestrateur) |
| Q9 | Modifications non commitées de `reessayer-accueil` (landing, registre, journal) et `etat-mobile-a11y` (`IDEES.md`) : que faire avant la PR de T0 | (a) les committer et les fusionner (par toi) ; (b) les mettre de côté ; (c) la PR OPT attend | **(a) ou (b) avant T0**, c'est toi qui décides : je n'y touche pas |
| Q10 | `.claude/settings.json` du dossier principal : la règle `ask` sur Supabase est supprimée (diff non commité). Voulu ? | oui, voulu / non, à rétablir (par toi) | À confirmer par toi ; je ne l'ai ni touché ni jugé |
| Q11 | Nom dans les documents : « Deep Space » devient « direction historique v2 » et « Playful Intelligence » la direction officielle dès la PR de T0, même si `DESIGN.md` reste v2.0 | oui / seulement à la bascule | **Seulement à la bascule** ; en T0 on écrit « remplace progressivement » comme tu l'as dit, sans réécrire les anciens textes |

### OPT-03 — Intégration de l'OADS (préparation, sans trancher)

Sources d'autorité en place [vérifié] : `CLAUDE.md` « Hiérarchie des sources » : 1 décisions (`SUIVI.md` §4) ; 2 `PRODUCT.md` (produit) et `DESIGN.md` (apparence) ; 3 règles (`CLAUDE.md`, `app/CLAUDE.md`) ; 4 procédures ; 5 copies. `CALCULS.md` fait foi pour les chiffres, `CONFORMITE.md` pour la vie privée. Aucun de ces rôles ne doit être dupliqué.

| Option | Principe | Pour | Contre |
|---|---|---|---|
| A | OADS = `DESIGN.md` v3 | une seule autorité ; hiérarchie et orchestrateur inchangés | si l'OADS est lourd, `DESIGN.md` est lu à chaque question d'apparence (contexte) ; pas de coexistence ; perd l'état migré page par page |
| B | OADS = fichier séparé, même rang | fidèle à la source reçue | deux autorités pendant la transition ; qui prime ? |
| C | OADS intact dans un dossier dédié (ex. `design/oads/`) + `DESIGN.md` v3 court subordonné | source intacte et vérifiable ; `DESIGN.md` garde le rôle de « ce qui est en vigueur dans le code » et d'arbitrage ; orchestrateur et hook pointent vers `DESIGN.md` (un seul nom) | deux fichiers à garder cohérents ; il faut une règle écrite (« en cas d'écart, le code décrit dans `DESIGN.md` est l'existant, l'OADS la cible ») |

Règles quelle que soit l'option [proposition] : (1) l'OADS ne redéfinit ni `PRODUCT.md` ni `CALCULS.md` ni les décisions de `SUIVI.md` §4 sans « oui » ; il vient **sous** les décisions de l'utilisateur ; (2) il ne copie pas les règles d'accessibilité, de confidentialité, de HTML unique : il les **cite** (§5 « GARDER ») ; (3) un seul chemin est nommé dans l'orchestrateur, le hook et `CLAUDE.md` ; (4) une table « page : ancien ou nouveau » dans `DESIGN.md` v3 tient l'état de la migration ; (5) la copie dans le dépôt respecte Q6.

---

## 14. Informations attendues de l'OADS

Pour lever les REVIEW et BLOCKED de l'audit technique (OPT-06). L'OADS devrait au minimum préciser :

| # | Sujet | Précision attendue |
|---|---|---|
| 1 | Périmètre et autorité | rang vis-à-vis de `DESIGN.md`, `PRODUCT.md` ; version, date ; langues ; format (Markdown, PDF) ; licences des ressources |
| 2 | Thème | sombre seul, clair, ou les deux ? Mode adaptatif (« Adaptive ») : sur quoi (thème, densité, préférences du système, profil de lecteur) ? |
| 3 | Couleurs | jetons avec valeurs ; remplaçants de `--accent-cyan`, `--accent-indigo`, `--text-*`, `--alert-*` ; ratios de contraste fournis ou à calculer ; règle « cyan réservé à l'actif » conservée ? |
| 4 | Données | palette « une source, une teinte » ; couleurs propres des chaînes (`legacy.js:2`) gardées ? séquentielle et divergente ; daltonisme |
| 5 | Typographie | familles, tailles, chiffres tabulaires, embarquement dans le HTML unique (poids) |
| 6 | Surfaces et forme | verre ou autre ; rayons, ombres, bordures, lueurs ; repli d'accessibilité |
| 7 | Composants | bibliothèque (cartes, KPI, onglets, tableaux, infobulles, badges, états vides, Versus Grid, matrices) avec états et tailles ; quels composants de `ui/` restent |
| 8 | Mouvement | catalogue, durées, courbes, mouvement réduit, ce que « playful » autorise ; sort de l'odomètre, de l'impulsion et de la bordure éclairée (C-13) |
| 9 | Ton | voix et microcopie « playful » compatibles avec l'honnêteté des chiffres (« estimé » dit) et la casse de phrase |
| 10 | Carte et 3D | fond, planètes (rendu, photo, formes), planète Twitch, sphère de flux ; Three.js, Blender, Higgsfield : outils retenus ; critères go/no-go |
| 11 | Identité | logo, mascotte (formats, états, où elle apparaît), accueil, états vides |
| 12 | Hors écran | images partagées, PDF (fond sombre ou clair), rapport mensuel, vitrine, favicon |
| 13 | Accessibilité | seuils propres (contraste, cibles, focus), tests recommandés |
| 14 | Mobile | règles à 320 et 390 px ; fonctions propres au téléphone ? |
| 15 | Migration | coexistence ou bascule ; ordre conseillé ; ce qui reste en Deep Space ; correspondance ancien-nouveau des jetons |
| 16 | Outillage | consignes pour `ui-ux-pro-max`, le skill `three-js`, les prototypes, la vérification (captures de référence) |
| 17 | Conflits | liste de ses règles qui contredisent `SUIVI.md` §4, les refus (Orbitron, canvas hors Carte), les cibles tactiles |

---

## Annexe A — Lignes proposées (texte exact, à appliquer par la session principale après contrôle)

### A.1 `SUIVI.md`

**En-tête (`:3`)** : remplacer « État au **10/12/2026** » par « État au **17/12/2026** ». Les données de §0 (12/12) ne sont pas revérifiées ; le dire dans le même paragraphe : « (le §0 « Reprise » date du 12/12) ».

**§4 — nouvelle sous-section à la suite de « Décisions du 09/12/2026 (ordre des chantiers) », après D12-3 :**

```
### Décisions du 17/12/2026 (chantier OPT, Overlap Playful Transition)

| Réf. | Décision |
|---|---|
| D17-1 | **Direction artistique (17/12)** : « Playful Intelligence » devient la direction officielle d'Overlap et **remplace progressivement « Deep Space »** (`DESIGN.md` v2.0, D9-15, D9-16, D9-20 pour la partie visuelle). Y2K Dreamscape et Deep Space sont conservées comme **directions historiques**, plus comme cibles. `DESIGN.md` v2.0 reste la référence de l'existant jusqu'à réception de l'OADS et bascule par lots (statut précis à confirmer, `DOSSIER-OPT-TRANSITION-PLAYFUL.md` §13 Q1). |
| D17-2 | **OADS** (Overlap Adaptive Design System) : référentiel complet en cours de rédaction **hors dépôt**, à transmettre. **Aucune spécification « Playful » (palette, typographie, composants) n'est écrite ou déduite avant sa réception.** Sa place dans la hiérarchie des sources est à trancher (`DOSSIER-OPT…` §13 Q2, Q6). |
| D17-3 | **Chantier OPT, préparation en lecture seule (OPT-00 à OPT-08)** : dossier `DOSSIER-OPT-TRANSITION-PLAYFUL.md`. Il **n'autorise pas la refonte** : tout lot visuel attend la réception de l'OADS (porte ATT-13), un « lance » par lot, la validation de l'utilisateur entre deux lots. |
| D17-4 | **Préservé** : fonctionnalités, données historiques, calculs, collecteur, Supabase, travaux en cours, décisions historiques, propositions non retenues ou reportées ; aucun chantier supprimé ; **OSOS reste écarté** (`IDEES.md`) ; un seul orchestrateur, un seul Control Center (vue dérivée, D5), aucune source d'autorité concurrente ; niveaux N0 à N3 inchangés. |
```

**§5 — ligne à ajouter au tableau « Décisions remplacées ou obsolètes »** (avant « Ce qui attend aujourd'hui l'utilisateur… ») :

```
| Direction « Deep Space + verre sombre » (`DESIGN.md` v2.0, D9-15, D9-16, D9-20, partie visuelle) | 09/12 | Remplacée progressivement | D17-1 : « Playful Intelligence » ; reste la référence de l'existant jusqu'à réception de l'OADS et bascule par lots ; les règles de lecture, d'accessibilité, de confidentialité et de produit sont gardées (`DOSSIER-OPT…` §5) |
```

**§0 — « Attend l'utilisateur » : première puce à ajouter :**

```
- **Chantier OPT, Overlap Playful Transition (17/12, préparation faite, rien appliqué)** : la direction « Playful Intelligence » remplace progressivement « Deep Space » (D17-1 à D17-4) ; dossier `DOSSIER-OPT-TRANSITION-PLAYFUL.md` (lecture seule, aucun fichier du dépôt modifié hors le dossier). **À fournir : l'OADS** (porte ATT-13 : aucun lot visuel avant). **À trancher (§13 du dossier, recommandations données)** : statut de `DESIGN.md` v2.0 pendant la transition (Q1), emplacement de l'OADS (Q2 et Q6), PR de consignation et tag `archive/avant-opt-2026-12-17` (Q3), filet de captures sans effet visuel (Q4), sort des lots visuels déjà prévus : sphère 3D, Time-Machine, publication de la vitrine (Q5), modifications non commitées de `reessayer-accueil` et `etat-mobile-a11y` avant la PR (Q9), **règle `ask` Supabase supprimée dans le `settings.json` non commité du dossier principal : voulu ?** (Q10).
```

### A.2 `PLAN-AUDIT-OVERLAP.md`

Ligne à ajouter au tableau (`:34`, après C3.2) :

```
| **OPT** | **Transition « Playful Intelligence » : état de référence, inventaire, nettoyage documentaire, intégration de l'OADS, orchestrateur, compétences, audit technique, Control Center, planification (OPT-00 à OPT-08)** | **Préparation en lecture seule faite le 17/12 : [DOSSIER-OPT-TRANSITION-PLAYFUL.md](DOSSIER-OPT-TRANSITION-PLAYFUL.md) ; aucune refonte ; attend la réception de l'OADS (porte ATT-13)** |
```

Mise à jour de la date (`:3`) : « Dernière mise à jour : 17 décembre 2026 (ligne OPT ; le reste date du 2 décembre). » Et mettre « C3.3 » dans le tableau est hors sujet (C-5, à noter).

### A.3 `IDEES.md`

**« En vrac »** (en tête, une ligne) :

```
- 2026-12-17 · « La direction artistique "Playful Intelligence" devient la direction officielle d'Overlap et remplace progressivement "Deep Space" ; Y2K Dreamscape et Deep Space sont conservées comme directions historiques ; un référentiel OADS (Overlap Adaptive Design System) est en cours de rédaction hors dépôt » → **Chantier OPT** (voir « Plan en cours »). Hypothèse : les parties non visuelles de D9-13 à D9-20 restent en vigueur (Q7 du dossier). OSOS reste écarté.
```

**« Plan en cours »** (nouvelle sous-section, avant « Chantier Deep Space ») :

```
### Chantier « OPT » (17/12 ; décision de l'utilisateur ; préparation faite, implémentation en attente de l'OADS)

Dossier : `DOSSIER-OPT-TRANSITION-PLAYFUL.md`. Évalué : valeur 5, cohérence 3 (remplace D9-15/D9-16 sur la partie visuelle, par décision de l'utilisateur), faisabilité 2 tant que l'OADS manque, risque 3 : **verdict « Planifier »** (porte : réception de l'OADS). Le chantier « Deep Space » ci-dessous garde son historique ; ses phases 3 bis et 4 (parties visuelles) sont **suspendues** si l'utilisateur confirme Q5.

| Lot | Contenu | Modèle, effort | Vérification | Critère de fin ou d'abandon |
|---|---|---|---|---|
| OPT-00 à OPT-08 | Préparation : état de référence, inventaire, documents, OADS, orchestrateur, compétences, audit technique, Control Center, planification | session + Haiku medium (inventaire) + Sonnet medium × 3 | relecture, `audit-projet.mjs` | **fait le 17/12** (dossier) |
| OPT-T0 | Consigner (`SUIVI.md`, `IDEES.md`, `PLAN-AUDIT-OVERLAP.md`, registre) et tag `archive/avant-opt-2026-12-17` | Haiku medium | audit propre | une PR docs |
| OPT-T1 | Filet de captures et de contraste, sans effet visuel | Sonnet high | deux exécutions, 0 écart | exécutable en CI ou à la main |
| OPT-T2 | Recette de l'OADS (porte G1) | Opus high | rapport face à la liste du §14 | l'utilisateur dit « recevable » |
| OPT-T3 | Bascule documentaire (`DESIGN.md` v3 ou renvoi, procédures) | Sonnet medium | audit propre | hiérarchie sans source concurrente |
| OPT-T4 à OPT-T11 | Jetons, page pilote en prototype, pages, Carte et 3D, partage et rapports, identité, clôture | Sonnet high, Opus high pour les choix | build, tests, fumée, `/verifier`, contraste | un lot à la fois, validation entre chaque ; abandon : calcul, fumée ou contraste cassé |

Estimation du coût : préparation 5 agents (1 Haiku, 3 Sonnet medium, la session), aucune part d'Opus ; implémentation : plusieurs sessions (L), part d'Opus pour T2, T5, T8. Ce qu'on ne fait pas : toucher aux données, au collecteur, à `schema.sql`, aux calculs ; réactiver OSOS.
```

### A.4 Registre du Control Center (`control-center/data/registry.csv`, 10 colonnes, à ajouter à la main dans la même PR que `SUIVI.md`)

```csv
CH-13,chantier,"OPT (Overlap Playful Transition) : la direction « Playful Intelligence » remplace progressivement « Deep Space » (17/12)",en cours,P1,CH-09,Orchestrateur,"Rapporté : décision de l'utilisateur du 17/12/2026 ; SUIVI.md D17-1 à D17-4 ; DOSSIER-OPT-TRANSITION-PLAYFUL.md ; aucune PR au moment de la rédaction",en attente,"Contrôler le dossier ; poser les questions du §13 ; attendre l'OADS avant tout lot visuel"
OPT-00,lot,"OPT-00 : sécurisation, état de référence (versions, git, CI, tests, restauration)",en revue,P1,CH-13,Orchestrateur,"Rapporté : DOSSIER-OPT-TRANSITION-PLAYFUL.md §1 ; aucune PR",non demandée,"Fusionner la PR documentation ; poser le tag archive/avant-opt-2026-12-17 sur « oui »"
OPT-01,lot,"OPT-01 : inventaire (documents, fonctionnalités, systèmes, assets, agents, skills, scripts, suivi)",en revue,P2,OPT-00,Orchestrateur,"Rapporté : DOSSIER-OPT-TRANSITION-PLAYFUL.md §2 ; aucune PR",non demandée,"Idem"
OPT-02,lot,"OPT-02 : nettoyage documentaire, préparation (références Deep Space et Y2K, contradictions, archivage sans suppression)",en revue,P1,OPT-01,Orchestrateur,"Rapporté : DOSSIER-OPT-TRANSITION-PLAYFUL.md §3 à §6 ; aucune PR",non demandée,"Appliquer l'annexe A ; archivage seulement à la bascule"
OPT-03,lot,"OPT-03 : intégration de l'OADS, préparation (options A, B, C)",en revue,P1,OPT-02,Orchestrateur,"Rapporté : DOSSIER-OPT-TRANSITION-PLAYFUL.md §13 (OPT-03) ; aucune PR",en attente,"L'utilisateur choisit l'emplacement (Q2, Q6) à réception de l'OADS"
OPT-04,lot,"OPT-04 : audit de l'orchestrateur (adaptations prévues, aucune appliquée)",en revue,P2,OPT-02,Orchestrateur,"Rapporté : DOSSIER-OPT-TRANSITION-PLAYFUL.md §7 ; aucune PR",non demandée,"Une PR de procédure après réception de l'OADS"
OPT-05,lot,"OPT-05 : audit des agents, skills, hooks, réglages, MCP",en revue,P2,OPT-04,Orchestrateur,"Rapporté : DOSSIER-OPT-TRANSITION-PLAYFUL.md §8 ; aucune installation",non demandée,"Règle d'usage de ui-ux-pro-max ; confirmer le diff de settings.json du dossier principal (Q10)"
OPT-06,lot,"OPT-06 : audit technique préparatoire de app/src (KEEP, ADAPT, EXTEND, REPLACE, ARCHIVE, REVIEW, CONFLICT, BLOCKED)",en revue,P1,OPT-01,Orchestrateur,"Rapporté : sous-agent Sonnet medium, synthèse dans DOSSIER-OPT-TRANSITION-PLAYFUL.md (annexe B) ; aucun build",non demandée,"À reprendre avec l'OADS pour lever les REVIEW et BLOCKED"
OPT-07,lot,"OPT-07 : audit du Control Center et lignes de registre proposées",en revue,P2,OPT-00,Orchestrateur,"Rapporté : DOSSIER-OPT-TRANSITION-PLAYFUL.md §9 ; aucune PR",non demandée,"Groupe W-09 dans app.js : PR de code séparée (N3)"
OPT-08,lot,"OPT-08 : planification (roadmap par lots réversibles, risques, critères)",en revue,P1,OPT-06,Orchestrateur,"Rapporté : DOSSIER-OPT-TRANSITION-PLAYFUL.md §11 et §12 ; aucune PR",en attente,"L'utilisateur valide l'ordre ; un lot à la fois sur « lance »"
ATT-13,attente utilisateur,"Porte « OADS reçu » : aucun lot visuel d'OPT avant la transmission et la recette de l'OADS",à faire,P1,CH-13,Utilisateur,"Rapporté : décision du 17/12/2026 (SUIVI.md D17-2)",en attente,"Transmettre l'OADS ; dire « recevable » après la recette (OPT-T2)"
ATT-14,attente utilisateur,"OPT : onze questions fermées du §13 du dossier (statut de DESIGN.md, emplacement de l'OADS, lots visuels suspendus, worktrees sales, règle ask Supabase)",à faire,P1,CH-13,Utilisateur,"Rapporté : DOSSIER-OPT-TRANSITION-PLAYFUL.md §13",en attente,"Répondre aux questions Q1 à Q11"
OPT-T0,lot,"OPT-T0 : consigner la décision (SUIVI, IDEES, PLAN-AUDIT, registre) et poser le tag archive/avant-opt-2026-12-17",à faire,P1,"CH-13, ATT-14",Orchestrateur,"Rapporté : DOSSIER-OPT-TRANSITION-PLAYFUL.md §11.1",non demandée,"Sur « lance » après réponse à Q3 et Q9"
OPT-T1,lot,"OPT-T1 : filet de non-régression visuelle (captures de référence, contraste automatique), sans effet visuel",à faire,P1,OPT-T0,Orchestrateur,"Rapporté : DOSSIER-OPT-TRANSITION-PLAYFUL.md §11.1",non demandée,"Sur « lance » après réponse à Q4"
OPT-T2,lot,"OPT-T2 : recette de l'OADS (porte G1)",bloqué,P1,ATT-13,Orchestrateur,"Rapporté : DOSSIER-OPT-TRANSITION-PLAYFUL.md §11.2",non demandée,"Bloqué tant que l'OADS n'est pas transmis"
OPT-T3,lot,"OPT-T3 : bascule documentaire (DESIGN.md v3 ou renvoi, procédures, archivage de la v2.0)",bloqué,P1,OPT-T2,Orchestrateur,"Rapporté : DOSSIER-OPT-TRANSITION-PLAYFUL.md §11.2",non demandée,"Bloqué par OPT-T2"
OPT-T4,lot,"OPT-T4 à OPT-T11 : couche de jetons, page pilote, pages, Carte et 3D, partage et rapports, identité, clôture (un lot à la fois)",bloqué,P2,"OPT-T3, OPT-T1",Orchestrateur,"Rapporté : DOSSIER-OPT-TRANSITION-PLAYFUL.md §11.3",non demandée,"Éclater en une ligne par lot au moment de lancer chacun"
```

Après fusion de la PR : `node scripts/cc.mjs lot OPT-00 "terminé techniquement" --preuve "Recoupé : PR #…"` (un statut ne passe pas « terminé techniquement » sans preuve recoupée, `cc.mjs:87`). `META-001` à resynchroniser dans la même PR.

---

## Annexe B — Synthèse de l'audit technique `app/src` (OPT-06, sous-agent Sonnet medium, relu par sondage)

Aucun build, aucune capture : **tout jugement visuel est REVIEW** tant que l'OADS manque et qu'aucune vue réelle n'est produite.

### B.1 Chiffres de la couche de style [vérifié (sa)] `grep -oE`

| Fichier | Lignes | hex6 | `rgba(` | `var(--` | Rôle |
|---|---|---|---|---|---|
| `app/src/index.css` | 640 | 94 | 113 | 213 | **point d'entrée unique des jetons** (`:root`, `@theme`) ; `class="dark"` fixé, pas de thème clair (`grep prefers-color-scheme` : rien) |
| `app/src/legacy/legacy.css` | 375 | 15 | 8 | 293 | jeu parallèle sous `.legacy` (`--acc:#8b7cff`), **non relié** aux jetons principaux (`:2-9`) |
| `legacy.js` | 3065 | 46 | 1 | 3 | moteur de la Carte : SVG et DOM, pas de WebGL ; `PAL :2`, `MAP_COL :1011`, planète Twitch `:1065` |
| `components/` hors `dev` | — | 25 | 28 | 54 | 478 classes sémantiques (`bg-background`…) contre 232 `text-white/zinc` ; 2 classes hex arbitraires |
| `lib/` | — | 29 (`report.ts` 22) | 23 | 1 | |
| `dev/` | — | 426 | 16 | 9 | **exclu du build** |

### B.2 Synthèse des classements

| Élément | Classe | Preuve | Pourquoi |
|---|---|---|---|
| Calculs, données, rollups, `bridge`, tests | KEEP | `npm test` ; `src/lib/*.test.ts` | indépendants de l'esthétique |
| Accessibilité structurelle, `useReducedMotion`, mécanisme d'embarquement des polices | KEEP | `DESIGN.md` §9 ; `index.css:14-15` | non esthétique |
| Fonctions Ma Constellation, bandeau des raids, Partager cette vue, vitrine | KEEP | `constellation.tsx`, `share-image.ts`, `verifier-vitrine.mjs` | logique de produit ; seul l'habillage change |
| Moteur de la Carte (logique, quaternions, étiquettes) | KEEP | `legacy.js:992-1556` ; `fumee.mjs` | |
| Architecture de jetons (`:root` + `@theme`), composants `ui/` et pages | ADAPT | `index.css:22-292` | un point d'entrée ; l'adaptation passe par les valeurs |
| `--radius`, `--shadow-*` (≈ 20 ombres en dur), alias hérités `--deep-space`, `--dream-*` | ADAPT | `index.css:23,200-235,253-292` | noms trompeurs (C-14) |
| Couleurs en dur de `legacy.js`, `legacy.css` ; constantes de `share-dialog.tsx:13` ; rapports | EXTEND | §10 | un canvas ne lit pas une variable CSS |
| Bloc `--rgb-*` / `--c-*` (≈ 85 jetons nommés par la valeur) | REPLACE | `index.css:112-199` | pas de rôle sémantique |
| Fond de la Carte (`galaxy.tsx` : #080918, étoiles, nappes indigo) | REPLACE | `galaxy.tsx:28-84` | lié au fond de Deep Space |
| Page d'accueil | REPLACE | `landing.tsx:6` | provisoire ; 18 `var(--` : recoloriable |
| Planète Twitch aux cinq violets (`#2a0f66…#b794ff`, `#9146ff`) | REVIEW | `legacy.js:1065` | `#9146ff` est le violet de la marque Twitch ; le reste est de l'ancienne charte [hypothèse] |
| Verre sombre ; palette des données `--data-*` ; couleurs des chaînes ; planète canvas `planet.ts` ; rapports PDF (3 copies) ; contrastes | REVIEW | `index.css:88-106` ; `legacy.js:2` ; `planet.ts:128-166` ; `report.ts` | jugement impossible sans OADS |
| Sphère de flux 3D | BLOCKED | doc seulement (`DESIGN.md:110`), aucun code | décision artistique et prototype |
| Logo, mascotte | BLOCKED | aucun fichier ; `grep -rni mascot` : rien | dépendent de l'OADS |
| `three` en dépendance ; `dev/*` Y2K ; PNG `assets/planetes` | ARCHIVE | `package.json:23` ; `app/CLAUDE.md:21` | hors build ou plus importés |
| `DESIGN.md` v2.0 et décision du 17/12 | CONFLICT | §4 C-1, C-2 | deux directions déclarées en vigueur |
| Refus d'Orbitron et de canvas 3D hors Carte | CONFLICT (possible) | `SUIVI.md:138` ; `DESIGN.md:26` | peuvent contredire l'OADS |
| Odomètre, impulsion, bordure éclairée | REVIEW | `DESIGN.md:112-124` ; `grep odom` : rien | spécifiés, non implémentés |

### B.3 Mouvement, polices, 3D [vérifié (sa)]

Quatre `@keyframes` dans `index.css` (`:545,631-633`) et trois `prefers-reduced-motion` (`:481,531,630`) ; `legacy.css` : trois `@keyframes` et un `reduce` global (`:348`) ; `legacy.js:1710,1856` ; `useReducedMotion` dans `flows-map`, `trajets`, `map.tsx:122`, `jump-nav`, `landing`. Polices : Inter et JetBrains Mono seules, dans le HTML unique. 3D : `three` seulement dans l'Art Lab (`?artlab`, dev) ; planètes dessinées en canvas.

### B.4 Mentions Deep Space, Y2K, Dreamscape dans `app/` (extrait de `git grep`)

`app/CLAUDE.md:19,22` ; `app/LISEZMOI.md:32` ; `index.css:19,221,371` ; `app-sidebar.tsx:20` ; en-têtes de `audiences/*`, `channel`, `chat`, `clip`, `game`, `rosters`, `settings` ; `landing.tsx:6`, `hero.tsx:2`, `share-dialog.tsx:2`, `planet.ts:1,143` ; bancs d'essai `dev/*`. **Surtout des commentaires** ; le style Deep Space réellement codé tient dans `index.css`, `galaxy.tsx`, `planet.ts`, `share-dialog.tsx:13` et `legacy.js`.

### B.5 Garde-fous qui casseraient lors d'une refonte [vérifié (sa)]

`fumee.mjs` (DOM de la Carte, du bandeau, des planètes ; pas les couleurs) ; `share-cards.test.ts` et `share-image.test.ts` (couleurs de fixture seulement) ; `verifier-vitrine.mjs` (textes, réseau, poids ; `--captures` produit des PNG sans les comparer). **Rien ne détecterait une dérive de couleur** : motive OPT-T1.

## Annexe C — Lots OPT-T0 et OPT-T1 (17/12/2026, après les arbitrages du propriétaire)

Arbitrages consignés dans `SUIVI.md` §4 (D17-5 à D17-8). Branche `claude/project-thread-57b6io`, partie de `main` à `ee25263` (PR #247). Légende : **réussi**, **échoué**, **non exécuté** (avec la raison), **non applicable**. Rien n'a été supprimé, poussé de force ni déployé ; Supabase n'a pas été interrogé ; ni code applicatif, ni calcul, ni collecteur, ni `schema.sql` modifiés.

### C.1 OPT-T0 — consignation et sauvegarde

**Résultats OPT préservés.** Le dossier et les quatre fichiers de suivi du worktree `busy-clarke-e823d8` ont été relus sur le PC (lecture seule) : identiques, aux fins de ligne près, à l'archive d'export `OVERLAP-OPT-RESTITUTION.zip`. Ils sont repris dans cette branche ; les modifications d'OPT ont été fusionnées à trois voies sur `main` à jour (PR #247 comprise), **sans conflit**. Le worktree d'origine n'a pas été touché.

**Dossier principal du PC** (`main` local à `9a92b27`, un commit de fusion derrière `origin/main`) :

| Élément | Constat |
|---|---|
| `.claude/settings.json` | Seule modification suivie ; elle ne porte que sur les fins de ligne (`git diff --ignore-cr-at-eol` vide) : la règle `ask` Supabase est **remise** (voir C12 ci-dessous) |
| Non suivis | `app/.claude/settings.local.json` (réglages personnels), `captures-c0/references-bubble/` (images de référence), `package-lock.json` racine |
| Remises (`stash`) | 4 : lockfiles locaux et registre local du 12/12 ; aucune n'a été appliquée ni supprimée |
| Tags `archive/*` | 13, **tous locaux** : GitHub n'a aucun tag (vérifié par l'API). Une perte du PC perdrait ces archives (risque R-T0-1) |
| Branches locales absentes de GitHub | `archive/c3-trajets-deux-sauts`, `claude/busy-clarke-e823d8`, `etat-mobile-a11y`, `reessayer-accueil` |

**Worktrees** : 48 sous `.claude/worktrees/`. Vus depuis la machine virtuelle, git les marque tous « prunable » parce que leurs chemins sont des chemins Windows : **ce n'est pas un état réel, ne pas lancer `git worktree prune`**. Travail non commité trouvé dans 3 worktrees (confirmé par `git diff` pour les deux derniers) :

| Worktree | Branche | Non commité |
|---|---|---|
| `busy-clarke-e823d8` | `claude/busy-clarke-e823d8` | Dossier OPT et 4 fichiers de suivi : **repris dans cette branche** |
| `reessayer-accueil` | `reessayer-accueil` (à `9a92b27`) | `app/src/components/landing/landing.tsx` (1 ligne), `control-center/data/journal.csv`, `registry.csv` (1 ligne chacun) |
| `etat-mobile-a11y` | `etat-mobile-a11y` (107 commits derrière `main`) | `IDEES.md` (+47 lignes) |

Les 45 autres : aucun fichier plus récent que leur index (contrôle approché par date, sur un disque Windows trop lent pour un `git status` complet ; `node scripts/audit-projet.mjs` lancé sur le PC donne la liste exacte).

**Branches non fusionnées** : 147 branches distantes ne sont pas ancêtres de `main`. La plupart ont été intégrées par d'autres branches de suivi ou remplacées (déduit des noms et de `SUIVI.md`, non vérifié une à une) ; `b3d-9`, `lot4a-hero` et `lot4b-mobile` sont gardées exprès (D7, `SUIVI.md` §0). Aucune n'a été supprimée.

**META-001** : la ligne disait « Registre au 12/12 » alors que `SUIVI.md` avait été mis à jour le 17/12 (PR #247) ; la session OPT n'avait pas pu la changer (mode automatique). Corrigée dans cette branche (17/12, base 364 Mo, arbitrages OPT), avec les lignes OPT-T0 et OPT-T1 passées « en revue » par `scripts/cc.mjs` (journal versionné).

**C12 (règle `ask` Supabase)** : la règle `"ask": ["mcp__claude_ai_Supabase"]` est de nouveau dans `.claude/settings.json` du PC (seule différence avec GitHub : les fins de ligne) ; la contradiction de fait est levée. **Reste un trou** : ce nom couvre le connecteur tel que Claude Code le nomme sur le PC (déduit, non vérifié sur le PC) ; dans les sessions cloud, les outils Supabase s'appellent `mcp__Supabase__…` (vu dans cette session) et ne sont pas couverts. La protection repose alors sur la règle écrite (`SUIVI.md` §4, accord avant toute requête). **Proposition, non appliquée** : ajouter `"mcp__Supabase"` à la liste `ask`, après accord.

**Contrôle d'absence de modification applicative** : le diff de cette branche contre `main` ne touche que de la documentation, le registre, son journal et un script de vérification hors de `app/` (`scripts/reference-t1.mjs`) ; `app/src`, le collecteur et `schema.sql` sont intacts (vérifiable par `git diff --stat origin/main`).

**Opérations qui demandent une autorisation de plus** (rien n'est fait) :

1. Fusion de la PR documentaire.
2. Tag de restauration `archive/avant-opt-2026-12-17` sur `main` après la fusion, puis envoi des tags sur GitHub (`git push origin --tags`, y compris les 13 `archive/*` locaux) ; aucune réécriture d'historique.
3. Ajout de `mcp__Supabase` à la règle `ask` (C12).
4. Sort des travaux non commités de `reessayer-accueil` et `etat-mobile-a11y` (Q9) : commit sur leur branche, ou abandon décidé par toi.

### C.2 OPT-T1 — filet de non-régression

**Référence technique** (conteneur Linux, Node 22, Chrome 158 sans écran ni GPU, `main` à `ee25263`) :

| Contrôle | Résultat |
|---|---|
| `npm test` (calculs) | réussi, 73/73 |
| `npx tsc --noEmit` | réussi |
| `npm run build` | réussi (1 360 119 octets, 467 Ko compressés) |
| `npm run build:vitrine` | réussi (1 404 235 octets, +3,2 %) |
| `npm run fumee` | réussi (Carte et Audiences) |
| `npm run verifier:vitrine` | réussi (9 pages, 12 chaînes, 0 erreur console, 0 requête externe, liste noire absente du texte rendu) |
| `verifier-version.mjs`, `node --check` des deux collecteurs | réussi |
| `test-chat-partage.mjs` (25), `test-envois-retenus.mjs` (45) | réussi |
| Tests PGlite (`test-period-reach`, `test-couverture`, `test-definitions`, `test-resumes-quotidiens`, `test-*-robustesse`) | non exécuté : PGlite n'est pas une dépendance du dépôt (installation non autorisée par la mission) |
| Erreurs et avertissements console | 0 sur les 64 vues capturées |
| Débordement horizontal à 390 px | aucun, sur les 9 pages |
| Clavier (25 tabulations par page, bureau) | lien « Aller au contenu » en premier sur les 9 pages ; 24 ou 25 éléments atteints ; focus visible sur tous (contour ou ombre détectés) |
| Contraste (WCAG, texte sur fond uni) | 868 textes jugés, 0 sous 4,5:1 ; **1 578 textes non jugés** (fond en verre, dégradé ou image : le calcul automatique ne sait pas les lire) |
| Temps jusqu'au titre (serveur de développement) | 0,6 à 1,6 s ; ordre de grandeur, pas une mesure du fichier construit |
| Mémoire JavaScript | 27 à 41 Mo par page |
| Fluidité de la Carte | 57-58 images/s avec 8 planètes ; **22 à 30 images/s avec 100 planètes** (deux passages) |
| Lecteur d'écran, vrai téléphone, données réelles | non exécuté (outil absent ; données réelles exclues par la mission) |
| Lighthouse ou axe | non exécuté (dépendance nouvelle) |

**Référence visuelle et fonctionnelle** : `node scripts/reference-t1.mjs` (racine, après `npm install` dans `app/`). Serveur Vite local en mode démo, réseau hors serveur coupé, aucune dépendance ajoutée. Sortie : 64 captures PNG et un fichier de mesures (mesures.json). Les captures (22 Mo) **restent hors du dépôt public** : dossier du projet `opt-t1/reference-t1/`.

| Groupe | Captures |
|---|---|
| 9 pages × bureau (1440×1000) et téléphone (390×844) | 18 : Carte, Audiences, Rosters, Par jeu, Par chaîne, Chat, Clip, Vue d'ensemble, Réglages |
| États (bureau et téléphone) | 26 : chargement, collecteur arrêté, activité vide et partielle, Audiences vide et calme, erreurs, absence et refus d'accès des raids de Par chaîne, faits marquants et Ma Constellation en erreur et vides, Carte dense, 30 chaînes |
| Interactions | 20, toutes réussies : menu mobile, navigation entre les 9 pages, fiche d'une planète, menu, légende, aide, zoom et mode Globe de la Carte, faits marquants, « Partager cette vue » (Carte, Rosters), sélecteur de chaîne, journée précédente des migrations, période 7 jours, comparateur, export CSV (fichier proposé), export PDF (boîte d'impression demandée), onglets des Réglages, d'Audiences et du Chat, filtre des chaînes suivies |
| Non couverts | rapport d'export de la Vue d'ensemble, rapport mensuel des agences (`scripts/rapport-mensuel.mjs` demande un dossier client réel), image PNG finale de « Partager » (seule la fenêtre est capturée) |

**Reproductibilité** (deux passages comparés pixel à pixel) : 17 captures identiques, les autres hors Carte à moins de 0,03 % (heure affichée) ; la Carte varie de 0,3 à 7 % (moteur animé, fond étoilé). Une comparaison future devra figer l'horloge et tolérer un écart sur la Carte. Limite de méthode : en capture pleine page, la barre latérale fixe ne descend pas jusqu'en bas (artefact de capture, pas un défaut).

### C.3 Anomalies relevées (aucune corrigée)

| Réf. | Constat | Preuve | Proposition |
|---|---|---|---|
| OPT-A1 | Le mode démo montre encore 4 vrais noms de chaînes (défaut `cfg.chans` de `legacy.js`, ligne 37) sur Par chaîne, Réglages, le sélecteur et la navigation : 13 captures sur 64 non exportables | fichier de mesures de la référence (`vraisNoms`) | Défaut fictif en démo, comme en vitrine (petit lot de code, avec version) |
| OPT-A2 | Carte à 100 planètes à 22-30 images/s, sous le seuil de 55 écrit dans `app/CLAUDE.md` | fichier de mesures de la référence (`performances`), deux passages | Remesurer sur le PC avec GPU avant de conclure ; mesure sans GPU peu fiable |
| OPT-A3 | Une planète de la Carte en démo porte le logo de Twitch, sans nom ; « Ouvrir sur Twitch » et le mot Twitch restent dans Par chaîne en démo | `page-map-desktop.png`, `page-channel-desktop.png` | À juger ; à reprendre avec l'identité OADS |

### C.4 Risques résiduels

- **R-T0-1** : tags `archive/*` et 4 branches seulement sur le PC.
- **R-T0-2** : travaux non commités de deux worktrees exposés à une fausse manœuvre (Q9).
- **R-T0-3** : règle `ask` Supabase sans effet dans les sessions cloud (C12).
- **R-T1-1** : contraste non mesuré sur les surfaces en verre, qui portent la majorité des textes ; à juger à l'œil ou par échantillonnage de pixels.
- **R-T1-2** : référence prise en démo seulement ; les vraies données (ATT-00) peuvent montrer d'autres états.

### C.5 Restant à faire

Réponses à Q5, Q9, Q11 ; tag et fusion ; décision sur `mcp__Supabase` ; transmission de l'OADS complet et validation de la roadmap commune avant tout lot visuel (OPT-T2 et suivants restent bloqués).

### C.6 Clôture de T0 et T1 (17/12/2026, soir)

Mission de clôture du propriétaire (OPT-CLOSE-01 à 13). Décisions consignées : `SUIVI.md` D17-9 (Q5), D17-10 (Q9), D17-11 (Q11), D17-12 (tags et règle Supabase). Les identifiants D17-9 à D17-12 étaient libres.

**Deux commits à ne pas confondre**

| Commit | Rôle |
|---|---|
| `ee25263a5cd906e47e3725d10500b1a7af06010f` | Point de référence initial d'OPT-T1 : code mesuré et capturé (fusion de la PR #247) |
| `ff604dc0bad0e1436a2d6ea4e30f3380f65ee450` | Point de restauration consolidé : fusion de la PR #248 (documentation OPT, suivi, script de référence). Différence avec `ee25263` : 10 fichiers, aucun dans `app/src`, le collecteur ou `schema.sql` (`git diff --stat ee25263 ff604dc`). Tag `archive/avant-opt-2026-12-17` |

**OPT-CLOSE-01, fusion vérifiée** : PR #248 fusionnée le 17/12 à 23:30 UTC, commit `ff604dc` ancêtre de `main`, CI `verifier` réussie, aucun déploiement GitHub enregistré, rien n'est arrivé sur `main` depuis. Le PC est toujours à `9a92b27` (4 commits de retard) ; rien n'y a été synchronisé : son dossier principal a des modifications locales (fins de ligne de `.claude/settings.json`, 3 éléments non suivis) et 48 worktrees, et `git pull` n'est pas nécessaire à la clôture.

**OPT-CLOSE-02, cohérence** : `CLAUDE.md`, `DESIGN.md`, `SUIVI.md`, `IDEES.md`, `PLAN-AUDIT-OVERLAP.md`, le registre et son journal disent la même chose sur D17-1 à D17-12, le statut de Playful Intelligence, le rôle transitoire de Deep Space, l'attente de l'OADS et l'interdiction des lots visuels. Points corrigés dans cette clôture : `IDEES.md` (phases 3 bis et 4 suspendues, T0 et T1), registre (`META-001`, `CH-09`, `CH-13`, `ATT-13`, `ATT-14`, `OPT-T1`, `OPT-T2`, `OPT-A1` à `A3`, deux lignes `CH-09-3B` et `CH-09-4`). Restent historiques, et le disent : la section « Décision du 09/12 » de `SUIVI.md`, le titre « référentiel maître » de la ligne `CH-09`.

**OPT-CLOSE-03, travaux suspendus par Q5**

| Identifiant | Intitulé, objectif initial | État réel | Fait | Reste | Branche | Preuves | Motif | Reprise | Compatibilité Playful |
|---|---|---|---|---|---|---|---|---|---|
| CH-09-3B | Phase 3 bis : sphère de flux 3D, prototype isolé (go/no-go D9-16) | jamais commencée | évaluation `IDEES.md` (14/25, prototype d'abord) | tout | aucune | `IDEES.md` | travail purement visuel | après l'OADS, prototype isolé autorisé | inconnue : dépend de l'OADS (Motion, 3D) |
| CH-09-4 | Phase 4 : Time-Machine 24 h (table horaire en base, interface) | jamais commencée | évaluation (16/25, « Planifier ») | tout | aucune | `IDEES.md` | interface Deep Space suspendue ; **données** = fonctionnalité métier, évaluée à part (N3) | partie données sur décision ; interface après l'OADS | partie données indépendante du design |
| `lot4b-mobile` | Visuels mobiles (lot 4b, 2.0.34) | 3 commits sur une branche gardée | prototype | intégration | `lot4b-mobile` (worktree) | `SUIVI.md` §0, `IDEES.md` | visuel ; prototype conservé | futur chantier des visuels mobiles | à juger avec l'OADS |
| `b3d-9` | Série des 8 titres en face cyan (ère Y2K) | branche gardée (D7), non intégrée | prototype | aucun prévu | `b3d-9` (worktree) | D7 | patrimoine visuel | non prévu | historique |
| `lot4a-hero` | Titres de pages en images C1 (2.0.27, ère Y2K) | branche gardée (D7) | prototype | aucun prévu | `lot4a-hero` | D7 | patrimoine visuel | non prévu | historique |

Pas suspendus par Q5, car ce ne sont pas des travaux artistiques : la vitrine démo V2 et V3 (mesure de trafic, D12-2 : fonctionnalité, à évaluer à part, sa publication attend une décision), le troisième passage des pics de chat (détection, calcul), les chantiers S1 à S5, IO-3. Le registre n'ayant pas d'état « suspendu », la convention est : statut inchangé, prochaine action qui commence par « SUSPENDU (D17-9) » ; la vraie distinction relève d'ENV-C, sans changer le schéma maintenant.

**OPT-CLOSE-04, travaux Git locaux** (inventaire du 17/12 de C.1, relu ce soir ; aucune opération faite)

| Élément | Classement | Pourquoi |
|---|---|---|
| Worktree `busy-clarke-e823d8` (non commité : dossier OPT et suivi) | KEEP, ARCHIVE-CANDIDATE après validation | son contenu est sur `main` depuis la PR #248 ; le worktree reste jusqu'au ménage ENV-D |
| Worktree `reessayer-accueil` (non commité : `landing.tsx` 1 ligne, registre et journal 1 ligne chacun) | REVIEW, CONFLICT | `registry.csv` et `journal.csv` ont changé sur `main` depuis ; une ligne de code de l'accueil non relue |
| Worktree `etat-mobile-a11y` (non commité : `IDEES.md` +47 lignes ; branche 107 commits derrière `main`) | REVIEW, CONFLICT | `IDEES.md` a beaucoup changé depuis |
| 45 autres worktrees (rien de plus récent que leur index) | KEEP | branches déjà sur GitHub ; contrôle approché par date |
| Branches locales absentes de GitHub : `archive/c3-trajets-deux-sauts`, `claude/busy-clarke-e823d8`, `etat-mobile-a11y`, `reessayer-accueil` | KEEP (`archive/c3…`), REVIEW (les trois autres) | la première est une archive ; les trois autres portent le travail non commité ci-dessus |
| 4 remises (`stash`) sur `main` local | UNKNOWN | lockfiles et registre locaux du 12/12 et avant ; contenu non relu |
| 147 branches distantes non ancêtres de `main` | UNKNOWN | intégrées en général par d'autres branches ou remplacées ; classement une à une dans ENV-D |
| Non suivis du dossier principal (`app/.claude/settings.local.json`, `captures-c0/references-bubble/`, `package-lock.json`) | REVIEW (ENV-D) | réglages personnels, images de référence, lockfile local |

Ce classement n'autorise aucune suppression. Ménage : lot ENV-D.

**OPT-CLOSE-05 et 06, tags** : voir C.9.

### C.7 Protection Supabase (C12, rattaché à ENV-B)

| Environnement | Nom réel des outils Supabase | Règle qui s'applique | Constat |
|---|---|---|---|
| Claude Code sur le PC, connecteur claude.ai | `mcp__claude_ai_Supabase__<outil>` (forme documentée par Claude Code pour les connecteurs claude.ai) | `ask: mcp__claude_ai_Supabase` dans `.claude/settings.json` et dans `.claude/settings.local.json` du PC | règle présente ; le `settings.local.json` du PC autorise aussi `mcp__claude_ai_Supabase__execute_sql`, mais une règle `ask` passe avant une règle `allow` : la demande d'accord reste due |
| Sessions cloud (fils de projet) | `mcp__Supabase__<outil>` (vu dans la liste d'outils de cette session) | **ajouté ce soir** : `ask: mcp__Supabase` | voir la limite ci-dessous |
| Application de bureau (Cowork) | nom non relevé (le dossier OPT cite un serveur nommé par un identifiant, `mcp__5ce1566f-…`) | aucune règle par ce nom | non vérifiable d'ici |
| Réglages utilisateur (dossier `.claude` du profil utilisateur du PC) | — | — | non lisibles : dossier protégé |

Modification faite (minimale) : une ligne `"mcp__Supabase"` ajoutée à la liste `ask` de `.claude/settings.json`. Aucune règle `allow` ajoutée, aucune autre permission changée, JSON valide. Syntaxe : la documentation de Claude Code (page « Configure permissions », lue le 17/12) dit que `mcp__<serveur>` couvre tous les outils du serveur, et que l'ordre est deny, puis ask, puis allow.

| Niveau | État |
|---|---|
| Protection configurée | oui (deux noms) |
| Syntaxiquement valide | oui (JSON relu, forme documentée) |
| Correspondance des outils vérifiée | oui pour le nom des sessions cloud (liste d'outils de cette session) ; déduit de la documentation pour le PC |
| Demande d'accord effectivement observée | **non** : il faudrait appeler un outil Supabase, ce qui demande une autorisation à part |
| Prise en compte dans les sessions cloud | **non vérifiable, probablement absente** : ces sessions démarrent hors du dossier du dépôt, et les réglages de projet se lisent depuis le dossier de travail principal ; dans cette session, les crochets du dépôt (rappel de démarrage) ne se sont pas lancés, signe que `.claude/settings.json` n'était pas chargé. La protection de ces sessions repose donc encore sur la règle écrite (`SUIVI.md` §4, mémoire du projet : accord avant toute requête) |

C12 n'est donc **pas déclaré résolu** : la règle est en place et valide, son effet n'est pas démontré. Test proposé, à autoriser : dans une session cloud ouverte dans le dépôt, demander un outil Supabase sans effet (par exemple la liste des projets) et constater la demande d'accord, sans exécuter de requête sur les données.

### C.8 Anomalies OPT-T1 : plans (aucune correction)

- **OPT-A1 (P1)** : lot isolé à autoriser. Étapes : relever toutes les sources de vrais noms (défaut `cfg.chans` de `legacy.js`, tables comme `LANG_FIX`, textes de démo) ; remplacer par le jeu fictif de la vitrine en mode démo ; contrôler pages, sélecteurs, exports, attributs `alt`, `title`, `aria-label`, captures et requêtes externes. La liste de noms cherchés n'est pas une preuve d'anonymisation complète. Les 13 captures concernées ne se publient pas.
- **OPT-A2 (P1, mesure)** : protocole sur le PC du propriétaire, Chrome normal avec GPU, `npm run dev` puis `?demo=map&planetes=N` pour N = 8, 25, 50, 75, 100. Pour chaque N, trois relevés de 10 s : images par seconde moyennes, écart type et 95ᵉ centile du temps entre images, temps de réponse au clic sur une planète, mémoire JavaScript, temps de chargement, CPU et GPU (gestionnaire des tâches de Chrome), pendant un déplacement, une sélection et une actualisation des données. Noter la machine, le navigateur, la résolution et le commit. Repère : 138 à 144 images/s à 100 planètes mesurées le 09/12 sur le PC (`IDEES.md`, phase 1), ce qui laisse penser que les 22 à 30 images/s du conteneur viennent de l'absence de GPU (hypothèse). Moteur de rendu inchangé ; aucune conclusion sur Three.js.
- **OPT-A3 (P3)** : à examiner avec les travaux Foundations, ODVS et identité de l'OADS : quelle planète, d'où vient l'avatar par défaut, comportement sans nom, identité Overlap ou Twitch, mentions de Twitch à garder. Rien à supprimer d'office.

**Référence OPT-T1 préservée** : captures et mesures d'origine inchangées dans le dossier du projet `opt-t1/reference-t1/` (et `reference-t1-captures.zip`), prises sur `ee25263`. Une nouvelle campagne va dans un dossier à part (`node scripts/reference-t1.mjs <autre dossier>`), avec date, commit, environnement, navigateur, jeu de données, tailles d'écran, paramètres, résultats et limites. Les résultats ne valent pas validation générale de l'accessibilité : contraste partiel (verre et dégradés non mesurés), ni téléphone réel, ni lecteur d'écran, ni données réelles, ni PGlite, ni GPU.

### C.9 Tags de sauvegarde

Contrôle de confidentialité fait avant envoi (dépôt public) : les 13 commits des tags `archive/*` sont **déjà publics** sur des branches GitHub du même nom (vérifié par `git branch -r --contains`) ; leurs arbres ne suivent ni `config.json`, ni `.env`, ni journal, ni `en-attente.json`, ni `lots-refuses/`, ni `clients/` (seuls `.impeccable/config.json` et `app/.impeccable/config.json`, réglages d'un outil de design sans secret) ; la recherche de motifs de secrets (clés Supabase, JWT, jetons GitHub, clés d'API, clés privées, URL de projet) ne trouve que des exemples factices (`sb_secret_xxx`, « COLLE-ICI-LA-CLE-SECRETE ») et des mentions du rôle `service_role` dans le SQL. Aucun tag distant n'existait.

Le conteneur cloud ne peut pas envoyer de tags (refus du proxy, HTTP 403, en `git push` comme par l'API). L'envoi est fait depuis le PC, tag par tag, sans `--tags` ni `--force` ; résultat ci-dessous.

| Tag | SHA local (PC) | SHA distant | Contrôle de confidentialité | Résultat |
|---|---|---|---|---|
| `archive/avant-opt-2026-12-17` | à créer sur `ff604dc0bad0e1436a2d6ea4e30f3380f65ee450` (absent en local) | absent | sans objet (commit de `main`) | **bloqué** : le contrôle de sécurité de Claude Code sur le PC demande l'accord du propriétaire |
| `archive/b3d-3a` | `672c3d6ea991025dbba0e7405a1dbba7be6b4806` (vérifié sur le PC) | absent | réussi (commit déjà public) | **bloqué** : même attente |
| `archive/b3d-4` | `ac157759096e17d433134491b28a57bb2d8c7851` (vérifié sur le PC) | absent | réussi (commit déjà public) | **bloqué** : même attente |
| `archive/b3d-5` | `e508c0befd9bd6315add0d7abec457a6cfa2958a` (vérifié sur le PC) | absent | réussi (commit déjà public) | **bloqué** : même attente |
| `archive/b3d-6` | `dc941ef188f113e4300ee523099a4b66a9c38b29` (vérifié sur le PC) | absent | réussi (commit déjà public) | **bloqué** : même attente |
| `archive/b3d-7` | `054ecbe1937c52eea400ce71083bcbfdf5b93376` (vérifié sur le PC) | absent | réussi (commit déjà public) | **bloqué** : même attente |
| `archive/c0-captures` | `c0ed4ed941ff403abc30b56d7116df1e2e28a216` (vérifié sur le PC) | absent | réussi (commit déjà public) | **bloqué** : même attente |
| `archive/claude/sharp-bell-c567d0` | `d8744718c8ac0e3e9c519f4a0958b8e94782154f` (vérifié sur le PC) | absent | réussi (commit déjà public) | **bloqué** : même attente |
| `archive/idee-varsity` | `b51b860697dff343fca644d44796c1ada7a91652` (vérifié sur le PC) | absent | réussi (commit déjà public) | **bloqué** : même attente |
| `archive/lot3-audiences` | `7a119999eaa22259ba9d58bff713df324c7a5aa4` (vérifié sur le PC) | absent | réussi (commit déjà public) | **bloqué** : même attente |
| `archive/lot5-carte` | `7b837422d929412d391f1e429a674a09998696b4` (vérifié sur le PC) | absent | réussi (commit déjà public) | **bloqué** : même attente |
| `archive/suivi-pause-25-11` | `2b2c17fe4e2e41faadfe0870171c484f5246d1ef` (vérifié sur le PC) | absent | réussi (commit déjà public) | **bloqué** : même attente |
| `archive/travail-2023` | `c3843630941b7c57202b55f0878840063fe7a938` (vérifié sur le PC) | absent | réussi (commit déjà public) | **bloqué** : même attente |
| `archive/worktree-agent-a7ee99e28440f6db2` | `02dd1b3f2eaee293b2cc69852dfeb7e06578aa31` (vérifié sur le PC) | absent | réussi (commit déjà public) | **bloqué** : même attente |

État au 17/12 vers 23:45 UTC : `git fetch` fait sur le PC, `ff604dc` ancêtre de `origin/main`, 13 SHA locaux identiques à la liste, aucun tag sur GitHub. Création et envoi en attente de l'accord du propriétaire dans Claude Code sur le PC ; le tableau sera complété avec les SHA distants après envoi.

Ces tags ne sont pas une sauvegarde complète : les travaux non commités, les archives hors dépôt (`overlap-archives/`), les captures et les données Supabase n'y sont pas.

### C.10 Recette de l'OADS (OPT-T2, préparée, non exécutée)

À la réception, dans cet ordre, sans rien migrer : (1) intégrité de l'archive (liste des fichiers, empreintes, taille) ; (2) version reçue et point d'entrée ; (3) hiérarchie des autorités de l'OADS face à celle de `CLAUDE.md` (une seule source par information) ; (4) cohérence avec les décisions de `SUIVI.md` §4 (D9-13 à D9-20 non visuelles, D12-x, D17-x) ; (5) distinction règles validées et propositions ; (6) références visuelles et licences (dépôt public) ; (7) contraintes analytiques face à `CALCULS.md` et `ETUDE-STATISTIQUE.md` (aucun calcul changé) ; (8) contraintes techniques (fichier HTML unique, moteur de la Carte, `file://`, poids, 55 images/s, contraste 4,5:1, mouvements réduits) ; (9) dépendances ; (10) critères de validation exécutables (référence OPT-T1) ; (11) sort des chantiers suspendus (C.6) ; (12) contradictions avec le dépôt ; (13) compatibilité avec l'orchestrateur, les skills (`ui-ux-pro-max` sous `DESIGN.md`) et le Control Center ; (14) les 17 sujets attendus du §14. **Porte G1** : réception complète, intégrité, réconciliation, contradictions listées, arbitrages présentés, validation explicite du propriétaire, roadmap commune validée. L'OADS sera rangé dans `design/oads/` à ce moment-là, pas avant.

### C.11 Critères de clôture

| ID | Critère | État | Preuve |
|---|---|---|---|
| AC-01 | Fusion de la PR #248 vérifiée | PASS | `ff604dc` ancêtre de `main`, CI verte (C.6) |
| AC-02 | Cohérence documentaire vérifiée | PASS | C.6, corrections listées |
| AC-03 | Arbitrage Q5 consigné | PASS | D17-9, C.6 |
| AC-04 | Arbitrage Q9 consigné | PASS | D17-10 |
| AC-05 | Arbitrage Q11 consigné | PASS | D17-11 |
| AC-06 | Travaux non commités préservés | PASS | aucune opération sur le PC hors `git fetch` ; C.6 |
| AC-07 | Tag de restauration vérifié | BLOCKED | commit vérifié, tag absent partout ; création en attente de l'accord sur le PC (C.9) |
| AC-08 | Tags historiques contrôlés et sauvegardés | PARTIAL | contrôle de confidentialité réussi pour les 13 ; envoi bloqué (C.9) |
| AC-09 | Protection Supabase harmonisée | PASS | ligne `mcp__Supabase` ajoutée à `ask` (C.7) |
| AC-10 | Niveau réel de validation documenté | PASS | C.7 : configurée et valide, demande d'accord non observée, prise en compte cloud non démontrée |
| AC-11 | Référence OPT-T1 préservée | PASS | dossier du projet `opt-t1/`, inchangé ; commit `ee25263` |
| AC-12 | Anomalies OPT-A1 à A3 suivies | PASS | registre et C.8 |
| AC-13 | Control Center actualisé | PASS | registre et journal (`cc.mjs`) dans la PR de clôture |
| AC-14 | Dépendances ENV identifiées | PASS | `SUIVI.md` (point OPT) et C.6, C.7 |
| AC-15 | Recette OADS préparée | PASS | C.10 |
| AC-16 | Aucune modification applicative | PASS | `git diff --stat origin/main` de la PR : documentation, registre, `.claude/settings.json` |
| AC-17 | Aucune perte de travail | PASS | aucune suppression, aucun reset, aucun nettoyage |
| AC-18 | Aucun accès Supabase | PASS | aucun outil Supabase appelé |
| AC-19 | Aucun déploiement | PASS | aucun |
| AC-20 | Restitution complète disponible | PARTIAL | cette annexe et `OVERLAP-OPT-CLOTURE-RESTITUTION.zip` ; tableau des tags à compléter après envoi |

**OPT-T0** reste « en revue » jusqu'à l'envoi des tags (seule exception restante). **OPT-T1** est clos comme campagne de référence (« terminé techniquement », validé sous conditions), sans fermer les anomalies ni les tests complémentaires. **OPT-T2** reste bloqué jusqu'à l'OADS complet ; OPT-T3 et suivants en dépendent.
