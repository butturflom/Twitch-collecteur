// Onglet « En commun » d'Audiences : ce que les chaînes partagent, sans ordre ni sens. Données : legacy:overlap.
// Le filtre de viewers ne s'applique qu'ici ; il passe par setOverlapFilter(), qui recalcule la page.
// Phase 1 « Deep Space » : paires et matrice côte à côte, matrice en heatmap (intensité proportionnelle à la part, DESIGN.md §5) ;
// définitions dans les « ⓘ » des titres, notes qui changent la lecture d'un chiffre visibles en une ligne.
import type { SVGProps } from "react"
import { ChannelAvatar } from "@/components/channel-avatar"
import { Empty, Section, heatFill, panel } from "@/components/overview/parts"
import { LoadingState } from "@/components/ui/state"
import { fmt, pct } from "@/lib/format"
import { pairKey, SHARED_CHAT_FIXED_FROM, sharedChatText } from "@/lib/overlap-days"
import { useSharedChatPairs } from "@/lib/use-shared-chat"
import { useScrollCue } from "@/lib/scroll-cue"
import { useClair } from "@/lib/teinte"
import { cn } from "@/lib/utils"
import type { RollPairs } from "@/lib/rollup-pairs"
import type { MatrixData, OverlapData } from "@/legacy/bridge"
import { Note, RankList, TwoChans } from "./parts"

const OverlapIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" aria-hidden="true" {...p}>
    <circle cx="9" cy="12" r="6" /><circle cx="15" cy="12" r="6" />
  </svg>
)

/** Filtre de viewers : contrôle segmenté, avec le nombre de viewers de chaque groupe. Quand les quatre options ne tiennent pas
 *  sur une ligne (bloc de moins de 700 px) : libellé au-dessus et deux rangées de deux, de même hauteur. Sous 352 px, le nombre
 *  passe sous son libellé, qui reste entier. */
