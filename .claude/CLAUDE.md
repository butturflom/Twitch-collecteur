# Overlap — repères pour les agents

- Les commandes, l'architecture, les invariants et les pièges sont dans le `CLAUDE.md` à la racine. À lire avant toute modification.
- Agents du projet : `.claude/agents/`. Agent de session : `orchestrateur`, lancé par `lancer-orchestrateur.bat` ; il porte le routage, les idées (`IDEES.md`) et les plans, et son fichier fait foi. Skills du projet : `verifier`, `audit`, `ui-ux-pro-max`, `three-js`, `overlap-domain-expert`, `overlap-data-engineer`, `overlap-supabase-auditor`. Le reste est dans `archives/outils-claude/`. Rappels automatiques : `.claude/hooks/` (au démarrage et à chaque prompt).
- Objectif : observatoire analytique Twitch (collecte automatisée, analyse comportementale), base prête pour un hébergement futur.
- Conservation : réglages et défauts (`config.json`, fonction SQL `cleanup()`) dans `SUIVI.md` §8, guide dans `LISEZMOI.md` §5. Les rollups quotidiens (`daily_*`) ne sont pas purgés.
- Stockage : palier gratuit Supabase 500 Mo ; le collecteur alerte à 400 Mo.
- Langue : documentation et interface en français.
