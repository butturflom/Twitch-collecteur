// Test des résumés quotidiens des événements (build_daily_events) et des followers (build_daily_followers, backfill_daily_followers),
// de leur appel dans run_daily_overlap_rollup, de la sécurité de daily_followers et de la correction de build_daily_participation
// (11/12/2026, arbitrages A1 et A2 de ETUDE-STATISTIQUE.md). Base en mémoire (PGlite) : aucune connexion à Supabase, rien n'est écrit
// dans le dépôt. Le fichier schema.sql est chargé EN ENTIER (deux fois : c'est aussi le test de rejeu), avec les trois rôles Supabase.
//
// PGlite n'est pas une dépendance du dépôt. L'installer hors du dépôt, puis donner le dossier :
//   mkdir C:\Users\User\AppData\Local\Temp\io1-pglite && cd C:\Users\User\AppData\Local\Temp\io1-pglite
//   npm init -y && npm install -D @electric-sql/pglite
//   node scripts/test-resumes-quotidiens.mjs C:\Users\User\AppData\Local\Temp\io1-pglite
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const racine = join(dirname(fileURLToPath(import.meta.url)), '..')
const dossier = process.argv[2] || process.env.PGLITE_DIR
if (!dossier) { console.error('Donner le dossier où @electric-sql/pglite est installé (voir l\'en-tête).'); process.exit(2) }
const { PGlite } = await import(pathToFileURL(join(dossier, 'node_modules/@electric-sql/pglite/dist/index.js')).href)

const schema = readFileSync(join(racine, 'schema.sql'), 'utf8')
const extraire = (nom) => { // texte d'une fonction de schema.sql, de « create or replace function nom( » à « $$; »
  const debut = schema.indexOf(`create or replace function ${nom}(`)
  if (debut < 0) throw new Error(`fonction ${nom} introuvable dans schema.sql`)
  const corps = schema.indexOf('$$', debut)
  return schema.slice(debut, schema.indexOf('$$;', corps + 2) + 3)
}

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

// ---------- dates : tout est relatif au jour de Paris d'aujourd'hui, sauf les cas de followers (dates fixes, hiver et été) ----------
const dbDates = new PGlite()
const T = (await lignes(dbDates, `select to_char((now() at time zone 'Europe/Paris')::date, 'YYYY-MM-DD') as t`))[0].t
const jourK = async (k) => (await lignes(dbDates, `select to_char($1::date - $2::int, 'YYYY-MM-DD') as j`, [T, k]))[0].j
const debutJour = async (j) => Number((await lignes(dbDates, `select (extract(epoch from ($1::date::timestamp at time zone 'Europe/Paris'))*1000)::bigint as t`, [j]))[0].t)
const iso = (s) => Date.parse(s) // 'AAAA-MM-JJTHH:MM:SS.mmmZ' en ms

