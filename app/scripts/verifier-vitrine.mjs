// Contrôle go/no-go de la vitrine publique (`npm run verifier:vitrine`, après `npm run build:vitrine`).
// Sert dist-vitrine/ en HTTP local (serveur Node minimal, port libre), l'ouvre avec le Chrome installé (playwright-core, comme
// scripts/fumee.mjs) et vérifie : (a) les pages se chargent sans erreur console, (b) aucune requête hors de l'hôte local,
// (c) ni écran de connexion ni Réglages, (d) le build normal n'embarque pas la démo, (e) le poids des deux builds,
// (f) liste noire (vrais noms, jeux, emotes, liens et marques de Twitch, Supabase) absente du texte rendu et des liens de chaque page,
// (g) bandeau « démo » sur chaque page et panneau « À propos » ouvert et fermé au clavier, (h) chaque chaîne du sélecteur de Par chaîne
// s'ouvre sans erreur console ni NaN, et ce sélecteur nomme les mêmes chaînes que la Carte.
// Option --captures <dossier> : enregistre des captures PNG (1440×900 et 390×844) de la Carte, de la Vue d'ensemble, de Par chaîne et des Rosters,
// sans puis avec le panneau « À propos » ouvert.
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
const MARQUEURS_DEMO = ["voisine_demo_", "Roster de démo", "chaine_demo_", "pulsar_fm"]

// Liste noire (f) : rien de tout cela ne doit être visible dans la vitrine. Noms de vrais streamers (y compris ceux qu'on a retirés « par
// prudence »), jeux et emotes réels, liens et marques de Twitch, outil de base de données. Le mot « Twitch » seul n'y est pas : le bandeau
// et le panneau « À propos » le disent exprès (« aucune donnée de Twitch », « pas affilié à Twitch ») ; ses autres emplois sont listés à part.
const LISTE_NOIRE = [
  /\b(etoiles|xari|gotaga|kamet0|zeratorr?|mynthos|jbzz|ponce|antoinedaniel|domingo|sardoche|rivenzi|mirabelle_?tv?|zorvan|velvetfox|nopalgames|maghla|lunaestra|orionlive|sablier|tidou|aurore_gg)\b/i,
  /\b(Teamfight|Just Chatting|VALORANT|League of Legends|Minecraft|Elden Ring|Hearthstone|Pok[ée]mon|Fortnite|Hades|Counter-Strike|Balatro|Slay the Spire)\b/i,
  /\b(PogChamp|KEKW|LUL|Kappa|OMEGALUL|catJAM|monkaS)\b/,
  /Réglages|collecteur|ta propre base|Source des données|Les pseudos sont remplacés/i,
  /twitch\.tv|jtvnw|ttvnw|twitchcdn|7tv\.app|supabase|Ouvrir sur Twitch|justinfan|Client[- ]?ID|twitchClient/i,
]
const noire = (t) => { for (const r of LISTE_NOIRE) { const m = String(t).match(r); if (m) return m[0] } return null }
const CAPTURES = process.argv.includes("--captures") ? path.resolve(process.argv[process.argv.indexOf("--captures") + 1] ?? "captures-vitrine") : null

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

async function ouvrir(requete, nom, avant, opts = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "fr-FR", ...opts })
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
  // sous 1024 px, la navigation est un tiroir : on l'ouvre d'abord
  const menu = page.getByRole("button", { name: "Ouvrir la navigation" })
  if (await menu.isVisible()) await menu.click()
  await page.locator("aside[aria-label='Navigation']").getByRole("button", { name: libelle, exact: true }).click()
  await page.waitForFunction((t) => document.querySelector("header h1")?.textContent === t, titreAttendu, { timeout: DELAI })
}

