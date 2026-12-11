// Chevauchement sur la durée : ce que deux chaînes ont en commun jour après jour, lu dans les rollups quotidiens
// (daily_streamer_rollup et daily_overlap_matrix, jamais purgés). Fonction pure, sans accès à la base : écran, PDF et CSV passent
// par elle ; scripts/rapport-mensuel.mjs la recopie (les garder alignés). Formule et limites : CALCULS.md.

/** Une journée d'une chaîne n'est comparée qu'à partir de ce nombre de viewers actifs. */
export const OVERLAP_MIN_ACTIVES = 20
/** Sous ce nombre de journées, aucun chiffre : ni pour la fenêtre, ni pour une paire. */
export const OVERLAP_MIN_DAYS = 7
/** Paires montrées à l'écran et dans le PDF ; le CSV les a toutes. */
export const OVERLAP_SCREEN_PAIRS = 5
export const OVERLAP_PDF_PAIRS = 10
/** Sous cette médiane (arrondie, celle qui est affichée) de viewers en commun par jour, la paire est « fragile » et classée après les autres. */
export const OVERLAP_FRAGILE_SHARED = 20

/** Ligne de daily_streamer_rollup. */
export interface ActiveRow { d: string; c: string; unique_chatters: number }
/** Ligne de daily_overlap_matrix. L'ordre a/b est celui de la base : il n'est pas supposé ici. a_only, b_only : viewers actifs vus
 *  chez une seule des deux ce jour-là (lus pour repérer le chat partagé ; absents, la journée n'est jamais signalée). */
export interface SharedRow { d: string; a: string; b: string; shared_viewers: number; a_only?: number; b_only?: number }

/** Clé d'une paire, sans ordre : les deux noms triés. */
export const pairKey = (a: string, b: string) => (a < b ? `${a} ${b}` : `${b} ${a}`)

// ---------- Chat partagé de Twitch (2.5.1, règle décidée par l'utilisateur le 11/12/2026) ----------
// Le chat partagé recopie les messages d'une chaîne dans le salon des autres chaînes de la session. Jusqu'au collecteur 1.6.18, ces
// copies étaient comptées dans chaque chaîne : le recoupement de ces paires est gonflé (jusqu'à ~100 %). Les journées concernées
// restent dans les résumés quotidiens (jamais purgés) : elles sont gardées dans les chiffres, mais signalées « chat partagé probable »,
// et retirées des recommandations de Ma Constellation. Mesure du 11/12 : les recoupements naturels plafonnent vers 45 %.

/** Premier jour complet (heure de Paris) compté par le collecteur 1.6.18, qui ignore les copies du chat partagé (mis en service le
 *  11/12/2026 au soir). Les journées à partir de cette date ne sont jamais signalées. À reculer si la mise en service a eu lieu plus
 *  tard. Copie dans scripts/rapport-mensuel.mjs : les garder alignées. */
export const SHARED_CHAT_FIXED_FROM = "2026-12-12"
/** Au-dessus de cette part (strictement), une journée d'avant SHARED_CHAT_FIXED_FROM est « chat partagé probable ». */
export const SHARED_CHAT_LIKELY = 0.5
/** Sous ce nombre de viewers actifs pour la plus petite des deux chaînes, la journée n'est pas jugée. */
export const SHARED_CHAT_MIN_BASE = 10

/** Part en commun d'une paire-jour : communs ÷ viewers actifs de la plus petite des deux (communs + vus chez elle seule).
 *  null : a_only ou b_only manquant, ou plus petite chaîne sous SHARED_CHAT_MIN_BASE. */
export function sharedChatRate(r: SharedRow): number | null {
  const n = Number(r.shared_viewers), ao = Number(r.a_only), bo = Number(r.b_only)
  if (!Number.isFinite(n) || !Number.isFinite(ao) || !Number.isFinite(bo) || r.a_only == null || r.b_only == null) return null
  const base = Math.min(n + ao, n + bo)
  return base >= SHARED_CHAT_MIN_BASE ? n / base : null
}

