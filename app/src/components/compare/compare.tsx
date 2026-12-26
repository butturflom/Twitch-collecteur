// Rosters → Comparateur : 2 à 4 chaînes côte à côte sur la période du haut de page. 7 jours et plus : journées terminées lues dans les
// rollups quotidiens (fonctions SQL channel_history, channel_stickiness et period_reach, voir schema.sql), viewers actifs uniques par
// esquisses HyperLogLog (± 2,3 %) ; « Aujourd'hui » : comptes exacts sur les relevés du jour. Une même personne n'est comptée qu'une fois
// par chaîne, et une fois pour le groupe. Les viewers en commun deux à deux ne
// se déduisent pas de ces esquisses (la différence de deux estimations est trop bruitée) : ce sont les comptes exacts par jour du
// chevauchement des Rosters (lib/overlap-days.ts).
// Direction Playful Intelligence (styles : playful/playful.css) : les chaînes choisies en planètes dans le ciel, moment illustré de l'onglet.
import { useEffect, useMemo, useRef, useState } from "react"
import { STICKY_MIN, stickyScore } from "@/components/channel/sticky"
import { Chevauchement, duAu, f, InfoChevauchement } from "@/components/rosters/chevauchement"
import { useOverlap } from "@/components/rosters/donnees"
import { Recherche } from "@/components/rosters/fenetres"
import { Couche } from "@/components/rosters/portee"
import { ShareDialog } from "@/components/shared/share-dialog"
import { DUP_MARGIN, estimatedDup, pct } from "@/lib/format"
import { OVERLAP_MIN_DAYS } from "@/lib/overlap-days"
import { bestOf, VERSUS_ROWS, type VersusShareIn, type VersusStat } from "@/lib/share-cards"
import { Avis, Info, LienReglages, nb, pluriel, Tableau, Titre, type Colonne } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { useImages } from "@/playful/images"
import { Planete } from "@/playful/planete"
import type { ChannelHistory, PeriodInfo, PeriodReach, RosterChannel } from "@/legacy/bridge"
import { composeVersus } from "./share-versus"

const MAX = 4
/** Chaînes proposées d'un coup ; les autres se trouvent par leur nom. */
const PROPOSEES = 14

type Stat = VersusStat
type Result = { stats: Stat[]; net: number | null; sum: number | null; covered: number; from: string | null; to: string | null }
type State = { s: "idle" } | { s: "loading" } | { s: "none" } | { s: "error"; msg: string } | { s: "ok"; r: Result }

const nOf = (c: string, p: PeriodReach) => p.chans.find((x) => x.c === c)?.n ?? null

/** Lit les rollups pour les chaînes choisies. null : pas de base Supabase, ou base pas à jour. */
async function load(sel: string[], days: number): Promise<Result | null> {
  const fh = window.channelHistory, fs = window.channelSticky, fr = window.periodReach
  if (!fh || !fr) return null
  const [hist, stick, reach] = await Promise.all([
    Promise.all(sel.map((c) => fh(c, days))),
    Promise.all(sel.map((c) => (fs ? fs(c, days).catch(() => null) : Promise.resolve(null)))),
    fr(sel, days),
  ])
  if (!reach || hist.some((h) => !h)) return null
  const stats = sel.map((c, i): Stat => {
    const h = hist[i] as ChannelHistory
    const live = h.days.filter((d) => d.avg > 0) // une journée sans relevé « en live » n'a pas de moyenne
    const st = stick[i]
    return {
      c,
      avg: live.length ? Math.round(live.reduce((s, d) => s + d.avg, 0) / live.length) : null,
      peak: Math.max(0, ...h.days.map((d) => d.peak)),
      msgs: h.days.reduce((s, d) => s + d.msgs, 0),
      uniq: nOf(c, reach),
      sticky: st && st.actives >= STICKY_MIN ? stickyScore(st.leavers, st.actives) : null,
    }
  })
  const uniqs = stats.map((s) => s.uniq)
  const sum = uniqs.every((u) => u != null) ? (uniqs as number[]).reduce((s, u) => s + u, 0) : null
  return { stats, net: reach.net, sum, covered: reach.days, from: reach.from, to: reach.to }
}

/** « Aujourd'hui » : tout est compté sur les relevés du jour (exact) ; pas de fidélité sur un seul jour. */
function exactOf(sel: string[], by: Map<string, RosterChannel>): Result {
  const all = new Set<string>()
  const stats = sel.map((c): Stat => {
    const x = by.get(c)
    for (const u of x?.users ?? []) all.add(u)
    return { c, avg: x?.avg ?? null, peak: x?.peak ?? 0, msgs: x?.msgs ?? 0, uniq: x ? x.users.size : null, sticky: null }
  })
  const sum = stats.every((s) => s.uniq != null) ? stats.reduce((n, s) => n + (s.uniq ?? 0), 0) : null
  return { stats, net: all.size, sum, covered: 0, from: null, to: null }
}

