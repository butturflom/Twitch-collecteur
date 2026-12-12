// Contrôle go/no-go de la vitrine publique (`npm run verifier:vitrine`, après `npm run build:vitrine`).
// Sert dist-vitrine/ en HTTP local (serveur Node minimal, port libre), l'ouvre avec le Chrome installé (playwright-core, comme
// scripts/fumee.mjs) et vérifie : (a) les pages se chargent sans erreur console, (b) aucune requête hors de l'hôte local,
// (c) ni écran de connexion ni Réglages, (d) le build normal n'embarque pas la démo, (e) le poids des deux builds.
// Option --build : lance d'abord `npm run build:vitrine` puis `npm run build` (ce dernier recopie ../twitch-overlap.html, comme d'habitude).
// Aucun accès à Supabase ni à Twitch : toute requête externe est refusée par le navigateur et comptée comme un échec.
import fs from "node:fs"
import http from "node:http"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { chromium } from "playwright-core"

const RACINE = path.resolve(import.meta.dirname, "..")
const VITRINE = path.join(RACINE, "dist-vitrine")
const NORMAL = path.join(RACINE, "dist")
const DELAI = 30_000
const DELAI_TOTAL = 180_000
// Chaînes propres à src/dev/demo.ts : si l'une d'elles est dans le build normal, la démo y est entrée.
const MARQUEURS_DEMO = ["voisine_demo_", "Roster de démo", "chaine_demo_", "antoinedaniel"]

const resultats = [] // { crit, etat: "réussi" | "échoué" | "non vérifié", preuve }
const noter = (crit, etat, preuve) => { resultats.push({ crit, etat, preuve }); console.log(`${etat.padEnd(12)} ${crit} : ${preuve}`) }
const mo = (o) => `${o} octets (${(o / 1024).toFixed(1)} Kio)`

let browser, serveur
async function fermer() {
  await browser?.close().catch(() => {})
  await new Promise((ok) => (serveur ? serveur.close(() => ok()) : ok()))
  serveur?.closeAllConnections?.()
}
const gardeFou = setTimeout(async () => {
  console.error(`ÉCHEC : test abandonné après ${DELAI_TOTAL / 1000} s.`)
  setTimeout(() => process.exit(1), 5000)
  await fermer()
  process.exit(1)
}, DELAI_TOTAL)

if (process.argv.includes("--build")) {
  for (const s of ["build:vitrine", "build"]) {
    const r = spawnSync("npm", ["run", s], { cwd: RACINE, shell: true, encoding: "utf8" })
    if (r.status !== 0) { console.error(r.stdout + r.stderr); noter("(d) build", "échoué", `npm run ${s} a échoué (code ${r.status})`); process.exit(1) }
    console.log(`ok     npm run ${s}`)
  }
}

if (!fs.existsSync(path.join(VITRINE, "index.html"))) { console.error("dist-vitrine/index.html absent : lance `npm run build:vitrine` (ou --build)."); process.exit(1) }

// Serveur statique minimal : uniquement dist-vitrine/, sur 127.0.0.1, port choisi par le système.
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json" }
serveur = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x")
  const rel = path.normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, "")
  const f = path.join(VITRINE, rel === "" ? "index.html" : rel)
  if (!f.startsWith(VITRINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404).end("introuvable"); return }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] ?? "application/octet-stream" })
  fs.createReadStream(f).pipe(res)
})
await new Promise((ok) => serveur.listen(0, "127.0.0.1", ok))
const base = `http://127.0.0.1:${serveur.address().port}`

// Relevés partagés
const requetes = [] // toutes les requêtes émises par les pages (hors data: et blob:)
const externes = [] // celles qui visent un autre hôte que le serveur local
const erreurs = [] // erreurs console et exceptions
let courante = "arrivée" // page affichée au moment de l'erreur

async function ouvrir(requete, nom, avant) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "fr-FR" })
  context.setDefaultTimeout(DELAI)
  // filet : tout ce qui n'est pas local est refusé (le test ne doit jamais joindre Supabase ni Twitch)
  await context.route("**/*", (route) => (route.request().url().startsWith(base + "/") ? route.continue() : route.abort()))
  if (avant) await context.addInitScript(avant)
  const page = await context.newPage()
  page.on("request", (r) => {
    const u = r.url()
    if (/^(data|blob|about):/.test(u)) return
    requetes.push(`${nom} : ${r.method()} ${u.slice(0, 120)}`)
    if (!u.startsWith(base + "/")) externes.push(`${nom} : ${u.slice(0, 120)}`)
  })
  page.on("pageerror", (e) => erreurs.push(`${nom}/${courante} : exception non attrapée : ${e.message}`))
  page.on("console", (m) => { if (m.type() === "error") erreurs.push(`${nom}/${courante} : console.error : ${m.text().slice(0, 200)}`) })
  await page.goto(`${base}/${requete}`, { timeout: DELAI })
  return page
}

