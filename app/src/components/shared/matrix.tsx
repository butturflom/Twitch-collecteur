// Matrice de chevauchement (onglet Par jeu ; Audiences a la sienne, resserrée) : chaque case = part des viewers actifs
// de la ligne qu'on a aussi vus chez la colonne, avec le nombre de personnes en dessous.
import { ChannelAvatar } from "@/components/channel-avatar"
import { Empty, heatFill, panel } from "@/components/overview/parts"
import { fmt, pct } from "@/lib/format"
import { cn } from "@/lib/utils"
import { useScrollCue } from "@/lib/scroll-cue"
import { usePhone } from "@/lib/use-phone"
import type { MatrixData } from "@/legacy/bridge"

export function Matrix({ data, label }: { data: MatrixData | null; label: string }) {
  const phone = usePhone()
  if (!data || data.rows.length < 2) return <Empty>Il faut au moins deux éléments avec des viewers actifs sur cette période.</Empty>
  const keys = data.rows
  return phone ? <MatrixList label={label} keys={keys} /> : <MatrixTable data={data} label={label} keys={keys} />
}

/** Téléphone (lot D6) : un bloc par ligne de la matrice, une ligne par autre élément, au lieu du tableau à faire glisser.
 *  La case d'un élément avec lui-même, vide dans le tableau, n'est pas reprise. */
function MatrixList({ label, keys }: { label: string; keys: MatrixData["rows"] }) {
  return (
    <div className={cn(panel, "surface-dense overflow-hidden")}>
      <p className="border-b border-nebula-border px-3.5 py-2.5 text-[11px] leading-snug text-dusk">{label} chaque jeu, vus aussi chez :</p>
      <ol className="divide-y divide-nebula-border">
        {keys.map((row, n) => (
          <li key={row.k} className="grid grid-cols-[20px_minmax(0,1fr)] gap-x-3 px-3.5 py-3.5">
            <span aria-hidden className="pt-0.5 text-right font-mono text-xs text-dusk tabular-nums">{n + 1}</span>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-x-2 text-[13px] font-medium [overflow-wrap:anywhere]">
                {row.who && <ChannelAvatar {...row.who} />}
                {row.k}
                <span className="font-mono text-xs font-normal text-muted-foreground">({fmt(row.size)})</span>
              </p>
              <ul className="mt-2 grid gap-[3px]">
                {row.cells.map((cell, i) =>
                  cell ? (
                    <li key={keys[i].k} title={`${cell.n} viewers actifs en commun`} style={heatFill(cell.r)} className="flex items-center justify-between gap-3 rounded-[7px] bg-(--case-fond) px-2.5 py-1.5">
                      <span className="min-w-0 text-[12.5px] [overflow-wrap:anywhere]">{keys[i].k}</span>
                      <span className="shrink-0 font-mono text-[12.5px] tabular-nums">{pct(cell.r)} <span className="text-[11px] opacity-(--chaleur-opacite)">· {fmt(cell.n)}</span></span>
                    </li>
                  ) : null,
                )}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

function MatrixTable({ data, label, keys }: { data: MatrixData; label: string; keys: MatrixData["rows"] }) {
  const cue = useScrollCue<HTMLDivElement>("Matrice de chevauchement entre jeux")
  return (
    <div ref={cue} className={cn(panel, "surface-dense scroll-cue relative overflow-x-auto p-2")}>
      <table className="w-full border-separate border-spacing-[3px] font-mono text-[12.5px] tabular-nums">
        <thead>
          <tr>
            <th className="px-1 text-left align-bottom font-sans text-[11px] font-medium text-dusk max-sm:min-w-32 sm:w-56">{label} la ligne, vus aussi chez la colonne</th>
            {keys.map((k) => (
              <th key={k.k} className="px-2 pb-1 align-bottom font-sans text-xs font-medium text-foreground">
                {k.who ? (
                  <span className="flex flex-col items-center gap-1.5"><ChannelAvatar {...k.who} size={28} /><span>{k.k}</span></span>
                ) : (
                  <span className="block max-w-[120px] truncate" title={k.k}>{k.k}</span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {keys.map((row) => (
            <tr key={row.k} className="group">
              <th className="pr-2 pl-1 text-left font-sans text-[13px] font-medium whitespace-nowrap">
                <span className="inline-flex items-center gap-2">
                  {row.who && <ChannelAvatar {...row.who} />}
                  <span className="max-w-[180px] truncate max-sm:max-w-[7.5rem]" title={row.k}>{row.k}</span>
                  <span className="font-mono text-xs font-normal text-muted-foreground">({fmt(row.size)})</span>
                </span>
              </th>
              {row.cells.map((cell, i) =>
                cell ? (
                  <td key={i} title={`${cell.n} viewers actifs en commun`} style={heatFill(cell.r)} className="rounded-[7px] bg-(--case-fond) px-3 py-2 text-center whitespace-nowrap transition-[filter] group-hover:brightness-110">
                    {pct(cell.r)}
                    <span className="block text-[11px] opacity-(--chaleur-opacite)">{fmt(cell.n)}</span>
                  </td>
                ) : (
                  <td key={i} aria-label="même élément" className="rounded-[7px] bg-[repeating-linear-gradient(135deg,var(--hachure-vide)_0_2px,transparent_2px_6px)] px-3 py-2 text-center text-dusk"></td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
