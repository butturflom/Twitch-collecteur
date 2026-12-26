// Carte des migrations, jour par jour, ou par semaine et par mois sur une période longue (chantier C, IDEES.md), le moment illustré de l'onglet « Migrations » d'Audiences (direction Playful
// Intelligence, design/oads/REFERENCE-VISUELLE-C.md §4 bis). Les journées passées viennent de `byDay` (SQL flows_by_day), la journée en
// cours de `today` (calculée dans legacy.js). Une semaine ou un mois porte des moyennes par journée terminée (parTranches).
//
// Les chaînes sont rangées par total des passages (arrivées + départs), décroissant : la plus active en premier. L'épaisseur d'un arc
// suit le nombre de viewers, sur une échelle commune à toutes les journées (deux jours se comparent d'un coup d'œil) ; sa couleur est
// celle de la chaîne de départ. De petits personnages avancent sur chaque arc (absents avec la réduction des mouvements). Chaque arc
// écrit son nombre : rien ne demande de survol. Deux dispositions, selon la largeur de la carte :
//  - couchée (640 px et plus) : les chaînes alignées de gauche à droite, la plus active à gauche. Un arc de A vers B passe au-dessus de
//    la ligne si B est placé plus à droite que A, en dessous s'il est plus à gauche ; la pointe marque l'arrivée. Les noms passent sur
//    deux rangs décalés quand ils ne tiennent pas côte à côte. Un nombre qui en gênerait un autre glisse le long de son arc.
//  - en colonne (écran étroit, ou trop de chaînes pour la largeur) : la plus active en haut. Un arc de A vers B passe à droite si B est
//    placé plus bas que A, à gauche s'il est plus haut (la même règle, tournée d'un quart de tour).
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react"
import { nb, Titre, useCadre } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { useImages } from "@/playful/images"
import { Planete } from "@/playful/planete"
import { fmt, fmt1 } from "@/lib/format"
import { rangDe, tranches, type Pas } from "@/lib/periodes"
import { planetColor } from "@/lib/planet"
import type { FlowsData, Who } from "@/legacy/bridge"

/** Un passage de A vers B pendant une journée. `raid` : un raid a eu lieu sur ce trajet ce jour-là (on ne sait pas quels passages en viennent). `gap` : délai médian, connu pour la journée en cours seulement. */
export interface DayRoute { a: Who; b: Who; n: number; raid: boolean; gap?: string }
/** Une journée (`d` au format AAAA-MM-JJ, fuseau Europe/Paris). `today` : la journée en cours, encore incomplète. `nom`, `court` : ce n'est
 *  pas une journée mais une semaine ou un mois (d : sa première journée), et ses nombres sont des moyennes par jour. */
export interface FlowDay { d: string; routes: DayRoute[]; today?: boolean; nom?: string; court?: string }
export type Unite = Exclude<Pas, "heure">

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

/** Les journées terminées regroupées par semaine ou par mois : chaque trajet en moyenne par journée connue de la tranche. */
export function parTranches(jours: FlowDay[], unite: Exclude<Unite, "jour">, today: string): FlowDay[] {
  if (!jours.length) return []
  const T = tranches(unite, jours[0].d, today)
  return T.flatMap((t, i): FlowDay[] => {
    const dans = jours.filter((j) => rangDe(T, j.d) === i), by = new Map<string, DayRoute>()
    for (const j of dans) for (const r of j.routes) {
      const o = by.get(routeKey(r))
      if (o) { o.n += r.n; o.raid ||= r.raid }
      else by.set(routeKey(r), { a: r.a, b: r.b, n: r.n, raid: r.raid })
    }
    return dans.length ? [{ d: t.de, nom: t.long, court: t.court, routes: [...by.values()].map((r) => ({ ...r, n: r.n / dans.length })) }] : []
  })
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

const STEP_MS = 1700 // lecture automatique : une journée toutes les 1,7 s
const MAX_PAS = 4 // petits personnages sur le plus gros trajet ; les autres en proportion

const dayOf = (d: string) => new Date(d + "T12:00:00")
export const longDay = (d: string) => dayOf(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })
const shortDay = (d: string) => dayOf(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })
const weekday = (d: string) => dayOf(d).toLocaleDateString("fr-FR", { weekday: "short" })
const dayNum = (d: string) => String(dayOf(d).getDate())
const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Une moyenne par jour sous 10 garde une décimale. */
export const nombre = (n: number) => nb(n < 10 && !Number.isInteger(n) ? fmt1(n) : fmt(n))
/** « Aujourd’hui, en cours », « vendredi 25 décembre », « 14–20 déc. » */
export const nomDe = (j: FlowDay) => (j.today ? "aujourd’hui, en cours" : j.nom ?? longDay(j.d))
const UNITES = {
  jour: { un: "Journée", des: "Journées", les: "les journées", prec: "Journée précédente", suiv: "Journée suivante", vide: "ce jour-là" },
  semaine: { un: "Semaine", des: "Semaines", les: "les semaines", prec: "Semaine précédente", suiv: "Semaine suivante", vide: "cette semaine-là" },
  mois: { un: "Mois", des: "Mois", les: "les mois", prec: "Mois précédent", suiv: "Mois suivant", vide: "ce mois-là" },
}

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

