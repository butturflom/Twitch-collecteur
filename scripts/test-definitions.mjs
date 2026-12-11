// Test des définitions du lot S3 de l'étude statistique (ETUDE-STATISTIQUE.md §11) : lance les requêtes de scripts/metriques-reference.sql
// sur un jeu de données d'essai CALCULÉ À LA MAIN et compare chaque métrique à la valeur attendue, écrite en dur avec son calcul en commentaire.
// Base en mémoire (PGlite) : aucune connexion à Supabase, rien n'est écrit dans le dépôt. Seules les tables nécessaires sont créées, à partir
// de schema.sql (create table, colonnes ajoutées de daily_streamer_rollup, fonction hll_card) : c'est aussi un contrôle que ces tables existent
// bien comme les requêtes les lisent. PGlite n'est pas une dépendance du dépôt (voir l'en-tête de scripts/test-resumes-quotidiens.mjs) :
//   node scripts/test-definitions.mjs C:\Users\User\AppData\Local\Temp\io1-pglite
//
// JEU D'ESSAI (journées 2026-12-01 à 2026-12-07, toutes terminées ; la date de fin du chat partagé est ramenée à 2026-12-05 par le paramètre cp_avant
// pour avoir des journées des deux côtés) :
//   chaînes a, b, c, d, e. d est ajoutée le 03/12 à 12:00 (chaîne ajoutée en cours de période) ; e n'a qu'une journée et très peu de live.
//   01/12 : journée marquée à la main (liste « marques ») ; 02/12 : couverture de a = 60 % (journée lacunaire) ;
//   03/12 : couverture de a = 90 % (partielle, gardée) ; avant le 05/12 : chat partagé possible ; paire a-b le 04/12 : 75 % en commun (détectée).
//   c n'a aucun live (division par zéro), 8 viewers actifs le 05/12 (sous le seuil de 10), pas de ligne le 01 et le 02/12 (chat muet),
//   couvertures de bord les 04, 05, 06 et 07/12 (95 %, 94,9 %, 80 %, 79,9 %).
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const racine = join(dirname(fileURLToPath(import.meta.url)), '..')
const dossier = process.argv[2] || process.env.PGLITE_DIR
if (!dossier) { console.error('Donner le dossier où @electric-sql/pglite est installé (voir l\'en-tête).'); process.exit(2) }
const { PGlite } = await import(pathToFileURL(join(dossier, 'node_modules/@electric-sql/pglite/dist/index.js')).href)
const schema = readFileSync(join(racine, 'schema.sql'), 'utf8')
const reference = readFileSync(join(racine, 'scripts/metriques-reference.sql'), 'utf8')

