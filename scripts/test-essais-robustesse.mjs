// Test des essais de robustesse du lot S4 (scripts/essais-robustesse.sql, ETUDE-STATISTIQUE.md §12) : lance chaque bloc sur le MÊME jeu d'essai calculé à la main que
// scripts/test-definitions.mjs (5 chaînes, 7 journées du 01/12 au 07/12, chat partagé avant le 05/12) et compare, une fenêtre = la période, à la requête de référence
// de scripts/metriques-reference.sql (mêmes valeurs ou, quand la référence applique un seuil de volume, mêmes effectifs). Contrôle aussi les variantes (seuil de
// couverture, journées marquées, chat partagé), les lots, les tailles de fenêtres et que chaque bloc tourne dans les trois épreuves. Base en mémoire (PGlite) :
// aucune connexion à Supabase, aucun résultat réel. PGlite n'est pas une dépendance du dépôt (voir l'en-tête de scripts/test-resumes-quotidiens.mjs) :
//   node scripts/test-essais-robustesse.mjs C:\Users\User\AppData\Local\Temp\io1-pglite
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import * as A from './analyse-robustesse.mjs'

const racine = join(dirname(fileURLToPath(import.meta.url)), '..')
const dossier = process.argv[2] || process.env.PGLITE_DIR
if (!dossier) { console.error('Donner le dossier où @electric-sql/pglite est installé (voir l\'en-tête).'); process.exit(2) }
const { PGlite } = await import(pathToFileURL(join(dossier, 'node_modules/@electric-sql/pglite/dist/index.js')).href)
const schema = readFileSync(join(racine, 'schema.sql'), 'utf8')
const reference = readFileSync(join(racine, 'scripts/metriques-reference.sql'), 'utf8')
const essais = readFileSync(join(racine, 'scripts/essais-robustesse.sql'), 'utf8')

let total = 0, echecs = 0
const verifier = (ok, libelle, detail) => {
  total++
  if (!ok) { echecs++; console.log(`ÉCHEC : ${libelle}${detail !== undefined ? '\n  ' + JSON.stringify(detail) : ''}`) }
}
const egal = (obtenu, attendu, libelle) => verifier(JSON.stringify(obtenu) === JSON.stringify(attendu), libelle, { obtenu, attendu })
// nombre proche (les numeric de PGlite arrivent en texte) ; null attendu = null obtenu
const proche = (obtenu, attendu, libelle, tol = 1e-6) => {
  const n = obtenu === null || obtenu === undefined ? null : Number(obtenu)
  verifier(attendu === null ? n === null : n !== null && Math.abs(n - attendu) <= tol, libelle, { obtenu, attendu })
}

// ---- 1. Base : seulement les tables et la fonction nécessaires, extraites de schema.sql ----
const tables = ['channels', 'daily_streamer_rollup', 'daily_overlap_matrix', 'daily_switches_rollup', 'daily_hll', 'daily_coverage', 'lives', 'raid_events', 'raid_bilan']
const ddl = []
for (const t of tables) {
  const m = schema.match(new RegExp(`create table if not exists ${t} \\([\\s\\S]*?\\n\\);`))
  if (!m) throw new Error(`table ${t} introuvable dans schema.sql`)
  ddl.push(m[0])
}
ddl.push(...schema.match(/^alter table daily_streamer_rollup add column if not exists [^;]*;/gm)) // leavers, live_*, kind_*, mod_*, ev_*
{
  const debut = schema.indexOf('create or replace function hll_card(')
  ddl.push(schema.slice(debut, schema.indexOf('$$;', schema.indexOf('$$', debut) + 2) + 3))
}
const db = new PGlite()
await db.exec(ddl.join('\n'))
let cible = db // base interrogée (le jeu B de la preuve d'équivalence en change)
const lignes = async (sql, params) => (await cible.query(sql, params)).rows
const ms = async (local) => Number((await lignes(`select (extract(epoch from ($1::timestamp at time zone 'Europe/Paris'))*1000)::bigint as t`, [local]))[0].t)

// ---- 2. Requêtes de référence : une par bloc « -- @@ identifiant » ----
const blocs = {}
for (const morceau of reference.split(/^-- @@ /m).slice(1)) blocs[morceau.slice(0, morceau.indexOf('\n')).trim()] = morceau.slice(morceau.indexOf('\n') + 1)
const run = async (id, surcharges = {}) => {
  let sql = blocs[id]
  if (!sql) throw new Error(`requête ${id} absente de metriques-reference.sql`)
  // la ligne « with params as (select <valeur> as <nom>, ...), -- PARAMS » : on remplace la valeur de chaque paramètre cité
  sql = sql.replace(/^(with params as \(select )(.*)(\), -- PARAMS)$/m, (_, avant, corps, apres) => avant + corps.replace(/('[^']*'|[\w.]+)(::\w+)? as (\w+)/g, (tout, val, cast, nom) =>
    nom in surcharges ? `${typeof surcharges[nom] === 'string' ? `'${surcharges[nom]}'` : surcharges[nom]}${cast || ''} as ${nom}` : tout) + apres)
  for (const nom of Object.keys(surcharges)) if (!new RegExp(`as ${nom}\\b`).test(sql)) throw new Error(`${id} : le paramètre ${nom} n'existe pas`)
  return lignes(sql)
}
const une = async (id, surcharges) => { const r = await run(id, surcharges); if (r.length !== 1) throw new Error(`${id} : ${r.length} lignes au lieu d'une`); return r[0] }
// paramètres communs
const F = { d0: '2026-12-01', d1: '2026-12-07', cp_avant: '2026-12-05' }
const F3 = { ...F, jours_min: 3 } // P2 et F2 : le test abaisse le seuil par défaut (7 journées) à 3

// ---- 3. Données d'essai ----
const H = 3600000
for (const c of ['a', 'b', 'c']) await db.query(`insert into channels (c, added) values ($1, $2)`, ['chaine_' + c, await ms('2026-11-20 00:00:00')])
await db.query(`insert into channels (c, added) values ('chaine_d', $1), ('chaine_e', $2)`, [await ms('2026-12-03 12:00:00'), await ms('2026-11-20 00:00:00')])
const C = (x) => 'chaine_' + x
const J = (n) => `2026-12-0${n}`

