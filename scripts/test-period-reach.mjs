// Équivalence de period_reach (réécrite le 11/12/2026, IO-1) avec l'ancienne version, sur une base en mémoire (PGlite).
// Lecture seule pour le dépôt : la nouvelle fonction est lue dans schema.sql, l'ancienne est recopiée ici telle quelle sous le nom
// period_reach_old. Aucune connexion à Supabase.
//
// PGlite n'est pas une dépendance du dépôt. L'installer hors du dépôt, puis donner le dossier :
//   mkdir C:\Users\User\AppData\Local\Temp\io1-pglite && cd C:\Users\User\AppData\Local\Temp\io1-pglite
//   npm init -y && npm install -D @electric-sql/pglite
//   node scripts/test-period-reach.mjs C:\Users\User\AppData\Local\Temp\io1-pglite [--mesure]
// --mesure ajoute explain (analyze, buffers) des deux versions sur 30 chaînes × 30 jours (indicatif : PGlite n'est pas Supabase).
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const racine = join(dirname(fileURLToPath(import.meta.url)), '..')
const dossier = process.argv[2] || process.env.PGLITE_DIR
if (!dossier) { console.error('Donner le dossier où @electric-sql/pglite est installé (voir l\'en-tête).'); process.exit(2) }
const { PGlite } = await import(pathToFileURL(join(dossier, 'node_modules/@electric-sql/pglite/dist/index.js')).href)
const mesure = process.argv.includes('--mesure')

// --- SQL : table, hll_card et period_reach lus dans schema.sql ; ancienne version recopiée ---
const schema = readFileSync(join(racine, 'schema.sql'), 'utf8')
const extraire = (nom) => {
  const debut = schema.indexOf(`create or replace function ${nom}(`)
  if (debut < 0) throw new Error(`fonction ${nom} introuvable dans schema.sql`)
  const corps = schema.indexOf('$$', debut)
  const fin = schema.indexOf('$$;', corps + 2)
  return schema.slice(debut, fin + 3)
}
const TABLE = `create table daily_hll (d text not null, c text not null, regs bytea not null, primary key (d, c));`
const HLL_CARD = extraire('hll_card')
const NOUVELLE = extraire('period_reach')
// Version en production avant le 11/12/2026 (schema.sql du commit 08fdd23), seul le nom change.
const ANCIENNE = `create or replace function period_reach_old(chans text[], days int default 30) returns jsonb
language sql stable set search_path = public, pg_catalog as $$
  with p as (select (now() at time zone 'Europe/Paris')::date as today),
  w as (select to_char(p.today - least(greatest(days, 1), 366), 'YYYY-MM-DD') as d0, to_char(p.today, 'YYYY-MM-DD') as d1 from p),
  src as (select h.c, h.d, h.regs from daily_hll h, w where h.c = any(chans[1:30]) and h.d >= w.d0 and h.d < w.d1),
  cj as (select src.c, s.j, max(get_byte(src.regs, s.j)) as m from src cross join generate_series(0, 2047) as s(j) group by src.c, s.j),
  per as (select cj.c, hll_card(sum(power(2::float8, -cj.m)), (count(*) filter (where cj.m = 0))::int) as n from cj group by cj.c),
  un as (select hll_card(sum(power(2::float8, -x.m)), (count(*) filter (where x.m = 0))::int) as n
         from (select cj.j, max(cj.m) as m from cj group by cj.j) x)
  select jsonb_build_object(
    'from', (select min(d) from src), 'to', (select max(d) from src), 'days', (select count(distinct d) from src),
    'net', coalesce((select n from un), 0),
    'chans', coalesce((select jsonb_agg(jsonb_build_object('c', per.c, 'n', per.n) order by per.n desc) from per), '[]'))
$$;`

