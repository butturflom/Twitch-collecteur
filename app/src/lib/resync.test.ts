// « Resync depuis le début » (forceFullResync, legacy.js) : relire toute la base ne doit rien compter deux fois ni rien perdre.
// legacy.js ne s'importe pas hors du navigateur : seul le morceau de la synchro est chargé, avec une base simulée.
import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import vm from "node:vm"

const lignes = readFileSync(new URL("../legacy/legacy.js", import.meta.url), "utf8").split("\n")
const entre = (debut: RegExp, fin: RegExp) => {
  const a = lignes.findIndex((l) => debut.test(l)), b = lignes.findIndex((l, i) => i > a && fin.test(l))
  assert.ok(a >= 0 && b > a, `morceau introuvable dans legacy.js : ${debut}`)
  return lignes.slice(a, b).join("\n")
}
const code = entre(/^const CLOUD_TABLES/, /^const collectorOnline/) + "\n" + entre(/^async function forceFullResync/, /^const hasApi/)
const T = Date.now(), J = 86400000

type Ligne = Record<string, unknown> & { rev: number }
function page() {
  const base: Record<string, Ligne[]> = {
    events: [{ rev: 1, t: T - 1000, c: "x", type: "sub", frm: null, n: 1 }, { rev: 2, t: T - 900, c: "x", type: "bits", frm: null, n: 100 }],
    snaps: [{ rev: 3, c: "x", t: T - 1000, live: 1, v: 5, g: "g" }],
  }
  const raids = [{ id: 7, ts: T - 5000, from_channel: "y", to_channel: "x", viewers: 40 }]
  const etat = { panne: "" }
  const ctx = vm.createContext({
    Date, Map, JSON, Math, console, DAY: J, MIN: 60000, OFFLINE: "", dirty: false, cfg: {}, info: {}, curGame: {}, cloud: { gen: 0, syncing: false, status: {} },
    DB: { presence: {}, minutes: {}, snaps: [], events: [], words: {}, vods: {}, revs: {} },
    setAvatar() {}, saveCfg() {}, buildChanSel() {}, pushStatus() {}, persist: async () => {}, boardOk: async () => true, isCloud: () => true,
    sbReq: async (p: string) => {
      const t = p.split("?")[0]
      if (t === etat.panne) throw new Error("coupure")
      if (t === "raid_events") return raids.filter((r) => r.id > Number(/id=gt\.(\d+)/.exec(p)![1]))
      if (t === "collector_status") return [{ info: {}, last_seen: 0 }]
      return (base[t] ?? []).filter((r) => r.rev > Number(/rev=gt\.(\d+)/.exec(p)?.[1] ?? 0))
    },
  }) as vm.Context & { DB: { events: { t: number; type: string }[]; snaps: unknown[]; revs: Record<string, number> }; cloud: { err: string } }
  vm.runInContext(code, ctx)
  return { base, etat, ctx, sync: () => vm.runInContext("cloudSync()", ctx) as Promise<void>, resync: () => vm.runInContext("forceFullResync()", ctx) as Promise<boolean>, compte: () => [ctx.DB.events.length, ctx.DB.snaps.length] }
}

describe("Resync depuis le début", () => {
  it("ne compte rien deux fois, même deux resync de suite, raids compris", async () => {
    const p = page()
    await p.sync()
    assert.deepEqual(p.compte(), [3, 1])
    await p.resync(); await p.resync()
    assert.deepEqual(p.compte(), [3, 1])
  })
  it("la synchro suivante n'ajoute que les nouvelles lignes, même arrivées juste avant le resync", async () => {
    const p = page()
    await p.sync()
    p.base.events.push({ rev: 4, t: T, c: "x", type: "sub", frm: null, n: 1 })
    await p.resync(); await p.sync()
    assert.deepEqual(p.compte(), [4, 1])
  })
  it("garde les journées que la base a déjà purgées, et répare une copie déjà doublée", async () => {
    const p = page()
    await p.sync()
    p.ctx.DB.events.push({ t: T - 10 * J, type: "sub" }, { ...p.ctx.DB.events[0] })
    await p.resync()
    assert.equal(p.ctx.DB.events.filter((e) => e.t < T - J).length, 1)
    assert.deepEqual(p.compte(), [4, 1])
  })
  it("échec en cours de route : la copie et ses repères ne changent pas", async () => {
    const p = page()
    await p.sync()
    const revs = { ...p.ctx.DB.revs }
    for (const table of ["snaps", "words", "raid_events"]) {
      p.etat.panne = table
      await assert.rejects(p.resync(), /coupure/)
      assert.deepEqual({ ...p.ctx.DB.revs }, revs)
      assert.deepEqual(p.compte(), [3, 1])
    }
    p.etat.panne = ""
    await p.sync()
    assert.deepEqual(p.compte(), [3, 1])
  })
})
