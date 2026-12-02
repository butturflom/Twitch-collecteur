// Partie « En commun » de l'onglet Audiences : ce que les chaînes partagent, sans ordre ni sens. Données : legacy:overlap.
// Le filtre de viewers ne s'applique qu'ici ; il passe par setOverlapFilter(), qui recalcule la page.
import { useId, useState } from "react"
import { OverlapIcon } from "@/components/app-sidebar"
import { ChannelAvatar } from "@/components/channel-avatar"
import { Empty, panel } from "@/components/overview/parts"
import { fmt, pct } from "@/lib/format"
import { useScrollCue } from "@/lib/scroll-cue"
import { cn } from "@/lib/utils"
import type { MatrixData, OverlapData } from "@/legacy/bridge"
import { Block, Note, Part, RankList } from "./parts"

/** Filtre de viewers : contrôle segmenté (grille 2 × 2 sur téléphone), avec le nombre de viewers de chaque groupe. */
function FilterBar({ d }: { d: OverlapData }) {
  return (
    <div className="mb-7">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
        <span className="text-[13px] font-medium text-dusk">Viewers</span>
        <div role="radiogroup" aria-label="Viewers pris en compte" className="grid w-full grid-cols-2 gap-1 rounded-[14px] border border-border bg-well p-1 sm:inline-flex sm:w-auto sm:flex-wrap sm:gap-0.5 sm:rounded-xl sm:p-[3px]">
          {d.filters.map((f) => {
            const on = f.key === d.filter
            return (
              <button
                key={f.key}
                type="button"
                role="radio"
                aria-checked={on}
                title={f.tip}
                onClick={() => window.setOverlapFilter?.(f.key)}
                className={cn(
                  "inline-flex min-h-12 flex-wrap items-center justify-center gap-x-1.5 rounded-[10px] px-3 py-1.5 text-center text-[13px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-9 sm:rounded-lg",
                  on ? "bg-primary text-primary-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-well" : "text-muted-foreground hover:bg-card hover:text-foreground",
                )}
              >
                {f.label}
                <span className={cn("font-mono text-[11.5px]", on ? "text-primary-foreground" : "text-dusk")}>{fmt(f.count)}</span>
              </button>
            )
          })}
        </div>
        <span className="text-[13px] text-dusk">Ce filtre ne change que « En commun ».</span>
      </div>
      {d.filterNote && (
        <p className="mt-3 max-w-[72ch] text-[13px] leading-relaxed text-muted-foreground">
          « En commun » est calculé sur les <b className="font-semibold text-foreground">{fmt(d.filterNote.count)}</b> viewers actifs qui {d.filterNote.desc}, soit {pct(d.filterNote.share)} des {fmt(d.filterNote.total)}.
        </p>
      )}
    </div>
  )
}

type Cell = MatrixData["rows"][number]["cells"][number]

/** Teinte Orbit Purple d'une case, plafonnée à 60 % : le texte foncé reste au-dessus de 4,5:1. `strong` : le nombre du dessous passe à l'encre pleine. */
function tint(cell: Cell, max: number) {
  if (!cell || !cell.n) return { style: undefined, strong: false }
  const t = (cell.r ?? 0) / max
  return { style: { background: `rgba(var(--accent-rgb), ${(0.06 + t * 0.54).toFixed(2)})` }, strong: t > 0.4 }
}

