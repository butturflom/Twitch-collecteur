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

console.log(`${total - echecs}/${total} vérifications réussies.`)
process.exit(echecs ? 1 : 0)
