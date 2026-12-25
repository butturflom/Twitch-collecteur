// Vue d'ensemble → Trafic : messages par minute et viewers des chaînes qui ont le plus écrit (8 au plus, lineSpec dans legacy.js).
// Quatre chaînes en couleur au plus au départ, les autres en gris violet : huit couleurs ne se distinguent pas toutes, surtout pour un
// œil daltonien. Le nom et la planète sont au bout de chaque courbe ; une pastille met une chaîne en couleur dans les deux graphiques.
import { useId, useMemo, useState, type KeyboardEvent } from "react"
import { fmt, fmt1 } from "@/lib/format"
import { useTeinte } from "@/lib/teinte"
import { dayKey, dayLbl, dayNum, hhmm, when } from "@/lib/time"
import { hautAxe, Info, nb, pluriel, SegAffichage, Tableau, Titre, useCadre, type Affichage, type Colonne } from "@/playful/briques"
import type { NomIcone } from "@/playful/icones"
import { Planete, usePlanete } from "@/playful/planete"
import type { LineSpec, OverviewData } from "@/legacy/bridge"

const DAY = 86400000, HEURE = 3600000
type Serie = LineSpec["series"][number]
type Choix = Set<string>
const val = (v: number) => nb(v < 10 ? fmt1(v) : fmt(v))
const grad = (v: number, max: number) => (v === 0 ? "0" : max >= 10000 ? `${nb(fmt1(v / 1000))}\u00a0k` : val(v))

/** Une planète dans un graphique (l'image composée, posée en <image>). */
function Astre({ s, x, y, t, titre }: { s: Serie; x: number; y: number; t: number; titre?: string }) {
  const src = usePlanete(s)
  return src ? <image href={src} x={x - t / 2} y={y - t / 2} width={t} height={t}>{titre && <title>{titre}</title>}</image> : null
}

/** Graduations de l'axe des heures : toutes les 1, 2, 3, 6, 12 ou 24 h, à l'heure de Paris, selon la place. */
function heures(x0: number, x1: number, place: number) {
  const pas = [1, 2, 3, 6, 12, 24, 48, 96, 168, 336, 720, 1440].map((h) => h * HEURE).find((p) => (x1 - x0) / p <= place) ?? 60 * DAY
  // décalage de Paris au début de l'axe : les graduations tombent sur des heures rondes locales
  const [hh, mm] = hhmm(x0).split("h").map(Number), minuit = x0 - (x0 % 60000) - (hh * 60 + mm) * 60000
  const T: number[] = []
  for (let t = minuit + Math.ceil((x0 - minuit) / pas) * pas; t <= x1; t += pas) T.push(t)
  return { T, pas }
}

