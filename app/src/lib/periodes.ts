// Périodes du tableau de bord (2.20.0) : ce que couvre chaque source du détail, les chiffres tirés des résumés quotidiens et
// l'activité selon l'heure. Fonctions pures, sans import : legacy.js les lit par window.periodes (bridge.ts). Formules : CALCULS.md.

const HOUR = 3600000, TOL = 30 * 60000

/* ---------- étiquettes du détail ---------- */
export interface SourceStart {
  /** début demandé (ms) ; 0 : « Tout » */
  asked: number
  /** minuit de la première journée résumée (ms) ; 0 : aucun résumé connu */
  firstRoll: number
  /** premier instant couvert par la source (ms) ; 0 : rien de borné */
  start: number
  /** minuit d'aujourd'hui et d'hier (ms) */
  today: number
  yesterday: number
  /** date courte du début de la source (« 23 déc. ») */
  label: (t: number) => string
}
/** « » si la période demandée est couverte (à 30 min près), sinon ce que le détail couvre. Sans résumé plus ancien que la demande,
 *  la demande ne commence qu'à l'historique connu : « Tout » sans résumé n'a rien à signaler. */
export function sourceLabel({ asked, firstRoll, start, today, yesterday, label }: SourceStart): string {
  const from = Math.max(asked, firstRoll)
  if (!from || !start || start - from <= TOL) return ""
  if (start >= today) return "aujourd’hui seulement"
  if (start >= yesterday) return "hier et aujourd’hui"
  return `depuis le ${label(start)}`
}
/** Sources gardées un nombre fixe de jours (mots et clips 30, raids 60) : « » si la demande tient dans cette durée. */
export const horizonLabel = (asked: number, firstRoll: number, horizon: number, days: number) => {
  const from = Math.max(asked, firstRoll)
  return from && horizon - from > TOL ? `${days} derniers jours` : ""
}

/* ---------- activité selon l'heure ---------- */
export interface HourlyInput {
  mins: { t: number; m: number }[]
  /** fenêtre couverte par les minutes gardées, et maintenant */
  from: number
  now: number
  /** périodes d'écoute de la chaîne ; knownFrom : premier relevé d'écoute, toutes chaînes (0 : aucun relevé) */
  heard: { s: number; e: number }[]
  knownFrom: number
  /** heure de Paris (0 à 23) d'un instant */
  hourOf: (t: number) => number
}
/** Messages moyens par heure de la journée : chaque heure est divisée par le nombre de journées qui la couvrent entièrement et où la
 *  chaîne a été écoutée. L'heure en cours est écartée dès qu'une autre journée couvre la même heure ; sinon elle compte telle quelle.
 *  days : le nombre de journées retenues pour l'heure la mieux couverte. */
export function hourlyAverage({ mins, from, now, heard, knownFrom, hourOf }: HourlyInput): { v: number[]; n: number[]; days: number } {
  const sum = new Map<number, number>()
  for (const m of mins) { const k = Math.floor(m.t / HOUR); sum.set(k, (sum.get(k) ?? 0) + m.m) }
  const v = Array<number>(24).fill(0), n = Array<number>(24).fill(0)
  const listened = (a: number) => !knownFrom || a < knownFrom || heard.some((x) => x.s < a + HOUR && x.e > a)
  const add = (a: number) => { const h = hourOf(a); v[h] += sum.get(a / HOUR) ?? 0; n[h]++ }
  const first = Math.ceil(from / HOUR) * HOUR, cur = Math.floor(now / HOUR) * HOUR
  for (let a = first; a < cur; a += HOUR) if (listened(a)) add(a)
  // l'heure en cours, seulement si aucune autre journée ne couvre cette heure
  if (cur >= first && !n[hourOf(cur)] && listened(cur)) add(cur)
  return { v: v.map((x, h) => (n[h] ? x / n[h] : 0)), n, days: Math.max(0, ...n) }
}

/* ---------- chiffres des résumés quotidiens ---------- */
export interface RollRow {
  d: string; c: string
  total_messages: number | null; peak_viewers: number | null
  live_snaps: number | null; live_vsum: number | null; live_min: number | null; live_writers: number | null; live_msgs: number | null
  ev_sub: number | null; ev_gift: number | null; ev_bits: number | null; ev_first: number | null
}
/** La part du détail (aujourd'hui, et hier tant que la nuit ne l'a pas résumé), mêmes définitions que les résumés. */
export interface DetailPart {
  present: number; msgs: number; peak: number | null
  snaps: number; vsum: number; min: number; writers: number; liveMsgs: number
  sub: number; gift: number; bits: number; first: number
  /** messages par jour du détail */
  byDay: [string, number][]
}
/** Une chaîne sur la fenêtre : null = aucune journée résumée ne porte la valeur (jamais 0 à la place). from, dans live et ev : la
 *  première journée qui porte ces colonnes, parfois bien après la première résumée (elles ont été ajoutées plus tard). */
