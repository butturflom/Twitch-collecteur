// « Par chaîne » → Raids → Bilan des viewers après les raids reçus (raidBilans dans legacy.js, table raid_bilan, calculée chaque nuit).
// Un constat sur des raids passés, jamais « rentable » ni « grâce au raid ». Règles du verdict : CALCULS.md.
import { Component, useEffect, useState, type ReactNode } from "react"
import { fmt, fmt1 } from "@/lib/format"
import { Avis, Info, LienReglages, nb, Tableau, Titre, type Colonne } from "@/playful/briques"
import { Echec, Lecture, Nom, Raideur } from "./listes"
import type { ChannelHist, RaidBilanRow, RaidBilans } from "@/legacy/bridge"

const when = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })
const TITLE = "Bilan des viewers après les raids reçus"

/** Causes d'un bilan incomplet (colonne etat), dans l'ordre d'affichage. */
const CAUSES: Record<string, string> = {
  pas_en_live_avant: "pas assez de direct relevé avant le raid",
  live_coupe: "live coupé dans les 30 min qui suivent",
  releves_manquants: "relevés manquants après le raid",
  ecoute_incomplete: "chat écouté seulement en partie",
}

/** Le verdict, toujours en toutes lettres, et ce qui le précise. « readable » vient de la base ; le reste explique pourquoi il ne l'est pas. */
function verdict(r: RaidBilanRow): [string, string?] {
  if (r.readable) return ["Hausse plus forte que d’habitude"]
  if (r.before != null && r.viewers < 0.1 * r.before) return ["Raid trop petit pour être isolé", "moins de 10 % de l’audience"]
  if (r.threshold == null) return ["Pas assez de moments de comparaison"]
  return ["Pas distinguable des variations habituelles"]
}

const num = (v: number | null) => (v == null ? "—" : nb(fmt(v)))

const COLS: Colonne<RaidBilanRow>[] = [
  { tete: "Raid reçu", gauche: true, cell: (r) => <span className="pi-raideur"><Raideur who={r} suivie={r.open} /><span><Nom c={r.c} suivie={r.open} /><small><time dateTime={new Date(r.ts).toISOString()}>{when.format(r.ts)}</time></small></span></span> },
  { tete: "Annoncés", titre: "Viewers annoncés par Twitch au moment du raid", cell: (r) => num(r.viewers) },
  { tete: "Moyenne avant", cell: (r) => num(r.before) },
  { tete: "Pic en 10 min", cell: (r) => <b>{num(r.peak)}</b> },
  { tete: "Vers +30 min", cell: (r) => num(r.after30) },
  { tete: "Messages par minute", titre: "Avant le raid, puis après", cell: (r) => (r.msgBefore != null && r.msgAfter != null ? <span className="pi-insec">{nb(fmt1(r.msgBefore))} → {nb(fmt1(r.msgAfter))}</span> : "—") },
  {
    tete: "Lecture", gauche: true, classe: "pi-tab-le",
    cell: (r) => {
      const [dit, plus] = verdict(r)
      return (
        <>
          <span className="pi-verdict" data-ok={r.readable ? "" : undefined}>{dit}</span>
          {plus && <small>{nb(plus)}</small>}
          {r.others > 0 && <small>{fmt(r.others)} {r.others > 1 ? "autres raids reçus" : "autre raid reçu"} dans la même fenêtre : une hausse ne peut pas être attribuée à un seul.</small>}
        </>
      )
    },
  },
]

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
    <>{fmt(n)} raid{n > 1 ? "s écartés" : " écarté"}, sans chiffres faute de bilan complet : {order.map((c) => `${c} (${fmt(count.get(c)!)})`).join(", ")}. </>
  )
}

