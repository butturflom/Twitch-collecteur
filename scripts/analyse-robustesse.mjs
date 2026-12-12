// Analyse de robustesse du lot S4 de l'étude statistique (ETUDE-STATISTIQUE.md §12) : lit resultats-s4.json (lignes renvoyées par
// scripts/essais-robustesse.sql, schéma en §12.4), applique les seuils de verdict écrits en §12.3 (copiés ci-dessous, MÊME numérotation :
// S-1 à S-9 pour les seuils, EFF pour les effectifs minimum) et écrit le tableau des verdicts en Markdown. Node 22, aucune dépendance,
// aucun accès réseau ni base : le fichier d'entrée est la seule source.
//
//   node scripts/analyse-robustesse.mjs resultats-s4.json [verdicts-s4.md]
//
// Les seuils sont fixés AVANT d'avoir vu un résultat réel (§12.3). Ne pas les modifier après avoir lu un résultat : si un seuil doit changer,
// c'est une décision de l'utilisateur, consignée avec sa date en §12.3, puis recopiée ici.
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

// ============================================================================================================================
// 1. Seuils (§12.3). « robuste » inclus à la borne, « conditionnelle » inclus à la borne ; sinon « instable ».
// ============================================================================================================================
export const SEUILS = {
  'S-1': { nom: 'Spearman entre deux fenêtres disjointes (E-ordre)', sens: 'min', robuste: 0.80, cond: 0.60 },
  'S-2': { nom: 'Recouvrement du top 10 entre deux fenêtres disjointes (E-ordre)', sens: 'min', robuste: 0.60, cond: 0.40 },
  'S-3': { nom: 'Écart relatif symétrique des valeurs (E-fen, E-seuil, E-jours)', sens: 'max', robuste: 0.10, cond: 0.25 },
  'S-4': { nom: 'Écart absolu en points des variations et indices (E-fen, E-seuil, E-jours, E-retrait)', sens: 'max', robuste: 0.05, cond: 0.15 },
  'S-5': { nom: 'Spearman entre la référence et sa variante, mêmes données (E-seuil, E-jours)', sens: 'min', robuste: 0.90, cond: 0.80 },
  'S-6': { nom: 'Concordance de signe entre deux fenêtres disjointes (E-sens)', sens: 'min', robuste: 0.85, cond: 0.70 },
  'S-7': { nom: "Variation relative du nombre d'unités affichables sous seuil de volume déplacé (E-seuil, plafonné à conditionnelle)", sens: 'max', robuste: 0.25, cond: 0.50 },
}
// Effectifs minimum : en dessous, l'épreuve n'est pas évaluable (jamais « robuste » par défaut).
export const EFF = {
  fenUnites: 10, fenUnitesTercile: 8, fenPairesReseau: 3,
  ordreN: 20, ordreNTercile: 10, topN: 40, topK: 10, signeN: 30,
  seuilCellules: 10, seuilCellulesReseau: 3, retraitChaines: 3, retraitMinRaids: 5, tercileMin: 2,
}
export const TAILLE_REF = 7              // taille de fenêtre qui porte le verdict de E-fen et E-ordre ; 5 et 10 sont des repères de condition
export const TAILLES = [5, 7, 10]
const FLOOR_JOURS = (taille) => Math.ceil(taille / 2) // fenêtre « allégée » : au moins la moitié des jours (§12.2)
const RANG = { robuste: 1, conditionnelle: 2, instable: 3 }
const NOMS = ['robuste', 'conditionnelle', 'instable']

// ============================================================================================================================
// 2. Outils numériques
// ============================================================================================================================
export const num = (x) => {
  if (x === null || x === undefined || x === '') return null
  const n = Number(x)
  return Number.isFinite(n) ? n : null
}
export const mediane = (xs) => {
  const v = xs.filter((x) => x !== null && x !== undefined && Number.isFinite(x)).sort((a, b) => a - b)
  if (!v.length) return null
  const m = v.length >> 1
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2
}
// écart relatif symétrique : |a − b| ÷ moyenne des valeurs absolues ; 0 si a = b (y compris 0 et 0) ; 2 si l'une est nulle et pas l'autre
export const relSym = (a, b) => {
  if (a === null || b === null || a === undefined || b === undefined) return null
  if (a === b) return 0
  const den = (Math.abs(a) + Math.abs(b)) / 2
  return den === 0 ? 0 : Math.abs(a - b) / den
}
export const pts = (a, b) => (a === null || b === null || a === undefined || b === undefined ? null : Math.abs(a - b))
// rangs moyens (1 = plus petit) ; les ex æquo partagent la moyenne de leurs rangs
export const rangs = (xs) => {
  const idx = xs.map((x, i) => [x, i]).sort((p, q) => p[0] - q[0])
  const r = new Array(xs.length)
  for (let i = 0; i < idx.length;) {
    let j = i
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++
    const moy = (i + j) / 2 + 1
    for (let k = i; k <= j; k++) r[idx[k][1]] = moy
    i = j + 1
  }
  return r
}
// Spearman = Pearson des rangs ; null si moins de 3 points ou si l'un des deux côtés est constant (variance nulle)
export const spearman = (xs, ys) => {
  if (xs.length !== ys.length || xs.length < 3) return null
  const a = rangs(xs), b = rangs(ys), n = a.length
  const ma = a.reduce((s, x) => s + x, 0) / n, mb = b.reduce((s, x) => s + x, 0) / n
  let sab = 0, saa = 0, sbb = 0
  for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2 }
  if (saa === 0 || sbb === 0) return null
  return sab / Math.sqrt(saa * sbb)
}
// recouvrement du top k : ensembles = unités dont la valeur est >= à la k-ième plus grande (ex æquo inclus, null si l'ensemble dépasse 2 k) ; |A ∩ B| ÷ max(|A|, |B|)
export const recouvrementTop = (mapA, mapB, k = EFF.topK) => {
  const ens = (m) => {
    const v = [...m.values()].sort((x, y) => y - x)
    if (v.length < k) return null
    const seuil = v[k - 1]
    const ens = new Set([...m.entries()].filter(([, x]) => x >= seuil).map(([u]) => u))
    return ens.size > 2 * k ? null : ens   // trop d'ex æquo en tête (plus de 2 k) : le top 10 n'informe pas
  }
  const A = ens(mapA), B = ens(mapB)
  if (!A || !B) return null
  let c = 0
  for (const u of A) if (B.has(u)) c++
  return c / Math.max(A.size, B.size)
}
export const classer = (valeur, seuil) => {
  if (valeur === null || valeur === undefined || Number.isNaN(valeur)) return null
  const ok = seuil.sens === 'min'
    ? (valeur >= seuil.robuste ? 'robuste' : valeur >= seuil.cond ? 'conditionnelle' : 'instable')
    : (valeur <= seuil.robuste ? 'robuste' : valeur <= seuil.cond ? 'conditionnelle' : 'instable')
  return ok
}
const pire = (...cl) => { const v = cl.filter(Boolean); return v.length ? NOMS[Math.max(...v.map((c) => RANG[c])) - 1] : null }
const jour = (s) => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return Date.UTC(y, m - 1, d) / 86400000 }
const disjointes = (a, b) => a.w1 < b.w0 || b.w1 < a.w0   // a et b : { w0, w1 } en numéro de jour
const fmt = (x, d = 3) => (x === null || x === undefined ? 'n/a' : Number(x).toFixed(d))
const pct = (x) => (x === null || x === undefined ? 'n/a' : `${(x * 100).toFixed(1)} %`)

