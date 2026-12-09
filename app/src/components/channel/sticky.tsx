// « Par chaîne » → Historique → Fidélité du chat (le « Sticky-Factor » du plan V2) : sur 100, la part des personnes-jours de viewers actifs
// (une personne qui écrit 3 jours compte 3 fois : la fonction SQL additionne les jours) qui n'ont écrit chez aucune autre chaîne suivie
// juste après (moins de 3 h), lue dans les rollups quotidiens (fonction SQL channel_stickiness, voir schema.sql). Les seuils fixes du plan (vert au-dessus de 70, rouge sous 40) donneraient vert à toutes les chaînes : le 24/11, le
// minimum observé sur 60 chaînes était 72. La chaîne est donc comparée à d'autres chaînes : de préférence les chaînes suivies de taille
// voisine (une petite chaîne n'a pas à se mesurer aux géants), sinon le quart haut et bas de tout le réseau suivi.
import { useEffect, useState } from "react"
import { Hint } from "@/components/ui/hint"
import { StatCard, StatCardGroup } from "@/components/ui/stat-card"
import { ErrorState } from "@/components/ui/state"
import { fmt } from "@/lib/format"
import { chanSizes } from "@/lib/reach"
import { bySize, peersOf, quartiles } from "@/lib/universe"
import { cn } from "@/lib/utils"
import type { ChannelSticky, StickyNet } from "@/legacy/bridge"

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

const tierText = (t: Tier, scope: string) =>
  t === "good" ? `Parmi le quart des ${scope} où le chat est le plus fidèle.` : t === "warn" ? `Parmi le quart des ${scope} où le chat est le moins fidèle.` : `Dans la moyenne des ${scope}.`
// La couleur dit un état (DESIGN.md : vert et ambre signal) ; la phrase le dit aussi, la couleur ne porte rien seule.
const TIER_TONE: Record<Tier, string> = {
  good: "[&_[data-slot=stat-card-value]]:text-signal-green",
  mid: "",
  warn: "[&_[data-slot=stat-card-value]]:text-signal-amber",
}

const note = "mt-3 mb-4 text-xs leading-relaxed text-dusk"
const personDays = (n: number) => (n > 1 ? "personnes-jours" : "personne-jour")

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

export function Sticky({ ch, days, chans }: { ch: string; days: 30 | 90; chans?: string[] }) {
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
  if (st.s === "loading") return null
  if (st.s === "none") return <p className={note}>La fidélité du chat demande la base Supabase à jour (schema.sql à rejouer dans le SQL Editor).</p>
  if (st.s === "error") return <ErrorState className="mt-3 mb-4" title="La fidélité du chat n'a pas pu être lue">{st.msg}</ErrorState>

  const { r } = st
  const score = stickyScore(r.leavers, r.actives)
  if (score == null || r.actives < STICKY_MIN) {
    return <p className={note}>Fidélité du chat : échantillon trop petit ({fmt(r.actives)} {personDays(r.actives)} de viewers actifs, {fmt(STICKY_MIN)} personnes-jours minimum).</p>
  }
  // référence : les chaînes de taille voisine si on les a mesurées, sinon tout le réseau suivi
  const ref = peers ? { net: peers.net, scope: "chaînes suivies de taille voisine" } : { net: r.net, scope: "chaînes suivies" }
  const tier = stickyTier(score, ref.net)
  const trend = r.days.filter((d) => d.actives >= DAY_MIN).map((d) => stickyScore(d.leavers, d.actives) ?? 0)

  return (
    <div className="mt-3 mb-4">
      <StatCardGroup>
        <StatCard
          variant="plain"
          className={cn("px-[18px] py-4", tier && TIER_TONE[tier])}
          label="Fidélité du chat"
          value={Math.round(score)}
          unit="sur 100"
          hint={`${Math.round(100 - score)} % des personnes-jours de viewers actifs ont écrit chez une autre chaîne suivie juste après (moins de 3 h).`}
          trend={trend}
          trendLabel="courbe par jour"
        />
      </StatCardGroup>
      {/* la comparaison change la lecture du score : visible ; la façon de compter va dans le « ⓘ » */}
      <p className="mt-2 flex max-w-[72ch] flex-wrap items-center gap-x-1.5 px-0.5 text-xs leading-relaxed text-dusk">
        <span>
          {tier ? tierText(tier, ref.scope) : "Pas assez de chaînes suivies pour se comparer."}
          {tier && ref.net.med != null ? ` Médiane : ${fmt(Math.round(ref.net.med))}${peers ? `, sur ${peers.n} chaînes comparées` : ""}.` : ""}
          {peersFailed ? " La comparaison aux chaînes de taille voisine n'a pas pu être lue." : ""}
        </span>
        <Hint label="Fidélité du chat">
          Le score se compte en personnes-jours : quelqu'un qui écrit 3 jours compte 3 fois. Un départ qui suit un raid compte aussi.
          {r.old === 0 ? "" : r.old == null ? " Un viewer parti vers deux chaînes compte deux fois (base pas à jour)." : ` Sur ${r.old} journée${r.old > 1 ? "s" : ""} plus ancienne${r.old > 1 ? "s" : ""}, un viewer parti vers deux chaînes compte deux fois.`}
        </Hint>
      </p>
    </div>
  )
}
