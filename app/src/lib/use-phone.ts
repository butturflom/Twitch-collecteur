// Vrai sous 640 px (le « max-sm » de Tailwind, seuil du lot 2) : pour ce que le CSS seul ne peut pas faire sur téléphone
// (sections repliables, nombre de cartes visibles, « Aller à » en un seul bouton).
import { useSyncExternalStore } from "react"

const QUERY = "(width < 640px)"
const subscribe = (f: () => void) => {
  const m = matchMedia(QUERY)
  m.addEventListener("change", f)
  return () => m.removeEventListener("change", f)
}

export const usePhone = () => useSyncExternalStore(subscribe, () => matchMedia(QUERY).matches)
