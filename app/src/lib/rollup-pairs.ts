// Recoupements sur 7 jours, 30 jours et Tout, lus dans les résumés quotidiens et comptés en personnes-jours (jamais en personnes).
// Affichés dans Audiences, partie « En commun ». Formules : lib/overlap-days.ts (personDayPairs) ; limites : CALCULS.md.
import { useEffect, useState } from "react"
import { personDayPairs } from "@/lib/overlap-days"
import { ROLLUP_SPAN, addDays, daysBetween, memo, once, useTic } from "@/lib/rollup-memo"
import type { Who } from "@/legacy/bridge"

export interface RollPairs {
  /** les 3 paires les plus proches ; n en personnes-jours, days : journées où les deux chaînes ont des viewers actifs ; sharedChat :
   *  parmi elles, journées « chat partagé probable » (2.5.1, gardées dans les chiffres, signalées) */
  pairs: { a: Who; b: Who; n: number; share: number; days: number; sharedChat: number }[]
  /** chaînes affichées qui ont au moins une journée résumée */
  channels: number
  /** première et dernière journée résumée de la fenêtre, et leur nombre */
  from: string
  to: string
  days: number
  /** journées attendues : celles de la fenêtre (Tout : de la première journée résumée à hier) */
  asked: number
  all: boolean
}

/** Recoupements sur une fenêtre rollup (journées terminées), en personnes-jours. null : pas de base, base pas à jour ou aucune journée
 *  résumée. Les paires portent sur les « max » chaînes qui ont le plus de personnes-jours de viewers actifs sur la fenêtre. */
async function rollupPairs(channels: Who[], todayD: string, span: number, max: number, minDay: number): Promise<RollPairs | null> {
  const fo = window.overlapRows
  if (!fo) return null
  const days = span === 366 ? 366 : span - 1
  const names = channels.map((c) => c.c).sort()
  const key = `pairs|${todayD}|${days}|${max}|${names.join(",")}`
  const read = await once(key, () => fo(names, days, max))
  // une lecture vide n'est pas gardée : elle sera retentée
  if (!read || !read.actives.length) { memo.delete(key); return null }
  const dates = [...new Set(read.actives.map((r) => r.d))].sort()
  const byC = new Map(channels.map((ch) => [ch.c, ch]))
  const who = (c: string) => { const w = byC.get(c)!; return { c, color: w.color, img: w.img } }
  return {
    pairs: personDayPairs(read.kept, read.actives, read.shared, minDay).slice(0, 3).map((p) => ({ ...p, a: who(p.a), b: who(p.b) })),
    channels: new Set(read.actives.map((r) => r.c)).size,
    from: dates[0], to: dates[dates.length - 1], days: dates.length,
    // 7 et 30 jours : les journées demandées ; Tout : de la première journée résumée à hier
    asked: span === 366 ? daysBetween(dates[0], todayD) : days,
    all: span === 366,
  }
}

/** Recoupements de la fenêtre choisie : undefined pendant le chargement, null hors des fenêtres rollup ou sans résumé (on garde le brut). */
export function useRollupPairs(key: string | undefined, channels: Who[] | undefined, todayD: string | undefined, max = 0, minDay = 0): RollPairs | null | undefined {
  const span = key ? ROLLUP_SPAN[key] : undefined
  // noms triés : l'ordre des chaînes change avec le direct, il ne doit pas relancer la lecture
  const ready = !!span && !!todayD && !!channels && channels.length > 1
  const want = ready ? `${span}|${todayD}|${channels.map((c) => c.c).sort().join(",")}` : ""
  const [st, setSt] = useState<{ k: string; v: RollPairs | null } | null>(null)
  const tic = useTic()
  useEffect(() => {
    if (!ready) return
    let live = true
    // une relecture de nuit en échec garde l'ancien chiffre
    const done = (v: RollPairs | null) => { if (live) setSt((old) => (!v && old?.k === want && old.v ? old : { k: want, v })) }
    rollupPairs(channels!, todayD!, span!, max, minDay).then(done, () => done(null))
    return () => { live = false }
  }, [want, max, minDay, tic])
  if (!ready) return null
  return st?.k === want ? st.v : undefined
}