// ============================================================================================================================
// 3. Description des métriques (§12.2). Une métrique = une ou plusieurs SÉRIES (une valeur testée chacune) ; le verdict prend la pire.
//    unite : identifiant de l'unité de classement (chaîne, paire, réseau) ; val : valeur testée ; gates : seuils de volume du §11
//    (appliqués ici, pas dans le SQL, pour pouvoir les déplacer) ; jours : champs « nombre de journées » et seuil du §11 ;
//    rang : fonction qui donne la valeur classée (S5 : |indice|, une paire n'a pas de sens d'orientation) ; sens : signe testé (E-sens).
// ============================================================================================================================
const c_ = (r) => r.c
const paire_ = (r) => `${r.a}|${r.b}`
const reseau_ = () => 'reseau'
const g = (nom, champ, min, decal) => ({ nom, champ, min, decal }) // decal : 'rel' (× 0,5 et × 1,5) ou nombre de jours (± n)
const un = (id, bloc, unite, val, mode, extra = {}) => ({ id, bloc, unite, val, mode, gates: [], joursChamps: null, joursMin: null, joursDecal: 2, ...extra })
const rapport = (r, n, d) => (num(r[d]) > 0 ? num(r[n]) / num(r[d]) : null)

export const METRIQUES = {
  P1: { nom: 'Part qui écrit chaque minute', type: 'CN', series: [un('P1', 'P1', c_, (r) => num(r.p1), 'REL', { joursChamps: ['n_jours'], joursMin: 1, gates: [g('minutes de live', 'minutes_live', 10, 'rel')] })],
        dims: ['couv'], jours: ['man', 'cpx'], taille: true, ordre: true },
  P2: { nom: 'Messages par viewer actif et par jour', type: 'CN', series: [un('P2', 'P2', c_, (r) => num(r.p2), 'REL', { joursChamps: ['n_jours'], joursMin: 7 })],
        dims: ['couv', 'act'], jours: ['man', 'cpx'], taille: true, ordre: true },
  P3: { nom: 'Viewers actifs de la période ÷ viewers moyens', type: 'CN', series: [un('P3', 'P3', c_, (r) => num(r.p3), 'REL', { joursChamps: ['n_jours'], joursMin: 1, gates: [g('minutes de live', 'minutes_live', 10, 'rel')] })],
        dims: ['couv'], jours: ['man', 'cpx'], taille: true, ordre: true },
  F2: { nom: 'Jours actifs moyens par viewer actif', type: 'CN', series: [
          un('F2n', 'F2', c_, (r) => num(r.f2_norm), 'REL', { joursChamps: ['n_jours'], joursMin: 7 }),
          un('F2', 'F2', c_, (r) => num(r.f2), 'REL', { joursChamps: ['n_jours'], joursMin: 7 })],
        dims: ['couv', 'act'], jours: ['man', 'cpx'], taille: true, ordre: true },
  S1: { nom: "Part en commun d'une paire", type: 'CN', series: [un('S1', 'S1', paire_, (r) => num(r.part_mediane), 'REL', { joursChamps: ['n_jours'], joursMin: 7 })],
        dims: ['couv', 'act'], jours: ['man', 'cpp', 'cpx'], taille: true, ordre: true, pairesStrate: true },
  S5: { nom: 'Flux dirigés et asymétrie', type: 'CN', series: [un('S5', 'S5', paire_, (r) => (num(r.f_ab) + num(r.f_ba) > 0 ? num(r.indice) : null), 'PTS', {
          joursChamps: ['n_jours'], joursMin: 1, gates: [g('personnes-jours', null, 10, 'rel')], gateVal: (r) => num(r.f_ab) + num(r.f_ba), rang: (v) => Math.abs(v), sens: true })],
        dims: ['couv'], jours: ['man', 'cpp', 'cpx'], taille: true, ordre: true, pairesStrate: true },
  S2: { nom: 'Densité du réseau', type: 'N', series: [un('S2', 'S3', reseau_, (r) => num(r.densite), 'REL', { derive: 'densite', reseau: true, jmin: true })],
        dims: ['couv', 'act', 'comm', 'jmin'], jours: ['man', 'cpp', 'cpx'], taille: false, ordre: false },
  S3: { nom: 'Centralité (voisines solides)', type: 'CN', series: [un('S3', 'S3', c_, (r) => num(r.degre), 'REL', { jmin: true })],
        dims: ['couv', 'act', 'comm', 'jmin'], jours: ['man', 'cpp', 'cpx'], taille: true, ordre: true },
  C1: { nom: 'Variation des viewers moyens et du pic', type: 'CN', series: [
          un('C1 moyenne', 'C1', c_, (r) => num(r.c1_moyenne), 'PTS', { joursChamps: ['n_a', 'n_b'], joursMin: 4, sens: true, variation: true }),
          un('C1 pic', 'C1', c_, (r) => num(r.c1_pic), 'PTS', { joursChamps: ['n_a', 'n_b'], joursMin: 4, sens: true, variation: true })],
        dims: ['couv'], jours: ['man'], taille: true, ordre: true, variation: true },
  C2: { nom: 'Variation des viewers actifs', type: 'CN', series: [un('C2', 'C2', c_, (r) => num(r.c2), 'PTS', { joursChamps: ['n_a', 'n_b'], joursMin: 4, sens: true, variation: true })],
        dims: ['couv', 'act'], jours: ['man', 'cpx'], taille: true, ordre: true, variation: true },
  C5: { nom: 'Heures de live', type: 'CN', series: [un('C5', 'C5', c_, (r) => num(r.heures_par_jour), 'REL', { joursChamps: ['n_jours'], joursMin: 1 })],
        dims: ['couv'], jours: ['man'], taille: true, ordre: true },
  I1: { nom: 'Réciprocité des raids', type: 'N', series: [
          un('I1', 'I1', c_, (r) => rapport(r, 'n_reciproques', 'n_partenaires'), 'REL', { gates: [g('partenaires', 'n_partenaires', 5, 'rel')] }),
          un('I1r', 'I1r', reseau_, (r) => rapport(r, 'n_reciproques', 'n_paires'), 'REL', { reseau: true, gates: [g('paires reliées', 'n_paires', 5, 'rel')] })],
        dims: ['couv', 'dbl'], jours: ['man'], taille: false, ordre: false },
  I2: { nom: 'Bilan des raids reçus à 30 minutes', type: 'N', series: [
          un('I2', 'I2', c_, (r) => num(r.tenue30_mediane), 'PTS', { gates: [g('raids exploitables', 'n_exploitables', 5, 'rel')] })],
        dims: ['dbl'], jours: [], taille: false, ordre: false, retrait: true },
}
export const ORDRE_METRIQUES = ['P1', 'P2', 'P3', 'F2', 'S1', 'S5', 'S2', 'S3', 'C1', 'C2', 'C5', 'I1', 'I2']
const NOM_DIM = { couv: 'seuil de couverture (80 %, ± 10 points)', act: 'minimum de viewers actifs par jour (± 50 %)', comm: 'minimum de communs de la paire solide (± 50 %)',
  jmin: 'journées minimum de la paire solide (± 2 jours)', dbl: 'fenêtre de doublon des raids (60 s, ± 50 %)' }
