// Test de fumée : les neuf pages en mode démo, la Carte et Audiences en détail (`npm run fumee`, distinct de `npm test`).
// Il démarre son propre serveur Vite (la démo n'existe pas dans le build), pilote le Chrome déjà installé
// (playwright-core, aucun navigateur téléchargé) et coupe tout accès réseau hors de ce serveur : ni Supabase ni Twitch.
// Aucune attente fixe : on attend des conditions, avec un délai maximal. Rien ne dépend d'une animation.
import net from "node:net"
import path from "node:path"
import { createServer } from "vite"
import { chromium } from "playwright-core"

const RACINE = path.resolve(import.meta.dirname, "..")
const DELAI = 30_000 // attente maximale d'une condition
const DELAI_TOTAL = 150_000 // garde-fou : au-delà, le test est abandonné
// Valeurs du jeu de démo (src/dev/demo.ts) : seedMap() met 8 chaînes en direct (les seules dessinées par défaut),
// tickerDemo() donne 5 raids. À changer avec lui.
const PLANETES = 8
const RAIDS = 5

const echecs = []
let browser, server

async function fermer() {
  await browser?.close().catch(() => {})
  await server?.close().catch(() => {})
}

const gardeFou = setTimeout(async () => {
  console.error(`ÉCHEC : test abandonné après ${DELAI_TOTAL / 1000} s.`)
  setTimeout(() => process.exit(1), 5000) // si la fermeture elle-même se bloque
  await fermer()
  process.exit(1)
}, DELAI_TOTAL)

const portLibre = () => new Promise((ok, ko) => {
  const s = net.createServer().once("error", ko)
  s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => ok(port)) })
})

async function demarrerServeur() {
  const port = await portLibre()
  server = await createServer({
    root: RACINE,
    logLevel: "error",
    envDir: false, // aucun fichier .env n'est lu
    cacheDir: path.join(RACINE, "node_modules", ".vite-fumee"), // à part du cache d'un `npm run dev` ouvert
    server: { host: "127.0.0.1", port, strictPort: true, watch: null },
  })
  await server.listen()
  return `http://127.0.0.1:${port}`
}

async function lancerChrome() {
  try {
    return await chromium.launch({ channel: "chrome", headless: true })
  } catch (e) {
    if (/is not found|executable doesn't exist/i.test(e.message))
      throw new Error("Google Chrome est introuvable sur ce poste. Le test pilote le Chrome installé (aucun navigateur n'est téléchargé) : installe Chrome puis relance `npm run fumee`.")
    throw e
  }
}

/** Ouvre une page de démo dans un profil neuf, en relevant les erreurs. */
async function ouvrir(base, requete, nom, avant) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "fr-FR" })
  context.setDefaultTimeout(DELAI)
  await context.route("**/*", (route) => (route.request().url().startsWith(base + "/") ? route.continue() : route.abort()))
  if (avant) await context.addInitScript(avant)
  const page = await context.newPage()
  page.on("pageerror", (e) => echecs.push(`${nom} : erreur JavaScript non attrapée : ${e.message}`))
  page.on("crash", () => echecs.push(`${nom} : la page a planté`))
  // React et Chrome signalent les valeurs refusées (style, attribut SVG) dans la console, sans les garder dans la page
  let signales = 0 // la Carte répète le même défaut pour chaque élément : deux exemples suffisent
  page.on("console", (m) => {
    if ((m.type() === "error" || m.type() === "warning") && /NaN|Infinity/.test(m.text()) && ++signales <= 2)
      echecs.push(`${nom} : valeur non finie signalée dans la console : ${m.text().slice(0, 200)}`)
  })
  await page.goto(`${base}/${requete}`, { timeout: DELAI })
  return page
}

/** Laisse passer quelques images (le moteur de la Carte redessine en boucle), sans en dépendre : 2 s au plus. */
const quelquesImages = (page) => page.evaluate(() => new Promise((fini) => {
  let n = 0
  const image = () => (++n >= 30 ? fini() : requestAnimationFrame(image))
  requestAnimationFrame(image)
  setTimeout(fini, 2000)
}))

