// « Ma constellation » (2.2.0, phase 2, pilier B) : chaque visiteur ancre la Carte autour de 1 à 3 chaînes suivies. Un calque de
// surbrillance, pas un filtre : les chaînes choisies et leurs voisines reliées par un trait restent en avant (moteur de legacy.js,
// focusSet), le reste est atténué ; la vue (Toutes, Groupes, Ma sélection) ne change pas. Choix gardés dans la configuration
// (cfg.mapStars, mapAction("stars")). Recommandations : lues dans daily_overlap_matrix (window.constellationRows), classées par
// constellationRecs (lib/calculs.ts, CALCULS.md) ; jamais inventées : rien à recommander, on le dit. Styles : playful/carte.css.
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react"
import { useSuivi } from "@/components/map/chrome"
import { contient } from "@/components/map/menu"
import { constellationRecs, RECO_MIN_DAY, type Reco } from "@/lib/calculs"
import { SHARED_CHAT_FIXED_FROM, sharedChatText, type SharedRow } from "@/lib/overlap-days"
import { fmt } from "@/lib/format"
import type { MapApi, MapData } from "@/legacy/bridge"
import { Ic } from "@/playful/icones"
import { Planete } from "@/playful/planete"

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

/** Chaînes choisies : la configuration fait foi (d.stars, relue à chaque carte) ; entre deux cartes, l’état local. */
export function useEtoiles(d: MapData | null | undefined) {
  const cle = d?.stars.join(",") ?? ""
  const [stars, setStars] = useState<string[]>(d?.stars ?? [])
  useEffect(() => { if (d) setStars(d.stars) }, [cle, !d]) // eslint-disable-line react-hooks/exhaustive-deps
  const save = (next: string[]) => {
    const suivies = new Set(d?.chans.map((w) => w.c))
    const ok = [...new Set(next)].filter((c) => suivies.has(c)).slice(0, MAX)
    setStars(ok)
    act("stars", ok)
  }
  return { stars, plein: stars.length >= MAX, ajoute: (c: string) => { if (!stars.includes(c) && stars.length < MAX) save([...stars, c]) }, retire: (c: string) => save(stars.filter((x) => x !== c)), vide: () => save([]) }
}
export type Etoiles = ReturnType<typeof useEtoiles>