const NOM_JOURS = { man: 'journées marquées à la main (règle inversée)', cpp: 'chat partagé : paires-jours à plus de 50 % (écartées)', cpx: 'chat partagé : chaînes-jours touchées (proxy, écartées)' }
const TEXTE_JOURS = { man: 'les journées marquées à la main (23/11, 24/11, 29/11, 01/12)', cpp: 'les paires-jours en chat partagé probable',
  cpx: 'les chaînes touchées par le chat partagé avant le 12/12' }

// ============================================================================================================================
// 4. Lecture et normalisation du JSON de résultats
// ============================================================================================================================
export function valider(donnees) {
  const erreurs = []
  if (!donnees || typeof donnees !== 'object') return ['fichier vide ou illisible']
  if (donnees.schema !== 'resultats-s4/1' && donnees.schema !== 'resultats-s4/2') erreurs.push(`schema attendu « resultats-s4/1 » (lignes brutes) ou « resultats-s4/2 » (lignes agrégées), trouvé « ${donnees.schema} »`)
  if (!donnees.requetes || typeof donnees.requetes !== 'object') erreurs.push('champ « requetes » absent')
  else for (const [id, b] of Object.entries(donnees.requetes)) if (!b || !Array.isArray(b.lignes)) erreurs.push(`requetes.${id}.lignes doit être un tableau`)
  return erreurs
}
export const canon = (r, serie) => {
  const taille = num(r.taille)
  const joursVals = serie.joursChamps ? serie.joursChamps.map((ch) => num(r[ch])) : null
  const gateVals = serie.gates.map((gt) => (serie.gateVal ? serie.gateVal(r) : num(r[gt.champ])))
  return { ep: r.epreuve, taille, w0: r.w0 ? jour(r.w0) : null, w1: r.w1 ? jour(r.w1) : null, vid: r.vid || 'ref', u: serie.unite(r), v: serie.val(r),
           joursVals, gateVals, jmin: serie.jmin ? num(r.jmin) : null, row: r }
}
// densité du réseau (S2) = paires solides ÷ (N × (N − 1) ÷ 2), dérivée des lignes de S3 : une ligne de S3 par chaîne éligible, n_chaines et n_solides répétés
function deriverDensite(lignes) {
  const grp = new Map()
  for (const r of lignes) {
    const k = [r.epreuve, r.taille, r.w0, r.w1, r.vid].join('|')
    if (!grp.has(k)) grp.set(k, { base: r, n: num(r.n_chaines), s: num(r.n_solides) })
  }
  return [...grp.values()].map(({ base, n, s }) => ({ epreuve: base.epreuve, taille: base.taille, w0: base.w0, w1: base.w1, vid: base.vid, jmin: base.jmin,
    n_chaines: n, n_solides: s, densite: n !== null && n >= 2 && s !== null ? s / (n * (n - 1) / 2) : null }))
}
export function lignesDeSerie(donnees, serie) {
  const bloc = donnees.requetes?.[serie.bloc]
  if (!bloc) return null
  const brut = serie.derive === 'densite' ? deriverDensite(bloc.lignes) : bloc.lignes
  return brut.map((r) => canon(r, serie))
}
const seuilVolume = (serie, c, deltaFait) => serie.gates.every((gt, i) => c.gateVals[i] !== null && c.gateVals[i] >= (deltaFait ? deltaFait(gt) : gt.min))
// une ligne est évaluable si sa valeur existe, si ses seuils de volume sont atteints et si elle a au moins la moitié de ses journées (fenêtre « allégée »)
const evaluable = (serie, c) => {
  if (c.v === null || !seuilVolume(serie, c)) return false
  if (serie.jmin) return true
  if (serie.joursChamps) return c.joursVals.every((x) => x !== null && x >= FLOOR_JOURS(c.taille || TAILLE_REF))
  return true
}
const conforme = (serie, c) => {
  if (serie.jmin) return c.jmin !== null && c.jmin >= 7
  if (!serie.joursChamps) return true
  return c.joursVals.every((x) => x !== null && x >= serie.joursMin)
}
const valRang = (serie, v) => (serie.rang ? serie.rang(v) : v)
const diffFn = (serie) => (serie.mode === 'PTS' ? pts : relSym)
const seuilValeur = (serie) => (serie.mode === 'PTS' ? SEUILS['S-4'] : SEUILS['S-3'])

// ============================================================================================================================
// 5. Épreuves
// ============================================================================================================================
// deux fenêtres sont comparées si elles sont disjointes ; pour C1 et C2 (variation de deux blocs adjacents, 2 n jours), aucune paire disjointe n'existe sur 18 journées :
// on compare alors des positions voisines (débuts écartés de 1 à 3 jours), preuve plus faible, plafonnée à « conditionnelle »
const apparie = (serie, a, b) => (serie.variation ? a.w0 !== b.w0 && Math.abs(a.w0 - b.w0) <= 3 : disjointes(a, b))
const parUnite = (rows) => { const m = new Map(); for (const c of rows) { if (!m.has(c.u)) m.set(c.u, []); m.get(c.u).push(c) } return m }
const parFenetre = (rows) => { const m = new Map(); for (const c of rows) { const k = `${c.taille}|${c.w0}|${c.w1}`; if (!m.has(k)) m.set(k, []); m.get(k).push(c) } return m }

