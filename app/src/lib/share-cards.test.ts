import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { cleanLabel, shareFileName, unsafeText } from "./share-image.ts"
import { bestOf, rosterShare, rosterTexts, VERSUS_IMAGE_ROWS, VERSUS_ROWS, versusShare, versusTexts, type RosterShareIn, type VersusShareIn, type VersusStat } from "./share-cards.ts"
import type { OverlapPair } from "./overlap-days.ts"

const NOW = new Date("2026-12-10T13:32:00Z") // 14 h 32 à Paris
const C = (c: string, viewers: number) => ({ c, color: "#8796c8", viewers })
const roster = (o: Partial<RosterShareIn> = {}): RosterShareIn => ({
  name: "Bande du jeudi",
  chans: [C("etoiles", 4000), C("xari", 4000), C("antoinedaniel", 1500), C("domingo", 320)],
  net: 8520, gross: 9820, cannibal: 1 - 8520 / 9820, multi: 1300,
  estimated: null, period: "Du 4 déc. au 10 déc. (7 jours)", missing: 0,
  pairs: [{ a: "etoiles", b: "xari", n: 1000 }, { a: "antoinedaniel", b: "domingo", n: 300 }],
  dayPairs: [],
  ...o,
})

describe("image d'un roster (Net Reach)", () => {
  it("chiffres de l'écran, vocabulaire, date de Paris", () => {
    const r = rosterShare(roster(), NOW)
    assert.equal(r.title, "Bande du jeudi")
    assert.equal(r.chip, "4 chaînes")
    assert.equal(r.context, "Portée cumulée (Net Reach) · du 4 déc. au 10 déc. (7 jours), calcul exact")
    assert.match(rosterShare(roster({ period: "Aujourd’hui, 25 déc." }), NOW).context, /· aujourd’hui, 25 déc\., calcul exact$/) // l'abréviation garde son point
    assert.equal(r.big, "8\u202f520")
    assert.deepEqual(r.facts.map((f) => f.label), ["Somme des chaînes", "Cannibalisation", "Sur 2 chaînes ou plus"])
    assert.equal(r.facts[1].value, "13,2 %")
    assert.equal(r.facts[2].value, "1\u202f300")
    assert.equal(r.facts[1].detail, "part comptée en double")
    assert.equal(r.stamp, "10 décembre 2026, 14 h 32")
    assert.ok(rosterTexts(r).every((t) => !/audience/i.test(t)))
  })

  it("chat partagé : plus de 80 % rapporté à la plus petite, nommé sans chiffre", () => {
    const r = rosterShare(roster(), NOW)
    assert.deepEqual(r.shared, ["antoinedaniel et domingo"]) // 300 / 320 = 93,75 % ; etoiles · xari : 25 %
    const note = r.notes.find((n) => n.startsWith("Chat partagé"))!
    assert.ok(note && !/\d{3}/.test(note.replace("80 %", "")), note)
    // exactement 80 % : pas partagé ; moins de 10 en commun : jamais nommé, même à 100 %
    assert.deepEqual(rosterShare(roster({ pairs: [{ a: "antoinedaniel", b: "domingo", n: 256 }] }), NOW).shared, [])
    const tiny = roster({ chans: [C("a1", 8), C("b1", 9)], pairs: [{ a: "a1", b: "b1", n: 8 }], net: 9, gross: 17, multi: 8 })
    assert.deepEqual(rosterShare(tiny, NOW).shared, [])
  })

  it("en estimation, le chat partagé vient de la médiane par jour du chevauchement", () => {
    const est = roster({ estimated: { days: 12, from: "2026-11-28", to: "2026-12-09", cutTotal: null }, multi: null, pairs: [],
      dayPairs: [{ a: "antoinedaniel", b: "domingo", median: 0.9, shared: 290 }, { a: "etoiles", b: "xari", median: 0.81, shared: 6 }] })
    const r = rosterShare(est, NOW)
    assert.deepEqual(r.shared, ["antoinedaniel et domingo"]) // etoiles · xari : 6 en commun par jour, jamais nommé
    assert.equal(r.context, "Portée cumulée (Net Reach) · 12 journées terminées, du 28 novembre au 9 décembre, estimation à ± 2,3 %")
    assert.equal(r.big, "≈ 8\u202f520")
    assert.ok(r.notes.some((n) => n.startsWith("Estimations")))
    assert.ok(r.notes.find((n) => n.startsWith("Chat partagé"))!.includes("par jour, en médiane"))
  })

  it("moins de 10 viewers actifs en commun : ni somme, ni cannibalisation, ni nombre", () => {
    const duo = roster({ name: "Duo", chans: [C("ponce", 606), C("etoiles", 4000)], net: 4600, gross: 4606, cannibal: 6 / 4606, multi: 6, pairs: [{ a: "ponce", b: "etoiles", n: 6 }] })
    const r = rosterShare(duo, NOW)
    assert.equal(r.low, true)
    assert.deepEqual(r.facts, [{ label: "Sur 2 chaînes ou plus", detail: "viewers actifs du roster", value: "moins de 10" }])
    const all = rosterTexts(r).join(" | ")
    assert.ok(!all.includes("4\u202f606") && !/\b6\b/.test(all.replace("2026", "")), all)
    assert.ok(r.notes.some((n) => n.startsWith("Moins de 10 viewers actifs en commun")))
    // les viewers de chaque chaîne ne sont pas écrits : 4 000 + 606 − 4 600 donnerait les 6 en commun
    assert.ok(r.chans.every((c) => c.value === ""), JSON.stringify(r.chans))
    assert.ok(!all.includes("606"))
    // somme − Net Reach sous 10 alors que « multi » ne l'est pas (impossible en vrai) : garde quand même
    assert.equal(rosterShare(roster({ gross: 8529 }), NOW).low, true)
    // estimation : multi inconnu, la différence suffit
    const e = rosterShare(roster({ estimated: { days: 7, from: "a", to: "b", cutTotal: null }, multi: null, gross: 8525 }), NOW)
    assert.deepEqual(e.facts, [{ label: "Comptés plusieurs fois", detail: "viewers actifs du roster", value: "moins de 10" }])
    // une seule chaîne : aucun recoupement à dire
    assert.deepEqual(rosterShare(roster({ chans: [C("etoiles", 4000)], net: 4000, gross: 4000, multi: 0, pairs: [] }), NOW).facts, [])
  })

  it("plus de 30 chaînes, chaînes plus suivies, noms suspects, chaînes non dessinées", () => {
    const r = rosterShare(roster({ estimated: { days: 7, from: "a", to: "b", cutTotal: 42 }, multi: null, missing: 2, chans: [...roster().chans, C("x.y", 10)] }), NOW, 3)
    assert.equal(r.chip, "30 chaînes sur 42 suivies")
    assert.ok(r.notes[0].startsWith("Pas tout le roster : chiffres sur ses 30 premières chaînes suivies"))
    assert.ok(r.notes.includes("2 chaînes du roster plus suivies, non comptées."))
    assert.ok(r.notes.includes("1 chaîne au nom non affichable, comptée mais non dessinée."))
    assert.ok(r.notes.includes("3 autres chaînes comptées, non dessinées faute de place."))
    assert.ok(!r.chans.some((c) => c.name === "x.y"))
  })

  it("nom du roster : saisi par l'utilisateur, nettoyé, tronqué, puis contrôlé", () => {
    const long = "Les soirées co-stream du jeudi soir avec toute la bande de la scène francophone et leurs invités"
    const t = rosterShare(roster({ name: long }), NOW).title
    assert.ok([...t].length <= 60 && t.endsWith("…") && !t.includes("  "), t)
    assert.equal(t, "Les soirées co-stream du jeudi soir avec toute la bande de…")
    assert.equal(cleanLabel("  a\u0000b\u200b\n  c  "), "a b c")
    assert.equal(rosterShare(roster({ name: "   " }), NOW).title, "Roster")
    for (const evil of ["Voir https://abcdefghij.supabase.co", "C:\\Users\\Bob\\roster", "file:///C:/x", "mon code lance-ma-fusee-42"]) {
      const texts = rosterTexts(rosterShare(roster({ name: evil }), NOW))
      assert.ok(unsafeText(texts, ["lance-ma-fusee-42", "https://abcdefghij.supabase.co"]), evil)
    }
    assert.equal(unsafeText(rosterTexts(rosterShare(roster(), NOW)), ["lance-ma-fusee-42", "https://abcdefghij.supabase.co"]), null)
  })

  it("nom de fichier neutre", () => {
    assert.equal(shareFileName(NOW, "roster"), "overlap-roster-2026-12-10.png")
    assert.equal(shareFileName(NOW, "versus"), "overlap-versus-2026-12-10.png")
    assert.equal(shareFileName(NOW), "overlap-carte-2026-12-10.png")
  })
})

