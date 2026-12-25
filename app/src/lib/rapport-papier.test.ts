// Rapports sur papier (SUIVI.md D25-11) : ce qui se vérifie sans navigateur. La mise en pages (paginer) demande un vrai document.
import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { hash, relief } from "./argile.mjs"
import { barre, chaine, chevauchement, feuille, kpi, lire, paire, rapport, tableau, trajet } from "./rapport-papier.mjs"

const app = path.resolve(import.meta.dirname, "..")
const lireFichier = (f: string) => readFileSync(path.join(app, f), "utf8")
const X = { nom: "<b>x</b>", couleur: [57, 135, 229], relief: 1 }
const T = { scale: (max: string) => `La barre la plus longue vaut ${max}.` }
const p = { a: "x", b: "y", median: 0.2, min: 0.1, max: 0.3, shared: 12, fragile: true, days: 9, sharedChat: 2 }
const corps = (o: object = {}) =>
  rapport({ titre: "T", sous: "Roster « A & B »", puces: [], court: "c", date: "25 décembre 2026", illustration: ["scene"], chiffres: [kpi("beans", "Net Reach", "12\u202f520")], blocs: ["", tableau("Titre", "", [["A", 100]], [["1"]])], images: { scene: "s", beans: "b", logo: "l" }, ...o })

describe("rapports sur papier", () => {
  it("les noms saisis sont échappés partout", () => {
    for (const h of [chaine(X), paire(X, X), trajet(X, X), kpi("beans", X.nom, X.nom, X.nom), barre(1, X.nom), lire(X.nom, [[X.nom, ""]]), tableau(X.nom, "", [], [])]) {
      assert.ok(!h.includes("<b>x</b>"), h)
      assert.ok(h.includes("&lt;b&gt;x&lt;/b&gt;"), h)
    }
    assert.ok(corps().includes("Roster «\u00a0A &amp; B\u00a0»"))
  })
  it("espaces insécables, dates en toutes lettres et images posées", () => {
    assert.ok(corps().includes("12\u00a0520"))
    assert.ok(corps().includes('src="s"') && !corps().includes("data-objet") && !corps().includes("undefined"))
    for (const [iso, texte] of [["2026-12-13 → 2026-12-24", "du 13 au 24 décembre 2026"], ["2026-11-25 → 2026-12-24", "du 25 novembre au 24 décembre 2026"], ["2025-12-20 → 2026-01-18", "du 20 décembre 2025 au 18 janvier 2026"]])
      assert.ok(corps({ sous: iso }).includes(texte), texte)
  })
  it("chevauchement : fragile et chat partagé écrits, barre en contour ; sans barre quand il n'y a rien à comparer", () => {
    const o = { fenetre: "Sur 30 jours", vues: [p], T, chatPartage: (n: number) => `dont ${n}`, qui: (nom: string) => ({ nom, couleur: null, relief: 0 }), num: String, pct: (x: number) => `${x * 100} %`, notes: [] }
    const avec = chevauchement({ ...o, max: 0.2 }), sans = chevauchement({ ...o, max: null })
    assert.match(avec, /chiffre fragile/)
    assert.match(avec, /dont 2/)
    assert.match(avec, /class="creux" style="width:100\.0%"/)
    assert.ok(!sans.includes("barre") && sans.includes("20 %"))
  })
  it("aucun texte sous 9 pt (12 px)", () => {
    for (const m of feuille("").matchAll(/(\d+(?:\.\d+)?)pt/g)) assert.ok(Number(m[1]) >= 9, m[0])
  })
  it("les illustrations nommées existent, dans l'application et pour le rapport mensuel", () => {
    const sources = ["lib/rapport-papier.mjs", "lib/export-utils.ts", "components/rosters/roster-report.ts", "../../scripts/rapport-mensuel.mjs"].map(lireFichier).join("\n")
    const noms = [...sources.matchAll(/kpi\(["'](\w+)["']|data-objet="(\w+)"|illustration: \[["'](\w+)["']/g)].map((m) => m[1] ?? m[2] ?? m[3])
    assert.ok(noms.length >= 12)
    for (const n of new Set(noms)) assert.ok(existsSync(path.join(app, "assets/playful", n === "logo" ? "logo.webp" : `clair/${n}.webp`)), n)
  })
  it("une chaîne garde le même relief dans les rapports et à l'écran", () => {
    assert.equal(relief("Orbitale"), relief("orbitale"))
    assert.equal(hash("a"), 0xe40c292c) // FNV-1a
  })
})
