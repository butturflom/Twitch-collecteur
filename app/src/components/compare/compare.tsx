// Rosters → Comparer des chaînes : 2 à 4 chaînes côte à côte sur 30 ou 90 jours, lues dans les rollups quotidiens (fonctions SQL
// channel_history, channel_stickiness et period_reach, voir schema.sql). Les viewers actifs uniques viennent d'esquisses HyperLogLog
// (± 2,3 %) : une même personne n'est comptée qu'une fois par chaîne, et une fois pour le groupe. Les viewers en commun deux à deux ne
// se déduisent pas de ces esquisses (la différence de deux estimations est trop bruitée) : ce sont les comptes exacts par jour du
// chevauchement des Rosters (lib/overlap-days.ts).
import { useEffect, useState } from "react"
import { ChannelAvatar } from "@/components/channel-avatar"
import { STICKY_MIN, stickyScore } from "@/components/channel/sticky"
import { DataTable, Empty, Section, type Col } from "@/components/overview/parts"
import { OverlapCard, useOverlap } from "@/components/rosters/rosters"
import { Kpis } from "@/components/shared/blocks"
import { Segmented } from "@/components/shared/segmented"
import { Input } from "@/components/ui/input"
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/state"
import { ShareButton, ShareDialog } from "@/components/shared/share-dialog"
import { DUP_MARGIN, estimatedDup, fmt } from "@/lib/format"
import { OVERLAP_MIN_DAYS } from "@/lib/overlap-days"
import { bestOf, VERSUS_ROWS, type VersusShareIn, type VersusStat } from "@/lib/share-cards"
import { cn } from "@/lib/utils"
import { useClair } from "@/lib/teinte"
import type { ChannelHistory, Kpi, PeriodReach, RosterChannel } from "@/legacy/bridge"
import { composeVersus } from "./share-versus"

const MAX = 4

type Stat = VersusStat
type Result = { stats: Stat[]; net: number | null; sum: number | null; covered: number; from: string | null; to: string | null }
type State = { s: "idle" } | { s: "loading" } | { s: "none" } | { s: "error"; msg: string } | { s: "ok"; r: Result }

const nOf = (c: string, p: PeriodReach) => p.chans.find((x) => x.c === c)?.n ?? null

/** Lit les rollups pour les chaînes choisies. null : pas de base Supabase, ou base pas à jour. */
async function load(sel: string[], days: number): Promise<Result | null> {
  const fh = window.channelHistory, fs = window.channelSticky, fr = window.periodReach
  if (!fh || !fr) return null
  const [hist, stick, reach] = await Promise.all([
    Promise.all(sel.map((c) => fh(c, days))),
    Promise.all(sel.map((c) => (fs ? fs(c, days).catch(() => null) : Promise.resolve(null)))),
    fr(sel, days),
  ])
  if (!reach || hist.some((h) => !h)) return null
  const stats = sel.map((c, i): Stat => {
    const h = hist[i] as ChannelHistory
    const live = h.days.filter((d) => d.avg > 0) // une journée sans relevé « en live » n'a pas de moyenne
    const st = stick[i]
    return {
      c,
      avg: live.length ? Math.round(live.reduce((s, d) => s + d.avg, 0) / live.length) : null,
      peak: Math.max(0, ...h.days.map((d) => d.peak)),
      msgs: h.days.reduce((s, d) => s + d.msgs, 0),
      uniq: nOf(c, reach),
      sticky: st && st.actives >= STICKY_MIN ? stickyScore(st.leavers, st.actives) : null,
    }
  })
  const uniqs = stats.map((s) => s.uniq)
  const sum = uniqs.every((u) => u != null) ? (uniqs as number[]).reduce((s, u) => s + u, 0) : null
  return { stats, net: reach.net, sum, covered: reach.days, from: reach.from, to: reach.to }
}

type Row = { label: string; vals: (number | null)[]; best: boolean[]; f: (v: number) => string }

