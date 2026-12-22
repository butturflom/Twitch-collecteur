// Onglet « Par chaîne », en React. Les chiffres viennent de l'ancien code (événement legacy:channel).
// Phase 1 « Deep Space » (DESIGN.md §5) : en tête, l'identité de la chaîne avec le choix par recherche, puis les indicateurs en Bento
// (comme la Vue d'ensemble) ; le reste en trois onglets internes à lien direct (?profil=…), tous montés : Voisinage (toutes les
// relations entre chaînes), Courbes (direct de la période et historique), Lives et raids. Aucun bloc n'est retiré, seulement rangé.
import { useState, type CSSProperties } from "react"
import { ArrowRight, ExternalLink, Gamepad2, Users } from "lucide-react"
import { ChannelAvatar } from "@/components/channel-avatar"
import { BarChart } from "@/components/charts/bar-chart"
import { LineChart } from "@/components/charts/line-chart"
import { LangBadge } from "@/components/lang-badge"
import { Empty, MeterList, Section, panel } from "@/components/overview/parts"
import { API_NOTE, ClipLink, Two } from "@/components/shared/blocks"
import { LiveBadge, OfflineBadge } from "@/components/ui/live-badge"
import { PageTabs } from "@/components/ui/page-tabs"
import { fmt, fmt1, pct } from "@/lib/format"
import { cn } from "@/lib/utils"
import { VITRINE } from "@/lib/mode-vitrine"
import { ChannelSwitcher } from "./channel-switcher"
import { History, HistoryRoutes, useHistory, type Days } from "./history"
import { LiveDay } from "./live"
import { ChannelBento, MoreKpis } from "./more"
import { RaidsBlock } from "./raid-group"
import { CHANNEL_TABS } from "./tabs-param"
import { ALSO_BASE_MIN, Universe } from "./universe"
import { useChannelData, type ChannelData } from "@/legacy/bridge"

const ALSO_TITLE = "Ses viewers actifs écrivent aussi chez"

const goLink = "group flex min-h-16 min-w-0 items-center gap-3 rounded-2xl border border-nebula-border bg-deep-space px-4 py-3 text-left transition-colors hover:border-input hover:bg-(--encart-fond) focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&>*]:pointer-events-none"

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
    <Section className="mt-9" title="Voir aussi">
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        <GoCard data={{ "data-chat": ch }} title="Types de messages et ambiance" text={`Dans l'onglet Chat, sur ${ch}.`} />
        <GoCard data={{ "data-goto": "game", "data-part": "switches" }} title="Changements de jeu" text="Dans l'onglet Par jeu, toutes chaînes confondues." />
        <div className={cn(panel, "flex min-h-16 items-center px-4 py-3 md:col-span-2 lg:col-span-1")}><ClipLink chan={ch} /></div>
      </div>
    </Section>
  )
}

function HourActivity({ spec, className }: { spec: ChannelData["hourChart"]; className?: string }) {
  return (
    <Section className={className} title="Activité selon l'heure" hint="Messages par heure de la journée, cumulés sur la période.">
      <BarChart spec={spec} label="Activité selon l'heure" />
    </Section>
  )
}