/** Paire-jour « chat partagé probable » : journée d'avant SHARED_CHAT_FIXED_FROM et part en commun au-dessus de SHARED_CHAT_LIKELY. */
export function isSharedChatLikely(r: SharedRow): boolean {
  if (!(String(r.d) < SHARED_CHAT_FIXED_FROM)) return false
  const rate = sharedChatRate(r)
  return rate !== null && rate > SHARED_CHAT_LIKELY
}

/** Paires (clé « a b », noms triés) qui ont au moins une journée signalée, avec leur nombre de journées signalées. */
export function sharedChatPairs(rows: readonly SharedRow[]): Map<string, number> {
  const out = new Map<string, number>()
  for (const r of rows) if (isSharedChatLikely(r)) { const k = pairKey(r.a, r.b); out.set(k, (out.get(k) ?? 0) + 1) }
  return out
}

/** Les phrases communes du chat partagé (écran, PDF, CSV, images). */
export const sharedChatText = {
  /** mention courte, sur une paire : n journées signalées parmi celles qui comptent */
  days: (n: number) => `dont ${n} journée${n > 1 ? "s" : ""} en chat partagé probable`,
  /** une paire-jour, ou une paire sans compte de journées */
  pair: "chat partagé probable",
  /** note datée, là où les recoupements sont expliqués */
  note: "Avant le 12/12/2026, les chaînes en chat partagé (Twitch) sont surestimées : leurs messages recopiés comptaient chez chacune. Les journées probables (plus de 50 % en commun) sont signalées.",
  /** images « Partager cette vue » : une ligne de note */
  image: "Chat partagé probable : journées d’avant le 12/12/2026 à plus de 50 % en commun, gardées dans les chiffres mais surestimées.",
  /** Ma Constellation : ces journées sont retirées des recommandations */
  reco: "Avant le 12/12/2026, les chaînes en chat partagé (Twitch) sont surestimées : les journées probables (plus de 50 % en commun) ne comptent pas ici.",
}

export interface OverlapPair {
  a: string
  b: string
  /** médiane, minimum et maximum de la part en commun du jour (0 à 1) */
  median: number
  min: number
  max: number
  /** médiane du nombre de viewers en commun par jour, arrondie à l'entier */
  shared: number
  /** shared < OVERLAP_FRAGILE_SHARED */
  fragile: boolean
  /** journées qui comptent pour cette paire */
  days: number
  /** parmi elles, journées « chat partagé probable » (isSharedChatLikely) : gardées dans les chiffres, signalées */
  sharedChat: number
}

export interface OverlapDays {
  /** journées agrégées dans la fenêtre pour au moins une des chaînes */
  days: number
  from: string | null
  to: string | null
  /** paires retenues : les non fragiles puis les fragiles, chaque groupe les plus fortes d'abord ; vide tant que days < minDays */
  pairs: OverlapPair[]
  /** paires écartées : moins de minDays journées qui comptent (0 tant que days < minDays) */
  excluded: number
}

/** Médiane vraie : moyenne des deux valeurs du milieu quand leur nombre est pair. */
function median(values: number[]): number {
  const s = [...values].sort((x, y) => x - y)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}