export interface RollChan {
  from: string; msgs: number; peak: number | null; activeDays: number
  live: { from: string; snaps: number; vsum: number; min: number; writers: number; msgs: number } | null
  ev: { from: string; sub: number; gift: number; bits: number; first: number } | null
  /** messages par journée, dans l'ordre : résumées, puis celles du détail */
  byDay: [string, number][]
}
/** Résumés d'une chaîne (journées d'avant detailFrom) plus la part du détail. null : aucune journée résumée pour elle. */
export function rollChannel(rows: RollRow[], detailFrom: string, detail: DetailPart): RollChan | null {
  const done = rows.filter((r) => r.d < detailFrom).sort((a, b) => a.d.localeCompare(b.d))
  if (!done.length) return null
  const num = (x: number | null) => Number(x) || 0
  const sum = (l: RollRow[], f: (r: RollRow) => number | null) => l.reduce((s, r) => s + num(f(r)), 0)
  const live = done.filter((r) => r.live_snaps != null), ev = done.filter((r) => r.ev_sub != null)
  const peak = Math.max(0, ...done.map((r) => num(r.peak_viewers)), detail.peak ?? 0)
  return {
    from: done[0].d,
    msgs: sum(done, (r) => r.total_messages) + detail.msgs,
    peak: peak > 0 ? peak : null,
    activeDays: done.length + detail.present,
    live: live.length ? {
      from: live[0].d,
      snaps: sum(live, (r) => r.live_snaps) + detail.snaps, vsum: sum(live, (r) => r.live_vsum) + detail.vsum,
      min: sum(live, (r) => r.live_min) + detail.min, writers: sum(live, (r) => r.live_writers) + detail.writers,
      msgs: sum(live, (r) => r.live_msgs) + detail.liveMsgs,
    } : null,
    ev: ev.length ? {
      from: ev[0].d,
      sub: sum(ev, (r) => r.ev_sub) + detail.sub, gift: sum(ev, (r) => r.ev_gift) + detail.gift,
      bits: sum(ev, (r) => r.ev_bits) + detail.bits, first: sum(ev, (r) => r.ev_first) + detail.first,
    } : null,
    byDay: [...done.map((r): [string, number] => [r.d, num(r.total_messages)]), ...[...detail.byDay].sort((a, b) => a[0].localeCompare(b[0]))],
  }
}

/* ---------- la nuit ---------- */
/** Change toutes les 10 min de 00:00 à 07:00 (heure de Paris), puis se fige jusqu'à minuit : les résumés de la veille arrivent
 *  pendant la nuit, une page restée ouverte doit les relire sans être rechargée. day : jour de Paris ; hour, minute : heure de Paris. */
export const nightTick = (day: string, hour: number, minute: number) => `${day}|${Math.min(42, Math.floor((hour * 60 + minute) / 10))}`

/* ---------- découpage des courbes et des barres (2.21.0) ----------
   Aujourd'hui heure par heure, 7 jours jour par jour, 30 jours semaine par semaine (du lundi au dimanche), 90 jours et Tout mois par
   mois (demande de l'utilisateur, 26/12). Un graphique découpé ainsi n'a plus d'axe en millisecondes : ses points sont à 0, 1, 2…, et
   LineSpec.pas dit ce que vaut chaque tranche. */
export type Pas = "heure" | "jour" | "semaine" | "mois"
/** Le pas de chaque période (boutons Période). */
export const PAS_DE: Record<string, Pas> = { today: "heure", "7d": "jour", "30d": "semaine", "90d": "mois", all: "mois" }
/** « par jour », « semaine par semaine »… */
export const PAS_DIT: Record<Pas, string> = { heure: "heure par heure", jour: "jour par jour", semaine: "semaine par semaine", mois: "mois par mois" }

/** Une tranche de l'axe. de, a : première et dernière journée, bornées à la fenêtre (« » pour une heure). */
export interface Tranche { k: string; de: string; a: string; court: string; long: string }

const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"]
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
const MOIS_C = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."]
const midi = (d: string) => new Date(d + "T12:00:00Z")
const plus = (d: string, n: number) => new Date(+midi(d) + n * 24 * HOUR).toISOString().slice(0, 10)
const num = (d: string) => { const n = +d.slice(8); return n === 1 ? "1er" : String(n) }
const mois = (d: string) => +d.slice(5, 7) - 1
/** « 22–28 déc. » ; « 29 nov.–5 déc. » ; « 26 déc. » pour une seule journée. */
const plage = (a: string, b: string) => (a === b ? `${num(a)} ${MOIS_C[mois(a)]}` : mois(a) === mois(b) ? `${+a.slice(8)}–${+b.slice(8)} ${MOIS_C[mois(b)]}` : `${+a.slice(8)} ${MOIS_C[mois(a)]}–${+b.slice(8)} ${MOIS_C[mois(b)]}`)
const duAu = (a: string, b: string) => (a === b ? `le ${num(a)} ${MOIS[mois(a)]}` : mois(a) === mois(b) ? `du ${num(a)} au ${num(b)} ${MOIS[mois(b)]}` : `du ${num(a)} ${MOIS[mois(a)]} au ${num(b)} ${MOIS[mois(b)]}`)

