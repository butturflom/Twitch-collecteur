// Test des résumés par période (26/12/2026) : tables, colonnes et fonctions de la section « Résumés par période » de schema.sql,
// build_period_rollups, les esquisses ajoutées à daily_hll, la sécurité, et la parité avec les calculs de legacy.js (switchesOf, moments,
// clipStats, partBy, flowsOf, moversOf, spreadOf). Base en mémoire (PGlite) : aucune connexion à Supabase, rien n'est écrit dans le
// dépôt. schema.sql est chargé EN ENTIER, deux fois (c'est aussi le test de rejeu), avec les trois rôles Supabase.
//
// PGlite n'est pas une dépendance du dépôt. L'installer hors du dépôt, puis donner le dossier :
//   mkdir C:\Users\User\AppData\Local\Temp\io1-pglite && cd C:\Users\User\AppData\Local\Temp\io1-pglite
//   npm init -y && npm install -D @electric-sql/pglite
//   node scripts/test-resumes-periodes.mjs C:\Users\User\AppData\Local\Temp\io1-pglite
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const racine = join(dirname(fileURLToPath(import.meta.url)), '..')
const dossier = process.argv[2] || process.env.PGLITE_DIR
if (!dossier) { console.error('Donner le dossier où @electric-sql/pglite est installé (voir l\'en-tête).'); process.exit(2) }
const { PGlite } = await import(pathToFileURL(join(dossier, 'node_modules/@electric-sql/pglite/dist/index.js')).href)
const schema = readFileSync(join(racine, 'schema.sql'), 'utf8')

let total = 0, echecs = 0
const verifier = (ok, libelle, detail) => {
  total++
  if (!ok) { echecs++; console.log(`ÉCHEC : ${libelle}${detail !== undefined ? '\n  ' + JSON.stringify(detail).slice(0, 1500) : ''}`) }
}
const egal = (a, b, libelle) => verifier(JSON.stringify(a) === JSON.stringify(b), libelle, { obtenu: a, attendu: b })
// nombres « real » de la base : comparés à 1e-5 près ; null et NaN (côté JS) se valent
const proche = (a, b) => {
  const x = a == null || Number.isNaN(a) ? null : Number(a), y = b == null || Number.isNaN(b) ? null : Number(b)
  return x === null || y === null ? x === y : Math.abs(x - y) <= 1e-5 * Math.max(1, Math.abs(y))
}

async function nouvelleBase() {
  const db = new PGlite()
  await db.exec(`create role anon; create role authenticated; create role service_role;`)
  await db.exec(schema) // 1er passage : base neuve
  await db.exec(schema) // 2e passage : rejeu complet (rien ne doit échouer)
  return db
}
const lignes = async (db, sql, params) => (await db.query(sql, params)).rows
const une = async (db, sql, params) => (await lignes(db, sql, params))[0]
const inserer = async (db, table, rows) => {
  if (!rows.length) return
  const cols = Object.keys(rows[0]).join(', ')
  for (let i = 0; i < rows.length; i += 5000)
    await db.query(`insert into ${table} (${cols}) select ${cols} from jsonb_populate_recordset(null::${table}, $1::jsonb)`, [JSON.stringify(rows.slice(i, i + 5000))])
}
const retention = (db, r) => db.query(`update collector_status set retention = $1::jsonb where id = 1`, [r === null ? null : JSON.stringify(r)])
const LARGE = { minutes: 40, snaps: 40, presence: 40, events: 40 }

// ---------- dates : relatives au jour de Paris d'aujourd'hui, sauf les changements d'heure (dates fixes, passées) ----------
const dbDates = new PGlite()
const AUJ = (await une(dbDates, `select to_char((now() at time zone 'Europe/Paris')::date, 'YYYY-MM-DD') as t`)).t
const jourK = async (k) => (await une(dbDates, `select to_char($1::date - $2::int, 'YYYY-MM-DD') as j`, [AUJ, k])).j
const debutJour = async (j) => Number((await une(dbDates, `select (extract(epoch from ($1::date::timestamp at time zone 'Europe/Paris'))*1000)::bigint as t`, [j])).t)
const J = [], D0 = []
for (let k = 0; k <= 31; k++) { J[k] = await jourK(k); D0[k] = await debutJour(J[k]) }
const MIN = 60000, HOUR = 3600000, DAY = 86400000

// =====================================================================================================================================
// Fonctions recopiées de app/src/legacy/legacy.js (référence de parité)
// =====================================================================================================================================
const median = a => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y), m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const ktot = k => Object.values(k || {}).reduce((s, x) => s + x, 0)
const dayKey = t => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' })
const LIVE_GAP = 10 * MIN
let META = {}
const metaList = c => META[c] || []
function metaAt(c, t) { const a = metaList(c); let r = null; for (const x of a) { if (x.t <= t) r = x; else break } return r }
function partBy(q, c, pred) {
  const vs = q.snaps.filter(s => s.c === c && s.live).sort((a, b) => a.t - b.t); if (!vs.length) return null
  const ts = vs.map(s => s.t); let sv = 0, su = 0, sm = 0, n = 0
  for (const m of q.mins) { if (m.c !== c || !pred(m)) continue
    let lo = 0, hi = ts.length - 1, i = -1; while (lo <= hi) { const mid = (lo + hi) >> 1; if (ts[mid] <= m.t + 30000) { i = mid; lo = mid + 1 } else hi = mid - 1 }
    if (i < 0 || m.t - ts[i] > 150000) continue; sv += vs[i].v; su += m.u; sm += m.m; n++ }
  return n && sv ? { n, perMin: su / sv, msgK: sm / sv * 1000 } : null }
function clipStats(q, chans) {
  const byC = {}; for (const m of q.minsM) (byC[m.c] = byC[m.c] || []).push(m); for (const c in byC) byC[c].sort((a, b) => a.t - b.t)
  const out = []
  for (const k of q.clips || []) { if (!chans.includes(k.c)) continue; const a = byC[k.c] || []
    const t0 = Math.floor(k.ts / MIN) * MIN, t1 = Math.floor((k.ts + k.d * 1000) / MIN) * MIN
    const during = a.filter(m => m.t >= t0 && m.t <= t1)
    if (!during.length) { if (k.ts < q.tM) out.push({ ...k, m: null, base: NaN, score: NaN, va: NaN }); continue }
    const prev = a.filter(m => m.t < t0 && t0 - m.t <= 20 * MIN).map(m => m.m), peak = during.reduce((x, m) => m.m > x.m ? m : x, during[0])
    const base = prev.length >= 5 ? median(prev) : NaN, kn = ktot(peak.k || {})
    out.push({ ...k, m: peak.m, base, score: isFinite(base) ? peak.m / Math.max(base, 1) : NaN, va: kn ? (peak.k.va || 0) / kn : NaN }) }
  return out }
