// Graphiques d'une chaîne (Par chaîne) et morceaux communs aux graphiques à axe des heures (Trafic, Vue d'ensemble) : courbe en « tube »
// avec curseur (souris, flèches), barres selon l'heure, vue tableau. Une zone sans valeur est hachurée et dit pourquoi, jamais à zéro.
import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { fmt, fmt1 } from "@/lib/format"
import { dayKey, dayLbl, dayNum, hhmm, when } from "@/lib/time"
import { doux, hautAxe, nb, Tableau, Tube, useCadre, type Colonne } from "./briques"
import type { BarSpec, LineSpec } from "@/legacy/bridge"

const DAY = 86400000, HEURE = 3600000, MIN = 60000
/** Marge de l'axe avant la première journée et après la dernière, et demi-largeur d'une journée sans valeur. */
const BORD = 0.4 * DAY
/** Découpage d'un graphique au pas de la période (LineSpec.pas) : ses points sont à 0, 1, 2…, un par tranche. */
export type Decoupe = NonNullable<LineSpec["pas"]>
/** Titre d'une courbe de messages, selon le pas. */
export const TITRE_MESSAGES: Record<Decoupe["unite"], string> = { heure: "Messages par heure", jour: "Messages par jour", semaine: "Messages par jour, en moyenne", mois: "Messages par jour, en moyenne" }
/** Une étiquette sur combien tient sous l'axe, en partant de la dernière : deux voisines gardées ne se touchent pas. large : en unités. */
export function uneSur(T: Decoupe["T"], large: number) {
  const n = T.length, place = large / Math.max(1, n), l = (i: number) => T[i].court.length * 0.5
  for (let k = 1; k < n; k++) {
    let tient = true
    for (let i = n - 1; i - k >= 0 && tient; i -= k) tient = k * place >= (l(i) + l(i - k)) / 2 + 0.7
    if (tient) return k
  }
  return Math.max(1, n)
}
/** Tranches sans valeur, regroupées : [première, dernière, raison]. vide : la raison quand la tranche n'en a pas. */
export function trousDe(T: Decoupe["T"], absent: (i: number) => boolean, vide: string): [number, number, string][] {
  const out: [number, number, string][] = []
  T.forEach((t, i) => {
    if (!absent(i)) return
    const dit = t.vide || vide, z = out[out.length - 1]
    if (z && z[1] === i - 1 && z[2] === dit) z[1] = i
    else out.push([i, i, dit])
  })
  return out
}
export const val = (v: number) => nb(v < 10 ? fmt1(v) : fmt(v))
export const grad = (v: number, max: number) => (v === 0 ? "0" : max >= 10000 ? `${nb(fmt1(v / 1000))}\u00a0k` : val(v))

/** Graduations de l'axe des heures : toutes les 1, 2, 3, 6, 12 ou 24 h, à l'heure de Paris, selon la place. */
export function heures(x0: number, x1: number, place: number) {
  const pas = [1, 2, 3, 6, 12, 24, 48, 96, 168, 336, 720, 1440].map((h) => h * HEURE).find((p) => (x1 - x0) / p <= place) ?? 60 * DAY
  // décalage de Paris au début de l'axe : les graduations tombent sur des heures rondes locales
  const [hh, mm] = hhmm(x0).split("h").map(Number), minuit = x0 - (x0 % 60000) - (hh * 60 + mm) * 60000
  const T: number[] = []
  for (let t = minuit + Math.ceil((x0 - minuit) / pas) * pas; t <= x1; t += pas) T.push(t)
  return { T, pas }
}