/** Une couleur de chaîne en trois tons : ombre, corps, reflet, comme les planètes. */
const tons = (w: Who) => {
  const c = planetColor(w.c, w.color)
  return { ombre: `color-mix(in srgb, ${c} 70%, #1a0050)`, corps: c, reflet: `color-mix(in srgb, ${c} 45%, #fff)` }
}

// ---------------------------------------------------------------- mise en place (longueurs en --u, multipliées par u)
const WIDE_MIN = 640 // largeur de carte à partir de laquelle les chaînes sont alignées de gauche à droite
const GAP_MIN = 40 // écart minimal, en pixels, entre deux planètes alignées ; en dessous, la carte passe en colonne
const GAP_MAX = 14 // écart maximal : avec peu de chaînes, la rangée reste groupée au centre
const CIEL = 16 // hauteur de la carte couchée ; plus haute seulement si les arcs d'une journée ne tiennent pas
const SERRE = 0.74 // aplatissement au-delà duquel la carte grandit
const MARGE = 0.95 // au-dessus et au-dessous des arcs (demi-étiquette et personnage)
const RANG = 1.75 // décalage du second rang de noms
const LIGNE = 5.8 // en colonne : écart entre deux planètes
/** Hauteur d'un arc selon le nombre de places qu'il franchit : les arcs emboîtés s'écartent. */
const RY = [3.4, 5.5, 6.7, 7.8, 8.6, 9.2, 9.6]
const hautArc = (e: number) => RY[e - 1] ?? 9.6 + (e - 7) * 0.3
/** Largeurs estimées : un nom (Manrope), un nombre et la mention « raid » dans leur pastille. */
const nameW = (c: string, u: number) => c.length * Math.max(12, 0.88 * u) * 0.6 + 1.3 * u
const labW = (r: DayRoute, u: number) => nombre(r.n).length * 0.7 * u + 1.45 * u + (r.raid ? 2.5 * u : 0)

type Pt = [number, number]
interface Arc {
  r: DayRoute; key: string; /** tracé, et sa version pour les personnages (posés sur le tube) */ d: string; marche: string
  /** pointe, et la même un peu plus petite, pour son relief */ tete: string; tete2: string
  sw: number; pas: number; /** durée du parcours, en secondes */ duree: number; versGauche: boolean; /** place du nombre */ lab: Pt
}
interface Pose { o: Who; x: number; y: number; bas: boolean; maxW: number }
interface Plan { H: number; PL: number; arcs: Arc[]; poses: Pose[]; colonne: boolean }

