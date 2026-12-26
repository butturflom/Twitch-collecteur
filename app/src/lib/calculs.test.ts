import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { barMax, isSharedChatLikely, overlapDays, personDayPairs, sharedChatPairs, sharedChatRate, SHARED_CHAT_FIXED_FROM, type ActiveRow, type SharedRow } from "./overlap-days.ts"
import { couverture, dureeJour, journeesLacunaires, niveau, phraseCouverture } from "./couverture.ts"
import { rhythmOf } from "./rhythm.ts"
import { chanSizes, readByLots } from "./reach.ts"
import { moderationRange, moderationRows } from "./moderation.ts"
import { estimatedDup, pct, signedPct } from "./format.ts"
import { constellationRecs, RECO_MAX, RECO_MIN_DAY, raidFactPhrase, raidFacts, raidFactWhen, RAID_FACT_GARDE, type RaidBilanLine } from "./calculs.ts"

describe("overlapDays (chevauchement sur la durée)", () => {
  const days7 = ["2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30"]

  it("renvoie une liste vide sous le seuil de journées", () => {
    const actives: ActiveRow[] = days7.slice(0, 6).flatMap((d) => [
      { d, c: "alice", unique_chatters: 100 },
      { d, c: "bob", unique_chatters: 100 },
    ])
    const res = overlapDays(["alice", "bob"], actives, [])
    assert.equal(res.days, 6)
    assert.deepEqual(res.pairs, [])
    assert.equal(res.excluded, 0)
  })

  it("calcule la médiane (impaire) et classe les paires fragiles après les non fragiles", () => {
    const actives: ActiveRow[] = [
      ...days7.flatMap((d) => [
        { d, c: "alice", unique_chatters: 100 },
        { d, c: "bob", unique_chatters: 200 },
        { d, c: "carol", unique_chatters: 30 },
      ]),
    ]
    // alice+bob : 30 communs sur 100 => 0.30, non fragile (>= 20)
    // alice+carol : 15 communs sur 30 => 0.50, mais fragile (< 20 communs)
    const shared: SharedRow[] = days7.flatMap((d) => [
      { d, a: "alice", b: "bob", shared_viewers: 30 },
      { d, a: "carol", b: "alice", shared_viewers: 15 },
    ])
    const res = overlapDays(["alice", "bob", "carol"], actives, shared)
    assert.equal(res.days, 7)
    assert.equal(res.excluded, 0)
    assert.equal(res.pairs[0].a, "alice")
    assert.equal(res.pairs[0].b, "bob")
    assert.equal(res.pairs[0].fragile, false)
    assert.equal(res.pairs[1].a, "alice")
    assert.equal(res.pairs[1].b, "carol")
    assert.equal(res.pairs[1].fragile, true)
    assert.ok(Math.abs(res.pairs[1].median - 0.5) < 1e-9)
  })

  it("exclut les paires avec moins de 7 jours >= 20 actifs", () => {
    const actives: ActiveRow[] = days7.flatMap((d, i) => [
      { d, c: "alice", unique_chatters: 100 },
      { d, c: "bob", unique_chatters: 200 },
      { d, c: "carol", unique_chatters: i === 0 ? 10 : 25 },
    ])
    // carol n'a que 6 jours >= 20 -> alice+carol et bob+carol sont exclues (2 paires exclues)
    const shared: SharedRow[] = days7.flatMap((d) => [
      { d, a: "alice", b: "bob", shared_viewers: 25 },
    ])
    const res = overlapDays(["alice", "bob", "carol"], actives, shared)
    assert.equal(res.excluded, 2)
    assert.equal(res.pairs.length, 1)
    assert.equal(res.pairs[0].shared, 25)
    assert.equal(res.pairs[0].fragile, false)
    assert.ok(Math.abs(res.pairs[0].median - 0.25) < 1e-9)
  })

  it("calcule la médiane vraie (nombre pair de jours) et barMax", () => {
    const days8 = [...days7, "2026-12-01"]
    const actives: ActiveRow[] = days8.flatMap((d) => [
      { d, c: "alice", unique_chatters: 100 },
      { d, c: "bob", unique_chatters: 100 },
      { d, c: "carol", unique_chatters: 100 },
    ])
    // alice+bob : 4 jours à 20, 4 jours à 40 -> médiane 30 (0.30)
    // alice+carol : 8 jours à 10 -> médiane 10 (0.10, fragile)
    const shared: SharedRow[] = days8.flatMap((d, i) => [
      { d, a: "alice", b: "bob", shared_viewers: i < 4 ? 20 : 40 },
      { d, a: "alice", b: "carol", shared_viewers: 10 },
    ])
    const res = overlapDays(["alice", "bob", "carol"], actives, shared)
    assert.equal(res.pairs[0].a, "alice")
    assert.equal(res.pairs[0].b, "bob")
    assert.equal(res.pairs[0].shared, 30)
    assert.ok(Math.abs(res.pairs[0].median - 0.3) < 1e-9)
    assert.equal(res.pairs[2].fragile, true)
    assert.equal(barMax(res.pairs), res.pairs[0].median)
    assert.equal(barMax(res.pairs.slice(0, 1)), null)
  })
})

