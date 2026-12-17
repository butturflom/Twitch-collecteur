// Référence de non-régression OPT-T1 (17/12/2026) : captures et mesures du tableau de bord AVANT la refonte « Playful Intelligence ».
// Lancement, depuis la racine, après `npm install` dans app/ : `node scripts/reference-t1.mjs [dossier de sortie]`
// (défaut : reference-t1/ à la racine, non versionné). Le script vit hors de app/ : il ne change pas le tableau de bord.
// Comme scripts/fumee.mjs : serveur Vite local en mode démo (jeu de données 100 % fictif de src/dev/demo.ts), Chrome installé
// piloté par playwright-core (aucun navigateur téléchargé, aucune dépendance ajoutée), tout accès réseau hors de ce serveur refusé :
// ni Supabase ni Twitch. Ne modifie aucun fichier du dépôt hors du dossier de sortie. Ne corrige rien : il relève.
// Sorties : captures PNG (desktop 1440×1000, mobile 390×844), mesures.json (console, temps, mémoire, contraste, clavier, débordements).
import fs from "node:fs"
import net from "node:net"
import path from "node:path"
import { createRequire } from "node:module"
import { pathToFileURL } from "node:url"

// vite et playwright-core sont ceux de app/node_modules (aucune dépendance ajoutée à la racine)
const RACINE = path.resolve(import.meta.dirname, "..", "app")
const exiger = createRequire(path.join(RACINE, "package.json"))
const { createServer } = await import(pathToFileURL(exiger.resolve("vite")).href)
const { chromium } = exiger("playwright-core")
const SORTIE = path.resolve(process.argv[2] ?? path.join(RACINE, "..", "reference-t1"))
const DELAI = 30_000
fs.mkdirSync(path.join(SORTIE, "captures"), { recursive: true })

const VUES = { desktop: { viewport: { width: 1440, height: 1000 } }, mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } }
// Les neuf pages : [identifiant de démo, titre attendu dans le h1]
const PAGES = [["map", "Carte"], ["audiences", "Audiences"], ["rosters", "Rosters"], ["game", "Par jeu"], ["channel", "Par chaîne"], ["chat", "Chat"], ["clip", "Clip"], ["overview", "Vue d'ensemble"], ["settings", "Réglages"]]
// États prévus par la démo (src/dev/demo.ts) : chargement, vide, erreur, lent, hors ligne
const ETATS = [
  ["overview-direct-chargement", "?demo=overview&direct=chargement", "Vue d'ensemble"],
  ["overview-activite-vide", "?demo=overview&activite=vide&direct=vide", "Vue d'ensemble"],
  ["overview-direct-arret", "?demo=overview&direct=arret", "Vue d'ensemble"],
  ["overview-activite-partiel", "?demo=overview&activite=partiel", "Vue d'ensemble"],
  ["audiences-vide", "?demo=audiences&aud=vide", "Audiences"],
  ["audiences-calme", "?demo=audiences&aud=calme", "Audiences"],
  ["channel-echanges-erreur", "?demo=channel&echanges=erreur&bilan=erreur", "Par chaîne"],
  ["channel-echanges-vide", "?demo=channel&echanges=vide&bilan=vide&live=aucun", "Par chaîne"],
  ["channel-bilan-refus", "?demo=channel&bilan=refus&lives=non", "Par chaîne"],
  ["map-faits-erreur", "?demo=map&faits=erreur&constellation=erreur", "Carte"],
  ["map-faits-vide", "?demo=map&faits=vide&constellation=vide", "Carte"],
  ["map-dense", "?demo=map&dense", "Carte"],
  ["overview-beaucoup", "?demo=overview&beaucoup", "Vue d'ensemble"],
]

// Vrais noms de chaînes (même liste que scripts/verifier-vitrine.mjs, partie « vrais noms ») : la démo en affiche encore
// quelques-uns (défaut de cfg.chans dans legacy.js). Une capture qui en montre un est marquée « non exportable ».
const VRAIS_NOMS = /\b(etoiles|xari|gotaga|kamet0|zeratorr?|mynthos|jbzz|ponce|antoinedaniel|domingo|sardoche|rivenzi|mirabelle_?tv?|zorvan|velvetfox|nopalgames|maghla|lunaestra|orionlive|sablier|tidou|aurore_gg)\b/gi
const vraisNoms = (page) => page.evaluate((src) => {
  const re = new RegExp(src, "gi")
  const t = document.body.innerText + " " + [...document.querySelectorAll("[alt],[title],[aria-label]")].map((e) => [e.getAttribute("alt"), e.getAttribute("title"), e.getAttribute("aria-label")].join(" ")).join(" ")
  return [...new Set((t.match(re) ?? []).map((x) => x.toLowerCase()))]
}, VRAIS_NOMS.source)

