// Carte des migrations, jour par jour (chantier C, IDEES.md), dans l'onglet « Migrations » d'Audiences.
// Les journées passées viennent de `byDay` (SQL flows_by_day), la journée en cours de `today` (calculée dans legacy.js).
//
// Les chaînes sont rangées par total des passages (arrivées + départs), décroissant : la plus active en premier. L'épaisseur
// suit le nombre de viewers, sur une échelle commune à toutes les journées (deux jours se comparent d'un coup d'œil). Des
// points avancent sur chaque arc (absents avec la réduction des mouvements). Chaque arc écrit son nombre : rien ne demande de survol.
// Deux dispositions (2.2.1), selon la largeur de la carte :
//  - couchée (640 px et plus) : les chaînes alignées de gauche à droite, la plus active à gauche. Un arc de A vers B passe
//    au-dessus de la ligne si B est placé plus à droite que A, en dessous s'il est plus à gauche ; la pointe marque l'arrivée.
//    Les noms sont sous les planètes (sur deux rangs décalés quand ils ne tiennent pas côte à côte) ; les arcs du dessous
//    partent sous les noms. Les nombres qui se gêneraient s'écartent de leur arc, reliés à lui par un trait fin.
//  - en colonne (écran étroit, ou trop de chaînes pour la largeur) : la plus active en haut. Un arc de A vers B passe à droite
//    si B est placé plus bas que A, à gauche s'il est plus haut (la même règle, tournée d'un quart de tour).
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react"
import { ChannelAvatar } from "@/components/channel-avatar"
import { useWidth } from "@/components/charts/frame"
import { fmt } from "@/lib/format"
import { useClair, useTeinte } from "@/lib/teinte"
import { cn } from "@/lib/utils"
import type { FlowsData, Who } from "@/legacy/bridge"

/** Un passage de A vers B pendant une journée. `raid` : un raid a eu lieu sur ce trajet ce jour-là (on ne sait pas quels passages en viennent). `gap` : délai médian, connu pour la journée en cours seulement. */
export interface DayRoute { a: Who; b: Who; n: number; raid: boolean; gap?: string }
/** Une journée (`d` au format AAAA-MM-JJ, fuseau Europe/Paris). `today` : la journée en cours, encore incomplète. */
export interface FlowDay { d: string; routes: DayRoute[]; today?: boolean }

/**
 * Passe des lignes `byDay` (une par jour et par paire) aux journées de la carte, triées par date.
 * `n` = viewers distincts de la paire ce jour-là ; du SQL, on ne retient qu'un signe : le trajet a eu un raid.
 */
export function daysFromByDay(rows: NonNullable<FlowsData["byDay"]>): FlowDay[] {
  const by = new Map<string, DayRoute[]>()
  for (const r of rows) {
    if (!(r.viewers > 0) || r.a.c === r.b.c) continue
    const list = by.get(r.d)
    const route = { a: r.a, b: r.b, n: r.viewers, raid: r.raid > 0 }
    if (list) list.push(route)
    else by.set(r.d, [route])
  }
  return [...by.entries()].sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0)).map(([d, routes]) => ({ d, routes }))
}

/** Ordre des chaînes : somme des passages entrants et sortants sur toutes les journées, du plus grand au plus petit. */
export function mapOrder(days: FlowDay[]): Who[] {
  const tot = new Map<string, { who: Who; t: number }>()
  const add = (w: Who, n: number) => {
    const o = tot.get(w.c)
    if (o) o.t += n
    else tot.set(w.c, { who: w, t: n })
  }
  for (const day of days) for (const r of day.routes) { add(r.a, r.n); add(r.b, r.n) }
  return [...tot.values()].sort((x, y) => y.t - x.t).map((o) => o.who)
}

