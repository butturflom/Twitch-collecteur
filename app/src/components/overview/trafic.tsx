// Vue d'ensemble → Trafic : messages et viewers des chaînes qui ont le plus écrit sur la période (8 au plus), au pas de la période (heure,
// jour, semaine, mois ; volumeCharts dans legacy.js). Une tranche sans valeur est hachurée, jamais à zéro. Quatre chaînes en couleur au plus au départ, les autres en gris violet : huit couleurs ne se distinguent pas toutes, surtout pour un
// œil daltonien. Le nom et la planète sont au bout de chaque courbe ; une pastille met une chaîne en couleur dans les deux graphiques.
import { useId, useMemo, useState, type KeyboardEvent } from "react"
import { useTeinte } from "@/lib/teinte"
import { PAS_DIT } from "@/lib/periodes"
import { hautAxe, Info, nb, pluriel, SegAffichage, Titre, useCadre, type Affichage } from "@/playful/briques"
import { grad, TITRE_MESSAGES, trousDe, uneSur, val, Valeurs, versPoint, type Decoupe } from "@/playful/courbes"
import type { NomIcone } from "@/playful/icones"
import { Planete, usePlanete } from "@/playful/planete"
import type { LineSpec, OverviewData } from "@/legacy/bridge"

type Serie = LineSpec["series"][number]
type Choix = Set<string>

/** Une planète dans un graphique (l'image composée, posée en <image>). */
function Astre({ s, x, y, t, titre }: { s: Serie; x: number; y: number; t: number; titre?: string }) {
  const src = usePlanete(s)
  return src ? <image href={src} x={x - t / 2} y={y - t / 2} width={t} height={t}>{titre && <title>{titre}</title>}</image> : null
}

