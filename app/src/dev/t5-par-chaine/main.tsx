// Prototype des thèmes (SUIVI.md D22-2, puis D24-4) : les pages réelles, données de la démo, en clair et en sombre, avec le choix du
// thème du menu. Jamais dans la production.
import "./isolement"
import { useEffect } from "react"
import { createRoot } from "react-dom/client"
import "./t5.css"
import App from "../../App"
import { choisirTheme, installerTheme, lireTheme, resoudreTheme, THEME_PAR_DEFAUT, useTheme } from "../../lib/theme"
import "../../playful/images-claires"
import { demarrerDemo, installVitrine } from "../../vitrine"

const demande = new URLSearchParams(location.search)

/** Les pages, avec le paramètre d'adresse de leurs onglets (la Carte n'en a pas). */
const PAGES = { map: "carte", overview: "ensemble", game: "jeu", clip: "clip", chat: "chat", audiences: "audiences", rosters: "rosters", channel: "profil", settings: "reglages" } as const
type Page = keyof typeof PAGES
// ?page=… ou le paramètre d'un onglet choisit la page ; sans rien, la Carte
const page: Page = (Object.keys(PAGES) as Page[]).find((p) => demande.get("page") === p)
  ?? (Object.keys(PAGES) as Page[]).find((p) => demande.has(PAGES[p])) ?? "map"

// même préparation que la vitrine : aucun réglage lu par l'ancien code, réseau externe coupé ; puis adresse sur la page d'ouverture
installVitrine()
const q = new URLSearchParams(demande)
q.set("demo", page)
q.set("carte", "") // la Carte est remplie quelle que soit la page d'ouverture (dev/demo.ts)
q.delete("profil") // sinon l'ancien code dessine « Par chaîne » avant que la démo soit en place (historique vide)
q.delete("audiences")
q.delete("jeu")
q.delete("chat")
q.delete("rosters")
q.delete("ensemble")
q.delete("reglages")
history.replaceState(null, "", `${location.pathname}?${q}`)

/** L'onglet demandé n'est remis dans l'adresse qu'une fois l'ancien code chargé, juste avant que la démo ouvre la page. */
function remettreLOnglet() {
  const param = PAGES[page]
  const onglet = demande.get(param)
  const id = setInterval(() => {
    if (!window.renderOverview) return
    clearInterval(id)
    // la vitrine refuse « Réglages » à l'ancien code ; ici il s'ouvre, avec ses seules chaînes fictives et le stockage en mémoire.
    // Levé après le chargement de l'ancien code : sa liste de départ reste la liste fictive.
    window.__VITRINE__ = false
    if (!onglet) return
    q.set(param, onglet)
    history.replaceState(null, "", `${location.pathname}?${q}`)
  }, 50) // même cadence que la démo, et inscrit avant elle : il passe le premier
}

/** Ce qui sortirait du prototype est neutralisé : liens externes, écoute, ajout de chaîne. */
document.addEventListener("click", (e) => {
  const el = (e.target as Element).closest?.('a[href^="http"], #btnStart, #btnStop')
  if (!el) return
  e.preventDefault()
  e.stopImmediatePropagation()
}, true)

/** Une page hôte (aperçu en ligne) peut poser son propre data-theme sur <html> : le choix fait dans le menu l'emporte. */
function Garde() {
  const { choix } = useTheme()

  useEffect(() => {
    const garde = new MutationObserver(() => {
      if (document.documentElement.dataset.theme !== resoudreTheme(choix, window.matchMedia("(prefers-color-scheme: light)").matches, true)) choisirTheme(choix)
    })
    garde.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] })
    return () => garde.disconnect()
  }, [choix])

  return null
}

installerTheme(THEME_PAR_DEFAUT, lireTheme(demande.get("theme")))
createRoot(document.getElementById("t5")!).render(<Garde />)
createRoot(document.getElementById("root")!).render(<App />)
remettreLOnglet()
demarrerDemo()
