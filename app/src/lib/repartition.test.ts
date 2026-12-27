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
      dayKey: () => today, shown: () => [],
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
