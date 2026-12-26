#!/bin/bash
# Overlap — mise à jour des conteneurs, à lancer depuis le dossier du dépôt sur la machine qui les héberge.
# Prérequis : Docker avec « docker compose », Node 22 (construction du tableau de bord), config.json rempli (DOCKER.md).
# Ne touche ni à config.json, ni à collecteur-data/, ni à la base.
set -euo pipefail
cd "$(dirname "$0")"

[ -f config.json ] || { echo "config.json manque : voir DOCKER.md, « Configuration »." >&2; exit 1; }
git pull --ff-only
(cd app && npm ci && npm run build)
docker compose build --pull
docker compose up -d
docker compose ps
echo "Tableau de bord : http://localhost:9500 · journal du collecteur : docker compose logs --tail 50 collecteur"