// E-fen : écart relatif (ou en points) entre fenêtres disjointes de même taille ; médiane par unité, puis médiane sur les unités.
export function eFen(serie, rows, taille, minUnites = EFF.fenUnites) {
  const ev = rows.filter((c) => c.ep === 'fen' && c.vid === 'ref' && c.taille === taille && evaluable(serie, c))
  const diff = diffFn(serie)
  const parU = parUnite(ev)
  const ecarts = [], tous = []
  let nPaires = 0, nPairesConf = 0
  for (const liste of parU.values()) {
    const ds = []
    for (let i = 0; i < liste.length; i++) for (let j = i + 1; j < liste.length; j++) {
      if (!apparie(serie, liste[i], liste[j])) continue
      const d = diff(liste[i].v, liste[j].v)
      if (d === null) continue
      ds.push(d); tous.push(d); nPaires++
      if (conforme(serie, liste[i]) && conforme(serie, liste[j])) nPairesConf++
    }
    if (ds.length) ecarts.push(mediane(ds))
  }
  return finFen(serie, taille, ecarts.length, nPaires, nPairesConf, serie.reseau ? mediane(tous) : mediane(ecarts), minUnites)
}
// Finition commune (lignes brutes et lignes agrégées) : effectif minimum, classe, plafond des fenêtres voisines.
function finFen(serie, taille, nUnites, nPaires, nPairesConf, ecart, minUnites = EFF.fenUnites) {
  const min = serie.reseau ? EFF.fenPairesReseau : minUnites
  const effectif = serie.reseau ? nPaires : nUnites
  if (effectif < min) return { evaluable: false, taille, effectif, raison: `effectif ${effectif} < ${min}` }
  let classe = classer(ecart, seuilValeur(serie))
  if (serie.variation && classe === 'robuste') classe = 'conditionnelle'   // fenêtres voisines : jamais « robuste »
  return { evaluable: true, taille, effectif, nPaires, nPairesConf, ecart, classe, chevauche: !!serie.variation }
}
// E-ordre : Spearman et recouvrement du top 10 entre deux fenêtres disjointes de même taille ; médiane sur les paires de fenêtres.
export function eOrdre(serie, rows, taille, { minN = EFF.ordreN, avecTop = true } = {}) {
  const ev = rows.filter((c) => c.ep === 'fen' && c.vid === 'ref' && c.taille === taille && evaluable(serie, c))
  const fen = [...parFenetre(ev).values()].map((l) => ({ w0: l[0].w0, w1: l[0].w1, m: new Map(l.map((c) => [c.u, c])) }))
  const rho = [], top = [], sgn = []
  let nConf = 0
  for (let i = 0; i < fen.length; i++) for (let j = i + 1; j < fen.length; j++) {
    if (!apparie(serie, fen[i], fen[j])) continue
    const communs = [...fen[i].m.keys()].filter((u) => fen[j].m.has(u))
    if (communs.length >= minN) {
      const x = communs.map((u) => valRang(serie, fen[i].m.get(u).v)), y = communs.map((u) => valRang(serie, fen[j].m.get(u).v))
      const r = spearman(x, y)
      if (r !== null) {
        rho.push(r)
        if (communs.every((u) => conforme(serie, fen[i].m.get(u)) && conforme(serie, fen[j].m.get(u)))) nConf++
      }
      if (avecTop && communs.length >= EFF.topN) {
        const mA = new Map(communs.map((u) => [u, valRang(serie, fen[i].m.get(u).v)])), mB = new Map(communs.map((u) => [u, valRang(serie, fen[j].m.get(u).v)]))
        const t = recouvrementTop(mA, mB)
        if (t !== null) top.push(t)
      }
    }
    if (serie.sens) {
      const ok = communs.filter((u) => fen[i].m.get(u).v !== 0 && fen[j].m.get(u).v !== 0)
      if (ok.length >= EFF.signeN) sgn.push(ok.filter((u) => Math.sign(fen[i].m.get(u).v) === Math.sign(fen[j].m.get(u).v)).length / ok.length)
    }
  }
  return finOrdre(serie, taille, { nRho: rho.length, nConf, rho: rho.length ? mediane(rho) : null, rhoMin: rho.length ? Math.min(...rho) : null,
    nTop: top.length, top: top.length ? mediane(top) : null, nSigne: sgn.length, signe: sgn.length ? mediane(sgn) : null })
}
function finOrdre(serie, taille, o) {
  const res = { taille, nPairesFenetres: o.nRho, nConf: o.nConf }
  if (o.nRho > 0 && o.rho !== null) { res.rho = o.rho; res.rhoMin = o.rhoMin; res.classeRho = classer(res.rho, SEUILS['S-1']) } else res.rho = null
  if (o.nTop > 0 && o.top !== null) { res.top = o.top; res.classeTop = classer(res.top, SEUILS['S-2']) } else res.top = null
  if (o.nSigne > 0 && o.signe !== null) { res.signe = o.signe; res.classeSigne = classer(res.signe, SEUILS['S-6']) } else res.signe = null
  // plancher : une paire de fenêtres à Spearman < 0,40 plafonne le classement à « conditionnelle » au mieux
  let classe = pire(res.classeRho, res.classeTop, res.classeSigne)
  if (res.rhoMin !== undefined && res.rhoMin < 0.40 && classe === 'robuste') { classe = 'conditionnelle'; res.plancher = true }
  if (serie.variation && classe === 'robuste') classe = 'conditionnelle'
  res.chevauche = !!serie.variation
  res.classe = classe
  res.evaluable = classe !== null
  return res
}
// E-seuil et E-jours : valeur et classement de chaque variante comparés à la référence, mêmes fenêtres et mêmes unités.
export function eVariantes(serie, rows, epreuve, type) {
  const ref = new Map(), variantes = new Map()
  for (const c of rows) {
    if (c.ep !== epreuve) continue
    if (c.vid === 'ref') { if (evaluable(serie, c)) ref.set(`${c.u}|${c.taille}|${c.w0}`, c) } else {
      if (!variantes.has(c.vid)) variantes.set(c.vid, [])
      variantes.get(c.vid).push(c)
    }
  }
  const diff = diffFn(serie)
  const dims = new Map()
  for (const [vid, liste] of variantes) {
    const m = /^([a-z]+)([+-]?)$/.exec(vid)
    if (!m) continue
    const dim = m[1], cotes = m[2] || ''
    const ecarts = [], parFen = new Map()
    let perdu = 0
    const vus = new Set()
    for (const c of liste) {
      const k = `${c.u}|${c.taille}|${c.w0}`
      const r = ref.get(k)
      if (!r) continue
      vus.add(k)
      if (!evaluable(serie, c)) { perdu++; continue }
      const d = diff(r.v, c.v)
      if (d !== null) ecarts.push(d)
      const kf = `${c.taille}|${c.w0}`
      if (!parFen.has(kf)) parFen.set(kf, [])
      parFen.get(kf).push([valRang(serie, r.v), valRang(serie, c.v)])
    }
    for (const k of ref.keys()) if (!vus.has(k)) perdu++
    const rhos = []
    for (const paires of parFen.values()) if (paires.length >= EFF.ordreN) { const r = spearman(paires.map((p) => p[0]), paires.map((p) => p[1])); if (r !== null) rhos.push(r) }
    if (!dims.has(dim)) dims.set(dim, [])
    dims.get(dim).push({ vid, cotes, cellules: ecarts.length, ecart: ecarts.length >= (serie.reseau ? EFF.seuilCellulesReseau : EFF.seuilCellules) ? mediane(ecarts) : null, perdu, partPerdue: ref.size ? perdu / ref.size : null,
      rho: rhos.length ? mediane(rhos) : null, nFenetresRho: rhos.length })
  }
  return finVariantes(serie, type, dims)
}
function finVariantes(serie, type, dims) {
  const sortie = []
  for (const [dim, vs] of dims) {
    const classesV = vs.map((x) => classer(x.ecart, seuilValeur(serie)))
    const classesR = type === 'C' ? vs.map((x) => classer(x.rho, SEUILS['S-5'])) : []
    const classe = pire(...classesV, ...classesR)
    sortie.push({ dim, variantes: vs, classe, evaluable: classe !== null })
  }
  return sortie
}
// E-seuil (seuils de volume, appliqués dans ce script) : nombre d'unités affichables à la référence et au seuil déplacé. Plafonné à « conditionnelle ».
export function eDispo(serie, rows) {
  if (!serie.gates.length && !(serie.joursChamps && serie.joursMin > 1)) return []
  const ref = rows.filter((c) => c.ep === 'seuil' && c.vid === 'ref' && c.v !== null)
  const compte = (opts) => ref.filter((c) => {
    if (!seuilVolume(serie, c, opts.gate)) return false
    if (serie.jmin || !serie.joursChamps) return true
    return c.joursVals.every((x) => x !== null && x >= opts.jours)
  }).length
  const sorties = []
  const reglages = []
  for (const [i, gt] of serie.gates.entries()) {
    const f = (k) => (g_) => (g_ === gt ? Math.round(gt.min * k) : g_.min)
    reglages.push({ nom: gt.nom, bas: { gate: f(0.5), jours: serie.joursMin }, haut: { gate: f(1.5), jours: serie.joursMin }, ref: { gate: null, jours: serie.joursMin } })
  }
  if (serie.joursChamps && serie.joursMin > 1) {
    const f = (d) => ({ gate: null, jours: serie.joursMin + d })
    // un seuil de journées plus haut que la plus longue fenêtre testée est impossible à atteindre : ce décalage-là n'est pas évalué
    const tmax = Math.max(0, ...ref.map((c) => c.taille || 0))
    reglages.push({ nom: 'journées minimum', bas: f(-serie.joursDecal), haut: serie.joursMin + serie.joursDecal <= tmax ? f(serie.joursDecal) : null, ref: f(0) })
  }
  for (const rg of reglages) {
    const n0 = compte(rg.ref), nb = rg.bas ? compte(rg.bas) : null, nh = rg.haut ? compte(rg.haut) : null
    sorties.push(finDispo(rg.nom, n0, nb, nh))
  }
  return sorties
}
function finDispo(nom, n0, nb, nh) {
  const chg = (n) => (n === null ? null : n0 === 0 ? (n === 0 ? null : Infinity) : (n - n0) / n0)
  const cb = chg(nb), ch = chg(nh)
  const cls = (x) => (x === null ? null : classer(Math.abs(x), SEUILS['S-7']))
  const classe = pire(cls(cb), cls(ch))
  return { nom, n0, nBas: nb, nHaut: nh, changeBas: cb, changeHaut: ch, classe: classe === null ? null : (classe === 'instable' ? 'conditionnelle' : classe), evaluable: classe !== null }
}
// E-retrait (I2) : retrait d'un raid à la fois, plus grand déplacement de la médiane (en points), puis médiane sur les chaînes.
export function eRetrait(donnees) {
  const bloc = donnees.requetes?.I2d
  if (!bloc) return { evaluable: false, raison: 'bloc I2d absent' }
  const parC = new Map()
  for (const r of bloc.lignes) {
    const v = num(r.tenue30)
    if (v === null || r.ok60 === false || r.ok60 === 'f') continue
    if (!parC.has(r.c)) parC.set(r.c, [])
    parC.get(r.c).push(v)
  }
  const deplacements = []
  for (const vs of parC.values()) {
    if (vs.length < EFF.retraitMinRaids) continue
    const m0 = mediane(vs)
    let maxd = 0
    for (let i = 0; i < vs.length; i++) maxd = Math.max(maxd, Math.abs(mediane(vs.filter((_, k) => k !== i)) - m0))
    deplacements.push(maxd)
  }
  return finRetrait(deplacements.length, mediane(deplacements))
}
function finRetrait(n, d) {
  if (n < EFF.retraitChaines) return { evaluable: false, raison: `${n} chaîne(s) avec au moins ${EFF.retraitMinRaids} raids isolés (minimum ${EFF.retraitChaines})`, nChaines: n }
  return { evaluable: true, nChaines: n, deplacement: d, classe: classer(d, SEUILS['S-4']) }
}

