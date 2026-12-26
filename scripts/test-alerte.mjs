// Test de l'alerte d'arrêt de la collecte (schema.sql, check_collector_alert) sur une base en mémoire (PGlite), pg_net remplacé par une
// table : rien ne sort. PGlite n'est pas une dépendance du dépôt (voir l'en-tête de scripts/test-resumes-quotidiens.mjs) :
//   node scripts/test-alerte.mjs <dossier de PGlite>
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const dossier = process.argv[2] || process.env.PGLITE_DIR
if (!dossier) { console.error('Donner le dossier où @electric-sql/pglite est installé (voir l\'en-tête).'); process.exit(2) }
const { PGlite } = await import(pathToFileURL(join(dossier, 'node_modules/@electric-sql/pglite/dist/index.js')).href)
const db = new PGlite(), schema = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'schema.sql'), 'utf8')
await db.exec(`create role anon; create role authenticated; create role service_role;
  create schema net; create table net.envois (id serial, url text, body jsonb);
  create function net.http_post(url text, body jsonb) returns bigint language sql as $$ insert into net.envois (url, body) values (url, body) returning id::bigint $$;`)
await db.exec(schema); await db.exec(schema)

const un = async (q) => Object.values((await db.query(q)).rows[0])[0]
const vu = (min) => db.exec(`update collector_status set last_seen = (extract(epoch from now())*1000)::bigint - ${min} * 60000`)
const controle = () => un('select check_collector_alert(30)')
const envois = async () => (await db.query('select url, body from net.envois order by id')).rows

await vu(500); assert.equal(await controle(), 'sans adresse'); assert.equal((await envois()).length, 0)
for (const u of ['http://discord.com/api/webhooks/1/a', 'https://exemple.fr/x', 'https://ntfy.sh/court']) await assert.rejects(db.query('select set_alert_url($1)', [u]), /adresse refusée/)
await db.query('select set_alert_url($1)', ['https://discord.com/api/webhooks/12/aB_c-9'])

await vu(29); assert.equal(await controle(), 'rien')
await vu(95); assert.equal(await controle(), 'arret'); assert.equal(await controle(), 'rien') // un seul message par coupure
let e = await envois(); assert.equal(e.length, 1); assert.match(e[0].body.content, /^Overlap : la collecte est arrêtée depuis le \d\d\/\d\d à \d\d:\d\d \(1 h 35 min\)/)
await db.exec(`update collector_alert set sent_at = sent_at - 86400000`); assert.equal(await controle(), 'rappel')
await vu(0); assert.equal(await controle(), 'reprise'); assert.equal(await controle(), 'rien')
e = await envois(); assert.equal(e.length, 3); assert.match(e[2].body.content, /a repris\. Trou : environ 1 h 35 min/)
assert.equal(await un('select alert_duration(3600000)'), '1 h'); assert.equal(await un('select alert_duration(3900000)'), '1 h 05 min')

await db.query('select set_alert_url($1)', ['https://ntfy.sh/overlap_0123456789abcd']); await un(`select send_collector_alert('essai')`)
e = await envois(); assert.deepEqual([e[3].url, e[3].body.topic, e[3].body.message], ['https://ntfy.sh/', 'overlap_0123456789abcd', 'essai'])
await db.query(`select set_alert_url('')`); await vu(500); assert.equal(await controle(), 'sans adresse')

for (const role of ['anon', 'authenticated']) { // la clé publique ne lit ni l'adresse ni l'état, et n'envoie rien
  for (const q of [`select set_alert_url('')`, `select send_collector_alert('x')`, 'select check_collector_alert()', 'select * from collector_alert', 'select * from private_settings'])
    await assert.rejects(db.transaction(async (t) => { await t.exec(`set local role ${role}`); await t.query(q) }), /permission denied/, `${role} : ${q}`)
}
console.log('Alerte d\'arrêt de la collecte : tout est conforme.')