/** Aucun NaN ni Infinity dans les attributs (styles compris) ni dans les textes visibles. */
async function sansValeurNonFinie(page, nom) {
  const trouves = await page.evaluate(() => {
    const re = /NaN|Infinity|∞/
    const hors = "script,style,noscript"
    const res = new Map() // un exemple par couple élément + attribut
    for (const el of document.body.querySelectorAll("*")) {
      if (el.closest(hors)) continue
      for (const a of el.attributes)
        if (re.test(a.value) && !/^(data|blob):/.test(a.value)) res.set(`<${el.localName} ${a.name}>`, a.value)
    }
    const textes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let t = textes.nextNode(); t; t = textes.nextNode()) {
      const el = t.parentElement
      if (re.test(t.data) && !el.closest(hors) && el.checkVisibility({ visibilityProperty: true }))
        res.set(`texte de <${el.localName}>`, t.data)
    }
    return [...res].map(([ou, v]) => `${ou} « ${v.trim().slice(0, 80)} »`)
  })
  if (trouves.length)
    echecs.push(`${nom} : NaN ou Infinity dans la page (${trouves.length} sorte(s)) : ${trouves.slice(0, 5).join(" ; ")}`)
}

/** Chaque planète : position et taille finies, image dans la carte, ni masquée ni transparente. */
async function planetesVisibles(page, nom) {
  const r = await page.evaluate(() => {
    const svg = document.querySelector("svg.mapsvg")
    const zone = svg.getBoundingClientRect()
    const defauts = []
    let auPremierPlan = 0, satellites = 0
    const planetes = [...svg.querySelectorAll("g.mapn")]
    for (const g of planetes) {
      const nom = g.dataset.n
      const t = g.querySelector(".pl")?.getAttribute("transform") ?? ""
      const m = t.match(/^translate\(([^ ]+) ([^ )]+)\) scale\(([^)]+)\)$/)
      const [x, y, echelle] = m ? m.slice(1).map(Number) : []
      if (!g.classList.contains("star")) satellites++
      if (![x, y, echelle].every(Number.isFinite) || echelle <= 0) { defauts.push(`${nom} : position ou taille non finie (${t || "aucune"})`); continue }
      const b = g.querySelector("image.pn-img").getBoundingClientRect()
      const cx = b.left + b.width / 2, cy = b.top + b.height / 2
      if (!(b.width >= 6 && b.height >= 6)) defauts.push(`${nom} : image trop petite (${b.width.toFixed(1)} × ${b.height.toFixed(1)} px)`)
      else if (cx < zone.left || cx > zone.right || cy < zone.top || cy > zone.bottom || cx < 0 || cx > innerWidth || cy < 0 || cy > innerHeight)
        defauts.push(`${nom} : hors de la carte (${Math.round(cx)}, ${Math.round(cy)})`)
      else if (!g.checkVisibility({ visibilityProperty: true }) || !(Number(g.style.opacity || 1) > 0.05))
        defauts.push(`${nom} : masquée ou transparente`)
      else if (document.elementFromPoint(cx, cy)?.closest("g.mapn")) auPremierPlan++
    }
    return { total: planetes.length, zone: [zone.width, zone.height], defauts, auPremierPlan, satellites }
  })
  if (r.zone[0] < 400 || r.zone[1] < 300) echecs.push(`${nom} : carte trop petite (${r.zone.map(Math.round).join(" × ")} px)`)
  if (r.total !== PLANETES) echecs.push(`${nom} : ${r.total} planètes au lieu de ${PLANETES}`)
  if (r.defauts.length) echecs.push(`${nom} : ${r.defauts.length} planète(s) sur ${r.total} mal affichée(s) : ${r.defauts.slice(0, 4).join(" ; ")}`)
  else if (r.auPremierPlan < r.total / 2) echecs.push(`${nom} : ${r.total - r.auPremierPlan} planète(s) sur ${r.total} recouvertes par un autre élément`)
  // sans satellite, la disposition en systèmes (là où la distance est calculée) ne serait pas testée
  if (!r.satellites) echecs.push(`${nom} : la démo ne place plus aucune planète autour d'une étoile`)
}

