// « Par chaîne » → Historique : l'évolution jour par jour d'une chaîne sur 30 ou 90 jours, lue dans les rollups quotidiens
// (fonction SQL channel_history, voir schema.sql). Les présences brutes ne gardent qu'un jour : seuls ces agrégats remontent plus loin.
// Une seule lecture (useHistory, dans channel.tsx) sert trois blocs : les mini-barres des chiffres clés, l'historique (onglet Courbes) et
// les passages vers et depuis les autres chaînes (onglet Voisinage). La durée 30 / 90 jours est la même partout.
import { useEffect, useMemo, useState, type ReactNode } from "react"
import { fmt } from "@/lib/format"
import { journeesLacunaires, partEcoutee, type Couvertures } from "@/lib/couverture"
import { addDays } from "@/lib/rollup-memo"
import { Info, nb, pluriel, Titre } from "@/playful/briques"
import { Courbe, ValeursJours, zonesJours, type Trace } from "@/playful/courbes"
import { NoteEcoute, useCouverture } from "@/playful/ecoute"
import type { NomIcone } from "@/playful/icones"
import { Graphe } from "./courbes"
import { BaseAJour, Duree, Echec, Lecture, Rangs, type Days } from "./listes"
import { Sticky } from "./sticky"
import type { ChannelHistory, HistoryDay, HistoryRoute, PeriodReach } from "@/legacy/bridge"

export type HistoryState = { s: "loading" } | { s: "none" } | { s: "error"; msg: string } | { s: "ok"; h: ChannelHistory }

const at = (d: string) => Date.parse(d + "T12:00:00") // midi du jour (heure locale) : le point tombe au milieu de sa journée