// rollup : [chaîne, jour, uc, tm, peak, avg, live_snaps, live_vsum, live_min, live_writers]
const ru = [
  ['a', 1, 50, 500, 150, 100, 60, 6000, 120, 600], ['a', 2, 40, 300, 120, 80, 30, 2400, 60, 300], ['a', 3, 60, 480, 140, 100, 60, 6000, 120, 480],
  ['a', 4, 80, 640, 200, 120, 60, 7200, 120, 960], ['a', 5, 100, 1000, 250, 150, 60, 9000, 120, 1200], ['a', 6, 100, 700, 180, 100, 60, 6000, 120, 1200],
  ['a', 7, 120, 960, 300, 200, 90, 18000, 180, 1800],
  // b : pic = moyenne + 20, live_* inconnus (null)
  ['b', 1, 30, 150, 70, 50], ['b', 2, 30, 150, 80, 60], ['b', 3, 40, 200, 90, 70], ['b', 4, 40, 200, 100, 80], ['b', 5, 50, 250, 110, 90], ['b', 6, 60, 300, 120, 100], ['b', 7, 60, 300, 130, 110],
  // c : aucun live (moyenne 0), live_* à zéro ; pas de ligne le 01 et le 02/12
  ['c', 3, 30, 90, 0, 0, 0, 0, 0, 0], ['c', 4, 30, 60, 0, 0, 0, 0, 0, 0], ['c', 5, 8, 40, 0, 0, 0, 0, 0, 0], ['c', 6, 20, 100, 0, 0, 0, 0, 0, 0], ['c', 7, 20, 50, 0, 0, 0, 0, 0, 0],
  // d : ajoutée le 03/12 à 12:00 ; pic 60, moyenne 40
  ['d', 3, 25, 100, 60, 40], ['d', 4, 25, 100, 60, 40], ['d', 5, 30, 150, 60, 40], ['d', 6, 30, 150, 60, 40], ['d', 7, 30, 150, 60, 40],
  // e : une journée, 8 minutes de live seulement
  ['e', 3, 12, 30, 8, 5, 4, 20, 8, 16],
]
for (const [c, j, uc, tm, peak, avg, ls, lv, lm, lw] of ru)
  await db.query(`insert into daily_streamer_rollup (d, c, unique_chatters, total_messages, peak_viewers, avg_viewers, live_snaps, live_vsum, live_min, live_writers) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [J(j), C(c), uc, tm, peak, avg, ls ?? null, lv ?? null, lm ?? null, lw ?? null])

// couverture d'écoute (secondes écoutées du jour de Paris, 86 400 s) ; d : du 03/12 à 12:00, 43 200 s possibles
const cv = [
  ['a', 1, 86400], ['a', 2, 51840], ['a', 3, 77760], ['a', 4, 86400], ['a', 5, 86400], ['a', 6, 86400], ['a', 7, 86400],           // 51 840 = 60 % ; 77 760 = 90 %
  ...[1, 2, 3, 4, 5, 6, 7].map((j) => ['b', j, 86400]),
  ['c', 1, 86400], ['c', 2, 86400], ['c', 3, 86400], ['c', 4, 82080], ['c', 5, 81994], ['c', 6, 69120], ['c', 7, 69034],            // 95 % ; 94,901 % ; 80 % ; 79,900 %
  ['d', 3, 39600], ['d', 4, 86400], ['d', 5, 86400], ['d', 6, 86400], ['d', 7, 86400],                                              // 39 600 ÷ 43 200 = 91,67 %
  ['e', 3, 86400],
]
for (const [c, j, s] of cv) await db.query(`insert into daily_coverage (d, c, listened_s, periods) values ($1,$2,$3,1)`, [J(j), C(c), s])

// matrice : [a, b, jour, communs] ; a_only et b_only se déduisent des viewers actifs du jour (ils se lisent dans le rollup ci-dessus)
const ucDe = (c, j) => ru.find((r) => r[0] === c && r[1] === j)[2]
const mx = [
  ['a', 'b', 1, 20], ['a', 'b', 2, 15], ['a', 'b', 3, 12], ['a', 'b', 4, 30], ['a', 'b', 5, 10], ['a', 'b', 6, 21], ['a', 'b', 7, 24],
  ['a', 'c', 3, 20], ['a', 'c', 4, 25], ['a', 'c', 5, 4], ['a', 'c', 6, 15], ['a', 'c', 7, 10],
  ['a', 'd', 3, 5], ['a', 'd', 4, 8], ['a', 'd', 5, 12], ['a', 'd', 6, 10], ['a', 'd', 7, 20],
  ['b', 'c', 3, 22], ['b', 'c', 4, 24], ['b', 'c', 5, 5], ['b', 'c', 6, 18], ['b', 'c', 7, 5],
  ['b', 'd', 3, 3], ['b', 'd', 4, 5], ['b', 'd', 5, 6], ['b', 'd', 6, 15], ['b', 'd', 7, 9],
]
for (const [a, b, j, sh] of mx) {
  verifier(sh <= Math.min(ucDe(a, j), ucDe(b, j)), `jeu d'essai : communs ${a}-${b} le ${j} <= le plus petit des actifs`)
  await db.query(`insert into daily_overlap_matrix (d, a, b, shared_viewers, a_only, b_only) values ($1,$2,$3,$4,$5,$6)`, [J(j), C(a), C(b), sh, ucDe(a, j) - sh, ucDe(b, j) - sh])
}

// passages : [de, vers, jour, viewers, passages, dont raid]
const sw = [
  ['a', 'b', 1, 1000, 1000, 0], ['a', 'b', 2, 1000, 1000, 0], ['a', 'b', 3, 10, 14, 0], ['a', 'b', 4, 30, 40, 0], ['a', 'b', 5, 8, 9, 0], ['a', 'b', 6, 12, 15, 4], ['a', 'b', 7, 20, 25, 0],
  ['b', 'a', 3, 5, 6, 0], ['b', 'a', 4, 10, 12, 0], ['b', 'a', 5, 8, 8, 0], ['b', 'a', 6, 6, 7, 0], ['b', 'a', 7, 10, 11, 0],
  ['a', 'c', 1, 500, 500, 0], ['a', 'c', 3, 10, 12, 4], ['a', 'c', 4, 20, 25, 0], ['a', 'c', 5, 5, 6, 0], ['a', 'c', 6, 5, 6, 6], ['a', 'c', 7, 100, 100, 0],
  ['a', 'd', 3, 2, 2, 0], ['d', 'a', 3, 3, 3, 0],
  ['b', 'c', 3, 6, 7, 0], ['c', 'b', 3, 5, 6, 0],
]
for (const [a, b, j, v, s, r] of sw)
  await db.query(`insert into daily_switches_rollup (d, a, b, viewers, switches, organic_switch_count, raid_switch_count) values ($1,$2,$3,$4,$5,$6,$7)`, [J(j), C(a), C(b), v, s, s - r, r])

