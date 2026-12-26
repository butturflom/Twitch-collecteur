import { describe, it } from "node:test"
import assert from "node:assert/strict"
import {
  cleanName, cleanPng, isSharedChat, layoutShare, pickShare, pngChunks, SHARE_MIN_COMMON, shareCopy, shareFileName, sharePlage, shareTexts, unsafeText,
  type MapScene, type ScenePlanet,
} from "./share-image.ts"

const P = (name: string, x: number, y: number, active: number, o: Partial<ScenePlanet> = {}): ScenePlanet => ({ name, x, y, r: 20, color: "#8796c8", viewers: 500, live: true, active, star: false, ...o })
const scene = (o: Partial<MapScene> = {}): MapScene => ({
  w: 1200, h: 700, view: "all", live: true, lang: "fr", game: "", since: "25 novembre",
  planets: [P("zerator", 300, 300, 1000, { star: true }), P("etoiles", 500, 320, 600), P("domingo", 800, 400, 200), P("antoinedaniel", 900, 300, 220), P("ponce", 700, 150, 400)],
  links: [
    { a: "zerator", b: "etoiles", n: 240 }, // 40 % de etoiles : dessiné
    { a: "zerator", b: "ponce", n: 9 }, // sous 10 : écarté
    { a: "domingo", b: "antoinedaniel", n: 181 }, // 181 / 200 = 90,5 % : chat partagé
    { a: "etoiles", b: "ponce", n: 10 }, // exactement 10 : dessiné
  ],
  focus: { kind: "carte", core: [], set: [] },
  ...o,
})
const NOW = new Date("2026-12-10T13:32:00Z") // 14 h 32 à Paris
const measure = (t: string) => t.length * 9

