// « Faits marquants » de la Carte (2.3.0, phase 2, pilier A) : un bandeau discret, en verre sombre, en bas à gauche, qui raconte un
// fait à la fois. Famille « raid » seulement (verdict de l'utilisateur du 10/12/2026 sur deux échantillons : 14 vrais sur 14) ; les
// migrations, pics de chat et changements de jeu sont écartés. Données : window.raidFactRows (legacy.js, table raid_bilan, 7 dernières
// journées résumées), règle : raidFacts (lib/calculs.ts, CALCULS.md). Jamais « en direct » : chaque fait dit sa journée et son heure.
// Cliquer un fait met en avant et cadre ses deux chaînes (api.pair) ; si l'une n'est pas sur la carte, une ligne le dit.
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react"
import { ChevronDown, ChevronLeft, ChevronRight, Info, X, Zap } from "lucide-react"
import { Popover } from "radix-ui"
import { raidFactPhrase, raidFacts, raidFactWhen, type RaidFact } from "@/lib/calculs"
import { cn } from "@/lib/utils"
import type { MapApi, MapData, RaidFactRows } from "@/legacy/bridge"

const act = (...a: Parameters<NonNullable<Window["mapAction"]>>) => window.mapAction?.(...a)

// Lecture gardée 10 minutes : revenir sur la Carte ou la redessiner (filtres, données) ne relit pas la base. Les bilans ne changent
// qu'une fois par nuit.
let cache: { t: number; res: RaidFactRows } | null = null
const TTL = 10 * 60_000

type Facts = { state: "loading" } | { state: "none" } | { state: "error" } | { state: "ok"; list: RaidFact[]; lo: number; hi: number; truncated: boolean }

function useFacts(retry: number): Facts {
  const [res, setRes] = useState<RaidFactRows | "loading" | "error">(() => (cache && Date.now() - cache.t < TTL ? cache.res : "loading"))
  useEffect(() => {
    if (cache && Date.now() - cache.t < TTL) { setRes(cache.res); return }
    let live = true
    setRes("loading")
    const read = window.raidFactRows ? window.raidFactRows() : Promise.resolve<RaidFactRows>({ state: "local" })
    read.then(
      (r) => { cache = { t: Date.now(), res: r }; if (live) setRes(r) },
      () => { if (live) setRes("error") },
    )
    return () => { live = false }
  }, [retry])
  return useMemo<Facts>(() => {
    if (res === "loading") return { state: "loading" }
    if (res === "error") return { state: "error" }
    // sans base Supabase, base sans la table, ou accès refusé : rien à raconter, le bandeau ne s'affiche pas
    if (res.state !== "ok") return { state: "none" }
    return { state: "ok", list: raidFacts(res.rows), lo: res.lo, hi: res.hi, truncated: res.truncated }
  }, [res])
}

const dayFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long" })
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function RaidFactsBand({ d, api, narrow, sheet, hidden, legend, pair }: {
  d: MapData; api: MapApi | null
  /** petit écran : cibles de 44 px au moins, toute la largeur */
  narrow: boolean
  /** une fiche est ouverte : elle occupe le bas à gauche, le bandeau s'efface */
  sheet: boolean
  /** menu, aide ou recommandations de Ma Constellation (téléphone) par-dessus */
  hidden: boolean
  /** légende dépliée en bas à droite : le bandeau se fait plus étroit */
  legend: boolean
  /** paire mise en avant sur la carte (notifiée par le moteur) */
  pair: string[] | null
}) {
  const [retry, setRetry] = useState(0)
  const facts = useFacts(retry)
  const [open, setOpen] = useState(d.facts)
  const [i, setI] = useState(0)
  // ce que le dernier clic n'a pas pu montrer : une ligne, effacée au fait suivant
  const [miss, setMiss] = useState<{ key: string; text: string; offline: boolean } | null>(null)
  const infoId = useId()
  const list = facts.state === "ok" ? facts.list : []
  const n = list.length
  const at = Math.min(i, Math.max(0, n - 1))
  const f = list[at]
  const now = Date.now()

  const shown = facts.state === "ok" || facts.state === "error"
  const away = sheet
  // la carte cadre sa vue d’ensemble hors du HUD : le bandeau qui paraît, change de taille ou s’efface fait relire les zones
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!api || !shown) return
    const el = root.current
    let raf = requestAnimationFrame(() => api.zonesChanged())
    if (!el) return () => cancelAnimationFrame(raf)
    let h = el.offsetHeight, w = el.offsetWidth
    const ro = new ResizeObserver(() => {
      if (el.offsetHeight === h && el.offsetWidth === w) return
      h = el.offsetHeight; w = el.offsetWidth
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => api.zonesChanged())
    })
    ro.observe(el)
    return () => { ro.disconnect(); cancelAnimationFrame(raf); requestAnimationFrame(() => api.zonesChanged()) }
  }, [api, shown, away, hidden])

  if (!shown) return null

  const fold = (v: boolean) => { setOpen(v); act("facts", v) }
  const go = (k: number) => { if (n) { setI((at + k + n) % n); setMiss(null) } }
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); go(e.key === "ArrowLeft" ? -1 : 1) }
    else if (e.key === "Escape" && pair) { e.preventDefault(); api?.pair(null) }
  }
  const factKey = f ? `${f.from}>${f.to}@${f.ts}` : ""
  const active = !!(f && pair && pair.length === 2 && pair[0] === f.from && pair[1] === f.to)
  const show = (x: RaidFact) => {
    const on = api ? api.pair([x.from, x.to]) : []
    const followed = new Set(d.chans.map((w) => w.c))
    const lost = [x.from, x.to].filter((c) => !on.includes(c))
    if (!lost.length) { setMiss(null); return }
    const why = (c: string) => (followed.has(c) ? `${c} n’est pas sur la carte en ce moment (hors ligne ou filtrée)` : `${c} n’est pas une chaîne suivie : elle n’est pas sur la carte`)
    setMiss({ key: `${x.from}>${x.to}@${x.ts}`, text: lost.map(why).join(" ; ") + ".", offline: d.live.on && lost.some((c) => followed.has(c)) })
  }

  const tap = narrow ? "min-h-11 min-w-11" : "min-h-9 min-w-9"
  const btn = cn("grid shrink-0 place-items-center rounded-lg text-(--map-ink-muted) transition-colors hover:bg-white/[.07] hover:text-white focus-visible:ring-2 focus-visible:ring-(--accent-cyan) focus-visible:outline-none disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent", tap)
  const place = narrow ? "bottom-2 left-2 right-2" : cn("bottom-2.5 left-2.5", legend ? "w-[min(560px,calc(100cqw-372px))]" : "w-[min(560px,calc(100cqw-150px))]")

  if (!open)
    return (
      <div ref={root} data-hud-zone={away ? undefined : "facts"} aria-hidden={away || undefined} className={cn("absolute z-10", narrow ? "bottom-2 left-2" : "bottom-2.5 left-2.5", (hidden || away) && "invisible")}>
        <button type="button" aria-expanded={false} onClick={() => fold(true)} className={cn("map-glass flex items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-(--accent-cyan) focus-visible:outline-none", narrow ? "h-12" : "h-10")}>
          <Zap aria-hidden className="size-4 text-(--map-ink-muted)" />Faits marquants{facts.state === "ok" && <span className="font-normal text-(--map-ink-muted) tabular-nums"> · {n}</span>}
        </button>
      </div>
    )

  return (
    <div
      ref={root}
      role="region"
      aria-label="Faits marquants : raids des 7 derniers jours"
      data-hud-zone={away ? undefined : "facts"}
      aria-hidden={away || undefined}
      onKeyDown={onKey}
      className={cn("map-glass absolute z-10 flex flex-col gap-1 rounded-2xl px-3 py-2 text-[13px]", place, (hidden || away) && "invisible")}
    >
      {/* le titre ouvre l’explication (ⓘ) ; sur un écran trop étroit, les flèches passent à la ligne au lieu de rogner le titre */}
      <div className="flex flex-wrap items-center gap-x-1">
        <Popover.Root>
          <Popover.Trigger type="button" aria-label="Faits marquants, raids des 7 derniers jours : comment ils sont choisis" className={cn("-ms-1.5 flex min-w-0 items-center gap-1.5 rounded-lg px-1.5 text-start text-[12.5px] whitespace-nowrap text-(--map-ink) transition-colors hover:bg-white/[.07] hover:text-white focus-visible:ring-2 focus-visible:ring-(--accent-cyan) focus-visible:outline-none data-[state=open]:bg-white/[.07]", narrow ? "min-h-11" : "-my-1 min-h-9")}>
            {!narrow && <Zap aria-hidden className="size-3.5 shrink-0 text-(--map-ink-muted)" />}
            <b className="font-semibold">Faits marquants</b>{!narrow && <span className="text-(--map-ink-muted)">· raids, 7 derniers jours</span>}
            <Info aria-hidden className="size-3.5 shrink-0 text-(--map-ink-muted)" />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content id={infoId} aria-label="Comment ces faits sont choisis" side="top" align="start" sideOffset={8} collisionPadding={12} className="map-glass z-50 flex w-[min(360px,calc(100vw-24px))] flex-col gap-2 rounded-2xl bg-(--map-glass-solid) p-3.5 font-sans text-[12.5px] leading-relaxed text-(--map-ink) outline-none animate-in fade-in-0 duration-150 motion-reduce:animate-none [&_b]:font-semibold [&_b]:text-white">
              <div className="flex items-start justify-between gap-3">
                <p>Raids reçus par les chaînes suivies{facts.state === "ok" && <>, du <b>{dayFmt.format(facts.lo)}</b> au <b>{dayFmt.format(facts.hi - 1)}</b></>}, quand la hausse des viewers en 10 minutes dépasse nettement les variations habituelles de la chaîne <b>et</b> ne dépasse pas 1,5 fois la taille du raid. Une même paire à moins d’une minute ne compte qu’une fois.</p>
                <Popover.Close aria-label="Fermer (Échap)" className={cn(btn, "-mt-1.5 -me-1.5")}><X aria-hidden className="size-4" /></Popover.Close>
              </div>
              <p>Viewers : nombres annoncés par Twitch. Le pic comprend les viewers du raid : c’est un constat, pas la preuve que le raid a tout causé.</p>
              <p>Bilans calculés chaque nuit : les raids d’aujourd’hui n’y sont pas encore.{facts.state === "ok" && facts.truncated && " Plus de 1 000 bilans sur la semaine : les plus anciens ne sont pas lus."}</p>
              <p>Cliquer un fait met ses deux chaînes en avant sur la carte ; un clic sur la carte ou Échap l’efface.</p>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
        <span className="ms-auto flex shrink-0 items-center">
          {n > 1 && (
            <>
              <button type="button" aria-label="Fait précédent (flèche gauche)" onClick={() => go(-1)} className={btn}><ChevronLeft aria-hidden className="size-4" /></button>
              <span className="min-w-8 text-center text-[12px] text-(--map-ink-muted) tabular-nums" aria-label={`Fait ${at + 1} sur ${n}`}>{at + 1} / {n}</span>
              <button type="button" aria-label="Fait suivant (flèche droite)" onClick={() => go(1)} className={btn}><ChevronRight aria-hidden className="size-4" /></button>
            </>
          )}
          <button type="button" aria-expanded aria-label="Replier les faits marquants" title="Replier" onClick={() => fold(false)} className={btn}><ChevronDown aria-hidden className="size-4" /></button>
        </span>
      </div>

      {facts.state === "error" ? (
        <p className="text-[12.5px] leading-snug text-(--map-ink-muted)">
          Lecture des faits marquants impossible pour l’instant.{" "}
          <button type="button" onClick={() => { cache = null; setRetry((k) => k + 1) }} className="font-semibold text-(--map-ink) underline underline-offset-4 hover:text-white focus-visible:ring-2 focus-visible:ring-(--accent-cyan) focus-visible:outline-none">Réessayer</button>
        </p>
      ) : !f ? (
        <p className="text-[12.5px] leading-snug text-(--map-ink-muted)">Aucun raid marquant sur les 7 dernières journées résumées.</p>
      ) : (
        <>
          <div aria-live="polite">
            <button
              key={factKey}
              type="button"
              aria-pressed={active}
              onClick={() => (active ? api?.pair(null) : show(f))}
              title={active ? "Ne plus mettre ces deux chaînes en avant" : "Mettre ces deux chaînes en avant sur la carte"}
              className={cn(
                "-mx-1.5 block w-[calc(100%+12px)] rounded-xl px-1.5 py-1 text-start leading-snug text-(--map-ink) transition-colors hover:bg-white/[.06] focus-visible:ring-2 focus-visible:ring-(--accent-cyan) focus-visible:outline-none animate-in fade-in-0 duration-300 motion-reduce:animate-none",
                narrow && "min-h-11",
                active && "bg-(--accent-indigo)/35 ring-1 ring-(--accent-cyan)/70 hover:bg-(--accent-indigo)/45",
              )}
            >
              <b className="font-semibold text-white">{cap(raidFactWhen(f.ts, now))}</b> : {raidFactPhrase(f)}.
            </button>
          </div>
          {miss && miss.key === factKey && (
            <p role="status" className="text-[12px] leading-snug text-(--map-ink-muted)">
              {miss.text}
              {miss.offline && <> <button type="button" onClick={() => act("live", "all")} className={cn("font-semibold text-(--map-ink) underline underline-offset-4 hover:text-white focus-visible:ring-2 focus-visible:ring-(--accent-cyan) focus-visible:outline-none", narrow && "block min-h-11 text-start")}>Afficher aussi les hors ligne</button></>}
            </p>
          )}
        </>
      )}
    </div>
  )
}
