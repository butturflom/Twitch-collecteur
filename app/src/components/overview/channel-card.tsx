// Carte d'une chaîne suivie : état du live, jeu, quatre mesures et part des viewers qui écrivent pendant le live.
import { ArrowRight, Eye, Gamepad2 } from "lucide-react"
import { LangBadge } from "@/components/lang-badge"
import { ChannelAvatar } from "@/components/channel-avatar"
import { Hint } from "@/components/ui/hint"
import { LiveBadge, OfflineBadge } from "@/components/ui/live-badge"
import { panel } from "./parts"
import { fmt, fmt1, pct } from "@/lib/format"
import { useAvatarColor } from "@/lib/avatar-color"
import { cn } from "@/lib/utils"
import type { ChannelInfo } from "@/legacy/bridge"

function Metric({ label, value, title, className }: { label: string; value: string; title?: string; className?: string }) {
  return (
    <div className={cn("min-w-0 rounded-[10px] border border-nebula-border bg-white/[.02] px-2.5 py-2 max-sm:px-2 max-sm:py-1.5", className)}>
      {/* le libellé lui-même ouvre la définition (souligné en pointillés) : pas d'icône qui mange la largeur */}
      <div className="flex min-w-0 text-[11px] text-muted-foreground">
        {title ? (
          <Hint className="min-w-0 text-muted-foreground" trigger={<span className="truncate underline decoration-dusk decoration-dotted underline-offset-[3px]">{label}</span>}>{title}</Hint>
        ) : (
          <span className="truncate">{label}</span>
        )}
      </div>
      <div className="mt-0.5 font-mono text-[15px] font-medium text-foreground tabular-nums">{value}</div>
    </div>
  )
}

const PEAK_HINT = "Le pic de viewers relevé sur la période (un relevé toutes les 2 minutes environ)"

/** Compte de la période : sans aucun relevé, « 0 » n'est pas une mesure (« — »). */
const count = (n: number, noData: boolean) => (noData && n === 0 ? "—" : fmt(n))

export function ChannelCard({ ch, noData }: { ch: ChannelInfo; noData: boolean }) {
  // l'ambiance de la carte reprend la couleur dominante du logo du streamer
  const color = useAvatarColor(ch.img, ch.color)
  return (
    <article
      className={cn(panel, "relative flex min-w-0 flex-col overflow-hidden p-4 max-sm:p-3")}
      style={{ "--c": color } as React.CSSProperties}
    >
      <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-(--c) to-transparent to-80%" />

      <header className="relative flex min-w-0 items-center gap-3">
        <ChannelAvatar {...ch} color={color} size={40} asleep={ch.live === false} />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <h3 className="truncate text-[14.5px] font-semibold tracking-[-0.015em]">{ch.c}</h3>
            <LangBadge langs={ch.langs} className="h-[18px]" />
          </div>
          {/* le jeu a sa ligne sous le badge, pour ne pas être coupé et garder les cartes d'une rangée alignées ; sur téléphone
              (une carte par rangée), il reste à côté quand la place suffit */}
          <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground sm:flex-col sm:items-start">
            {ch.live === true ? (
              <>
                <LiveBadge />
                {ch.game && (
                  <span className="flex max-w-full min-w-0 items-center gap-1" title={ch.title}>
                    <Gamepad2 className="size-3.5 shrink-0" /><span className="truncate">{ch.game}</span>
                  </span>
                )}
              </>
            ) : ch.live === false ? (
              <OfflineBadge />
            ) : (
              <span>État inconnu</span>
            )}
          </div>
        </div>
      </header>

      {/* deux échelles de temps, jamais mélangées : la période choisie en haut de page, puis l'instant présent */}
      {/* sur téléphone, la carte est compacte : les trois chiffres de la période sur une rangée, qui passe à la ligne plutôt que de rogner */}
      <div className="relative mt-3.5 max-sm:mt-2.5">
        <p className="mb-1 text-[11px] text-dusk">Sur la période</p>
        <div className="grid grid-cols-2 gap-1.5 max-sm:flex max-sm:flex-wrap max-sm:[&>*]:flex-auto">
          <div className="col-span-2">
            <Metric label="Viewers max" title={PEAK_HINT} value={ch.peak != null ? fmt(ch.peak) : "—"} />
          </div>
          <Metric label="Actifs" title="Viewers différents de cette chaîne qui ont écrit au moins un message sur la période" value={count(ch.uniq, noData)} />
          <Metric label="Messages" value={count(ch.msgs, noData)} />
        </div>
        <p className="mt-2.5 mb-1 text-[11px] text-dusk max-sm:mt-2">Maintenant</p>
        <Metric className="max-sm:flex max-sm:items-baseline max-sm:justify-between max-sm:gap-3" label="Msg/min (5 min)" title="Messages par minute sur les 5 dernières minutes" value={ch.recent != null ? fmt1(ch.recent) : "—"} />
      </div>

      {ch.wrote != null && (
        <div className="relative mt-3 max-sm:mt-2.5">
          <div className="mb-1 flex items-baseline justify-between text-xs">
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              Ont écrit pendant ce live
              <Hint label="Ont écrit pendant ce live">Viewers différents qui ont écrit depuis le début du live, divisés par le nombre moyen de viewers depuis le début du live.</Hint>
            </span>
            <span className="font-mono font-medium tabular-nums">{pct(ch.wrote)}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
            <div className="h-full rounded-full bg-(--c)" style={{ width: `${Math.min(100, Math.max(1, ch.wrote * 100))}%` }} />
          </div>
        </div>
      )}

      <button
        type="button"
        data-open={ch.c}
        className="relative mt-3.5 inline-flex min-h-6 items-center gap-1 self-start max-sm:mt-1 max-sm:-mb-1.5 max-sm:min-h-11 rounded-md text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        Voir le détail <ArrowRight className="pointer-events-none size-3.5" />
      </button>
    </article>
  )
}