const mesures = { date: new Date().toISOString(), chrome: null, pages: [], etats: [], interactions: [], performances: {}, erreursGlobales: [] }
let browser, server

const portLibre = () => new Promise((ok, ko) => { const s = net.createServer().once("error", ko); s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => ok(port)) }) })

async function demarrer() {
  const port = await portLibre()
  server = await createServer({ root: RACINE, logLevel: "error", envDir: false, cacheDir: path.join(RACINE, "node_modules", ".vite-reference"), server: { host: "127.0.0.1", port, strictPort: true, watch: null } })
  await server.listen()
  const base = `http://127.0.0.1:${port}`
  try { browser = await chromium.launch({ channel: "chrome", headless: true }) } catch { browser = await chromium.launch({ headless: true }) }
  mesures.chrome = browser.version()
  return base
}

async function ouvrir(base, requete, vue, journal) {
  const context = await browser.newContext({ ...VUES[vue], locale: "fr-FR", timezoneId: "Europe/Paris", acceptDownloads: true })
  context.setDefaultTimeout(DELAI)
  const externes = []
  await context.route("**/*", (r) => { const u = r.request().url(); if (u.startsWith(base + "/") || /^(data|blob):/.test(u)) return r.continue(); externes.push(u.slice(0, 120)); return r.abort() })
  const page = await context.newPage()
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") journal.push(`${m.type()} : ${m.text().slice(0, 240)}`) })
  page.on("pageerror", (e) => journal.push(`exception : ${e.message.slice(0, 240)}`))
  const t0 = Date.now()
  await page.goto(`${base}/${requete}`, { timeout: DELAI, waitUntil: "load" })
  return { context, page, externes, t0 }
}

const attendreTitre = (page, t) => page.waitForFunction((x) => document.querySelector("header h1")?.textContent?.trim() === x, t, { timeout: DELAI })
const repos = (page, ms = 1500) => page.waitForTimeout(ms)

/** Contraste WCAG des textes visibles : couleur calculée contre le premier fond opaque des ancêtres (approximation : fonds en
 *  dégradé, image ou verre ignorés, donc signalés « fond non uni » et non jugés). */
const contraste = (page) => page.evaluate(() => {
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
  const rgba = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p[3] ?? 1] }
  const melange = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3]))
  const res = { juges: 0, sous45: 0, sous3: 0, nonUni: 0, exemples: [] }
  const vus = new Set()
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let t = w.nextNode(); t; t = w.nextNode()) {
    const el = t.parentElement
    if (!t.data.trim() || vus.has(el) || el.closest("script,style,svg")) continue
    vus.add(el)
    const r = el.getBoundingClientRect()
    if (!r.width || !r.height || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
    const cs = getComputedStyle(el)
    let fg = rgba(cs.color); if (!fg) continue
    let fond = null, nonUni = false
    for (let a = el; a; a = a.parentElement) {
      const s = getComputedStyle(a)
      if (s.backgroundImage !== "none" || s.backdropFilter !== "none" && s.backdropFilter) { nonUni = true; break }
      const b = rgba(s.backgroundColor)
      if (b && b[3] > 0) { fond = fond ? melange(fond, b) : b; if (b[3] >= 1) break }
    }
    if (nonUni) { res.nonUni++; continue }
    const bg = fond ? (fond.length === 4 && fond[3] < 1 ? melange(fond, [0, 0, 0, 1]) : fond) : [0, 0, 0]
    const c = melange(fg, [...bg, 1])
    const L1 = lum(c), L2 = lum(bg), ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05)
    const taille = parseFloat(cs.fontSize), gras = Number(cs.fontWeight) >= 700
    const grand = taille >= 24 || (gras && taille >= 18.66)
    res.juges++
    if (ratio < 4.5 && !grand) { res.sous45++; if (res.exemples.length < 8) res.exemples.push(`${ratio.toFixed(2)} « ${t.data.trim().slice(0, 40)} » ${taille}px`) }
    if (ratio < 3) res.sous3++
  }
  return res
})