function Courbes({ spec, label, coul, vise }: { spec: LineSpec; label: string; coul: Choix; /** chaîne survolée dans les pastilles */ vise: string | null }) {
  const id = useId(), teinte = useTeinte()
  const [ref, { w, h, u }] = useCadre()
  const [n, setN] = useState<number | null>(null)
  const { series, gaps } = spec
  const geo = useMemo(() => {
    const P = series.flatMap((s) => s.pts.filter((p) => p[1] != null)) as [number, number][]
    if (!P.length) return null
    const T = P.map((p) => p[0]), xs = [...new Set(T)].sort((a, b) => a - b)
    let x0 = xs[0], x1 = xs[xs.length - 1]
    // l'axe s'étend aux périodes sans écoute du début ou de la fin, pour qu'elles se voient
    if (gaps.length) { x0 = Math.min(x0, gaps[0][0]); x1 = Math.max(x1, gaps[gaps.length - 1][1]) }
    return { xs, x0, x1: Math.max(x1, x0 + 60000), max: hautAxe(P.reduce((m, p) => Math.max(m, p[1]), spec.yFloor || 1)) }
  }, [series, gaps, spec.yFloor])
  if (!geo) return <div className="pi-graph" ref={ref}><p className="pi-rien">Pas encore de données sur cette période.</p></div>

  const { xs, x0, x1, max } = geo, etroit = w < 30 * u
  const G = 3.3 * u, D = etroit ? 0.6 * u : 8.4 * u, H = 0.95 * u, B = 1.7 * u
  const X = (t: number) => G + ((t - x0) / (x1 - x0)) * (w - G - D), Y = (v: number) => h - B - (v / max) * (h - H - B)
  const plusieurs = dayKey(x0) !== dayKey(x1), ax = heures(x0, x1, Math.max(2, Math.floor((w - G - D) / (5.2 * u))))
  const axe = (t: number) => (ax.pas >= DAY || (plusieurs && hhmm(t) === "00h00") ? (ax.pas >= 2 * DAY || etroit ? dayNum(t) : nb(dayLbl(t).replace(/ [^ ]+$/, ""))) : `${Number(hhmm(t).slice(0, 2))}h`)

  // un chemin par série, coupé aux trous ; un point isolé devient un rond
  const traces = series.map((s) => {
    let d = "", leve = true, seg: [number, number][] = []
    const seuls: [number, number][] = []
    const clore = () => { if (seg.length === 1) seuls.push(seg[0]); seg = []; leve = true }
    for (const [t, v] of s.pts) {
      if (v == null) { clore(); continue }
      const x = X(t), y = Y(v)
      d += `${leve ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`
      leve = false; seg.push([x, y])
    }
    clore()
    const f = s.pts.findLast((p) => p[1] != null)
    return { s, d, seuls, fin: f ? { x: X(f[0]), y: Y(f[1]!), t: f[0] } : null }
  }).filter((t) => t.fin)
  const on = (s: Serie) => coul.has(s.c)
  const ordre = [...traces].sort((a, b) => +on(a.s) - +on(b.s))
  // noms au bout des courbes qui vont jusqu'à la fin, écartés s'ils se touchent ; une courbe arrêtée plus tôt garde sa planète sur place
  const marge = Math.max(12 * 60000, (x1 - x0) / 60)
  const bouts = etroit ? [] : traces.filter((t) => t.fin!.t >= x1 - marge).map((t) => ({ ...t, y: t.fin!.y })).sort((a, b) => a.y - b.y)
  const ecart = 1.62 * u
  for (let k = 0; k < 60; k++) bouts.forEach((f, i) => { if (i && f.y - bouts[i - 1].y < ecart) { const e = (ecart - (f.y - bouts[i - 1].y)) / 2; f.y += e; bouts[i - 1].y -= e } })
  if (bouts.length) {
    const bas = h - B + 0.1 * u - bouts.at(-1)!.y
    if (bas < 0) bouts.forEach((f) => (f.y += bas))
    const haut = H + 0.1 * u - bouts[0].y
    if (haut > 0) bouts.forEach((f) => (f.y += haut))
  }
  const arretees = traces.filter((t) => !bouts.some((b) => b.s === t.s))

  // valeurs sous le curseur : le point le plus proche de chaque série, s'il est assez près
  const lire = (i: number) => {
    const t = xs[i]
    const L = series.flatMap((s) => {
      let best: number | null = null, bd = Infinity
      for (const p of s.pts) if (p[1] != null) { const e = Math.abs(p[0] - t); if (e < bd) { bd = e; best = p[1] } }
      return best != null && bd < (x1 - x0) / 40 ? [{ s, v: best as number }] : []
    }).sort((a, b) => b.v - a.v)
    return { t, L, trou: gaps.find(([a, b]) => t >= a && t <= b) }
  }
  const proche = (t: number) => {
    let lo = 0, hi = xs.length - 1
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m] < t) lo = m; else hi = m }
    return Math.abs(xs[lo] - t) <= Math.abs(xs[hi] - t) ? lo : hi
  }
  const i = Math.min(n ?? xs.length - 1, xs.length - 1), lu = lire(i), px = X(lu.t)
  const touche = (e: KeyboardEvent) => {
    const pas = Math.max(1, Math.round(xs.length / 60))
    const but = { ArrowRight: i + pas, ArrowUp: i + pas, ArrowLeft: i - pas, ArrowDown: i - pas, PageUp: i + 6 * pas, PageDown: i - 6 * pas, Home: 0, End: xs.length - 1 }[e.key]
    if (e.key === "Escape") return setN(null)
    if (but == null) return
    e.preventDefault()
    setN(Math.min(xs.length - 1, Math.max(0, but)))
  }
  const st = (s: Serie) => ({ "--e": teinte(s.color) }) as React.CSSProperties
  return (
    <div className="pi-graph" ref={ref}>
      {w > 120 && (
        <>
          <svg viewBox={`0 0 ${w} ${h}`} role="slider" tabIndex={0} aria-label={`${label}, valeurs sous le curseur`} aria-valuemin={0} aria-valuemax={xs.length - 1} aria-valuenow={i}
            aria-valuetext={`${when(lu.t)} : ${lu.trou ? "pas d’écoute" : lu.L.map((l) => `${l.s.name} ${val(l.v)}`).join(", ") || "aucune chaîne"}`}
            onKeyDown={touche} onBlur={() => setN(null)} onPointerLeave={() => setN(null)}
            onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setN(proche(x0 + ((((e.clientX - r.left) * w) / r.width - G) / (w - G - D)) * (x1 - x0))) }}>
            <defs><pattern id={id} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="9" fill="var(--pi-piste)" /></pattern></defs>
            {[0, 1, 2, 3, 4].map((k) => { const v = (max * k) / 4; return <g key={k}><line x1={G} x2={w - D} y1={Y(v)} y2={Y(v)} stroke="var(--pi-trait)" strokeWidth="1.5" /><text x={G - 0.55 * u} y={Y(v) + 0.28 * u} textAnchor="end">{grad(v, max)}</text></g> })}
            {gaps.map(([a, b]) => { const xa = Math.max(G, X(a)), xb = Math.min(w - D, X(b)); return xb > xa && <rect key={a} x={xa} y={H} width={Math.max(6, xb - xa)} height={h - B - H} rx={0.25 * u} fill={`url(#${id})`}><title>{`Pas d’écoute de ${hhmm(a)} à ${hhmm(b)}`}</title></rect> })}
            {ax.T.map((t) => { const x = X(t); return x > w - D - 1.2 * u && !etroit ? null : <text key={t} className={plusieurs && hhmm(t) === "00h00" && ax.pas < DAY ? "pi-fort" : undefined} x={Math.max(x, G + 0.4 * u)} y={h - 0.35 * u} textAnchor="middle">{axe(t)}</text> })}
            {ordre.map(({ s, d, seuls }) => {
              const c = on(s), l = (c ? (xs.length > 400 ? 0.16 : 0.2) : 0.12) * u
              return (
                <g key={s.c} className="pi-serie" data-on={c ? "" : undefined} style={{ ...st(s), opacity: vise && vise !== s.c ? 0.13 : undefined }}>
                  {c && <path className="pi-dessous" d={d} strokeWidth={l} transform={`translate(0 ${(l * 0.3).toFixed(1)})`} />}
                  <path d={d} strokeWidth={l} />
                  {seuls.map(([x, y]) => <circle key={x} cx={x} cy={y} r={0.22 * u} />)}
                </g>
              )
            })}
            {bouts.map(({ s, fin, y }) => {
              const x = w - D + 1.25 * u, nom = s.name.length > 13 ? s.name.slice(0, 12) + "…" : s.name
              return (
                <g key={s.c} className="pi-serie" data-on={on(s) ? "" : undefined} style={{ ...st(s), opacity: vise && vise !== s.c ? 0.13 : undefined }}>
                  <path d={`M${fin!.x} ${fin!.y}C${fin!.x + 0.5 * u} ${fin!.y} ${x - 1.1 * u} ${y} ${x - 0.75 * u} ${y}`} strokeWidth="1.5" strokeDasharray="1 4" />
                  <Astre s={s} x={x} y={y} t={1.9 * u} />
                  <text x={x + 1.1 * u} y={y + 0.29 * u}>{nom}</text>
                </g>
              )
            })}
            {!etroit && arretees.map(({ s, fin }) => <Astre key={s.c} s={s} x={fin!.x + 0.5 * u} y={fin!.y} t={1.9 * u} titre={`${s.name} : dernier relevé à ${hhmm(fin!.t)}`} />)}
            {n != null && (
              <g>
                <line className="pi-curseur" x1={px} x2={px} y1={H} y2={h - B} />
                {lu.L.map((l) => <g key={l.s.c} className="pi-serie" data-on={on(l.s) ? "" : undefined} style={st(l.s)}><circle className="pi-rep" cx={px} cy={Y(l.v)} r={0.32 * u} strokeWidth={0.18 * u} /></g>)}
              </g>
            )}
          </svg>
          {n != null && (
            <div className="pi-lecture" aria-hidden style={px > w * 0.55 ? { right: w - px + 0.9 * u } : { left: px + 0.9 * u }}>
              <b>{nb(when(lu.t))}</b>
              {lu.trou && <span>Pas d’écoute, {hhmm(lu.trou[0])} à {hhmm(lu.trou[1])}</span>}
              {lu.L.map((l) => <span key={l.s.c} data-on={on(l.s) ? "" : undefined} style={st(l.s)}><i />{l.s.name}<strong>{val(l.v)}</strong></span>)}
              {!lu.L.length && !lu.trou && <span>aucune chaîne en live</span>}
            </div>
          )}
        </>
      )}
    </div>
  )
}

