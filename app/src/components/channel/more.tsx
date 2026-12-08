// « Par chaîne » : tous les indicateurs de la chaîne dans une seule grille dense (les 5 de tête, puis la communauté et les événements).
// Même liste de chiffres qu'avant : rien n'est replié ni retiré. Le libellé et la valeur se lisent d'un coup d'œil ; la précision
// (le « hint » de l'ancien code) tient sur deux lignes, et le texte entier s'ouvre au clic ou au toucher quand il est plus long.
import { Hint } from "@/components/ui/hint"
import { Sparkline } from "@/components/ui/stat-card"
import { panel } from "@/components/overview/parts"
import { cn } from "@/lib/utils"
import type { Kpi } from "@/legacy/bridge"

/** Au-delà de ce nombre de caractères, la précision peut être coupée à deux lignes : on la rend alors cliquable pour la lire en entier. */
const SHORT = 34

function Cell({ k, main }: { k: Kpi; main: boolean }) {
  const hint = k.hint?.trim()
  const trend = k.trend && k.trend.length > 1 ? k.trend : null
  return (
    <div className="min-w-0 border-r border-b border-nebula-border px-3.5 py-3">
      <dt className={cn("line-clamp-2 min-h-[2.1em] text-[12px] leading-[1.05rem]", main ? "font-medium text-muted-foreground" : "text-dusk")}>{k.label}</dt>
      <dd className="mt-1">
        <div className="flex min-w-0 flex-wrap items-end justify-between gap-x-2">
          <span className={cn("font-mono leading-7 font-semibold tracking-[-0.02em] whitespace-nowrap tabular-nums", main ? "text-[1.4rem] max-sm:text-[1.2rem]" : "text-[1.2rem] max-sm:text-[1.1rem]")}>{k.value}</span>
          {trend && <Sparkline values={trend} className="mb-1 h-6 w-14 shrink-0" />}
        </div>
        {trend && k.trendLabel && <p aria-hidden className="mt-0.5 text-right text-[11px] leading-4 text-dusk">{k.trendLabel}</p>}
        {hint && (
          hint.length > SHORT ? (
            <Hint
              side="bottom"
              className="mt-1 block max-w-full text-left text-[12px] leading-4 font-normal text-dusk"
              trigger={<span className="line-clamp-2 text-left">{hint}</span>}
            >
              <b className="font-semibold text-foreground">{k.label}</b> : {hint}
            </Hint>
          ) : (
            <p className="mt-1 text-[12px] leading-4 text-dusk">{hint}</p>
          )
        )}
      </dd>
    </div>
  )
}

/** items : les indicateurs de tête (`main`) puis les autres (`more`), dans l'ordre de l'ancien code. */
export function ChannelKpis({ main, more }: { main: Kpi[]; more: Kpi[] }) {
  const all = [...main.map((k) => ({ k, main: true })), ...more.map((k) => ({ k, main: false }))]
  if (!all.length) return null
  return (
    <div className={cn(panel, "mt-5 overflow-hidden")}>
      {/* chaque cellule trace son bord droit et bas ; le recul d'1 px les fait sortir de la découpe : filets propres quelle que soit la dernière rangée */}
      <dl aria-label="Indicateurs de la chaîne" className="-mr-px -mb-px grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
        {all.map(({ k, main }) => <Cell key={k.label} k={k} main={main} />)}
      </dl>
    </div>
  )
}
