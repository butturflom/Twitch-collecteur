// Test de la couverture d'écoute par jour (build_daily_coverage, backfill_daily_coverage, table daily_coverage), de son appel isolé dans
// run_daily_overlap_rollup, de sa sécurité, puis ESSAI SUR LES CAS CONNUS : les seuils d'affichage de la couverture écrits dans
// ETUDE-STATISTIQUE.md §10.3 appliqués à des journées reconstituées (11/12/2026, lot S2). Base en mémoire (PGlite) : aucune connexion à
// Supabase, rien n'est écrit dans le dépôt. schema.sql est chargé EN ENTIER deux fois (c'est aussi le test de rejeu).
//
// PGlite n'est pas une dépendance du dépôt (voir l'en-tête de scripts/test-resumes-quotidiens.mjs) :
//   node scripts/test-couverture.mjs C:\Users\User\AppData\Local\Temp\io1-pglite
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
  if (!ok) { echecs++; console.log(`ÉCHEC : ${libelle}${detail !== undefined ? '\n  ' + JSON.stringify(detail) : ''}`) }
}
const egal = (a, b, libelle) => verifier(JSON.stringify(a) === JSON.stringify(b), libelle, { obtenu: a, attendu: b })
async function nouvelleBase() {
  const db = new PGlite()
  await db.exec(`create role anon; create role authenticated; create role service_role;`)
  await db.exec(schema) // 1er passage : base neuve
  await db.exec(schema) // 2e passage : rejeu complet (rien ne doit échouer)
  return db
}
const lignes = async (db, sql, params) => (await db.query(sql, params)).rows
const H = 3600000
// heure locale de Paris « AAAA-MM-JJ HH:MM:SS » -> millisecondes
const ms = async (db, local) => Number((await lignes(db, `select (extract(epoch from ($1::timestamp at time zone 'Europe/Paris'))*1000)::bigint as t`, [local]))[0].t)
const ec = (db, c, s, e) => db.query(`insert into ecoute (c, s, e) values ($1, $2, $3)`, [c, s, e])
const cov = async (db, ...jours) => (await lignes(db, `select d, c, listened_s, periods from daily_coverage ${jours.length ? `where d = any($1)` : ''} order by d, c`, jours.length ? [jours] : undefined))
const ls = async (db, d, c) => (await lignes(db, `select listened_s from daily_coverage where d = $1 and c = $2`, [d, c]))[0]?.listened_s
const jourParis = async (db, k) => (await lignes(db, `select to_char((now() at time zone 'Europe/Paris')::date - $1::int, 'YYYY-MM-DD') as j`, [k]))[0].j