// =====================================================================================================================================
// 1. A1 : événements
// =====================================================================================================================================
{
  const db = await nouvelleBase()
  const J = {}; const D0 = {}
  for (const k of [0, 1, 2, 3, 4, 5]) { J[k] = await jourK(k); D0[k] = await debutJour(J[k]) }
  const midi = (k) => D0[k] + 12 * 3600000
  const ev = async (c, t, type, n) => db.query(`insert into events (t, c, type, n) values ($1, $2, $3, $4)`, [t, c, type, n])
  for (const k of [1, 2, 3, 4]) for (const c of ['a', 'b', 'c']) await db.query(`insert into daily_streamer_rollup (d, c) values ($1, $2)`, [J[k], c])
  await db.query(`insert into daily_streamer_rollup (d, c) values ($1, 'a')`, [J[0]]) // une ligne pour aujourd'hui, jamais écrite
  for (const k of [5, 4, 3, 2, 1]) await db.query(`insert into minutes (c, t, m, u, g) values ('a', $1, 1, 1, 'g')`, [midi(k)])

  // jour 4 : un seul événement (sert d'événement « d'avant » pour le jour 3)
  await ev('a', midi(4), 'sub', 1)
  // jour 3
  await ev('a', midi(3), 'sub', 1); await ev('a', midi(3) + 1000, 'sub', 1); await ev('a', midi(3), 'gift', 5); await ev('a', midi(3), 'bits', 100)
  for (const s of [1, 2, 3]) await ev('b', midi(3) + s * 1000, 'first', 1)
  await ev('a', D0[2] - 1, 'first', 1) // dernière milliseconde du jour 3
  // jour 2
  for (const s of [1, 2, 3]) await ev('a', midi(2) + s * 1000, 'sub', 1)
  await ev('a', midi(2), 'gift', 5); await ev('a', midi(2) + 1, 'gift', 1)
  await ev('a', midi(2), 'bits', 100); await ev('a', midi(2) + 1, 'bits', 250)
  for (const s of [1, 2, 3, 4]) await ev('a', midi(2) + s * 60000, 'first', 1)
  await ev('a', D0[2], 'first', 1) // première milliseconde du jour 2 : compte dans le jour 2
  await ev('b', midi(2), 'sub', 1)
  await ev('a', midi(2), 'ban', 1); await ev('a', midi(2), 'timeout', 3); await ev('a', midi(2), 'del', 2); await ev('a', midi(2), 'raid', 9) // ignorés
  await ev('z', midi(2), 'sub', 1); await ev('z', midi(2) + 1, 'sub', 1) // chaîne sans ligne de rollup : aucune ligne créée
  // jour 1
  await ev('a', midi(1), 'sub', 1); await ev('c', midi(1), 'bits', 40); await ev('c', midi(1), 'gift', 2)
  await ev('a', midi(1), 'first', 1); await ev('a', midi(1) + 1, 'first', 1)
  await ev('a', D0[0], 'sub', 1) // première milliseconde d'AUJOURD'HUI : pas dans le jour 1
  // aujourd'hui
  await ev('a', midi(0), 'sub', 5)

  const lire = async (k) => Object.fromEntries((await lignes(db, `select c, ev_sub, ev_gift, ev_bits::int as ev_bits, ev_first from daily_streamer_rollup where d = $1 order by c`, [J[k]]))
    .map((r) => [r.c, [r.ev_sub, r.ev_gift, r.ev_bits, r.ev_first]]))
  const construire = async (k) => db.query(`select build_daily_events($1::date)`, [J[k]])
  const NUL = [null, null, null, null]

  // Avant tout calcul : tout est null
  egal(await lire(2), { a: NUL, b: NUL, c: NUL }, 'avant calcul, les ev_* sont null')

  // Sans durées annoncées par le collecteur (retention null) : jours 3, 2, 1
  for (const k of [1, 2, 3]) await construire(k)
  egal(await lire(3), { a: [2, 5, 100, 1], b: [0, 0, 0, 3], c: [0, 0, 0, 0] }, 'jour 3 : comptes exacts par type, 0 = mesuré à zéro')
  egal(await lire(2), { a: [3, 6, 350, 5], b: [1, 0, 0, 0], c: [0, 0, 0, 0] }, 'jour 2 : sub, gift (somme de n), bits (somme), first, types ignorés, bornes de minuit')
  egal(await lire(1), { a: [1, 0, 0, 2], b: [0, 0, 0, 0], c: [0, 2, 40, 0] }, 'jour 1 : plusieurs chaînes, l\'événement de minuit pile compte pour aujourd\'hui')
  egal(await lire(4), { a: NUL, b: NUL, c: NUL }, 'jour 4 : aucun événement d\'avant, reste null (journée déjà entamée ou purgée)')
  egal(await lire(0), { a: NUL }, 'aujourd\'hui : jamais écrit, même avec des événements')
  egal((await lignes(db, `select count(*)::int as n from daily_streamer_rollup where d = $1 and c = 'z'`, [J[2]]))[0].n, 0, 'une chaîne sans ligne de rollup n\'en reçoit pas')
  await construire(0)
  egal(await lire(0), { a: NUL }, 'build_daily_events(aujourd\'hui) ne fait rien')

  // Rejouable : un deuxième passage donne exactement le même résultat
  const avant = JSON.stringify(await lignes(db, `select * from daily_streamer_rollup order by d, c`))
  for (const k of [1, 2, 3]) await construire(k)
  verifier(avant === JSON.stringify(await lignes(db, `select * from daily_streamer_rollup order by d, c`)), 'deuxième passage identique (rejouable)')

  // Jamais remplacé par moins
  await db.query(`update daily_streamer_rollup set ev_sub = 10 where d = $1 and c = 'a'`, [J[2]])
  await construire(2)
  egal((await lire(2)).a, [10, 6, 350, 5], 'une journée déjà calculée plus haut n\'est pas remplacée par moins')
  await db.query(`update daily_streamer_rollup set ev_sub = 1, ev_gift = 100 where d = $1 and c = 'a'`, [J[2]])
  await construire(2)
  egal((await lire(2)).a, [1, 100, 350, 5], 'un seul compteur qui baisse (gift) suffit à garder la ligne telle quelle')
  // Événements arrivés en retard : la valeur peut monter
  await db.query(`update daily_streamer_rollup set ev_sub = 3, ev_gift = 6 where d = $1 and c = 'a'`, [J[2]])
  await ev('b', midi(2) + 5000, 'sub', 1)
  await construire(2)
  egal((await lire(2)).b, [2, 0, 0, 0], 'un événement en retard fait monter le compteur')

  // Journée purgée : plus aucun événement ni minute avant elle → rien n'est écrit, la valeur existante reste (même vide)
  await db.query(`delete from events where t < $1`, [D0[2]])
  await db.query(`update daily_streamer_rollup set ev_sub = null, ev_gift = null, ev_bits = null, ev_first = null where d = $1`, [J[2]])
  await construire(2)
  egal(await lire(2), { a: NUL, b: NUL, c: NUL }, 'événements d\'avant la journée purgés : la journée reste null (inconnu)')
  await db.query(`delete from events where t >= $1 and t < $2`, [D0[1], D0[0]])
  await construire(1)
  egal(await lire(1), { a: [1, 0, 0, 2], b: [0, 0, 0, 0], c: [0, 2, 40, 0] }, 'événements du jour purgés : le résumé existant n\'est pas remplacé par du vide')

  // Durées annoncées par le collecteur : la journée 3 (début plus vieux que 3 jours) est refusée, la journée 2 passe (si assez récente)
  await db.query(`insert into events (t, c, type, n) values ($1, 'a', 'sub', 1), ($2, 'a', 'sub', 1)`, [D0[3] - 3600000, D0[2] - 3600000]) // « d'avant »
  await db.query(`update daily_streamer_rollup set ev_sub = null, ev_gift = null, ev_bits = null, ev_first = null where d in ($1, $2)`, [J[3], J[2]])
  await db.query(`update collector_status set retention = '{"events":3,"minutes":7}'::jsonb where id = 1`)
  await construire(3)
  egal((await lire(3)).a, NUL, 'retention annoncée : journée plus vieille que la durée, refusée')
  await construire(2)
  egal((await lire(2)).a, [3, 6, 350, 5], 'retention annoncée : journée récente acceptée et recalculée')
  await db.query(`update collector_status set retention = null where id = 1`)

  // Rattrapage : backfill_daily_events ne plante pas et ne remplace pas par moins
  await db.query(`select backfill_daily_events()`)
  await db.query(`select backfill_daily_events(1000)`)
  egal((await lire(1)).c, [0, 2, 40, 0], 'backfill_daily_events : résumé du jour 1 inchangé')

  // Rejeu complet de schema.sql avec des données : rien ne change
  const avant2 = JSON.stringify(await lignes(db, `select * from daily_streamer_rollup order by d, c`))
  await db.exec(schema)
  verifier(avant2 === JSON.stringify(await lignes(db, `select * from daily_streamer_rollup order by d, c`)), 'rejeu complet de schema.sql : ev_* inchangés')
  await db.close()
}

