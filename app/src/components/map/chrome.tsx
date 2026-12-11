// Chrome de la Carte (lot 5 de la refonte) : ligne de statut, commandes avec leur infobulle, légende repliable.
// Rien ici ne dessine la carte : le moteur de l’ancien code reste seul maître de la scène.
import { useEffect, useState, useSyncExternalStore, type ComponentProps, type ReactNode, type RefObject } from "react"
import { Info, List, X } from "lucide-react"
import { Popover, Tooltip } from "radix-ui"
import { cn } from "@/lib/utils"
import type { MapData } from "@/legacy/bridge"
import { SHARED_CHAT_FIXED_FROM, sharedChatText } from "@/lib/overlap-days"

/** Écran étroit (< 600 px, même seuil que l’en-tête) : les commandes passent sous la carte. */
const NARROW = "(max-width: 599.98px)"
const watchNarrow = (f: () => void) => { const m = matchMedia(NARROW); m.addEventListener("change", f); return () => m.removeEventListener("change", f) }
export const useNarrow = () => useSyncExternalStore(watchNarrow, () => matchMedia(NARROW).matches)

/** Touche du clavier, dans l’aide. */
export const Kbd = ({ children }: { children: ReactNode }) => (
  <kbd className="rounded border border-white/15 bg-zinc-900 px-1 py-px font-mono text-[11px] text-zinc-200">{children}</kbd>
)

/** Bouton de la carte : son infobulle (au survol et au focus clavier, Échap la ferme) dit ce qu’il fait et sa touche. */
export function Tool({ tip, k, side = "left", className, children, ...rest }: ComponentProps<"button"> & { tip: ReactNode; /** touche affichée dans l’infobulle */ k?: string; side?: "left" | "top" }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <button type="button" className={cn("map-tool", className)} {...rest}>{children}</button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content side={side} sideOffset={10} collisionPadding={8} className="z-50 flex max-w-72 items-center gap-2 rounded-lg bg-(--dream-white) px-2.5 py-1.5 font-sans text-[12.5px] leading-snug font-semibold text-(--deep-space) shadow-popover animate-in fade-in-0 duration-150 motion-reduce:animate-none">
          <span>{tip}</span>
          {k && <kbd className="shrink-0 rounded bg-(--lavender-gray) px-1.5 py-px font-mono text-[11.5px]">{k}</kbd>}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}

/** Les trois (ou quatre, avec les groupes) clés de lecture de la carte : dans la légende posée sur la carte et dans l’aide. */
export function LegendRows({ d, shared }: { d: MapData; /** 2.5.1 : un lien au chat partagé probable est sur la carte */ shared?: boolean }) {
  const row = "grid grid-cols-[34px_minmax(0,1fr)] items-center gap-x-2.5 leading-snug"
  const sw = "flex items-center justify-center gap-1"
  return (
    <ul className="grid gap-2">
      <li className={row}><span aria-hidden className={sw}><i className="size-2 rounded-full bg-zinc-300" /><i className="size-3.5 rounded-full bg-zinc-300" /></span><span>taille = viewers en direct</span></li>
      <li className={row}><span aria-hidden className={cn(sw, "text-[12px] font-semibold text-(--map-ink)")}>Aa</span><span>nom en gras = étoile, le plus de viewers actifs du système · plus près d’elle = plus de viewers en commun</span></li>
      <li className={row}><span aria-hidden className="flex flex-col items-center gap-1.5"><i className="h-[2px] w-5 rounded-full bg-map-link" /><i className="h-[4.5px] w-5 rounded-full bg-map-link" /></span><span>trait de 10 % à 50 % et plus : part des viewers de la plus petite aussi vus chez l’autre{d.since && `, depuis le ${d.since}`}</span></li>
      {shared && <li className={row}><span aria-hidden className={sw}><i className="w-5 border-t-2 border-dashed border-map-link" /></span><span>pointillé = {sharedChatText.pair} : part surestimée avant le 12/12/2026</span></li>}
      {d.groups && <li className={row}><span aria-hidden className={sw}>{d.groups.slice(0, 3).map((g) => <i key={g.i} className="size-2 rounded-full" style={{ background: g.color }} />)}</span><span>couleur = groupe</span></li>}
    </ul>
  )
}

/** Légende repliée ou dépliée : repliée à la première visite (dépliée, elle peut couvrir des planètes), puis telle qu’on l’a laissée. */
const LEGEND_KEY = "to2-map-legend"
const readLegend = () => { try { return localStorage.getItem(LEGEND_KEY) } catch { return null } }
const writeLegend = (v: "0" | "1") => { try { localStorage.setItem(LEGEND_KEY, v) } catch { /* stockage refusé : la légende restera repliée à chaque visite */ } }
export function useLegend() {
  const [open, setOpen] = useState(() => readLegend() === "1")
  return [open, (v: boolean) => { setOpen(v); writeLegend(v ? "1" : "0") }] as const
}

