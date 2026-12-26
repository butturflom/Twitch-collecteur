// Onglet « En commun » d'Audiences : ce que les chaînes partagent, sans ordre ni sens. Données : legacy:overlap. Sur 7 jours et plus,
// avec la base (d.jours, 2.21.0) : les viewers communs d'un même jour, journées additionnées pour les parts, en moyenne par jour pour
// les nombres ; sinon les personnes des relevés détaillés.
// Le filtre de viewers ne s'applique qu'ici ; il passe par setOverlapFilter(), qui recalcule la page. Paires et grille côte à côte ;
// définitions dans les « ⓘ » des titres, notes qui changent la lecture d'un chiffre visibles.
import { useRef, useState, type KeyboardEvent } from "react"
import { fmt, fmt1, pct } from "@/lib/format"
import { pairKey, SHARED_CHAT_FIXED_FROM, sharedChatText } from "@/lib/overlap-days"
import { useClair } from "@/lib/teinte"
import { useSharedChatPairs } from "@/lib/use-shared-chat"
import { Couvert, Info, nb, Titre } from "@/playful/briques"
import { Planete } from "@/playful/planete"
import type { MatrixData, OverlapData } from "@/legacy/bridge"
import { ListeBarres, Note } from "./parts"

const f = (n: number) => nb(fmt(n)), p = (x: number | null) => nb(pct(x))
/** Une moyenne par jour : une décimale sous 10, « < 0,1 » plutôt que zéro pour une paire vue. */
const moy = (n: number) => (n > 0 && n < 0.05 ? nb("< 0,1") : n > 0 && n < 10 && !Number.isInteger(n) ? nb(fmt1(n)) : f(n))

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
              {x.label}<i>{x.count === null ? "—" : moy(x.count)}</i>
            </button>
          ))}
        </div>
        <span>{d.jours && d.filters[0]?.count !== null && "Viewers actifs en moyenne par jour. "}Ce filtre ne change que cet onglet.</span>
        {d.jours && <Couvert depuis={d.filtersLabel} />}
      </div>
      {d.filterNote && (
        <p className="pi-hors">« En commun » est calculé sur les {d.filterNote.count !== null && <><b>{moy(d.filterNote.count)}</b>{" "}</>}viewers actifs qui {d.filterNote.desc}
          {d.filterNote.share !== null && d.filterNote.total !== null && <>{d.jours && " (en moyenne par jour)"}, soit {p(d.filterNote.share)} des {moy(d.filterNote.total)}</>}.</p>
      )}
    </>
  )
}

/** Grille des parts entre chaînes : les colonnes ne portent que la planète de la chaîne, dans l'ordre des lignes (nom au survol et pour
 *  les lecteurs d'écran). Teinte relative à la plus forte case : les parts entre chaînes sont souvent de quelques pour cent. */
