// Calculs purs du tableau de bord qui n'ont pas encore de module à eux. Sans accès à la base : ils reçoivent des lignes déjà lues.
// Formules et limites : CALCULS.md.
import type { SharedRow } from "./overlap-days.ts"

/** Ma Constellation (2.2.0) : une paire (chaîne choisie, candidate) ne compte que si une de ses journées a au moins ce nombre de
 *  viewers actifs du chat en commun. Même seuil que les recoupements en personnes-jours (lot C) : la seule garantie, dans ces
 *  résumés quotidiens, d'au moins 10 personnes différentes (la somme sur les jours n'en donne aucune). */
export const RECO_MIN_DAY = 10
/** Recommandations affichées au plus. */
export const RECO_MAX = 5

/** Une chaîne recommandée. n est en personnes-jours, cumulé sur les chaînes choisies : jamais un nombre de personnes. */
export interface Reco {
  c: string
  /** Σ shared_viewers des paires retenues (chaîne choisie, c), sur toutes leurs journées */
  n: number
  /** les chaînes choisies dont la paire avec c est retenue, par ordre alphabétique */
  with: string[]
  /** journées distinctes qui comptent dans n */
  days: number
}

/**
 * Classement des recommandations de Ma Constellation, lu dans daily_overlap_matrix (lignes déjà bornées à la fenêtre de la Carte).
 * Score d'une candidate = somme, sur les chaînes choisies, des viewers actifs du chat en commun avec elle (personnes-jours) ; une paire
 * (choisie, candidate) n'entre dans la somme que si l'une de ses journées atteint minDay. Les chaînes choisies ne sont jamais
 * recommandées ; une ligne entre deux chaînes choisies, ou sans chaîne choisie, est ignorée. allowed : candidates permises (les
 * chaînes suivies ; les résumés gardent aussi des chaînes retirées depuis). Ex æquo : ordre alphabétique. Rien à recommander : [].
 */
export function constellationRecs(stars: readonly string[], rows: readonly SharedRow[], allowed?: Iterable<string> | null, minDay = RECO_MIN_DAY, max = RECO_MAX): Reco[] {
  const S = new Set(stars)
  if (!S.size) return []
  const ok = allowed ? new Set(allowed) : null
  // par paire (choisie, candidate) : somme, pic d'une journée, journées
  const pairs = new Map<string, { star: string; c: string; sum: number; peak: number; days: Set<string> }>()
  for (const r of rows) {
    const sa = S.has(r.a), sb = S.has(r.b)
    if (sa === sb) continue // deux chaînes choisies, ou aucune
    const star = sa ? r.a : r.b, c = sa ? r.b : r.a
    if (ok && !ok.has(c)) continue
    const v = Number(r.shared_viewers)
    if (!(v > 0)) continue
    const key = `${star} ${c}`
    let p = pairs.get(key)
    if (!p) pairs.set(key, (p = { star, c, sum: 0, peak: 0, days: new Set() }))
    p.sum += v
    p.peak = Math.max(p.peak, v)
    p.days.add(r.d)
  }
  const out = new Map<string, { n: number; with: string[]; days: Set<string> }>()
  for (const p of pairs.values()) {
    if (p.peak < minDay) continue
    let o = out.get(p.c)
    if (!o) out.set(p.c, (o = { n: 0, with: [], days: new Set() }))
    o.n += p.sum
    o.with.push(p.star)
    for (const d of p.days) o.days.add(d)
  }
  return [...out]
    .map(([c, o]) => ({ c, n: o.n, with: o.with.sort(), days: o.days.size }))
    .sort((x, y) => y.n - x.n || x.c.localeCompare(y.c))
    .slice(0, max)
}