type Row = { key: string; label: string; vals: (number | null)[]; best: boolean[]; f: (v: number) => string }

/** Les libellés de l'image (lib/share-cards.ts), en deux temps à l'écran : la mesure, puis comment elle est comptée. */
const MESURES: Record<(typeof VERSUS_ROWS)[number]["key"], [string, string?]> = {
  avg: ["Viewers moyens", "moyenne des jours"], peak: ["Pic de viewers"], uniq: ["Viewers actifs uniques", "estimation"],
  msgs: ["Messages"], perViewer: ["Messages par viewer actif"], sticky: ["Fidélité du chat", "sur 100"],
}

function FaceAFace({ r, by, exact, depuis }: { r: Result; by: Map<string, RosterChannel>; exact: boolean; depuis: string }) {
  const s = r.stats
  // lignes, formats et meilleure valeur partagés avec l'image « Partager cette vue » (lib/share-cards.ts)
  const rows: Row[] = VERSUS_ROWS.map((row) => {
    const vals = s.map((x) => row.val(x))
    return { key: row.key, label: row.label, vals, best: bestOf(vals), f: (v) => (row.key === "uniq" && !exact ? "≈\u00a0" : "") + nb(row.f(v)) }
  })
  const cols: Colonne<Row>[] = [
    { tete: "Mesure", gauche: true, cell: (row) => { const k = row.key as keyof typeof MESURES, [nom, p] = MESURES[k], precision = exact && k === "uniq" ? undefined : exact && k === "avg" ? "moyenne des relevés en live" : p; return <><b>{nom}</b>{precision && <small> {precision}</small>}</> } },
    ...s.map((x, i): Colonne<Row> => ({
      tete: <span className="pi-vs-c"><Planete {...(by.get(x.c) ?? { c: x.c, color: "", img: "" })} /><span title={x.c}>{x.c}</span></span>,
      cell: (row) => {
        const v = row.vals[i]
        if (v == null) return <span className="pi-doux">—</span>
        // la graisse et le fond distinguent la meilleure valeur, pas la couleur seule ; dite aussi au lecteur d'écran
        return row.best[i] ? <b className="pi-mieux">{row.f(v)}<span className="pi-lu"> (meilleure valeur)</span></b> : row.f(v)
      },
    })),
  ]
  return (
    <div className="pi-carte pi-bloc pi-face">
      <Titre icone="barres" depuis={depuis} fin={<span className="pi-unite">meilleure valeur de la ligne : en gras, sur fond violet</span>}>Face à face</Titre>
      <Tableau cols={cols} rows={rows} cle={(row) => row.key} label="Les chaînes comparées, mesure par mesure" />
      {exact ? <p className="pi-note">Fidélité du chat : pas calculée sur un seul jour.</p>
        : s.some((x) => x.sticky == null) && <p className="pi-note">Fidélité non donnée sous {STICKY_MIN} viewers actifs additionnés jour après jour.</p>}
    </div>
  )
}

/** Les chaînes choisies, en grandes planètes ; les places libres mènent au champ de recherche. */
function Ciel({ sel, by, onRetirer, onChercher }: { sel: string[]; by: Map<string, RosterChannel>; onRetirer: (c: string) => void; onChercher: () => void }) {
  const images = useImages()
  return (
    <div className="pi-vs-ciel">
      <div aria-hidden className="pi-vs-decor"><img src={images.nuage} alt="" /><img src={images.nuage} alt="" /><img src={images.etoile} alt="" /><img src={images.etoile} alt="" /></div>
      <ul aria-label="Chaînes comparées">
        {Array.from({ length: MAX }, (_, i) => {
          const c = sel[i]
          return c ? (
            <li key={c}>
              <Planete {...(by.get(c) ?? { c, color: "", img: "" })} grande />
              <span className="pi-vs-n"><b title={c}>{c}</b><button type="button" onClick={() => onRetirer(c)} aria-label={`Retirer ${c} de la comparaison`}><Ic n="croix" /></button></span>
            </li>
          ) : (
            <li key={i} data-libre=""><button type="button" onClick={onChercher} aria-label="Ajouter une chaîne à comparer"><Ic n="plus" /></button><span className="pi-vs-n">{i < 2 ? "à choisir" : "en option"}</span></li>
          )
        })}
      </ul>
    </div>
  )
}

