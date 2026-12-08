// Onglet « Par chaîne », en React. Les chiffres viennent de l'ancien code (événement legacy:channel).
import { ChannelAvatar } from "@/components/channel-avatar"
import { BarChart } from "@/components/charts/bar-chart"
import { LineChart } from "@/components/charts/line-chart"
import { Empty, MeterList, Section, panel } from "@/components/overview/parts"
import { API_NOTE, ChannelPicker, ClipLink, Hero, Two } from "@/components/shared/blocks"
import { JumpPills, regionOf, scrollUnderHeader } from "@/components/shared/jump-nav"
import { fmt, fmt1, pct } from "@/lib/format"
import { cn } from "@/lib/utils"
import { usePhone } from "@/lib/use-phone"
import { ArrowRight } from "lucide-react"
import { History } from "./history"
import { LiveDay } from "./live"
import { ChannelKpis } from "./more"
import { RaidsBlock } from "./raid-group"
import { ALSO_BASE_MIN, Universe } from "./universe"
import { useChannelData, type ChannelData } from "@/legacy/bridge"

/** « Aller à », sur ordinateur seulement (sur téléphone, la page est repliée). Un second titre sert de repli : « Son univers » n'existe pas sans voisines ni tailles. */
const JUMPS: [string, string][] = [
  ["Son univers", "Voisinage"],
  ["Messages par minute", "Audience et chat"],
  ["Raids", "Raids"],
  ["Historique", "Historique"],
]
const ALSO_TITLE = "Ses viewers actifs écrivent aussi chez"
function jumpTo(title: string) {
  const region = regionOf(title) ?? (title === "Son univers" ? regionOf(ALSO_TITLE) : null)
  if (region) scrollUnderHeader(region)
}

const goLink = "group flex min-h-16 min-w-0 items-center gap-3 rounded-2xl border border-nebula-border bg-deep-space px-4 py-3 text-left transition-colors hover:border-input hover:bg-white/[.03] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&>*]:pointer-events-none"

/** data : l'attribut lu par l'ancien code pour le clic (data-chat, data-goto…). */
function GoCard({ title, text, data }: { title: string; text: string; data: Record<string, string> }) {
  return (
    <button type="button" className={goLink} {...data}>
      <span className="min-w-0 flex-1">
        <span className="block text-[13.5px] font-semibold">{title}</span>
        <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{text}</span>
      </span>
      <ArrowRight aria-hidden className="size-4 shrink-0 text-dusk transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
    </button>
  )
}

/** Ce qui n'est plus détaillé ici : types de messages et ambiance (onglet Chat, déjà sur cette chaîne), changements de jeu (Par jeu), clips. */
function SeeAlso({ ch }: { ch: string }) {
  return (
    <Section className="mt-9" title="Voir aussi" fold={{ summary: "Messages et ambiance, changements de jeu, clips" }}>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        <GoCard data={{ "data-chat": ch }} title="Types de messages et ambiance" text={`Dans l'onglet Chat, sur ${ch} : répartition des messages et ambiance du chat.`} />
        <GoCard data={{ "data-goto": "game", "data-part": "switches" }} title="Changements de jeu" text="Dans l'onglet Par jeu : l'effet d'un changement de jeu sur les viewers et le chat, toutes chaînes confondues." />
        <div className={cn(panel, "flex min-h-16 items-center px-4 py-3 md:col-span-2 lg:col-span-1")}><ClipLink chan={ch} /></div>
      </div>
    </Section>
  )
}

function HourActivity({ spec, className }: { spec: ChannelData["hourChart"]; className?: string }) {
  return (
    <Section className={className} title="Activité selon l'heure" note="Messages par heure de la journée sur la période." fold={{ summary: "Les heures où son chat écrit le plus" }}>
      <BarChart spec={spec} label="Activité selon l'heure" />
    </Section>
  )
}

