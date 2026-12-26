// Rosters, sans affichage : les groupes gardés dans ce navigateur, leur Net Reach (« Aujourd'hui » : exact ; 7 jours et plus avec la
// base : estimé sur les journées terminées de la période), leur chevauchement sur la durée et les suggestions. Lu par la page
// (rosters.tsx), le comparateur (components/compare) et les exports (roster-report.ts) : l'écran, le PDF, le CSV et l'image ont les
// mêmes chiffres.
import { useEffect, useRef, useState } from "react"
import { fmt, fmt1 } from "@/lib/format"
import { REACH_MAX } from "@/lib/reach"
import type { PeriodReach, RosterChannel, RostersProches } from "@/legacy/bridge"
import { OVERLAP_MIN_DAYS, overlapDays, type OverlapDays } from "@/lib/overlap-days"

/** Types pour les rosters */
export interface Roster {
  id: string
  name: string
  description: string | null
  channels: string[]
  created_at: number
  updated_at: number
}

/** Les rosters sont gardés dans ce navigateur (localStorage) */
const ROSTERS_KEY = "twitch-overlap-rosters-v2"

function loadRosters(): Roster[] {
  try {
    const data = localStorage.getItem(ROSTERS_KEY)
    return data ? JSON.parse(data) : []
  } catch {
    return []
  }
}

function saveRosters(rosters: Roster[]) {
  try {
    localStorage.setItem(ROSTERS_KEY, JSON.stringify(rosters))
  } catch {
    // localStorage non disponible
  }
}

/** Hook pour gérer les rosters */
export function useRosters() {
  const [rosters, setRosters] = useState<Roster[]>(() => loadRosters())
  const [loading] = useState<boolean>(false)

  useEffect(() => {
    // Charger depuis localStorage au montage
    setRosters(loadRosters())
  }, [])

  // Chaque modification part de l'état le plus récent (deux clics rapides dans le choix des chaînes ne s'écrasent pas)
  const update = (f: (rs: Roster[]) => Roster[]) =>
    setRosters((rs) => {
      const next = f(rs)
      saveRosters(next)
      return next
    })

  const createRoster = (name: string, description: string, channels: string[] = []) => {
    const newRoster: Roster = {
      id: crypto.randomUUID(),
      name,
      description: description || null,
      channels,
      created_at: Date.now(),
      updated_at: Date.now(),
    }
    update((rs) => [...rs, newRoster])
    return newRoster
  }

  const updateRoster = (id: string, name: string, description: string) =>
    update((rs) => rs.map((r) => (r.id === id ? { ...r, name, description: description || null, updated_at: Date.now() } : r)))

  const addChannelsToRoster = (rosterId: string, channels: string[]) =>
    update((rs) => rs.map((r) => (r.id === rosterId ? { ...r, channels: [...new Set([...r.channels, ...channels])], updated_at: Date.now() } : r)))

  const removeChannelFromRoster = (rosterId: string, channel: string) =>
    update((rs) => rs.map((r) => (r.id === rosterId ? { ...r, channels: r.channels.filter((c) => c !== channel), updated_at: Date.now() } : r)))

  const deleteRoster = (id: string) => update((rs) => rs.filter((r) => r.id !== id))

  const refresh = () => setRosters(loadRosters())

  return { rosters, loading, createRoster, updateRoster, addChannelsToRoster, removeChannelFromRoster, deleteRoster, refresh }
}

/** Net Reach d'un roster, calculé sur les vrais viewers actifs de la période (empreintes envoyées par legacy.js).
 *  - audience brute : somme des viewers de chaque chaîne (un viewer présent sur 3 chaînes compte 3 fois) ;
 *  - Net Reach : réunion des viewers, chacun compté une fois ;
 *  - cannibalisation : part de l'audience brute qui fait doublon (1 − Net Reach ÷ brute) ;
 *  - exclusifs d'une chaîne : ses viewers qu'aucune autre chaîne du roster n'a eus. */
export interface Reach {
  net: number
  gross: number
  cannibal: number
  /** null en estimation : le nombre de viewers sur 2 chaînes ou plus ne se déduit pas des esquisses */
  multi: number | null
  rows: { who: RosterChannel; viewers: number; exclusive: number | null; msgs: number | null }[]
  /** paires du roster qui partagent des viewers, les plus fortes d'abord ; share = communs ÷ audience de la plus petite */
  pairs: { a: RosterChannel; b: RosterChannel; shared: number; share: number }[]
  missing: string[]
  /** présent sur 7 jours et plus : estimation HyperLogLog (± 2,3 %), sans exclusifs ni paires ; messages des journées terminées.
   *  cut : plus de 30 chaînes suivies dans le roster, les chiffres ne portent que sur les 30 premières (lib/reach.ts) ; total : les
   *  chaînes suivies du roster ; left : les suivies non comptées */
  estimated?: { days: number; from: string; to: string; cut?: { total: number; left: string[] } }
}

