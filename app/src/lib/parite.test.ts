// Parité entre les copies d'un même calcul (lot L11, audit du 08/12, A1-04, A1-10, A1-12).
// Plusieurs calculs existent en plusieurs exemplaires : le code de l'application (src/lib), le code historique (src/legacy/legacy.js,
// script classique injecté tel quel) et le rapport mensuel (scripts/rapport-mensuel.mjs, script en ligne de commande qui se lance dès
// qu'on l'importe). Les deux derniers ne peuvent pas être importés : on en extrait le texte des fonctions, qu'on évalue ici. Si un
// repère de texte disparaît, le test échoue en le disant : il faut alors remettre le repère, pas assouplir le test.
import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { overlapDays, type ActiveRow, type SharedRow } from "./overlap-days.ts"
import { bySize, peersOf, quartiles } from "./universe.ts"
import { estimatedDup, pct } from "./format.ts"

const lire = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8").replace(/\r\n/g, "\n")

/** Le texte entre deux repères (le premier compris, le second exclu). */
function entre(src: string, debut: string, fin: string): string {
  const i = src.indexOf(debut)
  const j = i < 0 ? -1 : src.indexOf(fin, i)
  if (i < 0 || j < 0) throw new Error(`Repère introuvable : « ${i < 0 ? debut : fin} »`)
  return src.slice(i, j)
}
/** La ligne qui commence par ce texte (le code historique garde chaque petite fonction sur une ligne). */
function ligne(src: string, debut: string): string {
  const l = src.split("\n").find((x) => x.startsWith(debut))
  if (!l) throw new Error(`Ligne introuvable : « ${debut} »`)
  return l
}

// ---- copies extraites ----
const legacy = lire("../legacy/legacy.js")
describe("A6 — journées de la Vue d’ensemble", () => {
  it("attend le premier résumé et la portée, puis libère le repli en cas d’échec", () => {
    const pending = new Function("roll", "days", "reach", `
      const period="7d", rollEntry=()=>roll, twoChatDays=()=>days,
            reachEntry=()=>reach, reachDays=()=>6
      ${entre(legacy, "function overviewPending(", "function renderOverview(")}
      return overviewPending()
    `)
    const busy = { busy: true }, failed = { busy: false, failed: true }
    const done = { rows: [{ d: "2026-12-25" }] }
    assert.equal(pending(null), false)
    assert.equal(pending(busy, done, done), true)
    assert.equal(pending(failed, busy), true)
    assert.equal(pending(failed, done, busy), true)
    assert.equal(pending(failed, failed), false)
    assert.equal(pending(failed, done, failed), false)
    assert.equal(pending({ busy: true, data: {} }, done, done), false)
  })
  for (const [iso, hours] of [["2026-03-28T23:00Z", 23], ["2026-10-24T22:00Z", 25]] as const) {
    it(`conserve le détail par chaîne sur une journée de ${hours} h et à minuit`, () => {
      const start = Date.parse(iso), next = start + hours * 3600000
      const compare = new Function("from", "next", "assert", `
        const MIN=60000,HOUR=60*MIN,pad=n=>String(n).padStart(2,'0')
        ${entre(legacy, "const TZ=", "const dur=")}
        ${entre(legacy, "function detailParts(", "const shortDay=")}
        ${entre(legacy, "function dailyBuckets(", "function detailRows(").replace("Date.now()", "next+MIN")}
        const times=[from-1,from,next-1,next,next+MIN]
        const DB={
          minutes:times.map(t=>({t,c:'a',m:2,u:1})),
          snaps:times.map(t=>({t,c:'a',live:true,v:100})),
          presence:times.map(t=>({d:dayKey(t),c:'a',u:t})),
          events:times.map(t=>({t,c:'b',type:'gift',n:1}))
        }
        const curMin={b:{t:next,c:'b',m:3,u:2}},minuteRec=(_,x)=>x,liveSlots=l=>new Set(l)
        const days=dailyBuckets(from)
        assert.equal(days.length,2)
        assert.equal(days[0].to,next)
        for(const b of days)assert.deepEqual(detailParts(b.from,b.to,b),detailParts(b.from,b.to))
      `)
      compare(start, next, assert)
    })
  }
})
type Legacy = { median: (a: number[]) => number; pct: (x: number) => string }
const L = new Function(`${ligne(legacy, "const median=")}\n${ligne(legacy, "const pct=")}\nreturn { median, pct }`)() as Legacy