/** Petit chiffre d'une mini-carte : libellé discret au-dessus, valeur en chiffres tabulaires. */
function Mini({ label, value, title }: { label: string; value: string; title?: string }) {
  return (
    <div className="min-w-0" title={title}>
      <dt className="truncate text-[11px] text-muted-foreground">{label}</dt>
      <dd className="font-mono text-[13px] font-medium text-foreground tabular-nums">{value}</dd>
    </div>
  )
}

/**
 * Mini-carte d'une chaîne en direct (ou d'état inconnu) de la Vue d'ensemble : planète, nom, jeu, viewers en direct, puis les
 * chiffres de la période. Toute la carte mène à « Par chaîne » (data-open, géré par le pont legacy) ; le détail complet y est.
 */
export function ChannelMini({ ch, noData }: { ch: ChannelInfo; noData: boolean }) {
  const color = useAvatarColor(ch.img, ch.color)
  return (
    <button
      type="button"
      data-open={ch.c}
      aria-label={`${ch.c} : voir le détail dans Par chaîne`}
      className={cn(panel, "relative flex min-w-0 flex-col gap-2 overflow-hidden p-3 text-left transition-colors hover:border-white/20 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&>*]:pointer-events-none")}
      style={{ "--c": color } as React.CSSProperties}
    >
      <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-(--c) to-transparent to-80%" />
      <div className="flex min-w-0 items-center gap-2.5">
        <ChannelAvatar {...ch} color={color} size={32} asleep={ch.live === false} />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-[13.5px] font-semibold tracking-[-0.015em]">{ch.c}</span>
            <LangBadge langs={ch.langs} className="h-[18px]" />
          </div>
          <div className="mt-0.5 flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
            {ch.live === true ? (
              ch.game ? <><Gamepad2 className="size-3.5 shrink-0" /><span className="truncate">{ch.game}</span></> : <LiveBadge />
            ) : <span>État inconnu</span>}
          </div>
        </div>
        {ch.live === true && ch.viewers != null && (
          <span className="flex shrink-0 items-center gap-1 font-mono text-[15px] font-semibold text-foreground tabular-nums" title="Viewers en direct">
            <Eye aria-hidden className="size-3.5 text-muted-foreground" />{fmt(ch.viewers)}
          </span>
        )}
      </div>
      {ch.live === true && ch.game && <LiveBadge className="self-start" />}
      <dl className="grid grid-cols-4 gap-x-2 max-[340px]:grid-cols-2 max-[340px]:gap-y-1.5">
        <Mini label="Max" title={PEAK_HINT} value={ch.peak != null ? fmt(ch.peak) : "—"} />
        <Mini label="Actifs" title="Viewers différents qui ont écrit au moins un message sur la période" value={count(ch.uniq, noData)} />
        <Mini label="Msg" title="Messages sur la période" value={count(ch.msgs, noData)} />
        <Mini label="Msg/min" title="Messages par minute sur les 5 dernières minutes" value={ch.recent != null ? fmt1(ch.recent) : "—"} />
      </dl>
      {ch.wrote != null && (
        <div title="Part des viewers qui ont écrit pendant ce live">
          <div className="mb-0.5 flex items-baseline justify-between text-[11px] text-muted-foreground">
            <span>Ont écrit pendant ce live</span>
            <span className="font-mono font-medium text-foreground tabular-nums">{pct(ch.wrote)}</span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-white/5">
            <div className="h-full rounded-full bg-(--c)" style={{ width: `${Math.min(100, Math.max(1, ch.wrote * 100))}%` }} />
          </div>
        </div>
      )}
    </button>
  )
}

