// Test de scripts/analyse-robustesse.mjs (lot S4, ETUDE-STATISTIQUE.md §12) sur des DONNÉES SYNTHÉTIQUES construites à la main : aucun résultat réel,
// aucune base, aucune dépendance (pas de PGlite). Chaque jeu est fabriqué par une graine fixe ; les valeurs attendues viennent de la construction
// (bruit connu), pas d'une mesure. Pour chaque famille d'épreuves : un cas robuste, un conditionnel, un instable ; puis des cas limites (valeur
// manquante, effectif trop petit, division par zéro, bloc absent) et l'agrégation des épreuves en un verdict.
//   node scripts/test-analyse-robustesse.mjs
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as A from './analyse-robustesse.mjs'

let total = 0, echecs = 0
const verifier = (ok, libelle, detail) => { total++; if (!ok) { echecs++; console.log(`ÉCHEC : ${libelle}${detail !== undefined ? '\n  ' + JSON.stringify(detail) : ''}`) } }
const egal = (obtenu, attendu, libelle) => verifier(JSON.stringify(obtenu) === JSON.stringify(attendu), libelle, { obtenu, attendu })
const proche = (obtenu, attendu, libelle, tol = 1e-9) => verifier(obtenu !== null && obtenu !== undefined && Math.abs(obtenu - attendu) <= tol, libelle, { obtenu, attendu })

// ---------------------------------------------------------------------------------------------------------------------------------
// 1. Outils numériques
// ---------------------------------------------------------------------------------------------------------------------------------
egal(A.mediane([3, 1, 2]), 2, 'médiane impaire'); egal(A.mediane([4, 1, 2, 3]), 2.5, 'médiane paire'); egal(A.mediane([]), null, 'médiane vide'); egal(A.mediane([null, 2, NaN]), 2, 'médiane ignore null et NaN')
egal(A.relSym(0, 0), 0, 'relSym 0 et 0 (division par zéro évitée)'); egal(A.relSym(0, 5), 2, 'relSym une valeur nulle : 2'); egal(A.relSym(5, 5), 0, 'relSym égales')
proche(A.relSym(90, 110), 0.2, 'relSym 90 / 110 = 0,2'); egal(A.relSym(null, 3), null, 'relSym null'); egal(A.pts(0.1, null), null, 'pts null'); proche(A.pts(0.1, -0.1), 0.2, 'pts')
egal(A.rangs([10, 20, 20, 30]), [1, 2.5, 2.5, 4], 'rangs : ex æquo = rang moyen')
proche(A.spearman([1, 2, 3, 4], [10, 20, 30, 40]), 1, 'Spearman +1'); proche(A.spearman([1, 2, 3, 4], [40, 30, 20, 10]), -1, 'Spearman −1')
egal(A.spearman([1, 1, 1, 1], [1, 2, 3, 4]), null, 'Spearman : un côté constant → null'); egal(A.spearman([1, 2], [1, 2]), null, 'Spearman : moins de 3 points → null')
proche(A.spearman([1, 2, 3, 4, 5], [2, 1, 4, 3, 5]), 0.8, 'Spearman 0,8 calculé à la main (Σd² = 4, n = 5 : 1 − 6×4 ÷ 120)')
{
  const m = (v) => new Map(v.map((x, i) => ['u' + i, x]))
  const a = m(Array.from({ length: 30 }, (_, i) => i)), b = m(Array.from({ length: 30 }, (_, i) => i))
  egal(A.recouvrementTop(a, b), 1, 'top 10 identique : 1')
  const c = m(Array.from({ length: 30 }, (_, i) => 29 - i))
  egal(A.recouvrementTop(a, c), 0, 'top 10 opposé : 0')
  // 15 unités à valeur égale en tête : le top inclut les ex æquo (15 unités) ; recouvrement = |A ∩ B| ÷ max(|A|, |B|)
  const d = m(Array.from({ length: 30 }, (_, i) => (i < 15 ? 100 : 0))), e = m(Array.from({ length: 30 }, (_, i) => (i < 10 ? 100 : 0)))
  egal(A.recouvrementTop(d, e), 10 / 15, 'top 10 avec ex æquo : ensembles de 15 et 10, 10 communs')
  egal(A.recouvrementTop(m([1, 2, 3]), m([1, 2, 3])), null, 'top 10 : moins de 10 unités → null')
}
// bornes de classes : incluses du côté de la meilleure classe
for (const [v, att] of [[0.80, 'robuste'], [0.7999, 'conditionnelle'], [0.60, 'conditionnelle'], [0.5999, 'instable']]) egal(A.classer(v, A.SEUILS['S-1']), att, `classer S-1 ${v}`)
for (const [v, att] of [[0.10, 'robuste'], [0.1001, 'conditionnelle'], [0.25, 'conditionnelle'], [0.2501, 'instable']]) egal(A.classer(v, A.SEUILS['S-3']), att, `classer S-3 ${v}`)
for (const [v, att] of [[0.05, 'robuste'], [0.15, 'conditionnelle'], [0.1501, 'instable']]) egal(A.classer(v, A.SEUILS['S-4']), att, `classer S-4 ${v}`)
for (const [v, att] of [[0.90, 'robuste'], [0.80, 'conditionnelle'], [0.7999, 'instable']]) egal(A.classer(v, A.SEUILS['S-5']), att, `classer S-5 ${v}`)
for (const [v, att] of [[0.60, 'robuste'], [0.40, 'conditionnelle'], [0.39, 'instable']]) egal(A.classer(v, A.SEUILS['S-2']), att, `classer S-2 ${v}`)
for (const [v, att] of [[0.85, 'robuste'], [0.70, 'conditionnelle'], [0.69, 'instable']]) egal(A.classer(v, A.SEUILS['S-6']), att, `classer S-6 ${v}`)
for (const [v, att] of [[0.25, 'robuste'], [0.50, 'conditionnelle'], [0.51, 'instable']]) egal(A.classer(v, A.SEUILS['S-7']), att, `classer S-7 ${v}`)
egal(A.classer(null, A.SEUILS['S-1']), null, 'classer null'); egal(A.classer(NaN, A.SEUILS['S-3']), null, 'classer NaN')
// les seuils copiés dans le script sont ceux du §12.3 (une table de contrôle écrite ici, indépendante)
egal(Object.fromEntries(Object.entries(A.SEUILS).map(([k, s]) => [k, [s.sens, s.robuste, s.cond]])),
  { 'S-1': ['min', 0.8, 0.6], 'S-2': ['min', 0.6, 0.4], 'S-3': ['max', 0.1, 0.25], 'S-4': ['max', 0.05, 0.15], 'S-5': ['min', 0.9, 0.8], 'S-6': ['min', 0.85, 0.7], 'S-7': ['max', 0.25, 0.5] }, 'table des seuils S-1 à S-7')

