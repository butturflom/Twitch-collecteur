// Onglet « Vue d'ensemble », en React. Les chiffres viennent de l'ancien code (événement legacy:overview).
import { fmt, pct } from "@/lib/format"
import { useEffect, useState, type ReactNode } from "react"
import { ChevronDown } from "lucide-react"
import { Two } from "@/components/shared/blocks"
import { cn } from "@/lib/utils"
import { usePhone } from "@/lib/use-phone"
import { useOverviewData, usePeriodInfo, type ChannelInfo, type FollowerRow, type Kpi, type OverviewData, type TodayData } from "@/legacy/bridge"
import { ROLLUP_SPAN, addDays, once } from "@/lib/rollup-memo"
import { longDay, span as plage } from "./dates"
import { Phase3Analysis } from "./phase3-analysis"
import { ChannelMini, ChannelRow } from "./channel-card"
import { Activity } from "./activity"
import { DayByDay } from "./day-by-day"
import { LiveNow } from "./live-now"
import { RhythmBlock } from "./rhythm"
import { HeroLive } from "./hero"
import { LineChart } from "@/components/charts/line-chart"
import { ChannelCell, DataTable, Empty, Section, ShowMore, heat, muted, panel, type Col, Pending } from "./parts"
import { ShareButton } from "@/components/share"
import { PageTabs } from "@/components/ui/page-tabs"
import { OVERVIEW_ALIASES, OVERVIEW_TABS } from "./tabs-param"

/** Deux graphiques côte à côte : le panneau prend toute la hauteur de la rangée, les axes restent alignés. */
const PAIR = "flex flex-col [&>:last-child]:flex-1"
const maxOf = <T,>(a: T[], f: (x: T) => number | null) => Math.max(0, ...a.map((x) => f(x) ?? 0)) || 1
const nf = (x: number | null, f: (n: number) => string) => (x != null && isFinite(x) ? f(x) : "—")
// « Participation du chat », « Avec ou sans pub déclarée » et « Modération du chat » sont passés dans Chat, onglet Participation
// (components/chat/participation.tsx) : il ne reste ici que les followers dans les analyses repliées.
const extraCount = (followers: FollowerRow[]) => (followers.length > 0 ? 1 : 0)

/** Le pouls : chat et audience au fil du temps, côte à côte (comme l'onglet Par chaîne). */
function Pulse({ d, note }: { d: OverviewData; note?: string }) {
  return (
    <>
      {d.viewerChart ? (
        <Two>
          <Section title="Messages par minute" className={PAIR}>
            <LineChart spec={d.msgChart} label="Messages par minute" />
          </Section>
          <Section title="Viewers" className={PAIR}>
            <LineChart spec={d.viewerChart} label="Viewers" />
          </Section>
        </Two>
      ) : (
        // sans API, pas de courbe des viewers : celle des messages prend toute la largeur
        <Section title="Messages par minute">
          <LineChart spec={d.msgChart} label="Messages par minute" />
        </Section>
      )}
      {note && <p className="mt-2.5 max-w-[72ch] px-0.5 text-xs leading-relaxed text-dusk">{note}</p>}
    </>
  )
}


function Followers({ rows }: { rows: FollowerRow[] }) {
  const ratio = (r: FollowerRow) => (r.avgV != null ? r.avgV / r.fol : null)
  const mR = maxOf(rows, ratio)
  const cols: Col<FollowerRow>[] = [
    { head: "Chaîne", left: true, cell: (r) => <ChannelCell who={r} /> },
    { head: "Followers", cell: (r) => fmt(r.fol) },
    { head: "Viewers moyens en live", cell: (r) => nf(r.avgV, fmt) },
    { head: "Viewers ÷ followers", title: "Viewers moyens pendant les lives ÷ followers", cell: (r) => pct(ratio(r)), style: (r) => { const x = ratio(r); return x != null ? heat((x / mR) * 0.4) : undefined } },
    { head: "Followers par jour", title: "Évolution moyenne sur toute la durée des relevés", cell: (r) => (r.grow != null ? (r.grow >= 0 ? "+" : "") + fmt(r.grow) : muted("après 24 h de relevés")) },
  ]
  return <DataTable limit={10} cols={cols} rows={rows} rowKey={(r) => r.c} />
}


