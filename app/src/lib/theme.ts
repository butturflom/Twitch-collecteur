// Mécanisme de thème (OPT-T4 ; SUIVI.md D20-2 et D25-10) : sombre, clair ou système (prefers-color-scheme). Sans choix, le thème est
// le sombre : l'utilisateur l'a demandé en ouvrant le clair (D25-10, qui remplace « celui du système », D21-2). Un ordinateur réglé en
// clair ne change donc rien tant qu'on n'a pas choisi « Clair » ou « Système ».
//
// INTERRUPTEUR : THEME_CLAIR_EN_PRODUCTION, dans main.tsx (il doit y rester : importé d'un autre module, le build ne l'évaluerait
// pas et embarquerait la feuille claire même coupé). En démo (npm run dev), ?demo=…&theme=clair|sombre|systeme force un thème.
//
// Le choix fait dans le menu (playful/choix-theme.tsx) est gardé dans ce navigateur ; le sélecteur n'apparaît que si le thème clair est
// chargé. N'en dépendent pas : le ciel de la Carte, toujours de nuit (D24-3) ; les images de partage, sombres ou claires au choix dans
// leur fenêtre (lib/jetons.ts) ; les rapports, sur papier blanc (lib/rapport-papier.mjs ; D25-11).
import { useSyncExternalStore } from "react"

export type Theme = "sombre" | "clair" | "systeme"

export const THEME_PAR_DEFAUT: Theme = "sombre"

/** La valeur de « ?theme= », ou null si elle n'est pas reconnue. */
export const lireTheme = (v: string | null): Theme | null => (v === "sombre" || v === "clair" || v === "systeme" ? v : null)

/** Le thème à rendre. « clairDisponible » : faux quand l'interrupteur est coupé, donc toujours sombre. */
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
