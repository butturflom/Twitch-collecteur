// Serveur local de l'Overlap Control Center : Node sans dépendance.
// Écoute seulement 127.0.0.1 (jamais le réseau) et ne sert que le contenu de control-center/.
// Au démarrage, il régénère data/journal-auto.csv (scripts/cc.mjs sync) ; un échec n'empêche pas de servir.
// Usage : node control-center/serveur.mjs [--sans-navigateur]    (Ctrl+C pour arrêter)
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn, spawnSync } from 'child_process';

const RACINE = path.dirname(fileURLToPath(import.meta.url));
const HOTE = '127.0.0.1';
const PORT_DEPART = 8787;
const ESSAIS = 20;
const OUVRIR = !process.argv.includes('--sans-navigateur');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.csv': 'text/csv; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.ico': 'image/x-icon', '.webp': 'image/webp',
};

function reponse(res, code, corps, type = 'text/plain; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(corps);
}

// Renvoie le chemin absolu demandé, ou un code d'erreur (403 refus, 404 absent). Rien hors de RACINE n'est lisible.
function resoudre(urlBrute) {
  let chemin;
  try { chemin = decodeURIComponent(new URL(urlBrute, 'http://x').pathname); } catch { return 400; }
  if (chemin.includes('\0') || chemin.includes(String.fromCharCode(92))) return 403; // antislash
  if (chemin.split('/').some((p) => p === '..')) return 403;
  if (/^\/[a-zA-Z]:/.test(chemin) || chemin.startsWith('//')) return 403; // chemin absolu Windows ou UNC
  if (chemin.endsWith('/')) chemin += 'index.html';
  const complet = path.resolve(RACINE, '.' + chemin);
  if (complet !== RACINE && !complet.startsWith(RACINE + path.sep)) return 403;
  return complet;
}

const serveur = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return reponse(res, 405, 'Méthode non permise');
  // Les liens relatifs ne mènent jamais hors du dossier ; l'en-tête Host doit rester local (contre le rebinding DNS).
  const hote = String(req.headers.host || '').replace(/:\d+$/, '');
  if (hote !== '127.0.0.1' && hote !== 'localhost') return reponse(res, 403, 'Hôte refusé');
  const cible = resoudre(req.url || '/');
  if (cible === 400) return reponse(res, 400, 'Requête invalide');
  if (cible === 403) return reponse(res, 403, 'Accès refusé');
  fs.stat(cible, (err, st) => {
    if (err || !st.isFile()) return reponse(res, 404, 'Introuvable');
    const type = MIME[path.extname(cible).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(cible).on('error', () => res.destroy()).pipe(res);
  });
});

function ecouter(port, essai) {
  serveur.once('error', (e) => {
    if (e.code === 'EADDRINUSE' && essai < ESSAIS) return ecouter(port + 1, essai + 1);
    console.error(`Impossible d'écouter sur ${HOTE} (${e.code || e.message}).`);
    process.exit(1);
  });
  serveur.listen(port, HOTE, () => {
    const adresse = `http://${HOTE}:${port}/`;
    console.log('Overlap Control Center');
    console.log(`  Adresse : ${adresse} (cette machine seulement)`);
    console.log('  Sert uniquement le dossier control-center/. Arrêt : Ctrl+C.');
    if (OUVRIR) ouvrirNavigateur(adresse);
  });
}

function ouvrirNavigateur(adresse) {
  try {
    const p = process.platform === 'win32' ? spawn('cmd', ['/c', 'start', '""', adresse], { stdio: 'ignore', detached: true })
      : spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [adresse], { stdio: 'ignore', detached: true });
    p.on('error', () => console.log(`  Ouvre ${adresse} dans ton navigateur.`));
    p.unref();
  } catch { console.log(`  Ouvre ${adresse} dans ton navigateur.`); }
}

function synchroniserJournal() {
  const r = spawnSync(process.execPath, [path.join(RACINE, '..', 'scripts', 'cc.mjs'), 'sync'], { encoding: 'utf8', timeout: 15000 });
  if (r.status === 0) return console.log(r.stdout.trim());
  const raison = String(r.stderr || (r.error && r.error.message) || 'interrompu').trim().split('\n')[0];
  console.log(`ATTENTION : journal automatique non synchronisé (${raison}).`);
}

process.on('SIGINT', () => { console.log('\nArrêt.'); serveur.close(() => process.exit(0)); setTimeout(() => process.exit(0), 500).unref(); });
synchroniserJournal();
ecouter(PORT_DEPART, 0);
