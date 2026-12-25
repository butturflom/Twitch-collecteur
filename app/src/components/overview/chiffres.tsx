// Vue d'ensemble → les quatre chiffres clés, au-dessus des onglets, et la plage qu'ils couvrent. Ce que Twitch annonce (pic de viewers
// simultanés) et ce que le chat montre (viewers actifs) restent dans deux plateaux séparés, jamais présentés comme équivalents
// (CALCULS.md). Chiffres : activityData() et renderOverview() dans legacy.js, ou les résumés quotidiens (overview.tsx).
import { useId, type ReactNode } from "react"
import { fmt, pct } from "@/lib/format"
import { dayLbl } from "@/lib/time"
import { Avis, doux, Info, Jauge, nb, Tube, useCadre } from "@/playful/briques"
import { useImages, type NomObjet } from "@/playful/images"
import { atTime, dayOnly, dayTime, longDay, span } from "./dates"
import { noon, type Day, type Jours, type Mesure } from "./jours"
import type { ActivityData, Kpi, PeriodInfo } from "@/legacy/bridge"

/** Les jours que couvre le détail : « vendredi 27 novembre » ou « du 23 au 27 novembre ». */
const detailDays = (from: number, to: number) => (dayOnly(from) === dayOnly(to) ? longDay(to) : `du ${span(from, to)}`)

/** « Aujourd’hui · vendredi 27 novembre, jusqu’à 21 h 40 » ou « Tout · du 23 au 27 novembre ». rolled : une partie des chiffres vient
 *  des résumés quotidiens, le texte ne peut donc pas porter une seule plage. */
function titre(a: ActivityData, p: PeriodInfo | undefined, rolled: boolean) {
  if (!p) return "Activité sur la période"
  if (rolled) return `${p.label} · la plage dépend du chiffre`
  if (a.from == null || a.to == null) return `${p.label} · pas encore de relevé`
  if (p.key === "today") return `Aujourd’hui · ${longDay(a.to)}, ${a.partial ? `de ${atTime(a.from)} à` : "jusqu’à"} ${atTime(a.to)}`
  return `${p.label} · ${detailDays(a.from, a.to)}`
}

/** À côté des onglets : la plage couverte, le badge « Données incomplètes » et le détail des sources. */
export function Plage({ a, period, hasApi, rolled }: { a: ActivityData; period: PeriodInfo | undefined; hasApi: boolean; rolled: boolean }) {
  const jours = period && (period.key === "7d" || period.key === "30d") ? `${period.label} : ${period.key === "7d" ? 6 : 29} journées terminées + aujourd’hui.` : ""
  return (
    <div className="pi-sous">
      <p>{nb(titre(a, period, rolled))}</p>
      <Info titre="Ce que couvrent ces chiffres" label="Ce que couvrent ces chiffres">
        {rolled ? (
          <>
            <p>
              {a.from == null || a.to == null ? (
                <>Aucun relevé détaillé sur cette période pour le pic et les chaînes passées en live.</>
              ) : a.partial ? (
                <>Les relevés détaillés ne remontent qu’au <b>{dayTime(a.from)}</b> : le pic et les chaînes passées en live ne couvrent pas les {a.asked} jours demandés.</>
              ) : (
                <>Le pic et les chaînes passées en live viennent des relevés détaillés : <b>{detailDays(a.from, a.to)}</b>. Les courbes et tout bloc sans résumé aussi.</>
              )}
            </p>
            <p>Les viewers actifs uniques et les messages viennent des résumés quotidiens, aux dates écrites sous chacun. Ils portent sur <b>tout le réseau collecté, sans filtre de langue</b>, chaînes retirées comprises ; seuls les messages d’aujourd’hui se limitent aux chaînes suivies.</p>
          </>
        ) : (
          <p>{a.from == null || a.to == null ? "Aucun relevé détaillé sur cette période." : <>Tous ces chiffres viennent des relevés détaillés : <b>{period?.key === "today" ? `${longDay(a.to)}, de ${atTime(a.from)} à ${atTime(a.to)}` : detailDays(a.from, a.to)}</b>.</>}</p>
        )}
        {jours && <p>{jours}</p>}
        <p><b>Sur Twitch</b> : le pic est le plus haut total annoncé au même moment sur {a.filtered ? "les chaînes affichées" : "toutes tes chaînes"} ; quelqu’un qui regarde deux lives compte deux fois.</p>
        <p><b>Dans le chat</b> : des personnes distinctes qui ont écrit au moins un message. Les deux ne mesurent pas la même chose : ne les divise pas l’un par l’autre.</p>
      </Info>
      {(!hasApi || a.from == null || a.partial) && <span className="pi-pastille">Données incomplètes</span>}
    </div>
  )
}

