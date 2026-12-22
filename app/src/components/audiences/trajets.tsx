// Onglets « Migrations » et « Raids et parcours » d'Audiences : les passages d'une chaîne à une autre, où le sens compte, et les
// raids reçus. Données : legacy:flows. Phase 1 « Deep Space » : la carte des migrations en grand, la liste des trajets dessous,
// en largeur, sur plusieurs colonnes quand la place le permet (2.2.1 ; synchronisées au survol, au toucher et au clavier) ; les
// définitions dans les « ⓘ » des titres, les notes qui changent la lecture d'un chiffre restent visibles, en une ligne.
import { useEffect, useMemo, useState } from "react"
import { ArrowRight, ChevronDown, Info } from "lucide-react"
import { ChannelAvatar } from "@/components/channel-avatar"
import { useWidth } from "@/components/charts/frame"
import { daysFromByDay, FlowsMap, longDay, mapOrder, routeKey, useReducedMotion, type FlowDay } from "@/components/flows/flows-map"
import { ChannelCell, DataTable, Empty, Section, ShowMore, heat, muted, panel, type Col } from "@/components/overview/parts"
import { fmt, pct } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { FlowsData } from "@/legacy/bridge"
import { Note, RankList, TwoChans } from "./parts"

type Row = FlowsData["rows"][number]
type Raid = FlowsData["raids"][number]
type TopRow = FlowsData["top"][number]

/** En dessous de ce nombre de journées passées, la page dit que la lecture jour par jour est encore courte. */
const ENOUGH_DAYS = 14

/** Largeur minimale d'une colonne de la liste des trajets ; sous 440 px, chaque ligne passe sur deux étages (RankList). */
const COL_MIN = 300

