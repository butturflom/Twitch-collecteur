// Onglet « Migrations » d'Audiences : les passages d'une chaîne à une autre, où le sens compte. Données : legacy:flows. La carte des
// migrations en grand (flows/flows-map.tsx), les trajets de la journée (ou de la semaine, du mois, sur 30 jours et plus) dessous, en largeur (synchronisés au survol, au toucher et au
// clavier), puis le tableau chaîne par chaîne. Les définitions sont dans les « ⓘ » des titres ; les notes qui changent la lecture d'un
// chiffre restent visibles.
import { useEffect, useMemo, useState } from "react"
import { daysFromByDay, FlowsMap, mapOrder, nombre, nomDe, parTranches, routeKey, useReducedMotion, type FlowDay, type Unite } from "@/components/flows/flows-map"
import { fmt, fmt1, pct } from "@/lib/format"
import { PAS_DE } from "@/lib/periodes"
import { Info, Jauge, nb, Qui, Suite, Tableau, Titre, type Colonne } from "@/playful/briques"
import type { FlowsData } from "@/legacy/bridge"
import { ListeBarres, Note } from "./parts"

type Row = FlowsData["rows"][number]
const f = (n: number) => nb(fmt(n))
/** Une moyenne par jour sous 10 garde une décimale : « 0 » voudrait dire personne. */
const moyenne = (n: number) => (n > 0 && n < 10 && !Number.isInteger(n) ? nb(fmt1(n)) : f(n))

/** En dessous de ce nombre de journées passées, la page dit que la lecture jour par jour est encore courte. */
const ENOUGH_DAYS = 14

const DE_LA = { jour: "de la journée", semaine: "de la semaine", mois: "du mois" }

/** La carte des migrations et, dessous, les trajets de la journée choisie en chiffres. Au pas de la période : une semaine ou un mois
 *  montre des moyennes par journée terminée ; sans les résumés, il ne reste que la journée en cours. */