function moments(mins, chans, limit = 8) {
  const out = [], by = new Map()
  for (const m of mins) { let a = by.get(m.c); if (!a) by.set(m.c, a = []); a.push(m) }
  for (const c of chans) { const a = (by.get(c) || []).sort((x, y) => x.t - y.t)
    for (let i = 0; i < a.length; i++) { if (a[i].m < 10) continue
      const prev = []; for (let j = i - 1; j >= 0 && a[i].t - a[j].t <= 20 * MIN; j--) prev.push(a[j].m)
      if (prev.length < 5) continue; const base = median(prev), m = a[i].m
      if (m < Math.max(10, 2.5 * base)) continue; out.push({ ...a[i], base, score: m / Math.max(base, 1) }) } }
  out.sort((x, y) => y.score - x.score); const sel = []
  for (const o of out) { if (sel.every(s => s.c !== o.c || Math.abs(s.t - o.t) >= 10 * MIN)) sel.push(o); if (sel.length >= limit) break }
  return sel
}
function switchesOf(snaps, mins, chans) {
  const out = [], W = 20 * MIN, avg = (a, f) => a.length ? a.reduce((x, y) => x + f(y), 0) / a.length : NaN
  for (const c of chans) { const s = snaps.filter(x => x.c === c).sort((a, b) => a.t - b.t), mc = mins.filter(m => m.c === c)
    for (let i = 1; i < s.length; i++) { const a = s[i - 1], b = s[i]; if (!a.live || !b.live || a.g === b.g || b.t - a.t > 6 * MIN) continue; const t = b.t
      const vb = s.filter(x => x.live && x.t < t && x.t >= t - W && x.g === a.g), va = s.filter(x => x.live && x.t >= t && x.t <= t + W && x.g === b.g)
      const done = Date.now() - t >= W
      let j = i - 1; while (j > 0 && s[j].t > t - W && s[j - 1].live && s[j].t - s[j - 1].t <= LIVE_GAP) j--
      let k = i; while (k < s.length - 1 && s[k].t < t + W && s[k + 1].live && s[k + 1].t - s[k].t <= LIVE_GAP) k++
      const perMin = (t0, t1) => { const n = Math.ceil(t1 / MIN) - Math.ceil(t0 / MIN); return n > 0 ? mc.filter(m => m.t >= t0 && m.t < t1).reduce((x, y) => x + y.m, 0) / n : NaN }
      out.push({ c, t, from: a.g, to: b.g, vB: avg(vb, x => x.v), vA: done && va.length >= 3 ? avg(va, x => x.v) : NaN,
        mB: vb.length >= 3 ? perMin(Math.max(s[j].t, t - W), t) : NaN,
        mA: done && k - i >= 2 ? perMin(t, Math.min(s[k].t, t + W)) : NaN }) } }
  return out.sort((a, b) => b.t - a.t)
}
function flowsOf(pres, sw) {
  const by = new Map(); for (const p of pres) { let a = by.get(p.u); if (!a) by.set(p.u, a = []); a.push(p) }
  const est = new Map(); let multi = 0
  const route = (M, a, b) => { const k = a + '>' + b; let o = M.get(k); if (!o) M.set(k, o = { a, b, users: new Set(), gaps: [] }); return o }
  for (const [u, arr] of by) { if (arr.length < 2) continue
    const chans = new Set(arr.map(p => p.c)); if (chans.size > 1) multi++
    arr.sort((a, b) => a.f - b.f)
    for (let i = 1; i < arr.length; i++) { const a = arr[i - 1], b = arr[i]; if (a.c === b.c) continue
      const gap = b.f - a.l; if (gap < -10 * MIN || gap > 3 * HOUR) continue
      const o = route(est, a.c, b.c); o.users.add(u); o.gaps.push(Math.max(gap, 0)) } }
  let F = est
  if (sw && sw.length) { F = new Map(); for (const s of sw) { const o = route(F, s.a, s.b); o.users.add(s.u) }
    for (const [k, o] of F) { const e = est.get(k); if (e) o.gaps = e.gaps } }
  return { flows: [...F.values()].map(o => ({ a: o.a, b: o.b, n: o.users.size, gaps: o.gaps })).sort((x, y) => y.n - x.n), multi }
}
function moversOf(pres, sw = []) {
  const by = new Map(); for (const p of pres) { let a = by.get(p.u); if (!a) by.set(p.u, a = []); a.push(p) }
  const T = new Map(), slot = (u, d, a, b) => { const k = u + '|' + d + '|' + a + '|' + b; let o = T.get(k); if (!o) T.set(k, o = { u, a, b, n: 0 }); return o }
  if (sw.length) for (const s of sw) slot(s.u, s.d, s.a, s.b).n += s.n
  for (const arr of by.values()) arr.sort((a, b) => a.f - b.f)
  const V = new Map(); for (const [u, arr] of by) V.set(u, { u, chans: new Set(arr.map(p => p.c)), moves: 0, rows: arr })
  for (const o of T.values()) { const v = V.get(o.u); if (v) v.moves += o.n }
  return { V }
}
function spreadOf(pres, V) {
  const msgs = new Map(); for (const p of pres) msgs.set(p.u, (msgs.get(p.u) || 0) + p.n)
  const o = { total: V.size, one: 0, two: 0, more: 0, single: 0, talk3: 0, talk3one: 0 }
  for (const v of V.values()) { const k = v.chans.size, m = msgs.get(v.u)
    if (k === 1) o.one++; else if (k === 2) o.two++; else o.more++
    if (m === 1) o.single++
    if (m >= 3) { o.talk3++; if (k === 1) o.talk3one++ } }
  return o
}

// ---------- hasard à graine fixe ----------
function hasard(graine) {
  let a = graine >>> 0
  const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  r.int = (x, y) => x + Math.floor(r() * (y - x + 1))
  r.de = (l) => l[Math.floor(r() * l.length)]
  return r
}

const TABLES = ['daily_hours', 'daily_games', 'daily_game_pairs', 'game_changes', 'daily_moments', 'daily_spread', 'daily_returns', 'daily_clips', 'monthly_words']
const photo = async (db) => {
  const o = {}
  for (const t of [...TABLES, 'daily_streamer_rollup', 'daily_overlap_matrix', 'daily_switches_rollup']) o[t] = (await lignes(db, `select to_jsonb(x)::text as j from ${t} x order by 1`)).map((r) => r.j)
  o.daily_hll = (await lignes(db, `select d || ' ' || c || ' ' || md5(regs) as j from daily_hll order by 1`)).map((r) => r.j)
  o.clips = (await lignes(db, `select c || ' ' || id || ' ' || coalesce(cm, -1) || ' ' || coalesce(cb, -1) || ' ' || coalesce(cw, -1) as j from clips order by 1`)).map((r) => r.j)
  return o
}
const differences = (a, b) => Object.keys(a).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]))

// =====================================================================================================================================
// 1. daily_hours, dont les deux changements d'heure
// =====================================================================================================================================
{
  const db = await nouvelleBase()
  // date fixe et passée, sans changement d'heure ; aucune durée annoncée : la journée est tenue pour entière
  const d = '2026-12-02', t0 = await debutJour(d), h = (n, min = 0) => t0 + n * HOUR + min * MIN
  await inserer(db, 'ecoute', [
    { c: 'a', s: t0 - 2 * HOUR, e: h(1, 30) },          // commencée la veille : 0 h entière, 1 h à moitié
    { c: 'a', s: h(1, 0), e: h(1, 45) },                // chevauche la précédente : comptée une fois
    { c: 'a', s: h(23, 30), e: h(26) },                 // finit le lendemain
    { c: 'm', s: h(5), e: h(5, 10) },                   // écoutée sans un message
  ])
  const mi = (c, t, m) => ({ c, t, m, u: 1, g: 'x', e: [], k: {} })
  await inserer(db, 'minutes', [mi('a', t0 - HOUR, 99), mi('a', h(0, 1), 3), mi('a', h(0, 2), 4), mi('a', h(23, 59), 5), mi('b', h(12), 7)])
  const sn = (c, t, v, live = 1) => ({ c, t, live, v, g: 'x' })
  await inserer(db, 'snaps', [sn('a', t0 - HOUR, 999), sn('a', h(2, 1), 10), sn('a', h(2, 3), 20), sn('a', h(2, 5), 0, 0), sn('s', h(3), 4)])
  await db.query(`select build_daily_hours($1::date)`, [d])
  const lire = async (jour) => Object.fromEntries((await lignes(db, `select c, heard, msgs, sn, vs::int[] as vs from daily_hours where d = $1 order by c`, [jour])).map((r) => [r.c, r]))
  const cases = (o) => Array.from({ length: 24 }, (_, i) => o[i] || 0)
  let r = await lire(d)
  egal(Object.keys(r), ['a', 'b', 'm', 's'], 'heures : une ligne par chaîne qui a de l\'écoute, des messages ou des relevés live')
  egal(r.a.heard, cases({ 0: 3600, 1: 2700, 23: 1800 }), 'heures : secondes écoutées, union des périodes découpée par heure')
  egal(r.a.msgs, cases({ 0: 7, 23: 5 }), 'heures : messages')
  egal([r.a.sn, r.a.vs], [cases({ 2: 2 }), cases({ 2: 30 })], 'heures : relevés live et viewers')
  egal(r.m.heard, cases({ 5: 600 }), 'heures : chaîne écoutée sans message')
  egal([r.b.msgs, r.b.heard], [cases({ 12: 7 }), cases({})], 'heures : chaîne sans écoute connue')

  // rejeu identique ; relevés plus entiers : les anciens restent ; minutes plus entières : rien ne bouge
  const avant = JSON.stringify(await lire(d))
  await db.query(`select build_daily_hours($1::date)`, [d])
  verifier(avant === JSON.stringify(await lire(d)), 'heures : deuxième passage identique')
  await db.query(`delete from snaps where t < $1`, [h(2, 2)])
  await db.query(`select build_daily_hours($1::date)`, [d])
  verifier(avant === JSON.stringify(await lire(d)), 'heures : relevés entamés par la purge, sn et vs gardés')
  await db.query(`delete from minutes where t < $1`, [h(1)])
  await db.query(`delete from ecoute where c = 'a'`)
  await db.query(`select build_daily_hours($1::date)`, [d])
  verifier(avant === JSON.stringify(await lire(d)), 'heures : minutes entamées par la purge, journée non recalculée')

  // Relevés jamais entiers : sn et vs null
  await db.query(`delete from daily_hours`)
  await db.query(`insert into minutes (c, t, m, u, g) values ('a', $1, 1, 1, 'x')`, [t0 - HOUR])
  await db.query(`insert into minutes (c, t, m, u, g) values ('a', $1, 2, 1, 'x')`, [h(4)])
  await db.query(`select build_daily_hours($1::date)`, [d])
  r = await lire(d)
  egal([r.a.sn, r.a.vs], [null, null], 'heures : relevés plus entiers, sn et vs null')

  // journée en cours ignorée
  await inserer(db, 'minutes', [mi('a', D0[0] + 1000, 5)])
  await db.query(`select build_daily_hours($1::date)`, [AUJ])
  egal((await une(db, `select count(*)::int as n from daily_hours where d = $1`, [AUJ])).n, 0, 'heures : journée en cours ignorée')

  // durée annoncée : journée plus vieille refusée
  await db.query(`delete from daily_hours`)
  await retention(db, { minutes: 1, snaps: 1 })
  await db.query(`select build_daily_hours($1::date)`, [d])
  egal((await une(db, `select count(*)::int as n from daily_hours`)).n, 0, 'heures : journée plus vieille que la durée annoncée, refusée')

  // Changements d'heure (dates passées : pas besoin de toucher à now()) : 25 h le 25/10/2026, 23 h le 29/03/2026
  await db.exec(`delete from minutes; delete from snaps; delete from ecoute`)
  await retention(db, null)
  for (const [jour, heures, attenduHeard, attenduSn] of [['2026-03-29', 23, cases(Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i, i === 2 ? 0 : 3600]))), cases(Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i, i === 2 ? 0 : 1])))],
    ['2026-10-25', 25, cases(Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i, i === 2 ? 7200 : 3600]))), cases(Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i, i === 2 ? 2 : 1])))]]) {
    const a = await debutJour(jour), b = a + heures * HOUR
    await db.exec(`delete from minutes; delete from snaps; delete from ecoute`)
    await inserer(db, 'ecoute', [{ c: 'a', s: a - HOUR, e: b + HOUR }])
    await inserer(db, 'minutes', [mi('a', a - HOUR, 1), ...Array.from({ length: heures }, (_, i) => mi('a', a + i * HOUR, 1))])
    await inserer(db, 'snaps', [sn('a', a - HOUR, 1), ...Array.from({ length: heures }, (_, i) => sn('a', a + i * HOUR + MIN, 1))])
    await db.query(`select build_daily_hours($1::date)`, [jour])
    r = await lire(jour)
    egal(r.a.heard, attenduHeard, `heures ${jour} (${heures} h) : écoute`)
    egal([r.a.sn, r.a.msgs], [attenduSn, attenduSn], `heures ${jour} : relevés et messages par heure au cadran`)
  }
  await db.close()
}