const listNames = (l: string[]) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} et ${l[l.length - 1]}`)

export function Constellation({ d, api, choix, open, onOpen, cache: cachee, onOver, narrow }: {
  d: MapData; api: MapApi | null; choix: Etoiles
  open: boolean; onOpen: (v: boolean) => void
  /** le menu, ou la fiche sur téléphone, prend la place */
  cache?: boolean
  narrow: boolean
  /** 2.3.0 : vrai quand les recommandations dépliées passent par-dessus la carte (téléphone) ; les faits marquants s'effacent dessous */
  onOver: (v: boolean) => void
}) {
  const { stars, plein, ajoute, retire, vide } = choix
  const known = useMemo(() => new Map(d.chans.map((w) => [w.c, w])), [d.chans])
  const allowed = useMemo(() => d.chans.map((w) => w.c), [d.chans])
  const onMap = useMemo(() => new Set(d.find), [d.find])
  const { suivi, prend } = useSuivi()

  // ---------- recherche (combobox) : les chaînes suivies, celles de la carte d’abord ----------
  const [q, setQ] = useState("")
  const [liste, setListe] = useState(false)
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null), puces = useRef<HTMLUListElement>(null)
  const listId = useId(), titreId = useId(), noteId = useId()
  const options = useMemo(() => {
    const t = q.trim().toLowerCase()
    return d.chans
      .filter((w) => !stars.includes(w.c) && contient(w.c, q))
      .sort((a, b) => Number(onMap.has(b.c)) - Number(onMap.has(a.c)) || (t ? Number(b.c.startsWith(t)) - Number(a.c.startsWith(t)) : 0) || a.c.localeCompare(b.c))
      .slice(0, 8)
  }, [d.chans, q, stars, onMap])
  // le focus revient toujours quelque part : le champ, ou la dernière puce quand le champ s'éteint (3 chaînes)
  const revenir = () => requestAnimationFrame(() => { if (input.current && !input.current.disabled) input.current.focus({ preventScroll: true }); else [...(puces.current?.querySelectorAll<HTMLButtonElement>(".pi-map-ote") ?? [])].at(-1)?.focus({ preventScroll: true }) })
  const pick = (c: string) => { ajoute(c); setQ(""); setActive(0); setListe(false); revenir() }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault()
      if (!liste) setListe(true)
      else if (options.length) setActive((a) => (a + (e.key === "ArrowDown" ? 1 : options.length - 1)) % options.length)
    } else if (e.key === "Enter") {
      if (liste && options[active]) { e.preventDefault(); pick(options[active].c) }
    } else if (e.key === "Escape") {
      // Échap ferme la liste, puis vide la recherche ; il ne ferme pas la fiche de la carte tant qu’il sert ici (defaultPrevented)
      if (liste) { e.preventDefault(); setListe(false) } else if (q) { e.preventDefault(); setQ("") }
    } else if (e.key === "Backspace" && !q && stars.length) retire(stars[stars.length - 1])
  }
  useEffect(() => setActive(0), [q])

  // ---------- recommandations ----------
  const [retry, setRetry] = useState(0)
  const recs = useRecs(stars, d.sinceDay, allowed, retry)
  const [recsOpen, setRecsOpen] = useState(!narrow)
  const montre = open && stars.length > 0 && recsOpen
  const absent = stars.filter((c) => !onMap.has(c))
  const over = narrow && montre && !cachee
  useEffect(() => { onOver(over) }, [over, onOver])

  const bascule = (v: boolean) => { suivi(); setListe(false); onOpen(v) }
  return (
    <div
      role="region"
      aria-labelledby={titreId}
      // sur téléphone, les recommandations dépliées passent par-dessus la carte (« stars-over » : le cadre utile les ignore, les noms
      // les évitent) ; sinon le bloc réserve sa place comme les autres panneaux
      data-hud-zone={cachee ? undefined : over ? "stars-over" : "stars"}
      data-panneau="constellation"
      data-cache={cachee ? "" : undefined}
      data-repli={open ? undefined : ""}
      className="pi-map-p pi-map-const"
    >
      <div className="pi-bt">
        <Ic n="constellation" vif />
        <h2 id={titreId}>Ma constellation</h2>
        {!open && stars.length > 0 && <span className="pi-map-n" title={`${stars.length} sur ${MAX} : ${listNames(stars)}`}>{stars.length}</span>}
        <button key={open ? "o" : "f"} ref={prend} type="button" className="pi-btn pi-clair pi-rond" aria-expanded={open} aria-label={open ? "Replier Ma constellation" : "Déplier Ma constellation"} onClick={() => bascule(!open)}><Ic n={open ? "replier" : "bas"} /></button>
      </div>
      {open && (
        <>
          {!stars.length && <p className="pi-note">Choisis 1 à 3 streamers : eux et leurs voisins restent en avant.</p>}
          <div className="pi-champ">
            <Ic n="loupe" />
            <input
              ref={input}
              type="text"
              role="combobox"
              autoComplete="off"
              spellCheck={false}
              aria-label="Ajouter une chaîne suivie à ma constellation"
              aria-expanded={liste && !plein}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={liste && options[active] ? `${listId}-${options[active].c}` : undefined}
              aria-describedby={noteId}
              disabled={plein}
              value={q}
              placeholder={plein ? "3 chaînes : c’est le maximum" : "Chercher une chaîne suivie…"}
              onChange={(e) => { setQ(e.target.value); setListe(true) }}
              onClick={() => setListe(true)}
              onBlur={() => setListe(false)}
              onKeyDown={onKey}
            />
            {liste && !plein && (
              <ul id={listId} role="listbox" aria-label="Chaînes suivies" className="pi-map-csl pi-map-l">
                {options.map((w, i) => (
                  // mousedown : choisir avant que le champ ne perde le focus (et ne ferme la liste)
                  <li key={w.c} id={`${listId}-${w.c}`} role="option" aria-selected={i === active} onMouseDown={(e) => { e.preventDefault(); pick(w.c) }} onMouseEnter={() => setActive(i)}>
                    <Planete {...w} /><b>{w.c}</b>{!onMap.has(w.c) && <span className="pi-map-v">pas sur la carte</span>}
                  </li>
                ))}
                {!options.length && <li data-rien className="pi-note">{d.chans.length ? "Aucune chaîne suivie de ce nom." : "Aucune chaîne suivie."}</li>}
              </ul>
            )}
          </div>

          {stars.length > 0 && (
            <ul ref={puces} aria-label="Chaînes choisies" className="pi-map-choisies">
              {stars.map((c) => (
                <li key={c} className="pi-map-puce">
                  <button type="button" className="pi-map-qui" disabled={!onMap.has(c)} aria-label={`Centrer la carte sur ${c}`} title={onMap.has(c) ? `Centrer la carte sur ${c}` : `${c} n’est pas sur la carte en ce moment`} onClick={() => api?.find(c)}><Planete {...(known.get(c) ?? { c, color: "", img: "" })} /><span>{c}</span></button>
                  <button type="button" className="pi-map-ote" aria-label={`Retirer ${c} de ma constellation`} title={`Retirer ${c}`} onClick={() => { retire(c); revenir() }}><Ic n="croix" /></button>
                </li>
              ))}
              {stars.length > 1 && <li><button type="button" className="pi-lien" onClick={() => { vide(); revenir() }}>Effacer</button></li>}
            </ul>
          )}

          <p id={noteId} role="status" className={absent.length ? "pi-note pi-map-absent" : "pi-lu"}>
            {absent.length > 0 && `${listNames(absent)} ${absent.length > 1 ? "ne sont pas" : "n’est pas"} sur la carte en ce moment (hors ligne ou filtrée${absent.length > 1 ? "s" : ""}).`}
            {!absent.length && (stars.length ? `${stars.length} chaîne${stars.length > 1 ? "s" : ""} choisie${stars.length > 1 ? "s" : ""} : elles et leurs voisines reliées restent en avant.` : "")}
          </p>

          {stars.length > 0 && (
            <div className="pi-map-reco">
              <button type="button" aria-expanded={recsOpen} onClick={() => setRecsOpen((v) => !v)} className="pi-map-rt">
                Chaînes proches à découvrir{recs.state === "ok" && recs.list.length > 0 && <span>· {recs.list.length}</span>}<Ic n={recsOpen ? "replier" : "bas"} />
              </button>
              {recsOpen && <Recos recs={recs} d={d} api={api} plein={plein} onMap={onMap} ajoute={(c) => { ajoute(c); revenir() }} retry={() => { cache.delete(stars.join(",") + "|" + d.sinceDay); setRetry((n) => n + 1) }} />}
            </div>
          )}
        </>
      )}
    </div>
  )
}

function Recos({ recs, d, api, plein, onMap, ajoute, retry }: { recs: Recs; d: MapData; api: MapApi | null; plein: boolean; onMap: Set<string>; ajoute: (c: string) => void; retry: () => void }) {
  const since = d.since ? `depuis le ${d.since}` : ""
  if (recs.state === "idle") return <p className="pi-note">Pas encore de données pour les recoupements.</p>
  if (recs.state === "loading") return <p role="status" className="pi-note">Lecture des recoupements…</p>
  if (recs.state === "nobase") return <p className="pi-note">Les recommandations lisent les résumés quotidiens de la base Supabase : aucune base reliée (ou base sans ces résumés).</p>
  if (recs.state === "error") return <p className="pi-note">Lecture des recoupements impossible pour l’instant. <button type="button" className="pi-lien" onClick={retry}>Réessayer</button></p>
  if (!recs.list.length)
    return (
      <>
        <p className="pi-note"><b>Pas encore assez de recoupements pour recommander une chaîne.</b> Il faut au moins une journée à {RECO_MIN_DAY} viewers actifs du chat en commun avec une chaîne choisie{since && `, ${since}`}.</p>
        {d.sinceDay < SHARED_CHAT_FIXED_FROM && <p className="pi-note">{sharedChatText.reco}</p>}
      </>
    )
  return (
    // la liste défile dans le cadre de la carte s'il le faut (la liste de recherche, au-dessus, ne doit pas être rognée)
    <div className="pi-map-defile">
      <ul>
        {recs.list.map((r) => {
          const w = d.chans.find((x) => x.c === r.c) ?? { c: r.c, color: "", img: "" }
          const there = onMap.has(r.c), avec = `avec ${listNames(r.with)}`
          return (
            <li key={r.c} title={`En commun ${avec}`}>
              <Planete {...w} /><span><b>{r.c}</b><small>{fmt(r.n)} en commun</small></span>
              {!plein ? <button type="button" className="pi-btn pi-clair" aria-label={`Ajouter ${r.c} à ma constellation : ${fmt(r.n)} viewers actifs en commun ${avec}`} onClick={() => ajoute(r.c)}><Ic n="plus" />Ajouter</button>
                : there && <button type="button" className="pi-btn pi-clair" aria-label={`Voir ${r.c} sur la carte`} onClick={() => api?.find(r.c)}>Voir</button>}
            </li>
          )
        })}
      </ul>
      {/* la note qui change la lecture du chiffre reste visible (D9-11) : personnes-jours, et la fenêtre */}
      <p className="pi-note">Viewers actifs du chat en commun, en personnes-jours{since && ` ${since}`} : une personne présente 2 jours, ou chez 2 de tes chaînes, compte 2.</p>
      {/* 2.5.1 : journées « chat partagé probable » retirées du classement (constellationRecs) */}
      {d.sinceDay < SHARED_CHAT_FIXED_FROM && <p className="pi-note">{sharedChatText.reco}</p>}
    </div>
  )
}
