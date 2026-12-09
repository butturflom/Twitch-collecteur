// « Par chaîne » → Raids : une partie du bloc unique (recommandations, échanges, bilan). Un sous-titre, le contenu, puis la note.
import type { ReactNode } from "react"
import { TableLabel } from "@/components/ui/table"

export function RaidPart({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <div role="group" aria-label={title} className="min-w-0">
      <h3 className="mb-2.5 text-[13.5px] font-semibold tracking-[-0.01em] text-muted-foreground">{title}</h3>
      <TableLabel value={title}>{children}</TableLabel>
      {note && <p className="mt-2.5 max-w-[72ch] px-0.5 text-xs leading-relaxed text-dusk [&_b]:font-semibold [&_b]:text-muted-foreground">{note}</p>}
    </div>
  )
}