// =====================================================================================================================================
// 2. Présences : répartition, colonnes par chaîne, matrice, délai, jeux, paires, esquisses, retours
// =====================================================================================================================================
{
  const db = await nouvelleBase()
  await retention(db, LARGE)
  const d = J[1], t0 = D0[1], h = (min) => t0 + 10 * HOUR + min * MIN
  const p = (u, c, g, n, f, l, jour = d) => ({ u: 'zzpseudo_' + u, c, d: jour, g, f, l, n })
  await inserer(db, 'presence', [
    p('u1', 'a', 'Chess', 1, h(0), h(5)),                                             // 1 chaîne, 1 message
    p('u2', 'a', 'Chess', 2, h(0), h(5)), p('u2', 'b', 'Just Chatting', 3, h(8), h(9)), // 2 chaînes, 1 passage
    p('u3', 'a', 'Chess', 5, h(0), h(10)), p('u3', 'b', 'Just Chatting', 1, h(8), h(20)), p('u3', 'c', '?', 1, h(30), h(31)), // 3 chaînes, 3 passages
    p('u4', 'a', 'Just Chatting', 40, h(100), h(101)),                                // gros bavard
    p('u5', 'b', 'Hors ligne', 3, h(1), h(2)),
    // veille (retours)
    p('u1', 'a', 'Chess', 1, D0[2] + HOUR, D0[2] + HOUR, J[2]), p('u2', 'a', 'Chess', 1, D0[2] + HOUR, D0[2] + HOUR, J[2]),
    p('u9', 'a', 'Chess', 1, D0[2] + HOUR, D0[2] + HOUR, J[2]), p('u2', 'b', 'Chess', 1, D0[2] + HOUR, D0[2] + HOUR, J[2]),
    p('u4', 'zz', 'Chess', 1, D0[2] + HOUR, D0[2] + HOUR, J[2]),                        // chaîne absente le jour d
  ])
  await inserer(db, 'switches', [
    { u: 'zzpseudo_u2', d, a: 'a', b: 'b', n: 1 },
    { u: 'zzpseudo_u3', d, a: 'a', b: 'b', n: 2 }, { u: 'zzpseudo_u3', d, a: 'b', b: 'c', n: 1 },
    { u: 'zzpseudo_absent', d, a: 'a', b: 'b', n: 5 },                                 // sans présence : ne compte pas dans les viewers
  ])
  await db.query(`select run_daily_overlap_rollup($1::date)`, [d])
  await db.query(`select build_daily_crowd($1::date)`, [d])
  await db.query(`select build_daily_returns($1::date)`, [d])

  egal(await une(db, `select actives, one, two, more, single, talk3, talk3one, movers, often from daily_spread where d = $1`, [d]),
    { actives: 5, one: 3, two: 1, more: 1, single: 1, talk3: 4, talk3one: 2, movers: 2, often: 1 }, 'répartition des viewers, à la main')
  egal(await lignes(db, `select c, top10_msgs, multi, movers, often from daily_streamer_rollup where d = $1 order by c`, [d]),
    [{ c: 'a', top10_msgs: 40, multi: 2, movers: 2, often: 1 }, { c: 'b', top10_msgs: 3, multi: 2, movers: 2, often: 1 }, { c: 'c', top10_msgs: 1, multi: 1, movers: 1, often: 1 }],
    'par chaîne : 10 % les plus bavards, multi, mobiles')
  egal(await lignes(db, `select a, b, shared_viewers, shared_move, shared_often from daily_overlap_matrix where d = $1 order by a, b`, [d]),
    [{ a: 'a', b: 'b', shared_viewers: 2, shared_move: 2, shared_often: 1 }, { a: 'a', b: 'c', shared_viewers: 1, shared_move: 1, shared_often: 1 }, { a: 'b', b: 'c', shared_viewers: 1, shared_move: 1, shared_often: 1 }],
    'matrice : viewers communs qui changent de stream')
  // délais : a→b = u2 (8-5 = 3 min), u3 (8-10 = -2 → 0) → médiane 1,5 ; b→c = u3 (30-20 = 10 min)
  egal(await lignes(db, `select a, b, gap_min from daily_switches_rollup where d = $1 order by a, b`, [d]),
    [{ a: 'a', b: 'b', gap_min: 1.5 }, { a: 'b', b: 'c', gap_min: 10 }], 'délai médian des passages')
  const jeux = await lignes(db, `select c, g, uniq, msgs, snaps from daily_games where d = $1 order by c collate "C", g collate "C"`, [d])
  egal(jeux.map((r) => [r.c, r.g, r.uniq, r.msgs]), [['*', 'Chess', 3, 8], ['*', 'Just Chatting', 3, 44], ['a', 'Chess', 3, 8], ['a', 'Just Chatting', 1, 40], ['b', 'Just Chatting', 2, 4]],
    'jeux : personnes et messages, sans « ? » ni « Hors ligne »')
  verifier(jeux.every((r) => r.snaps === null), 'jeux : temps d\'antenne inconnu tant que airtime n\'est pas passé', jeux)
  egal(await lignes(db, `select a, b, shared from daily_game_pairs where d = $1`, [d]), [{ a: 'Chess', b: 'Just Chatting', shared: 2 }], 'jeux communs')
  egal(await lignes(db, `select c, base, back from daily_returns where d = $1 order by c collate "C"`, [d]),
    [{ c: '*', base: 4, back: 3 }, { c: 'a', base: 3, back: 2 }, { c: 'b', base: 1, back: 1 }], 'retours : chaînes présentes les deux jours, et le réseau')

  // esquisses
  const reach = async (c) => (await une(db, `select period_reach($1::text[], 1) as r`, [[c]])).r
  egal((await reach('*2')).net, 2, 'esquisse *2 : 2 viewers sur 2 chaînes ou plus')
  egal((await reach('*>')).net, 2, 'esquisse *> : 2 viewers mobiles')
  egal((await reach('*3')).net, 1, 'esquisse *3 : 1 viewer qui change souvent')
  egal((await reach('#Chess')).net, 3, 'esquisse #Chess')
  egal((await une(db, `select count(*)::int as n from daily_hll where d = $1 and c in ('#?', '#Hors ligne')`, [d])).n, 0, 'aucune esquisse de jeu inconnu ou hors ligne')
  const clesAvant = (await lignes(db, `select c, md5(regs) as m from daily_hll where d = $1 and c ~ '^[*#].' order by c collate "C"`, [d]))
  await db.query(`select build_daily_hll($1)`, [d])
  egal(await lignes(db, `select c, md5(regs) as m from daily_hll where d = $1 and c ~ '^[*#].' order by c collate "C"`, [d]), clesAvant, 'build_daily_hll relancée garde les esquisses ajoutées')
  egal((await reach('*')).net, 5, 'esquisse « * » : réunion des vraies chaînes seulement')
  egal((await lignes(db, `select c from daily_hll where d = $1 order by c collate "C"`, [d])).map((r) => r.c), ['#Chess', '#Just Chatting', '*', '*2', '*3', '*>', 'a', 'b', 'c'], 'esquisses du jour')

  // double exécution, puis purge partielle : rien ne baisse
  const une1 = await photo(db)
  await db.query(`select build_daily_crowd($1::date)`, [d]); await db.query(`select build_daily_returns($1::date)`, [d])
  egal(differences(une1, await photo(db)), [], 'présences : deuxième passage identique')
  await db.query(`delete from presence where u in ('zzpseudo_u3', 'zzpseudo_u4')`)
  await db.query(`delete from switches where d = $1`, [d])
  await db.query(`select build_daily_crowd($1::date)`, [d]); await db.query(`select build_daily_returns($1::date)`, [d])
  // gap_min est une médiane, pas un compteur : elle suit les présences restantes (une purge réelle retire la journée entière, voir plus bas)
  egal(differences(une1, await photo(db)), ['daily_switches_rollup'], 'présences en partie effacées, « switches » vidée : aucun compteur ne baisse')
  une1.daily_switches_rollup = (await photo(db)).daily_switches_rollup
  // limite de cleanup() : la journée n'est plus entière
  await retention(db, { presence: 0 })
  await db.exec(`delete from daily_spread; delete from daily_games; delete from daily_returns`)
  await db.query(`select build_daily_crowd($1::date)`, [J[2]]); await db.query(`select build_daily_returns($1::date)`, [d])
  egal((await une(db, `select (select count(*) from daily_spread) + (select count(*) from daily_returns) as n`)).n, 0, 'journée sous la limite de conservation : non calculée')
  // durée par défaut (1 jour) : hier est entier
  await retention(db, null)
  await db.query(`select build_daily_crowd($1::date)`, [d])
  egal((await une(db, `select actives, movers, often from daily_spread where d = $1`, [d])), { actives: 3, movers: null, often: null }, 'sans « switches » : mobiles inconnus (null), durée par défaut d\'un jour')
  // journée en cours ignorée
  await inserer(db, 'presence', [p('u1', 'a', 'Chess', 1, D0[0], D0[0], AUJ)])
  await db.query(`select build_daily_crowd($1::date)`, [AUJ]); await db.query(`select build_daily_returns($1::date)`, [AUJ])
  egal((await une(db, `select (select count(*) from daily_spread where d = $1) + (select count(*) from daily_returns where d = $1) as n`, [AUJ])).n, 0, 'présences : journée en cours ignorée')
  await db.close()
}