/** Vue tableau : les séries regroupées en 150 tranches au plus (moyenne de chaque tranche). */
export function Valeurs({ spec, label }: { spec: LineSpec; label: string }) {
  return spec.pas ? <ValeursPas spec={spec} pas={spec.pas} label={label} /> : <ValeursMs spec={spec} label={label} />
}
/** Découpé au pas de la période : une ligne par tranche, de la dernière à la première. */
function ValeursPas({ spec, pas, label }: { spec: LineSpec; pas: Decoupe; label: string }) {
  const dit = (v: number) => (spec.pct ? `${val(v)}\u00a0%` : val(v)), rangs = pas.T.map((_, i) => i).reverse()
  const cols: Colonne<number>[] = [{ tete: { heure: "Heure", jour: "Jour", semaine: "Semaine", mois: "Mois" }[pas.unite], gauche: true, cell: (i) => { const l = pas.T[i].long; return nb(l[0].toUpperCase() + l.slice(1)) } },
    ...spec.series.map((s): Colonne<number> => ({ tete: s.name, cell: (i) => { const v = s.pts[i]?.[1]; return v == null ? "—" : <>{dit(v)}{s.notes?.[i] && <small>{nb(s.notes[i])}</small>}</> } }))]
  return <div className="pi-graph"><div className="pi-defile" role="region" tabIndex={0} aria-label={`${label}, tableau`}><Tableau serre cols={cols} rows={rangs} cle={String} /></div></div>
}
function ValeursMs({ spec, label }: { spec: LineSpec; label: string }) {
  const dit = (v: number) => (spec.pct ? `${val(v)}\u00a0%` : val(v))
  type R = [number, (number | null)[]]
  const rows = useMemo<R[]>(() => {
    const all = spec.series.flatMap((s) => s.pts.filter((p) => p[1] != null).map((p) => p[0]))
    if (!all.length) return []
    const t0 = all.reduce((a, b) => Math.min(a, b)), t1 = all.reduce((a, b) => Math.max(a, b))
    const pas = [600000, 1800000, HEURE, 3 * HEURE, 6 * HEURE, DAY, 7 * DAY].find((s) => (t1 - t0) / s <= 150) ?? 7 * DAY
    const map = new Map<number, (number | null)[]>()
    spec.series.forEach((s, i) => {
      const acc = new Map<number, [number, number]>()
      for (const [t, v] of s.pts) { if (v == null) continue; const b = Math.floor(t / pas) * pas, a = acc.get(b) ?? [0, 0]; a[0] += v; a[1]++; acc.set(b, a) }
      for (const [b, [somme, n]] of acc) { const r = map.get(b) ?? spec.series.map(() => null); r[i] = somme / n; map.set(b, r) }
    })
    return [...map].sort((a, b) => b[0] - a[0])
  }, [spec])
  const cols: Colonne<R>[] = [{ tete: "Quand", gauche: true, cell: (r) => nb(when(r[0])) }, ...spec.series.map((s, i): Colonne<R> => ({ tete: s.name, cell: (r) => (r[1][i] == null ? "—" : dit(r[1][i]!)) }))]
  return (
    <div className="pi-graph">
      {rows.length ? <div className="pi-defile" role="region" tabIndex={0} aria-label={`${label}, tableau`}><Tableau serre cols={cols} rows={rows} cle={(r) => String(r[0])} /></div> : <p className="pi-rien">Pas encore de données sur cette période.</p>}
    </div>
  )
}

const Rien = ({ children }: { children: ReactNode }) => <div className="pi-graph"><p className="pi-rien">{children}</p></div>

/** L'étiquette d'un point, tenue dans le cadre ; sa pointe reste sur le point. */
function Bulle({ x, y, w, u, children }: { x: number; y: number; w: number; u: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!, d = el.offsetWidth / 2, c = Math.max(d, Math.min(w - d, x))
    el.style.left = `${c}px`
    el.style.top = `${Math.max(el.offsetHeight + 0.1 * u, y - 0.85 * u)}px`
    el.style.setProperty("--d", `${Math.max(1.2 * u - d, Math.min(d - 1.2 * u, x - c))}px`)
  })
  return <div className="pi-etiq" ref={ref} aria-hidden>{children}</div>
}

