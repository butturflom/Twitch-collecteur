// Chat → « Ambiance » : ce qui s'écrit au fil du temps (types de messages et tonalités, en part des messages), au pas de la période, puis
// les emotes et les mots.
// Une couleur par famille, jamais seule : nom au bout du trait (ou légende sur téléphone), lecture sous le curseur, vue tableau.
// Emotes et mots en texte seulement : aucune image tierce (IDEES.md A1).
import { useId, useMemo, useState, type CSSProperties } from "react"
import { Graphe } from "@/components/channel/courbes"
import { dayKey, dayLbl, dayNum, hhmm, when } from "@/lib/time"
import { doux, hautAxe, Info, Jauge, nb, Titre, useCadre } from "@/playful/briques"
import { domaine, heures, trousDe, uneSur, val, Valeurs, versPoint, zones, type Zone } from "@/playful/courbes"
import type { ChatData, LineSpec } from "@/legacy/bridge"
import { f, p } from "./tete"

const DAY = 86400000
type Famille = "ambre" | "rose" | "canard" | "violet"
/** La famille de chaque série (noms posés par renderChat, legacy.js). */
const FAMILLE: Record<string, Famille> = { Réactions: "ambre", Interactions: "violet", Commentaires: "canard", Rire: "ambre", Hype: "rose", Négatif: "canard", Questions: "violet" }
const pc = (v: number) => `${val(v)}\u00a0%`

/** Plusieurs séries en pourcentage sur le même axe. Au pas de la période (spec.pas) : une valeur par tranche, à 0, 1, 2… Sinon par tranches
 *  de 10 minutes, sur axe : partagé par les deux graphiques, une pointe se lit en face de l'autre. */
