// Onglet « En commun » d'Audiences : ce que les chaînes partagent, sans ordre ni sens. Données : legacy:overlap.
// Le filtre de viewers ne s'applique qu'ici ; il passe par setOverlapFilter(), qui recalcule la page. Paires et grille côte à côte ;
// définitions dans les « ⓘ » des titres, notes qui changent la lecture d'un chiffre visibles.
import { useRef, useState, type KeyboardEvent } from "react"
import { fmt, pct } from "@/lib/format"
import { pairKey, SHARED_CHAT_FIXED_FROM, sharedChatText } from "@/lib/overlap-days"
import { useClair } from "@/lib/teinte"
import { useSharedChatPairs } from "@/lib/use-shared-chat"
import { Info, nb, Titre } from "@/playful/briques"
import { Planete } from "@/playful/planete"
import type { RollPairs } from "@/lib/rollup-pairs"
import type { MatrixData, OverlapData } from "@/legacy/bridge"
import { ListeBarres, Note } from "./parts"

const f = (n: number) => nb(fmt(n)), p = (x: number | null) => nb(pct(x))

/** Filtre de viewers : contrôle segmenté, avec le nombre de viewers de chaque groupe. Un seul arrêt de tabulation, flèches pour choisir. */
function Filtre({ d }: { d: OverlapData }) {
  const groupe = useRef<HTMLDivElement>(null)
  const onKey = (e: KeyboardEvent) => {
    const pas = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!pas) return
    e.preventDefault()
    const n = d.filters.length, i = (d.filters.findIndex((x) => x.key === d.filter) + pas + n) % n
    groupe.current?.querySelectorAll("button")[i]?.focus()
    window.setOverlapFilter?.(d.filters[i].key)
  }
  return (
    <>
      <div className="pi-filtre">
        <span aria-hidden>Viewers</span>
        <div ref={groupe} role="radiogroup" aria-label="Viewers pris en compte" className="pi-seg pi-relief pi-quatre-choix" onKeyDown={onKey}>
          {d.filters.map((x) => (
            <button key={x.key} type="button" role="radio" aria-checked={x.key === d.filter} tabIndex={x.key === d.filter ? 0 : -1} title={x.tip || undefined} onClick={() => window.setOverlapFilter?.(x.key)}>
              {x.label}<i>{f(x.count)}</i>
            </button>
          ))}
        </div>
        <span>Ce filtre ne change que cet onglet.</span>
      </div>
      {d.filterNote && (
        <p className="pi-hors">« En commun » est calculé sur les <b>{f(d.filterNote.count)}</b> viewers actifs qui {d.filterNote.desc}, soit {p(d.filterNote.share)} des {f(d.filterNote.total)}.</p>
      )}
    </>
  )
}

/** Grille des parts entre chaînes : les colonnes ne portent que la planète de la chaîne, dans l'ordre des lignes (nom au survol et pour
 *  les lecteurs d'écran). Teinte relative à la plus forte case : les parts entre chaînes sont souvent de quelques pour cent. */