describe("personDayPairs (recoupements en personnes-jours)", () => {
  it("exige au moins un jour à minDay communs et oriente a <= b", () => {
    const actives: ActiveRow[] = [
      { d: "2026-12-01", c: "grande", unique_chatters: 500 },
      { d: "2026-12-01", c: "petite", unique_chatters: 100 },
      { d: "2026-12-02", c: "grande", unique_chatters: 500 },
      { d: "2026-12-02", c: "petite", unique_chatters: 100 },
    ]
    const shared: SharedRow[] = [
      { d: "2026-12-01", a: "grande", b: "petite", shared_viewers: 12 },
      { d: "2026-12-02", a: "grande", b: "petite", shared_viewers: 8 },
    ]
    const res = personDayPairs(["grande", "petite"], actives, shared, 10)
    assert.equal(res.length, 1)
    assert.equal(res[0].a, "petite")
    assert.equal(res[0].b, "grande")
    assert.equal(res[0].n, 20)
    assert.equal(res[0].days, 2)
    assert.ok(Math.abs(res[0].share - 20 / 200) < 1e-9)
    assert.ok(Math.abs(res[0].j - 20 / (200 + 1000 - 20)) < 1e-9)

    // Avec minDay = 15, le pic est 12 -> rien de retenu
    assert.deepEqual(personDayPairs(["grande", "petite"], actives, shared, 15), [])
  })
})

describe("isSharedChatLikely (chat partagé probable, 2.5.1)", () => {
  // part = communs ÷ min(communs + a_only, communs + b_only)
  const row = (shared_viewers: number, a_only: number, b_only: number, d = "2026-12-08"): SharedRow => ({ d, a: "dfg", b: "ultia", shared_viewers, a_only, b_only })

  it("date de bascule : le 12/12/2026, premier jour complet du collecteur 1.6.18", () => {
    assert.equal(SHARED_CHAT_FIXED_FROM, "2026-12-12")
  })

  it("exactement 50 % : non signalée ; 51 % : signalée", () => {
    assert.equal(sharedChatRate(row(50, 50, 400)), 0.5)
    assert.equal(isSharedChatLikely(row(50, 50, 400)), false)
    assert.equal(isSharedChatLikely(row(51, 49, 400)), true)
  })

  it("plus petite chaîne sous 10 viewers actifs : jamais jugée", () => {
    assert.equal(sharedChatRate(row(9, 0, 300)), null) // 9 / 9 = 100 %, mais base 9
    assert.equal(isSharedChatLikely(row(9, 0, 300)), false)
    assert.equal(isSharedChatLikely(row(10, 0, 300)), true) // base 10 : jugée
  })

  it("journée à partir de la date : jamais signalée", () => {
    assert.equal(isSharedChatLikely(row(95, 5, 5, "2026-12-11")), true)
    assert.equal(isSharedChatLikely(row(95, 5, 5, SHARED_CHAT_FIXED_FROM)), false)
    assert.equal(isSharedChatLikely(row(95, 5, 5, "2026-12-20")), false)
  })

  it("a_only et b_only asymétriques : rapporté à la plus petite des deux, dans les deux sens", () => {
    // petite chaîne a : 60 + 40 = 100, grande b : 60 + 2 000 ; 60 % de la petite
    assert.equal(isSharedChatLikely(row(60, 40, 2000)), true)
    assert.equal(isSharedChatLikely(row(60, 2000, 40)), true)
    // 40 % de la petite : non signalée, même si la grande n'en voit presque rien en commun
    assert.equal(isSharedChatLikely(row(40, 60, 2000)), false)
  })

  it("sans a_only ni b_only (ancienne lecture) : jamais signalée", () => {
    assert.equal(isSharedChatLikely({ d: "2026-12-08", a: "x", b: "y", shared_viewers: 500 }), false)
  })

  it("compte les journées signalées par paire, sans ordre a/b", () => {
    const m = sharedChatPairs([row(90, 5, 5, "2026-12-07"), { ...row(90, 5, 5, "2026-12-08"), a: "ultia", b: "dfg" }, row(10, 90, 90, "2026-12-09")])
    assert.deepEqual([...m], [["dfg ultia", 2]])
  })

  it("gardée dans les recoupements, mais comptée comme journée signalée", () => {
    const days = ["2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09"]
    const actives: ActiveRow[] = days.flatMap((d) => [{ d, c: "dfg", unique_chatters: 100 }, { d, c: "ultia", unique_chatters: 200 }])
    const shared: SharedRow[] = days.map((d, i) => (i === 6 ? row(95, 5, 105, d) : row(30, 70, 170, d)))
    const od = overlapDays(["dfg", "ultia"], actives, shared)
    assert.equal(od.pairs[0].days, 7)
    assert.equal(od.pairs[0].sharedChat, 1)
    assert.equal(od.pairs[0].max, 0.95) // la journée reste dans les chiffres
    const pd = personDayPairs(["dfg", "ultia"], actives, shared, 10)
    assert.equal(pd[0].sharedChat, 1)
    assert.equal(pd[0].n, 30 * 6 + 95)
  })
})