function Faisceau({ spec, label, axe }: { spec: LineSpec; label: string; axe: [number, number] }) {
  const pas = spec.pas, nT = pas?.T.length ?? 0
  const id = useId()
  const [ref, { w, h, u }] = useCadre()
  const [n, setN] = useState<number | null>(null)
  const { S, xs, max, Z } = useMemo(() => {
    const S = spec.series.map((s) => ({ nom: s.name, fam: FAMILLE[s.name] ?? "violet", pts: s.pts, v: new Map(s.pts.filter((q): q is [number, number] => q[1] != null)) }))
    const xs = [...new Set(S.flatMap((s) => [...s.v.keys()]))].sort((a, b) => a - b)
    const haut = S.reduce((m, s) => { for (const v of s.v.values()) if (v > m) m = v; return m }, spec.yFloor || 1)
    const Z: Zone[] = !spec.pas ? zones(spec, axe, "pas assez de messages")
      : trousDe(spec.pas.T, (i) => S.every((s) => !s.v.has(i)), "pas assez de messages").map(([a, b, texte]) => ({ de: a - 0.42, a: b + 0.42, texte }))
    return { S, xs, max: Math.min(100, hautAxe(haut)), Z }
  }, [spec, axe])

  const [x0, x1] = nT ? [-0.5, nT - 0.5] : [axe[0], Math.max(axe[1], axe[0] + 60000)], etroit = w < 27 * u
  const G = 3.3 * u, D = etroit ? 0.6 * u : 8.1 * u, H = 0.95 * u, B = 1.7 * u
  const X = (t: number) => G + ((t - x0) / (x1 - x0)) * (w - G - D), Y = (v: number) => h - B - (v / max) * (h - H - B)
  const plusieurs = !pas && dayKey(x0) !== dayKey(x1), ax = pas ? null : heures(x0, x1, Math.max(2, Math.floor((w - G - D) / (5.2 * u))))
  const date = (t: number) => (ax!.pas >= DAY || (plusieurs && hhmm(t) === "00h00") ? (ax!.pas >= 2 * DAY || etroit ? dayNum(t) : nb(dayLbl(t).replace(/ [^ ]+$/, ""))) : `${Number(hhmm(t).slice(0, 2))}h`)
  const quand = (t: number) => nb(pas ? pas.T[t].long : plusieurs ? when(t) : hhmm(t))
  // au pas de la période : une étiquette sur « chaque », en partant de la dernière
  const rangs: number[] = []
  if (pas && w > 120) for (let i = nT - 1, chaque = uneSur(pas.T, (w - G - D) / u); i >= 0; i -= chaque) rangs.push(i)

  // un chemin par série, coupé aux trous ; un point isolé devient un rond. Gardé en mémoire : le curseur ne le redessine pas.
  const traits = useMemo(() => {
    const l = (xs.length > 300 ? 0.15 : 0.2) * u
    return S.map((s) => {
      const T: [number, number][][] = []
      let ouvert = false
      for (const [t, v] of s.pts) {
        if (v == null) { ouvert = false; continue }
        if (!ouvert) T.push([])
        T[T.length - 1].push([X(t), Y(v)])
        ouvert = true
      }
      const trait = (P: [number, number][]) => (pas ? doux(P) : "M" + P.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L"))
      // l'heure ou la journée en cours : le dernier morceau en pointillé, sa valeur n'est pas finie
      const fin = T[T.length - 1], enCours = !!pas?.T[nT - 1].encours && s.v.has(nT - 1) && fin.length > 1
      const d = T.map((q, j) => (enCours && j === T.length - 1 ? q.slice(0, -1) : q)).filter((q) => q.length > 1).map(trait).join("")
      // les points : ceux qui sont isolés, et toutes les tranches quand elles sont peu nombreuses
      const points = T.flatMap((q) => (q.length === 1 || (pas && xs.length <= 31) ? q : []))
      return (
        <g key={s.nom} className="pi-fam" data-f={s.fam}>
          <path d={d} stroke="var(--fo)" strokeWidth={l} transform={`translate(0 ${(l * 0.22).toFixed(2)})`} />
          <path d={d} stroke="var(--f)" strokeWidth={l * 0.86} />
          <path d={d} stroke="var(--fr)" strokeWidth={l * 0.24} transform={`translate(0 ${(-l * 0.2).toFixed(2)})`} />
          {enCours && <path d={trait(fin.slice(-2))} fill="none" stroke="var(--f)" strokeWidth={l * 0.7} strokeLinecap="round" strokeDasharray={`${0.1 * u} ${0.55 * u}`} />}
          {points.map(([x, y]) => <circle key={x} cx={x} cy={y} r={(pas ? 0.24 : 0.2) * u} fill="var(--f)" />)}
        </g>
      )
    })
  }, [S, xs, w, h, u, max, x0, x1, etroit, pas]) // X et Y ne dépendent que de ces valeurs

  // noms au bout des traits, écartés s'ils se touchent
  const fin = xs[xs.length - 1], ecart = 1.45 * u
  const bouts = etroit ? [] : S.flatMap((s) => { const v = s.v.get(fin); return v == null ? [] : [{ s, y0: Y(v), y: Y(v) }] }).sort((a, b) => a.y - b.y)
  for (let k = 0; k < 40; k++) bouts.forEach((b, i) => { if (i && b.y - bouts[i - 1].y < ecart) { const e = (ecart - (b.y - bouts[i - 1].y)) / 2; b.y += e; bouts[i - 1].y -= e } })
  if (bouts.length) { const bas = h - B + 0.2 * u - bouts[bouts.length - 1].y; if (bas < 0) bouts.forEach((b) => (b.y += bas)) }

  const i = Math.min(n ?? xs.length - 1, xs.length - 1), t = xs[i], px = X(t)
  const lues = S.flatMap((s) => { const v = s.v.get(t); return v == null ? [] : [{ s, v }] })
  const proche = (x: number) => { let a = 0; xs.forEach((q, k) => { if (Math.abs(q - x) < Math.abs(xs[a] - x)) a = k }); return a }
  return (
    <>
      {etroit && w > 0 && <ul className="pi-lgr">{S.map((s) => <li key={s.nom} className="pi-fam" data-f={s.fam}><i className="pi-pt" />{s.nom}</li>)}</ul>}
      <div className="pi-graph" ref={ref}>
        {w > 120 && (
          <>
            <svg viewBox={`0 0 ${w} ${h}`} role="slider" tabIndex={0} aria-label={`${label}, valeurs sous le curseur`} aria-valuemin={0} aria-valuemax={xs.length - 1} aria-valuenow={i}
              aria-valuetext={`${quand(t)} : ${lues.map((x) => `${x.s.nom} ${pc(x.v)}`).join(", ")}`}
              onKeyDown={(e) => { if (e.key === "Escape") return setN(null); const k = versPoint(e, i, xs.length, pas ? 1 : Math.max(1, Math.round(xs.length / 60))); if (k != null) setN(k) }}
              onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setN(i) }} onBlur={() => setN(null)} onPointerLeave={() => setN(null)}
              onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setN(proche(x0 + ((((e.clientX - r.left) * w) / r.width - G) / (w - G - D)) * (x1 - x0))) }}>
              <defs><pattern id={id} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="9" fill="var(--pi-piste)" /></pattern></defs>
              {[0, 1, 2, 3, 4].map((k) => { const v = (max * k) / 4; return <g key={k}><line x1={G} x2={w - D} y1={Y(v)} y2={Y(v)} stroke="var(--pi-trait)" strokeWidth="1.5" /><text x={G - 0.55 * u} y={Y(v) + 0.28 * u} textAnchor="end">{k % 4 ? (v % 1 ? val(v) : v) : `${v}\u00a0%`}</text></g> })}
              {Z.map((z) => {
                const a = Math.max(G, X(z.de)), b = Math.min(w - D, X(z.a))
                return b > a && (
                  <g key={z.de + z.texte}>
                    <rect x={a} y={H} width={Math.max(4, b - a)} height={h - B - H} rx={Math.min(0.6 * u, (b - a) / 3)} fill={`url(#${id})`} opacity=".8"><title>{pas ? z.texte : `${z.texte}, de ${quand(z.de)} à ${quand(z.a)}`}</title></rect>
                    {b - a > z.texte.length * 0.52 * u + u && <text className="pi-trou" x={(a + b) / 2} y={(H + h - B) / 2 + 0.3 * u} textAnchor="middle">{z.texte}</text>}
                  </g>
                )
              })}
              {pas ? rangs.map((d) => <text key={d} x={Math.min(X(d), w - Math.min(3.6, pas.T[d].court.length * 0.27) * u)} y={h - 0.35 * u} textAnchor="middle">{nb(pas.T[d].court)}</text>)
                : ax!.T.map((d) => <text key={d} className={plusieurs && hhmm(d) === "00h00" && ax!.pas < DAY ? "pi-fort" : undefined} x={Math.min(Math.max(X(d), G + 0.4 * u), w - D)} y={h - 0.35 * u} textAnchor="middle">{date(d)}</text>)}
              {traits}
              {bouts.map(({ s, y0, y }) => {
                const x = w - D + 0.95 * u, de = X(fin)
                return (
                  <g key={s.nom} className="pi-fam" data-f={s.fam}>
                    <path d={`M${de} ${y0}C${de + 0.5 * u} ${y0} ${x - 0.75 * u} ${y} ${x - 0.3 * u} ${y}`} stroke="var(--f)" strokeWidth="1.5" strokeDasharray="1 4" />
                    <circle cx={x} cy={y} r={0.32 * u} fill="var(--f)" />
                    <text x={x + 0.6 * u} y={y + 0.29 * u}>{s.nom}</text>
                  </g>
                )
              })}
              {n != null && (
                <g>
                  <line className="pi-curseur" x1={px} x2={px} y1={H} y2={h - B} />
                  {lues.map((x) => <circle key={x.s.nom} className="pi-fam pi-rep" data-f={x.s.fam} cx={px} cy={Y(x.v)} r={0.36 * u} strokeWidth={0.2 * u} />)}
                </g>
              )}
            </svg>
            {n != null && (
              <div className="pi-lecture" aria-hidden style={px > w * 0.55 ? { right: w - px + 0.9 * u } : { left: px + 0.9 * u }}>
                <b>{quand(t)}</b>
                {[...lues].sort((a, b) => b.v - a.v).map((x) => <span key={x.s.nom} className="pi-fam" data-f={x.s.fam}><i />{x.s.nom}<strong>{pc(x.v)}</strong></span>)}
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}

const plein = (s: LineSpec | null) => !!s?.series.some((x) => x.pts.some((q) => q[1] != null))

/** Comment lire les deux courbes, selon leur pas (undefined : tranches de 10 minutes). */
const LECTURE: Record<string, string> = {
  heure: "Part des messages de chaque heure, à l’heure de Paris ; la dernière est en cours. Une heure de moins de 5 messages n’est pas tracée : elle est hachurée, comme les heures sans écoute.",
  jour: "Part des messages de chaque journée ; aujourd’hui est en cours. Une journée de moins de 5 messages n’est pas tracée : elle est hachurée.",
  semaine: "Part calculée sur tous les messages de la semaine réunis, pas une moyenne de journées. Sous 5 messages, la semaine n’est pas tracée : elle est hachurée.",
  mois: "Part calculée sur tous les messages du mois réunis, pas une moyenne de journées. Sous 5 messages, le mois n’est pas tracé : il est hachuré.",
}

function Courbes({ d }: { d: ChatData }) {
  const pas = d.moodChart.pas
  const axe = useMemo((): [number, number] | undefined => (pas ? [0, 0] : domaine(d.kindChart, d.moodChart)), [pas, d.kindChart, d.moodChart])
  const tranches = <p>{nb(pas ? LECTURE[pas.unite] : "Par tranches de 10 minutes. Une tranche de moins de 5 messages n’est pas tracée : elle est hachurée, comme les moments sans écoute.")}</p>
  // au pas de la période, la plage est celle des messages analysés ; sinon celle du détail par minute
  const plage = { couvert: pas ? "textes" as const : "mins" as const, depuis: pas ? d.talkDepuis : undefined }
  const vide = (texte: string) => <div className="pi-graph"><p className="pi-rien">{texte}</p></div>
  return (
    <div className="pi-r2 pi-egal pi-duo-c">
      <Graphe titre="Réactions ou interactions" icone="bulle" {...plage} tableau={plein(d.kindChart) && <Valeurs spec={d.kindChart!} label="Types de messages au fil du temps" />}
        info={<Info titre="Réactions ou interactions" label="Comment lire ces courbes"><p>Part des réactions, des interactions et des commentaires parmi les messages triés.</p>{tranches}</Info>}>
        {axe && plein(d.kindChart) ? <Faisceau spec={d.kindChart!} label="Types de messages au fil du temps" axe={axe} /> : vide("Pas encore de messages triés sur cette période.")}
      </Graphe>
      <Graphe titre="Ambiance au fil du temps" icone="pouls" {...plage} tableau={plein(d.moodChart) && <Valeurs spec={d.moodChart} label="Ambiance du chat au fil du temps" />}
        info={<Info titre="Ambiance au fil du temps" label="Comment lire ces courbes"><p>Part des messages de chaque tonalité.</p>{tranches}</Info>}>
        {axe && plein(d.moodChart) ? <Faisceau spec={d.moodChart} label="Ambiance du chat au fil du temps" axe={axe} /> : vide("Pas encore de messages analysés sur cette période.")}
      </Graphe>
    </div>
  )
}

interface Ligne { k: string; v: number; share?: number | null }

/** Rang, nom, nombre et barre relative au premier, en deux colonnes. */
const Liste = ({ rows, debut = 1, max }: { rows: Ligne[]; debut?: number; max: number }) => (
  <ol className="pi-rgs pi-rgs-2" start={debut} style={{ "--r": Math.ceil(rows.length / 2) } as CSSProperties}>
    {rows.map((r, i) => (
      <li key={r.k}>
        <span className="pi-rg" aria-hidden>{debut + i}</span>
        <div><p><b title={r.k}>{r.k}</b><span className="pi-rgs-v"><b>{f(r.v)}</b>{r.share != null && ` · ${p(r.share)}`}</span></p><Jauge part={r.v / max} /></div>
      </li>
    ))}
  </ol>
)

function Emotes({ rows, depuis }: { rows: ChatData["emotes"]; depuis?: string }) {
  const podium = rows.length >= 3, reste = podium ? rows.slice(3) : rows
  return (
    <div role="region" aria-label="Emotes" className="pi-carte pi-bloc">
      <Titre couvert="textes" depuis={depuis} icone="autocollant" fin={rows.length > 0 && <span className="pi-unite">nombre, et part des messages</span>} info={
        <Info titre="Emotes" label="Quelles emotes sont comptées"><p>Emotes Twitch, 7TV, BTTV et FFZ, reconnues par leur nom. Aucune image n’est chargée depuis ces services.</p><p>{nb("Au-delà de 30 jours, les emotes sont comptées par mois entiers, à partir des 100 plus utilisées de chaque chaîne chaque mois.")}</p></Info>
      }>Emotes</Titre>
      {podium && (
        <ol className="pi-marches">
          {[1, 0, 2].map((i) => (
            <li key={rows[i].k} value={i + 1} data-rang={i + 1}>
              <b title={rows[i].k}>{rows[i].k}</b>
              <span><strong>{f(rows[i].v)}</strong>{rows[i].share != null && ` · ${p(rows[i].share)}`}</span>
              <i aria-hidden>{i + 1}</i>
            </li>
          ))}
        </ol>
      )}
      {reste.length > 0 ? <Liste rows={reste} debut={podium ? 4 : 1} max={rows[0].v} /> : !podium && <p className="pi-expl">Pas encore d’emote relevée sur cette période.</p>}
    </div>
  )
}

export function Ambiance({ d }: { d: ChatData }) {
  return (
    <>
      <Courbes d={d} />
      <div className="pi-r2 pi-egal">
        <Emotes rows={d.emotes} depuis={d.wordsDepuis} />
        <div role="region" aria-label="Mots les plus utilisés" className="pi-carte pi-bloc">
          <Titre couvert="textes" depuis={d.wordsDepuis} icone="mots" info={
            <Info titre="Mots les plus utilisés" label="Quels mots sont comptés"><p>Depuis le collecteur 1.1, les emotes 7TV, BTTV et FFZ ne comptent plus comme des mots. Les jours d’avant peuvent encore en contenir.</p><p>{nb("Au-delà de 30 jours, les mots sont comptés par mois entiers, à partir des 300 plus dits de chaque chaîne chaque mois.")}</p></Info>
          }>Mots les plus utilisés</Titre>
          {d.words.length ? <Liste rows={d.words} max={d.words[0].v} /> : <p className="pi-expl">Pas encore de mot relevé sur cette période.</p>}
        </div>
      </div>
    </>
  )
}
