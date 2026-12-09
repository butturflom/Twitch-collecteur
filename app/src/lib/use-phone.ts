// Vrai sous 640 px (le « max-sm » de Tailwind, seuil du lot 2) : pour ce que le CSS seul ne peut pas faire sur téléphone
// (sections repliables, nombre de cartes visibles, « Aller à » en un seul bouton).
import { useSyncExternalStore } from "react"

function media(query: string) {
  const subscribe = (f: () => void) => {
    const m = matchMedia(query)
    m.addEventListener("change", f)
    return () => m.removeEventListener("change", f)
  }
  return () => useSyncExternalStore(subscribe, () => matchMedia(query).matches)
}

export const usePhone = media("(width < 640px)")
/** Vrai sous 1200 px : les tableaux larges de « Clip » n'y tiennent pas sans défiler, ils passent en liste (lot D6). */
export const useNarrow = media("(width < 1200px)")
/** Vrai à partir de 1024 px (le « lg » de Tailwind) : les onglets verticaux de Réglages passent à gauche du contenu. */
export const useWide = media("(width >= 1024px)")
