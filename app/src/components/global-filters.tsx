// Filtres globaux de la barre supérieure (DESIGN.md §5) : Période et Langue, en contrôles segmentés (un clic par choix, pas de menu
// déroulant), un seul sélecteur de période par page.
// L'ancien code (legacy.js) garde ses propres boutons (#period, #langSeg), rendus une fois et cachés (App.tsx) : c'est lui qui tient
// l'état, filtre et redessine. Ce composant les reflète (MutationObserver) et leur transmet le clic : aucun état n'est dupliqué.
// Masqué quand l'ancien code n'affiche pas ses filtres (Réglages, Carte : la Carte a ses filtres dans son menu).
import { useEffect, useState } from "react"
import { usePeriodInfo } from "@/legacy/bridge"
import { cn } from "@/lib/utils"

interface SegItem { k: string; label: string; count: string; on: boolean }
interface Seg { hidden: boolean; items: SegItem[] }

/** Lit les boutons d'un groupe de l'ancien code : clé (data-p ou data-l), libellé, compte éventuel, bouton choisi. */
function readSeg(id: string, key: "p" | "l"): Seg | null {
  const el = document.getElementById(id)
  if (!el) return null
  const items = Array.from(el.querySelectorAll<HTMLButtonElement>("button")).map((b) => ({
    k: b.dataset[key] ?? "",
    label: (b.firstChild?.textContent ?? b.textContent ?? "").trim(),
    count: b.querySelector(".lbl")?.textContent?.trim() ?? "",
    on: b.classList.contains("on"),
  }))
  // périodes dans l'ordre de lecture, de la plus courte à la plus longue (l'ancien code les range « Tout » en tête)
  if (key === "p") items.sort((a, b) => PERIOD_ORDER.indexOf(a.k) - PERIOD_ORDER.indexOf(b.k))
  return { hidden: el.classList.contains("hide"), items }
}
const PERIOD_ORDER = ["today", "7d", "30d", "all"]

function useLegacySeg(id: string, key: "p" | "l") {
  const [seg, setSeg] = useState<Seg | null>(() => readSeg(id, key))
  useEffect(() => {
    const el = document.getElementById(id)
    if (!el) return
    let last = ""
    const read = () => {
      const next = readSeg(id, key)
      const sig = JSON.stringify(next)
      if (sig !== last) { last = sig; setSeg(next) }
    }
    read()
    const mo = new MutationObserver(read)
    mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] })
    return () => mo.disconnect()
  }, [id, key])
  return seg
}

/** Transmet le choix au bouton caché de l'ancien code (son gestionnaire de clic fait le reste). */
const pick = (id: string, key: "p" | "l", k: string) =>
  document.querySelector<HTMLButtonElement>(`#${id} button[data-${key}="${CSS.escape(k)}"]`)?.click()

function Segmented({ label, seg, id, k }: { label: string; seg: Seg; id: string; k: "p" | "l" }) {
  return (
    <div role="group" aria-label={label} className="flex min-w-0 items-center gap-2">
      <span aria-hidden className="shrink-0 text-xs font-medium text-dusk">{label}</span>
      <div data-filtres="" className="flex min-w-0 flex-wrap gap-0.5 rounded-xl border border-(--commande-bord) bg-(--filtres-fond) p-0.5">
        {seg.items.map((it) => (
          <button
            key={it.k}
            type="button"
            aria-pressed={it.on}
            onClick={() => !it.on && pick(id, k, it.k)}
            className={cn(
              "inline-flex min-h-12 items-center gap-1.5 rounded-[10px] px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-200 motion-reduce:transition-none lg:min-h-9 lg:px-3",
              "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              // choisi : remplissage indigo, liseré cyan, texte clair ; l'indigo ne marque jamais seul (DESIGN.md §3)
              it.on
                ? "bg-(--choix-fond) text-(--choix-encre) shadow-(--choix-ombre)"
                : "text-muted-foreground hover:bg-(--filtre-survol) hover:text-foreground",
            )}
          >
            {it.label}
            {it.count && <span className={cn("text-[11.5px] tabular-nums", it.on ? "text-(--choix-compte)" : "text-dusk")}>{it.count}</span>}
          </button>
        ))}
      </div>
    </div>
  )
}

export function GlobalFilters({ className }: { className?: string }) {
  const period = usePeriodInfo()
  const per = useLegacySeg("period", "p")
  const lang = useLegacySeg("langSeg", "l")
  if (!period?.show || !per) return null
  return (
    <div className={cn("flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2", className)}>
      <Segmented label="Période" seg={per} id="period" k="p" />
      {lang && !lang.hidden && lang.items.length > 0 && <Segmented label="Langue" seg={lang} id="langSeg" k="l" />}
    </div>
  )
}
