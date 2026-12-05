// Bloc « Recoupements » de la Vue d'ensemble : ce qu'aucun site public ne montre, en aperçu.
// Une phrase à retenir, puis trois colonnes séparées par des filets : paires les plus proches, trajets les plus
// fréquents, dernier raid. Le détail reste dans l'onglet Audiences (liens en tête du bloc).
// Avec une base, sur 7 jours, 30 jours et Tout, les paires viennent des résumés quotidiens et se comptent en « personnes-jours » (jamais
// en personnes) ; trajets et dernier raid restent au détail brut, avec sa plage.
import type { ReactNode } from "react"
import { ArrowRight, ExternalLink } from "lucide-react"
import { ChannelAvatar } from "@/components/channel-avatar"
import { ChannelCell, Empty, Section, panel } from "./parts"
import { Button } from "@/components/ui/button"
import { EmptyState, LoadingState } from "@/components/ui/state"
import { fmt, pct } from "@/lib/format"
import { cn } from "@/lib/utils"
import { useOverviewData, usePeriodInfo, type RecoupData, type Who } from "@/legacy/bridge"

// Actions rapides visibles au-dessus des colonnes : liens vers les vues détaillées et extension de période
function RecoupActions({ d }: { d: RecoupData }) {
  const hasRaid = d.raid != null

  return (
    <div className="flex flex-wrap items-center gap-2 px-5 pt-4">
      <a href="#" data-goto="audiences" data-part="commun" className="inline-flex items-center gap-1.5 rounded-md bg-dome-crest/10 px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-dome-crest/20">
        <ExternalLink className="size-4" />
        Tout ce qui est en commun
      </a>
      <a href="#" data-goto="audiences" data-part="trajets" className="inline-flex items-center gap-1.5 rounded-md bg-dome-crest/10 px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-dome-crest/20">
        <ExternalLink className="size-4" />
        Qui va où
      </a>
      {hasRaid && (
        <a href="#" data-goto="audiences" data-part="raids" className="inline-flex items-center gap-1.5 rounded-md bg-dome-crest/10 px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-dome-crest/20">
          <ExternalLink className="size-4" />
          Tous les raids
        </a>
      )}
    </div>
  )
}

const ACCENT = "139,124,255"

/** Nom de chaîne en gras dans la phrase à retenir. */
const Name = ({ c }: { c: string }) => <b className="font-semibold text-foreground">{c}</b>
const Num = ({ children }: { children: ReactNode }) => <b className="font-semibold text-foreground tabular-nums">{children}</b>
const people = (n: number) => (n > 1 ? "personnes" : "personne")
const personDays = (n: number) => (n > 1 ? "personnes-jours" : "personne-jour")

/** Paires lues dans les résumés quotidiens (overview.tsx, rollupPairs) ; formules : lib/overlap-days.ts, personDayPairs. */
export interface RollPairs {
  /** les 3 paires les plus proches ; n en personnes-jours, days : journées où les deux chaînes ont des viewers actifs */
  pairs: { a: Who; b: Who; n: number; share: number; days: number }[]
  /** chaînes affichées qui ont au moins une journée résumée */
  channels: number
  /** première et dernière journée résumée de la fenêtre, et leur nombre */
  from: string
  to: string
  days: number
  /** journées attendues : celles de la fenêtre (Tout : de la première journée résumée à hier) */
  asked: number
  all: boolean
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

/** Période suivante, plus large : ce que propose le bloc vide. */
const WIDER: Record<string, { p: string; label: string }> = {
  today: { p: "7d", label: "Élargir à 7 jours" },
  "7d": { p: "30d", label: "Élargir à 30 jours" },
  "30d": { p: "all", label: "Voir toute la période" },
}
/** Les boutons Période appartiennent à l'ancien code : on clique le bon, il recalcule toute la page. */
const setPeriod = (p: string) => document.querySelector<HTMLButtonElement>(`#period [data-p="${p}"]`)?.click()

/** La phrase à retenir : le recoupement le plus fort, puis le trajet le plus fréquent s'il existe. */
function Headline({ pairs, d, rolled }: { pairs: Pair[]; d: RecoupData; rolled: boolean }) {
  const p = pairs[0], f = d.flows[0]
  return (
    <p className="max-w-[68ch] text-[17px] leading-snug text-muted-foreground sm:text-lg">
      {p && (rolled ? (
        <>
          <Num>{pct(p.share)}</Num> des personnes-jours de <Name c={p.a.c} /> se retrouvent chez <Name c={p.b.c} /> le même jour (<Num>{fmt(p.n)}</Num> {personDays(p.n)}).
        </>
      ) : (
        <>
          <Num>{pct(p.share)}</Num> des viewers actifs de <Name c={p.a.c} /> écrivent aussi chez <Name c={p.b.c} /> (<Num>{fmt(p.n)}</Num> {people(p.n)}).
        </>
      ))}
      {p && f && " "}
      {f && (
        <>
          {rolled ? "Dans les relevés détaillés, le" : "Le"} trajet le plus fréquent va de <Name c={f.from.c} /> vers <Name c={f.to.c} /> (<Num>{fmt(f.n)}</Num> {people(f.n)}).
        </>
      )}
    </p>
  )
}

/** Une ligne de liste classée (lot D5) : rang, les deux chaînes, puis une barre de 6 px proportionnelle et la valeur. */
function Row({ rank, who, r, right, foot }: { rank: number; who: ReactNode; r: number; right: ReactNode; foot?: string }) {
  return (
    <li className="grid grid-cols-[20px_minmax(0,1fr)] gap-x-3 border-t border-nebula-border py-2.5 first:border-t-0 first:pt-0">
      {/* la liste ordonnée donne déjà le rang aux lecteurs d'écran */}
      <span aria-hidden className="pt-0.5 text-right font-mono text-xs text-dusk tabular-nums">{rank}</span>
      <div className="min-w-0">
        <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px]">{who}</div>
        {/* la colonne est étroite : la valeur passe sous la barre, toutes les barres ont ainsi la même longueur */}
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[.07]">
          <div className="h-full min-w-1 rounded-full" style={{ width: `${Math.max(r * 100, 3).toFixed(1)}%`, background: `linear-gradient(90deg,rgba(${ACCENT},.45),rgb(${ACCENT}))` }} />
        </div>
        <p className="mt-1.5 font-mono text-xs text-muted-foreground tabular-nums">{right}</p>
        {foot && <p className="mt-1 text-xs text-dusk">{foot}</p>}
      </div>
    </li>
  )
}