describe("rhythmOf (alertes de rythme)", () => {
  it("ignore les petites chaînes (< 30) ou trop peu de jours (< 2)", () => {
    assert.equal(rhythmOf({ nr: 7, recent: 60, base: 29, sd: 5 }), null)
    assert.equal(rhythmOf({ nr: 1, recent: 100, base: 50, sd: 5 }), null)
  })

  it("ignore les écarts < 15 % ou non significatifs (|z| < 2)", () => {
    assert.equal(rhythmOf({ nr: 7, recent: 110, base: 100, sd: 5 }), null) // +10 %
    assert.equal(rhythmOf({ nr: 4, recent: 120, base: 100, sd: 30 }), null) // z = 20 / (30/2) = 1.33 < 2
  })

  it("détecte les hausses et baisses nettes", () => {
    const up = rhythmOf({ nr: 7, recent: 130, base: 100, sd: 10 })
    assert.ok(up)
    assert.equal(up.kind, "up")
    assert.ok(Math.abs(up.rel - 0.3) < 1e-9)

    const down = rhythmOf({ nr: 7, recent: 70, base: 100, sd: 0 })
    assert.ok(down)
    assert.equal(down.kind, "down")
    assert.equal(down.z, -Infinity)
  })
})

describe("reach (lots de 30 chaînes)", () => {
  it("découpe par lots de 30 et fusionne les tailles", async () => {
    const chans = Array.from({ length: 65 }, (_, i) => `c${String(i).padStart(2, "0")}`)
    const calls: number[] = []
    const res = await chanSizes(async (lot) => {
      calls.push(lot.length)
      return { days: 7, from: "2026-11-28", to: "2026-12-04", net: 0, chans: lot.map((c, idx) => ({ c, n: idx + 1 })) }
    }, chans, 7)
    assert.deepEqual(calls, [30, 30, 5])
    assert.ok(res)
    assert.equal(res.chans.length, 65)
    assert.equal(res.chans[0].n, 30)
  })

  it("renvoie null si un lot renvoie null", async () => {
    const chans = Array.from({ length: 40 }, (_, i) => `c${i}`)
    const res = await readByLots(chans, async (lot) => (lot.length < 30 ? null : { days: 7, from: "", to: "", net: 0, chans: [] }))
    assert.equal(res, null)
  })
})

describe("moderation (seuils et plage)", () => {
  it("calcule les taux uniquement à partir de 200 messages et trie par taux décroissant", () => {
    const { rows, noDel } = moderationRows(
      {
        from: "2026-12-01",
        to: "2026-12-04",
        days: 4,
        delFrom: "2026-12-01",
        delTo: "2026-12-04",
        delDays: 4,
        chans: [
          { c: "petite", ban: 2, timeout: 4, clear: 0, del: 1, msgs: 150, delMsgs: 150 },
          { c: "grande", ban: 5, timeout: 15, clear: 1, del: 10, msgs: 1000, delMsgs: 1000 },
          { c: "retiree", ban: 50, timeout: 0, clear: 0, del: 0, msgs: 1000, delMsgs: 1000 },
        ],
      },
      [
        { c: "petite", color: "#fff", img: "" },
        { c: "grande", color: "#000", img: "" },
      ],
    )
    assert.equal(noDel, false)
    assert.equal(rows.length, 2)
    assert.equal(rows[0].c, "grande")
    assert.equal(rows[0].rate, 20)
    assert.equal(rows[1].c, "petite")
    assert.equal(rows[1].rate, null)
  })

  it("formate la plage de modération et signale les jours manquants", () => {
    const text = moderationRange(
      { from: "2026-12-02", to: "2026-12-04", days: 2, delFrom: null, delTo: null, delDays: 0, chans: [] },
      "2026-12-01",
    )
    assert.ok(text)
    assert.match(text, /Du 02\/12 au 04\/12 \(2 journées comptées sur 3\)/)
    assert.match(text, /Rien avant le 02\/12/)
    assert.match(text, /messages supprimés ne sont pas encore résumés/i)
  })
})

