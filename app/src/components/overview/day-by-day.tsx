// Vue d'ensemble → Jour par jour : une mesure à la fois (pic de viewers simultanés annoncé, viewers actifs, messages), en courbe ou en
// tableau. Les journées et leur fenêtre viennent de jours.ts. Le trait plein relie les journées terminées ; aujourd'hui, en cours, est en
// pointillé ; une journée sans agrégat est un trou hachuré, jamais un zéro.
import { useId, useState, type KeyboardEvent } from "react"
import { fmt } from "@/lib/format"
import { niveau, partEcoutee, type Couvertures } from "@/lib/couverture"
import { addDays } from "@/lib/rollup-memo"
import { dayLbl, dayNum } from "@/lib/time"
import { Avis, doux, hautAxe, Info, LienReglages, nb, pluriel, Seg, SegAffichage, Tableau, Titre, Tube, useCadre, type Affichage, type Colonne } from "@/playful/briques"
import { NoteEcoute, useCouverture } from "@/playful/ecoute"
import { atTime, longDay } from "./dates"
import { noon, type Day, type Jours, type Mesure } from "./jours"

const MESURES: { k: Mesure; label: string; phrase: string }[] = [
  { k: "peak", label: "Viewers", phrase: "pic de viewers simultanés, nombre annoncé par Twitch" },
  { k: "actives", label: "Viewers actifs", phrase: "personnes distinctes qui ont écrit" },
  { k: "msgs", label: "Messages", phrase: "messages dans le chat" },
]
const DEFAUT: Mesure = "actives"
const f = (n: number) => nb(fmt(n))
/** « écoute 44 % » sur une journée lacunaire. Le pic de viewers vient de l'API Twitch, lue par le même collecteur : il souffre du même trou. */
const trou = (e: Couvertures, c: Day) => { const p = c.today || c.none ? undefined : e.get(c.d); return p != null && niveau(p) === "lacunaire" ? `écoute ${partEcoutee(p)}` : null }
const approx = (m: Mesure, c: Day) => (m === "actives" && !c.today ? "≈\u00a0" : "")
const jourCourt = (c: Day) => nb(dayLbl(noon(c.d)).replace(/ [^ ]+$/, ""))
/** Graduation courte : « 30 k », « 2,5 k », « 800 ». */
const grad = (v: number, max: number) => (v === 0 ? "0" : max >= 1e6 ? `${nb((v / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 2 }))}\u00a0M` : max >= 2000 ? `${nb((v / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 }))}\u00a0k` : f(v))