/** La carte des migrations et, dessous, les trajets de la journée choisie en chiffres. */
function Migrations({ d, period }: { d: FlowsData; period: string }) {
  const reduced = useReducedMotion()
  // journée choisie : sa date, ou null pour suivre la dernière (la journée en cours)
  const [sel, setSel] = useState<string | null>(null)
  const days = useMemo<FlowDay[]>(() => {
    const past = d.byDay ? daysFromByDay(d.byDay).filter((x) => x.d < d.today.d) : []
    return [...past, { d: d.today.d, today: true, routes: d.today.routes }]
  }, [d.byDay, d.today])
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

  const past = last
  const wide = period === "today" || period === "all"
  const few = !has
    ? late ? "Journées passées indisponibles (base non reliée ou pas à jour) : seule la journée en cours est affichée." : ""
    : past === 0 ? "Aucune journée passée résumée pour l’instant : il s’en ajoute une chaque nuit."
    : wide && past < ENOUGH_DAYS ? `${past} journée${past > 1 ? "s" : ""} passée${past > 1 ? "s" : ""} résumée${past > 1 ? "s" : ""} pour l’instant, une de plus chaque nuit : la lecture jour par jour prend son sens à ${ENOUGH_DAYS} journées.`
    : ""


  const routes = [...day.routes].sort((a, b) => b.n - a.n).slice(0, 12)
  // trajet mis en avant, commun à la carte et à la liste ; oublié s'il n'existe pas ce jour-là
  const [hotRaw, setHot] = useState<string | null>(null)
  const hot = hotRaw && routes.some((r) => routeKey(r) === hotRaw) ? hotRaw : null
  // la liste se répartit sur 1 à 3 colonnes selon sa largeur (32 px entre deux colonnes, 16 px de marge intérieure)
  const [listBox, listW] = useWidth()
  const columns = Math.max(1, Math.min(3, Math.floor((listW - 16 + 32) / (COL_MIN + 32))))
  const stacked = (listW - 16 - (columns - 1) * 32) / columns < 440

  return (
    <Section
      title="Carte des migrations"
      hint={
        <>
          Une flèche = des viewers actifs qui écrivent chez A, puis chez B moins de 3 h après, <b>le même jour</b>, comptés une fois par trajet. Les chaînes sont rangées de gauche à droite, la plus active à gauche : au-dessus de la ligne, vers une chaîne placée plus à droite ; en dessous, vers une chaîne placée plus à gauche ; la pointe marque l’arrivée. Sur un écran étroit, elles sont rangées de haut en bas : à droite, vers une chaîne placée plus bas ; à gauche, vers une chaîne placée plus haut. Épaisseur : même échelle pour toutes les journées.
          {!reduced && <> Les points qui avancent sur une flèche figurent ce passage : leur nombre suit le nombre de personnes, ce ne sont pas des personnes réelles.</>}
          {" "}« raid » : un raid a eu lieu sur ce trajet ce jour-là ; on ne sait pas quels passages en viennent, aucune part due aux raids n’est calculée.
          {days.length <= 16 && <> Le chiffre au-dessus de chaque journée additionne les trajets dessinés (quelqu’un sur deux trajets y compte deux fois).</>}
          {" "}Survoler ou toucher une flèche met en avant son trajet dans la liste, et inversement.
        </>
      }
    >
      {few && (
        <p className="-mt-1 mb-3 flex items-start gap-2 px-0.5 text-xs leading-relaxed text-muted-foreground">
          <Info aria-hidden className="mt-0.5 size-3.5 shrink-0 text-(--repere-fond)" strokeWidth={1.75} />{few}
        </p>
      )}
      {/* plein cadre : la carte prend toute la largeur, la liste des trajets la suit dessous (2.2.1 : avant, à droite) */}
      <div className="grid items-start gap-4">
        <div className={cn(panel, "min-w-0 p-4 sm:p-5")}>
          <FlowsMap days={days} order={order} idx={idx} onMove={onMove} hot={hot} onHot={setHot} />
        </div>
        <div ref={listBox} className="min-w-0">
          <h3 className="mb-2 flex items-baseline justify-between gap-3 px-0.5 text-[13px] font-semibold">
            Trajets de la journée
            <span className="text-xs font-normal text-dusk">personnes{day.today ? " · délai médian" : ""}</span>
          </h3>
          {routes.length ? (
            <RankList
              label="Trajets de la journée choisie"
              columns={columns}
              stacked={stacked}
              hot={hot}
              onHot={setHot}
              rows={routes.map((r) => ({
                key: routeKey(r),
                v: r.n,
                color: r.a.color,
                right: <><b className="font-medium text-foreground">{fmt(r.n)}</b>{r.gap && <> · {r.gap}</>}{r.raid && <span className="font-sans text-primary-soft"> · raid</span>}</>,
                label: <TwoChans a={r.a} b={r.b} sign={<span role="img" aria-label="vers" className="inline-flex shrink-0 text-dusk"><ArrowRight className="size-3.5" /></span>} />,
              }))}
            />
          ) : (
            <Empty>{day.today ? "Aucun trajet aujourd’hui pour l’instant." : `Aucun trajet le ${longDay(day.d)}.`}</Empty>
          )}
          {/* change la lecture : reste visible */}
          {!day.today && routes.length > 0 && <Note>Délai médian connu pour la journée en cours seulement.</Note>}
        </div>
      </div>
    </Section>
  )
}

/** Chaîne par chaîne : au-delà de ce nombre, seules les chaînes qui ont le plus de passages restent visibles. */
const ROWS = 12