/** Les places d'une journée, et la hauteur qu'il lui faut. */
function cadre(shown: DayRoute[], order: Who[], w: number, u: number) {
  const active = new Set(shown.flatMap((r) => [r.a.c, r.b.c]))
  const rows = order.filter((o) => active.has(o.c)), N = rows.length
  const pos = new Map(rows.map((o, i) => [o.c, i]))
  const cap = (shown.length > 5 ? 5.1 : 5.7) * u, PL = Math.max(26, Math.min(cap, (w / Math.max(1, N)) * 0.62))
  const bord = Math.max(PL * 0.75, (w / Math.max(1, N)) * 0.46)
  const gap = N > 1 ? Math.min(GAP_MAX * u, (w - 2 * bord) / (N - 1)) : 0
  const colonne = N > 1 && (w < WIDE_MIN || gap < GAP_MIN)
  // deux rangs de noms dès que deux voisins ne tiennent pas côte à côte
  const deuxRangs = !colonne && rows.some((o, i) => i > 0 && (nameW(rows[i - 1].c, u) + nameW(o.c, u)) / 2 + 0.4 * u > gap)
  let avant = 0, arriere = 0
  for (const r of shown) {
    const e = pos.get(r.b.c)! - pos.get(r.a.c)!
    if (e > 0) avant = Math.max(avant, hautArc(e))
    else arriere = Math.max(arriere, hautArc(-e))
  }
  const PLc = 3.7 * u
  // place prise par autre chose que les arcs : planète, marges, noms sous la ligne
  const fixe = PL + (2 * MARGE + 1.7 + (deuxRangs ? RANG : 0)) * u
  const besoin = !N ? 0 : colonne ? PLc + (N - 1) * LIGNE * u + 3.4 * u : fixe + (avant + arriere) * SERRE * u
  return { rows, pos, N, PL: colonne ? PLc : PL, gap, colonne, deuxRangs, avant, arriere, fixe, besoin }
}

/**
 * La carte d'une journée. Tout est calculé le long de la rangée (`m`) et en travers (`t`), puis posé en ligne ou en colonne. Au pied des
 * planètes, les arcs ont chacun leur place : deux arcs emboîtés ne se croisent pas. Les nombres sont posés de l'arc le plus proche de la
 * rangée au plus éloigné ; celui qui en toucherait un autre glisse le long de son arc.
 */
