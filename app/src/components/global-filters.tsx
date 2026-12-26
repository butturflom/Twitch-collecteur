// Filtre global de l'en-tête (DESIGN.md §5, styles : playful/playful.css) : la Période, en contrôle segmenté (un clic par choix, pas de menu
// déroulant), un seul sélecteur par page. Le filtre Langue a été retiré en 2.19.0 (SUIVI.md, D26-4).
// L'ancien code (legacy.js) garde ses propres boutons (#period), rendus une fois et cachés (App.tsx) : c'est lui qui tient
// l'état, filtre et redessine. Ce composant les reflète (MutationObserver) et leur transmet le clic : aucun état n'est dupliqué.
// Masqué quand l'ancien code n'affiche pas son filtre (Réglages, Carte : la Carte a ses filtres dans son menu).
import { useEffect, useState } from "react"
import { usePeriodInfo } from "@/legacy/bridge"
import { cn } from "@/lib/utils"

interface SegItem { k: string; label: string; on: boolean }

/** Lit les boutons de période de l'ancien code : clé (data-p), libellé, bouton choisi. */
function readPeriod(): SegItem[] | null {
  const el = document.getElementById("period")
  if (!el) return null
  return Array.from(el.querySelectorAll<HTMLButtonElement>("button")).map((b) => ({
    k: b.dataset.p ?? "",
    label: (b.textContent ?? "").trim(),
    on: b.classList.contains("on"),
  }))
    // dans l'ordre de lecture, de la plus courte à la plus longue (l'ancien code range « Tout » en tête)
    .sort((a, b) => PERIOD_ORDER.indexOf(a.k) - PERIOD_ORDER.indexOf(b.k))
}
const PERIOD_ORDER = ["today", "7d", "30d", "90d", "all"]

function useLegacyPeriod() {
  const [items, setItems] = useState<SegItem[] | null>(readPeriod)
  useEffect(() => {
    const el = document.getElementById("period")
    if (!el) return
    let last = ""
    const read = () => {
      const next = readPeriod()
      const sig = JSON.stringify(next)
      if (sig !== last) { last = sig; setItems(next) }
    }
    read()
    const mo = new MutationObserver(read)
    mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] })
    return () => mo.disconnect()
  }, [])
  return items
}

/** Transmet le choix au bouton caché de l'ancien code (son gestionnaire de clic fait le reste). */
const pick = (k: string) => document.querySelector<HTMLButtonElement>(`#period button[data-p="${CSS.escape(k)}"]`)?.click()

export function GlobalFilters({ contenu, className }: { /** posés en tête du contenu, sous 1024 px, au lieu de l'en-tête */ contenu?: boolean; className?: string }) {
  const period = usePeriodInfo()
  const items = useLegacyPeriod()
  if (!period?.show || !items) return null
  return (
    <div className={cn("pi pi-filtres", className)} data-contenu={contenu ? "" : undefined}>
      <div role="group" aria-label="Période" className="pi-seg pi-relief">
        {items.map((it) => <button key={it.k} type="button" aria-pressed={it.on} onClick={() => pick(it.k)}>{it.label}</button>)}
      </div>
    </div>
  )
}