// ---------------------------------------------------------------------------------------------------------------------------------
// 2. Fabrique de jeux synthétiques
// ---------------------------------------------------------------------------------------------------------------------------------
const lcg = (graine) => { let s = graine >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 } }
const J0 = Date.UTC(2026, 10, 23) / 86400000
const dstr = (n) => new Date(n * 86400000).toISOString().slice(0, 10)
const grille = (taille, pas, longueur = taille, nJours = 18) => { const o = []; for (let d = 0; d + longueur <= nJours; d += pas) o.push({ w0: dstr(J0 + d), w1: dstr(J0 + d + longueur - 1) }); return o }
const noms = (n, pref = 'c') => Array.from({ length: n }, (_, i) => `${pref}${String(i).padStart(2, '0')}`)
const bruit = (rng, sig) => sig * (2 * rng() - 1)
const strates = (chaines) => ({ lignes: chaines.map((c, i) => ({ c, n_jours: 10, moy_actifs: 10 + 5 * i, tercile: 1 + Math.floor((3 * i) / chaines.length) })) })
const enveloppe = (requetes) => ({ schema: 'resultats-s4/1', meta: { genere_le: 'synthétique', d0: '2026-11-23', d1: '2026-12-10' }, requetes })

// P2 : toutes les épreuves. sig = { fen, seuil, jours } : bruit relatif (uniforme ± sig) ; alea : valeurs indépendantes d'une fenêtre à l'autre.
// sigT : bruit de E-fen par tercile ; partielle : omet les lignes seuil ou jours.
function jeuP2({ n = 45, sig = {}, alea = false, sigT = null, sansSeuil = false, sansJours = false, seed = 7 } = {}) {
  const rng = lcg(seed), chaines = noms(n), base = chaines.map((_, i) => 5 + (20 * i) / (n - 1))
  const s = { fen: 0.02, seuil: 0.01, jours: 0.01, ...sig }
  const lignes = []
  const valeur = (i, sg) => (alea ? 1 + 29 * rng() : base[i] * (1 + bruit(rng, sg)))
  for (const taille of [5, 7, 10]) for (const g of grille(taille, 2)) chaines.forEach((c, i) => {
    const t = Math.floor((3 * i) / n)
    lignes.push({ epreuve: 'fen', taille, ...g, vid: 'ref', c, n_jours: taille, p2: valeur(i, sigT ? sigT[t] : s.fen) })
  })
  const variantes = (ep, vids, sg) => { for (const g of grille(7, 3)) chaines.forEach((c, i) => {
    const ref = base[i] * (1 + bruit(rng, 0.01)); lignes.push({ epreuve: ep, taille: 7, ...g, vid: 'ref', c, n_jours: 7, p2: ref })
    for (const v of vids) lignes.push({ epreuve: ep, taille: 7, ...g, vid: v, c, n_jours: 7, p2: ref * (1 + bruit(rng, sg)) }) }) }
  if (!sansSeuil) variantes('seuil', ['couv-', 'couv+', 'act-', 'act+'], s.seuil)
  if (!sansJours) variantes('jours', ['man', 'cpx'], s.jours)
  return enveloppe({ P2: { lignes }, S4_STRATES: strates(chaines) })
}
const verdictP2 = (opts) => A.verdict(A.analyserMetrique('P2', jeuP2(opts)))
const classe = (v, ep) => v.resume[ep].classe