// esquisses : un registre à 1 par « personne » ; plages de registres [debut, fin[
const regs = (...plages) => {
  const o = Buffer.alloc(2048)
  for (const [x, y] of plages) for (let i = x; i < y; i++) o[i] = 1
  return o
}
const hl = [
  ['a', 1, [1000, 1100]], ['a', 2, [1000, 1100]],                     // journées écartées : plages disjointes, elles feraient monter U si elles comptaient
  ['a', 3, [0, 50]], ['a', 4, [25, 105]], ['a', 5, [50, 150]], ['a', 6, [100, 200]], ['a', 7, [150, 270]],
  ['c', 3, [300, 320]], ['c', 4, [300, 320]], ['c', 5, [300, 320]], ['c', 6, [300, 320]], ['c', 7, [300, 320]],
]
for (const [c, j, pl] of hl) await db.query(`insert into daily_hll (d, c, regs) values ($1,$2,$3)`, [J(j), C(c), regs(pl)])

// lives de a : [début local, fin local, fin observée]
const lv = [
  ['2026-12-01 20:00:00', '2026-12-02 01:00:00', true],   // 5 h, commence le 01/12 (journée marquée : gardée)
  ['2026-12-02 10:00:00', '2026-12-02 20:00:00', true],   // 10 h, 02/12 : couverture 60 %, écartée
  ['2026-12-03 20:00:00', '2026-12-03 22:00:00', true],   // 2 h
  ['2026-12-04 20:00:00', '2026-12-04 23:30:00', true],   // 3,5 h
  ['2026-12-05 21:00:00', '2026-12-06 01:00:00', false],  // 4 h, finit le lendemain, fin non observée
  ['2026-12-07 18:00:00', '2026-12-07 20:00:00', true],   // 2 h
  ['2026-12-07 21:00:00', '2026-12-07 22:00:00', true],   // 1 h (coupure : deux lives le même jour)
]
for (const [s, e, ek] of lv)
  await db.query(`insert into lives (c, s, e, n, vsum, avg_v, peak, peak_at, min_v, games, start_known, end_known) values ($1,$2,$3,10,1000,100,150,$2,90,'{x}',true,$4)`, [C('a'), await ms(s), await ms(e), ek])

// raids : [de, vers, heure locale] ; « externe » n'est pas dans channels
const ra = [
  ['b', 'a', '2026-12-03 21:00:00'], ['b', 'a', '2026-12-03 21:00:30'],                  // le second : doublon à 30 s, écarté
  ['a', 'b', '2026-12-04 20:00:00'],
  ['c', 'a', '2026-12-05 19:00:00'], ['d', 'a', '2026-12-05 19:00:00'], ['externe', 'a', '2026-12-06 19:00:00'],
  ['a', 'c', '2026-12-07 10:00:00'],                                                       // reçu par c le 07/12 : couverture 79,9 %, écarté
  ['b', 'a', '2026-12-02 18:00:00'],                                                       // reçu par a le 02/12 : couverture 60 %, écarté
  ['a', 'b', '2026-12-06 20:00:00'], ['a', 'b', '2026-12-06 20:00:50'], ['a', 'b', '2026-12-06 20:01:40'], // 50 s, puis 50 s après le précédent (écarté lui aussi) : un seul raid
  ['d', 'b', '2026-12-04 22:00:00'], ['b', 'd', '2026-12-05 22:00:00'],
]
for (const [de, vers, t] of ra) await db.query(`insert into raid_events (ts, from_channel, to_channel, viewers, unique_raiders) values ($1,$2,$3,40,1)`, [await ms(t), de === 'externe' ? de : C(de), C(vers)])

// bilans de raid reçus par a : [de, heure, état, avant, pic10, v30, autres raids, lisible]
const bi = [
  ['b', '2026-12-03 21:00:00', 'complet', 100, 150, 120, 0, true], ['b', '2026-12-03 21:00:30', 'complet', 100, 150, 120, 0, true], // doublon écarté
  ['c', '2026-12-04 20:00:00', 'complet', 200, 220, 160, 0, false],
  ['d', '2026-12-05 19:00:00', 'complet', 100, 130, 130, 1, false],           // autre raid dans la fenêtre : pas isolé
  ['b', '2026-12-06 20:00:00', 'live_coupe', 100, null, null, 0, false],      // incomplet
  ['b', '2026-12-06 22:00:00', 'complet', 0, 30, 10, 0, false],               // moyenne avant = 0 : division par zéro
  ['c', '2026-12-07 18:00:00', 'complet', 50, 90, 75, 0, true],
  ['b', '2026-12-02 18:00:00', 'complet', 80, 100, 88, 0, false],             // 02/12 : les marques de journée ne s'appliquent pas à un bilan
]
for (const [de, t, etat, av, p10, v30, au, li] of bi)
  await db.query(`insert into raid_bilan (ts, from_channel, to_channel, viewers, etat, nb_avant, nb_apres, avant, pic10, v30, autres_raids, temoins, lisible) values ($1,$2,$3,50,$4,7,14,$5,$6,$7,$8,40,$9)`,
    [await ms(t), C(de), C('a'), etat, av, p10, v30, au, li])


// ---- suite : contrôle des essais de robustesse contre les références ----
const blocsE = {}
for (const morceau of essais.split(/^-- @@ /m).slice(1)) blocsE[morceau.slice(0, morceau.indexOf('\n')).trim()] = morceau.slice(morceau.indexOf('\n') + 1)
const runE = async (id, s = {}) => {
  let sql = blocsE[id]
  if (!sql) throw new Error('bloc absent ' + id)
  sql = sql.replace(/^(with params as \(select )(.*)(\), -- PARAMS)$/m, (_, a, corps, z) => a + corps.replace(/('[^']*'|[\w.]+)(::\w+)? as (\w+)/g, (tout, val, cast, nom) =>
    nom in s ? `${typeof s[nom] === 'string' ? `'${s[nom]}'` : s[nom]}${cast || ''} as ${nom}` : tout) + z)
  for (const nom of Object.keys(s)) if (!new RegExp(`as ${nom}\\b`).test(sql)) throw new Error(`${id} : paramètre ${nom} inconnu`)
  return lignes(sql)
}
const P = { d0: '2026-12-01', d1: '2026-12-07', cp_avant: '2026-12-05', epreuve: 'ref', taille: 7, pas: 1 }
const N = (x) => (x === null || x === undefined ? null : Number(x))
const trouver = (rows, c, vid = 'ref', extra = () => true) => rows.find((r) => (r.c === C(c) || c === null) && r.vid === vid && extra(r))