const PLANET = 30
const R = PLANET / 2 + 6 // départ des arcs, juste hors de l'atmosphère
// en colonne
const ROW = 62 // écart vertical entre deux planètes (74 avant la phase 1 : la carte tient en hauteur dans son onglet)
const PAD_T = 28
const PAD_B = 38 // place du nom sous la dernière planète
const LABEL_W = 70 // largeur réservée à l'étiquette d'un arc
// couchée
const WIDE_MIN = 640 // largeur de carte à partir de laquelle les chaînes sont alignées de gauche à droite
const GAP_MIN = 40 // écart minimal entre deux planètes alignées ; en dessous, la carte reste en colonne
const GAP_MAX = 170 // écart maximal : avec peu de chaînes, la rangée reste groupée au centre
const PAD_X = 40 // marge à gauche et à droite de la rangée (noms et arcs des chaînes du bord)
const APEX_MAX = 170 // hauteur maximale d'un arc au-dessus ou au-dessous de la ligne
const NAME_TOP = PLANET / 2 + 6 // haut du nom sous la planète
const NAME_H = 16
const NAME_LOW = NAME_H + 4 // décalage du second rang de noms
const LAB_H = 14 // hauteur d'une étiquette (nombre, « raid »)
const PAD_Y = 10
/** Largeur estimée d'un nom (Inter 11,5 px) et d'une étiquette (JetBrains Mono 12 px : 0,6 em par signe). */
const nameW = (c: string) => c.length * 6.6 + 14
const labW = (r: DayRoute) => fmt(r.n).length * 7.2 + (r.raid ? 30 : 0) + 6
const STEP_MS = 1400 // lecture automatique : une journée toutes les 1,4 s
const DOT_S = 3 // un point parcourt son arc en 3 s
const MAX_DOTS = 5 // points sur le plus gros trajet ; les autres en proportion

const dayOf = (d: string) => new Date(d + "T12:00:00")
export const longDay = (d: string) => dayOf(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })
const shortDay = (d: string) => dayOf(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })
const weekday = (d: string) => dayOf(d).toLocaleDateString("fr-FR", { weekday: "short" })
const dayNum = (d: string) => String(dayOf(d).getDate())

const totalOf = (day: FlowDay) => day.routes.reduce((s, r) => s + r.n, 0)

const QUERY = "(prefers-reduced-motion: reduce)"
/** Réduction des mouvements, suivie en direct. */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => matchMedia(QUERY).matches)
  useEffect(() => {
    const m = matchMedia(QUERY)
    const on = () => setReduced(m.matches)
    m.addEventListener("change", on)
    return () => m.removeEventListener("change", on)
  }, [])
  return reduced
}

/** Clé d'un trajet (« A>B ») : la même pour l'arc de la carte et la ligne de la liste qui l'accompagne. */
export const routeKey = (r: { a: Who; b: Who }) => r.a.c + ">" + r.b.c

/** Un arc prêt à dessiner : tracé, pointe, point au sommet, étiquette (et son trait de rattachement si elle a dû s'écarter). */
interface Arc {
  r: DayRoute
  key: string
  d: string
  sw: number
  dots: number
  head: string
  dot: [number, number]
  /** `inline` : nombre et « raid » sur une ligne (carte couchée) ; sinon l'un sous l'autre */
  lab: { x: number; y: number; anchor: "start" | "middle" | "end"; inline: boolean }
  lead?: [number, number, number, number]
}
/** Une planète et son nom ; `low` : nom sur le second rang ; `maxW` : largeur maximale du nom (tronqué au-delà, entier au survol). */
interface Node { o: Who; x: number; y: number; low?: boolean; maxW?: number }
interface Layout { arcs: Arc[]; nodes: Node[]; H: number }

const strokeOf = (r: DayRoute, maxN: number) => 1.5 + 9 * (r.n / maxN)
const dotsOf = (r: DayRoute, maxN: number) => Math.max(1, Math.round((MAX_DOTS * r.n) / maxN))

