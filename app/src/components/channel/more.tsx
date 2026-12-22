// « Par chaîne » : les indicateurs de la chaîne. En tête, une grille « Bento » comme celle de la Vue d'ensemble (DESIGN.md §5 ;
// mêmes groupes par source : ce que Twitch annonce, ce que le chat compte) avec les indicateurs de tête (`main`). Les autres (`more` :
// communauté, soutiens, modération) suivent dans un bandeau compact dépliable. Même liste de chiffres qu'avant : rien n'est retiré.
import { useId, useState } from "react"
import { ChevronDown } from "lucide-react"
import { Hint } from "@/components/ui/hint"
import { StatCard, Sparkline } from "@/components/ui/stat-card"
import { Cluster, Dot, MAIN, MAIN_LONG, MAIN_PAIR, SUB } from "@/components/overview/activity"
import { panel } from "@/components/overview/parts"
import { fmt } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { Kpi, LiveToday } from "@/legacy/bridge"

/** Indicateurs annoncés par Twitch (relevés de l'API) ; tous les autres viennent du chat. */
const TWITCH = new Set(["Viewers max", "Followers"])

/** Au-delà de ce nombre de caractères, la précision peut être coupée à deux lignes : on la rend alors cliquable pour la lire en entier. */
const SHORT = 34

function Cell({ k }: { k: Kpi }) {
  const hint = k.hint?.trim()
  const trend = k.trend && k.trend.length > 1 ? k.trend : null
  return (
    <div className="min-w-0 border-r border-b border-nebula-border px-3.5 py-2.5">
      <dt className="line-clamp-2 text-[12px] leading-[1.05rem] text-muted-foreground">{k.label}</dt>
      <dd className="mt-0.5">
        <div className="flex min-w-0 flex-wrap items-end justify-between gap-x-2">
          <span className="text-[1.15rem] leading-7 font-semibold tracking-[-0.02em] whitespace-nowrap tabular-nums">{k.value}</span>
          {trend && <Sparkline values={trend} className="mb-1 h-6 w-14 shrink-0" />}
        </div>
        {hint && (
          hint.length > SHORT ? (
            <Hint side="bottom" className="mt-0.5 block max-w-full text-left text-[12px] leading-4 font-normal text-dusk"
              trigger={<span className="line-clamp-2 text-left">{hint}</span>}>
              <b className="font-semibold text-foreground">{k.label}</b> : {hint}
            </Hint>
          ) : (
            <p className="mt-0.5 text-[12px] leading-4 text-dusk">{hint}</p>
          )
        )}
      </dd>
    </div>
  )
}

/** Le chiffre principal de chaque groupe domine (MAIN) ; les autres suivent, plus petits (SUB). */
function Card({ k, main }: { k: Kpi; main: boolean }) {
  return (
    <StatCard
      variant="plain"
      className={main ? cn(MAIN, MAIN_PAIR, k.value.length > 7 && MAIN_LONG) : SUB}
      label={/^messages/i.test(k.label) ? <><Dot tone="msg" />{k.label}</> : k.label}
      value={k.value}
      hint={k.hint || undefined}
      trend={k.trend ?? undefined}
      trendLabel={k.trendLabel || undefined}
    />
  )
}

/**
 * Sur « Aujourd'hui », l'ancien code retire « Viewers max » des indicateurs : le bloc « Live du jour » le porte. Ce bloc est désormais
 * dans l'onglet « Lives et raids » : on reprend en tête son chiffre déjà calculé (aucun calcul nouveau), avec la moyenne.
 */
function livePeak(live: LiveToday | null): Kpi | null {
  if (!live || !live.today.length) return null
  const peak = live.total?.peak ?? live.today[0].peak
  const avg = live.total?.avg ?? live.today[0].avg
  if (peak == null) return null
  return { label: "Viewers max", value: fmt(peak), hint: `${live.today.length > 1 ? `${live.today.length} lives aujourd'hui` : "live du jour"}${avg != null ? ` · moyenne : ${fmt(avg)}` : ""}` }
}

export function ChannelBento({ main, live, inLive }: { main: Kpi[]; live: LiveToday | null; /** « Viewers max » est dans le live du jour */ inLive: boolean }) {
  const peak = inLive ? livePeak(live) : null
  const twitch = [...(peak ? [peak] : []), ...main.filter((k) => TWITCH.has(k.label))]
  const chat = main.filter((k) => !TWITCH.has(k.label))
  if (!twitch.length && !chat.length) return null
  return (
    <div role="region" aria-label="Indicateurs de la chaîne" className={cn(panel, "mt-3 flex flex-wrap overflow-hidden sm:mt-4")}>
      {twitch.length > 0 && (
        <Cluster head="Sur Twitch · nombre annoncé" tone="twitch" className="flex-[1_1_19rem]">
          {twitch.map((k, i) => <Card key={k.label} k={k} main={i === 0} />)}
        </Cluster>
      )}
      {chat.length > 0 && (
        <Cluster head="Dans le chat · viewers actifs" tone="chat" className="flex-[2_1_34rem]">
          {chat.map((k, i) => <Card key={k.label} k={k} main={i === 0} />)}
        </Cluster>
      )}
    </div>
  )
}

/** Ouvert ou replié : gardé le temps de la visite (la page est recréée à chaque changement de chaîne). */
let moreOpen = false

/** Les indicateurs secondaires, dans un bandeau compact qui se déplie (bouton accessible, contenu toujours dans la page une fois ouvert). */
export function MoreKpis({ more }: { more: Kpi[] }) {
  const [open, setOpen] = useState(moreOpen)
  const id = useId()
  if (!more.length) return null
  const names = more.slice(0, 4).map((k) => k.label.toLowerCase()).join(", ")
  return (
    <div className={cn(panel, "mt-3 overflow-hidden")}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => { moreOpen = !open; setOpen(!open) }}
        className="flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left transition-colors hover:bg-(--encart-fond) focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset sm:min-h-11 sm:px-[18px]"
      >
        <span className="min-w-0 flex-1">
          <span className="text-[13.5px] font-semibold">Autres indicateurs</span>
          <span className="ml-2 text-xs text-muted-foreground tabular-nums">{more.length}</span>
          <span className="block truncate text-xs text-dusk max-sm:hidden">{names}…</span>
        </span>
        <span className="text-xs text-muted-foreground max-sm:hidden">{open ? "Replier" : "Déplier"}</span>
        <ChevronDown aria-hidden className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")} />
      </button>
      <div id={id} hidden={!open} className="border-t border-nebula-border">
        {/* chaque cellule trace son bord droit et bas ; le recul d'1 px les fait sortir de la découpe : filets propres quelle que soit la dernière rangée */}
        <dl aria-label="Autres indicateurs de la chaîne" className="-mr-px -mb-px grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
          {more.map((k) => <Cell key={k.label} k={k} />)}
        </dl>
      </div>
    </div>
  )
}