async function prendreCaptures() {
  fs.mkdirSync(CAPTURES, { recursive: true })
  for (const [suffixe, viewport, mobile] of [["1440", { width: 1440, height: 900 }, false], ["390", { width: 390, height: 844 }, true]]) {
    const p = await ouvrir("", `capture ${suffixe}`, undefined, { viewport, ...(mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) })
    await p.waitForFunction(() => document.querySelectorAll("svg.mapsvg g.mapn").length >= 3, null, { timeout: DELAI })
    for (const [slug, lib] of [["carte", "Carte"], ["vue-ensemble", "Vue d'ensemble"], ["par-chaine", "Par chaîne"], ["rosters", "Rosters"]]) {
      await allerA(p, lib, lib)
      await p.waitForTimeout(lib === "Carte" ? 3000 : 1800)
      await p.screenshot({ path: path.join(CAPTURES, `${slug}-${suffixe}.png`) })
      await p.locator("[data-vitrine-bandeau] button").click()
      await p.getByRole("dialog").waitFor({ state: "visible" })
      await p.waitForTimeout(400)
      await p.screenshot({ path: path.join(CAPTURES, `${slug}-${suffixe}-apropos.png`) })
      await p.keyboard.press("Escape")
      await p.getByRole("dialog").waitFor({ state: "hidden" })
    }
    await p.context().close()
  }
  console.log(`captures enregistrées dans ${CAPTURES}`)
}
const echecsA = []
let chainesSel = [], carteNoms = [], audNoms = []
const echecsF = [] // liste noire
const echecsG = [] // bandeau et panneau
const mentionsTwitch = [] // information : emplois du mot « Twitch » dans le texte rendu (hors bandeau et panneau)
const pagesVues = []
/** Un « NaN » ou « Infinity » affiché à l'écran est un défaut visible, même sans erreur console. */
async function sansNaN(page, nom) {
  const t = await page.evaluate(() => document.querySelector("main").innerText)
  const m = t.match(/.{0,30}\b(NaN|Infinity)\b.{0,20}/)
  if (m) echecsA.push(`${nom} : « ${m[0].replace(/\s+/g, " ").trim()} » affiché à l'écran`)
  await controlerPage(page, nom)
}
/** (f) liste noire dans le texte rendu et les attributs visibles ; (g) bandeau présent et visible ; information : emplois de « Twitch ». */
async function controlerPage(page, nom) {
  const r = await page.evaluate(() => {
    const visible = (e) => e.checkVisibility?.() ?? true
    const texte = [document.body.innerText, ...[...document.querySelectorAll("svg text")].map((x) => x.textContent)].join("\n")
    // une image intégrée à la page n'est pas une adresse : le hasard de son base64 peut contenir « jtvnw » (2.8.0)
    const adresse = (v) => v?.replace(/^(data:image\/[\w+.-]+;base64,).*$/s, "$1…")
    const attrs = []
    for (const e of document.querySelectorAll("[href],[src],[title],[aria-label],[alt],[placeholder],[data-open],[data-chat],[data-clip],[data-goto]")) {
      if (!visible(e)) continue
      for (const n of ["href", "src", "title", "aria-label", "alt", "placeholder", "data-open", "data-chat", "data-clip", "data-goto"]) { const v = adresse(e.getAttribute(n)); if (v) attrs.push(n + "=" + v) }
    }
    // tout lien ou image du DOM (même caché) vers Twitch ou son CDN
    const liens = [...document.querySelectorAll("[href],[src]")].map((e) => adresse(e.getAttribute("href") ?? e.getAttribute("src"))).filter((v) => /twitch|jtvnw|ttvnw/i.test(v ?? ""))
    const ban = document.querySelector("[data-vitrine-bandeau]")
    const b = ban?.getBoundingClientRect()
    const main = document.querySelector("main").innerText + "\n" + (document.querySelector("aside[aria-label='Navigation']")?.innerText ?? "")
    return { texte, attrs, liens, bandeau: ban ? { visible: visible(ban) && b.width > 100 && b.height > 10, texte: ban.innerText.replace(/\s+/g, " ").trim() } : null, main }
  })
  for (const t of r.texte.split("\n")) { const m = noire(t); if (m) echecsF.push(`${nom} : « ${m} » dans le texte « ${t.trim().slice(0, 70)} »`) }
  for (const a of r.attrs) { const m = noire(a); if (m) { echecsF.push(`${nom} : « ${m} » dans l'attribut ${a.slice(0, 80)}`); break } }
  if (r.liens.length) echecsF.push(`${nom} : lien ou image vers Twitch dans le DOM : ${r.liens.slice(0, 2).join(", ")}`)
  if (!r.bandeau?.visible || !/Démo : données fictives, aucune donnée de Twitch/.test(r.bandeau.texte)) echecsG.push(`${nom} : bandeau absent ou invisible`)
  const emplois = [...r.main.matchAll(/.{0,45}\bTwitch\b.{0,25}/g)].map((m) => m[0].replace(/\s+/g, " ").trim())
  if (emplois.length) mentionsTwitch.push({ nom, n: emplois.length, ex: emplois.slice(0, 2) })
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
    await page.waitForTimeout(1200) // le temps que l'ancien code envoie ses données
    await sansNaN(page, lib)
  }

  // ---- (g) panneau « À propos de cette démo » : ouvert et fermé au clavier
  courante = "panneau À propos"
  const declencheur = page.locator("[data-vitrine-bandeau] button")
  await declencheur.focus()
  await page.keyboard.press("Enter")
  const dlg = page.getByRole("dialog", { name: "À propos de cette démo" })
  await dlg.waitFor({ state: "visible", timeout: DELAI })
  const dTexte = await dlg.innerText()
  const dedans = () => page.evaluate(() => !!document.activeElement?.closest("[role=dialog]"))
  const focusEntre = await dedans()
  let focusPiege = true
  for (let i = 0; i < 8; i++) { await page.keyboard.press("Tab"); if (!(await dedans())) focusPiege = false }
  const dStruct = await dlg.evaluate((n) => ({ liens: n.querySelectorAll("a[href]").length, champs: n.querySelectorAll("input,textarea,select,form").length }))
  await page.keyboard.press("Escape")
  await dlg.waitFor({ state: "hidden", timeout: DELAI })
  const focusRendu = await page.evaluate(() => (document.activeElement?.textContent ?? "").includes("À propos de cette démo"))
  const attendus = [[/observatoire/i, "observatoire"], [/inventé|fictif/i, "données inventées"], [/ressemblance[^.]*fortuite/i, "ressemblance fortuite"], [/pas affilié à Twitch/, "pas affilié"], [/pas approuvé par Twitch/, "pas approuvé"],
    [/aucune donnée personnelle/, "aucune donnée personnelle"], [/aucun formulaire/, "aucun formulaire"], [/aucun cookie/, "aucun cookie"]]
  const dManque = attendus.filter(([r]) => !r.test(dTexte)).map(([, n]) => n)
  const dMesure = /mesure|audience de ce site|fréquentation|statistique|analytics|visiteur/i.test(dTexte)
  if (!focusEntre) echecsG.push("panneau : le focus n'entre pas dans le dialogue à l'ouverture au clavier")
  if (!focusPiege) echecsG.push("panneau : Tab sort du dialogue")
  if (!focusRendu) echecsG.push("panneau : le focus ne revient pas au bouton après Échap")
  if (dManque.length) echecsG.push("panneau : phrases manquantes : " + dManque.join(", "))
  if (dMesure) echecsG.push("panneau : parle de mesure d'audience (réservé au lot V2)")
  if (dStruct.liens || dStruct.champs) echecsG.push(`panneau : appel à l'action (liens ${dStruct.liens}, champs ${dStruct.champs})`)
  const dtitre = await page.evaluate(() => document.title)

  // ---- (h) Par chaîne : chaque chaîne du sélecteur, et mêmes chaînes que la Carte
  await allerA(page, "Par chaîne", "Par chaîne")
  const liste = async () => { await page.getByRole("button", { name: /Changer de chaîne/ }).first().click(); await page.locator("[role=option][data-open]").first().waitFor({ timeout: DELAI }) }
  await liste()
  chainesSel = await page.$$eval("[role=option][data-open]", (o) => o.map((x) => x.getAttribute("data-open")))
  await page.keyboard.press("Escape")
  for (const l of chainesSel) {
    courante = `Par chaîne/${l}`
    await liste()
    await page.locator(`[role=option][data-open="${l}"]`).click()
    await page.waitForFunction((x) => document.querySelector("button[aria-label^='Changer de chaîne']")?.getAttribute("aria-label")?.includes(x), l, { timeout: DELAI })
      .catch(() => echecsA.push(`Par chaîne : la chaîne ${l} ne s'affiche pas`))
    await page.waitForTimeout(700)
    const longueur = await page.evaluate(() => document.querySelector("main").innerText.length)
    if (longueur < 400) echecsA.push(`Par chaîne/${l} : page vide`)
    await sansNaN(page, `Par chaîne/${l}`)
  }
  await allerA(page, "Carte", "Carte")
  await page.waitForFunction(() => document.querySelectorAll("svg.mapsvg g.mapn").length >= 3, null, { timeout: DELAI })
  carteNoms = await page.$$eval("svg.mapsvg text.mapl", (t) => [...new Set(t.map((x) => x.textContent.trim()))])
  await allerA(page, "Audiences", "Audiences")
  await page.waitForTimeout(1500)
  const audTexte = await page.evaluate(() => document.querySelector("main").innerText)
  audNoms = chainesSel.filter((l) => audTexte.includes(l))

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
  if (CAPTURES) await prendreCaptures()

  // ---- bilan (a), (b), (c)
  const manque = ["Carte", "Vue d'ensemble", "Par chaîne"].filter((p) => !pagesVues.includes(p))
  const consoleErr = erreurs
  const parPage = {}
  for (const e of erreurs) { const k = e.split(" : ")[0]; parPage[k] = (parPage[k] ?? 0) + 1 }
  const detail = Object.entries(parPage).map(([k, n]) => `${k} = ${n}`).join(", ")
  const exemples = [...new Set(erreurs.map((e) => e.split(" : ").slice(1).join(" : ").slice(0, 90)))].slice(0, 3)
  noter("(a) pages et console", !manque.length && !consoleErr.length && !echecsA.length ? "réussi" : "échoué",
    `pages ouvertes : ${pagesVues.join(", ")} ; erreurs console/exceptions : ${consoleErr.length}${consoleErr.length ? " [par page : " + detail + " ; ex. " + exemples.join(" | ") + "]" : ""}${echecsA.length ? " ; défauts : " + echecsA.join(" ; ") : ""} ; aperçu Par chaîne : « ${chaine.slice(0, 90)} »`)
  // la Carte ne place par défaut que les chaînes en direct (8 sur 12) : elles doivent toutes être dans le sélecteur
  const memes = carteNoms.length >= 8 && carteNoms.every((l) => chainesSel.includes(l))
  noter("(f) liste noire absente", !echecsF.length ? "réussi" : "échoué",
    `${pagesVues.length + chainesSel.length} affichages contrôlés (texte rendu, svg, liens, titres, aria-label, alt) ; trouvés : ${echecsF.length ? echecsF.slice(0, 6).join(" | ") : "aucun"}`)
  noter("(g) bandeau et panneau", !echecsG.length ? "réussi" : "échoué",
    `bandeau présent sur chaque page ; panneau ouvert à Entrée, focus gardé dans le dialogue (Tab ×8), fermé à Échap, focus rendu au bouton ; ${echecsG.length ? echecsG.join(" | ") : "phrases attendues toutes présentes, aucun lien ni champ, aucune mention de mesure"}`)
  noter("(h) chaque chaîne de Par chaîne", chainesSel.length >= 12 && !erreurs.some((x) => x.includes("Par chaîne/")) && !echecsA.some((x) => x.startsWith("Par chaîne")) && memes && audNoms.length >= 8 ? "réussi" : "échoué",
    `${chainesSel.length} chaînes ouvertes une à une (${chainesSel.join(", ")}) ; erreurs console pendant ces ouvertures : ${erreurs.filter((x) => x.includes("Par chaîne/")).length} ; toutes les chaînes de la Carte (${carteNoms.length}, celles en direct) sont dans le sélecteur : ${memes} ; Audiences en nomme ${audNoms.length}/${chainesSel.length}`)
  if (mentionsTwitch.length) console.log(`information : le mot « Twitch » apparaît dans le texte rendu (hors bandeau et panneau) : ${mentionsTwitch.map((m) => `${m.nom} ${m.n}`).slice(0, 14).join(", ")} `)
  if (mentionsTwitch.length) console.log(`  emplois distincts : ${[...new Set(mentionsTwitch.flatMap((m) => m.ex))].slice(0, 8).map((x) => `« ${x} »`).join(" ; ")}`)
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
  // (f, bundle) occurrences de la liste noire dans le code de la vitrine : rapportées, jamais comptées comme échec (code non affiché)
  const parTerme = new Map()
  for (const r of LISTE_NOIRE) for (const m of vitrine.matchAll(new RegExp(r.source, r.flags.includes("g") ? r.flags : r.flags + "g"))) { const k = m[0].toLowerCase(); parTerme.set(k, (parTerme.get(k) ?? 0) + 1) }
  noter("(f, bundle) liste noire dans dist-vitrine/index.html", "information",
    parTerme.size ? [...parTerme].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ×${n}`).join(", ") : "aucune occurrence")
  const tn = Buffer.byteLength(normal)
  noter("(e) poids", "réussi", `vitrine ${mo(tv)} ; build normal ${mo(tn)} ; écart ${tv - tn >= 0 ? "+" : ""}${tv - tn} octets (${(((tv - tn) / tn) * 100).toFixed(1)} %)`)
}

const echec = resultats.some((r) => r.etat === "échoué")
console.log(echec ? "\nVitrine : ÉCHEC" : "\nVitrine : critères vérifiés réussis")
process.exitCode = echec ? 1 : 0