// ============================================================================================================================
// 6. Strates de taille (E-taille)
// ============================================================================================================================
export function strates(donnees) {
  const l = donnees.requetes?.S4_STRATES?.lignes
  if (!l || !l.length) return null
  const m = new Map(l.map((r) => [r.c, { moy: num(r.moy_actifs), tercile: num(r.tercile) }]))
  const bornes = [1, 2, 3].map((t) => { const v = l.filter((r) => num(r.tercile) === t).map((r) => num(r.moy_actifs)).filter((x) => x !== null); return v.length ? [Math.min(...v), Math.max(...v)] : null })
  return { m, bornes }
}
export const tercileDe = (st, u) => {
  const cs = String(u).split('|')
  const ts = cs.map((c) => st.m.get(c)).map((x) => (x ? x.moy : null))
  if (ts.some((x) => x === null)) return null
  const moy = Math.min(...ts)                          // une paire est rangée selon sa plus petite chaîne
  const b = st.bornes
  if (b[0] && moy <= b[0][1]) return 1
  if (b[1] && moy <= b[1][1]) return 2
  return 3
}
export function eTaille(serie, rows, st, type, metrique) {
  if (!st) return { evaluable: false, raison: 'bloc S4_STRATES absent' }
  const ter = []
  for (const t of [1, 2, 3]) {
    const sous = rows.filter((c) => tercileDe(st, c.u) === t)
    const f = eFen(serie, sous, TAILLE_REF, EFF.fenUnitesTercile)
    const o = type === 'C' ? eOrdre(serie, sous, TAILLE_REF, { minN: EFF.ordreNTercile, avecTop: false }) : null
    const classe = pire(f.evaluable ? f.classe : null, o && o.evaluable ? o.classe : null)
    const vals = mediane(sous.filter((c) => c.ep === 'fen' && c.vid === 'ref' && c.taille === TAILLE_REF && evaluable(serie, c)).map((c) => c.v))
    ter.push({ tercile: t, bornes: st.bornes[t - 1], fen: f, ordre: o, classe, mediane: vals })
  }
  return finTaille(ter)
}
function finTaille(ter) {
  const eval_ = ter.filter((x) => x.classe)
  if (eval_.length < EFF.tercileMin) return { evaluable: false, raison: `${eval_.length} strate(s) évaluable(s) sur 3`, terciles: ter }
  const nInst = eval_.filter((x) => x.classe === 'instable').length
  const classe = nInst >= 2 ? 'instable' : (nInst === 1 || eval_.some((x) => x.classe === 'conditionnelle') ? 'conditionnelle' : 'robuste')
  return { evaluable: true, classe, terciles: ter, ratioMed: ter.map((x) => x.mediane) }
}