function List({ rows, truncated }: { rows: RaidBilanRow[]; truncated: boolean }) {
  const done = rows.filter((r) => r.etat === "complet"), rest = rows.filter((r) => r.etat !== "complet")
  return (
    <>
      {done.length ? <Tableau cols={COLS} rows={done} cle={(r) => `${r.ts}|${r.c}`} limite={5} noun={["raid", "raids"]} label="Raids reçus avec un bilan complet, du plus récent au plus ancien" />
        : <p className="pi-expl">Aucun raid avec un bilan complet pour cette chaîne.</p>}
      <p className="pi-note">
        {rest.length > 0 && <Discarded rows={rest} />}
        {truncated && "Seuls les 200 raids reçus les plus récents sont lus. "}
        <b>Le pic comprend les viewers du raid</b> ; rien n’est dit sur ce qu’ils font les jours suivants.
      </p>
    </>
  )
}

interface BlocProps { ch: string; refresh: string; /** la fenêtre des raids : la période choisie */ hist: ChannelHist }
type State = { s: "loading" } | { s: "error"; msg: string } | { s: "done"; d: RaidBilans }

function Block({ ch, refresh, hist: { d0, dit } }: BlocProps) {
  const [st, setSt] = useState<State>({ s: "loading" })
  const [tries, setTries] = useState(0)

  useEffect(() => {
    let gone = false
    const f = window.raidBilans
    if (!f) return setSt({ s: "done", d: { state: "local" } })
    f(ch, d0).then(
      (d) => { if (!gone) setSt({ s: "done", d }) },
      (e) => { if (!gone) setSt({ s: "error", msg: e instanceof Error ? e.message : String(e) }) }
    )
    return () => { gone = true }
  }, [ch, d0, refresh, tries])

  const d = st.s === "done" ? st.d : null
  const rows = d?.state === "ok" ? d.rows : []

  return (
    <Bloc fin={rows.length > 0 && <span className="pi-unite">{dit}</span>} info={rows.length > 0 && (
      <Info titre={TITLE} label="Comment lire ce bilan">
        <p>Constat sur les raids reçus ({dit}). Relevés environ toutes les 2 min ; bilans calculés chaque nuit, depuis fin novembre.</p>
        <p><b>« Plus forte que d’habitude »</b> : de la moyenne d’avant au pic, la hausse dépasse celle de 9 moments sur 10 sans raid reçu sur la même chaîne.</p>
      </Info>
    )}>
      {st.s === "loading" ? <Lecture>Lecture des bilans de raids…</Lecture>
        : st.s === "error" ? <Echec titre="Les bilans de raids n’ont pas pu être lus." msg={st.msg} onRetry={() => { setSt({ s: "loading" }); setTries((n) => n + 1) }} />
        : d?.state === "local" ? <p className="pi-expl">Les bilans de raids demandent la base Supabase du collecteur.</p>
        : d?.state === "absent" ? <Avis>La base n’a pas encore la table des bilans : rejoue schema.sql en entier dans le SQL Editor de Supabase.</Avis>
        : d?.state === "denied" ? <Avis erreur><b>La base refuse la lecture des bilans.</b> Vérifie la clé et le code du tableau de bord dans <LienReglages />.</Avis>
        : !rows.length ? <p className="pi-expl">Aucun bilan de raid reçu pour cette chaîne ({dit}). Ils sont calculés chaque nuit, depuis fin novembre. Si la base en contient, vérifie le code du tableau de bord.</p>
        : <List rows={rows} truncated={d?.state === "ok" && d.truncated} />}
    </Bloc>
  )
}

const Bloc = ({ info, fin, children }: { info?: ReactNode; fin?: ReactNode; children: ReactNode }) => (
  <div role="region" aria-label={TITLE} className="pi-carte pi-bloc pi-section"><Titre icone="barres" info={info} fin={fin}>{TITLE}</Titre>{children}</div>
)

/** Une donnée inattendue dans ce bloc ne doit pas vider la page « Par chaîne » : l'erreur reste ici. */
class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return <Bloc><Avis erreur><b>Ce bloc n’a pas pu s’afficher.</b> Le reste de la page n’est pas touché.</Avis></Bloc>
  }
}

/** refresh : clé donnée par l'ancien code ; quand elle change, on relit sans effacer ce qui est affiché.
 *  La page est recréée à chaque changement de chaîne (key dans channel.tsx) : l'état ne passe jamais d'une chaîne à l'autre. */
export function RaidBilanBlock(p: BlocProps) {
  return (
    <Guard>
      <Block {...p} />
    </Guard>
  )
}