/** Les quatre graduations de l'axe des valeurs. */
const Grille = ({ max, Y, G, w, u }: { max: number; Y: (v: number) => number; G: number; w: number; u: number }) => (
  <>{[0, 1, 2, 3, 4].map((k) => { const v = (max * k) / 4; return <g key={k}><line x1={G} x2={w - 0.3 * u} y1={Y(v)} y2={Y(v)} stroke="var(--pi-trait)" strokeWidth="1.5" /><text x={G - 0.55 * u} y={Y(v) + 0.28 * u} textAnchor="end">{grad(v, max)}</text></g> })}</>
)

/** Où mène une touche sur un graphique de n points ; undefined : touche sans effet. */
export const versPoint = (e: KeyboardEvent, i: number, n: number, pas: number) => {
  const but = { ArrowRight: i + pas, ArrowUp: i + pas, ArrowLeft: i - pas, ArrowDown: i - pas, PageUp: i + 6 * pas, PageDown: i - 6 * pas, Home: 0, End: n - 1 }[e.key]
  if (but == null) return undefined
  e.preventDefault()
  return Math.min(n - 1, Math.max(0, but))
}

/** Une série : valeur à une heure, ou à midi pour une journée ; null coupe la courbe. or : la seconde série, en jaune. */
export interface Trace { nom: string; or?: boolean; pts: [number, number | null][]; /** précision d'un point, au même rang que lui */ notes?: string[] | null }
/** Une période sans valeur, et pourquoi. */
export interface Zone { de: number; a: number; texte: string }

/** L'axe commun à plusieurs graphiques : de la première valeur connue au dernier relevé. undefined : aucune valeur. */
export function domaine(...specs: (LineSpec | null)[]): [number, number] | undefined {
  const S = specs.flatMap((s) => s?.series[0]?.pts.length ? [s.series[0].pts] : [])
  const debuts = S.flatMap((p) => p.find((x) => x[1] != null)?.[0] ?? [])
  if (!debuts.length) return undefined
  return [Math.min(...debuts), Math.max(...S.map((p) => p[p.length - 1][0]), ...specs.flatMap((s) => (s?.gaps.length ? [s.gaps[s.gaps.length - 1][1]] : [])))]
}

/** Les périodes sans valeur d'une courbe : pas d'écoute (gaps), et tout autre trou de 10 minutes ou plus, dit par « texte ». */
export function zones(spec: LineSpec, [x0, x1]: [number, number], texte: string): Zone[] {
  const out: Zone[] = spec.gaps.filter(([, b]) => b > x0).map(([a, b]) => ({ de: Math.max(a, x0), a: Math.min(b, x1), texte: "pas d’écoute" }))
  const trou = (a: number, b: number) => {
    let M: [number, number][] = [[a, b]]
    for (const [g, h] of spec.gaps) M = M.flatMap(([p, q]): [number, number][] => (h <= p || g >= q ? [[p, q]] : [[p, g], [h, q]]))
    for (const [p, q] of M) if (q - p >= 10 * MIN) out.push({ de: p, a: q, texte })
  }
  let prec = x0, coupe = true
  for (const [t, v] of spec.series[0]?.pts ?? []) {
    if (v == null) { coupe = true; continue }
    if (coupe) trou(prec, t)
    prec = t; coupe = false
  }
  trou(prec, x1)
  return out.sort((a, b) => a.de - b.de)
}

/** Les mêmes, jour par jour : dit(t) donne la raison d'une journée sans valeur, null si elle en a une. Les journées voisines se suivent. */
export function zonesJours(jours: number[], dit: (t: number) => string | null): Zone[] {
  const out: Zone[] = []
  jours.forEach((t, i) => {
    const texte = dit(t), z = out[out.length - 1]
    if (texte && z?.texte === texte && i > 0 && z.a > jours[i - 1]) z.a = t + BORD
    else if (texte) out.push({ de: t - BORD, a: t + BORD, texte })
  })
  return out
}