// --- Données aléatoires reproductibles ---
function alea(graine) { // mulberry32
  let a = graine >>> 0
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
// Une esquisse : 2 048 octets ; part de registres remplis variable ; rang géométrique (1, 2, 3… de moins en moins probable), plafond 22.
function esquisse(r, remplissage, vide) {
  const b = new Uint8Array(2048)
  if (vide) return b
  for (let j = 0; j < 2048; j++) if (r() < remplissage) b[j] = Math.min(22, 1 + Math.floor(-Math.log2(1 - r())))
  return b
}
const hex = (b) => Buffer.from(b).toString('hex')

async function nouvelleBase() {
  const db = new PGlite()
  await db.exec(`set timezone = 'UTC'; ${TABLE}\n${HLL_CARD}\n${ANCIENNE}\n${NOUVELLE}`)
  return db
}
async function remplir(db, graine, nbChaines, joursMin, joursMax, presence) {
  const r = alea(graine)
  const { rows } = await db.query(`select to_char((now() at time zone 'Europe/Paris')::date, 'YYYY-MM-DD') as t`)
  const auj = new Date(rows[0].t + 'T00:00:00Z')
  const chaines = Array.from({ length: nbChaines }, (_, i) => `ch${String(i + 1).padStart(2, '0')}`).concat('*')
  const taille = Object.fromEntries(chaines.map((c) => [c, c === '*' ? 0.95 : Math.pow(r(), 3) * 0.9 + 0.0005]))
  const D = [], C = [], H = []
  for (let k = joursMin; k <= joursMax; k++) { // k jours avant aujourd'hui ; k = 0 (aujourd'hui) et k < 0 doivent être ignorés
    const d = new Date(auj.getTime() - k * 86400000).toISOString().slice(0, 10)
    for (const c of chaines) {
      if (c !== '*' && r() > presence) continue
      D.push(d); C.push(c); H.push(hex(esquisse(r, taille[c] * (0.5 + r()), r() < 0.05)))
    }
  }
  for (let i = 0; i < D.length; i += 2000)
    await db.query(`insert into daily_hll select d, c, decode(h, 'hex') from unnest($1::text[], $2::text[], $3::text[]) as t(d, c, h)`,
      [D.slice(i, i + 2000), C.slice(i, i + 2000), H.slice(i, i + 2000)])
  return { chaines: chaines.filter((c) => c !== '*'), lignes: D.length }
}

// Ordre des chaînes à n égal : non défini dans l'ancienne version, par nom dans la nouvelle. On compare d'abord le texte exact,
// puis, s'il diffère, après avoir trié les égalités par nom.
const normaliser = (j) => ({ ...j, chans: [...j.chans].sort((a, b) => b.n - a.n || (a.c < b.c ? -1 : a.c > b.c ? 1 : 0)) })

let total = 0, exacts = 0, egalites = 0, ecarts = 0
async function comparer(db, chans, days, libelle) {
  // Les deux appels doivent voir le même now(), même si minuit à Paris tombe pendant le calcul.
  const { rows: [{ a, b }] } = await db.query(
    `select period_reach_old($1::text[], $2::int)::text as a, period_reach($1::text[], $2::int)::text as b`,
    [chans, days],
  )
  total++
  if (a === b) { exacts++; return }
  if (JSON.stringify(normaliser(JSON.parse(a))) === JSON.stringify(normaliser(JSON.parse(b)))) { egalites++; return }
  ecarts++
  console.log(`ÉCART ${libelle} days=${days}\n  ancienne : ${a.slice(0, 400)}\n  nouvelle : ${b.slice(0, 400)}`)
}

for (const graine of [1, 2, 3]) {
  const db = await nouvelleBase()
  const { chaines, lignes } = await remplir(db, graine, 40, -2, 400, 0.7)
  const r = alea(graine * 1000 + 7)
  const choisir = (n) => [...chaines].sort(() => r() - 0.5).slice(0, n)
  const jeux = [
    [[], 30, 'liste vide'], [null, 30, 'liste null'], [['absente'], 30, 'chaîne absente'], [['absente', 'autre'], 366, 'deux absentes'],
    [['ch01'], 1, 'une chaîne, 1 jour'], [['ch01'], 30, 'une chaîne'], [['ch05'], 366, 'une chaîne, 366 jours'],
    [['*'], 1, 'réseau'], [['*'], 7, 'réseau'], [['*'], 30, 'réseau'], [['*'], 90, 'réseau'], [['*'], 366, 'réseau'],
    [chaines.slice(0, 30), 30, '30 chaînes'], [chaines.slice(0, 30), 366, '30 chaînes'], [chaines.slice(0, 30), 1, '30 chaînes'],
    [chaines, 30, '40 chaînes (coupe à 30)'], [chaines.concat('*'), 90, '40 chaînes + réseau'], [['*', ...chaines], 7, 'réseau + 40'],
    [['ch02', 'ch02', 'ch03'], 30, 'doublons'], [['absente', 'ch04', 'ch09'], 7, 'absente + présentes'],
    [['ch06', 'ch07'], 0, 'days 0'], [['ch06', 'ch07'], -3, 'days négatif'], [['ch06', 'ch07'], 1000, 'days 1000'],
    [['ch06', 'ch07'], null, 'days null'], [['ch08'], 2, 'days 2'],
  ]
  for (let i = 0; i < 15; i++) jeux.push([choisir(1 + Math.floor(r() * 35)), [1, 2, 7, 14, 30, 60, 90, 180, 366][Math.floor(r() * 9)], 'tirage'])
  for (const [chans, days, libelle] of jeux) await comparer(db, chans, days, libelle)
  console.log(`graine ${graine} : ${lignes} esquisses, ${jeux.length} jeux`)
  await db.close()
}
console.log(`\n${total} jeux : ${exacts} identiques au caractère près, ${egalites} identiques à l'ordre des égalités près, ${ecarts} écarts`)

if (mesure) {
  // 30 chaînes × 30 jours (+ 56 autres chaînes présentes dans la table, comme en production) ; corps des fonctions expliqué
  // avec les paramètres en clair (une fonction SQL avec SET n'est pas dépliée : son plan n'apparaît pas autrement).
  const db = await nouvelleBase()
  const { chaines } = await remplir(db, 42, 86, 1, 92, 0.9)
  await db.exec('analyze daily_hll')
  const liste = `array[${chaines.slice(0, 30).map((c) => `'${c}'`).join(',')}]::text[]`
  const corps = (sql) => sql.slice(sql.indexOf('$$') + 2, sql.lastIndexOf('$$'))
    .replaceAll('chans[1:30]', `(${liste})[1:30]`).replaceAll('greatest(days, 1)', 'greatest(30, 1)')
  for (const wm of ['4MB', '2MB']) {
    await db.exec(`set work_mem = '${wm}'`)
    for (const [nom, sql] of [['ancienne', ANCIENNE], ['nouvelle', NOUVELLE]]) {
      const { rows } = await db.query(`explain (analyze, buffers, format json) ${corps(sql)}`)
      const plan = rows[0]['QUERY PLAN'][0]
      let tr = 0, tw = 0
      const parcourir = (n) => { tr = Math.max(tr, n['Temp Read Blocks'] || 0); tw = Math.max(tw, n['Temp Written Blocks'] || 0); (n.Plans || []).forEach(parcourir) }
      parcourir(plan.Plan) // les blocs temporaires remontent cumulés vers la racine : le maximum est le total
      const t0 = performance.now()
      for (let i = 0; i < 3; i++) await db.query(`select ${nom === 'ancienne' ? 'period_reach_old' : 'period_reach'}(${liste}, 30)`)
      const moy = (performance.now() - t0) / 3
      console.log(`work_mem ${wm}, ${nom} : explain ${plan['Execution Time'].toFixed(0)} ms, temp lus ${tr} blocs, écrits ${tw} blocs ` +
        `(${(tw * 8 / 1024).toFixed(1)} Mo), appel moyen ${moy.toFixed(0)} ms`)
    }
  }
  await db.close()
}
process.exit(ecarts ? 1 : 0)
