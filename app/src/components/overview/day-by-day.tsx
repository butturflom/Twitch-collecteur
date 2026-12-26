// Vue d'ensemble → l'évolution au pas de la période : « Heure par heure » (Aujourd'hui), « Jour par jour » (7 jours), « Semaine par semaine »
// (30 jours), « Mois par mois » (90 jours, Tout). Une mesure à la fois (pic de viewers simultanés annoncé, viewers actifs, messages), en
// courbe ou en tableau. Les tranches viennent de jours.ts : le pic est le plus haut de la tranche ; viewers actifs et messages, par
// semaine et par mois, sont en moyenne par journée terminée. L'heure ou la journée en cours est en pointillé ; une tranche sans donnée
// est un trou hachuré, jamais un zéro.
import { useId, useState, type KeyboardEvent } from "react"
import { fmt } from "@/lib/format"
import { niveau, partEcoutee, type Couvertures } from "@/lib/couverture"
import { PAS_DIT, type Pas } from "@/lib/periodes"
import { addDays } from "@/lib/rollup-memo"
import { dayNum } from "@/lib/time"
import { Avis, doux, hautAxe, Info, LienReglages, nb, pluriel, Seg, SegAffichage, Tableau, Titre, Tube, useCadre, type Affichage, type Colonne } from "@/playful/briques"
import { uneSur } from "@/playful/courbes"
import { NoteEcoute, useCouverture } from "@/playful/ecoute"
import { atTime, dayTime, longDay } from "./dates"
import { noon, type Col, type Jours, type Mesure } from "./jours"

const MESURES: { k: Mesure; label: string; phrase: string }[] = [
  { k: "peak", label: "Viewers", phrase: "pic de viewers simultanés, nombre annoncé par Twitch" },
  { k: "actives", label: "Viewers actifs", phrase: "personnes distinctes qui ont écrit" },
  { k: "msgs", label: "Messages", phrase: "messages dans le chat" },
]
const DEFAUT: Mesure = "actives"
const TITRES: Record<Pas, string> = { heure: "Heure par heure", jour: "Jour par jour", semaine: "Semaine par semaine", mois: "Mois par mois" }
const TRANCHE: Record<Pas, string> = { heure: "Heure", jour: "Jour", semaine: "Semaine", mois: "Mois" }
const f = (n: number) => nb(fmt(n))
const maj = (s: string) => s[0].toUpperCase() + s.slice(1)
/** Valeur d'une semaine ou d'un mois ramenée à une journée (viewers actifs, messages) ; une tranche qui n'a qu'aujourd'hui est telle quelle. */
const enMoyenne = (m: Mesure, pas: Pas, c: Col) => (pas === "semaine" || pas === "mois") && m !== "peak" && !c.today
/** Les viewers actifs des journées passées sont estimés (≈) ; ceux d'aujourd'hui et de ses heures sont exacts. */
const approx = (m: Mesure, pas: Pas, c: Col) => (m === "actives" && pas !== "heure" && !c.today ? "≈\u00a0" : "")
const quand = (pas: Pas, c: Col) => (pas === "jour" && c.today ? "Aujourd’hui, en cours" : `${maj(c.long)}${c.current ? ", en cours" : ""}`)
const picA = (pas: Pas, c: Col) => (c.peakAt == null ? "" : pas === "jour" ? `à ${atTime(c.peakAt)}` : `le ${dayTime(c.peakAt)}`)
/** Journées mal écoutées d'une tranche : « écoute 44 % » pour une journée, leur nombre pour une semaine ou un mois. Le pic de viewers
 *  vient de l'API Twitch, lue par le même collecteur : il souffre du même trou. */
function trou(e: Couvertures, pas: Pas, c: Col) {
  const bas = c.jours.filter((d) => e.has(d) && niveau(e.get(d)!) === "lacunaire")
  if (!bas.length) return null
  return pas === "jour" ? `écoute ${partEcoutee(e.get(bas[0])!)}` : `${bas.length} ${pluriel(bas.length, "journée écoutée", "journées écoutées")} à moins de 80\u00a0%`
}
/** Graduation courte : « 30 k », « 2,5 k », « 800 ». */
const grad = (v: number, max: number) => (v === 0 ? "0" : max >= 1e6 ? `${nb((v / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 2 }))}\u00a0M` : max >= 2000 ? `${nb((v / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 }))}\u00a0k` : f(v))