/** Courbe d'une chaîne. domaine : l'axe, quand il est partagé. jours : une valeur par journée, points marqués et dates sur l'axe.
 *  pas : une valeur par tranche de la période (LineSpec.pas) ; trou : ce que dit une tranche sans valeur. */
export function Courbe({ label, traces, zones: Z0, domaine: D0, jours: parJour, pas: decoupe, trou = "aucune donnée", incomplets, plancher = 1, vide = "Pas encore de données sur cette période." }: { label: string; traces: Trace[]; zones?: Zone[]; domaine?: [number, number]; jours?: boolean; pas?: Decoupe; trou?: string; /** journées mal écoutées, soulignées sur l'axe : ce qu'en dit l'étiquette (« écoute 44 % ») */ incomplets?: ReadonlyMap<number, string>; plancher?: number; vide?: string }) {
  const id = useId()
  const [ref, { w, h, u }] = useCadre()
  const [n, setN] = useState<number | null>(null)
  const jours = parJour || !!decoupe, nT = decoupe?.T.length ?? 0
  const geo = useMemo(() => {
    const P = traces.flatMap((s) => s.pts.filter((p) => p[1] != null)) as [number, number][]
    if (!P.length) return null
    const xs = [...new Set(P.map((p) => p[0]))].sort((a, b) => a - b)
    const max = hautAxe(P.reduce((m, p) => Math.max(m, p[1]), plancher || 1))
    if (nT) return { xs, x0: -0.5, x1: nT - 0.5, max }
    let x0 = D0?.[0] ?? xs[0], x1 = D0?.[1] ?? xs[xs.length - 1]
    if (jours) { x0 -= BORD; x1 += BORD }
    return { xs, x0, x1: Math.max(x1, x0 + MIN), max }
  }, [traces, D0, jours, nT, plancher])
  const zones = useMemo((): Zone[] => (!decoupe ? Z0 ?? [] : trousDe(decoupe.T, (i) => traces.every((s) => s.pts[i]?.[1] == null), trou).map(([a, b, texte]) => ({ de: a - 0.42, a: b + 0.42, texte }))), [decoupe, traces, trou, Z0])
  if (!geo) return <div className="pi-graph" ref={ref}><p className="pi-rien">{vide}</p></div>

  const { xs, x0, x1, max } = geo
  const G = 3.3 * u, D = 0.9 * u, H = 0.95 * u, B = 1.7 * u
  const X = (t: number) => G + ((t - x0) / (x1 - x0)) * (w - G - D), Y = (v: number) => h - B - (v / max) * (h - H - B)

  // graduations : dates une journée sur « chaque » en partant de la dernière, ou heures rondes de Paris
  const plusieurs = !decoupe && dayKey(x0) !== dayKey(x1), place = (w - G - D) / (5.2 * u)
  const ax = jours ? null : heures(x0, x1, Math.max(2, Math.floor(place)))
  const dates: number[] = []
  if (decoupe) for (let i = nT - 1, chaque = uneSur(decoupe.T, (w - G - D) / u); i >= 0; i -= chaque) dates.push(i)
  else if (jours) {
    const total = Math.round((x1 - x0) / DAY), chaque = Math.max(1, Math.ceil(total / Math.max(2, Math.floor(place))))
    for (let t = x1 - BORD; t > x0; t -= chaque * DAY) dates.push(t)
  }
  const court = (t: number) => decoupe ? nb(decoupe.T[t].court) : ((x1 - x0) / DAY <= 8 ? nb(dayLbl(t).replace(/ [^ ]+$/, "")) : dayNum(t))
  const axe = (t: number) => (ax!.pas >= DAY || (plusieurs && hhmm(t) === "00h00") ? (ax!.pas >= 2 * DAY ? dayNum(t) : nb(dayLbl(t).replace(/ [^ ]+$/, ""))) : `${Number(hhmm(t).slice(0, 2))}h`)
  const quand = (t: number) => nb(decoupe ? decoupe.T[t].long : jours ? dayLbl(t) : plusieurs ? when(t) : hhmm(t))

  // les tronçons de chaque série, coupés aux valeurs manquantes
  const troncons = traces.map((s) => {
    const T: [number, number][][] = []
    let ouvert = false
    for (const [t, v] of s.pts) {
      if (v == null) { ouvert = false; continue }
      if (!ouvert) T.push([])
      T[T.length - 1].push([X(t), Y(v)])
      ouvert = true
    }
    return T
  })
  const trait = (P: [number, number][]) => (jours ? doux(P) : "M" + P.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L"))
  const marque = jours && xs.length <= 31, l = (jours ? (marque ? 0.28 : 0.22) : xs.length > 300 ? 0.17 : 0.2) * u

  // valeurs sous le curseur
  const i = Math.min(n ?? xs.length - 1, xs.length - 1), t = xs[i], px = X(t)
  const lues = traces.flatMap((s) => { const v = s.pts.find((p) => p[0] === t)?.[1]; return v == null ? [] : [{ s, v, note: s.notes?.[s.pts.findIndex((p) => p[0] === t)] ?? "" }] })
  const proche = (x: number) => xs.reduce((a, q, k) => (Math.abs(q - x) < Math.abs(xs[a] - x) ? k : a), 0)
  return (
    <div className="pi-graph" ref={ref}>
      {w > 120 && (
        <>
          <svg viewBox={`0 0 ${w} ${h}`} role="slider" tabIndex={0} aria-label={`${label}, valeur sous le curseur`} aria-valuemin={0} aria-valuemax={xs.length - 1} aria-valuenow={i}
            aria-valuetext={`${quand(t)} : ${lues.map((x) => (traces.length > 1 ? `${x.s.nom} ${val(x.v)}` : val(x.v)) + (x.note ? `, ${x.note}` : "")).join(", ")}${incomplets?.has(t) ? `, ${incomplets.get(t)}` : ""}`}
            onKeyDown={(e) => { if (e.key === "Escape") return setN(null); const k = versPoint(e, i, xs.length, jours ? 1 : Math.max(1, Math.round(xs.length / 60))); if (k != null) setN(k) }}
            onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setN(i) }} onBlur={() => setN(null)} onPointerLeave={() => setN(null)}
            onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setN(proche(x0 + ((((e.clientX - r.left) * w) / r.width - G) / (w - G - D)) * (x1 - x0))) }}>
            <defs>
              <linearGradient id={id + "a"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--pi-tube)" stopOpacity=".42" /><stop offset="1" stopColor="var(--pi-tube)" stopOpacity=".05" /></linearGradient>
              <pattern id={id + "h"} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="9" fill="var(--pi-piste)" /></pattern>
            </defs>
            <Grille max={max} Y={Y} G={G} w={w} u={u} />
            {zones.map((z) => {
              const a = Math.max(G, X(z.de)), b = Math.min(w - 0.3 * u, X(z.a)), dit = jours ? z.texte : `${z.texte}, de ${plusieurs ? when(z.de) : hhmm(z.de)} à ${plusieurs ? when(z.a) : hhmm(z.a)}`
              return b > a && (
                <g key={z.de + z.texte}>
                  <rect x={a} y={H} width={Math.max(4, b - a)} height={h - B - H} rx={Math.min(0.6 * u, (b - a) / 3)} fill={`url(#${id}h)`} opacity=".8"><title>{dit}</title></rect>
                  {b - a > z.texte.length * 0.52 * u + u && <text className="pi-trou" x={(a + b) / 2} y={(H + h - B) / 2 + 0.3 * u} textAnchor="middle">{z.texte}</text>}
                </g>
              )
            })}
            {jours
              ? dates.map((d) => <text key={d} x={Math.min(X(d), w - (decoupe ? Math.min(3.6, decoupe.T[d].court.length * 0.27) : 1.6) * u)} y={h - 0.35 * u} textAnchor="middle">{court(d)}</text>)
              : ax!.T.map((d) => <text key={d} className={plusieurs && hhmm(d) === "00h00" && ax!.pas < DAY ? "pi-fort" : undefined} x={Math.min(Math.max(X(d), G + 0.4 * u), w - 1.2 * u)} y={h - 0.35 * u} textAnchor="middle">{axe(d)}</text>)}
            {incomplets && [...incomplets].map(([t, dit]) => { const l = Math.min(0.4 * (X(x0 + DAY) - X(x0)), 0.9 * u); return <line key={t} className="pi-incomplet" x1={X(t) - l} x2={X(t) + l} y1={h - B} y2={h - B} strokeWidth={0.28 * u}><title>{dit}</title></line> })}
            {traces.map((s, k) => troncons[k].map((P, j) => {
              // l'heure ou la journée en cours : le dernier morceau en pointillé, sa valeur n'est pas finie
              const enCours = P.length > 1 && !!decoupe?.T[nT - 1].encours && j === troncons[k].length - 1 && s.pts[nT - 1]?.[1] != null, F = enCours ? P.slice(0, -1) : P
              return (
              <g key={`${s.nom}${j}`}>
                {k === 0 && P.length > 1 && <path d={`${trait(P)}L${P[P.length - 1][0]} ${h - B}L${P[0][0]} ${h - B}Z`} fill={`url(#${id}a)`} />}
                {F.length > 1 && <Tube d={trait(F)} l={l} or={s.or} />}
                {enCours && <path d={trait(P.slice(-2))} fill="none" stroke={s.or ? "#ffb905" : "var(--pi-tube)"} strokeWidth={l * 0.7} strokeLinecap="round" strokeDasharray={`${0.1 * u} ${0.55 * u}`} />}
                {(marque || P.length === 1) && P.map(([x, y]) => <circle key={x} className="pi-point" data-or={s.or ? "" : undefined} cx={x} cy={y} r={(jours ? 0.3 : 0.2) * u} strokeWidth={0.17 * u} />)}
              </g>
              )
            }))}
            {n != null && (
              <g>
                <line className="pi-curseur" x1={px} x2={px} y1={H} y2={h - B} />
                {lues.map((x) => <circle key={x.s.nom} className="pi-point" data-or={x.s.or ? "" : undefined} cx={px} cy={Y(x.v)} r={0.38 * u} strokeWidth={0.2 * u} />)}
              </g>
            )}
          </svg>
          {n != null && lues.length > 0 && (
            <Bulle x={px} y={Math.min(...lues.map((x) => Y(x.v)))} w={w} u={u}>
              {lues.map((x) => <span key={x.s.nom}>{traces.length > 1 && `${x.s.nom} `}{val(x.v)}</span>)}
              <small>{quand(t)}{lues.length === 1 && lues[0].note && <><br />{nb(lues[0].note)}</>}{incomplets?.has(t) && <><br />{incomplets.get(t)}</>}</small>
            </Bulle>
          )}
        </>
      )}
    </div>
  )
}

