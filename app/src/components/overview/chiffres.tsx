// Vue d'ensemble → les quatre chiffres clés, au-dessus des onglets, et la plage qu'ils couvrent. Ce que Twitch annonce (pic de viewers
// simultanés) et ce que le chat montre (viewers actifs) restent dans deux plateaux séparés, jamais présentés comme équivalents
// (CALCULS.md). Chiffres : activityData() et renderOverview() dans legacy.js, ou les résumés quotidiens (overview.tsx).
import type { ReactNode } from "react"
import { fmt, pct } from "@/lib/format"
import { Avis, Info, Jauge, nb } from "@/playful/briques"
import { useImages, type NomObjet } from "@/playful/images"
import { MiniBarres, MiniCourbe } from "@/playful/mini"
import { atTime, dayOnly, dayTime, longDay, span } from "./dates"
import type { Jours, Mesure } from "./jours"
import { PAS_DIT } from "@/lib/periodes"
import type { ActivityData, Kpi, PeriodInfo } from "@/legacy/bridge"

/** Les jours que couvre le détail : « vendredi 27 novembre » ou « du 23 au 27 novembre ». */
const detailDays = (from: number, to: number) => (dayOnly(from) === dayOnly(to) ? longDay(to) : `du ${span(from, to)}`)

/** « Aujourd’hui · vendredi 27 novembre, jusqu’à 21 h 40 » ou « Tout · du 23 au 27 novembre ». rolled : les chiffres viennent des
 *  résumés quotidiens et suivent la période demandée ; celui qui commence plus tard l'écrit sous sa valeur. */
function titre(a: ActivityData, p: PeriodInfo | undefined, rolled: boolean) {
  if (!p) return "Activité sur la période"
  const plage = p.asked ?? p.range
  if (rolled) return `${p.label} · ${plage[0].toLowerCase()}${plage.slice(1)}`
  if (a.from == null || a.to == null) return `${p.label} · pas encore de relevé`
  if (p.key === "today") return `Aujourd’hui · ${longDay(a.to)}, ${a.partial ? `de ${atTime(a.from)} à` : "jusqu’à"} ${atTime(a.to)}`
  return `${p.label} · ${detailDays(a.from, a.to)}`
}

/** D'où viennent le pic et les chaînes passées en live : des résumés, du détail, ou de l'un et de l'autre. */
function Sources({ a }: { a: ActivityData }) {
  const depuis = (s?: string) => (s ? ` (${s})` : "")
  const pic = <>Le pic{depuis(a.peakSince)}</>, lives = <>les chaînes passées en live{depuis(a.livedSince)}</>
  if (a.rolled && a.livedRolled) return <>{pic} et {lives} viennent des résumés quotidiens, plus aujourd’hui. </>
  if (a.rolled) return <>{pic} vient des résumés quotidiens, plus aujourd’hui ; les chaînes passées en live, des relevés détaillés. </>
  return <>Les chaînes passées en live{depuis(a.livedSince)} viennent des résumés quotidiens, plus aujourd’hui ; le pic, des relevés détaillés. </>
}

