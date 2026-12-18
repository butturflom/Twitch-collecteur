# REC-02.06 — Contradictions OPT

Source : dossier OPT §4, archive de restitution du 17/12, commit annoncé 9a92b27. Les constats historiques ci-dessous sont résumés, non des tests réexécutés. Aucun ticket clos sans preuve actuelle.

| ID OPT | Constat rapporté | État / traitement REC-02 |
|---|---|---|
| C-1 | Décision du 17/12 absente de tous les documents : `CLAUDE.md:55` et `SUIVI.md:6` déclarent Deep Space « direction du projet ». `grep OPT\ / Playful\ / OADS` sur les fichiers Markdown, CSV, shell et JSON (hors archives d'outils et `ui-ux-pro-max`) : 0 résultat | Partiel : D17-1–4 présents dans SUIVI exporté ; CLAUDE reste ancien |
| C-2 | `DESIGN.md` « officielle », « fait foi à compter du 09/12 » (`:3,201`) et `PRODUCT.md:53` vs décision du 17/12 : deux directions déclarées en vigueur | Ouvert : DESIGN v2 officiel dans copie |
| C-3 | `CLAUDE.md:55` fixe la feuille de route « 4 phases » Deep Space ; `IDEES.md:257` : phases 3 bis (sphère 3D) et 4 (Time-Machine) non faites, bâties sur Deep Space | Ouvert : suspendre visuel, conserver le reste |
| C-4 | `SUIVI.md:3` « État au 10/12 » vs §0 « état au 12/12 » (`:19`) ; `META-001` du registre « au 12/12 » : l'audit signale déjà un retard probable | Partiel : date SUIVI corrigée ; META-001 à vérifier |
| C-5 | `PLAN-AUDIT-OVERLAP.md:3` « Dernière mise à jour : 2 décembre » ; son tableau (`:21-34`) s'arrête à C3.2 alors que `CLAUDE.md:51` annonce « C0 à C3.3 » ; `:54,111,124` traitent Y2K comme cible sans bandeau | Partiel : vérifier plan exporté et bandeaux |
| C-6 | `CLAUDE.md:31,48` : `npm test` = « calculs » ; le glob exécute 4 fichiers (partage inclus) | À vérifier dans dépôt |
| C-7 | La liste « Documentation » de `CLAUDE.md` omet `ART_DIRECTION.md`, `UI_DESIGN_SYSTEM.md`, `PLAN-REFONTE-V2.md`, `PACK-REPRISE-CLAUDE.md`, `README.md`, `docs/`, `captures-c0/` ; `oublier.mjs` n'est cité nulle part | À compléter sans inventer de fichiers |
| C-8 | Règles visuelles liées à Deep Space inscrites au niveau « décisions » : refus d'Orbitron et du canvas 3D hors Carte (`SUIVI.md:138`, `DESIGN.md:26`), « barre latérale toujours sombre » (`:136`), « tout en sombre » (`:134`), cibles tactiles (`:137`). Une direction « Playful » peut les contredire | Arbitrage par règle ; garde-fous maintenus |
| C-9 | `orchestrateur.md:100` « `DESIGN.md` prime » et `rappel-prompt.sh:5` (copie du routage) : deux endroits à changer ensemble ; l'OADS étant hors dépôt, `DESIGN.md` ne le contient pas | À aligner lors de la bascule |
| C-10 | « `ui-ux-pro-max` seul skill de critique » (`CLAUDE.md:98`, `SUIVI.md:158`) alors que `verifier` lit les captures et `SUIVI.md` §7 confie la critique de page à Opus high | Clarifier critique vs vérification |
| C-11 | `ui-ux-pro-max` embarque 51 styles actifs, 194 palettes, 74 polices, un mode `--design-system`, et `--persist` écrit un fichier maître sous `design-system/` « Global Source of Truth » ; le catalogue contient « Y2K Aesthetic » (`data/styles.csv:41`) et le mot « playful » avec sa propre définition (`SKILL.md:72,173`) | Interdire autorité concurrente ; usage consultatif |
| C-12 | Dossier principal : `.claude/settings.json` modifié, **règle `ask` sur le connecteur Supabase supprimée** ; `SUIVI.md` §4 (« Supabase en direct = accord, N2 ») s'appuie sur la discipline de l'orchestrateur, mais cette règle technique en était le garde-fou. Le nom `mcp__claude_ai_Supabase` ne correspond peut-être pas au connecteur actuel (`mcp__5ce1566f-…`) | Bloquant sécurité : protection effective à confirmer sans accès direct |
| C-13 | `DESIGN.md:112-124` spécifie odomètre, impulsion 600 ms, bordure qui s'éclaire ; `grep odom` dans `app/src` : rien | Non acquis ; test source requis |
| C-14 | Noms trompeurs de jetons : `--deep-space` (= verre), `--dream-cyan`, `--violet-ink`, `--lavender-gray`, 22 occurrences de `--dream-*` ; bloc `--rgb-*` / `--c-*` (≈ 85 jetons nommés par la valeur) issu de l'ancienne charte | OTR : inventaire puis migration |
| C-15 | Résidus Y2K en commentaires ou code : `planet.ts:1,143` (« reflet spéculaire Y2K »), ~25 en-têtes « Phase 1 Deep Space » dans les TSX | Nettoyage après migration |
| C-16 | `skills-lock.json` liste 9 skills archivés, pas les 7 actifs | Inventaire actif à vérifier REC-08 |
| C-17 | `control-center/app.js:23-37` : chronologie et références écrites en dur (Deep Space) ; `app.js:67-76` : jeux de lots par groupe « W-xx » en dur, un lot absent n'apparaît pas dans « Avancement » | REC-09 : vue dérivée après SUIVI |
| C-18 | `captures-c0/INDEX.md` cite des PNG absents ; `titres-college/LISEZMOI.md` un dossier absent | Vérifier chemins originaux ; absence export ≠ absence dépôt |