/** Matrice complète : les colonnes ne portent que la planète de la chaîne, dans l'ordre des lignes (nom au survol et pour les lecteurs d'écran). Directionnelle : ligne → colonne. */
function Matrix({ data, max }: { data: MatrixData; max: number }) {
  const cue = useScrollCue<HTMLDivElement>()
  return (
    <div ref={cue} className={cn(panel, "scroll-cue relative overflow-x-auto")}>
      <table className="w-full min-w-[480px] border-collapse font-mono text-[12px] tabular-nums">
        <caption className="sr-only">Part des viewers actifs de chaque chaîne (ligne) vus aussi chez une autre (colonne), puis le nombre de personnes. Lecture de la ligne vers la colonne : la case de A vers B n’est pas celle de B vers A.</caption>
        <thead>
          <tr className="border-b border-border bg-faint">
            <th className="py-2.5 pr-1 pl-3.5 text-left align-middle font-sans text-[11.5px] leading-snug font-medium text-dusk">
              Viewers actifs de ↓<span className="block">vus aussi chez →</span>
            </th>
            {data.rows.map((c) => (
              <th key={c.k} title={c.k} className="px-0.5 py-2.5 text-center">
                {c.who && <ChannelAvatar {...c.who} size={22} />}
                <span className="sr-only">{c.k}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row) => (
            <tr key={row.k} className="border-t border-hairline">
              <th className="py-1.5 pr-1 pl-3.5 text-left font-sans text-[13px] font-medium whitespace-nowrap">
                <span className="inline-flex items-center gap-2">
                  {row.who && <ChannelAvatar {...row.who} />}
                  <span className="max-w-[12ch] truncate" title={row.k}>{row.k}</span>
                </span>
              </th>
              {row.cells.map((cell, i) => {
                if (!cell) return <td key={i} aria-label="même chaîne" className="bg-[repeating-linear-gradient(135deg,var(--hatch)_0_2px,transparent_2px_6px)]" />
                const { style, strong } = tint(cell, max)
                return (
                  <td key={i} title={`${row.k} vers la colonne ${data.rows[i].k} : ${fmt(cell.n)} en commun`} style={style} className="border-2 border-card px-0.5 py-1.5 text-center leading-tight whitespace-nowrap text-foreground">
                    {cell.n ? pct(cell.r) : <span className="text-dusk">—</span>}
                    {cell.n > 0 && <span className={cn("block text-[10.5px]", strong ? "text-foreground" : "text-muted-foreground")}>{fmt(cell.n)}</span>}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Téléphone : « Viewers actifs de [chaîne] » et la liste de ses cases (le sens reste ligne → colonne) ; la matrice entière à la demande. */
function MatrixPhone({ data, max }: { data: MatrixData; max: number }) {
  const [sel, setSel] = useState(0)
  const [all, setAll] = useState(false)
  const id = useId()
  const row = data.rows[Math.min(sel, data.rows.length - 1)]
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <label htmlFor={id} className="text-[13px] font-medium text-dusk">Viewers actifs de</label>
        <select
          id={id}
          value={sel}
          onChange={(e) => setSel(Number(e.target.value))}
          className="h-12 min-w-0 flex-1 rounded-xl border border-field-edge bg-card px-3 text-[15px] font-medium text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {data.rows.map((r, i) => <option key={r.k} value={i}>{r.k}</option>)}
        </select>
      </div>
      <p className="mt-3 mb-2 text-[13px] text-dusk">vus aussi chez →</p>
      <ul className={cn(panel, "px-4 py-1")}>
        {row.cells.map((cell, i) => {
          if (!cell) return null
          const col = data.rows[i]
          const { style, strong } = tint(cell, max)
          return (
            <li key={col.k} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-hairline py-2.5 first:border-t-0">
              <span className="inline-flex min-w-0 items-center gap-2 text-[14px] font-medium">
                {col.who && <ChannelAvatar {...col.who} />}<span className="truncate">{col.k}</span>
              </span>
              <span style={style} className="min-w-[5.5rem] rounded-lg px-2.5 py-1 text-right font-mono text-[13px] leading-tight text-foreground tabular-nums">
                {cell.n ? pct(cell.r) : <span className="text-dusk">—</span>}
                {cell.n > 0 && <span className={cn("block text-[11px]", strong ? "text-foreground" : "text-muted-foreground")}>{fmt(cell.n)} pers.</span>}
              </span>
            </li>
          )
        })}
      </ul>
      <button
        type="button"
        aria-expanded={all}
        onClick={() => setAll((o) => !o)}
        className="mt-3 inline-flex min-h-12 items-center rounded-md text-[14px] font-medium text-primary-soft underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {all ? "Masquer la matrice entière" : "Voir la matrice entière"}
      </button>
      {all && <div className="mt-2"><Matrix data={data} max={max} /></div>}
    </div>
  )
}

export function Commun({ d }: { d: OverlapData }) {
  // teinte relative à la plus forte case : les parts entre chaînes sont souvent de quelques pour cent
  const max = Math.max(0, ...d.matrix.rows.flatMap((r) => r.cells.map((c) => c?.r ?? 0))) || 1
  return (
    <Part id="aud-commun" icon={<OverlapIcon />} title="En commun" sub={<>Qui écrit chez plusieurs de tes chaînes, <b>sans ordre ni sens</b> : deux chaînes partagent des viewers actifs, c’est tout ce que ces chiffres disent.</>}>
      <FilterBar d={d} />
      <div className="grid items-start gap-x-6 gap-y-10 lg:grid-cols-2">
        <Block title="Paires les plus proches">
          {d.pairs.length ? (
            <>
              <RankList
                rows={d.pairs.map((p) => ({
                  key: p.a.c + "+" + p.b.c,
                  v: p.share,
                  right: <><b className="font-medium text-foreground">{pct(p.share)}</b> · {fmt(p.n)} pers.</>,
                  label: (
                    <span className="flex min-w-0 items-center gap-1.5">
                      <ChannelAvatar {...p.a} /><span className="truncate" title={p.a.c}>{p.a.c}</span>
                      {/* deux cercles et pas une flèche : une paire n'a pas de sens, ce n'est pas un trajet */}
                      <span role="img" aria-label="et" className="inline-flex shrink-0 text-dusk"><OverlapIcon className="size-3.5" /></span>
                      <ChannelAvatar {...p.b} /><span className="truncate" title={p.b.c}>{p.b.c}</span>
                    </span>
                  ),
                }))}
              />
              <Note>
                Part des viewers actifs de la première chaîne (la plus petite des deux) qu’on voit aussi écrire chez la seconde, puis le nombre de personnes en commun. Les paires qui se ressemblent le plus (communs ÷ viewers des deux réunies), rangées sur ce pourcentage. Le signe entre les deux noms n’a pas de sens de lecture : ce n’est pas un trajet.
              </Note>
            </>
          ) : (
            <Empty>Aucune paire : il faut au moins un viewer actif en commun entre deux chaînes sur cette période.</Empty>
          )}
        </Block>
        <Block title="Entre chaînes">
          {d.matrix.rows.length >= 2 ? (
            <>
              <div className="max-sm:hidden"><Matrix data={d.matrix} max={max} /></div>
              <div className="sm:hidden"><MatrixPhone data={d.matrix} max={max} /></div>
              <Note>
                Chaque case = % des viewers actifs de la <b>ligne</b> qu’on a aussi vus écrire dans la <b>colonne</b>. Le chiffre en dessous est le nombre de personnes. Les colonnes suivent l’ordre des lignes.
                {d.chans > d.matrix.rows.length && <> Les {d.matrix.rows.length} chaînes qui ont le plus de viewers actifs, sur {fmt(d.chans)}.</>}
              </Note>
            </>
          ) : (
            <Empty>Il faut au moins deux chaînes avec des viewers actifs sur cette période.</Empty>
          )}
        </Block>
      </div>
    </Part>
  )
}