describe("format (pourcentages et estimations)", () => {
  it("formate pct, signedPct et estimatedDup", () => {
    assert.equal(pct(null), "—")
    assert.equal(pct(0.042), "4,2 %")
    assert.equal(pct(0.254), "25 %")
    assert.equal(signedPct(0.15), "+15 %")
    assert.equal(signedPct(-0.21), "−21 %")
    assert.equal(signedPct(-0.06), "−6,0 %")
    assert.equal(estimatedDup(0.025), "moins de 3 %")
    assert.match(estimatedDup(0.123), /^≈ 12,3 %$/)
  })
})

describe("constellationRecs (Ma Constellation, recommandations)", () => {
  const r = (d: string, a: string, b: string, shared_viewers: number): SharedRow => ({ d, a, b, shared_viewers })

  it("ne retient une paire que si une de ses journées atteint 10 en commun", () => {
    assert.equal(RECO_MIN_DAY, 10)
    const rows = [
      // etoiles·xari : 9 par jour pendant 5 jours (45 personnes-jours) mais jamais 10 un même jour : écartée
      ...["01", "02", "03", "04", "05"].map((j) => r(`2026-12-${j}`, "etoiles", "xari", 9)),
      // etoiles·gotaga : 10 un jour, 2 l'autre : retenue, 12 personnes-jours
      r("2026-12-01", "etoiles", "gotaga", 10),
      r("2026-12-02", "gotaga", "etoiles", 2), // sens a/b inversé : même paire
    ]
    const res = constellationRecs(["etoiles"], rows)
    assert.deepEqual(res, [{ c: "gotaga", n: 12, with: ["etoiles"], days: 2 }])
  })

  it("exclut les chaînes choisies et additionne les paires de plusieurs chaînes choisies", () => {
    const rows = [
      r("2026-12-01", "etoiles", "xari", 50), // deux chaînes choisies : ignorée
      r("2026-12-01", "etoiles", "gotaga", 20),
      r("2026-12-01", "gotaga", "xari", 15),
      r("2026-12-01", "kamet0", "zerator", 99), // aucune chaîne choisie : ignorée
      r("2026-12-01", "xari", "ponce", 30),
    ]
    const res = constellationRecs(["etoiles", "xari"], rows)
    assert.deepEqual(res.map((x) => x.c), ["gotaga", "ponce"])
    assert.equal(res[0].n, 35)
    assert.deepEqual(res[0].with, ["etoiles", "xari"])
    assert.ok(!res.some((x) => x.c === "etoiles" || x.c === "xari" || x.c === "zerator"))
  })

  it("départage les ex æquo par ordre alphabétique et s'arrête à 5", () => {
    assert.equal(RECO_MAX, 5)
    const rows = ["zz", "bb", "aa", "dd", "cc", "ee", "ff"].map((c) => r("2026-12-01", "etoiles", c, 40))
    const res = constellationRecs(["etoiles"], rows)
    assert.deepEqual(res.map((x) => x.c), ["aa", "bb", "cc", "dd", "ee"])
  })

  it("2.5.1 : les journées « chat partagé probable » ne comptent pas ; une paire sans journée valable n'est pas recommandée", () => {
    const f = (d: string, b: string, n: number, ao: number, bo: number): SharedRow => ({ d, a: "etoiles", b, shared_viewers: n, a_only: ao, b_only: bo })
    const rows = [
      f("2026-12-08", "partage", 300, 20, 30), // 94 % de la plus petite : signalée
      f("2026-12-09", "mixte", 280, 10, 10), // signalée
      f("2026-12-10", "mixte", 15, 300, 200), // 7 % : gardée
      f("2026-12-12", "apres", 300, 20, 30), // après la date : gardée
    ]
    const res = constellationRecs(["etoiles"], rows)
    assert.deepEqual(res, [{ c: "apres", n: 300, with: ["etoiles"], days: 1 }, { c: "mixte", n: 15, with: ["etoiles"], days: 1 }])
  })

  it("ne garde que les chaînes permises (suivies)", () => {
    const rows = [r("2026-12-01", "etoiles", "retiree", 80), r("2026-12-01", "etoiles", "suivie", 12)]
    assert.deepEqual(constellationRecs(["etoiles"], rows, ["etoiles", "suivie"]).map((x) => x.c), ["suivie"])
  })

  it("rend une liste vide sans chaîne choisie, sans ligne ou sous le seuil : rien n'est inventé", () => {
    assert.deepEqual(constellationRecs([], [r("2026-12-01", "etoiles", "xari", 80)]), [])
    assert.deepEqual(constellationRecs(["etoiles"], []), [])
    assert.deepEqual(constellationRecs(["etoiles"], [r("2026-12-01", "etoiles", "xari", 9), r("2026-12-01", "etoiles", "gotaga", 0)]), [])
  })
})