function Courbes({ spec, label, coul, vise, trou }: { spec: LineSpec; label: string; coul: Choix; /** chaîne survolée dans les pastilles */ vise: string | null; /** ce que dit une tranche sans valeur */ trou: string }) {
  const id = useId(), teinte = useTeinte()
  const [ref, { w, h, u }] = useCadre()
  const [n, setN] = useState<number | null>(null)
  const { series } = spec, T: Decoupe["T"] = spec.pas?.T ?? [], nT = T.length
  const max = useMemo(() => hautAxe(series.reduce((m, s) => s.pts.reduce((a, p) => Math.max(a, p[1] ?? 0), m), spec.yFloor || 1)), [series, spec.yFloor])
  if (!nT || !series.length) return <div className="pi-graph" ref={ref}><p className="pi-rien">Pas encore de données sur cette période.</p></div>

  const etroit = w < 30 * u, dernier = nT - 1
  const G = 3.3 * u, D = etroit ? 0.6 * u : 8.4 * u, H = 0.95 * u, B = 1.7 * u
  // une tranche par point, de la première à la dernière
  const X = (i: number) => G + ((i + 0.5) / nT) * (w - G - D), Y = (v: number) => h - B - (v / max) * (h - H - B)
  const dates: number[] = []
  for (let i = dernier, chaque = uneSur(T, (w - G - D) / u); i >= 0; i -= chaque) dates.push(i)
  const zones = trousDe(T, (i) => series.every((s) => s.pts[i]?.[1] == null), trou)
  // l'heure ou la journée en cours : le dernier morceau en pointillé, sa valeur n'est pas finie
  const enCours = !!T[dernier].encours

  // un chemin par série, coupé aux trous ; un point isolé devient un rond
  const traces = series.map((s) => {
    let d = "", fin: { x: number; y: number; i: number } | null = null, suite = "", leve = true
    const points: [number, number][] = []
    s.pts.forEach(([, v], i) => {
      if (v == null) { leve = true; return }
      const x = X(i), y = Y(v), ici = `${x.toFixed(1)} ${y.toFixed(1)}`
      if (enCours && i === dernier && !leve) suite = `M${fin!.x.toFixed(1)} ${fin!.y.toFixed(1)}L${ici}`
      else d += `${leve ? "M" : "L"}${ici}`
      leve = false; points.push([x, y]); fin = { x, y, i }
    })
    return { s, d, suite, points, fin: fin as { x: number; y: number; i: number } | null }
  }).filter((t) => t.fin)
  const on = (s: Serie) => coul.has(s.c)
  const ordre = [...traces].sort((a, b) => +on(a.s) - +on(b.s))
  // noms au bout des courbes qui vont jusqu'à la fin, écartés s'ils se touchent ; une courbe arrêtée plus tôt garde sa planète sur place
  const bouts = etroit ? [] : traces.filter((t) => t.fin!.i === dernier).map((t) => ({ ...t, y: t.fin!.y })).sort((a, b) => a.y - b.y)
  const ecart = 1.62 * u
  for (let k = 0; k < 60; k++) bouts.forEach((f, i) => { if (i && f.y - bouts[i - 1].y < ecart) { const e = (ecart - (f.y - bouts[i - 1].y)) / 2; f.y += e; bouts[i - 1].y -= e } })
  if (bouts.length) {
    const bas = h - B + 0.1 * u - bouts.at(-1)!.y
    if (bas < 0) bouts.forEach((f) => (f.y += bas))
    const haut = H + 0.1 * u - bouts[0].y
    if (haut > 0) bouts.forEach((f) => (f.y += haut))
  }
  const arretees = traces.filter((t) => !bouts.some((b) => b.s === t.s))

  // la tranche sous le curseur : les valeurs de ses chaînes, de la plus haute à la plus basse
  const i = Math.min(n ?? dernier, dernier), px = X(i), t = T[i]
  const lues = series.flatMap((s) => { const v = s.pts[i]?.[1]; return v == null ? [] : [{ s, v, note: s.notes?.[i] ?? "" }] }).sort((a, b) => b.v - a.v)
  const rien = t.vide || trou, titre = t.long[0].toUpperCase() + t.long.slice(1)
  const touche = (e: KeyboardEvent) => {
    if (e.key === "Escape") return setN(null)
    const k = versPoint(e, i, nT, 1)
    if (k != null) setN(k)
  }
  const st = (s: Serie) => ({ "--e": teinte(s.color) }) as React.CSSProperties
  return (
    <div className="pi-graph" ref={ref}>
      {w > 120 && (
        <>
          <svg viewBox={`0 0 ${w} ${h}`} role="slider" tabIndex={0} aria-label={`${label}, valeurs sous le curseur`} aria-valuemin={0} aria-valuemax={dernier} aria-valuenow={i}
            aria-valuetext={`${titre} : ${lues.map((l) => `${l.s.name} ${val(l.v)}${l.note ? `, ${l.note}` : ""}`).join(" ; ") || rien}`}
            onKeyDown={touche} onBlur={() => setN(null)} onPointerLeave={() => setN(null)}
            onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setN(Math.max(0, Math.min(dernier, Math.floor(((((e.clientX - r.left) * w) / r.width - G) / (w - G - D)) * nT)))) }}>
            <defs><pattern id={id} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="9" fill="var(--pi-piste)" /></pattern></defs>
            {[0, 1, 2, 3, 4].map((k) => { const v = (max * k) / 4; return <g key={k}><line x1={G} x2={w - D} y1={Y(v)} y2={Y(v)} stroke="var(--pi-trait)" strokeWidth="1.5" /><text x={G - 0.55 * u} y={Y(v) + 0.28 * u} textAnchor="end">{grad(v, max)}</text></g> })}
            {zones.map(([a, b, texte]) => {
              const xa = X(a - 0.42), large = X(b + 0.42) - xa
              return (
                <g key={a}>
                  <rect x={xa} y={H} width={Math.max(4, large)} height={h - B - H} rx={Math.min(0.6 * u, large / 3)} fill={`url(#${id})`}><title>{texte}</title></rect>
                  {large > texte.length * 0.52 * u + u && <text className="pi-trou" x={xa + large / 2} y={(H + h - B) / 2 + 0.3 * u} textAnchor="middle">{texte}</text>}
                </g>
              )
            })}
            {dates.map((d) => <text key={d} x={Math.min(X(d), w - D - T[d].court.length * 0.26 * u + (etroit ? 0 : u))} y={h - 0.35 * u} textAnchor="middle">{nb(T[d].court)}</text>)}
            {ordre.map(({ s, d, suite, points }) => {
              const c = on(s), l = (c ? 0.2 : 0.12) * u
              return (
                <g key={s.c} className="pi-serie" data-on={c ? "" : undefined} style={{ ...st(s), opacity: vise && vise !== s.c ? 0.13 : undefined }}>
                  {c && <path className="pi-dessous" d={d} strokeWidth={l} transform={`translate(0 ${(l * 0.3).toFixed(1)})`} />}
                  <path d={d} strokeWidth={l} />
                  {suite && <path d={suite} strokeWidth={l} strokeDasharray={`${0.1 * u} ${0.5 * u}`} />}
                  {points.map(([x, y]) => <circle key={x} cx={x} cy={y} r={(c ? 0.22 : 0.16) * u} />)}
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
            {!etroit && arretees.map(({ s, fin }) => <Astre key={s.c} s={s} x={fin!.x + 0.5 * u} y={fin!.y} t={1.9 * u} titre={`${s.name} : dernière valeur ${T[fin!.i].long}`} />)}
            {n != null && (
              <g>
                <line className="pi-curseur" x1={px} x2={px} y1={H} y2={h - B} />
                {lues.map((l) => <g key={l.s.c} className="pi-serie" data-on={on(l.s) ? "" : undefined} style={st(l.s)}><circle className="pi-rep" cx={px} cy={Y(l.v)} r={0.32 * u} strokeWidth={0.18 * u} /></g>)}
              </g>
            )}
          </svg>
          {n != null && (
            <div className="pi-lecture" aria-hidden style={px > w * 0.55 ? { right: w - px + 0.9 * u } : { left: px + 0.9 * u }}>
              <b>{nb(titre)}</b>
              {!lues.length && <span>{rien[0].toUpperCase() + rien.slice(1)}</span>}
              {lues.map((l) => <span key={l.s.c} data-on={on(l.s) ? "" : undefined} style={st(l.s)}><i />{l.s.name}<strong>{val(l.v)}</strong>{l.note && <small>{nb(l.note)}</small>}</span>)}
            </div>
          )}
        </>
      )}
    </div>
  )
}

function Graphique({ spec, label, icone, coul, vise, depuis, trou, info }: { spec: LineSpec; label: string; icone: NomIcone; coul: Choix; vise: string | null; depuis?: string; trou: string; info: string }) {
  const [vue, setVue] = useState<Affichage>("graphique")
  return (
    <div role="region" aria-label={label} className="pi-carte pi-bloc">
      <Titre depuis={depuis} icone={icone} info={<Info titre={label} label={`Comment lire « ${label} »`}><p>{nb(info)}</p></Info>} fin={<SegAffichage value={vue} onChange={setVue} label={`Affichage : ${label}`} />}>{label}</Titre>
      {vue === "graphique" ? <Courbes spec={spec} label={label} coul={coul} vise={vise} trou={trou} /> : <Valeurs spec={spec} label={label} />}
    </div>
  )
}

const AU_DEPART = 4
export function Trafic({ d }: { d: OverviewData }) {
  const { msgChart, viewerChart, chartOf, volLabel } = d
  const pas = msgChart.pas?.unite ?? "jour", moyenne = pas === "semaine" || pas === "mois", parQuoi = PAS_DIT[pas]
  const chaines = msgChart.series, cle = chaines.map((s) => s.c).join()
  // le choix vaut tant que les mêmes chaînes sont tracées ; sinon on repart des quatre premières
  const [choix, setChoix] = useState<{ cle: string; coul: Choix } | null>(null)
  const [vise, setVise] = useState<string | null>(null)
  const coul = useMemo(() => (choix?.cle === cle ? choix.coul : new Set(chaines.slice(0, AU_DEPART).map((s) => s.c))), [choix, cle, chaines])
  const basculer = (c: string) => { const s = new Set(coul); if (!s.delete(c)) s.add(c); setChoix({ cle, coul: s }) }
  const teinte = useTeinte()
  const cachees = chartOf.total - chartOf.shown
  // heures sans écoute : hachurées quand aucune chaîne n'a de valeur
  const trous = !!msgChart.pas?.T.some((t) => t.vide)
  return (
    <>
      <div role="region" aria-label="Chaînes affichées" className="pi-carte pi-bloc">
        <Titre depuis={volLabel} icone="planete" info={
          <Info titre="Chaînes affichées" label="Quelles chaînes sont dans les graphiques">
            <p>Les graphiques montrent les {chartOf.shown} chaînes qui ont le plus écrit sur la période. Les quatre premières sont en couleur, les autres en gris violet : clique sur un nom pour changer ce choix, dans les deux graphiques à la fois.</p>
            <p>Une courbe qui s’arrête avec sa planète : plus de valeur ensuite, le plus souvent parce que le live est terminé. Hachuré : aucune chaîne tracée n’a de valeur ; aujourd’hui heure par heure, c’est aussi une heure sans écoute (PC éteint ou en veille, chat coupé).</p>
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
        <Graphique spec={msgChart} label={TITRE_MESSAGES[pas]} icone="bulle" coul={coul} vise={vise} depuis={volLabel} trou="aucun message" info={moyenne
          ? `Messages de chaque chaîne, ${parQuoi} : en moyenne par journée terminée, pour que des tranches de longueurs différentes se comparent ; le total est dans l’étiquette et le tableau.`
          : pas === "heure" ? "Messages de chaque chaîne dans chaque heure de la journée. En pointillé : l’heure en cours, pas finie." : "Messages de chaque chaîne, jour par jour. En pointillé : aujourd’hui, pas fini."} />
        {/* sans API, pas de courbe des viewers : celle des messages prend toute la largeur */}
        {viewerChart && <Graphique spec={viewerChart} label="Viewers en moyenne" icone="gens" coul={coul} vise={vise} depuis={volLabel} trou="pas de live relevé"
          info={`Moyenne des viewers annoncés par Twitch pendant les lives de chaque chaîne (un relevé toutes les 2 minutes), ${parQuoi} ; le maximum est dans l’étiquette et le tableau.`} />}
      </div>
      {(cachees > 0 || trous) && (
        <p className="pi-hors">
          {cachees > 0 && <>Les graphiques montrent les {chartOf.shown} chaînes qui ont le plus écrit sur la période, sur {chartOf.total} suivies. Les autres ont leurs courbes dans l’onglet Par chaîne. </>}
          {trous && <>Hachuré : aucune valeur, ou une heure sans écoute (PC éteint ou en veille, chat coupé).</>}
        </p>
      )}
    </>
  )
}