// =====================================================================================================================================
// 2. A2 : followers
// =====================================================================================================================================
{
  const db = await nouvelleBase()
  const meta = (c, t, fol) => db.query(`insert into chan_meta (c, t, fol) values ($1, $2, $3)`, [c, typeof t === 'string' ? iso(t) : t, fol])
  // hiver (UTC+1) : 2026-12-02T22:59:59.999Z = 23:59:59.999 à Paris ; 2026-12-02T23:00:00Z = 00:00 le 3
  await meta('a', '2026-12-02T10:00:00.000Z', 100)
  await meta('a', '2026-12-02T22:59:59.999Z', 105)
  await meta('a', '2026-12-02T23:00:00.000Z', 106)
  await meta('a', '2026-12-03T12:00:00.000Z', 108)
  await meta('a', '2026-12-03T22:59:00.000Z', null) // fol null : ignoré
  await meta('a', '2026-12-03T23:30:00.000Z', 110) // 00:30 à Paris le 4 : jour 4 (le jour UTC dirait le 3)
  await meta('b', '2026-12-03T11:00:00.000Z', 5000) // chaîne sans présence ni rollup
  await meta('n', '2026-12-03T11:00:00.000Z', null); await meta('n', '2026-12-03T12:00:00.000Z', null) // que des null
  // été (UTC+2)
  await meta('a', '2026-06-30T21:59:00.000Z', 50) // 23:59 le 30/06
  await meta('a', '2026-06-30T22:00:00.000Z', 51) // 00:00 le 01/07
  await meta('a', '2026-07-01T21:59:00.000Z', 52) // 23:59 le 01/07
  // hier (jour de Paris) et aujourd'hui
  const hier = await jourK(1)
  const midiHier = (await debutJour(hier)) + 12 * 3600000
  await meta('y', midiHier, 777)
  await db.query(`insert into chan_meta (c, t, fol) values ('y', $1, 888)`, [Date.now()]) // maintenant : jamais écrit

  const attendu = [
    ['2026-06-30', 'a', 50], ['2026-07-01', 'a', 52], ['2026-12-02', 'a', 105], ['2026-12-03', 'a', 108], ['2026-12-03', 'b', 5000],
    ['2026-12-04', 'a', 110], [hier, 'y', 777],
  ].sort((x, y) => (x[0] + x[1] < y[0] + y[1] ? -1 : 1))
  const lire = async () => (await lignes(db, `select d, c, fol::int as fol from daily_followers order by d, c`)).map((r) => [r.d, r.c, r.fol])

  const nb = (await lignes(db, `select backfill_daily_followers() as n`))[0].n
  egal(await lire(), attendu, 'rattrapage : dernier relevé du jour de Paris (minuit, hiver et été), fol null ignoré, chaîne sans présence, aujourd\'hui exclu')
  egal(nb, attendu.length, 'le rattrapage renvoie le nombre de lignes écrites')
  const S1 = JSON.stringify(await lignes(db, `select * from daily_followers order by d, c`))
  // Rejouable
  egal((await lignes(db, `select backfill_daily_followers() as n`))[0].n, 0, 'rattrapage rejoué : aucune ligne réécrite (rien de plus récent)')
  verifier(S1 === JSON.stringify(await lignes(db, `select * from daily_followers order by d, c`)), 'rattrapage rejoué : table identique')
  egal((await lignes(db, `select count(*)::int as n from daily_followers where c = 'n'`))[0].n, 0, 'chaîne aux relevés tous null : aucune ligne')
  egal((await lignes(db, `select t::text as t from daily_followers where d = '2026-12-02' and c = 'a'`))[0].t, String(iso('2026-12-02T22:59:59.999Z')), 't = heure du relevé retenu')

  // Jour par jour = même résultat que le rattrapage
  await db.query(`truncate daily_followers`)
  const jours = (await lignes(db, `select to_char(g, 'YYYY-MM-DD') as j from generate_series(date '2026-06-01', (now() at time zone 'Europe/Paris')::date + 3, interval '1 day') g`)).map((r) => r.j)
  for (const j of jours) await db.query(`select build_daily_followers($1::date)`, [j])
  verifier(S1 === JSON.stringify(await lignes(db, `select * from daily_followers order by d, c`)), 'build_daily_followers jour par jour = rattrapage (aujourd\'hui et jours futurs ignorés)')
  const avantRejeu = JSON.stringify(await lignes(db, `select * from daily_followers order by d, c`))
  for (const j of jours) await db.query(`select build_daily_followers($1::date)`, [j])
  verifier(avantRejeu === JSON.stringify(await lignes(db, `select * from daily_followers order by d, c`)), 'build_daily_followers rejoué : identique')

  // Jamais remplacé par un relevé plus ancien ; remplacé par un plus récent
  await db.query(`update daily_followers set fol = 7, t = $1 where d = '2026-12-03' and c = 'a'`, [iso('2026-12-03T22:58:00.000Z')])
  await db.query(`select build_daily_followers(date '2026-12-03')`)
  egal((await lignes(db, `select fol::int as f from daily_followers where d = '2026-12-03' and c = 'a'`))[0].f, 7, 'un relevé stocké plus récent n\'est pas remplacé par un plus ancien')
  await db.query(`update daily_followers set fol = 7, t = $1 where d = '2026-12-03' and c = 'a'`, [iso('2026-12-03T01:00:00.000Z')])
  await db.query(`select build_daily_followers(date '2026-12-03')`)
  egal((await lignes(db, `select fol::int as f from daily_followers where d = '2026-12-03' and c = 'a'`))[0].f, 108, 'un relevé stocké plus ancien est remplacé par le dernier du jour')
  await meta('a', '2026-12-03T22:00:00.000Z', 120) // relevé en retard, plus récent
  await db.query(`select build_daily_followers(date '2026-12-03')`)
  egal((await lignes(db, `select fol::int as f from daily_followers where d = '2026-12-03' and c = 'a'`))[0].f, 120, 'un relevé plus récent arrivé en retard remplace')
  // Purge des relevés : le résumé reste
  await db.query(`delete from chan_meta`)
  await db.query(`select backfill_daily_followers()`)
  await db.query(`select build_daily_followers(date '2026-12-03')`)
  egal((await lignes(db, `select count(*)::int as n from daily_followers`))[0].n, attendu.length, 'chan_meta purgé : les résumés restent, rien n\'est effacé ni vidé')

  // Rejeu complet de schema.sql avec des données
  const avant = JSON.stringify(await lignes(db, `select * from daily_followers order by d, c`))
  await db.exec(schema)
  verifier(avant === JSON.stringify(await lignes(db, `select * from daily_followers order by d, c`)), 'rejeu complet de schema.sql : daily_followers inchangé')

  // ---- Sécurité ----
  const cat = async (sql, p) => (await lignes(db, sql, p))[0]
  egal((await cat(`select relrowsecurity as v from pg_class where relname = 'daily_followers'`)).v, true, 'RLS activée')
  const pol = await lignes(db, `select polname, polcmd, pg_get_expr(polqual, polrelid) as q, (select array_agg(rolname order by rolname) from pg_roles where oid = any(polroles)) as roles from pg_policy where polrelid = 'daily_followers'::regclass`)
  egal(pol.length, 1, 'une seule politique')
  verifier(pol[0].polname === 'read_all' && pol[0].polcmd === 'r' && /board_ok/.test(pol[0].q) && !/^true$/.test(pol[0].q), 'politique de lecture via board_ok(), jamais « true »', pol[0])
  egal(pol[0].roles, ['anon', 'authenticated'], 'politique réservée à anon et authenticated')
  for (const r of ['anon', 'authenticated']) {
    for (const p of ['INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'])
      egal((await cat(`select has_table_privilege($1, 'daily_followers', $2) as v`, [r, p])).v, false, `${r} : pas de ${p}`)
    egal((await cat(`select has_table_privilege($1, 'daily_followers', 'SELECT') as v`, [r])).v, true, `${r} : SELECT (filtré par la RLS)`)
  }
  egal((await cat(`select has_table_privilege('service_role', 'daily_followers', 'INSERT') as v`)).v, true, 'service_role peut écrire')
  for (const f of ['build_daily_events(date)', 'backfill_daily_events(int)', 'build_daily_followers(date)', 'backfill_daily_followers()']) {
    for (const r of ['anon', 'authenticated'])
      egal((await cat(`select has_function_privilege($1, $2, 'EXECUTE') as v`, [r, f])).v, false, `${r} : pas d'EXECUTE sur ${f}`)
    egal((await cat(`select has_function_privilege('service_role', $1, 'EXECUTE') as v`, [f])).v, true, `service_role : EXECUTE sur ${f}`)
    egal((await cat(`select has_function_privilege('public', $1, 'EXECUTE') as v`, [f])).v, false, `public : pas d'EXECUTE sur ${f}`)
    const cfg = (await cat(`select proconfig as v from pg_proc where oid = $1::regprocedure`, [f])).v
    verifier(Array.isArray(cfg) && cfg.some((x) => x.startsWith('search_path=')), `search_path fixé sur ${f}`, cfg)
  }
  // Lecture réelle sous les rôles de l'API : sans le code du tableau, zéro ligne ; aucune écriture
  await db.exec(`set role anon`)
  egal((await lignes(db, `select count(*)::int as n from daily_followers`))[0].n, 0, 'anon sans code du tableau : zéro ligne')
  let refus = null
  try { await db.exec(`insert into daily_followers values ('2026-01-01', 'x', 1, 1)`) } catch (e) { refus = e.message }
  verifier(refus && /permission denied/i.test(refus), 'anon ne peut pas écrire', refus)
  refus = null
  try { await db.exec(`select build_daily_followers(date '2026-12-03')`) } catch (e) { refus = e.message }
  verifier(refus && /permission denied/i.test(refus), 'anon ne peut pas lancer build_daily_followers', refus)
  await db.exec(`reset role`)
  await db.exec(`set role authenticated`)
  // authenticated n'a pas le droit d'exécuter board_ok() (voir plus haut dans schema.sql) : sur toutes les tables daily_*, la lecture est refusée
  // ou vide, jamais ouverte. daily_followers doit se comporter comme daily_streamer_rollup.
  const lecture = async (t) => { try { return (await lignes(db, `select count(*)::int as n from ${t}`))[0].n } catch (e) { return /permission denied/i.test(e.message) ? 'refusé' : e.message } }
  egal(await lecture('daily_followers'), await lecture('daily_streamer_rollup'), 'authenticated : daily_followers se comporte comme daily_streamer_rollup')
  verifier([0, 'refusé'].includes(await lecture('daily_followers')), 'authenticated ne lit aucune ligne de daily_followers', await lecture('daily_followers'))
  await db.exec(`reset role`)
  await db.close()
}

