// Prototype du thème clair (SUIVI.md D22-2) : les pages reprises (« Par jeu », « Clip », « Chat », « Audiences », « Rosters » et « Par chaîne ») réelles, données de la démo, en clair
// et en sombre. Jamais dans la production.
import "./isolement"
import { useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import "./t5.css"
import App from "../../App"
import { lireTheme, resoudreTheme, THEME_PAR_DEFAUT, type Theme } from "../../lib/theme"
import { demarrerDemo, installVitrine } from "../../vitrine"

const demande = new URLSearchParams(location.search)

/** Les pages déjà reprises en clair, avec le paramètre d'adresse de leurs onglets. Les autres restent grisées dans la navigation. */
const PAGES = { game: ["jeu", "Par jeu"], clip: ["clip", "Clip"], chat: ["chat", "Chat"], audiences: ["audiences", "Audiences"], rosters: ["rosters", "Rosters"], channel: ["profil", "Par chaîne"] } as const
type Page = keyof typeof PAGES
// ?page=… ou le paramètre d'un onglet choisit la page ; sans rien, Par jeu
const page: Page = (Object.keys(PAGES) as Page[]).find((p) => demande.get("page") === p)
  ?? (Object.keys(PAGES) as Page[]).find((p) => demande.has(PAGES[p][0])) ?? "game"

// même préparation que la vitrine : aucun réglage lu par l'ancien code, réseau externe coupé ; puis adresse sur la page d'ouverture
installVitrine()
const q = new URLSearchParams(demande)
q.set("demo", page)
q.delete("profil") // sinon l'ancien code dessine « Par chaîne » avant que la démo soit en place (historique vide)
q.delete("audiences")
q.delete("jeu")
q.delete("chat")
q.delete("rosters")
history.replaceState(null, "", `${location.pathname}?${q}`)

/** L'onglet demandé n'est remis dans l'adresse qu'une fois l'ancien code chargé, juste avant que la démo ouvre la page. */
function remettreLOnglet() {
  const [param] = PAGES[page]
  const onglet = demande.get(param)
  if (!onglet) return
  const id = setInterval(() => {
    if (!window.renderOverview) return
    clearInterval(id)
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

const CHOIX: [Theme, string][] = [["clair", "Clair"], ["sombre", "Sombre"], ["systeme", "Système"]]

function Selecteur() {
  const [choix, setChoix] = useState<Theme>(lireTheme(demande.get("theme")) ?? THEME_PAR_DEFAUT)
  const [note, setNote] = useState("")


  useEffect(() => {
    const systeme = window.matchMedia("(prefers-color-scheme: light)")
    const appliquer = () => {
      const rendu = resoudreTheme(choix, systeme.matches, true)
      document.documentElement.dataset.theme = rendu
      document.documentElement.classList.toggle("dark", rendu === "sombre")
    }
    appliquer()
    systeme.addEventListener("change", appliquer)
    // une page hôte (aperçu en ligne) peut poser son propre data-theme sur <html> : le choix fait ici l'emporte
    const garde = new MutationObserver(() => {
      if (document.documentElement.dataset.theme !== resoudreTheme(choix, systeme.matches, true)) appliquer()
    })
    garde.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] })
    return () => { systeme.removeEventListener("change", appliquer); garde.disconnect() }
  }, [choix])

  // seules les pages reprises s'ouvrent : les autres entrées de la navigation sont grisées, et tout autre chemin est refusé
  useEffect(() => {
    let timer = 0
    const ouvertes: string[] = Object.values(PAGES).map(([, nom]) => nom)
    const id = setInterval(() => {
      const vrai = window.showTab, entrees = document.querySelectorAll("aside nav button")
      if (!vrai || !entrees.length) return
      clearInterval(id)
      for (const b of entrees) if (!ouvertes.includes(b.textContent!.trim())) b.setAttribute("aria-disabled", "true")
      window.showTab = (t) => {
        if (t in PAGES) return vrai(t)
        setNote("Prototype : seules les pages « Par jeu », « Clip », « Chat », « Audiences », « Rosters » et « Par chaîne » sont disponibles.")
        clearTimeout(timer)
        timer = window.setTimeout(() => setNote(""), 3000)
      }
    }, 100) // après demarrerDemo, qui attend l'ancien code (50 ms) et ouvre l'onglet
    return () => { clearInterval(id); clearTimeout(timer) }
  }, [])

  return (
    <div className="t5-barre" data-surface="chrome">
      <p className="t5-titre">Prototype thème clair · données fictives</p>
      <fieldset className="t5-choix">
        <legend className="t5-cache">Thème</legend>
        <span aria-hidden className="t5-legende">Thème</span>
        {CHOIX.map(([v, nom]) => (
          <label key={v}>
            <input type="radio" name="t5-theme" value={v} checked={choix === v} onChange={() => setChoix(v)} />
            <span>{nom}</span>
          </label>
        ))}
      </fieldset>
      <p role="status" className="t5-note">{note}</p>
    </div>
  )
}

createRoot(document.getElementById("t5")!).render(<Selecteur />)
createRoot(document.getElementById("root")!).render(<App />)
remettreLOnglet()
demarrerDemo()