function Courbe({ cols, m, pas, e }: { cols: Col[]; m: Mesure; pas: Pas; e: Couvertures }) {
  const id = useId()
  const [ref, { w, h, u }] = useCadre()
  const [choix, setChoix] = useState<string | null>(null) // tranche montrée (sa clé)
  const mesure = MESURES.find((x) => x.k === m)!
  const n = cols.length, dernier = n - 1
  const connus = cols.flatMap((c, i) => (c[m] == null ? [] : [i]))
  const i = connus.find((k) => cols[k].k === choix) ?? connus.at(-1)
  const lire = (k: number) => {
    const c = cols[k]
    return `${quand(pas, c)} : ${approx(m, pas, c) ? "environ " : ""}${f(c[m]!)}${enMoyenne(m, pas, c) ? ` par jour en moyenne${m === "msgs" ? `, ${f(c.msgsTotal!)} au total` : ""}` : ""}${m === "peak" && c.peakAt != null ? ` ${picA(pas, c)}` : ""}${trou(e, pas, c) ? `, ${trou(e, pas, c)}` : ""}`
  }
  const vers = (k: number | undefined) => k != null && setChoix(cols[k].k)
  const touche = (e: KeyboardEvent) => {
    const p = connus.indexOf(i!)
    const but = { ArrowRight: p + 1, ArrowUp: p + 1, ArrowLeft: p - 1, ArrowDown: p - 1, PageUp: p + 7, PageDown: p - 7, Home: 0, End: connus.length - 1 }[e.key]
    if (but == null) return
    e.preventDefault()
    vers(connus[Math.min(connus.length - 1, Math.max(0, but))])
  }

  const G = 3.6 * u, D = 1.7 * u, H = 3.4 * u, B = 1.75 * u, x0 = G + (n > 14 ? 0.5 : 1.6) * u
  const ecart = n > 1 ? (w - D - x0) / dernier : 0
  const X = (k: number) => (n > 1 ? x0 + k * ecart : (x0 + w - D) / 2)
  const max = hautAxe(Math.max(1, ...connus.map((k) => cols[k][m]!)))
  const Y = (v: number) => h - B - (v / max) * (h - H - B)
  // tronçons de tranches finies qui se suivent, puis l'heure ou la journée en cours en pointillé
  const troncons: number[][] = []
  for (const k of connus) if (!cols[k].today) { const t = troncons.at(-1); if (t && t.at(-1) === k - 1) t.push(k); else troncons.push([k]) }
  const jour = connus.at(-1) === dernier && cols[dernier].today ? dernier : null, veille = jour != null && connus.at(-2) === dernier - 1 ? dernier - 1 : null
  const P = (k: number): [number, number] => [X(k), Y(cols[k][m]!)]
  // trous : tranches sans valeur, les voisines de même raison regroupées
  const trous: [number, number, string][] = []
  cols.forEach((c, k) => {
    if (c[m] != null) return
    const texte = c.deaf ? "pas d’écoute" : m === "peak" && !c.none ? "pic non connu" : "pas de données", t = trous.at(-1)
    if (t && t[1] === k - 1 && t[2] === texte) t[1] = k; else trous.push([k, k, texte])
  })
  const dense = n > 14, rond = dense ? 0.24 : 0.38
  // étiquettes de l'axe : une sur « chaque » en partant de la dernière, tenue dans le cadre
  const noms = cols.map((c, k) => ({ court: pas === "jour" && c.today ? (w < 42 * u || dense ? "auj." : "auj., en cours") : k === dernier && c.today && pas === "heure" ? "en cours" : c.court, long: c.long, vide: "" }))
  const dates: { k: number; x: number }[] = []
  for (let k = dernier, chaque = uneSur(noms, (w - G) / u), limite = w; k >= 0; k -= chaque) {
    const demi = noms[k].court.length * 0.26 * u, x = Math.min(X(k), w - demi)
    if (x + demi <= limite) { dates.push({ k, x }); limite = x - demi - 0.5 * u }
  }

  return (
    <div className="pi-graph" ref={ref}>
      {i == null ? (
        <p className="pi-rien">Aucun chiffre pour l’instant sur {pas === "heure" ? "la journée en cours" : "cette période"}.</p>
      ) : w > 120 && (
        <>
          <svg viewBox={`0 0 ${w} ${h}`} role="slider" tabIndex={0} aria-label={`${mesure.label}, ${PAS_DIT[pas]} : ${mesure.phrase}`} aria-valuemin={0} aria-valuemax={connus.length - 1} aria-valuenow={connus.indexOf(i)} aria-valuetext={lire(i)} onKeyDown={touche}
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
            {trous.map(([a, b, texte]) => {
              const xa = a === 0 ? G : X(a) - ecart * 0.42, xb = Math.min(w - 0.4 * u, n > 1 ? X(b) + ecart * 0.42 : w)
              return (
                <g key={a}>
                  <rect x={xa} y={H} width={Math.max(3, xb - xa)} height={h - H - B} rx={Math.min(0.9 * u, Math.max(0, xb - xa) / 3)} fill={`url(#${id}h)`} opacity=".8"><title>{texte}</title></rect>
                  {xb - xa > 8.5 * u && <text className="pi-trou" x={(xa + xb) / 2} y={(H + h - B) / 2 + 0.3 * u} textAnchor="middle">{texte}</text>}
                </g>
              )
            })}
            {cols.map((c, k) => { const dit = trou(e, pas, c), l = Math.min((n > 1 ? ecart : w) * 0.4, 0.9 * u); return dit && <line key={c.k} className="pi-incomplet" x1={X(k) - l} x2={X(k) + l} y1={h - B} y2={h - B} strokeWidth={0.28 * u}><title>{dit}</title></line> })}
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
            {dates.map(({ k, x }) => <text key={cols[k].k} className={cols[k].today ? "pi-fort" : undefined} x={x} y={h - 0.3 * u} textAnchor="middle">{nb(noms[k].court)}</text>)}
          </svg>
          <div className="pi-etiq" aria-hidden style={{ left: Math.max(G + 2.4 * u, Math.min(X(i), w - 2.9 * u)), top: Y(cols[i][m]!) - 0.95 * u, "--d": `${Math.max(0, X(i) - w + 2.9 * u) + Math.min(0, X(i) - G - 2.4 * u)}px` } as React.CSSProperties}>
            {approx(m, pas, cols[i])}{f(cols[i][m]!)}{(dense || i !== jour) && <small>{cols[i].today ? (pas === "heure" ? "en cours" : "aujourd’hui") : nb(cols[i].court)}</small>}
          </div>
        </>
      )}
    </div>
  )
}