function Migrations({ d, period }: { d: FlowsData; period: string }) {
  const reduced = useReducedMotion()
  // journée, semaine ou mois choisi : sa première date, ou null pour suivre le dernier (la journée en cours)
  const [sel, setSel] = useState<string | null>(null)
  const { days, unite, passees } = useMemo((): { days: FlowDay[]; unite: Unite; passees: number } => {
    const past = d.byDay ? daysFromByDay(d.byDay).filter((x) => x.d < d.today.d) : [], pas = PAS_DE[period]
    if (past.length && (pas === "semaine" || pas === "mois")) return { days: parTranches(past, pas, d.today.d), unite: pas, passees: past.length }
    return { days: [...past, { d: d.today.d, today: true, routes: d.today.routes }], unite: "jour", passees: past.length }
  }, [d.byDay, d.today, period])
  const parJour = unite !== "jour"
  const order = useMemo(() => mapOrder(days), [days])
  const last = days.length - 1
  const found = sel ? days.findIndex((x) => x.d === sel) : -1
  const idx = found < 0 ? last : found
  const day = days[idx]
  const onMove = (to: (i: number) => number) =>
    setSel((prev) => {
      const at = prev ? days.findIndex((x) => x.d === prev) : -1
      const n = Math.max(0, Math.min(last, to(at < 0 ? last : at)))
      return n === last ? null : days[n].d
    })

  // byDay arrive après le reste de la page : la mention « indisponibles » n'apparaît qu'après quelques secondes sans lui
  const has = !!d.byDay
  const [late, setLate] = useState(false)
  useEffect(() => {
    setLate(false)
    if (has) return
    const id = setTimeout(() => setLate(true), 4000)
    return () => clearTimeout(id)
  }, [has])

  const past = passees
  const few = !has
    ? late ? "Journées passées indisponibles (base non reliée ou pas à jour) : seule la journée en cours est affichée." : ""
    : past === 0 ? "Aucune journée passée résumée pour l’instant : il s’en ajoute une chaque nuit."
    : (parJour || period === "today") && past < ENOUGH_DAYS ? `${past} journée${past > 1 ? "s" : ""} passée${past > 1 ? "s" : ""} résumée${past > 1 ? "s" : ""} pour l’instant, une de plus chaque nuit : la lecture dans le temps prend son sens à ${ENOUGH_DAYS} journées.`
    : parJour ? "Nombres en moyenne par jour, sur les journées terminées."
    : ""

  const routes = [...day.routes].sort((a, b) => b.n - a.n).slice(0, 12)
  // trajet mis en avant, commun à la carte et à la liste ; oublié s'il n'existe pas ce jour-là
  const [hotRaw, setHot] = useState<string | null>(null)
  const hot = hotRaw && routes.some((r) => routeKey(r) === hotRaw) ? hotRaw : null

  return (
    <>
      <FlowsMap days={days} unite={unite} order={order} idx={idx} onMove={onMove} hot={hot} onHot={setHot} note={few} info={
        <Info titre="Carte des migrations, comment lire" label="Comment lire cette carte">
          <p>Une flèche = des viewers actifs qui écrivent chez A, puis chez B moins de 3 h après, <b>le même jour</b>, comptés une fois par trajet. Les chaînes sont rangées de gauche à droite, la plus active à gauche : au-dessus de la ligne, vers une chaîne placée plus à droite ; en dessous, vers une chaîne placée plus à gauche ; la pointe marque l’arrivée. Sur un écran étroit, elles sont rangées de haut en bas : à droite, vers une chaîne placée plus bas ; à gauche, vers une chaîne placée plus haut.</p>
          <p>La flèche a la couleur de la chaîne de départ. Son épaisseur suit le nombre de personnes, à la même échelle {unite === "mois" ? "pour tous les mois" : unite === "semaine" ? "pour toutes les semaines" : "pour toutes les journées"}.</p>
          {parJour && <p>Les nombres sont des <b>moyennes par jour</b>, sur les journées terminées : aujourd’hui n’y est pas encore.</p>}
          {!reduced && <p>Les petits personnages qui avancent sur une flèche figurent ce passage : leur nombre suit le nombre de personnes, ce ne sont pas des personnes réelles.</p>}
          <p>« raid » : un raid a eu lieu sur ce trajet {parJour ? "au moins un de ces jours" : "ce jour-là"} ; on ne sait pas quels passages en viennent, aucune part due aux raids n’est calculée.</p>
          <p>Chaque colonne du bas additionne les trajets {unite === "jour" ? "dessinés de sa journée" : unite === "semaine" ? "de sa semaine" : "de son mois"} (quelqu’un sur deux trajets y compte deux fois). Survoler ou toucher une flèche met en avant son trajet dans la liste, et inversement.</p>
        </Info>
      } />
      <div role="region" aria-label={`Trajets ${DE_LA[unite]}`} className="pi-carte pi-bloc pi-section">
        <Titre icone="liste" fin={<span className="pi-unite">personnes{day.today ? " · délai médian" : parJour ? " par jour, en moyenne" : ""}</span>}>Trajets {DE_LA[unite]}</Titre>
        {routes.length ? (
          <ListeBarres
            className="pi-trois"
            label={`Trajets ${DE_LA[unite]}, ${nomDe(day)}`}
            hot={hot}
            onHot={setHot}
            rows={routes.map((r) => ({
              key: routeKey(r), a: r.a, b: r.b, v: r.n, couleur: r.a,
              right: <><b>{nombre(r.n)}</b>{r.gap && <> · {nb(r.gap)}</>}{r.raid && <> · <strong>raid</strong></>}</>,
            }))}
          />
        ) : (
          <p className="pi-expl">{day.today ? "Aucun trajet aujourd’hui pour l’instant." : `Aucun trajet : ${nomDe(day)}.`}</p>
        )}
        {/* change la lecture : reste visible */}
        {!day.today && !parJour && routes.length > 0 && <Note>Délai médian connu pour la journée en cours seulement.</Note>}
      </div>
    </>
  )
}

/** Chaîne par chaîne : au-delà de ce nombre, seules les chaînes qui ont le plus de passages restent visibles. */
const ROWS = 12