// ---------------------------------------------------------------------------------------------------------------------------------
// 3. Familles d'épreuves : un cas robuste, un conditionnel, un instable
// ---------------------------------------------------------------------------------------------------------------------------------
// E-fen (écart relatif symétrique, S-3) et E-ordre (Spearman S-1 et top 10 S-2) : bruit 2 % / 70 % / valeurs indépendantes
{
  const r = verdictP2({}), c = verdictP2({ sig: { fen: 0.30 } }), i = verdictP2({ alea: true })
  egal(classe(r, 'E-fen'), 'robuste', 'E-fen robuste (bruit 2 %)'); egal(classe(r, 'E-ordre'), 'robuste', 'E-ordre robuste (bruit 2 %)')
  const rr = r.resume['E-ordre'].parSerie[0].prim
  verifier(rr.rho > 0.95 && rr.top >= 0.9, 'E-ordre robuste : ρ et top 10 élevés', rr)
  egal(classe(c, 'E-fen'), 'conditionnelle', 'E-fen conditionnelle (bruit uniforme ± 30 % : écart médian entre 10 et 25 %)')
  egal(classe(i, 'E-fen'), 'instable', 'E-fen instable (valeurs indépendantes)'); egal(classe(i, 'E-ordre'), 'instable', 'E-ordre instable (valeurs indépendantes)')
  const pc = c.resume['E-ordre'].parSerie[0].prim
  console.log(`  [info] bruit ± 30 % : écart ${c.resume['E-fen'].parSerie[0].prim.ecart.toFixed(3)}, ρ ${pc.rho.toFixed(3)}, top 10 ${pc.top.toFixed(3)}`)
}
// E-ordre conditionnel : le classement tient à 60 à 80 % (bruit plus fort que pour E-fen, sans changer la valeur) : on règle le bruit pour viser ρ entre 0,6 et 0,8
{
  let trouve = null
  for (const sg of [0.5, 0.7, 0.9, 1.1, 1.4, 1.8, 2.5]) {
    const v = verdictP2({ sig: { fen: sg } }), o = v.resume['E-ordre'].parSerie[0].prim
    if (o.rho >= 0.6 && o.rho < 0.8) { trouve = { sg, o, v }; break }
  }
  verifier(trouve !== null, 'E-ordre conditionnelle : un niveau de bruit donne ρ entre 0,6 et 0,8')
  if (trouve) { egal(trouve.o.classeRho, 'conditionnelle', `E-ordre : ρ ${trouve.o.rho.toFixed(3)} classé conditionnel`); console.log(`  [info] E-ordre conditionnelle obtenue avec un bruit ± ${trouve.sg * 100} % : ρ ${trouve.o.rho.toFixed(3)}, top 10 ${trouve.o.top.toFixed(3)}`) }
}
// E-seuil : valeur (S-3) et ordre (S-5) sous seuil déplacé ; variantes à ± 1 % / ± 30 % / ± 100 %
{
  const r = verdictP2({ sig: { seuil: 0.01 } }), c = verdictP2({ sig: { seuil: 0.30 } }), i = verdictP2({ sig: { seuil: 1.0 } })
  egal(classe(r, 'E-seuil'), 'robuste', 'E-seuil robuste (± 1 %)'); egal(classe(c, 'E-seuil'), 'conditionnelle', 'E-seuil conditionnelle (± 30 % : écart médian de 10 à 25 %)')
  egal(classe(i, 'E-seuil'), 'instable', 'E-seuil instable (± 100 %)')
  egal(r.resume['E-seuil'].res[0].dims.map((d) => d.dim).sort(), ['act', 'couv'], 'E-seuil de P2 : seuils de couverture et de viewers actifs')
  const d = c.resume['E-seuil'].res[0].dims.find((x) => x.dim === 'couv'); egal(d.variantes.map((x) => x.vid).sort(), ['couv+', 'couv-'], 'E-seuil : les deux sens du seuil sont testés')
}
// E-jours : plafonné à « conditionnelle » même quand l'effet est énorme
{
  const r = verdictP2({ sig: { jours: 0.01 } }), c = verdictP2({ sig: { jours: 0.30 } }), i = verdictP2({ sig: { jours: 1.0 } })
  egal(classe(r, 'E-jours'), 'robuste', 'E-jours robuste'); egal(classe(c, 'E-jours'), 'conditionnelle', 'E-jours conditionnelle')
  egal(classe(i, 'E-jours'), 'conditionnelle', 'E-jours : effet énorme plafonné à conditionnelle (une règle de jours ne rend pas instable)')
  egal(i.resume['E-jours'].parSerie[0].brut, 'instable', 'E-jours : la classe brute reste visible')
  verifier(i.conditions.some((t) => t.includes('journées marquées') || t.includes('chat partagé')), 'E-jours : condition de mention écrite', i.conditions)
}
// E-taille : trois strates ; robuste si toutes tiennent, conditionnelle si une est instable, instable si deux le sont
{
  const r = verdictP2({})
  egal(classe(r, 'E-taille'), 'robuste', 'E-taille robuste')
  const noisy = (sigT) => verdictP2({ sigT })
  egal(classe(noisy([0.02, 0.02, 5]), 'E-taille'), 'conditionnelle', 'E-taille conditionnelle : une strate (la plus grande) est instable')
  egal(classe(noisy([5, 5, 0.02]), 'E-taille'), 'instable', 'E-taille instable : deux strates sur trois instables')
  const cond = noisy([0.02, 0.02, 5]); egal(cond.resume['E-taille'].res[0].terciles.map((t) => t.classe), ['robuste', 'robuste', 'instable'], 'E-taille : la strate en cause est la troisième')
  verifier(cond.resume['E-taille'].res[0].terciles[2].bornes[1] > cond.resume['E-taille'].res[0].terciles[2].bornes[0], 'E-taille : bornes de la strate données')
}
// E-dispo (seuil de volume appliqué par le script) : P1, minutes_live ; plafonné à « conditionnelle »
function jeuP1(minutesLive) {
  const rng = lcg(11), chaines = noms(40), lignes = []
  for (const taille of [5, 7, 10]) for (const g of grille(taille, 2)) chaines.forEach((c, i) => lignes.push({ epreuve: 'fen', taille, ...g, vid: 'ref', c, n_jours: taille, minutes_live: 500, p1: (0.05 + 0.001 * i) * (1 + bruit(rng, 0.02)) }))
  for (const g of grille(7, 3)) chaines.forEach((c, i) => {
    const ref = (0.05 + 0.001 * i) * (1 + bruit(rng, 0.01))
    for (const [vid, k] of [['ref', 1], ['couv-', 1], ['couv+', 1]]) lignes.push({ epreuve: 'seuil', taille: 7, ...g, vid, c, n_jours: 7, minutes_live: minutesLive(i), p1: ref * (k + (vid === 'ref' ? 0 : bruit(rng, 0.01))) })
  })
  return enveloppe({ P1: { lignes }, S4_STRATES: strates(chaines) })
}
{
  const nord = A.verdict(A.analyserMetrique('P1', jeuP1(() => 500))).resume['E-dispo']      // aucune chaîne près du seuil : le déplacement ne change rien
  egal(nord.classe, 'robuste', 'E-dispo robuste : 500 minutes partout, seuil 10 déplacé à 5 et 15')
  // 40 % des chaînes entre 6 et 14 minutes (entre les deux seuils déplacés) : le nombre d'unités affichables varie de ± 40 %
  const cond = A.verdict(A.analyserMetrique('P1', jeuP1((i) => (i < 8 ? 7 : i < 20 ? 12 : 500)))).resume['E-dispo']
  egal(cond.classe, 'conditionnelle', 'E-dispo conditionnelle : 50 % des chaînes sont entre les deux seuils déplacés (+ 25 % et − 37,5 %)')
  // 100 % des chaînes à 7 minutes : à 15, plus aucune ; à 5, toutes ; à 10 (référence), aucune → changement infini, plafonné
  const inst = A.verdict(A.analyserMetrique('P1', jeuP1(() => 7))).resume['E-dispo']
  egal(inst.classe, 'conditionnelle', 'E-dispo : changement énorme plafonné à conditionnelle (jamais instable)')
  verifier(inst.parSerie[0].classe !== 'instable', 'E-dispo jamais instable')
}
// E-sens et PTS (S5 : paires, indice, rang par valeur absolue) : signe stable / à moitié / aléatoire
function jeuS5(mode, seed = 5) {
  const rng = lcg(seed), a = noms(12, 'a'), paires = []
  for (const x of a) for (const y of noms(5, 'b')) paires.push([x, y])
  const lignes = []
  const vrai = paires.map((_, i) => (i % 2 ? 1 : -1) * (0.3 + 0.01 * i))
  for (const taille of [5, 7, 10]) for (const g of grille(taille, 2)) paires.forEach(([x, y], i) => {
    let ind
    if (mode === 'stable') ind = vrai[i] + bruit(rng, 0.02)
    else if (mode === 'moitie') ind = (rng() < 0.15 ? -1 : 1) * vrai[i] + bruit(rng, 0.02)    // 15 % des fenêtres inversent le sens
    else ind = bruit(rng, 1)
    lignes.push({ epreuve: 'fen', taille, ...g, vid: 'ref', a: x, b: y, n_jours: taille, f_ab: 30, f_ba: 30, indice: ind })
  })
  return enveloppe({ S5: { lignes }, S4_STRATES: strates([...a, ...noms(5, 'b')]) })
}
{
  const s = (m) => A.analyserMetrique('S5', jeuS5(m))
  const eo = (m) => s(m).ep['E-ordre'][0].tailles.find((t) => t.taille === 7)
  egal(eo('stable').classeSigne, 'robuste', 'E-sens robuste : le signe de l\'indice tient')
  egal(eo('moitie').classeSigne, 'conditionnelle', 'E-sens conditionnelle : 15 % de fenêtres inversées (concordance attendue ≈ 0,745)')
  egal(eo('hasard').classeSigne, 'instable', 'E-sens instable : signes au hasard (≈ 0,5)')
  const f = s('stable').ep['E-fen'][0].tailles.find((t) => t.taille === 7); verifier(f.evaluable, 'S5 : E-fen évaluable (60 paires)', f)
  // S5 est classée par |indice| : une paire dont le sens s'inverse garde son rang
  egal(eo('stable').classeRho, 'robuste', 'S5 : classement par valeur absolue stable même si le sens bascule d\'une paire à l\'autre')
}
// E-fen pour C1/C2 : fenêtres voisines (pas de paire disjointe), jamais « robuste »
{
  const rng = lcg(21), chaines = noms(40), lignes = []
  for (const taille of [5, 7]) for (const g of grille(taille, 1, 2 * taille, 23)) chaines.forEach((c, i) => lignes.push({ epreuve: 'fen', taille, ...g, vid: 'ref', c, n_a: taille, n_b: taille, c2: (i - 20) / 100 + bruit(rng, 0.005) }))
  const an = A.analyserMetrique('C2', enveloppe({ C2: { lignes }, S4_STRATES: strates(chaines) }))
  const v = A.verdict(an)
  const f = an.ep['E-fen'][0].tailles.find((t) => t.taille === 5)
  verifier(f.evaluable && f.chevauche, 'C2 : E-fen évaluable sur positions voisines', f)
  egal(f.classe, 'conditionnelle', 'C2 : écart minuscule entre fenêtres voisines mais plafonné à conditionnelle')
  egal(v.resume['E-ordre'].classe, 'conditionnelle', 'C2 : E-ordre sur positions voisines plafonné à conditionnelle')
}
// E-retrait (I2) : retrait d'un raid, déplacement de la médiane (points, S-4)
function jeuI2d(valeurs) {
  const lignes = []
  valeurs.forEach((vs, k) => vs.forEach((v, j) => lignes.push({ c: `ch${k}`, ts: 1000 * (j + 1), d: '2026-12-01', tenue30: v, lisible: true, ok60: true })))
  return enveloppe({ I2d: { lignes } })
}
{
  const R = (vs) => A.eRetrait(jeuI2d(vs))
  const stable = R([[0.10, 0.10, 0.10, 0.10, 0.10, 0.10], [0.2, 0.2, 0.2, 0.2, 0.2], [0.0, 0.0, 0.0, 0.0, 0.0]])
  egal(stable.classe, 'robuste', 'E-retrait robuste : valeurs égales, médiane inchangée par un retrait'); proche(stable.deplacement, 0, 'déplacement nul')
  const moyen = R([[0.0, 0.1, 0.2, 0.3, 0.4], [0.0, 0.1, 0.2, 0.3, 0.4], [0.0, 0.1, 0.2, 0.3, 0.4]])    // retrait d'un raid : la médiane bouge de 0,05
  egal(moyen.classe, 'robuste', 'E-retrait : déplacement de 0,05 point = limite incluse de S-4'); proche(moyen.deplacement, 0.05, 'déplacement 0,05')
  const cond = R([[0.0, 0.1, 0.3, 0.6, 0.9], [0.0, 0.1, 0.3, 0.6, 0.9], [0.0, 0.1, 0.3, 0.6, 0.9]])    // retirer 0,3 ou un voisin : la médiane passe à 0,2 ou 0,45
  egal(cond.classe, 'conditionnelle', 'E-retrait conditionnelle'); verifier(cond.deplacement > 0.05 && cond.deplacement <= 0.15, 'déplacement entre 0,05 et 0,15', cond)
  const inst = R([[-0.5, 0.0, 0.0, 0.9, 0.9, 0.9], [-0.5, 0.0, 0.0, 0.9, 0.9, 0.9], [-0.5, 0.0, 0.0, 0.9, 0.9, 0.9]])
  egal(inst.classe, 'instable', 'E-retrait instable : la médiane saute de 0,45 en retirant un raid')
  egal(R([[0.1, 0.2], [0.1, 0.2], [0.1, 0.2]]).evaluable, false, 'E-retrait : moins de 5 raids par chaîne : non évaluable')
  egal(R([[0.1, 0.1, 0.1, 0.1, 0.1]]).evaluable, false, 'E-retrait : moins de 3 chaînes : non évaluable')
  egal(A.eRetrait(enveloppe({})).evaluable, false, 'E-retrait : bloc I2d absent : non évaluable')
  // un doublon (ok60 faux) n'entre pas dans la médiane
  const dbl = jeuI2d([[0.1, 0.1, 0.1, 0.1, 0.1, 0.9], [0.1, 0.1, 0.1, 0.1, 0.1], [0.1, 0.1, 0.1, 0.1, 0.1]]); dbl.requetes.I2d.lignes[5].ok60 = false
  proche(A.eRetrait(dbl).deplacement, 0, 'E-retrait : le doublon écarté ne compte pas')
}