/** Clavier : 25 tabulations, élément atteint, focus visible (contour ou ombre), lien d'évitement en premier. */
async function clavier(page) {
  const vus = []
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press("Tab")
    vus.push(await page.evaluate(() => {
      const e = document.activeElement; if (!e || e === document.body) return null
      const s = getComputedStyle(e)
      const visible = (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== "none"
      return { nom: (e.getAttribute("aria-label") || e.textContent || e.tagName).trim().slice(0, 40), visible }
    }))
  }
  const atteints = vus.filter(Boolean)
  return { tabulations: 25, atteints: atteints.length, sansFocusVisible: atteints.filter((x) => !x.visible).length, premier: atteints[0]?.nom ?? null, exemplesSansFocus: [...new Set(atteints.filter((x) => !x.visible).map((x) => x.nom))].slice(0, 6) }
}

const debordement = (page) => page.evaluate(() => ({ largeurPage: document.documentElement.scrollWidth, largeurVue: innerWidth, deborde: document.documentElement.scrollWidth > innerWidth + 1 }))
const memoire = (page) => page.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576 * 10) / 10 : null)

async function capturer(page, nom) {
  const noms = await vraisNoms(page).catch(() => [])
  ;(mesures.vraisNoms ??= {})[nom] = noms
  const f = path.join(SORTIE, "captures", `${nom}.png`)
  await page.screenshot({ path: f, fullPage: true, timeout: DELAI }).catch(async () => page.screenshot({ path: f, timeout: DELAI }))
  return path.relative(SORTIE, f)
}

async function pages(base) {
  for (const vue of Object.keys(VUES)) for (const [id, titre] of PAGES) {
    const journal = []
    const r = { page: titre, vue, statut: "réussi", capture: null }
    try {
      const { context, page, externes, t0 } = await ouvrir(base, `?demo=${id}`, vue, journal)
      await attendreTitre(page, titre)
      if (id === "map") await page.waitForFunction(() => document.querySelectorAll("svg.mapsvg g.mapn").length >= 3, null, { timeout: DELAI })
      r.msJusquAuTitre = Date.now() - t0
      await repos(page)
      r.capture = await capturer(page, `page-${id}-${vue}`)
      r.memoireMo = await memoire(page)
      r.debordement = await debordement(page)
      r.contraste = await contraste(page)
      if (vue === "desktop") r.clavier = await clavier(page)
      r.requetesExternesBloquees = externes.length
      await context.close()
    } catch (e) { r.statut = "échoué"; r.erreur = e.message.slice(0, 200) }
    r.console = journal
    mesures.pages.push(r)
    console.log(`${r.statut.padEnd(7)} page ${titre} (${vue})${r.erreur ? " : " + r.erreur : ""}`)
  }
}

async function etats(base) {
  for (const [nom, requete, titre] of ETATS) for (const vue of ["desktop", "mobile"]) {
    const journal = []
    const r = { etat: nom, vue, requete, statut: "réussi" }
    try {
      const { context, page } = await ouvrir(base, requete, vue, journal)
      await attendreTitre(page, titre)
      // les échanges et le bilan des raids sont dans l'onglet « Lives et raids » de Par chaîne
      if (nom.startsWith("channel-")) await page.getByRole("tab", { name: "Lives et raids" }).first().click().catch(() => {})
      await repos(page, nom.includes("chargement") ? 300 : 2000)
      r.capture = await capturer(page, `etat-${nom}-${vue}`)
      await context.close()
    } catch (e) { r.statut = "échoué"; r.erreur = e.message.slice(0, 200) }
    r.console = journal
    mesures.etats.push(r)
    console.log(`${r.statut.padEnd(7)} état ${nom} (${vue})`)
  }
}

/** Interactions principales : chaque étape est indépendante ; un échec est noté, jamais corrigé. */
async function interaction(base, nom, requete, titre, faire, vue = "desktop") {
  const journal = []
  const r = { interaction: nom, vue, statut: "réussi" }
  let ctx
  try {
    const { context, page } = await ouvrir(base, requete, vue, journal); ctx = context
    await attendreTitre(page, titre)
    await repos(page)
    r.detail = await faire(page)
    r.capture = await capturer(page, `interaction-${nom}-${vue}`)
  } catch (e) { r.statut = "échoué"; r.erreur = e.message.split("\n")[0].slice(0, 200) }
  await ctx?.close().catch(() => {})
  r.console = journal
  mesures.interactions.push(r)
  console.log(`${r.statut.padEnd(7)} interaction ${nom} (${vue})${r.erreur ? " : " + r.erreur : ""}`)
}

