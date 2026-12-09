// Contrôle des numéros de version (lecture seule, Node seul, sans dépendance).
// - la version de app/package.json doit être un titre d'entrée du CHANGELOG ;
// - la constante VERSION de collecteur.mjs doit être la même que celle de collecteur/collecteur.mjs
//   et être un titre d'entrée du CHANGELOG.
// Usage : node scripts/verifier-version.mjs [racine]   (racine : dossier du dépôt, par défaut le parent de scripts/)
// Code de sortie : 0 si tout concorde, 1 sinon.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const racine = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const lire = (rel) => fs.readFileSync(path.join(racine, rel), "utf8").replace(/\r\n/g, "\n")

const erreurs = []
const echapper = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

// Titre d'entrée : « ## <quelque chose> 1.2.3 » en début de ligne (puis fin de ligne ou une date entre parenthèses).
const titreEntree = (changelog, version) =>
  new RegExp(`^##+ .*\\b${echapper(version)}(\\s|\\(|$)`, "m").test(changelog)

function versionCollecteur(rel) {
  const m = lire(rel).match(/^const VERSION\s*=\s*['"]([^'"]+)['"]/m)
  if (!m) erreurs.push(`${rel} : constante VERSION introuvable.`)
  return m ? m[1] : null
}

let changelog = ""
try {
  changelog = lire("CHANGELOG.md")
} catch (e) {
  erreurs.push(`CHANGELOG.md illisible : ${e.message}`)
}

let versionApp = null
try {
  versionApp = JSON.parse(lire("app/package.json")).version
} catch (e) {
  erreurs.push(`app/package.json illisible : ${e.message}`)
}
if (!versionApp) erreurs.push("app/package.json : clé « version » absente.")
else if (!titreEntree(changelog, versionApp))
  erreurs.push(`Tableau de bord ${versionApp} (app/package.json) : aucune entrée de ce numéro dans CHANGELOG.md.`)

const vRacine = versionCollecteur("collecteur.mjs")
const vDocker = versionCollecteur("collecteur/collecteur.mjs")
if (vRacine && vDocker && vRacine !== vDocker)
  erreurs.push(`Les deux copies du collecteur n'ont pas la même version : collecteur.mjs ${vRacine}, collecteur/collecteur.mjs ${vDocker}.`)
if (vRacine && !titreEntree(changelog, vRacine))
  erreurs.push(`Collecteur ${vRacine} (collecteur.mjs) : aucune entrée de ce numéro dans CHANGELOG.md.`)

if (erreurs.length) {
  console.error("Contrôle des versions : ÉCHEC")
  for (const e of erreurs) console.error(" - " + e)
  process.exit(1)
}
console.log(`Contrôle des versions : OK (tableau de bord ${versionApp}, collecteur ${vRacine}).`)