/** La lecture de l'historique et des viewers uniques de la période, pour une chaîne et une durée. */
export function useHistory(ch: string, days: Days) {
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

/** États communs aux deux blocs : lecture en cours, base pas à jour, erreur, aucune journée. null : les données sont là. */
function etat(st: HistoryState, quoi: string) {
  if (st.s === "loading") return <Lecture>Lecture {quoi}…</Lecture>
  if (st.s === "none") return <BaseAJour>L’historique demande</BaseAJour>
  if (st.s === "error") return <Echec titre="L’historique n’a pas pu être lu." msg={st.msg} />
  if (st.h.days.length === 0) return <p className="pi-expl">Aucune journée agrégée pour cette chaîne. Les agrégats se calculent chaque nuit pour la veille.</p>
  return null
}

type Mesure = "peak" | "avg" | "chatters"
interface Serie { nom: string; cle: Mesure; or?: boolean }

/** Une courbe par jour. Une journée absente des résumés, ou sans aucun viewer relevé, est un trou qui dit pourquoi, jamais un zéro. */
function ParJour({ titre, icone, info, days, series, viewers, ecoute }: { titre: string; icone: NomIcone; info: ReactNode; days: HistoryDay[]; series: Serie[]; /** part écoutée par journée : le chat seulement, les viewers viennent de l'API */ ecoute?: Couvertures; /** les viewers viennent des relevés Twitch : 0 veut dire « aucun relevé » */ viewers?: boolean }) {
  const { jours, traces, trous } = useMemo(() => {
    const par = new Map(days.map((x) => [x.d, x])), cal: string[] = []
    for (let x = days[0].d; x <= days[days.length - 1].d; x = addDays(x, 1)) cal.push(x)
    const jours = cal.map(at), lu = new Map(cal.map((x, i) => [jours[i], par.get(x)]))
    const traces: Trace[] = series.map((s) => ({ nom: s.nom, or: s.or, pts: jours.map((t) => { const x = lu.get(t); return [t, !x || (viewers && !x.peak) ? null : x[s.cle]] }) }))
    return { jours, traces, trous: zonesJours(jours, (t) => { const x = lu.get(t); return !x ? "pas de données" : viewers && !x.peak ? "aucun viewer relevé" : null }) }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `series` et `viewers` sont fixes pour un même titre
  }, [days])
  if (days.length === 1) return ( // une droite entre deux points du même jour ressemblerait à une tendance : un repère par série
    <div role="region" aria-label={titre} className="pi-carte pi-bloc">
      <Titre icone={icone} info={info}>{titre}</Titre>
      <p className="pi-expl">Une seule journée complète ({new Date(at(days[0].d)).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}) : pas de courbe, il faut au moins deux journées pour voir une évolution.</p>
      <ul className="pi-un">{series.map((s) => <li key={s.cle}><i className="pi-pt" data-or={s.or ? "" : undefined} />{s.nom}<b>{nb(fmt(days[0][s.cle]))}</b></li>)}</ul>
    </div>
  )
  const incomplets = ecoute && new Map(journeesLacunaires(ecoute, days.map((x) => x.d)).map((d) => [at(d), `écoute ${partEcoutee(ecoute.get(d)!)}`]))
  const plein = traces.some((s) => s.pts.some((p) => p[1] != null))
  return (
    <Graphe titre={titre} icone={icone} info={info} tableau={plein && <ValeursJours traces={traces} label={titre} incomplets={incomplets} />}>
      <Courbe jours incomplets={incomplets} label={titre} traces={traces} zones={trous} domaine={[jours[0], jours[jours.length - 1]]} vide="Aucun viewer relevé sur ces journées." />
    </Graphe>
  )
}

export function History({ ch, chans, days, setDays, st, uniq }: { ch: string; chans?: string[]; days: Days; setDays: (d: Days) => void } & ReturnType<typeof useHistory>) {
  const attente = etat(st, "de l’historique"), ecoute = useCouverture(days, ch)
  return (
    <div role="region" aria-label="Historique">
      <div className="pi-his-t">
        <h2 className="pi-st">Historique</h2>
        {st.s === "ok" && uniq && uniq.days > 0 && (
          <p>
            <b>≈&nbsp;{nb(fmt(uniq.net))}</b> viewers actifs uniques sur {uniq.days} {uniq.days > 1 ? "jours complets" : "jour complet"} · estimation{" "}
            <Info titre="Viewers actifs uniques" label="Comment cette estimation est faite"><p>Estimation à ± 2,3 % en général, un peu plus entre 4 000 et 6 000. Une même personne n’est comptée qu’une fois sur toute la durée.</p></Info>
          </p>
        )}
        <Duree days={days} setDays={setDays} label="Durée de l’historique" />
      </div>
      {st.s === "ok" && <NoteEcoute c={ecoute} jours={st.h.days.map((x) => x.d)} trait />}
      {attente ? <div className="pi-carte pi-bloc pi-section">{attente}</div> : st.s === "ok" && (
        <div className="pi-his">
          <Sticky ch={ch} days={days} chans={chans} />
          <ParJour titre="Viewers par jour" icone="barres" viewers days={st.h.days} series={[{ nom: "Pic", cle: "peak" }, { nom: "Moyenne", cle: "avg", or: true }]}
            info={<>
              <Info titre="Viewers par jour" label="Définition : viewers par jour"><p>Pic et moyenne de chaque journée, dans les relevés de l’API Twitch pendant les lives.</p></Info>
              {st.h.days.length > 1 && <ul className="pi-lgr"><li><i className="pi-pt" />pic</li><li><i className="pi-pt" data-or="" />moyenne</li></ul>}
            </>} />
          <ParJour titre="Viewers actifs par jour" icone="gens" days={st.h.days} ecoute={ecoute} series={[{ nom: "Viewers actifs", cle: "chatters" }]}
            info={<Info titre="Viewers actifs par jour" label="Définition : viewers actifs par jour"><p>Personnes différentes qui ont écrit au moins un message ce jour-là.</p></Info>} />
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

/** Où vont ses viewers, d'où ils viennent : total des passages sur la durée choisie (onglet Voisinage). */
export function HistoryRoutes({ days, setDays, st }: { days: Days; setDays: (d: Days) => void; st: HistoryState }) {
  const n = st.s === "ok" ? st.h.days.length : 0
  return (
    <div role="region" aria-label="Arrivées et départs" className="pi-carte pi-bloc">
      <Titre icone="trajet" fin={<Duree days={days} setDays={setDays} label="Durée des passages" />} info={
        <Info titre="Arrivées et départs" label="Comment lire ces passages">
          <p>Total des passages entre cette chaîne et chaque chaîne suivie, sur la durée choisie. Une même personne revenue plusieurs jours compte plusieurs fois.</p>
          <p><b>« avec raid »</b> : un raid a eu lieu sur ce trajet ; on ne sait pas quels passages en viennent.</p>
        </Info>
      }>Arrivées et départs</Titre>
      {etat(st, "des passages") ?? (st.s === "ok" && (
        <>
          <div className="pi-c2">
            <Routes titre="Où vont ses viewers" rows={st.h.out} vide="Aucun départ vers une autre chaîne suivie." />
            <Routes titre="D’où ils viennent" rows={st.h.in} vide="Aucune arrivée depuis une autre chaîne suivie." />
          </div>
          <p className="pi-note">{n} {pluriel(n, "journée agrégée", "journées agrégées")}. En passages : une même personne revenue plusieurs jours compte plusieurs fois.</p>
        </>
      ))}
    </div>
  )
}