function Games({ games }: { games: ChannelData["games"] }) {
  return (
    <Section title="Jeux streamés" fold={{ summary: "Les jeux relevés pendant ses lives" }}>
      {!games ? (
        <Empty>{API_NOTE} pour savoir quels jeux sont streamés.</Empty>
      ) : games.length ? (
        <ul className="flex flex-wrap gap-2">
          {games.map((g) => (
            <li key={g.g} className="inline-flex max-w-full items-center gap-2 rounded-full border border-input bg-secondary py-1 pr-2.5 pl-3 text-[12.5px] font-medium">
              <span className="truncate" title={g.g}>{g.g}</span>
              <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">{fmt1(g.hours)} h</span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>Pas encore de live relevé sur cette période.</Empty>
      )}
    </Section>
  )
}

export function Channel() {
  const d = useChannelData()
  const phone = usePhone()
  if (d === undefined) return null
  if (d === null) return <Empty>Ajoute des chaînes avec le bouton « Ajouter un streamer ».</Empty>
  const universe = <Universe key="universe" ch={d.ch} also={d.also} base={d.alsoBase} list={d.list} />
  const also = (
    <Section
      key="also"
      className="mt-9"
      title={ALSO_TITLE}
      fold={{ summary: "Les autres chats suivis où ses viewers actifs écrivent" }}
      note={d.alsoBase < ALSO_BASE_MIN ? `Échantillon trop petit (${fmt(d.alsoBase)} viewer${d.alsoBase > 1 ? "s" : ""} actif${d.alsoBase > 1 ? "s" : ""}, ${ALSO_BASE_MIN} minimum) : nombres de viewers seulement, sans pourcentage.` : undefined}
    >
      {d.also.length ? (
        <div className={cn(panel, "px-4 py-3")}>
          <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-b border-nebula-border pb-2.5 text-xs text-dusk">
            <span>Part de ses viewers actifs qui écrivent aussi dans l'autre chat</span>
            <span className="font-mono tabular-nums">{fmt(d.alsoBase)} viewer{d.alsoBase > 1 ? "s" : ""} actif{d.alsoBase > 1 ? "s" : ""} · {fmt(d.also.length)} chaîne{d.also.length > 1 ? "s" : ""}</span>
          </p>
          <MeterList
            ranked
            rows={d.also.map((a) => ({
              key: a.c, v: d.alsoBase < ALSO_BASE_MIN ? a.n : a.share, color: a.color,
              right: d.alsoBase < ALSO_BASE_MIN ? <>{fmt(a.n)} viewer{a.n > 1 ? "s" : ""}</> : <>{pct(a.share)} · {fmt(a.n)}</>,
              label: <button type="button" data-open={a.c} className="inline-flex items-center gap-2 hover:text-primary-soft"><ChannelAvatar {...a} className="pointer-events-none" /><span className="pointer-events-none">{a.c}</span></button>,
            }))}
          />
        </div>
      ) : (
        <Empty>Aucun viewer actif en commun pour l'instant. Ça apparaît en cumulant plusieurs jours d'écoute.</Empty>
      )}
    </Section>
  )
  return (
    <div key={d.ch.c} className="animate-in fade-in-0 slide-in-from-bottom-1 duration-300">
      <ChannelPicker list={d.list} current={d.ch.c} attr="data-open" />
      {/* live en cours dans le bloc du dessous : l'heure annoncée par Twitch y est, le bandeau ne la répète pas */}
      <Hero ch={d.live?.twitchStart ? { ...d.ch, since: "" } : d.ch} />
      {d.live && <LiveDay ch={d.ch.c} live={d.live} />}
      <ChannelKpis main={d.main} more={d.more} />
      {!phone && <JumpPills jumps={JUMPS} onJump={jumpTo} className="mt-5" />}

      {/* « Son univers » et « Écrivent aussi chez » remontés juste sous les indicateurs : c'est ce qui situe la chaîne dans le réseau */}
      {phone ? [also, universe] : [universe, also]}

      <Two>
        <Section title="Messages par minute"><LineChart spec={d.msgChart} label="Messages par minute" /></Section>
        <Section title="Viewers">{d.viewerChart ? <LineChart spec={d.viewerChart} label="Viewers" /> : <Empty>{API_NOTE} pour suivre les viewers.</Empty>}</Section>
      </Two>

      {/* sur « Aujourd'hui », les jeux sont en pastilles dans le bloc du live : l'activité prend toute la largeur.
          Sur téléphone, les blocs repliés se suivent sans la grille à deux colonnes, qui les écarterait. */}
      {d.gamesInLive ? (
        <HourActivity spec={d.hourChart} className="mt-9" />
      ) : phone ? (
        <>
          <HourActivity spec={d.hourChart} />
          <Games games={d.games} />
        </>
      ) : (
        <Two>
          <HourActivity spec={d.hourChart} />
          <Games games={d.games} />
        </Two>
      )}

      <SeeAlso ch={d.ch.c} />

      <RaidsBlock d={d} />

      <History ch={d.ch.c} color={d.ch.color} chans={d.list.map((x) => x.c)} />
    </div>
  )
}
