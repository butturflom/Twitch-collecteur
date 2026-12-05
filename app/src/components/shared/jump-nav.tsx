// « Aller à » : les raccourcis en pastilles d'une longue page (Vue d'ensemble, « Par chaîne » ; Audiences a les siens et n'en
// reprend que le défilement). Chaque saut vise la région d'un titre.
// « data-jump » : sur téléphone, un bloc replié peut répondre pour un titre qui n'est pas encore monté dessous.
import { cn } from "@/lib/utils"

export const regionOf = (title: string) => {
  const all = Array.from(document.querySelectorAll<HTMLElement>("[role=region]"))
  return all.find((e) => e.dataset.jump === title) ?? all.find((e) => e.getAttribute("aria-label") === title) ?? null
}
export const behavior = (): ScrollBehavior => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth")
/** Défile jusqu'à la région, placée sous l'en-tête collant, qui cacherait sinon son titre. smooth = false : saut direct. */
export function scrollUnderHeader(region: Element, smooth = true) {
  const bar = document.querySelector<HTMLElement>("header.sticky")?.offsetHeight ?? 0
  window.scrollTo({ top: region.getBoundingClientRect().top + window.scrollY - bar - 8, behavior: smooth ? behavior() : "auto" })
}

export function JumpPills({ jumps, onJump, className }: { jumps: [string, string][]; onJump: (title: string) => void; className?: string }) {
  return (
    <nav aria-label="Aller à une section" className={cn("flex flex-wrap items-center gap-1.5", className)}>
      <span className="mr-1 text-[13px] text-muted-foreground">Aller à</span>
      {jumps.map(([t, label]) => (
        <button key={t} type="button" onClick={() => onJump(t)}
          className="inline-flex h-9 items-center rounded-full border border-white/10 bg-zinc-950/50 px-3 text-[13px] font-medium text-zinc-300 transition-colors hover:border-white/25 hover:text-white focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:outline-none">
          {label}
        </button>
      ))}
    </nav>
  )
}