function Journees({ cols, pas, e }: { cols: Col[]; pas: Pas; e: Couvertures }) {
  const v = (x: number | null, avant = "") => (x == null ? "—" : avant + f(x))
  const jour = pas === "semaine" || pas === "mois" ? " par jour" : ""
  const colonnes: Colonne<Col>[] = [
    { tete: TRANCHE[pas], gauche: true, cell: (c) => <>{nb(quand(pas, c))}{trou(e, pas, c) && <small>{trou(e, pas, c)}</small>}</> },
    { tete: "Viewers, pic", cell: (c) => <>{v(c.peak)}{c.peak != null && c.peakAt != null && <small>{nb(picA(pas, c))}</small>}</> },
    { tete: `Viewers actifs${jour}`, titre: pas === "heure" ? "Comptés à l’heure de leur premier message du jour" : jour ? "En moyenne, sur les journées terminées" : undefined, cell: (c) => v(c.actives, approx("actives", pas, c)) },
    { tete: `Messages${jour}`, cell: (c) => <>{v(c.msgs)}{jour && !c.today && c.msgsTotal != null && <small>{f(c.msgsTotal)} au total</small>}</> },
    { tete: `Chaînes${jour}`, titre: "Chaînes avec des messages", cell: (c) => v(c.chans) },
  ]
  const label = `${TITRES[pas]}, tableau`
  return <div className="pi-graph"><div className="pi-defile" role="region" tabIndex={0} aria-label={label}><Tableau serre cols={colonnes} rows={cols.filter((c) => !c.none).reverse()} cle={(c) => c.k} /></div></div>
}

/** Ce que vaut un point de la courbe, quand ce n'est pas évident. */
const sens = (m: Mesure, pas: Pas) =>
  pas === "heure" ? (m === "actives" ? "Chaque personne est comptée à l’heure de son premier message du jour." : "")
    : pas === "jour" ? ""
    : m === "peak" ? `Le plus haut pic de chaque ${pas === "semaine" ? "semaine" : "mois"}.`
    : `En moyenne par jour, sur les journées terminées${m === "msgs" ? " ; le total est dans l’étiquette et le tableau" : ""}.`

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