// =====================================================================================================================================
// 1. Calcul : union, découpe par jour de Paris, changement d'heure, plafond, jour en cours
// =====================================================================================================================================
{
  const db = await nouvelleBase()
  // -- union : le cas du 29/11 (périodes d'une même chaîne qui se chevauchent)
  const j29 = '2026-11-29'
  const a0 = await ms(db, '2026-11-29 00:00:00'), a1 = await ms(db, '2026-11-30 00:00:00')
  await ec(db, 'a', a0, a1)                       // toute la journée
  await ec(db, 'a', a0 + 10 * H, a0 + 14 * H)     // chevauche la précédente : ne doit rien ajouter
  await ec(db, 'b', a0, a0 + 12 * H)
  await ec(db, 'b', a0 + 10 * H, a0 + 14 * H)     // chevauchement partiel : union = 14 h
  await ec(db, 'b', a0 + 20 * H, a0 + 22 * H)     // disjointe : +2 h
  await ec(db, 'b', a0 + 22 * H, a0 + 23 * H)     // contiguë à la précédente : +1 h
  await ec(db, 'e', a0 + 5 * H, a0 + 5 * H)       // période vide (s = e) : aucune ligne
  // -- période qui traverse minuit Paris : 03/12 22:00 -> 04/12 03:00
  await ec(db, 'c', await ms(db, '2026-12-03 22:00:00'), await ms(db, '2026-12-04 03:00:00'))
  // -- période de plusieurs jours : 01/12 12:00 -> 04/12 06:00
  await ec(db, 'm', await ms(db, '2026-12-01 12:00:00'), await ms(db, '2026-12-04 06:00:00'))
  // -- changement d'heure d'octobre (jour de 25 h) : 24/10 12:00 -> 26/10 12:00 ; mars (jour de 23 h) : 28/03 00:00 -> 31/03 00:00
  await ec(db, 'o', await ms(db, '2026-10-24 12:00:00'), await ms(db, '2026-10-26 12:00:00'))
  await ec(db, 'p', await ms(db, '2026-03-28 00:00:00'), await ms(db, '2026-03-31 00:00:00'))
  // -- 25 h d'écoute continue le jour des 25 h : de minuit à minuit, 90 000 s ; et 24 h depuis minuit : 86 400 s (pas 100 %)
  await ec(db, 'q', await ms(db, '2026-10-25 00:00:00'), await ms(db, '2026-10-25 00:00:00') + 24 * H)
  // -- une période qui commence avant minuit, finit pile à minuit : rien le jour suivant
  await ec(db, 'r', await ms(db, '2026-12-05 20:00:00'), await ms(db, '2026-12-06 00:00:00'))

  // jour en cours et futur : jamais écrits
  const T = await jourParis(db, 0), hier = await jourParis(db, 1)
  const t0 = await ms(db, `${T} 00:00:00`)
  await ec(db, 'z', t0 - 36 * H, t0 + 30 * H)     // hier (24 h), avant-hier (12 h), aujourd'hui et demain (écoutés mais pas terminés)

  const nb = (await lignes(db, `select backfill_daily_coverage() as n`))[0].n
  const tout = await cov(db)

  egal(await ls(db, j29, 'a'), 86400, '29/11 : double écoute, l\'union plafonne à 24 h (pas 105 %)')
  egal((await lignes(db, `select periods from daily_coverage where d = $1 and c = 'a'`, [j29]))[0].periods, 2, '29/11 : periods = 2 périodes qui touchent le jour')
  egal(await ls(db, j29, 'b'), 17 * 3600, 'chevauchement partiel + disjointe + contiguë : 14 h + 2 h + 1 h = 17 h')
  egal((await lignes(db, `select periods from daily_coverage where d = $1 and c = 'b'`, [j29]))[0].periods, 4, 'periods = 4')
  egal(await ls(db, j29, 'e'), undefined, 'période vide (s = e) : pas de ligne')
  egal(await ls(db, '2026-12-03', 'c'), 2 * 3600, 'traverse minuit : 2 h le 03/12')
  egal(await ls(db, '2026-12-04', 'c'), 3 * 3600, 'traverse minuit : 3 h le 04/12')
  egal(await ls(db, '2026-12-01', 'm'), 12 * 3600, 'plusieurs jours : 12 h le premier jour')
  egal(await ls(db, '2026-12-02', 'm'), 86400, 'plusieurs jours : 24 h au milieu')
  egal(await ls(db, '2026-12-03', 'm'), 86400, 'plusieurs jours : 24 h au milieu (2)')
  egal(await ls(db, '2026-12-04', 'm'), 6 * 3600, 'plusieurs jours : 6 h le dernier jour')
  egal(await ls(db, '2026-12-05', 'm'), undefined, 'plusieurs jours : rien après la fin')
  egal(await ls(db, '2026-10-24', 'o'), 12 * 3600, 'octobre : 12 h le 24/10')
  egal(await ls(db, '2026-10-25', 'o'), 25 * 3600, 'octobre : jour de 25 h entièrement écouté = 90 000 s')
  egal(await ls(db, '2026-10-26', 'o'), 12 * 3600, 'octobre : 12 h le 26/10')
  egal(await ls(db, '2026-03-29', 'p'), 23 * 3600, 'mars : jour de 23 h entièrement écouté = 82 800 s (plafond = vraie longueur du jour)')
  egal(await ls(db, '2026-03-28', 'p'), 86400, 'mars : 24 h le 28/03')
  egal(await ls(db, '2026-03-30', 'p'), 86400, 'mars : 24 h le 30/03')
  egal(await ls(db, '2026-10-25', 'q'), 86400, 'jour de 25 h : 24 h d\'écoute depuis minuit = 86 400 s, soit 96 % du jour, pas 100 %')
  egal(await ls(db, '2026-12-05', 'r'), 4 * 3600, 'fin pile à minuit : 4 h le 05/12')
  egal(await ls(db, '2026-12-06', 'r'), undefined, 'fin pile à minuit : rien le 06/12')
  // plafond : aucune valeur ne dépasse la durée réelle du jour
  const depassements = await lignes(db, `select d, c, listened_s from daily_coverage where listened_s > case d when '2026-10-25' then 90000 when '2026-03-29' then 82800 else 86400 end or listened_s <= 0`)
  egal(depassements, [], 'aucune valeur ne dépasse la durée du jour, aucune valeur nulle ou négative')
  // jour en cours exclu
  egal(await ls(db, hier, 'z'), 86400, 'hier : écrit')
  egal(await ls(db, await jourParis(db, 2), 'z'), 12 * 3600, 'avant-hier : 12 h')
  egal(await ls(db, T, 'z'), undefined, 'jour en cours : jamais écrit')
  egal((await lignes(db, `select count(*)::int as n from daily_coverage where d >= $1`, [T]))[0].n, 0, 'aucune ligne pour aujourd\'hui ni après')
  egal((await lignes(db, `select build_daily_coverage((now() at time zone 'Europe/Paris')::date) as n`))[0].n, 0, 'build_daily_coverage(aujourd\'hui) renvoie 0')
  egal((await lignes(db, `select build_daily_coverage((now() at time zone 'Europe/Paris')::date + 5) as n`))[0].n, 0, 'build_daily_coverage(jour futur) renvoie 0')
  egal(nb, tout.length, 'le rattrapage renvoie le nombre de lignes écrites')

  // -- rejouable
  const S1 = JSON.stringify(tout)
  egal((await lignes(db, `select backfill_daily_coverage() as n`))[0].n, 0, 'rattrapage rejoué : aucune ligne réécrite')
  verifier(S1 === JSON.stringify(await cov(db)), 'rattrapage rejoué : table identique')

  // -- jour par jour = rattrapage
  await db.query(`truncate daily_coverage`)
  const jours = (await lignes(db, `select to_char(g, 'YYYY-MM-DD') as j from generate_series(date '2026-03-01', (now() at time zone 'Europe/Paris')::date + 3, interval '1 day') g`)).map((r) => r.j)
  for (const j of jours) await db.query(`select build_daily_coverage($1::date)`, [j])
  verifier(S1 === JSON.stringify(await cov(db)), 'build_daily_coverage jour par jour = rattrapage')

  // -- jamais remplacé par moins : la purge raccourcit « ecoute », pas le résumé
  await db.query(`delete from ecoute where c = 'a'`)                  // 29/11 : plus de source
  await db.query(`delete from ecoute where c = 'b' and s = $1`, [a0 + 20 * H])   // retire 2 h de b
  await db.query(`select backfill_daily_coverage()`)
  egal(await ls(db, j29, 'a'), 86400, 'source purgée : le résumé de a reste')
  egal(await ls(db, j29, 'b'), 17 * 3600, 'source raccourcie : le résumé de b n\'est pas remplacé par moins (17 h, pas 15 h)')
  await db.query(`delete from ecoute`)                                // purge totale
  egal((await lignes(db, `select backfill_daily_coverage() as n`))[0].n, 0, 'ecoute vide : le rattrapage ne fait rien')
  verifier(S1 === JSON.stringify(await cov(db)), 'ecoute vidée : daily_coverage inchangée')
  // remplacé par plus : une période arrivée en retard
  await ec(db, 'b', a0, a0 + 20 * H)                                  // 20 h seulement ce jour-là, mais plus que 17 h
  await db.query(`select build_daily_coverage(date '2026-11-29')`)
  egal(await ls(db, j29, 'b'), 20 * 3600, 'une valeur plus grande remplace la plus petite')
  egal((await lignes(db, `select periods from daily_coverage where d = $1 and c = 'b'`, [j29]))[0].periods, 1, 'periods suit la valeur retenue')

  // -- rejeu complet de schema.sql avec des données
  const avant = JSON.stringify(await cov(db))
  await db.exec(schema)
  verifier(avant === JSON.stringify(await cov(db)), 'rejeu complet de schema.sql : daily_coverage inchangé')

  // ---- Sécurité (copie du motif de daily_followers) ----
  const cat = async (sql, p) => (await lignes(db, sql, p))[0]
  egal((await cat(`select relrowsecurity as v from pg_class where relname = 'daily_coverage'`)).v, true, 'RLS activée')
  const pol = await lignes(db, `select polname, polcmd, pg_get_expr(polqual, polrelid) as q, (select array_agg(rolname order by rolname) from pg_roles where oid = any(polroles)) as roles from pg_policy where polrelid = 'daily_coverage'::regclass`)
  egal(pol.length, 1, 'une seule politique')
  verifier(pol[0].polname === 'read_all' && pol[0].polcmd === 'r' && /board_ok/.test(pol[0].q) && !/^true$/.test(pol[0].q), 'politique de lecture via board_ok(), jamais « true »', pol[0])
  egal(pol[0].roles, ['anon', 'authenticated'], 'politique réservée à anon et authenticated')
  for (const r of ['anon', 'authenticated']) {
    for (const p of ['INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'])
      egal((await cat(`select has_table_privilege($1, 'daily_coverage', $2) as v`, [r, p])).v, false, `${r} : pas de ${p}`)
    egal((await cat(`select has_table_privilege($1, 'daily_coverage', 'SELECT') as v`, [r])).v, true, `${r} : SELECT (filtré par la RLS)`)
  }
  egal((await cat(`select has_table_privilege('service_role', 'daily_coverage', 'INSERT') as v`)).v, true, 'service_role peut écrire')
  for (const f of ['build_daily_coverage(date)', 'backfill_daily_coverage()']) {
    for (const r of ['anon', 'authenticated', 'public'])
      egal((await cat(`select has_function_privilege($1, $2, 'EXECUTE') as v`, [r, f])).v, false, `${r} : pas d'EXECUTE sur ${f}`)
    egal((await cat(`select has_function_privilege('service_role', $1, 'EXECUTE') as v`, [f])).v, true, `service_role : EXECUTE sur ${f}`)
    const cfg = (await cat(`select proconfig as v from pg_proc where oid = $1::regprocedure`, [f])).v
    verifier(Array.isArray(cfg) && cfg.some((x) => x.startsWith('search_path=')), `search_path fixé sur ${f}`, cfg)
  }
  await db.exec(`set role anon`)
  egal((await lignes(db, `select count(*)::int as n from daily_coverage`))[0].n, 0, 'anon sans code du tableau : zéro ligne')
  let refus = null
  try { await db.exec(`insert into daily_coverage values ('2026-01-01', 'x', 1, 1)`) } catch (e) { refus = e.message }
  verifier(refus && /permission denied/i.test(refus), 'anon ne peut pas écrire', refus)
  refus = null
  try { await db.exec(`select build_daily_coverage(date '2026-12-03')`) } catch (e) { refus = e.message }
  verifier(refus && /permission denied/i.test(refus), 'anon ne peut pas lancer build_daily_coverage', refus)
  await db.exec(`reset role`)
  await db.exec(`set role authenticated`)
  const lecture = async (t) => { try { return (await lignes(db, `select count(*)::int as n from ${t}`))[0].n } catch (e) { return /permission denied/i.test(e.message) ? 'refusé' : e.message } }
  egal(await lecture('daily_coverage'), await lecture('daily_streamer_rollup'), 'authenticated : daily_coverage se comporte comme daily_streamer_rollup')
  verifier([0, 'refusé'].includes(await lecture('daily_coverage')), 'authenticated ne lit aucune ligne de daily_coverage', await lecture('daily_coverage'))
  await db.exec(`reset role`)
  await db.close()
}