function Table({ r }: { r: Result }) {
  const s = r.stats
  // lignes, formats et meilleure valeur partagés avec l'image « Partager cette vue » (lib/share-cards.ts)
  const rows: Row[] = VERSUS_ROWS.map((row) => {
    const vals = s.map((x) => row.val(x))
    return { label: row.label, vals, best: bestOf(vals), f: row.f }
  })
  const cols: Col<Row>[] = [
    { head: "Mesure", key: "mesure", left: true, cell: (row) => <span className="font-sans">{row.label}</span> },
    ...s.map((x, i): Col<Row> => ({
      head: x.c,
      key: x.c,
      cell: (row) => {
        const v = row.vals[i]
        if (v == null) return <span className="text-dusk">—</span>
        const best = row.best[i]
        // valeur gagnante de la ligne : en cyan et en gras (DESIGN.md §5, Versus Grid ; la graisse la distingue sans la couleur)
        return <span className={best ? "font-semibold text-(--accent-texte)" : "text-muted-foreground"}>{row.f(v)}</span>
      },
    })),
  ]
  return <DataTable cols={cols} rows={rows} rowKey={(row) => row.label} />
}

export function Compare({ chans }: { chans: RosterChannel[] }) {
  // en développement, ?compare=a,b,c remplit la sélection (pour voir le résultat en démo)
  const [sel, setSel] = useState<string[]>(() => (import.meta.env.DEV ? (new URLSearchParams(location.search).get("compare") ?? "").split(",").filter(Boolean).slice(0, MAX) : []))
  const [days, setDays] = useState<30 | 90>(30)
  const [q, setQ] = useState("")
  const [st, setSt] = useState<State>({ s: "idle" })
  const by = new Map(chans.map((c) => [c.c, c]))
  const key = sel.join(",")

  useEffect(() => {
    if (sel.length < 2) return setSt({ s: "idle" })
    let live = true
    setSt({ s: "loading" })
    load(sel, days).then(
      (r) => live && setSt(r ? { s: "ok", r } : { s: "none" }),
      (e) => live && setSt({ s: "error", msg: String(e?.message ?? e) })
    )
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` résume `sel`
  }, [key, days])

  // même lecture et même calcul que le « Chevauchement sur la durée » d'un roster, sur la durée choisie ici
  const ov = useOverlap(sel, days)
  const [share, setShare] = useState(false)
  const clair = useClair() // en clair, l'accent de la meilleure valeur est violet, pas cyan
  // l'image reprend la comparaison affichée ; pendant la lecture des journées en commun, pas d'image (elle n'aurait pas le même bloc)
  const canShare = st.s === "ok" && ov?.s !== "loading"
  const takeShare = (): VersusShareIn | null => {
    if (st.s !== "ok") return null
    const r = st.r
    const o = ov?.s === "ok" ? ov.r : null
    return {
      stats: r.stats, colors: Object.fromEntries(r.stats.map((x) => [x.c, by.get(x.c)?.color ?? ""])),
      days, covered: r.covered, from: r.from, to: r.to, stickyMin: STICKY_MIN,
      overlap: !o ? { s: "none" } : o.days < OVERLAP_MIN_DAYS ? { s: "few", days: o.days } : { s: "ok", days: o.days, pairs: o.pairs, excluded: o.excluded },
    }
  }

  const toggle = (c: string) => setSel((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : cur.length < MAX ? [...cur, c] : cur))
  const f = q.trim().toLowerCase()
  const matches = chans.filter((c) => !sel.includes(c.c) && (!f || c.c.includes(f))).slice(0, 14)
  const pill = "inline-flex shrink-0 items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-[13px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"

  const kpis: Kpi[] = []
  if (st.s === "ok" && st.r.net != null) {
    kpis.push({ label: "Audience nette du groupe", value: "≈ " + fmt(st.r.net), hint: `sur ${st.r.covered} jour${st.r.covered > 1 ? "s" : ""} agrégé${st.r.covered > 1 ? "s" : ""} · estimation à ± 2,3 % en général, un peu plus entre 4 000 et 6 000` })
    if (st.r.sum) {
      const dup = Math.max(0, 1 - st.r.net / st.r.sum)
      kpis.push({ label: "Viewers comptés plusieurs fois", value: estimatedDup(dup, 0), hint: `part de la somme des audiences qui se recoupe entre ces chaînes · ${DUP_MARGIN}` })
    }
  }

  return (
    <Section
      title="Comparer des chaînes"
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Segmented value={days} onChange={setDays} label="Durée de la comparaison" options={[[30, "30 jours"], [90, "90 jours"]]} />
          <ShareButton onClick={() => setShare(true)} disabled={!canShare} label="Partager cette vue : image PNG de la comparaison" className="max-sm:min-h-11" />
        </div>
      }
      wrapAction
      // ce qui change la lecture des chiffres reste visible ; la méthode passe dans le « ⓘ » (DESIGN.md §5, Notes)
      hint="La fidélité n'est pas donnée pour une chaîne de moins de 200 personnes-jours de viewers actifs (une personne qui écrit 3 jours compte 3 fois). Une même personne n'est comptée qu'une fois par chaîne. Viewers moyens : moyenne des moyennes de chaque jour avec du live ; un jour court pèse autant qu'un long."
      note={`Journées terminées déjà agrégées, aujourd'hui exclu : ${days} jours = ${days} journées terminées. La meilleure valeur de chaque ligne est en ${clair ? "violet" : "cyan"} et en gras.`}
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {sel.map((c) => (
          <button key={c} type="button" onClick={() => toggle(c)} aria-label={`Retirer ${c} de la comparaison`} data-pastille="choisie" className={cn(pill, "border-primary bg-primary/15 text-foreground shadow-focus-soft")}>
            {by.get(c) ? <ChannelAvatar {...by.get(c)!} className="pointer-events-none" /> : null}
            <span>{c}</span>
            <span aria-hidden className="text-dusk">×</span>
          </button>
        ))}
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={sel.length >= MAX ? `${MAX} chaînes au maximum` : "Ajouter une chaîne…"}
          disabled={sel.length >= MAX}
          aria-label="Chercher une chaîne à comparer"
          className="h-9 w-56"
        />
      </div>
      {sel.length < MAX && (
        <div className="mb-4 flex flex-wrap gap-1.5">
          {matches.map((c) => (
            <button key={c.c} type="button" onClick={() => toggle(c.c)} className={cn(pill, "border-border bg-card text-muted-foreground hover:border-input hover:text-foreground")}>
              <ChannelAvatar {...c} className="pointer-events-none" />
              <span>{c.c}</span>
            </button>
          ))}
          {chans.length === 0 && <EmptyState compact className="w-full">Aucune chaîne suivie pour l'instant.</EmptyState>}
        </div>
      )}

      {sel.length < 2 && <Empty>Choisis 2 à {MAX} chaînes pour les voir côte à côte.</Empty>}
      {st.s === "loading" && <LoadingState title="Chargement de la comparaison…" />}
      {st.s === "none" && <Empty>La comparaison demande la base Supabase à jour (Réglages → Source des données, puis schema.sql à rejouer dans le SQL Editor).</Empty>}
      {st.s === "error" && <ErrorState title="La comparaison n'a pas pu être lue">{st.msg}</ErrorState>}
      {st.s === "ok" && (
        <>
          {kpis.length > 0 && <Kpis items={kpis} className="mb-4" />}
          <Table r={st.r} />
          {ov && (
            <OverlapCard
              o={ov}
              max={Infinity}
              title="Viewers actifs en commun par jour, deux à deux (médiane)"
              lead="Ce n'est pas le nombre de viewers en commun uniques sur la période : c'est la valeur d'une journée type."
            />
          )}
        </>
      )}
      <ShareDialog open={share} onOpenChange={setShare} take={takeShare} compose={composeVersus} takeError="La comparaison n’a pas pu être lue. Réessaie quand elle est affichée." />
    </Section>
  )
}
