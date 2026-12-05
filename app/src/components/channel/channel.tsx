// Onglet « Par chaîne », en React. Les chiffres viennent de l'ancien code (événement legacy:channel).
import React from "react"
import { ChannelAvatar } from "@/components/channel-avatar"
import { BarChart } from "@/components/charts/bar-chart"
import { LineChart } from "@/components/charts/line-chart"
import { Button } from "@/components/ui/button"
import { LiveBadge } from "@/components/ui/live-badge"
import { DataTable, Delta, Empty, MeterList, Section, panel, type Col } from "@/components/overview/parts"
import { API_NOTE, ChannelPicker, ClipLink, Hero, KindBar, Kpis, Two } from "@/components/shared/blocks"
import { JumpPills, behavior, regionOf } from "@/components/shared/jump-nav"
import { fmt, fmt1, pct } from "@/lib/format"
import { cn } from "@/lib/utils"
import { usePhone } from "@/lib/use-phone"
import { History } from "./history"
import { LiveDay } from "./live"
import { MoreKpis } from "./more"
import { RaidBilanBlock } from "./raid-bilan"
import { RaidExchangesBlock } from "./raids"
import { ALSO_BASE_MIN, Universe } from "./universe"
import { useChannelData, type ChannelData, type SwitchRow } from "@/legacy/bridge"

// Copy raid command to clipboard and show feedback
function copyRaidCommand(channelName: string) {
  const cmd = `/raid ${channelName}`
  navigator.clipboard.writeText(cmd).then(() => {
    // Show a temporary toast-like feedback
    const event = new CustomEvent('raid-copied', { detail: { channel: channelName } })
    window.dispatchEvent(event)
  })
}

/** « Aller à », sur ordinateur seulement (sur téléphone, la page est repliée). Un second titre sert de repli : « Son univers » n'existe pas sans voisines ni tailles. */
const JUMPS: [string, string][] = [
  ["Messages par minute", "Audience et chat"],
  ["Recommandations de raid", "Raids"],
  ["Son univers", "Voisinage"],
  ["Historique", "Historique"],
]
const ALSO_TITLE = "Ses viewers actifs écrivent aussi chez"
/** Le titre visé se place sous l'en-tête collant, qui le cacherait sinon. */
function jumpTo(title: string) {
  const region = regionOf(title) ?? (title === "Son univers" ? regionOf(ALSO_TITLE) : null)
  if (!region) return
  const bar = document.querySelector<HTMLElement>("header.sticky")?.offsetHeight ?? 0
  window.scrollTo({ top: region.getBoundingClientRect().top + window.scrollY - bar - 8, behavior: behavior() })
}

