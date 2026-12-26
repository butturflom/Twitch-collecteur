// « Par chaîne » → Voisinage : la chaîne au centre, ses voisines autour (plus près = plus de viewers actifs en commun) ; à côté, les mêmes
// recoupements en chiffres ; dessous, les chaînes juste au-dessus d'elle en taille : le chemin de croissance. Les tailles sont les viewers
// actifs uniques sur 30 jours (rollups, fonction SQL period_reach, lue par lots de 30 : lib/reach.ts). Sans elles, le dessin garde les
// voisines, toutes de la même taille, et le classement est remplacé par une phrase.
import { useEffect, useMemo, useState } from "react"
import { fmt, fmt1, pct } from "@/lib/format"
import { chanSizes, type ChanSizes } from "@/lib/reach"
import { bySize, rankOf } from "@/lib/universe"
import { Avis, Info, Jauge, nb, pluriel, Titre, useCadre } from "@/playful/briques"
import { Planete } from "@/playful/planete"
import { Lecture, Nom, Rangs } from "./listes"
import type { ChannelData, Who } from "@/legacy/bridge"

const MAX_NEAR = 6
/** Viewers actifs de la chaîne en dessous desquels un pourcentage « écrivent aussi chez » ne dit rien : 1 viewer sur 6 donne 17 %.
 *  Sous ce seuil on montre seulement le nombre de viewers. */
export const ALSO_BASE_MIN = 30
const f = (n: number) => nb(fmt(n))
/** Une moyenne par jour : une décimale sous 10. */
const parJour = (n: number) => nb(n < 10 ? fmt1(n) : fmt(n))

/* ---------- le dessin ---------- */
/** Directions des six voisines, de la plus proche à la plus lointaine : en alternance autour du centre, pour que les noms ne se touchent pas. */
const ANGLES = [-16, 196, 38, 142, 298, 246]
const DEBUT = 0.55 // la plus proche, en part du grand tour

function Orbites({ ch, near, sizes, showShare }: { ch: ChannelData["ch"]; near: ChannelData["also"]; sizes: Map<string, number> | null; showShare: boolean }) {
  const [ref, { w, h, u }] = useCadre()
  const etroit = w < 30 * u // téléphone : noms sans pourcentage (ils sont dans la liste)
  const max = Math.max(...near.map((a) => a.share), 0.0001), grand = Math.max(sizes?.get(ch.c) ?? 0, ...near.map((a) => sizes?.get(a.c) ?? 0), 1)
  const taille = (c: string) => (sizes ? 3 + 3.1 * Math.sqrt((sizes.get(c) ?? 0) / grand) : 4.6) * u * (etroit ? 0.8 : 1)
  const cx = w / 2, cy = h / 2 - 0.4 * u, ry = h / 2 - 2.5 * u, rx = Math.min(w / 2 - (etroit ? 3 : 4.6) * u, ry * 2.15)
  const astres = near.map((a, i) => {
    const t = (ANGLES[i] * Math.PI) / 180, k = DEBUT + (1 - a.share / max) * (1 - DEBUT)
    return { a, x: cx + rx * k * Math.cos(t), y: cy + ry * k * Math.sin(t) }
  })
  const Astre = ({ who, x, y, d, part }: { who: Who; x: number; y: number; d: number; part?: number }) => (
    <div className="pi-corps" data-centre={part == null ? "" : undefined} style={{ left: x, top: y, width: d, height: d }}><Planete {...who} /><span>{who.c}{part != null && showShare && !etroit && <em>{nb(pct(part))}</em>}</span></div>
  )
  return (
    <div className="pi-orbites" ref={ref}>
      {w > 100 && (
        <>
          <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`${ch.c} au centre, entourée de ${near.map((a) => (showShare ? `${a.c} (${pct(a.share)})` : a.c)).join(", ")} : plus une chaîne est proche, plus elles ont de viewers actifs en commun.`}>
            {[DEBUT, 0.78, 1].map((k) => <ellipse key={k} cx={cx} cy={cy} rx={rx * k} ry={ry * k} strokeDasharray={k === 1 ? undefined : "3 6"} />)}
            {astres.map(({ a, x, y }) => <line key={a.c} x1={cx} y1={cy} x2={x} y2={y} strokeWidth={1.5 + 0.42 * u * (a.share / max)} />)}
          </svg>
          <Astre who={ch} x={cx} y={cy} d={taille(ch.c) * 1.12} />
          {[...astres].sort((p, q) => p.y - q.y).map(({ a, x, y }) => <Astre key={a.c} who={a} x={x} y={y} d={taille(a.c) * 0.82} part={a.share} />)}
        </>
      )}
    </div>
  )
}

