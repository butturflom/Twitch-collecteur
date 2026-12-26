// Couche de jetons (OPT-T4) : alias résolus et sans cycle (RG02), couleurs du canvas dans jetons.ts seulement (RG04), thème clair
// au choix de l'utilisateur, sombre au départ (D25-10).
import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { PLANETE } from "./jetons.ts"
import { lireTheme, resoudreTheme, THEME_PAR_DEFAUT } from "./theme.ts"

const racine = path.resolve(import.meta.dirname, "..", "..", "..")
const lire = (f: string) => readFileSync(path.join(racine, f), "utf8")
const sansCommentaires = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "")

/** Les variables déclarées dans les blocs « :root { } » d'une ou plusieurs feuilles, dans l'ordre (la dernière gagne). */
function variables(...css: string[]): Map<string, string> {
  const v = new Map<string, string>()
  for (const feuille of css)
    for (const bloc of sansCommentaires(feuille).matchAll(/:root(?:\[data-theme="clair"\])?\s*\{([^}]*)\}/g))
      for (const d of bloc[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+)(?:;|$)/g)) v.set(d[1], d[2].trim())
  return v
}
function resoudre(v: Map<string, string>, nom: string, vus: string[] = []): string {
  assert.ok(!vus.includes(nom), `cycle : ${[...vus, nom].join(" → ")}`)
  const val = v.get(nom)
  assert.ok(val !== undefined, `jeton non défini : ${nom} (lu par ${vus.at(-1)})`)
  return val.replace(/var\((--[\w-]+)\)/g, (_, n) => resoudre(v, n, [...vus, nom]))
}

const sombre = variables(lire("app/src/legacy/legacy.css"), lire("app/src/index.css"))
const clair = new Map([...sombre, ...variables(lire("app/src/themes/clair-candidat.css"))])

describe("jetons", () => {
  it("chaque alias se résout, sans cycle, dans les deux thèmes", () => {
    for (const v of [sombre, clair]) for (const nom of v.keys()) resoudre(v, nom)
  })
  it("le thème clair ne redéfinit que des noms qui existent (sauf sa palette --clair-* et les gris zinc du @theme de Tailwind)", () => {
    for (const nom of variables(lire("app/src/themes/clair-candidat.css")).keys())
      if (!/^--(color-zinc-|clair-|lien-opacite|orbite-opacite|ok$|bad$)/.test(nom)) assert.ok(sombre.has(nom), nom)
  })
  it("Playful Intelligence : le clair redéfinit chaque jeton sombre, sauf ceux que les deux thèmes partagent", () => {
    const nuit = variables(lire("app/src/playful/playful.css")), jour = variables(lire("app/src/themes/playful-clair.css"))
    const communs = ["--pi-texte", "--pi-titre", "--pi-vif"] // polices et violet des actions
    const propres = [...nuit.keys()].filter((n) => n.startsWith("--pi-"))
    assert.ok(propres.length > 40)
    assert.deepEqual(propres.filter((n) => !jour.has(n)).sort(), [...communs].sort())
    assert.deepEqual([...jour.keys()].filter((n) => !nuit.has(n)), [])
  })
  it("Playful Intelligence : aucun jeton --pi-* employé sans être défini", () => {
    const definis = new Set([...lire("app/src/playful/playful.css").matchAll(/(--pi-[\w-]+)\s*:/g)].map((m) => m[1]))
    const fichiers = readdirSync(path.join(racine, "app/src"), { recursive: true, encoding: "utf8" }).filter((f) => /\.(tsx?|css|js)$/.test(f) && !f.endsWith(".test.ts"))
    for (const f of fichiers) for (const m of lire("app/src/" + f).matchAll(/var\((--pi-[\w-]+)\)/g)) assert.ok(definis.has(m[1]), `${m[1]} (${f})`)
  })
  it("le rapport mensuel n'a pas de style à lui : celui des rapports de l'application, et les couleurs de chaînes de l'écran", () => {
    const script = lire("scripts/rapport-mensuel.mjs")
    assert.deepEqual([...script.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]), ["${feuille(POLICES)}"])
    const legacy = lire("app/src/legacy/legacy.js"), pal = legacy.match(/^const PAL=\[(.*?)\]/m)![1], autre = legacy.match(/^const OTHER='(.*?)'/m)![1]
    assert.deepEqual(script.match(/#[0-9a-fA-F]{6}\b/g), [...pal.matchAll(/#\w+/g)].map((m) => m[0]).concat(autre))
  })
  it("planet.ts, galaxy.tsx, les images de partage et report.ts n'écrivent plus de couleur", () => {
    for (const f of ["lib/planet.ts", "components/map/galaxy.tsx", "components/shared/share-dialog.tsx", "components/shared/share-canvas.ts", "components/map/share-view.tsx", "components/rosters/share-roster.ts", "components/compare/share-versus.ts", "lib/report.ts"]) {
      const code = sansCommentaires(lire("app/src/" + f)).replace(/^\s*\/\/.*$/gm, "").replace(/(bg|text)-\[#\w+\]/g, "")
      assert.deepEqual(code.match(/["'` :(]#[0-9a-fA-F]{6}\b|rgba?\(\d[^)]*\)/g), null, f)
    }
    assert.ok(PLANETE.sonde)
  })
})

describe("thème", () => {
  it("clair disponible en production, sombre tant qu'on n'a rien choisi (D25-10)", () => {
    assert.match(lire("app/src/main.tsx"), /^const THEME_CLAIR_EN_PRODUCTION: boolean = true$/m)
    assert.equal(THEME_PAR_DEFAUT, "sombre")
    for (const s of [true, false]) assert.equal(resoudreTheme(THEME_PAR_DEFAUT, s, true), "sombre") // un système en clair ne change rien
  })
  it("sans thème clair disponible, toujours sombre", () => {
    for (const c of ["sombre", "clair", "systeme"] as const) for (const s of [true, false]) assert.equal(resoudreTheme(c, s, false), "sombre")
  })
  it("disponible : le choix, ou la préférence du système", () => {
    assert.equal(resoudreTheme("systeme", true, true), "clair")
    assert.equal(resoudreTheme("systeme", false, true), "sombre")
    assert.equal(resoudreTheme("clair", false, true), "clair")
    assert.equal(resoudreTheme("sombre", true, true), "sombre")
    assert.equal(lireTheme("systeme"), "systeme")
    assert.equal(lireTheme("dark"), null)
  })
})