/** Mini-barres des dernières journées (30 au plus). Aujourd'hui, pas fini, est hachuré ; une journée sans chiffre garde un socle. */
function MiniBarres({ cols, m, label }: { cols: Day[]; m: Mesure; label: string }) {
  const id = useId()
  const [ref, { w, h, u }] = useCadre()
  const vues = cols.slice(-30), n = vues.length, max = Math.max(0, ...vues.map((c) => c[m] ?? 0))
  const pas = w / n, l = Math.min(pas * 0.62, 1.7 * u), dit = (c: Day) => `${c.today ? "aujourd’hui" : dayLbl(noon(c.d))} : ${c[m] == null ? "pas de chiffre" : fmt(c[m]!)}`
  return (
    <div className="pi-viz" ref={ref}>
      {w > 0 && max > 0 && (
        <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`${label}, ${n > 1 ? `${n} dernières journées` : "aujourd’hui"}`}>
          <defs>
            <linearGradient id={id + "b"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--pi-barre-haut)" /><stop offset="1" stopColor="var(--pi-barre-bas)" /></linearGradient>
            <pattern id={id + "h"} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="var(--pi-hachure-fond)" /><rect width="3.4" height="7" fill="var(--pi-hachure-trait)" /></pattern>
          </defs>
          {vues.map((c, i) => {
            const x = pas * i + (pas - l) / 2, v = c[m]
            if (v == null) return <rect key={c.d} x={x} y={h - 0.42 * u} width={l} height={0.42 * u} rx={Math.min(0.21 * u, l / 2)} fill="var(--pi-piste)"><title>{dit(c)}</title></rect>
            const b = Math.max(0.5 * u, (v / max) * h * 0.98), large = l > 0.9 * u && b > 0.8 * u
            return (
              <g key={c.d}>
                <rect x={x} y={h - b} width={l} height={b} rx={Math.min(0.42 * u, l / 2, b / 2)} fill={`url(#${id}${c.today ? "h" : "b"})`}><title>{dit(c)}</title></rect>
                {!c.today && large && <rect x={x + 0.22 * u} y={h - b + 0.2 * u} width={l - 0.44 * u} height={0.16 * u} rx={0.08 * u} fill="#fff" opacity=".5" pointerEvents="none" />}
              </g>
            )
          })}
        </svg>
      )}
    </div>
  )
}

/** Mini-courbe des messages, par heure ou par jour (msgTrend dans legacy.js). */
function MiniCourbe({ pts, label }: { pts: number[]; label: string }) {
  const id = useId()
  const [ref, { w, h, u }] = useCadre()
  const max = Math.max(1, ...pts), P = pts.map((v, i): [number, number] => [4 + (i * (w - 9)) / (pts.length - 1), h - 3 - (v / max) * (h - 8)])
  const d = pts.length > 24 ? "M" + P.map((p) => p.join(" ")).join("L") : doux(P, 0.08)
  return (
    <div className="pi-viz" data-courbe="" ref={ref}>
      {w > 0 && (
        <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Messages, ${label}`}>
          <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--pi-tube)" stopOpacity=".42" /><stop offset="1" stopColor="var(--pi-tube)" stopOpacity=".04" /></linearGradient></defs>
          <path d={`${d}L${P.at(-1)![0]} ${h}L${P[0][0]} ${h}Z`} fill={`url(#${id})`} />
          <Tube d={d} l={0.26 * u} />
        </svg>
      )}
    </div>
  )
}

function Chiffre({ objet, titre, indice, valeur, pastille, children }: { objet: NomObjet; titre: ReactNode; indice?: string; valeur: string | null; pastille?: string; children?: ReactNode }) {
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
  const cols = jours?.st.s === "loading" ? [] : jours?.info.cols ?? []
  const pic = a.peak == null || a.peakAt == null
    ? hasApi ? "aucun relevé de viewers sur la période" : "demande l’API Twitch"
    : `${today ? "à" : "le"} ${today ? atTime(a.peakAt) : dayTime(a.peakAt)} · ${a.filtered ? "chaînes affichées" : "toutes tes chaînes"}`
  const part = multi.part ?? null
  return (
    <>
      <div className="pi-kpis" role="region" aria-label="Activité">
        <div className="pi-bac" role="group" aria-label="Sur Twitch, nombre annoncé">
          <p className="pi-src"><i className="pi-pt" style={{ background: "var(--pi-twitch)" }} />Sur Twitch · nombre annoncé</p>
          <Chiffre objet="tv" titre="Pic de viewers simultanés" indice={pic} valeur={a.peak != null ? fmt(a.peak) : null}><MiniBarres cols={cols} m="peak" label="Pic de viewers" /></Chiffre>
        </div>
        <div className="pi-bac" role="group" aria-label="Dans le chat, viewers actifs">
          <p className="pi-src"><i className="pi-pt" style={{ background: "var(--pi-chat)" }} />Dans le chat · viewers actifs</p>
          <div className="pi-trio">
            <Chiffre objet="beans" titre="Viewers actifs uniques" indice={rolled ? actifs.hint : "au moins un message écrit"} valeur={actifs.value}><MiniBarres cols={cols} m="actives" label="Viewers actifs" /></Chiffre>
            <Chiffre objet="bulle" titre="Messages" indice={rolled ? msgs.hint : "dans le chat"} valeur={msgs.value} pastille={rolled ? undefined : "au total"}>
              {msgs.trend && msgs.trend.length > 1
                ? <><MiniCourbe pts={msgs.trend} label={msgs.trendLabel ?? ""} /><p className="pi-leg">{msgs.trendLabel}</p></>
                : <MiniBarres cols={cols} m="msgs" label="Messages" />}
            </Chiffre>
            <Chiffre objet="anneaux" titre={<a href="#" data-goto="audiences" data-part="haut" title="Voir le détail dans Audiences">Actifs dans 2 chats ou plus</a>} indice={rolled ? multi.hint : "sur plusieurs chaînes suivies"} valeur={multi.value} pastille={part != null ? `${nb(pct(part, "max1"))} du total` : undefined}>
              <div style={{ marginTop: "auto" }}>
                <Jauge or part={part ?? 0} vide={part == null} />
                <p className="pi-leg">{part != null ? `sur ${nb(actifs.value)} viewers actifs` : "pas de part sur cette période"}</p>
              </div>
            </Chiffre>
          </div>
        </div>
      </div>
      {!rolled && a.partial && a.from != null && a.to != null && (
        <Avis>
          Les relevés détaillés ne remontent qu’au <b>{dayTime(a.from)}</b>
          {a.asked != null && a.asked > 1 ? <> : ces chiffres ne couvrent pas les {a.asked} jours demandés. Le jour par jour, dans Radar, remonte plus loin.</> : <> : ces chiffres ne couvrent pas toute la journée.</>}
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