function Courbe({ cols, m, e }: { cols: Day[]; m: Mesure; e: Couvertures }) {
  const id = useId()
  const [ref, { w, h, u }] = useCadre()
  const [choix, setChoix] = useState<string | null>(null) // journée montrée (sa date)
  const mesure = MESURES.find((x) => x.k === m)!
  const n = cols.length, dernier = n - 1
  const connus = cols.flatMap((c, i) => (c[m] == null ? [] : [i]))
  const i = connus.find((k) => cols[k].d === choix) ?? connus.at(-1)
  const lire = (k: number) => `${cols[k].today ? "Aujourd’hui, en cours" : longDay(noon(cols[k].d))} : ${approx(m, cols[k]) ? "environ " : ""}${f(cols[k][m]!)}${m === "peak" && cols[k].peakAt ? ` à ${atTime(cols[k].peakAt!)}` : ""}${trou(e, cols[k]) ? `, ${trou(e, cols[k])}` : ""}`
  const vers = (k: number | undefined) => k != null && setChoix(cols[k].d)
  const touche = (e: KeyboardEvent) => {
    const p = connus.indexOf(i!)
    const but = { ArrowRight: p + 1, ArrowUp: p + 1, ArrowLeft: p - 1, ArrowDown: p - 1, PageUp: p + 7, PageDown: p - 7, Home: 0, End: connus.length - 1 }[e.key]
    if (but == null) return
    e.preventDefault()
    vers(connus[Math.min(connus.length - 1, Math.max(0, but))])
  }

  const G = 3.6 * u, D = 1.7 * u, H = 1.5 * u, B = 1.75 * u, x0 = G + (n > 14 ? 0.5 : 1.6) * u
  const pas = n > 1 ? (w - D - x0) / dernier : 0
  const X = (k: number) => (n > 1 ? x0 + k * pas : (x0 + w - D) / 2)
  const max = hautAxe(Math.max(1, ...connus.map((k) => cols[k][m]!)))
  const Y = (v: number) => h - B - (v / max) * (h - H - B)
  // tronçons de journées terminées qui se suivent, puis aujourd'hui en pointillé
  const troncons: number[][] = []
  for (const k of connus) if (!cols[k].today) { const t = troncons.at(-1); if (t && t.at(-1) === k - 1) t.push(k); else troncons.push([k]) }
  const jour = connus.at(-1) === dernier ? dernier : null, veille = jour != null && connus.at(-2) === dernier - 1 ? dernier - 1 : null
  const P = (k: number): [number, number] => [X(k), Y(cols[k][m]!)]
  // trous : journées sans valeur
  const trous: [number, number][] = []
  cols.forEach((c, k) => { if (c[m] == null) { const t = trous.at(-1); if (t && t[1] === k - 1) t[1] = k; else trous.push([k, k]) } })
  const dense = n > 14, chaque = Math.max(1, Math.ceil((n * 5.6 * u) / Math.max(1, w - G)))
  const rond = dense ? 0.24 : 0.38

  return (
    <div className="pi-graph" ref={ref}>
      {i == null ? (
        <p className="pi-rien">Aucun chiffre pour l’instant sur {n > 1 ? "ces journées" : "cette journée"}.</p>
      ) : w > 120 && (
        <>
          <svg viewBox={`0 0 ${w} ${h}`} role="slider" tabIndex={0} aria-label={`${mesure.label}, jour par jour : ${mesure.phrase}`} aria-valuemin={0} aria-valuemax={connus.length - 1} aria-valuenow={connus.indexOf(i)} aria-valuetext={lire(i)} onKeyDown={touche}
            onPointerMove={(e) => {
              const x = ((e.clientX - e.currentTarget.getBoundingClientRect().left) * w) / e.currentTarget.getBoundingClientRect().width
              vers(connus.reduce((a, k) => (Math.abs(X(k) - x) < Math.abs(X(a) - x) ? k : a), connus[0]))
            }}>
            <defs>
              <linearGradient id={id + "a"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--pi-tube)" stopOpacity=".42" /><stop offset="1" stopColor="var(--pi-tube)" stopOpacity=".05" /></linearGradient>
              <pattern id={id + "h"} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="9" fill="var(--pi-piste)" /></pattern>
            </defs>
            {[0, 1, 2, 3, 4].map((k) => { const v = (max * k) / 4; return (
              <g key={k}><line x1={G} x2={w - 0.4 * u} y1={Y(v)} y2={Y(v)} stroke="var(--pi-trait)" strokeWidth="1.5" /><text x={G - 0.6 * u} y={Y(v) + 0.28 * u} textAnchor="end">{grad(v, max)}</text></g>
            ) })}
            {trous.map(([a, b]) => {
              const xa = a === 0 ? G : X(a) - pas * 0.42, xb = Math.min(w - 0.4 * u, X(b) + pas * 0.42), texte = m === "peak" && cols.slice(a, b + 1).some((c) => !c.none) ? "pic non connu" : "pas de données"
              return (
                <g key={a}>
                  <rect x={xa} y={H} width={Math.max(3, xb - xa)} height={h - H - B} rx={Math.min(0.9 * u, (xb - xa) / 3)} fill={`url(#${id}h)`} opacity=".8"><title>{texte}</title></rect>
                  {xb - xa > 8.5 * u && <text className="pi-trou" x={(xa + xb) / 2} y={(H + h - B) / 2 + 0.3 * u} textAnchor="middle">{texte}</text>}
                </g>
              )
            })}
            {cols.map((c, k) => { const dit = trou(e, c), l = Math.min((n > 1 ? pas : w) * 0.4, 0.9 * u); return dit && <line key={c.d} className="pi-incomplet" x1={X(k) - l} x2={X(k) + l} y1={h - B} y2={h - B} strokeWidth={0.28 * u}><title>{dit}</title></line> })}
            {troncons.map((t) => {
              const p = t.map(P), aire = t.at(-1) === veille ? [...p, P(jour!)] : p
              return (
                <g key={t[0]}>
                  {aire.length > 1 && <path d={`${doux(aire)}L${aire.at(-1)![0]} ${h - B}L${aire[0][0]} ${h - B}Z`} fill={`url(#${id}a)`} />}
                  {p.length > 1 && <Tube d={doux(p)} l={(dense ? 0.26 : 0.36) * u} />}
                </g>
              )
            })}
            {veille != null && <path d={`M${P(veille).join(" ")}L${P(jour!).join(" ")}`} stroke="var(--pi-tube)" strokeWidth={0.3 * u} strokeDasharray={`${0.1 * u} ${0.56 * u}`} strokeLinecap="round" />}
            {connus.map((k) => (dense && k !== i && k !== jour && troncons.some((t) => t.includes(k) && t.length > 1) ? null : (
              <circle key={k} cx={X(k)} cy={Y(cols[k][m]!)} r={(k === i ? 0.5 : rond) * u} fill="#fff" stroke="var(--pi-tube)" strokeWidth={0.2 * u} />
            )))}
            {cols.map((c, k) => {
              if (c.today) return <text key={c.d} className="pi-fort" x={w - 0.2 * u} y={h - 0.3 * u} textAnchor="end">{w < 42 * u || dense ? "auj." : "auj., en cours"}</text>
              if (k % chaque || X(k) > w - (w < 42 * u || dense ? 4.4 : 7.4) * u) return null
              return <text key={c.d} x={X(k)} y={h - 0.3 * u} textAnchor="middle">{dense ? dayNum(noon(c.d)) : jourCourt(c)}</text>
            })}
          </svg>
          <div className="pi-etiq" aria-hidden style={{ left: Math.max(G + 2.4 * u, Math.min(X(i), w - 2.9 * u)), top: Y(cols[i][m]!) - 0.95 * u, "--d": `${Math.max(0, X(i) - w + 2.9 * u) + Math.min(0, X(i) - G - 2.4 * u)}px` } as React.CSSProperties}>
            {approx(m, cols[i])}{f(cols[i][m]!)}{(dense || i !== jour) && <small>{cols[i].today ? "aujourd’hui" : jourCourt(cols[i])}</small>}
          </div>
        </>
      )}
    </div>
  )
}

