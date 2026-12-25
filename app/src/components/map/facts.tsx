// « Faits marquants » de la Carte (2.3.0, phase 2, pilier A) : un panneau en bas à gauche, qui raconte un fait à la fois. Famille « raid » seulement (verdict de l'utilisateur du 10/12/2026 sur deux échantillons : 14 vrais sur 14) ; les
// migrations, pics de chat et changements de jeu sont écartés. Données : window.raidFactRows (legacy.js, table raid_bilan, 7 dernières
// journées résumées), règle : raidFacts (lib/calculs.ts, CALCULS.md). Jamais « en direct » : chaque fait dit sa journée et son heure.
// Cliquer un fait met en avant et cadre ses deux chaînes (api.pair) ; si l'une n'est pas sur la carte, une ligne le dit.
// Styles : playful/carte.css.
import { useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from "react"
import { useSuivi } from "@/components/map/chrome"
import { raidFactPhrase, raidFacts, raidFactWhen, type RaidFact } from "@/lib/calculs"
import type { MapApi, MapData, RaidFactRows } from "@/legacy/bridge"
import { Info, nb } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { Planete } from "@/playful/planete"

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

/** Les nombres de viewers de la phrase, en gras. */
const gras = (s: string): ReactNode[] => nb(s).split(/(\d[\d\s]*viewers)/).map((x, i) => (i % 2 ? <b key={i}>{x}</b> : x))

export function RaidFactsBand({ d, api, open, onOpen, cache: cachee, pair }: {
  d: MapData; api: MapApi | null
  open: boolean; onOpen: (v: boolean) => void
  /** la fiche, le menu ou (téléphone) les recommandations de Ma constellation prennent la place */
  cache?: boolean
  /** paire mise en avant sur la carte (notifiée par le moteur) */
  pair: string[] | null
}) {
  const [retry, setRetry] = useState(0)
  const facts = useFacts(retry)
  const [i, setI] = useState(0)
  // ce que le dernier clic n'a pas pu montrer : une ligne, effacée au fait suivant
  const [miss, setMiss] = useState<{ key: string; text: string; offline: boolean } | null>(null)
  const { suivi, prend } = useSuivi()
  const list = facts.state === "ok" ? facts.list : []
  const n = list.length
  const at = Math.min(i, Math.max(0, n - 1))
  const f = list[at]

  if (facts.state !== "ok" && facts.state !== "error") return null

  const bascule = (v: boolean) => { suivi(); onOpen(v) }
  const go = (k: number) => { if (n) { setI((at + k + n) % n); setMiss(null) } }
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); go(e.key === "ArrowLeft" ? -1 : 1) }
    else if (e.key === "Escape" && pair) { e.preventDefault(); api?.pair(null) }
  }
  const factKey = f ? `${f.from}>${f.to}@${f.ts}` : ""
  const active = !!(f && pair && pair.length === 2 && pair[0] === f.from && pair[1] === f.to)
  const qui = (c: string) => d.chans.find((w) => w.c === c) ?? { c, color: "", img: "" }
  const show = (x: RaidFact) => {
    const on = api ? api.pair([x.from, x.to]) : []
    const followed = new Set(d.chans.map((w) => w.c))
    const lost = [x.from, x.to].filter((c) => !on.includes(c))
    if (!lost.length) { setMiss(null); return }
    const why = (c: string) => (followed.has(c) ? `${c} n’est pas sur la carte en ce moment (hors ligne ou filtrée)` : `${c} n’est pas une chaîne suivie : elle n’est pas sur la carte`)
    setMiss({ key: `${x.from}>${x.to}@${x.ts}`, text: lost.map(why).join(" ; ") + ".", offline: d.live.on && lost.some((c) => followed.has(c)) })
  }
  const zone = { "data-hud-zone": cachee ? undefined : "facts", "data-panneau": "faits", "data-cache": cachee ? "" : undefined }

  if (!open)
    return (
      <div {...zone} data-bouton="" className="pi-map-p pi-map-faits">
        <button ref={prend} type="button" className="pi-btn pi-clair" aria-expanded={false} onClick={() => bascule(true)}><Ic n="fusee" vif />Faits marquants{facts.state === "ok" && <span className="pi-map-n">{n}</span>}</button>
      </div>
    )

  return (
    <div {...zone} role="region" aria-label="Faits marquants : raids des 7 derniers jours" onKeyDown={onKey} className="pi-map-p pi-map-faits">
      <div className="pi-bt">
        <Ic n="fusee" vif />
        <h2>Faits marquants</h2>
        <Info titre="Comment ces faits sont choisis" label="Faits marquants : comment ils sont choisis">
          <p>Raids reçus par les chaînes suivies{facts.state === "ok" && <>, du <b>{dayFmt.format(facts.lo)}</b> au <b>{dayFmt.format(facts.hi - 1)}</b></>}, quand la hausse des viewers en 10 minutes dépasse nettement les variations habituelles de la chaîne <b>et</b> ne dépasse pas 1,5 fois la taille du raid. Une même paire à moins d’une minute ne compte qu’une fois.</p>
          <p>Viewers : nombres annoncés par Twitch. Le pic comprend les viewers du raid : c’est un constat, pas la preuve que le raid a tout causé.</p>
          <p>Bilans calculés chaque nuit : les raids d’aujourd’hui n’y sont pas encore.{facts.state === "ok" && facts.truncated && " Plus de 1 000 bilans sur la semaine : les plus anciens ne sont pas lus."}</p>
          <p>Un clic sur un fait met ses deux chaînes en avant ; un clic sur la carte ou Échap l’efface.</p>
        </Info>
        <span className="pi-map-7j">7 jours</span>
        {n > 1 && (
          <div className="pi-map-pas">
            <button type="button" className="pi-btn pi-clair pi-rond" aria-label="Fait précédent (flèche gauche)" onClick={() => go(-1)}><Ic n="gauche" /></button>
            <span aria-label={`Fait ${at + 1} sur ${n}`}>{at + 1}/{n}</span>
            <button type="button" className="pi-btn pi-clair pi-rond" aria-label="Fait suivant (flèche droite)" onClick={() => go(1)}><Ic n="chevron" /></button>
          </div>
        )}
        <button ref={prend} type="button" className="pi-btn pi-clair pi-rond" aria-expanded aria-label="Replier les faits marquants" onClick={() => bascule(false)}><Ic n="bas" /></button>
      </div>

      {facts.state === "error" ? (
        <p className="pi-note">Lecture des faits marquants impossible pour l’instant. <button type="button" className="pi-lien" onClick={() => { cache = null; setRetry((k) => k + 1) }}>Réessayer</button></p>
      ) : !f ? (
        <p className="pi-note">Aucun raid marquant sur les 7 dernières journées résumées.</p>
      ) : (
        <>
          <div aria-live="polite">
            <button key={factKey} type="button" className="pi-map-ft" aria-pressed={active} title={active ? "Ne plus mettre ces deux chaînes en avant" : "Mettre ces deux chaînes en avant sur la carte"} onClick={() => (active ? api?.pair(null) : show(f))}>
              <span aria-hidden className="pi-map-duo"><Planete {...qui(f.from)} /><Ic n="fleche" /><Planete {...qui(f.to)} /></span>
              <span><b>{cap(raidFactWhen(f.ts, Date.now()))}</b> : {gras(raidFactPhrase(f))}.</span>
            </button>
          </div>
          {miss && miss.key === factKey && <p role="status" className="pi-note">{miss.text}{miss.offline && <> <button type="button" className="pi-lien" onClick={() => act("live", "all")}>Afficher aussi les hors ligne</button></>}</p>}
        </>
      )}
    </div>
  )
}
