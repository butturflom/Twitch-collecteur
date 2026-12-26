// « Par chaîne » → Historique : l'évolution d'une chaîne sur la période choisie (« Aujourd'hui » : les 7 derniers jours), au pas de la
// période (jour, semaine, mois). Les journées terminées viennent des résumés quotidiens (fonction SQL channel_history, voir schema.sql),
// la journée en cours de ce que la page a relevé (d.hist, renderChannel dans legacy.js).
// Une seule lecture (useHistory, dans channel.tsx) sert trois blocs : l'historique (onglet Courbes), les passages vers et depuis les
// autres chaînes (onglet Voisinage, quand ceux de la période ne sont pas lus) et, faute de mieux, les mini-barres des chiffres clés.
import { useEffect, useMemo, useState, type ReactNode } from "react"
import { fmt } from "@/lib/format"
import { journeesLacunaires, partEcoutee, type Couvertures } from "@/lib/couverture"
import { moyennesParJour, PAS_DIT, parTranche, rangDe, tranches, type Tranche } from "@/lib/periodes"
import { dayKey } from "@/lib/time"
import { Info, nb, pluriel, Titre } from "@/playful/briques"
import { Courbe, Valeurs, type Decoupe, type Trace } from "@/playful/courbes"
import { NoteEcoute, useCouverture } from "@/playful/ecoute"
import type { NomIcone } from "@/playful/icones"
import { Graphe } from "./courbes"
import { BaseAJour, Echec, Lecture, Rangs } from "./listes"
import { Sticky } from "./sticky"
import type { ChannelHist, ChannelHistory, HistoryDay, HistoryRoute, LineSpec, PeriodReach } from "@/legacy/bridge"

export type HistoryState = { s: "loading" } | { s: "none" } | { s: "error"; msg: string } | { s: "ok"; h: ChannelHistory }

const at = (d: string) => Date.parse(d + "T12:00:00") // midi du jour (heure locale)

/** La lecture de l'historique et des viewers uniques de la période, pour une chaîne et une durée. */
export function useHistory(ch: string, days: number) {
  const [st, setSt] = useState<HistoryState>({ s: "loading" })
  const [uniq, setUniq] = useState<PeriodReach | null>(null) // viewers uniques sur la période (esquisses HyperLogLog)

  useEffect(() => {
    let live = true
    setUniq(null)
    window.periodReach?.([ch], days).then((p) => live && setUniq(p), () => live && setUniq(null))
    return () => { live = false }
  }, [ch, days])

  useEffect(() => {
    let live = true
    setSt({ s: "loading" })
    const f = window.channelHistory
    if (!f) return setSt({ s: "none" })
    f(ch, days).then(
      (h) => live && setSt(h ? { s: "ok", h } : { s: "none" }),
      (e) => live && setSt({ s: "error", msg: String(e?.message ?? e) })
    )
    return () => { live = false }
  }, [ch, days])

  return { st, uniq }
}

/** États communs aux deux blocs : lecture en cours, base pas à jour, erreur. null : la base a répondu. */
function etat(st: HistoryState, quoi: string) {
  if (st.s === "loading") return <Lecture>Lecture {quoi}…</Lecture>
  if (st.s === "none") return <BaseAJour>L’historique demande</BaseAJour>
  if (st.s === "error") return <Echec titre="L’historique n’a pas pu être lu." msg={st.msg} />
  return null
}

/** Une journée de la chaîne. avg : la moyenne des viewers de la journée ; snaps, vsum : ses relevés en live, quand ils sont connus. */
interface Jour { d: string; chatters: number; peak: number; avg: number; snaps: number | null; vsum: number | null }