/** Barres selon l'heure de la journée. */
export function Barres({ spec, label, vide }: { spec: BarSpec; label: string; vide: string }) {
  const id = useId()
  const [ref, { w, h, u }] = useCadre()
  const [n, setN] = useState<number | null>(null)
  const { items } = spec, haut = Math.max(0, ...items.map((x) => x.v))
  if (!haut) return <div className="pi-graph" ref={ref}><p className="pi-rien">{vide}</p></div>
  const max = hautAxe(haut), G = 3.3 * u, D = 0.3 * u, H = 0.95 * u, B = 1.7 * u
  const pas = (w - G - D) / items.length, l = Math.min(pas * 0.62, 2.3 * u), Y = (v: number) => h - B - (v / max) * (h - H - B)
  const i = n ?? items.findIndex((x) => x.v === haut), chaque = Math.max(1, Math.ceil((2.6 * u) / pas))
  return (
    <div className="pi-graph" ref={ref}>
      {w > 120 && (
        <>
          <svg viewBox={`0 0 ${w} ${h}`} role="slider" tabIndex={0} aria-label={`${label}, valeur sous le curseur`} aria-valuemin={0} aria-valuemax={items.length - 1} aria-valuenow={i} aria-valuetext={`${items[i].lbl} : ${fmt(items[i].v)}${spec.unit}`}
            onKeyDown={(e) => { if (e.key === "Escape") return setN(null); const k = versPoint(e, i, items.length, 1); if (k != null) setN(k) }}
            onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setN(i) }} onBlur={() => setN(null)} onPointerLeave={() => setN(null)}
            onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(), k = Math.floor((((e.clientX - r.left) * w) / r.width - G) / pas); setN(k >= 0 && k < items.length ? k : null) }}>
            <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--pi-barre-haut)" /><stop offset="1" stopColor="var(--pi-barre-bas)" /></linearGradient></defs>
            <Grille max={max} Y={Y} G={G} w={w} u={u} />
            {items.map((x, k) => {
              const g = G + pas * k + (pas - l) / 2, b = Math.max(0.3 * u, h - B - Y(x.v))
              return (
                <g key={x.k} opacity={n != null && n !== k ? 0.55 : undefined}>
                  <rect x={g} y={h - B - b} width={l} height={b} rx={Math.min(0.42 * u, l / 2, b / 2)} fill={x.v ? `url(#${id})` : "var(--pi-piste)"} />
                  {b > 1.2 * u && l > 0.9 * u && <rect x={g + 0.22 * u} y={h - B - b + 0.2 * u} width={l - 0.44 * u} height={0.16 * u} rx={0.08 * u} fill="#fff" opacity=".5" />}
                  {k % chaque === 0 && <text x={G + pas * (k + 0.5)} y={h - 0.35 * u} textAnchor="middle">{x.k}</text>}
                </g>
              )
            })}
          </svg>
          {n != null && <Bulle x={G + pas * (n + 0.5)} y={Y(items[n].v)} w={w} u={u}>{nb(fmt(items[n].v))}<small>{nb(items[n].lbl)}</small></Bulle>}
        </>
      )}
    </div>
  )
}