/** En colonne (écran étroit) : la disposition d'avant 2.2.1, inchangée. */
function layoutColumn(shown: DayRoute[], rows: Who[], pos: Map<string, number>, w: number, maxN: number): Layout {
  const N = rows.length
  const yOf = (i: number) => PAD_T + i * ROW
  const H = N ? PAD_T + (N - 1) * ROW + PAD_B : 120
  const cx = w / 2
  const base = (span: number) => 26 + 56 * span
  const apexMax = 0.75 * base(Math.max(1, N - 1))
  const k = Math.min(1, Math.max(0.35, (w / 2 - R - LABEL_W - 10) / apexMax))
  const arcs: Arc[] = []
  for (const r of shown) {
    const ia = pos.get(r.a.c), ib = pos.get(r.b.c)
    if (ia == null || ib == null || ia === ib) continue
    const side = ib > ia ? 1 : -1
    const bend = base(Math.abs(ib - ia)) * k
    const sx = cx + side * R, sy = yOf(ia) + side * 4
    const tip = cx + side * R, ex = cx + side * (R + 6), ey = yOf(ib) - side * 4
    const px = sx + side * 0.75 * bend // sommet de l'arc
    const ay = (sy + ey) / 2
    arcs.push({
      r, key: routeKey(r), sw: strokeOf(r, maxN), dots: dotsOf(r, maxN),
      d: `M ${sx} ${sy} C ${sx + side * bend} ${sy}, ${ex + side * bend} ${ey}, ${ex} ${ey}`,
      head: `${tip},${ey} ${tip + side * 8},${ey - 4.5} ${tip + side * 8},${ey + 4.5}`,
      dot: [px, ay],
      lab: { x: px + side * 8, y: ay, anchor: side > 0 ? "start" : "end", inline: false },
    })
  }
  return { arcs, nodes: rows.map((o, i) => ({ o, x: cx, y: yOf(i) })), H }
}

/**
 * Couchée (2.2.1) : les chaînes alignées de gauche à droite. Vers la droite, l'arc passe au-dessus de la ligne ; vers la
 * gauche, en dessous (sous les noms). La hauteur des arcs suit l'écart entre les deux chaînes, ramenée pour toute la
 * journée à APEX_MAX au plus. Les étiquettes sont posées de l'arc le plus bas au plus haut ; celle qui en toucherait une autre
 * s'éloigne de la ligne, par pas d'une hauteur d'étiquette. La hauteur de la carte suit ce qui est dessiné.
 */
function layoutRow(shown: DayRoute[], rows: Who[], pos: Map<string, number>, w: number, maxN: number): Layout {
  const N = rows.length
  const gap = Math.min(GAP_MAX, (w - 2 * PAD_X) / (N - 1))
  const x0 = w / 2 - (gap * (N - 1)) / 2
  const xOf = (i: number) => x0 + i * gap
  // deux rangs de noms dès que deux voisins ne tiennent pas côte à côte
  const stagger = rows.some((o, i) => i > 0 && (nameW(rows[i - 1].c) + nameW(o.c)) / 2 + 6 > gap)
  const nameMax = Math.min(160, stagger ? 2 * gap - 10 : gap - 6)
  const nameBottom = NAME_TOP + NAME_H + (stagger ? NAME_LOW : 0)
  const rBot = nameBottom + 5 // départ des arcs du dessous, sous les noms
  const bendOf = (span: number) => 24 + 0.55 * gap * span
  const spans = shown.map((r) => Math.abs((pos.get(r.b.c) ?? 0) - (pos.get(r.a.c) ?? 0)))
  const k = Math.min(1, Math.max(0.3, APEX_MAX / (0.75 * bendOf(Math.max(1, ...spans)))))

  // ligne des planètes en y = 0 ; tout est décalé à la fin
  type Raw = Omit<Arc, "d" | "head"> & { s: number; lw: number; g: { sx: number; sy: number; ex: number; ey: number; ty: number; bend: number } }
  const arcs: Raw[] = []
  for (const r of shown) {
    const ia = pos.get(r.a.c), ib = pos.get(r.b.c)
    if (ia == null || ib == null || ia === ib) continue
    const dir = ib > ia ? 1 : -1
    const s = dir > 0 ? -1 : 1 // -1 : au-dessus de la ligne
    const r0 = dir > 0 ? R : rBot
    const bend = bendOf(Math.abs(ib - ia)) * k
    const sx = xOf(ia) + dir * 4, sy = s * r0
    const ex = xOf(ib) - dir * 4, ty = s * r0, ey = s * (r0 + 6)
    const px = (sx + ex) / 2, py = (sy + ey) / 2 + s * 0.75 * bend // sommet de l'arc
    arcs.push({
      r, key: routeKey(r), sw: strokeOf(r, maxN), dots: dotsOf(r, maxN), s, lw: labW(r),
      g: { sx, sy, ex, ey, ty, bend },
      dot: [px, py],
      lab: { x: px, y: py, anchor: "middle", inline: true },
    })
  }

  // étiquettes : boîte [gauche, haut, droite, bas], du sommet le plus proche de la ligne au plus éloigné
  const boxes: [number, number, number, number][] = []
  const hits = (b: [number, number, number, number]) => boxes.some((o) => b[0] < o[2] + 3 && o[0] < b[2] + 3 && b[1] < o[3] + 2 && o[1] < b[3] + 2)
  for (const a of [...arcs].sort((x, y) => Math.abs(x.dot[1]) - Math.abs(y.dot[1]))) {
    const [px, py] = a.dot
    const x = Math.max(a.lw / 2 + 2, Math.min(w - a.lw / 2 - 2, px))
    let near = py + a.s * 6 // bord de l'étiquette du côté de l'arc
    const boxAt = (n: number): [number, number, number, number] => [x - a.lw / 2, a.s < 0 ? n - LAB_H : n, x + a.lw / 2, a.s < 0 ? n : n + LAB_H]
    for (let t = 0; t < 24 && hits(boxAt(near)); t++) near += a.s * (LAB_H + 1)
    const b = boxAt(near)
    boxes.push(b)
    a.lab = { x, y: b[3] - 3, anchor: "middle", inline: true }
    if (Math.abs(near - (py + a.s * 6)) > 0.5) a.lead = [px, py, x, near]
  }

  const tops = [-PLANET / 2, ...boxes.map((b) => b[1]), ...arcs.map((a) => a.dot[1] - a.sw / 2)]
  const bottoms = [nameBottom, ...boxes.map((b) => b[3]), ...arcs.map((a) => a.dot[1] + a.sw / 2)]
  const off = PAD_Y - Math.min(...tops)
  const H = Math.ceil(Math.max(...bottoms) + off + PAD_Y)
  const shift = ({ s, g, lw: _lw, ...a }: Raw): Arc => {
    const sy = g.sy + off, ey = g.ey + off, ty = g.ty + off, b = s * g.bend
    return {
      ...a,
      d: `M ${g.sx} ${sy} C ${g.sx} ${sy + b}, ${g.ex} ${ey + b}, ${g.ex} ${ey}`,
      head: `${g.ex},${ty} ${g.ex - 4.5},${ty + s * 8} ${g.ex + 4.5},${ty + s * 8}`,
      dot: [a.dot[0], a.dot[1] + off],
      lab: { ...a.lab, y: a.lab.y + off },
      lead: a.lead && [a.lead[0], a.lead[1] + off, a.lead[2], a.lead[3] + off],
    }
  }
  const nodes = rows.map((o, i) => {
    const x = xOf(i)
    // nom d'une chaîne du bord : il ne sort pas de la carte
    return { o, x, y: off, low: stagger && i % 2 === 1, maxW: Math.max(40, Math.min(nameMax, 2 * Math.min(x, w - x) - 4)) }
  })
  return { arcs: arcs.map(shift), nodes, H }
}