/** Les journées de la période : celles de la base, puis celles que la page a relevées et que la base n'a pas encore résumées. */
export function journees(h: HistoryDay[], hist: ChannelHist): Jour[] {
  const par = new Map<string, Jour>(h.filter((x) => x.d >= hist.d0).map((x) => [x.d, { d: x.d, chatters: x.chatters, peak: x.peak, avg: x.avg, snaps: null, vsum: null }]))
  for (const j of hist.jours) {
    if (j.d < hist.d0) continue
    const o = par.get(j.d)
    if (o) { o.snaps = j.snaps; o.vsum = j.vsum }
    else par.set(j.d, { d: j.d, chatters: j.chatters, peak: j.peak, avg: j.snaps ? (j.vsum ?? 0) / j.snaps : 0, snaps: j.snaps, vsum: j.vsum })
  }
  return [...par.values()].sort((a, b) => a.d.localeCompare(b.d))
}

/** L'axe de la période : sept journées toujours sur 7 jours ; par semaine et par mois, depuis la première journée connue. */
function axe(jours: Jour[], hist: ChannelHist): Tranche[] {
  const pas = hist.pas === "heure" ? "jour" : hist.pas, premier = jours[0]?.d ?? hist.d0
  return tranches(pas, pas !== "jour" && premier > hist.d0 ? premier : hist.d0, dayKey(Date.now()))
}

interface Serie { nom: string; or?: boolean; v: (number | null)[]; notes: string[] }
const UNITE = { jour: "jour", semaine: "semaine", mois: "mois" } as const

/** Une courbe de la période. Une tranche sans journée résumée, ou sans aucun viewer relevé, est un trou qui le dit, jamais un zéro. */
function CourbeDe({ titre, icone, info, pas, T, series, vide, incomplets }: { titre: string; icone: NomIcone; info: ReactNode; pas: keyof typeof UNITE; T: Tranche[]; series: Serie[]; /** pourquoi une tranche n'a pas de valeur */ vide: string[]; incomplets?: ReadonlyMap<number, string> }) {
  const decoupe: Decoupe = { unite: pas, T: T.map((t, i) => ({ court: t.court, long: t.long, vide: vide[i], encours: pas === "jour" && i === T.length - 1 })) }
  const traces: Trace[] = series.map((s) => ({ nom: s.nom, or: s.or, pts: s.v.map((v, i): [number, number | null] => [i, v]), notes: s.notes }))
  const spec: LineSpec = { series: traces.map((s, k) => ({ name: s.nom, c: "", color: "", pts: s.pts, notes: series[k].notes.map((n, i) => [n, incomplets?.get(i)].filter(Boolean).join(" · ")) })), unit: "", pct: false, yFloor: 0, gaps: [], height: 190, pas: decoupe }
  const plein = traces.some((s) => s.pts.some((p) => p[1] != null))
  return (
    <Graphe titre={titre} icone={icone} info={info} tableau={plein && <Valeurs spec={spec} label={titre} />}>
      <Courbe incomplets={incomplets} label={titre} traces={traces} pas={decoupe} trou="pas de données" vide="Aucun viewer relevé sur ces journées." />
    </Graphe>
  )
}