function FilterBar({ d }: { d: OverlapData }) {
  return (
    <div className="@container mb-5">
      <div className="flex flex-wrap items-center gap-3 @max-[700px]:gap-y-2">
        <span className="text-xs font-medium text-dusk @max-[700px]:w-full">Viewers</span>
        <div role="radiogroup" aria-label="Viewers pris en compte" className="inline-flex flex-wrap gap-0.5 rounded-[11px] border border-border bg-(--filtre-gouttiere) p-[3px] shadow-field-well @max-[700px]:grid @max-[700px]:w-full @max-[700px]:auto-rows-fr @max-[700px]:grid-cols-2">
          {d.filters.map((f) => {
            const on = f.key === d.filter
            return (
              <button
                key={f.key}
                type="button"
                role="radio"
                aria-checked={on}
                title={f.tip}
                onClick={() => window.setOverlapFilter?.(f.key)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  "@max-[700px]:min-w-0 @max-[700px]:flex-wrap @max-[700px]:justify-center @max-[700px]:gap-y-0 @max-[700px]:px-1 @max-[700px]:text-center",
                  "@max-[352px]:flex-col @max-[352px]:flex-nowrap @max-[352px]:text-[11.5px]",
                  on ? "bg-(--bascule-choix-fond) text-(--bascule-choix-encre) shadow-(--filtre-choix-ombre)" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {f.label}
                <span className={cn("font-mono text-[11px]", on ? "text-(--filtre-choix-compte)" : "text-dusk")}>{fmt(f.count)}</span>
              </button>
            )
          })}
        </div>
        <span className="text-xs text-dusk">Ce filtre ne change que cet onglet.</span>
      </div>
      {d.filterNote && (
        <p className="mt-2.5 max-w-[72ch] text-xs leading-relaxed text-muted-foreground">
          « En commun » est calculé sur les <b className="font-semibold text-foreground">{fmt(d.filterNote.count)}</b> viewers actifs qui {d.filterNote.desc}, soit {pct(d.filterNote.share)} des {fmt(d.filterNote.total)}.
        </p>
      )}
    </div>
  )
}

/** Matrice resserrée : les colonnes ne portent que la planète de la chaîne, dans l'ordre des lignes (nom au survol et pour les lecteurs d'écran). */
function Matrix({ data, flagged }: { data: MatrixData; flagged: Map<string, number> }) {
  const cue = useScrollCue<HTMLDivElement>("Matrice des viewers actifs en commun entre chaînes")
  const nuance = useClair() ? "foncée" : "claire"
  // teinte relative à la plus forte case : les parts entre chaînes sont souvent de quelques pour cent
  const max = Math.max(0, ...data.rows.flatMap((r) => r.cells.map((c) => c?.r ?? 0))) || 1
  return (
    <>
    {/* heatmap (DESIGN.md §5) : cases séparées, fond dense (pas de flou sous des chiffres), intensité proportionnelle à la part */}
    <div ref={cue} className={cn(panel, "surface-dense scroll-cue relative overflow-x-auto p-1.5")}>
      <table className="w-full border-separate border-spacing-[3px] font-mono text-[12px] tabular-nums">
        <thead>
          <tr>
            <th className="py-1.5 pr-1 pl-2 text-left align-middle font-sans text-[11px] font-medium text-dusk">Viewers actifs de</th>
            {data.rows.map((c) => (
              <th key={c.k} title={c.k} className="px-0.5 py-2 text-center">
                {c.who && <ChannelAvatar {...c.who} size={20} />}
                <span className="sr-only">{c.k}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row) => (
            <tr key={row.k}>
              <th className="py-1.5 pr-1 pl-2 text-left font-sans text-[12.5px] font-medium whitespace-nowrap">
                <span className="inline-flex items-center gap-2">
                  {row.who && <ChannelAvatar {...row.who} />}
                  <span className="max-w-[12ch] truncate" title={row.k}>{row.k}</span>
                </span>
              </th>
              {row.cells.map((cell, i) => {
                if (!cell) return <td key={i} aria-label="même chaîne" className="rounded-md bg-[repeating-linear-gradient(135deg,var(--hachure-vide)_0_2px,transparent_2px_6px)]" />
                const t = (cell.r ?? 0) / max
                const style = cell.n ? heatFill(t * 0.5) : undefined
                // sur un fond soutenu, la brume passe sous 4,5:1 : le nombre du dessous devient clair
                const strong = t > 0.4
                // 2.5.1 : chat partagé probable, signalé par un astérisque (pas par la couleur seule) et dans l'infobulle
                const sc = cell.n > 0 && flagged.has(pairKey(row.k, data.rows[i].k))
                return (
                  <td key={i} title={`${row.k} vers la colonne ${data.rows[i].k} : ${fmt(cell.n)} en commun${sc ? ` · ${sharedChatText.pair}` : ""}`} style={style} className="min-w-12 rounded-md bg-white/[.025] px-1 py-1.5 text-center leading-tight whitespace-nowrap">
                    {cell.n ? pct(cell.r) : <span className="text-dusk">—</span>}
                    {sc && <><span aria-hidden>*</span><span className="sr-only"> ({sharedChatText.pair})</span></>}
                    {cell.n > 0 && <span className={cn("block text-[10.5px]", strong ? "text-(--chaleur-encre-2)" : "text-muted-foreground")}>{fmt(cell.n)}</span>}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {/* légende de l'intensité : de la plus faible à la plus forte case affichée */}
    <p className="mt-2 flex items-center gap-2 px-0.5 text-[11.5px] text-dusk tabular-nums">
      <span>0 %</span>
      <span aria-hidden className="h-2 w-28 rounded-full" style={{ backgroundImage: "linear-gradient(90deg, rgba(var(--data-seq-rgb),.05), rgba(var(--data-seq-rgb),.5))", backgroundColor: "var(--legende-fond)" }} />
      <span>{pct(max)}</span>
      <span className="sr-only">: plus la case est {nuance}, plus la part en commun est forte</span>
    </p>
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
    <Section
      title="Paires les plus proches, en personnes-jours"
      className="mb-9"
      hint={
        <>
          <b>Personne-jour</b> : une personne commune à deux chaînes le même jour compte 1 ; commune 3 jours différents, elle compte 3. Ce n’est pas un nombre de personnes.
          {" "}Pourcentage : personnes-jours communs ÷ personnes-jours de viewers actifs de la première chaîne (la plus petite des deux), sur les journées où les deux en ont. Classement : communs ÷ les deux réunies, avec au moins une journée à {pairMin} personnes en commun
          {roll && roll.channels > pairMax && <>, parmi les {pairMax} chaînes affichées qui ont le plus de personnes-jours (sur {roll.channels})</>}. Les trajets, les raids et les paires du bloc suivant viennent des relevés détaillés. Plage de ces relevés : {inline(detail)}.
        </>
      }
    >
      {roll === undefined ? (
        <LoadingState compact title="Lecture des résumés quotidiens…" />
      ) : roll && roll.pairs.length ? (
        <>
          <RankList
            rows={roll.pairs.map((p) => ({
              key: p.a.c + "+" + p.b.c,
              v: p.share,
              right: <><b className="font-medium text-foreground">{pct(p.share)}</b> · {fmt(p.n)} {personDays(p.n)}</>,
              label: (
                <>
                  <TwoChans a={p.a} b={p.b} sign={<span role="img" aria-label="et" className="inline-flex shrink-0 text-dusk"><OverlapIcon className="size-3.5" /></span>} />
                  {p.days < roll.days && <span className="mt-0.5 block text-xs text-dusk">sur {p.days} des {roll.days} journées résumées</span>}
                  {p.sharedChat > 0 && <span className="mt-0.5 block text-xs text-dusk">{sharedChatText.days(p.sharedChat)}</span>}
                </>
              ),
            }))}
          />
          {/* change la lecture : plage couverte et unité, visibles */}
          <Note>{coverage(roll)} En personnes-jours, pas en personnes.</Note>
          {roll.from < SHARED_CHAT_FIXED_FROM && <Note>{sharedChatText.note}</Note>}
        </>
      ) : (
        <Empty>Aucune paire avec une journée résumée à au moins {pairMin} personnes en commun.</Empty>
      )}
    </Section>
  )
}

/** Onglet « En commun » : filtre de viewers, paires en personnes-jours (7 jours, 30 jours, Tout), puis paires et matrice côte à côte. */
export function Commun({ d, rp }: { d: OverlapData; rp: RollPairsInfo }) {
  const nuance = useClair() ? "foncée" : "claire"
  // 2.5.1 : paires au chat partagé probable sur les journées du détail brut (rien à partir du 12/12/2026)
  const flagged = useSharedChatPairs(d.ctx.since || undefined)
  const marked = (a: string, b: string) => flagged.has(pairKey(a, b))
  const rawMarked = d.pairs.some((p) => marked(p.a.c, p.b.c)) || d.matrix.rows.some((r, i) => d.matrix.rows.some((o, j) => j > i && marked(r.k, o.k)))
  return (
    <div>
      <FilterBar d={d} />
      {rp.rolled && rp.roll !== null && <RolledPairs info={rp} />}
      <div className="grid items-start gap-x-4 gap-y-9 lg:grid-cols-2">
        <Section
          className="mt-0 min-w-0"
          title={rp.rolled && rp.roll !== null ? "Paires les plus proches, relevés détaillés" : "Paires les plus proches"}
          hint="Part des viewers actifs de la première chaîne (la plus petite des deux) qu’on voit aussi écrire chez la seconde, puis le nombre de personnes en commun. Les paires qui se ressemblent le plus (communs ÷ viewers des deux réunies), rangées sur ce pourcentage. Le signe entre les deux noms n’a pas de sens de lecture : une paire n’est pas un trajet."
        >
          {d.pairs.length ? (
            <>
              <RankList
                rows={d.pairs.map((p) => ({
                  key: p.a.c + "+" + p.b.c,
                  v: p.share,
                  right: <><b className="font-medium text-foreground">{pct(p.share)}</b> · {fmt(p.n)} pers.</>,
                  // deux cercles et pas une flèche : une paire n'a pas de sens, ce n'est pas un trajet
                  label: (
                    <>
                      <TwoChans a={p.a} b={p.b} sign={<span role="img" aria-label="et" className="inline-flex shrink-0 text-dusk"><OverlapIcon className="size-3.5" /></span>} />
                      {marked(p.a.c, p.b.c) && <span className="mt-0.5 block text-xs text-dusk">{sharedChatText.pair}</span>}
                    </>
                  ),
                }))}
              />
              {rp.detailOnly && (
                <Note>
                  Faute de résumé quotidien, ces chiffres viennent des relevés détaillés, gardés quelques jours : ils peuvent ne pas couvrir toute la période ({inline(rp.detail)}).
                </Note>
              )}
            </>
          ) : (
            <Empty>Aucune paire : il faut au moins un viewer actif en commun entre deux chaînes sur cette période.</Empty>
          )}
        </Section>
        <Section
          className="mt-0 min-w-0"
          title="Entre chaînes"
          hint={<>Chaque case = % des viewers actifs de la <b>ligne</b> qu’on a aussi vus écrire dans la <b>colonne</b>. Le chiffre en dessous est le nombre de personnes. Les colonnes suivent l’ordre des lignes. Plus la case est {nuance}, plus la part est forte (relative à la plus forte case affichée).</>}
        >
          {d.matrix.rows.length >= 2 ? (
            <>
              <Matrix data={d.matrix} flagged={flagged} />
              {d.chans > d.matrix.rows.length && <Note>Les {d.matrix.rows.length} chaînes qui ont le plus de viewers actifs, sur {fmt(d.chans)}.</Note>}
              {/* la note datée n'est pas répétée si le bloc des personnes-jours la donne déjà */}
              {rawMarked && <Note>* {sharedChatText.pair}.{rp.rolled && rp.roll && rp.roll.from < SHARED_CHAT_FIXED_FROM ? "" : ` ${sharedChatText.note}`}</Note>}
            </>
          ) : (
            <Empty>Il faut au moins deux chaînes avec des viewers actifs sur cette période.</Empty>
          )}
        </Section>
      </div>
    </div>
  )
}