function Grille({ data, flagged, jours }: { data: MatrixData; flagged: Map<string, number>; jours: boolean }) {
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
                    <td key={j} data-vide={cell.n ? undefined : ""} title={`${row.k} vers la colonne ${data.rows[j].k} : ${jours ? `${moy(cell.n)} en commun par jour, en moyenne` : `${fmt(cell.n)} en commun`}${sc ? ` · ${sharedChatText.pair}` : ""}`}
                      style={cell.n ? { background: `color-mix(in srgb, var(--pi-mat-fort) ${(((cell.r ?? 0) / max) * 100).toFixed(1)}%, var(--pi-mat-faible))` } : undefined} onPointerEnter={() => setVise([i, j])}>
                      {cell.n ? p(cell.r) : "—"}
                      {sc && <><span aria-hidden>*</span><span className="pi-lu"> ({sharedChatText.pair})</span></>}
                      {cell.n > 0 && <small>{moy(cell.n)}</small>}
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

/** Onglet « En commun » : filtre de viewers, puis paires et grille côte à côte. */
export function Commun({ d }: { d: OverlapData }) {
  const nuance = useClair() ? "foncée" : "claire"
  // 2.5.1 : paires au chat partagé probable sur les journées montrées (rien à partir du 12/12/2026)
  const flagged = useSharedChatPairs(d.ctx.since || undefined)
  const marked = (a: string, b: string) => flagged.has(pairKey(a, b))
  const rawMarked = d.pairs.some((x) => marked(x.a.c, x.b.c)) || d.matrix.rows.some((r, i) => d.matrix.rows.some((o, j) => j > i && marked(r.k, o.k)))
  const jours = !!d.jours
  return (
    <>
      <Filtre d={d} />
      <div className="pi-r2 pi-commun">
        <div role="region" aria-label="Paires les plus proches" className="pi-carte pi-bloc">
          <Titre couvert="pres" depuis={d.jours?.label} icone="cercles" fin={jours && <span className="pi-unite">moyenne par jour</span>} info={
            <Info titre="Paires les plus proches" label="Comment lire ces paires">
              {jours ? <>
                <p>Part des viewers actifs de la première chaîne (la plus petite des deux) qu’on voit aussi écrire chez la seconde <b>le même jour</b>, journées de la période additionnées ; puis le nombre de viewers en commun, en moyenne par jour sur les journées terminées.</p>
                <p>Les paires qui se ressemblent le plus (communs ÷ viewers des deux réunies), rangées sur ce pourcentage. Une personne vue chez les deux chaînes à des jours différents ne compte pas.</p>
              </> : <p>Part des viewers actifs de la première chaîne (la plus petite des deux) qu’on voit aussi écrire chez la seconde, puis le nombre de personnes en commun. Les paires qui se ressemblent le plus (communs ÷ viewers des deux réunies), rangées sur ce pourcentage.</p>}
              <p>Le signe entre les deux noms n’a pas de sens de lecture : une paire n’est pas un trajet.</p>
            </Info>
          }>Paires les plus proches</Titre>
          {d.pairs.length ? (
            <ListeBarres
              paire
              className="pi-etire"
              rows={d.pairs.map((x) => {
                const signalees = flagged.get(pairKey(x.a.c, x.b.c))
                return {
                  key: x.a.c + "+" + x.b.c, a: x.a, b: x.b, v: x.share,
                  right: <><b>{p(x.share)}</b> · {jours ? <>{moy(x.n)}<span className="pi-lu"> en commun par jour</span></> : <>{f(x.n)} pers.</>}</>,
                  sous: signalees !== undefined && (jours ? sharedChatText.days(signalees) : sharedChatText.pair),
                }
              })}
            />
          ) : (
            <p className="pi-expl">Aucune paire : il faut au moins un viewer actif en commun entre deux chaînes {jours ? "le même jour, " : ""}sur cette période.</p>
          )}
        </div>
        <div role="region" aria-label="Entre chaînes" className="pi-carte pi-bloc">
          <Titre couvert="pres" depuis={d.jours?.label} icone="damier" info={
            <Info titre="Entre chaînes" label="Comment lire cette grille">
              <p>Chaque case = % des viewers actifs de la <b>ligne</b> qu’on a aussi vus écrire dans la <b>colonne</b>{jours ? " le même jour, journées de la période additionnées. Le chiffre en dessous est le nombre de viewers en commun, en moyenne par jour sur les journées terminées" : ". Le chiffre en dessous est le nombre de personnes"}. Les colonnes suivent l’ordre des lignes. Plus la case est {nuance}, plus la part est forte (relative à la plus forte case affichée).</p>
            </Info>
          }>Entre chaînes</Titre>
          {d.matrix.rows.length >= 2 ? (
            <>
              <Grille data={d.matrix} flagged={flagged} jours={jours} />
              {(d.chans > d.matrix.rows.length || rawMarked) && (
                <Note>
                  {d.chans > d.matrix.rows.length && <>Les {d.matrix.rows.length} chaînes qui ont le plus de viewers actifs, sur {f(d.chans)}. </>}
                  {rawMarked && <>* {sharedChatText.pair}.{d.ctx.since < SHARED_CHAT_FIXED_FROM && ` ${sharedChatText.note}`}</>}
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
