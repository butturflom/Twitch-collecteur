// Sauvegarde des résumés de la base : ce qui ne peut pas être recalculé une fois le détail purgé (aucune empreinte de viewer ; des mots
// seulement additionnés par mois, monthly_words, et des titres de clips, daily_clips).
//   node sauvegarder.mjs                              sauvegarde maintenant
//   node sauvegarder.mjs --si-ancienne                seulement si la dernière a 7 jours ou plus (appelé par le collecteur)
//   node sauvegarder.mjs --restaurer <fichier> [--oui]  remet les lignes qui MANQUENT (sans --oui : dit seulement ce que contient le fichier)
// Lit config.json (supabaseUrl, supabaseSecretKey). Écrit overlap-AAAA-MM-JJ.json.gz dans « dossierSauvegarde » (config.json), sinon dans
// sauvegardes/ à côté de ce fichier, et garde les 8 dernières. Lecture seule en base, sauf --restaurer --oui, qui n'écrase aucune ligne.
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const GARDEES = 8, AGE_MS = 7 * 86400000 - 3600000, NOM = /^overlap-\d{4}-\d{2}-\d{2}\.json\.gz$/;
// Table → sa clé, qui sert à l'ordre de lecture et à reconnaître une ligne déjà là. rosters avant roster_streamers (clé étrangère).
const TABLES = {
  channels: 'c', daily_streamer_rollup: 'd,c', daily_overlap_matrix: 'd,a,b', daily_switches_rollup: 'd,a,b', daily_hll: 'd,c',
  daily_network_rollup: 'd', daily_followers: 'd,c', daily_coverage: 'd,c', lives: 'c,s', raid_events: 'id', raid_bilan: 'ts,from_channel,to_channel',
  rosters: 'id', roster_streamers: 'roster_id,c',
  // résumés par période (26/12/2026)
  daily_hours: 'd,c', daily_games: 'd,c,g', daily_game_pairs: 'd,a,b', game_changes: 'c,t', daily_moments: 'c,t', daily_spread: 'd',
  daily_returns: 'd,c', daily_clips: 'd,c', monthly_words: 'm,c',
};

const args = process.argv.slice(2);
const cfg = JSON.parse(fs.readFileSync(process.env.OVERLAP_CONFIG || path.join(DIR, 'config.json'), 'utf8').replace(/^\uFEFF/, ''));
const base = String(cfg.supabaseUrl || '').replace(/\/+$/, ''), cle = String(cfg.supabaseSecretKey || '');
if (!base || !cle) { console.error('config.json : supabaseUrl et supabaseSecretKey sont nécessaires.'); process.exit(1); }
const dossier = path.resolve(DIR, cfg.dossierSauvegarde || 'sauvegardes');
const headers = { apikey: cle, 'Content-Type': 'application/json', ...(cle.startsWith('sb_') ? {} : { Authorization: 'Bearer ' + cle }) };

async function appel(chemin, opts = {}) {
  const r = await fetch(base + '/rest/v1/' + chemin, { ...opts, headers: { ...headers, ...opts.headers }, signal: AbortSignal.timeout(60000) });
  const t = await r.text();
  if (!r.ok) throw new Error(`${chemin.split('?')[0]} : ${r.status} ${t.slice(0, 160)}`);
  return t ? JSON.parse(t) : null;
}
async function lire(table) { // 1 000 lignes au plus par réponse : on avance jusqu'à une réponse vide
  const lignes = [], ordre = TABLES[table].split(',').map(k => k + '.asc').join(',');
  for (;;) {
    const lot = await appel(`${table}?select=*&order=${ordre}&limit=1000&offset=${lignes.length}`);
    if (!lot.length) return lignes;
    lignes.push(...lot);
  }
}
const liste = () => { try { return fs.readdirSync(dossier).filter(f => NOM.test(f)).sort(); } catch { return []; } };

async function sauvegarder() {
  const derniere = liste().at(-1);
  if (args.includes('--si-ancienne') && derniere && Date.now() - fs.statSync(path.join(dossier, derniere)).mtimeMs < AGE_MS) return;
  const tables = {};
  for (const t of Object.keys(TABLES)) tables[t] = await lire(t); // une table illisible arrête tout : pas de sauvegarde incomplète
  // une base qui répond « vide » ne doit pas pousser les bonnes sauvegardes dehors
  if (!tables.daily_streamer_rollup.length) throw new Error('aucun résumé quotidien dans la base, rien à sauvegarder');
  const gz = gzipSync(JSON.stringify({ format: 1, cree: new Date().toISOString(), tables }));
  fs.mkdirSync(dossier, { recursive: true });
  const nom = `overlap-${new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' })}.json.gz`, cible = path.join(dossier, nom);
  fs.writeFileSync(cible + '.tmp', gz);
  JSON.parse(gunzipSync(fs.readFileSync(cible + '.tmp'))); // relue avant de remplacer quoi que ce soit
  fs.renameSync(cible + '.tmp', cible);
  for (const f of liste().slice(0, -GARDEES)) fs.unlinkSync(path.join(dossier, f));
  const n = Object.values(tables).reduce((s, l) => s + l.length, 0);
  console.log(`Sauvegarde des résumés : ${n} lignes, ${(gz.length / 1048576).toFixed(1)} Mo, ${cible}`);
}

async function restaurer(fichier) {
  const s = JSON.parse(gunzipSync(fs.readFileSync(fichier)));
  if (s.format !== 1) throw new Error('format de sauvegarde inconnu');
  console.log(`Sauvegarde du ${s.cree} :`);
  for (const [t, l] of Object.entries(s.tables)) console.log(`  ${t} : ${l.length} lignes`);
  if (!args.includes('--oui')) return console.log(`Rien n'a été écrit. Pour remettre dans la base ${base} les lignes qui manquent, relance avec --oui.`);
  for (const t of Object.keys(TABLES)) {
    // raids : un raid se reconnaît à son heure et à ses deux chaînes ; son ancien numéro peut être pris par un autre depuis
    const raids = t === 'raid_events', cle = raids ? 'ts,from_channel,to_channel' : TABLES[t];
    const l = (s.tables[t] || []).map(({ id, ...r }) => (raids || id === undefined ? r : { id, ...r }));
    for (let i = 0; i < l.length; i += 500)
      await appel(`${t}?on_conflict=${cle}`, { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify(l.slice(i, i + 500)) });
    console.log(`  ${t} : fait`);
  }
  console.log(`Terminé. Reste à lancer dans le SQL Editor, pour que les prochains rosters aient un numéro libre :
  select setval(pg_get_serial_sequence('rosters','id'), greatest((select max(id) from rosters), 1));`);
}

const i = args.indexOf('--restaurer');
try { await (i >= 0 ? restaurer(args[i + 1]) : sauvegarder()); }
catch (e) { console.error(`${i >= 0 ? 'Restauration' : 'Sauvegarde'} impossible : ${e.message}`); process.exitCode = 1; }
