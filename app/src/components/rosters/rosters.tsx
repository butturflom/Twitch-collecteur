// Page « Rosters ». Phase 1 « Deep Space » (DESIGN.md §5) : deux onglets à lien direct (?rosters=…), tous montés. « Mes rosters » :
// barre compacte (fenêtre du Net Reach, actions), cartes des rosters, et un état vide actif (création, suggestions en un clic tirées
// des chaînes suivies et de leurs viewers actifs de la période, déjà envoyés par legacy:rosters). « Comparateur » : la comparaison de
// 2 à 4 chaînes (components/compare). Aucun calcul changé ; le PDF et le CSV d'un roster sortent comme avant (roster-report.ts).
import { useState, useEffect, useMemo, type ReactNode } from "react"
import { Plus, Edit, Trash2, RefreshCw, ListPlus, FileDown, Download, TriangleAlert, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/state"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { DUP_MARGIN, estimatedDup, fmt, pct as formatPct } from "@/lib/format"
import { REACH_MAX, cutShort, cutText } from "@/lib/reach"
import { cn } from "@/lib/utils"
import { useRostersData, usePeriodInfo, type PeriodReach, type RosterChannel } from "@/legacy/bridge"
import { Compare } from "@/components/compare/compare"
import { printRosterReport, rosterCsv } from "./roster-report"
import { ROSTERS_TABS } from "./tabs-param"
import { panel } from "@/components/overview/parts"
import { Segmented } from "@/components/shared/segmented"
import { Hint } from "@/components/ui/hint"
import { PageTabs } from "@/components/ui/page-tabs"
import { OVERLAP_MIN_ACTIVES, OVERLAP_MIN_DAYS, OVERLAP_SCREEN_PAIRS, barMax, overlapDays, overlapText, sharedChatText, type OverlapDays } from "@/lib/overlap-days"
import { ShareButton, ShareDialog } from "@/components/shared/share-dialog"
import type { RosterShareIn } from "@/lib/share-cards"
import { composeRoster } from "./share-roster"

/** Types pour les rosters */
export interface Roster {
  id: string
  name: string
  description: string | null
  channels: string[]
  created_at: number
  updated_at: number
}

/** Les rosters sont gardés dans ce navigateur (localStorage) */
const ROSTERS_KEY = "twitch-overlap-rosters-v2"

function loadRosters(): Roster[] {
  try {
    const data = localStorage.getItem(ROSTERS_KEY)
    return data ? JSON.parse(data) : []
  } catch {
    return []
  }
}

function saveRosters(rosters: Roster[]) {
  try {
    localStorage.setItem(ROSTERS_KEY, JSON.stringify(rosters))
  } catch {
    // localStorage non disponible
  }
}

/** Hook pour gérer les rosters */
export function useRosters() {
  const [rosters, setRosters] = useState<Roster[]>(() => loadRosters())
  const [loading] = useState<boolean>(false)

  useEffect(() => {
    // Charger depuis localStorage au montage
    setRosters(loadRosters())
  }, [])

  // Chaque modification part de l'état le plus récent (deux clics rapides dans le choix des chaînes ne s'écrasent pas)
  const update = (f: (rs: Roster[]) => Roster[]) =>
    setRosters((rs) => {
      const next = f(rs)
      saveRosters(next)
      return next
    })

  const createRoster = (name: string, description: string, channels: string[] = []) => {
    const newRoster: Roster = {
      id: crypto.randomUUID(),
      name,
      description: description || null,
      channels,
      created_at: Date.now(),
      updated_at: Date.now(),
    }
    update((rs) => [...rs, newRoster])
    return newRoster
  }

  const updateRoster = (id: string, name: string, description: string) =>
    update((rs) => rs.map((r) => (r.id === id ? { ...r, name, description: description || null, updated_at: Date.now() } : r)))

  const addChannelsToRoster = (rosterId: string, channels: string[]) =>
    update((rs) => rs.map((r) => (r.id === rosterId ? { ...r, channels: [...new Set([...r.channels, ...channels])], updated_at: Date.now() } : r)))

  const removeChannelFromRoster = (rosterId: string, channel: string) =>
    update((rs) => rs.map((r) => (r.id === rosterId ? { ...r, channels: r.channels.filter((c) => c !== channel), updated_at: Date.now() } : r)))

  const deleteRoster = (id: string) => update((rs) => rs.filter((r) => r.id !== id))

  const refresh = () => setRosters(loadRosters())

  return { rosters, loading, createRoster, updateRoster, addChannelsToRoster, removeChannelFromRoster, deleteRoster, refresh }
}

/** Net Reach d'un roster, calculé sur les vrais viewers actifs de la période (empreintes envoyées par legacy.js).
 *  - audience brute : somme des viewers de chaque chaîne (un viewer présent sur 3 chaînes compte 3 fois) ;
 *  - Net Reach : réunion des viewers, chacun compté une fois ;
 *  - cannibalisation : part de l'audience brute qui fait doublon (1 − Net Reach ÷ brute) ;
 *  - exclusifs d'une chaîne : ses viewers qu'aucune autre chaîne du roster n'a eus. */
export interface Reach {
  net: number
  gross: number
  cannibal: number
  /** null en estimation : le nombre de viewers sur 2 chaînes ou plus ne se déduit pas des esquisses */
  multi: number | null
  rows: { who: RosterChannel; viewers: number; exclusive: number | null; msgs: number | null }[]
  /** paires du roster qui partagent des viewers, les plus fortes d'abord ; share = communs ÷ audience de la plus petite */
  pairs: { a: RosterChannel; b: RosterChannel; shared: number; share: number }[]
  missing: string[]
  /** présent sur 7, 30 ou 90 jours : estimation HyperLogLog (± 2,3 %), sans exclusifs, messages ni paires.
   *  cut : plus de 30 chaînes suivies dans le roster, les chiffres ne portent que sur les 30 premières (lib/reach.ts) ; total : les
   *  chaînes suivies du roster ; left : les suivies non comptées */
  estimated?: { days: number; from: string; to: string; cut?: { total: number; left: string[] } }
}

function pairsOf(present: RosterChannel[]): Reach["pairs"] {
  const out: Reach["pairs"] = []
  for (let i = 0; i < present.length; i++)
    for (let j = i + 1; j < present.length; j++) {
      const [s, l] = present[i].users.size < present[j].users.size ? [present[i], present[j]] : [present[j], present[i]]
      let shared = 0
      for (const u of s.users) if (l.users.has(u)) shared++
      if (shared) out.push({ a: present[i], b: present[j], shared, share: s.users.size ? shared / s.users.size : 0 })
    }
  return out.sort((x, y) => y.shared - x.shared)
}

export function reachOf(channels: string[], byChan: Map<string, RosterChannel>): Reach {
  const present = channels.map((c) => byChan.get(c)).filter((x): x is RosterChannel => !!x)
  const count = new Map<string, number>()
  for (const ch of present) for (const u of ch.users) count.set(u, (count.get(u) ?? 0) + 1)
  let multi = 0
  for (const n of count.values()) if (n > 1) multi++
  const gross = present.reduce((s, ch) => s + ch.users.size, 0)
  const rows = present
    .map((ch) => {
      let exclusive = 0
      for (const u of ch.users) if (count.get(u) === 1) exclusive++
      return { who: ch, viewers: ch.users.size, exclusive, msgs: ch.msgs }
    })
    .sort((x, y) => y.viewers - x.viewers)
  return { net: count.size, gross, cannibal: gross ? 1 - count.size / gross : 0, multi, rows, pairs: pairsOf(present), missing: channels.filter((c) => !byChan.has(c)) }
}

/** Les chaînes suivies d'un roster, dans l'ordre d'ajout. byChan (legacy:rosters) a une entrée par chaîne suivie, même sans aucun
 *  viewer sur la période affichée ou hors du filtre Langue : seules les chaînes retirées de la liste suivie en sont absentes. */
export const followedOf = (channels: string[], byChan: Map<string, RosterChannel>) => channels.filter((c) => byChan.has(c))

/** Reach d'un roster sur 7, 30 ou 90 jours, depuis les esquisses (period_reach). Pas d'exclusifs ni de paires : la différence de deux
 *  estimations serait trop bruitée. La cannibalisation compare la réunion à la somme des estimations par chaîne (± 3 points environ).
 *  p doit être la lecture de followedOf(channels, byChan) : la base garde les esquisses des chaînes retirées, qui entreraient sinon
 *  dans la réunion (p.net) sans être dans la somme ni dans le détail. */
export function reachFromEstimate(channels: string[], byChan: Map<string, RosterChannel>, p: PeriodReach): Reach {
  const followed = followedOf(channels, byChan)
  const rows = p.chans.flatMap((x) => {
    const who = byChan.get(x.c)
    return who ? [{ who, viewers: x.n, exclusive: null, msgs: null }] : []
  })
  const gross = rows.reduce((s, x) => s + x.viewers, 0)
  // period_reach n'a lu que les 30 premières chaînes envoyées ; la réunion ne se recompose pas par lots
  const cut = followed.length > REACH_MAX ? { total: followed.length, left: followed.slice(REACH_MAX) } : undefined
  return {
    net: p.net, gross, cannibal: gross ? Math.max(0, 1 - p.net / gross) : 0, multi: null, rows, pairs: [],
    missing: channels.filter((c) => !byChan.has(c)), estimated: { days: p.days, from: p.from ?? "", to: p.to ?? "", cut },
  }
}

/** Ce que dit la carte quand le Net Reach n'est pas affiché. */
type Status = { kind: "empty" | "load" | "error"; text: string }

type Est = { s: "loading" } | { s: "none" } | { s: "error"; msg: string } | { s: "ok"; p: PeriodReach }

/** Lit period_reach pour les chaînes suivies d'un roster quand la fenêtre dépasse un jour (win > 0). Liste vide : aucun appel. */
function useEstimate(channels: string[], win: number): Est {
  const key = `${win}|${channels.join(",")}`
  const [st, setSt] = useState<{ key: string; v: Est }>({ key: "", v: { s: "loading" } })
  useEffect(() => {
    if (!win || !channels.length) return
    let live = true
    const done = (v: Est) => { if (live) setSt({ key, v }) }
    done({ s: "loading" })
    const f = window.periodReach
    if (!f) done({ s: "none" })
    else
      f(channels, win).then(
        (p) => done(p ? { s: "ok", p } : { s: "none" }),
        (e) => done({ s: "error", msg: String(e?.message ?? e) })
      )
    return () => { live = false }
  }, [key])
  // la lecture d'une autre fenêtre ou d'une autre liste (chaîne retirée entre-temps) n'est jamais montrée ni exportée
  return st.key === key ? st.v : { s: "loading" }
}

const pct = (x: number) => formatPct(x, "max1") // même formateur que le PDF et le CSV (lib/format.ts)

type OverlapState = { s: "loading" } | { s: "none" } | { s: "error"; msg: string } | { s: "ok"; r: OverlapDays }
/** Chevauchement sur la durée d'un roster. days : la fenêtre ; forced : « Période affichée » est choisie, le bloc prend 30 jours. */
export type Overlap = OverlapState & { days: number; forced: boolean }

export const overlapWindow = (o: Overlap) =>
  o.forced ? `Sur ${o.days} jours (la « période affichée » ne s'applique pas à ce bloc)` : `Sur ${o.days} jours`
export const overlapStatus = (o: Overlap) =>
  o.s === "loading" ? "Lecture des journées agrégées…"
  : o.s === "error" ? `Chevauchement illisible : ${o.msg}`
  : "Ce bloc demande la base Supabase à jour (Réglages → Source des données, puis schema.sql à rejouer)."

/** Lit les rollups quotidiens des chaînes du roster ; null tant que le roster a moins de 2 chaînes. Sert aussi à la comparaison. */
export function useOverlap(channels: string[], win: number): Overlap | null {
  const days = win || 30
  const key = `${days}|${channels.join(",")}`
  const enough = channels.length >= 2
  const [st, setSt] = useState<{ key: string; v: OverlapState }>({ key: "", v: { s: "loading" } })
  useEffect(() => {
    if (!enough) return
    let live = true
    const done = (v: OverlapState) => { if (live) setSt({ key, v }) }
    done({ s: "loading" })
    const f = window.overlapRows
    if (!f) done({ s: "none" })
    else
      f(channels, days).then(
        (rows) => done(rows ? { s: "ok", r: overlapDays(channels, rows.actives, rows.shared) } : { s: "none" }),
        (e) => done({ s: "error", msg: String(e?.message ?? e) })
      )
    return () => { live = false }
  }, [key])
  if (!enough) return null
  // un résultat d'une autre fenêtre ou d'une autre liste n'est jamais montré ni exporté
  return { ...(st.key === key ? st.v : { s: "loading" as const }), days, forced: !win }
}

/** Les paires les plus fortes sur la durée. La carte est étroite : les noms longs passent à la ligne, jamais hors du cadre.
 *  La comparaison de chaînes reprend cette carte avec son propre titre et toutes ses paires (6 au plus). */
export function OverlapCard({ o, max = OVERLAP_SCREEN_PAIRS, title = "Chevauchement sur la durée", lead }: { o: Overlap; max?: number; title?: string; lead?: string }) {
  const r = o.s === "ok" ? o.r : null
  const shown = r?.pairs.slice(0, max) ?? []
  const rest = r ? overlapText.rest(r.pairs, max) : ""
  // le graphique est cette liste elle-même, une barre par paire : pas de seconde liste des mêmes chiffres
  const scale = barMax(shown)
  return (
    <div className="to2-inset mt-3 rounded-xl border border-nebula-border p-4">
      <h5 className="text-sm font-medium text-dusk">{title}</h5>
      {lead && <p className="mt-1 text-xs text-muted-foreground">{lead}</p>}
      <p className="mt-1 text-xs text-dusk">{overlapWindow(o)}.</p>
      {!r ? (
        o.s === "error" ? <ErrorState compact className="mt-2" title="Chevauchement illisible">{o.msg}</ErrorState>
        : o.s === "loading" ? <LoadingState compact className="mt-2" title={overlapStatus(o)} />
        : <EmptyState compact className="mt-2">{overlapStatus(o)}</EmptyState>
      ) : r.days < OVERLAP_MIN_DAYS ? (
        <EmptyState compact className="mt-2">{overlapText.notEnough(r.days)}</EmptyState>
      ) : (
        <>
          <p className="mt-1 text-xs text-dusk tabular-nums">
            {r.days} journées agrégées (<span className="whitespace-nowrap">{r.from}</span> → <span className="whitespace-nowrap">{r.to}</span>).
          </p>
          {shown.length ? (
            <>
              <p className="mt-3 text-xs text-muted-foreground">Part en commun par jour : viewers actifs de la plus petite des deux chaînes vus aussi chez l'autre (médiane).</p>
              {scale !== null && <p className="mt-1 text-xs text-dusk tabular-nums">{overlapText.scale(pct(scale), shown.some((p) => p.fragile))}</p>}
              <ul className="mt-2">
                {shown.map((p) => (
                  <li key={`${p.a} ${p.b}`} className="border-t border-nebula-border py-1.5">
                    <div className="flex items-start justify-between gap-3 text-sm">
                      <span className="flex min-w-0 flex-wrap gap-x-[1ch] font-mono text-muted-foreground [overflow-wrap:anywhere]">
                        <span className="min-w-0">{p.a}</span>
                        <span className="min-w-0">·{" "}{p.b}</span>
                      </span>
                      <span className="shrink-0 whitespace-nowrap font-mono tabular-nums text-foreground">{pct(p.median)}</span>
                    </div>
                    {scale !== null && (
                      // la valeur est écrite juste au-dessus : la barre ne fait que la dessiner ; en contour quand le chiffre est fragile
                      <div aria-hidden="true" className="mt-1 h-1.5 overflow-hidden rounded-full bg-(--piste)">
                        {p.median > 0 && <div className={cn("h-full min-w-1 rounded-full", p.fragile ? "border border-(--data-neutral)" : "bg-(--data-neutral)")} style={{ width: `${((p.median / scale) * 100).toFixed(1)}%` }} />}
                      </div>
                    )}
                    <p className="mt-1 text-[11px] text-dusk tabular-nums">
                      médiane sur {p.days} jours · de {pct(p.min)} à {pct(p.max)} · {fmt(p.shared)} en commun par jour
                    </p>
                    {p.fragile && (
                      <p className="mt-0.5 flex items-start gap-1 text-[11px] text-signal-amber">
                        <TriangleAlert aria-hidden="true" className="mt-0.5 h-3 w-3 shrink-0" />
                        <span className="min-w-0">{overlapText.fragile}</span>
                      </p>
                    )}
                    {/* 2.5.1 : journées gardées dans les chiffres, signalées par un texte (pas par une couleur seule) */}
                    {p.sharedChat > 0 && <p className="mt-0.5 text-[11px] text-dusk">{sharedChatText.days(p.sharedChat)}</p>}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <EmptyState compact className="mt-2">{overlapText.none}</EmptyState>
          )}
          {rest && <p className="mt-1 text-xs text-dusk">{rest}</p>}
          {r.pairs.some((p) => p.fragile) && <p className="mt-1 text-xs text-dusk">{overlapText.fragileRule}</p>}
          {r.pairs.some((p) => p.sharedChat > 0) && <p className="mt-1 text-xs text-dusk">{sharedChatText.note}</p>}
          {r.excluded > 0 && <p className="mt-1 text-xs text-dusk">{overlapText.excluded(r.excluded)}</p>}
          <p className="mt-2 text-[11px] text-dusk">
            Viewers actifs : ont écrit au moins un message. Une journée compte si les deux chaînes en ont au moins {OVERLAP_MIN_ACTIVES}. Les jours ne s'additionnent pas.
          </p>
        </>
      )}
    </div>
  )
}

/** Les chaînes d'un roster retirées de la liste suivie : la base peut garder leur historique, mais aucun chiffre ne les compte. */
const missingText = (missing: string[]) => `Plus suivie${missing.length > 1 ? "s" : ""}, donc non comptée${missing.length > 1 ? "s" : ""} : ${missing.join(", ")}`

/** Portée cumulée d'un roster : chiffres réels, détail par chaîne à la demande */
function NetReachCard({ roster, r, status }: { roster: Roster; r: Reach | null; status: Status }) {
  const [showBreakdown, setShowBreakdown] = useState(false)

  if (!roster.channels.length) return <EmptyState compact>Ajoute des chaînes pour calculer la portée cumulée.</EmptyState>
  if (!r) {
    if (status.kind === "error") return <ErrorState compact title="Estimation impossible">{status.text}</ErrorState>
    if (status.kind === "load") return <LoadingState compact title={status.text} />
    return <EmptyState compact>{status.text}</EmptyState>
  }

  return (
    <div className="to2-inset rounded-xl border border-nebula-border p-4">
      <div className="flex items-center justify-between mb-3">
        <h5 className="text-sm font-medium text-dusk">Portée cumulée (Net Reach)</h5>
        {r.rows.length > 0 && (
          <button type="button" onClick={() => setShowBreakdown(!showBreakdown)} className="text-xs text-primary underline-offset-2 hover:underline">
            {showBreakdown ? "Masquer le détail" : "Voir le détail"}
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-baseline gap-x-3">
        <span className="whitespace-nowrap text-2xl font-bold text-foreground tabular-nums">{r.estimated ? "≈ " : ""}{fmt(r.net)}</span>
        <span className="text-sm text-muted-foreground">viewers actifs uniques{r.estimated?.cut ? ` · ${cutShort(r.estimated.cut.total)}` : ""}</span>
      </div>
      {r.estimated?.cut && (
        <p className="mt-1 flex items-start gap-1 text-xs text-signal-amber">
          <TriangleAlert aria-hidden="true" className="mt-0.5 h-3 w-3 shrink-0" />
          <span className="min-w-0">{cutText(r.estimated.cut.total)}</span>
        </p>
      )}
      {r.estimated && (
        <p className="mt-1 text-xs text-dusk">
          Estimation (± 2,3 % en général, un peu plus entre 4 000 et 6 000) sur {r.estimated.days} jour{r.estimated.days > 1 ? "s" : ""} complet{r.estimated.days > 1 ? "s" : ""}
          {r.estimated.from ? ` (${r.estimated.from === r.estimated.to ? r.estimated.from : `${r.estimated.from} → ${r.estimated.to}`})` : ""}.
          {" "}Cannibalisation : {DUP_MARGIN}.
        </p>
      )}
      <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 text-xs">
        <dt className="text-dusk">Audience brute (somme des chaînes)</dt>
        <dd className="text-right font-mono tabular-nums">{r.estimated ? "≈ " : ""}{fmt(r.gross)}</dd>
        <dt className="text-dusk" title="Part de l'audience brute qui fait doublon : 1 − Net Reach ÷ audience brute">
          Cannibalisation
        </dt>
        <dd className="text-right font-mono tabular-nums">{r.gross ? (r.estimated ? estimatedDup(r.cannibal) : pct(r.cannibal)) : "—"}</dd>
        {r.multi !== null && (
          <>
            <dt className="text-dusk">Sur 2 chaînes ou plus du roster</dt>
            <dd className="text-right font-mono tabular-nums">{fmt(r.multi)}</dd>
          </>
        )}
      </dl>
      {r.missing.length > 0 && (
        <p className="mt-2 text-xs text-muted-foreground">
          {missingText(r.missing)}
        </p>
      )}
      {showBreakdown && (
        <div className="mt-3 grid gap-1 border-t border-nebula-border pt-3">
          <div className="flex justify-between text-[11px] text-dusk">
            <span>Chaîne</span>
            <span>{r.estimated ? "viewers actifs uniques (≈)" : "viewers · exclusifs"}</span>
          </div>
          {r.rows.some((x) => x.exclusive !== null) && (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-dusk">
              <span className="inline-flex items-center gap-1.5"><span aria-hidden className="size-2 rounded-sm bg-(--data-1)" />exclusifs (apport net)</span>
              <span className="inline-flex items-center gap-1.5"><span aria-hidden className="size-2 rounded-sm bg-(--data-3)" />partagés avec le roster</span>
            </p>
          )}
          {r.rows.map((x) => (
            <div key={x.who.c} className="py-1">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="truncate font-mono text-muted-foreground">{x.who.c}</span>
              <span className="text-right whitespace-nowrap">
                <span className="font-mono tabular-nums text-foreground">{r.estimated ? "≈ " : ""}{fmt(x.viewers)}</span>
                {x.exclusive !== null && (
                  <>
                    <span className="text-dusk"> · </span>
                    <span className="font-mono tabular-nums" title="Viewers qu'aucune autre chaîne du roster n'a eus">
                      {fmt(x.exclusive)}
                      {x.viewers ? <span className="text-dusk"> ({pct(x.exclusive / x.viewers)})</span> : null}
                    </span>
                  </>
                )}
              </span>
            </div>
            {/* apport net : exclusifs puis partagés, sur la plus grande chaîne du roster ; les chiffres sont écrits juste au-dessus */}
            {x.exclusive !== null && r.rows[0].viewers > 0 && (
              <div aria-hidden className="mt-1 flex h-1.5 overflow-hidden rounded-full bg-(--piste-fine)" style={{ width: `${((x.viewers / r.rows[0].viewers) * 100).toFixed(1)}%` }}>
                <div className="h-full bg-(--data-1)" style={{ width: `${x.viewers ? ((x.exclusive / x.viewers) * 100).toFixed(1) : 0}%` }} />
                <div className="h-full flex-1 bg-(--data-3)" />
              </div>
            )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Choix des chaînes d'un roster parmi les chaînes suivies */
function ChannelPicker({ roster, chans, onToggle }: { roster: Roster; chans: RosterChannel[]; onToggle: (c: string, on: boolean) => void }) {
  const [q, setQ] = useState("")
  const inRoster = new Set(roster.channels)
  const list = chans.filter((c) => c.c.includes(q.trim().toLowerCase()))
  return (
    <div className="space-y-3">
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrer les chaînes suivies…" aria-label="Filtrer les chaînes suivies" />
      <div className="max-h-80 overflow-y-auto flex flex-wrap gap-1.5">
        {list.map((c) => {
          const on = inRoster.has(c.c)
          return (
            <button
              key={c.c}
              type="button"
              aria-pressed={on}
              data-pastille=""
              onClick={() => onToggle(c.c, !on)}
              className={cn(
                "rounded-md border px-2.5 py-1 font-mono text-xs transition-colors",
                on ? "border-primary bg-primary/15 text-foreground" : "border-border text-muted-foreground hover:text-foreground"
              )}
            >
              {c.c}
            </button>
          )
        })}
        {!list.length && <EmptyState compact className="w-full">Aucune chaîne suivie ne correspond.</EmptyState>}
      </div>
      <p className="text-xs text-dusk">
        {roster.channels.length} chaîne{roster.channels.length > 1 ? "s" : ""} dans le roster.
      </p>
    </div>
  )
}

/** Formulaire de création/modification de roster */
function RosterForm({ initialRoster, onSubmit, onCancel }: {
  initialRoster?: Partial<Roster>
  onSubmit: (name: string, description: string) => void
  onCancel: () => void
}) {
  const [name, setName] = useState(initialRoster?.name || "")
  const [description, setDescription] = useState(initialRoster?.description || "")

  const handleSubmit = () => {
    if (name.trim()) {
      onSubmit(name.trim(), description.trim())
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="roster-name">Nom du roster</Label>
        <Input
          id="roster-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="ex: Créateurs indie, streamers amis..."
          className="mt-1"
        />
      </div>
      <div>
        <Label htmlFor="roster-description">Description (optionnel)</Label>
        <Textarea
          id="roster-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Une courte description du thème ou de l'organisation..."
          rows={3}
          className="mt-1"
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Annuler
        </Button>
        <Button onClick={handleSubmit} disabled={!name.trim()}>
          Sauvegarder
        </Button>
      </div>
    </div>
  )
}

/** Fenêtres du Net Reach et du chevauchement : 0 = la période choisie en haut de page (calcul exact). */
type Win = 0 | 7 | 30 | 90
const WINS = [[0, "Période affichée"], [7, "7 jours"], [30, "30 jours"], [90, "90 jours"]] as const

/** Une suggestion de roster, créée en un clic : nom, chaînes, et ce qui la justifie. */
type Suggestion = { id: string; name: string; desc: string; channels: string[]; why: string }

/** Nombre de chaînes de la suggestion « Top » ; nombre de duos proposés. */
const TOP_N = 5
const DUOS = 2

/** Suggestions tirées des seules données déjà là (legacy:rosters : viewers actifs de la période, filtre Langue compris). Rien n'est
 *  proposé sans viewer actif. Duos : les paires qui ont le plus de viewers actifs en commun (même calcul que les paires d'un roster). */
function suggestionsOf(chans: RosterChannel[], period: string): Suggestion[] {
  // la description reste dans le roster : elle date la suggestion, qui ne se met pas à jour avec la période
  const on = `${period.replace(/\.$/, "")}, au moment de la suggestion`
  const active = chans.filter((c) => c.users.size > 0).sort((a, b) => b.users.size - a.users.size)
  const out: Suggestion[] = []
  if (active.length >= 3) {
    const top = active.slice(0, TOP_N)
    out.push({
      id: "top", name: `Top ${top.length} de la période`, channels: top.map((c) => c.c),
      desc: `Les ${top.length} chaînes suivies qui avaient le plus de viewers actifs (${on}).`,
      why: `${top.length} chaînes qui ont le plus de viewers actifs`,
    })
  }
  for (const p of pairsOf(active).slice(0, DUOS))
    out.push({
      id: `duo-${p.a.c}-${p.b.c}`, name: `Duo ${p.a.c} · ${p.b.c}`, channels: [p.a.c, p.b.c],
      desc: `Les deux chaînes suivies qui partageaient le plus de viewers actifs (${on}).`,
      why: `${fmt(p.shared)} viewers actifs en commun`,
    })
  return out
}

/** Aucun roster : ce qu'est un roster, le bouton de création et des suggestions en un clic (DESIGN.md §5, états vides actifs). */
function EmptyRosters({ chans, ready, period, create, onCreate }: {
  chans: RosterChannel[]; ready: boolean; period: string; create: ReactNode; onCreate: (s: Suggestion) => void
}) {
  // le calcul des duos parcourt toutes les paires : une fois par lecture des chaînes, et seulement quand aucun roster n'existe
  const list = useMemo(() => suggestionsOf(chans, period), [chans, period])
  return (
    <div role="region" aria-label="Aucun roster" className={cn(panel, "px-5 py-6 sm:px-7")}>
      <h3 className="text-[15px] font-semibold tracking-[-0.015em]">Aucun roster pour l'instant</h3>
      <p className="mt-1 max-w-[62ch] text-[13px] leading-relaxed text-muted-foreground">
        Un roster regroupe des chaînes pour mesurer leur audience cumulée : chaque viewer actif n'y compte qu'une fois (Net Reach).
      </p>
      <div className="mt-4">{create}</div>
      <h4 className="mt-6 flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground">
        <Sparkles aria-hidden className="size-3.5" />Ou pars d'une suggestion
        <Hint label="Suggestions">Tirées de tes chaînes suivies et de leurs viewers actifs sur la période choisie en haut de page, filtre Langue compris : choisis la langue FR pour un top des chaînes françaises. Tu pourras changer les chaînes ensuite.</Hint>
      </h4>
      {list.length ? (
        <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-3">
          {list.map((s) => (
            <li key={s.id} className="min-w-0">
              <button
                type="button"
                onClick={() => onCreate(s)}
                className="flex h-full w-full min-w-0 flex-col items-start gap-1 rounded-xl border border-glass-edge bg-(--encart-fond) px-4 py-3 text-left transition-colors hover:border-accent-cyan/50 hover:bg-(--filtre-survol) focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
              >
                <span className="flex w-full items-center gap-2 text-sm font-medium [overflow-wrap:anywhere]"><Plus aria-hidden className="size-3.5 shrink-0 text-accent-cyan" />{s.name}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{s.why}</span>
                <span className="font-mono text-[11px] text-dusk [overflow-wrap:anywhere]">{s.channels.join(", ")}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-xs text-dusk">
          {!ready ? "Lecture des chaînes suivies…" : chans.length ? "Pas encore assez de viewers actifs sur cette période pour proposer des rosters." : "Ajoute d'abord des chaînes à suivre (Réglages, Chaînes suivies)."}
        </p>
      )}
    </div>
  )
}

export function Rosters() {
  const { rosters, loading, createRoster, updateRoster, addChannelsToRoster, removeChannelFromRoster, deleteRoster, refresh } = useRosters()
  const data = useRostersData()
  const period = usePeriodInfo()
  const byChan = useMemo(() => new Map((data?.chans ?? []).map((c) => [c.c, c])), [data])
  const [editingRoster, setEditingRoster] = useState<Roster | null>(null)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [win, setWin] = useState<Win>(0)
  const [pickingId, setPickingId] = useState<string | null>(null)
  const picking = rosters.find((r) => r.id === pickingId) ?? null
  const range = period?.range || "période en cours"

  const handleCreate = (name: string, description: string) => {
    const r = createRoster(name, description)
    setShowCreateDialog(false)
    setPickingId(r.id) // enchaîne directement sur le choix des chaînes
  }

  const handleUpdate = (roster: Roster, name: string, description: string) => {
    updateRoster(roster.id, name, description)
    setEditingRoster(null)
  }

  const handleDelete = (roster: Roster) => {
    if (window.confirm(`Supprimer le roster "${roster.name}" ? Cette action est irréversible.`)) {
      deleteRoster(roster.id)
    }
  }

  if (loading && !rosters.length) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-end">
          <h2 className="sr-only">Tes rosters</h2>
          <Button variant="ghost" size="sm">
            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            Actualiser
          </Button>
        </div>
      </div>
    )
  }

  const create = (
    <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-4 w-4 mr-2" />
          {rosters.length ? "Nouveau roster" : "Créer un roster"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nouveau roster</DialogTitle>
          <DialogDescription>Donne un nom et une description à ton nouveau groupe de chaînes.</DialogDescription>
        </DialogHeader>
        <RosterForm onSubmit={handleCreate} onCancel={() => setShowCreateDialog(false)} />
      </DialogContent>
    </Dialog>
  )

  const mine = (
    <div className="space-y-4">
      {/* barre compacte : la fenêtre des chiffres, puis les actions ; la note qui change la lecture du chiffre reste visible */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h2 className="sr-only">Tes rosters</h2>
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
          <Segmented value={win} onChange={setWin} label="Fenêtre du Net Reach et du chevauchement" options={WINS} />
          <p className="flex min-w-0 items-center gap-1.5 text-xs text-dusk">
            <span className="min-w-0">{win ? `Estimation à ± 2,3 % sur ${win} journées terminées, aujourd'hui exclu.` : "Calcul exact sur la période choisie en haut de page."}</span>
            <Hint label="Fenêtre des chiffres">
              {win
                ? `Estimation (± 2,3 % en général, un peu plus entre 4 000 et 6 000) sur les journées terminées déjà agrégées : ${win} jours = ${win} journées terminées, aujourd'hui exclu. La plage exacte est sur chaque carte.`
                : `Calcul exact sur les viewers en base pour la période choisie en haut de page (${range}).`}
              {" "}Viewers actifs : au moins un message. Les rosters sont gardés dans ce navigateur.
            </Hint>
          </p>
        </div>
        {rosters.length > 0 && (
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={refresh}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Actualiser
            </Button>
            {create}
          </div>
        )}
      </div>

      {rosters.length === 0 ? (
        <EmptyRosters
          chans={data?.chans ?? []}
          ready={!!data}
          period={range}
          create={create}
          onCreate={(s) => createRoster(s.name, s.desc, s.channels)}
        />
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))] gap-4">
          {rosters.map((roster) => (
            <RosterCard
              key={roster.id}
              roster={roster}
              byChan={byChan}
              ready={!!data}
              period={period?.range || "Période en cours"}
              win={win}
              onEdit={setEditingRoster}
              onDelete={handleDelete}
              onPick={(r) => setPickingId(r.id)}
            />
          ))}
        </div>
      )}
    </div>
  )

  return (
    <div className="animate-in fade-in-0 slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
      <PageTabs param={ROSTERS_TABS} label="Sections de Rosters" tabs={[
        { id: "mes-rosters", label: "Mes rosters", content: mine },
        { id: "comparateur", label: "Comparateur", content: <Compare chans={data?.chans ?? []} /> },
      ]} />

      {/* Choix des chaînes */}
      <Dialog open={!!picking} onOpenChange={(open) => !open && setPickingId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Chaînes de « {picking?.name} »</DialogTitle>
            <DialogDescription>Clique sur une chaîne suivie pour l'ajouter au roster ou l'en retirer.</DialogDescription>
          </DialogHeader>
          {picking && (
            <ChannelPicker
              roster={picking}
              chans={data?.chans ?? []}
              onToggle={(c, on) => (on ? addChannelsToRoster(picking.id, [c]) : removeChannelFromRoster(picking.id, c))}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog d'édition */}
      <Dialog open={!!editingRoster} onOpenChange={(open) => !open && setEditingRoster(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifier le roster</DialogTitle>
            <DialogDescription>Modifie les informations de ce groupe de chaînes.</DialogDescription>
          </DialogHeader>
          {editingRoster && (
            <RosterForm
              initialRoster={editingRoster}
              onSubmit={(name, desc) => handleUpdate(editingRoster, name, desc)}
              onCancel={() => setEditingRoster(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

/** Carte individuelle d'un roster */
function RosterCard({ roster, byChan, ready, period, win, onEdit, onDelete, onPick }: {
  roster: Roster
  byChan: Map<string, RosterChannel>
  ready: boolean
  period: string
  /** 0 : période affichée, calcul exact sur les viewers en base ; 7, 30 ou 90 : estimation HyperLogLog sur ces jours */
  win: number
  onEdit: (r: Roster) => void
  onDelete: (r: Roster) => void
  onPick: (r: Roster) => void
}) {
  // calculé une fois par carte : l'affichage et les exports montrent exactement les mêmes chiffres
  const exact = useMemo(() => reachOf(roster.channels, byChan), [roster.channels, byChan])
  // Net Reach, audience brute, cannibalisation, détail et chevauchement portent sur ce même ensemble, quelle que soit la fenêtre
  const followed = useMemo(() => followedOf(roster.channels, byChan), [roster.channels, byChan])
  const est = useEstimate(followed, win)
  const empty = est.s === "ok" && est.p.days === 0
  const none = ready && !followed.length
  const r: Reach | null = !ready || none ? null : !win ? exact : est.s === "ok" && !empty ? reachFromEstimate(roster.channels, byChan, est.p) : null
  // pourquoi il n'y a pas encore de chiffre : la phrase et son genre (rien à montrer, attente ou échec)
  const status: Status = none
    ? { kind: "empty", text: `Aucune chaîne de ce roster n'est suivie : rien à calculer. ${missingText(roster.channels)}` }
    : !win ? { kind: "load", text: "Chargement des viewers de la période…" }
    : !ready ? { kind: "load", text: "Chargement des chaînes suivies…" }
    : est.s === "loading" ? { kind: "load", text: "Calcul de l'estimation…" }
    : est.s === "error" ? { kind: "error", text: est.msg }
    : { kind: "empty", text: empty ? "Aucun jour complet agrégé pour l'instant : les esquisses se calculent chaque nuit pour la veille." + (followed.length > REACH_MAX ? ` Seules les ${REACH_MAX} premières chaînes suivies du roster ont été lues.` : "")
      : "Les estimations sur plusieurs jours demandent la base Supabase à jour (Réglages → Source des données, puis schema.sql à rejouer)." }
  const when = r?.estimated ? `${r.estimated.days} jour${r.estimated.days > 1 ? "s" : ""} complet${r.estimated.days > 1 ? "s" : ""} (${r.estimated.from} → ${r.estimated.to}), estimation à ± 2,3 %` : period
  // seules les chaînes suivies comptent, comme pour le Net Reach au-dessus (les autres sont signalées « plus suivies »)
  const ov = useOverlap(followed, win)
  // pendant la lecture des journées, pas d'export : le PDF et le CSV doivent montrer le même bloc que l'écran
  const canExport = !!r && r.rows.length > 0 && ov?.s !== "loading"
  // « Partager cette vue » (2.5.0) : l'image du Net Reach affiché, prise au clic (lib/share-cards.ts, garde-fous de la Carte)
  const [share, setShare] = useState(false)
  const takeShare = (): RosterShareIn | null => {
    if (!r) return null
    const o = ov?.s === "ok" && ov.r.days >= OVERLAP_MIN_DAYS ? ov.r : null
    return {
      name: roster.name,
      chans: r.rows.map((x) => ({ c: x.who.c, color: x.who.color, viewers: x.viewers })),
      net: r.net, gross: r.gross, cannibal: r.cannibal, multi: r.multi,
      estimated: r.estimated ? { days: r.estimated.days, from: r.estimated.from, to: r.estimated.to, cutTotal: r.estimated.cut?.total ?? null } : null,
      period, missing: r.missing.length,
      pairs: r.pairs.map((p) => ({ a: p.a.c, b: p.b.c, n: p.shared })),
      dayPairs: o ? o.pairs.map((p) => ({ a: p.a, b: p.b, median: p.median, shared: p.shared, sharedChat: p.sharedChat })) : [],
    }
  }
  return (
    <Card className="flex min-w-0 flex-col [overflow-wrap:anywhere]">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="min-w-0 text-base">{roster.name}</CardTitle>
          <div className="flex shrink-0 gap-1">
            <Button variant="ghost" size="sm" onClick={() => onEdit(roster)} className="h-7 w-7 p-0 max-sm:size-11">
              <Edit className="h-4 w-4" />
              <span className="sr-only">Modifier</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onDelete(roster)} className="h-7 w-7 p-0 text-destructive hover:text-destructive max-sm:size-11">
              <Trash2 className="h-4 w-4" />
              <span className="sr-only">Supprimer</span>
            </Button>
          </div>
        </div>
        {roster.description && <CardDescription className="mt-1">{roster.description}</CardDescription>}
        <Badge variant="outline" className="mt-2 w-fit">
          {roster.channels.length} chaîne{roster.channels.length > 1 ? "s" : ""}
        </Badge>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col">
        <NetReachCard roster={roster} r={r} status={status} />
        {ov && <OverlapCard o={ov} />}
      </CardContent>

      <CardContent className="border-t border-nebula-border pt-3 flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => onPick(roster)} className="flex-1">
          <ListPlus className="h-4 w-4 mr-1.5" />
          Choisir les chaînes
        </Button>
        {/* les deux exports restent ensemble : sur une carte étroite, ils passent à la ligne d'un bloc */}
        <div className="ml-auto flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            disabled={!canExport}
            onClick={() => r && void printRosterReport(roster, r, when, ov)}
            title="Ouvre l'impression : choisis « Enregistrer en PDF »"
          >
            <FileDown className="h-4 w-4 mr-1.5" />
            PDF
          </Button>
          <Button variant="ghost" size="sm" disabled={!canExport} onClick={() => r && rosterCsv(roster, r, when, ov)} title="Tableur (séparateur ;)">
            <Download className="h-4 w-4 mr-1.5" />
            CSV
          </Button>
          <ShareButton onClick={() => setShare(true)} disabled={!canExport} label={`Partager cette vue : image PNG du roster « ${roster.name} »`} />
        </div>
        <ShareDialog open={share} onOpenChange={setShare} take={takeShare} compose={composeRoster} takeError="Le roster n’a pas pu être lu. Réessaie quand son Net Reach est affiché." />
      </CardContent>
    </Card>
  )
}