function Journees({ cols, e }: { cols: Day[]; e: Couvertures }) {
  const v = (x: number | null, avant = "") => (x == null ? "—" : avant + f(x))
  const colonnes: Colonne<Day>[] = [
    { tete: "Jour", gauche: true, cell: (c) => (c.today ? "Aujourd’hui, en cours" : <>{longDay(noon(c.d))}{trou(e, c) && <small>{trou(e, c)}</small>}</>) },
    { tete: "Viewers, pic", cell: (c) => <>{v(c.peak)}{c.peak != null && c.peakAt != null && <small>à {atTime(c.peakAt)}</small>}</> },
    { tete: "Viewers actifs", cell: (c) => v(c.actives, approx("actives", c)) },
    { tete: "Messages", cell: (c) => v(c.msgs) },
    { tete: "Chaînes", titre: "Chaînes avec des messages", cell: (c) => v(c.chans) },
  ]
  return <div className="pi-graph"><div className="pi-defile" role="region" tabIndex={0} aria-label="Jour par jour, tableau"><Tableau serre cols={colonnes} rows={cols.filter((c) => !c.none).reverse()} cle={(c) => c.d} /></div></div>
}

/** Ce qui empêche de lire les journées passées : dit dans le bloc, au-dessus du graphique. */
function Souci({ j }: { j: Jours }) {
  const { st, info, days } = j
  if (st.s === "none") return <Avis>Les journées passées demandent une base Supabase à jour. Relie la base dans <LienReglages /> ; si elle est déjà reliée, rejoue schema.sql dans le SQL Editor de Supabase. Seule la journée en cours est montrée.</Avis>
  if (st.s === "error") return <Avis erreur><b>Les journées passées n’ont pas pu être lues.</b> Réessaie dans un instant ; si ça dure, vérifie la connexion à la base dans <LienReglages />. Message reçu : <code>{st.msg}</code></Avis>
  if (st.s === "ok" && info.outdated) return <Avis>Viewers actifs et pic des journées passées : la base n’est pas à jour, rejoue schema.sql dans le SQL Editor de Supabase.{info.done < days - 1 && <> {info.done} {pluriel(info.done, "journée agrégée", "journées agrégées")} sur les {days - 1} précédentes.</>}</Avis>
  return null
}