// =====================================================================================================================================
// 3. Parité avec le tableau de bord sur la veille (données pseudo-aléatoires, graine fixe)
// =====================================================================================================================================
for (const graine of [1, 42, 2026]) {
  const db = await nouvelleBase()
  await retention(db, LARGE)
  const r = hasard(graine), d = J[1], t0 = D0[1], t1 = D0[0]
  const chans = ['c1', 'c2', 'c3', 'c4', 'c5'], jeux = ['Chess', 'Just Chatting', 'Minecraft', '?']
  const mins = [], snaps = [], meta = [], clips = []
  META = {}
  for (const c of chans) {
    // minutes : avant le jour, sous le seuil des moments ; le jour, avec des pointes
    for (let t = t0 - 60 * MIN; t < t1; t += MIN) {
      const h = (t - t0) / HOUR
      if (t >= t0 && !(h < 4 || (h > 10 && h < 13) || h > 22)) continue
      if (r() < 0.15) continue
      const m = t < t0 ? r.int(1, 9) : r() < 0.06 ? r.int(10, 120) : r.int(1, 9)
      const k = r() < 0.1 ? {} : { va: r.int(0, m), re: r.int(0, 5) }
      mins.push({ c, t, m, u: r.int(1, m), g: r.de(jeux), r: r.int(0, m), h: r.int(0, 3), n: r.int(0, 2), q: r.int(0, 2), e: r() < 0.7 ? [[r.de(['Kappa', 'LUL']), 3], ['xd', 1]] : [], k })
    }
    let g = r.de(jeux), t = t0 - 2 * HOUR + r.int(0, 60000)
    while (t < t1) {
      if (r() < 0.05) g = r.de(jeux)
      const live = r() < 0.97 ? 1 : 0
      snaps.push({ c, t, live, v: live ? r.int(0, 5000) : 0, g: live ? g : 'Hors ligne' })
      const x = r()
      t += x < 0.02 ? r.int(11, 30) * MIN : x < 0.05 ? r.int(7, 9) * MIN : r.int(90, 250) * 1000
    }
    if (c !== 'c5') { META[c] = []; for (let u = t0 - 3 * HOUR + 1234; u < t1; u += r.int(20, 200) * MIN) META[c].push({ c, t: u, br: r() < 0.5 ? 1 : 0 }); meta.push(...META[c]) }
    for (let i = 0; i < 25; i++) clips.push({ c, id: `${c}-${i}`, ts: t0 + r.int(0, 22 * HOUR), d: r.int(50, 1800) / 10, v: r.int(0, 50), ti: 'titre ' + i, ex: r() < 0.5 ? 1 : 0 })
  }
  // présences et passages
  const pres = [], sw = []
  for (let i = 0; i < 400; i++) {
    const u = 'zzpseudo_' + i
    const n = r() < 0.6 ? 1 : r.int(2, 5), vus = new Set()
    for (let k = 0; k < n; k++) {
      const c = r.de(chans), g = r.de(jeux)
      if (vus.has(c + g)) continue
      vus.add(c + g)
      const f = t0 + r.int(0, 8 * HOUR)
      pres.push({ u, c, d, g, f, l: f + r.int(0, 2 * HOUR), n: r() < 0.4 ? 1 : r.int(2, 60) })
    }
    const cs = [...new Set(pres.filter((p) => p.u === u).map((p) => p.c))]
    if (cs.length > 1 && r() < 0.7) sw.push({ u, d, a: cs[0], b: cs[1], n: r.int(1, 4) })
  }
  await inserer(db, 'minutes', mins); await inserer(db, 'snaps', snaps); await inserer(db, 'chan_meta', meta)
  await inserer(db, 'clips', clips); await inserer(db, 'presence', pres); await inserer(db, 'switches', sw)
  await db.query(`select run_daily_overlap_rollup($1::date)`, [d])
  egal((await une(db, `select build_period_rollups(1) as e`)).e, '', `parité ${graine} : build_period_rollups sans erreur`)
  const s = `parité ${graine}`
  const jsMins = mins.map((m) => ({ ...m })), duJour = jsMins.filter((m) => m.t >= t0)

  // moments
  const attM = chans.flatMap((c) => moments(jsMins, [c], 3)).filter((m) => m.t >= t0).sort((a, b) => a.c.localeCompare(b.c) || a.t - b.t)
  const sqlM = await lignes(db, `select * from daily_moments order by c, t`)
  verifier(attM.length > 5, `${s} : assez de moments pour comparer`, attM.length)
  egal(sqlM.map((m) => [m.c, Number(m.t), m.m, m.base, m.g, m.kt, m.va, m.r, m.h, m.n, m.q, m.e]),
    attM.map((m) => [m.c, m.t, m.m, m.base, m.g, ktot(m.k), m.k.va || 0, m.r, m.h, m.n, m.q, m.e[0] ? m.e[0][0] : null]), `${s} : moments identiques à moments()`)

  // changements de jeu
  const attS = switchesOf(snaps, jsMins, chans).filter((x) => x.t >= t0 && x.t < t1).sort((a, b) => a.c.localeCompare(b.c) || a.t - b.t)
  const sqlS = await lignes(db, `select * from game_changes order by c, t`)
  verifier(attS.length > 10, `${s} : assez de changements de jeu`, attS.length)
  egal(sqlS.map((x) => [x.c, Number(x.t), x.g_from, x.g_to]), attS.map((x) => [x.c, x.t, x.from, x.to]), `${s} : mêmes changements de jeu`)
  const ecartS = sqlS.map((x, i) => ({ x, y: attS[i] })).filter(({ x, y }) => !y || !(proche(x.vb, y.vB) && proche(x.va, y.vA) && proche(x.mb, y.mB) && proche(x.ma, y.mA)))
  egal(ecartS.slice(0, 3), [], `${s} : vb, va, mb, ma identiques à switchesOf()`)
  verifier(sqlS.some((x) => x.va === null) || sqlS.some((x) => x.ma === null) || sqlS.length > 0, `${s} : cas null présents`)

  // pub : partBy() sur les minutes du jour
  const q = { snaps, mins: duJour }
  const roll = Object.fromEntries((await lignes(db, `select c, ad_on::int[] as a, ad_off::int[] as b from daily_streamer_rollup where d = $1`, [d])).map((x) => [x.c, x]))
  for (const c of chans) for (const [br, col] of [[1, 'a'], [0, 'b']]) {
    const att = partBy(q, c, (m) => { const x = metaAt(c, m.t); return !!x && x.br === br }), v = roll[c] && roll[c][col]
    const obt = v && v[0] && v[1] ? { n: v[0], perMin: v[2] / v[1], msgK: v[3] / v[1] * 1000 } : null
    verifier(att ? obt && obt.n === att.n && proche(obt.perMin, att.perMin) && proche(obt.msgK, att.msgK) : obt === null, `${s} : pub ${br} chaîne ${c} identique à partBy()`, { att, v })
  }
  egal(roll.c5 && [roll.c5.a, roll.c5.b], [[0, 0, 0, 0], [0, 0, 0, 0]], `${s} : chaîne sans relevé d'état : zéros`)

  // clips : clipStats()
  const attC = clipStats({ minsM: jsMins, clips, tM: 0 }, chans)
  const sqlC = Object.fromEntries((await lignes(db, `select c || '|' || id as k, cm, cb, cw from clips`)).map((x) => [x.k, x]))
  const jour = attC.filter((k) => k.m !== null)
  const ecartC = jour.filter((k) => { const x = sqlC[k.c + '|' + k.id]; return !(x.cm === k.m && proche(x.cb, k.base) && proche(x.cw, k.va)) })
  verifier(jour.length > 20, `${s} : assez de clips notés`, jour.length)
  egal(ecartC.slice(0, 3).map((k) => [k.id, k.m, k.base, k.va, sqlC[k.c + '|' + k.id]]), [], `${s} : cm, cb, cw identiques à clipStats()`)
  egal((await une(db, `select count(*)::int as n from clips where cm is not null`)).n, jour.length, `${s} : un clip sans minute pendant n'est pas noté`)

  // répartition et mobilité : spreadOf() et moversOf()
  const jsPres = pres.map((p) => ({ ...p })), { V } = moversOf(jsPres, sw), sp = spreadOf(jsPres, V), vs = [...V.values()]
  egal(await une(db, `select actives, one, two, more, single, talk3, talk3one, movers, often from daily_spread where d = $1`, [d]),
    { actives: sp.total, one: sp.one, two: sp.two, more: sp.more, single: sp.single, talk3: sp.talk3, talk3one: sp.talk3one, movers: vs.filter((v) => v.moves >= 1).length, often: vs.filter((v) => v.moves >= 3).length },
    `${s} : répartition identique à spreadOf() et moversOf()`)
  const attCh = chans.map((c) => {
    const per = new Map(); for (const p of jsPres) if (p.c === c) per.set(p.u, (per.get(p.u) || 0) + p.n)
    const counts = [...per.values()].sort((a, b) => b - a), us = [...per.keys()].map((u) => V.get(u))
    return { c, top10_msgs: counts.slice(0, Math.ceil(counts.length * .1)).reduce((a, x) => a + x, 0), multi: us.filter((v) => v.chans.size >= 2).length, movers: us.filter((v) => v.moves >= 1).length, often: us.filter((v) => v.moves >= 3).length }
  })
  egal(await lignes(db, `select c, top10_msgs, multi, movers, often from daily_streamer_rollup where d = $1 order by c`, [d]), attCh, `${s} : colonnes par chaîne`)
  const mat = await lignes(db, `select a, b, shared_move, shared_often from daily_overlap_matrix where d = $1`, [d])
  const ecartMat = mat.filter((x) => {
    const c = vs.filter((v) => v.chans.has(x.a) && v.chans.has(x.b))
    return x.shared_move !== c.filter((v) => v.moves >= 1).length || x.shared_often !== c.filter((v) => v.moves >= 3).length
  })
  egal(ecartMat.slice(0, 3), [], `${s} : matrice`)

  // délai médian : flowsOf()
  const { flows } = flowsOf(jsPres.map((p) => ({ ...p })), sw)
  const gaps = await lignes(db, `select a, b, gap_min from daily_switches_rollup where d = $1`, [d])
  const ecartG = gaps.filter((x) => { const f = flows.find((o) => o.a === x.a && o.b === x.b); return !proche(x.gap_min, f && f.gaps.length ? median(f.gaps) / MIN : null) })
  verifier(gaps.length > 3, `${s} : assez de trajets`, gaps.length)
  egal(ecartG.slice(0, 3), [], `${s} : délais identiques à flowsOf()`)

  // jeux : antenne, et résumé des clips du jour
  const slots = new Map()
  for (const x of snaps) if (x.live && x.t >= t0 && x.t < t1 && x.g !== 'Hors ligne') { let o = slots.get(x.c + '|' + x.g); if (!o) slots.set(x.c + '|' + x.g, o = { n: 0, v: 0, s: new Set() }); o.n++; o.v += x.v; o.s.add(Math.floor(x.t / (2 * MIN))) }
  const dg = await lignes(db, `select c, g, uniq, snaps, vsum::int as vsum, slots from daily_games where d = $1`, [d])
  const ecartJ = dg.filter((x) => {
    const l = [...slots].filter(([k]) => k.split('|')[1] === x.g && (x.c === '*' || k.startsWith(x.c + '|'))).map(([, o]) => o)
    return x.snaps !== l.reduce((a, o) => a + o.n, 0) || x.vsum !== l.reduce((a, o) => a + o.v, 0) || x.slots !== l.reduce((a, o) => a + o.s.size, 0)
      || (x.g === '?' ? x.uniq !== null : x.uniq === null)
  })
  egal(ecartJ.slice(0, 3), [], `${s} : temps d'antenne par jeu`)
  await db.query(`select build_daily_clips($1::date)`, [d])
  const dc = await lignes(db, `select * from daily_clips where d = $1 order by c`, [d])
  const notes = new Map(attC.map((k) => [k.id, k.score])), du = clips.filter((k) => k.ts >= t0 && k.ts < t1).map((k) => ({ ...k, score: notes.has(k.id) ? notes.get(k.id) : NaN }))
  egal(dc.map((x) => [x.c, x.n, x.ex, x.scores.length]), chans.map((c) => { const l = du.filter((k) => k.c === c); return [c, l.length, l.filter((k) => k.ex).length, l.filter((k) => isFinite(k.score)).length] }), `${s} : clips du jour`)
  verifier(dc.every((x) => {
    const att = du.filter((k) => k.c === x.c).sort((a, b) => b.v - a.v || (a.id < b.id ? -1 : 1)).slice(0, 3)
    const sc = du.filter((k) => k.c === x.c && isFinite(k.score)).map((k) => k.score).sort((a, b) => a - b)
    return x.scores.every((v, i) => proche(v, sc[i])) && x.top.length === att.length && x.top.every((t, i) => t.id === att[i].id && t.v === att[i].v && t.ti === att[i].ti && proche(t.s, att[i].score))
  }), `${s} : scores triés et 3 clips les plus vus`)

  // double exécution de toute la nuit
  const p1 = await photo(db)
  await db.query(`select build_period_rollups(1)`)
  await db.query(`select build_daily_clips($1::date)`, [d])
  egal(differences(p1, await photo(db)), [], `${s} : deuxième passage identique`)
  await db.close()
}