/**
 * Ligne compacte d'une chaîne hors ligne : ses chiffres de la période et le lien vers son détail.
 * Une chaîne hors ligne n'a ni viewers ni messages « maintenant » à montrer : une carte entière serait presque vide.
 */
export function ChannelRow({ ch, noData }: { ch: ChannelInfo; noData: boolean }) {
  const color = useAvatarColor(ch.img, ch.color)
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 px-3.5 py-2.5 max-sm:gap-x-3">
      <div className="flex min-w-0 flex-1 basis-44 items-center gap-2.5 max-sm:basis-0 max-sm:flex-wrap max-sm:gap-y-1">
        <ChannelAvatar {...ch} color={color} size={28} asleep={ch.live === false} />
        <span className="truncate text-[13.5px] font-medium">{ch.c}</span>
        <LangBadge langs={ch.langs} className="h-[18px]" />
      </div>
      {/* sur téléphone, les trois chiffres occupent leur propre ligne, sous le nom et le lien */}
      <dl className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-xs max-sm:order-last max-sm:grid max-sm:basis-full max-sm:grid-cols-3 max-sm:gap-x-2">
        <div className="flex items-baseline gap-1.5 max-sm:flex-col max-sm:gap-0" title={PEAK_HINT}>
          <dt className="text-muted-foreground">Viewers max</dt>
          <dd className="font-mono text-[13px] font-medium text-foreground tabular-nums">{ch.peak != null ? fmt(ch.peak) : "—"}</dd>
        </div>
        <div className="flex items-baseline gap-1.5 max-sm:flex-col max-sm:gap-0">
          <dt className="text-muted-foreground">Actifs</dt>
          <dd className="font-mono text-[13px] font-medium text-foreground tabular-nums">{count(ch.uniq, noData)}</dd>
        </div>
        <div className="flex items-baseline gap-1.5 max-sm:flex-col max-sm:gap-0">
          <dt className="text-muted-foreground">Messages</dt>
          <dd className="font-mono text-[13px] font-medium text-foreground tabular-nums">{count(ch.msgs, noData)}</dd>
        </div>
      </dl>
      <button
        type="button"
        data-open={ch.c}
        className="inline-flex min-h-6 items-center gap-1 rounded-md text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none max-sm:min-h-11"
      >
        Voir le détail <ArrowRight className="pointer-events-none size-3.5" />
      </button>
    </div>
  )
}