describe("garde-fous de l'image partagée", () => {
  it("chat partagé : plus de 80 % rapporté à la plus petite des deux, strictement", () => {
    assert.equal(isSharedChat(161, 200, 5000), true)
    assert.equal(isSharedChat(160, 200, 5000), false) // exactement 80 % : pas partagé
    assert.equal(isSharedChat(181, 220, 200), true) // l'ordre ne compte pas
    assert.equal(isSharedChat(5, 0, 0), true) // effectifs nuls : division protégée
  })

  it("liens sous 10 en commun écartés, 10 gardés, chat partagé marqué", () => {
    const s = pickShare(scene())
    assert.equal(s.dropped, 1)
    assert.deepEqual(s.links.map((l) => `${l.a}-${l.b}`).sort(), ["domingo-antoinedaniel", "etoiles-ponce", "zerator-etoiles"].sort())
    assert.ok(s.links.every((l) => l.n >= SHARE_MIN_COMMON))
    assert.equal(s.sharedN, 1)
    assert.equal(s.links.find((l) => l.a === "domingo")!.shared, true)
    assert.equal(s.links.find((l) => l.a === "zerator")!.shared, false)
  })

  it("constellation : seulement les chaînes mises en avant et les traits des chaînes choisies", () => {
    const s = pickShare(scene({ focus: { kind: "constellation", core: ["zerator"], set: ["zerator", "etoiles", "ponce"] } }))
    // ponce n'est reliée à zerator que par 9 en commun : écartée, sinon l'image dirait « moins de 10 en commun »
    assert.deepEqual(s.planets.map((p) => p.name), ["zerator", "etoiles"])
    assert.deepEqual(s.links.map((l) => l.b), ["etoiles"]) // etoiles–ponce ne touche pas la chaîne choisie ; zerator–ponce < 10
    assert.equal(s.dropped, 1)
    assert.equal(s.orphans, 1)
    const c = shareCopy(scene(), s, NOW)
    assert.deepEqual([c.chip, c.context], ["2 chaînes", "la chaîne choisie et ses voisines reliées"])
  })

  it("2.5.1 : paire au chat partagé probable dans l'image : mention courte ; sinon rien", () => {
    const sel = pickShare(scene())
    assert.ok(!shareCopy(scene(), sel, NOW).notes.some((n) => /probable/.test(n)))
    const sc = scene({ likely: ["etoiles zerator", "ponce zerator"] }) // zerator · ponce : sous 10, pas dans l'image, pas nommée
    const notes = shareCopy(sc, pickShare(sc), NOW).notes.filter((n) => /probable/.test(n))
    assert.deepEqual(notes, ["Chat partagé probable : zerator · etoiles (part surestimée avant le 12/12/2026)."])
  })

  it("paire : titre et nombre en commun, ou chat partagé sans chiffre", () => {
    const a = pickShare(scene({ focus: { kind: "paire", core: ["zerator", "etoiles"], set: ["zerator", "etoiles"] } }))
    const ca = shareCopy(scene(), a, NOW)
    assert.equal(ca.title, "zerator et etoiles")
    assert.match(ca.context, /^240 viewers actifs du chat en commun, liens depuis le 25 novembre$/)
    const b = pickShare(scene({ focus: { kind: "paire", core: ["domingo", "antoinedaniel"], set: ["domingo", "antoinedaniel"] } }))
    const cb = shareCopy(scene(), b, NOW)
    assert.match(cb.context, /^Chat partagé/)
    assert.doesNotMatch(cb.context, /181/)
    assert.ok(cb.notes.some((n) => /^Pointillés : chat partagé/.test(n)))
    const c = pickShare(scene({ focus: { kind: "paire", core: ["zerator", "ponce"], set: ["zerator", "ponce"] } }))
    assert.match(shareCopy(scene(), c, NOW).context, /^Moins de 10 viewers actifs du chat en commun/)
  })

  it("textes : signature, date de Paris, vocabulaire (jamais « audience »)", () => {
    const sel = pickShare(scene())
    const c = shareCopy(scene(), sel, NOW, 2)
    assert.equal(c.stamp, "10 décembre 2026, 14 h 32")
    assert.deepEqual([c.chip, c.context], ["5 chaînes francophones en direct", ""])
    assert.equal(shareCopy(scene({ game: "Just Chatting" }), sel, NOW).context, "Just Chatting")
    assert.ok(c.notes[0].startsWith("Liens de moins de 10 viewers actifs en commun non dessinés (1\u00a0ici)"))
    assert.ok(c.notes.includes("2 noms omis faute de place."))
    const all = shareTexts(c, layoutShare(scene(), sel, { x: 0, y: 0, w: 1500, h: 700 }, measure, 20))
    assert.ok(all.every((t) => !/audience/i.test(t)))
    assert.ok(all.some((t) => /viewers actifs du chat en commun/.test(t)))
  })

  it("légende : les seuls signes que l'image montre", () => {
    const signes = (s: MapScene) => shareCopy(s, pickShare(s), NOW).legend.map((l) => l.sign)
    assert.deepEqual(signes(scene()), ["taille", "trait", "partage", "halo"])
    assert.deepEqual(signes(scene({ links: [], planets: [P("ponce", 1, 1, 400, { live: false })], rings: ["ponce", "absente"] })), ["taille", "anneau", "voile"])
    assert.deepEqual(signes(scene({ links: [], planets: [P("ponce", 1, 1, 400)], rings: ["absente"] })), ["taille"])
    const trait = shareCopy(scene(), pickShare(scene()), NOW).legend[1]
    assert.match(trait.text, /en commun depuis le 25 novembre ; plus épais, plus grande part de la plus petite des deux$/)
  })

  it("plage de journées en toutes lettres", () => {
    assert.equal(sharePlage("2026-12-13", "2026-12-24"), "du 13 au 24 décembre")
    assert.equal(sharePlage("2026-11-28", "2026-12-09"), "du 28 novembre au 9 décembre")
    assert.equal(sharePlage("2026-12-28", "2027-01-05"), "du 28 décembre 2026 au 5 janvier 2027")
    assert.equal(sharePlage("2026-12-09", "2026-12-09"), "le 9 décembre")
    for (const [a, b] of [[null, null], ["2026-12-09", null], ["hier", "2026-12-09"]] as const) assert.equal(sharePlage(a, b), "")
  })

  it("nom de fichier neutre, jour de Paris", () => {
    assert.equal(shareFileName(NOW), "overlap-carte-2026-12-10.png")
    assert.equal(shareFileName(new Date("2026-12-31T23:30:00Z")), "overlap-carte-2027-01-01.png") // déjà le 1er à Paris
  })
})