/** Les deux courbes de la période : viewers (pic et moyenne) et viewers actifs. */
function Courbes({ jours, hist, ecoute }: { jours: Jour[]; hist: ChannelHist; /** part écoutée par journée : le chat seulement, les viewers viennent de l'API */ ecoute: Couvertures }) {
  const pas = hist.pas === "heure" ? "jour" : hist.pas, auj = dayKey(Date.now()), par = pas === "jour" ? "" : pas === "semaine" ? "chaque semaine" : "chaque mois"
  const { T, viewers, actifs, videV, videA, incomplets } = useMemo(() => {
    const T = axe(jours, hist)
    const connu = parTranche(T, jours, (g) => g.length)
    const enDirect = (g: Jour[]) => g.filter((x) => x.peak > 0)
    const pic = parTranche(T, jours, (g) => enDirect(g).reduce((a, x) => Math.max(a, x.peak), 0) || null)
    // la moyenne pondérée par les relevés quand on les a tous, sinon la moyenne des moyennes des journées
    const moy = parTranche(T, jours, (g) => {
      const l = enDirect(g)
      if (!l.length) return null
      if (l.every((x) => x.snaps)) return l.reduce((s, x) => s + x.vsum!, 0) / l.reduce((s, x) => s + x.snaps!, 0)
      return l.reduce((s, x) => s + x.avg, 0) / l.length
    })
    const act = moyennesParJour(T, new Map(jours.map((x) => [x.d, x.chatters])), jours.map((x) => x.d), dayKey(Date.now()))
    // journées mal écoutées : dites pour la tranche qui les contient
    const bas = journeesLacunaires(ecoute, jours.map((x) => x.d)), incomplets = new Map<number, string>()
    T.forEach((_, i) => {
      const l = bas.filter((d) => rangDe(T, d) === i)
      if (l.length) incomplets.set(i, T[i].de === T[i].a ? `écoute ${partEcoutee(ecoute.get(l[0])!)}` : `${l.length} ${pluriel(l.length, "journée écoutée", "journées écoutées")} à moins de 80\u00a0%`)
    })
    const viewers: Serie[] = [{ nom: "Pic", v: pic, notes: T.map(() => "") }, { nom: "Moyenne", or: true, v: moy, notes: T.map(() => "") }]
    const actifs: Serie[] = [{ nom: "Viewers actifs", v: act.map((x) => (x.v == null ? null : Math.round(x.v))), notes: act.map((x, i) => (x.v == null ? "" : x.enCours ? "aujourd’hui, en cours" : T[i].de === T[i].a ? "" : `moyenne de ${x.n} ${pluriel(x.n, "journée")}`)) }]
    return { T, viewers, actifs, videV: connu.map((n) => (n ? "aucun viewer relevé" : "pas de données")), videA: connu.map(() => "pas de données"), incomplets }
  }, [jours, hist, ecoute])

  if (jours.length === 1) { // une droite entre deux points du même jour ressemblerait à une tendance : des nombres
    const j = jours[0]
    return (
      <>
        {[{ titre: "Viewers", icone: "barres" as const, l: [["Pic", j.peak, false], ["Moyenne", j.avg, true]] as const }, { titre: "Viewers actifs", icone: "gens" as const, l: [["Viewers actifs", j.chatters, false]] as const }].map((c) => (
          <div key={c.titre} role="region" aria-label={c.titre} className="pi-carte pi-bloc">
            <Titre icone={c.icone}>{c.titre}</Titre>
            <p className="pi-expl">Une seule journée connue ({j.d === auj ? "aujourd’hui, en cours" : new Date(at(j.d)).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}) : pas de courbe, il faut au moins deux journées pour voir une évolution.</p>
            <ul className="pi-un">{c.l.map(([nom, v, or]) => <li key={nom}><i className="pi-pt" data-or={or ? "" : undefined} />{nom}<b>{nb(v ? fmt(v) : "—")}</b></li>)}</ul>
          </div>
        ))}
      </>
    )
  }
  const titreV = `Viewers par ${UNITE[pas]}`, titreA = "Viewers actifs par jour"
  return (
    <>
      <CourbeDe titre={titreV} icone="barres" pas={pas} T={T} series={viewers} vide={videV}
        info={<>
          <Info titre={titreV} label="Définition : viewers"><p>{pas === "jour" ? "Pic et moyenne de chaque journée" : `Pic le plus haut et moyenne des viewers de ${par}`}, dans les relevés de l’API Twitch pendant les lives.</p></Info>
          {jours.length > 1 && <ul className="pi-lgr"><li><i className="pi-pt" />pic</li><li><i className="pi-pt" data-or="" />moyenne</li></ul>}
        </>} />
      <CourbeDe titre={titreA} icone="gens" pas={pas} T={T} series={actifs} vide={videA} incomplets={incomplets}
        info={<>
          <Info titre={titreA} label="Définition : viewers actifs"><p>{pas === "jour" ? "Personnes différentes qui ont écrit au moins un message ce jour-là." : `Personnes différentes qui ont écrit au moins un message un jour donné, en moyenne par journée terminée de ${par}.`}</p></Info>
          {pas !== "jour" && <ul className="pi-lgr"><li><i className="pi-pt" />moyenne de {par}</li></ul>}
        </>} />
    </>
  )
}