function pairsOf(present: RosterChannel[]): Reach["pairs"] {
  const out: Reach["pairs"] = []
  for (let i = 0; i < present.length; i++)
    for (let j = i + 1; j < present.length; j++) {
      const [s, l] = present[i].users.size < present[j].users.size ? [present[i], present[j]] : [present[j], present[i]]
      let shared = 0
      for (const u of s.users) if (l.users.has(u)) shared++
      if (shared) out.push({ a: present[i], b: present[j], shared, share: s.users.size ? shared / s.users.size : 0 })
    }
  return out.sort((x, y) => y.shared - x.shared)
}

export function reachOf(channels: string[], byChan: Map<string, RosterChannel>): Reach {
  const present = channels.map((c) => byChan.get(c)).filter((x): x is RosterChannel => !!x)
  const count = new Map<string, number>()
  for (const ch of present) for (const u of ch.users) count.set(u, (count.get(u) ?? 0) + 1)
  let multi = 0
  for (const n of count.values()) if (n > 1) multi++
  const gross = present.reduce((s, ch) => s + ch.users.size, 0)
  const rows = present
    .map((ch) => {
      let exclusive = 0
      for (const u of ch.users) if (count.get(u) === 1) exclusive++
      return { who: ch, viewers: ch.users.size, exclusive, msgs: ch.msgs }
    })
    .sort((x, y) => y.viewers - x.viewers)
  return { net: count.size, gross, cannibal: gross ? 1 - count.size / gross : 0, multi, rows, pairs: pairsOf(present), missing: channels.filter((c) => !byChan.has(c)) }
}

/** Les chaînes suivies d'un roster, dans l'ordre d'ajout. byChan (legacy:rosters) a une entrée par chaîne suivie, même sans aucun
 *  viewer sur la période affichée : seules les chaînes retirées de la liste suivie en sont absentes. */
export const followedOf = (channels: string[], byChan: Map<string, RosterChannel>) => channels.filter((c) => byChan.has(c))

/** Reach d'un roster sur 7 jours et plus, depuis les esquisses (period_reach). Pas d'exclusifs ni de paires : la différence de deux
 *  estimations serait trop bruitée. La cannibalisation compare la réunion à la somme des estimations par chaîne (± 3 points environ).
 *  p doit être la lecture de followedOf(channels, byChan) : la base garde les esquisses des chaînes retirées, qui entreraient sinon
 *  dans la réunion (p.net) sans être dans la somme ni dans le détail. */
export function reachFromEstimate(channels: string[], byChan: Map<string, RosterChannel>, p: PeriodReach): Reach {
  const followed = followedOf(channels, byChan)
  const rows = p.chans.flatMap((x) => {
    const who = byChan.get(x.c)
    if (!who) return []
    // au début de la nuit, les esquisses n'ont pas encore la journée d'hier : ses messages attendent aussi
    const attente = who.hier && p.to && p.to < who.hier.d ? who.hier.msgs : 0
    return [{ who, viewers: x.n, exclusive: null, msgs: who.msgsLong == null ? null : who.msgsLong - attente }]
  })
  const gross = rows.reduce((s, x) => s + x.viewers, 0)
  // period_reach n'a lu que les 30 premières chaînes envoyées ; la réunion ne se recompose pas par lots
  const cut = followed.length > REACH_MAX ? { total: followed.length, left: followed.slice(REACH_MAX) } : undefined
  return {
    net: p.net, gross, cannibal: gross ? Math.max(0, 1 - p.net / gross) : 0, multi: null, rows, pairs: [],
    missing: channels.filter((c) => !byChan.has(c)), estimated: { days: p.days, from: p.from ?? "", to: p.to ?? "", cut },
  }
}

/** Ce que dit la page quand le Net Reach n'est pas affiché. */
export type Status = { kind: "empty" | "load" | "error" | "none"; text: string }

export type Est = { s: "loading" } | { s: "none" } | { s: "error"; msg: string } | { s: "ok"; p: PeriodReach }