describe("raidFacts (faits marquants « raid », 03-raids-v2.sql)", () => {
  const T = Date.UTC(2026, 11, 8, 22, 10) // mardi 8 décembre 2026, 23 h 10 à Paris
  const l = (o: Partial<RaidBilanLine> = {}): RaidBilanLine => ({ ts: T, from: "hiro_llol", to: "ricadam_lol", viewers: 2688, before: 1648.4, peak: 3002, readable: true, ...o })

  it("garde un raid lisible dont la hausse reste sous 1,5 fois la taille du raid, avant arrondi", () => {
    assert.deepEqual(raidFacts([l()]), [{ ts: T, from: "hiro_llol", to: "ricadam_lol", viewers: 2688, before: 1648, peak: 3002 }])
  })

  it("écarte le raid si pic10 − avant dépasse 1,5 fois la taille du raid (garde)", () => {
    assert.equal(RAID_FACT_GARDE, 1.5)
    // hausse 1 501 pour un raid de 1 000
    assert.deepEqual(raidFacts([l({ viewers: 1000, before: 2000, peak: 3501 })]), [])
  })

  it("garde le cas limite : hausse exactement égale à 1,5 fois la taille du raid", () => {
    const res = raidFacts([l({ viewers: 1000, before: 2000, peak: 3500 })])
    assert.equal(res.length, 1)
    assert.equal(res[0].peak - res[0].before, 1500)
  })

  it("ne compte qu'une fois une même paire à une minute ou moins, mais garde une autre paire au même instant", () => {
    const res = raidFacts([
      l(),
      l({ ts: T + 40_000 }), // doublon à 40 s
      l({ ts: T + 60_000 + 40_000 }), // à 60 s de la ligne précédente de la paire (même écartée) : doublon aussi, comme lag() en SQL
      l({ ts: T + 30_000, from: "autre_chaine" }), // autre paire : gardée
      l({ ts: T + 200_000 }), // à plus d'une minute de la précédente : un nouveau raid
    ])
    assert.deepEqual(res.map((f) => [f.from, f.ts - T]), [["hiro_llol", 200_000], ["autre_chaine", 30_000], ["hiro_llol", 0]])
  })

  it("compte un doublon même quand la première ligne n'est pas lisible", () => {
    assert.deepEqual(raidFacts([l({ readable: false }), l({ ts: T + 20_000 })]), [])
  })

  it("écarte un bilan non lisible, ou sans moyenne avant ni pic", () => {
    assert.deepEqual(raidFacts([l({ readable: false }), l({ ts: T + 3_600_000, before: null }), l({ ts: T + 7_200_000, peak: null })]), [])
  })

  it("rend une liste vide sans ligne, et range le plus récent d'abord", () => {
    assert.deepEqual(raidFacts([]), [])
    const res = raidFacts([l({ ts: T - 86_400_000 }), l({ ts: T, from: "b" }), l({ ts: T, from: "a" })])
    assert.deepEqual(res.map((f) => f.from + "@" + (f.ts - T)), ["a@0", "b@0", "hiro_llol@-86400000"])
  })

  it("dit la journée et l'heure de Paris, et la phrase de l'échantillon", () => {
    assert.equal(raidFactWhen(T, T + 3 * 3_600_000), "hier, 23 h 10") // le 9 à 2 h 10
    assert.equal(raidFactWhen(T, T + 20 * 60_000), "aujourd’hui, 23 h 10")
    assert.equal(raidFactWhen(Date.UTC(2026, 11, 5, 20, 30), T), "samedi 5, 21 h 30")
    assert.equal(raidFactWhen(Date.UTC(2026, 11, 7, 8, 5), T), "hier, 9 h 05")
    const nb = (s: string) => s.replace(/[\u202f\u00a0]/g, " ")
    assert.equal(nb(raidFactPhrase(raidFacts([l()])[0])), "hiro_llol a raidé ricadam_lol avec 2 688 viewers ; ricadam_lol est passé de 1 648 à 3 002 viewers en 10 minutes")
  })
})