export function History({ ch, chans, hist, st, uniq }: { ch: string; chans?: string[]; hist: ChannelHist } & ReturnType<typeof useHistory>) {
  const n = hist.auj ? 7 : hist.days, ecoute = useCouverture(n, ch)
  const jours = useMemo(() => (st.s === "ok" ? journees(st.h.days, hist) : []), [st, hist])
  const attente = etat(st, "de l’historique") ?? (jours.length ? null : <p className="pi-expl">Aucune journée connue pour cette chaîne sur la période. Les résumés se calculent chaque nuit pour la veille.</p>)
  return (
    <div role="region" aria-label="Historique">
      <div className="pi-his-t">
        <h2 className="pi-st">Historique</h2>
        <p>
          {hist.auj ? "les 7 derniers jours, jour par jour" : `la période choisie, ${PAS_DIT[hist.pas]}`}
          {st.s === "ok" && uniq && uniq.days > 0 && (
            <>
              {" · "}<b>≈&nbsp;{nb(fmt(uniq.net))}</b> viewers actifs uniques sur {uniq.days} {uniq.days > 1 ? "journées terminées" : "journée terminée"}{" "}
              <Info titre="Viewers actifs uniques" label="Comment cette estimation est faite"><p>Estimation à ± 2,3 % en général, un peu plus entre 4 000 et 6 000. Une même personne n’est comptée qu’une fois sur toute la durée.</p></Info>
            </>
          )}
        </p>
      </div>
      {st.s === "ok" && <NoteEcoute c={ecoute} jours={jours.map((x) => x.d)} trait />}
      {attente ? <div className="pi-carte pi-bloc pi-section">{attente}</div> : (
        <div className="pi-his">
          <Sticky ch={ch} hist={hist} chans={chans} />
          <Courbes jours={jours} hist={hist} ecoute={ecoute} />
        </div>
      )}
    </div>
  )
}

const Routes = ({ titre, rows, vide }: { titre: string; rows: HistoryRoute[]; vide: string }) => (
  <div role="group" aria-label={titre}>
    <h3>{titre}</h3>
    {rows.length ? <Rangs label={titre} peu rows={rows.map((r) => ({ who: r, part: r.n / rows[0].n, valeur: <b>{nb(fmt(r.n))}</b>, plus: r.raid ? <span className="pi-etq">avec raid</span> : null }))} /> : <p className="pi-expl">{vide}</p>}
  </div>
)

/** Où vont ses viewers, d'où ils viennent : total des passages sur la période (onglet Voisinage). */
export function HistoryRoutes({ hist, st }: { hist: ChannelHist; st: HistoryState }) {
  const p = hist.passes, l = p ?? (st.s === "ok" ? { out: st.h.out, in: st.h.in, days: st.h.days.length } : null)
  return (
    <div role="region" aria-label="Arrivées et départs" className="pi-carte pi-bloc">
      <Titre icone="trajet" fin={<span className="pi-unite">{hist.auj ? "les 7 derniers jours" : "sur la période choisie"}</span>} info={
        <Info titre="Arrivées et départs" label="Comment lire ces passages">
          <p>Total des passages entre cette chaîne et chaque chaîne suivie. Une même personne revenue plusieurs jours compte plusieurs fois.</p>
          <p><b>« avec raid »</b> : un raid a eu lieu sur ce trajet ; on ne sait pas quels passages en viennent.</p>
        </Info>
      } depuis={p?.label ?? ""}>Arrivées et départs</Titre>
      {l ? (
        <>
          <div className="pi-c2">
            <Routes titre="Où vont ses viewers" rows={l.out} vide="Aucun départ vers une autre chaîne suivie." />
            <Routes titre="D’où ils viennent" rows={l.in} vide="Aucune arrivée depuis une autre chaîne suivie." />
          </div>
          <p className="pi-note">Sur {l.days} {pluriel(l.days, "journée")}. En passages : une même personne revenue plusieurs jours compte plusieurs fois.</p>
        </>
      ) : etat(st, "des passages")}
    </div>
  )
}
