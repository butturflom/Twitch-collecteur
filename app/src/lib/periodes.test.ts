// Calculs des périodes (lib/periodes.ts) : étiquettes du détail, activité selon l'heure, chiffres des résumés quotidiens, tic de nuit.
import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { horizonLabel, hourlyAverage, moyennesParJour, nightTick, parTranche, PAS_DE, quatreSemaines, rangDe, rollChannel, sourceLabel, tranches, tranchesHeures, type DetailPart, type RollRow } from "./periodes.ts"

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

describe("découpage des courbes", () => {
  it("chaque période a son pas", () => {
    assert.deepEqual(PAS_DE, { today: "heure", "7d": "jour", "30d": "semaine", "90d": "mois", all: "mois" })
  })
  it("jour par jour : sept tranches d'une journée", () => {
    const T = tranches("jour", "2026-12-20", "2026-12-26")
    assert.equal(T.length, 7)
    assert.deepEqual(T[6], { k: "2026-12-26", de: "2026-12-26", a: "2026-12-26", court: "sam. 26", long: "samedi 26 décembre" })
  })
  it("semaines du lundi au dimanche, coupées aux bornes de la période", () => {
    const T = tranches("semaine", "2026-11-27", "2026-12-26")
    assert.deepEqual(T.map((t) => [t.de, t.a]), [["2026-11-27", "2026-11-29"], ["2026-11-30", "2026-12-06"], ["2026-12-07", "2026-12-13"], ["2026-12-14", "2026-12-20"], ["2026-12-21", "2026-12-26"]])
    assert.deepEqual(T.map((t) => t.court), ["27–29 nov.", "30 nov.–6 déc.", "7–13 déc.", "14–20 déc.", "21–26 déc."])
    assert.equal(T[1].long, "semaine du 30 novembre au 6 décembre")
    assert.equal(tranches("semaine", "2026-12-28", "2026-12-28")[0].court, "28 déc.")
  })
  it("carte des migrations : 30 jours en quatre semaines qui se suivent, la dernière finit aujourd'hui", () => {
    const T = quatreSemaines("2026-12-26")
    assert.deepEqual(T.map((t) => [t.de, t.a]), [["2026-11-27", "2026-12-04"], ["2026-12-05", "2026-12-12"], ["2026-12-13", "2026-12-19"], ["2026-12-20", "2026-12-26"]])
    assert.deepEqual([T[0].court, T[0].long, T[3].long], ["27 nov.–4 déc.", "semaine 1 sur 4, du 27 novembre au 4 décembre", "semaine 4 sur 4, du 20 au 26 décembre"])
  })
  it("mois du calendrier, le premier et le dernier disent ce qu'ils couvrent", () => {
    const T = tranches("mois", "2026-10-15", "2026-12-26")
    assert.deepEqual(T.map((t) => [t.k, t.de, t.a]), [["2026-10", "2026-10-15", "2026-10-31"], ["2026-11", "2026-11-01", "2026-11-30"], ["2026-12", "2026-12-01", "2026-12-26"]])
    assert.deepEqual(T.map((t) => t.long), ["octobre 2026, du 15 au 31 octobre", "novembre 2026", "décembre 2026, du 1er au 26 décembre"])
    // d'une année à l'autre, février bissextile
    assert.deepEqual(tranches("mois", "2027-12-31", "2028-02-29").map((t) => t.a), ["2027-12-31", "2028-01-31", "2028-02-29"])
  })
  it("chaque journée tombe dans une tranche et une seule", () => {
    for (const pas of ["jour", "semaine", "mois"] as const) {
      const T = tranches(pas, "2026-03-20", "2026-11-05")
      for (let t = Date.parse("2026-03-20T12:00:00Z"); t <= Date.parse("2026-11-05T12:00:00Z"); t += 24 * H) {
        const d = new Date(t).toISOString().slice(0, 10)
        assert.equal(T.filter((x) => x.de <= d && d <= x.a).length, 1, `${pas} ${d}`)
      }
      assert.equal(rangDe(T, "2026-03-19"), -1)
      assert.equal(rangDe(T, "2026-11-06"), -1)
    }
  })
  it("les heures suivent le cadran de Paris, même un jour de 25 heures", () => {
    const T = tranchesHeures(5, (i) => [0, 1, 2, 2, 3][i])
    assert.deepEqual(T.map((t) => t.court), ["0h", "1h", "2h", "2h", "3h"])
    assert.equal(new Set(T.map((t) => t.k)).size, 5)
    assert.equal(tranchesHeures(1, () => 23)[0].long, "de 23h à 0h")
  })
  it("moyenne par journée terminée : aujourd'hui n'entre que dans le cumul", () => {
    const T = tranches("semaine", "2026-12-14", "2026-12-26"), jours = ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-21", "2026-12-22"]
    const v = new Map([["2026-12-14", 100], ["2026-12-15", 200], ["2026-12-21", 90], ["2026-12-26", 10]])
    // le 16 est résumé sans message : il compte pour zéro ; du 17 au 20, aucun résumé : ces journées ne comptent pas
    assert.deepEqual(moyennesParJour(T, v, jours, "2026-12-26"), [{ v: 100, total: 300, n: 3, enCours: false }, { v: 45, total: 100, n: 2, enCours: false }])
  })
  it("une tranche qui n'a qu'aujourd'hui montre la journée en cours, une tranche vide reste vide", () => {
    const T = tranches("mois", "2026-11-20", "2026-12-01")
    assert.deepEqual(moyennesParJour(T, new Map([["2026-12-01", 7]]), [], "2026-12-01"), [{ v: null, total: 0, n: 0, enCours: false }, { v: 7, total: 7, n: 0, enCours: true }])
  })
  it("une part se calcule sur le cumul de la tranche, pas en moyenne de parts", () => {
    const T = tranches("mois", "2026-12-01", "2026-12-02")
    assert.deepEqual(parTranche(T, [{ d: "2026-12-01", a: 1, n: 2 }, { d: "2026-12-02", a: 0, n: 98 }, { d: "2026-11-30", a: 9, n: 9 }], (l) => l.reduce((s, r) => s + r.a, 0) / l.reduce((s, r) => s + r.n, 0)), [0.01])
    assert.deepEqual(parTranche(T, [], () => 1), [null])
  })
})
