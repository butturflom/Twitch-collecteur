// « Par chaîne » → Raids → Bilan des viewers après les raids reçus (raidBilans dans legacy.js, table raid_bilan, calculée chaque nuit).
// Un constat sur des raids passés, jamais « rentable » ni « grâce au raid ». Règles du verdict : CALCULS.md.
import { Component, useEffect, useState, type ReactNode } from "react"
import { ExternalLink } from "lucide-react"
import { ChannelAvatar } from "@/components/channel-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Empty, ShowMore, panel } from "@/components/overview/parts"
import { RaidPart } from "./raid-part"
import { ErrorState, LoadingState } from "@/components/ui/state"
import { fmt, fmt1 } from "@/lib/format"
import { cn } from "@/lib/utils"
import { VITRINE } from "@/lib/mode-vitrine"
import type { RaidBilanRow, RaidBilans } from "@/legacy/bridge"

/** Raids visibles avant « Afficher les N autres » (un seul raid caché ne vaut pas un bouton : on le montre). */
const LIMIT = 5

const when = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })
const link = "inline-flex min-h-6 min-w-0 items-center gap-1 rounded-sm font-medium hover:text-primary-soft focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
const TITLE = "Bilan des viewers après les raids reçus"

/** Causes d'un bilan incomplet (colonne etat), dans l'ordre d'affichage. */
const CAUSES: Record<string, string> = {
  pas_en_live_avant: "pas assez de direct relevé avant le raid",
  live_coupe: "live coupé dans les 30 min qui suivent",
  releves_manquants: "relevés manquants après le raid",
  ecoute_incomplete: "chat écouté seulement en partie",
}

/** Le verdict, toujours en toutes lettres. « readable » vient de la base ; le reste explique pourquoi il ne l'est pas. */
function verdict(r: RaidBilanRow) {
  if (r.readable) return "Hausse plus forte que d'habitude"
  if (r.before != null && r.viewers < 0.1 * r.before) return "Raid trop petit pour être isolé (moins de 10 % de l'audience)"
  if (r.threshold == null) return "Pas assez de moments de comparaison"
  return "Pas distinguable des variations habituelles"
}

const num = (v: number | null) => (v == null ? "—" : fmt(v))

function Figure({ label, v }: { label: string; v: number | null }) {
  return (
    <div className="flex min-w-0 flex-col justify-between gap-0.5">
      <dt className="text-xs leading-snug text-dusk">{label}</dt>
      <dd className="text-[15px] font-medium tabular-nums">{num(v)}</dd>
    </div>
  )
}

function Row({ r }: { r: RaidBilanRow }) {
  return (
    <li className="grid gap-x-6 gap-y-2.5 py-3.5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.25fr)] lg:items-start">
      <div className="flex min-w-0 items-start gap-2.5">
        <ChannelAvatar {...r} className="mt-0.5" />
        <div className="min-w-0">
          <div className="flex text-[13px]">
            {r.open ? (
              <button type="button" data-open={r.c} title={r.c} className={cn(link, "[&>*]:pointer-events-none")}><span className="truncate">{r.c}</span></button>
            ) : VITRINE ? (
              <span title={r.c} className="truncate font-medium text-foreground">{r.c}</span>
            ) : (
              <a href={`https://www.twitch.tv/${r.c}`} target="_blank" rel="noreferrer" title={r.c} className={link}>
                <span className="truncate">{r.c}</span><ExternalLink aria-hidden className="size-3 shrink-0 text-dusk" />
              </a>
            )}
          </div>
          <p className="text-xs text-dusk">
            <time dateTime={new Date(r.ts).toISOString()}>{when.format(r.ts)}</time> · {fmt(r.viewers)} viewer{r.viewers > 1 ? "s" : ""} annoncé{r.viewers > 1 ? "s" : ""}
          </p>
        </div>
      </div>
      <dl className="grid grid-cols-3 gap-3">
        <Figure label="Moyenne avant" v={r.before} />
        <Figure label="Pic en 10 min" v={r.peak} />
        <Figure label="Vers +30 min" v={r.after30} />
      </dl>
      <div className="min-w-0 text-xs leading-relaxed">
        {/* le verdict en badge court, toujours en toutes lettres (la couleur ne porte rien seule) : cyan pour la seule hausse lisible */}
        <Badge variant="outline" className={cn("h-auto min-h-6 max-w-full px-2 py-0.5 text-left text-[12px] whitespace-normal", r.readable ? "border-accent-cyan/60 font-semibold text-(--accent-texte)" : "border-input font-medium text-muted-foreground")}>{verdict(r)}</Badge>
        {r.msgBefore != null && r.msgAfter != null && (
          <p className="mt-1 text-dusk">Messages par minute : {fmt1(r.msgBefore)} avant, {fmt1(r.msgAfter)} après</p>
        )}
        {r.others > 0 && (
          <p className="text-muted-foreground">
            {fmt(r.others)} autre{r.others > 1 ? "s raids reçus" : " raid reçu"} dans la même fenêtre : une hausse ne peut pas être attribuée à un seul.
          </p>
        )}
      </div>
    </li>
  )
}

