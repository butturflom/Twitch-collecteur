// Onglet « Vue d'ensemble », en React. Les chiffres viennent de l'ancien code (événement legacy:overview).
import { fmt, fmt1, pct } from "@/lib/format"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { ChevronDown } from "lucide-react"
import { Two } from "@/components/shared/blocks"
import { cn } from "@/lib/utils"
import { usePhone } from "@/lib/use-phone"
import { useOverviewData, usePeriodInfo, type BrandRow, type ChannelInfo, type ChannelModeration, type FollowerRow, type Kpi, type ModRow, type OverviewData, type PartRow, type TodayData } from "@/legacy/bridge"
import { moderationRange, moderationRows } from "@/lib/moderation"
import { longDay, span as plage } from "./dates"
import { Phase3Analysis } from "./phase3-analysis"
import { ChannelCard, ChannelRow } from "./channel-card"
import { Activity } from "./activity"
import { DayByDay } from "./day-by-day"
import { LiveNow } from "./live-now"
import { RhythmBlock } from "./rhythm"
import { Recoup, type RollPairs } from "./recoup"
import { personDayPairs } from "@/lib/overlap-days"
import { readByLots } from "@/lib/reach"
import { HeroLive } from "./hero"
import { LineChart } from "@/components/charts/line-chart"
import { LoadingState } from "@/components/ui/state"
import { ChannelCell, DataTable, Delta, Empty, Section, ShowMore, heat, muted, panel, type Col, Pending } from "./parts"
import { ShareButton } from "@/components/share"

/** Deux graphiques côte à côte : le panneau prend toute la hauteur de la rangée, les axes restent alignés. */
const PAIR = "flex flex-col [&>:last-child]:flex-1"
const maxOf = <T,>(a: T[], f: (x: T) => number | null) => Math.max(0, ...a.map((x) => f(x) ?? 0)) || 1
const nf = (x: number | null, f: (n: number) => string) => (x != null && isFinite(x) ? f(x) : "—")
const extraCount = (followers: FollowerRow[], brand: BrandRow[] | null, mod: boolean) =>
  (followers.length > 0 ? 1 : 0) + (brand && brand.length > 0 ? 1 : 0) + (mod ? 1 : 0)

/**
 * Barre de sauts en tête de page : la Vue d'ensemble est longue, et ce qu'on cherche (un classement, le rythme) se trouvait au bout du
 * défilement. Chaque saut vise la région dont le titre est donné ; un saut sans région sur la page (bloc vide, sans API) est omis.
 */
const JUMPS: [string, string][] = [
  ["Activité", "Activité"],
  ["En ce moment", "En ce moment"],
  ["Les chaînes", "Les chaînes"],
  ["Recoupements", "Recoupements"],
  ["Messages par minute", "Courbes"],
  ["Participation du chat pendant les lives", "Participation"],
  ["Classements · audience et communautés", "Classements"],
  ["Rythme des chaînes", "Rythme"],
]
// « data-jump » : sur téléphone, le bloc replié « Courbes » répond pour « Messages par minute », pas encore monté dessous
const regionOf = (title: string) => {
  const all = Array.from(document.querySelectorAll<HTMLElement>("[role=region]"))
  return all.find((e) => e.dataset.jump === title) ?? all.find((e) => e.getAttribute("aria-label") === title) ?? null
}
const behavior = (): ScrollBehavior => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth")

/** Saut sur téléphone : ouvre la section si elle est repliée, puis la place sous l'en-tête collant et lui donne le focus. */
function jumpOnPhone(title: string) {
  const region = regionOf(title)
  if (!region) return
  const head = region.querySelector<HTMLButtonElement>(":scope > h2 > button[aria-expanded]")
  if (head?.getAttribute("aria-expanded") === "false") head.click()
  // deux images : la liste s'est refermée et la section s'est dépliée, les positions sont les bonnes
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const bar = document.querySelector<HTMLElement>("header.sticky")?.offsetHeight ?? 0
    if (!head) region.tabIndex = -1
    ;(head ?? region).focus({ preventScroll: true })
    window.scrollTo({ top: region.getBoundingClientRect().top + window.scrollY - bar - 8, behavior: behavior() })
  }))
}