// =====================================================================================================================================
// 2. Appel dans run_daily_overlap_rollup : chemin avec présences, chemin sans présences, isolement d'une panne
// =====================================================================================================================================
{
  const db = await nouvelleBase()
  const j = async (k) => jourParis(db, k)
  const J3 = await j(3), J2 = await j(2), J1 = await j(1)
  const m3 = await ms(db, `${J3} 00:00:00`), m2 = await ms(db, `${J2} 00:00:00`), m1 = await ms(db, `${J1} 00:00:00`)
  await ec(db, 'a', m3 + 6 * H, m3 + 18 * H); await ec(db, 'a', m2 + 1 * H, m2 + 2 * H); await ec(db, 'a', m1, m1 + 5 * H)
  // jour 3 : avec présences ; jour 2 : sans présence (rollup existant) ; jour 1 : avec présences, panne simulée
  await db.query(`insert into presence (u, c, d, g, f, l, n) values ('u1', 'a', $1, 'g', $2, $2, 4)`, [J3, m3 + 7 * H])
  await db.query(`insert into daily_streamer_rollup (d, c, unique_chatters, total_messages) values ($1, 'a', 3, 9)`, [J2])
  await db.query(`select run_daily_overlap_rollup($1::date)`, [J3])
  egal(await ls(db, J3, 'a'), 12 * 3600, 'chemin avec présences : couverture écrite par la routine de nuit')
  await db.query(`select run_daily_overlap_rollup($1::date)`, [J2])
  egal(await ls(db, J2, 'a'), 3600, 'chemin sans présence : couverture écrite quand même')
  egal((await lignes(db, `select unique_chatters::int as u from daily_streamer_rollup where d = $1`, [J2]))[0].u, 3, 'chemin sans présence : le rollup existant n\'est pas écrasé')
  const avant = JSON.stringify([await cov(db), await lignes(db, `select * from daily_streamer_rollup order by d, c`)])
  await db.query(`select run_daily_overlap_rollup($1::date)`, [J3]); await db.query(`select run_daily_overlap_rollup($1::date)`, [J2])
  verifier(avant === JSON.stringify([await cov(db), await lignes(db, `select * from daily_streamer_rollup order by d, c`)]), 'routine de nuit rejouée : mêmes lignes')

  // panne simulée de build_daily_coverage
  await db.exec(`create or replace function build_daily_coverage(target_date date) returns integer language plpgsql as $$ begin raise exception 'panne simulée'; end $$;`)
  await db.query(`insert into presence (u, c, d, g, f, l, n) values ('u9', 'q', $1, 'g', $2, $2, 2)`, [J1, m1 + 3 * H])
  let erreur = null
  try { await db.query(`select run_daily_overlap_rollup($1::date)`, [J1]) } catch (e) { erreur = e.message }
  verifier(erreur === null, 'chemin avec présences : la panne de build_daily_coverage n\'annule pas la nuit', erreur)
  egal((await lignes(db, `select c, unique_chatters::int as u from daily_streamer_rollup where d = $1`, [J1])), [{ c: 'q', u: 1 }], 'chemin avec présences : le rollup du jour est écrit malgré la panne')
  egal(await ls(db, J1, 'a'), undefined, 'panne : pas de couverture écrite pour le jour')
  erreur = null
  try { await db.query(`select run_daily_overlap_rollup($1::date)`, [J2]) } catch (e) { erreur = e.message }
  verifier(erreur === null, 'chemin sans présence : la panne n\'annule pas la nuit', erreur)
  await db.close()
}