export function Compare({ chans, ready, span, today, period }: {
  chans: RosterChannel[]; /** la liste des chaînes suivies est arrivée */ ready: boolean
  /** journées terminées de la période (0 : « Aujourd'hui » ou pas de base) */ span: number; today: boolean; period: PeriodInfo | undefined
}) {
  // en développement, ?compare=a,b,c remplit la sélection (pour voir le résultat en démo)
  const [sel, setSel] = useState<string[]>(() => (import.meta.env.DEV ? (new URLSearchParams(location.search).get("compare") ?? "").split(",").filter(Boolean).slice(0, MAX) : []))
  const [q, setQ] = useState("")
  const [st, setSt] = useState<State>({ s: "idle" })
  const by = new Map(chans.map((c) => [c.c, c]))
  const key = sel.join(",")

  useEffect(() => {
    if (sel.length < 2 || today) return setSt({ s: "idle" })
    if (!span) return setSt(ready ? { s: "none" } : { s: "loading" })
    let live = true
    setSt({ s: "loading" })
    load(sel, span).then(
      (r) => live && setSt(r ? { s: "ok", r } : { s: "none" }),
      (e) => live && setSt({ s: "error", msg: String(e?.message ?? e) })
    )
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` résume `sel`
  }, [key, span, today, ready])
  // « Aujourd'hui » : les ensembles exacts, relus à chaque mise à jour des chaînes
  const jour = useMemo(() => (today && sel.length >= 2 ? exactOf(sel, new Map(chans.map((c) => [c.c, c]))) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` résume `sel`
    [today, key, chans])

  // même lecture et même calcul que le « Chevauchement sur la durée » d'un roster
  const ov = useOverlap(sel, span)
  const r = jour ?? (st.s === "ok" ? st.r : null)
  const depuis = !jour && r?.from ? window.sinceLabel?.(r.from) ?? "" : ""
  const [share, setShare] = useState(false)
  // l'image reprend la comparaison affichée ; pendant la lecture des journées en commun, pas d'image (elle n'aurait pas le même bloc)
  const canShare = !!r && ov?.s !== "loading"
  const takeShare = (): VersusShareIn | null => {
    if (!r) return null
    const o = ov?.s === "ok" ? ov.r : null
    return {
      stats: r.stats, colors: Object.fromEntries(r.stats.map((x) => [x.c, by.get(x.c)?.color ?? ""])),
      days: span, covered: r.covered, from: r.from, to: r.to, stickyMin: STICKY_MIN, label: period?.label, exact: !!jour, overlapForced: ov?.forced,
      overlap: !o ? { s: "none" } : o.days < OVERLAP_MIN_DAYS ? { s: "few", days: o.days } : { s: "ok", days: o.days, pairs: o.pairs, excluded: o.excluded },
    }
  }

  // le bouton cliqué disparaît (planète retirée, pastille choisie) : le focus va au champ de recherche, ou à la première pastille
  const bloc = useRef<HTMLDivElement>(null), vers = useRef("")
  useEffect(() => {
    if (!vers.current) return
    const cible = bloc.current?.querySelector<HTMLElement>(vers.current)
    vers.current = ""
    cible?.focus()
  })
  const plein = sel.length >= MAX
  const retirer = (c: string) => { setSel((cur) => cur.filter((x) => x !== c)); vers.current = "input" }
  const ajouter = (c: string) => {
    setSel((cur) => (cur.includes(c) || cur.length >= MAX ? cur : [...cur, c]))
    setQ("")
    vers.current = sel.length + 1 >= MAX ? ".pi-vs-n button" : ".pi-pil"
  }
  const cherche = q.trim().toLowerCase()
  const trouvees = chans.filter((c) => !sel.includes(c.c) && (!cherche || c.c.includes(cherche)))
  const dup = r?.sum && r.net != null ? Math.max(0, 1 - r.net / r.sum) : null

  return (
    <>
      <div ref={bloc} role="region" aria-label="Chaînes à comparer" className="pi-carte pi-bloc pi-vs">
        <Titre icone="balance" info={(
          <Info titre="Comparer des chaînes" label="Comment lire cette comparaison">
            <p>Une même personne n’est comptée qu’une fois par chaîne, et une fois pour le groupe.</p>
            <p><b>Viewers moyens</b> : moyenne des moyennes de chaque jour avec du live ; un jour court pèse autant qu’un long. Pour « Aujourd’hui », moyenne des relevés en live.</p>
            <p><b>Viewers actifs uniques</b> : sur 7 jours et plus, estimation à {nb("± 2,3 % en général, un peu plus entre 4 000 et 6 000")} ; pour « Aujourd’hui », compte exact.</p>
            <p><b>Fidélité du chat</b> : pas donnée pour une chaîne de moins de {STICKY_MIN} viewers actifs additionnés jour après jour (une personne qui écrit 3 jours compte 3 fois), ni sur un seul jour.</p>
          </Info>
        )} fin={<button type="button" className="pi-btn pi-clair" disabled={!canShare} onClick={() => setShare(true)} aria-haspopup="dialog" aria-label="Partager cette vue : image PNG de la comparaison" title="Partager cette vue : image PNG de la comparaison"><Ic n="partage" />Partager</button>}>Comparer des chaînes</Titre>
        <Ciel sel={sel} by={by} onRetirer={retirer} onChercher={() => bloc.current?.querySelector("input")?.focus()} />
        {sel.length < 2 && <p className="pi-vs-v">Choisis 2 à {MAX} chaînes pour les voir côte à côte.</p>}
        <div className="pi-vs-a">
          <Recherche label="Chercher une chaîne à comparer" value={q} onChange={setQ} placeholder={plein ? `${MAX} chaînes au maximum` : "Ajouter une chaîne…"} disabled={plein} />
          <div className="pi-pils">
            {plein ? <p className="pi-note">Retire une chaîne pour en ajouter une autre.</p>
              : !chans.length ? <p className="pi-note">{ready ? <>Aucune chaîne suivie pour l’instant. Ajoute-en dans les <LienReglages />.</> : "Lecture des chaînes suivies…"}</p>
              : !trouvees.length ? <p className="pi-note">Aucune chaîne suivie ne correspond.</p>
              : trouvees.slice(0, PROPOSEES).map((c) => <button key={c.c} type="button" className="pi-pil pi-plein" onClick={() => ajouter(c.c)}><Planete {...c} /><span>{c.c}</span></button>)}
            {!plein && trouvees.length > PROPOSEES && <p className="pi-note">et {f(trouvees.length - PROPOSEES)} {pluriel(trouvees.length - PROPOSEES, "autre")} : cherche {trouvees.length - PROPOSEES > 1 ? "leur" : "son"} nom.</p>}
          </div>
        </div>
      </div>

      <p className="pi-hors pi-vs-h">
        {today ? "Aujourd’hui, journée en cours : comptes exacts sur les relevés détaillés du jour." : <>
          Journées terminées de la période, aujourd’hui exclu
          {r && r.covered > 0 && ` (${f(r.covered)} ${pluriel(r.covered, "agrégée")} pour l’instant, ${duAu(r.from, r.to)})`}.
        </>}
      </p>

      {st.s === "loading" && <div role="status" className="pi-attente pi-vs-l"><span className="pi-lu">Chargement de la comparaison…</span></div>}
      {st.s === "none" && <Avis>La comparaison demande une base Supabase à jour. Relie la base dans <LienReglages /> ; si elle est déjà reliée, rejoue schema.sql dans le SQL Editor.</Avis>}
      {st.s === "error" && <Avis erreur><b>La comparaison n’a pas pu être lue.</b> {st.msg}</Avis>}
      {r && (
        <>
          <div className="pi-r2 pi-vs-r">
            <div className="pi-bac" role="region" aria-label="Audience du groupe">
              <p className="pi-src"><i className="pi-pt" style={{ background: "var(--pi-chat)" }} />Dans le chat · viewers actifs</p>
              <Couche objet="beans" titre="Audience nette du groupe" valeur={r.net == null ? null : jour ? f(r.net) : r.covered > 0 ? "≈\u00a0" + f(r.net) : null}
                indice={jour ? "viewers actifs uniques aujourd’hui, chacun compté une fois" : r.covered > 0 ? `sur ${f(r.covered)} ${pluriel(r.covered, "jour agrégé", "jours agrégés")} · estimation à ± 2,3 % en général, un peu plus entre 4 000 et 6 000` : "aucun jour complet agrégé pour l’instant"} />
              <Couche objet="double" titre="Viewers comptés plusieurs fois" valeur={dup === null ? null : nb(jour ? pct(dup) : estimatedDup(dup, 0))} indice={`de la somme des audiences se recoupe entre ces chaînes${jour ? "" : ` · ${DUP_MARGIN}`}`} />
            </div>
            <FaceAFace r={r} by={by} exact={!!jour} depuis={depuis} />
          </div>
          <div className="pi-carte pi-bloc pi-vs-d">
            <Titre icone="cercles" info={<InfoChevauchement titre="Viewers actifs en commun par jour, deux à deux"><p>Ce n’est pas le nombre de viewers en commun uniques sur la période : c’est la valeur d’une journée type.</p></InfoChevauchement>}>Viewers actifs en commun par jour, deux à deux</Titre>
            <Chevauchement o={ov} qui={by} max={Infinity} precision="médiane : la valeur d’une journée type, pas le nombre de viewers en commun sur la période" colonnes />
          </div>
        </>
      )}
      <ShareDialog open={share} onOpenChange={setShare} take={takeShare} compose={composeVersus} takeError="La comparaison n’a pas pu être lue. Réessaie quand elle est affichée." />
    </>
  )
}