// ============================================================================================================================
// 6 bis. Lecture du schéma agrégé « resultats-s4/2 » : les statistiques sont déjà calculées par les blocs <ID>_AGG de essais-robustesse.sql
//        (mêmes définitions que les fonctions ci-dessus : l'équivalence est contrôlée par test-essais-robustesse.mjs) ; le script ne fait ici
//        que les finitions communes (effectifs minimum, classes, plafonds), donc applique EXACTEMENT les mêmes seuils S-1 à S-7.
// ============================================================================================================================
export const blocAgg = (serie) => (serie.bloc === 'I1r' ? 'I1_AGG' : `${serie.bloc}_AGG`)
export function lignesAgg(donnees, serie) {
  const b = donnees.requetes?.[blocAgg(serie)]
  return b ? b.lignes.filter((r) => r.serie === serie.id) : null
}
const rangee = (rows, mesure, taille, strate) => rows.find((r) => r.mesure === mesure && num(r.taille) === taille && num(r.strate) === strate)
export function aggFen(serie, rows, taille, strate = 0, minUnites = EFF.fenUnites) {
  const r = rangee(rows, 'fen', taille, strate)
  return finFen(serie, taille, r ? num(r.n_unites) : 0, r ? num(r.n_paires) : 0, r ? num(r.n_paires_conf) : 0, r ? num(r.ecart) : null, minUnites)
}
export function aggOrdre(serie, rows, taille, strate = 0) {
  const r = rangee(rows, 'ordre', taille, strate)
  return finOrdre(serie, taille, r ? { nRho: num(r.n_fenetres), nConf: num(r.n_conf), rho: num(r.rho), rhoMin: num(r.rho_min), nTop: num(r.n_top), top: num(r.top), nSigne: num(r.n_signe), signe: num(r.signe) }
    : { nRho: 0, nConf: 0, rho: null, rhoMin: null, nTop: 0, top: null, nSigne: 0, signe: null })
}
export function aggTaille(serie, rows, bornes, type) {
  if (!bornes) return { evaluable: false, raison: 'lignes de strates absentes' }
  const ter = [1, 2, 3].map((t) => {
    const f = aggFen(serie, rows, TAILLE_REF, t, EFF.fenUnitesTercile)
    const o = type === 'C' ? aggOrdre(serie, rows, TAILLE_REF, t) : null
    const classe = pire(f.evaluable ? f.classe : null, o && o.evaluable ? o.classe : null)
    const m = rangee(rows, 'fen', TAILLE_REF, t)
    return { tercile: t, bornes: bornes[t - 1], fen: f, ordre: o, classe, mediane: m ? num(m.mediane_valeur) : null }
  })
  return finTaille(ter)
}
export function aggVariantes(serie, rows, epreuve, type) {
  const dims = new Map()
  for (const r of rows.filter((x) => x.mesure === epreuve)) {
    const m = /^([a-z]+)([+-]?)$/.exec(r.vid)
    if (!m) continue
    const cellules = num(r.cellules), perdu = num(r.perdu), ref = num(r.ref_taille), nf = num(r.n_fenetres_rho)
    if (!dims.has(m[1])) dims.set(m[1], [])
    dims.get(m[1]).push({ vid: r.vid, cotes: m[2] || '', cellules, ecart: cellules >= (serie.reseau ? EFF.seuilCellulesReseau : EFF.seuilCellules) ? num(r.ecart) : null, perdu,
      partPerdue: ref ? perdu / ref : null, rho: nf ? num(r.rho_ref) : null, nFenetresRho: nf })
  }
  return finVariantes(serie, type, dims)
}
export function aggDispo(rows) {
  return rows.filter((r) => r.mesure === 'dispo').map((r) => finDispo(r.reglage, num(r.n0), num(r.n_bas), num(r.n_haut)))
}
export function aggRetrait(donnees) {
  const l = donnees.requetes?.I2d_AGG?.lignes
  if (!l) return { evaluable: false, raison: 'bloc I2d_AGG absent' }
  const r = l.find((x) => x.mesure === 'retrait')
  return r ? finRetrait(num(r.n_chaines) || 0, num(r.deplacement)) : { evaluable: false, raison: 'ligne de retrait absente' }
}
function analyserMetriqueAgg(id, donnees) {
  const M = METRIQUES[id]
  const ep = { 'E-fen': [], 'E-ordre': [], 'E-taille': [], 'E-seuil': [], 'E-dispo': [], 'E-jours': [], 'E-retrait': [] }
  const notes = []
  let absent = false
  for (const serie of M.series) {
    const rows = lignesAgg(donnees, serie)
    if (!rows) { absent = true; notes.push(`bloc ${blocAgg(serie)} absent du fichier (série ${serie.id})`); continue }
    const type = M.ordre ? 'C' : 'N'
    const bornesRows = (donnees.requetes[blocAgg(serie)].lignes).filter((r) => r.mesure === 'strate')
    const bornes = bornesRows.length ? [1, 2, 3].map((t) => { const r = bornesRows.find((x) => num(x.strate) === t); return r ? [num(r.borne_min), num(r.borne_max)] : null }) : null
    ep['E-fen'].push({ serie: serie.id, tailles: TAILLES.map((t) => aggFen(serie, rows, t)) })
    if (M.ordre) ep['E-ordre'].push({ serie: serie.id, tailles: TAILLES.map((t) => aggOrdre(serie, rows, t)) })
    if (M.taille) ep['E-taille'].push({ serie: serie.id, ...aggTaille(serie, rows, bornes, M.type === 'CN' && M.ordre ? 'C' : 'N') })
    ep['E-seuil'].push({ serie: serie.id, dims: aggVariantes(serie, rows, 'seuil', type).filter((x) => M.dims.includes(x.dim)) })
    ep['E-dispo'].push({ serie: serie.id, reglages: aggDispo(rows) })
    ep['E-jours'].push({ serie: serie.id, dims: aggVariantes(serie, rows, 'jours', type).filter((x) => M.jours.includes(x.dim)) })
  }
  if (M.retrait) ep['E-retrait'].push({ serie: 'I2', ...aggRetrait(donnees) })
  return { id, nom: M.nom, type: M.type, ep, notes, absent }
}