const eP1 = await runE('P1', P), eP2 = await runE('P2', P), eP3 = await runE('P3', P), eF2 = await runE('F2', P), eC5 = await runE('C5', P)
for (const c of ['a', 'b', 'c', 'd', 'e']) {
  const r1 = await une('P1', { c: C(c), ...F }), e1 = trouver(eP1, c)
  if (N(r1.n_jours) === 0) verifier(!e1, `P1 ${c} : pas de ligne sans journée`)
  else { egal(N(e1.n_jours), N(r1.n_jours), `P1 ${c} n_jours`); if (r1.p1 !== null) proche(e1.p1, N(r1.p1), `P1 ${c} p1`, 1e-6) }
  const r2 = await une('P2', { c: C(c), ...F3 }), e2 = trouver(eP2, c)
  if (N(r2.n_jours) === 0) verifier(!e2, `P2 ${c} : pas de ligne`)
  else { egal(N(e2.n_jours), N(r2.n_jours), `P2 ${c} n_jours`); proche(e2.p2, N(r2.p2) ?? N(e2.p2), `P2 ${c} p2`) }
  const r3 = await une('P3', { c: C(c), ...F }), e3 = trouver(eP3, c)
  if (N(r3.n_jours) === 0) verifier(!e3, `P3 ${c} : pas de ligne`)
  else { egal(N(e3.n_jours), N(r3.n_jours), `P3 ${c} n_jours`); if (r3.p3 !== null) proche(e3.p3, N(r3.p3), `P3 ${c} p3`, 1e-6); egal(N(e3.uniques_estimes), N(r3.uniques_estimes), `P3 ${c} U`) }
  const rf = await une('F2', { c: C(c), ...F3 }), ef = trouver(eF2, c)
  if (N(rf.n_jours) === 0) verifier(!ef, `F2 ${c} : pas de ligne`)
  else { egal(N(ef.n_jours), N(rf.n_jours), `F2 ${c} n_jours`); if (rf.f2 !== null) { proche(ef.f2, N(rf.f2), `F2 ${c} f2`, 1e-6); proche(ef.f2_norm, N(rf.f2_norm), `F2 ${c} f2n`, 1e-6) } }
  const r5 = await une('C5', { c: C(c), ...F }), e5 = trouver(eC5, c)
  if (N(r5.n_jours) === 0) verifier(!e5, `C5 ${c} : pas de ligne`)
  else { egal(N(e5.n_jours), N(r5.n_jours), `C5 ${c} n_jours`); proche(e5.heures, N(r5.heures), `C5 ${c} heures`, 1e-6); egal(N(e5.n_lives), N(r5.n_lives), `C5 ${c} lives`) }
}

