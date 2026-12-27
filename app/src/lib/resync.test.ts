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
  const etat = { panne: "", panneApresRev: 0, restantes: Infinity, status: 500, code: "57014", reset: false }
  const appels: string[] = [], delais: number[] = [], traces: string[] = []
  const ctx = vm.createContext({
    Date, Map, JSON, Math,
    console: { warn() {} },
    sessionStorage: { setItem(_key: string, value: string) { traces.push(value) } },
    setTimeout(fn: () => void, ms: number) {
      delais.push(ms)
      if (etat.reset) ctx.cloud.gen++
      fn()
    },
    DAY: J, MIN: 60000, OFFLINE: "", dirty: false, cfg: {}, info: {}, curGame: {}, cloud: { gen: 0, syncing: false, status: {} },
    DB: { presence: {}, minutes: {}, snaps: [], events: [], words: {}, vods: {}, revs: {} },
    setAvatar() {}, saveCfg() {}, buildChanSel() {}, pushStatus() {}, persist: async () => {}, boardOk: async () => true, isCloud: () => true,
    sbReq: async (p: string) => {
      const t = p.split("?")[0]
      const rev = Number(/rev=gt\.(\d+)/.exec(p)?.[1] ?? 0)
      appels.push(p)
      if (t === etat.panne && rev >= etat.panneApresRev && etat.restantes-- > 0) {
        if (!etat.status) throw new TypeError("coupure réseau")
        throw Object.assign(new Error("coupure confidentielle"), { status: etat.status, code: etat.code })
      }
      if (t === "raid_events") return raids.filter((r) => r.id > Number(/id=gt\.(\d+)/.exec(p)![1]))
      if (t === "collector_status") return [{ info: {}, last_seen: 0 }]
      return (base[t] ?? []).filter((r) => r.rev > rev).slice(0, Number(/limit=(\d+)/.exec(p)?.[1] ?? 1000))
    },
  }) as vm.Context & { DB: { words: Record<string, { n: number }>; events: { t: number; type: string }[]; snaps: unknown[]; revs: Record<string, number> }; cloud: { err: string; gen: number } }
  vm.runInContext(code, ctx)
  return { base, etat, ctx, appels, delais, traces, sync: () => vm.runInContext("cloudSync()", ctx) as Promise<void>, resync: () => vm.runInContext("forceFullResync()", ctx) as Promise<boolean>, compte: () => [ctx.DB.events.length, ctx.DB.snaps.length] }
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
      await assert.rejects(p.resync(), table === "words" ? /words : HTTP 500/ : /coupure/)
      assert.deepEqual({ ...p.ctx.DB.revs }, revs)
      assert.deepEqual(p.compte(), [3, 1])
    }
    p.etat.panne = ""
    await p.sync()
    assert.deepEqual(p.compte(), [3, 1])
  })
})

it("words : une erreur 500 après quatre pages ne saute aucune révision à la reprise", async () => {
  const p = page()
  p.base.words = Array.from({ length: 2354 }, (_, i) => ({ rev: i + 1, c: "c" + i, d: "2026-12-26", n: 1 }))
  p.etat.panne = "words"
  p.etat.panneApresRev = 1000
  await p.sync()
  assert.match(p.ctx.cloud.err, /HTTP 500 .*57014.*tentative 3/)
  assert.doesNotMatch(p.ctx.cloud.err, /confidentielle/)
  assert.deepEqual(p.delais, [500, 1000])
  assert.equal(p.traces.length, 3)
  assert.equal(p.appels.some(x => x.startsWith("vods?")), false)
  assert.deepEqual(p.appels.slice(-3), Array(3).fill("words?select=*&rev=gt.1000&order=rev.asc&limit=250"))
  const db = p.ctx.DB
  assert.equal(db.revs.words, 1000)
  assert.equal(Object.keys(db.words).length, 1000)
  // Une chaîne déjà lue reçoit de nouveaux messages pendant la coupure.
  p.base.words.push({ rev: 2355, c: "c0", d: "2026-12-26", n: 3 })
  p.etat.panne = ""
  await p.sync()
  assert.equal(p.ctx.cloud.err, "")
  assert.equal(db.revs.words, 2355)
  assert.equal(Object.keys(db.words).length, 2354)
  assert.equal(Object.values(db.words).reduce((sum, w) => sum + w.n, 0), 2356)
})

it("words : deux incidents temporaires puis succès, dernière page pleine et curseur stable", async () => {
  const p = page()
  p.base.words = Array.from({ length: 500 }, (_, i) => ({ rev: i + 1, c: "c" + i, d: "2026-12-26", n: 1 }))
  Object.assign(p.etat, { panne: "words", panneApresRev: 250, restantes: 2 })
  await p.sync()
  assert.equal(p.ctx.cloud.err, "")
  assert.deepEqual(p.delais, [500, 1000])
  assert.deepEqual(p.appels.filter(x => x.startsWith("words?")), [
    "words?select=*&order=rev.asc&limit=250",
    ...Array(3).fill("words?select=*&rev=gt.250&order=rev.asc&limit=250"),
    "words?select=*&rev=gt.500&order=rev.asc&limit=250",
  ])
  assert.ok(p.appels.some(x => x.startsWith("vods?") && x.endsWith("limit=1000")))
  assert.equal(Object.keys(p.ctx.DB.words).length, 500)
  const trace = JSON.parse(p.traces[1])
  assert.equal(trace.rev, 250)
  assert.equal(trace.code, "57014")
  assert.equal(trace.ms >= 0, true)
  assert.deepEqual(Object.keys(trace).sort(), ["at", "attempt", "code", "http", "limit", "ms", "rev"])
})

it("words : accès refusé sans nouvelle tentative ni corps de réponse dans les traces", async () => {
  const p = page()
  Object.assign(p.etat, { panne: "words", status: 403, code: "texte confidentiel" })
  await p.sync()
  assert.deepEqual(p.delais, [])
  assert.match(p.ctx.cloud.err, /HTTP 403/)
  assert.doesNotMatch(p.traces.join("") + p.ctx.cloud.err, /confidentiel/)
})

it("words : une coupure réseau se réessaie, un changement de connexion arrête la reprise", async () => {
  for (const reset of [false, true]) {
    const p = page()
    Object.assign(p.etat, { panne: "words", status: 0, restantes: 1, reset })
    await p.sync()
    assert.deepEqual(p.delais, [500])
    assert.equal(p.appels.filter(x => x.startsWith("words?")).length, reset ? 1 : 2)
    assert.equal(p.appels.some(x => x.startsWith("vods?")), !reset)
  }
})
