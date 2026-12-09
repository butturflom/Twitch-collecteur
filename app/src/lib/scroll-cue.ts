// Indice de défilement horizontal : marque le conteneur quand il reste du contenu à droite (data-more-end) ou
// qu'on a déjà défilé (data-scrolled). index.css s'en sert pour estomper le bord droit et ombrer la colonne collée :
// sur petit écran, un tableau coupé ne doit pas avoir l'air complet.
// Clavier : tant que la zone défile réellement, elle devient un arrêt de tabulation (tabindex 0) et une région nommée par
// `label` (WCAG 2.1.1) ; sinon elle n'ajoute ni arrêt ni repère. Posés en DOM, ils n'entrent pas en conflit avec le JSX.
import { useEffect, useRef } from "react"

export function useScrollCue<T extends HTMLElement>(label?: string) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => {
      const max = el.scrollWidth - el.clientWidth
      const scrolls = max > 1 || el.scrollHeight - el.clientHeight > 1
      if (scrolls) {
        el.setAttribute("tabindex", "0")
        if (label) { el.setAttribute("role", "region"); el.setAttribute("aria-label", label) }
      } else {
        el.removeAttribute("tabindex"); el.removeAttribute("role"); el.removeAttribute("aria-label")
      }
      el.toggleAttribute("data-more-end", max > 1 && el.scrollLeft < max - 1)
      el.toggleAttribute("data-scrolled", el.scrollLeft > 1)
    }
    update()
    el.addEventListener("scroll", update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(el)
    // le contenu change sans que le conteneur change de taille (nouvelles données)
    const mo = new MutationObserver(update)
    mo.observe(el, { childList: true, subtree: true })
    return () => { el.removeEventListener("scroll", update); ro.disconnect(); mo.disconnect() }
  }, [label])
  return ref
}