const st = (c: string, o: Partial<VersusStat> = {}): VersusStat => ({ c, avg: 4000, peak: 6400, msgs: 140000, uniq: 10000, sticky: 90, ...o })
const pair = (a: string, b: string, median: number, shared: number, o: Partial<OverlapPair> = {}): OverlapPair =>
  ({ a, b, median, min: median / 2, max: median * 1.2, shared, fragile: shared < 20, days: 12, sharedChat: 0, ...o })
const versus = (o: Partial<VersusShareIn> = {}): VersusShareIn => ({
  stats: [st("etoiles", { avg: 5000, uniq: 12000, sticky: 93 }), st("xari", { peak: 9000, msgs: 200000, sticky: null })],
  colors: { etoiles: "#4d8dff", xari: "#ff7a45" }, days: 30, covered: 12, from: "2026-11-28", to: "2026-12-09", stickyMin: 200,
  overlap: { s: "ok", days: 12, pairs: [pair("etoiles", "xari", 0.21, 640)], excluded: 0 },
  ...o,
})

describe("image du Comparateur (Versus)", () => {
  it("A face à B : mêmes libellés, mêmes formats et même meilleure valeur qu'à l'écran", () => {
    const v = versusShare(versus(), NOW)!
    assert.equal(v.title, "etoiles face à xari")
    assert.deepEqual([v.chip, v.context], ["30 jours", "12 journées terminées agrégées, du 28 novembre au 9 décembre"])
    assert.equal(v.method, "La meilleure valeur de chaque ligne est surlignée.")
    assert.deepEqual(v.rows.map((r) => r.label), VERSUS_IMAGE_ROWS.map((k) => VERSUS_ROWS.find((r) => r.key === k)!.label))
    assert.equal(v.rows.length, 5)
    const by = Object.fromEntries(v.rows.map((r) => [r.label, r]))
    assert.deepEqual(by["Viewers moyens (moyenne des jours)"].values, ["5\u202f000", "4\u202f000"])
    assert.deepEqual(by["Viewers moyens (moyenne des jours)"].best, [true, false])
    assert.deepEqual(by["Pic de viewers"].best, [false, true])
    assert.deepEqual(by["Messages par viewer actif"].values, ["11,7", "20,0"])
    assert.deepEqual(by["Fidélité du chat, sur 100"].values, ["93", "—"])
    assert.deepEqual(by["Fidélité du chat, sur 100"].best, [false, false]) // une seule valeur connue : pas de gagnante
    assert.ok(v.notes.some((n) => n === "Fidélité non donnée sous 200 viewers actifs additionnés jour après jour."))
    assert.deepEqual(v.pairs, [{ a: "etoiles", b: "xari", value: "21 %", details: ["640 en commun par jour", "médiane sur 12 jours"], brief: ["640 en commun par jour sur 12 jours"], kind: "ok" }])
    assert.ok(versusTexts(v).every((t) => !/audience/i.test(t)))
  })

  it("bestOf : règle de l'écran (deux valeurs connues, pas toutes égales)", () => {
    assert.deepEqual(bestOf([3, 5, null]), [false, true, false])
    assert.deepEqual(bestOf([4, 4]), [false, false])
    assert.deepEqual(bestOf([null, 2]), [false, false])
  })

  it("2.5.1 : journées « chat partagé probable » dites sur la paire et dans une note ; rien sans elles", () => {
    assert.ok(!versusShare(versus(), NOW)!.notes.some((n) => /probable/.test(n)))
    const v = versusShare(versus({ overlap: { s: "ok", days: 12, excluded: 0, pairs: [pair("etoiles", "xari", 0.21, 640, { sharedChat: 2 })] } }), NOW)!
    assert.match(v.pairs[0].details.at(-1)!, /^dont 2 journées en chat partagé probable$/)
    assert.ok(v.notes.some((n) => /^Chat partagé probable : journées d’avant le 12\/12\/2026/.test(n)))
  })

  it("garde-fous des paires : moins de 10 sans part, chat partagé sans part, fragile signalé", () => {
    const v = versusShare(versus({
      stats: ["antoinedaniel", "domingo", "etoiles", "ponce"].map((c) => st(c)),
      overlap: { s: "ok", days: 12, excluded: 1, pairs: [
        pair("antoinedaniel", "domingo", 0.9, 540), pair("antoinedaniel", "etoiles", 0.05, 19), pair("etoiles", "ponce", 0.85, 6), pair("domingo", "ponce", 0.8, 200),
      ] },
    }), NOW)!
    assert.equal(v.title, "antoinedaniel, domingo, etoiles et ponce face à face")
    assert.equal(v.method, "") // quatre chaînes aux mêmes chiffres : rien n'est surligné, rien à expliquer
    const dit = (p: { details: string[]; brief: string[] }) => [...p.details, ...p.brief].join(" | ")
    const k = Object.fromEntries(v.pairs.map((p) => [`${p.a}-${p.b}`, p]))
    assert.deepEqual([k["antoinedaniel-domingo"].kind, k["antoinedaniel-domingo"].value], ["shared", "chat partagé"])
    assert.doesNotMatch(dit(k["antoinedaniel-domingo"]), /540|90/)
    assert.deepEqual([k["etoiles-ponce"].kind, k["etoiles-ponce"].value], ["low", "moins de 10"]) // sous 10 : ni part ni nombre, même à 85 %
    assert.doesNotMatch(dit(k["etoiles-ponce"]), /\d/)
    assert.equal(k["antoinedaniel-etoiles"].kind, "fragile")
    assert.equal(k["domingo-ponce"].kind, "ok") // exactement 80 % : pas partagé
    for (const re of [/^Moins de 10 viewers actifs en commun par jour/, /^Chat partagé : plus de 80 %/, /^Chiffre fragile/, /^1 paire écartée/]) assert.ok(v.notes.some((n) => re.test(n)), String(re))
  })

  it("chevauchement absent ou trop court : dit, sans chiffre", () => {
    assert.equal(versusShare(versus({ overlap: { s: "few", days: 5 } }), NOW)!.pairsEmpty, "Viewers actifs en commun : 5 journées agrégées sur 7 nécessaires.")
    assert.equal(versusShare(versus({ overlap: { s: "none" } }), NOW)!.pairsEmpty, "Viewers actifs en commun : non lus.")
  })

  it("nom de chaîne non dessinable : pas d'image ; textes sûrs sinon", () => {
    assert.equal(versusShare(versus({ stats: [st("etoiles"), st("abc.supabase.co")] }), NOW), null)
    assert.equal(unsafeText(versusTexts(versusShare(versus(), NOW)!), ["lance-ma-fusee-42", "https://abcdefghij.supabase.co"]), null)
  })
})
