# Docker — Overlap

Deux conteneurs : l'application (le tableau de bord, servi sur le port 9500) et le collecteur. Le collecteur du PC et celui de Docker ne doivent **jamais tourner en même temps** : les mêmes chaînes seraient écoutées deux fois.

## Structure

```
twitch-collecteur/
├── docker-compose.yml      # Lance les deux services
├── app/
│   ├── Dockerfile          # Application (Apache → twitch-overlap.html)
│   └── dist/               # Build Vite (généré par npm run build)
└── collecteur/
    ├── Dockerfile          # Collecteur, Node.js 22
    ├── collecteur.mjs      # Copie du collecteur de la racine (voir l'avertissement plus bas)
    ├── metrics.mjs, retry-handler.mjs, task-queue.js
```

## Démarrage

```bash
docker compose up -d
```

Le tableau de bord est ensuite sur http://localhost:9500.

## Services

### Application (port 9500 → 80)

- **Image** : `twitch-overlap:app`
- **Contenu** : `twitch-overlap.html`, généré par `npm run build` dans `app/`
- **Données** : aucun volume. Tout est dans Supabase.

### Collecteur

- **Image** : `twitch-overlap:collecteur`
- **Redémarrage** : automatique (`restart: unless-stopped`)
- **Volumes** :
  - `./config.json` → `/app/config.json` (lecture seule : clés et liste des chaînes)
  - `./collecteur-data` → `/app/data`
  - `./collecteur-pid` → `/app/.pid`

**Attention** : le collecteur écrit ses fichiers dans `/app`, pas dans ces deux dossiers. `en-attente.json`, `lots-refuses/`, `collecteur.pid` et `collecteur.log` vivent donc dans le conteneur : un redémarrage les garde, mais `docker compose down` ou une reconstruction les efface. Avant, si des données attendent, copie-les : `docker cp twitch-overlap-collecteur:/app/lots-refuses ./` (de même pour `en-attente.json`).

## Configuration

Place `config.json` à la racine du projet, au même niveau que `docker-compose.yml`. Les clés sont les mêmes que sur le PC (voir `LISEZMOI.md` §7) :

```json
{
  "supabaseUrl": "https://xxx.supabase.co",
  "supabaseSecretKey": "sb_secret_xxx",
  "twitchClientId": "xxx",
  "twitchClientSecret": "xxx",
  "chainesParDefaut": ["etoiles", "xari"],
  "joursDetailMinute": 7,
  "joursPresence": 1,
  "joursEvenements": 3,
  "joursReleves": 3
}
```

`config.json` n'est jamais copié dans l'image : il contient les clés. Il est monté à chaque démarrage.

Il est monté en lecture seule : le conteneur ne peut pas y écrire. Mets-y toi-même `sel` et `codeTableau`, en recopiant ceux du collecteur du PC si cette base a déjà servi (un autre sel changerait toutes les empreintes). Sans eux, le collecteur s'arrête avec un message et Docker le relance en boucle. Depuis la 1.6.17, un `codeTableau` de moins de 16 caractères est gardé tel quel (jamais régénéré ni réécrit, donc rien ne plante en lecture seule) : le collecteur écrit un avertissement dans le journal au démarrage. Pour le remplacer, retire la ligne `codeTableau` d'un `config.json` modifiable (celui du PC, par exemple), relance le collecteur qui en crée un de 16 caractères, recopie-le dans le `config.json` monté, puis colle-le dans le tableau.

## Avertissement : copie du collecteur à tenir alignée

`collecteur/collecteur.mjs` est une copie de la racine, alignée le 11/12/2026 sur la 1.6.19 (présences, mots et clips envoyés au plus toutes les 5 min, périodes d'écoute toutes les minutes, bloc identique vérifié par `node scripts/test-envois-retenus.mjs` ; avant : copies du chat partagé ignorées, vérifiées par `node scripts/test-chat-partage.mjs`, horaires des présences arrondis à la minute, filtres de forme des mots, code du tableau jamais régénéré ; morceaux refusés mis de côté, plafond des données en attente, verrou revérifié, sel protégé ; `retry-handler.mjs` ne réessaie plus les refus 409, 413 et 21000). La racine fait foi. À chaque nouvelle version, avant de lancer le conteneur, reporte dans la copie les changements de la racine, puis vérifie les points propres à la copie Docker (file de relance, `/metrics`, compteur global). Le détail est dans `SUIVI.md` §5.

## Développement

Construire les images à la main :

```bash
# Application
cd app && docker build -t twitch-overlap:app -f Dockerfile .

# Collecteur
cd collecteur && docker build -t twitch-overlap:collecteur -f Dockerfile .
```

Lancer le collecteur sans compose, depuis la racine :

```bash
docker run -d --name twitch-overlap-collecteur -v "$PWD/config.json:/app/config.json:ro" twitch-overlap:collecteur
```

## Arrêt

```bash
docker compose down
```

Les dossiers `collecteur-data` et `collecteur-pid` restent, mais les fichiers du collecteur restés dans `/app` sont effacés (voir plus haut). Pour tout supprimer, y compris ces dossiers : `docker compose down -v` (ne touche pas à Supabase).