const bouton = (page, nom) => page.getByRole("button", { name: nom }).first()

async function interactions(base) {
  await interaction(base, "navigation-menu-mobile", "?demo=overview", "Vue d'ensemble", async (p) => { await bouton(p, "Ouvrir la navigation").click(); await p.locator("aside[aria-label='Navigation']").waitFor(); return "menu ouvert" }, "mobile")
  await interaction(base, "navigation-laterale", "?demo=overview", "Vue d'ensemble", async (p) => {
    const vus = []
    for (const [, t] of PAGES) { await p.locator("aside[aria-label='Navigation']").getByRole("button", { name: t, exact: true }).click(); await attendreTitre(p, t); vus.push(t) }
    return `pages atteintes par la navigation : ${vus.join(", ")}`
  })
  await interaction(base, "carte-fiche-planete", "?demo=map", "Carte", async (p) => {
    await p.waitForFunction(() => document.querySelectorAll("svg.mapsvg g.mapn").length >= 3)
    await p.locator("svg.mapsvg g.mapn").first().click({ force: true }); await repos(p, 1200)
    return await p.evaluate(() => document.querySelector("[aria-label='Fermer la fiche']") ? "fiche ouverte" : "fiche non détectée")
  })
  await interaction(base, "carte-menu", "?demo=map", "Carte", async (p) => { await bouton(p, /Menu de la carte/).click(); await repos(p, 800); return "menu de la Carte ouvert" })
  await interaction(base, "carte-legende", "?demo=map", "Carte", async (p) => { await bouton(p, /Ce que montre la carte|Légende/).click(); await repos(p, 800); return "légende ouverte" })
  await interaction(base, "carte-partager", "?demo=map", "Carte", async (p) => { await bouton(p, /Partager/).click(); await p.getByRole("dialog").first().waitFor(); await repos(p, 1500); return "fenêtre « Partager cette vue » ouverte" })
  await interaction(base, "carte-faits-marquants", "?demo=map", "Carte", async (p) => { await bouton(p, /Fait suivant/).click(); await repos(p, 600); return "fait suivant affiché" })
  await interaction(base, "chaine-selecteur", "?demo=channel", "Par chaîne", async (p) => { await bouton(p, /Changer de chaîne/).click(); await p.locator("[role=option][data-open]").first().waitFor(); return `${await p.locator("[role=option][data-open]").count()} chaînes proposées` })
  await interaction(base, "migrations-journee-precedente", "?demo=audiences", "Audiences", async (p) => { await bouton(p, /Journée précédente/).click(); await repos(p, 1000); return await p.locator("[aria-label='Journée affichée']").first().innerText().catch(() => "journée non lue") })
  await interaction(base, "carte-zoom-globe", "?demo=map", "Carte", async (p) => { await bouton(p, /^Zoomer/).click(); await repos(p, 500); await bouton(p, /Mode Globe/).click(); await repos(p, 1500); return "zoom puis mode Globe" })
  await interaction(base, "filtres-periode", "?demo=overview", "Vue d'ensemble", async (p) => { const b = p.getByRole("tab", { name: /7 jours/ }).first(); await (await b.count() ? b : bouton(p, /7 jours/)).click(); await repos(p, 1200); return "période 7 jours choisie" })
  await interaction(base, "reglages-filtre-chaines", "?demo=settings&chaines=40", "Réglages", async (p) => { await p.getByLabel("Filtrer les chaînes suivies").first().fill("or"); await repos(p, 800); return "liste de 40 chaînes filtrée par « or »" })
  await interaction(base, "rosters-comparateur", "?demo=rosters&compare=orbitale,perseide,quasar", "Rosters", async (p) => { await repos(p, 1500); return "comparaison de trois chaînes fictives" })
  await interaction(base, "rosters-partager", "?demo=rosters", "Rosters", async (p) => { await bouton(p, /^Partager/).click(); await p.getByRole("dialog").first().waitFor(); await repos(p, 1500); return "fenêtre « Partager cette vue » ouverte" })
  for (const fmt of ["PDF", "CSV"]) await interaction(base, `rosters-export-${fmt.toLowerCase()}`, "?demo=rosters", "Rosters", async (p) => {
    const attente = p.waitForEvent("download", { timeout: 8000 }).then((d) => d.suggestedFilename()).catch(() => null)
    const popup = p.context().waitForEvent("page", { timeout: 8000 }).then((x) => x.url().slice(0, 60)).catch(() => null)
    // le PDF passe par la boîte d'impression du navigateur : on remplace print() pour la constater sans l'ouvrir
    await p.evaluate(() => { const marque = () => { window.__impression = (window.__impression ?? 0) + 1 }; window.print = marque; new MutationObserver((l) => { for (const x of l) for (const n of x.addedNodes) if (n.tagName === "IFRAME") try { n.contentWindow.print = marque } catch {} }).observe(document.body, { childList: true, subtree: true }) })
    await bouton(p, new RegExp(`^${fmt}`)).click()
    const [f, w] = await Promise.all([attente, popup])
    const imp = await p.evaluate(() => window.__impression ?? 0)
    return f ? `téléchargement proposé : ${f}` : w ? `fenêtre ouverte : ${w}` : imp ? "boîte d'impression demandée (PDF par « Enregistrer en PDF »)" : "aucun téléchargement, fenêtre ni impression détectés en 8 s"
  })
  await interaction(base, "reglages-sauvegardes", "?demo=settings", "Réglages", async (p) => { await repos(p, 800); const onglets = await p.getByRole("tab").allInnerTexts(); return `onglets des Réglages : ${onglets.join(", ")}` })
  await interaction(base, "audiences-onglets", "?demo=audiences", "Audiences", async (p) => { const o = await p.getByRole("tab").allInnerTexts(); if (o[1]) await p.getByRole("tab").nth(1).click(); await repos(p, 1200); return `onglets : ${o.join(", ")}` })
  await interaction(base, "chat-onglets", "?demo=chat", "Chat", async (p) => { const o = await p.getByRole("tab").allInnerTexts(); if (o[1]) await p.getByRole("tab").nth(1).click(); await repos(p, 1200); return `onglets : ${o.join(", ")}` })
  await interaction(base, "carte-aide", "?demo=map", "Carte", async (p) => { await bouton(p, /^Aide de la carte/).click(); await p.getByRole("dialog", { name: "Aide de la carte" }).waitFor(); await repos(p, 600); return "aide de la Carte ouverte" })
}

