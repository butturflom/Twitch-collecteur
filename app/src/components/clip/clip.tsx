// Onglet « Clip » : les moments à clipper et les clips, réunis. Les chiffres viennent de l'ancien code (événement legacy:clip).
// Phase 1 « Deep Space » (DESIGN.md §5) : en tête, la chaîne choisie (recherche, « Toutes les chaînes » par défaut) et les trois
// indicateurs des clips en Bento ; puis deux blocs, sans onglets (la page tient en moins de deux écrans : 12 moments et 12 clips au
// plus). Filtre anti-bruit : les moments relevés pendant que la chaîne était hors ligne sont masqués par défaut (aucun seuil nouveau :
// le volume minimal reste celui de l'ancien code, 10 messages dans la minute). Badges d'intensité sur « vs normal ».
// Notes de méthode dans des « ⓘ ». Aucun calcul changé.
import { useState, type CSSProperties } from "react"
import { ExternalLink } from "lucide-react"
import { ChannelAvatar } from "@/components/channel-avatar"
import { ChannelSwitcher } from "@/components/channel/channel-switcher"
import { LangBadge } from "@/components/lang-badge"
import { Cluster, MAIN, MAIN_PAIR, SUB } from "@/components/overview/activity"
import { ChannelCell, DataTable, Empty, Pending, Section, heat, panel, type Col } from "@/components/overview/parts"
import { CLIPS_NOTE, NO_CLIPS, NO_MOMENTS } from "@/components/shared/blocks"
import { Hint } from "@/components/ui/hint"
import { LiveBadge, OfflineBadge } from "@/components/ui/live-badge"
import { StatCard } from "@/components/ui/stat-card"
import { fmt, fmt1, pct } from "@/lib/format"
import { cn } from "@/lib/utils"
import { VITRINE } from "@/lib/mode-vitrine"
import { useClipData, type ClipRow, type ClipTabData, type MomentRow, type Who } from "@/legacy/bridge"
import { Spike, topScore } from "./spike"

/** Jeu noté par l'ancien code quand la chaîne n'est pas en live (OFFLINE dans legacy.js). */
const OFFLINE = "Hors ligne"

const ext = "inline-flex items-center gap-1 rounded-md font-sans text-xs font-semibold text-primary-soft hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
const linkBtn = "inline-flex min-h-12 items-center rounded-md text-[12.5px] font-semibold text-primary-soft hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-8"

/** Libellé d'un indicateur avec sa définition dans un « ⓘ ». */
const withHint = (label: string, hint: string) => (
  <span className="inline-flex items-center gap-1.5">{label}<Hint label={label}>{hint}</Hint></span>
)

/** Chaîne d'une ligne. « flex » : sans lui, la planète se pose sur la ligne de base du texte (D6-4). */
const chanCol = <R extends Who>(): Col<R> => ({ head: "Chaîne", left: true, list: "wide", cell: (r) => <span className="flex"><ChannelCell who={r} /></span> })

