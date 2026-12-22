// « Par chaîne » → Son univers : la chaîne au centre, ses voisines autour (plus près = plus de viewers actifs en commun) et, à côté,
// les chaînes juste au-dessus d'elle en taille : le chemin de croissance. Les tailles sont les viewers actifs uniques sur 30 jours
// (rollups, fonction SQL period_reach, lue par lots de 30 : lib/reach.ts). Sans elles, le dessin garde les voisines et le classement est
// remplacé par une phrase. Onglet « Voisinage » : le dessin des voisines est posé à côté de la liste « écrivent aussi chez » (aside),
// qui montre les mêmes chaînes en chiffres ; le chemin de croissance suit, en pleine largeur, quand les tailles existent.
import { useEffect, useMemo, useState, type ReactNode } from "react"
import { ChannelAvatar } from "@/components/channel-avatar"
import { Section, panel } from "@/components/overview/parts"
import { fmt, pct } from "@/lib/format"
import { chanSizes, type ChanSizes } from "@/lib/reach"
import { useTeinte } from "@/lib/teinte"
import { bySize, rankOf } from "@/lib/universe"
import { cn } from "@/lib/utils"
import { usePhone } from "@/lib/use-phone"
import type { ChannelData } from "@/legacy/bridge"

const MAX_NEAR = 6
const C0 = 180
/** Viewers actifs de la chaîne en dessous desquels un pourcentage « écrivent aussi chez » ne dit rien : 1 viewer sur 6 donne 17 %.
 *  Sous ce seuil on montre seulement le nombre de viewers. */
export const ALSO_BASE_MIN = 30

function System({ ch, near, sizes, showShare }: { ch: ChannelData["ch"]; near: ChannelData["also"]; sizes: Map<string, number> | null; showShare: boolean }) {
  const teinte = useTeinte()
  const phone = usePhone() // sur téléphone le dessin est réduit : noms plus gros, sans les pourcentages (ils sont dans « Écrivent aussi chez »)
  const maxShare = Math.max(...near.map((a) => a.share), 0.0001)
  const mine = sizes?.get(ch.c) ?? null
  const big = Math.max(mine ?? 0, ...near.map((a) => sizes?.get(a.c) ?? 0), 1)
  const r = (n: number | null) => (n && sizes ? 7 + 11 * Math.sqrt(n / big) : 10)
  const nodes = near.map((a, i) => {
    const ang = ((-90 + (i * 360) / near.length) * Math.PI) / 180
    const dist = 64 + (1 - a.share / maxShare) * 70
    return { a, x: C0 + dist * Math.cos(ang), y: C0 + dist * Math.sin(ang), ang, rad: r(sizes?.get(a.c) ?? null) }
  })
  return (
    <svg viewBox="-40 -10 440 390" role="img" aria-label={`${ch.c} au centre, entourée de ${near.map((a) => a.c).join(", ")} : plus une chaîne est proche, plus elles ont de viewers actifs en commun.`} className="mx-auto w-full max-w-[440px]">
      {[64, 104, 134].map((d) => <circle key={d} cx={C0} cy={C0} r={d} fill="none" strokeWidth={1} style={{ stroke: "var(--map-link)", strokeOpacity: "var(--orbite-opacite, 0.1)" }} />)}
      {nodes.map(({ a, x, y }) => (
        <line key={a.c} x1={C0} y1={C0} x2={x} y2={y} strokeLinecap="round" strokeWidth={1 + 2.5 * (a.share / maxShare)} style={{ stroke: "var(--map-link)", strokeOpacity: `var(--lien-opacite, ${0.18 + 0.3 * (a.share / maxShare)})` }} />
      ))}
      <circle cx={C0} cy={C0} r={r(mine) + 6} style={{ fill: ch.color, opacity: 0.14 }} />
      <circle cx={C0} cy={C0} r={r(mine)} style={{ fill: teinte(ch.color) }} />
      <text x={C0} y={C0 + r(mine) + 20} textAnchor="middle" className="fill-foreground text-[15px] font-semibold max-sm:text-[21px]">{ch.c}</text>
      {nodes.map(({ a, x, y, ang, rad }) => (
        <g key={a.c}>
          <circle cx={x} cy={y} r={rad + 4} style={{ fill: a.color, opacity: 0.12 }} />
          <circle cx={x} cy={y} r={rad} style={{ fill: teinte(a.color) }} />
          <text x={x + (rad + 7) * Math.cos(ang)} y={y + (rad + 7) * Math.sin(ang) + 4} textAnchor={Math.cos(ang) > 0.3 ? "start" : Math.cos(ang) < -0.3 ? "end" : "middle"} className="fill-foreground text-[13px] font-medium max-sm:text-[19px]">
            {a.c.length > 13 ? a.c.slice(0, 12) + "…" : a.c}
            {showShare && !phone && <tspan className="fill-muted-foreground font-normal" dx="5">{pct(a.share)}</tspan>}
          </text>
        </g>
      ))}
    </svg>
  )
}

