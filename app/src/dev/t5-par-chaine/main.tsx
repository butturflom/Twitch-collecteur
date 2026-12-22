// Prototype OPT-T5 (SUIVI.md D22-2) : la page « Par chaîne » réelle, données de la démo, en clair et en sombre. Jamais dans la production.
import "./isolement"
import { useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import "./t5.css"
import App from "../../App"
import { lireTheme, resoudreTheme, THEME_PAR_DEFAUT, type Theme } from "../../lib/theme"
import { demarrerDemo, installVitrine } from "../../vitrine"

const demande = new URLSearchParams(location.search)

// même préparation que la vitrine : aucun réglage lu par l'ancien code, réseau externe coupé ; puis adresse sur « Par chaîne »
installVitrine()
const q = new URLSearchParams(demande)
q.set("demo", "channel")
q.delete("profil") // sinon l'ancien code dessine « Par chaîne » avant que la démo soit en place (historique vide)
history.replaceState(null, "", `${location.pathname}?${q}`)

/** L'onglet demandé n'est remis dans l'adresse qu'une fois l'ancien code chargé, juste avant que la démo ouvre la page. */
function remettreLOnglet() {
  const id = setInterval(() => {
    if (!window.renderOverview) return
    clearInterval(id)
    q.set("profil", demande.get("profil") ?? "voisinage")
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

// deux forces du thème clair, à comparer à l'écran (retour de l'utilisateur du 22/12 : « bien trop pâle »)
type Force = "soutenu" | "vif"
const FORCES: [Force, string][] = [["soutenu", "Soutenu"], ["vif", "Vif"]]

const CHOIX: [Theme, string][] = [["clair", "Clair"], ["sombre", "Sombre"], ["systeme", "Système"]]

function Selecteur() {
  const [choix, setChoix] = useState<Theme>(lireTheme(demande.get("theme")) ?? THEME_PAR_DEFAUT)
  const [force, setForce] = useState<Force>(demande.get("force") === "vif" ? "vif" : "soutenu")
  const [clair, setClair] = useState(false)
  const [note, setNote] = useState("")

  useEffect(() => { document.documentElement.dataset.force = force }, [force])

  useEffect(() => {
    const systeme = window.matchMedia("(prefers-color-scheme: light)")
    const appliquer = () => {
      const rendu = resoudreTheme(choix, systeme.matches, true)
      document.documentElement.dataset.theme = rendu
      document.documentElement.classList.toggle("dark", rendu === "sombre")
      setClair(rendu === "clair")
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

  // seule la page « Par chaîne » est préparée : la navigation vers une autre page est refusée, avec un message
  useEffect(() => {
    let timer = 0
    const id = setInterval(() => {
      const vrai = window.showTab
      if (!vrai) return
      clearInterval(id)
      window.showTab = (t) => {
        if (t === "channel") return vrai(t)
        setNote("Prototype : seule la page « Par chaîne » est disponible.")
        clearTimeout(timer)
        timer = window.setTimeout(() => setNote(""), 3000)
      }
    }, 100) // après demarrerDemo, qui attend l'ancien code (50 ms) et ouvre l'onglet
    return () => { clearInterval(id); clearTimeout(timer) }
  }, [])

  return (
    <div className="t5-barre">
      <p className="t5-titre">Prototype OPT-T5 · données fictives</p>
      {clair && (
        <fieldset className="t5-choix">
          <legend className="t5-cache">Force du thème clair</legend>
          <span aria-hidden className="t5-legende">Clair</span>
          {FORCES.map(([v, nom]) => (
            <label key={v}>
              <input type="radio" name="t5-force" value={v} checked={force === v} onChange={() => setForce(v)} />
              <span>{nom}</span>
            </label>
          ))}
        </fieldset>
      )}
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