/** En tête : la chaîne choisie (ou toutes) et le choix par recherche. Le choix passe par data-clip, lu par l'ancien code. */
function Head({ d, sel }: { d: ClipTabData; sel: string }) {
  const ch = d.ch
  return (
    <div role="region" aria-label={ch ? `Clips de ${ch.c}` : "Clips de toutes les chaînes"} className={cn(panel, "relative flex flex-wrap items-center gap-x-4 gap-y-3 overflow-hidden p-4")}
      style={ch ? ({ "--c": ch.color } as CSSProperties) : undefined}>
      {ch && <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-(--c) to-transparent to-70%" />}
      {ch ? (
        <ChannelAvatar {...ch} size={44} className="relative" />
      ) : (
        <span aria-hidden className="flex shrink-0 -space-x-2.5">{d.list.slice(0, 3).map((x) => <ChannelAvatar key={x.c} {...x} size={32} />)}</span>
      )}
      <div className="relative min-w-0 flex-1 basis-48">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[19px] leading-tight font-semibold tracking-[-0.02em] [overflow-wrap:anywhere]">{ch ? ch.c : "Toutes les chaînes"}</h2>
          {ch && <LangBadge langs={ch.langs} />}
          {ch && (ch.live === true ? <LiveBadge /> : ch.live === false ? <OfflineBadge /> : null)}
        </div>
        <p className="mt-0.5 truncate text-[13px] text-muted-foreground tabular-nums">
          {ch ? (ch.live === true && ch.game ? ch.game : "Temps forts du chat et clips sur la période") : `${fmt(d.list.length)} chaîne${d.list.length > 1 ? "s" : ""} affichée${d.list.length > 1 ? "s" : ""}`}
        </p>
      </div>
      <ChannelSwitcher list={d.list} current={sel} attr="data-clip" withAll className="relative w-full sm:w-auto" />
    </div>
  )
}

/** Les trois indicateurs des clips, en tête de page (ils étaient au milieu). Sans clip relevé : pourquoi, à la place. */
function Bento({ d }: { d: ClipTabData }) {
  const c = d.clips
  return (
    <div role="region" aria-label="Indicateurs des clips" className={cn(panel, "mt-4 flex flex-wrap overflow-hidden")}>
      <Cluster head="Clips · période" tone="msg" className="flex-[1_1_100%]">
        {c ? (
          <>
            <StatCard variant="plain" className={cn(MAIN, MAIN_PAIR, "sm:!flex-[1_1_14rem] sm:basis-auto")} label="Clips relevés" value={fmt(c.total)} hint={`${fmt(c.exact)} calés sur le moment exact`} />
            <StatCard
              variant="plain"
              className={SUB}
              label={withHint("Tombent sur un pic de chat", "Part des clips pendant lesquels le chat écrivait au moins 2,5× plus que sa normale des 20 minutes d'avant. Seuls les clips dont le chat est couvert comptent.")}
              value={pct(c.hitRate)}
              hint={c.comparable ? `sur ${fmt(c.comparable)} clips comparables` : "pas assez de chat autour des clips"}
            />
            <StatCard
              variant="plain"
              className={SUB}
              label={withHint("Chat pendant le clip vs normal", "Messages par minute pendant le clip, rapportés à la normale des 20 minutes d'avant. Médiane des clips comparables.")}
              value={c.medianScore != null ? "×" + fmt1(c.medianScore) : "—"}
              hint="médiane des clips"
            />
          </>
        ) : (
          <div data-slot="stat-card" className="basis-full !flex-[1_1_100%] px-4 py-3 text-[13px] text-muted-foreground sm:px-[18px]">{NO_CLIPS}</div>
        )}
      </Cluster>
    </div>
  )
}

/** Moments à clipper. Les colonnes Ambiance et Emote disparaissent quand elles sont vides sur toutes les lignes. */
function MomentsTable({ rows, showChan }: { rows: MomentRow[]; showChan: boolean }) {
  const top = topScore(rows)
  const mood = rows.some((r) => r.mood), emote = rows.some((r) => r.emote)
  const cols: Col<MomentRow>[] = [
    { head: "Quand", left: true, cell: (r) => <span className="whitespace-nowrap">{r.when}</span> },
    ...(showChan ? [chanCol<MomentRow>()] : []),
    { head: "Jeu", left: true, list: "wide", cell: (r) => <span className="block max-w-[150px] truncate" title={r.game}>{r.game || "—"}</span> },
    { head: "Messages", cell: (r) => fmt(r.m) },
    { head: "vs normal", cell: (r) => <Spike score={r.score} top={r.score === top} /> },
    { head: "En vague", title: "Part des messages de cette minute repris en chœur par plusieurs personnes", cell: (r) => pct(r.wave), style: (r) => heat(r.wave != null ? r.wave * 0.5 : 0) },
    ...(mood ? [{ head: "Ambiance", left: true, cell: (r: MomentRow) => r.mood || "—" }] : []),
    ...(emote ? [{ head: "Emote", left: true, cell: (r: MomentRow) => <span className="block max-w-[120px] truncate">{r.emote || "—"}</span> }] : []),
    ...(VITRINE ? [] : [{ head: "", list: "action" as const, cell: (r: MomentRow) => (r.vod ? <a href={r.vod} target="_blank" rel="noopener" className={ext}>VOD <ExternalLink aria-hidden className="size-3" /><span className="sr-only"> (nouvel onglet)</span></a> : null) }]),
  ]
  return <DataTable narrowList cols={cols} rows={rows} rowKey={(r) => r.c + r.t} />
}

function Moments({ d }: { d: ClipTabData }) {
  const [withOff, setWithOff] = useState(false)
  const off = d.moments.filter((r) => r.game === OFFLINE).length
  const rows = withOff ? d.moments : d.moments.filter((r) => r.game !== OFFLINE)
  const toggle = off > 0 && (
    <button type="button" aria-pressed={withOff} onClick={() => setWithOff((x) => !x)} className={linkBtn}>
      {withOff ? "Masquer les moments hors live" : `Afficher ${off > 1 ? `les ${fmt(off)} moments` : "le moment"} hors live`}
    </button>
  )
  return (
    <Section
      title="Moments à clipper"
      hint={<>Minutes où le chat a écrit au moins 2,5× plus que sa normale des 20 minutes précédentes (et au moins 10 messages), les plus fortes d'abord, espacées d'au moins 10 minutes sur une même chaîne : {d.all ? "les 12" : "les 10"} plus fortes de la période. Le lien VOD ouvre la rediffusion 30 s avant (API Twitch requise, et VOD activée par le streamer).</>}
    >
      {off > 0 && (
        <p className="mb-3 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
          <span>{withOff ? `Dont ${fmt(off)} hors live : la chaîne n'était pas en direct.` : `${fmt(off)} moment${off > 1 ? "s" : ""} hors live masqué${off > 1 ? "s" : ""} (chat sans direct).`}</span>
          {rows.length > 0 && toggle}
        </p>
      )}
      {rows.length ? <MomentsTable rows={rows} showChan={d.all} /> : off ? <Empty action={toggle}>Tous les pics relevés ont eu lieu hors live.</Empty> : <Empty>{NO_MOMENTS}</Empty>}
    </Section>
  )
}

type SortKey = "views" | "m" | "score"
const SORTS: [SortKey, string][] = [["views", "Vues"], ["m", "Msg/min"], ["score", "vs normal"]]

/** Les clips les plus vus que le chat couvre, triables par vues, messages par minute ou multiplicateur. */
function Clips({ d }: { d: ClipTabData }) {
  const [by, setBy] = useState<SortKey>("views")
  const c = d.clips
  if (!c) return <Section title="Clips et chat"><Empty>{NO_CLIPS}</Empty></Section>
  const rows = [...c.rows].sort((a, b) => (b[by] ?? -1) - (a[by] ?? -1))
  const top = topScore(rows)
  const cols: Col<ClipRow>[] = [
    { head: "Quand", left: true, cell: (r) => <span className="whitespace-nowrap">{r.when}{!r.exact && <Hint className="ml-1 px-0.5 text-muted-foreground" trigger={<span aria-label="moment estimé">~</span>}>Moment estimé : la position exacte dans le replay n'est pas connue.</Hint>}</span> },
    ...(d.all ? [chanCol<ClipRow>()] : []),
    { head: "Clip", left: true, list: "full", cell: (r) => <span className="block max-w-[180px] truncate xl:max-w-[260px]" title={r.title}>{r.title || "—"}</span> },
    { head: "Vues", cell: (r) => fmt(r.views) },
    { head: "Msg/min", cell: (r) => fmt(r.m) },
    { head: "vs normal", cell: (r) => <Spike score={r.score} top={r.score != null && r.score === top} /> },
    { head: "En vague", title: "Part des messages de cette minute repris en chœur", cell: (r) => pct(r.wave), style: (r) => (r.wave != null ? heat(r.wave * 0.5) : undefined) },
    ...(VITRINE ? [] : [{ head: "", list: "action" as const, cell: (r: ClipRow) => <a href={`https://clips.twitch.tv/${encodeURIComponent(r.id)}`} target="_blank" rel="noopener" className={ext}>Clip <ExternalLink aria-hidden className="size-3" /><span className="sr-only"> (nouvel onglet)</span></a> }]),
  ]
  const sorter = c.rows.length > 1 && (
    <div role="group" aria-label="Trier les clips" data-bascule className="inline-flex gap-1 rounded-xl border border-glass-edge bg-(--glass) p-1">
      {SORTS.map(([k, label]) => (
        <button key={k} type="button" aria-pressed={by === k} onClick={() => setBy(k)}
          className={cn("inline-flex min-h-12 items-center rounded-lg px-3 text-[12.5px] font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-8",
            by === k && "bg-(--choix-fond) text-(--choix-encre) shadow-(--choix-ombre)")}>
          {label}
        </button>
      ))}
    </div>
  )
  return (
    <Section title="Clips et chat" hint={CLIPS_NOTE} action={sorter || undefined} wrapAction>
      {c.rows.length ? (
        <DataTable narrowList cols={cols} rows={rows} rowKey={(r) => r.id} />
      ) : (
        <Empty>Les clips sont relevés, mais le chat de cette période ne les couvre pas encore (le détail minute par minute n'est gardé que quelques jours).</Empty>
      )}
    </Section>
  )
}

export function Clip() {
  const d = useClipData()
  if (!d) return <Pending />
  const sel = d.all ? "*" : d.ch!.c
  return (
    <div key={sel} className="animate-in fade-in-0 slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
      <Head d={d} sel={sel} />
      <Bento d={d} />
      <div className="mt-9"><Moments d={d} /></div>
      <div className="mt-9"><Clips d={d} /></div>
    </div>
  )
}
