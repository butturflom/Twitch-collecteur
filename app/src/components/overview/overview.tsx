// Onglet « Vue d'ensemble », en React, dans la direction Playful Intelligence (styles : playful/playful.css ; référence :
// design/oads/REFERENCE-VISUELLE-C.md §4 et §4 septies). Les chiffres viennent de l'ancien code (événement legacy:overview).
// Au-dessus des trois onglets, toujours visibles : la plage couverte et les quatre chiffres clés. Au plus une illustration par onglet.
import { useEffect, useState, type ReactNode } from "react"
import { fmt, pct } from "@/lib/format"
import { ROLLUP_SPAN, addDays, once, useTic } from "@/lib/rollup-memo"
import { useOverviewData, useOverviewPending, usePeriodInfo, type FollowerRow, type Kpi, type OverviewData, type TodayData } from "@/legacy/bridge"
import { PageTabs } from "@/components/ui/page-tabs"
import { ShareButton } from "@/components/share"
import { Attente, Forme } from "@/playful/attente"
import { Info, LienReglages, nb, Part, Qui, Tableau, Titre, type Colonne } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { Chaines } from "./channel-card"
import { Chiffres, Plage } from "./chiffres"
import { longDay, span as plage } from "./dates"
import { DayByDay } from "./day-by-day"
import { BandeDirect, SceneDirect } from "./hero"
import { useJours } from "./jours"
import { JeuxDuMoment, Reperes, StreamersMontants } from "./live-now"
import { Classements } from "./phase3-analysis"
import { RhythmBlock } from "./rhythm"
import { OVERVIEW_ALIASES, OVERVIEW_TABS } from "./tabs-param"
import { Trafic } from "./trafic"

function Followers({ rows }: { rows: FollowerRow[] }) {
  const ratio = (r: FollowerRow) => (r.avgV != null ? r.avgV / r.fol : null)
  const max = Math.max(0, ...rows.map((r) => ratio(r) ?? 0)) || 1
  const f = (n: number) => nb(fmt(n))
  const cols: Colonne<FollowerRow>[] = [
    { tete: "Chaîne", gauche: true, cell: (r) => <Qui who={r} /> },
    { tete: "Followers", cell: (r) => f(r.fol) },
    { tete: "Viewers moyens en live", cell: (r) => (r.avgV != null && isFinite(r.avgV) ? f(r.avgV) : "—") },
    { tete: "Viewers ÷ followers", titre: "Viewers moyens pendant les lives ÷ followers", cell: (r) => { const x = ratio(r); return x == null ? "—" : <Part part={x / max}>{nb(pct(x))}</Part> } },
    { tete: "Followers par jour", titre: "Évolution moyenne sur toute la durée des relevés", cell: (r) => (r.grow != null ? (r.grow >= 0 ? "+" : "") + f(r.grow) : <span className="pi-doux">après 24 h de relevés</span>) },
  ]
  return (
    <div role="region" aria-label="Audience et followers" className="pi-carte pi-bloc pi-section">
      <Titre icone="gens"
        info={<Info titre="Audience et followers" label="Comment lire ce tableau"><p>Le nombre de followers est relevé chaque heure. Un rapport viewers ÷ followers élevé veut dire que la communauté suit le live en direct plutôt que de seulement suivre la chaîne.</p></Info>}
        fin={<ShareButton className="pi-btn pi-clair" title="Audience et followers" kpis={[{ label: "Chaînes analysées", value: String(rows.length) }, { label: "Followers moyens", value: fmt(rows.reduce((a, r) => a + r.fol, 0) / rows.length) }]} />}>Audience et followers</Titre>
      <Tableau limite={10} cols={cols} rows={rows} cle={(r) => r.c} label="Audience et followers" />
    </div>
  )
}

/**
 * Analyses de fond (followers) : repliées par défaut sous un bouton qui dit ce qu'elles contiennent, pour que la page se lise d'abord sur
 * l'essentiel. Le choix ouvert / fermé est gardé d'une visite à l'autre. « Participation du chat », « Avec ou sans pub déclarée » et
 * « Modération du chat » sont dans Chat, onglet Participation (components/chat/participation.tsx).
 */
const EXTRA_KEY = "to2-ov-extra"
function Extra({ children, count }: { children: ReactNode; count: number }) {
  const [open, setOpen] = useState(() => { try { return localStorage.getItem(EXTRA_KEY) === "1" } catch { return false } })
  const toggle = () => setOpen((o) => { try { localStorage.setItem(EXTRA_KEY, o ? "0" : "1") } catch { /* stockage indisponible : le choix vaut pour la visite */ } return !o })
  if (!count) return null
  return (
    <>
      <button type="button" className="pi-btn pi-clair pi-suite" style={{ margin: 0 }} aria-expanded={open} aria-controls="ov-extra" onClick={toggle}>
        <Ic n="bas" />{open ? "Masquer les analyses supplémentaires" : `Afficher les analyses (${count})`}
      </button>
      <div id="ov-extra" hidden={!open} style={{ marginTop: "calc(.75 * var(--u))" }}>{children}</div>
    </>
  )
}