// S1, S5 : paires
const eS1 = await runE('S1', P), eS5 = await runE('S5', P)
const pairesTest = [['a', 'b'], ['a', 'c'], ['b', 'c'], ['a', 'd'], ['b', 'd']]
for (const [x, y] of pairesTest) {
  const r = await une('S1', { ca: C(x), cb: C(y), ...F3 }), e = eS1.find((q) => q.a === C(x) && q.b === C(y) && q.vid === 'ref')
  if (N(r.n_jours) === 0) verifier(!e, `S1 ${x}-${y} : pas de ligne`)
  else { egal(N(e.n_jours), N(r.n_jours), `S1 ${x}-${y} n_jours`); proche(e.part_mediane, N(r.part_mediane), `S1 ${x}-${y} médiane`, 1e-6); egal(N(e.communs_mediane), N(r.communs_mediane), `S1 ${x}-${y} communs`) }
  const s = await une('S5', { ca: C(x), cb: C(y), ...F, volume_min: 1 }), es = eS5.find((q) => q.a === C(x) && q.b === C(y) && q.vid === 'ref')
  if (!es) { verifier(N(s.n_jours) === 0, `S5 ${x}-${y} : ligne attendue`, s) }
  else { egal(N(es.n_jours), N(s.n_jours), `S5 ${x}-${y} n_jours`); egal(N(es.f_ab), N(s.f_ab), `S5 ${x}-${y} f_ab`); egal(N(es.f_ba), N(s.f_ba), `S5 ${x}-${y} f_ba`); proche(es.indice, N(s.indice), `S5 ${x}-${y} indice`, 1e-6) }
}
// variantes cpp (paire) = exclure_cp de S1 et S5
{
  const j = await runE('S1', { ...P, epreuve: 'jours' }), jj = await runE('S5', { ...P, epreuve: 'jours' })
  for (const [x, y] of pairesTest) {
    const r = await une('S1', { ca: C(x), cb: C(y), ...F3, exclure_cp: true }), e = j.find((q) => q.a === C(x) && q.b === C(y) && q.vid === 'cpp')
    if (N(r.n_jours) === 0) verifier(!e, `S1 cpp ${x}-${y} : pas de ligne`)
    else { egal(N(e.n_jours), N(r.n_jours), `S1 cpp ${x}-${y} n_jours`); if (r.part_mediane !== null) proche(e.part_mediane, N(r.part_mediane), `S1 cpp ${x}-${y} médiane`, 1e-6) }
    const s = await une('S5', { ca: C(x), cb: C(y), ...F, volume_min: 1, exclure_cp: true }), es = jj.find((q) => q.a === C(x) && q.b === C(y) && q.vid === 'cpp')
    if (!es) verifier(N(s.n_jours) === 0, `S5 cpp ${x}-${y} : ligne attendue`)
    else { egal(N(es.n_jours), N(s.n_jours), `S5 cpp ${x}-${y} n_jours`); egal(N(es.f_ab), N(s.f_ab), `S5 cpp ${x}-${y} f_ab`) }
  }
}
// S3 et S2
{
  const e3 = await runE('S3', { ...P, jmin: 3 })
  const r3 = await run('S3', F3), r2 = await une('S2', { ...F3, jours_min: 3 })
  egal(e3.filter((r) => r.vid === 'ref').map((r) => `${r.c}:${r.degre}`).sort(), r3.map((r) => `${r.c}:${r.degre}`).sort(), 'S3 degrés = référence')
  const t = e3.find((r) => r.vid === 'ref')
  proche(Number(t.n_solides) / (Number(t.n_chaines) * (Number(t.n_chaines) - 1) / 2), N(r2.densite), 'S2 densité = Σ solides ÷ C(N,2)', 1e-6)
  const sj = await runE('S3', { ...P, jmin: 3, epreuve: 'jours' })
  const r3c = await run('S3', { ...F3, exclure_cp: true })
  egal(sj.filter((r) => r.vid === 'cpp').map((r) => `${r.c}:${r.degre}`).sort(), r3c.map((r) => `${r.c}:${r.degre}`).sort(), 'S3 cpp = référence exclure_cp')
}
// C1, C2 : fenêtre qui finit à d1 (n = 3 : début le 02/12)
{
  const e1 = await runE('C1', { ...P, taille: 3 }), e2 = await runE('C2', { ...P, taille: 3 })
  for (const c of ['a', 'b', 'c', 'd']) {
    const r = await une('C1', { c: C(c), d1: '2026-12-07', n: 3, jours_min: 1 }), e = e1.find((q) => q.c === C(c) && q.vid === 'ref' && q.w0 === '2026-12-02')
    if (r.c1_moyenne === null) verifier(!e || e.c1_moyenne === null, `C1 ${c} : sans valeur`)
    else { egal([N(e.n_a), N(e.n_b)], [N(r.n_a), N(r.n_b)], `C1 ${c} n`); proche(e.c1_moyenne, N(r.c1_moyenne), `C1 ${c} moyenne`, 1e-6); proche(e.c1_pic, N(r.c1_pic), `C1 ${c} pic`, 1e-6) }
    const q = await une('C2', { c: C(c), d1: '2026-12-07', n: 3, jours_min: 1, exclure_cp: false, cp_avant: '2026-12-05' }), f = e2.find((x) => x.c === C(c) && x.vid === 'ref' && x.w0 === '2026-12-02')
    if (q.c2 === null) verifier(!f || f.c2 === null, `C2 ${c} : sans valeur`)
    else { egal([N(f.n_a), N(f.n_b)], [N(q.n_a), N(q.n_b)], `C2 ${c} n`); proche(f.c2, N(q.c2), `C2 ${c} valeur`, 1e-6) }
  }
}
// I1, I1r, I2 : une fenêtre = la période
{
  const e1 = await runE('I1', P), e1r = await runE('I1r', P), e2 = await runE('I2', P)
  for (const c of ['a', 'b', 'c', 'd']) {
    const r = await une('I1', { c: C(c), ...F, n_min: 1 }), e = e1.find((q) => q.c === C(c) && q.vid === 'ref')
    if (N(r.n_raids_recus) === 0) verifier(!e, `I1 ${c} : pas de ligne`)
    else egal([N(e.n_raids_recus), N(e.n_partenaires), N(e.n_reciproques)], [N(r.n_raids_recus), N(r.n_partenaires), N(r.n_reciproques)], `I1 ${c}`)
    const b = await une('I2', { c: C(c), d0: F.d0, d1: F.d1, n_min: 1 }), f = e2.find((q) => q.c === C(c) && q.vid === 'ref')
    if (N(b.n_bilans) === 0) verifier(!f, `I2 ${c} : pas de ligne`)
    else { egal([N(f.n_bilans), N(f.n_complets), N(f.n_lisibles), N(f.n_isoles), N(f.n_exploitables)], [N(b.n_bilans), N(b.n_complets), N(b.n_lisibles), N(b.n_isoles), N(b.n_exploitables)], `I2 ${c}`); proche(f.tenue30_mediane, N(b.tenue30_mediane), `I2 ${c} médiane`, 1e-6) }
  }
  const rr = await une('I1r', { ...F, n_min: 1 }), er = e1r.find((q) => q.vid === 'ref')
  egal([N(er.n_paires), N(er.n_reciproques)], [N(rr.n_paires), N(rr.n_reciproques)], 'I1r')
  const d = await runE('I2d', { d0: '2026-12-01', d1: '2026-12-07' })
  egal(d.filter((x) => x.ok60 === true).length, N((await une('I2', { c: C('a'), d0: F.d0, d1: F.d1, n_min: 1 })).n_exploitables), 'I2d : nombre de raids exploitables de a (avec doublons écartés)')
}
// variantes : effets attendus sur le jeu d'essai
{
  const s = await runE('P2', { ...P, epreuve: 'seuil' }), j = await runE('P2', { ...P, epreuve: 'jours' })
  const nj = (rows, c, vid) => N(rows.find((r) => r.c === C(c) && r.vid === vid)?.n_jours)
  egal(nj(s, 'c', 'ref') + 1, nj(s, 'c', 'couv-'), 'P2 c : couv- (70 %) reprend le 07/12 à 79,9 %')
  egal(nj(s, 'c', 'ref') - 1, nj(s, 'c', 'couv+'), 'P2 c : couv+ (90 %) retire le 05/12 (94,9 % est gardé, 80 % non) ...', )
  egal(nj(j, 'a', 'ref') + 1, nj(j, 'a', 'man'), 'P2 a : man inverse reprend le 01/12 marqué')
  egal(nj(j, 'a', 'ref') - 2, nj(j, 'a', 'cpx'), 'P2 a : cpx écarte le 03 et le 04/12')
  }
// épreuve fen : tailles 5, 7, 10 ; lots
{
  const f = await runE('P2', { ...P, epreuve: 'fen', pas: 1 })
  egal([...new Set(f.map((r) => Number(r.taille)))].sort((a, b) => a - b), [5, 7], 'fen : tailles présentes (10 jours > 7 jours de données)')
  const l0 = await runE('P2', { ...P, epreuve: 'fen', pas: 1, nb_lots: 2, lot: 0 }), l1 = await runE('P2', { ...P, epreuve: 'fen', pas: 1, nb_lots: 2, lot: 1 })
  egal(l0.length + l1.length, f.length, 'lots : l\'union des deux lots donne toutes les lignes')
  const st = await runE('S4_STRATES', { cp_avant: '2026-12-05' })
  egal(st.map((r) => `${r.c.slice(-1)}:${r.tercile}`), ['a:3', 'b:2', 'c:1', 'd:1'], 'strates : chaînes à au moins 3 journées, ntile 3 (a, b, c, d ; e n\'a qu\'une journée)')
}
// fumée : tous les blocs, les trois épreuves
for (const id of ['P1','P2','P3','F2','S1','S5','S3','C1','C2','C5','I1','I1r','I2']) for (const ep of ['fen','seuil','jours']) {
  const extra = ['C1','C2'].includes(id) ? { taille: 3 } : (id === 'S3' ? { jmin: 2 } : {})
  try { const r = await runE(id, { ...P, epreuve: ep, pas: 1, ...extra }); verifier(r.length > 0 || (['C1','C2'].includes(id) && ep === 'fen'), `fumée ${id} ${ep} : lignes (C1 et C2 en fen : aucune fenêtre de 10 jours ou plus sur 7 journées d'essai)`, r.length); } catch (e) { verifier(false, `fumée ${id} ${ep} : erreur ${e.message}`) }
}