/** Ce que couvre la fenêtre, quand il manque des journées. */
function Couverture({ j }: { j: Jours }) {
  const { st, info, days, today } = j
  const asked = days - 1, { done, peaks, firstDone } = info
  if (st.s !== "ok" || info.outdated || (done >= asked && peaks >= done)) return null
  return (
    <p>
      {done === 0 ? (
        <>Aucune journée passée agrégée pour l’instant : les agrégats se calculent chaque nuit pour la veille. Seule la journée en cours est montrée.</>
      ) : done < asked ? (
        <>
          {done} {pluriel(done, "journée terminée agrégée", "journées terminées agrégées")}{days !== 366 && <> sur les {asked} précédentes</>}, plus aujourd’hui en cours.{" "}
          {days === 7
            ? <>Une journée s’ajoute chaque nuit{firstDone && firstDone > addDays(today.d, -asked) ? <> ; rien avant le {dayNum(noon(firstDone))}</> : null}.</>
            : days === 366
              ? <>C’est tout l’historique agrégé{firstDone ? <> : depuis le {dayNum(noon(firstDone))}</> : null}.</>
              : <>L’échelle de {days} jours sera complète au plus tôt le {longDay(noon(addDays(today.d, asked - done))).replace(/^\S+ /, "")}.</>}
        </>
      ) : null}
      {done > 0 && peaks < done && <> Pic de viewers connu pour {peaks === 0 ? "aucune" : peaks} des {done} journées : il ne se calcule que tant que les relevés du jour sont en base, puis une journée par nuit.</>}
    </p>
  )
}

export function DayByDay({ j, periode }: { j: Jours; periode?: string }) {
  const [m, setM] = useState<Mesure>(DEFAUT)
  const [vue, setVue] = useState<Affichage>("graphique")
  const { uniq, days, info, st } = j
  const e = useCouverture(days)
  return (
    <div role="region" aria-label="Jour par jour" className="pi-carte pi-bloc" aria-busy={st.s === "loading"}>
      <Titre icone="barres"
        info={
          <Info titre="Jour par jour, comment lire" label="Comment lire le jour par jour">
            {periode === "today" && <p>Sur les 7 dernières journées (6 terminées + aujourd’hui) : la période « Aujourd’hui » n’en compte qu’une.</p>}
            <Couverture j={j} />
            <p><b>Viewers</b> : le plus haut total relevé au même moment sur toutes tes chaînes suivies (un relevé toutes les 2 min) ; quelqu’un qui regarde deux lives compte deux fois.</p>
            <p><b>Viewers actifs</b> : personnes distinctes qui ont écrit au moins un message, toutes chaînes ; estimées à ± 2,3 % pour les journées passées (≈), exactes pour aujourd’hui.</p>
            <p>Les deux ne mesurent pas la même chose : ne les divise pas l’un par l’autre. En pointillé : aujourd’hui, pas fini. Hachuré : une journée sans chiffre.</p>
            <p>Ce bloc suit la période (7 journées pour « Aujourd’hui », tout l’historique agrégé pour « Tout »), mais pas le filtre de langue. Les journées passées gardent les chaînes suivies ces jours-là, même retirées depuis.</p>
            {uniq && uniq.days > 1 && <p>Sur {uniq.days < days ? `les ${uniq.days} journées terminées disponibles` : `les ${uniq.days} dernières journées terminées`}, <b>≈ {f(uniq.net)} viewers actifs uniques</b> au total : une même personne n’y compte qu’une fois, les journées ne s’additionnent pas.</p>}
          </Info>
        }
        fin={<>
          {vue === "graphique" && <Seg className="pi-petit" label="Mesure" value={m} onChange={setM} choix={MESURES.map((x) => ({ k: x.k, label: x.label }))} />}
          <SegAffichage value={vue} onChange={setVue} label="Affichage du jour par jour" />
        </>}>Jour par jour</Titre>
      <Souci j={j} />
      {st.s === "loading" ? <div className="pi-graph"><p className="pi-rien" role="status">Chargement des journées passées…</p></div>
        : vue === "tableau" ? <Journees cols={info.cols} e={e} /> : <Courbe cols={info.cols} m={m} e={e} />}
      {st.s === "ok" && <NoteEcoute c={e} jours={info.cols.filter((c) => !c.today && !c.none).map((c) => c.d)} trait={vue === "graphique"} />}
    </div>
  )
}
