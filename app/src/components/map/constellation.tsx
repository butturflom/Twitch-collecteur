// « Ma Constellation » (2.2.0, phase 2, pilier B) : chaque visiteur ancre la Carte autour de 1 à 3 chaînes suivies. Un calque de
// surbrillance, pas un filtre : les chaînes choisies et leurs voisines reliées par un trait restent en avant (moteur de legacy.js,
// focusSet), le reste est atténué ; la vue (Toutes, Groupes, Ma sélection) ne change pas. Choix gardés dans la configuration
// (cfg.mapStars, mapAction("stars")). Recommandations : lues dans daily_overlap_matrix (window.constellationRows), classées par
// constellationRecs (lib/calculs.ts, CALCULS.md) ; jamais inventées : rien à recommander, on le dit.
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react"
import { ChevronDown, Plus, Sparkles, X } from "lucide-react"
import { ChannelAvatar } from "@/components/channel-avatar"
import { constellationRecs, RECO_MIN_DAY, type Reco } from "@/lib/calculs"
import { SHARED_CHAT_FIXED_FROM, sharedChatText, type SharedRow } from "@/lib/overlap-days"
import { fmt } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { MapApi, MapData } from "@/legacy/bridge"

const MAX = 3
const act = (...a: Parameters<NonNullable<Window["mapAction"]>>) => window.mapAction?.(...a)

// Lignes déjà lues, par constellation et fenêtre : revenir sur la Carte ou redessiner ne relit pas la base (5 min).
const cache = new Map<string, { t: number; rows: SharedRow[] | null }>()
const TTL = 5 * 60_000

type Recs = { state: "idle" } | { state: "loading" } | { state: "nobase" } | { state: "error" } | { state: "ok"; list: Reco[] }

/** Lecture des recoupements : une seule requête par changement de constellation (ou de fenêtre). */
function useRecs(stars: string[], d0: string, allowed: string[], retry: number): Recs {
  const key = stars.join(",") + "|" + d0
  const [res, setRes] = useState<{ key: string; rows: SharedRow[] | null; state: "loading" | "ok" | "error" }>({ key: "", rows: null, state: "loading" })
  useEffect(() => {
    if (!stars.length || !d0) return
    const hit = cache.get(key)
    if (hit && Date.now() - hit.t < TTL) { setRes({ key, rows: hit.rows, state: "ok" }); return }
    let live = true
    setRes({ key, rows: null, state: "loading" })
    const read = window.constellationRows ? window.constellationRows(stars, d0) : Promise.resolve(null)
    read.then(
      (rows) => { cache.set(key, { t: Date.now(), rows }); if (live) setRes({ key, rows, state: "ok" }) },
      () => { if (live) setRes({ key, rows: null, state: "error" }) },
    )
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key porte stars et d0
  }, [key, retry])
  return useMemo<Recs>(() => {
    if (!stars.length || !d0) return { state: "idle" }
    if (res.key !== key || res.state === "loading") return { state: "loading" }
    if (res.state === "error") return { state: "error" }
    if (!res.rows) return { state: "nobase" }
    return { state: "ok", list: constellationRecs(stars, res.rows, allowed) }
  }, [res, key, stars, d0, allowed])
}