// ============================================================================================================================
// 7. Verdict d'une métrique
// ============================================================================================================================
const TEXTE_CLASSE = { robuste: 'robuste', conditionnelle: 'conditionnelle', instable: 'instable' }
export function analyserMetrique(id, donnees) {
  if (donnees.schema === 'resultats-s4/2') return analyserMetriqueAgg(id, donnees)
  const M = METRIQUES[id]
  const st = strates(donnees)
  const ep = { 'E-fen': [], 'E-ordre': [], 'E-taille': [], 'E-seuil': [], 'E-dispo': [], 'E-jours': [], 'E-retrait': [] }
  const notes = []
  let absent = false
  for (const serie of M.series) {
    const rows = lignesDeSerie(donnees, serie)
    if (!rows) { absent = true; notes.push(`bloc ${serie.bloc} absent du fichier (série ${serie.id})`); continue }
    // E-fen
    const fens = TAILLES.map((t) => eFen(serie, rows, t))
    ep['E-fen'].push({ serie: serie.id, tailles: fens })
    if (M.ordre) ep['E-ordre'].push({ serie: serie.id, tailles: TAILLES.map((t) => eOrdre(serie, rows, t)) })
    if (M.taille) ep['E-taille'].push({ serie: serie.id, ...eTaille(serie, rows, st, M.type === 'CN' && M.ordre ? 'C' : 'N') })
    ep['E-seuil'].push({ serie: serie.id, dims: eVariantes(serie, rows, 'seuil', M.ordre ? 'C' : 'N').filter((x) => M.dims.includes(x.dim)) })
    ep['E-dispo'].push({ serie: serie.id, reglages: eDispo(serie, rows) })
    ep['E-jours'].push({ serie: serie.id, dims: eVariantes(serie, rows, 'jours', M.ordre ? 'C' : 'N').filter((x) => M.jours.includes(x.dim)) })
  }
  if (M.retrait) ep['E-retrait'].push({ serie: 'I2', ...eRetrait(donnees) })
  return { id, nom: M.nom, type: M.type, ep, notes, absent }
}
// classe d'une épreuve à partir de ses résultats par série : la pire des séries ; null = non évaluable
function classeEpreuve(nom, res, M) {
  const parSerie = res.map((s) => {
    if (nom === 'E-fen' || nom === 'E-ordre') {
      const prim = [TAILLE_REF, 10, 5].map((t) => s.tailles.find((x) => x.taille === t)).find((x) => x && (nom === 'E-fen' ? x.evaluable : x.evaluable))
      if (!prim) return { serie: s.serie, classe: null }
      return { serie: s.serie, classe: prim.classe, prim, repli: prim.taille !== TAILLE_REF,
               provisoire: nom === 'E-fen' ? prim.nPairesConf === 0 : prim.nConf === 0 }
    }
    if (nom === 'E-taille' || nom === 'E-retrait') return { serie: s.serie, classe: s.evaluable ? s.classe : null, s }
    if (nom === 'E-seuil' || nom === 'E-jours') {
      const cl = pire(...s.dims.map((d) => (d.evaluable ? d.classe : null)))
      return { serie: s.serie, classe: nom === 'E-jours' && cl === 'instable' ? 'conditionnelle' : cl, brut: cl }
    }
    if (nom === 'E-dispo') { const cl = pire(...s.reglages.map((d) => (d.evaluable ? d.classe : null))); return { serie: s.serie, classe: cl } }
    return { serie: s.serie, classe: null }
  })
  const classes = parSerie.map((x) => x.classe).filter(Boolean)
  const classe = classes.length ? pire(...classes) : null
  // une épreuve est « non évaluable » si aucune série n'a de classe ; « partielle » si certaines séries manquent
  return { classe, parSerie, partielle: classes.length > 0 && classes.length < parSerie.length }
}
export function verdict(analyse) {
  const M = METRIQUES[analyse.id]
  const resume = {}
  for (const [nom, res] of Object.entries(analyse.ep)) {
    const applicable = res.length > 0 && !(nom === 'E-jours' && !M.jours.length) && !(nom === 'E-seuil' && !M.dims.length) && !(nom === 'E-dispo' && res.every((s) => !s.reglages.length))
    if (!applicable) { resume[nom] = { applicable: false }; continue }
    resume[nom] = { applicable: true, ...classeEpreuve(nom, res, M), res }
  }
  const obligatoires = ['E-fen', ...(M.ordre ? ['E-ordre'] : []), 'E-seuil']
  const evalues = Object.entries(resume).filter(([, r]) => r.applicable && r.classe)
  const conditions = []
  let v = evalues.length ? pire(...evalues.map(([, r]) => r.classe)) : 'non_jugeable'
  let limitantes = evalues.filter(([, r]) => r.classe === v).map(([n]) => n)
  const manques = obligatoires.filter((n) => resume[n] && resume[n].applicable && !resume[n].classe)
  if (v === 'robuste' && manques.length) { v = 'conditionnelle'; limitantes = [...manques]; conditions.push(`épreuve(s) obligatoire(s) non évaluable(s) : ${manques.join(', ')} (données insuffisantes ; à refaire quand elles le permettront)`) }
  else if (manques.length && v !== 'non_jugeable') conditions.push(`épreuve(s) obligatoire(s) non évaluable(s) : ${manques.join(', ')}`)
  // provisoire : verdict « instable » dont toutes les épreuves limitantes reposent sur des fenêtres non conformes au §11 (jours_min non atteint).
  // Relecture du 12/12 : la conformité se lit sur les séries et les strates INSTABLES des épreuves limitantes (§12.3, règle 4 : « aucune paire de
  // fenêtres conforme ne l'a produit ») ; une épreuve robuste qui aurait des fenêtres conformes ne rend pas définitive une instabilité venue d'ailleurs.
  let provisoire = false
  if (v === 'instable') {
    const sansConf = (o, champ) => !o || !o.evaluable || o.classe !== 'instable' || o[champ] === 0
    const provLimitante = (n) => {
      const r = resume[n]
      if (n === 'E-fen' || n === 'E-ordre') return r.parSerie.filter((x) => x.classe === 'instable').every((x) => x.provisoire === true)
      if (n === 'E-taille') {
        // E-taille est instable dès que deux strates le sont : définitive s'il reste au moins deux strates instables sur fenêtres conformes
        return r.parSerie.filter((x) => x.classe === 'instable').every((x) => (x.s.terciles || [])
          .filter((t) => t.classe === 'instable' && !(sansConf(t.fen, 'nPairesConf') && sansConf(t.ordre, 'nConf'))).length < 2)
      }
      return false   // E-seuil, E-jours, E-dispo, E-retrait : pas de paire de fenêtres, l'instabilité n'est pas provisoire
    }
    provisoire = limitantes.length > 0 && limitantes.every(provLimitante)
  }
  // conditions d'affichage (écrites pour chaque épreuve qui n'est pas « robuste »)
  const aj = (t) => { if (!conditions.includes(t)) conditions.push(t) }
  for (const [nom, r] of Object.entries(resume)) {
    if (!r.applicable || !r.classe || r.classe === 'robuste') continue
    if (nom === 'E-fen') {
      const ok = TAILLES.filter((t) => r.res.every((s) => { const x = s.tailles.find((y) => y.taille === t); return x && x.evaluable && x.classe === 'robuste' }))
      aj(ok.length ? `afficher avec sa période, sur au moins ${Math.min(...ok)} jours (E-fen)` : 'aucune taille de fenêtre (5, 7, 10 jours) n\'est robuste : toujours afficher la période et ne pas comparer deux fenêtres (E-fen)')
    }
    if (nom === 'E-ordre') aj('classement : ne le montrer qu\'avec la période et la mention « classement indicatif » (E-ordre)')
    if (nom === 'E-taille') {
      // seule une strate instable n'est pas affichée (relecture du 12/12 : une strate conditionnelle suit les conditions de la métrique)
      const t = r.res.flatMap((s) => (s.terciles || []).filter((x) => x.classe === 'instable').map((x) => ({ n: x.tercile, b: x.bornes, c: x.classe })))
      if (t.length) aj(`non affiché pour la strate de taille : ${[...new Set(t.map((x) => `tercile ${x.n}${x.b ? ` (viewers actifs moyens de ${fmt(x.b[0], 0)} à ${fmt(x.b[1], 0)})` : ''}`))].join(', ')} (E-taille)`)
    }
    if (nom === 'E-seuil') for (const s of r.res) for (const d of s.dims) if (d.evaluable && d.classe !== 'robuste') aj(`le résultat dépend de : ${NOM_DIM[d.dim] || d.dim} ; afficher ce réglage avec le chiffre (E-seuil)`)
    if (nom === 'E-dispo') aj('le nombre de chaînes affichables dépend d\'un seuil de volume : afficher le seuil et le nombre de chaînes écartées (E-seuil)')
    if (nom === 'E-jours') for (const s of r.res) for (const d of s.dims) if (d.evaluable && d.classe !== 'robuste') aj(`mention obligatoire : le résultat change selon ${TEXTE_JOURS[d.dim] || d.dim} (E-jours)`)
    if (nom === 'E-retrait') aj('médiane fragile à un seul raid : afficher le nombre de raids et jamais seule (E-retrait)')
  }
  if (v === 'instable') conditions.length = 0
  if (v === 'robuste') conditions.push('afficher avec sa période et son nombre de journées')
  return { id: analyse.id, nom: analyse.nom, type: analyse.type, verdict: v, provisoire, limitantes, conditions, resume, notes: analyse.notes }
}
export function analyser(donnees) {
  const erreurs = valider(donnees)
  if (erreurs.length) return { erreurs, verdicts: [] }
  return { erreurs: [], verdicts: ORDRE_METRIQUES.map((id) => verdict(analyserMetrique(id, donnees))), meta: donnees.meta || {} }
}