/** Les lignes reçues doivent déjà être bornées à la fenêtre : journées terminées, heure de Paris (aujourd'hui exclu). */
export function overlapDays(chans: readonly string[], actives: readonly ActiveRow[], shared: readonly SharedRow[], minDays = OVERLAP_MIN_DAYS): OverlapDays {
  const list = [...new Set(chans)].sort()
  const inList = new Set(list)
  const byChan = new Map<string, Map<string, number>>(list.map((c) => [c, new Map()]))
  const allDays = new Set<string>()
  for (const r of actives) {
    if (!inList.has(r.c)) continue
    allDays.add(r.d)
    byChan.get(r.c)!.set(r.d, r.unique_chatters)
  }
  const dates = [...allDays].sort()
  const out: OverlapDays = { days: dates.length, from: dates[0] ?? null, to: dates[dates.length - 1] ?? null, pairs: [], excluded: 0 }
  if (dates.length < minDays) return out

  const common = new Map(shared.map((r) => [`${r.d} ${pairKey(r.a, r.b)}`, r.shared_viewers]))
  const flagged = new Set(shared.filter(isSharedChatLikely).map((r) => `${r.d} ${pairKey(r.a, r.b)}`))
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j]
      const shares: number[] = [], counts: number[] = []
      let sc = 0
      for (const [d, na] of byChan.get(a)!) {
        const nb = byChan.get(b)!.get(d)
        if (nb === undefined || na < OVERLAP_MIN_ACTIVES || nb < OVERLAP_MIN_ACTIVES) continue
        const n = common.get(`${d} ${pairKey(a, b)}`) ?? 0 // la matrice ne garde que les paires avec au moins un commun
        counts.push(n)
        shares.push(n / Math.min(na, nb))
        if (flagged.has(`${d} ${pairKey(a, b)}`)) sc++
      }
      if (!shares.length || shares.length < minDays) { out.excluded++; continue }
      const typical = Math.round(median(counts))
      out.pairs.push({ a, b, median: median(shares), min: Math.min(...shares), max: Math.max(...shares), shared: typical, fragile: typical < OVERLAP_FRAGILE_SHARED, days: shares.length, sharedChat: sc })
    }
  out.pairs.sort((x, y) => Number(x.fragile) - Number(y.fragile) || y.median - x.median || y.shared - x.shared || x.a.localeCompare(y.a) || x.b.localeCompare(y.b))
  return out
}

/** Une paire en « personnes-jours » : une personne commune aux deux chaînes 3 jours différents compte 3. Jamais un nombre de personnes. */
export interface PersonDayPair {
  /** a : la chaîne qui a le moins de personnes-jours sur les journées de la paire */
  a: string
  b: string
  /** Σ des communs de chaque journée */
  n: number
  /** n ÷ Σ des actifs de a, sur les mêmes journées */
  share: number
  /** ressemblance, pour le classement : n ÷ (Σ actifs de a + Σ actifs de b − n) */
  j: number
  /** journées où les deux chaînes ont une ligne */
  days: number
  /** parmi elles, journées « chat partagé probable » (isSharedChatLikely) : gardées dans les chiffres, signalées */
  sharedChat: number
}

/**
 * Recoupements de la Vue d'ensemble sur une période (CALCULS.md). Numérateur et dénominateurs portent sur les mêmes journées : celles où
 * les deux chaînes ont une ligne (paire absente de la matrice ce jour-là : 0). Une paire n'est retenue que si une de ses journées a au
 * moins minDay communs : c'est la seule garantie, dans ces résumés, d'au moins minDay personnes différentes (la somme sur les jours n'en
 * donne aucune). Les lignes reçues doivent déjà être bornées à la fenêtre.
 */
export function personDayPairs(chans: readonly string[], actives: readonly ActiveRow[], shared: readonly SharedRow[], minDay: number): PersonDayPair[] {
  const list = [...new Set(chans)].sort()
  const byChan = new Map<string, Map<string, number>>(list.map((c) => [c, new Map()]))
  for (const r of actives) byChan.get(r.c)?.set(r.d, r.unique_chatters)
  const common = new Map(shared.map((r) => [`${r.d} ${pairKey(r.a, r.b)}`, r.shared_viewers]))
  const flagged = new Set(shared.filter(isSharedChatLikely).map((r) => `${r.d} ${pairKey(r.a, r.b)}`))
  const out: PersonDayPair[] = []
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j]
      let n = 0, sa = 0, sb = 0, peak = 0, days = 0, sc = 0
      for (const [d, na] of byChan.get(a)!) {
        const nb = byChan.get(b)!.get(d)
        if (nb === undefined || !(na > 0) || !(nb > 0)) continue
        const k = common.get(`${d} ${pairKey(a, b)}`) ?? 0
        n += k; sa += na; sb += nb; days++
        if (flagged.has(`${d} ${pairKey(a, b)}`)) sc++
        peak = Math.max(peak, k)
      }
      if (!days || peak < minDay) continue
      const [x, y] = sa <= sb ? [a, b] : [b, a]
      out.push({ a: x, b: y, n, share: n / Math.min(sa, sb), j: n / (sa + sb - n), days, sharedChat: sc })
    }
  return out.sort((x, y) => y.j - x.j || y.n - x.n || x.a.localeCompare(y.a) || x.b.localeCompare(y.b))
}