// =====================================================================================================================================
// 3. ESSAI SUR LES CAS CONNUS. Seuils de ETUDE-STATISTIQUE.md §10.3, écrits avant cet essai (à valider par l'utilisateur).
// =====================================================================================================================================
const SEUIL_COMPLETE = 95   // % : couverture >= 95 : complète
const SEUIL_PARTIELLE = 80  // % : de 80 inclus à 95 exclu : partielle ; en dessous : lacunaire
const niveau = (pct) => (pct >= SEUIL_COMPLETE ? 'complète' : pct >= SEUIL_PARTIELLE ? 'partielle' : 'lacunaire')
{
  const db = await nouvelleBase()
  const N = 100
  // chaque cas : un jour de Paris, une construction de périodes pour 100 chaînes, la couverture attendue et le niveau attendu
  // d = journée, trous = liste de [début, fin] en secondes depuis minuit ; le reste est écouté. Sans trou : journée entière.
  const cas = [
    { d: '2026-12-02', nom: '02/12, trou 15:09 à 17:53', trous: [[15 * 3600 + 9 * 60, 17 * 3600 + 53 * 60]], pct: 100 * (86400 - 9840) / 86400, niv: 'partielle' },
    { d: '2026-12-09', nom: '09/12, trou de 6 h 25', trous: [[9 * 3600, 9 * 3600 + 6 * 3600 + 25 * 60]], pct: 100 * (86400 - 23100) / 86400, niv: 'lacunaire' },
    { d: '2026-11-24', nom: '24/11, 49,0 % (union)', fin: Math.round(0.490 * 86400), pct: 49.0, niv: 'lacunaire' },
    { d: '2026-11-26', nom: '26/11, 51,8 %', fin: Math.round(0.518 * 86400), pct: 51.8, niv: 'lacunaire' },
    { d: '2026-11-23', nom: '23/11, 59,7 % (union)', fin: Math.round(0.597 * 86400), pct: 59.7, niv: 'lacunaire' },
    { d: '2026-11-20', nom: '20/11, 75,3 %', fin: Math.round(0.753 * 86400), pct: 75.3, niv: 'lacunaire' },
    { d: '2026-11-30', nom: 'journée à 99 %', fin: Math.round(0.99 * 86400), pct: 99, niv: 'complète' },
    { d: '2026-12-08', nom: 'journée normale à 96 %', fin: Math.round(0.96 * 86400), pct: 96, niv: 'complète' },
    { d: '2026-12-07', nom: 'journée à 100 %', fin: 86400, pct: 100, niv: 'complète' },
    { d: '2026-12-06', nom: 'limite haute : 95 % pile', fin: Math.round(0.95 * 86400), pct: 95, niv: 'complète' },
    { d: '2026-12-05', nom: 'juste sous 95 % (94,9 %)', fin: Math.round(0.949 * 86400), pct: 94.9, niv: 'partielle' },
    { d: '2026-12-04', nom: 'limite basse : 80 % pile', fin: Math.round(0.80 * 86400), pct: 80, niv: 'partielle' },
    { d: '2026-12-03', nom: 'juste sous 80 % (79,9 %)', fin: Math.round(0.799 * 86400), pct: 79.9, niv: 'lacunaire' },
  ]
  for (const k of cas) {
    const t0 = await ms(db, `${k.d} 00:00:00`)
    const segs = k.trous
      ? [[0, k.trous[0][0]], [k.trous[0][1], 86400]]
      : [[0, k.fin]]
    for (const [a, b] of segs) await db.query(`insert into ecoute (c, s, e) select 'ch' || g, $1::bigint + $2::bigint * 1000, $1::bigint + $3::bigint * 1000 from generate_series(1, $4::int) g`, [t0, a, b, N])
  }
  // 29/11 : double écoute sur 100 chaînes : une période de 24 h et une seconde qui recouvre 5,5 % de la journée (105,5 % en additionnant)
  {
    const t0 = await ms(db, '2026-11-29 00:00:00')
    await db.query(`insert into ecoute (c, s, e) select 'ch' || g, $1::bigint, $1::bigint + 86400000 from generate_series(1, 100) g`, [t0])
    await db.query(`insert into ecoute (c, s, e) select 'ch' || g, $1::bigint + 1000, $1::bigint + 1000 + 4752000 from generate_series(1, 100) g`, [t0])
  }
  // une chaîne sur 100 jamais écoutée un jour donné : le réseau reste à 99 %, mais cette chaîne est à 0 % (pas de ligne)
  {
    const t0 = await ms(db, '2026-11-27 00:00:00')
    await db.query(`insert into ecoute (c, s, e) select 'ch' || g, $1::bigint, $1::bigint + 86400000 from generate_series(1, 99) g`, [t0])
  }
  await db.query(`select backfill_daily_coverage()`)

  const reseau = async (d) => {
    const r = (await lignes(db, `select sum(listened_s)::float8 as s, count(*)::int as n from daily_coverage where d = $1`, [d]))[0]
    return { pct: 100 * r.s / (86400 * N), pctSurLignes: 100 * r.s / (86400 * r.n), n: r.n }
  }
  console.log('Essai sur les cas connus (seuils : complète >= 95 %, partielle de 80 à 95 % exclu, lacunaire < 80 %)')
  for (const k of cas) {
    const r = await reseau(k.d)
    const nv = niveau(r.pct)
    console.log(`  ${k.nom.padEnd(32)} couverture réseau ${r.pct.toFixed(1).padStart(5)} %  ->  ${nv}`)
    verifier(Math.abs(r.pct - k.pct) < 0.05, `${k.nom} : couverture calculée = ${k.pct.toFixed(1)} % (obtenu ${r.pct.toFixed(2)})`)
    egal(nv, k.niv, `${k.nom} : classé « ${k.niv} »`)
  }
  // les trous connus ne sont jamais « complète » ; la journée à 99 % l'est
  for (const d of ['2026-12-02', '2026-12-09', '2026-11-24', '2026-11-26', '2026-11-23', '2026-11-20'])
    verifier(niveau((await reseau(d)).pct) !== 'complète', `${d} : trou connu, jamais « complète »`)
  verifier(niveau((await reseau('2026-11-30')).pct) === 'complète', '99 % : « complète »')
  // 29/11 : naïf = 105,5 %, union = 100 %
  const naif = (await lignes(db, `select 100 * sum(least(e, $2::bigint) - greatest(s, $1::bigint)) / (86400000.0 * 100) as p from ecoute where s < $2 and e > $1`, [await ms(db, '2026-11-29 00:00:00'), await ms(db, '2026-11-30 00:00:00')]))[0].p
  verifier(Math.abs(naif - 105.5) < 0.05, 'cas du 29/11 : la somme brute des périodes donne 105,5 %', naif)
  const r29 = await reseau('2026-11-29')
  verifier(Math.abs(r29.pct - 100) < 0.001, 'cas du 29/11 : l\'union donne 100 %', r29.pct)
  egal(niveau(r29.pct), 'complète', '29/11 : couverture « complète » (la double écoute est une marque à part, §10.4)')
  // chaîne absente : le réseau cache la lacune si on prend les lignes pour dénominateur
  const r27 = await reseau('2026-11-27')
  verifier(Math.abs(r27.pct - 99) < 0.001 && Math.abs(r27.pctSurLignes - 100) < 0.001, 'chaîne jamais écoutée : 99 % sur 100 chaînes suivies, mais 100 % si on divise par les seules lignes (à ne pas faire)', r27)
  egal((await lignes(db, `select count(*)::int as n from daily_coverage where d = '2026-11-27'`))[0].n, 99, 'la chaîne jamais écoutée n\'a pas de ligne')
  // niveau par chaîne le 02/12 : chaque chaîne est à 88,6 %
  const par = (await lignes(db, `select distinct listened_s from daily_coverage where d = '2026-12-02'`))
  egal(par.length, 1, '02/12 : les 100 chaînes ont la même couverture')
  egal(niveau(100 * par[0].listened_s / 86400), 'partielle', '02/12 : chaque chaîne est « partielle »')
  await db.close()
}