// =====================================================================================================================================
// 3. Appel dans run_daily_overlap_rollup : chemin avec présences, chemin sans présences, isolement des échecs
// =====================================================================================================================================
{
  const db = await nouvelleBase()
  const J = {}; const D0 = {}
  for (const k of [1, 2, 3, 4]) { J[k] = await jourK(k); D0[k] = await debutJour(J[k]) }
  const midi = (k) => D0[k] + 12 * 3600000
  const ev = (c, t, type, n) => db.query(`insert into events (t, c, type, n) values ($1, $2, $3, $4)`, [t, c, type, n])
  for (const k of [4, 3, 2, 1]) await db.query(`insert into minutes (c, t, m, u, g) values ('a', $1, 1, 1, 'g')`, [midi(k)])
  // jour 3 : avec présences, sera agrégé par le chemin normal ; jour 2 : sans présence, chemin « déjà purgé », la ligne de rollup existe
  await db.query(`insert into presence (u, c, d, g, f, l, n) values ('u1', 'a', $1, 'g', $2, $2, 4)`, [J[3], midi(3)])
  await db.query(`insert into daily_streamer_rollup (d, c, unique_chatters, total_messages) values ($1, 'a', 3, 9)`, [J[2]])
  await ev('a', midi(4), 'sub', 1)
  await ev('a', midi(3), 'sub', 1); await ev('a', midi(3), 'bits', 30)
  await ev('a', midi(2), 'first', 1); await ev('a', midi(2), 'gift', 4)
  await db.query(`insert into chan_meta (c, t, fol) values ('a', $1, 321), ('f', $1, 55)`, [midi(3)])
  await db.query(`insert into chan_meta (c, t, fol) values ('a', $1, 400)`, [midi(2)])

  const lireEv = async (k) => (await lignes(db, `select c, ev_sub, ev_gift, ev_bits::int as ev_bits, ev_first from daily_streamer_rollup where d = $1 order by c`, [J[k]]))
  await db.query(`select run_daily_overlap_rollup($1::date)`, [J[3]])
  egal(await lireEv(3), [{ c: 'a', ev_sub: 1, ev_gift: 0, ev_bits: 30, ev_first: 0 }], 'chemin avec présences : ev_* écrits par la routine de nuit')
  egal((await lignes(db, `select c, fol::int as fol from daily_followers where d = $1 order by c`, [J[3]])), [{ c: 'a', fol: 321 }, { c: 'f', fol: 55 }], 'chemin avec présences : followers écrits (dont une chaîne sans présence)')
  await db.query(`select run_daily_overlap_rollup($1::date)`, [J[2]])
  egal(await lireEv(2), [{ c: 'a', ev_sub: 0, ev_gift: 4, ev_bits: 0, ev_first: 1 }], 'chemin sans présence : ev_* écrits quand même')
  egal((await lignes(db, `select c, fol::int as fol from daily_followers where d = $1`, [J[2]])), [{ c: 'a', fol: 400 }], 'chemin sans présence : followers écrits quand même')
  egal((await lignes(db, `select unique_chatters::int as u from daily_streamer_rollup where d = $1`, [J[2]]))[0].u, 3, 'chemin sans présence : le rollup existant n\'est pas écrasé')
  // Rejouable
  const avant = JSON.stringify([await lignes(db, `select * from daily_streamer_rollup order by d, c`), await lignes(db, `select * from daily_followers order by d, c`)])
  await db.query(`select run_daily_overlap_rollup($1::date)`, [J[3]]); await db.query(`select run_daily_overlap_rollup($1::date)`, [J[2]])
  verifier(avant === JSON.stringify([await lignes(db, `select * from daily_streamer_rollup order by d, c`), await lignes(db, `select * from daily_followers order by d, c`)]), 'routine de nuit rejouée : mêmes lignes')

  // Isolement : si les deux nouvelles fonctions échouent, la nuit n'est pas annulée (les autres résultats sont écrits)
  const casse = (nom) => `create or replace function ${nom}(target_date date) returns void language plpgsql as $$ begin raise exception 'panne simulée'; end $$;`
  await db.exec(casse('build_daily_events') + casse('build_daily_followers'))
  await db.query(`insert into presence (u, c, d, g, f, l, n) values ('u9', 'q', $1, 'g', $2, $2, 2)`, [J[1], midi(1)])
  let erreur = null
  try { await db.query(`select run_daily_overlap_rollup($1::date)`, [J[1]]) } catch (e) { erreur = e.message }
  verifier(erreur === null, 'chemin avec présences : la panne de build_daily_events et build_daily_followers n\'annule pas la nuit', erreur)
  egal((await lignes(db, `select c, unique_chatters::int as u from daily_streamer_rollup where d = $1`, [J[1]])), [{ c: 'q', u: 1 }], 'chemin avec présences : le rollup du jour est bien écrit malgré la panne')
  erreur = null
  try { await db.query(`select run_daily_overlap_rollup($1::date)`, [J[2]]) } catch (e) { erreur = e.message }
  verifier(erreur === null, 'chemin sans présence : la panne n\'annule pas la nuit', erreur)
  await db.close()
}