/**
 * Graphique en barres (écran, PDF, rapport mensuel) : la part qui fait la barre la plus longue, parmi les paires montrées. Les barres
 * dessinent les valeurs déjà affichées, à cette échelle. null : pas de barres (une seule paire montrée, rien à comparer ; ou toutes à 0).
 */
export function barMax(shown: readonly OverlapPair[]): number | null {
  const max = shown.length > 1 ? Math.max(...shown.map((p) => p.median)) : 0
  return max > 0 ? max : null
}

const s = (n: number) => (n > 1 ? "s" : "")

/** Les phrases communes à l'écran, au PDF et au CSV. */
export const overlapText = {
  definition: `Part en commun par jour : viewers actifs (au moins un message) de la plus petite des deux chaînes ce jour-là, vus aussi chez l'autre ; médiane des journées où les deux ont au moins ${OVERLAP_MIN_ACTIVES} viewers actifs. Journées terminées, heure de Paris. Les jours ne s'additionnent pas.`,
  notEnough: (days: number) => `${days} journée${s(days)} agrégée${s(days)} sur ${OVERLAP_MIN_DAYS} nécessaires.`,
  coverage: (r: OverlapDays) => `${r.days} journée${s(r.days)} agrégée${s(r.days)} (${r.from} → ${r.to})`,
  excluded: (n: number) => `${n} paire${s(n)} écartée${s(n)} : moins de ${OVERLAP_MIN_DAYS} journées où les deux chaînes ont au moins ${OVERLAP_MIN_ACTIVES} viewers actifs.`,
  none: `Aucune paire n'a ${OVERLAP_MIN_DAYS} journées qui comptent.`,
  fragile: "peu de viewers en commun, chiffre fragile",
  /** Échelle des barres, écrite à côté d'elles ; max : barMax() mis en forme ; fragile : une paire montrée l'est. */
  scale: (max: string, fragile: boolean) => `La barre la plus longue vaut ${max}.${fragile ? " Barre en contour : chiffre fragile." : ""}`,
  /** PDF et rapport mensuel : ce que le graphique sous le tableau montre. */
  chart: "Chevauchement en barres, mêmes paires : part en commun par jour (médiane).",
  fragileRule: `« Chiffre fragile » : la médiane des viewers en commun par jour (arrondie) est sous ${OVERLAP_FRAGILE_SHARED}. Ces paires sont classées après les autres.`,
  /** Écran : ce que la liste coupée ne montre pas ; vide si tout est montré. */
  rest: (pairs: readonly OverlapPair[], max: number) => {
    const hidden = pairs.slice(max)
    if (!hidden.length) return ""
    const f = hidden.filter((p) => p.fragile).length
    return `${hidden.length} autre${s(hidden.length)} paire${s(hidden.length)} dans le CSV${f ? `, dont ${f} fragile${s(f)}${higher(pairs, max)}` : ""}.`
  },
  /** PDF : même chose sous le tableau. Avec des paires fragiles non montrées, les paires montrées ne sont pas forcément « les plus fortes ». */
  cut: (pairs: readonly OverlapPair[], max: number) => {
    const hidden = pairs.slice(max)
    if (!hidden.length) return ""
    const shown = pairs.length - hidden.length
    const f = hidden.filter((p) => p.fragile).length
    return f
      ? `${shown} paires montrées sur ${pairs.length}. Non montrées : ${hidden.length}, dont ${f} fragile${s(f)}${higher(pairs, max)} ; toutes sont dans le CSV.`
      : `Les ${shown} paires les plus fortes sur ${pairs.length} ; toutes sont dans le CSV.`
  },
}

/** Dit quand une paire fragile non montrée a une part plus élevée qu'une paire montrée. */
function higher(pairs: readonly OverlapPair[], max: number) {
  const floor = Math.min(...pairs.slice(0, max).map((p) => p.median))
  return pairs.slice(max).some((p) => p.fragile && p.median > floor) ? " (une part fragile peut dépasser une part montrée)" : ""
}
