// « Par chaîne » → Historique : l'évolution jour par jour d'une chaîne sur 30 ou 90 jours, lue dans les rollups quotidiens
// (fonction SQL channel_history, voir schema.sql). Les présences brutes ne gardent qu'un jour : seuls ces agrégats remontent plus loin.
// Une seule lecture (useHistory, dans channel.tsx) sert deux blocs : l'historique (onglet Courbes) et les passages vers et depuis
// les autres chaînes (onglet Voisinage). La durée 30 / 90 jours est la même pour les deux.
import { useEffect, useState, type ReactNode } from "react"
import { ChannelAvatar } from "@/components/channel-avatar"
import { LineChart } from "@/components/charts/line-chart"
import { Empty, MeterList, Section, panel } from "@/components/overview/parts"
import { Hint } from "@/components/ui/hint"
import { Two } from "@/components/shared/blocks"
import { Segmented } from "@/components/shared/segmented"
import { ErrorState, LoadingState } from "@/components/ui/state"
import { Sticky } from "./sticky"
import { fmt } from "@/lib/format"
import { useTeinte } from "@/lib/teinte"
import { cn } from "@/lib/utils"
import type { ChannelHistory, HistoryDay, HistoryRoute, LineSpec, PeriodReach } from "@/legacy/bridge"

export type HistoryState = { s: "loading" } | { s: "none" } | { s: "error"; msg: string } | { s: "ok"; h: ChannelHistory }

const at = (d: string) => Date.parse(d + "T12:00:00") // midi du jour (heure locale) : le point tombe au milieu de sa journée

function spec(h: ChannelHistory, series: { name: string; color: string; key: "peak" | "avg" | "chatters" | "msgs" }[], unit: string): LineSpec {
  return {
    series: series.map((x) => ({ name: x.name, c: "", color: x.color, pts: h.days.map((d) => [at(d.d), d[x.key]] as [number, number]) })),
    unit, pct: false, yFloor: 0, gaps: [], height: 190,
  }
}