const cleEst = (channels: string[], win: number) => `${win}|${channels.join(",")}`

/** Lit period_reach pour chaque liste de chaînes suivies, sur les journées terminées de la période (span > 0). Liste vide : aucun appel ;
 *  deux rosters aux mêmes chaînes partagent la lecture. Rend la lecture d'une liste : celle d'une autre période ou d'une autre liste
 *  (chaîne retirée entre-temps) n'est jamais montrée ni exportée. */
export function useEstimates(lists: string[][], span: number): (channels: string[]) => Est {
  const lues = useRef(new Map<string, Est>())
  const [, redessiner] = useState(0)
  const voulues = span ? [...new Map(lists.filter((l) => l.length).map((l) => [cleEst(l, span), l]))] : []
  useEffect(() => {
    const lu = lues.current
    const garder = new Set(voulues.map(([k]) => k))
    for (const k of [...lu.keys()]) if (!garder.has(k)) lu.delete(k)
    for (const [k, l] of voulues) {
      if (lu.has(k)) continue
      const attente: Est = { s: "loading" }
      lu.set(k, attente)
      const done = (v: Est) => { if (lu.get(k) === attente) { lu.set(k, v); redessiner((n) => n + 1) } }
      const f = window.periodReach
      if (!f) done({ s: "none" })
      else
        f(l, span).then(
          (p) => done(p ? { s: "ok", p } : { s: "none" }),
          (e) => done({ s: "error", msg: String(e?.message ?? e) })
        )
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- la clé résume `voulues`
  }, [voulues.map(([k]) => k).join("\n")])
  return (channels) => lues.current.get(cleEst(channels, span)) ?? { s: "loading" }
}

type OverlapState = { s: "loading" } | { s: "none" } | { s: "error"; msg: string } | { s: "ok"; r: OverlapDays }
/** Chevauchement sur la durée d'un roster. days : la fenêtre ; forced : la période affichée a moins de journées terminées qu'il n'en faut
 *  (« Aujourd'hui », « 7 jours »), le bloc prend 30 jours. */
export type Overlap = OverlapState & { days: number; forced: boolean }

export const overlapWindow = (o: Overlap) =>
  o.forced ? `Sur ${o.days} jours (la période affichée est trop courte pour ce bloc)`
  : o.days >= 366 ? "Sur tout l’historique (366 jours au plus)"
  : `Sur ${o.days} jours`
export const overlapStatus = (o: Overlap) =>
  o.s === "loading" ? "Lecture des journées agrégées…"
  : o.s === "error" ? `Chevauchement illisible : ${o.msg}`
  : "Ce bloc demande la base Supabase à jour (Réglages → Source des données, puis schema.sql à rejouer)."

/** Lit les rollups quotidiens des chaînes du roster ; null tant que le roster a moins de 2 chaînes. Sert aussi à la comparaison. */
export function useOverlap(channels: string[], span: number): Overlap | null {
  const forced = span < OVERLAP_MIN_DAYS, days = forced ? 30 : span
  const key = `${days}|${channels.join(",")}`
  const enough = channels.length >= 2
  const [st, setSt] = useState<{ key: string; v: OverlapState }>({ key: "", v: { s: "loading" } })
  useEffect(() => {
    if (!enough) return
    let live = true
    const done = (v: OverlapState) => { if (live) setSt({ key, v }) }
    done({ s: "loading" })
    const f = window.overlapRows
    if (!f) done({ s: "none" })
    else
      f(channels, days).then(
        (rows) => done(rows ? { s: "ok", r: overlapDays(channels, rows.actives, rows.shared) } : { s: "none" }),
        (e) => done({ s: "error", msg: String(e?.message ?? e) })
      )
    return () => { live = false }
  }, [key])
  if (!enough) return null
  // un résultat d'une autre fenêtre ou d'une autre liste n'est jamais montré ni exporté
  return { ...(st.key === key ? st.v : { s: "loading" as const }), days, forced }
}

/** Les chaînes d'un roster retirées de la liste suivie : la base peut garder leur historique, mais aucun chiffre ne les compte. */
export const missingText = (missing: string[]) => `Plus suivie${missing.length > 1 ? "s" : ""}, donc non comptée${missing.length > 1 ? "s" : ""} : ${missing.join(", ")}`

/** Une suggestion de roster, créée en un clic : nom, chaînes, et ce qui la justifie. */
export type Suggestion = { id: string; name: string; desc: string; channels: string[]; why: string }

/** Nombre de chaînes de la suggestion « Top » ; nombre de duos proposés. */
const TOP_N = 5
const DUOS = 2

/** Suggestions tirées des seules données déjà là (legacy:rosters). Rien n'est proposé sans viewer actif. Duos : les paires qui ont le plus
 *  de viewers actifs en commun. proches : les résumés de la période (communs du même jour, par jour en moyenne) ; sinon le détail. */
export function suggestionsOf(chans: RosterChannel[], period: string, proches: RostersProches | null): Suggestion[] {
  // la description reste dans le roster : elle date la suggestion, qui ne se met pas à jour avec la période
  const on = `${period.replace(/\.$/, "")}, au moment de la suggestion`
  const suivies = new Set(chans.map((c) => c.c)), detail = proches ? [] : chans.filter((c) => c.users.size > 0).sort((a, b) => b.users.size - a.users.size)
  const active = proches ? proches.top.filter((c) => suivies.has(c)) : detail.map((c) => c.c)
  const duos = proches ? proches.duos.filter((p) => suivies.has(p.a) && suivies.has(p.b)) : pairsOf(detail).map((p) => ({ a: p.a.c, b: p.b.c, n: p.shared }))
  const out: Suggestion[] = []
  if (active.length >= 3) {
    const top = active.slice(0, TOP_N)
    out.push({
      id: "top", name: `Top ${top.length} de la période`, channels: top,
      desc: `Les ${top.length} chaînes suivies qui avaient le plus de viewers actifs (${on}).`,
      why: `${top.length} chaînes qui ont le plus de viewers actifs`,
    })
  }
  for (const p of duos.slice(0, DUOS))
    out.push({
      id: `duo-${p.a}-${p.b}`, name: `Duo ${p.a} · ${p.b}`, channels: [p.a, p.b],
      desc: `Les deux chaînes suivies qui partageaient le plus de viewers actifs (${on}).`,
      why: proches ? `${p.n < 10 ? fmt1(p.n) : fmt(p.n)} viewers actifs en commun par jour` : `${fmt(p.n)} viewers actifs en commun`,
    })
  return out
}

/** Un roster, son Net Reach et ce qui l'explique, calculés une fois : la liste, le roster choisi et les exports montrent les mêmes chiffres. */
export interface Vue {
  roster: Roster
  /** ses chaînes encore suivies : Net Reach, audience brute, cannibalisation, détail et chevauchement portent sur ce même ensemble */
  followed: string[]
  r: Reach | null
  /** pourquoi il n'y a pas de chiffre (r null) */
  status: Status
  /** 7 jours et plus : pourquoi r vient encore des relevés détaillés au lieu de l'estimation ; null sinon */
  repli: Status | null
}

/** span : journées terminées à lire avec period_reach (7 jours et plus, avec la base) ; 0 : ensembles exacts du détail. Tant que
 *  l'estimation n'est pas là (lecture en cours, échec, aucune journée, base pas à jour), les chiffres restent ceux du détail : repli le dit. */
export function vueDe(roster: Roster, byChan: Map<string, RosterChannel>, ready: boolean, span: number, exact: () => Reach, est: Est): Vue {
  const followed = followedOf(roster.channels, byChan)
  const empty = est.s === "ok" && est.p.days === 0
  const none = ready && !followed.length
  const lue = span && est.s === "ok" && !empty ? est.p : null
  const r: Reach | null = !ready || none ? null : lue ? reachFromEstimate(roster.channels, byChan, lue) : exact()
  // pourquoi il n'y a pas de chiffre : la phrase et son genre (rien à montrer, attente)
  const status: Status = !roster.channels.length ? { kind: "empty", text: "Ajoute des chaînes pour calculer la portée cumulée." }
    : none ? { kind: "empty", text: "Aucune chaîne de ce roster n’est suivie : rien à calculer." }
    : { kind: "load", text: "Lecture des viewers de la période…" }
  const repli: Status | null = !r || !span || lue ? null
    : est.s === "loading" ? { kind: "load", text: "Lecture des journées de la période…" }
    : est.s === "error" ? { kind: "error", text: est.msg }
    : empty ? { kind: "empty", text: "Aucune journée terminée agrégée pour l’instant : les estimations se calculent chaque nuit pour la veille." }
    : { kind: "none", text: "Les estimations sur plusieurs jours demandent la base Supabase à jour." }
  return { roster, followed, r, status, repli }
}