/** Vue tableau : les séries regroupées en 150 tranches au plus (moyenne de chaque tranche). */
function Valeurs({ spec, label }: { spec: LineSpec; label: string }) {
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
  const cols: Colonne<R>[] = [{ tete: "Quand", gauche: true, cell: (r) => nb(when(r[0])) }, ...spec.series.map((s, i): Colonne<R> => ({ tete: s.name, cell: (r) => (r[1][i] == null ? "—" : val(r[1][i]!)) }))]
  return (
    <div className="pi-graph">
      {rows.length ? <div className="pi-defile" role="region" tabIndex={0} aria-label={`${label}, tableau`}><Tableau serre cols={cols} rows={rows} cle={(r) => String(r[0])} /></div> : <p className="pi-rien">Pas encore de données sur cette période.</p>}
    </div>
  )
}

function Graphique({ spec, label, icone, coul, vise }: { spec: LineSpec; label: string; icone: NomIcone; coul: Choix; vise: string | null }) {
  const [vue, setVue] = useState<Affichage>("graphique")
  return (
    <div role="region" aria-label={label} className="pi-carte pi-bloc">
      <Titre icone={icone} fin={<SegAffichage value={vue} onChange={setVue} label={`Affichage : ${label}`} />}>{label}</Titre>
      {vue === "graphique" ? <Courbes spec={spec} label={label} coul={coul} vise={vise} /> : <Valeurs spec={spec} label={label} />}
    </div>
  )
}

