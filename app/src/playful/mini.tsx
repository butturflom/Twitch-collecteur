// Mini-graphiques des chiffres clés (Vue d'ensemble et Par chaîne) : barres des dernières journées, courbe des messages.
import { useId } from "react"
import { fmt } from "@/lib/format"
import { dayLbl } from "@/lib/time"
import { doux, Tube, useCadre } from "./briques"

/** Une journée (« 2026-12-25 ») et sa valeur ; null : pas de chiffre ce jour-là. nom : ce qu'en dit l'étiquette, pour une barre qui n'est
 *  pas une journée (heure, semaine, mois ; d est alors sa clé). today : pas finie. */
export interface Journee { d: string; v: number | null; today?: boolean; nom?: string }

/** Mini-barres des dernières journées (30 au plus). Aujourd'hui, pas fini, est hachuré ; une journée sans chiffre garde un socle.
 *  legende : ce que vaut une barre, écrit dessous ; quelques barres seulement (premiers mois) sont alors plus larges. */
export function MiniBarres({ cols, label, legende }: { cols: Journee[]; label: string; legende?: string }) {
  const id = useId()
  const [ref, { w, h, u }] = useCadre()
  const vues = cols.slice(-30), n = vues.length, max = Math.max(0, ...vues.map((c) => c.v ?? 0))
  const pas = w / n, l = Math.min(pas * 0.62, (legende && n < 5 ? 2.6 : 1.7) * u)
  const dit = (c: Journee) => `${c.nom ?? (c.today ? "aujourd’hui" : dayLbl(Date.parse(c.d + "T12:00:00Z")))} : ${c.v == null ? "pas de chiffre" : fmt(c.v)}`
  const barres = (
    <div className="pi-viz" ref={ref}>
      {w > 0 && max > 0 && (
        <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`${label}, ${legende ?? (vues[0].nom ? "au fil de la période" : n > 1 ? `${n} dernières journées` : vues[0].today ? "aujourd’hui" : "une journée")}`}>
          <defs>
            <linearGradient id={id + "b"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--pi-barre-haut)" /><stop offset="1" stopColor="var(--pi-barre-bas)" /></linearGradient>
            <pattern id={id + "h"} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="var(--pi-hachure-fond)" /><rect width="3.4" height="7" fill="var(--pi-hachure-trait)" /></pattern>
          </defs>
          {vues.map((c, i) => {
            const x = pas * i + (pas - l) / 2, v = c.v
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
  return legende && max > 0 ? <>{barres}<p className="pi-leg">{legende}</p></> : barres
}

/** Mini-courbe : les messages par heure ou par jour (msgTrend dans legacy.js), depuis zéro ; ou une autre mesure (nom), depuis « bas »
 *  quand ses variations seraient invisibles à cette taille. */
export function MiniCourbe({ pts, label, nom = "Messages", bas = 0 }: { pts: number[]; label: string; nom?: string; bas?: number }) {
  const id = useId()
  const [ref, { w, h, u }] = useCadre()
  const max = Math.max(bas + 1, ...pts), P = pts.map((v, i): [number, number] => [4 + (i * (w - 9)) / (pts.length - 1), h - 3 - ((v - bas) / (max - bas)) * (h - 8)])
  const d = pts.length > 24 ? "M" + P.map((p) => p.join(" ")).join("L") : doux(P, 0.08)
  return (
    <div className="pi-viz" data-courbe="" ref={ref}>
      {w > 0 && (
        <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`${nom}, ${label}`}>
          <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--pi-tube)" stopOpacity=".42" /><stop offset="1" stopColor="var(--pi-tube)" stopOpacity=".04" /></linearGradient></defs>
          <path d={`${d}L${P.at(-1)![0]} ${h}L${P[0][0]} ${h}Z`} fill={`url(#${id})`} />
          <Tube d={d} l={0.26 * u} />
        </svg>
      )}
    </div>
  )
}