function Grille({ data, flagged }: { data: MatrixData; flagged: Map<string, number> }) {
  const nuance = useClair() ? "foncée" : "claire"
  const [vise, setVise] = useState<[number, number] | null>(null) // ligne et colonne de la case survolée
  const max = Math.max(0, ...data.rows.flatMap((r) => r.cells.map((c) => c?.r ?? 0))) || 1
  return (
    <>
      <div className="pi-large" tabIndex={0} role="group" aria-label="Viewers actifs en commun entre chaînes">
        <table className="pi-mat" onPointerLeave={() => setVise(null)}>
          <thead>
            <tr>
              <th scope="col">Viewers actifs de</th>
              {data.rows.map((c, j) => <th key={c.k} scope="col" title={c.k} data-vise={vise?.[1] === j ? "" : undefined}>{c.who && <Planete {...c.who} />}<span className="pi-lu">{c.k}</span></th>)}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, i) => (
              <tr key={row.k}>
                <th scope="row" data-vise={vise?.[0] === i ? "" : undefined}><span className="pi-qui">{row.who && <Planete {...row.who} />}<span title={row.k}>{row.k}</span></span></th>
                {row.cells.map((cell, j) => {
                  if (!cell) return <td key={j} aria-label="même chaîne" data-meme="" onPointerEnter={() => setVise(null)} />
                  // 2.5.1 : chat partagé probable, signalé par un astérisque (pas par la couleur seule) et dans l'infobulle
                  const sc = cell.n > 0 && flagged.has(pairKey(row.k, data.rows[j].k))
                  return (
                    <td key={j} data-vide={cell.n ? undefined : ""} title={`${row.k} vers la colonne ${data.rows[j].k} : ${fmt(cell.n)} en commun${sc ? ` · ${sharedChatText.pair}` : ""}`}
                      style={cell.n ? { background: `color-mix(in srgb, var(--pi-mat-fort) ${(((cell.r ?? 0) / max) * 100).toFixed(1)}%, var(--pi-mat-faible))` } : undefined} onPointerEnter={() => setVise([i, j])}>
                      {cell.n ? p(cell.r) : "—"}
                      {sc && <><span aria-hidden>*</span><span className="pi-lu"> ({sharedChatText.pair})</span></>}
                      {cell.n > 0 && <small>{f(cell.n)}</small>}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* légende de l'intensité : de la plus faible à la plus forte case affichée */}
      <p className="pi-ech"><span>0{"\u00a0"}%</span><i aria-hidden /><span>{p(max)}</span><span>plus la case est {nuance}, plus la part en commun est forte</span></p>
    </>
  )
}

/** La plage réellement couverte par les paires, journées manquantes comprises. */
function coverage(r: RollPairs) {
  const jm = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`
  const range = r.from === r.to ? `le ${jm(r.from)}` : `du ${jm(r.from)} au ${jm(r.to)}`
  const missing = r.asked - r.days
  const count = `${r.days} journée${r.days > 1 ? "s" : ""} résumée${r.days > 1 ? "s" : ""}`
  const gap = missing > 0 ? `${count} sur ${r.asked}, ${missing} ${missing > 1 ? "manquent" : "manque"}` : count
  return `Paires : jours terminés, ${range} (aujourd’hui exclu${r.all ? ", 366 jours au plus" : ""}) ; ${gap}.`
}

/** « Du 2 déc. au 4 déc. (3 jours) » → la même plage, au milieu d'une phrase. */
const inline = (range: string) => range.charAt(0).toLowerCase() + range.slice(1)

const personDays = (n: number) => (n > 1 ? "personnes-jours" : "personne-jour")

/** Ce que « En commun » sait de la période choisie quand elle est lue dans les résumés quotidiens (7 jours, 30 jours, Tout). */
export interface RollPairsInfo {
  /** undefined pendant la lecture des résumés quotidiens, null : détail brut seul (pas de base, base pas à jour) */
  roll: RollPairs | null | undefined
  /** la période est une fenêtre à résumés quotidiens */
  rolled: boolean
  /** seuil par chaîne et par jour, et nombre de chaînes retenues (viewers actifs) : mêmes valeurs que dans le calcul */
  pairMin: number
  pairMax: number
  /** plage du détail brut, et : une période longue est demandée à une base qui n'a pas ces résumés */
  detail: string
  detailOnly: boolean
}

/** Paires les plus proches de la période, en personnes-jours (résumés quotidiens). Remplace, sur 7 jours, 30 jours et Tout, le bloc
 *  « Recoupements » de la Vue d'ensemble ; formules : lib/overlap-days.ts (personDayPairs), voir CALCULS.md. */
function RolledPairs({ info }: { info: RollPairsInfo }) {
  const { roll, pairMin, pairMax, detail } = info
  return (
    <div role="region" aria-label="Paires les plus proches, en personnes-jours" className="pi-carte pi-bloc pi-section">
      <Titre icone="cercles" info={
        <Info titre="Personnes-jours" label="Définition : personnes-jours">
          <p><b>Personne-jour</b> : une personne commune à deux chaînes le même jour compte 1 ; commune 3 jours différents, elle compte 3. Ce n’est pas un nombre de personnes.</p>
          <p>Pourcentage : personnes-jours communs ÷ personnes-jours de viewers actifs de la première chaîne (la plus petite des deux), sur les journées où les deux en ont.</p>
          <p>Classement : communs ÷ les deux réunies, avec au moins une journée à {pairMin} personnes en commun{roll && roll.channels > pairMax && <>, parmi les {pairMax} chaînes affichées qui ont le plus de personnes-jours (sur {roll.channels})</>}.</p>
          <p>Les trajets, les raids et les paires du bloc suivant viennent des relevés détaillés. Plage de ces relevés : {inline(detail)}.</p>
        </Info>
      }>Paires les plus proches, en personnes-jours</Titre>
      {roll === undefined ? (
        <p className="pi-expl" role="status">Lecture des résumés quotidiens…</p>
      ) : roll && roll.pairs.length ? (
        <>
          <ListeBarres
            paire
            className="pi-trois"
            max={1}
            rows={roll.pairs.map((x) => ({
              key: x.a.c + "+" + x.b.c, a: x.a, b: x.b, v: x.share,
              right: <><b>{p(x.share)}</b> · {f(x.n)}<span className="pi-lu"> {personDays(x.n)}</span></>,
              sous: (x.days < roll.days || x.sharedChat > 0) && (
                <>{x.days < roll.days && <>sur {x.days} des {roll.days} journées résumées</>}{x.days < roll.days && x.sharedChat > 0 && " · "}{x.sharedChat > 0 && sharedChatText.days(x.sharedChat)}</>
              ),
            }))}
          />
          {/* change la lecture : plage couverte et unité, visibles */}
          <Note>{nb(coverage(roll))} En personnes-jours, pas en personnes.{roll.from < SHARED_CHAT_FIXED_FROM && <> {sharedChatText.note}</>}</Note>
        </>
      ) : (
        <p className="pi-expl">Aucune paire avec une journée résumée à au moins {pairMin} personnes en commun.</p>
      )}
    </div>
  )
}

/** Onglet « En commun » : filtre de viewers, paires en personnes-jours (7 jours, 30 jours, Tout), puis paires et grille côte à côte. */
export function Commun({ d, rp }: { d: OverlapData; rp: RollPairsInfo }) {
  const nuance = useClair() ? "foncée" : "claire"
  // 2.5.1 : paires au chat partagé probable sur les journées du détail brut (rien à partir du 12/12/2026)
  const flagged = useSharedChatPairs(d.ctx.since || undefined)
  const marked = (a: string, b: string) => flagged.has(pairKey(a, b))
  const rawMarked = d.pairs.some((x) => marked(x.a.c, x.b.c)) || d.matrix.rows.some((r, i) => d.matrix.rows.some((o, j) => j > i && marked(r.k, o.k)))
  const longue = rp.rolled && rp.roll !== null
  return (
    <>
      <Filtre d={d} />
      {longue && <RolledPairs info={rp} />}
      <div className="pi-r2 pi-commun">
        <div role="region" aria-label="Paires les plus proches" className="pi-carte pi-bloc">
          <Titre icone="cercles" info={
            <Info titre={longue ? "Paires les plus proches, relevés détaillés" : "Paires les plus proches"} label="Comment lire ces paires">
              <p>Part des viewers actifs de la première chaîne (la plus petite des deux) qu’on voit aussi écrire chez la seconde, puis le nombre de personnes en commun. Les paires qui se ressemblent le plus (communs ÷ viewers des deux réunies), rangées sur ce pourcentage.</p>
              <p>Le signe entre les deux noms n’a pas de sens de lecture : une paire n’est pas un trajet.</p>
            </Info>
          }>{longue ? "Paires proches, relevés détaillés" : "Paires les plus proches"}</Titre>
          {d.pairs.length ? (
            <ListeBarres
              paire
              className="pi-etire"
              rows={d.pairs.map((x) => ({
                key: x.a.c + "+" + x.b.c, a: x.a, b: x.b, v: x.share,
                right: <><b>{p(x.share)}</b> · {f(x.n)} pers.</>,
                sous: marked(x.a.c, x.b.c) && sharedChatText.pair,
              }))}
            />
          ) : (
            <p className="pi-expl">Aucune paire : il faut au moins un viewer actif en commun entre deux chaînes sur cette période.</p>
          )}
          {d.pairs.length > 0 && rp.detailOnly && (
            <Note>Faute de résumé quotidien, ces chiffres viennent des relevés détaillés, gardés quelques jours : ils peuvent ne pas couvrir toute la période ({inline(rp.detail)}).</Note>
          )}
        </div>
        <div role="region" aria-label="Entre chaînes" className="pi-carte pi-bloc">
          <Titre couvert="pres" icone="damier" info={
            <Info titre="Entre chaînes" label="Comment lire cette grille">
              <p>Chaque case = % des viewers actifs de la <b>ligne</b> qu’on a aussi vus écrire dans la <b>colonne</b>. Le chiffre en dessous est le nombre de personnes. Les colonnes suivent l’ordre des lignes. Plus la case est {nuance}, plus la part est forte (relative à la plus forte case affichée).</p>
            </Info>
          }>Entre chaînes</Titre>
          {d.matrix.rows.length >= 2 ? (
            <>
              <Grille data={d.matrix} flagged={flagged} />
              {(d.chans > d.matrix.rows.length || rawMarked) && (
                <Note>
                  {d.chans > d.matrix.rows.length && <>Les {d.matrix.rows.length} chaînes qui ont le plus de viewers actifs, sur {f(d.chans)}. </>}
                  {/* la note datée n'est pas répétée si le bloc des personnes-jours la donne déjà */}
                  {rawMarked && <>* {sharedChatText.pair}.{rp.rolled && rp.roll && rp.roll.from < SHARED_CHAT_FIXED_FROM ? "" : ` ${sharedChatText.note}`}</>}
                </Note>
              )}
            </>
          ) : (
            <p className="pi-expl">Il faut au moins deux chaînes avec des viewers actifs sur cette période.</p>
          )}
        </div>
      </div>
    </>
  )
}
