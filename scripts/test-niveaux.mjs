// Test des niveaux de suivi (colonnes niveau et actif de channels, add_periphery_channels, set_channels_level, periphery_max) : passage
// d'une base d'avant, plafonds séparés, mauvais code, droits. Base en mémoire (PGlite) : aucune connexion à Supabase.
//   node scripts/test-niveaux.mjs <dossier où @electric-sql/pglite est installé>
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const racine = join(dirname(fileURLToPath(import.meta.url)), '..')
const dossier = process.argv[2] || process.env.PGLITE_DIR
if (!dossier) { console.error('Donner le dossier où @electric-sql/pglite est installé (voir l\'en-tête).'); process.exit(2) }
const { PGlite } = await import(pathToFileURL(join(dossier, 'node_modules/@electric-sql/pglite/dist/index.js')).href)
const schema = readFileSync(join(racine, 'schema.sql'), 'utf8')

let total = 0, echecs = 0
const egal = (a, b, libelle) => {
  total++
  if (JSON.stringify(a) !== JSON.stringify(b)) { echecs++; console.log(`ÉCHEC : ${libelle}\n  ${JSON.stringify({ obtenu: a, attendu: b })}`) }
}
const CODE = 'code-de-test-0123456789'
const db = new PGlite()
const un = async (sql, params) => Object.values((await db.query(sql, params)).rows[0])[0]
const erreur = async (sql, params) => { try { await db.query(sql, params); return null } catch (e) { return e.code } }
const compte = niveau => un(`select count(*)::int from channels where niveau = $1`, [niveau])
const noms = (p, n, d = 0) => Array.from({ length: n }, (_, i) => `${p}_${i + d}`)
const ajout = (list, code = CODE) => un(`select add_channels($1, $2)`, [code, list])
const periph = (list, code = CODE) => un(`select add_periphery_channels($1, $2)`, [code, list])
const NIV = `select set_channels_level($1, $2, $3, $4)`

// 1. Base d'avant : channels sans les nouvelles colonnes, 100 chaînes. Le script passe deux fois sans rien changer à la liste.
await db.exec(`create role anon; create role authenticated; create role service_role;
  create table channels (c text primary key check (c ~ '^[a-z0-9_]{2,25}$'), added bigint not null default 0);
  insert into channels (c, added) select 'coeur_' || i, i from generate_series(0, 99) i;`)
const liste = () => un(`select string_agg(c || ':' || added, ',' order by added) from channels`)
const avant = await liste()
await db.exec(schema)
await db.exec(schema)
egal(await liste(), avant, 'les 100 chaînes et leur ordre sont inchangés')
egal(await un(`select count(*)::int from channels where niveau = 'coeur' and actif`), 100, 'toutes deviennent « coeur », actives')
await db.query(`select set_board_code($1)`, [CODE])

// 2. Sans réglage : périphérie fermée, plafond du coeur inchangé
egal(await un(`select periphery_max()`), 0, 'plafond absent : 0')
egal(await periph(['nouvelle']), 0, 'périphérie fermée par défaut')
egal(await ajout(['nouvelle']), 0, 'coeur plein à 100')
for (const [v, attendu] of [['abc', 0], ['-5', 0], ['99999', 0], ['5000', 900], ['250', 250]]) {
  await db.query(`insert into private_settings values ('peripherie_max', $1) on conflict (k) do update set v = excluded.v`, [v])
  egal(await un(`select periphery_max()`), attendu, `plafond « ${v} »`)
}

// 3. Ajouts : plafonds séparés, doublons, noms invalides, liste trop longue
egal(await periph(noms('per', 100)), 100, '100 chaînes en périphérie')
egal(await periph(['PER_0', ' per_100 ', 'per_100', 'coeur_0', 'x', 'nom invalide']), 1, 'casse, espaces, doublons, déjà suivies, invalides')
egal(await un(`select niveau from channels where c = 'coeur_0'`), 'coeur', 'une chaîne du coeur garde son niveau')
egal(await periph(noms('per', 100, 101)), 100, 'jusqu\'à 201')
egal(await periph(noms('per', 100, 201)), 49, 'arrêt au plafond de 250')
egal(await compte('coeur'), 100, 'le coeur n\'a pas bougé')
egal(await erreur(`select add_periphery_channels($1, $2)`, [CODE, noms('z', 101)]), '22023', 'plus de 100 noms')
egal(await un(`select remove_channels($1, $2)`, [CODE, ['coeur_99']]), 1, 'retrait d\'une chaîne du coeur')
egal(await ajout(['nouvelle_a', 'nouvelle_b']), 1, 'la périphérie ne prend pas les places du coeur')