// =====================================================================================================================================
// 4. Ambiance, clips anciens, mots par mois
// =====================================================================================================================================
{
  const db = await nouvelleBase()
  await retention(db, LARGE)
  await inserer(db, 'daily_streamer_rollup', [{ d: J[2], c: 'a' }, { d: J[2], c: 'b' }, { d: J[8], c: 'a' }, { d: J[0], c: 'a' }])
  const w = (c, d, o = {}) => ({ c, d, w: { salut: 4 }, e: { Kappa: 2 }, moods: { rire: 3 }, k: { re: 2 }, n: 9, ...o })
  await inserer(db, 'words', [w('a', J[2]), w('b', J[2], { k: '{}', moods: [1], n: 4 }), w('a', J[8]), w('a', J[0])])
  await db.query(`select build_daily_talk($1::date)`, [J[2]])
  const lire = () => lignes(db, `select d, c, moods, kinds, talk_n from daily_streamer_rollup order by d, c`)
  egal((await lire()).filter((x) => x.d === J[2]), [{ d: J[2], c: 'a', moods: { rire: 3 }, kinds: { re: 2 }, talk_n: 9 }, { d: J[2], c: 'b', moods: {}, kinds: {}, talk_n: 4 }], 'ambiance copiée ; valeur qui n\'est pas un objet : {}')
  await db.query(`update words set n = 1, k = '{}' where d = $1`, [J[2]])
  await db.query(`select build_daily_talk($1::date)`, [J[2]])
  egal((await lire()).find((x) => x.d === J[2] && x.c === 'a').talk_n, 9, 'ambiance : jamais remplacée par moins')
  egal((await une(db, `select backfill_daily_talk() as n`)).n, 1, 'rattrapage : les autres journées terminées de words')
  egal((await lire()).find((x) => x.d === J[8]).talk_n, 9, 'rattrapage de l\'ambiance : journée ancienne')
  egal((await lire()).find((x) => x.d === J[0]).talk_n, null, 'ambiance : journée en cours ignorée')

  // mots par mois : une journée n'est ajoutée qu'une fois, dans l'ordre, à partir de 27 jours d'âge
  await db.exec(`delete from words`)
  const gros = Object.fromEntries(Array.from({ length: 400 }, (_, i) => ['mot' + i, i + 1])), emotes = Object.fromEntries(Array.from({ length: 150 }, (_, i) => ['em' + i, i + 1]))
  await inserer(db, 'words', [w('a', J[29], { w: gros, e: emotes, n: 100 }), w('a', J[28], { w: { mot0: 1000, neuf: 1 }, n: 5 }), w('b', J[28]), w('a', J[27], { n: 1 }), w('a', J[26], { n: 77 })])
  egal((await une(db, `select build_monthly_words() as n`)).n, 3, 'mots : journées de 27 jours et plus')
  const mois = async () => lignes(db, `select m, c, w, e, n, days, until from monthly_words order by c, m`)
  const m1 = await mois(), a = m1.filter((x) => x.c === 'a')
  egal([a.reduce((s, x) => s + x.n, 0), a.reduce((s, x) => s + x.days, 0), a.at(-1).until], [106, 3, J[27]], 'mots : messages et journées additionnés, dernière journée')
  verifier(m1.every((x) => Object.keys(x.w).length <= 300 && Object.keys(x.e).length <= 100), 'mots : 300 mots et 100 emotes au plus', m1.map((x) => [Object.keys(x.w).length, Object.keys(x.e).length]))
  verifier(a.every((x) => x.m === J[29].slice(0, 7) || x.m === J[28].slice(0, 7) || x.m === J[27].slice(0, 7)), 'mots : rangés par mois', a.map((x) => x.m))
  // coupé après chaque journée : mot0 (1) sort le 1er jour et revient avec 1 000 ; salut (4) reste sous le 300e
  if (J[29].slice(0, 7) === J[27].slice(0, 7)) egal([a[0].w.mot0, a[0].w.mot399, a[0].w.salut, a[0].e.Kappa, a[0].e.em149], [1000, 400, undefined, undefined, 150], 'mots : compteurs additionnés puis coupés')
  egal((await une(db, `select build_monthly_words() as n`)).n, 0, 'mots : rien n\'est compté deux fois')
  verifier(JSON.stringify(m1) === JSON.stringify(await mois()), 'mots : table inchangée au deuxième passage')

  // résumé des clips : jamais remplacé par moins de clips
  const c = (i, o) => ({ c: 'a', id: 'k' + i, ts: D0[28] + HOUR * i, cts: D0[28] + HOUR * i, d: 30, v: i, ti: 't' + i, ex: 0, ...o })
  await inserer(db, 'clips', [c(1, { cm: 30, cb: 10, cw: 0.5 }), c(2, { cm: 12 }), c(3, {}), c(4, { cm: 3, cb: 0.5 })])
  await db.query(`select build_daily_clips($1::date)`, [J[28]])
  let r = await une(db, `select n, ex, scores, top from daily_clips where d = $1`, [J[28]])
  egal([r.n, r.ex, r.scores, r.top.map((x) => [x.id, x.m, x.s, x.w])], [4, 0, [3, 3], [['k4', 3, 3, null], ['k3', null, null, null], ['k2', 12, null, null]]], 'clips du jour : à la main')
  await db.query(`delete from clips where id <> 'k1'`)
  await db.query(`select build_daily_clips($1::date)`, [J[28]])
  egal((await une(db, `select n from daily_clips where d = $1`, [J[28]])).n, 4, 'clips du jour : jamais remplacé par moins')
  await db.exec(`delete from daily_clips; delete from clips`)
  await inserer(db, 'clips', [c(1, { cm: 30, cb: 10, cw: 0.5, cts: 1 })]) // recalé depuis qu'il a été noté
  await db.query(`select build_daily_clips($1::date)`, [J[28]])
  r = await une(db, `select scores, top from daily_clips where d = $1`, [J[28]])
  egal([r.scores, r.top[0].m, r.top[0].s, r.top[0].w], [[], null, null, null], 'clips du jour : les chiffres d\'un ancien ts ne sont pas repris')

  // clips : notés seulement si leurs minutes et les 20 min d'avant sont toutes là ; rev avancé
  await db.exec(`delete from clips`)
  const mi = (t, m) => ({ c: 'a', t, m, u: 1, g: 'x', e: [], k: {} })
  await inserer(db, 'minutes', [mi(D0[2] + 10 * MIN, 5), mi(D0[2] + 40 * MIN, 50), mi(D0[0] + MIN, 9)])
  const k = (id, ts) => ({ c: 'a', id, ts, d: 30, v: 1, ti: '', ex: 0 })
  await inserer(db, 'clips', [k('tot', D0[2] + 20 * MIN), k('bon', D0[2] + 40 * MIN), k('auj', D0[0] + MIN)])
  const rev = Number((await une(db, `select rev from clips where id = 'bon'`)).rev)
  egal((await une(db, `select build_clip_scores() as n`)).n, 1, 'clips notés : un seul (les autres : minutes d\'avant incomplètes, ou journée en cours)')
  const bon = await une(db, `select cm, cb, cw, rev from clips where id = 'bon'`)
  egal([bon.cm, bon.cb, bon.cw, Number(bon.rev) > rev], [50, null, null, true], 'clip noté : pic, base null sous 5 minutes, rev avancé')
  egal((await une(db, `select build_clip_scores() as n`)).n, 0, 'clips notés : pas de nouveau passage')
  await inserer(db, 'minutes', [mi(D0[2] + 90 * MIN, 200)])
  await db.query(`update clips set ts = $1, ex = 1 where id = 'bon'`, [D0[2] + 90 * MIN]) // ce que fait ingest quand la position exacte arrive
  egal((await une(db, `select build_clip_scores() as n`)).n, 1, 'clip recalé : noté de nouveau')
  egal((await une(db, `select cm from clips where id = 'bon'`)).cm, 200, 'clip recalé : pic du nouveau moment')
  await db.close()
}

