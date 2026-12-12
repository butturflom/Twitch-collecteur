// « Par chaîne » → Raids → Échanges de raids : qui a raidé la chaîne, qui elle a raidé (raidExchanges dans legacy.js, table raid_events,
// 30 jours, sans la période). Une liste de faits, sans bilan ni conseil : en base, très peu de paires sont réciproques.
import { useEffect, useState } from "react"
import { ArrowLeftRight, ExternalLink } from "lucide-react"
import { ChannelAvatar } from "@/components/channel-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Empty, ShowMore, panel } from "@/components/overview/parts"
import { RaidPart } from "./raid-part"
import { ErrorState, LoadingState } from "@/components/ui/state"
import { fmt } from "@/lib/format"
import { cn } from "@/lib/utils"
import { VITRINE } from "@/lib/mode-vitrine"
import type { RaidExchanges, RaidPartner } from "@/legacy/bridge"

/** Lignes visibles avant « Afficher les N autres » (une seule ligne cachée ne vaut pas un bouton : on la montre). */
const LIMIT = 5

const ddmm = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", timeZone: "Europe/Paris" })
const link = "inline-flex min-h-6 min-w-0 items-center gap-1 rounded-sm text-left font-medium hover:text-primary-soft focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"

/** Sur téléphone, le pseudo s'affiche en entier : le nombre de viewers passe sur la ligne du dessous. */
const name = "min-w-0 max-sm:[overflow-wrap:anywhere] sm:truncate"

type State = { ch: string } & ({ s: "loading" } | { s: "error"; msg: string } | { s: "ok"; d: RaidExchanges | null })

function Row({ p }: { p: RaidPartner }) {
  const viewers = `${fmt(p.viewers)} viewer${p.viewers > 1 ? "s" : ""}`
  return (
    <li className="flex items-start gap-2.5 py-2.5">
      <ChannelAvatar {...p} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
          {p.open ? (
            <button type="button" data-open={p.c} title={p.c} className={cn(link, "[&>*]:pointer-events-none")}><span className={name}>{p.c}</span></button>
          ) : VITRINE ? (
            <span title={p.c} className={cn(name, "font-medium text-foreground")}>{p.c}</span>
          ) : (
            <a href={`https://www.twitch.tv/${p.c}`} target="_blank" rel="noreferrer" title={p.c} className={link}>
              <span className={name}>{p.c}</span><ExternalLink aria-hidden className="size-3 shrink-0 text-dusk" />
            </a>
          )}
          {p.both && (
            <Badge variant="outline" className="h-5 gap-1 border-input px-1.5 text-[11px] text-muted-foreground"><ArrowLeftRight aria-hidden />dans les deux sens</Badge>
          )}
        </div>
        <p className="text-xs text-dusk">
          <span className="text-muted-foreground tabular-nums sm:hidden">{viewers} · </span>
          {fmt(p.raids)} raid{p.raids > 1 ? "s" : ""} · dernier le {ddmm.format(p.last)}{p.followed ? "" : " · non suivie"}
        </p>
      </div>
      <p className="shrink-0 text-right text-xs text-muted-foreground tabular-nums max-sm:hidden">{viewers}</p>
    </li>
  )
}

function Side({ title, rows, empty }: { title: string; rows: RaidPartner[]; empty: string }) {
  const [open, setOpen] = useState(false)
  const folds = rows.length > LIMIT + 1
  return (
    <div className={cn(panel, "min-w-0 self-start px-4 py-3")}>
      <h4 className="flex items-baseline justify-between gap-3 text-[13px] font-semibold">
        {title}
        {rows.length > 0 && <span className="text-xs font-normal text-dusk tabular-nums">{fmt(rows.length)} chaîne{rows.length > 1 ? "s" : ""}</span>}
      </h4>
      {rows.length ? (
        <ul className="mt-1 divide-y divide-nebula-border">
          {(folds && !open ? rows.slice(0, LIMIT) : rows).map((p) => <Row key={p.c} p={p} />)}
        </ul>
      ) : (
        <p className="py-3 text-[12.5px] text-muted-foreground">{empty}</p>
      )}
      {folds && (
        <div className="border-t border-nebula-border pt-2.5">
          <ShowMore hidden={rows.length - LIMIT} open={open} onToggle={() => setOpen((o) => !o)} noun={["chaîne", "chaînes"]} />
        </div>
      )}
    </div>
  )
}

/** refresh : clé donnée par l'ancien code ; quand elle change, on relit sans effacer ce qui est affiché. */
export function RaidExchangesBlock({ ch, refresh }: { ch: string; refresh: string }) {
  const [st, setSt] = useState<State>({ ch, s: "loading" })
  const [tries, setTries] = useState(0)

  useEffect(() => {
    let gone = false
    const f = window.raidExchanges
    if (!f) return setSt({ ch, s: "ok", d: null })
    f(ch).then(
      (d) => { if (!gone) setSt({ ch, s: "ok", d }) },
      (e) => { if (!gone) setSt({ ch, s: "error", msg: e instanceof Error ? e.message : String(e) }) }
    )
    return () => { gone = true }
  }, [ch, refresh, tries])

  // jamais le résultat d'une autre chaîne, même le temps d'un rendu
  const cur: State = st.ch === ch ? st : { ch, s: "loading" }
  const d = cur.s === "ok" ? cur.d : null
  const since = d?.since ? ddmm.format(d.since) : ""

  return (
    <RaidPart
      title="Échanges de raids"
      note={since ? <><b>Seuls les raids reçus par une chaîne suivie sont relevés</b> : un raid vers une chaîne non suivie est invisible.</> : undefined}
      hint={since ? <>Raids relevés depuis le {since} (30 derniers jours au plus), quels que soient la période et le filtre de langue. Viewers : le nombre annoncé par Twitch au moment du raid.</> : undefined}
    >
      {cur.s === "loading" ? (
        <LoadingState title="Lecture des raids…" />
      ) : cur.s === "error" ? (
        <ErrorState title="Les raids n'ont pas pu être lus" action={<Button size="sm" variant="secondary" onClick={() => { setSt({ ch, s: "loading" }); setTries((n) => n + 1) }}>Réessayer</Button>}>{cur.msg}</ErrorState>
      ) : !d ? (
        <Empty>Les échanges de raids demandent la base Supabase du collecteur, à jour (schema.sql à rejouer dans le SQL Editor).</Empty>
      ) : !d.since ? (
        <Empty>Aucun raid lu sur les 30 derniers jours. Si la base contient des raids, vérifie le code du tableau de bord.</Empty>
      ) : !d.received.length && !d.sent.length ? (
        <Empty>Aucun raid relevé pour cette chaîne, ni reçu ni envoyé vers une chaîne suivie.</Empty>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          <Side title="L'ont raidée" rows={d.received} empty="Aucun raid reçu relevé." />
          <Side title="Elle a raidé" rows={d.sent} empty="Aucun raid vers une chaîne suivie relevé." />
        </div>
      )}
    </RaidPart>
  )
}
