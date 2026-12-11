// Calculs purs du tableau de bord qui n'ont pas encore de module à eux. Sans accès à la base : ils reçoivent des lignes déjà lues.
// Formules et limites : CALCULS.md.
import { isSharedChatLikely, type SharedRow } from "./overlap-days.ts"
import { fmt } from "./format.ts"
import { dayKey } from "./time.ts"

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
 * 2.5.1 : une journée « chat partagé probable » (isSharedChatLikely, lib/overlap-days.ts) ne compte pas ; une paire qui n'a plus de
 * journée valable n'est pas recommandée.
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
    if (isSharedChatLikely(r)) continue // 2.5.1 : journée « chat partagé probable » (recoupement gonflé), hors recommandation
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

// ---------- Faits marquants de la Carte, famille « raid » (2.3.0, phase 2, pilier A) ----------
// Même définition que le prototype validé par l'utilisateur le 10/12/2026 (14 vrais sur 14, deux échantillons) :
// scripts/prototypes/faits-marquants/03-raids-v2.sql. Le changer ici, c'est le changer là-bas aussi.

/** Garde d'attribution : un raid est écarté si la hausse des viewers de la cible en 10 minutes (pic10 − avant) dépasse ce multiple
 *  de la taille du raid (viewers annoncés). Exactement 1,5 fois : gardé (le SQL écarte si « > 1.5 * viewers »). */
export const RAID_FACT_GARDE = 1.5
/** Une même paire (de, vers) à moins d'une minute de la ligne précédente de cette paire ne compte qu'une fois (SQL : « ts - prev > 60000 »). */
export const RAID_FACT_DOUBLON_MS = 60_000

/** Une ligne de raid_bilan telle que le tableau de bord la lit (raidFactRows dans legacy.js). */
export interface RaidBilanLine {
  ts: number
  from: string
  to: string
  /** viewers annoncés par Twitch */
  viewers: number
  /** moyenne des viewers des 15 min avant (colonne avant) ; null sans relevé */
  before: number | null
  /** pic des 10 min après, viewers du raid compris (colonne pic10) */
  peak: number | null
  /** colonne lisible (calculée en SQL) : bilan complet, raid d'au moins 10 % de la moyenne avant, hausse au-dessus du bruit habituel */
  readable: boolean
}

/** Un fait marquant « raid » : before arrondi à l'unité, comme dans l'échantillon validé. */
export interface RaidFact { ts: number; from: string; to: string; viewers: number; before: number; peak: number }

/**
 * Faits marquants « raid », le plus récent d'abord. Règle (03-raids-v2.sql) :
 * 1. doublons : lignes rangées par paire (de, vers) et par heure ; une ligne à 60 s ou moins de la ligne PRÉCÉDENTE de sa paire
 *    (gardée ou non, comme lag() en SQL) est écartée ;
 * 2. bilan « lisible » seulement ;
 * 3. garde : écarté si pic10 − avant > 1,5 × viewers annoncés (avant ou pic manquant : écarté, comme un NULL en SQL).
 * Ex æquo d'heure : de, puis vers, par ordre alphabétique. Aucune ligne : [] (jamais de fait inventé).
 */
export function raidFacts(rows: readonly RaidBilanLine[]): RaidFact[] {
  const sorted = [...rows].sort((a, b) => a.ts - b.ts || a.from.localeCompare(b.from) || a.to.localeCompare(b.to))
  const prev = new Map<string, number>()
  const out: RaidFact[] = []
  for (const r of sorted) {
    const key = r.from + ">" + r.to, p = prev.get(key)
    prev.set(key, r.ts)
    if (p != null && r.ts - p <= RAID_FACT_DOUBLON_MS) continue
    if (!r.readable || r.before == null || r.peak == null || !Number.isFinite(r.before) || !Number.isFinite(r.peak)) continue
    if (r.peak - r.before > RAID_FACT_GARDE * r.viewers) continue
    out.push({ ts: r.ts, from: r.from, to: r.to, viewers: r.viewers, before: Math.round(r.before), peak: r.peak })
  }
  return out.sort((a, b) => b.ts - a.ts || a.from.localeCompare(b.from) || a.to.localeCompare(b.to))
}

const PARIS_WEEKDAY = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long" })
const PARIS_HM = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "numeric", minute: "2-digit", hourCycle: "h23" })
const dayIndex = (t: number) => { const [y, m, d] = dayKey(t).split("-").map(Number); return Date.UTC(y, m - 1, d) / 86_400_000 }

/** Quand date un fait, à l'heure de Paris : « hier, 23 h 10 », « samedi 6, 21 h 30 » (« aujourd’hui, … » le jour même). */
export function raidFactWhen(ts: number, now: number): string {
  const p = Object.fromEntries(PARIS_HM.formatToParts(ts).map((x) => [x.type, x.value]))
  const hm = `${Number(p.hour)} h ${p.minute}`
  const gap = dayIndex(now) - dayIndex(ts)
  const day = gap === 0 ? "aujourd’hui" : gap === 1 ? "hier" : `${PARIS_WEEKDAY.format(ts)} ${Number(dayKey(ts).slice(8))}`
  return `${day}, ${hm}`
}

/** La phrase du fait, avec les nombres annoncés par Twitch (pas des viewers actifs du chat) ; aucune cause plus forte que la suite des deux constats. */
export const raidFactPhrase = (f: RaidFact) =>
  `${f.from} a raidé ${f.to} avec ${fmt(f.viewers)} viewers ; ${f.to} est passé de ${fmt(f.before)} à ${fmt(f.peak)} viewers en 10 minutes`
