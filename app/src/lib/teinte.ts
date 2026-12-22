// Couleurs des chaînes selon le thème (OPT-T6). Les couleurs viennent de l'ancien code (palette PAL) et sont faites pour un fond
// sombre ; en clair on les assombrit à la source, à l'affichage, sans toucher aux calculs ni aux données. En sombre (seul rendu en
// production) la couleur est rendue telle quelle, sans aucune transformation. Les planètes (images) gardent leur couleur.
import { useSyncExternalStore } from "react"
import { CHAINE_CLAIR } from "./jetons.ts"

const borne = (x: number) => Math.min(255, Math.max(0, x))

/** « #rrggbb » assombri puis saturé, comme les filtres CSS brightness() et saturate(). Tout autre format est rendu tel quel. */
export function teinteClaire(couleur: string): string {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(couleur)
  if (!m) return couleur
  const [r, g, b] = m.slice(1).map((x) => parseInt(x, 16) * CHAINE_CLAIR.luminosite)
  const s = CHAINE_CLAIR.saturation, gris = (1 - s) * (0.213 * r + 0.715 * g + 0.072 * b)
  return "#" + [r, g, b].map((v) => Math.round(borne(gris + s * v)).toString(16).padStart(2, "0")).join("")
}

const clair = () => document.documentElement.dataset.theme === "clair"
function suivre(maj: () => void) {
  const mo = new MutationObserver(maj)
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] })
  return () => mo.disconnect()
}
const telle = (c: string) => c

/** Vrai quand le thème rendu est le clair ; suit les changements de thème. */
export function useClair(): boolean {
  return useSyncExternalStore(suivre, clair)
}

/** La fonction « couleur d'une série » du thème rendu ; suit les changements de thème. */
export function useTeinte(): (couleur: string) => string {
  return useClair() ? teinteClaire : telle
}