/* ---------- les mêmes recoupements, en chiffres ---------- */
function Aussi({ d }: { d: ChannelData }) {
  // periode : communs « le même jour », additionnés jour par jour ; on montre la part et le nombre moyen par jour
  const n = d.also.length, peu = d.alsoBase < ALSO_BASE_MIN, periode = d.alsoDays != null
  const actifs = `${f(d.alsoBase)} ${pluriel(d.alsoBase, "viewer actif", "viewers actifs")}`
  const max = Math.max(...d.also.map((a) => (peu ? a.n : a.share)), 0.0001)
  return (
    <div role="region" aria-label="Ses viewers actifs écrivent aussi chez" className="pi-carte pi-bloc">
      <Titre couvert="pres" depuis={d.alsoLabel} icone="bulle" fin={n > 0 && <span className="pi-unite">{fmt(n)} {pluriel(n, "chaîne")}</span>}>Ses viewers actifs écrivent aussi chez</Titre>
      {n ? (
        <>
          <Rangs label="Chaînes où ses viewers actifs écrivent aussi" peu={n < 5} rows={d.also.map((a) => {
            const nombre = periode ? <>{parJour(a.perDay ?? 0)} par jour</> : <>{f(a.n)}</>
            return { who: a, part: (peu ? a.n : a.share) / max, valeur: peu ? <><b>{periode ? parJour(a.perDay ?? 0) : f(a.n)}</b> {periode ? "par jour" : pluriel(a.n, "viewer")}</> : <><b>{nb(pct(a.share))}</b> · {nombre}</> }
          })} />
          {/* change la lecture des chiffres : reste visible */}
          <p className="pi-note">{peu ? <>Échantillon trop petit ({periode ? <>{f(d.alsoBase)} viewers actifs comptés jour par jour</> : actifs}, {ALSO_BASE_MIN} minimum) : nombres seulement{periode ? ", en moyenne par jour" : ""}, sans pourcentage.</>
            : periode ? <>Part de ses viewers actifs d’une journée qui écrivent aussi dans l’autre chat le même jour, en moyenne, puis leur nombre par jour.</>
            : <>Part de ses {actifs} qui écrivent aussi dans l’autre chat, puis leur nombre.</>}</p>
        </>
      ) : <p className="pi-expl">Aucun viewer actif en commun pour l’instant. Ça apparaît en cumulant plusieurs jours d’écoute.</p>}
    </div>
  )
}

/* ---------- chemin de croissance ---------- */
type Tailles = { s: "loading" } | { s: "error" } | { s: "ok"; r: ChanSizes | null }