/** À côté des onglets : la plage couverte, le badge « Données incomplètes » et le détail des sources. */
export function Plage({ a, period, hasApi, rolled }: { a: ActivityData; period: PeriodInfo | undefined; hasApi: boolean; rolled: boolean }) {
  const terminees = period && period.key !== "today" ? (period.days ?? 0) - 1 : 0
  const jours = terminees > 0 ? `${period!.label} : ${terminees} ${terminees > 1 ? "journées terminées" : "journée terminée"} + aujourd’hui.` : ""
  return (
    <div className="pi-sous">
      <p>{nb(titre(a, period, rolled))}</p>
      <Info titre="Ce que couvrent ces chiffres" label="Ce que couvrent ces chiffres">
        {rolled ? (
          <>
            <p>
              {a.rolled && a.livedRolled ? (
                <><Sources a={a} />Le pic des journées passées porte sur les chaînes suivies à ce moment-là.</>
              ) : a.rolled || a.livedRolled ? (
                <><Sources a={a} />Le pic des journées passées porte sur les chaînes suivies à ce moment-là. Tout bloc sans résumé vient des relevés détaillés, gardés quelques jours.</>
              ) : a.from == null || a.to == null ? (
                <>Aucun relevé détaillé sur cette période pour le pic et les chaînes passées en live.</>
              ) : a.partial ? (
                <>Les relevés détaillés ne remontent qu’au <b>{dayTime(a.from)}</b> : le pic et les chaînes passées en live ne couvrent pas les {a.asked} jours demandés.</>
              ) : (
                <>Le pic et les chaînes passées en live viennent des relevés détaillés : <b>{detailDays(a.from, a.to)}</b>. Tout bloc sans résumé aussi.</>
              )}
            </p>
            <p>Les viewers actifs uniques et les messages viennent des résumés quotidiens, aux dates écrites sous chacun ; les abonnements aussi, sur les chaînes suivies. Les uniques et les messages portent sur <b>tout le réseau collecté</b>, chaînes retirées comprises ; seuls les messages d’aujourd’hui se limitent aux chaînes suivies.</p>
          </>
        ) : (
          <p>{a.from == null || a.to == null ? "Aucun relevé détaillé sur cette période." : <>Tous ces chiffres viennent des relevés détaillés : <b>{period?.key === "today" ? `${longDay(a.to)}, de ${atTime(a.from)} à ${atTime(a.to)}` : detailDays(a.from, a.to)}</b>.</>}</p>
        )}
        {jours && <p>{jours}</p>}
        <p><b>Sur Twitch</b> : le pic est le plus haut total annoncé au même moment sur toutes tes chaînes ; quelqu’un qui regarde deux lives compte deux fois.</p>
        <p><b>Dans le chat</b> : des personnes distinctes qui ont écrit au moins un message. Les deux ne mesurent pas la même chose : ne les divise pas l’un par l’autre.</p>
      </Info>
      {/* des résumés portent le pic et les chaînes passées en live : le détail plus court ne manque alors à rien */}
      {(!hasApi || (a.from == null && !a.rolled) || (a.partial && !(rolled && a.rolled && a.livedRolled))) && <span className="pi-pastille">Données incomplètes</span>}
    </div>
  )
}

export function Chiffre({ objet, titre, indice, valeur, pastille, children }: { objet: NomObjet; titre: ReactNode; indice?: string; valeur: string | null; pastille?: string; children?: ReactNode }) {
  const images = useImages()
  const v = valeur == null ? "—" : nb(valeur), vide = v === "—" || v === "…"
  return (
    <article className="pi-kpi">
      <div className="pi-l1">
        <span className="pi-obj" data-o={objet}><img src={images[objet]} alt="" /></span>
        <div><h3>{titre}</h3>{indice && <p className="pi-hint">{nb(indice)}</p>}</div>
      </div>
      <div className="pi-l2">
        <span className="pi-val" data-vide={vide ? "" : undefined} data-long={v.length > 8 ? "" : undefined}>{v}</span>
        {pastille && !vide && <span className="pi-pastille">{pastille}</span>}
      </div>
      {children}
    </article>
  )
}