const AU_DEPART = 4
export function Trafic({ d }: { d: OverviewData }) {
  const { msgChart, viewerChart, chartOf } = d
  const chaines = msgChart.series, cle = chaines.map((s) => s.c).join()
  // le choix vaut tant que les mêmes chaînes sont tracées ; sinon on repart des quatre premières
  const [choix, setChoix] = useState<{ cle: string; coul: Choix } | null>(null)
  const [vise, setVise] = useState<string | null>(null)
  const coul = useMemo(() => (choix?.cle === cle ? choix.coul : new Set(chaines.slice(0, AU_DEPART).map((s) => s.c))), [choix, cle, chaines])
  const basculer = (c: string) => { const s = new Set(coul); if (!s.delete(c)) s.add(c); setChoix({ cle, coul: s }) }
  const teinte = useTeinte()
  const cachees = chartOf.total - chartOf.shown
  const trous = msgChart.gaps.length > 0 || !!viewerChart?.gaps.length
  return (
    <>
      <div role="region" aria-label="Chaînes affichées" className="pi-carte pi-bloc">
        <Titre icone="planete" info={
          <Info titre="Chaînes affichées" label="Quelles chaînes sont dans les graphiques">
            <p>Les graphiques montrent les {chartOf.shown} chaînes qui ont le plus écrit sur la période. Les quatre premières sont en couleur, les autres en gris violet : clique sur un nom pour changer ce choix, dans les deux graphiques à la fois.</p>
            <p>Une courbe qui s’arrête avec sa planète : plus de relevé après ce moment, le plus souvent parce que le live est terminé. Hachuré : pas d’écoute (PC éteint ou en veille, chat coupé).</p>
          </Info>
        } fin={<span className="pi-unite">{chartOf.shown} sur {chartOf.total} {pluriel(chartOf.total, "suivie")} · clique pour mettre en couleur</span>}>Chaînes affichées</Titre>
        <div className="pi-pils" role="group" aria-label="Chaînes mises en couleur" onPointerLeave={() => setVise(null)}>
          {chaines.map((s) => (
            <button key={s.c} type="button" className="pi-pil" aria-pressed={coul.has(s.c)} style={{ "--e": teinte(s.color) } as React.CSSProperties} onClick={() => basculer(s.c)} onPointerEnter={(e) => e.pointerType === "mouse" && setVise(s.c)}>
              <Planete {...s} />{s.name}<i />
            </button>
          ))}
        </div>
      </div>
      <div className="pi-duo-graph" data-seul={viewerChart ? undefined : ""}>
        <Graphique spec={msgChart} label="Messages par minute" icone="bulle" coul={coul} vise={vise} />
        {/* sans API, pas de courbe des viewers : celle des messages prend toute la largeur */}
        {viewerChart && <Graphique spec={viewerChart} label="Viewers" icone="gens" coul={coul} vise={vise} />}
      </div>
      {(cachees > 0 || trous) && (
        <p className="pi-hors">
          {cachees > 0 && <>Les graphiques montrent les {chartOf.shown} chaînes qui ont le plus écrit sur la période, sur {chartOf.total} suivies. Les autres ont leurs courbes dans l’onglet Par chaîne. </>}
          {trous && <>Hachuré : pas d’écoute (PC éteint ou en veille, chat coupé).</>}
        </p>
      )}
    </>
  )
}