export function MapLegend({ d, open, onOpen, sheet, hidden, shared }: { d: MapData; shared?: boolean; open: boolean; onOpen: (v: boolean) => void; /** une fiche occupe le bas à gauche */ sheet: boolean; /** menu ou aide ouverts par-dessus */ hidden: boolean }) {
  // le clavier suit le bouton qui remplace celui qu’on vient d’actionner
  const [focus, setFocus] = useState(false)
  const toggle = (v: boolean) => { setFocus(true); onOpen(v) }
  const take = (el: HTMLButtonElement | null) => { if (el && focus) { el.focus({ preventScroll: true }); setFocus(false) } }
  return (
    <aside data-hud-zone="legend" aria-label="Légende de la carte" className={cn("map-legend", hidden && "invisible")} data-open={open || undefined} data-sheet={sheet || undefined}>
      {open ? (
        <div className="map-glass map-legend-panel max-h-[calc(100cqh-60px)] overflow-y-auto rounded-2xl px-3.5 py-3 text-[12.5px]">
          <div className="mb-2 flex items-center justify-between gap-3">
            <b className="text-[13px] font-semibold text-white">Lire la carte</b>
            <button ref={take} type="button" aria-expanded onClick={() => toggle(false)} className="-my-2 -me-2 h-9 rounded-lg px-2 text-[12.5px] font-semibold text-(--map-ink-muted) underline underline-offset-4 transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-(--dream-cyan) focus-visible:outline-none">Replier</button>
          </div>
          <LegendRows d={d} shared={shared} />
        </div>
      ) : (
        <button ref={take} type="button" aria-expanded={false} onClick={() => toggle(true)} className="map-glass flex h-10 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-(--dream-cyan) focus-visible:outline-none">
          <List aria-hidden className="size-4" />Légende
        </button>
      )}
    </aside>
  )
}

type Radar = { mood: string; hidden: string; why: string; view: string; log: string }
const SILENT: Radar = { mood: "", hidden: "", why: "", view: "", log: "" }

/**
 * Ce que le moteur écrit dans son bandeau « radar » (activité des chats, noms masqués, pause, Globe, rotation, dernier
 * passage). Le bandeau d’origine reste dans la page, invisible : on le recopie ici à chaque changement.
 */