// ============================================================================================================================
// 8. Rendu Markdown
// ============================================================================================================================
const cl = (c) => (c ? (c === 'conditionnelle' ? 'cond.' : c) : 'n/e')
function celluleEpreuve(nom, r) {
  if (!r.applicable) return 's.o.'
  if (!r.classe) return 'non évaluable'
  const ps = r.parSerie.filter((x) => x.classe)
  const brut = (() => {
    if (nom === 'E-fen') return ps.map((x) => `${fmt(x.prim.ecart, 3)} (${x.prim.taille} j)`).join(' ; ')
    if (nom === 'E-ordre') return ps.map((x) => `ρ ${fmt(x.prim.rho, 2)}${x.prim.top !== null ? `, top10 ${fmt(x.prim.top, 2)}` : ''}${x.prim.signe !== null ? `, signe ${fmt(x.prim.signe, 2)}` : ''}`).join(' ; ')
    if (nom === 'E-taille') return ps.map((x) => x.s.terciles.map((t) => cl(t.classe)).join('/')).join(' ; ')
    if (nom === 'E-seuil') return ps.map((x) => r.res.find((s) => s.serie === x.serie).dims.filter((d) => d.evaluable).map((d) => `${d.dim} ${d.variantes.map((v) => fmt(v.ecart, 2)).join('/')}`).join(', ')).join(' ; ')
    if (nom === 'E-jours') return ps.map((x) => r.res.find((s) => s.serie === x.serie).dims.filter((d) => d.evaluable).map((d) => `${d.dim} ${d.variantes.map((v) => fmt(v.ecart, 2)).join('/')}`).join(', ')).join(' ; ')
    if (nom === 'E-dispo') return ps.map((x) => r.res.find((s) => s.serie === x.serie).reglages.filter((d) => d.evaluable).map((d) => `${d.nom} ${d.n0}→${d.nBas}/${d.nHaut}`).join(', ')).join(' ; ')
    if (nom === 'E-retrait') return ps.map((x) => `${fmt(x.s.deplacement, 3)} pt (${x.s.nChaines} ch.)`).join(' ; ')
    return ''
  })()
  return `${brut} → ${cl(r.classe)}${r.partielle ? ' (partielle)' : ''}`
}
export function rendreMarkdown(analyse) {
  const L = []
  const m = analyse.meta || {}
  L.push('# Verdicts de robustesse (S4)', '')
  if (analyse.erreurs.length) { L.push('**Fichier invalide** :', ...analyse.erreurs.map((e) => `- ${e}`)); return L.join('\n') + '\n' }
  L.push(`Généré à partir de \`resultats-s4.json\`${m.genere_le ? ` (${m.genere_le})` : ''}${m.d0 ? `, journées du ${m.d0} au ${m.d1}` : ''}. Seuils : §12.3 de \`ETUDE-STATISTIQUE.md\`. `
    + 'Légende : robuste = affichable avec sa période ; cond. = conditionnelle (conditions écrites) ; instable = aucun classement affiché ; non jugeable = aucune épreuve évaluable ; n/e = non évaluable ; s.o. = sans objet.', '')
  L.push('## 1. Verdict par métrique', '', '| Métrique | Type | Verdict | Épreuve limitante | Conditions d\'affichage |', '|---|---|---|---|---|')
  for (const v of analyse.verdicts) {
    const etiquette = v.verdict === 'non_jugeable' ? 'non jugeable' : `${v.verdict}${v.provisoire ? ' (provisoire)' : ''}`
    L.push(`| ${v.id} · ${v.nom} | ${v.type} | **${etiquette}** | ${v.limitantes.join(', ') || '—'} | ${v.conditions.join(' ; ') || '—'} |`)
  }
  L.push('', '## 2. Tableau métrique × épreuve (valeur mesurée → classe)', '', '| Métrique | E-fen | E-ordre | E-taille | E-seuil (valeur) | E-seuil (volume) | E-jours | E-retrait |', '|---|---|---|---|---|---|---|---|')
  for (const v of analyse.verdicts) {
    const r = v.resume
    L.push(`| ${v.id} | ${['E-fen', 'E-ordre', 'E-taille', 'E-seuil', 'E-dispo', 'E-jours', 'E-retrait'].map((n) => celluleEpreuve(n, r[n]).replace(/\|/g, '/')).join(' | ')} |`)
  }
  L.push('', '## 3. Détail par épreuve', '')
  for (const v of analyse.verdicts) {
    L.push(`### ${v.id} · ${v.nom}`, '')
    for (const [nom, r] of Object.entries(v.resume)) {
      if (!r.applicable) continue
      for (const s of r.res) {
        const e = `- **${nom}** (${s.serie}) : `
        if (nom === 'E-fen') L.push(e + s.tailles.map((t) => (t.evaluable ? `${t.taille} j : écart ${fmt(t.ecart)} sur ${t.effectif} unités, ${t.nPaires} paires de fenêtres dont ${t.nPairesConf} conformes §11 → ${cl(t.classe)}` : `${t.taille} j : non évaluable (${t.raison})`)).join(' ; '))
        else if (nom === 'E-ordre') L.push(e + s.tailles.map((t) => (t.evaluable ? `${t.taille} j : ρ médian ${fmt(t.rho, 2)} (min ${fmt(t.rhoMin, 2)}) sur ${t.nPairesFenetres} paires de fenêtres${t.top !== null ? `, top 10 ${fmt(t.top, 2)}` : ''}${t.signe !== null ? `, signe ${fmt(t.signe, 2)}` : ''}${t.plancher ? ' [plancher ρ < 0,40]' : ''} → ${cl(t.classe)}` : `${t.taille} j : non évaluable`)).join(' ; '))
        else if (nom === 'E-taille') L.push(s.evaluable ? e + s.terciles.map((t) => `strate ${t.tercile}${t.bornes ? ` [${fmt(t.bornes[0], 0)}–${fmt(t.bornes[1], 0)} actifs]` : ''} : ${t.classe ? cl(t.classe) : 'n/e'}${t.mediane !== null ? `, médiane ${fmt(t.mediane, 3)}` : ''}`).join(' ; ') : e + `non évaluable (${s.raison})`)
        else if (nom === 'E-seuil' || nom === 'E-jours') L.push(s.dims.length ? e + s.dims.map((d) => `${NOM_DIM[d.dim] || NOM_JOURS[d.dim] || d.dim} : ${d.variantes.map((x) => `${x.vid} écart ${fmt(x.ecart)}${x.rho !== null ? `, ρ ${fmt(x.rho, 2)}` : ''}, ${x.cellules} cellules, ${pct(x.partPerdue)} perdues`).join(' / ')} → ${cl(d.classe)}`).join(' ; ') : e + 'aucune variante dans le fichier')
        else if (nom === 'E-dispo') L.push(s.reglages.length ? e + s.reglages.map((d) => `${d.nom} : ${d.n0} → ${d.nBas} (bas) / ${d.nHaut} (haut) → ${cl(d.classe)}`).join(' ; ') : e + 'aucun seuil de volume')
        else if (nom === 'E-retrait') L.push(e + (s.evaluable ? `déplacement médian ${fmt(s.deplacement, 3)} sur ${s.nChaines} chaînes → ${cl(s.classe)}` : `non évaluable (${s.raison})`))
      }
    }
    for (const n of v.notes) L.push(`- Note : ${n}`)
    L.push('')
  }
  L.push('## 4. Rappel des seuils appliqués (§12.3)', '', '| N° | Statistique | Robuste | Conditionnelle | Instable |', '|---|---|---|---|---|')
  for (const [k, s] of Object.entries(SEUILS)) L.push(`| ${k} | ${s.nom} | ${s.sens === 'min' ? '≥' : '≤'} ${s.robuste} | ${s.sens === 'min' ? '≥' : '≤'} ${s.cond} | au-delà |`)
  return L.join('\n') + '\n'
}

// ============================================================================================================================
// 9. Ligne de commande
// ============================================================================================================================
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [entree, sortie] = process.argv.slice(2)
  if (!entree) { console.error('Usage : node scripts/analyse-robustesse.mjs resultats-s4.json [verdicts-s4.md]'); process.exit(2) }
  let donnees
  try { donnees = JSON.parse(readFileSync(entree, 'utf8')) } catch (e) { console.error(`Lecture impossible : ${e.message}`); process.exit(2) }
  const md = rendreMarkdown(analyser(donnees))
  if (sortie) writeFileSync(sortie, md); else process.stdout.write(md)
}