/**
 * Les chaînes : une mini-carte pour chaque chaîne en live (ou dont l'état est inconnu, sans API Twitch), une ligne simple avec la
 * petite planète endormie pour les chaînes hors ligne. Le détail complet est dans « Par chaîne » (chaque mini-carte y mène).
 * 12 mini-cartes (6 sur téléphone) et 5 lignes visibles, le reste derrière un bouton.
 */
const MINIS = 12
const MINIS_PHONE = 6
const ROWS = 5
function ChannelGrid({ channels, noData }: { channels: ChannelInfo[]; /** aucun relevé sur la période */ noData: boolean }) {
  const [openCards, setOpenCards] = useState(false)
  const [openRows, setOpenRows] = useState(false)
  const limit = usePhone() ? MINIS_PHONE : MINIS
  const more = "mt-3 max-sm:min-h-12 max-sm:w-full max-sm:justify-center max-sm:border max-sm:border-border"
  const cards = channels.filter((c) => c.live !== false)
  const rows = channels.filter((c) => c.live === false)
  const cutCards = cards.length > limit + 1 && !openCards
  const rowsCut = rows.length > ROWS + 1 && !openRows
  return (
    <>
      {cards.length > 0 && (
        <>
          <h3 className="mb-1.5 text-xs font-medium text-dusk">Chaînes en live ({cards.length})</h3>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-2.5">
            {(cutCards ? cards.slice(0, limit) : cards).map((ch) => <ChannelMini key={ch.c} ch={ch} noData={noData} />)}
          </div>
          {cards.length > limit + 1 && (
            <ShowMore className={more} hidden={cards.length - limit} open={openCards} onToggle={() => setOpenCards((o) => !o)} noun={["chaîne en live", "chaînes en live"]} />
          )}
        </>
      )}
      {rows.length > 0 && (
        <div className={cards.length > 0 ? "mt-5" : undefined}>
          <h3 className="mb-1.5 text-xs font-medium text-dusk">Hors ligne ({rows.length})</h3>
          <div className={cn(panel, "divide-y divide-nebula-border overflow-hidden")}>
            {(rowsCut ? rows.slice(0, ROWS) : rows).map((ch) => <ChannelRow key={ch.c} ch={ch} noData={noData} />)}
          </div>
          {rows.length > ROWS + 1 && (
            <ShowMore className={more} hidden={rows.length - ROWS} open={openRows} onToggle={() => setOpenRows((o) => !o)} noun={["chaîne hors ligne", "chaînes hors ligne"]} />
          )}
        </div>
      )}
      {cards.length === 0 && rows.length === 0 && (
        <p className="text-xs text-dusk">Aucune chaîne en live en ce moment</p>
      )}
    </>
  )
}

/**
 * Analyses de fond (followers) : repliées par défaut sous un bouton qui dit ce qu'elles contiennent,
 * pour que la page se lise d'abord sur l'essentiel. Le choix ouvert / fermé est gardé d'une visite à l'autre.
 */