function Switches({ rows }: { rows: SwitchRow[] }) {
  const phone = usePhone()
  const cols: Col<SwitchRow>[] = [
    { head: "Quand", left: true, cell: (r) => <span className="whitespace-nowrap">{r.when}</span> },
    { head: "De → vers", left: true, cell: (r) => <span className="block max-w-[300px] truncate" title={`${r.from} → ${r.to}`}>{r.from} <span className="text-dusk">→</span> {r.to}</span> },
    { head: "Viewers avant", cell: (r) => (r.vB != null ? fmt(r.vB) : "—") },
    { head: "Viewers après", cell: (r) => <Delta after={r.vA} before={r.vB} /> },
    { head: "Chat avant", cell: (r) => (r.mB != null ? fmt1(r.mB) + " msg/min" : "—") },
    { head: "Chat après", cell: (r) => <Delta after={r.mA} before={r.mB} /> },
  ]
  // sur téléphone, six colonnes ne tiennent pas : un bloc par changement, chaque valeur sous le titre de sa colonne
  if (phone)
    return (
      <ol className={cn(panel, "divide-y divide-nebula-border px-4")}>
        {rows.map((r) => (
          <li key={r.when + r.to} className="py-3.5">
            <p className="font-mono text-xs text-dusk tabular-nums">{r.when}</p>
            <p className="mt-0.5 text-[13.5px] leading-snug font-semibold [overflow-wrap:anywhere]">{r.from} <span className="font-normal text-dusk">→</span> {r.to}</p>
            <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2">
              {cols.slice(2).map((c) => (
                <div key={c.head} className="min-w-0">
                  <dt className="text-[11px] text-dusk">{c.head}</dt>
                  <dd className="font-mono text-[12.5px] font-medium tabular-nums">{c.cell(r)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ol>
    )
  return <DataTable cols={cols} rows={rows} rowKey={(r) => r.when + r.to} />
}

// Retour visuel après « Copier la commande de raid ». Composant à part : ses hooks ne doivent jamais suivre les
// « return » anticipés de Channel (sinon React plante avec l'erreur #310 quand les données arrivent).
function RaidCopiedToast() {
  const [channel, setChannel] = React.useState<string | null>(null)
  React.useEffect(() => {
    let timer = 0
    const handle = (e: CustomEvent<{ channel: string }>) => {
      setChannel(e.detail.channel)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setChannel(null), 2000)
    }
    window.addEventListener("raid-copied", handle as EventListener)
    return () => { window.removeEventListener("raid-copied", handle as EventListener); window.clearTimeout(timer) }
  }, [])
  if (!channel) return null
  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 rounded-full bg-green-600 px-4 py-2 text-sm font-medium text-white shadow-lg animate-in fade-in-0" role="status" aria-live="polite">
      Commande copiée : <code className="rounded bg-white/20 px-1 font-mono">/raid {channel}</code>
    </div>
  )
}

/** Types de messages et ambiance de la chaîne. La comparaison entre chaînes est dans l'onglet Chat. */
function Talk({ t, ch }: { t: ChannelData["talk"]; ch: string }) {
  return (
    <Section className="mt-9" title="Types de messages et ambiance" note="Part des messages de la période. La comparaison entre chaînes est dans l'onglet Chat."
      fold={{ summary: "Répartition des messages, ambiance du chat, moments à clipper" }} after={<ClipLink chan={ch} className="mt-4" />}>
      {!t.parts && !t.analysed ? (
        <Empty>Pas encore de messages triés sur cette période.</Empty>
      ) : (
        <div className={cn(panel, "space-y-4 p-[18px]")}>
          {t.parts && <KindBar parts={t.parts} />}
          {t.analysed > 0 && (
            <dl className={cn("flex flex-wrap gap-x-8 gap-y-2", t.parts && "border-t border-nebula-border pt-4")}>
              {t.moods.map((m) => (
                <div key={m.key}>
                  <dt className="text-xs text-muted-foreground">{m.label}</dt>
                  <dd className="font-mono text-[15px] font-medium tabular-nums">{pct(m.share)}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
    </Section>
  )
}

function HourActivity({ spec, className }: { spec: ChannelData["hourChart"]; className?: string }) {
  return (
    <Section className={className} title="Activité selon l'heure" note="Messages par heure de la journée sur la période." fold={{ summary: "Les heures où son chat écrit le plus" }}>
      <BarChart spec={spec} label="Activité selon l'heure" />
    </Section>
  )
}

function Games({ games }: { games: ChannelData["games"] }) {
  return (
    <Section title="Jeux streamés" fold={{ summary: "Les jeux relevés pendant ses lives" }}>
      {!games ? (
        <Empty>{API_NOTE} pour savoir quels jeux sont streamés.</Empty>
      ) : games.length ? (
        <ul className="flex flex-wrap gap-2">
          {games.map((g) => (
            <li key={g.g} className="inline-flex max-w-full items-center gap-2 rounded-full border border-input bg-secondary py-1 pr-2.5 pl-3 text-[12.5px] font-medium">
              <span className="truncate" title={g.g}>{g.g}</span>
              <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">{fmt1(g.hours)} h</span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>Pas encore de live relevé sur cette période.</Empty>
      )}
    </Section>
  )
}

export function Channel() {
  const d = useChannelData()
  const phone = usePhone()
  if (d === undefined) return null
  if (d === null) return <Empty>Ajoute des chaînes avec le bouton « Ajouter un streamer ».</Empty>
  const universe = <Universe key="universe" ch={d.ch} also={d.also} base={d.alsoBase} list={d.list} />
  const also = (
    <Section
      key="also"
      className="mt-9"
      title={ALSO_TITLE}
      fold={{ summary: "Les autres chats suivis où ses viewers actifs écrivent" }}
      note={d.alsoBase < ALSO_BASE_MIN ? `Échantillon trop petit (${fmt(d.alsoBase)} viewer${d.alsoBase > 1 ? "s" : ""} actif${d.alsoBase > 1 ? "s" : ""}, ${ALSO_BASE_MIN} minimum) : nombres de viewers seulement, sans pourcentage.` : undefined}
    >
      {d.also.length ? (
        <div className={cn(panel, "px-4 py-2")}>
          <MeterList
            ranked
            rows={d.also.map((a) => ({
              key: a.c, v: d.alsoBase < ALSO_BASE_MIN ? a.n : a.share, color: a.color,
              right: d.alsoBase < ALSO_BASE_MIN ? <>{fmt(a.n)} viewer{a.n > 1 ? "s" : ""}</> : <>{pct(a.share)} · {fmt(a.n)}</>,
              label: <button type="button" data-open={a.c} className="inline-flex items-center gap-2 hover:text-primary-soft"><ChannelAvatar {...a} className="pointer-events-none" /><span className="pointer-events-none">{a.c}</span></button>,
            }))}
          />
        </div>
      ) : (
        <Empty>Aucun viewer actif en commun pour l'instant. Ça apparaît en cumulant plusieurs jours d'écoute.</Empty>
      )}
    </Section>
  )
  return (
    <div key={d.ch.c} className="animate-in fade-in-0 slide-in-from-bottom-1 duration-300">
      <ChannelPicker list={d.list} current={d.ch.c} attr="data-open" />
      {/* live en cours dans le bloc du dessous : l'heure annoncée par Twitch y est, le bandeau ne la répète pas */}
      <Hero ch={d.live?.twitchStart ? { ...d.ch, since: "" } : d.ch} />
      {d.live && <LiveDay ch={d.ch.c} live={d.live} />}
      <Kpis items={d.main} />

      <MoreKpis items={d.more} />
      {!phone && <JumpPills jumps={JUMPS} onJump={jumpTo} className="mt-6" />}

      <Two>
        <Section title="Messages par minute"><LineChart spec={d.msgChart} label="Messages par minute" /></Section>
        <Section title="Viewers">{d.viewerChart ? <LineChart spec={d.viewerChart} label="Viewers" /> : <Empty>{API_NOTE} pour suivre les viewers.</Empty>}</Section>
      </Two>

      {/* sur « Aujourd'hui », les jeux sont en pastilles dans le bloc du live : l'activité prend toute la largeur.
          Sur téléphone, les blocs repliés se suivent sans la grille à deux colonnes, qui les écarterait. */}
      {d.gamesInLive ? (
        <HourActivity spec={d.hourChart} className="mt-9" />
      ) : phone ? (
        <>
          <HourActivity spec={d.hourChart} />
          <Games games={d.games} />
        </>
      ) : (
        <Two>
          <HourActivity spec={d.hourChart} />
          <Games games={d.games} />
        </Two>
      )}

      <Talk t={d.talk} ch={d.ch.c} />

      <Section className="mt-9" title="Changements de jeu" fold={{ summary: "Viewers et chat avant et après chaque changement" }} note={d.switches?.length ? "Moyenne des 20 minutes avant le changement, comparée aux 20 minutes après. Si le live a commencé ou s'est arrêté entre-temps, seules ses minutes comptent." : undefined}>
        {!d.switches ? <Empty>{API_NOTE} pour repérer les changements de jeu.</Empty> : d.switches.length ? <Switches rows={d.switches} /> : <Empty>Aucun changement de jeu repéré sur cette période.</Empty>}
      </Section>

      <Section className="mt-9" title="Recommandations de raid" note="Classées par les personnes passées de cette chaîne vers la cible, avec un bonus quand elles reviennent. La barre est relative : la première a toujours la plus longue. Les passages qui suivent un raid sont comptés.">
        {/* raids vaut null sans API, hors direct, ou sans viewers actifs : trois messages différents */}
        {!d.hasApi ? (
          <Empty>{API_NOTE} pour recommander des raids.</Empty>
        ) : d.ch.live !== true ? (
          <Empty>Calculées seulement pendant un direct de la chaîne.</Empty>
        ) : !d.raids ? (
          <Empty>Pas assez de données pour recommander des raids pour l'instant.</Empty>
        ) : d.raids.length ? (
          <div className={cn(panel, "px-4 py-2")}>
            <MeterList
              ranked
              rows={d.raids.map((r) => ({
                key: r.to.c,
                v: r.score,
                max: 100,
                color: r.to.color,
                right: (
                  <span className="inline-flex items-center gap-3 max-sm:flex-wrap max-sm:gap-y-1">
                    {/* sur téléphone, la ligne ne se coupe qu'entre ces trois morceaux */}
                    <span>
                      <span className="whitespace-nowrap">{fmt(r.organicAB)} passés ·</span>{" "}
                      <span className="whitespace-nowrap">{fmt(r.viewers)} en commun</span>{" "}
                      <span className="whitespace-nowrap">({fmt1(r.share)}%)</span>
                    </span>
                  </span>
                ),
                label: (
                  <button type="button" data-open={r.to.c} className="inline-flex items-center gap-2 hover:text-primary-soft">
                    <ChannelAvatar {...r.to} className="pointer-events-none" />
                    <span className="pointer-events-none font-medium">{r.name}</span>
                    {r.live && <LiveBadge className="pointer-events-none" />}
                  </button>
                ),
                sub: (
                  <Button size="xs" variant="outline" aria-label={`Copier la commande de raid vers ${r.name}`} onClick={(e) => { e.stopPropagation(); copyRaidCommand(r.name) }} className="text-muted-foreground">
                    Copier la commande de raid
                  </Button>
                ),
              }))}
            />
          </div>
        ) : (
          <Empty>Aucune recommandation pour l'instant.</Empty>
        )}
      </Section>

      <RaidCopiedToast />

      <RaidExchangesBlock ch={d.ch.c} refresh={d.raidsKey} />
      <RaidBilanBlock ch={d.ch.c} refresh={d.raidsKey} />

      {phone ? [also, universe] : [universe, also]}

      <History ch={d.ch.c} color={d.ch.color} chans={d.list.map((x) => x.c)} />
    </div>
  )
}