/** Vue tableau des barres : les heures qui ont une valeur. */
export function ValeursBarres({ spec, label, tete, vide }: { spec: BarSpec; label: string; tete: string; vide: string }) {
  const rows = spec.items.filter((x) => x.v > 0)
  if (!rows.length) return <Rien>{vide}</Rien>
  const cols: Colonne<BarSpec["items"][number]>[] = [{ tete: "Heure", gauche: true, cell: (r) => nb(r.lbl) }, { tete, cell: (r) => nb(fmt(r.v)) }]
  return <div className="pi-graph"><div className="pi-defile" role="region" tabIndex={0} aria-label={`${label}, tableau`}><Tableau serre cols={cols} rows={rows} cle={(r) => r.k} /></div></div>
}

/** Vue tableau d'un graphique jour par jour, de la dernière journée à la première. */
export function ValeursJours({ traces, label, incomplets }: { traces: Trace[]; label: string; incomplets?: ReadonlyMap<number, string> }) {
  const jours = [...new Set(traces.flatMap((s) => s.pts.map((p) => p[0])))].sort((a, b) => b - a)
  const cols: Colonne<number>[] = [{ tete: "Jour", gauche: true, cell: (t) => <>{nb(dayLbl(t))}{incomplets?.has(t) && <small>{incomplets.get(t)}</small>}</> }, ...traces.map((s): Colonne<number> => ({ tete: s.nom, cell: (t) => { const v = s.pts.find((p) => p[0] === t)?.[1]; return v == null ? "—" : val(v) } }))]
  return <div className="pi-graph"><div className="pi-defile" role="region" tabIndex={0} aria-label={`${label}, tableau`}><Tableau serre cols={cols} rows={jours} cle={String} /></div></div>
}