// =====================================================================================================================================
// 4. Correction jointe : build_daily_participation avec une ligne words dont k n'est pas un objet JSON
// =====================================================================================================================================
{
  // Ancienne version = la nouvelle sans la clause ajoutée (seule différence), sous un autre nom
  const NOUVELLE_TXT = extraire('build_daily_participation')
  const CLAUSE = ` and jsonb_typeof(w.k) = 'object'`
  verifier(NOUVELLE_TXT.includes(CLAUSE), 'la clause jsonb_typeof(w.k) = \'object\' est dans build_daily_participation')
  const ANCIENNE = NOUVELLE_TXT.replace(CLAUSE, '').replace('function build_daily_participation(', 'function build_daily_participation_old(')
  verifier(!ANCIENNE.includes('jsonb_typeof'), 'copie de l\'ancienne version préparée')
  const db = await nouvelleBase()
  await db.exec(ANCIENNE)
  const J = await jourK(2)
  for (const c of ['a', 'b']) await db.query(`insert into daily_streamer_rollup (d, c) values ($1, $2)`, [J, c])
  await db.query(`insert into words (c, d, k) values ('a', $1, '{"re":3,"va":2,"ad":4,"co":1,"xx":5}'), ('b', $1, '{"ad":7}')`, [J])
  const kinds = async () => (await lignes(db, `select c, kind_react, kind_inter, kind_total from daily_streamer_rollup where d = $1 order by c`, [J]))
  const attendu = [{ c: 'a', kind_react: 5, kind_inter: 5, kind_total: 15 }, { c: 'b', kind_react: 0, kind_inter: 7, kind_total: 7 }]

  await db.query(`select build_daily_participation_old($1::date)`, [J])
  const ancien = await kinds()
  egal(ancien, attendu, 'sans ligne anormale : l\'ancienne version donne les kind_* attendus')
  await db.query(`update daily_streamer_rollup set kind_react = null, kind_inter = null, kind_total = null`)
  await db.query(`select build_daily_participation($1::date)`, [J])
  egal(await kinds(), ancien, 'sans ligne anormale : la nouvelle version donne les mêmes kind_* que l\'ancienne')

  // La ligne de test de la production : c = 'test', k = chaîne de texte « {} » (jsonb de type string), plus d'autres formes anormales
  await db.query(`insert into words (c, d, k) values ('test', $1, to_jsonb('{}'::text))`, [J])
  await db.query(`insert into words (c, d, k) values ('t2', $1, '[1,2]'::jsonb), ('t3', $1, 'null'::jsonb), ('t4', $1, '42'::jsonb)`, [J])
  await db.query(`update daily_streamer_rollup set kind_react = null, kind_inter = null, kind_total = null`)
  let erreur = null
  try { await db.query(`select build_daily_participation_old($1::date)`, [J]) } catch (e) { erreur = e.message }
  verifier(erreur && /non-object/.test(erreur), 'avec la ligne anormale : l\'ancienne version plante bien (jsonb_each_text on a non-object)', erreur)
  erreur = null
  try { await db.query(`select build_daily_participation($1::date)`, [J]) } catch (e) { erreur = e.message }
  verifier(erreur === null, 'avec la ligne anormale : la nouvelle version ne plante plus', erreur)
  egal(await kinds(), ancien, 'avec la ligne anormale : mêmes kind_* qu\'avant pour les autres lignes')
  egal((await lignes(db, `select count(*)::int as n from words where c = 'test'`))[0].n, 1, 'la ligne de test n\'est pas supprimée')
  await db.close()
}

await dbDates.close()
console.log(`${total - echecs}/${total} vérifications réussies${echecs ? `, ${echecs} ÉCHEC(S)` : ''}`)
process.exit(echecs ? 1 : 0)