const listNames = (l: string[]) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} et ${l[l.length - 1]}`)

export function Constellation({ d, api, narrow, sheet, hidden, onOver }: {
  d: MapData; api: MapApi | null
  /** petit écran : cibles de 44 px au moins, recommandations repliées d’office, bloc effacé pendant la fiche */
  narrow: boolean
  /** une fiche est ouverte */
  sheet: boolean
  /** menu ou aide ouverts par-dessus */
  hidden: boolean
  /** 2.3.0 : vrai quand les recommandations dépliées passent par-dessus la carte (téléphone) ; le bandeau des faits s'efface dessous */
  onOver?: (v: boolean) => void
}) {
  // chaînes choisies : la configuration fait foi (d.stars, relue à chaque carte) ; entre deux cartes, l’état local
  const starsKey = d.stars.join(",")
  const [stars, setStars] = useState(d.stars)
  useEffect(() => setStars(d.stars), [starsKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const known = useMemo(() => new Map(d.chans.map((w) => [w.c, w])), [d.chans])
  const allowed = useMemo(() => d.chans.map((w) => w.c), [d.chans])
  const onMap = useMemo(() => new Set(d.find), [d.find])
  const save = (next: string[]) => {
    const ok = [...new Set(next)].filter((c) => known.has(c)).slice(0, MAX)
    setStars(ok)
    act("stars", ok)
  }
  const add = (c: string) => { if (!stars.includes(c) && stars.length < MAX) save([...stars, c]) }

  // ---------- recherche (combobox) : les chaînes suivies, celles de la carte d’abord ----------
  const [q, setQ] = useState("")
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const listId = useId(), labelId = useId(), noteId = useId()
  const full = stars.length >= MAX
  const options = useMemo(() => {
    const t = q.trim().toLowerCase()
    return d.chans
      .filter((w) => !stars.includes(w.c) && (!t || w.c.toLowerCase().includes(t)))
      .sort((a, b) => Number(onMap.has(b.c)) - Number(onMap.has(a.c)) || (t ? Number(b.c.startsWith(t)) - Number(a.c.startsWith(t)) : 0) || a.c.localeCompare(b.c))
      .slice(0, 8)
  }, [d.chans, q, stars, onMap])
  const pick = (c: string) => { add(c); setQ(""); setActive(0); if (stars.length + 1 >= MAX) setOpen(false); input.current?.focus() }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault()
      setOpen(true)
      if (options.length) setActive((a) => (a + (e.key === "ArrowDown" ? 1 : options.length - 1)) % options.length)
    } else if (e.key === "Enter") {
      if (open && options[active]) { e.preventDefault(); pick(options[active].c) }
    } else if (e.key === "Escape") {
      // Échap ferme la liste, puis vide la recherche ; il ne ferme pas la fiche de la carte tant qu’il sert ici (defaultPrevented)
      if (open) { e.preventDefault(); setOpen(false) } else if (q) { e.preventDefault(); setQ("") }
    } else if (e.key === "Backspace" && !q && stars.length) {
      save(stars.slice(0, -1))
    }
  }
  useEffect(() => setActive(0), [q])

  // ---------- recommandations ----------
  const [retry, setRetry] = useState(0)
  const recs = useRecs(stars, d.sinceDay, allowed, retry)
  const [recsOpen, setRecsOpen] = useState(!narrow)
  const showRecs = stars.length > 0 && recsOpen
  // sur téléphone, la fiche d’une chaîne prend la place : le bloc s’efface tant qu’elle est ouverte (la surbrillance reste)
  const away = narrow && sheet
  const absent = stars.filter((c) => !onMap.has(c))
  const over = narrow && showRecs && !away && !hidden
  useEffect(() => { onOver?.(over) }, [over, onOver])

  // la carte cadre sa vue d’ensemble hors du HUD : quand ce bloc change de taille, le moteur relit les zones
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = root.current
    if (!el || !api) return
    let h = el.offsetHeight, raf = 0
    const ro = new ResizeObserver(() => {
      if (el.offsetHeight === h) return
      h = el.offsetHeight
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => api.zonesChanged())
    })
    ro.observe(el)
    return () => { ro.disconnect(); cancelAnimationFrame(raf) }
  }, [api])
  // le bloc s’efface ou revient sur téléphone : sa zone disparaît ou revient sans changer de taille (pas à la première carte)
  const wasAway = useRef(away)
  useEffect(() => {
    if (wasAway.current === away) return
    wasAway.current = away
    api?.zonesChanged()
  }, [away, api])

  const tap = narrow ? "min-h-11" : "min-h-9"
  const clear = stars.length > 0 && (
    <button type="button" onClick={() => { save([]); input.current?.focus() }} className={cn("ms-auto shrink-0 rounded-lg px-2 text-[12.5px] font-semibold text-(--map-ink-muted) underline underline-offset-4 transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-(--accent-cyan) focus-visible:outline-none", tap)}>Effacer</button>
  )
  return (
    <div
      ref={root}
      role="region"
      aria-labelledby={labelId}
      // sur téléphone, les recommandations dépliées passent par-dessus la carte (« stars-over » : le cadre utile les ignore, les noms
      // les évitent) ; sinon le bloc réserve sa place comme le reste du HUD
      data-hud-zone={away ? undefined : narrow && showRecs ? "stars-over" : "stars"}
      aria-hidden={away || undefined}
      className={cn(
        "map-glass absolute z-20 flex flex-col gap-2 rounded-2xl p-2.5 text-[13px]",
        narrow ? "top-[80px] right-[62px] left-2" : "top-2.5 right-[66px] w-[min(340px,calc(100%-86px))] @max-[1000px]/mapframe:top-[84px] @max-[1000px]/mapframe:right-auto @max-[1000px]/mapframe:left-2.5",
        (hidden || away) && "invisible",
      )}
    >
      <div className="flex items-center gap-1">
        <label id={labelId} htmlFor={listId + "-in"} className="flex min-w-0 items-center gap-1.5 text-[12.5px] leading-snug font-medium text-(--map-ink)">
          <Sparkles aria-hidden className="size-3.5 shrink-0 text-(--map-ink-muted)" />
          Explore ta constellation : choisis 1 à 3 streamers
        </label>
        {/* téléphone : « Effacer » sur la ligne du libellé, pour que les puces tiennent sur une ligne */}
        {narrow && clear}
      </div>

      <div className="relative">
        <input
          ref={input}
          id={listId + "-in"}
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          aria-expanded={open && !full}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && options[active] ? `${listId}-${options[active].c}` : undefined}
          aria-describedby={noteId}
          disabled={full}
          value={q}
          placeholder={full ? "3 chaînes choisies : c’est le maximum" : "Chercher une chaîne suivie…"}
          onChange={(e) => { setQ(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKey}
          className={cn(
            "w-full min-w-0 rounded-xl border border-white/15 bg-(--deep-space)/70 px-3 text-[13px] text-(--map-ink) outline-none placeholder:text-(--map-ink-muted) focus-visible:border-(--accent-cyan) focus-visible:ring-2 focus-visible:ring-(--accent-cyan)/40 disabled:cursor-not-allowed disabled:opacity-70",
            narrow ? "h-12 text-base" : "h-10",
          )}
        />
        {open && !full && (
          <ul id={listId} role="listbox" aria-label="Chaînes suivies" className="map-glass absolute top-[calc(100%+4px)] right-0 left-0 z-30 max-h-[min(288px,50cqh)] overflow-y-auto rounded-xl bg-(--map-glass-solid) p-1">
            {options.map((w, i) => (
              <li
                key={w.c}
                id={`${listId}-${w.c}`}
                role="option"
                aria-selected={i === active}
                // mousedown : choisir avant que le champ ne perde le focus (et ne ferme la liste)
                onMouseDown={(e) => { e.preventDefault(); pick(w.c) }}
                onMouseEnter={() => setActive(i)}
                className={cn("flex cursor-pointer items-center gap-2 rounded-lg px-2", tap, i === active ? "bg-white/[.09] text-white" : "text-(--map-ink)")}
              >
                <ChannelAvatar {...w} size={20} />
                <span className="min-w-0 flex-1 truncate">{w.c}</span>
                {!onMap.has(w.c) && <span className="shrink-0 text-[11.5px] text-(--map-ink-muted)">pas sur la carte</span>}
              </li>
            ))}
            {!options.length && <li className="px-2 py-2 text-[12.5px] text-(--map-ink-muted)">{d.chans.length ? "Aucune chaîne suivie de ce nom." : "Aucune chaîne suivie."}</li>}
          </ul>
        )}
      </div>

      {stars.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <ul aria-label="Chaînes choisies" className="contents">
            {stars.map((c) => {
              const w = known.get(c) ?? { c, color: "#8796c8", img: "" }
              return (
                <li key={c} className={cn("flex max-w-full items-center rounded-full border border-(--accent-cyan)/70 bg-(--accent-indigo)/35 ps-1", narrow ? "my-1 h-9" : "h-8")}>
                  <button type="button" disabled={!onMap.has(c)} onClick={() => api?.find(c)} title={onMap.has(c) ? `Centrer la carte sur ${c}` : `${c} n’est pas sur la carte en ce moment`} className="flex h-full min-w-0 items-center gap-1.5 rounded-full pe-1 font-medium text-(--map-ink) focus-visible:ring-2 focus-visible:ring-(--accent-cyan) focus-visible:outline-none disabled:cursor-default">
                    <ChannelAvatar {...w} size={20} />
                    <span className="truncate">{c}</span>
                  </button>
                  <button type="button" aria-label={`Retirer ${c} de ta constellation`} title={`Retirer ${c}`} onClick={() => save(stars.filter((x) => x !== c))} className={cn("grid shrink-0 place-items-center rounded-full text-(--map-ink-muted) transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-(--accent-cyan) focus-visible:outline-none", narrow ? "-my-1 -me-1 size-11" : "size-7")}>
                    <X aria-hidden className="size-3.5" />
                  </button>
                </li>
              )
            })}
          </ul>
          {!narrow && clear}
        </div>
      )}

      <p id={noteId} role="status" className={cn("text-[12px] leading-snug text-(--map-ink-muted)", !absent.length && "sr-only")}>
        {absent.length > 0 && `${listNames(absent)} ${absent.length > 1 ? "ne sont pas" : "n’est pas"} sur la carte en ce moment (hors ligne ou filtrée${absent.length > 1 ? "s" : ""}).`}
        {!absent.length && (stars.length ? `${stars.length} chaîne${stars.length > 1 ? "s" : ""} choisie${stars.length > 1 ? "s" : ""} : elles et leurs voisines reliées restent en avant.` : "")}
      </p>

      {stars.length > 0 && (
        <div className="flex flex-col gap-1 border-t border-white/10 pt-2">
          <button type="button" aria-expanded={showRecs} onClick={() => setRecsOpen((v) => !v)} className={cn("-mx-1 flex items-center gap-2 rounded-lg px-1 text-start font-semibold text-(--map-ink) focus-visible:ring-2 focus-visible:ring-(--accent-cyan) focus-visible:outline-none", tap)}>
            <span className="flex-1">Chaînes proches à découvrir{recs.state === "ok" && recs.list.length > 0 && <span className="font-normal text-(--map-ink-muted)"> · {recs.list.length}</span>}</span>
            <ChevronDown aria-hidden className={cn("size-4 text-(--map-ink-muted) transition-transform motion-reduce:transition-none", showRecs && "rotate-180")} />
          </button>
          {showRecs && <RecList recs={recs} d={d} api={api} full={full} onMap={onMap} add={add} tap={tap} narrow={narrow} retry={() => { cache.delete(stars.join(",") + "|" + d.sinceDay); setRetry((n) => n + 1) }} />}
        </div>
      )}
    </div>
  )
}

function RecList({ recs, d, api, full, onMap, add, tap, narrow, retry }: { recs: Recs; d: MapData; api: MapApi | null; full: boolean; onMap: Set<string>; add: (c: string) => void; tap: string; narrow: boolean; retry: () => void }) {
  const since = d.since ? `depuis le ${d.since}` : ""
  const msg = "text-[12.5px] leading-snug text-(--map-ink-muted)"
  if (recs.state === "idle") return <p className={msg}>Pas encore de données pour les recoupements.</p>
  if (recs.state === "loading") return <p role="status" className={msg}>Lecture des recoupements…</p>
  if (recs.state === "nobase") return <p className={msg}>Les recommandations lisent les résumés quotidiens de la base Supabase : aucune base reliée (ou base sans ces résumés).</p>
  if (recs.state === "error")
    return (
      <p className={msg}>
        Lecture des recoupements impossible pour l’instant.{" "}
        <button type="button" onClick={retry} className="font-semibold text-(--map-ink) underline underline-offset-4 hover:text-white focus-visible:ring-2 focus-visible:ring-(--accent-cyan) focus-visible:outline-none">Réessayer</button>
      </p>
    )
  if (!recs.list.length)
    return (
      <div className={msg}>
        <p className="font-medium text-(--map-ink)">Pas encore assez de recoupements pour recommander une chaîne.</p>
        <p className="mt-0.5">Il faut au moins une journée à {RECO_MIN_DAY} viewers actifs du chat en commun avec une chaîne choisie{since && `, ${since}`}.</p>
        {d.sinceDay < SHARED_CHAT_FIXED_FROM && <p className="mt-0.5">{sharedChatText.reco}</p>}
      </div>
    )
  return (
    // la liste défile dans le cadre de la carte s'il le faut (la liste de recherche, au-dessus, ne doit pas être rognée)
    <div className={cn("-mx-1 flex flex-col gap-1 overflow-y-auto px-1", narrow ? "max-h-[max(140px,calc(100cqh-330px))]" : "max-h-[max(160px,calc(100cqh-250px))]")}>
      {/* la note qui change la lecture du chiffre reste visible (D9-11) : personnes-jours, et la fenêtre */}
      <p className="text-[12px] leading-snug text-(--map-ink-muted)">Viewers actifs du chat en commun (personnes-jours{since && `, ${since}`}) : une personne présente 2 jours, ou chez 2 de tes chaînes, compte 2.</p>
      {/* 2.5.1 : journées « chat partagé probable » retirées du classement (constellationRecs) */}
      {d.sinceDay < SHARED_CHAT_FIXED_FROM && <p className="text-[12px] leading-snug text-(--map-ink-muted)">{sharedChatText.reco}</p>}
      <ul className="-mx-1 flex flex-col">
        {recs.list.map((r) => {
          const w = d.chans.find((x) => x.c === r.c) ?? { c: r.c, color: "#8796c8", img: "" }
          const there = onMap.has(r.c)
          const can = !full || there
          const what = !full ? `Ajouter ${r.c} à ta constellation` : there ? `Voir ${r.c} sur la carte` : `${r.c} n’est pas sur la carte en ce moment`
          return (
            <li key={r.c}>
              <button
                type="button"
                disabled={!can}
                onClick={() => (!full ? add(r.c) : api?.find(r.c))}
                aria-label={`${what} : ${fmt(r.n)} viewers actifs du chat en commun (personnes-jours${since && `, ${since}`}), avec ${listNames(r.with)}`}
                title={`En commun avec ${listNames(r.with)}`}
                className={cn("flex w-full items-center gap-2 rounded-lg px-1 py-1 text-start transition-colors hover:bg-white/[.06] focus-visible:ring-2 focus-visible:ring-(--accent-cyan) focus-visible:outline-none disabled:cursor-default disabled:hover:bg-transparent", tap)}
              >
                <ChannelAvatar {...w} size={24} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-semibold text-(--map-ink)">{r.c}</span>
                  <span className={cn("text-[12px] leading-snug text-(--map-ink-muted) tabular-nums", !narrow && "truncate")}><b className="font-semibold text-(--map-ink)">{fmt(r.n)}</b> viewers actifs du chat en commun</span>
                </span>
                {narrow ? (!full && <Plus aria-hidden className="size-4 shrink-0 text-(--map-ink-muted)" />) : <span aria-hidden className="shrink-0 text-[11.5px] font-semibold text-(--map-ink-muted)">{!full ? "+ Ajouter" : there ? "Voir" : ""}</span>}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