async function carte(base) {
  const nom = "Carte (?demo=map)"
  const page = await ouvrir(base, "?demo=map", nom)
  // les planètes existent et leur image composée (blob:) a remplacé le disque d'attente
  await page.waitForFunction((n) => {
    const images = [...document.querySelectorAll("svg.mapsvg g.mapn image.pn-img")]
    return images.length >= n && images.every((i) => i.getAttribute("href").startsWith("blob:"))
  }, PLANETES).catch(() => { throw new Error(`${nom} : les ${PLANETES} planètes et leurs images ne sont pas apparues en ${DELAI / 1000} s`) })
  await planetesVisibles(page, nom)
  await sansValeurNonFinie(page, nom)
  await quelquesImages(page) // second contrôle : la position est recalculée en continu
  await planetesVisibles(page, `${nom}, après quelques images`)
  await sansValeurNonFinie(page, `${nom}, après quelques images`)
  await page.context().close()
}

async function audiences(base) {
  const nom = "Audiences (?demo=audiences)"
  // arrivée directe : les données de la Vue d'ensemble sont retenues, la page doit s'en passer
  const page = await ouvrir(base, "?demo=audiences", nom, () => {
    window.addEventListener("legacy:overview", (e) => e.stopImmediatePropagation(), true)
  })
  // onglet ouvert d'office : Migrations, avec la carte des migrations dessinée (au moins un arc)
  const carteMig = page.locator('[role="tabpanel"][data-state="active"] svg[role="img"][aria-label^="Passages entre les chaînes suivies"]')
  await carteMig.waitFor({ state: "visible" }).catch(() => { throw new Error(`${nom} : la carte des migrations (onglet Migrations) n'est pas apparue en ${DELAI / 1000} s`) })
  if (!(await carteMig.locator("path").count())) echecs.push(`${nom} : carte des migrations sans aucun arc`)
  await sansValeurNonFinie(page, `${nom}, onglet Migrations`)
  // avant la phase 1, toute la page était visible d'un coup : chaque onglet est contrôlé à son tour (textes visibles seulement)
  await page.getByRole("tab", { name: "En commun" }).click()
  await page.locator('[role="tabpanel"][data-state="active"] [role="region"][aria-label="Entre chaînes"]').waitFor({ state: "visible" })
    .catch(() => { throw new Error(`${nom} : la matrice « Entre chaînes » (onglet En commun) n'est pas apparue`) })
  await sansValeurNonFinie(page, `${nom}, onglet En commun`)
  // le bandeau des raids est dans l'onglet « Raids et parcours » (2.1, phase 1) : on l'ouvre comme un utilisateur
  await page.getByRole("tab", { name: "Raids et parcours" }).click()
  const bandeau = page.locator('#aud-raids [role="region"][aria-label="Derniers raids"]')
  await bandeau.waitFor({ state: "visible" }).catch(() => { throw new Error(`${nom} : le bandeau « Derniers raids » n'est pas apparu en ${DELAI / 1000} s`) })
  // le dernier raid est dans la scène, les précédents dans la liste à côté (2.8.0)
  const lignes = await bandeau.locator("[data-raid]").allInnerTexts()
  if (lignes.length !== RAIDS || !lignes.every((l) => /viewers/.test(l)))
    echecs.push(`${nom} : bandeau des raids incomplet (${lignes.length} raid(s) au lieu de ${RAIDS})`)
  await sansValeurNonFinie(page, `${nom}, onglet Raids et parcours`)
  await page.context().close()
}