/** Une seule journée complète : une droite entre deux points du même jour ressemblerait à une tendance. On montre un repère par série. */
function OneDay({ day, series }: { day: HistoryDay; series: { name: string; color: string; key: "peak" | "avg" | "chatters" }[] }) {
  const teinte = useTeinte()
  const date = new Date(at(day.d)).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })
  return (
    <div className={cn(panel, "px-4 py-3")}>
      <p className="mb-2 text-xs text-dusk">Une seule journée complète ({date}) : pas de courbe, il faut au moins deux journées pour voir une évolution.</p>
      <ul className="divide-y divide-nebula-border">
        {series.map((s) => (
          <li key={s.key} className="flex items-center justify-between gap-4 py-2.5 text-[13.5px]">
            <span className="inline-flex items-center gap-2.5"><i className="size-2.5 rounded-full" style={{ background: teinte(s.color) }} />{s.name}</span>
            <span className="font-semibold tabular-nums">{fmt(day[s.key])}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Routes({ title, rows, note, hint }: { title: string; rows: HistoryRoute[]; note: string; hint: ReactNode }) {
  return (
    <div className={cn(panel, "min-w-0 px-4 py-3")}>
      <h3 className="flex items-center gap-1.5 pb-1 text-[13px] font-semibold">{title}<Hint label={title}>{hint}</Hint></h3>
      {!rows.length ? <p className="py-3 text-[12.5px] text-muted-foreground">{note}</p> : (
      <MeterList
        ranked
        rows={rows.map((r) => ({
          key: r.c, v: r.n, color: r.color,
          right: <>{fmt(r.n)}{r.raid ? <span className="text-dusk"> · avec raid</span> : null}</>,
          label: <button type="button" data-open={r.c} className="inline-flex items-center gap-2 hover:text-primary-soft"><ChannelAvatar {...r} className="pointer-events-none" /><span className="pointer-events-none">{r.c}</span></button>,
        }))}
      />)}
    </div>
  )
}

export type Days = 30 | 90

/** La lecture de l'historique et des viewers uniques de la période, pour une chaîne et une durée. */
export function useHistory(ch: string, days: Days) {
  const [st, setSt] = useState<HistoryState>({ s: "loading" })
  const [uniq, setUniq] = useState<PeriodReach | null>(null) // viewers uniques sur la période (esquisses HyperLogLog)

  useEffect(() => {
    let live = true
    setUniq(null)
    window.periodReach?.([ch], days).then((p) => live && setUniq(p), () => live && setUniq(null))
    return () => { live = false }
  }, [ch, days])

  useEffect(() => {
    let live = true
    setSt({ s: "loading" })
    const f = window.channelHistory
    if (!f) return setSt({ s: "none" })
    f(ch, days).then(
      (h) => live && setSt(h ? { s: "ok", h } : { s: "none" }),
      (e) => live && setSt({ s: "error", msg: String(e?.message ?? e) })
    )
    return () => { live = false }
  }, [ch, days])

  return { st, uniq }
}

/** Bascule 30 / 90 jours, la même dans les deux onglets qui lisent l'historique. */
export function DaysToggle({ days, setDays }: { days: Days; setDays: (d: Days) => void }) {
  return <Segmented value={days} onChange={setDays} label="Durée de l'historique" options={[[30, "30 jours"], [90, "90 jours"]]} />
}

/** États communs aux deux blocs : chargement, base pas à jour, erreur, aucune journée. null : les données sont là. */
function stateOf(st: HistoryState, what: string) {
  if (st.s === "loading") return <LoadingState title={`Chargement ${what}…`} />
  if (st.s === "none") return <Empty>L'historique demande la base Supabase à jour (Réglages → Source des données, puis schema.sql à rejouer dans le SQL Editor).</Empty>
  if (st.s === "error") return <ErrorState title="L'historique n'a pas pu être lu">{st.msg}</ErrorState>
  if (st.h.days.length === 0) return <Empty>Aucune journée agrégée pour cette chaîne. Les agrégats se calculent chaque nuit pour la veille.</Empty>
  return null
}

export function History({ ch, color, chans, days, setDays, st, uniq }: { ch: string; color: string; chans?: string[]; days: Days; setDays: (d: Days) => void } & ReturnType<typeof useHistory>) {
  const single = st.s === "ok" && st.h.days.length === 1 // moins de 2 journées complètes : des repères, pas de courbe (0 journée a son propre message)
  return (
    <Section className="mt-9" title="Historique" action={<DaysToggle days={days} setDays={setDays} />}>
      {stateOf(st, "de l'historique") ?? (st.s === "ok" && (
        <>
          {single && (
            <p className="mb-3 text-xs text-dusk">Une seule journée complète pour l'instant : les courbes se dessineront au fil des nuits.</p>
          )}
          {uniq && uniq.days > 0 && (
            <p className="mb-1 flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground">
              <span><span className="text-base font-semibold tabular-nums text-foreground">≈ {fmt(uniq.net)}</span> viewers actifs uniques sur {uniq.days} jour{uniq.days > 1 ? "s" : ""} complet{uniq.days > 1 ? "s" : ""}</span>
              <span className="text-xs text-dusk">· estimation</span>
              <Hint label="viewers actifs uniques">Estimation à ± 2,3 % en général, un peu plus entre 4 000 et 6 000. Une même personne n'est comptée qu'une fois sur toute la durée.</Hint>
            </p>
          )}
          <Sticky ch={ch} days={days} chans={chans} />
          <Two>
            <Section title="Viewers (pic et moyenne par jour)" hint="Relevés de l'API Twitch pendant les lives.">
              {single ? <OneDay day={st.h.days[0]} series={[{ name: "Pic", color, key: "peak" }, { name: "Moyenne", color: "var(--serie-moyenne)", key: "avg" }]} />
                : <LineChart spec={spec(st.h, [{ name: "Pic", color, key: "peak" }, { name: "Moyenne", color: "var(--serie-moyenne)", key: "avg" }], "")} label="Viewers par jour" />}
            </Section>
            <Section title="Viewers actifs par jour" hint="Personnes différentes qui ont écrit au moins un message ce jour-là.">
              {single ? <OneDay day={st.h.days[0]} series={[{ name: "Viewers actifs", color, key: "chatters" }]} />
                : <LineChart spec={spec(st.h, [{ name: "Viewers actifs", color, key: "chatters" }], "")} label="Viewers actifs par jour" />}
            </Section>
          </Two>
        </>
      ))}
    </Section>
  )
}

/** Où vont ses viewers, d'où ils viennent : total des passages sur la durée choisie (onglet Voisinage). */
export function HistoryRoutes({ days, setDays, st }: { days: Days; setDays: (d: Days) => void; st: HistoryState }) {
  return (
    <Section
      className="mt-9"
      title="Arrivées et départs"
      action={<DaysToggle days={days} setDays={setDays} />}
      note="En passages : une même personne revenue plusieurs jours compte plusieurs fois."
    >
      {stateOf(st, "des passages") ?? (st.s === "ok" && (
        <div className="grid gap-3 lg:grid-cols-2">
          <Routes title="Où vont ses viewers" rows={st.h.out} note="Aucun départ vers une autre chaîne suivie." hint="Total des passages vers chaque chaîne suivie sur la durée choisie. Une même personne revenue plusieurs jours compte plusieurs fois." />
          <Routes title="D'où ils viennent" rows={st.h.in} note="Aucune arrivée depuis une autre chaîne suivie." hint="« avec raid » : un raid a eu lieu sur ce trajet ; on ne sait pas quels passages en viennent." />
        </div>
      ))}
    </Section>
  )
}