describe("couverture d'écoute (étude, §10)", () => {
  const added = Date.parse("2026-11-20T00:00:00Z")
  it("durée du jour de Paris : 24 h, 23 h et 25 h aux changements d'heure, reste du jour pour une chaîne ajoutée", () => {
    assert.equal(dureeJour("2026-12-02"), 86400)
    assert.equal(dureeJour("2026-03-29"), 82800)
    assert.equal(dureeJour("2026-10-25"), 90000)
    assert.equal(dureeJour("2026-12-02", Date.parse("2026-12-02T11:00:00Z")), 43200) // ajoutée à midi, heure de Paris
    assert.equal(dureeJour("2026-12-02", Date.parse("2026-12-03T11:00:00Z")), 0)
  })
  it("niveaux : complète dès 95 %, partielle dès 80 %, lacunaire en dessous", () => {
    assert.deepEqual([1, 0.95, 0.9499, 0.8, 0.7999, 0].map(niveau), ["complete", "complete", "partielle", "partielle", "lacunaire", "lacunaire"])
  })
  it("réseau : une chaîne suivie jamais écoutée ce jour-là compte au dénominateur", () => {
    const r = couverture({ rows: [{ d: "2026-12-02", c: "a", listened_s: 86400 }], chans: [{ c: "a", added }, { c: "b", added }] })
    assert.equal(r.get("2026-12-02"), 0.5)
  })
  it("réseau : une chaîne retirée depuis compte encore les jours où elle a été écoutée", () => {
    const r = couverture({ rows: [{ d: "2026-12-02", c: "a", listened_s: 86400 }, { d: "2026-12-02", c: "partie", listened_s: 43200 }], chans: [{ c: "a", added }] })
    assert.equal(r.get("2026-12-02"), 0.75)
  })
  it("ne dépasse jamais 100 %, et une journée sans aucune ligne reste inconnue", () => {
    const r = couverture({ rows: [{ d: "2026-12-02", c: "a", listened_s: 86400 }], chans: [{ c: "a", added: Date.parse("2026-12-02T11:00:00Z") }] })
    assert.equal(r.get("2026-12-02"), 1)
    assert.equal(r.has("2026-12-03"), false)
    assert.equal(couverture(null).size, 0)
  })
  it("phrase : seulement les journées montrées, lacunaires puis partielles ; vide si tout est complet", () => {
    const c = new Map([["2026-12-01", 0.99], ["2026-12-02", 0.88], ["2026-12-03", 0.44], ["2026-12-04", 0.7996], ["2026-12-05", 0.1]])
    const jours = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]
    assert.deepEqual(journeesLacunaires(c, jours), ["2026-12-03", "2026-12-04"])
    assert.equal(phraseCouverture(c, jours), "2 journées écoutées à moins de 80\u00a0%\u00a0: 03/12 (44\u00a0%), 04/12 (79\u00a0%). 1 autre entre 80 et 95\u00a0%\u00a0: 02/12 (88\u00a0%).")
    assert.equal(phraseCouverture(c, ["2026-12-02"]), "1 journée écoutée entre 80 et 95\u00a0%\u00a0: 02/12 (88\u00a0%).")
    assert.equal(phraseCouverture(c, ["2026-12-01"]), "")
  })
  it("phrase : au-delà de six journées, les plus basses seulement", () => {
    const c = new Map(Array.from({ length: 9 }, (_, i) => [`2026-12-1${i}`, (i + 1) / 20] as [string, number]))
    assert.equal(phraseCouverture(c, [...c.keys()]), "9 journées écoutées à moins de 80\u00a0%, dont les plus basses\u00a0: 10/12 (5\u00a0%), 11/12 (10\u00a0%), 12/12 (15\u00a0%), 13/12 (20\u00a0%), 14/12 (25\u00a0%), 15/12 (30\u00a0%).")
  })
})
