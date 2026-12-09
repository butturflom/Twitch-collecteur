// Bloc de la page « Réglages » : titre de section au format des autres pages (15 px, sans tuile d'icône), description, puis la carte.
// hint : la méthode ou le détail, dans un « ⓘ » à côté du titre (DESIGN.md §5, Notes) ; danger : la zone des actions irréversibles,
// à part, bordée de rouge et nommée (la couleur ne porte jamais seule le sens).
import type { ReactNode } from "react"
import { TriangleAlert } from "lucide-react"
import { panel } from "@/components/overview/parts"
import { Hint } from "@/components/ui/hint"
import { cn } from "@/lib/utils"

export function Card({ title, desc, hint, danger, children }: { title: string; desc?: ReactNode; hint?: ReactNode; danger?: boolean; children: ReactNode }) {
  return (
    // un <div> et pas un <section> : l'ancien code masque toutes les <section> qui ne sont pas l'onglet affiché
    <div role="region" aria-label={title} className="min-w-0">
      <h2 className={cn("flex items-center gap-2 text-[15px] font-semibold tracking-[-0.015em]", danger && "text-destructive")}>
        {danger && <TriangleAlert aria-hidden className="size-4 shrink-0" />}
        {title}
        {hint && <Hint label={title}>{hint}</Hint>}
      </h2>
      {desc && <p className="mt-1 max-w-[72ch] text-[13px] leading-relaxed text-muted-foreground">{desc}</p>}
      <div className={cn(panel, "mt-3 space-y-4 px-5 py-4 max-sm:px-4", danger && "border-destructive/45")}>{children}</div>
    </div>
  )
}