/** Les tranches de « from » à « to » compris (AAAA-MM-JJ). Une semaine va du lundi au dimanche ; la première et la dernière tranche sont
 *  coupées aux bornes, et leur étiquette le dit. */
export function tranches(pas: Exclude<Pas, "heure">, from: string, to: string): Tranche[] {
  const out: Tranche[] = []
  for (let d = from; d <= to;) {
    let fin = d
    if (pas === "semaine") fin = plus(d, (7 - midi(d).getUTCDay()) % 7)
    else if (pas === "mois") { const n = new Date(Date.UTC(+d.slice(0, 4), mois(d) + 1, 0, 12)); fin = n.toISOString().slice(0, 10) }
    const a = fin > to ? to : fin
    const nomJour = JOURS[midi(d).getUTCDay()], entier = pas === "mois" && d.endsWith("-01") && a === fin
    out.push(pas === "jour" ? { k: d, de: d, a, court: `${nomJour.slice(0, 3)}. ${+d.slice(8)}`, long: `${nomJour} ${num(d)} ${MOIS[mois(d)]}` }
      : pas === "semaine" ? { k: d, de: d, a, court: plage(d, a), long: `semaine ${duAu(d, a)}` }
      : { k: d.slice(0, 7), de: d, a, court: MOIS_C[mois(d)], long: `${MOIS[mois(d)]} ${d.slice(0, 4)}${entier ? "" : `, ${duAu(d, a)}`}` })
    d = plus(fin, 1)
  }
  return out
}
/** Les 30 derniers jours en quatre semaines qui se suivent et finissent aujourd'hui (8, 8, 7 et 7 jours) : les étapes de la carte des
 *  migrations (demande de l'utilisateur, 26/12). Les courbes et les barres gardent les semaines du calendrier (tranches). */
export function quatreSemaines(today: string): Tranche[] {
  let de = plus(today, -29)
  return [8, 8, 7, 7].map((n, i) => {
    const d = de, a = plus(d, n - 1)
    de = plus(a, 1)
    return { k: d, de: d, a, court: plage(d, a), long: `semaine ${i + 1} sur 4, ${duAu(d, a)}` }
  })
}
/** Les heures écoulées de la journée : n tranches, hourOf(i) : heure de Paris de la i-ième (un jour de changement d'heure en a 23 ou 25). */
export const tranchesHeures = (n: number, hourOf: (i: number) => number): Tranche[] =>
  Array.from({ length: n }, (_, i) => { const h = hourOf(i); return { k: String(i), de: "", a: "", court: `${h}h`, long: `de ${h}h à ${(h + 1) % 24}h` } })
/** Rang de la tranche d'une journée ; -1 : hors de l'axe. */
export const rangDe = (T: Tranche[], d: string) => T.findIndex((t) => t.de <= d && d <= t.a)

/** Une valeur par tranche, en moyenne par journée terminée : les tranches n'ont pas toutes la même longueur (semaine ou mois entamés,
 *  journée sans collecte), leurs cumuls ne se comparent pas. total : le cumul, aujourd'hui compris ; n : journées terminées comptées ;
 *  enCours : la tranche n'a que la journée d'aujourd'hui, montrée telle quelle. v null : rien de relevé. */
export interface ParJour { v: number | null; total: number; n: number; enCours: boolean }
/** vals : la valeur de chaque journée (aujourd'hui compris) ; jours : les journées résumées, celles sans valeur comptent pour zéro. */
export function moyennesParJour(T: Tranche[], vals: ReadonlyMap<string, number>, jours: Iterable<string>, today: string): ParJour[] {
  const out = T.map(() => ({ s: 0, jour: null as number | null, vu: 0, n: 0 }))
  for (const d of new Set(jours)) { const i = d < today ? rangDe(T, d) : -1; if (i >= 0) out[i].n++ }
  for (const [d, v] of vals) {
    const i = rangDe(T, d)
    if (i < 0) continue
    if (d >= today) out[i].jour = v
    else { out[i].s += v; out[i].vu++ }
  }
  return out.map((o) => {
    const total = o.s + (o.jour ?? 0)
    if (o.vu) return { v: o.s / Math.max(o.n, o.vu), total, n: Math.max(o.n, o.vu), enCours: false }
    return { v: o.jour, total, n: 0, enCours: o.jour != null }
  })
}
/** Une valeur par tranche, calculée sur toutes ses lignes à la fois (part, moyenne pondérée, maximum) ; null : aucune ligne. */
export function parTranche<R extends { d: string }>(T: Tranche[], rows: Iterable<R>, f: (rows: R[]) => number | null): (number | null)[] {
  const G = T.map((): R[] => [])
  for (const r of rows) { const i = rangDe(T, r.d); if (i >= 0) G[i].push(r) }
  return G.map((g) => (g.length ? f(g) : null))
}
