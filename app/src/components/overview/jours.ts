// Journées de la Vue d'ensemble : pic de viewers, viewers actifs et messages jour par jour. Les journées passées viennent des rollups
// (fonction SQL network_history), la journée en cours de legacy.js (todayData). Lues une fois, partagées par les mini-barres des chiffres
// clés (activite.tsx) et par « Jour par jour » (day-by-day.tsx).
// La fenêtre suit la Période de la page (un seul sélecteur par page, DESIGN.md §5) : « Aujourd'hui » et « 7 jours » → 7 journées,
// « 30 jours » → 30, « Tout » → tout l'historique des rollups (366 jours au plus, comme ROLLUP_SPAN).
import { useEffect, useState } from "react"
import { addDays } from "@/lib/rollup-memo"
import type { NetworkHistory, PeriodReach, TodayData } from "@/legacy/bridge"

export type Span = 7 | 30 | 366
/** Fenêtre selon la Période choisie en haut de page. */
export const SPAN_OF: Record<string, Span> = { today: 7, "7d": 7, "30d": 30, all: 366 }
export type State = { s: "loading" } | { s: "none" } | { s: "error"; msg: string } | { s: "ok"; h: NetworkHistory }
export interface Day { d: string; today?: boolean; none?: boolean; peak: number | null; peakAt: number | null; actives: number | null; msgs: number | null; chans: number | null }
export type Mesure = "peak" | "actives" | "msgs"

export const noon = (d: string) => Date.parse(d + "T12:00:00Z") // midi : le même jour à Paris, été comme hiver

// La page se remonte à chaque retour sur l’onglet : les journées passées ne changent qu’une fois par nuit, on les garde 10 min.
// La clé porte le jour en cours (après minuit, on relit) ; une réponse vide n’est pas gardée (base pas encore reliée).
const cache = new Map<string, { fn: unknown; at: number; p: Promise<NetworkHistory | null> }>()
function read(fn: NonNullable<Window["networkHistory"]>, days: Span, today: string) {
  const key = `${days}|${today}`
  const c = cache.get(key)
  if (c && c.fn === fn && Date.now() - c.at < 600000) return c.p
  const p = fn(days)
  cache.set(key, { fn, at: Date.now(), p })
  p.then((h) => { if (!h?.days.length) cache.delete(key) }, () => cache.delete(key))
  return p
}

/** Les colonnes : toutes les journées du calendrier, de la première montrée à aujourd'hui. Une journée sans agrégat reste un trou. */
function columns(h: NetworkHistory | null, today: TodayData, days: Span) {
  const first = addDays(today.d, 1 - days)
  const past = (h?.days ?? []).filter((x) => x.d >= first && x.d < today.d)
  const byD = new Map(past.map((x) => [x.d, x]))
  // 7 jours : les sept cases ; 30 et 366 jours : à partir de la première journée qui existe
  const start = days === 7 ? first : past.reduce((m, x) => (x.d < m ? x.d : m), today.d)
  const cols: Day[] = []
  for (let d = start; d < today.d; d = addDays(d, 1)) {
    const x = byD.get(d)
    cols.push(x
      ? { d, peak: x.peak ?? null, peakAt: x.peakAt ?? null, actives: x.actives ?? null, msgs: x.msgs, chans: x.chans }
      : { d, none: true, peak: null, peakAt: null, actives: null, msgs: null, chans: null })
  }
  cols.push({ d: today.d, today: true, peak: today.peak, peakAt: today.peakAt, actives: today.actives, msgs: today.msgs, chans: today.chans })
  // base pas à jour : les clés sont absentes (une journée sans calcul, elle, les porte à null)
  const outdated = past.length > 0 && past.every((x) => x.actives === undefined && x.peak === undefined)
  return { cols, done: past.length, peaks: past.filter((x) => x.peak != null).length, firstDone: past.length ? past.reduce((m, x) => (x.d < m ? x.d : m), today.d) : null, outdated }
}

export interface Jours { st: State; info: ReturnType<typeof columns>; days: Span; today: TodayData; /** viewers actifs uniques sur toute la fenêtre */ uniq: PeriodReach | null }

export function useJours(today: TodayData | undefined, periode: string | undefined): Jours | null {
  const days: Span = SPAN_OF[periode ?? "today"] ?? 7
  const [st, setSt] = useState<State>({ s: "loading" })
  const [uniq, setUniq] = useState<PeriodReach | null>(null)
  // lues à chaque rendu : l'effet repart si l'ancien code remplace ces fonctions (la démo le fait après le premier affichage) ;
  // en production elles ne changent jamais, donc aucun appel de plus
  const fetchHistory = window.networkHistory
  const fetchReach = window.periodReach
  const d = today?.d
  // d : après minuit, la veille vient d'être (ou va être) agrégée
  useEffect(() => {
    if (!d) return
    let live = true
    setSt({ s: "loading" })
    setUniq(null)
    if (!fetchHistory) return setSt({ s: "none" })
    read(fetchHistory, days, d).then(
      (h) => live && setSt(h ? { s: "ok", h } : { s: "none" }),
      (e) => live && setSt({ s: "error", msg: String(e?.message ?? e) })
    )
    fetchReach?.(["*"], days).then((p) => live && setUniq(p), () => live && setUniq(null))
    return () => { live = false }
  }, [days, d, fetchHistory, fetchReach])
  return today ? { st, info: columns(st.s === "ok" ? st.h : null, today, days), days, today, uniq } : null
}
