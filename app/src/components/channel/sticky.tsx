// « Par chaîne » → Historique → Fidélité du chat (le « Sticky-Factor » du plan V2), sur les journées terminées de la période (« Aujourd'hui » :
// les 7 dernières) : sur 100, la part des personnes-jours de viewers actifs
// (une personne qui écrit 3 jours compte 3 fois : la fonction SQL additionne les jours) qui n'ont écrit chez aucune autre chaîne suivie
// juste après (moins de 3 h), lue dans les rollups quotidiens (fonction SQL channel_stickiness, voir schema.sql). Les seuils fixes du plan (vert au-dessus de 70, rouge sous 40) donneraient vert à toutes les chaînes : le 24/11, le
// minimum observé sur 60 chaînes était 72. La chaîne est donc comparée à d'autres chaînes : de préférence les chaînes suivies de taille
// voisine (une petite chaîne n'a pas à se mesurer aux géants), sinon le quart haut et bas de tout le réseau suivi.
import { useEffect, useState, type ReactNode } from "react"
import { fmt } from "@/lib/format"
import { PAS_DIT, parTranche, tranches } from "@/lib/periodes"
import { chanSizes } from "@/lib/reach"
import { bySize, peersOf, quartiles } from "@/lib/universe"
import { Info, LienReglages, nb } from "@/playful/briques"
import { useImages } from "@/playful/images"
import { MiniCourbe } from "@/playful/mini"
import { Echec, Lecture } from "./listes"
import type { ChannelHist, ChannelSticky, StickyDay, StickyNet } from "@/legacy/bridge"

/** Personnes-jours de viewers actifs sur la période en dessous desquels le score n'est pas affiché : une poignée de personnes suffit à le
 *  faire bouger (5 viewers donnaient un « score sur 100 »). Somme sur les jours, pas un nombre de personnes distinctes. Même seuil que la fonction SQL channel_stickiness (`actives >= 200`, schema.sql). */
export const STICKY_MIN = 200
/** Nombre minimal de chaînes pour se comparer à elles. */
export const NET_MIN = 5
/** Chaînes de taille voisine interrogées. */
const PEERS = 8
/** Un jour avec moins de viewers actifs que cela est une journée incomplète : il ne compte pas dans la mini-courbe. */
const DAY_MIN = 30

type State = { s: "loading" } | { s: "none" } | { s: "error"; msg: string } | { s: "ok"; r: ChannelSticky }
type Tier = "good" | "mid" | "warn"
type Peers = { net: StickyNet; n: number }

/** Score sur 100 : part des personnes-jours de viewers actifs qui ne sont pas parties chez une autre chaîne suivie. null : personne d'actif. */
export const stickyScore = (leavers: number, actives: number) => (actives > 0 ? 100 * (1 - Math.min(1, leavers / actives)) : null)

/** Dans le quart des chaînes les plus fidèles, au milieu, ou dans le quart le moins fidèle. null : trop peu de chaînes pour comparer. */
export function stickyTier(score: number, net: StickyNet): Tier | null {
  if (net.n < NET_MIN || net.q1 == null || net.q3 == null) return null
  return score >= net.q3 ? "good" : score < net.q1 ? "warn" : "mid"
}

// La couleur dit un état (vert et ambre, dans playful.css) ; la phrase le dit aussi, la couleur ne porte rien seule.
const TIER: Record<Tier, string> = { good: "Parmi le quart le plus fidèle", mid: "Dans la moyenne", warn: "Parmi le quart le moins fidèle" }

/** La mini-courbe au pas de la période, journées trop petites écartées. */
function courbe(days: StickyDay[], pas: ChannelHist["pas"]): number[] {
  const l = days.filter((d) => d.actives >= DAY_MIN)
  const somme = (g: StickyDay[]) => stickyScore(g.reduce((s, d) => s + d.leavers, 0), g.reduce((s, d) => s + d.actives, 0)) ?? 0
  if (!l.length || pas === "heure" || pas === "jour") return l.map((d) => somme([d]))
  return parTranche(tranches(pas, l[0].d, l[l.length - 1].d), l, somme).filter((v): v is number => v != null)
}

/** Fidélité des chaînes suivies de taille voisine, lue chaîne par chaîne (même fonction SQL). null : pas assez de voisines mesurées.
 *  Rejette si les tailles ne sont pas lues en entier : des voisines tirées d'un classement partiel ne seraient pas les bonnes. */
async function peersNet(ch: string, chans: string[], days: number): Promise<Peers | null> {
  const fr = window.periodReach, fs = window.channelSticky
  if (!fr || !fs || chans.length < NET_MIN + 1) return null
  const sized = bySize(await chanSizes(fr, chans, 30), chans)
  const peers = peersOf(sized, ch, PEERS)
  const rows = await Promise.all(peers.map((p) => fs(p.c, days).catch(() => null)))
  const scores = rows.flatMap((r) => (r && r.actives >= STICKY_MIN ? [stickyScore(r.leavers, r.actives)!] : []))
  const q = quartiles(scores, NET_MIN)
  return q ? { n: scores.length, net: { n: scores.length, ...q } } : null
}

