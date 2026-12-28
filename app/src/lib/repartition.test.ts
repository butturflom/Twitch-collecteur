// Exécute la fonction du tableau sans charger le navigateur.
import { readFileSync } from "node:fs"
import vm from "node:vm"
import { it } from "node:test"
import assert from "node:assert/strict"

const source = readFileSync(new URL("../legacy/legacy.js", import.meta.url), "utf8")
const calcul = source.slice(source.indexOf("function overlapSpread()"), source.indexOf("function renderOverlap("))
const today = "2026-12-27", yesterday = "2026-12-26"
const a = { d: "2026-12-25", actives: 70427, one: 68248, movers: null }
const b = { d: yesterday, actives: 34739, one: 32412, movers: 500, often: 20 }

for (const retard of [false, true]) {
  it("Audiences : mêmes journées pour les parts et les moyennes, veille " + (retard ? "à reconstituer" : "résumée"), () => {
    const result = vm.runInNewContext(calcul + "\noverlapSpread()", {
      SPREAD_COLS: "", dayKey: () => today, shown: () => [],
      sumRows: () => retard ? { rows: [a], days: [yesterday, today] } : { rows: [a, b], days: [today] },
      dayCrowd: (d: string) => {
        assert.equal(d, yesterday)
        return { spread: b }
      },
    })
    assert.equal(result.spreadJours.total, 52583)
    assert.equal(result.spreadJours.one, 50330)
    assert.equal(result.spread.one / result.spread.total, 50330 / 52583)
    assert.equal(result.counts.move, 500)
    assert.equal(result.share.move, 500 / 34739)
  })
}

const preparation = source.slice(source.indexOf("const SPREAD_COLS="), source.indexOf("function renderAudiences("))
const contexte = () => ({
  period: "7d", cfg: { chans: ["a"] }, isCloud: () => true,
  dayKey: () => today, rollHead: { busy: false }, rollEntry: () => ({ data: {} }),
  rowsEntry: () => ({ rows: [a, b] }), firstEntry: () => ({ rows: [{ d: yesterday }] }),
  rpcEntry: () => ({}), reachEntry: () => ({}), reachDays: () => 1,
  weeksEntry: () => ({}), raidsEntry: () => ({}),
})
function etat(changements: Record<string, unknown> = {}) {
  return vm.runInNewContext(preparation + "\naudienceState()", { ...contexte(), ...changements })
}

it("Audiences : ne publie pas le détail pendant la lecture des résumés", () => {
  assert.equal(etat(), "ready")
  for (const nom of ["rowsEntry", "rpcEntry", "firstEntry", "reachEntry", "rollEntry"]) {
    assert.equal(etat({ [nom]: () => ({ busy: true }) }), "loading", nom)
  }
  assert.equal(etat({ rollHead: { busy: true } }), "loading")
})

it("Audiences : l’attente correspond seulement à la période active", () => {
  const attente = () => ({ busy: true })
  assert.equal(etat({ weeksEntry: attente, raidsEntry: attente }), "ready")
  assert.equal(etat({ period: "30d", weeksEntry: attente }), "loading")
  for (const period of ["90d", "all"]) assert.equal(etat({ period, raidsEntry: attente }), "loading")
  const interdit = () => assert.fail("lecture inutile")
  assert.equal(etat({ period: "today", rollEntry: interdit }), "ready")
  assert.equal(etat({ isCloud: () => false, rollEntry: interdit }), "ready")
})

it("Audiences : fin de chargement explicite si les résumés manquent", () => {
  assert.equal(etat({ rowsEntry: () => ({ rows: [] }) }), "empty")
  assert.equal(etat({ rowsEntry: () => ({ failed: true }) }), "error")
  assert.equal(etat({ rollEntry: () => ({ data: null }) }), "error")
})

it("Les lectures rapprochées déclenchent un seul rendu de la période courante", () => {
  const code = source.slice(source.indexOf("let summaryTimer="), source.indexOf("function sumRead("))
  const rappels: Array<() => void> = []
  let rendus = 0
  const lancer = vm.runInNewContext(code + "\nscheduleSummaryRender", {
    tab: "audiences",
    setTimeout: (f: () => void) => rappels.push(f), autoRender: () => rendus++,
  })
  lancer()
  lancer()
  assert.equal(rappels.length, 1)
  rappels[0]()
  assert.equal(rendus, 1)
  lancer()
  assert.equal(rappels.length, 2)
})