/** Comment lire les heures d'aujourd'hui, ou les journées, semaines et mois passés. */
function Explication({ j }: { j: Jours }) {
  const { pas, days, uniq } = j
  if (pas === "heure") return (
    <>
      <p><b>Viewers</b> : le plus haut total relevé au même moment dans l’heure sur tes chaînes suivies (un relevé toutes les 2 min) ; quelqu’un qui regarde deux lives compte deux fois.</p>
      <p><b>Viewers actifs</b> : chaque personne qui a écrit est comptée une seule fois, à l’heure de son premier message du jour. La somme des heures donne les viewers actifs de la journée ; ce n’est pas le nombre de personnes qui écrivent pendant l’heure.</p>
      <p><b>Messages</b> : les messages de l’heure, toutes tes chaînes suivies.</p>
      <p>En pointillé : l’heure en cours, pas finie. Hachuré : une heure sans chiffre (pas d’écoute, ou pas de relevé).</p>
    </>
  )
  const unite = pas === "semaine" ? "la semaine" : "le mois"
  return (
    <>
      <Couverture j={j} />
      <p><b>Viewers</b> : le plus haut total relevé au même moment {pas === "jour" ? "" : `dans ${unite} `}sur toutes tes chaînes suivies (un relevé toutes les 2 min) ; quelqu’un qui regarde deux lives compte deux fois.</p>
      <p><b>Viewers actifs</b> : personnes distinctes qui ont écrit au moins un message, toutes chaînes ; estimées à ± 2,3 % pour les journées passées (≈), exactes pour aujourd’hui.{pas !== "jour" && <> Par {pas === "semaine" ? "semaine" : "mois"}, c’est la moyenne d’une journée, pas le total de personnes différentes.</>}</p>
      {pas !== "jour" && <p>Viewers actifs et messages sont en moyenne par journée terminée, pour que {pas === "semaine" ? "des semaines" : "des mois"} de longueurs différentes se comparent ; aujourd’hui entre dans le total des messages, pas dans la moyenne.</p>}
      <p>Les viewers et les viewers actifs ne mesurent pas la même chose : ne les divise pas l’un par l’autre. {pas === "jour" ? "En pointillé : aujourd’hui, pas fini." : ""} Hachuré : {pas === "jour" ? "une journée" : pas === "semaine" ? "une semaine" : "un mois"} sans chiffre.</p>
      <p>Les journées passées gardent les chaînes suivies ces jours-là, même retirées depuis.</p>
      {uniq && uniq.days > 1 && <p>Sur {uniq.days < (days === 366 ? 366 : days - 1) ? `les ${uniq.days} journées terminées disponibles` : `les ${uniq.days} dernières journées terminées`}, <b>≈ {f(uniq.net)} viewers actifs uniques</b> au total : une même personne n’y compte qu’une fois, les journées ne s’additionnent pas.</p>}
    </>
  )
}

export function DayByDay({ j }: { j: Jours }) {
  const [m, setM] = useState<Mesure>(DEFAUT)
  const [vue, setVue] = useState<Affichage>("graphique")
  const { days, st, pas, cols } = j
  const e = useCouverture(days)
  const titre = TITRES[pas], note = sens(m, pas)
  return (
    <div role="region" aria-label={titre} className="pi-carte pi-bloc" aria-busy={st.s === "loading"}>
      <Titre icone="barres"
        info={<Info titre={`${titre}, comment lire`} label={`Comment lire « ${titre} »`}><Explication j={j} /></Info>}
        fin={<>
          {vue === "graphique" && <Seg className="pi-petit" label="Mesure" value={m} onChange={setM} choix={MESURES.map((x) => ({ k: x.k, label: x.label }))} />}
          <SegAffichage value={vue} onChange={setVue} label={`Affichage : ${titre}`} />
        </>}>{titre}</Titre>
      <Souci j={j} />
      {st.s === "loading" ? <div className="pi-graph"><p className="pi-rien" role="status">Chargement des journées passées…</p></div>
        : vue === "tableau" ? <Journees cols={cols} pas={pas} e={e} /> : <><Courbe cols={cols} m={m} pas={pas} e={e} />{note && <p className="pi-note">{nb(note)}</p>}</>}
      {st.s === "ok" && pas !== "heure" && <NoteEcoute c={e} jours={cols.flatMap((c) => c.jours)} trait={vue === "graphique"} />}
    </div>
  )
}