/** Les raids sans bilan complet : une phrase qui les compte par cause, sans leurs chiffres (partiels). */
function Discarded({ rows }: { rows: RaidBilanRow[] }) {
  const count = new Map<string, number>()
  for (const r of rows) {
    const cause = CAUSES[r.etat] ?? "autre cause"
    count.set(cause, (count.get(cause) ?? 0) + 1)
  }
  const order = [...Object.values(CAUSES), "autre cause"].filter((c) => count.has(c))
  const n = rows.length
  return (
    <p className="text-xs leading-relaxed text-muted-foreground">
      {fmt(n)} raid{n > 1 ? "s écartés" : " écarté"}, sans chiffres faute de bilan complet : {order.map((c) => `${c} (${fmt(count.get(c)!)})`).join(", ")}.
    </p>
  )
}

function List({ rows, truncated }: { rows: RaidBilanRow[]; truncated: boolean }) {
  const [open, setOpen] = useState(false)
  const done = rows.filter((r) => r.etat === "complet"), rest = rows.filter((r) => r.etat !== "complet")
  const folds = done.length > LIMIT + 1
  return (
    <div className={cn(panel, "px-4 py-1")}>
      {done.length ? (
        <ul className="divide-y divide-nebula-border" aria-label="Raids reçus avec un bilan complet, du plus récent au plus ancien">
          {(folds && !open ? done.slice(0, LIMIT) : done).map((r) => <Row key={`${r.ts}|${r.c}`} r={r} />)}
        </ul>
      ) : (
        <p className="py-3 text-[12.5px] text-muted-foreground">Aucun raid avec un bilan complet pour cette chaîne.</p>
      )}
      {folds && (
        <div className="border-t border-nebula-border py-2.5">
          <ShowMore hidden={done.length - LIMIT} open={open} onToggle={() => setOpen((o) => !o)} noun={["raid", "raids"]} />
        </div>
      )}
      {(rest.length > 0 || truncated) && (
        <div className="space-y-1 border-t border-nebula-border py-2.5">
          {rest.length > 0 && <Discarded rows={rest} />}
          {truncated && <p className="text-xs text-dusk">Seuls les 200 raids reçus les plus récents sont lus.</p>}
        </div>
      )}
    </div>
  )
}

type State = { s: "loading" } | { s: "error"; msg: string } | { s: "done"; d: RaidBilans }

function Block({ ch, refresh }: { ch: string; refresh: string }) {
  const [st, setSt] = useState<State>({ s: "loading" })
  const [tries, setTries] = useState(0)

  useEffect(() => {
    let gone = false
    const f = window.raidBilans
    if (!f) return setSt({ s: "done", d: { state: "local" } })
    f(ch).then(
      (d) => { if (!gone) setSt({ s: "done", d }) },
      (e) => { if (!gone) setSt({ s: "error", msg: e instanceof Error ? e.message : String(e) }) }
    )
    return () => { gone = true }
  }, [ch, refresh, tries])

  const d = st.s === "done" ? st.d : null
  const rows = d?.state === "ok" ? d.rows : []

  return (
    <RaidPart
      title={TITLE}
      note={rows.length ? <><b>Le pic comprend les viewers du raid</b> ; rien n'est dit sur ce qu'ils font les jours suivants.</> : undefined}
      hint={rows.length ? <>Constat sur des raids passés, quels que soient la période et le filtre de langue. Relevés environ toutes les 2 min ; bilans calculés chaque nuit, depuis fin novembre. « Plus forte que d'habitude » : de la moyenne d'avant au pic, la hausse dépasse celle de 9 moments sur 10 sans raid reçu sur la même chaîne.</> : undefined}
    >
      {st.s === "loading" ? (
        <LoadingState title="Lecture des bilans de raids…" />
      ) : st.s === "error" ? (
        <ErrorState title="Les bilans de raids n'ont pas pu être lus" action={<Button size="sm" variant="secondary" onClick={() => { setSt({ s: "loading" }); setTries((n) => n + 1) }}>Réessayer</Button>}>{st.msg}</ErrorState>
      ) : d?.state === "local" ? (
        <Empty>Les bilans de raids demandent la base Supabase du collecteur.</Empty>
      ) : d?.state === "absent" ? (
        <Empty>La base n'a pas encore la table des bilans : rejoue schema.sql en entier dans le SQL Editor de Supabase.</Empty>
      ) : d?.state === "denied" ? (
        <ErrorState title="La base refuse la lecture des bilans">Vérifie la clé et le code du tableau de bord dans <a href="#" data-goto="settings" className="text-primary-soft underline underline-offset-2">Réglages</a>.</ErrorState>
      ) : !rows.length ? (
        <Empty>Aucun bilan de raid reçu pour cette chaîne. Ils sont calculés chaque nuit, depuis fin novembre. Si la base en contient, vérifie le code du tableau de bord.</Empty>
      ) : (
        <List rows={rows} truncated={d?.state === "ok" && d.truncated} />
      )}
    </RaidPart>
  )
}

/** Une donnée inattendue dans ce bloc ne doit pas vider la page « Par chaîne » : l'erreur reste ici. */
class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <RaidPart title={TITLE}>
        <ErrorState title="Ce bloc n'a pas pu s'afficher">Le reste de la page n'est pas touché.</ErrorState>
      </RaidPart>
    )
  }
}

/** refresh : clé donnée par l'ancien code ; quand elle change, on relit sans effacer ce qui est affiché.
 *  La page est recréée à chaque changement de chaîne (key dans channel.tsx) : l'état ne passe jamais d'une chaîne à l'autre. */
export function RaidBilanBlock({ ch, refresh }: { ch: string; refresh: string }) {
  return (
    <Guard>
      <Block ch={ch} refresh={refresh} />
    </Guard>
  )
}