export function Universe({ ch, also, base, list, aside }: { ch: ChannelData["ch"]; also: ChannelData["also"]; base: number; list: ChannelData["list"]; /** la liste « écrivent aussi chez », à côté du dessin */ aside: ReactNode }) {
  const [st, setSt] = useState<{ s: "loading" } | { s: "error" } | { s: "ok"; r: ChanSizes | null }>({ s: "loading" })
  const key = list.map((x) => x.c).sort().join(",") // l'ordre suit le direct : seul un changement de liste relance la lecture
  useEffect(() => {
    let live = true
    const f = window.periodReach
    if (!f) return setSt({ s: "ok", r: null })
    setSt({ s: "loading" })
    chanSizes(f, list.map((x) => x.c), 30).then((r) => live && setSt({ s: "ok", r }), () => live && setSt({ s: "error" }))
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` résume `list`
  }, [key])

  const reach = st.s === "ok" ? st.r : null
  const sized = useMemo(() => bySize(reach, list.map((x) => x.c)), [reach, list])
  const sizes = useMemo(() => (sized.length ? new Map(sized.map((x) => [x.c, x.n])) : null), [sized])
  const near = also.slice(0, MAX_NEAR)

  const rank = rankOf(sized, ch.c)
  const mine = sizes?.get(ch.c) ?? 0
  const above = rank > 0 ? sized.slice(Math.max(0, rank - 3), rank).reverse() : []
  const byC = new Map([...list, ...also].map((x) => [x.c, x]))
  const shareOf = (c: string) => also.find((a) => a.c === c)?.share ?? null

  // le classement n'est montré que s'il existe ; sinon une ligne dit pourquoi (pendant la lecture, rien : la ligne clignoterait)
  const growthNote = st.s === "loading" ? null
    : st.s === "error" ? "Chemin de croissance : les tailles des chaînes n'ont pas pu être lues en entier, aucun classement n'est affiché."
    : !sizes || rank < 0 ? "Chemin de croissance : il apparaît quand des journées sont agrégées dans la base (les agrégats se calculent chaque nuit)."
    : null

  return (
    <Section
      title="Son univers"
      hint="Le dessin : plus une voisine est proche, plus elle a de viewers actifs en commun avec cette chaîne ; la taille des astres suit les viewers actifs uniques sur 30 jours. La liste donne les mêmes recoupements en chiffres. Le chemin de croissance : les chaînes suivies juste au-dessus en taille, la distance à franchir."
      note={growthNote}
    >
      {/* sans voisines, la liste seule (elle dit déjà qu'il n'y a rien à montrer) : pas deux états vides côte à côte */}
      <div className={cn("grid gap-3", near.length > 0 && "lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]")}>
        {near.length > 0 && (
          <div className={cn(panel, "min-w-0 px-4 py-3")}>
            <h3 className="py-1 text-[13px] font-semibold">Ses voisines</h3>
            <System ch={ch} near={near} sizes={sizes} showShare={base >= ALSO_BASE_MIN} />
          </div>
        )}
        <div className="min-w-0">{aside}</div>
      </div>
      {sizes && rank >= 0 && (
        <div className={cn(panel, "mt-3 px-4 py-3")}>
          <h3 className="py-1 text-[13px] font-semibold">Chemin de croissance</h3>
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2">
            <span className="text-[2rem] leading-none font-semibold tracking-[-0.03em] tabular-nums">n° {rank + 1}</span>
            <span className="min-w-0 text-[13.5px] text-muted-foreground">sur {sized.length} chaînes suivies, avec ≈ <span className="text-foreground tabular-nums">{fmt(mine)}</span> viewers actifs uniques sur 30 jours.</span>
          </p>
          {above.length === 0 ? (
            <p className="border-t border-nebula-border py-3 text-[13px] text-muted-foreground">C'est la plus grande des chaînes suivies : personne au-dessus à rattraper.</p>
          ) : (
            <ul className="divide-y divide-nebula-border border-t border-nebula-border">
              {above.map((x) => {
                const w = byC.get(x.c)
                const sh = shareOf(x.c)
                const nShared = also.find((a) => a.c === x.c)?.n ?? 0
                return (
                  <li key={x.c} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5">
                    <button type="button" data-open={x.c} className="inline-flex min-h-8 items-center gap-2 text-[13.5px] font-medium hover:text-primary-soft">
                      {w ? <ChannelAvatar {...w} className="pointer-events-none" /> : null}
                      <span className="pointer-events-none">{x.c}</span>
                    </button>
                    <span className="text-right text-xs text-muted-foreground">
                      <span className="tabular-nums">×{(x.n / mine).toFixed(1).replace(".", ",")}</span> son audience
                      {sh == null ? <> · aucun recoupement mesuré</> : base >= ALSO_BASE_MIN ? <> · {pct(sh)} de ses viewers actifs y écrivent aussi</> : <> · {fmt(nShared)} viewer{nShared > 1 ? "s" : ""} y écri{nShared > 1 ? "vent" : "t"} aussi</>}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </Section>
  )
}