function Column({ title, sub, children, className }: { title: string; sub: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col px-5 py-4", className)}>
      <h3 className="text-[13px] font-semibold tracking-[-0.01em]">{title}</h3>
      <p className="mt-0.5 mb-3 text-xs text-dusk">{sub}</p>
      <div className="flex-1">{children}</div>
    </div>
  )
}

/**
 * Constellation : les chaînes des paires les plus proches posées sur une orbite, reliées par un trait d'autant plus épais et
 * lumineux que leur part commune est grande. C'est un résumé de la colonne « Paires les plus proches » (mêmes données, mêmes
 * chiffres dans la colonne) : décoratif pour la lecture, donc masqué aux lecteurs d'écran. Au plus 7 chaînes, sinon trop serré.
 */
const CW = 440, CH = 196, CX = CW / 2, CY = CH / 2, RX = 176, RY = 58
type Pair = { a: Who; b: Who; n: number; share: number; days?: number }
function Constellation({ pairs }: { pairs: Pair[] }) {
  const nodes: Who[] = []
  const used: Pair[] = []
  // Chaînes reliées côte à côte sur l'orbite : un lien relie deux voisines (pas de traits qui se croisent au centre) quand c'est possible.
  for (const p of pairs) {
    const add = [p.a, p.b].filter((w) => !nodes.some((n) => n.c === w.c))
    if (nodes.length + add.length > 7) break
    if (add.length === 1 && nodes.length) {
      const other = add[0] === p.a ? p.b : p.a // la chaîne déjà posée
      if (nodes[nodes.length - 1].c === other.c) nodes.push(add[0])
      else if (nodes[0].c === other.c) nodes.unshift(add[0])
      else nodes.push(add[0])
    } else nodes.push(...add)
    used.push(p)
  }
  if (used.length < 2) return null
  const maxS = Math.max(...used.map((p) => p.share), 0) || 1
  const pos = new Map(nodes.map((w, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / nodes.length
    return [w.c, { x: CX + RX * Math.cos(a), y: CY + RY * Math.sin(a) }]
  }))
  const edges = [...used].sort((x, y) => x.share - y.share) // le plus fort en dernier : dessiné au-dessus
  return (
    <div aria-hidden className="relative hidden h-[196px] w-[440px] shrink-0 md:block">
      <svg viewBox={`0 0 ${CW} ${CH}`} className="absolute inset-0 size-full">
        <ellipse cx={CX} cy={CY} rx={RX} ry={RY} fill="none" stroke="rgba(255,255,255,.08)" strokeDasharray="2 5" />
        <ellipse cx={CX} cy={CY} rx={RX * 0.55} ry={RY * 0.55} fill="none" stroke="rgba(255,255,255,.04)" strokeDasharray="2 5" />
        {edges.map((p) => {
          const a = pos.get(p.a.c)!, b = pos.get(p.b.c)!, r = p.share / maxS
          return <line key={p.a.c + p.b.c} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={`rgba(${ACCENT},${(0.22 + 0.7 * r).toFixed(2)})`} strokeWidth={(1 + 2.5 * r).toFixed(1)} strokeLinecap="round" />
        })}
      </svg>
      {nodes.map((w) => {
        const q = pos.get(w.c)!, upper = q.y <= CY
        return (
          <span key={w.c} className="absolute" style={{ left: q.x, top: q.y, transform: "translate(-50%,-50%)" }}>
            <ChannelAvatar {...w} size={30} />
            <span className={cn("absolute left-1/2 max-w-[11ch] -translate-x-1/2 truncate text-[10.5px] leading-none text-muted-foreground", upper ? "bottom-full mb-2" : "top-full mt-2")}>{w.c}</span>
          </span>
        )
      })}
    </div>
  )
}