function useRadar(radar: RefObject<HTMLDivElement | null>) {
  const [s, setS] = useState(SILENT)
  useEffect(() => {
    const el = radar.current
    if (!el) return
    let last = ""
    const read = () => {
      const text = (q: string) => (el.querySelector(q)?.textContent ?? "").replace(/^\s*·\s*/, "")
      const log = el.querySelector(".radar-log")
      const next: Radar = { mood: text(".radar-hud .act"), hidden: text(".radar-hud .hid"), why: el.querySelector(".radar-hud")?.getAttribute("title") ?? "", view: text(".radar-hud .cap"), log: log?.classList.contains("on") ? (log.textContent ?? "") : "" }
      const key = JSON.stringify(next)
      if (key !== last) { last = key; setS(next) }
    }
    const watch = new MutationObserver(read)
    watch.observe(el, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class", "title"] })
    read()
    return () => watch.disconnect()
  }, [radar])
  return s
}

const LANGS: Record<string, string> = { fr: "francophones", en: "anglophones", autre: "(autres langues)" }

/**
 * Statut de la carte, sur une ligne : combien de chaînes, l’activité des chats, depuis quand les liens sont calculés, et un
 * bouton ⓘ qui explique les « deux temps ». Dessous, quand il y a lieu : l’état de la vue (pause, Globe, rotation, noms
 * masqués) et le dernier passage, annoncé aux lecteurs d’écran.
 */
export function MapStatus({ d, radar, scope, open, onOpenChange }: { d: MapData; radar: RefObject<HTMLDivElement | null>; /** phrase de l’aide : quelles chaînes sont sur la carte */ scope: string; open: boolean; onOpenChange: (v: boolean) => void }) {
  const r = useRadar(radar)
  const n = d.live.on ? d.live.count : d.live.total
  const lang = d.view === "sel" ? "" : (LANGS[d.status.lang] ?? "")
  const filters = [d.view === "sel" ? "sélection" : d.view === "groups" ? "groupes" : "", d.status.game].filter(Boolean)
  const number = <b className="font-bold text-white">{n} chaîne{n > 1 ? "s" : ""}</b>
  const count = <>{number}{lang && ` ${lang}`}{d.live.on ? " en direct" : " · hors ligne comprises"}{filters.map((f) => ` · ${f}`).join("")}</>
  // sur petit écran la ligne ne garde que le compte : la portée et les filtres rejoignent l’étiquette de dessous, sans être rognés
  const narrow = useNarrow()
  const line = narrow ? <>{number}{d.live.on && " en direct"}</> : count
  const view = [...(narrow ? [lang, d.live.on ? "" : "hors ligne comprises", ...filters] : []), r.view, r.hidden].filter(Boolean).join(" · ")
  const sep = <i aria-hidden className="h-4 w-px shrink-0 bg-white/20" />
  return (
    <div data-hud-zone="status" className="pointer-events-none absolute top-2.5 right-[66px] left-2.5 z-10 flex flex-col items-start gap-1.5 text-[13px] tabular-nums max-[600px]:right-2 max-[600px]:left-2">
      <div className="flex w-full flex-wrap items-center gap-1.5">
        <div className="map-glass flex h-8 max-w-full min-w-0 items-center gap-2.5 rounded-full ps-3 pe-1 whitespace-nowrap max-[600px]:gap-2 max-[600px]:text-[12.5px]">
          <i aria-hidden className="size-2 shrink-0 rounded-full bg-primary max-[360px]:hidden" />
          <p className="min-w-0 truncate">{line}</p>
          {r.mood && <>{sep}<span className="flex h-5.5 shrink-0 items-center rounded-full bg-(--map-mood) px-2 text-xs font-semibold text-(--map-mood-ink)">{r.mood}</span></>}
          {d.since && <span className="map-since flex shrink-0 items-center gap-2.5 text-(--map-ink-muted)">{sep}liens depuis le {d.since}</span>}
          <Popover.Root open={open} onOpenChange={onOpenChange}>
            <Popover.Trigger type="button" aria-label="Ce que montre la carte" className="pointer-events-auto relative grid size-6 shrink-0 place-items-center rounded-full bg-white/10 transition-colors before:absolute before:-inset-2 hover:bg-white/20 hover:text-white focus-visible:ring-2 focus-visible:ring-(--dream-cyan) focus-visible:outline-none data-[state=open]:bg-(--map-press) data-[state=open]:ring-1 data-[state=open]:ring-(--map-press-edge) max-[600px]:before:-inset-3">
              <Info aria-hidden className="size-3.5" />
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content aria-label="Ce que montre la carte" side="bottom" align="end" sideOffset={10} collisionPadding={12} className="map-glass z-50 flex max-h-(--radix-popover-content-available-height) w-[min(340px,calc(100vw-24px))] flex-col gap-2 overflow-y-auto rounded-2xl bg-(--map-glass-solid) p-3.5 font-sans text-[12.5px] leading-relaxed outline-none animate-in fade-in-0 zoom-in-95 duration-150 motion-reduce:animate-none [&_b]:font-semibold [&_b]:text-white">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[13px]">{count}{d.since && ` · liens depuis le ${d.since}`}</p>
                  <Popover.Close aria-label="Fermer (Échap)" className="-mt-1.5 -me-1.5 grid size-9 shrink-0 place-items-center rounded-lg text-(--map-ink-muted) transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-(--dream-cyan) focus-visible:outline-none max-[600px]:-mt-3 max-[600px]:-me-3 max-[600px]:size-12"><X aria-hidden className="size-4" /></Popover.Close>
                </div>
                <p>{scope}.</p>
                <p><b>Une planète</b> est une chaîne ; sa <b>taille</b> dit ses viewers en direct. Hors ligne, elle est petite et éteinte.</p>
                <p><b>Traits, groupes et passages</b> ne disent pas l’instant : ils sont calculés sur tout le détail gardé{d.since && <>, <b>depuis le {d.since}</b></>}.</p>
                {d.sinceDay && d.sinceDay < SHARED_CHAT_FIXED_FROM && <p><b>Chat partagé</b> : {sharedChatText.note} Sur la carte, leurs traits sont en pointillé.</p>}
                {r.hidden && <p><b>{r.hidden}</b>. {r.why}.</p>}
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        </div>
        {view && <p title={r.why || undefined} className="map-glass max-w-full rounded-2xl px-3 py-1 text-xs leading-relaxed text-(--map-ink-muted) max-[600px]:max-w-[calc(100%-62px)]">{view}</p>}
      </div>
      <div role="status" className="flex max-w-full max-[600px]:max-w-[calc(100%-62px)]">
        {r.log && <span className="map-glass truncate rounded-full px-3 py-1 text-[12.5px] animate-in fade-in-0 slide-in-from-top-1 duration-200 motion-reduce:animate-none">{r.log}</span>}
      </div>
    </div>
  )
}
