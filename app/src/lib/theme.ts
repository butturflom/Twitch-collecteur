// Mécanisme de thème (OPT-T4 ; SUIVI.md D20-2 et D21-2) : sombre, clair ou système (prefers-color-scheme). Le choix par défaut
// voulu par l'utilisateur est celui du système.
//
// INTERRUPTEUR : THEME_CLAIR_EN_PRODUCTION, dans main.tsx (il doit y rester : importé d'un autre module, le build ne l'évaluerait
// pas et embarquerait la feuille claire). Tant qu'il vaut false, la production rend toujours le sombre et la feuille du thème clair
// n'est pas dans twitch-overlap.html : ses valeurs sont des candidates de l'OADS (statut T), exclues de la production (RG03), et
// rien n'est validé à l'écran (réserve R3, prototype OPT-T5). Ne pas le passer à true sans décision de l'utilisateur.
// En attendant, le clair ne se force qu'en mode démo (npm run dev) : ?demo=…&theme=clair|sombre|systeme ; sans « theme », sombre.
//
// Aucun choix n'est enregistré et aucun sélecteur n'est affiché (lots OPT-T5 ou T6). Les canvas (Carte, images de partage) et les
// rapports restent sombres (lib/jetons.ts) : leur comportement en thème clair n'est pas tranché.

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

/** Pose le thème sur <html> (attribut data-theme et classe « dark » des variantes) et, en mode « système », suit ses changements.
 *  N'est appelé que si la feuille du thème clair est chargée (main.tsx). */
export function installerTheme(choix: Theme): void {
  const systeme = window.matchMedia("(prefers-color-scheme: light)")
  const appliquer = () => {
    const rendu = resoudreTheme(choix, systeme.matches, true)
    document.documentElement.dataset.theme = rendu
    document.documentElement.classList.toggle("dark", rendu === "sombre")
  }
  appliquer()
  if (choix === "systeme") systeme.addEventListener("change", appliquer)
}