/** Colonne sans rien à montrer : l'état vide commun, resserré. */
const None = ({ children }: { children: ReactNode }) => <EmptyState compact>{children}</EmptyState>

/** Chaîne non suivie (raideur venu d'ailleurs) : photo et nom, sans lien vers l'onglet Par chaîne. */
const Outside = ({ who }: { who: Who & { name: string } }) => (
  <span className="inline-flex min-w-0 items-center gap-2">
    <ChannelAvatar {...who} />
    <span className="max-w-[18ch] truncate font-medium">{who.name}</span>
  </span>
)

/**
 * « roll » : undefined pendant la lecture des résumés quotidiens, null sur le détail brut (« Aujourd'hui », pas de base ou base pas à
 * jour). « detailOnly » : une période longue est demandée à une base qui n'a pas ces résumés, on le dit. « detail » : plage du détail.
 */
export function Recoup({ d, roll, detail, detailOnly }: { d: RecoupData; roll: RollPairs | null | undefined; detail: string; detailOnly: boolean }) {
  const rolled = roll !== null
  const pairs: Pair[] = roll === null ? d.pairs : (roll?.pairs ?? [])
  const channels = roll ? roll.channels : d.channels
  const empty = roll !== undefined && ((!rolled && d.channels < 2) || (!pairs.length && !d.flows.length && !d.raid))
  const maxShare = Math.max(...pairs.map((p) => p.share), 0) || 1
  const maxN = Math.max(...d.flows.map((f) => f.n), 0) || 1
  const noRoll = detailOnly ? `Faute de résumé quotidien des recoupements, ces chiffres viennent des relevés détaillés, gardés quelques jours : ils peuvent ne pas couvrir toute la période. Plage de ces relevés : ${inline(detail)}. ` : ""
  const rawNote = (
    <>
      {noRoll}Pourcentage : part des viewers actifs de la première chaîne (la plus petite des deux) qui écrivent aussi chez la seconde. Paires classées par ressemblance (communs ÷ viewers des deux réunies), à partir de {d.pairMin} en commun
      {d.channels > d.pairMax && <>, parmi les {d.pairMax} chaînes qui ont le plus de viewers actifs</>}. Un trajet = des personnes qui écrivent chez A, puis chez B moins de 3 h
      après ; la durée affichée est le délai médian entre les deux.
    </>
  )
  const rollNote = roll && (
    <>
      {coverage(roll)} <b>Personne-jour</b> : une personne commune à deux chaînes le même jour compte 1 ; commune 3 jours différents, elle compte 3. Ce n’est pas un nombre de personnes.
      Pourcentage : personnes-jours communs ÷ personnes-jours de viewers actifs de la première chaîne (la plus petite des deux), sur les journées où les deux en ont. Classement : communs ÷ les deux réunies, avec au moins une journée à {d.pairMin} personnes en commun
      {roll.channels > d.pairMax && <>, parmi les {d.pairMax} chaînes affichées qui ont le plus de personnes-jours (sur {roll.channels})</>}. Les trajets (A puis B moins de 3 h après, délai médian), le dernier raid et l’onglet Audiences viennent des relevés détaillés. Plage des trajets et du raid : {inline(detail)}.
    </>
  )

  return (
    <Section
      title="Recoupements"
      fold={{ summary: "Viewers actifs en commun, trajets entre chats et dernier raid", defaultOpen: true }}
      note={roll ? rollNote : roll === undefined ? undefined : empty ? noRoll || undefined : rawNote}
    >
      {empty ? (
        <Empty
          action={channels >= 2 && WIDER[d.period] ? (
            <Button variant="secondary" size="sm" className="border border-input" onClick={() => setPeriod(WIDER[d.period].p)}>
              {WIDER[d.period].label}
            </Button>
          ) : undefined}
        >
          {channels < 2
            ? rolled
              ? "Les recoupements apparaissent dès que deux chaînes suivies ont des viewers actifs dans les résumés quotidiens."
              : "Les recoupements apparaissent dès que deux chaînes suivies ont des viewers actifs sur la période."
            : rolled
              ? `Pas encore de recoupement : aucune paire de chaînes suivies n'a de journée résumée avec ${d.pairMin} personnes en commun, et les relevés détaillés ne montrent aucun passage d'un chat à l'autre.`
              : `Pas encore de recoupement sur cette période : aucune paire de chaînes suivies n'atteint ${d.pairMin} viewers actifs en commun, et personne n'est passé d'un chat à l'autre.`}
        </Empty>
      ) : (
        <div className={cn(panel, "overflow-hidden")}>
          <RecoupActions d={d} />
          <div className="flex flex-col items-center gap-3 border-b border-nebula-border px-5 pt-3 pb-5 text-center">
            <Constellation pairs={pairs} />
            <Headline pairs={pairs} d={d} rolled={rolled} />
          </div>
          <div className="grid lg:grid-cols-3 [&>*+*]:border-nebula-border max-lg:[&>*+*]:border-t lg:[&>*+*]:border-l">
            <Column title="Paires les plus proches" sub={rolled ? "En personnes-jours : part de la première vue chez la seconde le même jour" : "Part de la première aussi vue chez la seconde"}>
              {roll === undefined ? (
                <LoadingState compact title="Lecture des résumés quotidiens…" />
              ) : pairs.length ? (
                <ol>
                  {pairs.map((p, i) => (
                    <Row
                      key={p.a.c + p.b.c}
                      rank={i + 1}
                      r={p.share / maxShare}
                      who={<><ChannelCell who={p.a} /><ArrowRight role="img" aria-label="aussi chez" className="size-3 shrink-0 text-dusk" /><ChannelCell who={p.b} /></>}
                      right={<>{pct(p.share)} <span className="text-dusk">· {fmt(p.n)} {rolled ? personDays(p.n) : people(p.n)}</span></>}
                      foot={roll && p.days !== undefined && p.days < roll.days ? `sur ${p.days} des ${roll.days} journées résumées` : undefined}
                    />
                  ))}
                </ol>
              ) : (
                <None>{rolled ? `Aucune paire avec une journée résumée à au moins ${d.pairMin} personnes en commun.` : `Aucune paire avec au moins ${d.pairMin} viewers actifs en commun sur la période.`}</None>
              )}
            </Column>

            <Column title="Trajets les plus fréquents" sub={rolled ? `Personnes passées d'un chat à l'autre, délai médian. Relevés détaillés : ${inline(detail)}` : "Personnes passées d'un chat à l'autre, délai médian"}>
              {d.flows.length ? (
                <ol>
                  {d.flows.map((f, i) => (
                    <Row
                      key={f.from.c + ">" + f.to.c}
                      rank={i + 1}
                      r={f.n / maxN}
                      who={<><ChannelCell who={f.from} /><ArrowRight role="img" aria-label="vers" className="size-3 shrink-0 text-dusk" /><ChannelCell who={f.to} /></>}
                      right={<>{fmt(f.n)} {people(f.n)}{f.gap && <span className="text-dusk"> · {f.gap}</span>}</>}
                    />
                  ))}
                </ol>
              ) : (
                <None>Aucun passage d'un chat à l'autre {rolled ? "dans les relevés détaillés" : "sur la période"}.</None>
              )}
            </Column>

            <Column title="Dernier raid" sub={rolled ? "Reçu par une chaîne suivie, d'après les relevés détaillés" : "Reçu par une chaîne suivie"}>
              {d.raid ? (
                <div>
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[13px]">
                    {d.raid.from ? <Outside who={d.raid.from} /> : <span className="text-dusk">Raideur inconnu</span>}
                    <ArrowRight role="img" aria-label="vers" className="size-3 shrink-0 text-dusk" />
                    <ChannelCell who={d.raid.to} />
                  </div>
                  <p className="mt-3 text-[26px] leading-none font-semibold tracking-[-0.03em] tabular-nums">
                    {fmt(d.raid.n)}
                    <span className="ml-1.5 text-[13px] font-normal tracking-normal text-muted-foreground">viewers apportés</span>
                  </p>
                  <p className="mt-2 text-xs text-dusk" title={d.raid.when}>il y a {d.raid.ago}</p>
                </div>
              ) : (
                <None>Aucun raid reçu {rolled ? "dans les relevés détaillés" : "sur la période"}.</None>
              )}
            </Column>
          </div>
        </div>
      )}
    </Section>
  )
}