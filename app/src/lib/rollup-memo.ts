// Outils communs aux lectures des résumés quotidiens (rollups) : fenêtres, mémo des lectures et arithmétique de dates.
// Utilisés par la Vue d'ensemble (totaux), par la page Chat (onglet Participation : participation, modération) et par Audiences
// (paires en personnes-jours).
import { useEffect, useState } from "react"
import { nightTick } from "./periodes.ts"
import { dayKey, hhmm } from "./time.ts"

/** Fenêtres 7, 30 et 90 jours, et Tout (366 jours au plus) : les chiffres lisent les rollups quotidiens (jamais purgés), pas le détail brut. */
export const ROLLUP_SPAN: Record<string, number> = { "7d": 7, "30d": 30, "90d": 90, all: 366 }

export const memo = new Map<string, Promise<unknown>>()
/** Une lecture par clé : la même demande faite deux fois partage la réponse ; une lecture en échec n'est pas gardée. */
export const once = <T,>(k: string, f: () => Promise<T>): Promise<T> => {
  let p = memo.get(k) as Promise<T> | undefined
  if (!p) { p = f(); memo.set(k, p); p.catch(() => memo.delete(k)) }
  return p
}
// La nuit, les résumés de la veille arrivent après minuit : un « tic » (lib/periodes.ts) vide le mémo et fait relire, sans repasser
// par l'état de chargement (les hooks gardent l'ancien chiffre tant que la nouvelle réponse n'est pas là).
const ticNow = () => { const t = Date.now(), [h, m] = hhmm(t).split("h"); return nightTick(dayKey(t), Number(h), Number(m)) }
let tic = ticNow()
export function useTic() {
  const [v, set] = useState(tic)
  useEffect(() => {
    const check = () => { const n = ticNow(); if (n !== tic) { tic = n; memo.clear() } set(tic) }
    check()
    const id = setInterval(check, 60000)
    return () => clearInterval(id)
  }, [])
  return v
}

export const addDays = (d: string, n: number) => new Date(Date.parse(d + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10)
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400000)