function plan(shown: DayRoute[], order: Who[], w: number, u: number, maxN: number, H: number): Plan {
  const c = cadre(shown, order, w, u), { pos, PL, gap, colonne, N } = c
  const m0 = colonne ? 1.2 * u + PL / 2 : w / 2 - (gap * (N - 1)) / 2, pasM = colonne ? LIGNE * u : gap
  const M = (k: string) => m0 + pos.get(k)! * pasM
  // aplatissement commun à la journée, et ligne des planètes
  const libre = H - c.fixe
  const k = colonne
    ? Math.min(1, (w / 2 - PL / 2 - 2.6 * u) / (Math.max(c.avant, c.arriere, 1) * u))
    : Math.min(1.12, libre / (Math.max(1, c.avant + c.arriere) * u))
  const ligne = colonne ? w / 2 : MARGE * u + Math.max(c.avant * k, 1.1) * u + PL / 2 + Math.max(0, (libre - (c.avant + c.arriere) * k * u) / 2)
  // vers une chaîne plus loin : au-dessus (couchée), à droite (en colonne)
  const pt = (m: number, t: number, loin: boolean): Pt => (colonne ? [ligne + (loin ? t : -t), m] : [m, ligne + (loin ? -t : t)])
  const infos = shown.map((r) => { const e = pos.get(r.b.c)! - pos.get(r.a.c)!; return { r, key: routeKey(r), loin: e > 0, e: Math.abs(e) } })
  const pied = new Map<string, number>()
  for (const o of c.rows) for (const loin of [true, false]) {
    const L = infos.filter((a) => a.loin === loin && (a.r.a.c === o.c || a.r.b.c === o.c))
      .map((a) => ({ a, av: pos.get(a.r.a.c === o.c ? a.r.b.c : a.r.a.c)! < pos.get(o.c)! }))
      .sort((x, y) => (x.av !== y.av ? (x.av ? -1 : 1) : x.av ? x.a.e - y.a.e : y.a.e - x.a.e))
    L.forEach((x, i) => pied.set(x.a.key + "|" + o.c, (i - (L.length - 1) / 2) * Math.min(1.45 * u, (PL * 0.62) / Math.max(1, L.length - 1))))
  }
  const S = (p: Pt) => p[0].toFixed(1) + " " + p[1].toFixed(1)
  const boites: [number, number, number, number][] = []
  const arcs = infos.sort((x, y) => x.e - y.e).map(({ r, key, loin, e }): Arc => {
    const sw = (0.2 + 0.78 * (r.n / maxN)) * u * (colonne ? 0.8 : 1)
    const m1 = M(r.a.c) + pied.get(key + "|" + r.a.c)!, m2 = M(r.b.c) + pied.get(key + "|" + r.b.c)!
    const t0 = PL / 2 + (colonne || loin ? 0.2 : 1.05 + (c.deuxRangs ? RANG : 0)) * u, ry = hautArc(e) * k * u, mm = (m1 + m2) / 2, rm = (m2 - m1) / 2
    const sur = (a: number) => pt(mm - rm * Math.cos(a), t0 + ry * Math.sin(a), loin)
    const P: Pt[] = [pt(m1, PL * 0.3, loin)]
    for (let i = 0; i <= 46; i++) P.push(sur((Math.PI * i) / 46))
    // la pointe remplace la fin du trait
    const fin = P[P.length - 1], hl = Math.max(0.92 * u, sw * 1.45), hw = Math.max(0.56 * u, sw * 0.98)
    let n = P.length - 1
    for (let l = 0; n > 2 && l < hl * 0.8; n--) l += Math.hypot(P[n][0] - P[n - 1][0], P[n][1] - P[n - 1][1])
    const b = P[n], an = Math.atan2(fin[1] - b[1], fin[0] - b[0]), x = Math.cos(an), y = Math.sin(an)
    const tri = (f: number, g: number) => `M${S([fin[0] - x * g, fin[1] - y * g])}L${S([fin[0] - x * hl - y * hw * f, fin[1] - y * hl + x * hw * f])}L${S([fin[0] - x * hl + y * hw * f, fin[1] - y * hl - x * hw * f])}Z`
    const lw = labW(r, u) / 2, lh = 0.85 * u
    const boite = ([bx, by]: Pt): (typeof boites)[number] => [bx - lw, by - lh, bx + lw, by + lh]
    const gene = (q: (typeof boites)[number]) => q[0] < 1 || q[2] > w - 1 || boites.some((o) => q[0] < o[2] + 3 && o[0] < q[2] + 3 && q[1] < o[3] + 2 && o[1] < q[3] + 2)
    const place = [0, 0.24, -0.24, 0.46, -0.46, 0.68, -0.68, 0.9, -0.9].map((x) => sur(Math.PI / 2 + x)).find((q) => !gene(boite(q))) ?? sur(Math.PI / 2)
    boites.push(boite(place))
    return {
      r, key, sw, versGauche: fin[0] < P[1][0], duree: 7 + e * 1.4, pas: Math.max(1, Math.round((MAX_PAS * r.n) / maxN)),
      d: "M" + P.slice(0, n + 1).map(S).join("L"), marche: "M" + P.slice(1, n + 1).map((q) => S([q[0], q[1] - sw * 0.38])).join("L"),
      tete: tri(1, 0), tete2: tri(0.92, 0.06 * u), lab: place,
    }
  })
  // les plus gros trajets passent devant
  arcs.sort((a, b) => a.r.n - b.r.n)
  const nameMax = colonne ? w * 0.42 : c.deuxRangs ? 2 * gap - 0.8 * u : N > 1 ? gap - 0.5 * u : w
  const poses = c.rows.map((o, i) => {
    const [x, y] = colonne ? [ligne, M(o.c)] : [M(o.c), ligne]
    // nom d'une chaîne du bord : il ne sort pas de la carte
    return { o, x, y, bas: c.deuxRangs && i % 2 === 1, maxW: Math.max(40, Math.min(nameMax, 2 * Math.min(x, w - x) + 1.6 * u)) }
  })
  return { H, PL, arcs, poses, colonne }
}

/** Seules les chaînes qui ont un arc ce jour-là sont posées (l’ordre reste celui de `order`), sans quoi la rangée serait trop longue.
 *  `onMove` reçoit une fonction de l'index courant vers le nouveau. `hot` / `onHot` : trajet mis en avant, synchronisé avec la liste des
 *  trajets ; les autres arcs s'effacent. `note` : ce qui change la lecture des journées, sous la carte. */