function Channels({ rows, jours }: { rows: Row[]; jours: FlowsData["jours"] }) {
  const [open, setOpen] = useState(false)
  const maxNet = Math.max(1, ...rows.map((r) => Math.abs(r.net)))
  const maxM = Math.max(0, ...rows.map((r) => r.m ?? 0)) || 1
  const cut = rows.length > ROWS + 1
  const busy = new Set([...rows].sort((a, b) => b.in + b.out - (a.in + a.out) || b.n - a.n).slice(0, ROWS).map((r) => r.c))
  const shown = cut && !open ? rows.filter((r) => busy.has(r.c)) : rows
  const cols: Colonne<Row>[] = [
    { tete: "Chaîne", gauche: true, cell: (r) => <Qui who={r} /> },
    { tete: jours ? "Viewers actifs par jour" : "Viewers actifs", titre: jours ? "En moyenne par jour, journées terminées" : undefined, cell: (r) => <b>{moyenne(r.n)}</b> },
    { tete: "Ont changé de stream", titre: jours ? "Part de ses viewers actifs qui ont changé de stream le jour même, journées additionnées. Non calculée sous 20 viewers actifs." : "Part de ses viewers actifs qui ont changé de stream au moins une fois sur la période. Non calculée sous 20 viewers actifs.", cell: (r) => (r.m == null ? "—" : <span className="pi-part"><Jauge part={r.m / maxM} />{nb(pct(r.m))}</span>) },
    { tete: "Arrivent d’une autre chaîne", cell: (r) => f(r.in) },
    { tete: "Partent vers une autre chaîne", cell: (r) => f(r.out) },
    {
      tete: "Solde", titre: "Arrivées − départs",
      cell: (r) => (
        <span className="pi-solde" data-sens={r.net > 0 ? "plus" : r.net < 0 ? "moins" : undefined}>
          {/* barre centrée : à droite si la chaîne gagne des viewers, à gauche si elle en perd */}
          <span aria-hidden className="pi-axe"><i style={{ width: `${(Math.abs(r.net) / maxNet) * 50}%` }} /></span>
          <b>{r.net > 0 ? "+" : r.net < 0 ? "−" : ""}{f(Math.abs(r.net))}</b>
        </span>
      ),
    },
  ]
  return (
    <div role="region" aria-label="Chaîne par chaîne" className="pi-carte pi-bloc">
      <Titre couvert="pres" depuis={jours?.label} icone="tele" fin={<span className="pi-unite">{jours ? "viewers actifs" : "viewers actifs, sur la période"}</span>} info={
        <Info titre="Chaîne par chaîne" label="Comment lire ce tableau">
          <p>Un <b>solde</b> positif = la chaîne reçoit plus de viewers actifs des autres qu’elle ne leur en envoie, sur la période. Arrivées et départs : {jours ? "les personnes de chaque journée, additionnées (une même personne revenue un autre jour compte à nouveau)" : "personnes distinctes"}, une fois par trajet ; quelqu’un parti vers deux chaînes compte dans les deux. Où ils vont se lit sur la carte au-dessus, jour par jour.</p>
          {jours ? <>
            <p><b>Viewers actifs par jour</b> : en moyenne par journée terminée.</p>
            <p><b>Ont changé de stream</b> : part de ses viewers actifs qui ont changé de stream le jour même, journées additionnées. Non calculée sous 20 viewers actifs.</p>
          </> : <p><b>Ont changé de stream</b> : part de ses viewers actifs qui ont changé de stream au moins une fois sur la période. Non calculée sous 20 viewers actifs.</p>}
        </Info>
      }>Chaîne par chaîne</Titre>
      {rows.length ? (
        <>
          <Tableau cols={cols} rows={shown} cle={(r) => r.c} label="Chaîne par chaîne" />
          {cut && <Suite ouvert={open} onToggle={() => setOpen((o) => !o)} reste={rows.length - ROWS} noun={["chaîne", "chaînes"]} />}
          {cut && !open && <Note>Replié : les {ROWS} chaînes qui ont le plus de passages.</Note>}
          {jours && <Note>Arrivées et départs sont comptés jour par jour : une même personne revenue un autre jour compte à nouveau.{jours.partLabel !== jours.label && jours.partLabel && ` Part qui a changé de stream : ${jours.partLabel.replace(/\.$/, "")}.`}</Note>}
        </>
      ) : (
        <p className="pi-expl">Pas encore de données sur cette période.</p>
      )}
    </div>
  )
}

/** Comment les changements de stream sont comptés : une note qui change la lecture des chiffres quand ils sont estimés. */
export function switchNote(d: FlowsData): { text: string; estimated: boolean } {
  if (!d.move) return { text: "Personne n’a encore changé de stream sur cette période : il faut que des chaînes suivies soient en live en même temps, ou à la suite.", estimated: false }
  if (d.uniques) return { text: "Changements comptés message par message, allers-retours compris.", estimated: false }
  if (d.swStart) return { text: `Changements comptés message par message, allers-retours compris, depuis le ${d.swStart} (collecteur 1.5).`, estimated: false }
  return { text: "Changements estimés à partir du premier et du dernier message de chaque journée : les va-et-vient d’une même soirée ne sont pas vus (le collecteur 1.5 les compte message par message).", estimated: true }
}

/** Onglet « Migrations » : la carte et la liste des trajets, puis le tableau chaîne par chaîne. */
export function Trajets({ d, period }: { d: FlowsData; period: string }) {
  return (
    <>
      <Migrations d={d} period={period} />
      <Channels rows={d.rows} jours={d.jours} />
    </>
  )
}