// =====================================================================================================================================
// Pauses voulues (26/12/2026, D26-11) : une chaîne hors ligne qu'on n'écoute pas exprès n'est pas une panne ; une vraie panne reste visible
// =====================================================================================================================================
{
  const db = await nouvelleBase()
  const jour = '2026-12-10', t0 = await ms(db, `${jour} 00:00:00`)
  const envoyer = (p) => db.query(`select ingest($1::jsonb)`, [JSON.stringify(p)])
  const pc = async (c) => (await lignes(db, `select listened_s, periods, paused_s from daily_coverage where d = $1 and c = $2`, [jour, c]))[0]
  await envoyer({
    batch: 'p1',
    ecoute: [{ c: 'tourne', s: t0 + 18 * H, e: t0 + 22 * H }, { c: 'panne', s: t0 + 18 * H, e: t0 + 20 * H }, { c: 'chevauche', s: t0, e: t0 + 12 * H }, { c: 'temoin', s: t0, e: t0 + 6 * H }],
    pauses: [
      { c: 'tourne', s: t0 - 5 * H, e: t0 + 18 * H }, { c: 'tourne', s: t0 + 22 * H, e: t0 + 30 * H }, // hors ligne hors du live, déborde des deux côtés
      { c: 'panne', s: t0, e: t0 + 18 * H },                                                          // collecteur arrêté de 20 h à minuit
      { c: 'chevauche', s: t0 + 10 * H, e: t0 + 24 * H },                                             // 2 h de chevauchement avec l'écoute
      { c: 'absente', s: t0, e: t0 + 24 * H }, { c: 'vide', s: t0, e: t0 },
    ],
  })
  await envoyer({ batch: 'p2', pauses: [{ c: 'absente', s: t0, e: t0 + 2 * H }] }) // une fin plus courte ne raccourcit rien
  await db.query(`select backfill_daily_coverage()`)
  egal(await pc('tourne'), { listened_s: 4 * 3600, periods: 1, paused_s: 20 * 3600 }, 'live entièrement écouté : 4 h écoutées, 20 h de pause')
  egal(await pc('panne'), { listened_s: 2 * 3600, periods: 1, paused_s: 18 * 3600 }, 'panne pendant le live : 4 h restent dues et manquantes')
  egal(await pc('chevauche'), { listened_s: 12 * 3600, periods: 1, paused_s: 12 * 3600 }, 'le temps écouté gagne sur la pause')
  egal(await pc('temoin'), { listened_s: 6 * 3600, periods: 1, paused_s: 0 }, 'sans pause : comme avant')
  egal(await pc('absente'), { listened_s: 0, periods: 0, paused_s: 24 * 3600 }, 'en pause toute la journée : une ligne à 0 s')
  egal(await pc('vide'), undefined, 'pause vide : aucune ligne')
  egal((await lignes(db, `select backfill_daily_coverage() as n`))[0].n, 0, 'pauses : rattrapage rejoué, rien de réécrit')
  // une pause arrivée après coup complète la ligne ; une purge ne la réduit pas
  await envoyer({ batch: 'p3', pauses: [{ c: 'temoin', s: t0 + 6 * H, e: t0 + 24 * H }] })
  await db.query(`select build_daily_coverage($1::date)`, [jour])
  egal((await pc('temoin')).paused_s, 18 * 3600, 'pause arrivée en retard : ajoutée')
  await db.query(`truncate ecoute_pause`)
  await db.query(`select build_daily_coverage($1::date)`, [jour])
  egal((await pc('temoin')).paused_s, 18 * 3600, 'pauses purgées : le résumé ne baisse pas')
  // droits : table interne
  for (const r of ['anon', 'authenticated']) for (const p of ['SELECT', 'INSERT', 'UPDATE', 'DELETE'])
    egal((await lignes(db, `select has_table_privilege($1, 'ecoute_pause', $2) as v`, [r, p]))[0].v, false, `ecoute_pause, ${r} : pas de ${p}`)
  egal((await lignes(db, `select relrowsecurity as v from pg_class where relname = 'ecoute_pause'`))[0].v, true, 'ecoute_pause : RLS activée')
  // ménage : 60 jours, comme ecoute
  const vieux = Date.now() - 61 * 24 * H
  await db.query(`insert into ecoute_pause values ('x', $1, $1::bigint + 1000), ('y', $2, $2::bigint + 1000)`, [vieux, Date.now() - 24 * H])
  await db.query(`select cleanup(7, 1, 3, 3, 20000)`)
  egal((await lignes(db, `select c from ecoute_pause`)).map((x) => x.c), ['y'], 'cleanup : pauses de plus de 60 jours effacées')
  await db.close()
}

console.log(`${total - echecs}/${total} vérifications réussies${echecs ? `, ${echecs} ÉCHEC(S)` : ''}`)
process.exit(echecs ? 1 : 0)