describe("rien qui mène à la base ni au PC", () => {
  const CODE = "lance-ma-fusee-42", URL = "https://abcdefghij.supabase.co", KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.x"
  const PAGE = "file:///C:/Users/Bob/Documents/twitch-collecteur/twitch-overlap.html"

  it("unsafeText repère adresses, chemins, clés et secrets de l'installation", () => {
    for (const t of [URL, "abcdefghij.supabase.co", PAGE, "C:\\Users\\Bob", "/Users/bob/x", "http://localhost:5173/?demo", KEY, "voir www.exemple", "twitch-overlap.html", "x-board-code"])
      assert.equal(unsafeText(["ok", t]), t, t)
    assert.equal(unsafeText(["ok", `code : ${CODE}`], [CODE]), `code : ${CODE}`)
    assert.equal(unsafeText(["Ma constellation : zerator, etoiles et ponce", "Trait : viewers actifs du chat en commun.", "10 décembre 2026, 14 h 32"], [CODE, URL, KEY, PAGE]), null)
  })

  it("aucun de ces textes ne peut entrer dans l'image, même glissé dans un nom de chaîne ou un filtre", () => {
    const evil = [URL, PAGE, CODE, KEY, "C:\\Users\\Bob", "abcdefghij.supabase.co", "x/../y"]
    const s = scene({ planets: [...scene().planets, ...evil.map((name, i) => P(name, 100 + i * 50, 600, 50))], game: "Just Chatting" })
    const sel = pickShare(s)
    assert.equal(sel.badNames, evil.length - 1) // CODE (lettres, chiffres, tirets) passe le filtre des noms…
    const texts = shareTexts(shareCopy(s, sel, NOW), layoutShare(s, sel, { x: 0, y: 0, w: 1500, h: 700 }, measure, 20))
    for (const e of [URL, PAGE, KEY, "supabase", "file:", "C:\\", "Users"]) assert.ok(texts.every((t) => !t.includes(e)), e)
    // … mais la vérification finale, qui connaît le code de l'installation, l'arrête avant le dessin
    assert.ok(unsafeText(texts, [CODE, URL, KEY, PAGE]))
    const sans = scene({ planets: [...scene().planets, P("x", 1, 1, 1)] })
    const t2 = shareTexts(shareCopy(sans, pickShare(sans), NOW), layoutShare(sans, pickShare(sans), { x: 0, y: 0, w: 1500, h: 700 }, measure, 20))
    assert.equal(unsafeText(t2, [CODE, URL, KEY, PAGE]), null)
  })

  it("cleanName refuse « : », « / », « \\ », le point ; accepte les logins Twitch", () => {
    assert.equal(cleanName("antoinedaniel"), "antoinedaniel")
    assert.equal(cleanName("Kamet0_TV"), "Kamet0_TV")
    for (const t of ["a:b", "a/b", "a\\b", "a.b", "", " ", "x".repeat(41)]) assert.equal(cleanName(t), null, t)
  })

  it("cleanPng retire les métadonnées (tEXt, iTXt, tIME) et garde l'image", () => {
    const chunk = (type: string, data: number[]) => [0, 0, (data.length >> 8) & 255, data.length & 255, ...[...type].map((c) => c.charCodeAt(0)), ...data, 1, 2, 3, 4]
    const txt = [..."Comment\0file:///C:/Users/Bob"].map((c) => c.charCodeAt(0))
    const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, ...chunk("IHDR", Array(13).fill(0)), ...chunk("tEXt", txt), ...chunk("iTXt", txt), ...chunk("tIME", [7, 234, 12, 10, 13, 32, 0]), ...chunk("IDAT", [1, 2, 3]), ...chunk("IEND", [])])
    const out = cleanPng(png)
    assert.deepEqual(pngChunks(out), ["IHDR", "IDAT", "IEND"])
    assert.ok(!new TextDecoder().decode(out).includes("Users"))
    assert.throws(() => cleanPng(new Uint8Array([1, 2, 3])))
  })
})