function Channels({ rows }: { rows: Row[] }) {
  const [open, setOpen] = useState(false)
  const maxNet = Math.max(1, ...rows.map((r) => Math.abs(r.net)))
  const maxM = Math.max(0, ...rows.map((r) => r.m ?? 0)) || 1
  const cut = rows.length > ROWS + 1
  const busy = new Set([...rows].sort((a, b) => b.in + b.out - (a.in + a.out) || b.n - a.n).slice(0, ROWS).map((r) => r.c))
  const shown = cut && !open ? rows.filter((r) => busy.has(r.c)) : rows
  const cols: Col<Row>[] = [
    { head: "Chaîne", left: true, cell: (r) => <ChannelCell who={r} /> },
    { head: "Viewers actifs", cell: (r) => fmt(r.n) },
    { head: "Ont changé de stream", title: "Part de ses viewers actifs qui ont changé de stream au moins une fois sur la période. Non calculée sous 20 viewers actifs.", cell: (r) => (r.m == null ? muted("—") : pct(r.m)), style: (r) => (r.m == null ? undefined : heat((r.m / maxM) * 0.4)) },
    { head: "Arrivent d’une autre chaîne", cell: (r) => fmt(r.in) },
    { head: "Partent vers une autre chaîne", cell: (r) => fmt(r.out) },
    {
      head: "Solde",
      title: "Arrivées − départs",
      cell: (r) => (
        <span className="inline-flex items-center justify-end gap-2.5">
          {/* barre centrée : à droite si la chaîne gagne des viewers, à gauche si elle en perd */}
          <span aria-hidden className="relative hidden h-1.5 w-24 overflow-hidden rounded-full bg-(--piste-mince) sm:block">
            <span className="absolute inset-y-0 left-1/2 w-px bg-(--piste-axe)" />
            <span className={cn("absolute inset-y-0 rounded-full", r.net >= 0 ? "left-1/2 bg-signal-green" : "right-1/2 bg-destructive")} style={{ width: `${(Math.abs(r.net) / maxNet) * 50}%` }} />
          </span>
          <span className={cn("min-w-12", r.net > 0 ? "text-signal-green" : r.net < 0 ? "text-destructive" : undefined)}>{(r.net > 0 ? "+" : "") + fmt(r.net)}</span>
        </span>
      ),
    },
  ]
  return (
    <Section
      title="Chaîne par chaîne"
      hint="Un solde positif = la chaîne reçoit plus de viewers actifs des autres qu’elle ne leur en envoie, sur la période. Arrivées et départs : personnes distinctes, une fois par trajet ; quelqu’un parti vers deux chaînes compte dans les deux. Où ils vont se lit sur la carte au-dessus, jour par jour."
    >
      {rows.length ? (
        <>
          <DataTable cols={cols} rows={shown} rowKey={(r) => r.c} />
          {cut && <ShowMore className="mt-2.5 px-0.5" hidden={rows.length - ROWS} open={open} onToggle={() => setOpen((o) => !o)} noun={["chaîne", "chaînes"]} />}
          {cut && !open && <Note>Replié : les {ROWS} chaînes qui ont le plus de passages.</Note>}
        </>
      ) : (
        <Empty>Pas encore de données sur cette période.</Empty>
      )}
    </Section>
  )
}

export function Raids({ d, period }: { d: FlowsData; period: string }) {
  const cols: Col<Raid>[] = [
    {
      head: "Quand",
      left: true,
      // « ven. 27 nov. 21h22 » : l’heure seule sur « Aujourd’hui », sinon la date au-dessus (colonne étroite)
      cell: (r) => {
        const at = r.when.lastIndexOf(" ")
        return (
          <span className="font-mono text-[12.5px] whitespace-nowrap">
            {period !== "today" && <span className="block text-xs text-muted-foreground">{r.when.slice(0, at)}</span>}
            {r.when.slice(at + 1)}
          </span>
        )
      },
    },
    { head: "De", left: true, cell: (r) => (r.from ? <span className="inline-flex items-center gap-2"><ChannelAvatar {...r.from} /><span className="max-w-[14ch] truncate font-medium" title={r.from.name}>{r.from.name}</span></span> : muted("—")) },
    { head: "Vers", left: true, cell: (r) => <ChannelCell who={r.to} /> },
    { head: "Viewers", cell: (r) => fmt(r.n) },
  ]
  return (
    <Section title="Raids reçus" hint="L’annonce d’un raid passe dans le chat de la chaîne qui le reçoit : seuls les raids qui arrivent sur une chaîne suivie sont vus. Viewers : le nombre annoncé.">
      {d.raids.length ? <DataTable cols={cols} rows={d.raids} rowKey={(r) => r.when + r.to.c + (r.from?.c ?? "") + r.n} limit={4} noun={["raid", "raids"]} phoneList unranked /> : <Empty>Aucun raid reçu par les chaînes suivies sur cette période.</Empty>}
      {/* change la lecture du compte : reste visible */}
      <Note>Seuls les raids reçus par une chaîne suivie sont vus{d.raidCount > d.raids.length && <> ; la liste garde les {d.raids.length} plus récents, sur {fmt(d.raidCount)}</>}.</Note>
    </Section>
  )
}