function Games({ games }: { games: ChannelData["games"] }) {
  return (
    <Section title="Jeux streamés">
      {!games ? (
        <Empty>{API_NOTE} pour savoir quels jeux sont streamés.</Empty>
      ) : games.length ? (
        <ul className="flex flex-wrap gap-2">
          {games.map((g) => (
            <li key={g.g} className="inline-flex max-w-full items-center gap-2 rounded-full border border-input bg-secondary py-1 pr-2.5 pl-3 text-[12.5px] font-medium">
              <span className="truncate" title={g.g}>{g.g}</span>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{fmt1(g.hours)} h</span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>Pas encore de live relevé sur cette période.</Empty>
      )}
    </Section>
  )
}

/** Identité de la chaîne : photo, langue, état du direct (jeu, viewers, depuis), dernier live connu ; à droite, le choix de la chaîne. */
function Identity({ d }: { d: ChannelData }) {
  const ch = d.ch
  const today = d.live?.today ?? []
  const last = !today.length ? d.live?.last ?? null : null
  return (
    <div role="region" aria-label={`Chaîne ${ch.c}`} className={cn(panel, "relative flex flex-wrap items-center gap-x-5 gap-y-3 overflow-hidden p-4 sm:p-5")} style={{ "--c": ch.color } as CSSProperties}>
      {/* repère de la couleur de la chaîne (une donnée, pas un accent) : un filet, sans lueur */}
      <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-(--c) to-transparent to-70%" />
      <ChannelAvatar {...ch} size={56} className="relative" />
      <div className="relative min-w-0 flex-1 basis-56">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[22px] leading-tight font-semibold tracking-[-0.02em] [overflow-wrap:anywhere]">{ch.c}</h2>
          <LangBadge langs={ch.langs} />
          {ch.live === true ? <LiveBadge /> : ch.live === false ? <OfflineBadge /> : null}
        </div>
        {ch.live === true && (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
            {ch.game && <span className="inline-flex min-w-0 items-center gap-1.5"><Gamepad2 aria-hidden className="size-4 shrink-0" />{ch.game}</span>}
            {ch.viewers != null && <span className="inline-flex items-center gap-1.5"><Users aria-hidden className="size-4" /><b className="font-medium text-foreground tabular-nums">{fmt(ch.viewers)}</b> viewers</span>}
            {(d.live?.twitchStart || ch.since) && <span className="tabular-nums">depuis {d.live?.twitchStart || ch.since}</span>}
          </div>
        )}
        {ch.live === true && ch.title && <p className="mt-1 truncate text-xs text-dusk" title={ch.title}>{ch.title}</p>}
        {ch.live !== true && last && (
          <p className="mt-1.5 text-[13px] text-muted-foreground tabular-nums">
            Dernier live relevé : {last.day}{last.dur ? ` · ${last.dur}` : ""}{last.peak != null ? <> · pic <b className="font-medium text-foreground">{fmt(last.peak)}</b> viewers</> : null}
          </p>
        )}
      </div>
      <div className="relative flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
        <ChannelSwitcher list={d.list} current={ch.c} className="w-full sm:w-auto" />
        {/* vitrine : aucun lien vers Twitch (un nom fictif pourrait coïncider avec un vrai compte) */}
        {!VITRINE && (
          <a href={`https://www.twitch.tv/${encodeURIComponent(ch.c)}`} target="_blank" rel="noopener"
            className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-input bg-secondary px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-10">
            Ouvrir sur Twitch <ExternalLink aria-hidden className="size-3.5" />
          </a>
        )}
      </div>
    </div>
  )
}

/** La liste « écrivent aussi chez » : les mêmes chaînes que le dessin des voisines, en chiffres. */
function Also({ d }: { d: ChannelData }) {
  const few = d.alsoBase < ALSO_BASE_MIN
  return (
    <div className={cn(panel, "h-full min-w-0 px-4 py-3")}>
      <h3 className="py-1 text-[13px] font-semibold">{ALSO_TITLE}</h3>
      {d.also.length ? (
        <>
          <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-b border-nebula-border pb-2.5 text-xs text-dusk">
            <span>{few ? "Viewers actifs en commun" : "Part de ses viewers actifs qui écrivent aussi dans l'autre chat"}</span>
            <span className="tabular-nums">{fmt(d.alsoBase)} viewer{d.alsoBase > 1 ? "s" : ""} actif{d.alsoBase > 1 ? "s" : ""} · {fmt(d.also.length)} chaîne{d.also.length > 1 ? "s" : ""}</span>
          </p>
          <MeterList
            ranked
            rows={d.also.map((a) => ({
              key: a.c, v: few ? a.n : a.share, color: a.color,
              right: few ? <>{fmt(a.n)} viewer{a.n > 1 ? "s" : ""}</> : <>{pct(a.share)} · {fmt(a.n)}</>,
              label: <button type="button" data-open={a.c} className="inline-flex min-h-8 items-center gap-2 hover:text-primary-soft"><ChannelAvatar {...a} className="pointer-events-none" /><span className="pointer-events-none">{a.c}</span></button>,
            }))}
          />
          {/* change la lecture des chiffres : reste visible, en une ligne */}
          {few && <p className="mt-2 text-xs text-dusk">Échantillon trop petit ({fmt(d.alsoBase)} viewer{d.alsoBase > 1 ? "s" : ""} actif{d.alsoBase > 1 ? "s" : ""}, {ALSO_BASE_MIN} minimum) : nombres seulement, sans pourcentage.</p>}
        </>
      ) : (
        <p className="py-3 text-[13px] text-muted-foreground">Aucun viewer actif en commun pour l'instant. Ça apparaît en cumulant plusieurs jours d'écoute.</p>
      )}
    </div>
  )
}

/** Durée de l'historique (30 ou 90 jours), la même pour les deux onglets qui le lisent ; gardée d'une chaîne à l'autre. */
let lastDays: Days = 30

/** Le contenu, à part : ses hooks ne suivent jamais les « return » anticipés de Channel. */
function ChannelPage({ d }: { d: ChannelData }) {
  const [days, setDaysState] = useState<Days>(lastDays)
  const setDays = (n: Days) => { lastDays = n; setDaysState(n) }
  const hist = useHistory(d.ch.c, days)
  const chans = d.list.map((x) => x.c)

  return (
    <div className="animate-in fade-in-0 slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
      <Identity d={d} />
      <ChannelBento main={d.main} live={d.live} inLive={d.gamesInLive} />
      <MoreKpis more={d.more} />

      <PageTabs param={CHANNEL_TABS} label={`Sections de la chaîne ${d.ch.c}`} className="mt-7" tabs={[
        { id: "voisinage", label: "Voisinage", content: (
          <>
            <Universe ch={d.ch} also={d.also} base={d.alsoBase} list={d.list} aside={<Also d={d} />} />
            <HistoryRoutes days={days} setDays={setDays} st={hist.st} />
          </>
        ) },
        { id: "courbes", label: "Courbes", content: (
          <>
            <Two>
              <Section title="Messages par minute"><LineChart spec={d.msgChart} label="Messages par minute" /></Section>
              <Section title="Viewers">{d.viewerChart ? <LineChart spec={d.viewerChart} label="Viewers" /> : <Empty>{API_NOTE} pour suivre les viewers.</Empty>}</Section>
            </Two>
            {/* sur « Aujourd'hui », les jeux sont dans le live du jour (onglet Lives et raids) : l'activité prend toute la largeur */}
            {d.gamesInLive ? (
              <HourActivity spec={d.hourChart} className="mt-9" />
            ) : (
              <Two>
                <HourActivity spec={d.hourChart} />
                <Games games={d.games} />
              </Two>
            )}
            <History ch={d.ch.c} color={d.ch.color} chans={chans} days={days} setDays={setDays} {...hist} />
            <SeeAlso ch={d.ch.c} />
          </>
        ) },
        { id: "lives", label: "Lives et raids", content: (
          <>
            {d.live ? <LiveDay ch={d.ch.c} live={d.live} /> : <Empty>{API_NOTE} pour relever les lives.</Empty>}
            <RaidsBlock d={d} />
          </>
        ) },
      ]} />
    </div>
  )
}

export function Channel() {
  const d = useChannelData()
  if (d === undefined) return null
  if (d === null) return <Empty>Ajoute des chaînes avec le bouton « Ajouter un streamer ».</Empty>
  // recréée à chaque changement de chaîne : aucun état (lectures, replis) ne passe d'une chaîne à l'autre ; l'onglet ouvert est
  // relu dans l'adresse
  return <ChannelPage key={d.ch.c} d={d} />
}