export function Sticky({ ch, hist, chans }: { ch: string; hist: ChannelHist; chans?: string[] }) {
  const days = hist.auj ? 7 : hist.days
  const [st, setSt] = useState<State>({ s: "loading" })
  const [peers, setPeers] = useState<Peers | null>(null)
  const [peersFailed, setPeersFailed] = useState(false)
  const key = [...(chans ?? [])].sort().join(",") // l'ordre suit le direct : seul un changement de liste relance la lecture

  useEffect(() => {
    let live = true
    setSt({ s: "loading" })
    setPeers(null)
    setPeersFailed(false)
    const f = window.channelSticky
    if (!f) return setSt({ s: "none" })
    f(ch, days).then(
      (r) => live && setSt(r ? { s: "ok", r } : { s: "none" }),
      (e) => live && setSt({ s: "error", msg: String(e?.message ?? e) })
    )
    // la comparaison aux voisines arrive après : elle n'empêche pas d'afficher le score
    if (chans?.length) peersNet(ch, chans, days).then((p) => live && setPeers(p), () => live && setPeersFailed(true))
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` résume `chans`
  }, [ch, days, key])

  // tous les hooks sont appelés plus haut : ces retours ne changent pas leur ordre
  if (st.s === "loading") return <Carte><Lecture>Lecture de la fidélité du chat…</Lecture></Carte>
  if (st.s === "none") return <Carte><p className="pi-expl">Demande une base Supabase à jour : relie la base dans <LienReglages />, ou rejoue schema.sql dans le SQL Editor.</p></Carte>
  if (st.s === "error") return <Carte><Echec titre="La fidélité du chat n’a pas pu être lue." msg={st.msg} /></Carte>

  const { r } = st
  const score = stickyScore(r.leavers, r.actives)
  if (score == null || r.actives < STICKY_MIN) {
    return <Carte indice="échantillon trop petit" valeur="—"><p className="pi-fid-t">{nb(`${fmt(r.actives)} viewers actifs additionnés jour par jour, ${fmt(STICKY_MIN)} minimum.`)}</p></Carte>
  }
  // référence : les chaînes de taille voisine si on les a mesurées, sinon tout le réseau suivi
  const ref = peers ? { net: peers.net, scope: "chaînes suivies de taille voisine" } : { net: r.net, scope: "chaînes suivies" }
  const tier = stickyTier(score, ref.net)
  const trend = courbe(r.days, hist.pas)

  return (
    <Carte valeur={String(Math.round(score))} indice={nb(`${Math.round(100 - score)} % écrivent chez une autre chaîne suivie moins de 3 h après${hist.auj ? " · 7 dernières journées terminées" : ""}`)} tier={tier} info={
      <Info titre="Fidélité du chat" label="Définition : fidélité du chat">
        <p>Sur 100, la part des viewers actifs de chaque journée qui n’ont écrit chez aucune autre chaîne suivie juste après (moins de 3 h). Ici, {Math.round(100 - score)} % l’ont fait.</p>
        <p>Journées terminées seulement, comme pour les chaînes de comparaison. Quelqu’un qui écrit 3 jours compte 3 fois. Un départ qui suit un raid compte aussi.{r.old === 0 ? "" : r.old == null ? " Un viewer parti vers deux chaînes compte deux fois (base pas à jour)." : ` Sur ${r.old} journée${r.old > 1 ? "s" : ""} plus ancienne${r.old > 1 ? "s" : ""}, un viewer parti vers deux chaînes compte deux fois.`}</p>
        {trend.length > 1 && <p>La courbe montre le score {hist.pas === "semaine" ? "de chaque semaine" : hist.pas === "mois" ? "de chaque mois" : "de chaque journée"}, sur les journées d’au moins {DAY_MIN} viewers actifs ; son échelle ne part pas de zéro.</p>}
      </Info>
    }>
      {trend.length > 1 && <MiniCourbe nom="Fidélité du chat" label={`courbe ${PAS_DIT[hist.pas]}`} pts={trend} bas={Math.max(0, Math.min(...trend) - 3)} />}
      {/* la comparaison change la lecture du score : visible ; la façon de compter va dans le « ⓘ » */}
      <p className="pi-fid-t">
        {tier ? <><b>{TIER[tier]}</b> des {ref.scope}.</> : "Pas assez de chaînes suivies pour se comparer."}
        {tier && ref.net.med != null ? ` Médiane : ${fmt(Math.round(ref.net.med))}${peers ? `, sur ${peers.n} chaînes` : ""}.` : ""}
        {peersFailed ? " La comparaison aux chaînes de taille voisine n’a pas pu être lue." : ""}
      </p>
    </Carte>
  )
}

/** Le cadre du score, le même dans tous ses états. */
function Carte({ indice, valeur, tier, info, children }: { indice?: string; valeur?: string; tier?: Tier | null; info?: ReactNode; children: ReactNode }) {
  const images = useImages()
  return (
    <article className="pi-kpi pi-fid" data-tier={tier ?? undefined}>
      <div className="pi-l1">
        <span className="pi-obj"><img src={images.aimant} alt="" /></span>
        <div><h3>Fidélité du chat {info}</h3>{indice && <p className="pi-hint">{indice}</p>}</div>
      </div>
      {valeur && <div className="pi-l2"><span className="pi-val" data-vide={valeur === "—" ? "" : undefined}>{valeur}</span>{valeur !== "—" && <span className="pi-pastille">sur 100</span>}</div>}
      {children}
    </article>
  )
}