describe("disposition de l'image", () => {
  it("tout tient dans la zone, noms sans chevauchement", () => {
    const s = scene(), sel = pickShare(s), area = { x: 56, y: 170, w: 1488, h: 600 }
    const l = layoutShare(s, sel, area, measure, 20)
    assert.equal(l.planets.length, 5)
    for (const p of l.planets) assert.ok(p.x - p.r >= area.x && p.x + p.r <= area.x + area.w && p.y - p.r >= area.y && p.y + p.r <= area.y + area.h, p.name)
    for (let i = 0; i < l.labels.length; i++) for (let j = i + 1; j < l.labels.length; j++) {
      const a = l.labels[i], b = l.labels[j]
      assert.ok(Math.abs(a.x - b.x) * 2 >= a.w + b.w || Math.abs(a.y - b.y) * 2 >= a.h + b.h, `${a.text} / ${b.text}`)
    }
    assert.equal(l.labels.length + l.hidden, 5)
    assert.equal(l.links.length, 3)
  })

  it("des planètes superposées sur la carte sont écartées dans l'image", () => {
    const s = scene({ planets: [P("a", 300, 300, 100, { r: 30 }), P("b", 310, 305, 100, { r: 30 }), P("c", 305, 290, 100, { r: 20 })], links: [] })
    const l = layoutShare(s, pickShare(s), { x: 0, y: 0, w: 1500, h: 700 }, measure, 20)
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
      const a = l.planets[i], b = l.planets[j]
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r, `${a.name} / ${b.name}`)
    }
  })

  it("anneau d'or gardé, bouts évités par les noms ; un nom omis laisse l'initiale à sa planète", () => {
    const s = scene({ rings: ["zerator"] })
    const l = layoutShare(s, pickShare(s), { x: 0, y: 0, w: 1500, h: 700 }, measure, 20)
    assert.deepEqual(l.planets.filter((p) => p.ring).map((p) => p.name), ["zerator"])
    const z = l.planets.find((p) => p.ring)!
    for (const [x, y] of [[z.x - z.r * 1.3, z.y + z.r * 0.3], [z.x + z.r * 1.3, z.y - z.r * 0.3]])
      assert.ok(l.labels.every((b) => Math.abs(b.x - x) > b.w / 2 || Math.abs(b.y - y) > b.h / 2))
    const large = layoutShare(s, pickShare(s), { x: 0, y: 0, w: 1500, h: 700 }, () => 2000, 20) // aucun nom ne tient
    assert.equal(large.hidden, 5)
    assert.ok(large.planets.every((p) => p.unnamed))
    assert.ok(l.planets.every((p) => p.unnamed === !l.labels.some((b) => b.text === p.name)))
  })

  it("une paire seule ne grossit pas au-delà de 90 px de rayon", () => {
    const s = scene({ focus: { kind: "paire", core: ["zerator", "etoiles"], set: ["zerator", "etoiles"] } })
    const l = layoutShare(s, pickShare(s), { x: 0, y: 0, w: 1500, h: 700 }, measure, 20)
    assert.ok(l.planets.every((p) => p.r <= 90))
  })
})
