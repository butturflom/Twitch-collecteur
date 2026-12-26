# Overlap — collecteur Docker
# Nécessite Node.js 22 ou plus récent. Construire depuis ce dossier (docker compose le fait).
# config.json n'est PAS copié dans l'image (il contient les clés Supabase et Twitch) : il est monté au
# démarrage, voir docker-compose.yml ou « docker run -v …/config.json:/app/config.json:ro ».

FROM node:22-alpine

WORKDIR /app

# Volume pour les données persistantes
VOLUME ["/app/data"]

# Données en attente, verrou, journal : dans le volume, gardés quand le conteneur est reconstruit (collecteur 1.6.20)
ENV DOSSIER_DONNEES=/app/data

# Copier les fichiers nécessaires
COPY collecteur.mjs ./
COPY task-queue.js ./
COPY retry-handler.mjs ./
COPY metrics.mjs ./

# Démarrer le collecteur
CMD ["node", "collecteur.mjs"]