/** Tailles des chaînes suivies sur 30 jours, relues quand la liste change. plage : ce que ces 30 jours couvrent vraiment. */
export function useTailles(list: ChannelData["list"]) {
  const [st, setSt] = useState<Tailles>({ s: "loading" })
  const key = list.map((x) => x.c).sort().join(",") // l'ordre suit le direct : seul un changement de liste relance la lecture
  useEffect(() => {
    let live = true
    const lire = window.periodReach
    if (!lire) return setSt({ s: "ok", r: null })
    setSt({ s: "loading" })
    chanSizes(lire, list.map((x) => x.c), 30).then((r) => live && setSt({ s: "ok", r }), () => live && setSt({ s: "error" }))
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` résume `list`
  }, [key])
  const reach = st.s === "ok" ? st.r : null
  const sized = useMemo(() => bySize(reach, list.map((x) => x.c)), [reach, list])
  const jours = reach?.days ?? 0, plage = jours > 0 && jours < 30 ? `sur les ${jours} ${pluriel(jours, "journée connue", "journées connues")} des 30 derniers jours` : "sur les 30 derniers jours"
  return { st, sized, plage, sizes: useMemo(() => (sized.length ? new Map(sized.map((x) => [x.c, x.n])) : null), [sized]) }
}

export function Croissance({ d, t }: { d: ChannelData; t: ReturnType<typeof useTailles> }) {
  const { st, sized, plage } = t, { ch, also, alsoBase } = d, periode = d.alsoDays != null
  const rank = rankOf(sized, ch.c), mine = rank < 0 ? 0 : sized[rank].n
  const above = rank > 0 ? sized.slice(Math.max(0, rank - 3), rank) : []
  const byC = new Map<string, Who>([...d.list, ...also].map((x) => [x.c, x])), haut = above[0]?.n ?? mine
  const commun = (c: string) => {
    const a = also.find((x) => x.c === c)
    const memeJour = periode ? " le même jour" : ""
    return !a ? "aucun recoupement mesuré" : alsoBase >= ALSO_BASE_MIN ? `${pct(a.share)} de ses viewers actifs y écrivent aussi${memeJour}`
      : periode ? `${parJour(a.perDay ?? 0)} par jour y écrivent aussi` : `${fmt(a.n)} ${pluriel(a.n, "viewer y écrit", "viewers y écrivent")} aussi`
  }
  return (
    <div role="region" aria-label="Chemin de croissance" className="pi-carte pi-bloc">
      <Titre icone="monte" info={
        <Info titre="Chemin de croissance" label="Comment lire ce classement">
          <p>Les chaînes suivies juste au-dessus en taille : la distance à franchir. Les tailles sont des estimations de viewers actifs uniques {plage}, à ± 2,3 % en général ; elles ne suivent pas la période choisie.</p>
          <p>Le classement apparaît quand des journées sont agrégées dans la base, chaque nuit.</p>
        </Info>
      }>Chemin de croissance</Titre>
      {st.s === "loading" ? <Lecture>Lecture des tailles des chaînes…</Lecture>
        : st.s === "error" ? <Avis erreur><b>Les tailles des chaînes n’ont pas pu être lues en entier.</b> Aucun classement n’est affiché.</Avis>
        : rank < 0 ? <p className="pi-expl">Le classement apparaît quand des journées sont agrégées dans la base (les agrégats se calculent chaque nuit).</p>
        : (
          <>
            <p className="pi-rang-n"><b>n°&nbsp;{rank + 1}</b><span>sur {fmt(sized.length)} chaînes suivies, avec ≈&nbsp;<strong>{f(mine)}</strong> viewers actifs uniques {plage}</span></p>
            {above.length ? (
              <ul className="pi-cro" data-peu={above.length < 3 ? "" : undefined}>
                {[...above, sized[rank]].map((x) => {
                  const moi = x.c === ch.c, w = moi ? ch : byC.get(x.c)
                  return (
                    <li key={x.c} data-moi={moi ? "" : undefined}>
                      {w && <Planete {...w} />}
                      <div>
                        <p><span className="pi-rgs-n">{moi ? <b>{x.c}</b> : <Nom c={x.c} />}</span><span className="pi-rgs-v"><b>≈&nbsp;{f(x.n)}</b></span></p>
                        <Jauge part={x.n / haut} />
                        <small>{moi ? "la chaîne affichée" : <>×{(x.n / mine).toFixed(1).replace(".", ",")} son audience · {nb(commun(x.c))}</>}</small>
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : <p className="pi-expl">C’est la plus grande des chaînes suivies : personne au-dessus à rattraper.</p>}
          </>
        )}
    </div>
  )
}

/** Ses voisines, en dessin et en chiffres. Sans voisine, la liste seule : elle dit déjà qu'il n'y a rien à montrer. */
export function Voisines({ d, sizes, plage }: { d: ChannelData; sizes: Map<string, number> | null; plage: string }) {
  const near = d.also.slice(0, MAX_NEAR)
  return (
    <div className="pi-r2 pi-uni" data-seul={near.length ? undefined : ""}>
      {near.length > 0 && (
        <div role="region" aria-label="Ses voisines" className="pi-carte pi-bloc">
          <Titre couvert="pres" depuis={d.alsoLabel} icone="planete" info={
            <Info titre="Ses voisines" label="Comment lire ce dessin">
              <p>Plus une voisine est proche du centre, plus elle a de <b>viewers actifs en commun</b> avec cette chaîne{d.alsoDays != null ? " le même jour, sur la période choisie" : ""}. {sizes ? `La taille des planètes suit les viewers actifs uniques ${plage}.` : "Les planètes ont toutes la même taille : les viewers actifs uniques sur 30 jours ne sont pas encore connus."}</p>
              <p>Six voisines au plus sont dessinées ; la liste à côté donne les mêmes recoupements en chiffres.</p>
            </Info>
          } fin={<span className="pi-unite">plus près, plus de viewers en commun</span>}>Ses voisines</Titre>
          <Orbites ch={d.ch} near={near} sizes={sizes} showShare={d.alsoBase >= ALSO_BASE_MIN} />
        </div>
      )}
      <Aussi d={d} />
    </div>
  )
}