// =====================================================================================================================================
// PREUVE D'ÉQUIVALENCE des blocs agrégés (<ID>_AGG) : pour chaque métrique, les statistiques calculées EN SQL (lignes agrégées) sont égales
// (tolérance 1e-9) à celles que analyse-robustesse.mjs calcule à partir des LIGNES BRUTES du même jeu : on compare, épreuve par épreuve, l'objet
// que rend la fonction « brute » (eFen, eOrdre, eVariantes, eDispo, eTaille, eRetrait) à celui que rend la lecture des lignes agrégées (aggFen, ...).
// A. jeu d'essai de test-definitions (5 chaînes, 7 jours) : seuils d'effectifs abaissés (JS et paramètres SQL) pour que les statistiques existent.
// B. jeu généré (45 chaînes, 18 jours du 23/11 au 10/12, égalités, journées lacunaires et marquées, paires en chat partagé, raids) : seuils du §12.3 intacts,
//    y compris le recouvrement du top 10, les strates de taille et E-retrait.
// =====================================================================================================================================
const egalTol = (a, b, tol = 1e-9) => {
  if (a === b) return true
  if (a === null || a === undefined || b === null || b === undefined) return (a ?? null) === (b ?? null)
  if (typeof a === 'number' && typeof b === 'number') return Number.isNaN(a) && Number.isNaN(b) ? true : Math.abs(a - b) <= tol
  if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => egalTol(x, b[i], tol))
  if (typeof a === 'object' && typeof b === 'object') { const ks = new Set([...Object.keys(a), ...Object.keys(b)]); return [...ks].every((k) => egalTol(a[k], b[k], tol)) }
  return false
}
const comparer = (a, b, libelle) => verifier(egalTol(a, b), libelle, { brut: a, agrege: b })
const mettreAbaisse = (surcharge) => { const sauve = { ...A.EFF }; Object.assign(A.EFF, surcharge); return () => Object.assign(A.EFF, sauve) }
let nCompare = { fen: 0, ordre: 0, top: 0, signe: 0, variantes: 0, dispo: 0, taille: 0, retrait: 0 }

async function equivalence(etiquette, P, modeFen, ids, avecTaille) {
  const sortie = {}
  const run3 = async (bloc, extra = {}) => {
    const out = []
    for (const ep of ['fen', 'seuil', 'jours']) out.push(...await runE(bloc, { ...P, epreuve: ep, ...(ep === 'fen' ? modeFen.fen : modeFen.autres), ...extra }))
    return out
  }
  const metriques = ids
  const brut = { schema: 'resultats-s4/1', requetes: {} }, agrege = { schema: 'resultats-s4/2', requetes: {} }
  const extraDe = (id) => (id === 'S3' ? modeFen.s3 || {} : {})
  for (const id of metriques) {
    for (const bloc of (id === 'I1' ? ['I1', 'I1r'] : [id])) brut.requetes[bloc] = { lignes: await run3(bloc, extraDe(id)) }
    agrege.requetes[`${id}_AGG`] = { lignes: await run3(`${id}_AGG`, extraDe(id)) }
  }
  sortie.brut = brut; sortie.agrege = agrege
  if (avecTaille) console.log('  [info jeu généré] lignes agrégées par bloc (fen + seuil + jours) :', metriques.map((id) => `${id}=${agrege.requetes[`${id}_AGG`].lignes.length}`).join(' '))
  if (avecTaille) brut.requetes.S4_STRATES = { lignes: await runE('S4_STRATES', { d0: P.d0, d1: P.d1, cp_avant: P.cp_avant }) }
  const st = avecTaille ? A.strates(brut) : null
  for (const id of metriques) {
    const M = A.METRIQUES[id], type = M.ordre ? 'C' : 'N'
    for (const serie of M.series) {
      const rows = A.lignesDeSerie(brut, serie), agg = A.lignesAgg(agrege, serie)
      const tailles = [...new Set(rows.filter((c) => c.ep === 'fen').map((c) => c.taille))]
      for (const t of (tailles.length ? tailles : [modeFen.fen.taille_fen || 7])) {
        const f1 = A.eFen(serie, rows, t), f2 = A.aggFen(serie, agg, t)
        comparer(f1, f2, `${etiquette} ${id}/${serie.id} E-fen ${t} j`); if (f1.evaluable) nCompare.fen++
        if (M.ordre) {
          const o1 = A.eOrdre(serie, rows, t), o2 = A.aggOrdre(serie, agg, t)
          comparer(o1, o2, `${etiquette} ${id}/${serie.id} E-ordre ${t} j`); if (o1.rho !== null && o1.rho !== undefined) nCompare.ordre++
          if (o1.top !== null && o1.top !== undefined) nCompare.top++
          if (o1.signe !== null && o1.signe !== undefined) nCompare.signe++
        }
      }
      for (const ep of ['seuil', 'jours']) {
        const v1 = A.eVariantes(serie, rows, ep, type), v2 = A.aggVariantes(serie, agg, ep, type)
        const tri = (l) => [...l].sort((x, y) => x.dim.localeCompare(y.dim)).map((d) => ({ ...d, variantes: [...d.variantes].sort((x, y) => x.vid.localeCompare(y.vid)) }))
        comparer(tri(v1), tri(v2), `${etiquette} ${id}/${serie.id} E-${ep} (valeur, ordre, cellules perdues)`); nCompare.variantes += v1.reduce((n, d) => n + d.variantes.filter((x) => x.ecart !== null).length, 0)
      }
      const d1 = A.eDispo(serie, rows), refN = rows.filter((c) => c.ep === 'seuil' && c.vid === 'ref' && c.v !== null).length
      const d2 = A.aggDispo(agg)
      const triD = (l) => [...l].sort((x, y) => x.nom.localeCompare(y.nom))
      comparer(refN ? triD(d1) : [], triD(d2), `${etiquette} ${id}/${serie.id} E-dispo`); nCompare.dispo += d2.length
      if (avecTaille && M.taille) {
        const bornesRows = agrege.requetes[`${id}_AGG`].lignes.filter((r) => r.mesure === 'strate')
        const bornes = [1, 2, 3].map((t) => { const r = bornesRows.find((x) => A.num(x.strate) === t); return r ? [A.num(r.borne_min), A.num(r.borne_max)] : null })
        const e1 = A.eTaille(serie, rows, st, M.type === 'CN' && M.ordre ? 'C' : 'N'), e2 = A.aggTaille(serie, agg, bornes, M.type === 'CN' && M.ordre ? 'C' : 'N')
        // la médiane de la valeur par strate n'est qu'une lecture : comparée seulement quand la ligne agrégée la porte
        const sansMed = (e) => ({ ...e, ratioMed: undefined, terciles: (e.terciles || []).map((t) => ({ ...t, mediane: undefined })) })
        comparer(sansMed(e1), sansMed(e2), `${etiquette} ${id}/${serie.id} E-taille (strates)`); if (e1.terciles) nCompare.taille++
        for (const t of [1, 2, 3]) { const m = agg.find((r) => r.mesure === 'fen' && A.num(r.strate) === t && A.num(r.taille) === 7 && r.mediane_valeur !== null); if (m) comparer(e1.terciles[t - 1].mediane, A.num(m.mediane_valeur), `${etiquette} ${id}/${serie.id} médiane de la strate ${t}`) }
      }
    }
  }
  return sortie
}