/** Seules les chaînes qui ont un arc ce jour-là sont posées (l’ordre reste celui de `order`),
 *  sans quoi la colonne serait trop haute. `onMove` reçoit une fonction de l'index courant vers le nouveau.
 *  `hot` / `onHot` (2.1, phase 1) : trajet mis en avant, synchronisé avec la liste des trajets ; les autres arcs s'effacent. */
export function FlowsMap({ days, order, idx, onMove, maxArcs = 12, hot = null, onHot }: { days: FlowDay[]; order: Who[]; idx: number; onMove: (to: (i: number) => number) => void; maxArcs?: number; hot?: string | null; onHot?: (k: string | null) => void }) {
  const last = days.length - 1
  const dense = days.length > 16
  const [playing, setPlaying] = useState(false)
  const [box, w] = useWidth()
  const [svg, setSvg] = useState<SVGSVGElement | null>(null)
  const reduced = useReducedMotion()
  // en clair, les couleurs des chaînes sont assombries et les arcs pleins (sur blanc, translucides, ils passent sous 3:1) ; au
  // survol d’un trajet, seuls les autres traits s’effacent : leurs nombres resteraient illisibles
  const clair = useClair()
  const teinte = useTeinte()
  const paths = useRef(new Map<string, SVGPathElement>())
  const labels = useRef(new Map<string, SVGGElement>())

  const day = days[Math.min(idx, last)]

  // Lecture automatique : une journée après l'autre, arrêt sur la dernière
  useEffect(() => {
    if (!playing) return
    const id = setTimeout(() => (idx < last ? onMove((i) => i + 1) : setPlaying(false)), STEP_MS)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, idx, last])

  // Rien ne bouge quand la carte n'est pas à l'écran (page cachée ou carte hors de la fenêtre). En changeant d'onglet du
  // tableau de bord, la page entière est démontée.
  useEffect(() => {
    if (!svg) return
    let seen = true
    const apply = () => {
      if (document.hidden) setPlaying(false)
      if (seen && !document.hidden) svg.unpauseAnimations()
      else svg.pauseAnimations()
    }
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; apply() })
    io.observe(svg)
    document.addEventListener("visibilitychange", apply)
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", apply) }
  }, [svg])

  const maxN = useMemo(() => Math.max(1, ...days.flatMap((d) => d.routes.map((r) => r.n))), [days])
  const dayTotals = useMemo(() => days.map(totalOf), [days])
  const maxT = Math.max(1, ...dayTotals)

  const shown = useMemo(() => (day ? day.routes.filter((r) => r.n > 0).sort((x, y) => y.n - x.n).slice(0, maxArcs) : []), [day, maxArcs])

  // Les arcs se dessinent à l'arrivée d'une journée (trait qui avance), puis l'étiquette et les points apparaissent.
  // Avec la réduction des mouvements : rien ne bouge, tout s'affiche d'un coup.
  const drawn = day ? day.d : ""
  useLayoutEffect(() => {
    if (reduced || !w) return
    const easing = "cubic-bezier(.32,.72,0,1)"
    shown.forEach((r, i) => {
      const k = routeKey(r)
      paths.current.get(k)?.animate(
        [{ strokeDasharray: "1 1", strokeDashoffset: 1 }, { strokeDasharray: "1 1", strokeDashoffset: 0 }],
        { duration: 650, delay: i * 45, easing, fill: "backwards" },
      )
      labels.current.get(k)?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: i * 45 + 420, fill: "backwards" })
    })
    // une seule fois par journée affichée (pas à chaque changement de largeur ou nouveau relevé)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawn, w > 0])

  if (!day) return null

  const active = new Set(shown.flatMap((r) => [r.a.c, r.b.c]))
  const rows = order.filter((o) => active.has(o.c))
  const N = rows.length
  const pos = new Map(rows.map((o, i) => [o.c, i]))
  const wide = w >= WIDE_MIN && N > 1 && (w - 2 * PAD_X) / (N - 1) >= GAP_MIN
  const { arcs, nodes, H } = wide ? layoutRow(shown, rows, pos, w, maxN) : layoutColumn(shown, rows, pos, w, maxN)
  const title = day.today ? "Aujourd’hui, en cours" : longDay(day.d)

  // fonction de l'index courant : des touches répétées avant le rendu suivant avancent bien d'une journée chacune
  const move = (to: (i: number) => number) => { setPlaying(false); onMove(to) }
  const pick = (i: number) => move(() => i)
  const onKey = (e: KeyboardEvent) => {
    const to = e.key === "ArrowLeft" || e.key === "ArrowDown" ? (i: number) => i - 1 : e.key === "ArrowRight" || e.key === "ArrowUp" ? (i: number) => i + 1 : e.key === "Home" ? () => 0 : e.key === "End" ? () => last : null
    if (!to) return
    e.preventDefault()
    move(to)
  }
  const fromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    pick(Math.floor(((e.clientX - b.left) / Math.max(1, b.width)) * days.length))
  }
  const iconBtn = "inline-grid size-8 place-items-center rounded-[10px] text-muted-foreground transition-colors hover:bg-accent/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[14px] font-semibold first-letter:uppercase">{title}</p>
          <p className="mt-0.5 text-xs text-dusk">Viewers actifs qui écrivent, par jour</p>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <button type="button" className={iconBtn} onClick={() => move((i) => i - 1)} disabled={idx === 0} aria-label="Journée précédente"><ChevronLeft className="size-4" strokeWidth={1.75} /></button>
          <button
            type="button"
            className={iconBtn}
            onClick={() => { if (!playing && idx === last) onMove(() => 0); setPlaying(!playing) }}
            disabled={last === 0}
            aria-label={playing ? "Arrêter la lecture" : "Faire défiler les journées"}
            aria-pressed={playing}
          >
            {playing ? <Pause className="size-4" strokeWidth={1.75} /> : <Play className="size-4" strokeWidth={1.75} />}
          </button>
          <button type="button" className={iconBtn} onClick={() => move((i) => i + 1)} disabled={idx === last} aria-label="Journée suivante"><ChevronRight className="size-4" strokeWidth={1.75} /></button>
        </div>
      </div>

      {/* La carte : SVG pour les arcs, planètes en HTML par-dessus (ChannelAvatar), sur les mêmes coordonnées */}
      <div ref={box} className="relative mt-2" style={{ height: H }}>
        {w > 0 && !N && (
          <p className="flex h-full items-center justify-center px-4 text-center text-[12.5px] text-muted-foreground">
            {day.today
              ? "Aucun passage entre tes chaînes suivies aujourd’hui pour l’instant. La carte se remplit dès qu’un viewer actif écrit chez une chaîne, puis chez une autre."
              : "Aucun passage entre tes chaînes suivies ce jour-là."}
          </p>
        )}
        {w > 0 && N > 0 && (
          <>
            <svg ref={setSvg} width={w} height={H} className="absolute inset-0 block" role="img" aria-label={`Passages entre les chaînes suivies, ${day.today ? "aujourd’hui" : longDay(day.d)} (détail dans la liste des trajets)`}>
              {[...arcs].reverse().map((a) => {
                const { r, key, sw } = a
                const on = hot === key
                const off = hot != null && !on
                const color = teinte(r.a.color)
                return (
                  <g key={key} style={{ opacity: off && !clair ? 0.22 : 1 }} className="transition-opacity duration-150 motion-reduce:transition-none">
                    <path
                      ref={(el) => { if (el) paths.current.set(key, el); else paths.current.delete(key) }}
                      d={a.d}
                      pathLength={1}
                      fill="none"
                      stroke={color}
                      strokeOpacity={clair ? (off ? 0.22 : 1) : on ? 0.9 : 0.62}
                      strokeWidth={sw}
                      strokeLinecap="round"
                    />
                    {/* zone de survol plus large que le trait (un arc fin reste facile à viser) ; la liste des trajets suit */}
                    {onHot && (
                      <path d={a.d} fill="none" stroke="transparent" strokeWidth={sw + 12} pointerEvents="stroke"
                        onPointerEnter={() => onHot(key)} onPointerLeave={(e) => { if (e.pointerType === "mouse") onHot(null) }} />
                    )}
                    <polygon points={a.head} fill={color} fillOpacity={clair ? (off ? 0.22 : 1) : 0.9} />
                    <g ref={(el) => { if (el) labels.current.set(key, el); else labels.current.delete(key) }}>
                      {!reduced && Array.from({ length: a.dots }, (_, j) => (
                        <circle key={`${a.dots}-${j}`} className="flow-dot" r={2 + sw * 0.12} style={{ fill: `color-mix(in srgb, ${color} 70%, var(--foreground))` }}>
                          {/* départ négatif : les points sont déjà répartis le long de l'arc quand ils apparaissent */}
                          <animateMotion path={a.d} dur={`${DOT_S}s`} begin={`${(-(j * DOT_S) / a.dots).toFixed(2)}s`} repeatCount="indefinite" />
                        </circle>
                      ))}
                      {/* étiquette écartée de son arc (elle en gênait une autre) : un trait fin l'y rattache */}
                      {a.lead && <line x1={a.lead[0]} y1={a.lead[1]} x2={a.lead[2]} y2={a.lead[3]} stroke={color} strokeOpacity={clair ? 1 : 0.7} strokeWidth={1} />}
                      <g textAnchor={a.lab.anchor} stroke="var(--carte-halo)" strokeWidth={3} strokeLinejoin="round" style={{ paintOrder: "stroke" }}>
                        {/* point au sommet de l'arc : rattache l'étiquette à son arc quand des arcs s'emboîtent */}
                        <circle cx={a.dot[0]} cy={a.dot[1]} r={3.5} fill={color} strokeWidth={2} />
                        {a.lab.inline ? (
                          <text x={a.lab.x} y={a.lab.y} fontFamily="var(--font-mono)" fontSize={12} fontWeight={600} fill="var(--foreground)" style={{ fontVariantNumeric: "tabular-nums" }}>
                            {fmt(r.n)}
                            {r.raid && <tspan dx={5} fontFamily="var(--font-sans)" fontSize={10.5} fontWeight={400} fill="var(--primary-soft)">raid</tspan>}
                          </text>
                        ) : (
                          <>
                            <text x={a.lab.x} y={r.raid ? a.lab.y - 2 : a.lab.y + 4} fontFamily="var(--font-mono)" fontSize={12} fontWeight={600} fill="var(--foreground)" style={{ fontVariantNumeric: "tabular-nums" }}>{fmt(r.n)}</text>
                            {r.raid && <text x={a.lab.x} y={a.lab.y + 11} fontFamily="var(--font-sans)" fontSize={10.5} fill="var(--primary-soft)">raid</text>}
                          </>
                        )}
                      </g>
                    </g>
                  </g>
                )
              })}
            </svg>
            {nodes.map((n) => (
              <div key={n.o.c} className="absolute flex flex-col items-center" style={{ left: n.x, top: n.y - PLANET / 2, transform: "translateX(-50%)" }}>
                <ChannelAvatar {...n.o} size={PLANET} />
                {/* second rang de noms : un trait les rattache à leur planète */}
                {n.low && <span aria-hidden className="mt-[3px] h-[20px] w-px bg-(--carte-tige)" />}
                <span
                  className={cn("rounded-full bg-(--carte-nom) px-1.5 text-[11.5px] leading-4 whitespace-nowrap text-muted-foreground", n.low ? "mt-[3px]" : "mt-1.5", n.maxW && "truncate")}
                  style={n.maxW ? { maxWidth: n.maxW } : undefined}
                  title={n.maxW ? n.o.c : undefined}
                >
                  {n.o.c}
                </span>
              </div>
            ))}
          </>
        )}
      </div>

      {/* Curseur de date : une colonne par journée (total des passages), la journée en cours hachurée. */}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Journée affichée"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={idx}
        aria-valuetext={day.today ? "aujourd’hui, en cours" : longDay(day.d)}
        onKeyDown={onKey}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); fromPointer(e) }}
        onPointerMove={(e) => { if (e.buttons & 1) fromPointer(e) }}
        className={cn("mt-3.5 grid cursor-pointer touch-none rounded-[10px] outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/50", dense ? "gap-px" : "gap-1")}
        // au moins 7 emplacements : avec un ou deux jours, les colonnes ne s'étirent pas sur toute la largeur
        style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, ${days.length < 7 ? "84px" : "1fr"}))`, justifyContent: "center" }}
      >
        {days.map((dd, i) => {
          const tt = dayTotals[i]
          return (
            <div key={dd.d} className={cn("flex min-w-0 flex-col items-center gap-1 rounded-[8px] border pt-1.5 pb-1 transition-colors", dense ? "px-0" : "px-0.5", i === idx ? "border-(--jour-choisi-bord) bg-(--jour-choisi)" : "border-transparent hover:bg-(--jour-survol)")}>
              {!dense && <span className="font-mono text-[10.5px] text-foreground tabular-nums">{fmt(tt)}</span>}
              <span className="flex h-11 w-full max-w-5 flex-col-reverse overflow-hidden rounded-[3px] bg-(--jour-piste)">
                <span
                  className={dd.today ? "bg-[repeating-linear-gradient(135deg,var(--data-neutral)_0_3px,color-mix(in_srgb,var(--data-neutral)_35%,transparent)_3px_6px)]" : "bg-(--data-neutral)"}
                  style={{ height: `${(tt / maxT) * 100}%` }}
                />
              </span>
              {!dense && (
                // sur la colonne choisie, son voile clair fait tomber text-dusk sous 4,5:1
                <span className={cn("text-center text-[10.5px] leading-tight", i === idx ? "text-muted-foreground" : "text-dusk")}>
                  {dd.today ? "auj." : weekday(dd.d)}<br /><span className="text-muted-foreground">{dd.today ? "en cours" : dayNum(dd.d)}</span>
                </span>
              )}
            </div>
          )
        })}
      </div>
      {/* Au-delà de 16 journées, les colonnes sont trop étroites pour leurs chiffres : on garde les deux bornes et le jour choisi (en tête). */}
      {dense && <p className="mt-1 flex justify-between px-0.5 text-[10.5px] text-dusk"><span>{shortDay(days[0].d)}</span><span>{days[last].today ? "aujourd’hui, en cours" : shortDay(days[last].d)}</span></p>}
    </div>
  )
}
