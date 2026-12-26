// Par jeu → « Chevauchement » : part des viewers actifs d'un jeu (la ligne) qu'on a aussi vus écrire pendant un stream de l'autre (la
// colonne), et leur nombre. La case survolée, touchée ou atteinte avec les flèches est lue en toutes lettres sous la grille.
import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react"
import { fmt1, pct } from "@/lib/format"
import { useClair } from "@/lib/teinte"
import { Info, nb, pluriel, Titre } from "@/playful/briques"
import type { MatrixData } from "@/legacy/bridge"
import { f, TOP_GRILLE } from "./tete"

type Case = [ligne: number, colonne: number]
const p = (x: number | null) => nb(pct(x))
/** Une moyenne par jour sous 10 garde sa décimale. */
const q = (n: number) => (n < 10 ? nb(fmt1(n)) : f(n))
const PAS: Record<string, Case> = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }

function Grille({ rows, byDay }: { rows: MatrixData["rows"]; byDay?: boolean }) {
  const nuance = useClair() ? "foncée" : "claire"
  const table = useRef<HTMLTableElement>(null)
  const [survol, setSurvol] = useState<Case | null>(null)
  const [focus, setFocus] = useState<Case | null>(null)
  const [arret, setArret] = useState<Case>([0, 1]) // la seule case dans l'ordre de tabulation
  const max = Math.max(0, ...rows.flatMap((r) => r.cells.map((c) => c?.r ?? 0))) || 1
  const vise = survol ?? focus
  // la grille peut se réduire (changement de période) : l'arrêt de tabulation reste sur une case qui existe
  const [al, ac] = arret[0] < rows.length && arret[1] < rows.length ? arret : [0, 1]

  /** La case en toutes lettres, en morceaux : ceux de rang pair (part, noms des jeux) ressortent à l'écran. */
  const phrase = (i: number, j: number) => {
    const c = rows[i]?.cells[j]
    if (!c) return null
    return c.n
      ? [p(c.r), " des viewers actifs vus pendant ", rows[i].k, " ont aussi écrit pendant ", rows[j].k, byDay ? ` le même jour\u00a0: ${q(c.n)} ${pluriel(c.n, "personne")} par jour en moyenne.` : `\u00a0: ${f(c.n)} ${pluriel(c.n, "personne")}.`]
      : ["", "Aucun viewer actif en commun entre ", rows[i].k, " et ", rows[j].k, "."]
  }
  const lue = vise && phrase(...vise)
  const onKey = (e: KeyboardEvent, [i, j]: Case) => {
    const pas = PAS[e.key]
    if (!pas) return
    e.preventDefault()
    let l = i + pas[0], c = j + pas[1]
    if (l === c) { l += pas[0]; c += pas[1] } // la case d'un jeu avec lui-même est vide : on la saute
    table.current?.querySelector<HTMLElement>(`td[data-c="${l}-${c}"]`)?.focus()
  }
  return (
    <>
      <div className="pi-large">
        <table ref={table} role="grid" aria-label="Viewers actifs en commun entre jeux" className="pi-mat pi-mat-jeux" style={{ "--n": rows.length } as CSSProperties} onPointerLeave={() => setSurvol(null)}>
          <thead>
            <tr>
              <th scope="col">Viewers actifs de</th>
              {rows.map((r, j) => <th key={r.k} scope="col" title={r.k} data-vise={vise?.[1] === j ? "" : undefined}><span>{r.k}</span></th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.k}>
                <th scope="row" title={r.k} data-vise={vise?.[0] === i ? "" : undefined}><span className="pi-mat-n"><b>{r.k}</b><small>{q(r.size)}</small></span></th>
                {r.cells.map((c, j) => c ? (
                  <td key={rows[j].k} data-c={`${i}-${j}`} data-vide={c.n ? undefined : ""} aria-label={phrase(i, j)?.join("")} tabIndex={i === al && j === ac ? 0 : -1}
                    style={c.n ? { background: `color-mix(in srgb, var(--pi-mat-fort) ${(((c.r ?? 0) / max) * 100).toFixed(1)}%, var(--pi-mat-faible))` } : undefined}
                    onPointerEnter={() => setSurvol([i, j])} onFocus={() => { setFocus([i, j]); setArret([i, j]) }} onBlur={() => setFocus(null)} onKeyDown={(e) => onKey(e, [i, j])}>
                    {c.n ? <>{p(c.r)}<small>{q(c.n)}</small></> : "—"}
                  </td>
                ) : <td key={rows[j].k} data-meme="" aria-label="même jeu" onPointerEnter={() => setSurvol(null)} />)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="pi-lire">
        <p className="pi-ech"><span>0{"\u00a0"}%</span><i aria-hidden /><span>{p(max)}</span></p>
        <p>{lue ? lue.map((t, k) => (k % 2 ? t : <b key={k}>{t}</b>)) : <>Survole ou touche une case, ou déplace-toi avec les flèches, pour la lire en toutes lettres. Plus elle est {nuance}, plus la part est forte.</>}</p>
      </div>
    </>
  )
}

export function Chevauchement({ data, byDay, depuis }: { data: MatrixData | null; byDay?: boolean; depuis?: string }) {
  const rows = data?.rows ?? [], assez = rows.length >= 2
  return (
    <div role="region" aria-label="Chevauchement entre jeux" className="pi-carte pi-bloc">
      <Titre couvert="pres" depuis={depuis} icone="cercles" fin={assez && <span className="pi-unite">{rows.length < TOP_GRILLE ? `${rows.length} jeux avec des viewers actifs` : `les ${TOP_GRILLE} jeux qui ont le plus de viewers actifs`}</span>} info={
        <Info titre="Chevauchement entre jeux" label="Comment lire cette grille">
          {byDay ? <p>Part des viewers actifs d’un jeu, toutes chaînes confondues, qu’on a aussi vus écrire <b>le même jour</b> pendant un stream de l’autre jeu, sur les journées terminées de la période. Dessous, leur nombre en moyenne par jour ; à côté de chaque jeu, ses viewers actifs en moyenne par jour.</p>
            : <p>Part des viewers actifs d’un jeu, toutes chaînes confondues, qu’on a aussi vus écrire pendant un stream de l’autre jeu. Dessous, leur nombre.</p>}
          <p>Le pourcentage change selon le sens de lecture : le nombre de personnes est le même, pas la taille du public de départ.</p>
          <p>Limité aux {TOP_GRILLE} jeux qui ont le plus de viewers actifs.</p>
        </Info>
      }>Chevauchement entre jeux</Titre>
      {assez && byDay && <p className="pi-note">Le même jour, sur les journées terminées. Les nombres sont des moyennes par jour.</p>}
      {assez ? <Grille rows={rows} byDay={byDay} /> : <p className="pi-expl">Il faut au moins deux jeux avec des viewers actifs sur cette période.</p>}
    </div>
  )
}