// ---- blocs « tout » : <ID>_TOUT (une exécution) doit rendre exactement les lignes des exécutions séparées <ID>_AGG (fen, seuil, jours) concaténées ----
const cleLigne = (r) => [r.mesure, r.serie, r.epreuve, r.taille, r.strate, r.vid, r.reglage].map((x) => (x === null || x === undefined ? '' : String(x).padStart(6, '0'))).join('|')
async function toutEquiv(etiquette, P, effectifs) {
  const plan = [['I2', 2, 3, ['I2_TOUT']], ['I1', 2, 3, ['I1_TOUT']], ['C5', 2, 3, ['C5_TOUT']], ['P1', 2, 3, ['P1_TOUT']], ['P2', 2, 3, ['P2_TOUT']], ['C1', 1, 1, ['C1_TOUT']], ['C2', 1, 1, ['C2_TOUT']],
    ['S1', 2, 3, ['S1_TOUT']], ['S5', 2, 3, ['S5_TOUT']], ['S3', 3, 3, ['S3_TOUT_1', 'S3_TOUT_2']]]
  for (const [id, pas, pasSj, touts] of plan) {
    const base = { d0: P.d0, d1: P.d1, cp_avant: P.cp_avant, ...effectifs }
    const sep = [...await runE(id + '_AGG', { ...base, epreuve: 'fen', pas }), ...await runE(id + '_AGG', { ...base, epreuve: 'seuil', taille: 7, pas: pasSj }), ...await runE(id + '_AGG', { ...base, epreuve: 'jours', taille: 7, pas: pasSj })]
    const tout = []
    for (const b of touts) tout.push(...await runE(b, { ...base, pas, pas_sj: pasSj }))
    const tri = (l) => [...l].sort((x, y) => (cleLigne(x) < cleLigne(y) ? -1 : cleLigne(x) > cleLigne(y) ? 1 : 0))
    verifier(sep.length === tout.length, `${etiquette} ${touts.join('+')} : même nombre de lignes que les exécutions séparées`, { separees: sep.length, tout: tout.length })
    const a = tri(sep), b = tri(tout)
    verifier(a.length === b.length && a.every((r, i) => egalTol(r, b[i])), `${etiquette} ${touts.join('+')} : lignes identiques (1e-9) à ${id}_AGG fen + seuil + jours`, a.find((r, i) => !b[i] || !egalTol(r, b[i])))
    nTout.lignes += tout.length; nTout.blocs++; if (etiquette === 'B') console.log(`  [info jeu généré] ${touts.join('+')} : ${tout.length} lignes`)
  }
}
const nTout = { lignes: 0, blocs: 0 }