/** Changer de chaîne via la ligne visible, puis au clavier. Le select historique reste caché. */
async function changerChaine(page) {
  const bouton = page.getByRole("button", { name: /^Changer de chaîne/ })
  const champ = page.getByRole("combobox", { name: "Chercher une chaîne suivie" })
  const liste = page.getByRole("listbox", { name: "Chaînes suivies" })
  const options = liste.getByRole("option")
  const profil = (c) => page.getByRole("region", { name: "Chaîne " + c, exact: true })
  await bouton.click()
  const cible = await options.last().getAttribute("data-open")
  await champ.fill(cible.toUpperCase())
  await liste.locator('[data-open="' + cible + '"]').click()
  await profil(cible).waitFor()
  await bouton.click()
  await champ.waitFor()
  await quelquesImages(page)
  const visible = await liste.evaluate((el) => {
    const ligne = el.querySelector('[aria-selected="true"]')
    const r = ligne?.getBoundingClientRect(), l = el.getBoundingClientRect()
    return r && r.top >= l.top - 1 && r.bottom <= l.bottom + 1
  })
  if (!visible) echecs.push("Par chaîne : option active hors du cadre à la réouverture")
  const premiere = await options.first().getAttribute("data-open")
  await champ.press("Home")
  await champ.press("Enter")
  await profil(premiere).waitFor()
  await bouton.click()
  await champ.fill("introuvable_000000")
  await champ.press("Escape")
  await champ.waitFor({ state: "hidden" })
  await profil(premiere).waitFor()
}

/** Les autres pages : titre affiché, chaque onglet interne s'ouvre avec du contenu, aucune erreur ni valeur non finie. */
const AUTRES = [["Vue d'ensemble", "?demo&ensemble=radar", 3], ["Par chaîne", "?demo=channel", 3], ["Par jeu", "?demo=game", 3], ["Rosters", "?demo=rosters", 2], ["Chat", "?demo=chat", 3], ["Clip", "?demo=clip", 0], ["Réglages", "?demo=settings", 3]]
const simple = (nom, requete, onglets) => async (base) => {
  const page = await ouvrir(base, requete, nom, () => localStorage.setItem("to2-landing-seen", "1"))
  await page.locator("h1:visible").first().waitFor().catch(() => { throw new Error(`${nom} : aucun titre affiché en ${DELAI / 1000} s`) })
  const tabs = page.locator('[role="tab"]:visible')
  if (onglets) await tabs.first().waitFor().catch(() => {})
  if (nom === "Par chaîne") await changerChaine(page)
  const n = await tabs.count()
  if (n !== onglets) echecs.push(`${nom} : ${n} onglet(s) interne(s) au lieu de ${onglets}`)
  for (let i = 0; i < Math.max(1, n); i++) {
    if (n) await tabs.nth(i).click()
    const zone = page.locator(n ? '[role="tabpanel"][data-state="active"]' : "main").first()
    await zone.getByRole("region").first().waitFor({ state: "visible" }).catch(() => echecs.push(`${nom}, onglet ${i + 1} : aucun bloc affiché`))
    await quelquesImages(page)
    await sansValeurNonFinie(page, `${nom}${n ? `, onglet ${i + 1}` : ""}`)
  }
  await page.context().close()
}

const debut = Date.now()
try {
  const base = await demarrerServeur()
  browser = await lancerChrome()
  for (const [nom, verifier] of [["Carte", carte], ["Audiences", audiences], ...AUTRES.map(([nom, requete, onglets]) => [nom, simple(nom, requete, onglets)])]) {
    const avant = echecs.length
    // l'échec d'une page n'empêche pas de contrôler les autres
    await verifier(base).catch((e) => echecs.push(e.message.startsWith(nom) ? e.message : `${nom} : ${e.message}`))
    if (echecs.length === avant) console.log(`ok     ${nom}`)
    else console.log(`échec  ${nom}`)
  }
} catch (e) {
  echecs.push(e.message)
} finally {
  await fermer()
  clearTimeout(gardeFou)
}

const duree = `${((Date.now() - debut) / 1000).toFixed(1)} s`
if (echecs.length) {
  console.error(`\nTest de fumée : ÉCHEC (${duree})`)
  for (const e of new Set(echecs)) console.error(`- ${e}`)
  process.exitCode = 1
} else console.log(`Test de fumée : réussi (${duree})`)