const titre = (page) => page.locator("header h1").first().innerText()
async function allerA(page, libelle, titreAttendu) {
  courante = libelle
  await page.locator("aside[aria-label='Navigation']").getByRole("button", { name: libelle, exact: true }).click()
  await page.waitForFunction((t) => document.querySelector("header h1")?.textContent === t, titreAttendu, { timeout: DELAI })
}

const echecsA = []
const pagesVues = []
/** Un « NaN » ou « Infinity » affiché à l'écran est un défaut visible, même sans erreur console. */
async function sansNaN(page, nom) {
  const t = await page.evaluate(() => document.querySelector("main").innerText)
  const m = t.match(/.{0,30}\b(NaN|Infinity)\b.{0,20}/)
  if (m) echecsA.push(`${nom} : « ${m[0].replace(/\s+/g, " ").trim()} » affiché à l'écran`)
}
try {
  try {
    browser = await chromium.launch({ channel: "chrome", headless: true })
  } catch (e) {
    throw new Error(`Chrome introuvable ou impossible à lancer : ${e.message.split("\n")[0]}`)
  }

  // ---- (a) pages + (c) connexion / Réglages, depuis une arrivée « à froid »
  const page = await ouvrir("", "vitrine", undefined)
  // la Carte est la page d'ouverture : planètes dessinées
  await page.waitForFunction(() => document.querySelectorAll("svg.mapsvg g.mapn").length >= 3, null, { timeout: DELAI })
    .then(() => pagesVues.push("Carte"), () => echecsA.push("Carte : aucune planète dessinée"))
  const arrivee = await page.evaluate(() => ({ url: location.search, titre: document.title, accueil: !!document.querySelector("#landing-piliers") }))

  await allerA(page, "Vue d'ensemble", "Vue d'ensemble")
  await page.waitForFunction(() => document.querySelector("main")?.innerText.length > 400, null, { timeout: DELAI })
    .then(() => pagesVues.push("Vue d'ensemble"), () => echecsA.push("Vue d'ensemble : page vide"))
  await sansNaN(page, "Vue d'ensemble")
  await allerA(page, "Par chaîne", "Par chaîne")
  await page.waitForFunction(() => document.querySelector("main")?.innerText.length > 400, null, { timeout: DELAI })
    .then(() => pagesVues.push("Par chaîne"), () => echecsA.push("Par chaîne : page vide"))
  const chaine = await page.evaluate(() => document.querySelector("main").innerText.slice(0, 160).replace(/\s+/g, " "))
  await sansNaN(page, "Par chaîne")
  // autres pages, vues en passant : chacune doit s'ouvrir (titre) sans erreur
  for (const [lib, t] of [["Carte", "Carte"], ["Audiences", "Audiences"], ["Chat", "Chat"], ["Rosters", "Rosters"], ["Par jeu", "Par jeu"], ["Clip", "Clip"]]) {
    await allerA(page, lib, t).then(() => pagesVues.push(lib), () => echecsA.push(`${lib} : ne s'ouvre pas`))
    await sansNaN(page, lib)
  }

  // (c) rien de « connexion » ni de Réglages dans la navigation ni dans la page
  const nav = await page.evaluate(() => [...document.querySelectorAll("aside[aria-label='Navigation'] button")].map((b) => b.textContent.trim()))
  const motsConnexion = await page.evaluate(() => {
    const t = document.body.innerText
    return ["Source des données", "Colle l'URL", "clé publique", "Code du tableau", "Collecteur à configurer", "Ajouter un streamer"].filter((m) => t.includes(m))
  })
  const boutons = await page.evaluate(() => ["btnStart", "btnStop"].filter((id) => document.getElementById(id)?.checkVisibility()))
  const champs = await page.evaluate(() => [...document.querySelectorAll("input,textarea")].filter((i) => i.checkVisibility()).map((i) => (i.placeholder || i.name || i.type)).filter((p) => /supabase|url|clé|key|code/i.test(p)))
  // liens directs vers les Réglages : ?reglages, ?demo=settings, ?accueil
  const liens = []
  for (const q of ["?reglages", "?reglages=sauvegardes", "?demo=settings", "?accueil", "?demo=settings&chaines=40"]) {
    const p = await ouvrir(q, `lien ${q}`)
    await p.waitForFunction(() => document.querySelector("header h1")?.textContent, null, { timeout: DELAI })
    const r = await p.evaluate(() => ({ h1: document.querySelector("header h1")?.textContent, titre: document.title, accueil: !!document.querySelector("#landing-piliers"), texte: /Source des données|Colle l'URL/.test(document.body.innerText) }))
    liens.push(`${q} -> h1 « ${r.h1} »${r.accueil ? ", ACCUEIL AFFICHÉE" : ""}${r.texte ? ", TEXTE DE CONNEXION" : ""}`)
    if (/Réglages/.test(r.h1 + r.titre) || r.accueil || r.texte) echecsA.push(`lien ${q} mène à Réglages/connexion/accueil`)
    await p.context().close()
  }
  // (b, bis) réglage de connexion déjà enregistré dans le navigateur (cas d'un visiteur qui a déjà utilisé Overlap sur cet hôte) :
  // il doit être ignoré, et aucune requête ne doit partir vers Supabase ni Twitch
  const sale = await ouvrir("", "réglage Supabase pré-enregistré", () => {
    localStorage.setItem("to2-cfg", JSON.stringify({ mode: "cloud", sbUrl: "https://abcdefghij.supabase.co", sbKey: "cle-factice", sbCode: "x", clientId: "id", token: "jeton", chans: ["etoiles"] }))
    localStorage.setItem("to2-landing-seen", "1")
  })
  await sale.waitForFunction(() => document.querySelectorAll("svg.mapsvg g.mapn").length >= 3, null, { timeout: DELAI })
    .catch(() => echecsA.push("réglage pré-enregistré : la Carte ne s'affiche plus"))
  await sale.waitForTimeout(3000) // laisse partir une éventuelle synchro (la vraie démarre tout de suite)
  await sale.context().close()

  await page.waitForTimeout(1500)
  await page.context().close()

  // ---- bilan (a), (b), (c)
  const manque = ["Carte", "Vue d'ensemble", "Par chaîne"].filter((p) => !pagesVues.includes(p))
  const consoleErr = erreurs
  const parPage = {}
  for (const e of erreurs) { const k = e.split(" : ")[0]; parPage[k] = (parPage[k] ?? 0) + 1 }
  const detail = Object.entries(parPage).map(([k, n]) => `${k} = ${n}`).join(", ")
  const exemples = [...new Set(erreurs.map((e) => e.split(" : ").slice(1).join(" : ").slice(0, 90)))].slice(0, 3)
  noter("(a) pages et console", !manque.length && !consoleErr.length && !echecsA.length ? "réussi" : "échoué",
    `pages ouvertes : ${pagesVues.join(", ")} ; erreurs console/exceptions : ${consoleErr.length}${consoleErr.length ? " [par page : " + detail + " ; ex. " + exemples.join(" | ") + "]" : ""}${echecsA.length ? " ; défauts : " + echecsA.join(" ; ") : ""} ; aperçu Par chaîne : « ${chaine.slice(0, 90)} »`)
  const hotes = [...new Set(requetes.map((r) => new URL(r.split(" ").at(-1)).host))]
  noter("(b) réseau", externes.length === 0 && requetes.length > 0 ? "réussi" : "échoué",
    `${requetes.length} requête(s) au total, hôtes vus : ${hotes.join(", ")} ; requêtes externes : ${externes.length}${externes.length ? " : " + externes.slice(0, 5).join(" | ") : ""}`)
  const cOk = !nav.includes("Réglages") && !motsConnexion.length && !champs.length && !boutons.length && !arrivee.accueil && /demo=map/.test(arrivee.url)
  noter("(c) connexion et Réglages absents", cOk && !liens.some((l) => /ACCUEIL|TEXTE/.test(l)) && !echecsA.some((e) => e.startsWith("lien")) ? "réussi" : "échoué",
    `navigation : [${nav.join(", ")}] ; textes de connexion trouvés : ${motsConnexion.length ? motsConnexion.join(", ") : "aucun"} ; champs de connexion : ${champs.length || "aucun"} ; boutons Démarrer/Arrêter l'écoute visibles : ${boutons.length || "aucun"} ; accueil à l'arrivée : ${arrivee.accueil} ; liens directs : ${liens.join(" ; ")}`)
} catch (e) {
  noter("(a/b/c) exécution", "échoué", e.message)
} finally {
  await fermer()
  clearTimeout(gardeFou)
}

// ---- (d) et (e) : bundles
const fv = path.join(VITRINE, "index.html")
const fn = path.join(NORMAL, "index.html")
const tv = fs.statSync(fv).size
if (!fs.existsSync(fn)) {
  noter("(d) build normal sans démo", "non vérifié", "dist/index.html absent : relance avec --build")
  noter("(e) poids", "non vérifié", `vitrine ${mo(tv)} ; build normal absent`)
} else {
  const normal = fs.readFileSync(fn, "utf8")
  const vitrine = fs.readFileSync(fv, "utf8")
  const dansNormal = MARQUEURS_DEMO.filter((m) => normal.includes(m))
  const dansVitrine = MARQUEURS_DEMO.filter((m) => vitrine.includes(m))
  noter("(d) build normal sans démo", !dansNormal.length && dansVitrine.length === MARQUEURS_DEMO.length ? "réussi" : "échoué",
    `marqueurs de demo.ts dans le build normal : ${dansNormal.length ? dansNormal.join(", ") : "aucun"} ; dans la vitrine : ${dansVitrine.length}/${MARQUEURS_DEMO.length}`)
  const tn = Buffer.byteLength(normal)
  noter("(e) poids", "réussi", `vitrine ${mo(tv)} ; build normal ${mo(tn)} ; écart ${tv - tn >= 0 ? "+" : ""}${tv - tn} octets (${(((tv - tn) / tn) * 100).toFixed(1)} %)`)
}

const echec = resultats.some((r) => r.etat === "échoué")
console.log(echec ? "\nVitrine : ÉCHEC" : "\nVitrine : critères vérifiés réussis")
process.exitCode = echec ? 1 : 0