export function FlowsMap({ days, unite = "jour", order, idx, onMove, maxArcs = 12, hot = null, onHot, info, note }: {
  days: FlowDay[]; /** ce que représente chaque élément de days */ unite?: Unite; order: Who[]; idx: number; onMove: (to: (i: number) => number) => void; maxArcs?: number
  hot?: string | null; onHot: (k: string | null) => void; info: ReactNode; note?: string
}) {
  const last = days.length - 1
  const [playing, setPlaying] = useState(false)
  const [ciel, { w, u }] = useCadre()
  const [svg, setSvg] = useState<SVGSVGElement | null>(null)
  const reduced = useReducedMotion()
  const images = useImages()
  const dessin = useRef<HTMLDivElement>(null)
  const day = days[Math.min(idx, last)]

  // Lecture automatique : une journée après l'autre, arrêt sur la dernière
  useEffect(() => {
    if (!playing) return
    const id = setTimeout(() => (idx < last ? onMove((i) => i + 1) : setPlaying(false)), STEP_MS)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, idx, last])

  // Rien ne bouge quand la carte n'est pas à l'écran (page cachée, autre onglet ou carte hors de la fenêtre).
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
  const totaux = useMemo(() => days.map(totalOf), [days])
  const maxT = Math.max(1, ...totaux)
  const gros = useMemo(() => days.map((d) => d.routes.filter((r) => r.n > 0 && r.a.c !== r.b.c).sort((x, y) => y.n - x.n).slice(0, maxArcs)), [days, maxArcs])
  // même hauteur pour toutes les journées : la page ne saute pas pendant la lecture (en colonne, chaque journée a la sienne)
  const H = useMemo(() => {
    if (!w) return 0
    const c = gros.map((r) => cadre(r, order, w, u))
    const couchees = c.filter((x) => !x.colonne), ici = c[Math.min(idx, last)]
    return ici.colonne ? ici.besoin : Math.max(w < WIDE_MIN ? 9 * u : CIEL * u, ...couchees.map((x) => x.besoin))
  }, [gros, order, w, u, idx, last])
  const shown = gros[Math.min(idx, last)]
  const p = useMemo(() => (w && shown.length ? plan(shown, order, w, u, maxN, H) : null), [shown, order, w, u, maxN, H])

  // Les arcs se dessinent à l'arrivée d'une journée (trait qui avance), puis la pointe, le nombre et les personnages apparaissent.
  // Avec la réduction des mouvements : rien ne bouge, tout s'affiche d'un coup.
  useLayoutEffect(() => {
    const el = dessin.current
    if (reduced || !w || !el) return
    el.querySelectorAll("g[data-arc]").forEach((g, i) => g.querySelectorAll(".pi-trait").forEach((t) => t.animate(
      [{ strokeDasharray: "1 1", strokeDashoffset: 1 }, { strokeDasharray: "1 1", strokeDashoffset: 0 }],
      { duration: 620, delay: i * 45, easing: "cubic-bezier(.32,.72,0,1)", fill: "backwards" },
    )))
    el.querySelectorAll(".pi-apres").forEach((x) => x.animate([{ opacity: 0 }, {}], { duration: 220, delay: 560, fill: "backwards" }))
    // une seule fois par journée affichée (pas à chaque changement de largeur ou nouveau relevé)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day?.d, w > 0])

  if (!day) return null
  const titre = majuscule(nomDe(day)), dit = UNITES[unite]

  // fonction de l'index courant : des touches répétées avant le rendu suivant avancent bien d'une journée chacune
  const move = (to: (i: number) => number) => { setPlaying(false); onMove(to) }
  const onKey = (e: KeyboardEvent) => {
    const to = e.key === "ArrowLeft" || e.key === "ArrowDown" ? (i: number) => i - 1 : e.key === "ArrowRight" || e.key === "ArrowUp" ? (i: number) => i + 1 : e.key === "Home" ? () => 0 : e.key === "End" ? () => last : null
    if (!to) return
    e.preventDefault()
    move(to)
  }
  const fromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    move(() => Math.floor(((e.clientX - b.left) / Math.max(1, b.width)) * days.length))
  }
  const survol = (key: string) => ({ onPointerEnter: () => onHot(key), onPointerLeave: (e: PointerEvent) => { if (e.pointerType === "mouse") onHot(null) } })
  const etat = (key: string) => (hot == null ? undefined : hot === key ? "on" : "off")
  // au-delà de 7 journées, le curseur prend la largeur ; trop serrées pour leurs chiffres, les colonnes ne gardent que la barre
  const large = days.length > 7, serre = days.length > 16 || (w > 0 && (w - (large && w > 900 ? 22 * u : 0)) / days.length < Math.max(48, 3.6 * u))

  return (
    <div role="region" aria-label="Carte des migrations" className="pi-carte pi-bloc pi-mig">
      <Titre icone="trajet" info={info} fin={
        <>
          <b className="pi-mig-jour" aria-live={playing ? "off" : "polite"}>{titre}</b>
          <div role="group" aria-label={dit.des} className="pi-pas">
            <button type="button" className="pi-btn pi-clair pi-rond" onClick={() => move((i) => i - 1)} disabled={idx === 0} aria-label={dit.prec}><Ic n="gauche" /></button>
            <button type="button" className="pi-btn pi-clair pi-rond" disabled={last === 0} aria-pressed={playing} aria-label={playing ? "Arrêter la lecture" : `Faire défiler ${dit.les}`}
              onClick={() => { if (!playing && idx === last) onMove(() => 0); setPlaying(!playing) }}><Ic n={playing ? "pause" : "lire"} /></button>
            <button type="button" className="pi-btn pi-clair pi-rond" onClick={() => move((i) => i + 1)} disabled={idx === last} aria-label={dit.suiv}><Ic n="chevron" /></button>
          </div>
        </>
      }>Carte des migrations</Titre>

      <div className="pi-ciel" style={{ height: H || undefined }}>
        <div aria-hidden className="pi-decor" data-colonne={p?.colonne ? "" : undefined}>
          <img src={images.nuage} alt="" /><img src={images.nuage} alt="" /><img src={images.etoile} alt="" /><img src={images.etoile} alt="" /><img src={images.etoile} alt="" />
        </div>
        {/* arcs en SVG ; planètes, noms et nombres en HTML par-dessus, sur les mêmes coordonnées */}
        <div ref={ciel} className="pi-ciel-c">
          {!shown.length && (
            <p className="pi-rien">{day.today
              ? "Aucun passage entre tes chaînes suivies aujourd’hui pour l’instant. La carte se remplit dès qu’un viewer actif écrit chez une chaîne, puis chez une autre."
              : `Aucun passage entre tes chaînes suivies ${dit.vide}.`}</p>
          )}
          {p && (
            <div ref={dessin}>
              <svg ref={setSvg} width={w} height={H} role="img" aria-label={`Passages entre les chaînes suivies, ${nomDe(day)} (détail dans la liste des trajets)`}>
                {p.arcs.map((a) => {
                  const c = tons(a.r.a), o = a.sw * 0.2, rj = 0.28 * u, t = 1.75 * u
                  const trait = (couleur: string, l: number, dy = 0) => <path className="pi-trait" pathLength={1} d={a.d} fill="none" style={{ stroke: couleur }} strokeWidth={l} strokeLinecap="round" strokeLinejoin="round" transform={dy ? `translate(0 ${dy})` : undefined} />
                  const pointe = (couleur: string, d: string, l: number, dy = 0) => <path d={d} style={{ fill: couleur, stroke: couleur }} strokeWidth={l} strokeLinejoin="round" transform={dy ? `translate(0 ${dy})` : undefined} />
                  return (
                    <g key={a.key} data-arc="" data-etat={etat(a.key)}>
                      <g opacity=".85">{trait("var(--pi-contour)", a.sw + 0.34 * u)}<g className="pi-apres">{pointe("var(--pi-contour)", a.tete, rj + 0.34 * u)}</g></g>
                      {trait(c.ombre, a.sw, o * 0.7)}{trait(c.corps, a.sw * 0.88)}{trait(c.reflet, Math.max(1.6, a.sw * 0.24), -o)}
                      <g className="pi-apres">{pointe(c.ombre, a.tete, rj, o * 0.6)}{pointe(c.corps, a.tete2, rj * 0.8)}</g>
                      {!reduced && Array.from({ length: a.pas }, (_, j) => (
                        <g key={`${a.pas}-${j}`} className="pi-apres" pointerEvents="none"><g>
                          {/* départ négatif : ils sont déjà répartis le long de l'arc quand ils apparaissent */}
                          <animateMotion path={a.marche} dur={`${a.duree}s`} begin={`${(-((j + 0.35) * a.duree) / a.pas).toFixed(2)}s`} repeatCount="indefinite" />
                          <image href={images.marcheur} width={t} height={t} x={-t / 2} y={-t * 0.95} transform={a.versGauche ? "scale(-1 1)" : undefined} />
                        </g></g>
                      ))}
                      {/* zone de survol plus large que le trait (un arc fin reste facile à viser) ; la liste des trajets suit */}
                      <path d={a.d} fill="none" stroke="transparent" strokeWidth={Math.max(a.sw + 12, 22)} pointerEvents="stroke" {...survol(a.key)} />
                    </g>
                  )
                })}
              </svg>
              {p.poses.map((n) => (
                <div key={n.o.c} className="pi-corps" data-colonne={p.colonne ? "" : undefined} style={{ left: n.x, top: n.y, width: p.PL, height: p.PL }}>
                  <Planete {...n.o} grande={p.PL > 60} />
                  <span data-bas={n.bas ? "" : undefined} style={{ maxWidth: n.maxW }} title={n.o.c}>{n.o.c}</span>
                </div>
              ))}
              {p.arcs.map((a) => (
                <span key={a.key} aria-hidden className="pi-nbr pi-apres" data-etat={etat(a.key)} style={{ left: a.lab[0], top: a.lab[1], boxShadow: `0 calc(.12 * var(--u)) calc(.35 * var(--u)) var(--pi-ombre-objet), inset 0 0 0 calc(.13 * var(--u)) ${tons(a.r.a).corps}` }} {...survol(a.key)}>
                  {nombre(a.r.n)}{a.r.raid && <small>raid</small>}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="pi-mig-bas" data-large={large ? "" : undefined}>
        {note ? <p className="pi-mig-note">{nb(note)}</p> : !large && <span />}
        <div className="pi-jours-c">
          {/* curseur de date : une colonne par journée (total des passages), la journée en cours hachurée */}
          <div role="slider" tabIndex={0} aria-label={`${dit.un} ${unite === "mois" ? "affiché" : "affichée"}`} aria-valuemin={0} aria-valuemax={last} aria-valuenow={idx} aria-valuetext={nomDe(day)}
            className="pi-jours" data-serre={serre ? "" : undefined} onKeyDown={onKey}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); fromPointer(e) }} onPointerMove={(e) => { if (e.buttons & 1) fromPointer(e) }}>
            {days.map((j, i) => (
              <div key={j.d} data-on={i === idx ? "" : undefined} title={serre ? `${majuscule(nomDe(j))} : ${nombre(totaux[i])}` : undefined}>
                {!serre && <b>{nombre(totaux[i])}</b>}
                <i data-auj={j.today ? "" : undefined} style={{ height: `calc(${Math.max(totaux[i] ? 0.35 : 0.12, (totaux[i] / maxT) * (serre ? 3 : 2.3)).toFixed(2)} * var(--u))` }} />
                {!serre && <span>{j.today ? <>auj.{!large && <em>, en cours</em>}</> : j.court ?? `${weekday(j.d)} ${dayNum(j.d)}`}</span>}
              </div>
            ))}
          </div>
          {/* colonnes serrées : les deux bornes seulement ; le jour choisi est écrit en tête */}
          {serre && <p className="pi-bornes"><span>{shortDay(days[0].d)}</span><span>{days[last].today ? "aujourd’hui, en cours" : shortDay(days[last].d)}</span></p>}
        </div>
        <ul className="pi-sens">
          <li><svg viewBox="0 0 44 20" aria-hidden="true"><path d="M4 17C6 2 34 2 37 12" fill="none" strokeWidth="4" strokeLinecap="round" /><path d="m32 11 5.5 6 5-6.5Z" strokeWidth="2" strokeLinejoin="round" /></svg>{p?.colonne ? "à droite : vers une chaîne plus bas" : "au-dessus : vers une chaîne plus à droite"}</li>
          <li><svg viewBox="0 0 44 20" aria-hidden="true"><path d="M40 3C38 18 10 18 7 8" fill="none" strokeWidth="4" strokeLinecap="round" /><path d="m12 9-5.5-6-5 6.5Z" strokeWidth="2" strokeLinejoin="round" /></svg>{p?.colonne ? "à gauche : vers une chaîne plus haut" : "en dessous : vers une chaîne plus à gauche"}</li>
        </ul>
      </div>
    </div>
  )
}