export function Chiffres({ a, kpis, period, hasApi, rolled, jours }: { a: ActivityData; kpis: Kpi[]; period: PeriodInfo | undefined; hasApi: boolean; /** les chiffres « dans le chat » viennent des résumés quotidiens */ rolled: boolean; jours: Jours | null }) {
  const today = period?.key === "today", [actifs, multi, msgs] = kpis
  const cols = jours?.st.s === "loading" ? [] : jours?.cols ?? [], pas = jours?.pas ?? "heure"
  // les mini-barres suivent la période au même pas que le bloc d'évolution de Radar ; la légende dit ce que vaut une barre
  const barres = (m: Mesure) => cols.map((c) => ({ d: c.k, today: c.today, v: c[m], nom: c.long + (c.current ? ", en cours" : "") }))
  const moyenne = pas === "semaine" || pas === "mois", parQuoi = PAS_DIT[pas]
  const legende = { peak: moyenne ? `pic, ${parQuoi}` : parQuoi, actives: pas === "heure" ? "arrivées, heure par heure" : moyenne ? `par jour, ${parQuoi}` : parQuoi, msgs: moyenne ? `par jour, ${parQuoi}` : parQuoi }
  const pic = a.peak == null || a.peakAt == null
    ? hasApi ? "aucun relevé de viewers sur la période" : "demande l’API Twitch"
    : `${today ? "à" : "le"} ${today ? atTime(a.peakAt) : dayTime(a.peakAt)} · toutes tes chaînes`
  const part = multi.part ?? null
  return (
    <>
      <div className="pi-kpis" role="region" aria-label="Activité">
        <div className="pi-bac" role="group" aria-label="Sur Twitch, nombre annoncé">
          <p className="pi-src"><i className="pi-pt" style={{ background: "var(--pi-twitch)" }} />Sur Twitch · nombre annoncé</p>
          <Chiffre objet="tv" titre="Pic de viewers simultanés" indice={pic} valeur={a.peak != null ? fmt(a.peak) : null}><MiniBarres cols={barres("peak")} label="Pic de viewers" legende={legende.peak} /></Chiffre>
        </div>
        <div className="pi-bac" role="group" aria-label="Dans le chat, viewers actifs">
          <p className="pi-src"><i className="pi-pt" style={{ background: "var(--pi-chat)" }} />Dans le chat · viewers actifs</p>
          <div className="pi-trio">
            <Chiffre objet="beans" titre="Viewers actifs uniques" indice={rolled ? actifs.hint : "au moins un message écrit"} valeur={actifs.value}><MiniBarres cols={barres("actives")} label={pas === "heure" ? "Viewers actifs, comptés à leur premier message du jour" : moyenne ? "Viewers actifs par jour, en moyenne" : "Viewers actifs"} legende={legende.actives} /></Chiffre>
            <Chiffre objet="bulle" titre="Messages" indice={rolled ? msgs.hint : "dans le chat"} valeur={msgs.value} pastille={rolled ? undefined : "au total"}>
              {msgs.trend && msgs.trend.length > 1
                ? <><MiniCourbe pts={msgs.trend} label={msgs.trendLabel ?? ""} /><p className="pi-leg">{msgs.trendLabel}</p></>
                : <MiniBarres cols={barres("msgs")} label={moyenne ? "Messages par jour, en moyenne" : "Messages"} legende={legende.msgs} />}
            </Chiffre>
            <Chiffre objet="anneaux" titre={<a href="#" data-goto="audiences" data-part="haut" title="Voir le détail dans Audiences">Actifs dans 2 chats ou plus</a>} indice={rolled ? multi.hint : "sur plusieurs chaînes suivies"} valeur={multi.value} pastille={part != null ? `${nb(pct(part, "max1"))} du total` : undefined}>
              <div style={{ marginTop: "auto" }}>
                <Jauge or part={part ?? 0} vide={part == null} />
                <p className="pi-leg">{part != null ? `sur ${nb(multi.base ?? actifs.value)} viewers actifs` : "pas de part sur cette période"}</p>
              </div>
            </Chiffre>
          </div>
        </div>
      </div>
      {!rolled && a.partial && a.from != null && a.to != null && (
        <Avis>
          Les relevés détaillés ne remontent qu’au <b>{dayTime(a.from)}</b>
          {a.asked != null && a.asked > 1 ? <> : ces chiffres ne couvrent pas les {a.asked} jours demandés. Le graphique d’évolution, dans Radar, remonte plus loin.</> : <> : ces chiffres ne couvrent pas toute la journée.</>}
        </Avis>
      )}
      {a.gapMs > 0 && (
        <Avis>Le collecteur n’a rien écouté pendant <b>{duree(a.gapMs)}</b> {rolled ? "sur la plage des relevés détaillés" : "sur cette période"} : le pic a pu être manqué, et les totaux sont plus bas que la réalité.</Avis>
      )}
    </>
  )
}

function duree(ms: number) {
  const m = Math.round(ms / 60000)
  if (m < 60) return `${m} min`
  if (m < 48 * 60) return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`
  return `${Math.round(m / 1440)} jours`
}