// ---------------------------------------------------------------------------------------------------------------------------------
// 4. Cas limites
// ---------------------------------------------------------------------------------------------------------------------------------
// valeurs manquantes : une ligne sans valeur n'entre dans aucune statistique ; un bloc sans valeur du tout donne « non évaluable », jamais « robuste »
{
  const j = jeuP2({}); j.requetes.P2.lignes.forEach((l) => { l.p2 = null })
  const v = A.verdict(A.analyserMetrique('P2', j))
  egal(v.verdict, 'non_jugeable', 'toutes les valeurs manquantes : non jugeable'); egal(v.resume['E-fen'].classe, null, 'E-fen non évaluable sans valeur')
  const j2 = jeuP2({}); j2.requetes.P2.lignes.forEach((l, i) => { if (i % 5 === 0) l.p2 = '' }); verifier(A.verdict(A.analyserMetrique('P2', j2)).resume['E-fen'].classe !== null, 'valeurs vides éparses : les autres comptent')
  const j3 = jeuP2({}); j3.requetes.P2.lignes.forEach((l) => { l.p2 = String(l.p2) }); egal(A.verdict(A.analyserMetrique('P2', j3)).verdict, verdictP2({}).verdict, 'valeurs en texte (numeric de PostgreSQL) : même verdict')
}
// effectif trop petit : 6 chaînes seulement → E-fen (minimum 10 unités) et E-ordre (minimum 20) non évaluables
{
  const v = A.verdict(A.analyserMetrique('P2', jeuP2({ n: 6 })))
  egal(v.resume['E-fen'].classe, null, 'E-fen non évaluable avec 6 chaînes'); egal(v.resume['E-ordre'].classe, null, 'E-ordre non évaluable avec 6 chaînes')
  verifier(v.verdict !== 'robuste', 'effectif trop petit : jamais « robuste »', v.verdict)
  egal(A.eFen(A.METRIQUES.P2.series[0], [], 7).evaluable, false, 'E-fen sans ligne : non évaluable')
}
// 30 chaînes : Spearman calculé (minimum 20), recouvrement du top 10 non calculé (minimum 40 : le hasard donnerait déjà 33 %)
{
  const o = A.analyserMetrique('P2', jeuP2({ n: 30 })).ep['E-ordre'][0].tailles.find((t) => t.taille === 7)
  verifier(o.evaluable && o.rho !== null && o.top === null, 'E-ordre à 30 chaînes : ρ oui, top 10 non', o)
}
// fenêtres trop courtes (moins de la moitié des jours) : écartées ; une seule fenêtre : aucune paire disjointe
{
  const j = jeuP2({}); j.requetes.P2.lignes.forEach((l) => { l.n_jours = 1 })
  egal(A.verdict(A.analyserMetrique('P2', j)).resume['E-fen'].classe, null, 'fenêtres à 1 journée sur 5 à 10 : écartées, E-fen non évaluable')
  const k = jeuP2({}); k.requetes.P2.lignes = k.requetes.P2.lignes.filter((l) => l.epreuve !== 'fen' || (l.taille === 7 && l.w0 === '2026-11-23'))
  egal(A.verdict(A.analyserMetrique('P2', k)).resume['E-fen'].classe, null, 'une seule fenêtre : pas de paire disjointe, non évaluable')
}
// division par zéro : valeurs de référence et de variante nulles (relSym 0), partenaires nuls (I1), densité à une seule chaîne (S2)
{
  const ligne = (n_partenaires, n_reciproques) => ({ epreuve: 'fen', taille: 7, w0: '2026-11-23', w1: '2026-11-29', vid: 'ref', c: 'x', n_raids_recus: 3, n_partenaires, n_reciproques })
  const I1 = A.METRIQUES.I1.series[0]
  egal(I1.val(ligne(0, 0)), null, 'I1 : 0 partenaire → pas de valeur (division par zéro évitée)'); egal(I1.val(ligne(8, 4)), 0.5, 'I1 : 4 sur 8')
  const S2 = A.METRIQUES.S2.series[0]
  const dens = (n, s) => ({ epreuve: 'fen', taille: 7, w0: '2026-11-23', w1: '2026-11-29', vid: 'ref', c: 'x', degre: 0, n_chaines: n, n_solides: s, jmin: 4 })
  const d = A.analyserMetrique('S2', enveloppe({ S3: { lignes: [dens(1, 0)] } }))
  egal(d.ep['E-fen'][0].tailles.every((t) => !t.evaluable), true, 'S2 : une seule chaîne éligible → pas de densité, non évaluable')
  // densité : n_solides ÷ (N (N − 1) ÷ 2) ; 4 chaînes, 3 paires solides = 0,5
  const lignesD = [dens(4, 3)]
  const v = A.verdict(A.analyserMetrique('S2', enveloppe({ S3: { lignes: lignesD } }))); egal(v.verdict, 'non_jugeable', 'S2 : une fenêtre : rien d\'évaluable → non jugeable')
  // valeurs nulles des deux côtés : écart 0 (robuste), pas de NaN
  const j = jeuP2({ alea: false }); j.requetes.P2.lignes.forEach((l) => { l.p2 = 0 })
  const f = A.verdict(A.analyserMetrique('P2', j)).resume['E-fen']; egal(f.classe, 'robuste', 'valeurs toutes nulles : écart 0, robuste (pas de NaN)')
  const o = A.verdict(A.analyserMetrique('P2', j)).resume['E-ordre']; egal(o.classe, null, 'valeurs toutes nulles : classement sans variance, Spearman non défini, non évaluable')
}
// S2 : densité dérivée de S3 (n_solides ÷ (N (N − 1) ÷ 2)) sur plusieurs fenêtres
{
  const rng = lcg(31), lignes = []
  for (const taille of [5, 7, 10]) for (const g of grille(taille, 2)) { const n = 30 + Math.floor(bruit(rng, 1) * 0); const s = Math.round(0.2 * (n * (n - 1)) / 2 * (1 + bruit(rng, 0.02)))
    for (const c of noms(3)) lignes.push({ epreuve: 'fen', taille, ...g, vid: 'ref', c, degre: 5, n_chaines: n, n_solides: s, jmin: Math.ceil(taille / 2) }) }
  const an = A.analyserMetrique('S2', enveloppe({ S3: { lignes } }))
  const f = an.ep['E-fen'][0].tailles.find((t) => t.taille === 7)
  verifier(f.evaluable && f.effectif >= 3, 'S2 : E-fen évaluable sur le réseau (au moins 3 paires de fenêtres)', f); egal(f.classe, 'robuste', 'S2 : densité stable → robuste')
  egal(f.nPairesConf, 0, 'S2 : jmin < 7 sur toutes les fenêtres : aucune paire conforme au §11')
}
// bloc absent, fichier invalide
{
  const v = A.verdict(A.analyserMetrique('P2', enveloppe({})))
  egal(v.verdict, 'non_jugeable', 'bloc P2 absent : non jugeable'); verifier(v.notes.some((t) => t.includes('absent')), 'bloc absent signalé', v.notes)
  verifier(A.valider({ schema: 'autre', requetes: {} }).length === 1, 'schéma inconnu refusé'); verifier(A.valider(null).length === 1, 'fichier vide refusé')
  verifier(A.valider({ schema: 'resultats-s4/1', requetes: { P2: { lignes: 3 } } }).length === 1, 'lignes non tableau refusé')
  const r = A.analyser({ schema: 'autre' }); verifier(r.erreurs.length > 0 && r.verdicts.length === 0, 'analyser : erreurs et aucun verdict')
  verifier(A.rendreMarkdown(r).includes('Fichier invalide'), 'rendu d\'un fichier invalide')
}