/** Sur téléphone, les sauts tiennent derrière un seul bouton qui ouvre leur liste ; Échap ou un appui ailleurs la referme. */
function JumpMenu({ jumps, className }: { jumps: [string, string][]; className: string }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); toggle.current?.focus() } }
    document.addEventListener("pointerdown", out)
    document.addEventListener("keydown", esc)
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc) }
  }, [open])
  const item = "flex min-h-12 w-full items-center rounded-lg px-3 text-left text-sm font-medium text-zinc-200 hover:bg-white/[.06] focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:outline-none"
  return (
    <nav ref={box} aria-label="Aller à une section" className={cn("w-full", className)}>
      <button ref={toggle} type="button" aria-expanded={open} aria-controls="ov-jumps" onClick={() => setOpen((o) => !o)}
        className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-white/15 bg-zinc-950/60 px-4 text-left text-sm font-medium text-zinc-100 focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:outline-none">
        Aller à une section ({jumps.length})
        <ChevronDown aria-hidden className={cn("size-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")} />
      </button>
      <ul id="ov-jumps" hidden={!open} className="mt-1.5 rounded-xl border border-white/15 bg-zinc-950/90 p-1.5">
        {jumps.map(([t, label]) => (
          <li key={t}>
            <button type="button" className={item} onClick={() => { setOpen(false); jumpOnPhone(t) }}>{label}</button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function JumpNav() {
  const phone = usePhone()
  const [titles, setTitles] = useState<string[]>([])
  // le bloc du rythme se monte un peu après la page : on relit la liste quand le DOM change
  useEffect(() => {
    const read = () => setTitles((old) => {
      const next = JUMPS.filter(([t]) => regionOf(t)).map(([t]) => t)
      return old.length === next.length && old.every((t, i) => t === next[i]) ? old : next
    })
    read()
    const t = setInterval(read, 1500)
    return () => clearInterval(t)
  }, [])
  // la barre se range sous le titre, dans l'en-tête de page (App.tsx) ; sans emplacement, elle reste en tête du contenu
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  useEffect(() => setSlot(document.getElementById("ov-hero-slot")), [])
  if (titles.length < 3) return null
  const jumps = JUMPS.filter(([t]) => titles.includes(t))
  const nav = phone ? <JumpMenu jumps={jumps} className={slot ? "mt-5" : "-mt-2 mb-6"} /> : (
    <nav aria-label="Aller à une section" className={cn("flex flex-wrap items-center gap-1.5", slot ? "mt-5" : "-mt-2 mb-6")}>
      <span className="mr-1 text-[13px] text-muted-foreground">Aller à</span>
      {jumps.map(([t, label]) => (
        <button key={t} type="button"
          onClick={() => regionOf(t)?.scrollIntoView({ behavior: behavior(), block: "start" })}
          className="inline-flex h-9 items-center rounded-full border border-white/10 bg-zinc-950/50 px-3 text-[13px] font-medium text-zinc-300 transition-colors hover:border-white/25 hover:text-white focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:outline-none">
          {label}
        </button>
      ))}
    </nav>
  )
  return slot ? createPortal(nav, slot) : nav
}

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

function Participation({ rows }: { rows: PartRow[] }) {
  const mP = maxOf(rows, (r) => r.perMin), mK = maxOf(rows, (r) => r.msgK), mI = maxOf(rows, (r) => r.inter)
  const cols: Col<PartRow>[] = [
    { head: "Chaîne", left: true, cell: (r) => <ChannelCell who={r} limited={r.limited} /> },
    { head: "Viewers moyens en live", cell: (r) => fmt(r.avgV) },
    { head: "Écrivent chaque minute", title: "Viewers actifs différents par minute ÷ viewers", cell: (r) => pct(r.perMin), style: (r) => heat((r.perMin / mP) * 0.4) },
    { head: "Msg/min pour 1 000 viewers", cell: (r) => fmt1(r.msgK), style: (r) => heat((r.msgK / mK) * 0.4) },
    { head: "Actifs de la période ÷ viewers moyens", title: "Tous ceux qui ont écrit sur la période, comparés au nombre moyen de viewers à un instant", cell: (r) => pct(r.uniq) },
    { head: "Réactions", cell: (r) => pct(r.react) },
    { head: "Interactions", cell: (r) => pct(r.inter), style: (r) => (r.inter != null ? heat((r.inter / mI) * 0.4) : undefined) },
  ]
  return <DataTable limit={10} cols={cols} rows={rows} rowKey={(r) => r.c} />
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

function Brand({ rows }: { rows: BrandRow[] }) {
  const cols: Col<BrandRow>[] = [
    { head: "Chaîne", left: true, cell: (r) => <ChannelCell who={r} link={false} /> },
    { head: "Msg/min pour 1 000 viewers, avec pub", cell: (r) => fmt1(r.with.msgK) },
    { head: "Sans pub", cell: (r) => fmt1(r.without.msgK) },
    { head: "Écart", cell: (r) => <Delta after={r.with.msgK} before={r.without.msgK} /> },
    { head: "Écrivent chaque minute, avec pub", cell: (r) => pct(r.with.perMin) },
    { head: "Sans pub", key: "sans-pub-ecrivent", cell: (r) => pct(r.without.perMin) },
  ]
  return <DataTable limit={10} cols={cols} rows={rows} rowKey={(r) => r.c} />
}

function Moderation({ rows, noDel }: { rows: ModRow[]; noDel: boolean }) {
  const mR = maxOf(rows, (r) => r.rate), mD = maxOf(rows, (r) => r.drate)
  const cols: Col<ModRow>[] = [
    { head: "Chaîne", left: true, cell: (r) => <ChannelCell who={r} limited={r.limited} /> },
    { head: "Bans", cell: (r) => nf(r.ban, fmt) },
    { head: "Timeouts", cell: (r) => nf(r.to, fmt) },
    { head: "Messages supprimés", title: "Messages supprimés un par un par un modérateur ou un bot", cell: (r) => (noDel ? "—" : nf(r.del, fmt)) },
    { head: "Chat vidé", title: "Chat entièrement vidé par un modérateur (/clear)", cell: (r) => nf(r.clr, fmt) },
    { head: "Sanctions / 1 000 msg", title: "(Bans + timeouts) ÷ messages, depuis le début du relevé", cell: (r) => nf(r.rate, fmt1), style: (r) => (r.rate != null ? heat((r.rate / mR) * 0.4) : undefined) },
    { head: "Supprimés / 1 000 msg", title: "Messages supprimés ÷ messages, depuis le début du relevé", cell: (r) => nf(r.drate, fmt1), style: (r) => (r.drate != null ? heat((r.drate / mD) * 0.4) : undefined) },
  ]
  return <DataTable limit={10} cols={cols} rows={rows} rowKey={(r) => r.c} />
}

/**
 * Les chaînes : une carte entière pour chaque chaîne en live (ou dont l'état est inconnu, sans API Twitch), une ligne compacte
 * pour les chaînes hors ligne, qui n'ont rien « maintenant » à montrer. 8 cartes et 5 lignes visibles, le reste derrière un bouton.
 * Option « 2 premières hors ligne en cartes » : les 2 premières chaînes hors ligne s'affichent aussi en carte.
 * Sur téléphone, 3 cartes en live visibles au lieu de 8.
 */
const CARDS = 8
const CARDS_PHONE = 3
const ROWS = 5
const ROWS_AS_CARDS_KEY = "to2-ov-rows-as-cards"
function ChannelGrid({ channels }: { channels: ChannelInfo[] }) {
  const [openCards, setOpenCards] = useState(false)
  const [openRows, setOpenRows] = useState(false)
  const limit = usePhone() ? CARDS_PHONE : CARDS
  const more = "mt-3 max-sm:min-h-12 max-sm:w-full max-sm:justify-center max-sm:border max-sm:border-border"
  const [rowsAsCards, setRowsAsCards] = useState(() => {
    try { return localStorage.getItem(ROWS_AS_CARDS_KEY) === "1" }
    catch { return false }
  })
  const cards = channels.filter((c) => c.live !== false)
  const rows = channels.filter((c) => c.live === false)
  // Les 2 premières chaînes hors ligne peuvent être affichées en carte si l'option est activée
  const rowsAsCardsCount = rowsAsCards ? 2 : 0
  const rowCards = rows.slice(0, rowsAsCardsCount)
  const rowLines = rows.slice(rowsAsCardsCount)
  const cutCards = cards.length > limit + 1 && !openCards
  const rowLinesCut = rowLines.length > ROWS + 1 && !openRows
  // réglage de présentation, rare : une petite commande à droite du titre, pas un bouton posé dans le contenu
  const rowsToggle = (
    <button
      type="button"
      aria-pressed={rowsAsCards}
      onClick={() => {
        const next = !rowsAsCards
        setRowsAsCards(next)
        try { localStorage.setItem(ROWS_AS_CARDS_KEY, next ? "1" : "0") } catch { /* stockage indisponible */ }
      }}
      className={cn("inline-flex min-h-6 items-center rounded-md px-2 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        rowsAsCards ? "bg-primary-soft/10 text-primary-soft" : "text-muted-foreground hover:text-foreground")}
      title="Afficher les 2 premières chaînes hors ligne sous forme de carte, au lieu d'une ligne compacte">
      2 premières hors ligne en cartes
    </button>
  )
  return (
    <>
      {cards.length > 0 && (
        <>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <h3 className="text-xs font-medium text-dusk">Chaînes en live ({cards.length})</h3>
            {rows.length > 0 && rowsToggle}
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(272px,1fr))] gap-3">
            {(cutCards ? cards.slice(0, limit) : cards).map((ch) => <ChannelCard key={ch.c} ch={ch} />)}
          </div>
          {cards.length > limit + 1 && (
            <ShowMore className={more} hidden={cards.length - limit} open={openCards} onToggle={() => setOpenCards((o) => !o)} noun={["chaîne en live", "chaînes en live"]} />
          )}
        </>
      )}
      {rowsAsCardsCount > 0 && (
        <>
          <div className={cn("mb-1.5 flex items-center justify-between gap-3", cards.length > 0 ? "mt-5" : "")}>
            <h3 className="text-xs font-medium text-dusk">Hors ligne ({rows.length})</h3>
            {cards.length === 0 && rowsToggle}
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(272px,1fr))] gap-3">
            {rowCards.map((ch) => <ChannelCard key={ch.c} ch={ch} />)}
          </div>
          <div className={cn(panel, "divide-y divide-nebula-border overflow-hidden", rowCards.length > 0 ? "mt-3" : "")}>
            {(rowLinesCut ? rowLines.slice(0, ROWS) : rowLines).map((ch) => <ChannelRow key={ch.c} ch={ch} />)}
          </div>
          {rowLines.length > ROWS + 1 && (
            <ShowMore className={more} hidden={rowLines.length - ROWS} open={openRows} onToggle={() => setOpenRows((o) => !o)} noun={["chaîne hors ligne", "chaînes hors ligne"]} />
          )}
        </>
      )}
      {rowsAsCardsCount === 0 && rows.length > 0 && (
        <div className={cards.length > 0 ? "mt-5" : undefined}>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <h3 className="text-xs font-medium text-dusk">Hors ligne ({rows.length})</h3>
            {cards.length === 0 && rowsToggle}
          </div>
          <div className={cn(panel, "divide-y divide-nebula-border overflow-hidden")}>
            {(rowLinesCut ? rows.slice(0, ROWS) : rows).map((ch) => <ChannelRow key={ch.c} ch={ch} />)}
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
 * Analyses de fond (followers, publicité, modération) : repliées par défaut sous un bouton qui dit ce qu'elles contiennent,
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
const ROLLUP_SPAN: Record<string, number> = { "7d": 7, "30d": 30, all: 366 }
interface Rollup { from: string; uniqTo: string; msgs: number; uniq: number | null }
const memo = new Map<string, Promise<unknown>>()
const once = <T,>(k: string, f: () => Promise<T>): Promise<T> => {
  let p = memo.get(k) as Promise<T> | undefined
  if (!p) { p = f(); memo.set(k, p); p.catch(() => memo.delete(k)) }
  return p
}
const addDays = (d: string, n: number) => new Date(Date.parse(d + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10)

/** Totaux de la fenêtre lus dans les rollups ; null : pas de base Supabase (mode local), base pas à jour, ou aucune journée agrégée. */
async function rollupTotals(todayD: string, span: number): Promise<Rollup | null> {
  const fh = window.networkHistory, fr = window.periodReach
  if (!fh) return null
  const h = await once(`hist|${todayD}`, () => fh(366))
  if (!h || !h.days.length) return null
  const first = h.days[0].d
  const start = span === 366 ? first : addDays(todayD, 1 - span)
  const from = start > first ? start : first
  const msgs = h.days.filter((x) => x.d >= from && x.d < todayD).reduce((s, x) => s + x.msgs, 0)
  const reach = fr ? await once(`reach|${todayD}|${span}`, () => fr(["*"], span === 366 ? 366 : span - 1)) : null
  return { from, uniqTo: reach?.to ?? addDays(todayD, -1), msgs, uniq: reach ? reach.net : null }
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

interface RollPart { rows: PartRow[]; from: string; to: string }
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400000)

/** Participation sur une fenêtre rollup : mêmes formules que participation() (legacy.js), sur les journées terminées de la fenêtre qui
 *  ont une participation (de « from » à « to »). null : pas de base, base pas à jour, plage illisible ou actifs impossibles à aligner. */
async function rollupPart(channels: ChannelInfo[], todayD: string, span: number): Promise<RollPart | null> {
  const fp = window.channelParticipation, fg = window.participationRange, fr = window.periodReach
  if (!fp || !fg || !fr) return null
  const days = span === 366 ? 366 : span - 1
  // les sommes et la plage qu'elles couvrent sont lues et gardées ensemble ; une lecture vide n'est pas gardée, elle sera retentée
  const key = `part|${todayD}|${days}`
  const read = await once(key, async () => {
    const [rows, range] = await Promise.all([fp(days), fg(addDays(todayD, -days), todayD)])
    return rows && range ? { rows, range } : null
  })
  if (!read) { memo.delete(key); return null }
  const { rows, range } = read
  const byC = new Map(channels.map((ch) => [ch.c, ch]))
  const shown = rows.filter((r) => byC.has(r.c))
  // « actifs de la période » : viewers distincts par chaîne (period_reach ne lit que 30 chaînes à la fois : lib/reach.ts). Les relevés étant purgés
  // bien avant les esquisses, on ne remonte que jusqu'à la première journée qui a une participation : period_reach(…, n) lit de
  // aujourd'hui − n à hier. S'il compte des actifs après la dernière, le rapport serait faux : on revient au détail brut.
  const n = daysBetween(range.from, todayD)
  const uniq = new Map<string, number>()
  const parts = await readByLots(shown.map((r) => r.c), async (names) => {
    const k = `partReach|${todayD}|${n}|${names.join(",")}`
    const p = await once(k, () => fr(names, n))
    if (!p || (p.to !== null && p.to > range.to)) { memo.delete(k); return null }
    return p
  })
  if (!parts) { memo.delete(key); return null }
  parts.forEach((p) => p.chans.forEach((x) => uniq.set(x.c, x.n)))
  const out: PartRow[] = []
  for (const r of shown) {
    const u = uniq.get(r.c)
    // mêmes gardes que participation() : des relevés live, des viewers, et au moins 10 minutes de live
    if (!r.snaps || !(r.vsum > 0) || r.mins < 10 || u === undefined) continue
    const avgV = r.vsum / r.snaps
    out.push({ ...byC.get(r.c)!, limited: "", avgV, perMin: r.writers / r.mins / avgV, msgK: (r.msgs / r.mins / avgV) * 1000,
      uniq: u / avgV, react: r.total ? r.react / r.total : null, inter: r.total ? r.inter / r.total : null })
  }
  return { rows: out.sort((a, b) => b.perMin - a.perMin), from: range.from, to: range.to }
}

/** La plage réellement couverte, en tête de la note du bloc Participation. Les modes du chat ne sont pas gardés par jour : la pastille
 *  « chat limité » n'existe pas sur ces fenêtres, et la note le dit. */
function covered({ from, to }: RollPart) {
  const jm = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`
  const days = from === to ? `Le ${jm(from)}, jour terminé` : `Du ${jm(from)} au ${jm(to)}, jours terminés`
  return `${days} (aujourd’hui exclu). Le chat limité (mode lent, abonnés seuls…) n’est pas pris en compte sur cette période : aucune pastille ne le signale. `
}

/** Participation de la fenêtre choisie : undefined pendant le chargement, null hors des fenêtres rollup, sans base ou sans API. */
function useRollupPart(key: string | undefined, channels: ChannelInfo[] | undefined, todayD: string | undefined): RollPart | null | undefined {
  const span = key ? ROLLUP_SPAN[key] : undefined
  const want = span && todayD && channels ? `${span}|${todayD}|${channels.map((c) => c.c).join(",")}` : ""
  const [st, setSt] = useState<{ k: string; v: RollPart | null } | null>(null)
  useEffect(() => {
    if (!span || !todayD || !channels) return
    let live = true
    const done = (v: RollPart | null) => { if (live) setSt({ k: want, v }) }
    rollupPart(channels, todayD, span).then(done, () => done(null))
    return () => { live = false }
  }, [span, todayD, want]) // la liste des chaînes entre dans « want » : elle relance le calcul quand elle change
  if (!span || !todayD || !channels) return null
  return st?.k === want ? st.v : undefined
}

interface RollMod { read: ChannelModeration; range: string }

/** Modération sur une fenêtre rollup (journées terminées). null : pas de base, base pas à jour ou aucune journée résumée. */
async function rollupMod(todayD: string, span: number): Promise<RollMod | null> {
  const fm = window.channelModeration
  if (!fm) return null
  const days = span === 366 ? 366 : span - 1
  const key = `mod|${todayD}|${days}`
  const read = await once(key, () => fm(days))
  const range = read ? moderationRange(read, addDays(todayD, -days)) : null
  // une lecture vide n'est pas gardée : elle sera retentée
  if (!read || range === null) { memo.delete(key); return null }
  return { read, range }
}

/** Modération de la fenêtre choisie : undefined pendant le chargement, null hors des fenêtres rollup ou sans résumé (on garde le brut). */
function useRollupMod(key: string | undefined, todayD: string | undefined): RollMod | null | undefined {
  const span = key ? ROLLUP_SPAN[key] : undefined
  const want = span && todayD ? `${span}|${todayD}` : ""
  const [st, setSt] = useState<{ k: string; v: RollMod | null } | null>(null)
  useEffect(() => {
    if (!span || !todayD) return
    let live = true
    const done = (v: RollMod | null) => { if (live) setSt({ k: want, v }) }
    rollupMod(todayD, span).then(done, () => done(null))
    return () => { live = false }
  }, [span, todayD, want])
  if (!span || !todayD) return null
  return st?.k === want ? st.v : undefined
}

/** Recoupements sur une fenêtre rollup (journées terminées), en personnes-jours. null : pas de base, base pas à jour ou aucune journée
 *  résumée. Les paires portent sur les « max » chaînes qui ont le plus de personnes-jours de viewers actifs sur la fenêtre. */
async function rollupPairs(channels: ChannelInfo[], todayD: string, span: number, max: number, minDay: number): Promise<RollPairs | null> {
  const fo = window.overlapRows
  if (!fo) return null
  const days = span === 366 ? 366 : span - 1
  const names = channels.map((c) => c.c).sort()
  const key = `pairs|${todayD}|${days}|${max}|${names.join(",")}`
  const read = await once(key, () => fo(names, days, max))
  // une lecture vide n'est pas gardée : elle sera retentée
  if (!read || !read.actives.length) { memo.delete(key); return null }
  const dates = [...new Set(read.actives.map((r) => r.d))].sort()
  const byC = new Map(channels.map((ch) => [ch.c, ch]))
  const who = (c: string) => { const w = byC.get(c)!; return { c, color: w.color, img: w.img } }
  return {
    pairs: personDayPairs(read.kept, read.actives, read.shared, minDay).slice(0, 3).map((p) => ({ ...p, a: who(p.a), b: who(p.b) })),
    channels: new Set(read.actives.map((r) => r.c)).size,
    from: dates[0], to: dates[dates.length - 1], days: dates.length,
    // 7 et 30 jours : les journées demandées ; Tout : de la première journée résumée à hier
    asked: span === 366 ? daysBetween(dates[0], todayD) : days,
    all: span === 366,
  }
}

/** Recoupements de la fenêtre choisie : undefined pendant le chargement, null hors des fenêtres rollup ou sans résumé (on garde le brut). */
function useRollupPairs(key: string | undefined, channels: ChannelInfo[] | undefined, todayD: string | undefined, max = 0, minDay = 0): RollPairs | null | undefined {
  const span = key ? ROLLUP_SPAN[key] : undefined
  // noms triés : l'ordre des chaînes change avec le direct, il ne doit pas relancer la lecture
  const ready = !!span && !!todayD && !!channels && channels.length > 1
  const want = ready ? `${span}|${todayD}|${channels.map((c) => c.c).sort().join(",")}` : ""
  const [st, setSt] = useState<{ k: string; v: RollPairs | null } | null>(null)
  useEffect(() => {
    if (!ready) return
    let live = true
    const done = (v: RollPairs | null) => { if (live) setSt({ k: want, v }) }
    rollupPairs(channels!, todayD!, span!, max, minDay).then(done, () => done(null))
    return () => { live = false }
  }, [want, max, minDay])
  if (!ready) return null
  return st?.k === want ? st.v : undefined
}

const MOD_METHOD = "Compté à partir des annonces de Twitch dans le chat, quel que soit l'auteur (modérateur, bot ou AutoMod). Un message bloqué par AutoMod avant d'être affiché n'est pas annoncé, donc pas compté. Ni les pseudos, ni le modérateur, ni le texte des messages supprimés ne sont gardés. Les rapports aux messages ne sont calculés qu'à partir de 200 messages, et seulement depuis le début du relevé (collecteur 1.6 pour les sanctions, 1.6.1 pour les messages supprimés), pour ne pas les diluer avec les jours d'avant."

/**
 * « Modération du chat ». « roll » : undefined pendant la lecture des résumés quotidiens, null sur le détail brut (« Aujourd'hui »,
 * pas de base ou base pas à jour). « detailOnly » : une période longue est demandée à une base qui n'a pas ce résumé, on le dit.
 */
function ModerationBlock({ raw, roll, channels, detailOnly }: { raw: OverviewData["mod"]; roll: RollMod | null | undefined; channels: ChannelInfo[]; detailOnly: boolean }) {
  const mod = roll ? moderationRows(roll.read, channels) : roll === null ? raw : undefined
  const scope = roll ? roll.range : detailOnly ? "Faute de résumé quotidien de la modération, ces chiffres viennent des relevés détaillés, gardés quelques jours : ils peuvent ne pas couvrir toute la période. " : ""
  const sum = (f: (r: ModRow) => number | null) => mod?.rows.reduce((a, r) => a + (f(r) ?? 0), 0) ?? 0
  const note = mod?.rows.length ? scope + MOD_METHOD : scope || undefined
  return (
    <Section
      title="Modération du chat"
      note={note}
      action={roll === undefined ? undefined : <ShareButton title="Modération du chat" kpis={[ { label: "Chaînes analysées", value: String(mod?.rows.length ?? 0) }, { label: "Total Bans", value: fmt(sum((r) => r.ban)) }, { label: "Total Timeouts", value: fmt(sum((r) => r.to)) }, ...(roll ? [{ label: "Journées", value: `du ${roll.read.from} au ${roll.read.to}, aujourd'hui exclu` }] : []) ]} />}
    >
      {roll === undefined ? (
        <LoadingState title="Lecture des résumés quotidiens…" />
      ) : !mod ? (
        <Empty>Bans, timeouts et messages supprimés relevés à partir du collecteur 1.6 : ils apparaîtront ici dès la première sanction.</Empty>
      ) : mod.rows.length ? (
        <Moderation rows={mod.rows} noDel={mod.noDel} />
      ) : (
        <Empty>{roll ? "Aucune journée résumée pour les chaînes affichées sur cette plage." : "Aucune sanction ni message supprimé sur cette période."}</Empty>
      )}
    </Section>
  )
}

/** Les quatre chiffres du bloc d'activité sur une fenêtre rollup. Les « 2 chats ou plus » et les subs restent au détail brut, gardé quelques jours : « — ». */
function rollKpis(roll: Rollup | undefined, today: TodayData): Kpi[] {
  const load = roll === undefined
  const noon = (d: string) => Date.parse(d + "T12:00:00Z")
  const dates = roll ? plage(noon(roll.from), noon(today.d)) : ""
  // les uniques s'arrêtent à la dernière journée terminée : leurs dates ne vont pas jusqu'à aujourd'hui
  const done = !roll ? "" : roll.from >= roll.uniqTo ? longDay(noon(roll.uniqTo)) : plage(noon(roll.from), noon(roll.uniqTo))
  const txt = (x: string) => (load ? "…" : x)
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
  const rollPart = useRollupPart(rollKey, d?.hasApi ? d.channels : undefined, d?.today.d)
  const rollMod = useRollupMod(rollKey, d?.today.d)
  const rollPairs = useRollupPairs(rollKey, d?.channels, d?.today.d, d?.recoup.pairMax, d?.recoup.pairMin)
  const phone = usePhone()
  // hors des fenêtres rollup, ou tant que la base n'a pas répondu : on garde le détail brut (undefined = pas encore)
  const partRows = rollKey && rollPart !== null ? rollPart?.rows : d?.part
  const partRange = rollKey && rollPart ? covered(rollPart) : ""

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
  const kpis = rolled ? rollKpis(roll ?? undefined, d.today) : d.kpis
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

      <JumpNav />

      {/* le haut : l'activité de la période, puis le direct avec les raids reçus ; ensuite jour par jour, le direct détaillé et les chaînes */}
      <Activity a={d.activity} kpis={kpis} period={period} hasApi={d.hasApi} rolled={rolled} />
      <HeroLive now={d.now} raids={d.raids} />
      <DayByDay today={d.today} />
      <LiveNow d={d.now} />

      <Section title="Les chaînes">
        {d.channels.length ? (
          <ChannelGrid channels={d.channels} />
        ) : (
          <Empty>Ajoute des chaînes avec le bouton « Ajouter un streamer ».</Empty>
        )}
      </Section>

      <Recoup d={d.recoup} roll={rollPairs} detail={period?.range ?? ""} detailOnly={!!rollKey && rollPairs === null && !!period?.rollups && d.channels.length > 1} />

      {/* sur téléphone, les deux courbes tiennent dans un seul bloc repliable */}
      {phone ? (
        <Section title="Courbes" fold={{ summary: d.viewerChart ? "Messages par minute et viewers au fil du temps" : "Messages par minute au fil du temps", jump: "Messages par minute" }}>
          <Pulse d={d} note={chartNote} />
        </Section>
      ) : (
        <Pulse d={d} note={chartNote} />
      )}

      {partRows && (
        <Section
              title="Participation du chat pendant les lives"
              fold={{ summary: "Activité du chat rapportée à l'audience, pendant les lives" }}
              note={partRows.length ? partRange + "Rapporte l'activité du chat à la taille de l'audience, pour comparer des chaînes de tailles différentes. Calculé uniquement pendant les lives. Les très grosses chaînes ont presque toujours un taux plus bas (mode lent, chat qui défile trop vite pour suivre). « Actifs de la période ÷ viewers moyens » peut dépasser 100 %, surtout sur plusieurs jours." : undefined} action={<ShareButton title="Participation du chat pendant les lives" kpis={[ { label: "Chaînes analysées", value: String(partRows.length) }, { label: "Viewers moyens", value: fmt(partRows.reduce((a, r) => a + r.avgV, 0) / partRows.length) } ]} />}>
              {partRows.length ? <Participation rows={partRows} /> : <Empty>Il faut au moins 10 minutes de live d'une chaîne suivie sur la période.</Empty>}
            </Section>
      )}

      {/* les classements (ex-Phase 3) : ce qu'on cherche en ouvrant la page, donc hors du repli, juste après la participation */}
      <Phase3Analysis />

      <RhythmBlock />

      {(() => {
        // le bloc Modération compte s'il a un détail brut ou un résumé quotidien (qui existe même sans sanction dans le détail)
        const extraCnt = extraCount(d.followers, d.brand, !!d.mod || !!rollMod)
        return (
          <Extra count={extraCnt} pulse={pulseExtra}>
            {d.followers.length > 0 && (
              <Section title="Audience et followers" note="Le nombre de followers est relevé chaque heure. Un rapport viewers ÷ followers élevé veut dire que la communauté suit le live en direct plutôt que de seulement suivre la chaîne." action={<ShareButton title="Audience et followers" kpis={[ { label: "Chaînes analysées", value: String(d.followers.length) }, { label: "Followers moyens", value: fmt(d.followers.reduce((a, r) => a + r.fol, 0) / d.followers.length) } ]} />}>
                    <Followers rows={d.followers} />
                  </Section>
            )}

            {d.brand && (
              <Section title="Avec ou sans pub déclarée" note={d.brand.length ? (d.brandWide ? "Rien à comparer sur aujourd'hui : calculé sur tout le détail gardé. " : "") + "Compare le chat d'une même chaîne quand le stream est déclaré « contenu de marque » (sponsorisé) et quand il ne l'est pas. Calculé sur les minutes où le chat a écrit." : undefined} action={<ShareButton title="Avec ou sans pub déclarée" kpis={[ { label: "Chaînes analysées", value: String(d.brand.length) }, { label: "Écarts pub", value: `${d.brand.length === 0 ? "-" : d.brand.map(r => r.with.msgK - r.without.msgK).filter(d => d !== 0).length}/${d.brand.length}` } ]} />}>
                    {d.brand.length ? <Brand rows={d.brand} /> : <Empty>Pas encore de chaîne avec des lives à la fois avec et sans « contenu de marque » : la comparaison apparaît dès qu'une chaîne a eu les deux, avec au moins 15 minutes de chat de chaque côté.</Empty>}
                  </Section>
            )}

            <ModerationBlock raw={d.mod} roll={rollMod} channels={d.channels} detailOnly={!!rollKey && rollMod === null && !!period?.rollups} />
          </Extra>
        )}
      )()}
    </div>
  )
}
