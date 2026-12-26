// « Partager cette vue » sur les Rosters (Net Reach) et le Comparateur (Versus), 2.5.0 : logique pure, sans DOM ni canvas.
// On choisit ici ce qui entre dans l'image et on écrit ses textes ; components/rosters/share-roster.ts et
// components/compare/share-versus.ts la dessinent sur le socle commun (components/shared/share-dialog.tsx).
// Mêmes garde-fous que la Carte (lib/share-image.ts, SUIVI.md D10-2) : aucun chiffre de recoupement sous 10 viewers actifs en commun
// (« moins de 10 ») ; chat partagé (plus de 80 % en commun, rapporté à la plus petite chaîne) dit et jamais chiffré ; noms filtrés ;
// tous les textes vérifiés par unsafeText avant le dessin. Vocabulaire D9-18 : « viewers actifs du chat », jamais « audience ».
import { DUP_MARGIN, estimatedDup, fmt, pct } from "./format.ts"
import { OVERLAP_MIN_ACTIVES, overlapText, sharedChatText, type OverlapPair } from "./overlap-days.ts"
import { REACH_MAX } from "./reach.ts"
import { cleanLabel, cleanName, isSharedChat, SHARE_MIN_COMMON, SHARED_CHAT_SHARE, sharePlage, shareStamp } from "./share-image.ts"