// 4. Niveau et pause
egal(await erreur(NIV, [CODE, ['per_0'], 'coeur', null]), '22023', 'promotion refusée, coeur plein')
egal(await un(`select niveau from channels where c = 'per_0'`), 'peripherie', 'refus : rien n\'est écrit')
egal(await erreur(NIV, [CODE, ['coeur_1'], 'peripherie', null]), '22023', 'rétrogradation refusée, périphérie pleine')
egal(await un(NIV, [CODE, ['per_1', 'per_2'], null, false]), 2, 'mise en pause')
egal(await un(NIV, [CODE, ['per_1', 'per_2'], null, false]), 0, 'déjà en pause : rien à changer')
egal(await un(`select remove_channels($1, $2)`, [CODE, ['coeur_98']]), 1, 'une place libre dans le coeur')
egal(await un(NIV, [CODE, ['PER_1'], 'coeur', true]), 1, 'promotion et reprise')
egal((await db.query(`select niveau, actif from channels where c = 'per_1'`)).rows[0], { niveau: 'coeur', actif: true }, 'per_1 est dans le coeur, active')
egal(await erreur(NIV, [CODE, ['per_0'], 'vip', null]), '22023', 'niveau inconnu')
egal(await un(NIV, [CODE, ['inconnue'], null, false]), 0, 'chaîne non suivie')
await db.query(`update private_settings set v = '10' where k = 'peripherie_max'`)
egal(await un(NIV, [CODE, ['per_3'], null, false]), 1, 'plafond baissé : la pause reste possible')
egal(await compte('peripherie'), 249, 'plafond baissé : aucune chaîne retirée')

// 5. Sécurité
const etat = await un(`select md5(string_agg(c || niveau || actif, ',' order by c)) from channels`)
egal(await periph(['intrus'], 'mauvais-code-0123456'), 0, 'mauvais code : ajout refusé')
egal(await un(NIV, ['mauvais-code-0123456', ['per_4'], null, false]), 0, 'mauvais code : niveau refusé')
egal(await un(`select md5(string_agg(c || niveau || actif, ',' order by c)) from channels`), etat, 'mauvais code : liste intacte')
egal(await un(`select attempts from board_code_attempts limit 1`), 2, 'les deux échecs sont comptés')
const droit = (role, f) => un(`select has_function_privilege($1, $2, 'execute')`, [role, f])
for (const f of ['add_periphery_channels(text, text[])', 'set_channels_level(text, text[], text, boolean)']) {
  egal([await droit('anon', f), await droit('authenticated', f), await droit('service_role', f)], [true, false, true], `droits de ${f}`)
}
egal([await droit('anon', 'periphery_max()'), await droit('authenticated', 'periphery_max()'), await droit('service_role', 'periphery_max()')], [false, false, true], 'periphery_max : interne')
egal(await un(`select has_table_privilege('anon', 'channels', 'update')`), false, 'la clé publique ne modifie pas channels')
await db.exec(`set role anon`)
egal(await un(`select count(*)::int from channels`), 0, 'lecture sans code : zéro ligne')
await db.exec(`reset role`)
await db.exec(schema)
egal(await un(`select md5(string_agg(c || niveau || actif, ',' order by c)) from channels`), etat, 'rejeu : niveaux et pauses gardés')

