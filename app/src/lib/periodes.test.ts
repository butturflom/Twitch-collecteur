// Calculs des périodes (lib/periodes.ts) : étiquettes du détail, activité selon l'heure, chiffres des résumés quotidiens, tic de nuit.
import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { horizonLabel, hourlyAverage, nightTick, rollChannel, sourceLabel, type DetailPart, type RollRow } from "./periodes.ts"

const H = 3600000, D = 24 * H, MIN = 60000
const today = Date.UTC(2026, 11, 26), yesterday = today - D
const label = (t: number) => new Date(t).toISOString().slice(5, 10)
const src = (asked: number, firstRoll: number, start: number) => sourceLabel({ asked, firstRoll, start, today, yesterday, label })

describe("sourceLabel", () => {
  const semaine = today - 6 * D
  it("rien quand la période est couverte, à 30 minutes près", () => {
    assert.equal(src(semaine, today - 40 * D, semaine), "")
    assert.equal(src(semaine, today - 40 * D, semaine + 30 * MIN), "")
    assert.notEqual(src(semaine, today - 40 * D, semaine + 31 * MIN), "")
  })
  it("dit ce que le détail couvre", () => {
    assert.equal(src(semaine, today - 40 * D, yesterday), "hier et aujourd’hui")
    assert.equal(src(semaine, today - 40 * D, today + H), "aujourd’hui seulement")
    assert.equal(src(semaine, today - 40 * D, today - 3 * D), "depuis le 12-23")
  })
  it("ne demande pas plus que l'historique résumé", () => {
    assert.equal(src(semaine, yesterday, yesterday), "")
    assert.equal(src(0, 0, yesterday), "") // « Tout » sans résumé
    assert.equal(src(0, today - 34 * D, yesterday), "hier et aujourd’hui")
  })
  it("horizon des mots et des raids", () => {
    assert.equal(horizonLabel(0, today - 34 * D, today - 29 * D, 30), "30 derniers jours")
    assert.equal(horizonLabel(today - 29 * D, today - 34 * D, today - 29 * D, 30), "")
    assert.equal(horizonLabel(0, today - 34 * D, today - 60 * D, 60), "")
  })
})

describe("hourlyAverage", () => {
  const hourOf = (t: number) => new Date(t).getUTCHours()
  const mins = [{ t: today - 2 * D + 10 * H, m: 30 }, { t: today - D + 10 * H, m: 10 }, { t: today + 10 * H + MIN, m: 500 }]
  const base = { mins, from: today - 2 * D, now: today + 10 * H + 5 * MIN, heard: [], knownFrom: 0, hourOf }
  it("moyenne par jour, sans l'heure en cours quand un autre jour la couvre", () => {
    const r = hourlyAverage(base)
    assert.equal(r.n[10], 2)
    assert.equal(r.v[10], 20)
    assert.equal(r.n[9], 3)
    assert.equal(r.days, 3)
  })
  it("garde l'heure en cours quand elle est seule", () => {
    const r = hourlyAverage({ ...base, from: today, mins: [mins[2]] })
    assert.equal(r.v[10], 500)
  })
  it("écarte la première heure si elle n'est pas entière", () => {
    assert.equal(hourlyAverage({ ...base, from: today - 2 * D + 10 * H + MIN }).n[10], 1)
  })
  it("ne compte pas une journée où la chaîne n'était pas écoutée à cette heure", () => {
    const r = hourlyAverage({ ...base, knownFrom: today - 2 * D, heard: [{ s: today - D, e: today + 11 * H }] })
    assert.equal(r.n[10], 1)
    assert.equal(r.v[10], 10)
  })
})

const zero: DetailPart = { present: 0, msgs: 0, peak: null, snaps: 0, vsum: 0, min: 0, writers: 0, liveMsgs: 0, sub: 0, gift: 0, bits: 0, first: 0, byDay: [] }
const row = (d: string, x: Partial<RollRow> = {}): RollRow => ({ d, c: "a", total_messages: 100, peak_viewers: 500, live_snaps: 10, live_vsum: 3000, live_min: 20,
  live_writers: 40, live_msgs: 80, ev_sub: 3, ev_gift: 1, ev_bits: 50, ev_first: 2, ...x })

describe("rollChannel", () => {
  it("additionne les journées terminées et le détail", () => {
    const x = rollChannel([row("2026-12-24"), row("2026-12-25", { peak_viewers: 900 })], "2026-12-26",
      { ...zero, present: 1, msgs: 7, peak: 1200, snaps: 2, vsum: 2000, min: 4, sub: 1, byDay: [["2026-12-26", 7]] })!
    assert.equal(x.msgs, 207)
    assert.equal(x.peak, 1200)
    assert.equal(x.activeDays, 3)
    assert.deepEqual(x.live, { from: "2026-12-24", snaps: 22, vsum: 8000, min: 44, writers: 80, msgs: 160 })
    assert.equal(x.ev!.sub, 7)
    assert.equal(x.from, "2026-12-24")
    assert.deepEqual(x.byDay, [["2026-12-24", 100], ["2026-12-25", 100], ["2026-12-26", 7]])
  })
  it("donne la première journée qui porte les colonnes ajoutées après coup", () => {
    const vide = { live_snaps: null, ev_sub: null }
    const x = rollChannel([row("2026-12-23", vide), row("2026-12-24", { ev_sub: null }), row("2026-12-25")], "2026-12-26", zero)!
    assert.equal(x.from, "2026-12-23")
    assert.equal(x.live!.from, "2026-12-24")
    assert.equal(x.ev!.from, "2026-12-25")
    assert.equal(x.ev!.sub, 3)
  })
  it("veille pas encore résumée : hier et aujourd'hui restent deux journées", () => {
    const x = rollChannel([row("2026-12-24")], "2026-12-25", { ...zero, msgs: 12, byDay: [["2026-12-26", 2], ["2026-12-25", 10]] })!
    assert.deepEqual(x.byDay, [["2026-12-24", 100], ["2026-12-25", 10], ["2026-12-26", 2]])
    assert.equal(x.byDay.reduce((s, d) => s + d[1], 0), x.msgs)
  })
  it("ne compte pas la veille deux fois quand elle vient du détail", () => {
    assert.equal(rollChannel([row("2026-12-24"), row("2026-12-25")], "2026-12-25", zero)!.msgs, 100)
  })
  it("valeur sans aucune journée résumée : null, jamais 0", () => {
    assert.equal(rollChannel([], "2026-12-26", { ...zero, msgs: 5 }), null)
    const vide = { live_snaps: null, live_vsum: null, live_min: null, live_writers: null, live_msgs: null, ev_sub: null, ev_gift: null, ev_bits: null, ev_first: null, peak_viewers: 0 }
    const x = rollChannel([row("2026-12-25", vide)], "2026-12-26", zero)!
    assert.equal(x.live, null)
    assert.equal(x.ev, null)
    assert.equal(x.peak, null)
  })
})

describe("nightTick", () => {
  it("change toutes les 10 min jusqu'à 7 h, puis se fige", () => {
    assert.notEqual(nightTick("2026-12-26", 0, 0), nightTick("2026-12-26", 0, 10))
    assert.equal(nightTick("2026-12-26", 0, 1), nightTick("2026-12-26", 0, 9))
    assert.equal(nightTick("2026-12-26", 7, 0), nightTick("2026-12-26", 23, 59))
    assert.notEqual(nightTick("2026-12-26", 23, 59), nightTick("2026-12-27", 0, 0))
  })
})