// ---- A. jeu d'essai de test-definitions, seuils d'effectifs abaissés ----
{
  const retablir = mettreAbaisse({ fenUnites: 1, fenUnitesTercile: 1, fenPairesReseau: 1, ordreN: 3, ordreNTercile: 3, signeN: 3, seuilCellules: 1, seuilCellulesReseau: 1 })
  const PA = { d0: '2026-12-01', d1: '2026-12-07', cp_avant: '2026-12-05', pas: 1, ordre_n: 3, ordre_n_strate: 3, signe_n: 3 }
  await equivalence('A', PA, { fen: { taille_fen: 2 }, autres: { taille: 3 }, s3: { jmin: 2 } }, ['P1', 'P2', 'P3', 'F2', 'S1', 'S5', 'S3', 'C1', 'C2', 'C5', 'I1', 'I2'], false)
  await toutEquiv('A', PA, { ordre_n: 3, ordre_n_strate: 3, signe_n: 3 })
  retablir()
}
// les blocs agrégés refusent les lots de chaînes (statistiques croisées : un lot fausserait les rangs)
{
  let refuse = false
  try { await runE('P2_AGG', { d0: '2026-12-01', d1: '2026-12-07', cp_avant: '2026-12-05', epreuve: 'ref', nb_lots: 2, lot: 0 }) } catch (e) { refuse = /division by zero/.test(e.message) }
  verifier(refuse, 'P2_AGG avec nb_lots = 2 : refusé (division par zéro volontaire)')
}
// ---- B. jeu généré (seuils du §12.3 intacts) ----
{
  const db2 = new PGlite()
  await db2.exec(ddl.join('\n'))
  const rng = ((graine) => { let s = graine >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 } })(2026)
  const N = 45, chaines = Array.from({ length: N }, (_, i) => 'b' + String(i).padStart(2, '0'))
  const jours = Array.from({ length: 18 }, (_, k) => new Date(Date.UTC(2026, 10, 23 + k)).toISOString().slice(0, 10))
  const lacJours = new Set(['2026-11-24', '2026-11-26', '2026-12-09'])
  const ins = async (table, cols, lignes) => { for (let i = 0; i < lignes.length; i += 1500) await db2.query(`insert into ${table} (${cols}) values ${lignes.slice(i, i + 1500).map((l) => `(${l.map((x) => (x === null ? 'null' : typeof x === 'string' ? `'${x}'` : x)).join(',')})`).join(',')}`) }
  const ajout = await ms('2026-11-01 00:00:00')
  await ins('channels', 'c, added', chaines.map((c) => [c, ajout]))
  const cov = [], ru = [], uc = {}
  for (const [i, c] of chaines.entries()) for (const [k, d] of jours.entries()) {
    const r = rng(), sec = lacJours.has(d) ? 43200 : (r < 0.1 ? 77760 : r < 0.15 ? 60480 : 86400)
    cov.push([d, c, sec, 1])
    if (rng() < 0.05) continue                                                   // chat muet : pas de ligne
    const base = 12 + 3 * i, u = Math.max(5, Math.round((base * (0.85 + 0.3 * rng())) / 3) * 3), avg = Math.round(base * 6 * (0.8 + 0.4 * rng()))
    uc[`${c}|${d}`] = u
    ru.push([d, c, u, u * (4 + Math.floor(rng() * 5)), avg + Math.round(avg * 0.3), avg, ...(k >= 11 ? [60, avg * 60, 100 + Math.floor(rng() * 100), Math.round(u * (0.5 + 0.4 * rng()))] : [null, null, null, null])])
  }
  await ins('daily_coverage', 'd, c, listened_s, periods', cov)
  await ins('daily_streamer_rollup', 'd, c, unique_chatters, total_messages, peak_viewers, avg_viewers, live_snaps, live_vsum, live_min, live_writers', ru)
  const mx = [], sw = []
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
    if ((i * 7 + j * 3) % 4 !== 0) continue
    for (const d of jours) {
      const a = uc[`${chaines[i]}|${d}`], b = uc[`${chaines[j]}|${d}`]
      if (!a || !b) continue
      const cp = (i + j) % 11 === 0 && d < '2026-12-12'
      const sh = Math.floor(Math.min(a, b) * (cp ? 0.7 : 0.1 + 0.5 * rng()))
      if (sh > 0) mx.push([d, chaines[i], chaines[j], sh, a - sh, b - sh])
      const v1 = Math.floor(rng() * 15), v2 = Math.floor(rng() * 15), r1 = rng() < 0.2 ? 1 : 0, r2 = rng() < 0.2 ? 1 : 0
      if (v1 + v2 > 0) { sw.push([d, chaines[i], chaines[j], v1, v1 + r1 + 1, v1 + 1 - r1 + r1 - 1 + 0, r1]); sw.push([d, chaines[j], chaines[i], v2, v2 + r2 + 1, 0, r2]) }
    }
  }
  await ins('daily_overlap_matrix', 'd, a, b, shared_viewers, a_only, b_only', mx)
  await ins('daily_switches_rollup', 'd, a, b, viewers, switches, organic_switch_count, raid_switch_count', sw.map((r) => [r[0], r[1], r[2], r[3], r[4], r[4] - r[6], r[6]]))
  const lv = []
  for (const c of chaines) for (const d of jours) { if (rng() < 0.05) continue; const s = Date.parse(`${d}T17:00:00Z`), h = 1 + Math.floor(rng() * 5); lv.push([c, s, s + h * 3600000, 10, 1000, 100, 150, s, 90, '{x}', 'true', rng() < 0.9 ? 'true' : 'false']) }
  await ins('lives', 'c, s, e, n, vsum, avg_v, peak, peak_at, min_v, games, start_known, end_known', lv)
  const re = [], rb = []
  for (let k = 0; k < 260; k++) {
    const to = rng() < 0.6 ? chaines[Math.floor(rng() * 6)] : chaines[Math.floor(rng() * N)], de = chaines[Math.floor(rng() * N)]
    if (de === to) continue
    const ts = Date.parse('2026-11-23T10:00:00Z') + Math.floor(rng() * 17.5 * 86400000) + k
    for (const t of rng() < 0.1 ? [ts, ts + 30000] : [ts]) {
      re.push([t, de, to, 40, 1])
      const avant = 50 + Math.floor(rng() * 200)
      rb.push([t, de, to, 40, rng() < 0.85 ? 'complet' : 'live_coupe', 7, 14, avant, avant + 20, Math.round(avant * (0.8 + 0.8 * rng())), rng() < 0.85 ? 0 : 1, 40, rng() < 0.5 ? 'true' : 'false'])
    }
  }
  await ins('raid_events', 'ts, from_channel, to_channel, viewers, unique_raiders', re)
  await ins('raid_bilan', 'ts, from_channel, to_channel, viewers, etat, nb_avant, nb_apres, avant, pic10, v30, autres_raids, temoins, lisible', rb)
  cible = db2
  const PB = { d0: '2026-11-23', d1: '2026-12-10', cp_avant: '2026-12-12', pas: 2 }
  const B = await equivalence('B', PB, { fen: {}, autres: { taille: 7, pas: 3 } }, ['P1', 'P2', 'F2', 'S1', 'S5', 'S3', 'C1', 'C2', 'C5', 'I1', 'I2'], true)
  await toutEquiv('B', PB, {})
  console.log('blocs _TOUT comparés :', JSON.stringify(nTout))
  verifier(nTout.blocs === 20 && nTout.lignes > 150, 'les blocs _TOUT ont été comparés sur des lignes réelles', nTout)
  // E-retrait : I2d brut contre I2d_AGG
  const d = await runE('I2d', { d0: PB.d0, d1: PB.d1 }), da = await runE('I2d_AGG', { d0: PB.d0, d1: PB.d1 })
  const r1 = A.eRetrait({ requetes: { I2d: { lignes: d } } }), r2 = A.aggRetrait({ requetes: { I2d_AGG: { lignes: da } } })
  comparer(r1, r2, 'B I2 E-retrait'); if (r1.evaluable) nCompare.retrait++
  // verdict complet : mêmes verdicts, épreuves limitantes, conditions d'affichage et marque « provisoire » par les deux lectures (S2 est lu dans le bloc S3)
  B.brut.requetes.I2d = { lignes: d }; B.agrege.requetes.I2d_AGG = { lignes: da }
  for (const id of ['P1', 'P2', 'F2', 'S1', 'S5', 'S2', 'S3', 'C1', 'C2', 'C5', 'I1', 'I2']) {
    const v1 = A.verdict(A.analyserMetrique(id, B.brut)), v2 = A.verdict(A.analyserMetrique(id, B.agrege))
    comparer({ v: v1.verdict, p: v1.provisoire, l: v1.limitantes, c: v1.conditions }, { v: v2.verdict, p: v2.provisoire, l: v2.limitantes, c: v2.conditions }, `B ${id} : verdict, limitantes et conditions identiques (brut contre agrégé)`)
    nCompare.verdicts = (nCompare.verdicts || 0) + 1
    console.log(`  [info jeu généré] ${id} : ${v1.verdict}${v1.provisoire ? ' (provisoire)' : ''} ; épreuves limitantes ${v1.limitantes.join(', ') || '-'}`)
  }
  // la preuve doit avoir porté sur de vraies statistiques, pas sur des « non évaluable »
  console.log('statistiques comparées (jeu B inclus) :', JSON.stringify(nCompare))
  verifier(nCompare.fen >= 25 && nCompare.ordre >= 20 && nCompare.top >= 5 && nCompare.signe >= 3 && nCompare.variantes >= 40 && nCompare.dispo >= 8 && nCompare.taille >= 5 && nCompare.retrait === 1,
    'la preuve d\'équivalence a comparé assez de statistiques réellement calculées', nCompare)
  cible = db
}

console.log(`${total} vérifications, ${echecs} échec(s)`)
process.exit(echecs ? 1 : 0)