// Fenêtres 7 jours, 30 jours et Tout : les totaux du haut lisent les rollups quotidiens (jamais purgés), pas le détail brut, qui ne
// garde que quelques jours. Pour les messages, aujourd'hui s'ajoute (détail du jour) ; pour les viewers uniques, aujourd'hui est exclu.
interface Rollup { from: string; uniqTo: string; msgs: number; uniq: number | null; /** journées terminées lues dans la fenêtre */ days: number; /** la dernière d'entre elles */ last: string }

/** Totaux de la fenêtre lus dans les rollups ; null : pas de base Supabase (mode local), base pas à jour, ou aucune journée agrégée. */
async function rollupTotals(todayD: string, span: number): Promise<Rollup | null> {
  const fh = window.networkHistory, fr = window.periodReach
  if (!fh) return null
  const h = await once(`hist|${todayD}`, () => fh(366))
  if (!h || !h.days.length) return null
  const first = h.days[0].d
  const start = span === 366 ? first : addDays(todayD, 1 - span)
  const from = start > first ? start : first
  const done = h.days.filter((x) => x.d >= from && x.d < todayD)
  const msgs = done.reduce((s, x) => s + x.msgs, 0)
  const reach = fr ? await once(`reach|${todayD}|${span}`, () => fr(["*"], span === 366 ? 366 : span - 1)) : null
  return { from, uniqTo: reach?.to ?? addDays(todayD, -1), msgs, uniq: reach ? reach.net : null, days: done.length, last: done.reduce((a, x) => (x.d > a ? x.d : a), "") }
}

/** Totaux de la fenêtre choisie : undefined pendant le chargement, null hors des fenêtres rollup ou sans base (on garde le brut). */
function useRollupTotals(key: string | undefined, todayD: string | undefined): Rollup | null | undefined {
  const span = key ? ROLLUP_SPAN[key] : undefined
  const want = span && todayD ? `${span}|${todayD}` : ""
  const [st, setSt] = useState<{ k: string; v: Rollup | null } | null>(null)
  const tic = useTic()
  useEffect(() => {
    if (!span || !todayD) return
    let live = true
    const done = (v: Rollup | null) => { if (live) setSt((old) => (!v && old?.k === want && old.v ? old : { k: want, v })) }
    rollupTotals(todayD, span).then(done, () => done(null))
    return () => { live = false }
  }, [span, todayD, want, tic])
  if (!span || !todayD) return null
  return st?.k === want ? st.v : undefined
}

/** Affichage seulement : quand rien n'a été relevé, un « 0 » n'est pas une mesure, il devient « — ». Une autre valeur reste. */
const unmeasured = (value: string, nothing: boolean) => (nothing && value === "0" ? "—" : value)

/** « Actifs dans 2 chats ou plus » sur les journées terminées de la période : des personnes distinctes, comptées dans les deux chats le
 *  même jour. deux null : pas (encore) lu. */
function deuxChats(deux: OverviewData["deux"]): Kpi {
  const label = "Actifs dans 2 chats ou plus"
  if (!deux) return { label, value: "—", hint: "détail gardé quelques jours seulement" }
  if (deux.n == null || !deux.base) return { label, value: "—", hint: "pas encore de résumé pour ce chiffre" }
  return { label, value: fmt(deux.n), part: deux.n / deux.base, base: fmt(deux.base), hint: ["le même jour · aujourd’hui exclu · ±\u00a02,3\u00a0%", deux.label].filter(Boolean).join(" · ") }
}

/** Les quatre chiffres « dans le chat » sur une fenêtre rollup. « 2 chats ou plus » et les subs viennent de legacy.js : pour les subs, du
 *  détail (subs) tant que les résumés ne sont pas lus. */
