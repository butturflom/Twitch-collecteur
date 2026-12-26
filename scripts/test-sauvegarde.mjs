// Test de sauvegarder.mjs avec une fausse base locale (aucune connexion à Supabase) : pagination, relecture, rotation, échec sans dégât,
// restauration qui n'écrase rien. Lancer : node scripts/test-sauvegarde.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'sauvegarder.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'overlap-sauvegarde-')), dossier = path.join(tmp, 'copies'), config = path.join(tmp, 'config.json');
const base = { daily_streamer_rollup: Array.from({ length: 2345 }, (_, i) => ({ d: '2026-12-01', c: 'chaine' + i })), raid_events: [{ id: 7, ts: 1, from_channel: 'a', to_channel: 'b' }], rosters: [{ id: 3, name: 'r' }] };
let panne = '', ecrits = [];
const srv = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), t = u.pathname.split('/').pop();
  let corps = ''; q.on('data', d => corps += d).on('end', () => {
    if (t === panne || q.headers.apikey !== 'sb_secret_essai') { r.writeHead(500); return r.end('panne'); }
    if (q.method === 'POST') { ecrits.push({ t, cle: u.searchParams.get('on_conflict'), prefer: q.headers.prefer, lignes: JSON.parse(corps) }); r.writeHead(201); return r.end(); }
    const o = +u.searchParams.get('offset');
    r.end(JSON.stringify((base[t] || []).slice(o, o + 1000)));
  });
});
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
fs.writeFileSync(config, JSON.stringify({ supabaseUrl: `http://127.0.0.1:${srv.address().port}/`, supabaseSecretKey: 'sb_secret_essai', dossierSauvegarde: dossier }));
const lancer = (...a) => new Promise(ok => execFile(process.execPath, [script, ...a], { env: { ...process.env, OVERLAP_CONFIG: config } }, (e, out, err) => ok({ code: e ? e.code : 0, out, err })));
const copies = () => (fs.existsSync(dossier) ? fs.readdirSync(dossier).sort() : []);

try {
  panne = 'raid_bilan'; // une table illisible : aucune copie incomplète
  assert.equal((await lancer()).code, 1); assert.deepEqual(copies(), []);
  panne = '';

  let r = await lancer(); assert.equal(r.code, 0, r.err);
  const [nom] = copies(), lu = JSON.parse(gunzipSync(fs.readFileSync(path.join(dossier, nom))));
  assert.equal(copies().length, 1); assert.equal(lu.tables.daily_streamer_rollup.length, 2345); assert.equal(Object.keys(lu.tables).length, 13);
  assert.ok(!r.out.includes('sb_secret')); assert.ok(!JSON.stringify(lu).includes('sb_secret'));

  r = await lancer('--si-ancienne'); assert.equal(r.out, ''); // trop récente : rien, sans un mot
  const vieux = new Date(Date.now() - 8 * 86400000);
  fs.utimesSync(path.join(dossier, nom), vieux, vieux);
  r = await lancer('--si-ancienne'); assert.match(r.out, /Sauvegarde des résumés/);

  for (let i = 10; i < 20; i++) fs.writeFileSync(path.join(dossier, `overlap-2026-01-${i}.json.gz`), 'x');
  fs.writeFileSync(path.join(dossier, 'autre.txt'), 'à moi');
  await lancer(); assert.equal(copies().filter(f => f.startsWith('overlap-')).length, 8); assert.ok(copies().includes(nom)); assert.ok(copies().includes('autre.txt'));

  const garde = base.daily_streamer_rollup, avant = copies(); base.daily_streamer_rollup = []; // base vide : les bonnes copies restent
  assert.equal((await lancer()).code, 1); assert.deepEqual(copies(), avant); base.daily_streamer_rollup = garde;

  const f = path.join(dossier, nom);
  r = await lancer('--restaurer', f); assert.equal(r.code, 0); assert.equal(ecrits.length, 0); // sans --oui : rien n'est écrit
  r = await lancer('--restaurer', f, '--oui'); assert.equal(r.code, 0, r.err);
  assert.ok(ecrits.every(e => e.prefer.includes('ignore-duplicates')));
  assert.equal(ecrits.filter(e => e.t === 'daily_streamer_rollup').reduce((s, e) => s + e.lignes.length, 0), 2345);
  assert.deepEqual(ecrits.find(e => e.t === 'raid_events'), { t: 'raid_events', cle: 'ts,from_channel,to_channel', prefer: 'resolution=ignore-duplicates,return=minimal', lignes: [{ ts: 1, from_channel: 'a', to_channel: 'b' }] });
  assert.equal(ecrits.find(e => e.t === 'rosters').lignes[0].id, 3);

  const [a, b] = ['collecteur.mjs', 'collecteur/collecteur.mjs'].map(p => fs.readFileSync(path.join(path.dirname(script), p), 'utf8'));
  const bloc = s => s.slice(s.indexOf('const BACKUP_PATH'), s.indexOf('let dbMb = null'));
  assert.ok(bloc(a).length > 200); assert.equal(bloc(a), bloc(b));
  console.log('Sauvegarde des résumés : tout est conforme.');
} finally { srv.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