let total = 0, echecs = 0
const verifier = (ok, libelle, detail) => {
  total++
  if (!ok) { echecs++; console.log(`ÉCHEC : ${libelle}${detail !== undefined ? '\n  ' + JSON.stringify(detail) : ''}`) }
}
const egal = (obtenu, attendu, libelle) => verifier(JSON.stringify(obtenu) === JSON.stringify(attendu), libelle, { obtenu, attendu })
// nombre proche (les numeric de PGlite arrivent en texte) ; null attendu = null obtenu
const proche = (obtenu, attendu, libelle, tol = 1e-9) => {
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
const lignes = async (sql, params) => (await db.query(sql, params)).rows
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

// ===================================================================================================================================
// Q0 · marquage des journées
// ===================================================================================================================================
const marq = async (c, s = {}) => (await run('Q0', { c: C(c), ...F, ...s })).map((r) => `${r.d.slice(8)}:${r.statut}${r.partielle ? '+partielle' : ''}${r.cp ? '+cp' : ''}`).join(' ')
// a : 01 marquée, 02 couverture 60 % -> lacunaire, 03 couverture 90 % -> partielle gardée ; cp = avant le 05/12
egal(await marq('a'), '01:man+cp 02:lac+cp 03:ok+partielle+cp 04:ok+cp 05:ok 06:ok 07:ok', 'Q0 a : marquage des sept journées')
// c : couvertures de bord. 95 % exact = complète ; 94,901 % = partielle ; 80 % exact = partielle (gardée) ; 79,900 % = lacunaire
egal(await marq('c'), '01:man+cp 02:ok+cp 03:ok+cp 04:ok+cp 05:ok+partielle 06:ok+partielle 07:lac', 'Q0 c : bords 95 % / 94,9 % / 80 % / 79,9 %')
// d : ajoutée le 03/12 à 12:00 -> non suivie avant ; 39 600 s sur 43 200 s possibles = 91,67 % (et pas 45,8 % sur 86 400 s) -> partielle, pas lacunaire
egal(await marq('d'), '01:non_suivi+cp 02:non_suivi+cp 03:ok+partielle+cp 04:ok+cp 05:ok 06:ok 07:ok', 'Q0 d : chaîne ajoutée en cours de période')
proche((await run('Q0', { c: C('d'), ...F })).find((r) => r.d === J(3)).couverture, 39600 / 43200, 'Q0 d : couverture du 03/12 = 39 600 ÷ 43 200', 1e-4)
proche((await run('Q0', { c: C('a'), ...F })).find((r) => r.d === J(2)).couverture, 0.6, 'Q0 a : couverture du 02/12 = 51 840 ÷ 86 400 = 0,60')
// les marques manuelles datées d'avant la fenêtre ne comptent pas ; une fenêtre qui dépasse hier est coupée à hier
{
  const l = await run('Q0', { c: C('a'), d0: '2026-12-06', d1: '2027-12-31', cp_avant: '2026-12-12' })
  const aujourdhui = (await lignes(`select to_char((now() at time zone 'Europe/Paris')::date, 'YYYY-MM-DD') as j`))[0].j
  verifier(l.length > 0 && l.every((r) => r.d < aujourdhui), 'Q0 : seules les journées terminées (jusqu\'à hier) sont lues', l.map((r) => r.d))
}

// ===================================================================================================================================
// P1 · part qui écrit chaque minute de live
// ===================================================================================================================================
{
  // a, retenues 03..07 (01 marquée et 02 lacunaire écartées ; 03 partielle gardée) : Σ live_vsum = 6000+7200+9000+6000+18000 = 46 200 ; Σ live_snaps = 60+60+60+60+90 = 330
  // -> viewers moyens 140 ; Σ live_writers = 480+960+1200+1200+1800 = 5 640 ; Σ live_min = 120×4+180 = 660 ; P1 = (5 640 ÷ 660) ÷ 140 = 5 640 ÷ 92 400 = 47 ÷ 770
  const r = await une('P1', { c: C('a'), ...F })
  egal([Number(r.n_jours), Number(r.n_cp), Number(r.minutes_live)], [5, 2, 660], 'P1 a : 5 journées retenues, 2 en chat partagé possible (03 et 04), 660 min')
  proche(r.viewers_moyens, 140, 'P1 a : viewers moyens 46 200 ÷ 330 = 140')
  proche(r.p1, 47 / 770, 'P1 a : (5 640 ÷ 660) ÷ 140 = 47 ÷ 770')
  egal([r.n_non_suivi, r.n_lac, r.n_man, r.n_partielles, r.n_sans_ligne].map(Number), [0, 1, 1, 1, 0], 'P1 a : compteurs (0 non suivie, 1 lacunaire, 1 marquée, 1 partielle, 0 sans ligne)')
  // sans le chat partagé possible : 05, 06, 07 : Σ vsum = 9000+6000+18000 = 33 000 ; Σ snaps = 210 ; Σ writers = 1200+1200+1800 = 4 200 ; Σ min = 420 ; P1 = (4 200 ÷ 420) ÷ (33 000 ÷ 210) = 10 ÷ 157,142857 = 7 ÷ 110
  const x = await une('P1', { c: C('a'), ...F, exclure_cp: true })
  egal([Number(x.n_jours), Number(x.n_cp), Number(x.minutes_live)], [3, 0, 420], 'P1 a sans chat partagé : 3 journées, 420 min')
  proche(x.p1, 7 / 110, 'P1 a sans chat partagé : 10 ÷ 157,142857 = 7 ÷ 110')
  // une seule journée : 06/12 : (1200 ÷ 120) ÷ (6000 ÷ 60) = 10 ÷ 100 = 0,10
  proche((await une('P1', { c: C('a'), d0: J(6), d1: J(6), cp_avant: '2026-12-05' })).p1, 0.1, 'P1 a, une seule journée : 0,10')
  // division par zéro : c n'a aucun relevé live (Σ live_snaps = 0) : pas de chiffre, viewers moyens null
  const c = await une('P1', { c: C('c'), ...F })
  proche(c.p1, null, 'P1 c : aucun live -> pas de chiffre (division par zéro évitée)')
  proche(c.viewers_moyens, null, 'P1 c : viewers moyens null')
  // seuil de 10 minutes : e a 8 minutes de live -> pas de chiffre (viewers moyens 20 ÷ 4 = 5 affichable)
  const e = await une('P1', { c: C('e'), ...F })
  proche(e.p1, null, 'P1 e : 8 minutes de live < 10 -> pas de chiffre')
  proche(e.viewers_moyens, 5, 'P1 e : viewers moyens 20 ÷ 4 = 5')
  // chaîne ajoutée en cours de période : d n'a pas de live_* (null = inconnu) : aucune journée retenue, jamais zéro
  const d = await une('P1', { c: C('d'), ...F })
  egal([Number(d.n_jours), Number(d.n_non_suivi)], [0, 2], 'P1 d : live_* inconnus -> 0 journée ; 2 journées non suivies avant l\'ajout')
  proche(d.p1, null, 'P1 d : pas de chiffre')
}

// ===================================================================================================================================
// P2 · messages par viewer actif et par jour
// ===================================================================================================================================
{
  // a, 03..07 : Σ messages = 480+640+1000+700+960 = 3 780 ; Σ viewers actifs = 60+80+100+100+120 = 460 ; 3 780 ÷ 460 = 8,2173913
  const r = await une('P2', { c: C('a'), ...F3 })
  egal([r.n_jours, r.messages, r.personnes_jours].map(Number), [5, 3780, 460], 'P2 a : 5 journées, 3 780 messages, 460 personnes-jours')
  proche(r.p2, 3780 / 460, 'P2 a : 3 780 ÷ 460 = 8,2173913')
  // sans chat partagé possible : 05..07 : (1000+700+960) ÷ (100+100+120) = 2 660 ÷ 320 = 8,3125
  proche((await une('P2', { c: C('a'), ...F3, exclure_cp: true })).p2, 8.3125, 'P2 a sans chat partagé : 2 660 ÷ 320 = 8,3125')
  // c : 03 (30 actifs), 04 (30), 05 (8 : sous 10, écartée), 06 (20), 07 (couverture 79,9 % : écartée) -> 3 journées : (90+60+100) ÷ (30+30+20) = 250 ÷ 80 = 3,125
  const c = await une('P2', { c: C('c'), ...F3 })
  egal([c.n_jours, c.messages, c.personnes_jours].map(Number), [3, 250, 80], 'P2 c : la journée à 8 actifs et la journée lacunaire sont écartées')
  proche(c.p2, 3.125, 'P2 c : 250 ÷ 80 = 3,125')
  egal([c.n_sans_ligne, c.n_man, c.n_lac].map(Number), [1, 1, 1], 'P2 c : 1 journée sans ligne (02/12, chat muet), 1 marquée (01/12), 1 lacunaire (07/12)')
  // c sans chat partagé : seule la journée du 06/12 reste : 1 < jours_min = 3 -> pas de chiffre
  const cx = await une('P2', { c: C('c'), ...F3, exclure_cp: true })
  egal(Number(cx.n_jours), 1, 'P2 c sans chat partagé : 1 journée')
  proche(cx.p2, null, 'P2 c sans chat partagé : sous jours_min -> pas de chiffre')
  // d (ajoutée le 03/12 à midi) : 5 journées suivies : (100+100+150+150+150) ÷ (25+25+30+30+30) = 650 ÷ 140 = 4,6428571 ; 01 et 02/12 non suivies, pas lacunaires
  const d = await une('P2', { c: C('d'), ...F3 })
  egal([d.n_jours, d.n_non_suivi, d.n_lac, d.n_partielles].map(Number), [5, 2, 0, 1], 'P2 d : 5 journées, 2 non suivies, 0 lacunaire, 1 partielle')
  proche(d.p2, 650 / 140, 'P2 d : 650 ÷ 140 = 4,6428571')
  proche((await une('P2', { c: C('d'), ...F3, exclure_cp: true })).p2, 5, 'P2 d sans chat partagé : 450 ÷ 90 = 5')
  // seuil par défaut (7 journées) : a n'en a que 5 -> pas de chiffre, les journées sont comptées
  const p2d = await une('P2', { c: C('a'), ...F })
  proche(p2d.p2, null, 'P2 a : 5 journées < jours_min = 7 -> pas de chiffre'); egal(Number(p2d.n_jours), 5, 'P2 a : 5 journées comptées malgré l\'absence de chiffre')
  // seuil de journées : e a une seule journée (12 actifs) : pas de chiffre sous jours_min = 3 ; avec jours_min = 1 : 30 ÷ 12 = 2,5
  proche((await une('P2', { c: C('e'), ...F3 })).p2, null, 'P2 e : 1 journée < jours_min = 3 -> pas de chiffre')
  proche((await une('P2', { c: C('e'), ...F3, jours_min: 1 })).p2, 2.5, 'P2 e, jours_min = 1 : 30 ÷ 12 = 2,5')
}

// ===================================================================================================================================
// P3 · viewers actifs de la période ÷ viewers moyens (estimé)
// ===================================================================================================================================
// estimation HyperLogLog pour k registres non vides sur 2 048 (tous à 1) : e brut = 0,72092 × 2048² ÷ (2048 − k ÷ 2) <= 5 120 -> comptage linéaire : 2048 × ln(2048 ÷ (2048 − k))
const lin = (k) => Math.round(2048 * Math.log(2048 / (2048 - k)))
{
  // a, 03..07 : registres 0-49, 25-104, 50-149, 100-199, 150-269 : réunion = registres 0 à 269 = 270 non vides ; 2048 × ln(2048 ÷ 1778) = 289,535 -> 290
  egal(lin(270), 290, 'contrôle du calcul à la main : U(270 registres) = 290')
  const r = await une('P3', { c: C('a'), ...F })
  egal([r.n_jours, r.n_cp, r.uniques_estimes].map(Number), [5, 2, 290], 'P3 a : 5 journées, U = 290 (les esquisses des 01 et 02/12 ne comptent pas)')
  proche(r.viewers_moyens, 140, 'P3 a : viewers moyens 140')
  proche(r.p3, 290 / 140, 'P3 a : 290 ÷ 140 = 2,0714 (peut dépasser 100 %)')
  // sans chat partagé : 05..07 : registres 50 à 269 = 220 ; 2048 × ln(2048 ÷ 1828) = 232,737 -> 233 ; viewers moyens 33 000 ÷ 210 ; P3 = 233 × 210 ÷ 33 000
  egal(lin(220), 233, 'contrôle du calcul à la main : U(220 registres) = 233')
  const x = await une('P3', { c: C('a'), ...F, exclure_cp: true })
  egal(Number(x.uniques_estimes), 233, 'P3 a sans chat partagé : U = 233')
  proche(x.p3, 233 * 210 / 33000, 'P3 a sans chat partagé : 233 ÷ 157,142857 = 1,48273')
  // c : des esquisses (registres 300-319 : U = 2048 × ln(2048 ÷ 2028) = 20,1 -> 20) mais aucun viewer moyen (Σ live_vsum = 0) : pas de chiffre
  const c = await une('P3', { c: C('c'), ...F })
  egal([Number(c.n_jours), Number(c.uniques_estimes)], [4, lin(20)], 'P3 c : 4 journées avec esquisse (la 07/12 est lacunaire), U = 20')
  proche(c.p3, null, 'P3 c : viewers moyens = 0 -> pas de chiffre (division par zéro évitée)')
  // e : pas d'esquisse -> U null, pas de chiffre
  proche((await une('P3', { c: C('e'), ...F })).p3, null, 'P3 e : pas d\'esquisse, pas de chiffre')
}

// ===================================================================================================================================
// F2 · jours actifs moyens par viewer actif
// ===================================================================================================================================
{
  // a : D = 03..07 (5 jours de live à 10 actifs ou plus, avec esquisse) ; Σ viewers actifs = 460 ; U = 290 ; F2 = 460 ÷ 290 = 1,5862069 ; F2 normalisé = (1,5862069 − 1) ÷ (5 − 1) = 0,1465517
  const r = await une('F2', { c: C('a'), ...F3 })
  egal([r.n_jours, r.personnes_jours, r.uniques_estimes].map(Number), [5, 460, 290], 'F2 a : |D| = 5, Σ actifs = 460, U = 290')
  proche(r.f2, 460 / 290, 'F2 a : 460 ÷ 290 = 1,5862069')
  proche(r.f2_norm, (460 / 290 - 1) / 4, 'F2 a normalisé : (460 ÷ 290 − 1) ÷ 4 = 0,1465517')
  // sans chat partagé : D = 05..07 ; Σ = 320 ; U = 233 ; F2 = 1,3733906 ; normalisé (1,3733906 − 1) ÷ 2 = 0,1866953
  const x = await une('F2', { c: C('a'), ...F3, exclure_cp: true })
  proche(x.f2, 320 / 233, 'F2 a sans chat partagé : 320 ÷ 233 = 1,3733906')
  proche(x.f2_norm, (320 / 233 - 1) / 2, 'F2 a sans chat partagé normalisé : 0,1866953')
  // seuil de journées par défaut : 5 < 7 -> pas de chiffre
  proche((await une('F2', { c: C('a'), ...F })).f2, null, 'F2 a : 5 journées < jours_min = 7 -> pas de chiffre')
  // c : aucune journée de live (moyenne 0) -> D vide ; d : pas d'esquisse
  const c = await une('F2', { c: C('c'), ...F3 })
  egal(Number(c.n_jours), 0, 'F2 c : aucune journée de live')
  proche(c.f2, null, 'F2 c : pas de chiffre')
  proche((await une('F2', { c: C('d'), ...F3 })).f2, null, 'F2 d : pas d\'esquisse, pas de chiffre')
}

// ===================================================================================================================================
// S1 · part en commun d'une paire
// ===================================================================================================================================
{
  // a-b : journées qui comptent (les deux >= 20 actifs, couverture >= 80 %, non marquées) : 03, 04, 05, 06, 07
  //   part du jour = communs ÷ min(actifs) : 03 : 12 ÷ min(60, 40) = 0,30 ; 04 : 30 ÷ min(80, 40) = 0,75 (chat partagé détecté : avant le 05/12 et > 0,5) ;
  //   05 : 10 ÷ min(100, 50) = 0,20 ; 06 : 21 ÷ min(100, 60) = 0,35 ; 07 : 24 ÷ min(120, 60) = 0,40
  //   classées : 0,20 0,30 0,35 0,40 0,75 -> médiane 0,35 ; communs classés : 10 12 21 24 30 -> médiane 21 (non fragile)
  const r = await une('S1', { ca: C('a'), cb: C('b'), ...F, jours_min: 4 })
  egal([r.n_jours, r.n_cp].map(Number), [5, 1], 'S1 a-b : 5 journées, 1 en chat partagé détecté (04/12)')
  proche(r.part_mediane, 0.35, 'S1 a-b : médiane 0,35')
  proche(r.min_v, 0.2, 'S1 a-b : minimum 0,20'); proche(r.max_v, 0.75, 'S1 a-b : maximum 0,75')
  egal([Number(r.communs_mediane), r.fragile], [21, false], 'S1 a-b : communs médians 21, non fragile')
  // sans les journées-paires de chat partagé : 03, 05, 06, 07 : 0,20 0,30 0,35 0,40 -> médiane (0,30 + 0,35) ÷ 2 = 0,325 ; communs 10 12 21 24 -> 16,5 -> 17 : fragile
  const x = await une('S1', { ca: C('a'), cb: C('b'), ...F, jours_min: 4, exclure_cp: true })
  egal([Number(x.n_jours), Number(x.n_cp)], [4, 0], 'S1 a-b sans chat partagé : 4 journées')
  proche(x.part_mediane, 0.325, 'S1 a-b sans chat partagé : médiane (0,30 + 0,35) ÷ 2 = 0,325')
  proche(x.max_v, 0.4, 'S1 a-b sans chat partagé : maximum 0,40')
  egal([Number(x.communs_mediane), x.fragile], [17, true], 'S1 a-b sans chat partagé : médiane 16,5 arrondie à 17, fragile (< 20)')
  // seuil de journées par défaut (7) : 5 < 7 -> pas de chiffre, mais les journées sont comptées
  const s7 = await une('S1', { ca: C('a'), cb: C('b'), ...F })
  proche(s7.part_mediane, null, 'S1 a-b : 5 journées < 7 -> pas de chiffre')
  egal(Number(s7.n_jours), 5, 'S1 a-b : 5 journées comptées malgré l\'absence de chiffre')
  // l'ordre des deux chaînes ne change rien
  proche((await une('S1', { ca: C('b'), cb: C('a'), ...F, jours_min: 4 })).part_mediane, 0.35, 'S1 b-a : même résultat que a-b')
  // détail jour par jour
  egal((await run('S1j', { ca: C('a'), cb: C('b'), ...F })).map((j) => [j.d.slice(8), Number(j.communs), Number(j.base), Number(j.part), j.cp_paire]),
    [['03', 12, 40, 0.3, false], ['04', 30, 40, 0.75, true], ['05', 10, 50, 0.2, false], ['06', 21, 60, 0.35, false], ['07', 24, 60, 0.4, false]], 'S1j a-b : valeur de chaque journée')
  // a-c : journées 03, 04, 06 seulement (05 : c a 8 actifs ; 07 : c lacunaire ; 01 marquée ; 02 : c sans ligne) ; 20 ÷ min(60, 30) = 0,6667 ; 25 ÷ min(80, 30) = 0,8333 ; 15 ÷ min(100, 20) = 0,75
  const ac = await une('S1', { ca: C('a'), cb: C('c'), ...F, jours_min: 3 })
  egal([Number(ac.n_jours), Number(ac.n_cp)], [3, 2], 'S1 a-c : 3 journées, 2 en chat partagé détecté (03 et 04)')
  proche(ac.part_mediane, 0.75, 'S1 a-c : médiane 0,75'); proche(ac.min_v, 20 / 30, 'S1 a-c : minimum 20 ÷ 30'); proche(ac.max_v, 25 / 30, 'S1 a-c : maximum 25 ÷ 30')
  egal([Number(ac.communs_mediane), ac.fragile], [20, false], 'S1 a-c : communs médians 20 : non fragile (19 le serait, 20 non)')
  proche((await une('S1', { ca: C('a'), cb: C('c'), ...F, jours_min: 3, exclure_cp: true })).part_mediane, null, 'S1 a-c sans chat partagé : 1 journée < 3 -> pas de chiffre')
  // la date de fin du chat partagé repousse le marquage : avec cp_avant = 07/12, la journée du 06/12 (0,75) est aussi signalée : 3 journées
  egal(Number((await une('S1', { ca: C('a'), cb: C('c'), ...F, jours_min: 3, cp_avant: '2026-12-07' })).n_cp), 3, 'S1 a-c, cp_avant = 07/12 : 3 journées signalées')
  // seuil strict à 0,5 : b-d le 06/12 : 15 ÷ min(60, 30) = 0,50 exactement -> pas signalée, même avec cp_avant = 07/12
  const bd = await une('S1', { ca: C('b'), cb: C('d'), ...F, jours_min: 3, cp_avant: '2026-12-07' })
  egal(Number(bd.n_cp), 0, 'S1 b-d : 0,50 exactement n\'est pas « au-dessus de 0,5 »')
  // a-d : d ajoutée le 03/12 : 5 journées ; 5 ÷ 25 = 0,20 ; 8 ÷ 25 = 0,32 ; 12 ÷ 30 = 0,40 ; 10 ÷ 30 = 0,3333 ; 20 ÷ 30 = 0,6667 -> médiane 0,3333 ; communs 5 8 10 12 20 -> 10 : fragile
  const ad = await une('S1', { ca: C('a'), cb: C('d'), ...F, jours_min: 4 })
  egal(Number(ad.n_jours), 5, 'S1 a-d : 5 journées (d est suivie à partir du 03/12)')
  proche(ad.part_mediane, 10 / 30, 'S1 a-d : médiane 10 ÷ 30')
  egal([Number(ad.communs_mediane), ad.fragile], [10, true], 'S1 a-d : communs médians 10, fragile')
  // c-d : aucune ligne de matrice (communs = 0 sur les journées qui comptent : 03, 04, 06) : part 0, pas de division par zéro
  const cd = await une('S1', { ca: C('c'), cb: C('d'), ...F, jours_min: 3 })
  egal([Number(cd.n_jours)], [3], 'S1 c-d : 3 journées qui comptent')
  proche(cd.part_mediane, 0, 'S1 c-d : paire absente de la matrice -> 0')
}

// ===================================================================================================================================
// S5 · flux dirigés et asymétrie
// ===================================================================================================================================
{
  // a-b : journées 03..07 (01 marquée et 02 lacunaire écartées malgré leurs 1 000 passages) ; a -> b : 10+30+8+12+20 = 80 ; b -> a : 5+10+8+6+10 = 39
  //   rapport 80 ÷ 39 = 2,0512821 ; indice (80 − 39) ÷ (80 + 39) = 41 ÷ 119 = 0,3445378 ; passages 14+40+9+15+25 = 103 et 6+12+8+7+11 = 44 -> 147 ; dont raid 4 -> 4 ÷ 147
  const r = await une('S5', { ca: C('a'), cb: C('b'), ...F })
  egal([r.n_jours, r.n_cp, r.f_ab, r.f_ba].map(Number), [5, 1, 80, 39], 'S5 a-b : 5 journées, 1 signalée, 80 et 39 personnes-jours')
  proche(r.ratio_ab, 80 / 39, 'S5 a-b : 80 ÷ 39'); proche(r.indice, 41 / 119, 'S5 a-b : indice 41 ÷ 119'); proche(r.part_raid_max, 4 / 147, 'S5 a-b : part raid maximale 4 ÷ 147')
  egal(r.fragile, false, 'S5 a-b : 119 personnes-jours : non fragile')
  // sans la journée de chat partagé détecté (04/12) : a -> b : 50 ; b -> a : 29 ; rapport 50 ÷ 29 ; indice 21 ÷ 79 ; passages 63 + 32 = 95 ; raid 4 ÷ 95
  const x = await une('S5', { ca: C('a'), cb: C('b'), ...F, exclure_cp: true })
  egal([x.n_jours, x.f_ab, x.f_ba].map(Number), [4, 50, 29], 'S5 a-b sans chat partagé : 50 et 29')
  proche(x.ratio_ab, 50 / 29, 'S5 a-b sans chat partagé : 50 ÷ 29'); proche(x.indice, 21 / 79, 'S5 a-b sans chat partagé : 21 ÷ 79'); proche(x.part_raid_max, 4 / 95, 'S5 a-b sans chat partagé : 4 ÷ 95')
  // sens inverse : b -> a = 39 ; a -> b = 80 : rapport 39 ÷ 80 = 0,4875 ; indice −41 ÷ 119
  const y = await une('S5', { ca: C('b'), cb: C('a'), ...F })
  proche(y.ratio_ab, 39 / 80, 'S5 b-a : 39 ÷ 80'); proche(y.indice, -41 / 119, 'S5 b-a : indice −41 ÷ 119')
  // a-c : journées 03..06 (07 : c lacunaire écartée malgré 100 passages) ; a -> c : 10+20+5+5 = 40 ; c -> a : 0 -> rapport indéfini (null), indice (40 − 0) ÷ 40 = 1 ; raid 4+0+0+6 = 10 sur 12+25+6+6 = 49
  const ac = await une('S5', { ca: C('a'), cb: C('c'), ...F })
  egal([ac.n_jours, ac.f_ab, ac.f_ba].map(Number), [4, 40, 0], 'S5 a-c : 40 et 0')
  proche(ac.ratio_ab, null, 'S5 a-c : c -> a = 0 : pas de rapport (division par zéro évitée)')
  proche(ac.indice, 1, 'S5 a-c : indice 1'); proche(ac.part_raid_max, 10 / 49, 'S5 a-c : 10 ÷ 49')
  // a-d : 2 + 3 = 5 personnes-jours < 10 : aucun chiffre
  const ad = await une('S5', { ca: C('a'), cb: C('d'), ...F })
  egal([ad.f_ab, ad.f_ba].map(Number), [2, 3], 'S5 a-d : 2 et 3')
  proche(ad.ratio_ab, null, 'S5 a-d : volume 5 < 10 -> pas de rapport'); proche(ad.indice, null, 'S5 a-d : volume 5 < 10 -> pas d\'indice')
  // b-c : 6 + 5 = 11 : chiffre donné mais fragile (< 20) ; rapport 6 ÷ 5 = 1,2 ; indice 1 ÷ 11
  const bc = await une('S5', { ca: C('b'), cb: C('c'), ...F })
  proche(bc.ratio_ab, 1.2, 'S5 b-c : 6 ÷ 5'); proche(bc.indice, 1 / 11, 'S5 b-c : 1 ÷ 11'); egal(bc.fragile, true, 'S5 b-c : 11 < 20 : fragile')
  // aucune ligne de flux : c-d
  const cd = await une('S5', { ca: C('c'), cb: C('d'), ...F })
  egal([cd.f_ab, cd.f_ba].map(Number), [0, 0], 'S5 c-d : aucun flux'); proche(cd.indice, null, 'S5 c-d : volume 0 -> pas d\'indice')
}

// ===================================================================================================================================
// C1 · variation des viewers moyens et du pic entre deux fenêtres adjacentes
// ===================================================================================================================================
{
  // a, d1 = 07/12, n = 3 : A = 02, 03, 04 ; B = 05, 06, 07. A : 02 lacunaire écartée ; 03 (moyenne 100, pic 140) et 04 (120, 200) -> 2 jours, moyenne 110, pic 170
  //   B : (150, 250), (100, 180), (200, 300) -> moyenne 150, pic 730 ÷ 3 = 243,333
  //   C1 moyenne = 150 ÷ 110 − 1 = 4 ÷ 11 = 0,3636364 ; C1 pic = 243,333 ÷ 170 − 1 = 0,4313725
  const r = await une('C1', { c: C('a'), d1: J(7), n: 3, jours_min: 2, cp_avant: '2026-12-05' })
  egal([r.n_a, r.n_b].map(Number), [2, 3], 'C1 a : 2 journées en A, 3 en B')
  proche(r.moyenne_a, 110, 'C1 a : moyenne A = 110'); proche(r.moyenne_b, 150, 'C1 a : moyenne B = 150'); proche(r.pic_a, 170, 'C1 a : pic A = 170'); proche(r.pic_b, 730 / 3, 'C1 a : pic B = 243,333')
  proche(r.c1_moyenne, 4 / 11, 'C1 a : 150 ÷ 110 − 1 = 0,3636364'); proche(r.c1_pic, 730 / 3 / 170 - 1, 'C1 a : pic 243,333 ÷ 170 − 1 = 0,4313725')
  // seuil : 2 journées en A < jours_min = 3 -> pas de chiffre
  proche((await une('C1', { c: C('a'), d1: J(7), n: 3, jours_min: 3, cp_avant: '2026-12-05' })).c1_moyenne, null, 'C1 a : A n\'a que 2 journées < 3 -> pas de chiffre')
  // b, d1 = 06/12, n = 3 : A = 01, 02, 03 (la journée marquée du 01/12 est GARDÉE : le nombre annoncé par Twitch n'en dépend pas) : moyennes 50, 60, 70 -> 60 ; pics 70, 80, 90 -> 80
  //   B = 04, 05, 06 : 80, 90, 100 -> 90 ; pics 100, 110, 120 -> 110 ; C1 = 90 ÷ 60 − 1 = 0,5 ; pic 110 ÷ 80 − 1 = 0,375
  const b = await une('C1', { c: C('b'), d1: J(6), n: 3, jours_min: 3, cp_avant: '2026-12-05' })
  egal([b.n_a, b.n_b].map(Number), [3, 3], 'C1 b : 3 journées de chaque côté, journée marquée gardée')
  proche(b.c1_moyenne, 0.5, 'C1 b : 90 ÷ 60 − 1 = 0,5'); proche(b.c1_pic, 0.375, 'C1 b : 110 ÷ 80 − 1 = 0,375')
  // c : aucun jour de live -> aucune journée, pas de chiffre (pas de division par zéro)
  const c = await une('C1', { c: C('c'), d1: J(7), n: 3, jours_min: 1, cp_avant: '2026-12-05' })
  egal([c.n_a, c.n_b].map(Number), [0, 0], 'C1 c : aucun jour de live'); proche(c.c1_moyenne, null, 'C1 c : pas de chiffre')
}

// ===================================================================================================================================
// C2 · variation des viewers actifs entre deux fenêtres adjacentes
// ===================================================================================================================================
{
  // a, d1 = 07/12, n = 3, exclure_cp = false : A = 03 (60 actifs), 04 (80) ; 02 lacunaire écartée -> moyenne 70 ; B = 05, 06, 07 : 100, 100, 120 -> 106,667 ; C2 = 106,667 ÷ 70 − 1 = 11 ÷ 21
  const r = await une('C2', { c: C('a'), d1: J(7), n: 3, jours_min: 2, exclure_cp: false, cp_avant: '2026-12-05' })
  egal([r.n_a, r.n_b, r.n_cp_a, r.n_cp_b].map(Number), [2, 3, 2, 0], 'C2 a : 2 + 3 journées ; les 2 de A sont en chat partagé possible (la comparaison traverse la date de correction)')
  proche(r.moyenne_a, 70, 'C2 a : A = 70'); proche(r.moyenne_b, 320 / 3, 'C2 a : B = 106,667'); proche(r.c2, 11 / 21, 'C2 a : 106,667 ÷ 70 − 1 = 0,5238095')
  // base de comparaison (valeur par défaut du fichier : exclure_cp = true) : les journées de A sont avant le 05/12 : A est vide -> pas de chiffre
  const x = await une('C2', { c: C('a'), d1: J(7), n: 3, jours_min: 2, cp_avant: '2026-12-05' })
  egal(Number(x.n_a), 0, 'C2 a, exclure_cp = true (défaut) : A vide'); proche(x.c2, null, 'C2 a : pas de chiffre')
  // b, d1 = 06/12, n = 3 : A = 01 (marquée : ÉCARTÉE, la participation est partielle), 02 (30), 03 (40) -> 35 ; B = 04, 05, 06 : 40, 50, 60 -> 50 ; C2 = 50 ÷ 35 − 1 = 3 ÷ 7
  const b = await une('C2', { c: C('b'), d1: J(6), n: 3, jours_min: 2, exclure_cp: false, cp_avant: '2026-12-05' })
  egal([b.n_a, b.n_b].map(Number), [2, 3], 'C2 b : la journée marquée du 01/12 est écartée (contrairement à C1)')
  proche(b.c2, 3 / 7, 'C2 b : 50 ÷ 35 − 1 = 0,4285714')
  proche((await une('C2', { c: C('b'), d1: J(6), n: 3, jours_min: 3, exclure_cp: false, cp_avant: '2026-12-05' })).c2, null, 'C2 b : A n\'a que 2 journées < 3 -> pas de chiffre')
}

// ===================================================================================================================================
// C5 · heures de live
// ===================================================================================================================================
{
  // a : journées retenues = 01 (marquée, gardée), 03, 04, 05, 06, 07 (02 lacunaire écartée, avec son live de 10 h) = 6 ; lives : 5 h (01) + 2 h (03) + 3,5 h (04) + 4 h (05, finit le 06) + 2 h et 1 h (07) = 17,5 h ; 6 lives
  const r = await une('C5', { c: C('a'), ...F })
  egal([r.n_jours, r.n_lives].map(Number), [6, 6], 'C5 a : 6 journées retenues, 6 lives')
  proche(r.heures, 17.5, 'C5 a : 5 + 2 + 3,5 + 4 + 2 + 1 = 17,5 h'); proche(r.heures_par_jour, 17.5 / 6, 'C5 a : 17,5 ÷ 6 = 2,9166667 h par journée retenue')
  egal([r.n_fin_inconnue, r.n_debut_inconnu, r.n_lac].map(Number), [1, 0, 1], 'C5 a : 1 fin non observée, 1 journée lacunaire')
  // d : 5 journées suivies, aucun live : 0 heure, 0 par jour
  const d = await une('C5', { c: C('d'), ...F })
  egal([d.n_jours, d.n_lives, d.n_non_suivi].map(Number), [5, 0, 2], 'C5 d : 5 journées suivies, 2 non suivies, aucun live')
  proche(d.heures, 0, 'C5 d : 0 heure'); proche(d.heures_par_jour, 0, 'C5 d : 0 heure par jour')
  // d avant son ajout : aucune journée suivie -> heures_par_jour indéfini (division par zéro évitée)
  const d0 = await une('C5', { c: C('d'), d0: J(1), d1: J(2), cp_avant: '2026-12-05' })
  egal(Number(d0.n_jours), 0, 'C5 d avant l\'ajout : 0 journée'); proche(d0.heures_par_jour, null, 'C5 d avant l\'ajout : pas de chiffre')
}

// ===================================================================================================================================
// I1 · réciprocité des raids
// ===================================================================================================================================
{
  // a : raids reçus retenus : b (03/12 ; le doublon à 30 s et le raid du 02/12, couverture de a 60 %, sont écartés), c (05/12), d (05/12), externe (06/12) = 4
  //   partenaires SUIVIS : b, c, d = 3 ; a a raidé b (04/12 et 06/12) : réciproque ; a -> c le 07/12 est écarté (c lacunaire) ; a -> d : jamais -> 1 réciproque ; I1 = 1 ÷ 3
  const r = await une('I1', { c: C('a'), ...F, n_min: 3 })
  egal([r.n_raids_recus, r.n_partenaires, r.n_reciproques].map(Number), [4, 3, 1], 'I1 a : 4 raids reçus, 3 partenaires suivis, 1 réciproque')
  proche(r.i1, 1 / 3, 'I1 a : 1 ÷ 3')
  proche((await une('I1', { c: C('a'), ...F })).i1, null, 'I1 a : 3 partenaires < n_min = 5 -> pas de chiffre')
  // b : raids reçus : a (04/12 ; 06/12 : les deux suivants à 50 s et 50 s après le précédent sont écartés, règle du « raid précédent, gardé ou non »), d (04/12) = 3 ;
  //   partenaires a, d ; b a raidé a (03/12) et d (05/12) : 2 réciproques ; I1 = 1
  const b = await une('I1', { c: C('b'), ...F, n_min: 2 })
  egal([b.n_raids_recus, b.n_partenaires, b.n_reciproques].map(Number), [3, 2, 2], 'I1 b : 3 raids reçus (les doublons à 50 s en chaîne sont écartés), 2 partenaires, 2 réciproques')
  proche(b.i1, 1, 'I1 b : 2 ÷ 2 = 1')
  // d : reçu b -> d (05/12) ; partenaire b ; d a raidé a et b -> b réciproque ; a -> d : jamais : 1 partenaire, 1 réciproque
  const d = await une('I1', { c: C('d'), ...F, n_min: 1 })
  egal([d.n_raids_recus, d.n_partenaires, d.n_reciproques].map(Number), [1, 1, 1], 'I1 d : 1 raid reçu, 1 partenaire, 1 réciproque')
  // chaîne sans raid : division par zéro évitée
  const e = await une('I1', { c: C('e'), ...F, n_min: 0 })
  egal([e.n_raids_recus, e.n_partenaires].map(Number), [0, 0], 'I1 e : aucun raid'); proche(e.i1, null, 'I1 e : pas de chiffre (0 partenaire)')
  // réseau : paires {a,b} (réciproque), {a,c} (c -> a seulement), {a,d} (d -> a seulement), {b,d} (réciproque) = 4 paires, 2 réciproques -> 0,5 ; « externe » n'est pas une chaîne suivie
  const n = await une('I1r', { ...F, n_min: 4 })
  egal([n.n_paires, n.n_reciproques].map(Number), [4, 2], 'I1r : 4 paires, 2 réciproques'); proche(n.i1_reseau, 0.5, 'I1r : 2 ÷ 4 = 0,5')
  proche((await une('I1r', { ...F })).i1_reseau, null, 'I1r : 4 paires < n_min = 5 -> pas de chiffre')
  // une fenêtre sans aucun raid : pas de division par zéro
  const v = await une('I1r', { d0: J(1), d1: J(1), cp_avant: '2026-12-05', n_min: 0 })
  egal(Number(v.n_paires), 0, 'I1r : 01/12 : aucun raid'); proche(v.i1_reseau, null, 'I1r : pas de chiffre')
}

// ===================================================================================================================================
// I2 · bilan à 30 minutes
// ===================================================================================================================================
{
  // a, 02 au 07/12 : bilans (doublon du 03/12 écarté) : 7 ; complets : 03, 04, 05, 06 22:00, 07, 02 = 6 (le 06 20:00 est « live_coupe » : incomplet) ; lisibles : 03 et 07 = 2
  //   isolés (complets sans autre raid) : tous sauf celui du 05/12 = 5 ; exploitables (moyenne avant > 0) : 03 (120 ÷ 100 − 1 = 0,2), 04 (160 ÷ 200 − 1 = −0,2), 07 (75 ÷ 50 − 1 = 0,5), 02 (88 ÷ 80 − 1 = 0,1) = 4
  //   médiane de −0,2 ; 0,1 ; 0,2 ; 0,5 = (0,1 + 0,2) ÷ 2 = 0,15
  const r = await une('I2', { c: C('a'), d0: J(2), d1: J(7), n_min: 4 })
  egal([r.n_bilans, r.n_complets, r.n_lisibles, r.n_isoles, r.n_exploitables].map(Number), [7, 6, 2, 5, 4], 'I2 a : 7 bilans, 6 complets, 2 lisibles, 5 isolés, 4 exploitables')
  proche(r.part_lisibles, 2 / 6, 'I2 a : 2 lisibles ÷ 6 complets'); proche(r.tenue30_mediane, 0.15, 'I2 a : médiane (0,1 + 0,2) ÷ 2 = 0,15')
  proche((await une('I2', { c: C('a'), d0: J(2), d1: J(7) })).tenue30_mediane, null, 'I2 a : 4 exploitables < n_min = 5 -> pas de chiffre')
  // sans le 02/12 : 6 bilans, 5 complets, 4 isolés, 3 exploitables (0,2 ; −0,2 ; 0,5) -> médiane 0,2
  const x = await une('I2', { c: C('a'), d0: J(3), d1: J(7), n_min: 3 })
  egal([x.n_bilans, x.n_complets, x.n_isoles, x.n_exploitables].map(Number), [6, 5, 4, 3], 'I2 a du 03 au 07/12 : 6 bilans, 5 complets, 4 isolés, 3 exploitables')
  proche(x.tenue30_mediane, 0.2, 'I2 a du 03 au 07/12 : médiane de −0,2 ; 0,2 ; 0,5 = 0,2')
  // chaîne sans bilan : zéros et pas de chiffre
  const b = await une('I2', { c: C('b'), d0: J(2), d1: J(7), n_min: 0 })
  egal([b.n_bilans, b.n_complets].map(Number), [0, 0], 'I2 b : aucun bilan'); proche(b.part_lisibles, null, 'I2 b : pas de part (0 complet)'); proche(b.tenue30_mediane, null, 'I2 b : pas de chiffre')
}

// ===================================================================================================================================
// S2 · densité du réseau, S3 · centralité (nombre de voisines solides)
// ===================================================================================================================================
{
  // journées qui comptent par paire (les deux >= 20 actifs, couvertures >= 80 %, non marquées) et communs :
  //   a-b : 03 04 05 06 07 : 12 30 10 21 24 -> médiane 21 : solide ; a-c : 03 04 06 : 20 25 15 -> 20 : solide ; b-c : 03 04 06 : 22 24 18 -> 22 : solide
  //   a-d : 03..07 : 5 8 12 10 20 -> 10 ; b-d : 03..07 : 3 5 6 15 9 -> 6 ; c-d : 03 04 06 : 0 0 0 -> 0 : retenues, non solides
  //   chaînes éligibles (au moins 3 journées retenues à 20 actifs ou plus) : a (5), b (6), c (3 : 03, 04, 06), d (5) = 4 ; e n'a que 12 actifs
  //   densité = 3 paires solides ÷ (4 × 3 ÷ 2 = 6 paires possibles) = 0,5
  const s = await une('S2', { ...F, jours_min: 3 })
  egal([s.n_chaines, s.n_paires_retenues, s.n_paires_solides].map(Number), [4, 6, 3], 'S2 : 4 chaînes éligibles, 6 paires retenues, 3 solides')
  proche(s.densite, 0.5, 'S2 : 3 ÷ 6 = 0,5')
  // degrés : a (b, c) = 2 ; b (a, c) = 2 ; c (a, b) = 2 ; d = 0
  egal((await run('S3', { ...F, jours_min: 3 })).map((r) => [r.c, Number(r.degre)]), [['chaine_a', 2], ['chaine_b', 2], ['chaine_c', 2], ['chaine_d', 0]], 'S3 : degrés 2, 2, 2, 0')
  // sans les journées-paires de chat partagé détecté : a-c (une seule journée reste), b-c (une seule) ne sont plus retenues ; a-b : 03 05 06 07 : 12 10 21 24 -> 16,5 -> 17 : fragile
  //   retenues : a-b, a-d, b-d, c-d = 4 ; solides : 0 ; chaînes éligibles inchangées : 4 -> densité 0
  const x = await une('S2', { ...F, jours_min: 3, exclure_cp: true })
  egal([x.n_chaines, x.n_paires_retenues, x.n_paires_solides].map(Number), [4, 4, 0], 'S2 sans chat partagé : 4 chaînes, 4 paires retenues, 0 solide')
  proche(x.densite, 0, 'S2 sans chat partagé : densité 0')
  egal((await run('S3', { ...F, jours_min: 3, exclure_cp: true })).map((r) => Number(r.degre)), [0, 0, 0, 0], 'S3 sans chat partagé : degrés 0')
  // seuil par défaut (7 journées) : aucune chaîne éligible -> pas de densité
  const d7 = await une('S2', { ...F })
  egal(Number(d7.n_chaines), 0, 'S2 : jours_min = 7 : aucune chaîne éligible'); proche(d7.densite, null, 'S2 : pas de densité sous 2 chaînes')
}

console.log(`${total} vérifications, ${echecs} échec(s)`)
await db.close()
process.exit(echecs ? 1 : 0)