// ---------------------------------------------------------------------------------------------------------------------------------
// 5. Agrégation en un verdict (§12.3 : la pire épreuve applicable fait le verdict)
// ---------------------------------------------------------------------------------------------------------------------------------
{
  const r = verdictP2({})
  egal(r.verdict, 'robuste', 'toutes les épreuves robustes : verdict robuste'); verifier(!r.provisoire && r.conditions.length === 1, 'robuste : une seule condition (période et nombre de journées)', r.conditions)
  const c = verdictP2({ sig: { seuil: 0.30 } }); egal(c.verdict, 'conditionnelle', 'une épreuve conditionnelle : verdict conditionnelle'); egal(c.limitantes, ['E-seuil'], 'épreuve limitante nommée')
  verifier(c.conditions.some((t) => t.includes('seuil de couverture') || t.includes('viewers actifs')), 'condition écrite pour E-seuil', c.conditions)
  const i = verdictP2({ sig: { seuil: 1.0 } }); egal(i.verdict, 'instable', 'une épreuve instable : verdict instable (même si les autres sont robustes)'); egal(i.conditions, [], 'instable : aucune condition d\'affichage')
  // épreuve obligatoire non évaluable : jamais robuste
  const s = verdictP2({ sansSeuil: true }); egal(s.verdict, 'conditionnelle', 'E-seuil (obligatoire) absente : plafonné à conditionnelle'); egal(s.limitantes, ['E-seuil'], 'la limitante est l\'épreuve manquante'); verifier(s.conditions.some((t) => t.includes('E-seuil')), 'la condition nomme l\'épreuve non évaluable', s.conditions)
  // épreuve facultative non évaluable (E-jours) : n'empêche pas « robuste »
  const j = verdictP2({ sansJours: true }); egal(j.verdict, 'robuste', 'E-jours (facultative) absente : le verdict reste robuste')
  // instable provisoire : toutes les fenêtres sous le seuil de journées du §11 (P2 : 7)
  const p = jeuP2({ alea: true }); p.requetes.P2.lignes.forEach((l) => { l.n_jours = Math.ceil(l.taille / 2) })
  const vp = A.verdict(A.analyserMetrique('P2', p)); egal(vp.verdict, 'instable', 'fenêtres allégées instables : instable'); egal(vp.provisoire, true, '… et provisoire (aucune fenêtre conforme au §11)')
  const pc = jeuP2({ alea: true }); const vc = A.verdict(A.analyserMetrique('P2', pc)); egal(vc.provisoire, false, 'fenêtres conformes (7 jours) instables : non provisoire')
  // une métrique « fenêtres allégées stables » reste robuste (la stabilité observée sur des fenêtres plus bruitées vaut a fortiori)
  const q = jeuP2({}); q.requetes.P2.lignes.forEach((l) => { l.n_jours = Math.ceil(l.taille / 2) }); egal(A.verdict(A.analyserMetrique('P2', q)).verdict, 'robuste', 'fenêtres allégées stables : robuste')
}
// analyser() complet sur un fichier à 13 métriques dont 12 absentes : aucune erreur, 13 verdicts
{
  const res = A.analyser(jeuP2({}))
  egal(res.verdicts.length, 13, '13 métriques dans le rapport'); egal(res.verdicts.map((v) => v.id), ['P1', 'P2', 'P3', 'F2', 'S1', 'S5', 'S2', 'S3', 'C1', 'C2', 'C5', 'I1', 'I2'], 'ordre des métriques du §11')
  egal(res.verdicts.filter((v) => v.verdict === 'non_jugeable').length, 12, '12 métriques sans bloc : non jugeables')
  const md = A.rendreMarkdown(res)
  verifier(md.includes('## 1. Verdict par métrique') && md.includes('## 2. Tableau métrique × épreuve') && md.includes('## 4. Rappel des seuils appliqués'), 'rendu Markdown : sections')
  verifier(!md.includes('NaN') && !md.includes('undefined') && !md.includes('Infinity'), 'rendu Markdown : ni NaN, ni undefined, ni Infinity')
  verifier(/\| P2 · Messages par viewer actif et par jour \| CN \| \*\*robuste\*\*/.test(md), 'rendu : ligne de P2')
  for (const k of Object.keys(A.SEUILS)) verifier(md.includes(`| ${k} |`), `rendu : rappel du seuil ${k}`)
}
// ligne de commande
{
  const dossier = mkdtempSync(join(tmpdir(), 'essai-s4-')), entree = join(dossier, 'resultats-s4.json'), sortie = join(dossier, 'verdicts-s4.md')
  writeFileSync(entree, JSON.stringify(jeuP2({})))
  const script = join(dirname(fileURLToPath(import.meta.url)), 'analyse-robustesse.mjs')
  const r = spawnSync(process.execPath, [script, entree, sortie], { encoding: 'utf8' })
  egal(r.status, 0, 'CLI : code de sortie 0'); verifier(readFileSync(sortie, 'utf8').includes('# Verdicts de robustesse (S4)'), 'CLI : fichier Markdown écrit')
  const r2 = spawnSync(process.execPath, [script], { encoding: 'utf8' }); egal(r2.status, 2, 'CLI : sans argument, code 2')
  const r3 = spawnSync(process.execPath, [script, join(dossier, 'absent.json')], { encoding: 'utf8' }); egal(r3.status, 2, 'CLI : fichier absent, code 2')
}


