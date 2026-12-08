// Derniers raids reçus par les chaînes suivies, en tête de la partie Raids d'Audiences (le tableau de la période suit, titré « Raids reçus »). Liste fixe, sans défilement ni animation :
// deux colonnes sur grand écran ; sur mobile, les trois derniers raids et un bouton pour afficher les autres (replié par défaut).
import { useState } from "react"
import { ArrowRight, ChevronDown } from "lucide-react"
import { panel, ChannelCell } from "./parts"
import { fmt } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { RaidTickerData } from "@/legacy/bridge"

const FOLDED = 3 // lignes visibles sur mobile tant que la liste est repliée

export function RaidTicker({ d, embedded }: { d: RaidTickerData; embedded?: boolean }) {
  const [open, setOpen] = useState(false)
  if (!d.rows.length) return null
  const rest = d.rows.length - FOLDED
  // embedded : posé dans le haut de page (hero), qui fournit déjà le cadre
  return (
    <div role="region" aria-label="Derniers raids" className={embedded ? "min-w-0 px-5 py-4" : cn(panel, "mt-9 px-4 py-3")}>
      <h2 className={embedded ? "text-[15px] font-semibold" : "text-[13px] font-semibold"}>
        Derniers raids
        {d.older && <span className="ml-2 text-[11px] font-normal text-dusk max-sm:ml-0 max-sm:block">aucun aujourd'hui</span>}
      </h2>
      <ul id="raids-recus-liste" className="mt-2 grid gap-x-8 sm:grid-cols-2">
        {d.rows.map((r, i) => (
          <li
            key={r.t + r.to.c + (r.from?.c ?? "")}
            className={cn(
              "flex min-h-9 flex-wrap items-center gap-x-1.5 gap-y-0.5 border-t border-nebula-border py-1.5 text-[13px]",
              i >= FOLDED && !open && "max-sm:hidden"
            )}
          >
            <span className="max-w-[18ch] truncate font-medium">{r.from ? r.from.name : "Raideur inconnu"}</span>
            <ArrowRight role="img" aria-label="vers" className="size-3 shrink-0 text-dusk" />
            <ChannelCell who={r.to} />
            <span className="font-mono text-xs text-muted-foreground tabular-nums">{fmt(r.n)} viewers</span>
            <span className="text-xs text-dusk">il y a {r.ago}</span>
          </li>
        ))}
      </ul>
      {rest > 0 && (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="raids-recus-liste"
          className="mt-2 hidden min-h-12 w-full items-center justify-center gap-1.5 rounded-md border border-border text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none max-sm:flex"
        >
          {open ? "Replier la liste" : `Afficher les ${rest} autres ${rest > 1 ? "raids" : "raid"}`}
          <ChevronDown aria-hidden className={cn("size-4 transition-transform motion-reduce:transition-none", open && "rotate-180")} />
        </button>
      )}
    </div>
  )
}
