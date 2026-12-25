// Couche de jetons (OPT-T4) : parité entre index.css et jetons.ts (RG04), alias résolus et sans cycle (RG02), thème clair
// au choix de l'utilisateur, sombre au départ (D25-10).
import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { PLANETE, RAPPORT, ROLES } from "./jetons.ts"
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
const kebab = (k: string) => "--" + k.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase())

describe("jetons", () => {
  it("les rôles de jetons.ts ont les valeurs sombres d'index.css", () => {
    for (const [k, val] of Object.entries(ROLES)) assert.equal(resoudre(sombre, kebab(k)), val, k)
  })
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
  it("le rapport mensuel garde les couleurs des rapports de l'application", () => {
    const style = lire("scripts/rapport-mensuel.mjs").match(/<style>([\s\S]*?)<\/style>/)![1]
    const connues = new Set<string>(Object.values(RAPPORT))
    const lues = style.match(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g)!
    assert.ok(lues.length > 20)
    for (const c of lues) assert.ok(connues.has(c), `couleur inconnue de RAPPORT : ${c}`)
  })
  it("planet.ts, galaxy.tsx, share-dialog.tsx et report.ts n'écrivent plus de couleur", () => {
    for (const f of ["lib/planet.ts", "components/map/galaxy.tsx", "components/shared/share-dialog.tsx", "lib/report.ts"]) {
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