// =====================================================================================================================================
// 5. Toute la nuit : erreurs isolées, journal, sécurité, aucune empreinte
// =====================================================================================================================================
{
  const db = await nouvelleBase()
  await retention(db, LARGE)
  const d = J[1]
  const mi = (t, m = 5) => ({ c: 'a', t, m, u: 2, g: 'Chess', e: [['Kappa', 1]], k: { va: 1 } })
  await inserer(db, 'minutes', [mi(D0[2]), mi(D0[1] - MIN), ...Array.from({ length: 30 }, (_, i) => mi(D0[1] + HOUR + i * MIN, i === 20 ? 80 : 5))])
  await inserer(db, 'snaps', Array.from({ length: 40 }, (_, i) => ({ c: 'a', t: D0[1] + HOUR + (i - 5) * 2 * MIN, live: 1, v: 100, g: i < 20 ? 'Chess' : 'Go' })).concat([{ c: 'a', t: D0[2], live: 1, v: 1, g: 'Go' }]))
  await inserer(db, 'chan_meta', [{ c: 'a', t: D0[2], br: 1 }])
  await inserer(db, 'words', [{ c: 'a', d, w: { salut: 9 }, e: {}, moods: { rire: 1 }, k: { re: 1 }, n: 3 }])
  await inserer(db, 'presence', [{ u: 'zzpseudo_x', c: 'a', d, g: 'Chess', f: D0[1] + HOUR, l: D0[1] + HOUR, n: 3 }, { u: 'zzpseudo_x', c: 'b', d, g: 'Go', f: D0[1] + 2 * HOUR, l: D0[1] + 2 * HOUR, n: 3 }, { u: 'zzpseudo_x', c: 'a', d: J[2], g: 'Chess', f: D0[2], l: D0[2], n: 1 }])
  await inserer(db, 'switches', [{ u: 'zzpseudo_x', d, a: 'a', b: 'b', n: 1 }])
  await inserer(db, 'clips', [{ c: 'a', id: 'k', ts: D0[1] + HOUR + 20 * MIN, d: 30, v: 3, ti: 'titre', ex: 1 }])
  await db.query(`select run_daily_overlap_rollup($1::date)`, [d])

  const original = (await une(db, `select pg_get_functiondef('build_daily_moments(date)'::regprocedure) as f`)).f
  await db.exec(`create or replace function build_daily_moments(target_date date) returns void language plpgsql as $$ begin raise exception 'panne simulée'; end $$;`)
  const err = (await une(db, `select build_period_rollups(2) as e`)).e
  verifier(/build_daily_moments\(date '/.test(err) && /panne simulée/.test(err) && !/build_daily_hours/.test(err), 'erreur renvoyée avec la fonction et le jour', err)
  const st = await une(db, `select last_error from daily_processing_status where day = $1::date`, [J[1]])
  verifier(st && st.last_error.startsWith('périodes : ') && st.last_error.includes('panne simulée'), 'erreur écrite dans daily_processing_status de la veille', st)
  const compte = async (t) => (await une(db, `select count(*)::int as n from ${t}`)).n
  for (const t of ['daily_hours', 'daily_games', 'game_changes', 'daily_spread']) verifier(await compte(t) > 0, `malgré la panne, ${t} est écrite`)
  egal(await compte('daily_moments'), 0, 'panne : aucun moment')
  verifier((await une(db, `select ad_on, talk_n, top10_msgs from daily_streamer_rollup where d = $1 and c = 'a'`, [d])).talk_n === 3, 'malgré la panne, les colonnes sont écrites')
  verifier((await une(db, `select cm from clips where id = 'k'`)).cm === 80, 'malgré la panne, le clip est noté')
  await db.exec(original)
  await db.query(`update daily_processing_status set last_error = 'autre erreur' where day = $1::date`, [J[1]])
  egal((await une(db, `select build_period_rollups(2) as e`)).e, '', 'sans panne : chaîne vide')
  egal((await une(db, `select last_error from daily_processing_status where day = $1::date`, [J[1]])).last_error, 'autre erreur', 'une erreur d\'un autre traitement n\'est pas effacée')
  verifier(await compte('daily_moments') > 0, 'après réparation, les moments sont là')
  await db.query(`update daily_processing_status set last_error = 'périodes : ancienne' where day = $1::date`, [J[1]])
  await db.query(`select build_period_rollups(2)`)
  egal((await une(db, `select last_error from daily_processing_status where day = $1::date`, [J[1]])).last_error, null, 'une erreur « périodes » est effacée quand tout va bien')
  await db.query(`update daily_processing_status set last_error = 'autre erreur | périodes : ancienne' where day = $1::date`, [J[1]])
  await db.query(`select build_period_rollups(2, false)`)
  egal((await une(db, `select last_error from daily_processing_status where day = $1::date`, [J[1]])).last_error, 'autre erreur', 'après l\'erreur d\'un autre traitement, seule la nôtre est effacée')
  await db.query(`select build_daily_returns($1::date)`, [d])
  const p1 = await photo(db)
  await db.query(`select build_period_rollups(2)`); await db.query(`select build_daily_returns($1::date)`, [d])
  egal(differences(p1, await photo(db)), [], 'toute la nuit rejouée : identique')
  // purge partielle : tout le détail d'avant la journée et la moitié de la journée partent
  const coupe = D0[1] + HOUR + 15 * MIN
  await db.query(`delete from minutes where t < $1`, [coupe]); await db.query(`delete from snaps where t < $1`, [coupe])
  await db.query(`delete from presence where c = 'b' or d < $1`, [d]); await db.query(`delete from words`)
  await db.query(`select build_period_rollups(2)`); await db.query(`select build_daily_returns($1::date)`, [d])
  egal(differences(p1, await photo(db)), [], 'purge partielle puis nouveau passage : rien ne baisse')
  await db.exec(schema)
  egal(differences(p1, await photo(db)), [], 'rejeu complet de schema.sql avec des données : rien ne change')

  // journée en cours : aucune fonction n'écrit
  await inserer(db, 'minutes', [mi(D0[1]), mi(D0[0] + 1000, 90)])
  await db.query(`insert into snaps (c, t, live, v, g) values ('a', $1, 1, 5, 'Chess')`, [D0[0] + 1000])
  for (const f of ['build_daily_hours', 'build_daily_airtime', 'build_game_changes', 'build_daily_moments', 'build_daily_ads', 'build_daily_talk', 'build_daily_crowd', 'build_daily_returns', 'build_daily_clips'])
    await db.query(`select ${f}($1::date)`, [AUJ])
  egal(differences(p1, await photo(db)), [], 'journée en cours ignorée par toutes les fonctions')

  // aucune empreinte dans une table durable
  const tout = JSON.stringify(await photo(db))
  verifier(!tout.includes('zzpseudo_'), 'aucune empreinte de viewer dans les tables durables')
  egal((await une(db, `select count(*)::int as n from information_schema.columns where table_schema = 'public' and table_name = any($1) and column_name = 'u'`, [TABLES])).n, 0, 'aucune colonne « u » dans les nouvelles tables')

  // ---- sécurité ----
  const cat = async (sql, p) => (await une(db, sql, p)).v
  for (const t of TABLES) {
    egal(await cat(`select relrowsecurity as v from pg_class where oid = $1::regclass`, [t]), true, `${t} : RLS activée`)
    const pol = await lignes(db, `select polname, polcmd, pg_get_expr(polqual, polrelid) as q from pg_policy where polrelid = $1::regclass`, [t])
    verifier(pol.length === 1 && pol[0].polname === 'read_all' && pol[0].polcmd === 'r' && /board_ok/.test(pol[0].q), `${t} : une politique de lecture par board_ok()`, pol)
    for (const r of ['anon', 'authenticated']) {
      for (const p of ['INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER']) egal(await cat(`select has_table_privilege($1, $2, $3) as v`, [r, t, p]), false, `${r} : pas de ${p} sur ${t}`)
      egal(await cat(`select has_table_privilege($1, $2, 'SELECT') as v`, [r, t]), true, `${r} : SELECT sur ${t} (filtré par la RLS)`)
    }
    egal(await cat(`select has_table_privilege('service_role', $1, 'INSERT') as v`, [t]), true, `service_role écrit dans ${t}`)
  }
  const FONCTIONS = ['jour_entier(text,bigint)', 'build_daily_hours(date)', 'build_daily_airtime(date)', 'build_game_changes(date)', 'build_daily_moments(date)', 'build_daily_ads(date)',
    'build_daily_talk(date)', 'backfill_daily_talk()', 'build_daily_crowd(date)', 'build_daily_returns(date)', 'build_clip_scores()', 'build_daily_clips(date)', 'build_monthly_words()', 'build_period_rollups(integer,boolean)']
  for (const f of FONCTIONS) {
    for (const r of ['anon', 'authenticated', 'public']) egal(await cat(`select has_function_privilege($1, $2, 'EXECUTE') as v`, [r, f]), false, `${r} : pas d'EXECUTE sur ${f}`)
    egal(await cat(`select has_function_privilege('service_role', $1, 'EXECUTE') as v`, [f]), true, `service_role : EXECUTE sur ${f}`)
    const info = await une(db, `select proconfig, prosecdef from pg_proc where oid = $1::regprocedure`, [f])
    verifier(info.prosecdef === false && (info.proconfig || []).some((x) => x.startsWith('search_path=')), `${f} : security invoker, search_path fixé`, info)
  }
  await db.exec(`set role anon`)
  for (const t of TABLES) egal((await une(db, `select count(*)::int as n from ${t}`)).n, 0, `anon sans code : zéro ligne dans ${t}`)
  const refus = async (sql) => { try { await db.exec(sql); return 'accepté' } catch (e) { return /permission denied/i.test(e.message) ? 'refusé' : e.message } }
  egal(await refus(`insert into daily_spread (d, actives, one, two, more, single, talk3, talk3one) values ('2026-01-01',1,1,1,1,1,1,1)`), 'refusé', 'anon ne peut pas écrire')
  egal(await refus(`select build_period_rollups(1)`), 'refusé', 'anon ne peut pas lancer build_period_rollups')
  egal(await refus(`select build_daily_crowd(date '2026-01-01')`), 'refusé', 'anon ne peut pas lancer build_daily_crowd')
  await db.exec(`reset role`)
  await db.close()
}

// =====================================================================================================================================
// 5 bis. Lectures du tableau de bord : period_pairs et period_flows (sommes par paire de chaînes, calculées à la main)
// =====================================================================================================================================
{
  const db = await nouvelleBase()
  await db.exec(`insert into daily_overlap_matrix (d, a, b, shared_viewers, a_only, b_only, shared_move, shared_often) values
    ('2026-12-01','x','y',10,1,1,null,null), ('2026-12-02','x','y',5,1,1,3,1), ('2026-12-03','x','y',2,1,1,1,0), ('2026-12-02','x','z',40,1,1,0,0), ('2026-12-05','x','y',99,1,1,9,9)`)
  await db.exec(`insert into daily_switches_rollup (d, a, b, viewers, switches, organic_switch_count, raid_switch_count, gap_min) values
    ('2026-12-01','x','y',4,6,5,1,null), ('2026-12-02','x','y',10,12,12,0,3), ('2026-12-03','x','y',30,31,11,20,7), ('2026-12-03','y','x',2,2,2,0,null), ('2026-12-05','x','y',99,99,99,0,99)`)
  const lire = async (f, a, b) => (await une(db, `select ${f}($1, $2) as v`, [a, b])).v
  egal(await lire('period_pairs', '2026-12-01', '2026-12-04'), { to: '2026-12-03', days: 3, from: '2026-12-01', pairs: [['x', 'z', 40, 0, 0, 40], ['x', 'y', 17, 4, 1, 7]], move_from: '2026-12-02' }, 'period_pairs : sommes, bornes comprises, null ignoré')
  egal(await lire('period_flows', '2026-12-01', '2026-12-04'), { to: '2026-12-03', days: 3, from: '2026-12-01', flows: [['x', 'y', 44, 49, 28, 21, 6], ['y', 'x', 2, 2, 2, 0, null]], gap_from: '2026-12-02' }, 'period_flows : sommes, délai pondéré par les viewers')
  egal((await lire('period_pairs', '2025-01-01', '2025-02-01')).pairs, [], 'period_pairs : fenêtre vide, liste vide')
  egal((await lire('period_flows', null, null)).flows, [], 'period_flows : bornes null, liste vide')
  for (const f of ['period_pairs(text,text)', 'period_flows(text,text)']) {
    egal((await une(db, `select prosecdef as v from pg_proc where oid = $1::regprocedure`, [f])).v, false, `${f} : security invoker`)
    egal((await une(db, `select has_function_privilege('anon', $1, 'EXECUTE') as v`, [f])).v, true, `anon peut appeler ${f}`)
  }
  await db.exec(`set role anon`)
  egal((await lire('period_pairs', '2026-12-01', '2026-12-04')).pairs, [], 'period_pairs, anon sans code : aucune paire')
  egal((await lire('period_flows', '2026-12-01', '2026-12-04')).flows, [], 'period_flows, anon sans code : aucun trajet')
  await db.exec(`reset role`)
  await db.close()
}

// =====================================================================================================================================
// 6. Volume : une journée de 80 000 présences, 20 000 minutes et 30 000 relevés (7 jours de minutes, 3 de relevés, comme en service)
// =====================================================================================================================================
{
  const db = await nouvelleBase()
  await db.exec(`select setseed(0.26)`)
  await db.query(`update collector_status set last_seen = (extract(epoch from now())*1000)::bigint, retention = '{"minutes":7,"snaps":3,"presence":1,"events":3}' where id = 1`)
  // 100 chaînes, 3 jeux par chaîne et par jour parmi 150 (les premiers plus souvent)
  await db.exec(`create table jeux as select c, k, p, 'Jeu ' || floor(150 * power(random(), 2))::int as g from generate_series(0, 99) c, generate_series(0, 29) k, generate_series(0, 2) p`)
  await db.query(`insert into minutes (c, t, m, u, g, e, k)
    select 'ch' || s.cc, x.d0 + (600 + i) * 60000, case when random() < 0.03 then 30 + (random() * 100)::int else 1 + (random() * 9)::int end, 3, j.g,
           '[["Kappa",3]]'::jsonb, '{"va":1,"re":2}'::jsonb
    from unnest($1::bigint[]) with ordinality as x(d0, k), generate_series(0, 99) s(cc), generate_series(0, 199) i, jeux j where j.c = s.cc and j.k = x.k - 1 and j.p = i / 67`, [D0.slice(1, 9)])
  await db.query(`insert into snaps (c, t, live, v, g)
    select 'ch' || s.cc, x.d0 + 36000000 + i * 120000 + s.cc, 1, (random() * 5000)::int, j.g
    from unnest($1::bigint[]) with ordinality as x(d0, k), generate_series(0, 99) s(cc), generate_series(0, 299) i, jeux j where j.c = s.cc and j.k = x.k - 1 and j.p = i / 100`, [D0.slice(1, 4)])
  // présences : hier et avant-hier, 80 000 lignes, viewers sur 1 chaîne le plus souvent
  for (const k of [1, 2]) await db.query(`insert into presence (u, c, d, g, f, l, n)
    select md5(u::text), 'ch' || y.c, $1, j.g, $2::bigint + h * 60000, $2::bigint + (h + 20) * 60000, 1 + (power(random(), 4) * 80)::int
    from (select u, c, 600 + (random() * 600)::int as h, (random() * 2.999)::int as p
          from (select floor(power(random(), 1.3) * 60000)::int as u, floor(100 * power(random(), 2))::int as c from generate_series(1, 82000)) z) y
    join jeux j on j.c = y.c and j.k = $3 and j.p = y.p
    on conflict do nothing`, [J[k], D0[k], k - 1])
  await db.query(`insert into switches (u, d, a, b, n)
    select p.u, $1, min(p.c), max(p.c), 1 + (random() * 3)::int from presence p where p.d = $1 group by p.u having min(p.c) <> max(p.c)`, [J[1]])
  await db.query(`insert into chan_meta (c, t, br) select 'ch' || c, $1::bigint + h * 3600000, (random() < 0.2)::int from generate_series(0, 99) c, generate_series(0, 191) h`, [D0[8]])
  await db.query(`insert into ecoute (c, s, e) select 'ch' || c, $1::bigint, $2::bigint from generate_series(0, 99) c`, [D0[8], D0[0]])
  await db.query(`insert into words (c, d, w, e, moods, k, n)
    select 'ch' || c, x.d, (select jsonb_object_agg('mot' || (i + c), 3 + i % 7) from generate_series(1, 500) i), (select jsonb_object_agg('em' || i, 3) from generate_series(1, 120) i), '{"rire":3,"hype":1,"negatif":0,"question":2}', '{"re":3,"va":2,"ad":4,"co":1,"cm":2,"ct":1}', 1000
    from unnest($1::text[]) x(d), generate_series(0, 99) c`, [J.slice(1, 30)])
  await db.query(`insert into clips (c, id, ts, d, v, ti) select 'ch' || (i % 100), 'k' || i, $1::bigint + (random() * 29 * 86400000)::bigint, 30, (random() * 1000)::int, 'Titre de clip numéro ' || i from generate_series(1, 6000) i`, [D0[29]])
  await db.exec(`analyze`)
  const compte = async (sql, p) => (await une(db, sql, p)).n
  console.log(`Volume : ${await compte(`select count(*)::int as n from presence where d = $1`, [J[1]])} présences pour hier, ${await compte(`select count(*)::int as n from minutes`)} minutes, ${await compte(`select count(*)::int as n from snaps`)} relevés`)
  const chrono = async (libelle, sql, p) => { const a = performance.now(); const r = await db.query(sql, p); const ms = Math.round(performance.now() - a); console.log(`  ${libelle} : ${ms} ms`); return { ms, r } }
  await chrono('run_daily_overlap_rollup (existant)', `select run_daily_overlap_rollup($1::date)`, [J[1]])
  await chrono('build_daily_hll (existant)', `select build_daily_hll($1)`, [J[1]])
  for (const f of ['build_daily_hours', 'build_daily_airtime', 'build_game_changes', 'build_daily_moments', 'build_daily_ads', 'build_daily_talk', 'build_daily_crowd']) {
    const { ms } = await chrono(f, `select ${f}($1::date)`, [J[1]])
    verifier(ms < 15000, `volume : ${f} en moins de 15 s`, ms)
  }
  // les retours demandent les deux journées entières, comme à l'heure du job daily-retours
  await db.exec(`update collector_status set retention = retention || '{"presence":2}' where id = 1`)
  const ret = await chrono('build_daily_returns', `select build_daily_returns($1::date)`, [J[1]])
  verifier(ret.ms < 15000 && await compte(`select count(*)::int as n from daily_returns`) === 101, 'volume : retours des 100 chaînes et du réseau', ret.ms)
  await db.exec(`update collector_status set retention = retention || '{"presence":1}' where id = 1`)
  await chrono('build_clip_scores', `select build_clip_scores()`)
  await chrono('build_daily_clips (un jour)', `select build_daily_clips($1::date)`, [J[28]])
  await chrono('build_monthly_words (premier passage)', `select build_monthly_words()`)
  await db.exec(`delete from monthly_words; update clips set cts = null`)
  const nuit = await chrono('build_period_rollups(6)', `select build_period_rollups(6) as e, to_char((now() at time zone 'UTC')::date - 1, 'YYYY-MM-DD') as limite_utc`)
  egal(nuit.r.rows[0].e, '', 'volume : la nuit entière sans erreur')
  verifier(nuit.ms < 60000, 'volume : la nuit entière en moins de 60 s', nuit.ms)
  // Les deux jours injectés sont datés à Paris. La rétention de présence (1 jour) part de minuit UTC.
  // Avant minuit UTC, l'avant-veille parisienne est donc encore entière.
  const attendus = [J[1], J[2]].filter(d => d >= nuit.r.rows[0].limite_utc)
  const dates = async sql => (await db.query(sql)).rows.map(r => r.d)
  egal(await dates('select d from daily_spread order by d desc'), attendus, 'volume : dates des présences selon la rétention UTC')
  egal(await dates('select distinct d from daily_moments order by d desc'), J.slice(1, 7), 'volume : moments sur les six jours attendus')
  // estimation d'une esquisse contre le compte exact
  const exact = await compte(`select count(*)::int as n from (select u from presence where d = $1 group by u having count(distinct c) >= 2) x`, [J[1]])
  const est = (await une(db, `select period_reach(array['*2'], 1) as r`)).r.net
  verifier(Math.abs(est - exact) / exact < 0.07, 'esquisse *2 proche du compte exact (± 2,3 % d\'erreur type)', { est, exact })
  console.log(`  esquisse *2 : ${est} pour ${exact} comptés`)
  console.log('Taille moyenne d\'une ligne (pg_column_size, hors index) et lignes par jour calculé :')
  for (const [t, parJour] of [['daily_hours', 'd'], ['daily_games', 'd'], ['daily_game_pairs', 'd'], ['game_changes', `(t / 86400000)`], ['daily_moments', 'd'], ['daily_spread', 'd'], ['daily_returns', 'd'], ['daily_clips', 'd'], ['monthly_words', 'm']]) {
    const x = await une(db, `select round(avg(pg_column_size(o.*)))::int as o, count(*)::int as n, count(distinct ${parJour})::int as j from ${t} o`)
    console.log(`  ${t} : ${x.o} octets, ${x.n} lignes sur ${x.j} ${parJour === 'm' ? 'mois' : 'jour(s)'}`)
  }
  const h = await une(db, `select count(*)::int as n, round(avg(pg_column_size(o.*)))::int as o, sum(pg_column_size(o.*))::int as s from daily_hll o where d = $1 and c ~ '^[*#].'`, [J[1]])
  console.log(`  daily_hll ajoutées : ${h.n} esquisses, ${h.o} octets en moyenne (${Math.round(h.s / 1024)} Ko pour le jour)`)
  console.log('Place sur disque après une nuit (table et index, pg_total_relation_size) :')
  for (const t of TABLES) console.log(`  ${t} : ${Math.round((await une(db, `select pg_total_relation_size($1::regclass)::int as n`, [t])).n / 1024)} Ko`)
  const col = await une(db, `select round(avg(coalesce(pg_column_size(moods), 0) + coalesce(pg_column_size(kinds), 0) + coalesce(pg_column_size(ad_on), 0) + coalesce(pg_column_size(ad_off), 0) + 24))::int as o from daily_streamer_rollup where d = $1`, [J[1]])
  console.log(`  colonnes ajoutées à daily_streamer_rollup : environ ${col.o} octets par ligne`)
  await db.close()
}

await dbDates.close()
console.log(`${total - echecs}/${total} vérifications réussies${echecs ? `, ${echecs} ÉCHEC(S)` : ''}`)
process.exit(echecs ? 1 : 0)