const EXTRA_KEY = "to2-ov-extra"
function Extra({ children, count, pulse }: { children: ReactNode; count: number; pulse?: boolean }) {
  const [open, setOpen] = useState(() => { try { return localStorage.getItem(EXTRA_KEY) === "1" } catch { return false } })
  const toggle = () => setOpen((o) => { try { localStorage.setItem(EXTRA_KEY, o ? "0" : "1") } catch { /* stockage indisponible : le choix vaut pour la visite */ } return !o })
  return (
    <div className="mt-12 border-t border-border pt-5">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="ov-extra"
        onClick={toggle}
        className={cn("group inline-flex min-h-6 items-center gap-2 rounded-md text-[13.5px] max-sm:min-h-12 max-sm:w-full max-sm:justify-center max-sm:border max-sm:border-border font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          pulse && "animate-pulse motion-reduce:animate-none")}>
        <ChevronDown aria-hidden className={cn("size-4 transition-transform duration-200", open && "rotate-180")} />
        <span>
          {open ? "Masquer les analyses supplémentaires" : `Afficher les analyses (${count})`}
        </span>
        {!count && !open && (
          <span>Aucune analyse supplémentaire</span>
        )}
      </button>
      <div id="ov-extra" hidden={!open || count === 0} className={cn("mt-6", count === 0 && "hidden")}>{children}</div>
    </div>
  )
}

// Fenêtres 7 jours, 30 jours et Tout : les totaux du haut lisent les rollups quotidiens (jamais purgés), pas le détail brut, qui ne
// garde que quelques jours. Pour les messages, aujourd'hui s'ajoute (détail du jour) ; pour les viewers uniques, aujourd'hui est exclu.
interface Rollup { from: string; uniqTo: string; msgs: number; uniq: number | null; /** journées terminées lues dans la fenêtre */ days: number }

/** Totaux de la fenêtre lus dans les rollups ; null : pas de base Supabase (mode local), base pas à jour, ou aucune journée agrégée. */
async function rollupTotals(todayD: string, span: number): Promise<Rollup | null> {
  const fh = window.networkHistory, fr = window.periodReach
  if (!fh) return null
  const h = await once(`hist|${todayD}`, () => fh(366))
  if (!h || !h.days.length) return null
  const first = h.days[0].d
  const start = span === 366 ? first : addDays(todayD, 1 - span)
  const from = start > first ? start : first
  const done = h.days.filter((x) => x.d >= from && x.d < todayD)
  const msgs = done.reduce((s, x) => s + x.msgs, 0)
  const reach = fr ? await once(`reach|${todayD}|${span}`, () => fr(["*"], span === 366 ? 366 : span - 1)) : null
  return { from, uniqTo: reach?.to ?? addDays(todayD, -1), msgs, uniq: reach ? reach.net : null, days: done.length }
}

/** Totaux de la fenêtre choisie : undefined pendant le chargement, null hors des fenêtres rollup ou sans base (on garde le brut). */
function useRollupTotals(key: string | undefined, todayD: string | undefined): Rollup | null | undefined {
  const span = key ? ROLLUP_SPAN[key] : undefined
  const want = span && todayD ? `${span}|${todayD}` : ""
  const [st, setSt] = useState<{ k: string; v: Rollup | null } | null>(null)
  useEffect(() => {
    if (!span || !todayD) return
    let live = true
    const done = (v: Rollup | null) => { if (live) setSt({ k: want, v }) }
    rollupTotals(todayD, span).then(done, () => done(null))
    return () => { live = false }
  }, [span, todayD, want])
  if (!span || !todayD) return null
  return st?.k === want ? st.v : undefined
}


/** Affichage seulement : quand rien n'a été relevé, un « 0 » n'est pas une mesure, il devient « — ». Une autre valeur reste. */
const unmeasured = (value: string, nothing: boolean) => (nothing && value === "0" ? "—" : value)

/** Les quatre chiffres du bloc d'activité sur une fenêtre rollup. Les « 2 chats ou plus » et les subs restent au détail brut, gardé quelques jours : « — ». */
function rollKpis(roll: Rollup | undefined, today: TodayData): Kpi[] {
  const load = roll === undefined
  const noon = (d: string) => Date.parse(d + "T12:00:00Z")
  const dates = roll ? plage(noon(roll.from), noon(today.d)) : ""
  // les uniques s'arrêtent à la dernière journée terminée : leurs dates ne vont pas jusqu'à aujourd'hui
  const done = !roll ? "" : roll.from >= roll.uniqTo ? longDay(noon(roll.uniqTo)) : plage(noon(roll.from), noon(roll.uniqTo))
  // ni journée résumée dans la fenêtre, ni relevé aujourd'hui : rien n'a été mesuré
  const nothing = !!roll && roll.days === 0 && today.msgs == null
  const txt = (x: string) => (load ? "…" : unmeasured(x, nothing))
  return [
    { label: "Viewers actifs uniques", value: txt(roll?.uniq != null ? fmt(roll.uniq) : "—"), hint: load ? undefined : `${done} · estimation ± 2,3 %, aujourd'hui exclu` },
    { label: "Actifs dans 2 chats ou plus", value: "—", hint: "détail gardé quelques jours seulement" },
    { label: "Messages", value: txt(fmt((roll?.msgs ?? 0) + (today.msgs ?? 0))), hint: load ? undefined : `${dates} · rollups quotidiens, aujourd'hui compris` },
    { label: "Abonnements et subs offerts", value: "—", hint: "détail gardé quelques jours seulement" },
  ]
}

export function Overview() {
  const d = useOverviewData()
  const period = usePeriodInfo()
  const [prevPeriod, setPrevPeriod] = useState<string | null>(null)
  const [pulseExtra, setPulseExtra] = useState(false)
  const rollKey = period?.key && ROLLUP_SPAN[period.key] ? period.key : undefined
  const roll = useRollupTotals(rollKey, d?.today.d)
  const phone = usePhone()

  // Détecter le changement de période et déclencher l'animation
  useEffect(() => {
    if (prevPeriod !== null && period?.key !== prevPeriod) {
      setPulseExtra(true)
      // L'animation s'arrête après 2 secondes
      const timer = setTimeout(() => setPulseExtra(false), 2000)
      return () => clearTimeout(timer)
    }
    if (period?.key) setPrevPeriod(period.key)
  }, [period?.key, prevPeriod])

  if (!d) return <Pending />
  const rolled = !!rollKey && roll !== null
  // aucun relevé détaillé sur la période (ni message ni viewers : le même test que « pas encore de relevé » en tête du bloc)
  const noData = d.activity.to == null
  const kpis = rolled ? rollKpis(roll ?? undefined, d.today) : d.kpis.map((k) => ({ ...k, value: unmeasured(k.value, noData) }))
  // les graphiques ne tracent que les chaînes les plus actives : on le dit dès qu'une certaines sont laissées de côté
  const hidden = d.chartOf.total - d.chartOf.shown
  const chartNote = hidden > 0
    ? `Les graphiques montrent les ${d.chartOf.shown} chaînes qui ont le plus écrit sur la période, sur ${d.chartOf.total} suivies. Les autres ont leurs courbes dans l'onglet Par chaîne.`
    : undefined
  return (
    <div className="animate-in fade-in-0 slide-in-from-bottom-1 duration-300">
      {/* sans API, des colonnes et des sections manquent sans bruit : on le dit là où ça se voit, pas en bas de page */}
      {!d.hasApi && (
        <p className="mb-7 max-w-[72ch] text-xs leading-relaxed text-muted-foreground">
          Sans l'API Twitch, les viewers, le jeu en cours et la participation du chat ne sont pas relevés.{" "}
          <a href="#" data-goto="settings" className="text-primary-soft underline underline-offset-2">Configurer l'API dans Réglages</a>
          {" "}(ou dans config.json pour le collecteur).
        </p>
      )}

      {/* au-dessus des onglets, toujours visibles : les chiffres de la période (par source) et le direct */}
      <Activity a={d.activity} kpis={kpis} period={period} hasApi={d.hasApi} rolled={rolled} />
      <HeroLive now={d.now} raids={d.raids} />

      {/* le reste en trois onglets internes (DESIGN.md §5), lien direct ?ensemble=… ; aucune section n'est retirée, toutes restent montées */}
      <PageTabs param={OVERVIEW_TABS} aliases={OVERVIEW_ALIASES} label="Sections de la Vue d'ensemble" className="mt-8" tabs={[
        { id: "radar", label: "Radar", content: (
          <>
            <DayByDay today={d.today} />

            <Section title="En direct et chaînes">
              {d.channels.length ? (
                <ChannelGrid channels={d.channels} noData={noData} />
              ) : (
                <Empty>Ajoute des chaînes avec le bouton « Ajouter un streamer ».</Empty>
              )}
              <LiveNow embedded d={d.now} />
            </Section>
          </>
        ) },
        { id: "trafic", label: "Trafic", content: (
          <>
            {/* sur téléphone, les deux courbes tiennent dans un seul bloc repliable */}
            {phone ? (
              <Section title="Courbes" fold={{ summary: d.viewerChart ? "Messages par minute et viewers au fil du temps" : "Messages par minute au fil du temps", jump: "Messages par minute" }}>
                <Pulse d={d} note={chartNote} />
              </Section>
            ) : (
              <Pulse d={d} note={chartNote} />
            )}
          </>
        ) },
        { id: "hall-of-fame", label: "Hall of Fame", content: (
          <>
            {/* les classements (ex-Phase 3), puis le rythme et les analyses de fond repliées */}
            <Phase3Analysis />

            <RhythmBlock />

            {(() => {
              const extraCnt = extraCount(d.followers)
              return (
                <Extra count={extraCnt} pulse={pulseExtra}>
                  {d.followers.length > 0 && (
                    <Section title="Audience et followers" note="Le nombre de followers est relevé chaque heure. Un rapport viewers ÷ followers élevé veut dire que la communauté suit le live en direct plutôt que de seulement suivre la chaîne." action={<ShareButton title="Audience et followers" kpis={[ { label: "Chaînes analysées", value: String(d.followers.length) }, { label: "Followers moyens", value: fmt(d.followers.reduce((a, r) => a + r.fol, 0) / d.followers.length) } ]} />}>
                          <Followers rows={d.followers} />
                        </Section>
                  )}
                </Extra>
              )}
            )()}
          </>
        ) },
      ]} />
    </div>
  )
}