/** Fluidité de la Carte : images par seconde sur 4 s, avec la démo (8 planètes) puis 100 planètes. */
async function performances(base) {
  for (const n of [0, 100]) {
    const journal = []
    try {
      const { context, page } = await ouvrir(base, `?demo=map${n ? `&planetes=${n}` : ""}`, "desktop", journal)
      await page.waitForFunction(() => document.querySelectorAll("svg.mapsvg g.mapn").length >= 3, null, { timeout: DELAI })
      await repos(page, 1500)
      const ips = await page.evaluate(() => new Promise((ok) => { let k = 0; const t0 = performance.now(); const f = () => { k++; if (performance.now() - t0 < 4000) requestAnimationFrame(f); else ok(Math.round(k / ((performance.now() - t0) / 1000))) }; requestAnimationFrame(f) }))
      const planetes = await page.evaluate(() => document.querySelectorAll("svg.mapsvg g.mapn").length)
      mesures.performances[`carte-${n || "demo"}`] = { planetesDessinees: planetes, imagesParSeconde: ips, memoireMo: await memoire(page), noeudsDom: await page.evaluate(() => document.getElementsByTagName("*").length), avertissement: "Chrome sans écran, sans GPU, dans un conteneur : ordre de grandeur, pas une mesure de terrain" }
      await context.close()
    } catch (e) { mesures.performances[`carte-${n || "demo"}`] = { statut: "échoué", erreur: e.message.slice(0, 200) } }
    console.log(`mesure  Carte ${n || "démo"} : ${JSON.stringify(mesures.performances[`carte-${n || "demo"}`])}`)
  }
}

try {
  const base = await demarrer()
  const seul = process.env.REFERENCE_SEULEMENT // ex. « interactions » pour ne relancer qu'une partie
  if (!seul || seul === "pages") await pages(base)
  if (!seul || seul === "etats") await etats(base)
  if (!seul || seul === "interactions") await interactions(base)
  if (!seul || seul === "performances") await performances(base)
} catch (e) { mesures.erreursGlobales.push(e.message) }
finally {
  fs.writeFileSync(path.join(SORTIE, "mesures.json"), JSON.stringify(mesures, null, 2))
  await browser?.close().catch(() => {}); await server?.close().catch(() => {})
  console.log(`Mesures : ${path.join(SORTIE, "mesures.json")}`)
}
