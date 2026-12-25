// Mécanisme de thème (OPT-T4 ; SUIVI.md D20-2 et D21-2) : sombre, clair ou système (prefers-color-scheme). Le choix par défaut
// voulu par l'utilisateur est celui du système.
//
// INTERRUPTEUR : THEME_CLAIR_EN_PRODUCTION, dans main.tsx (il doit y rester : importé d'un autre module, le build ne l'évaluerait
// pas et embarquerait la feuille claire). Tant qu'il vaut false, la production rend toujours le sombre et la feuille du thème clair
// n'est pas dans twitch-overlap.html : ses valeurs sont des candidates de l'OADS (statut T), exclues de la production (RG03), et
// rien n'est validé à l'écran (réserve R3, prototype OPT-T5). Ne pas le passer à true sans décision de l'utilisateur.
// En attendant, le clair ne se force qu'en mode démo (npm run dev) : ?demo=…&theme=clair|sombre|systeme ; sans « theme », sombre.
//
// Le choix fait dans le menu (playful/choix-theme.tsx) est gardé dans ce navigateur ; le sélecteur n'apparaît que si le thème clair est
// chargé. Les canvas (Carte, images de partage) et les rapports restent sombres (lib/jetons.ts) : leur comportement en thème clair
// n'est pas tranché.
import { useSyncExternalStore } from "react"

export type Theme = "sombre" | "clair" | "systeme"

export const THEME_PAR_DEFAUT: Theme = "systeme"

/** La valeur de « ?theme= », ou null si elle n'est pas reconnue. */
export const lireTheme = (v: string | null): Theme | null => (v === "sombre" || v === "clair" || v === "systeme" ? v : null)

/** Le thème à rendre. « clairDisponible » : faux en production tant que l'interrupteur est coupé, donc toujours sombre. */
export function resoudreTheme(choix: Theme, systemeClair: boolean, clairDisponible: boolean): "sombre" | "clair" {
  if (!clairDisponible) return "sombre"
  if (choix === "systeme") return systemeClair ? "clair" : "sombre"
  return choix
}

/** Choix en cours et disponibilité du clair, pour le sélecteur du menu. */
let etat: { choix: Theme; disponible: boolean } = { choix: "sombre", disponible: false }
const abonnes = new Set<() => void>()
const CLE = "to2-theme"

/** Pose le thème sur <html> (attribut data-theme et classe « dark » des variantes). */
function appliquer() {
  const rendu = resoudreTheme(etat.choix, window.matchMedia("(prefers-color-scheme: light)").matches, etat.disponible)
  document.documentElement.dataset.theme = rendu
  document.documentElement.classList.toggle("dark", rendu === "sombre")
}

/** Rend le thème clair disponible et applique le choix gardé, ou « defaut ». « force » : valeur imposée par l'adresse (démo), qui passe
 *  avant le choix gardé. N'est appelé que si les feuilles du thème clair sont chargées (main.tsx). */
export function installerTheme(defaut: Theme, force: Theme | null = null): void {
  let garde: Theme | null = null
  try { garde = lireTheme(localStorage.getItem(CLE)) } catch { /* stockage indisponible : le défaut */ }
  etat = { choix: force ?? garde ?? defaut, disponible: true }
  appliquer()
  window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", appliquer)
  abonnes.forEach((f) => f())
}

export function choisirTheme(choix: Theme): void {
  if (!etat.disponible) return
  etat = { ...etat, choix }
  try { localStorage.setItem(CLE, choix) } catch { /* le choix vaut pour la visite */ }
  appliquer()
  abonnes.forEach((f) => f())
}

export const useTheme = () => useSyncExternalStore((f) => { abonnes.add(f); return () => abonnes.delete(f) }, () => etat)