// ---------------------------------------------------------------------------------------------------------------------------------
// 6. Schéma agrégé « resultats-s4/2 » : mêmes seuils, mêmes effectifs, mêmes plafonds, même règle d'agrégation (lignes construites à la main)
// ---------------------------------------------------------------------------------------------------------------------------------
{
  const L = (mesure, o) => ({ mesure, serie: 'P2', epreuve: mesure === 'fen' || mesure === 'ordre' ? 'fen' : (o.vid && /^(man|cpx|cpp)$/.test(o.vid) ? 'jours' : 'seuil'), ...o })
  const base = ({ ecart = 0.02, rho = 0.95, top = 0.8, seuilEcart = 0.02, seuilRho = 0.97, nUnites = 40, strates = [0.02, 0.02, 0.02], joursEcart = 0.02, dispo = true, ordreStrate = [0.95, 0.95, 0.95] } = {}) => {
    const l = []
    for (const t of [5, 7, 10]) { l.push(L('fen', { taille: t, strate: 0, n_unites: nUnites, n_paires: 120, n_paires_conf: t >= 7 ? 100 : 0, ecart })); l.push(L('ordre', { taille: t, strate: 0, n_fenetres: 6, n_conf: t >= 7 ? 5 : 0, rho, rho_min: rho - 0.05, top, n_top: 6 })) }
    for (const t of [1, 2, 3]) { l.push(L('fen', { taille: 7, strate: t, n_unites: 14, n_paires: 40, n_paires_conf: 30, ecart: strates[t - 1], mediane_valeur: 10 * t })); l.push(L('ordre', { taille: 7, strate: t, n_fenetres: 5, n_conf: 4, rho: ordreStrate[t - 1], rho_min: ordreStrate[t - 1] - 0.05 })); l.push({ mesure: 'strate', epreuve: 'fen', strate: t, n_unites: 15, borne_min: 10 * t, borne_max: 10 * t + 9 }) }
    for (const v of ['couv-', 'couv+', 'act-', 'act+']) l.push(L('seuil', { vid: v, cellules: 80, perdu: 4, ref_taille: 100, ecart: seuilEcart, rho_ref: seuilRho, n_fenetres_rho: 4 }))
    for (const v of ['man', 'cpx']) l.push(L('jours', { vid: v, cellules: 80, perdu: 4, ref_taille: 100, ecart: joursEcart, rho_ref: 0.97, n_fenetres_rho: 4 }))
    if (dispo) l.push({ mesure: 'dispo', serie: 'P2', epreuve: 'seuil', reglage: 'journées minimum', n0: 40, n_bas: 44, n_haut: null })
    return l
  }
  const J = (o) => ({ schema: 'resultats-s4/2', meta: {}, requetes: { P2_AGG: { lignes: base(o) } } })
  const V = (o) => A.verdict(A.analyserMetrique('P2', J(o)))
  const r = V({})
  egal(r.verdict, 'robuste', '/2 : toutes les statistiques bonnes : robuste'); verifier(r.conditions.length === 1 && !r.provisoire, '/2 : robuste, une seule condition', r.conditions)
  egal(V({ ecart: 0.18 }).resume['E-fen'].classe, 'conditionnelle', '/2 E-fen conditionnelle (écart 0,18)'); egal(V({ ecart: 0.40 }).resume['E-fen'].classe, 'instable', '/2 E-fen instable (écart 0,40)')
  egal(V({ rho: 0.70 }).resume['E-ordre'].classe, 'conditionnelle', '/2 E-ordre conditionnelle (ρ 0,70)'); egal(V({ rho: 0.40 }).resume['E-ordre'].classe, 'instable', '/2 E-ordre instable (ρ 0,40)')
  egal(V({ rho: 0.85, top: 0.45 }).resume['E-ordre'].classe, 'conditionnelle', '/2 E-ordre : le top 10 à 0,45 décide')
  egal(V({ rho: 0.85, top: 0.30 }).resume['E-ordre'].classe, 'instable', '/2 E-ordre : le top 10 à 0,30 décide')
  proche(V({ rho: 0.95 }).resume['E-ordre'].parSerie[0].prim.rhoMin, 0.9, '/2 : ρ minimal repris des lignes')
  egal(V({ seuilEcart: 0.20 }).resume['E-seuil'].classe, 'conditionnelle', '/2 E-seuil conditionnelle'); egal(V({ seuilEcart: 0.60 }).verdict, 'instable', '/2 E-seuil instable : le verdict suit la pire épreuve')
  egal(V({ seuilRho: 0.85 }).resume['E-seuil'].classe, 'conditionnelle', '/2 E-seuil : Spearman référence-variante 0,85 (S-5)'); egal(V({ seuilRho: 0.70 }).resume['E-seuil'].classe, 'instable', '/2 E-seuil : Spearman 0,70 instable')
  egal(V({ joursEcart: 0.9 }).resume['E-jours'].classe, 'conditionnelle', '/2 E-jours : plafonné à conditionnelle'); egal(V({ joursEcart: 0.9 }).verdict, 'conditionnelle', '/2 : verdict plafonné par E-jours')
  egal(V({ strates: [0.02, 0.02, 0.9] }).resume['E-taille'].classe, 'conditionnelle', '/2 E-taille : une strate instable'); egal(V({ strates: [0.9, 0.9, 0.02] }).resume['E-taille'].classe, 'instable', '/2 E-taille : deux strates instables')
  egal(V({ strates: [0.02, 0.02, 0.9] }).resume['E-taille'].res[0].terciles[2].bornes, [30, 39], '/2 E-taille : bornes de la strate lues dans les lignes « strate »')
  // effectifs minimum : 6 unités seulement (E-fen exige 10), jamais « robuste » par défaut
  const p = V({ nUnites: 6 }); egal(p.resume['E-fen'].classe, null, '/2 E-fen : 6 unités, non évaluable'); verifier(p.verdict !== 'robuste', '/2 : effectif trop petit : jamais robuste', p.verdict)
  // E-dispo : 40 → 44 sur la borne basse (+ 10 %), haut absent ; plafond conditionnelle si le changement dépasse 25 %
  egal(V({}).resume['E-dispo'].classe, 'robuste', '/2 E-dispo robuste (+ 10 %)')
  const j = J({}); j.requetes.P2_AGG.lignes.find((x) => x.mesure === 'dispo').n_bas = 70; egal(A.verdict(A.analyserMetrique('P2', j)).resume['E-dispo'].classe, 'conditionnelle', '/2 E-dispo : + 75 % plafonné à conditionnelle')
  // épreuve obligatoire sans ligne : non évaluable, plafond conditionnelle ; bloc absent : non jugeable ; division par zéro (aucune cellule de référence)
  const k = J({}); k.requetes.P2_AGG.lignes = k.requetes.P2_AGG.lignes.filter((x) => x.mesure !== 'seuil'); const vk = A.verdict(A.analyserMetrique('P2', k))
  egal(vk.verdict, 'conditionnelle', '/2 E-seuil sans ligne : plafond conditionnelle'); egal(vk.limitantes, ['E-seuil'], '/2 : la limitante est l\'épreuve manquante')
  egal(A.verdict(A.analyserMetrique('P2', { schema: 'resultats-s4/2', requetes: {} })).verdict, 'non_jugeable', '/2 bloc absent : non jugeable')
  const z = J({}); z.requetes.P2_AGG.lignes.filter((x) => x.mesure === 'seuil').forEach((x) => { x.cellules = 0; x.ref_taille = 0; x.ecart = null; x.perdu = 0; x.rho_ref = null; x.n_fenetres_rho = 0 })
  egal(A.verdict(A.analyserMetrique('P2', z)).resume['E-seuil'].classe, null, '/2 E-seuil : aucune cellule (ref_taille 0, pas de division par zéro)')
  // nombres en texte (numeric de PostgreSQL), valeurs nulles
  const t = J({}); t.requetes.P2_AGG.lignes.forEach((x) => { for (const c of ['ecart', 'rho', 'top', 'n_unites']) if (typeof x[c] === 'number') x[c] = String(x[c]) }); egal(A.verdict(A.analyserMetrique('P2', t)).verdict, 'robuste', '/2 nombres en texte : même verdict')
  // plafond des fenêtres voisines (C2) et provisoire
  const c2 = { schema: 'resultats-s4/2', requetes: { C2_AGG: { lignes: base().map((x) => ({ ...x, serie: 'C2' })) } } }
  egal(A.verdict(A.analyserMetrique('C2', c2)).resume['E-fen'].classe, 'conditionnelle', '/2 C2 : E-fen plafonné à conditionnelle (fenêtres voisines)')
  const pv = J({ ecart: 0.5, rho: 0.2 }); pv.requetes.P2_AGG.lignes.forEach((x) => { if (x.mesure === 'fen' || x.mesure === 'ordre') { x.n_paires_conf = 0; x.n_conf = 0 } })
  const vpv = A.verdict(A.analyserMetrique('P2', pv)); egal(vpv.verdict, 'instable', '/2 instable'); egal(vpv.provisoire, true, '/2 instable provisoire (aucune paire de fenêtres conforme au §11)')
  // relecture du 12/12 : « provisoire » se juge sur les épreuves LIMITANTES (§12.3, règle 4), pas sur une épreuve robuste qui aurait des fenêtres conformes
  const pf = J({ ecart: 0.5 }); pf.requetes.P2_AGG.lignes.forEach((x) => { if (x.mesure === 'fen') x.n_paires_conf = 0 })
  const vpf = A.verdict(A.analyserMetrique('P2', pf)); egal(vpf.limitantes, ['E-fen'], '/2 : E-fen seule limitante (E-ordre robuste, sur fenêtres conformes)')
  egal(vpf.provisoire, true, '/2 : E-fen instable sur fenêtres non conformes : provisoire, même si E-ordre (robuste) a des fenêtres conformes')
  const pt = J({ strates: [0.9, 0.9, 0.02] }); pt.requetes.P2_AGG.lignes.forEach((x) => { if (x.mesure === 'fen' && x.strate > 0) x.n_paires_conf = 0 })
  const vpt = A.verdict(A.analyserMetrique('P2', pt)); egal(vpt.limitantes, ['E-taille'], '/2 : E-taille seule limitante')
  egal(vpt.provisoire, true, '/2 : strates instables sur fenêtres non conformes : provisoire, même si E-fen (toutes chaînes) a des fenêtres conformes')
  egal(A.verdict(A.analyserMetrique('P2', J({ strates: [0.9, 0.9, 0.02] }))).provisoire, false, '/2 : strates instables sur fenêtres conformes : non provisoire')
  egal(A.verdict(A.analyserMetrique('P2', J({ seuilEcart: 0.6, ecart: 0.5 }))).provisoire, false, '/2 : une limitante hors fenêtres (E-seuil) : non provisoire')
  // relecture du 12/12 : seule une strate INSTABLE est « non affichée » ; une strate conditionnelle reste affichable sous les conditions de la métrique
  const ct = V({ strates: [0.02, 0.18, 0.9] }); egal(ct.resume['E-taille'].classe, 'conditionnelle', '/2 E-taille : strate 2 conditionnelle, strate 3 instable')
  const txt = ct.conditions.find((t) => t.includes('E-taille')) || ''
  verifier(txt.includes('tercile 3') && !txt.includes('tercile 2') && !txt.includes('tercile 1'), '/2 E-taille : seule la strate instable est « non affichée »', ct.conditions)
  verifier(!V({ strates: [0.02, 0.18, 0.18] }).conditions.some((t) => t.includes('non affiché')), '/2 E-taille : aucune strate instable : aucune strate « non affichée »')
  // analyser() et rendu sur un fichier /2 ; fichier invalide ; CLI
  const res = A.analyser(J({})); egal(res.verdicts.length, 13, '/2 : 13 métriques'); verifier(A.rendreMarkdown(res).includes('| P2 · Messages par viewer actif et par jour | CN | **robuste**'), '/2 : rendu de P2')
  verifier(A.valider({ schema: 'resultats-s4/3', requetes: {} }).length === 1, 'schéma /3 refusé'); verifier(A.valider({ schema: 'resultats-s4/1', requetes: {} }).length === 0, 'schéma /1 toujours lu')
  const dossier = mkdtempSync(join(tmpdir(), 'essai-s4-')), entree = join(dossier, 'resultats-s4.json'), sortie = join(dossier, 'v.md')
  writeFileSync(entree, JSON.stringify(J({})))
  const r2 = spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), 'analyse-robustesse.mjs'), entree, sortie], { encoding: 'utf8' })
  egal(r2.status, 0, '/2 CLI : code 0'); verifier(readFileSync(sortie, 'utf8').includes('**robuste**'), '/2 CLI : verdict écrit')
}

console.log(`${total} vérifications, ${echecs} échec(s)`)
process.exit(echecs ? 1 : 0)