const s = (n: number) => (n > 1 ? "s" : "")
const list = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} et ${names[names.length - 1]}`)
const pairName = (a: string, b: string) => `${a} et ${b}`

// ---------------------------------------------------------------- Rosters : Net Reach

export interface RosterShareIn {
  /** nom du roster, saisi par l'utilisateur */
  name: string
  /** chaînes comptées (lignes du détail, les plus grandes d'abord) : viewers actifs uniques de chacune */
  chans: { c: string; color: string; viewers: number }[]
  net: number
  gross: number
  cannibal: number
  /** viewers sur 2 chaînes ou plus ; null en estimation */
  multi: number | null
  /** null : calcul exact sur la période affichée ; sinon estimation sur des journées terminées (cutTotal : roster de plus de 30 chaînes suivies) */
  estimated: { days: number; from: string; to: string; cutTotal: number | null } | null
  /** période affichée en haut de page (calcul exact) */
  period: string
  /** chaînes du roster plus suivies, non comptées */
  missing: number
  /** calcul exact : viewers actifs en commun de chaque paire de chaînes comptées */
  pairs: { a: string; b: string; n: number }[]
  /** estimation : paires du chevauchement sur la durée (médiane par jour), seule source des paires sur plusieurs jours */
  dayPairs: { a: string; b: string; median: number; shared: number; /** 2.5.1 : journées « chat partagé probable » */ sharedChat?: number }[]
}

export interface RosterShare {
  title: string
  /** pastille : « 6 chaînes » */
  chip: string
  /** « Portée cumulée (Net Reach) », période et nature du calcul */
  context: string
  big: string
  bigLabel: string
  definition: string
  facts: { label: string; detail: string; value: string }[]
  /** chaînes dessinées (planète de couleur, nom, viewers actifs ; value vide sous le seuil des 10) ; noms non dessinables écartés */
  chans: { name: string; color: string; value: string; viewers: number }[]
  /** paires au chat partagé, dites dans une note */
  shared: string[]
  /** le recoupement est sous 10 : ni somme, ni cannibalisation, ni nombre sur 2 chaînes */
  low: boolean
  notes: string[]
  stamp: string
}

/**
 * Ce que dit l'image d'un roster. hidden : chaînes non dessinées faute de place (disposition faite après). Garde-fous :
 * - moins de 10 viewers actifs comptés en double (somme − Net Reach) ou sur 2 chaînes ou plus : la somme, la cannibalisation et ce
 *   nombre ne sont pas donnés (avec le Net Reach, la somme donnerait le recoupement), « moins de 10 » à la place ;
 * - paire au chat partagé (règle de la Carte, sur les viewers actifs en commun de la période ; en estimation, sur la médiane par jour
 *   du chevauchement) : nommée dans une note, sans chiffre ; une paire sous 10 en commun n'est jamais nommée.
 */
export function rosterShare(inp: RosterShareIn, now: Date, hidden = 0): RosterShare {
  const est = inp.estimated
  const ap = est ? "≈ " : ""
  const counted = inp.chans.length
  const dup = inp.gross - inp.net
  const low = counted >= 2 && (dup < SHARE_MIN_COMMON || (inp.multi != null && inp.multi < SHARE_MIN_COMMON))
  // sous le seuil, les viewers de chaque chaîne ne sont pas écrits : leur somme, moins le Net Reach, donnerait le recoupement
  const chans = inp.chans.filter((c) => cleanName(c.c) === c.c).map((c) => ({ name: c.c, color: c.color, value: low ? "" : ap + fmt(c.viewers), viewers: c.viewers }))
  const bad = counted - chans.length
  const scope = est?.cutTotal ? `${REACH_MAX} chaînes sur ${est.cutTotal} suivies` : `${counted} chaîne${s(counted)}`
  const plage = est && sharePlage(est.from, est.to)
  const calcul = est
    ? `${est.days} journée${s(est.days)} terminée${s(est.days)}${plage ? `, ${plage}` : ""}, estimation à ± 2,3 %`
    : `${inp.period.charAt(0).toLowerCase()}${inp.period.slice(1).replace(/(?<!\p{L})\.$/u, "")}, calcul exact`
  const facts: RosterShare["facts"] = []
  if (counted >= 2) {
    if (low) facts.push({ label: inp.multi != null ? "Sur 2 chaînes ou plus" : "Comptés plusieurs fois", detail: "viewers actifs du roster", value: `moins de ${SHARE_MIN_COMMON}` })
    else {
      facts.push({ label: "Somme des chaînes", detail: "doublons compris", value: ap + fmt(inp.gross) })
      facts.push({ label: "Cannibalisation", detail: "part comptée en double", value: est ? estimatedDup(inp.cannibal) : pct(inp.cannibal, "max1") })
      if (inp.multi != null) facts.push({ label: "Sur 2 chaînes ou plus", detail: "viewers actifs du roster", value: fmt(inp.multi) })
    }
  }
  const size = new Map(inp.chans.map((c) => [c.c, c.viewers]))
  const ok = (c: string) => cleanName(c) === c && size.has(c)
  const shared = (est
    ? inp.dayPairs.filter((p) => p.shared >= SHARE_MIN_COMMON && p.median > SHARED_CHAT_SHARE)
    : inp.pairs.filter((p) => p.n >= SHARE_MIN_COMMON && isSharedChat(p.n, size.get(p.a) ?? 0, size.get(p.b) ?? 0))
  ).filter((p) => ok(p.a) && ok(p.b)).map((p) => pairName(p.a, p.b))
  const notes: string[] = []
  if (est?.cutTotal) notes.push(`Pas tout le roster : chiffres sur ses ${REACH_MAX} premières chaînes suivies (ordre d’ajout), sur ${est.cutTotal}, car le calcul sur plusieurs jours n’en lit pas davantage.`)
  if (inp.missing) notes.push(`${inp.missing} chaîne${s(inp.missing)} du roster plus suivie${s(inp.missing)}, non comptée${s(inp.missing)}.`)
  if (low) notes.push(`Moins de ${SHARE_MIN_COMMON} viewers actifs en commun entre ces chaînes : le recoupement n’est pas chiffré, ni les viewers de chaque chaîne (leur somme le donnerait).`)
  if (shared.length) notes.push(`Chat partagé : ${list(shared)} (plus de 80 % de viewers actifs en commun${est ? " par jour, en médiane" : ""}, rapporté à la plus petite chaîne). Le Net Reach ne compte ces viewers qu’une fois${low ? "" : " ; la cannibalisation en est gonflée"}.`)
  // 2.5.1 : paire du chevauchement (même fenêtre) avec des journées « chat partagé probable » : nommée, sans chiffre
  const likely = inp.dayPairs.filter((p) => (p.sharedChat ?? 0) > 0 && ok(p.a) && ok(p.b)).map((p) => pairName(p.a, p.b))
  if (likely.length) notes.push(`${sharedChatText.image.replace(/\.$/, "")} : ${list(likely)}.`)
  if (est && !low && counted >= 2) notes.push(`Estimations : Net Reach à ± 2,3 % en général ; cannibalisation à ${DUP_MARGIN}.`)
  if (bad) notes.push(`${bad} chaîne${s(bad)} au nom non affichable, comptée${s(bad)} mais non dessinée${s(bad)}.`)
  if (hidden) notes.push(`${hidden} autre${s(hidden)} chaîne${s(hidden)} comptée${s(hidden)}, non dessinée${s(hidden)} faute de place.`)
  return {
    title: cleanLabel(inp.name) || "Roster",
    chip: scope,
    context: `Portée cumulée (Net Reach) · ${calcul}`,
    big: ap + fmt(inp.net),
    bigLabel: "viewers actifs uniques du chat",
    definition: "Net Reach : les viewers actifs du chat (au moins un message) de toutes les chaînes du roster, chacun compté une fois, même s’il écrit chez plusieurs. Les viewers silencieux ne sont pas comptés.",
    facts, chans, shared, low, notes, stamp: shareStamp(now),
  }
}

/** Tous les textes de l'image d'un roster (vérifiés par unsafeText avant le dessin). */
export const rosterTexts = (r: RosterShare) => [r.title, r.chip, r.context, r.big, r.bigLabel, r.definition, ...r.facts.flatMap((f) => [f.label, f.detail, f.value]), ...r.chans.flatMap((c) => [c.name, c.value]), ...r.notes, r.stamp]

// ---------------------------------------------------------------- Comparateur : Versus

/** Chiffres d'une chaîne du Comparateur (components/compare/compare.tsx, lus dans les rollups). */
export interface VersusStat { c: string; avg: number | null; peak: number; msgs: number; uniq: number | null; sticky: number | null }

/** Lignes du tableau du Comparateur : même libellé, même valeur, même format à l'écran et dans l'image. */
export const VERSUS_ROWS = [
  { key: "avg", label: "Viewers moyens (moyenne des jours)", val: (x: VersusStat) => x.avg, f: fmt },
  { key: "peak", label: "Pic de viewers", val: (x: VersusStat) => x.peak || null, f: fmt },
  { key: "uniq", label: "Viewers actifs uniques ≈", val: (x: VersusStat) => x.uniq, f: fmt },
  { key: "msgs", label: "Messages", val: (x: VersusStat) => x.msgs, f: fmt },
  { key: "perViewer", label: "Messages par viewer actif", val: (x: VersusStat) => (x.uniq ? x.msgs / x.uniq : null), f: (v: number) => v.toFixed(1).replace(".", ",") },
  { key: "sticky", label: "Fidélité du chat, sur 100", val: (x: VersusStat) => x.sticky, f: (v: number) => String(Math.round(v)) },
] as const

/**
 * Lignes reprises dans l'image : 5 sur 6. « Messages » (total brut) est laissé à l'écran : il suit surtout la taille de la chaîne,
 * déjà dite par les viewers actifs uniques, et « Messages par viewer actif » en garde le sens.
 */
export const VERSUS_IMAGE_ROWS = ["avg", "peak", "uniq", "perViewer", "sticky"] as const

/** Meilleure valeur de la ligne (surlignée), règle de l'écran : au moins deux valeurs connues, et pas toutes égales. */
export function bestOf(vals: (number | null)[]): boolean[] {
  const known = vals.filter((y): y is number => y != null)
  const max = Math.max(...known), min = Math.min(...known)
  return vals.map((v) => v != null && known.length > 1 && v === max && max > min)
}

export interface VersusShareIn {
  stats: VersusStat[]
  /** couleur de chaque chaîne (planète) */
  colors: Record<string, string>
  /** journées terminées demandées (7 jours et plus) ; journées agrégées lues (period_reach) et leur plage. label : la période du haut de
   *  page (pastille) ; exact : « Aujourd'hui », comptes exacts sans journées agrégées ; overlapForced : les viewers en commun portent sur
   *  30 jours, pas sur la période affichée */
  days: number
  covered: number
  from: string | null
  to: string | null
  label?: string
  exact?: boolean
  overlapForced?: boolean
  /** seuil de la fidélité, en personnes-jours (components/channel/sticky.tsx) */
  stickyMin: number
  /** viewers actifs en commun par jour (chevauchement sur la durée, lib/overlap-days.ts) : ok, trop peu de journées, ou non lus */
  overlap: { s: "ok"; days: number; pairs: OverlapPair[]; excluded: number } | { s: "few"; days: number } | { s: "none" }
}

export type VersusPairKind = "ok" | "fragile" | "low" | "shared"
export interface VersusShare {
  title: string
  /** pastille : durée choisie */
  chip: string
  /** journées agrégées et leur plage */
  context: string
  /** ce que veut dire le surlignage ; vide si aucune valeur ne l'est */
  method: string
  cols: { name: string; color: string }[]
  rows: { label: string; values: string[]; best: boolean[] }[]
  pairsTitle: string
  pairsDetail: string
  /** value : la part (ou « moins de 10 », « chat partagé ») ; details : ce qui la complète, un fait par ligne ; brief : la même
   *  chose en deux lignes au plus, quand l'image a beaucoup de paires */
  pairs: { a: string; b: string; value: string; details: string[]; brief: string[]; kind: VersusPairKind }[]
  /** pas de paires : pourquoi (une ligne) */
  pairsEmpty: string
  notes: string[]
  stamp: string
}

/**
 * Ce que dit l'image du Comparateur : les chaînes face à face, 5 lignes du tableau de l'écran (VERSUS_IMAGE_ROWS) avec la même
 * meilleure valeur, et les viewers actifs en commun par jour, deux à deux, comme la carte de la page. Pas l'« audience nette du groupe »
 * ni les « viewers comptés plusieurs fois » : différences d'estimations HyperLogLog (± 3 points), le chevauchement exact les remplace.
 * Garde-fous par paire : médiane des viewers en commun par jour sous 10 → « moins de 10 », sans part ; chat partagé (médiane de la part
 * par jour au-dessus de 80 %) → « chat partagé », sans part.
 * null si une chaîne a un nom non dessinable (l'image n'aurait pas de sens sans elle).
 */
export function versusShare(inp: VersusShareIn, now: Date): VersusShare | null {
  const names = inp.stats.map((x) => x.c)
  if (names.some((c) => cleanName(c) !== c)) return null
  const title = names.length === 2 ? `${names[0]} face à ${names[1]}` : `${list(names)} face à face`
  const rows = VERSUS_IMAGE_ROWS.map((k) => {
    const row = VERSUS_ROWS.find((r) => r.key === k)!
    const vals = inp.stats.map((x) => row.val(x))
    // « Aujourd'hui » : des comptes exacts, pas d'estimation
    const label = !inp.exact ? row.label : k === "uniq" ? "Viewers actifs uniques" : k === "avg" ? "Viewers moyens (en live)" : row.label
    return { label, values: vals.map((v) => (v == null ? "—" : row.f(v))), best: bestOf(vals) }
  })
  const pairs: VersusShare["pairs"] = []
  let pairsEmpty = ""
  const o = inp.overlap
  if (o.s === "ok") {
    for (const p of o.pairs) {
      // 2.5.1 : journées « chat partagé probable » (avant le 12/12/2026) : même mention courte qu'à l'écran
      const sc = p.sharedChat ? [sharedChatText.days(p.sharedChat)] : []
      if (p.shared < SHARE_MIN_COMMON) pairs.push({ a: p.a, b: p.b, value: `moins de ${SHARE_MIN_COMMON}`, details: ["viewers actifs en commun par jour"], brief: ["en commun par jour"], kind: "low" }) // sous 10 : aucun nombre, même de journées
      else if (p.median > SHARED_CHAT_SHARE) pairs.push({ a: p.a, b: p.b, value: "chat partagé", details: ["plus de 80 % en commun par jour", ...sc], brief: ["plus de 80 % en commun par jour", ...(p.sharedChat ? [`dont ${p.sharedChat} journée${s(p.sharedChat)} probable${s(p.sharedChat)}`] : [])], kind: "shared" })
      else pairs.push({ a: p.a, b: p.b, value: pct(p.median, "max1"), details: [`${fmt(p.shared)} en commun par jour`, `médiane sur ${p.days} jours`, ...sc], brief: [`${fmt(p.shared)} en commun par jour sur ${p.days} jours`, ...sc], kind: p.fragile ? "fragile" : "ok" })
    }
    if (!pairs.length) pairsEmpty = overlapText.none
  } else pairsEmpty = o.s === "few" ? `Viewers actifs en commun : ${overlapText.notEnough(o.days)}` : "Viewers actifs en commun : non lus."
  const notes: string[] = [
    inp.exact ? "Viewers actifs : au moins un message aujourd’hui ; une personne compte une fois par chaîne. Viewers moyens : moyenne des relevés en live."
      : "Viewers actifs : au moins un message. Uniques estimés à ± 2,3 % ; une personne compte une fois par chaîne. Viewers moyens : moyenne des jours avec du live.",
  ]
  if (inp.exact) notes.push("Fidélité : pas calculée sur un seul jour.")
  else if (inp.stats.some((x) => x.sticky == null)) notes.push(`Fidélité non donnée sous ${inp.stickyMin} viewers actifs additionnés jour après jour.`)
  if (inp.overlapForced && o.s === "ok" && pairs.length) notes.push(`Viewers en commun : sur les ${o.days} dernières journées terminées, pas la période affichée.`)
  if (pairs.length) notes.push(`En commun par jour : viewers actifs de la plus petite des deux chaînes vus aussi chez l’autre, médiane des journées où les deux en ont au moins ${OVERLAP_MIN_ACTIVES} ; pas un total.`)
  if (pairs.some((p) => p.kind === "low")) notes.push(`Moins de ${SHARE_MIN_COMMON} viewers actifs en commun par jour : aucun chiffre donné.`)
  if (pairs.some((p) => p.kind === "shared")) notes.push("Chat partagé : plus de 80 % de viewers actifs en commun par jour (médiane, rapporté à la plus petite chaîne) ; la part n’est pas donnée.")
  if (pairs.some((p) => p.kind === "fragile")) notes.push("Chiffre fragile : moins de 20 viewers actifs en commun par jour.")
  if (o.s === "ok" && o.pairs.some((p) => p.sharedChat > 0)) notes.push(sharedChatText.image)
  if (o.s === "ok" && o.excluded) notes.push(overlapText.excluded(o.excluded))
  const plage = sharePlage(inp.from, inp.to)
  return {
    title,
    chip: inp.label || `${inp.days} jours`,
    context: inp.exact ? "Aujourd’hui, journée en cours, comptes exacts" : `${inp.covered} journée${s(inp.covered)} terminée${s(inp.covered)} agrégée${s(inp.covered)}${plage ? `, ${plage}` : ""}`,
    method: rows.some((r) => r.best.some(Boolean)) ? "La meilleure valeur de chaque ligne est surlignée." : "",
    cols: names.map((c) => ({ name: c, color: inp.colors[c] ?? "" })),
    rows,
    pairsTitle: "Viewers actifs en commun",
    pairsDetail: "par jour, deux à deux (médiane)",
    pairs, pairsEmpty, notes, stamp: shareStamp(now),
  }
}

/** Tous les textes de l'image du Comparateur (vérifiés par unsafeText avant le dessin). */
export const versusTexts = (v: VersusShare) => [v.title, v.chip, v.context, v.method, ...v.cols.map((c) => c.name), ...v.rows.flatMap((r) => [r.label, ...r.values]), v.pairsTitle, v.pairsDetail, ...v.pairs.flatMap((p) => [p.a, p.b, p.value, ...p.details, ...p.brief]), v.pairsEmpty, ...v.notes, v.stamp]