const script = lire("../../../scripts/rapport-mensuel.mjs")
type Script = {
  overlapDays: typeof overlapDays
  bySize: typeof bySize
  peersOf: typeof peersOf
  quartiles: typeof quartiles
  pct: (x: number) => string
  estimatedDup: (x: number) => string
}
const S = new Function(
  [
    entre(script, "const pct = x =>", "const evol"),
    entre(script, "const OVERLAP_MIN_ACTIVES", "function barMax"),
    entre(script, "/* DEBUT-FONCTIONS-PURES */", "/* FIN-FONCTIONS-PURES */"),
    "return { overlapDays, bySize, peersOf, quartiles, pct, estimatedDup }",
  ].join("\n")
)() as Script

// ---- hasard à graine fixe (mulberry32) : mêmes jeux à chaque lancement ----
function graine(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
type Rng = () => number
const entier = (r: Rng, min: number, max: number) => min + Math.floor(r() * (max - min + 1))

/** Médiane de référence, écrite à part : moyenne des deux valeurs du milieu quand leur nombre est pair. */
function medianeDeReference(v: number[]): number {
  if (!v.length) return NaN
  const s = [...v].sort((x, y) => x - y)
  const n = s.length
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2
}

describe("médiane du code historique (A1-04)", () => {
  it("est la vraie médiane : impair, pair, doublons, désordre, vide", () => {
    assert.ok(Number.isNaN(L.median([])))
    assert.equal(L.median([7]), 7)
    assert.equal(L.median([3, 1, 2]), 2)
    assert.equal(L.median([1, 2, 3, 10]), 2.5) // l'ancienne médiane haute rendait 3
    assert.equal(L.median([10, 3, 2, 1]), 2.5)
    assert.equal(L.median([5, 5, 5, 5]), 5)
    assert.equal(L.median([1, 1, 3, 3]), 2)
    assert.equal(L.median([1, 2, 2, 3]), 2)
    assert.equal(L.median([0, 0, 0, 4]), 0)
    assert.equal(L.median([-4, -2]), -3)
  })

  it("ne modifie pas la liste reçue", () => {
    const a = [4, 1, 3, 2]
    L.median(a)
    assert.deepEqual(a, [4, 1, 3, 2])
  })

  it("donne le même résultat que la référence et que overlapDays, sur 300 jeux", () => {
    const r = graine(20261209)
    for (let k = 0; k < 300; k++) {
      const n = entier(r, 1, 40)
      const v = Array.from({ length: n }, () => entier(r, 0, 100))
      const m = L.median(v)
      assert.equal(m, medianeDeReference(v))
      // overlapDays calcule la médiane des parts n ÷ 100 : même valeur, à l'arrondi du flottant près
      if (n >= 7) {
        const jours = Array.from({ length: n }, (_, i) => `2026-11-${String(i + 1).padStart(2, "0")}`)
        const actifs: ActiveRow[] = jours.flatMap((d) => [{ d, c: "a", unique_chatters: 100 }, { d, c: "b", unique_chatters: 100 }])
        const communs: SharedRow[] = jours.map((d, i) => ({ d, a: "a", b: "b", shared_viewers: v[i] }))
        const p = overlapDays(["a", "b"], actifs, communs).pairs[0]
        assert.ok(Math.abs(p.median - m / 100) < 1e-12, `jeu ${k} : ${p.median} contre ${m / 100}`)
        assert.equal(p.shared, Math.round(m))
      }
    }
  })
})

describe("formateur de pourcentage unique (A1-10)", () => {
  const cas = [0, 0.0004, 0.0999, 0.995, 0.9996, 1]

  it("style auto : une décimale sous 10 %, aucune au-dessus, jamais 100 % s'il reste quelqu'un", () => {
    assert.deepEqual(cas.map((x) => pct(x)), ["0,0 %", "0,0 %", "10,0 %", "> 99 %", "> 99 %", "100 %"])
    assert.equal(pct(0.042), "4,2 %")
    assert.equal(pct(0.254), "25 %")
    assert.equal(pct(0.994), "99 %")
    assert.equal(pct(null), "—")
    assert.equal(pct(undefined), "—")
    assert.equal(pct(NaN), "—")
    assert.equal(pct(Infinity), "—")
  })

  it("style round0 : sans décimale, « > 99 % » avant 100", () => {
    assert.deepEqual(cas.map((x) => pct(x, "round0")), ["0 %", "0 %", "10 %", "> 99 %", "> 99 %", "100 %"])
    assert.equal(pct(0.994, "round0"), "99 %")
  })

  it("style fixed1 : toujours une décimale, « > 99,9 % » avant 100", () => {
    assert.deepEqual(cas.map((x) => pct(x, "fixed1")), ["0,0 %", "0,0 %", "10,0 %", "99,5 %", "> 99,9 %", "100,0 %"])
    assert.equal(pct(0.25, "fixed1"), "25,0 %")
  })

  it("style max1 : une décimale au plus, sans zéro final, « > 99,9 % » avant 100", () => {
    assert.deepEqual(cas.map((x) => pct(x, "max1")), ["0 %", "0 %", "10 %", "99,5 %", "> 99,9 %", "100 %"])
    assert.equal(pct(0.253, "max1"), "25,3 %")
    assert.equal(pct(0.25, "max1"), "25 %")
  })

  it("n'annonce 100 % que pour une part de 1 ou plus", () => {
    for (const style of ["auto", "round0", "fixed1", "max1"] as const) {
      for (const x of [0.99499, 0.995, 0.9995, 0.99996, 0.999999]) assert.ok(!/^100/.test(pct(x, style)), `${style} ${x} → ${pct(x, style)}`)
      assert.match(pct(1, style), /^100/)
      assert.match(pct(1.5, style), /^150/)
    }
  })

  it("le code historique (pct) et le rapport mensuel (pct, estimatedDup) donnent la même chose", () => {
    const r = graine(77)
    const valeurs = [...cas, 0.1, 0.05, 0.9949, 0.99949, 0.99951, 0.03, 0.0299, 0.5]
    for (let i = 0; i < 400; i++) valeurs.push(r() < 0.3 ? 0.99 + r() * 0.01 : r() < 0.5 ? r() * 0.12 : r())
    for (const x of valeurs) {
      assert.equal(L.pct(x), pct(x), `legacy ${x}`)
      assert.equal(S.pct(x), pct(x, "max1"), `rapport mensuel ${x}`)
      assert.equal(S.estimatedDup(x), estimatedDup(x), `estimatedDup ${x}`)
    }
  })
})

describe("rapport mensuel : parité avec le code de l'application (A1-12)", () => {
  const POOL = ["alice", "bob", "carol", "dave", "eve", "frank"]

  function jeu(r: Rng) {
    const n = entier(r, 1, 5)
    const chans = [...POOL].sort(() => r() - 0.5).slice(0, n)
    if (r() < 0.15) chans.push(chans[0], "inconnue") // doublon et chaîne sans ligne : ignorés de la même façon
    const nbJours = entier(r, 0, 26)
    const jours = Array.from({ length: nbJours }, (_, i) => `2026-11-${String(i + 1).padStart(2, "0")}`)
    const actifs: ActiveRow[] = []
    const nb = new Map<string, number>()
    for (const c of [...POOL, "hors-liste"]) {
      for (const d of jours) {
        if (r() < 0.15) continue // journée sans ligne pour cette chaîne
        const u = r() < 0.2 ? entier(r, 0, 25) : entier(r, 20, 400)
        actifs.push({ d, c, unique_chatters: u })
        nb.set(`${d} ${c}`, u)
      }
    }
    const communs: SharedRow[] = []
    for (const d of jours)
      for (let i = 0; i < POOL.length; i++)
        for (let j = i + 1; j < POOL.length; j++) {
          if (r() < 0.2) continue // la matrice ne garde que les paires avec au moins un commun
          const plafond = Math.min(nb.get(`${d} ${POOL[i]}`) ?? 0, nb.get(`${d} ${POOL[j]}`) ?? 0)
          const s = entier(r, 0, plafond)
          // a_only, b_only (2.5.1, chat partagé probable) : ce qui reste à chaque chaîne, sans tirage de plus (mêmes jeux qu'avant)
          const oi = (nb.get(`${d} ${POOL[i]}`) ?? 0) - s, oj = (nb.get(`${d} ${POOL[j]}`) ?? 0) - s
          communs.push(r() < 0.5 ? { d, a: POOL[i], b: POOL[j], shared_viewers: s, a_only: oi, b_only: oj } : { d, a: POOL[j], b: POOL[i], shared_viewers: s, a_only: oj, b_only: oi })
        }
    return { chans, actifs, communs, minDays: r() < 0.2 ? entier(r, 1, 5) : undefined }
  }

  it("overlapDays du script donne le même résultat que celui de l'application, sur 300 jeux", () => {
    const r = graine(20261208)
    let avecPaires = 0, ecartees = 0, partage = 0
    for (let k = 0; k < 300; k++) {
      const { chans, actifs, communs, minDays } = jeu(r)
      const app = overlapDays(chans, actifs, communs, minDays)
      const rap = S.overlapDays(chans, actifs, communs, minDays)
      assert.deepEqual(rap, app, `jeu ${k}`)
      if (app.pairs.length) avecPaires++
      if (app.excluded) ecartees++
      if (app.pairs.some((p) => p.sharedChat > 0)) partage++
    }
    assert.ok(partage > 20, `trop peu de jeux avec une journée en chat partagé probable (${partage})`)
    // le test doit exercer les vraies branches : des paires retenues, des paires écartées
    assert.ok(avecPaires > 60, `trop peu de jeux avec des paires (${avecPaires})`)
    assert.ok(ecartees > 20, `trop peu de jeux avec des paires écartées (${ecartees})`)
  })

  it("quartiles, peersOf et bySize du script donnent les mêmes résultats que ceux de l'application, sur 500 tirages", () => {
    const r = graine(500)
    let avecQuartiles = 0, avecVoisines = 0
    for (let k = 0; k < 500; k++) {
      // quartiles : séries de 0 à 12 valeurs, seuil par défaut ou choisi
      const valeurs = Array.from({ length: entier(r, 0, 12) }, () => (r() < 0.3 ? entier(r, 0, 100) : r() * 100))
      const seuil = r() < 0.5 ? undefined : entier(r, 1, 6)
      const q = quartiles(valeurs, seuil)
      assert.deepEqual(S.quartiles(valeurs, seuil), q, `quartiles ${k}`)
      if (q) avecQuartiles++

      // peersOf : chaînes de taille tirée (égalités possibles), chaîne visée présente ou non, k de 1 à 8
      const nChaines = entier(r, 0, 14)
      const sized = Array.from({ length: nChaines }, (_, i) => ({ c: `c${i}`, n: entier(r, 1, 40) * (r() < 0.5 ? 1 : 100) })).sort((a, b) => b.n - a.n)
      const cible = r() < 0.15 ? "absente" : `c${entier(r, 0, Math.max(0, nChaines - 1))}`
      const kVoisines = entier(r, 1, 8)
      const v = peersOf(sized, cible, kVoisines)
      assert.deepEqual(S.peersOf(sized, cible, kVoisines), v, `peersOf ${k}`)
      if (v.length) avecVoisines++

      // bySize : lecture de period_reach, avec des chaînes à 0, hors liste, ou aucune journée
      const reach = r() < 0.1 ? null : { days: entier(r, 0, 3), chans: [...sized, { c: "x", n: 5 }, { c: "c0", n: 0 }] }
      const voulues = sized.filter(() => r() < 0.8).map((x) => x.c)
      assert.deepEqual(S.bySize(reach as never, voulues), bySize(reach as never, voulues), `bySize ${k}`)
    }
    assert.ok(avecQuartiles > 100, `trop peu de séries assez longues (${avecQuartiles})`)
    assert.ok(avecVoisines > 100, `trop peu de tirages avec des voisines (${avecVoisines})`)
  })
})