// 6. Calculs de nuit (ticket 4) : les mêmes journées avec et sans périphérie donnent les mêmes chiffres pour le coeur et pour le réseau
{
  const H = 3600000, MIN = 60000
  const alea = g => () => { g = (g + 0x6D2B79F5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const COEUR = ['aa', 'bb', 'cc', 'dd'], PERI = ['zecoutee', 'zmuette']
  const nuit = async avecPeri => {
    const b = new PGlite(), q = async (sql, params) => (await b.query(sql, params)).rows
    await b.exec(`create role anon; create role authenticated; create role service_role;`); await b.exec(schema)
    const mettre = (t, rows) => b.query(`insert into ${t} select (jsonb_populate_recordset(null::${t}, $1::jsonb)).*`, [JSON.stringify(rows)])
    const jours = await q(`select to_char(j, 'YYYY-MM-DD') as d, (extract(epoch from (j::timestamp at time zone 'Europe/Paris')) * 1000)::float8 as t0
      from (select (now() at time zone 'Europe/Paris')::date - k as j from generate_series(1, 3) k) x order by 1`)
    await b.query(`update collector_status set retention = '{"minutes":40,"snaps":40,"presence":40,"events":40}' where id = 1`)
    await b.query(`insert into channels (c, niveau) select unnest($1::text[]), 'coeur'`, [COEUR])
    if (avecPeri) await b.query(`insert into channels (c, niveau) select unnest($1::text[]), 'peripherie'`, [PERI])
    let rev = 1
    const presence = [], snaps = [], minutes = [], switches = new Map()
    for (const [k, { d, t0 }] of jours.entries()) [...COEUR, ...PERI].forEach((c, ci) => {
      const r = alea(1000 * k + ci), peri = PERI.includes(c), g = 'Jeu ' + (ci % 3), debut = t0 + (12 + ci) * H
      if (peri && !avecPeri) return
      for (let t = debut; t < debut + 4 * H; t += peri ? 6 * MIN : 2 * MIN) snaps.push({ c, t, live: 1, v: 100 + Math.floor(r() * 900), g, rev: rev++ })
      snaps.push({ c, t: debut + 4 * H, live: 0, v: 0, g: 'Hors ligne', rev: rev++ })
      if (c === 'zmuette') return // jamais écoutée
      for (let m = 0; m < 240; m++) minutes.push({ c, t: debut + m * MIN, m: 5, u: 3, g, rev: rev++ })
      for (let u = 0; u < 60; u++) if (r() < 0.5) {
        const f = debut + Math.floor(r() * 200) * MIN
        presence.push({ u: 'u' + u, c, d, g, f, l: f + 20 * MIN, n: 1 + Math.floor(r() * 9), rev: rev++ })
        const vers = COEUR[(ci + 1) % 4]
        if (vers !== c && r() < 0.4) switches.set([u, d, c, vers].join(), { u: 'u' + u, d, a: c, b: vers, n: 1 + Math.floor(r() * 3), rev: rev++ })
      }
    })
    await mettre('presence', presence); await mettre('snaps', snaps); await mettre('switches', [...switches.values()])
    await b.query(`insert into minutes (c, t, m, u, g) select x.c, x.t, x.m, x.u, x.g from jsonb_to_recordset($1::jsonb) as x(c text, t bigint, m int, u int, g text)`, [JSON.stringify(minutes)])
    for (const { d } of jours) { await b.query(`select run_daily_overlap_rollup($1::date)`, [d]); await b.query(`select build_daily_hll($1)`, [d]) }
    for (let passe = 0; passe < 2; passe++) { // rejouable, dans l'ordre de la nuit
      egal((await q(`select build_period_rollups(3) as e`))[0].e, '', 'résumés par période sans erreur')
      for (const { d } of jours) await b.query(`select build_daily_returns($1::date)`, [d])
    }
    return { b, q }
  }
  const sans = await nuit(false), avec = await nuit(true)
  const hors = `<> all ('{${PERI.join()}}')`
  for (const [t, cle, cols, filtre] of [
    ['daily_network_rollup', 'd', '*', 'true'], ['daily_spread', 'd', '*', 'true'], ['daily_game_pairs', 'd, a, b', '*', 'true'],
    ['daily_hll', 'd, c', "d, c, encode(regs, 'hex') as regs", `c ${hors}`], ['daily_games', 'd, c, g', '*', `c ${hors}`],
    ['daily_returns', 'd, c', '*', `c ${hors}`], ['daily_streamer_rollup', 'd, c', '*', `c ${hors}`], ['lives', 'c, s', '*', `c ${hors}`],
    ['daily_overlap_matrix', 'd, a, b', '*', `a ${hors} and b ${hors}`], ['daily_switches_rollup', 'd, a, b', '*', `a ${hors} and b ${hors}`],
  ]) {
    const lire = x => x.q(`select ${cols} from ${t} where ${filtre} order by ${cle}`), a = await lire(sans)
    egal(a.length > 0, true, `${t} : la base témoin a des lignes`)
    egal(await lire(avec), a, `${t} : coeur et réseau identiques avec et sans périphérie`)
  }
  // la chaîne jamais écoutée garde ses lives et son temps d'antenne ; son chat est « non mesuré », jamais zéro
  egal(await avec.q(`select count(*)::int as n, min(n) as releves, bool_and(e - s = 14040000) as duree from lives where c = 'zmuette'`), [{ n: 3, releves: 40, duree: true }],
    'non écoutée : un live par jour, un relevé toutes les 6 min ne le coupe pas')
  egal((await avec.q(`select distinct uniq, msgs, snaps from daily_games where c = 'zmuette'`)), [{ uniq: null, msgs: null, snaps: 40 }], 'non écoutée : antenne connue, personnes null')
  egal((await avec.q(`select count(*)::int as n from daily_streamer_rollup where c = 'zmuette'`))[0].n, 0, 'non écoutée : aucune ligne de chat')
  // la chaîne écoutée a ses chiffres propres ; ce qui compare les chaînes entre elles reste null
  egal((await avec.q(`select count(*)::int as n, bool_and(unique_chatters > 0) as v, bool_and(multi is null and top10_msgs is null) as nul from daily_streamer_rollup where c = 'zecoutee'`))[0],
    { n: 3, v: true, nul: true }, 'périphérie écoutée : viewers actifs comptés, comparaisons null')
  for (const r of ['anon', 'authenticated']) egal((await avec.q(`select has_function_privilege($1, 'peripherie()', 'EXECUTE') as v`, [r]))[0].v, false, `peripherie() : pas pour ${r}`)
}

console.log(`${total - echecs}/${total} vérifications réussies.`)
process.exit(echecs ? 1 : 0)
