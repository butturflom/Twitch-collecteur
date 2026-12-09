// Outils communs aux lectures des résumés quotidiens (rollups) : fenêtres, mémo des lectures et arithmétique de dates.
// Utilisés par la Vue d'ensemble (totaux), par la page Chat (onglet Participation : participation, modération) et par Audiences
// (paires en personnes-jours).

/** Fenêtres 7 jours, 30 jours et Tout (366 jours au plus) : les chiffres lisent les rollups quotidiens (jamais purgés), pas le détail brut. */
export const ROLLUP_SPAN: Record<string, number> = { "7d": 7, "30d": 30, all: 366 }

export const memo = new Map<string, Promise<unknown>>()
/** Une lecture par clé : la même demande faite deux fois partage la réponse ; une lecture en échec n'est pas gardée. */
export const once = <T,>(k: string, f: () => Promise<T>): Promise<T> => {
  let p = memo.get(k) as Promise<T> | undefined
  if (!p) { p = f(); memo.set(k, p); p.catch(() => memo.delete(k)) }
  return p
}
export const addDays = (d: string, n: number) => new Date(Date.parse(d + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10)
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400000)
