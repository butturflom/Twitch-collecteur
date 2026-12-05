// Bloc de la page « Réglages » : titre de section au format des autres pages (15 px, sans tuile d'icône), description, puis la carte.
import type { ReactNode } from "react"
import { panel } from "@/components/overview/parts"
import { cn } from "@/lib/utils"

export function Card({ title, desc, children }: { title: string; desc?: ReactNode; children: ReactNode }) {
  return (
    // un <div> et pas un <section> : l'ancien code masque toutes les <section> qui ne sont pas l'onglet affiché
    <div role="region" aria-label={title} className="min-w-0">
      <h2 className="text-[15px] font-semibold tracking-[-0.015em]">{title}</h2>
      {desc && <p className="mt-1 max-w-[72ch] text-[13px] leading-relaxed text-muted-foreground">{desc}</p>}
      <div className={cn(panel, "mt-3 space-y-4 px-5 py-4 max-sm:px-4")}>{children}</div>
    </div>
  )
}