/** Parcours d'un viewer : planètes des chaînes dans l'ordre (survol : chaîne et heure). */
function Path({ r }: { r: TopRow }) {
  return (
    <span className="flex flex-col gap-1 whitespace-normal">
      <span className="inline-flex flex-wrap items-center gap-0.5">
        <span className="sr-only">{r.path.map((p) => p.c).join(", puis ")}</span>
        {r.path.map((p, i) => (
          <span key={i} aria-hidden className="inline-flex items-center gap-0.5">
            {i > 0 && <ArrowRight className="size-3 text-dusk" />}
            <span title={`${p.c} · ${p.when}`}><ChannelAvatar {...p} /></span>
          </span>
        ))}
        {r.more > 0 && <span className="ml-1 font-mono text-[11px] text-dusk">… +{r.more}</span>}
      </span>
      <span className="text-[11.5px] text-dusk">{r.chans} chaînes · {r.span}</span>
    </span>
  )
}

export function Nomads({ rows }: { rows: TopRow[] }) {
  const [open, setOpen] = useState(false)
  const cols: Col<TopRow>[] = [
    { head: "Viewer (anonyme)", left: true, cell: (r) => <code className="rounded-md border border-border bg-secondary px-1.5 py-0.5 font-mono text-xs">{r.id}</code> },
    { head: "Changements", cell: (r) => fmt(r.moves) },
    { head: "Parcours", left: true, cell: (r) => <Path r={r} /> },
  ]
  return (
    <Section
      title="Les parcours les plus nomades"
      hint="Chaque viewer n’est connu que par une empreinte, jamais son pseudo : on voit qu’une même personne passe d’un chat à l’autre, pas qui elle est. Le parcours montre les chaînes dans l’ordre de ses premiers messages de chaque journée ; le nombre de changements, lui, compte chaque aller-retour."
    >
      {rows.length ? (
        <div className={cn(panel, "overflow-hidden")}>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="flex min-h-12 w-full items-center gap-2 px-4 text-left text-[13px] font-medium text-muted-foreground transition-colors hover:bg-(--encart-fond) hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset sm:min-h-11"
          >
            <ChevronDown aria-hidden className={cn("size-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")} />
            {open ? "Masquer les parcours" : rows.length > 1 ? `Afficher les ${rows.length} parcours les plus nomades` : "Afficher le parcours le plus nomade"}
          </button>
          {open && (
            <div className="border-t border-nebula-border p-3">
              <DataTable bare cols={cols} rows={rows} rowKey={(r) => r.id + r.span} />
            </div>
          )}
        </div>
      ) : (
        <Empty>Personne n’a encore changé de stream sur cette période.</Empty>
      )}
    </Section>
  )
}

/** Comment les changements de stream sont comptés : une note qui change la lecture des chiffres quand ils sont estimés. */
export function switchNote(d: FlowsData): { text: string; estimated: boolean } {
  if (!d.move) return { text: "Personne n’a encore changé de stream sur cette période : il faut que des chaînes suivies soient en live en même temps, ou à la suite.", estimated: false }
  if (d.swStart) return { text: `Changements comptés message par message, allers-retours compris, depuis le ${d.swStart} (collecteur 1.5).`, estimated: false }
  return { text: "Changements estimés à partir du premier et du dernier message de chaque journée : les va-et-vient d’une même soirée ne sont pas vus (le collecteur 1.5 les compte message par message).", estimated: true }
}

/** Onglet « Migrations » : la carte et la liste des trajets, puis le tableau chaîne par chaîne. */
export function Trajets({ d, period }: { d: FlowsData; period: string }) {
  return (
    <>
      <Migrations d={d} period={period} />
      <Channels rows={d.rows} />
    </>
  )
}
