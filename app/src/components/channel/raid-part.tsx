// « Par chaîne » → Raids : une partie du bloc unique (recommandations, échanges, bilan). Un sous-titre avec sa définition dans un « ⓘ »
// (clic, toucher, clavier), le contenu, puis la note d'une ligne quand elle change la lecture des chiffres (DESIGN.md §5).
import type { ReactNode } from "react"
import { Hint } from "@/components/ui/hint"
import { TableLabel } from "@/components/ui/table"

export function RaidPart({ title, note, hint, children }: { title: string; note?: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return (
    <div role="group" aria-label={title} className="min-w-0">
      <h3 className="mb-2.5 flex items-center gap-1.5 text-[13.5px] font-semibold tracking-[-0.01em] text-muted-foreground">
        {title}
        {hint && <Hint label={title}>{hint}</Hint>}
      </h3>
      <TableLabel value={title}>{children}</TableLabel>
      {note && <p className="mt-2.5 max-w-[72ch] px-0.5 text-xs leading-relaxed text-dusk [&_b]:font-semibold [&_b]:text-muted-foreground">{note}</p>}
    </div>
  )
}