function rollKpis(roll: Rollup | undefined, today: TodayData, hier: TodayData | null | undefined, evs: OverviewData["roll"], deux: OverviewData["deux"], subs: Kpi): Kpi[] {
  const load = roll === undefined
  const noon = (d: string) => Date.parse(d + "T12:00:00Z")
  const dates = roll ? plage(noon(roll.from), noon(today.d)) : ""
  // les uniques s'arrêtent à la dernière journée terminée : leurs dates ne vont pas jusqu'à aujourd'hui
  const done = !roll ? "" : roll.from >= roll.uniqTo ? longDay(noon(roll.uniqTo)) : plage(noon(roll.from), noon(roll.uniqTo))
  // ni journée résumée dans la fenêtre, ni relevé aujourd'hui : rien n'a été mesuré
  const nothing = !!roll && roll.days === 0 && today.msgs == null
  // la veille n'est résumée qu'au cours de la nuit : d'ici là, ses messages viennent du détail
  const veille = roll && hier && roll.last < hier.d ? hier.msgs ?? 0 : 0
  const txt = (x: string) => (load ? "…" : unmeasured(x, nothing))
  return [
    { label: "Viewers actifs uniques", value: txt(roll?.uniq != null ? fmt(roll.uniq) : "—"), hint: load ? undefined : `${done} · ± 2,3 %, aujourd’hui exclu` },
    deuxChats(deux),
    { label: "Messages", value: txt(fmt((roll?.msgs ?? 0) + veille + (today.msgs ?? 0))), hint: load ? undefined : `${dates}, aujourd’hui compris` },
    !evs ? subs : evs.subs != null ? { label: "Abonnements et subs offerts", value: fmt(evs.subs), hint: `${evs.dates}, aujourd’hui compris` }
      : { label: "Abonnements et subs offerts", value: "—", hint: "pas encore de résumé quotidien" },
  ]
}

/** Sans API, des colonnes et des blocs manquent sans bruit : on le dit en tête de page, pas en bas. */
const SansApi = () => (
  <p className="pi-hors">
    Sans l’API Twitch, les viewers, le jeu en cours et la participation du chat ne sont pas relevés.{" "}
    <LienReglages>Configurer l’API dans Réglages</LienReglages> (ou dans config.json pour le collecteur).
  </p>
)

function Hall({ d }: { d: OverviewData }) {
  return <>
    <BandeDirect now={d.now} raids={d.raids} />
    <Classements d={d} />
    <RhythmBlock />
    <Extra count={d.followers.length > 0 ? 1 : 0}>{d.followers.length > 0 && <Followers rows={d.followers} />}</Extra>
  </>
}

export function Overview() {
  const d = useOverviewData()
  const pending = useOverviewPending()
  const period = usePeriodInfo()
  const rollKey = period?.key && ROLLUP_SPAN[period.key] ? period.key : undefined
  const roll = useRollupTotals(rollKey, d?.today.d)
  const jours = useJours(d?.today, period?.key, d?.heures, d?.hier)
  if (pending || !d || !jours) return (
    <Attente>
      {pending && <p role="status">Calcul de la période en cours…</p>}
      <div className="pi-kpis"><Forme h={14.6} /><Forme h={14.6} /></div>
      <div className="pi-r2"><Forme h={15.9} /><Forme h={15.9} /></div>
      <div className="pi-r3"><Forme h={14.3} /><Forme h={14.3} /><Forme h={14.3} /></div>
    </Attente>
  )
  const rolled = !!rollKey && roll !== null
  // aucun relevé détaillé sur la période (ni message ni viewers : le même test que « pas encore de relevé » à côté des onglets)
  const noData = d.activity.to == null
  const kpis = rolled ? rollKpis(roll ?? undefined, d.today, d.hier, d.roll, d.deux, { ...d.kpis[3], value: unmeasured(d.kpis[3].value, noData), hint: [d.kpis[3].hint, period?.detail?.pres].filter(Boolean).join(" · ") }) : d.kpis.map((k) => ({ ...k, value: unmeasured(k.value, noData) }))
  const communs = { a: d.activity, period, hasApi: d.hasApi, rolled }
  return (
    // trois onglets internes (DESIGN.md §5), lien direct ?ensemble=… ; toutes les sections restent montées
    <PageTabs defer param={OVERVIEW_TABS} aliases={OVERVIEW_ALIASES} label="Sections de la Vue d'ensemble"
      aCote={<Plage {...communs} />}
      entete={<>
        {(d.provisional || (rollKey && roll === undefined)) && <p role="status" className="pi-note">Chiffres provisoires · mise à jour en cours</p>}
        {rollKey && roll !== undefined && (!d.roll || !d.activity.rolled || !roll) && <p className="pi-note">Historique incomplet · certains chiffres reposent sur les relevés détaillés disponibles.</p>}
        <Chiffres {...communs} kpis={kpis} jours={jours} />{!d.hasApi && <SansApi />}
      </>}
      tabs={[
        { id: "radar", label: "Radar", content: (
          <>
            <div className="pi-r2"><DayByDay j={jours} /><SceneDirect now={d.now} raids={d.raids} /></div>
            <div className="pi-r3"><JeuxDuMoment d={d.now} /><StreamersMontants d={d.now} /><Reperes a={d.activity} subs={kpis[3]} raids={d.raids} hasApi={d.hasApi} /></div>
            <Chaines channels={d.channels} noData={noData} detail={!d.roll} />
          </>
        ) },
        { id: "trafic", label: "Trafic", content: <><BandeDirect now={d.now} raids={d.raids} image /><Trafic d={d} /></> },
        { id: "hall-of-fame", label: "Hall of Fame", content: <Hall d={d} /> },
      ]} />
  )
}
