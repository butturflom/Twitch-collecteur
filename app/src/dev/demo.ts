// Mode démo, en développement seulement : http://localhost:5173/?demo
// Remplace les données de la vue d'ensemble par un jeu fictif, pour travailler le design sans vraie base.
// N'est jamais inclus dans le build (main.tsx ne l'importe que si import.meta.env.DEV).
import { VITRINE } from "@/lib/mode-vitrine"
import { PAS_DE, PAS_DIT, quatreSemaines, tranches, tranchesHeures } from "@/lib/periodes"
import { dayLbl } from "@/lib/time"
import type { PeriodInfo, ClipTabData, LiveRun, LiveToday, ChannelHistory, ChannelSticky, NetworkHistory, PeriodReach, LineSpec, RostersData, SettingsData, ChannelData, ChatData, FlowsData, GameData, OverlapData, OverviewData, StatusData, TopStreamerRow, InvestedCommunityRow, RaidExchanges, RaidPartner, RaidBilans, RaidBilanRow, RaidFactRows } from "@/legacy/bridge"

declare global { interface Window { renderOverview?: (q: unknown) => void; renderChannel?: (q: unknown) => void; renderChat?: (q: unknown) => void; renderClip?: (q: unknown) => void; renderGame?: (q: unknown) => void; renderSettings?: () => void; renderOverlap?: (q: unknown) => void; renderFlows?: (q: unknown) => void; renderRosters?: (q: unknown) => void; channelHistory?: (c: string, days: number) => Promise<ChannelHistory | null>; periodReach?: (chans: string[], days: number) => Promise<PeriodReach | null>; networkHistory?: (days: number) => Promise<NetworkHistory | null>; statusOf?: () => StatusData; periodInfo?: () => PeriodInfo } }

// Catalogue unique des chaînes fictives (thème « espace »), réutilisé partout : Carte, Audiences, Par chaîne, Vue d'ensemble, Rosters.
// Aucun nom ne désigne un vrai compte. Champs : login, couleur, nom affiché, groupe de la Carte, viewers en direct (null : hors ligne),
// jeu en cours, viewers moyens, followers.
type Chaine = { c: string; color: string; nom: string; grp: number; v: number | null; game: string; avg: number; fol: number }
const CAT: Chaine[] = [
  { c: "orbitale", color: "#3987e5", nom: "Orbitale", grp: 0, v: 14520, game: "Astro Tactique", avg: 13900, fol: 1030000 },
  { c: "perseide", color: "#d95926", nom: "Perséide", grp: 1, v: 6230, game: "Discussion", avg: 6100, fol: 512000 },
  { c: "cassiope", color: "#199e70", nom: "Cassiopée", grp: 2, v: null, game: "", avg: 9800, fol: 4120000 },
  { c: "novae", color: "#c98500", nom: "Novae", grp: 2, v: null, game: "", avg: 2232, fol: 188000 },
  { c: "ganymede", color: "#d55181", nom: "Ganymède", grp: 0, v: 21040, game: "Discussion", avg: 19800, fol: 2650000 },
  { c: "aldebar", color: "#0ca30c", nom: "Aldébar", grp: 0, v: 3120, game: "Arène Stellaire", avg: 2900, fol: 240000 },
  { c: "pulsar_fm", color: "#9085e9", nom: "Pulsar FM", grp: 0, v: 1840, game: "Astro Tactique", avg: 1700, fol: 96000 },
  { c: "quasar", color: "#e66767", nom: "Quasar", grp: 1, v: 9800, game: "Discussion", avg: 9100, fol: 870000 },
  { c: "zenith", color: "#8a8a93", nom: "Zénith", grp: 1, v: null, game: "", avg: 1250, fol: 64000 },
  { c: "borealis", color: "#8a8a93", nom: "Borealis", grp: 1, v: 900, game: "Arène Stellaire", avg: 820, fol: 41000 },
  { c: "lyrae", color: "#8a8a93", nom: "Lyrae", grp: 2, v: 4400, game: "Arène Stellaire", avg: 4300, fol: 380000 },
  { c: "helios", color: "#8a8a93", nom: "Hélios", grp: 2, v: null, game: "", avg: 2600, fol: 150000 },
]
const catOf = (c: string): Chaine => CAT.find((x) => x.c === c) ?? CAT[0]
/** Les quatre chaînes des tableaux saisis à la main (la suite du catalogue est complétée par calcul). */
const CH: [string, string][] = CAT.slice(0, 4).map((x) => [x.c, x.color])
/** Toutes les chaînes, pour les sélecteurs et les listes (Par chaîne, Chat, Clip). */
const ALL: [string, string][] = CAT.map((x) => [x.c, x.color])
/** Nombre à la française (espace insécable fine entre les milliers). */
const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR")
const MIN = 60000

/** La période choisie, et l'axe que l'ancien code lui donne (stepAxis) ; l'historique fictif remonte à HISTO jours, comme en base. */
const clePeriode = () => document.querySelector<HTMLButtonElement>("#period button.on")?.dataset.p ?? "today"
const HISTO = 34, JOURS_DE: Record<string, number> = { today: 1, "7d": 7, "30d": 30, "90d": 90, all: 366 }
function axeDemo(key = clePeriode()) {
  const unite = PAS_DE[key] ?? "jour"
  return { unite, T: unite === "heure" ? tranchesHeures(new Date().getHours() + 1, (i) => i) : tranches(unite, dayStr(Math.min(HISTO, (JOURS_DE[key] ?? 7) - 1)), dayStr(0)) }
}
/** Un graphique au pas de la période (stepSpec, legacy.js). heure, jour : ordre de grandeur d'une tranche d'une heure, ou d'une journée ;
 *  note : ce que dit l'étiquette d'une valeur (n : journées de la tranche) ; vides : rangs sans valeur, en partant de la fin. */
function auPas(S: { name: string; c?: string; color: string; heure: number; jour: number; note?: (v: number, n: number) => string }[], o: Partial<LineSpec> = {}, vides: number[] = []): LineSpec {
  const { unite, T } = axeDemo(), n = (t: (typeof T)[number]) => (t.de ? Math.round((Date.parse(t.a) - Date.parse(t.de)) / 86400000) + 1 : 1)
  return {
    series: S.map((s, k) => {
      const v = T.map((_, i) => (vides.includes(T.length - 1 - i) ? null : (unite === "heure" ? s.heure : s.jour) * (1 + 0.22 * Math.sin(i * 1.3 + k * 2) + 0.1 * Math.sin(i * 3.1 + k)) * (unite === "jour" && i === T.length - 1 ? 0.6 : 1)))
      return { name: s.name, c: s.c ?? "", color: s.color, pts: v.map((x, i): [number, number | null] => [i, x]), notes: v.map((x, i) => (x == null ? "" : s.note?.(x, n(T[i])) ?? "")) }
    }),
    unit: "", pct: false, yFloor: 0, gaps: [], height: 190, pas: { unite, T: T.map((t) => ({ court: t.court, long: t.long, vide: "" })) }, ...o,
  }
}

// bandeau des raids ; ?demo&raidsbande=2 : deux raids (pas de défilement), =0 : aucun (pas de bandeau), =anciens : aucun aujourd'hui
function tickerDemo(): OverviewData["raids"] {
  const m = new URLSearchParams(location.search).get("raidsbande")
  const who = (c: string, color: string) => ({ c, color, img: "" })
  const from = (name: string, color: string) => ({ ...who(name.toLowerCase(), color), name })
  const rows = [
    { t: 1, from: from("Ganymede", "#d55181"), to: who("orbitale", "#3987e5"), n: 4120, ago: "12 min" },
    { t: 2, from: from("Aldebar", "#0ca30c"), to: who("perseide", "#d95926"), n: 980, ago: "48 min" },
    { t: 3, from: from("Pulsar_FM", "#9085e9"), to: who("cassiope", "#199e70"), n: 312, ago: "2 h 05" },
    { t: 4, from: null, to: who("novae", "#c98500"), n: 87, ago: "3 h 40" },
    { t: 5, from: from("Magellan", "#8a8a93"), to: who("orbitale", "#3987e5"), n: 640, ago: "5 h 12" },
  ]
  return { older: m === "anciens", rows: m === "anciens" ? rows : rows.slice(0, m == null ? 5 : Number(m)) }
}

// Direct fictif : [chaîne, couleur, jeu, viewers, viewers il y a 30 min (null : en live depuis moins de 30 min), msg/min, actifs sur 10 min]
// Les chaînes en direct sont celles du catalogue qui ont des viewers : mêmes chaînes et mêmes chiffres que la Carte et Par chaîne.
const LIVE_EXTRA: Record<string, [number | null, number, number]> = { // login : [viewers il y a 30 min, msg/min, actifs sur 10 min]
  ganymede: [19500, 520, 1900], orbitale: [13100, 412, 1240], quasar: [8400, 230, 820], perseide: [4800, 288, 900],
  lyrae: [4600, 120, 450], aldebar: [2300, 141, 520], pulsar_fm: [null, 61, 170], borealis: [610, 29, 80],
}
const LIVE: [string, string, string, number, number | null, number, number][] = CAT.filter((x) => x.v != null)
  .map((x): [string, string, string, number, number | null, number, number] => [x.c, x.color, x.game, x.v!, LIVE_EXTRA[x.c][0], LIVE_EXTRA[x.c][1], LIVE_EXTRA[x.c][2]])
  .sort((a, b) => b[3] - a[3])
const FOLLOWED = CAT.length

// « En ce moment ». &direct=vide : aucune chaîne en live ; =calme : personne ne monte ; =debut : moins de 30 min de relevés ;
// =vieux : relevé trop vieux ; =arret : collecteur hors ligne ; =local : écoute à l'arrêt ; =noapi ; =chargement
function liveDemo(): OverviewData["now"] {
  const m = new URLSearchParams(location.search).get("direct")
  const now = Date.now()
  const who = (c: string, color: string) => ({ c, color, img: "" })
  const base: OverviewData["now"] = { state: "ok", mode: "cloud", at: now - 40000, seen: now - 20000, followed: FOLLOWED, live: 0, games: [], rising: [], eligible: 0, young: 0, history: true }
  if (m === "vide") return base
  if (m === "vieux") return { ...base, state: "stale", at: now - 47 * MIN }
  if (m === "arret") return { ...base, state: "off", at: now - 3 * 3600e3, seen: now - 3 * 3600e3 }
  if (m === "local") return { ...base, state: "off", mode: "local", at: null, seen: null }
  if (m === "noapi") return { ...base, state: "noapi", at: null }
  if (m === "chargement") return { ...base, state: "loading", at: null }
  const games = [...new Set(LIVE.map((x) => x[2]))].map((g) => {
    const l = LIVE.filter((x) => x[2] === g).sort((a, b) => b[3] - a[3])
    return { g, chans: l.slice(0, 4).map((x) => who(x[0], x[1])), n: l.length, viewers: l.reduce((s, x) => s + x[3], 0), wrote: l.reduce((s, x) => s + x[6], 0) }
  }).sort((a, b) => b.viewers - a.viewers)
  const old = LIVE.filter((x) => x[4] != null)
  const rising = old.filter((x) => x[3] > x[4]!).map(([c, color, game, v, v30, mpm]) => ({ ...who(c, color), game, v, v30: v30!, gain: v - v30!, rate: v / v30! - 1, mpm, raidAt: c === "aldebar" ? now - 18 * MIN : null })).sort((a, b) => b.rate - a.rate)
  const d = { ...base, live: LIVE.length, games, rising, eligible: old.length, young: LIVE.length - old.length }
  if (m === "calme") return { ...d, rising: [] }
  if (m === "debut") return { ...d, rising: [], eligible: 0, history: false }
  return d
}

// Comme en base, sur 7 jours, 30 jours et Tout, le détail ne garde que quelques jours : les blocs au résumé quotidien remontent plus
// loin. &histo=non : pas de résumés, tout vient du détail.
const DETAIL_DAYS = 3
const demoRollups = (key: string) => key !== "today" && new URLSearchParams(location.search).get("histo") !== "non"
/** Étiquette d'un bloc tiré des résumés : « » tant que l'historique fictif (HISTO jours) couvre la période. */
const demoSince = (key: string) => ((JOURS_DE[key] ?? 7) > HISTO + 1 ? `depuis le ${new Date(Date.now() - HISTO * 86400000).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}` : "")

// Activité de la période choisie et journée en cours. &activite=partiel : relevés détaillés plus courts encore, avec un trou d'écoute
// (voir avec « 7 jours ») ; =sansapi : pas de viewers ; =vide : aucun relevé (comptes à 0, comme les envoie l'ancien code) ;
// =zero : des relevés, mais personne n'a écrit (de vrais zéros)
function activityDemo(): Pick<OverviewData, "activity" | "today"> {
  const m = new URLSearchParams(location.search).get("activite")
  const key = document.querySelector<HTMLButtonElement>("#period button.on")?.dataset.p ?? "today"
  const now = Date.now(), midnight = new Date().setHours(0, 0, 0, 0)
  const asked = key === "all" ? null : JOURS_DE[key] ?? null
  const short = demoRollups(key)
  const from = m === "partiel" ? (key === "today" ? midnight + 14 * 3600e3 : midnight - 86400000) : midnight - ((short ? DETAIL_DAYS : asked ?? 5) - 1) * 86400000
  const direct = new URLSearchParams(location.search).get("direct")
  const activity: OverviewData["activity"] = {
    from, to: now, partial: m === "partiel" || short, rolled: short, asked, peak: key === "today" ? 48300 : 66400, peakAt: Math.max(midnight, now - 26 * MIN),
    lived: 9, followed: FOLLOWED, liveNow: direct === "arret" || direct === "vieux" ? null : direct === "vide" ? 0 : LIVE.length, gapMs: m === "partiel" ? 95 * MIN : 0,
  }
  const today: OverviewData["today"] = { d: dayStr(0), at: now, peak: 48300, peakAt: Math.max(midnight, now - 26 * MIN), actives: 18432, msgs: 246118, chans: 12 }
  if (m === "sansapi") return { activity: { ...activity, peak: null, peakAt: null, lived: null, liveNow: null }, today: { ...today, peak: null, peakAt: null } }
  if (m === "vide") return { activity: { ...activity, from: null, to: null, peak: null, peakAt: null, lived: null, liveNow: null }, today: { ...today, peak: null, peakAt: null, actives: null, msgs: null, chans: null } }
  return { activity, today }
}

/** &activite=vide ou =zero : les comptes du chat à zéro, comme les envoie l'ancien code. */
function chatZero(d: OverviewData): OverviewData {
  const m = new URLSearchParams(location.search).get("activite")
  if (m !== "vide" && m !== "zero") return d
  return {
    ...d,
    kpis: d.kpis.map((k) => ({ label: k.label, value: "0", hint: k.label.startsWith("Actifs dans") ? "" : k.hint })),
    heures: d.heures?.map((h) => (m === "vide" ? { ...h, peak: null, msgs: null, actives: null, chans: null } : { ...h, msgs: 0, actives: 0, chans: 0 })),
    deux: d.deux && { n: null, base: null, label: "" },
    channels: d.channels.map((ch) => ({ ...ch, uniq: 0, msgs: 0, ...(m === "vide" ? { peak: null, recent: null, wrote: null } : {}) })),
  }
}

/** « Aujourd'hui » heure par heure (hoursData, legacy.js) : les heures écoulées, le soir plus chargé que le matin. */
function heuresDemo(): OverviewData["heures"] {
  const n = new Date().getHours() + 1, poids = (h: number) => 0.25 + Math.max(0, Math.sin(((h - 6) / 24) * 2 * Math.PI)) + (h < 2 ? 0.6 : 0)
  const T = tranchesHeures(n, (i) => i), total = T.reduce((s, _, i) => s + poids(i), 0)
  return T.map((t, i) => ({ k: t.k, court: t.court, long: t.long, deaf: false, peak: Math.round(48300 * Math.min(1, 0.2 + poids(i) * 0.6)),
    msgs: Math.round((246118 * poids(i)) / total), actives: Math.round((18432 * poids(i)) / total), chans: Math.min(FOLLOWED, 4 + (i % 7)) }))
}

function demo(): OverviewData {
  const key = clePeriode(), auj = key === "today", pas = axeDemo().unite
  const who = (c: string, color: string) => ({ c, color, img: "" })
  // les graphiques de Trafic, au pas de la période (volumeCharts, legacy.js)
  const chart = (heure: number, jour: number, note: (v: number, n: number) => string) =>
    auPas(CH.map(([c, color], i) => ({ name: c, c, color, heure: (heure * (4 - i)) / 4, jour: (jour * (4 - i)) / 4, note })), {}, auj ? [] : pas === "jour" ? [2] : [])
  return {
    ...activityDemo(),
    now: liveDemo(),
    kpis: [
      { label: "Viewers actifs uniques", value: "18 432", hint: "ont écrit au moins un message" },
      { label: "Actifs dans 2 chats ou plus", value: "3 271", hint: "17,7 % du total", part: 0.177 },
      { label: "Messages", value: "246 118", hint: "au total", trendLabel: `messages, ${PAS_DIT[pas]}`, trend: [12, 18, 15, 22, 30, 41, 38, 52, 47, 61, 58, 72] },
      { label: "Abonnements et subs offerts", value: "1 284", hint: "annoncés dans le chat" },
    ],
    raids: tickerDemo(),
    // abonnements des résumés quotidiens (7 jours, 30 jours, Tout)
    roll: { subs: 8420, dates: "des résumés quotidiens" },
    heures: auj ? heuresDemo() : null,
    // « Actifs dans 2 chats ou plus » des résumés ; &histo=non : pas de résumés
    deux: demoRollups(key) ? { n: 3271, base: 19870, label: key === "7d" ? "" : "depuis le " + dayLbl(Date.now() - 20 * 86400000).replace(/^\S+ /, "") } : null,
    volLabel: "",
    channels: [
      { ...who("orbitale", "#3987e5"), langs: ["fr"], live: true, game: "Astro Tactique", title: "Astro Tactique avec la commu", viewers: 14520, uniq: 6210, peak: 16204, msgs: 98432, recent: 412.6, wrote: 0.214 },
      { ...who("perseide", "#d95926"), langs: ["fr"], live: true, game: "Discussion", title: "On parle de tout", viewers: 6230, uniq: 4120, peak: 8300, msgs: 71204, recent: 288.2, wrote: 0.383 },
      { ...who("cassiope", "#199e70"), langs: ["fr"], live: false, game: "", title: "", viewers: null, uniq: 5870, peak: 12100, msgs: 52310, recent: 0, wrote: null },
      { ...who("novae", "#c98500"), langs: ["fr", "en"], live: false, game: "", title: "", viewers: null, uniq: 2232, peak: 3100, msgs: 24172, recent: null, wrote: null },
      { ...who("zenith", "#8a8a93"), langs: ["fr"], live: false, game: "", title: "", viewers: null, uniq: 1180, peak: 1500, msgs: 9210, recent: null, wrote: null },
      { ...who("helios", "#8a8a93"), langs: ["fr"], live: false, game: "", title: "", viewers: null, uniq: 2410, peak: 3300, msgs: 18840, recent: 0, wrote: null },
      // les autres chaînes du direct fictif, pour que les cartes et « En ce moment » disent la même chose
      ...LIVE.filter(([c]) => c !== "orbitale" && c !== "perseide").map(([c, color, game, viewers, , mpm, w]) => ({ ...who(c, color), langs: ["fr"], live: true, game, title: "", viewers, uniq: w * 3, peak: Math.round(viewers * 1.12), msgs: mpm * 90, recent: mpm, wrote: 0.18 })),
    ].sort((a, b) => Number(b.live) - Number(a.live) || (b.viewers ?? 0) - (a.viewers ?? 0)),
    hasApi: true,
    part: [
      { ...who("orbitale", "#3987e5"), limited: "mode lent 3 s", avgV: 13900, perMin: 0.031, msgK: 29.6, uniq: 0.45, react: 0.55, inter: 0.12 },
      { ...who("cassiope", "#199e70"), limited: "", avgV: 9800, perMin: 0.024, msgK: 22.1, uniq: 0.6, react: 0.48, inter: 0.09 },
      { ...who("perseide", "#d95926"), limited: "", avgV: 6100, perMin: 0.072, msgK: 47.2, uniq: 0.67, react: 0.41, inter: 0.22 },
    ],
    followers: [
      { ...who("cassiope", "#199e70"), fol: 4120000, avgV: 9800, grow: 812 },
      { ...who("orbitale", "#3987e5"), fol: 1030000, avgV: 13900, grow: 1450 },
      { ...who("perseide", "#d95926"), fol: 512000, avgV: 6100, grow: null },
    ],
    brand: [{ ...who("orbitale", "#3987e5"), with: { msgK: 24.1, perMin: 0.026 }, without: { msgK: 31.4, perMin: 0.034 } }],
    mod: {
      noDel: false,
      rows: [
        { ...who("perseide", "#d95926"), limited: "", ban: 12, to: 148, clr: 1, del: 402, rate: 2.25, drate: 5.65 },
        { ...who("orbitale", "#3987e5"), limited: "mode lent 3 s", ban: 4, to: 61, clr: 0, del: 133, rate: 0.66, drate: 1.35 },
        { ...who("cassiope", "#199e70"), limited: "", ban: 1, to: 9, clr: 0, del: 20, rate: null, drate: null },
      ],
    },
    msgChart: chart(3200, 61000, (v, n) => (n > 1 ? `${fmt(v * n)} au total` : "")),
    viewerChart: chart(12600, 12100, (v) => `jusqu’à ${fmt(v * 1.3)}`),
    chartOf: { shown: 4, total: FOLLOWED },
    // croissance des followers : novae a une petite base (60 followers au départ, +179 000 % sans le seuil) et doit afficher « — »
    topStreamers: [
      { ...who("orbitale", "#3987e5"), viewers: 13900, peakViewers: 16204, hours: 21.5, growth: 0.4, growthBase: 1030000, activeDays: 3 },
      { ...who("cassiope", "#199e70"), viewers: 9800, peakViewers: 12100, hours: 14.2, growth: 0.1, growthBase: 4120000, activeDays: 3 },
      { ...who("perseide", "#d95926"), viewers: 6100, peakViewers: 8300, hours: 17.8, growth: 1.9, growthBase: 512000, activeDays: 3 },
      { ...who("novae", "#c98500"), viewers: 2232, peakViewers: 3100, hours: 6.1, growth: 179000, growthBase: 60, activeDays: 2 },
    ] as TopStreamerRow[],
    investedCommunities: [
      { ...who("novae", "#c98500"), viewers: 2232, perMin: 0.031, msgK: 48.2, subs: 96, subsK: 43, bits: 1200, raidsReceived: 1, raidsViewers: 4120 },
      { ...who("perseide", "#d95926"), viewers: 6100, perMin: 0.018, msgK: 27.5, subs: 210, subsK: 34.4, bits: 5400, raidsReceived: 2, raidsViewers: 980 },
      { ...who("orbitale", "#3987e5"), viewers: 13900, perMin: 0.007, msgK: 11.3, subs: 402, subsK: 28.9, bits: 9100, raidsReceived: 0, raidsViewers: 0 },
    ] as InvestedCommunityRow[],
  }
}

// ?demo&beaucoup : 30 chaînes, pour voir la page à grande échelle (cartes et tableaux repliés, note des graphiques)
const MANY = 30
function many(d: OverviewData): OverviewData {
  if (!new URLSearchParams(location.search).has("beaucoup")) return d
  const who = (c: string, color: string) => ({ c, color, img: "" })
  const hue = (i: number) => `hsl(${(i * 47) % 360} 70% 60%)`
  const extra = (i: number) => who(`chaine${String(i).padStart(2, "0")}`, hue(i))
  const pad = <T,>(rows: T[], make: (i: number) => T) => [...rows, ...Array.from({ length: MANY - rows.length }, (_, k) => make(rows.length + k))]
  return {
    ...d,
    channels: pad(d.channels, (i) => ({ ...extra(i), langs: ["fr"], live: false, game: "", title: "", viewers: null, peak: 900 - i * 7, uniq: 3000 - i * 80, msgs: 20000 - i * 500, recent: null, wrote: null })),
    part: pad(d.part ?? [], (i) => ({ ...extra(i), limited: "", avgV: 4000 - i * 100, perMin: 0.03 - i * 0.0008, msgK: 20 - i * 0.5, uniq: 0.5, react: 0.4, inter: 0.1 })),
    followers: pad(d.followers, (i) => ({ ...extra(i), fol: 300000 - i * 8000, avgV: 3000 - i * 80, grow: 120 - i * 3 })),
    chartOf: { shown: 8, total: MANY },
  }
}

// « Live du jour » (Par chaîne). &live=encours|termine|plusieurs|veille|debut|fin|aucun|jamais|sansreleve (par défaut : en cours pour les
// chaînes en live, terminé pour les autres). &lives=non : fonction SQL absente ; =local : mode local, pas d'historique ; =vide : rien d'autre.
const demoHm = (t: number) => new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }).replace(":", "h")
const demoDay = (t: number) => new Date(t).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })
/** Date complète à la française, calculée d'après le jour : « jeu. 10 déc. 20h15 ». */
const demoStamp = (t: number) => `${demoDay(t)} ${demoHm(t)}`
function demoWhen(t: number) {
  const k = new Date(t).toDateString()
  return k === new Date().toDateString() ? demoHm(t) : k === new Date(Date.now() - 86400000).toDateString() ? `hier ${demoHm(t)}` : `${demoDay(t)} ${demoHm(t)}`
}
/** Échelle des pics de viewers d'un live, réglée par la chaîne affichée (orbitale = 1) : le pic ne doit jamais être sous les viewers du moment. */
let echelle = 1
function runDemo(s: number, minutes: number, o: { ongoing?: boolean; startKnown?: boolean; endKnown?: boolean; peak?: number; games?: [string, number | null][] } = {}): LiveRun {
  const e = s + minutes * MIN, ongoing = !!o.ongoing, peak = Math.round((o.peak ?? 16204) * echelle)
  const startKnown = o.startKnown ?? true, endKnown = ongoing ? false : o.endKnown ?? true
  return {
    s, e, day: demoDay(s), start: demoWhen(s), end: demoWhen(e), startH: demoHm(s),
    endH: demoHm(e) + (new Date(e).toDateString() !== new Date(s).toDateString() ? " (le lendemain)" : ""),
    startKnown, endKnown, ongoing,
    dur: minutes < 1 ? "" : minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`,
    peak, peakAt: demoWhen(s + Math.round(minutes * 0.7) * MIN), avg: Math.round(peak * 0.84), min: minutes > 10 ? Math.round(peak * 0.61) : null,
    games: (o.games ?? [["Astro Tactique", Math.round(minutes * 0.75) / 60], ["Discussion", Math.round(minutes * 0.25) / 60]]).map(([g, hours]) => ({ g, hours })),
  }
}
const liveParam = () => new URLSearchParams(location.search).get("live")
function liveDayDemo(mode: string): LiveToday {
  const now = Date.now(), ago = (m: number) => now - m * MIN, midnight = new Date().setHours(0, 0, 0, 0)
  const older = () => runDemo(midnight - 26 * 3600e3, 232, { peak: 13480 })
  const base: LiveToday = { today: [], total: null, last: null, noData: false, cloud: new URLSearchParams(location.search).get("lives") !== "local", twitchStart: "" }
  const one = (r: LiveRun) => ({ ...base, today: [r], twitchStart: r.ongoing ? demoWhen(r.s - (r.startKnown ? MIN : 95 * MIN)) : "" })
  if (mode === "encours") return one(runDemo(ago(164), 162, { ongoing: true }))
  if (mode === "termine") return one(runDemo(ago(330), 262))
  if (mode === "veille") { const s = midnight - 110 * MIN; return one(runDemo(s, Math.min(212, Math.round((now - s) / MIN) - 1))) } // commencé hier, fini cette nuit
  if (mode === "debut") return one(runDemo(ago(96), 94, { ongoing: true, startKnown: false }))
  if (mode === "fin") return one(runDemo(ago(400), 188, { endKnown: false }))
  if (mode === "plusieurs") {
    const today = [runDemo(ago(74), 72, { ongoing: true }), runDemo(ago(190), 6, { peak: 4210, games: [["Discussion", 0.1]] }), runDemo(ago(520), 228, { peak: 12950, games: [["Tir Orbital", 2.9], ["Discussion", 0.9]] })]
    return { ...base, today, total: { peak: Math.round(16204 * echelle), avg: Math.round(11980 * echelle) }, twitchStart: demoWhen(today[0].s - MIN) }
  }
  if (mode === "jamais") return base
  return { ...base, last: older(), noData: mode === "sansreleve" }
}
function livesDemo(c: string): LiveRun[] | null {
  const m = new URLSearchParams(location.search).get("lives")
  if (m === "non") return null
  echelle = catOf(c).avg / 13900
  const mode = liveParam() ?? (catOf(c).v != null ? "encours" : "termine")
  if (mode === "jamais") return []
  const d = liveDayDemo(mode), midnight = new Date().setHours(0, 0, 0, 0)
  // la base connaît aussi les lives déjà affichés au-dessus (ici décalés d'une minute) : ils ne doivent pas être répétés
  const same = [...d.today, ...(d.last ? [d.last] : [])].map((r) => ({ ...r, s: r.s + MIN, games: r.games.map((g) => ({ g: g.g, hours: null })) }))
  if (m === "vide") return same
  const past = Array.from({ length: 14 }, (_, k) => runDemo(midnight - (k * 2 + 3) * 86400000 + (18 * 60 + ((k * 17) % 50)) * MIN, 150 + ((k * 43) % 170), {
    peak: 9800 + ((k * 1373) % 6200), startKnown: k !== 2, endKnown: k !== 4,
    games: k % 3 ? [["Astro Tactique", null]] : [["Discussion", null], ["Arène Stellaire", null]],
  }))
  return [...same, ...past]
}

function channelDemo(c: string): ChannelData {
  const cat = catOf(c), color = cat.color
  const f = echelle = cat.avg / 13900 // échelle de la chaîne par rapport à orbitale, dont les chiffres ci-dessous sont la référence
  const now = Date.now()
  const day = liveDayDemo(liveParam() ?? (cat.v != null ? "encours" : "termine"))
  const live = !!day.today[0]?.ongoing
  const inLive = window.periodInfo?.().key === "today"
  // résumés (hors « Aujourd'hui », &histo=non) : communs « le même jour », trajets et jeux sur toute la période
  const key = clePeriode(), roll = demoRollups(key), nJours = Math.min(HISTO, (JOURS_DE[key] ?? 7) - 1)
  const who = (x: string, col: string) => ({ c: x, color: col, img: "" })
  // voisines : les chaînes du même groupe de la Carte d'abord
  const near = CAT.filter((x) => x.c !== c).sort((a, b) => Number(b.grp === cat.grp) - Number(a.grp === cat.grp))
  const hours = Array.from({ length: 24 }, (_, h) => ({ k: h + "h", lbl: `${h}h – ${h + 1}h`, v: inLive ? (h >= new Date(day.today[0]?.s ?? now).getHours() && h <= new Date().getHours() ? Math.round(14500 * f * (1 + 0.25 * Math.sin(h * 1.7))) : 0) : Math.round(21000 * f * Math.max(0, Math.sin((h - 13) / 3.6))) }))
  // « Recommandations de raid » : &reco=peu (en direct, pas assez de données), =vide (aucune cible), =sansapi (bloc seul, sans API)
  const reco = new URLSearchParams(location.search).get("reco")
  // rang dans « Communautés investies » : &rang=non (chaîne non classée)
  const rang = new URLSearchParams(location.search).get("rang")
  const rank = rang === "non" ? "non classée : moins de 10 minutes de live, moins de 50 viewers en moyenne" : "3e sur 42 chaînes classées"
  return {
    ch: { ...who(c, color), langs: ["fr"], live, game: live ? cat.game : "", title: live ? `${cat.game} avec la commu, on vise le sommet` : "", viewers: live ? cat.v : null, since: live ? "18h02" : "" },
    list: CAT.map((x) => ({ ...who(x.c, x.color), live: x.v != null })),
    live: day, gamesInLive: inLive,
    main: [
      { label: "Viewers actifs uniques", value: fmt(6210 * f) },
      { label: "Messages", value: fmt(98432 * f), hint: (245.5 * f).toFixed(1).replace(".", ",") + " msg/min sur les minutes avec message", trendLabel: "courbe par heure", trend: [8, 12, 9, 14, 22, 31, 27, 35, 41, 38, 46, 52] },
      ...(inLive ? [] : [{ label: "Viewers max", value: fmt(16204 * f), hint: "moyenne : " + fmt(cat.avg) }]),
      { label: "Écrivent chaque minute", value: "3,1 %", hint: "17,7 msg/min pour 1\u00a0000 viewers · " + rank },
      { label: "Followers", value: fmt(cat.fol), hint: "1,3 % en moyenne devant le live" },
    ],
    more: [
      { label: "Interactions", value: "12 %", hint: "55 % de réactions · détail dans Chat", src: "textes" as const },
      { label: "Reviennent le lendemain", value: "38 %", hint: "part des viewers actifs d’une journée qui réécrivent sur la chaîne le lendemain", ...(roll ? { depuis: "" } : { src: "pres" as const }) },
      { label: "Messages du top 10 %", value: "47 %", hint: "messages écrits par les 10 % qui écrivent le plus, chaque jour", ...(roll ? { depuis: "" } : { src: "pres" as const }) },
      { label: "Premiers messages", value: "812", hint: "nouveaux venus dans le chat" },
      { label: "Abonnements", value: "642", hint: "dont 230 offerts" },
      { label: "Bits", value: fmt(48200 * f) },
      { label: "Raids reçus", value: "3", hint: fmt(4120 * f) + " viewers apportés" },
      { label: "Bans et timeouts", value: "65", hint: "4 bans · 61 timeouts" },
      { label: "Messages supprimés", value: "133", hint: "par un modérateur ou un bot" },
      { label: "Pub déclarée", value: "Non", hint: "mode lent 3 s" },
    ],
    hasApi: reco !== "sansapi",
    // &also=petit : petite chaîne (6 viewers actifs), un viewer sur 6 = 17 % : le pourcentage ne doit pas s'afficher
    ...(new URLSearchParams(location.search).get("also") === "petit"
      ? { alsoBase: 6, also: near.slice(0, 3).map((x, k) => ({ ...who(x.c, x.color), share: [2 / 6, 1 / 6, 1 / 6][k], n: [2, 1, 1][k] })) }
      : { alsoBase: Math.round(6210 * f) * (roll ? nJours : 1), also: near.slice(0, 8).map((x, k) => { const share = [0.21, 0.13, 0.12, 0.102, 0.064, 0.05, 0.031, 0.012][k], n = Math.round(6210 * f * share); return { ...who(x.c, x.color), share, n: n * (roll ? nJours : 1), perDay: roll ? n : undefined } }) }),
    ...(roll ? { alsoDays: nJours, alsoLabel: "", gamesLabel: "", raidsLabel: "", hourLabel: "" } : {}),
    games: [{ g: "Astro Tactique", hours: 21.5 }, { g: "Discussion", hours: 8.2 }, { g: "Arène Stellaire", hours: 3.1 }],
    raids: reco === "vide" ? [] : live && reco !== "peu" && reco !== "sansapi" ? [
      { to: who(near[0].c, near[0].color), name: near[0].c, live: near[0].v != null, score: 87, viewers: Math.round(1304 * f), share: 21, organicAB: Math.round(612 * f) },
      { to: who(near[1].c, near[1].color), name: near[1].c, live: near[1].v != null, score: 64, viewers: Math.round(745 * f), share: 12, organicAB: Math.round(288 * f) },
      { to: who(near[2].c, near[2].color), name: near[2].c, live: near[2].v != null, score: 42, viewers: Math.round(310 * f), share: 5, organicAB: Math.round(92 * f) },
    ] : null,
    raidsKey: "demo",
    hourDays: inLive ? 0 : nJours,
    bars: barsDemo(f, cat.avg, inLive ? new Date().getHours() + 1 : 0),
    hist: {
      pas: inLive ? "jour" : PAS_DE[key] ?? "jour", days: inLive ? 6 : (JOURS_DE[key] ?? 7) - 1, d0: dayStr(inLive ? 6 : (JOURS_DE[key] ?? 7) - 1), auj: inLive,
      dit: inLive || key === "7d" ? "les 7 derniers jours" : key === "all" ? "depuis le début du suivi" : `les ${JOURS_DE[key] ?? 7} derniers jours`,
      jours: [{ d: dayStr(0), chatters: Math.round(2900 * f), msgs: Math.round(30000 * f), peak: Math.round(15800 * f), snaps: 120, vsum: Math.round(cat.avg * 120) }],
      passes: null,
    },
    msgChart: auPas([{ name: c, c, color, heure: 14400 * f, jour: 98432 * f, note: (v, n) => (n > 1 ? `${fmt(v * n)} au total` : "") }], { unit: " messages" }, inLive ? [] : [2]),
    viewerChart: auPas([{ name: c, c, color, heure: 12600 * f, jour: 12100 * f, note: (v) => `jusqu’à ${fmt(v * 1.3)}` }], { unit: " viewers" }, inLive ? [] : [2]),
    hourChart: { items: hours, color, unit: inLive ? " messages" : " messages par jour" },
  }
}

/** Mini-barres des indicateurs de Par chaîne, au pas de la période (chanBars, legacy.js). heures : rang de l'heure en cours + 1 sur « Aujourd'hui ». */
function barsDemo(f: number, avg: number, heures: number): ChannelData["bars"] {
  const { T } = axeDemo(), n = heures || T.length
  const col = (i: number, v: number) => ({ d: T[i]?.de || String(i), nom: T[i]?.long ?? "", v: Math.round(v * (1 + 0.2 * Math.sin(i * 1.7))), today: i === n - 1 && (!!heures || T[i]?.de === dayStr(0)) })
  return { pics: Array.from({ length: n }, (_, i) => col(i, avg * 1.15)), actifs: Array.from({ length: n }, (_, i) => col(i, heures ? 300 * f : 2700 * f)) }
}

// « Échanges de raids » (Par chaîne). &echanges=vide (aucun pour la chaîne), =base (aucun raid lu), =recus ou =envoyes (un seul sens),
// =non (sans base), =erreur, =lent (réponse après 4 s)
async function raidExchangesDemo(c: string): Promise<RaidExchanges | null> {
  const m = new URLSearchParams(location.search).get("echanges")
  if (m === "lent") await new Promise((r) => setTimeout(r, 4000))
  if (m === "non") return null
  if (m === "erreur") throw new Error("Supabase 500 (démo)")
  const h = 3600e3, now = Date.now()
  if (m === "base") return { since: 0, received: [], sent: [] }
  const followed = ALL.filter(([x]) => x !== c)
  const mk = (x: string, color: string, raids: number, viewers: number, back: number, isFollowed: boolean, both = false): RaidPartner =>
    ({ c: x, color, img: "", raids, viewers, last: now - back * h, followed: isFollowed, both })
  const received = [
    mk(followed[0][0], followed[0][1], 2, 6420, 20, true, true),
    mk("voisine_demo_1", "#8b7cff", 3, 5400, 30, false),
    mk("un_pseudo_tres_long_de_25", "#8b7cff", 1, 1250, 44, false),
    ...Array.from({ length: 6 }, (_, i) => mk("voisine_demo_" + (i + 2), "#8b7cff", 1, 300 - i * 45, 50 + i * 9, false)),
  ]
  const sent = [mk(followed[0][0], followed[0][1], 1, 13900, 70, true, true), mk(followed[1][0], followed[1][1], 1, 1, 96, true)]
  return {
    since: now - 6 * 24 * h,
    received: m === "vide" || m === "envoyes" ? [] : m === "recus" ? received.map((x) => ({ ...x, both: false })) : received,
    sent: m === "vide" || m === "recus" ? [] : m === "envoyes" ? sent.map((x) => ({ ...x, both: false })) : sent,
  }
}

// « Bilan des viewers après les raids reçus » (Par chaîne). &bilan=vide (aucun bilan), =ecartes (aucun bilan complet),
// =local (sans base), =absent (table pas créée), =refus (accès refusé), =erreur, =lent (réponse après 4 s)
async function raidBilansDemo(c: string): Promise<RaidBilans> {
  const m = new URLSearchParams(location.search).get("bilan")
  if (m === "lent") await new Promise((r) => setTimeout(r, 4000))
  if (m === "local") return { state: "local" }
  if (m === "absent") return { state: "absent" }
  if (m === "refus") return { state: "denied" }
  if (m === "erreur") throw new Error("Supabase 500 (démo)")
  const h = 3600e3, now = Date.now(), followed = ALL.filter(([x]) => x !== c)
  const mk = (back: number, who: number | string, viewers: number, o: Partial<RaidBilanRow> = {}): RaidBilanRow => {
    const f = typeof who === "number" ? followed[who] : null
    return { c: f ? f[0] : String(who), color: f ? f[1] : "#8b7cff", img: "", ts: now - back * h, viewers, open: !!f, etat: "complet", readable: false,
      before: 13900, peak: 14210, after30: 13750, threshold: 640, msgBefore: 61.4, msgAfter: 66.2, others: 0, ...o }
  }
  const rows = [
    mk(20, 0, 4120, { readable: true, before: 12180, peak: 16240, after30: 14310, msgBefore: 58.2, msgAfter: 91.7 }),
    mk(30, "voisine_demo_1", 2300, { before: 13900, peak: 14320, after30: 13750 }),
    mk(44, "un_pseudo_tres_long_de_25", 180, { before: 14050, peak: 14380, after30: 14400 }),
    mk(52, 1, 6420, { readable: true, before: 9800, peak: 17050, after30: 12900, others: 1 }),
    mk(53, "voisine_demo_2", 900, { before: null, peak: null, after30: null, etat: "live_coupe" }),
    mk(70, "voisine_demo_3", 2100, { threshold: null, before: 8900, peak: 11200, after30: 10100, msgBefore: null, msgAfter: null }),
    mk(78, "voisine_demo_4", 45, { etat: "pas_en_live_avant", readable: false }),
    mk(96, 2, 1500, { before: 11020, peak: 11360, after30: 10870, others: 2 }),
    mk(120, "voisine_demo_5", 320, { etat: "releves_manquants" }),
    mk(121, "voisine_demo_6", 75, { etat: "ecoute_incomplete" }),
    mk(140, "voisine_demo_7", 40, { etat: "pas_en_live_avant" }),
    mk(150, "voisine_demo_8", 3100, { readable: true, before: 10400, peak: 13900, after30: 11800 }),
    mk(170, "voisine_demo_9", 210, { before: 12300, peak: 12420, after30: 12010 }),
  ]
  if (m === "vide") return { state: "ok", rows: [], truncated: false }
  return { state: "ok", rows: m === "ecartes" ? rows.filter((r) => r.etat !== "complet") : rows, truncated: false }
}

// Faits marquants de la Carte (2.3.0) : lignes de raid_bilan des 7 dernières journées résumées, cohérentes avec seedMap (chaînes en
// direct : ganymede, orbitale, perseide, quasar, aldebar, pulsar_fm, lyrae, borealis ; hors ligne : cassiope, novae, zenith, helios).
// Retenus par raidFacts : 5 (dont un à exactement 1,5 fois, un dont la cible est hors ligne, un venu d'une chaîne non suivie) ;
// écartés : un doublon à 40 s, un par la garde, un non lisible, un incomplet.
// &faits=vide (aucun bilan), =ecartes (aucun fait retenu), =local (sans base), =absent (table pas créée), =refus, =erreur, =lent (3 s)
async function raidFactRowsDemo(): Promise<RaidFactRows> {
  const m = new URLSearchParams(location.search).get("faits")
  if (m === "lent") await new Promise((r) => setTimeout(r, 3000))
  if (m === "local") return { state: "local" }
  if (m === "absent") return { state: "absent" }
  if (m === "refus") return { state: "denied" }
  if (m === "erreur") throw new Error("Supabase 500 (démo)")
  const mid = new Date(); mid.setHours(0, 0, 0, 0)
  const hi = mid.getTime(), lo = hi - 7 * 86400e3
  const at = (back: number, h: number, mi: number, s = 0) => hi - back * 86400e3 + (h * 60 + mi) * 60e3 + s * 1000
  const r = (ts: number, from: string, to: string, viewers: number, before: number | null, peak: number | null, readable = true) => ({ ts, from, to, viewers, before, peak, readable })
  const rows = [
    r(at(6, 21, 0), "novae", "ganymede", 1900, 19020.6, 21100), // retenu (novae hors ligne)
    r(at(5, 22, 40), "un_raider_non_suivi", "pulsar_fm", 420, 1498.2, 1980), // retenu (chaîne d'origine non suivie)
    r(at(4, 18, 20), "lyrae", "borealis", 600, null, null, false), // bilan incomplet : écarté
    r(at(3, 19, 0), "quasar", "cassiope", 3000, 2000, 6500), // retenu : hausse exactement 1,5 fois le raid (cassiope hors ligne)
    r(at(3, 20, 45), "pulsar_fm", "quasar", 800, 9010, 9150, false), // pas distinguable des variations : écarté
    r(at(2, 22, 5), "ganymede", "perseide", 5000, 4800, 12600), // garde : hausse 7 800 > 1,5 × 5 000, écarté
    r(at(1, 21, 30), "borealis", "lyrae", 1150, 3903.5, 5100), // retenu
    r(at(1, 23, 10), "aldebar", "orbitale", 2688, 12400.4, 15600), // retenu
    r(at(1, 23, 10, 40), "aldebar", "orbitale", 2688, 12400.4, 15600), // doublon à 40 s : écarté
  ]
  if (m === "vide") return { state: "ok", lo, hi, rows: [], truncated: false }
  return { state: "ok", lo, hi, rows: m === "ecartes" ? rows.filter((x) => !x.readable || x.from === "ganymede") : rows, truncated: false }
}

// Onglet Chat (?demo=chat, &chaine=<login> pour l'ouvrir sur une chaîne) : douze chats fictifs, et « Toutes les chaînes » qui en est la somme.
// &messages=vide : aucun message analysé ; sanstri : messages pas encore triés par type ; sansapi : API Twitch non configurée ; deux : deux
// chaînes seulement ; aucune : aucune chaîne suivie ; longs : emotes et mots à rallonge.
/** messages analysés, réactions, dont vagues, vers le streamer, entre viewers, commentaires, commandes, puis rire, hype, négatif, questions */
const CHATS: Record<string, number[]> = {
  orbitale: [61204, 0.55, 0.14, 0.08, 0.04, 0.17, 0.02, 0.162, 0.11, 0.021, 0.052], perseide: [64110, 0.41, 0.08, 0.14, 0.08, 0.22, 0.015, 0.121, 0.061, 0.036, 0.081],
  cassiope: [41020, 0.48, 0.1, 0.06, 0.035, 0.24, 0.02, 0.14, 0.092, 0.027, 0.041], novae: [16006, 0.52, 0.065, 0.1, 0.05, 0.19, 0.03, 0.101, 0.05, 0.034, 0.07],
  ganymede: [98432, 0.66, 0.27, 0.05, 0.03, 0.15, 0.01, 0.158, 0.104, 0.031, 0.036], aldebar: [21870, 0.44, 0.07, 0.11, 0.06, 0.24, 0.03, 0.088, 0.071, 0.018, 0.068],
  pulsar_fm: [12480, 0.38, 0.05, 0.12, 0.07, 0.29, 0.025, 0.069, 0.039, 0.011, 0.074], quasar: [57340, 0.58, 0.19, 0.07, 0.03, 0.18, 0.015, 0.149, 0.083, 0.024, 0.045],
  zenith: [7120, 0.43, 0.04, 0.13, 0.06, 0.23, 0.035, 0.076, 0.042, 0.014, 0.079], borealis: [5310, 0.4, 0.03, 0.12, 0.08, 0.25, 0.03, 0.081, 0.047, 0.009, 0.071],
  lyrae: [30260, 0.5, 0.12, 0.09, 0.04, 0.2, 0.02, 0.117, 0.079, 0.022, 0.058], helios: [14890, 0.46, 0.06, 0.1, 0.05, 0.26, 0.02, 0.094, 0.055, 0.016, 0.064],
}
/** Part des messages qui portent chaque emote, ou chaque mot, sur un chat moyen. */
const EMOTES: [string, number][] = [["RigoloLune", 0.032], ["HypeNova", 0.026], ["AstroLOL", 0.021], ["PfiouStar", 0.018], ["CometeJAM", 0.015], ["MegaRigolo", 0.013], ["InquietOrbite", 0.011], ["BravoLuna", 0.0098], ["ChatFusee", 0.0087], ["TristeLune", 0.0076],
  ["SautOrbital", 0.0068], ["OhNonStar", 0.0059], ["DodoComete", 0.0051], ["CoeurNova", 0.0044], ["RobotHello", 0.0038], ["LuneWave", 0.0032]]
const MOTS: [string, number][] = [["salut", 0.0191], ["merci", 0.0172], ["partie", 0.0153], ["stream", 0.0141], ["incroyable", 0.0122], ["force", 0.0113], ["bravo", 0.0104], ["vraiment", 0.0097], ["équipe", 0.0091], ["clip", 0.0084], ["boss", 0.0078], ["fusée", 0.0073],
  ["demain", 0.0067], ["musique", 0.0062], ["courage", 0.0058], ["soirée", 0.0053], ["question", 0.0049], ["niveau", 0.0045], ["énorme", 0.0041], ["vidéo", 0.0038], ["tranquille", 0.0035], ["tournoi", 0.0032]]
/** Chat limité pendant la période, et pub déclarée : effet sur les messages et sur les viewers qui écrivent chaque minute. */
const LIMITES: Record<string, string> = { ganymede: "mode lent 10 s", orbitale: "mode lent 3 s", lyrae: "abonnés seuls" }
const PUBS: [string, number, number][] = [["orbitale", 0.77, 0.76], ["ganymede", 1.09, 1.04], ["quasar", 0.72, 0.86], ["perseide", 0.99, 1.01]]
/** Tirage fixe entre 0 et 1, propre à une chaîne et à un usage. */
const tirage = (c: string, quoi: string) => { let h = 7; for (const x of c + quoi) h = (h * 31 + x.charCodeAt(0)) % 9973; return h / 9973 }
/** Participation d'une chaîne : plus elle est grosse, moins ses viewers écrivent. */
const participe = (x: Chaine) => {
  const perMin = 0.105 - 0.0185 * Math.log10(x.avg) + 0.012 * tirage(x.c, "pm")
  return { avgV: x.avg, perMin, msgK: perMin * (620 + 260 * tirage(x.c, "mk")), uniq: 0.3 + 0.5 * tirage(x.c, "uq") }
}

const MOODS: [string, string][] = [["Rire", "#3987e5"], ["Hype", "#d95926"], ["Négatif", "#199e70"], ["Questions", "#c98500"]]
const KIND_LINES: [string, string][] = [["Réactions", "#d95926"], ["Interactions", "#3987e5"], ["Commentaires", "#199e70"]]

function chatDemo(sel: string): ChatData {
  const m = new URLSearchParams(location.search).get("messages")
  const who = (x: Chaine) => ({ c: x.c, color: x.color, img: "" })
  const suivies = m === "aucune" ? [] : m === "deux" ? CAT.slice(0, 2) : CAT
  const all = sel === "*" || !suivies.some((x) => x.c === sel), vus = all ? suivies : [catOf(sel)]
  const KINDS: [string, string, string, string][] = [
    ["re", "Réactions", "emote seule, « mdr », « GG »…", "#d95926"], ["va", "Vagues", "même message repris par 3 personnes ou plus en 15 s", "#e66767"],
    ["ad", "Vers le streamer", "questions, tutoiement, @ ou réponse au streamer", "#3987e5"], ["co", "Entre viewers", "réponses et @ entre viewers", "#9085e9"],
    ["cm", "Commentaires", "4 mots ou plus", "#199e70"], ["ct", "Courts", "« oui », « jsp », sans signal clair", "#6b6b75"], ["cmd", "Commandes", "!xxx", "#45454d"],
  ]
  const types = (c: string) => { const [, R, va, ad, co, cm, cmd] = CHATS[c]; return { re: R - va, va, ad, co, cm, ct: 1 - R - ad - co - cm - cmd, cmd } as Record<string, number> }
  const n = m === "vide" ? 0 : vus.reduce((s, x) => s + CHATS[x.c][0], 0), trie = n > 0 && m !== "sanstri"
  const moyenne = (f: (c: string) => number) => vus.reduce((s, x) => s + f(x.c) * CHATS[x.c][0], 0) / n
  const part = (k: string) => moyenne((c) => types(c)[k])
  const mood = (i: number) => (n ? moyenne((c) => CHATS[c][7 + i]) : null)
  const top = (liste: [string, number][], quoi: string, combien: number) => (!n ? [] : liste.map(([k, p]) => ({ k: m === "longs" ? `${k}VraimentTresTresLongJusquauBout` : k, v: Math.round(vus.reduce((s, x) => s + p * (0.5 + tirage(x.c, quoi + k)) * CHATS[x.c][0], 0)) }))
    .sort((a, b) => b.v - a.v).slice(0, combien))
  // au pas de la période (chatSteps, legacy.js) ; aujourd'hui sur une seule chaîne, une heure sans assez de messages et une sans écoute
  const courbes = (S: [string, string][], base: (k: number) => number | null, o: Partial<LineSpec> = {}): LineSpec => {
    const { unite, T } = axeDemo(), h = unite === "heure"
    return {
      series: !n ? [] : S.map(([name, color], k) => ({ name, c: "", color, pts: T.map((_, i): [number, number | null] => [i, h && !all && (i === 1 || i === 3) ? null : base(k)! * 100 * (1 + 0.14 * Math.sin(i * 1.3 + k * 1.7) + 0.1 * (tirage(`${i}`, `serie${k}${vus[0]?.c}`) - 0.5))]) })),
      unit: "", pct: true, yFloor: 10, gaps: [], height: 190,
      pas: { unite, T: T.map((t, i) => ({ court: t.court, long: t.long, vide: h && !all && i === 1 ? "pas d’écoute" : "", encours: i === T.length - 1 && (h || unite === "jour") })) }, ...o,
    }
  }
  // au-delà de l'historique fictif, les plages des résumés se disent
  const cle = clePeriode(), long = cle === "90d" || cle === "all", jour = (back: number) => new Date(dayStr(back) + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" })
  const depuis = (ajour: number) => (cle !== "today" && JOURS_DE[cle] > ajour ? `depuis le ${jour(ajour)}` : "")
  const lignes = all && n > 0 && vus.length > 1 ? vus : null
  const limite = (c: string) => LIMITES[c] ?? ""
  return {
    all, ch: all ? null : { ...channelDemo(sel).ch },
    list: suivies.map((x) => ({ ...who(x), live: x.v != null })),
    n,
    moods: [["rire", "Rire"], ["hype", "Hype"], ["negatif", "Négatif"], ["question", "Questions"]].map(([key, label], i) => ({ key, label, share: mood(i) })),
    kinds: trie ? { n: Math.round(n * 0.96), react: part("re") + part("va"), wave: part("va"), inter: part("ad") + part("co"), ad: part("ad"), co: part("co"), cm: part("cm"), parts: KINDS.map(([key, label, desc, color]) => ({ key, label, desc, color, share: part(key) })) } : null,
    kindRows: lignes && trie ? lignes.map((x) => { const t = types(x.c); return { ...who(x), n: Math.round(CHATS[x.c][0] * 0.96), react: t.re + t.va, wave: t.va, inter: t.ad + t.co, ad: t.ad, co: t.co, cm: t.cm, ct: t.ct } }).sort((a, b) => b.inter - a.inter) : null,
    moodRows: lignes ? lignes.map((x) => ({ ...who(x), n: CHATS[x.c][0], moods: CHATS[x.c].slice(7), emote: [...EMOTES].sort((a, b) => b[1] * (0.5 + tirage(x.c, "emote" + b[0])) - a[1] * (0.5 + tirage(x.c, "emote" + a[0])))[0][0] })).sort((a, b) => b.n - a.n) : null,
    emotes: top(EMOTES, "emote", 15).map((x) => ({ ...x, share: x.v / n })),
    words: top(MOTS, "mot", 20),
    moodChart: courbes(MOODS, mood),
    kindChart: trie ? courbes(KIND_LINES, (k) => [part("re") + part("va"), part("ad") + part("co"), part("cm")][k], { height: 170 }) : null,
    talkDepuis: depuis(HISTO), wordsDepuis: cle === "90d" ? `du 1er ${jour(HISTO).replace(/^\d+ /, "")} au ${jour(0)}` : depuis(HISTO),
    partDepuis: cle === "today" ? undefined : depuis(HISTO), brandDepuis: cle === "today" ? undefined : depuis(2),
    // onglet « Participation » : toujours toutes les chaînes affichées
    part: m === "sansapi" ? null : !n ? [] : [...suivies].sort((a, b) => b.avg - a.avg).map((x) => { const t = types(x.c); return { ...who(x), limited: limite(x.c), ...participe(x), react: t.re + t.va, inter: t.ad + t.co } }),
    brand: m === "sansapi" ? null : !n || m === "deux" ? [] : PUBS.map(([c, dm, dp]) => { const x = catOf(c), p = participe(x); return { ...who(x), with: { msgK: p.msgK * dm, perMin: p.perMin * dp }, without: { msgK: p.msgK, perMin: p.perMin } } }),
    brandWide: true,
    mod: !n ? null : { noDel: false, depuis: cle === "today" ? undefined : depuis(HISTO), delDepuis: long ? `depuis le ${jour(12)}` : "", rows: suivies.map((x) => {
      const M = CHATS[x.c][0], ban = Math.round((M / 14000) * (0.4 + tirage(x.c, "ban"))), to = Math.round((M / 950) * (0.4 + tirage(x.c, "to"))), del = Math.round((M / 420) * (0.4 + tirage(x.c, "del")))
      return { ...who(x), limited: limite(x.c), ban, to, clr: tirage(x.c, "clr") > 0.7 ? 1 : 0, del, rate: ((ban + to) / M) * 1000, drate: (del / M) * 1000 }
    }).sort((a, b) => b.rate - a.rate) },
  }
}

// Onglet Clip (?demo=clip, &chaine=<login> pour l'ouvrir sur une chaîne) : des pics de chat fictifs et des clips dont une partie tombe dessus ;
// les totaux sont comptés sur les clips, pas inventés à part.
// &moments=vide : ni pic ni clip ; sanschat : clips relevés, chat pas couvert ; horslive : seulement des pics hors live ; deux : deux pics
// seulement ; aucune : aucune chaîne suivie ; longs : noms, jeux et titres à rallonge.
/** Nombre fixe entre 0 et 1, d'après un texte : deux textes voisins donnent deux nombres éloignés, contrairement à tirage(). */
function melange(cle: string) {
  let h = 2166136261
  for (let i = 0; i < cle.length; i++) h = Math.imul(h ^ cle.charCodeAt(i), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  h = Math.imul(h ^ (h >>> 13), 3266489909)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
/** Clips relevés par chaîne. */
const NB_CLIPS: Record<string, number> = { orbitale: 9, ganymede: 6, cassiope: 6, perseide: 5, quasar: 4, novae: 3, lyrae: 3, aldebar: 2, pulsar_fm: 1, borealis: 1, zenith: 1 }
const TITRES = ["Le boss tombe au dernier souffle", "Il rate le même saut trois fois", "Le chat devine avant tout le monde", "La manche parfaite", "Ce tir était impossible", "La question piège du dimanche", "Le café, le clavier, le drame", "Il gagne sans regarder l’écran",
  "Le fou rire de la soirée", "On n’avait pas prévu ça", "Le silence… puis le cri", "Record battu en direct", "Le plan qui tombe à l’eau", "Tout le chat a dit non", "La remontée de l’espace", "Une énigme, douze réponses", "Le bug le plus drôle du mois", "Victoire à une seconde près",
  "Il lit le message à voix haute", "Le pari perdu", "La chute la plus lente du monde", "Personne n’a compris la règle", "L’arrivée surprise", "Le dernier essai était le bon"]
const JEUX_CLIP = ["Astro Tactique", "Discussion", "Arène Stellaire"]
function clipDemo(sel: string): ClipTabData {
  const m = new URLSearchParams(location.search).get("moments"), long = m === "longs"
  const suivies = m === "aucune" ? [] : CAT
  const all = sel === "*" || !suivies.some((x) => x.c === sel), vus = all ? suivies : [catOf(sel)]
  // depuis minuit, sans dépasser l'instant présent
  const now = Date.now(), minuit = new Date(now).setHours(0, 0, 0, 0), jour = Math.max(1, (now - minuit) / 60000 - 4)
  const instant = (part: number) => minuit + Math.round(part * jour) * 60000
  const who = (x: Chaine) => ({ c: x.c, color: x.color, img: "" })
  const normale = (x: Chaine) => Math.max(8, Math.round((participe(x).msgK * x.avg) / 1000))
  const jeu = (g: string) => (long ? `${g} : l’extension de la comète perdue, édition intégrale` : g)
  // sur une période, les moments et leurs clips se répartissent sur les journées passées
  const cle = clePeriode(), rollups = demoRollups(cle), recul = (k: string) => Math.floor(melange(k) * Math.min(HISTO, (JOURS_DE[cle] ?? 7) - 1)) * 86400000
  const pics = (x: Chaine): ClipTabData["moments"] => Array.from({ length: 2 + Math.floor(6 * melange(x.c + "nb")) }, (_, i) => {
    const L = 2 + Math.floor(6 * melange(x.c + "nb")), r = (q: string) => melange(x.c + q + i), t = instant(0.45 + (0.52 * (i + 0.2 + 0.6 * r("t"))) / L) - recul(x.c + "jour" + i), n = normale(x), msg = Math.round((2.5 + 4.9 * r("s") ** 2.6) * n)
    return {
      ...who(x), t, when: demoStamp(t), game: jeu(x.game || JEUX_CLIP[Math.floor(3 * r("j"))]), m: msg, score: msg / n, wave: 0.14 + 0.52 * r("w"), mood: r("a") > 0.3 ? ["Hype", "Rire", "Négatif", "Questions"][Math.floor(4 * r("b"))] : "",
      emote: EMOTES[Math.floor(EMOTES.length * r("e"))][0] + (long ? "VraimentTresTresLong" : ""), vod: r("v") > 0.1 ? "https://www.twitch.tv/videos/demo" : "",
    }
  })
  // chat sans direct, peu de messages : masqués par défaut
  const horsLive = (x: Chaine): ClipTabData["moments"] => (x.v != null ? [] : [0, 1].slice(0, x.c === "cassiope" || m === "horslive" ? 2 : 1).map((i) => {
    const t = instant(0.2 + 0.12 * i + 0.05 * melange(x.c + "h")), msg = 11 + 4 * i
    return { ...who(x), t, when: demoStamp(t), game: "Hors ligne", m: msg, score: msg / (1.9 + 0.5 * i), wave: i ? 0.12 : null, mood: "", emote: "", vod: "" }
  }))
  const tous = vus.map((x) => ({ x, pics: m === "vide" || m === "horslive" || m === "sanschat" ? [] : pics(x) }))
  const moments = m === "vide" || m === "sanschat" ? [] : [...tous.flatMap((q) => q.pics), ...vus.flatMap(horsLive)].sort((a, b) => b.score - a.score).slice(0, all ? 12 : 10)
  const clips = m === "vide" || m === "horslive" ? [] : tous.flatMap(({ x, pics: P }) => Array.from({ length: NB_CLIPS[x.c] ?? 0 }, (_, i) => {
    const r = (q: string) => melange(x.c + "clip" + q + i), pic = i < P.length * 0.6 ? P[i] : null, n = normale(x), msg = pic ? pic.m : Math.round((0.7 + 1.7 * r("s")) * n), t = pic ? pic.t : instant(0.4 + 0.55 * r("t"))
    return {
      ...who(x), id: `demo-${x.c}-${i}`, when: demoStamp(t), exact: r("x") > 0.2, title: TITRES[Math.floor(TITRES.length * r("ti"))] + (long ? ", et personne dans le chat ne s’y attendait vraiment ce soir-là" : ""),
      views: Math.round((pic ? 2.1 : 1) * x.avg * (0.05 + 0.5 * r("vu") ** 2)), m: msg, score: msg / n, wave: pic ? pic.wave : r("w") > 0.9 ? null : 0.06 + 0.2 * r("w"), couvert: m !== "sanschat" && (!!pic || r("c") > 0.3),
    }
  }))
  const vusParLeChat = clips.filter((k) => k.couvert), S = vusParLeChat.map((k) => k.score).sort((a, b) => a - b), milieu = S.length >> 1
  return {
    all, ch: all ? null : { ...channelDemo(sel).ch }, list: suivies.map((x) => ({ ...who(x), live: x.v != null })),
    moments: m === "deux" ? moments.filter((r) => r.game !== "Hors ligne").slice(0, 2) : moments,
    momentsSince: rollups ? demoSince(cle) : undefined,
    clips: !clips.length ? null : {
      // sur 90 jours et Tout, les résumés complètent les clips gardés 30 jours
      ...(rollups && (cle === "90d" || cle === "all") ? { since: demoSince(cle), archived: true } : null),
      total: clips.length, exact: clips.filter((k) => k.exact).length, comparable: S.length, hitRate: S.length ? S.filter((x) => x >= 2.5).length / S.length : null,
      medianScore: S.length ? (S.length % 2 ? S[milieu] : (S[milieu - 1] + S[milieu]) / 2) : null, rows: vusParLeChat.sort((a, b) => b.views - a.views).slice(0, 12),
    },
  }
}

// Onglet Par jeu (?demo=game) : dix-sept catégories, quinze changements, grille des huit premières.
// &categories=vide : aucune donnée ; deux : deux jeux, aucun changement ; muet : des jeux relevés, personne n'a écrit ; longs : noms à
// rallonge et 30 chaînes ; sansapi : API Twitch non configurée.
/** [jeu, chaînes (indices du catalogue), temps de stream, viewers moyens, viewers actifs, messages] */
const JEUX: [string, number[], string, number, number, number][] = [
  ["Discussion", [0, 4, 2, 1, 7, 11, 6], "31 h", 10643, 34013, 401784], ["Arène Stellaire", [4, 2, 7, 5, 10, 8, 9], "30 h 06", 4474, 18734, 96215],
  ["Astro Tactique", [0, 1, 3, 6], "24 h 54", 7306, 18572, 285775], ["Ligue des Comètes", [0, 5], "4 h 24", 10032, 5697, 53720], ["Odyssée Perdue", [2], "3 h 24", 11200, 5693, 22341],
  ["Rallye Lunaire", [4], "2 h 42", 21300, 5324, 22158], ["Survie sur Callisto", [3, 8], "6 h 18", 2376, 4486, 28183], ["Cuisine des étoiles", [11], "3 h 54", 2700, 3906, 25668],
  ["Musique et ambiance", [7, 6], "5 h 48", 4400, 3477, 11089], ["Donjon d’Andromède", [2, 10], "2 h 06", 5371, 2983, 13713], ["Puzzle Quantique", [1], "1 h 42", 4900, 2204, 14980],
  ["Les Chroniques de la Nébuleuse Oubliée", [10], "4 h 24", 3500, 1962, 9614], ["Échecs en orbite", [1], "1 h 06", 5200, 1548, 13105], ["Atelier dessin", [11], "1 h 30", 2300, 1310, 7204],
  ["Rétro Cosmos", [7, 9], "2 h 06", 3258, 1207, 4980], ["Fermes de Titan", [8, 9], "3 h 48", 749, 1021, 5310], ["Station Fantôme", [9], "6 min", 210, 0, 0],
]
/** Personnes en commun entre les huit premiers jeux (indices de JEUX). */
const COMMUNS: [number, number, number][] = [[0, 1, 8282], [0, 2, 7793], [0, 3, 1916], [0, 4, 3476], [0, 5, 4188], [0, 6, 869], [0, 7, 1900], [1, 2, 1740], [1, 3, 1141], [1, 4, 2746], [1, 5, 1357], [1, 6, 1592], [1, 7, 325],
  [2, 3, 3763], [2, 4, 631], [2, 5, 318], [2, 6, 2391], [3, 4, 42], [3, 5, 130], [3, 6, 281], [4, 6, 346], [6, 7, 250]]
/** [jeu, passages, effet médian sur les viewers, sur le chat] */
const PASSAGES: [number, number, number | null, number | null][] = [[0, 18, 0.04, 0.22], [1, 12, -0.06, -0.09], [2, 8, 0.11, 0.06], [3, 5, 0.18, 0.09], [8, 4, -0.21, -0.31], [6, 4, -0.12, -0.04], [4, 3, 0.24, 0.12], [11, 3, -0.08, -0.15],
  [15, 3, -0.17, 0.05], [9, 3, -0.14, -0.22], [5, 2, 0.16, 0.03], [14, 2, 0.09, -0.03], [10, 2, 0.02, 0], [12, 1, -0.03, 0.14], [13, 1, null, null]]

function gameDemo(): GameData {
  const m = new URLSearchParams(location.search).get("categories")
  if (m === "sansapi") return { hasApi: false, games: [], switchGames: [], matrix: null }
  if (m === "vide") return { hasApi: true, games: [], switchGames: [], matrix: null }
  const nom = (i: number) => (m === "longs" ? ["Tom et les Gardiens de la Très Grande Station Orbitale : édition définitive", "Simulateur de conducteur de navette 2026", "Astrotactiquehyperstratégique"][i % 3] + (i > 2 ? ` ${i}` : "") : JEUX[i][0])
  const qui = (i: number) => ({ c: CAT[i % 12].c + (i > 11 ? `_${i}` : ""), color: CAT[i % 12].color, img: "" })
  const garde = m === "deux" ? [2, 0] : JEUX.map((_, i) => i)
  const taille = (i: number) => (m === "muet" ? 0 : m === "deux" ? (i ? 2547 : 185) : JEUX[i][4])
  const top = garde.filter((i) => taille(i)).slice(0, 8)
  const n = (a: number, b: number) => (m === "deux" ? 167 : COMMUNS.find(([x, y]) => (x === a && y === b) || (x === b && y === a))?.[2] ?? 0)
  const cle = clePeriode(), res = demoRollups(cle), depuis = res ? demoSince(cle) : undefined
  // grille des résumés : des moyennes par jour (journées terminées)
  const jours = res ? Math.min(HISTO, (JOURS_DE[cle] ?? 7) - 1) : 1, parJour = (x: number) => (res ? (x / jours >= 10 ? Math.round(x / jours) : Math.round((x / jours) * 10) / 10) : x)
  return {
    hasApi: true, byDay: res, since: depuis, peopleSince: depuis, switchSince: depuis, matrixByDay: res, matrixSince: depuis,
    games: garde.map((i) => {
      const [, chans, air, avgV, , total] = JEUX[i], users = taille(i), msgs = users ? (m === "deux" ? Math.round(users * 11.8) : total) : 0
      // sur une période, les personnes différentes ne s'additionnent pas : le « par jour » reste celui d'une journée
      return { g: nom(i), chans: (m === "longs" && !i ? Array.from({ length: 30 }, (_, k) => k) : m === "deux" ? (i ? [6, 3] : [6]) : chans).map(qui), air, avgV, users, msgs, perUser: users ? (res ? msgs / users / 1.4 : msgs / users) : null }
    }),
    switchGames: m === "deux" || m === "muet" ? [] : PASSAGES.map(([i, k, dv, dm]) => ({ g: nom(i), n: k, dv, dm })),
    matrix: top.length < 2 ? null : { rows: top.map((a) => ({ k: nom(a), size: parJour(taille(a)), who: null, cells: top.map((b) => (a === b ? null : { r: n(a, b) / taille(a), n: parJour(n(a, b)) })) })) },
  }
}

// Onglet Audiences (?demo=audiences ; ?demo=overlap et ?demo=flows y mènent aussi) : huit chaînes, chiffres fictifs.
// &aud=vide : aucune donnée ; &aud=calme : aucun trajet aujourd'hui ; &beaucoup : 30 chaînes dans « Chaîne par chaîne » ;
// &byday=N journées passées (4 par défaut, 0 : aucune encore), &byday=non : base pas à jour. Sur 7 jours et plus (sauf &histo=non),
// comme avec la base : viewers communs d'un même jour, répartition et filtres en moyenne par jour, trajets additionnés par journée.
const AUD: [string, string][] = ALL // mêmes douze chaînes que la Carte et Par chaîne, dans le même ordre (indices du catalogue)
const audWho = (i: number) => ({ c: AUD[i][0], color: AUD[i][1], img: "" })
const audParam = () => new URLSearchParams(location.search).get("aud")
const ACTIVES = [3120, 1980, 1410, 1150, 3900, 860, 640, 1900, 420, 360, 1010, 700]
// viewers actifs en commun par paire [chaîne, chaîne, personnes]
// (indices du catalogue CAT : groupes 0 = 0, 4, 5, 6 ; 1 = 1, 7, 8, 9 ; 2 = 2, 3, 10, 11 ; les liens d'un groupe sont plus forts)
const SHARED: [number, number, number][] = [[0, 4, 210], [0, 5, 64], [0, 6, 31], [4, 5, 48], [4, 6, 22], [5, 6, 17], [1, 7, 120], [1, 8, 38], [1, 9, 21], [7, 8, 27], [7, 9, 14], [8, 9, 19],
  [2, 3, 68], [2, 10, 41], [2, 11, 24], [3, 10, 29], [3, 11, 33], [10, 11, 26], [0, 1, 134], [0, 2, 22], [0, 3, 18], [1, 2, 12], [1, 3, 25], [4, 7, 31], [4, 2, 19], [5, 10, 9], [7, 10, 11], [6, 9, 7], [1, 4, 8], [0, 7, 26]]
const shared = (a: number, b: number) => SHARED.find(([x, y]) => (x === a && y === b) || (x === b && y === a))?.[2] ?? 0

let overlapFilter = "all"
function overlapDemo(): OverlapData {
  const counts: Record<string, number> = { all: 12480, multi: 499, move: 412, often: 88 }
  const k = counts[overlapFilter] / counts.all
  // filtré, les parts montent (on ne garde que des viewers présents sur plusieurs chaînes)
  const boost = overlapFilter === "all" ? 1 : 1 / Math.max(k * 6, 0.2)
  const sizes = ACTIVES.map((n) => Math.max(1, Math.round(n * (overlapFilter === "all" ? 1 : k * 4))))
  const share = (a: number, b: number) => Math.min(1, (shared(a, b) / ACTIVES[a]) * boost)
  const top = ACTIVES.map((n, i) => [n, i]).sort((p, q) => q[0] - p[0]).slice(0, 8).map((x) => x[1]) // les huit plus grosses audiences
  const pairs = SHARED.map(([a, b]) => {
    const [x, y] = ACTIVES[a] <= ACTIVES[b] ? [a, b] : [b, a]
    return { a: audWho(x), b: audWho(y), n: shared(a, b), share: share(x, y), j: shared(a, b) / (ACTIVES[a] + ACTIVES[b] - shared(a, b)) }
  }).sort((p, q) => q.j - p.j).slice(0, 7).sort((p, q) => q.share - p.share || q.n - p.n)
  const jj = journeesDemo()
  const d: OverlapData = {
    filter: overlapFilter,
    filters: [["all", "Tous"], ["multi", "Sur 2 chaînes ou plus"], ["move", "Ont changé de stream"], ["often", "Souvent (3 fois ou plus)"]].map(([key, label]) => ({ key, label, tip: "", count: counts[key] })),
    filterNote: overlapFilter === "all" ? null : { count: counts[overlapFilter], desc: "ont changé de stream au moins une fois", share: k, total: counts.all },
    spread: { total: 12480, one: 11981, two: 386, more: 113, single: 4742, talk3: 5600, talk3one: 5101, chans: AUD.length },
    matrix: { rows: top.map((a) => ({ k: AUD[a][0], size: sizes[a], who: audWho(a), cells: top.map((b) => (a === b ? null : { r: share(a, b), n: shared(a, b) })) })) },
    chans: AUD.length,
    pairs,
    // comme legacy.js (renderOverlap) : bandeau des raids (&raidsbande=…) et première journée montrée
    ctx: { raids: tickerDemo(), since: jj ? dayStr(jj.n) : dayStr(1) },
  }
  if (jj) {
    // mêmes ordres de grandeur que le détail, en moyennes par jour ; la répartition garde les totaux des journées (les parts)
    const x = (v: number) => v * jj.n
    d.jours = { label: jj.label }
    d.spreadJours = { total: d.spread.total, one: d.spread.one, two: d.spread.two, more: d.spread.more, label: jj.label }
    d.spread = { ...d.spread, total: x(d.spread.total), one: x(d.spread.one), two: x(d.spread.two), more: x(d.spread.more), single: x(d.spread.single), talk3: x(d.spread.talk3), talk3one: x(d.spread.talk3one) }
    d.filtersLabel = jj.label
    d.pairs = d.pairs.map((p) => ({ ...p, n: p.n / 4 }))
    d.matrix = { rows: d.matrix.rows.map((r) => ({ ...r, cells: r.cells.map((c) => c && { ...c, n: c.n / 4 }) })) }
  }
  if (audParam() !== "vide") return d
  return { ...d, filters: d.filters.map((x) => ({ ...x, count: 0 })), spread: { ...d.spread, total: 0, one: 0, two: 0, more: 0, single: 0, talk3: 0, talk3one: 0 }, matrix: { rows: [] }, chans: 0, pairs: [] }
}

/** 7 jours et plus avec la base (sauf &histo=non) : journées terminées de la période, et leur étiquette quand l'historique fictif
 *  (HISTO) commence après elle. null : « Aujourd'hui ». */
function journeesDemo() {
  const key = clePeriode()
  if (!demoRollups(key)) return null
  const voulu = (JOURS_DE[key] ?? 7) - 1
  return { n: Math.min(voulu, HISTO), label: voulu > HISTO ? `depuis le ${new Date(Date.now() - HISTO * 86400000).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}` : "" }
}

const dayStr = (back: number) => {
  const t = new Date(Date.now() - back * 86400000)
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`
}
// trajets d'une journée type : [de, vers, personnes, délai, raid]
const ROUTES: [number, number, number, string, boolean][] = [[4, 0, 74, "8 min", false], [7, 1, 41, "7 min", false], [0, 4, 39, "13 min", false], [2, 0, 27, "2 min", true], [10, 3, 16, "19 min", false]]

function flowsDemo(): FlowsData {
  const route = ([a, b, n, gap, raid]: (typeof ROUTES)[number]) => ({ a: audWho(a), b: audWho(b), n, gap, raid })
  // chaînes : [indice, actifs, part qui change, arrivées, départs]
  const base: [number, number, number, number, number][] = [[4, 3900, 0.059, 74, 39], [3, 1150, 0.048, 41, 9], [6, 640, 0.031, 16, 5], [7, 1900, 0.019, 7, 2], [0, 3120, 0.061, 66, 74], [1, 1980, 0.028, 4, 16], [2, 1410, 0.039, 3, 27], [5, 860, 0.042, 12, 41], [8, 420, 0.035, 5, 3], [9, 360, 0.03, 2, 4], [10, 1010, 0.026, 9, 6], [11, 700, 0.022, 4, 7]]
  const rows: FlowsData["rows"] = base.map(([i, n, m, inn, out]) => ({ ...audWho(i), n, m, in: inn, out, net: inn - out }))
  if (new URLSearchParams(location.search).has("beaucoup"))
    for (let i = 0; i < 22; i++) {
      const inn = (i * 7) % 11, out = (i * 5) % 9, n = 15 + ((i * 37) % 300)
      rows.push({ c: `chaine${String(i).padStart(2, "0")}`, color: `hsl(${(i * 47) % 360} 60% 58%)`, img: "", n, m: n < 20 ? null : 0.01 + (i % 5) / 100, in: inn, out, net: inn - out })
    }
  rows.sort((a, b) => b.net - a.net || b.n - a.n)
  const hier = new Date().setHours(0, 0, 0, 0) - 86400000 // les trajets d'une même soirée, la veille
  const jMA = (t: Date) => `${String(t.getDate()).padStart(2, "0")}/${String(t.getMonth() + 1).padStart(2, "0")}/${t.getFullYear()}`
  const path = (ids: number[]) => ids.map((i, j) => ({ ...audWho(i), when: demoStamp(hier + ((18 + (j % 6)) * 60 + ((j * 7) % 60)) * MIN) }))
  const d: FlowsData = {
    total: 197, routes: 5, medianGap: "11 min",
    actives: 12480, move: 412, often: 88, oftenAt: 3, swStart: jMA(new Date(Date.now() - 6 * 86400000)),
    raidCount: 6, raidViewers: 7259,
    flows: ROUTES.map(route),
    rows,
    top: Array.from({ length: 10 }, (_, i) => ({ id: ((0xa3f91c + i * 48271) % 0xffffff).toString(16).padStart(6, "0"), moves: 9 - Math.floor(i / 2), chans: 3 + (i % 2), path: path(i % 2 ? [0, 4, 0, 3, 5] : [5, 3, 5, 7]), more: i ? 0 : 6, span: `${demoStamp(hier + 18 * 60 * MIN)} → ${demoHm(hier + (21 * 60 + 12) * MIN)}` })),
    today: { d: dayStr(0), routes: audParam() === "calme" ? [] : ROUTES.map(route) },
    // les cinq raids du bandeau (tickerDemo : mêmes chaînes, mêmes nombres, il y a N minutes), puis un sixième plus ancien
    raids: ([[12, "Ganymede", 0, 4120], [48, "Aldebar", 1, 980], [125, "Pulsar_FM", 2, 312], [220, null, 3, 87], [312, "Magellan", 0, 640], [395, "quasar", 4, 1120]] as const).map(([min, de, a, n]) => {
      const i = AUD.findIndex(([c]) => c === de?.toLowerCase())
      return { when: demoStamp(Date.now() - min * MIN), from: de ? { ...(i < 0 ? { c: de.toLowerCase(), color: "#8a8a93", img: "" } : audWho(i)), name: de } : null, to: audWho(a), n }
    }),
  }
  const jj = journeesDemo()
  if (jj) {
    const x = (v: number) => v * jj.n
    d.jours = { dates: `du ${new Date(Date.now() - jj.n * 86400000).toLocaleDateString("fr-FR")} au ${new Date(Date.now() - 86400000).toLocaleDateString("fr-FR")}`, label: jj.label, gapLabel: jj.label, partLabel: jj.label }
    d.uniques = { label: jj.label }
    d.total = x(d.total)
    d.flows = d.flows.map((f) => ({ ...f, n: x(f.n), passages: Math.round(x(f.n) * 1.3) }))
    d.rows = d.rows.map((r) => ({ ...r, in: x(r.in), out: x(r.out), net: x(r.net) }))
    if (clePeriode() === "90d" || clePeriode() === "all") d.raidsDepuis = ""
  }
  if (audParam() !== "vide") return d
  return { ...d, total: 0, routes: 0, medianGap: "", actives: 0, move: 0, often: 0, swStart: "", raidCount: 0, raidViewers: 0, flows: [], rows: [], top: [], today: { d: dayStr(0), routes: [] }, raids: [] }
}

// Journées passées (format de FlowsData.byDay, fictives) : les n jours avant aujourd'hui, avec des poids qui varient.
function byDayDemo(nDays: number): NonNullable<FlowsData["byDay"]> {
  const more: [number, number, number, string, boolean][] = [...ROUTES, [3, 2, 22, "", false], [6, 0, 18, "", false]]
  const out: NonNullable<FlowsData["byDay"]> = []
  for (let k = nDays; k >= 1; k--) {
    more.forEach(([a, b, n, , raid], i) => {
      const viewers = Math.round(n * (1.1 + Math.sin(k * 1.7 + i * 2.3)))
      if (viewers < 3) return
      const passages = Math.round(viewers * 1.35)
      const r = raid ? Math.round(passages * 0.85) : 0
      out.push({ d: dayStr(k), a: audWho(a), b: audWho(b), viewers, passages, organic: passages - r, raid: r })
    })
  }
  return out
}

// La carte des migrations au-delà de 7 jours (format de FlowsData.carte) : quatre semaines en moyenne par jour, ou le condensé de la période.
function carteDemo(d: FlowsData, nDays: number): FlowsData["carte"] {
  if (!d.jours) return undefined
  if (clePeriode() !== "30d") return { pas: "periode", etapes: [{ d: d.jours.dates, nom: `condensé ${d.jours.dates}`, routes: d.flows.slice(0, 12).map(({ a, b, n, raid }) => ({ a, b, n, raid: !!raid })) }] }
  const rows = byDayDemo(nDays)
  return { pas: "semaine", etapes: quatreSemaines(dayStr(0)).flatMap((t) => {
    const dans = rows.filter((r) => r.d >= t.de && r.d <= t.a), jours = new Set(dans.map((r) => r.d)).size, by = new Map<string, NonNullable<FlowsData["carte"]>["etapes"][number]["routes"][number]>()
    for (const r of dans) {
      const k = `${r.a.c}|${r.b.c}`, o = by.get(k) ?? { a: r.a, b: r.b, n: 0, raid: false }
      by.set(k, { ...o, n: o.n + r.viewers / jours, raid: o.raid || r.raid > 0 })
    }
    return jours ? [{ d: t.de, nom: t.long, court: t.court, jours, routes: [...by.values()].sort((x, y) => y.n - x.n).slice(0, 12) }] : []
  }) }
}

// ?demo=map : la Carte a besoin de vraies présences pour que son moteur calcule la disposition. On remplit la base locale
// EN MÉMOIRE (rien n'est enregistré) : 12 chaînes, 3 000 viewers fictifs répartis en 3 communautés qui se recoupent un peu.
// ?demo=map&dense : beaucoup de chevauchements entre groupes, pour qu'une chaîne ait plus de 4 voisines (fiche : « Voir les N autres »)
// ?demo=map&planetes=100 : jusqu'à 100 chaînes en direct (les 12 de la démo, puis « planete_13 »… par groupes de 5), pour mesurer
// la fluidité de la Carte (images par seconde) sur une carte chargée. Développement seulement, comme tout ce fichier.
// ?demo=map&constellation=vide|non|erreur|lent : recommandations de Ma Constellation (voir window.constellationRows plus bas)
function seedMap() {
  const s = document.createElement("script")
  const extra = Math.max(0, Math.min(200, Number(new URLSearchParams(location.search).get("planetes")) || 0) - 12)
  s.textContent = `(()=>{const chans=${JSON.stringify(CAT.map((x) => x.c))};
    const grp=${JSON.stringify(Object.fromEntries(CAT.map((x) => [x.c, x.grp])))};
    const extra=${extra},nG=3+Math.ceil(extra/5);for(let k=0;k<extra;k++){const c='planete_'+(13+k);chans.push(c);grp[c]=3+Math.floor(k/5)}
    for(const c of chans)if(!cfg.chans.includes(c))cfg.chans.push(c);
    const d=dayKey(Date.now()),now=Date.now();let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
    for(let u=0;u<3000+extra*120;u++){const g=u%nG,mine=chans.filter(c=>grp[c]===g),set=new Set([mine[Math.floor(rnd()*mine.length)]]);
      if(rnd()<.35)set.add(mine[Math.floor(rnd()*mine.length)]);if(rnd()<${new URLSearchParams(location.search).has("dense") ? 0.35 : 0.08})set.add(chans[Math.floor(rnd()*chans.length)]);
      for(const c of set){const t=now-rnd()*5*3600e3;DB.presence['demo'+u+'|'+c+'|'+d+'|x']={u:'demo'+u,c,d,g:'Discussion',f:t,l:t+rnd()*1800e3,n:1+Math.floor(rnd()*20)}}}
    // 2.4.0, « Partager cette vue » : borealis et zenith partagent leur chat (co-stream) : 92 % des viewers actifs de borealis
    // écrivent aussi chez zenith, au-dessus des 80 % du chat partagé (trait en pointillé dans l'image) ; les liens faits du
    // hasard entre groupes (« 8 % ») restent sous 10 viewers en commun (traits non dessinés dans l'image)
    for(const p of Object.values(DB.presence).filter(p=>p.c==='borealis'&&p.d===d)){if(rnd()<.92){const k=p.u+'|zenith|'+d+'|x';if(!DB.presence[k])DB.presence[k]={...p,c:'zenith'}}}
    // chaînes en live (viewers du moment, pour la taille des ronds) ; les autres sont hors live
    const lv=${JSON.stringify(Object.fromEntries(CAT.filter((x) => x.v != null).map((x) => [x.c, x.v])))};
    for(let k=0;k<extra;k++)lv['planete_'+(13+k)]=200+Math.round(rnd()*8000);
    if(extra)for(const c of chans)if(!lv[c])lv[c]=700; // carte chargée : toutes en direct
    // jeu de chaque chaîne : en cours pour les lives (filtre « Jeu en cours » du menu de la Carte) et dans ses relevés
    const gm=${JSON.stringify(Object.fromEntries(CAT.map((x) => [x.c, x.game || "Tir Orbital"])))};
    for(const c of chans)info[c]=lv[c]?{live:true,v:lv[c],g:gm[c]||'Discussion',since:now-2*3600e3}:{live:false};
    // relevés de viewers : toutes les 4 min depuis 3 h (la micro-courbe de la fiche les lit ; au-delà de 6 min, viewerSeries voit
    // un trou), qui montent vers la valeur du moment
    for(const c of chans)for(let k=0;k<45;k++){const v=lv[c]||600;DB.snaps.push({t:now-(k+1)*240e3,c,live:1,v:Math.round(v*(1-k*.01)*(.94+.12*rnd())),g:gm[c]||'Discussion'})}
    // Ma Constellation (2.2.0) : lignes de daily_overlap_matrix de démo, calculées comme le résumé quotidien (viewers distincts
    // présents chez les deux chaînes le même jour) sur ces présences fictives, donc cohérentes avec les traits de la carte.
    // &constellation=vide : aucune ligne ; =non : pas de base ; =erreur : lecture en échec ; =lent : 3 s d'attente
    const cm=${JSON.stringify(new URLSearchParams(location.search).get("constellation"))};
    window.constellationRows=async(stars,d0)=>{
      if(cm==='lent')await new Promise(r=>setTimeout(r,3000));
      if(cm==='non')return null;if(cm==='erreur')throw new Error('Supabase 500 (démo)');if(cm==='vide')return [];
      const S=new Set(stars),per=new Map(),out=[];
      for(const p of Object.values(DB.presence)){if(p.d<d0)continue;const k=p.d+'|'+p.u;if(!per.has(k))per.set(k,new Set());per.get(k).add(p.c)}
      const n=new Map();for(const [k,set] of per){const d=k.split('|')[0],l=[...set].sort();
        for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++)if(S.has(l[i])||S.has(l[j])){const key=d+'|'+l[i]+'|'+l[j];n.set(key,(n.get(key)||0)+1)}}
      for(const [key,v] of n){const [d,a,b]=key.split('|');out.push({d,a,b,shared_viewers:v})}
      // 2.5.1 : une journée « chat partagé probable » (10/12/2026, 94 % de borealis) : ne compte pas dans les recommandations
      if(S.has('borealis')||S.has('zenith'))out.push({d:'2026-12-10',a:'zenith',b:'borealis',shared_viewers:300,a_only:900,b_only:20});
      return out.sort((x,y)=>x.d.localeCompare(y.d)||x.a.localeCompare(y.a)||x.b.localeCompare(y.b))}})();`
  document.body.appendChild(s)
}

function statusDemo(err: boolean): StatusData {
  // vitrine publique : aucun collecteur, aucune base ; la pilule le dit (elle est aussi remplacée par un texte fixe dans app-header.tsx)
  if (VITRINE) return { head: "Démo · données fictives", short: "Démo", alerts: [], facts: [], note: "", action: null }
  return {
    head: "Collecteur en ligne",
    short: "En ligne",
    alerts: err
      ? [
          ["Base injoignable", "Ce navigateur n'arrive pas à joindre Supabase. Vérifie ta connexion et l'URL dans Réglages, section Source des données.", "TypeError: Failed to fetch", "settings"],
          ["Jeton Twitch refusé", "Twitch n'accepte plus le jeton : les viewers et les lives ne sont plus relevés. Génère-en un nouveau dans Réglages, section API Twitch.", "jeton refusé (401), régénère-le dans Réglages", "settings"],
        ]
      : [],
    facts: [
      ["Chaînes suivies", "12"],
      ["Viewers actifs aujourd'hui", "4 321"],
      ["Temps d'écoute au total", "3 j 4 h"],
      ["Dernier signal du collecteur", "il y a 42 s"],
      ["Base de données", "212 Mo sur 500"],
    ],
    note: "",
    action: null,
  }
}

// Rosters : des viewers fictifs (v0, v1…) répartis sur les 4 chaînes avec des recouvrements connus
// (v0-v3999 : orbitale ; v3000-v6999 : perseide ; v6500-v9999 : cassiope ; v0-v499 + v9500-v10999 : novae)
// 2.5.0, « Partager cette vue » : trois chaînes de plus pour éprouver les garde-fous de l'image. borealis partage son chat avec
// zenith (300 de ses 320 viewers actifs y écrivent aussi : 94 %, au-dessus des 80 % du chat partagé) ; quasar n'a que 6 viewers
// actifs en commun avec orbitale (sous le seuil de 10).
const ROSTER_CHANS = ["orbitale", "perseide", "cassiope", "novae", "zenith", "borealis", "quasar"] // dans l'ordre des ensembles U ci-dessous
function rostersDemo(): RostersData {
  const range = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => "v" + (a + i))
  const U = [range(0, 4000), range(3000, 7000), range(6500, 10000), [...range(0, 500), ...range(9500, 11000)],
    range(20000, 21500), [...range(21000, 21300), ...range(22000, 22020)], [...range(30000, 30600), ...range(0, 6)]]
  const key = clePeriode(), auj = key === "today", span = demoRollups(key) ? (key === "all" ? 366 : (JOURS_DE[key] ?? 7) - 1) : 0
  const noms = ROSTER_CHANS, communs = (i: number, j: number) => { const s = new Set(U[i]); return U[j].filter((u) => s.has(u)).length }
  return {
    span, today: auj,
    proches: span ? {
      top: noms.map((c, i) => ({ c, n: U[i].length })).sort((a, b) => b.n - a.n).map((x) => x.c), label: "",
      duos: noms.flatMap((a, i) => noms.slice(i + 1).map((b, k) => ({ a, b, n: communs(i, i + 1 + k) / 8 }))).filter((p) => p.n > 0).sort((x, y) => y.n - x.n).slice(0, 5),
    } : null,
    chans: ROSTER_CHANS.map((c, i) => {
      const msgs = U[i].length * (3 + (i % 4))
      return { c, color: catOf(c).color, img: "", users: new Set(U[i]), msgs, msgsLong: span ? msgs * Math.min(span, HISTO) : null, ...(auj ? { avg: catOf(c).avg, peak: Math.round(catOf(c).avg * 1.2) } : {}) }
    }),
  }
}

// Rosters de démo (2.5.0), posés dans ce navigateur au premier passage sur ?demo=rosters (&exemples=non : aucun, pour voir l'état
// vide) : un nom long avec le chat partagé borealis · zenith, et un duo sous 10 viewers actifs en commun.
export function seedRosters() {
  const KEY = "twitch-overlap-rosters-v2"
  if (new URLSearchParams(location.search).get("exemples") === "non") return
  try {
    const cur = JSON.parse(localStorage.getItem(KEY) || "[]") as { id: string }[]
    const t = Date.now()
    const mk = (id: string, name: string, description: string, channels: string[]) => ({ id, name, description, channels, created_at: t, updated_at: t })
    const demo = [
      mk("demo-partage", "Les soirées co-stream du jeudi soir avec toute la bande de l'observatoire et leurs invités", "Roster de démo : nom long, chat partagé.", ["orbitale", "perseide", "cassiope", "novae", "zenith", "borealis"]),
      mk("demo-duo", "Duo quasar · orbitale", "Roster de démo : moins de 10 viewers actifs en commun.", ["quasar", "orbitale"]),
      mk("demo-trio", "Trio des grandes chaînes", "Roster de démo : trois chaînes dont les audiences se recoupent un peu.", ["orbitale", "perseide", "cassiope"]),
    ]
    const missing = demo.filter((d) => !cur.some((r) => r.id === d.id))
    if (missing.length) localStorage.setItem(KEY, JSON.stringify([...cur, ...missing]))
  } catch { /* localStorage indisponible */ }
}

// Historique : n jours agrégés fictifs (courbes qui montent avec un creux le week-end), pour voir la section « Historique » de Par chaîne
function historyDemo(c: string, n: number): ChannelHistory {
  const k = Math.max(0.35, catOf(c).avg / 6000)
  const days = Array.from({ length: n }, (_, i) => {
    const t = new Date(Date.now() - (n - i) * 86400000), wk = [0, 6].includes(t.getDay()) ? 1.35 : 1
    const base = catOf(c).avg * (0.62 + (i / n) * 0.24) * wk
    const avg = Math.round(base), chatters = Math.round(base * 0.44)
    return { d: t.toLocaleDateString("sv-SE"), chatters, msgs: chatters * 14, mins: 240 + ((i * 37) % 200), peak: Math.round(avg * (1.14 + ((i * 7) % 5) / 40)), avg, out: Math.round(chatters * 0.08), in: Math.round(chatters * 0.07) }
  })
  const who = (x: string, col: string, n2: number, raid: number) => ({ c: x, color: col, img: "", n: n2, raid })
  const o = CAT.filter((x) => x.c !== c).sort((a, b) => Number(b.grp === catOf(c).grp) - Number(a.grp === catOf(c).grp))
  // une journée absente des résumés, et deux sans aucun viewer relevé : les courbes par jour doivent le dire, pas tomber à zéro
  if (n > 12) { for (const x of [days[n - 6], days[n - 7]]) { x.peak = 0; x.avg = 0; x.chatters = Math.round(x.chatters / 7) } days.splice(n - 14, 1) }
  const vers = (ns: number[], de: number, raids: number[]) => ns.map((v, i) => who(o[(i + de) % o.length].c, o[(i + de) % o.length].color, Math.max(1, Math.round(v * k)), raids.includes(i) ? 48 : 0))
  return { days, out: vers([612, 540, 310, 204, 120, 43], 0, [1]), in: vers([540, 320, 204, 160, 90], 1, [0, 3]) }
}

// Viewers uniques sur 7, 30 ou 90 jours (esquisses HyperLogLog) : valeurs fictives, la réunion est plus petite que la somme (chevauchement)
function reachDemo(chans: string[], days: number): PeriodReach {
  const n = (c: string) => Math.round((2400 + 1100 * Math.max(0.35, catOf(c).avg / 6000)) * Math.sqrt(days))
  const per = chans.map((c) => ({ c, n: n(c) })).sort((a, b) => b.n - a.n)
  const gross = per.reduce((s, x) => s + x.n, 0)
  const d = (k: number) => new Date(Date.now() - k * 86400000).toLocaleDateString("sv-SE")
  return { from: d(Math.min(days, 12)), to: d(1), days: Math.min(days, 12), net: Math.round(gross * 0.82), chans: per }
}

// Chevauchement sur la durée : lignes fictives des rollups quotidiens (12 journées terminées, comme reachDemo). novae n'a que
// 6 journées à 20 viewers actifs ou plus : ses paires sont écartées. orbitale·cassiope a 19 viewers en commun par jour (fragile),
// orbitale·perseide 20 (non fragile). Une chaîne hors démo reçoit des chiffres tirés de son nom.
// &chevauchement=court : 5 journées seulement ; =erreur : lecture impossible (&histo=non : pas de base)
// Sert aussi aux recoupements de la Vue d'ensemble en personnes-jours (appel avec « max ») : &recouproll=non (base sans la table), =vide
// (aucune journée résumée), =erreur (lecture en échec) : les trois gardent le détail brut ; =trou : une journée manque ; =rien : aucun
// commun ; &histo=1 : une seule journée
function overlapRowsDemo(chans: string[], days: number, mode: string | null) {
  const n = Math.min(days, mode === "court" ? 5 : 12)
  const hash = (s: string) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 9973, 7)
  const actives: { d: string; c: string; unique_chatters: number }[] = []
  const shared: { d: string; a: string; b: string; shared_viewers: number; a_only: number; b_only: number }[] = []
  for (let back = n; back >= 1; back--) {
    const d = new Date(Date.now() - back * 86400000).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" })
    const day = chans.map((c) => ({ c, u: c === "novae" && back > 6 ? 8 : 600 + (hash(c) % 2400) + ((back * 53 + hash(c)) % 200) }))
    for (const x of day) actives.push({ d, c: x.c, unique_chatters: x.u })
    for (let i = 0; i < day.length; i++)
      for (let j = i + 1; j < day.length; j++) {
        const [a, b] = [day[i], day[j]].sort((x, y) => (x.c < y.c ? -1 : 1))
        const rate = (1 + (hash(a.c + b.c) % 14)) / 100
        const edge = ({ "cassiope orbitale": 19, "orbitale perseide": 20 } as Record<string, number>)[a.c + " " + b.c]
        // 2.5.0 : zenith · borealis au chat partagé (90 % de la plus petite chaque jour) ; orbitale · quasar : 6 en commun par jour
        const v = a.c + " " + b.c === "borealis zenith" ? Math.round(Math.min(a.u, b.u) * 0.9)
          : a.c + " " + b.c === "orbitale quasar" ? 6
          : edge ? edge + ((back % 3) - 1) : Math.round(Math.min(a.u, b.u) * rate * (0.7 + ((back * 7 + hash(b.c)) % 10) / 16))
        // 2.5.1 : cassiope · novae en chat partagé deux soirs (60 % de la plus petite) : journées « chat partagé probable » si elles
        // tombent avant le 12/12/2026 (SHARED_CHAT_FIXED_FROM) ; zenith · borealis (90 %) l'est chaque jour d'avant cette date
        const w = a.c + " " + b.c === "cassiope novae" && (back === 3 || back === 4) ? Math.round(Math.min(a.u, b.u) * 0.6) : v
        if (w > 0) shared.push({ d, a: a.c, b: b.c, shared_viewers: w, a_only: a.u - w, b_only: b.u - w })
      }
  }
  return { actives, shared }
}

// Fidélité du chat : la part de personnes-jours de viewers actifs partis ailleurs dépend de la chaîne (haut, milieu, bas du classement fictif des chaînes suivies) ;
// &sticky=bas ou &sticky=haut force le rang, &sticky=petit : petite chaîne (sous 200 personnes-jours de viewers actifs, pas de score), &sticky=peu : trop peu de viewers actifs pour mesurer
function stickyDemo(c: string, n: number, mode: string | null): ChannelSticky {
  const k = Math.max(0.35, catOf(c).avg / 6000)
  const rate = mode === "bas" ? 0.16 : mode === "haut" ? 0.03 : [0.03, 0.07, 0.15, 0.1][Math.max(0, CAT.indexOf(catOf(c))) % 4]
  const days = Array.from({ length: n }, (_, i) => {
    const t = new Date(Date.now() - (n - i) * 86400000)
    const actives = mode === "peu" ? (i < 3 ? 4 : 0) : mode === "petit" ? 4 : Math.round((900 + 350 * k) * (0.85 + (i / n) * 0.3))
    return { d: t.toLocaleDateString("sv-SE"), actives, leavers: Math.round(actives * rate * (0.8 + ((i * 7) % 5) / 12)) }
  })
  return { days, actives: days.reduce((s, d) => s + d.actives, 0), leavers: days.reduce((s, d) => s + d.leavers, 0), net: { n: 12, q1: 89.1, med: 93, q3: 96.3 } }
}

// « Jour par jour » de la Vue d'ensemble : les journées passées fictives de network_history. Par défaut, peu de jours (4), le pic
// connu seulement pour les 2 derniers. &histo=plein : toute la durée ; =1 : une journée ; =ancien : schema.sql pas rejoué (les clés
// actives, peak, peakAt sont absentes) ; =trou : une journée sans agrégat au milieu ; =non : pas de base
function historyDays(days: number) {
  const m = new URLSearchParams(location.search).get("histo")
  return m === "plein" ? days - 1 : m === "1" ? 1 : Math.min(days - 1, m === "trou" ? 5 : 4)
}
function networkDemo(days: number): NetworkHistory {
  const m = new URLSearchParams(location.search).get("histo")
  const n = historyDays(days)
  const list = Array.from({ length: n }, (_, i) => {
    const back = n - i, t = new Date(Date.now() - back * 86400000), wk = [0, 6].includes(t.getDay()) ? 1.2 : 1
    const k = wk * (0.93 + 0.07 * Math.sin(i * 1.7))
    const row = { d: dayStr(back), msgs: Math.round(402_000 * k), avg: Math.round(52_000 * k), chans: 11 + (i % 3) }
    const full = m === "plein" || back <= 2
    return m === "ancien" ? row : { ...row, actives: Math.round(24_100 * k), peak: full ? Math.round(61_200 * k) : null, peakAt: full ? t.setHours(21, 14) : null }
  }).filter((_, i) => !(m === "trou" && i === 2))
  const who = (c: string, color: string, msgs: number, avg: number) => ({ c, color, img: "", msgs, avg })
  return { days: list, top: [who("orbitale", "#3987e5", 98432 * n, 14520), who("perseide", "#d95926", 71204 * n, 6230), who("cassiope", "#199e70", 52310 * n, 5870), who("novae", "#c98500", 24172 * n, 2232)] }
}

// ---------- Réglages ----------
// Tout est simulé en mémoire : aucune adresse n'est appelée, rien n'est écrit. Paramètres : &base=local|vide|attente|erreur|refus (relié
// sinon), &api=non|erreur|attente, &chaines=40 (chaînes en plus) ou &chaines=0 (aucune), &copie=vide ; pour les suggestions, &raids=vide|non|erreur|attente.
type EtatBase = SettingsData["sbEtat"]
const REG_MAX = 100
/** Chaînes que la recherche trouve en plus des chaînes suivies : mêmes raideurs que sur Par chaîne et Audiences, toutes fictives. */
const REG_AUTRES: { login: string; name: string; viewers: number | null; game: string; lang: string }[] = [
  { login: "magellan", name: "Magellan", viewers: 2640, game: "Astro Tactique", lang: "fr" },
  { login: "capella_nord", name: "Capella Nord", viewers: null, game: "", lang: "fr" },
  { login: "phobos22", name: "Phobos 22", viewers: 410, game: "Discussion", lang: "fr" },
  { login: "la_station_du_dimanche_soir", name: "La station du dimanche soir", viewers: null, game: "", lang: "fr" },
  { login: "orion_radio", name: "Orion Radio", viewers: 1120, game: "Discussion", lang: "fr" },
  { login: "port_cosmos", name: "Port Cosmos", viewers: 96, game: "Arène Stellaire", lang: "en" },
]
function installReglages() {
  const q = new URLSearchParams(location.search), plus = q.get("chaines")
  let base: EtatBase = (["local", "vide", "attente", "erreur"] as const).find((x) => x === q.get("base")) ?? "ok"
  let api: SettingsData["apiEtat"] = q.get("api") === "non" ? "vide" : (["erreur", "attente"] as const).find((x) => x === q.get("api")) ?? "ok"
  let chans = plus === "0" ? [] : [...CAT.map((x) => x.c), ...Array.from({ length: Math.min(REG_MAX - CAT.length, Number(plus) || 0) }, (_, i) => `etape_${String(i + 1).padStart(2, "0")}`)]
  let chansMsg = q.get("base") === "refus" ? "Échec du retrait : le code du tableau de bord est refusé par la base." : ""
  let msg = { sb: "", api: "", db: "" }, cherche: SettingsData["addSearch"] = null, rien = q.get("copie") === "vide"
  const nuage = () => base !== "local", relie = () => base !== "local" && base !== "vide"
  const SB: Record<EtatBase, string> = {
    local: "", attente: "Connexion…", vide: "Colle l'URL et la clé publique du projet Supabase du collecteur.", erreur: "Erreur : la base n'a pas répondu (délai dépassé)",
    ok: "Connecté · dernière synchro il y a 20 s · collecteur vu il y a 1 min · base 212 Mo / 500",
  }
  const API = { vide: "API non configurée.", ok: "API connectée.", erreur: "Erreur : jeton refusé (401), régénère-le dans Réglages", attente: "API configurée, test au prochain démarrage." }
  const envoyer = () => {
    const cat = new Map(CAT.map((x) => [x.c, x]))
    window.dispatchEvent(new CustomEvent<SettingsData>("legacy:settings", { detail: {
      mode: nuage() ? "cloud" : "local", modeNote: "",
      sbUrl: relie() ? "https://exemple-fictif.supabase.co" : "", sbKey: relie() ? "sb_publishable_exemple" : "", sbCode: relie() ? "exemple" : "",
      sbMsg: msg.sb || SB[base], sbEtat: base, sbVu: base === "ok" ? "dernière synchro il y a 20 s · collecteur vu il y a 1 min" : "",
      chans: chans.map((c) => ({ c, color: cat.get(c)?.color ?? "#8a8a93", img: "", live: base === "ok" && cat.get(c)?.v != null })), chanLimit: relie() ? REG_MAX : null, chansMsg,
      addSearch: cherche && { ...cherche, items: cherche.items.map((x) => ({ ...x, followed: chans.includes(x.login) })) },
      apiReady: api !== "vide", apiEtat: api, pendingLocal: [], clientId: api === "vide" ? "" : "identifiant-fictif", token: api === "vide" ? "" : "exemple", apiMsg: msg.api || API[api],
      dbNote: nuage() ? "Les données sont dans la base Supabase du collecteur ; ce navigateur en garde une copie pour s'afficher vite. Le texte des messages n'est jamais stocké, et les pseudos sont remplacés par une empreinte. Dans la base, le détail par minute est gardé 7 jours, les présences 1 jour en plus du jour en cours, les relevés de viewers 3 jours et les événements 3 jours (réglables dans config.json)." : "Tout reste dans ce navigateur. Le texte des messages n'est jamais stocké, et les pseudos sont remplacés par une empreinte. Le détail par minute est gardé 14 jours ; le reste 30 ou 60 jours.",
      dbMsg: msg.db, dbLignes: rien ? { presence: 0, minutes: 0, releves: 0, evenements: 0 } : { presence: 48216, minutes: 7604, releves: 3128, evenements: 1942 },
      garde: nuage() ? { minutes: 7, presence: 1, releves: 3, evenements: 3 } : null,
    } }))
    msg = { sb: "", api: "", db: "" } // messages ponctuels : affichés une fois, comme dans l'ancien code
  }
  const attendre = (ms: number) => new Promise((f) => setTimeout(f, ms))
  const ajouter = (l: string[]) => { const n = l.filter((c) => !chans.includes(c)), place = relie() ? REG_MAX - chans.length : Infinity, ok = n.slice(0, place); chans = [...chans, ...ok]; return ok }
  window.renderSettings = envoyer
  window.runAddSearch = async (texte) => {
    const t = texte.trim().toLowerCase().replace(/^(https?:\/\/)?(www\.)?twitch\.tv\//, "").replace(/^@/, "")
    if (!t) { cherche = null; return envoyer() }
    const valide = /^[a-z0-9_]{2,25}$/.test(t)
    if (api === "vide") { cherche = { msg: valide ? "" : "Pseudo invalide : seulement des lettres, des chiffres et _. Configure l'API Twitch dans « Source et API » pour chercher par nom.", items: valide ? [{ login: t, name: t, img: "", live: false, viewers: null, lang: "", game: "", unchecked: true, followed: false }] : [] }; return envoyer() }
    cherche = { msg: "Recherche…", items: [] }
    envoyer()
    await attendre(350)
    if (api === "erreur") { cherche = { msg: "Recherche impossible (jeton refusé). Tu peux quand même ajouter le pseudo tel quel :", items: [{ login: t, name: t, img: "", live: false, viewers: null, lang: "", game: "", unchecked: true, followed: false }] }; return envoyer() }
    const tout = [...CAT.map((x) => ({ login: x.c, name: x.nom, viewers: x.v, game: x.game, lang: "fr" })), ...REG_AUTRES]
    const items = tout.filter((x) => x.login.includes(t) || x.name.toLowerCase().includes(t)).slice(0, 8).map((x) => ({ ...x, img: "", live: x.viewers != null, unchecked: false, followed: false }))
    cherche = { msg: items.length ? "" : `Aucun streamer trouvé pour « ${texte.trim()} ».`, items }
    envoyer()
  }
  window.addFromSearch = (login) => { chansMsg = ajouter([login]).length ? `${login} ajoutée (démo : rien n'est envoyé).` : ""; envoyer() }
  window.removeChan = (c) => { chans = chans.filter((x) => x !== c); chansMsg = `${c} retirée (démo : rien n'est envoyé).`; envoyer() }
  window.addChanList = (texte) => {
    const t = [...new Set(texte.split(/[\s,;]+/).filter(Boolean).map((x) => x.replace(/^(https?:\/\/)?(www\.)?twitch\.tv\//i, "").replace(/^@/, "").toLowerCase()))]
    const bons = t.filter((x) => /^[a-z0-9_]{2,25}$/.test(x)), invalid = t.filter((x) => !bons.includes(x)), neufs = bons.filter((x) => !chans.includes(x)), mis = ajouter(neufs)
    chansMsg = ""
    envoyer()
    const over = neufs.slice(mis.length), rest = [...invalid, ...over].join("\n")
    const report = [mis.length ? `${mis.length} ajoutée(s)` : "Aucune chaîne ajoutée", bons.length - neufs.length ? `${bons.length - neufs.length} déjà suivie(s)` : "", invalid.length ? `pseudo(s) invalide(s) : ${invalid.join(", ")}` : "", over.length ? `au-delà de la limite de ${REG_MAX} : ${over.join(", ")}` : ""].filter(Boolean).join(" · ")
    return { added: mis.length, already: bons.length - neufs.length, invalid, over, result: relie() && mis.length ? attendre(900).then(() => ({ rest, report, tone: rest ? "bad" as const : "good" as const })) : null }
  }
  const relier = async () => { msg.sb = "Connexion…"; envoyer(); await attendre(700); base = "ok"; envoyer() }
  window.saveSupabase = relier
  window.saveBoardCode = relier
  window.settingsMode = async (m) => { base = m === "local" ? "local" : "vide"; envoyer() }
  window.genToken = async () => { msg.api = "Génération…"; envoyer(); await attendre(700); api = "ok"; msg.api = "API connectée. Jeton simulé : aucune demande n'est partie vers Twitch."; envoyer(); return true }
  window.exportDb = () => { msg.db = "Démo : la sauvegarde n'est pas produite ici."; envoyer() }
  window.importDbFile = async () => { msg.db = "Sauvegarde restaurée (démo : le fichier n'a pas été lu)."; envoyer() }
  window.forceFullResync = async () => { await attendre(900); return true }
  window.resetDb = async () => { rien = true; envoyer(); if (relie()) { await attendre(900); rien = false; envoyer() } }
}

export function installDemo() {
  // l'ancien code se charge après le premier rendu : on remplace ses fonctions dès qu'elles existent
  const id = setInterval(() => {
    if (!window.renderOverview) return
    clearInterval(id)
    window.renderOverview = () => window.dispatchEvent(new CustomEvent("legacy:overview", { detail: many(chatZero(demo())) }))
    // la liste de l'ancien code ne connaît pas toutes les chaînes fictives : celle qu'on vient d'ouvrir (data-open) passe devant
    let ouverte = ""
    document.addEventListener("click", (e) => {
      const c = (e.target as Element).closest?.<HTMLElement>("[data-open]")?.dataset.open
      if (c) ouverte = CAT.some((x) => x.c === c) ? c : ""
    }, true)
    window.renderChannel = () => {
      const sel = document.getElementById("chanSel") as HTMLSelectElement | null
      window.dispatchEvent(new CustomEvent("legacy:channel", { detail: channelDemo(ouverte || sel?.value || CAT[0].c) }))
    }
    // la chaîne choisie dans Chat (data-chat), puis dans Clip (data-clip) : l'ancien code redessine la page après le clic
    let chat = new URLSearchParams(location.search).get("chaine") ?? "*"
    document.addEventListener("click", (e) => { chat = (e.target as Element).closest?.<HTMLElement>("[data-chat]")?.dataset.chat ?? chat }, true)
    window.renderChat = () => window.dispatchEvent(new CustomEvent("legacy:chat", { detail: chatDemo(chat) }))
    let clip = new URLSearchParams(location.search).get("chaine") ?? "*"
    document.addEventListener("click", (e) => { clip = (e.target as Element).closest?.<HTMLElement>("[data-clip]")?.dataset.clip ?? clip }, true)
    window.renderClip = () => window.dispatchEvent(new CustomEvent("legacy:clip", { detail: clipDemo(clip) }))
    window.renderGame = () => window.dispatchEvent(new CustomEvent("legacy:game", { detail: gameDemo() }))
    window.renderOverlap = () => window.dispatchEvent(new CustomEvent("legacy:overlap", { detail: overlapDemo() }))
    window.setOverlapFilter = (f: string) => { overlapFilter = f; window.renderOverlap?.(null) }
    window.renderFlows = () => {
      const q = new URLSearchParams(location.search).get("byday"), max = clePeriode() === "7d" ? 6 : 29
      const d = flowsDemo(), n = audParam() === "vide" ? 0 : Math.max(0, Math.min(max, q == null ? max : Number(q) || 0))
      if (clePeriode() === "7d") { if (q !== "non") d.byDay = byDayDemo(n) }
      else if (clePeriode() !== "today") d.carte = q === "non" ? null : carteDemo(d, n)
      window.dispatchEvent(new CustomEvent("legacy:flows", { detail: d }))
    }
    // &histo=non : base pas à jour ; &histo=1 : une seule journée agrégée
    const histo = () => new URLSearchParams(location.search).get("histo")
    window.channelHistory = async (c, days) => (histo() === "non" ? null : historyDemo(c, histo() === "1" ? 1 : days > 90 ? HISTO : days))
    window.channelLives = async (c) => livesDemo(c)
    window.periodReach = async (chans, days) => {
      if (histo() === "non") return null
      if (chans[0] !== "*") return reachDemo(chans.slice(0, 30), days) // comme la fonction SQL : 30 chaînes lues, pas plus
      const n = historyDays(days) // réseau entier : cohérent avec les journées de « Jour par jour »
      return { from: dayStr(n), to: dayStr(1), days: n, net: Math.round(24_100 * (1 + Math.sqrt(n))), chans: [] }
    }
    // 2.5.1 : chat partagé probable sur le détail brut (Carte, « En commun » d'Audiences). Lignes datées du 10/12/2026, avant la date
    // de bascule, quel que soit le jour de la démo : cassiope · novae (Audiences) et zenith · borealis (Carte) ; &partage=non : aucune
    window.sharedChatRows = async () => new URLSearchParams(location.search).get("partage") === "non" ? [] : [
      { d: "2026-12-10", a: "zenith", b: "borealis", shared_viewers: 300, a_only: 900, b_only: 20 },
      { d: "2026-12-10", a: "cassiope", b: "novae", shared_viewers: 410, a_only: 220, b_only: 90 },
    ]
    window.overlapRows = async (chans, days, max) => {
      const mode = new URLSearchParams(location.search).get(max ? "recouproll" : "chevauchement")
      if (mode === "erreur") throw new Error("Supabase 500 (démo)")
      if (histo() === "non" || (max && mode === "non")) return null
      if (!max) return { ...overlapRowsDemo(chans, days, mode), kept: chans }
      // Vue d'ensemble : comme overlapRows (legacy.js), la matrice ne porte que sur les « max » chaînes les plus actives
      const all = overlapRowsDemo(chans, mode === "vide" ? 0 : histo() === "1" ? 1 : days, null)
      const gap = mode === "trou" ? dayStr(3) : ""
      const actives = all.actives.filter((r) => r.d !== gap)
      const sum = new Map<string, number>()
      for (const r of actives) sum.set(r.c, (sum.get(r.c) ?? 0) + r.unique_chatters)
      const kept = [...sum.keys()].sort((a, b) => sum.get(b)! - sum.get(a)! || a.localeCompare(b)).slice(0, max)
      const shared = mode === "rien" ? [] : all.shared.filter((r) => r.d !== gap && kept.includes(r.a) && kept.includes(r.b))
      return { actives, shared, kept }
    }
    // &sticky=bas|haut : chaîne en bas ou en haut du classement de fidélité ; &sticky=peu : trop peu de viewers actifs (&histo=non couvre aussi la fidélité)
    const sticky = () => new URLSearchParams(location.search).get("sticky")
    // &rythme=vide : pas encore 14 journées ; &rythme=calme : aucune chaîne ne sort de son rythme ; &histo=non : base pas à jour
    window.channelsRhythm = async () => {
      const m = new URLSearchParams(location.search).get("rythme")
      if (histo() === "non") return null
      if (m === "vide") return []
      const mk = (i: number, base: number, recent: number, sd: number) => ({ c: CH[i][0], color: CH[i][1], img: "", nr: 7, nb: 14, recent, base, sd })
      return m === "calme" ? [mk(0, 4000, 4100, 300), mk(1, 5200, 5000, 400)] : [mk(0, 4000, 5600, 350), mk(1, 5200, 3900, 420), mk(2, 6100, 6200, 500), mk(3, 90, 130, 60)]
    }
    window.channelSticky = async (c, days) => (histo() === "non" ? null : stickyDemo(c, histo() === "1" ? 1 : days, sticky()))
    // &ecoute=trous : journées mal écoutées (lacunaires et partielles) ; sans ce paramètre, tout est complet
    window.dailyCoverage = async (days, c) => {
      const trous: Record<number, number> = new URLSearchParams(location.search).get("ecoute") === "trous" ? { 1: 0.19, 2: 0.71, 3: 0.62, 4: 0.88, 5: 0.42, 9: 0.58 } : {}
      const list = c ? [c] : CH.map((x) => x[0])
      return { chans: list.map((x) => ({ c: x, added: 0 })), rows: Array.from({ length: days }, (_, i) => i + 1).flatMap((n) => list.map((x) => ({ d: dayStr(n), c: x, listened_s: Math.round(86400 * (trous[n] ?? 1)) }))) }
    }
    window.networkHistory = async (days) => (histo() === "non" ? null : networkDemo(days))
    // la ligne de période sous le titre vient de la base locale, vide en démo (« Pas encore de relevé ») : plage fictive
    const realPeriod = window.periodInfo!
    window.periodInfo = () => {
      const p = realPeriod()
      if (audParam() === "vide") return p
      const rollups = demoRollups(p.key)
      const days = p.key === "today" ? 1 : rollups ? DETAIL_DAYS : p.key === "7d" ? 7 : p.key === "30d" ? 30 : p.key === "90d" ? 90 : 5
      const dm = (back: number) => new Date(Date.now() - back * 86400000).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })
      const plage = (n: number) => (n === 1 ? `Aujourd'hui, ${dm(0)}` : `Du ${dm(n - 1)} au ${dm(0)} (${n} jours)`)
      // avec résumés, la demande remonte plus loin que le détail (DETAIL_DAYS) : les blocs sans résumé portent leur étiquette
      const demandes = !rollups ? days : p.key === "7d" ? 7 : p.key === "30d" ? 30 : HISTO + 1
      const court = rollups ? `depuis le ${dm(DETAIL_DAYS - 1)}` : ""
      const detail = { pres: court, snaps: court, mins: rollups && p.key !== "7d" ? `depuis le ${dm(6)}` : "", textes: rollups && (p.key === "all" || p.key === "90d") ? "30 derniers jours" : "", raids: "" }
      return { ...p, rollups, range: plage(days), asked: plage(demandes), days: demandes, detail }
    }
    window.raidExchanges = raidExchangesDemo
    window.raidBilans = raidBilansDemo
    window.raidFactRows = raidFactRowsDemo
    window.raidSuggestions = async () => {
      const m = new URLSearchParams(location.search).get("raids")
      if (m === "non") return null
      if (m === "erreur") throw new Error("la base n'a pas répondu (délai dépassé)")
      if (m === "attente") return new Promise(() => {})
      const h = 3600e3, now = Date.now()
      const L: [string, number, number, string[]][] = [
        ["magellan", 3, 5400, ["orbitale"]], ["orion_radio", 4, 1840, ["quasar", "lyrae", "zenith", "helios"]], ["la_station_du_dimanche_soir", 1, 1250, ["orbitale"]], ["capella_nord", 2, 560, ["orbitale", "novae"]],
        ["triton_sud", 2, 350, ["orbitale", "ganymede"]], ["phobos22", 1, 255, ["orbitale"]], ["callisto_b", 1, 165, ["orbitale"]], ["vega_plateau", 1, 120, ["orbitale"]], ["mira_en_orbite", 2, 90, ["borealis"]],
        ["port_cosmos", 2, 64, ["lyrae"]], ["iris_nova", 1, 58, ["zenith"]], ["halo_ouest", 1, 31, ["borealis"]],
      ]
      return { since: now - 15 * 24 * h, items: m === "vide" ? [] : L.map(([c, raids, viewers, to], k) => ({ c, raids, viewers, to, last: now - (k + 3) * 20 * h })) }
    }
    window.renderRosters = () => window.dispatchEvent(new CustomEvent("legacy:rosters", { detail: rostersDemo() }))
    // étiquette d'une estimation qui commence après le début de la période (sinceLabel, legacy.js)
    window.sinceLabel = (first) => {
      const key = clePeriode()
      if (!demoRollups(key) || key === "all" || first <= dayStr((JOURS_DE[key] ?? 7) - 1)) return ""
      return `depuis le ${new Date(first + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}`
    }
    // pilule d'état : collecteur en ligne ; ?demo&etat=erreur : synchro et API en échec (problèmes affichés avant l'état)
    window.statusOf = () => statusDemo(new URLSearchParams(location.search).get("etat") === "erreur")
    const t = new URLSearchParams(location.search).get("demo")
    // anneaux des planètes : l'ancien code les calcule d'après la base locale, vide ici (sauf sur la Carte, qui la remplit) :
    // on fige les trois chaînes les plus fortes de la démo
    if (t !== "map") {
      const ring = new Set(["orbitale", "perseide", "cassiope"])
      Object.defineProperty(window, "planetRing", { get: () => ring, set: () => {}, configurable: true })
    }
    if (t === "map" || new URLSearchParams(location.search).has("carte")) seedMap()
    if (t === "rosters" || VITRINE) seedRosters() // vitrine : la page Rosters est remplie dès l'arrivée
    installReglages()
    // les anciennes adresses des onglets Chevauchement et Flux mènent à Audiences
    const old = t === "overlap" || t === "flows" || t === "flows-map"
    window.showTab?.(old || t === "audiences" ? "audiences" : t === "channel" || t === "chat" || t === "clip" || t === "game" || t === "rosters" || t === "settings" || t === "map" ? t : "overview")
    // ?demo&hover=0.4 : simule le survol du premier graphique à 40 % de sa largeur (pour vérifier l'infobulle)
    const hv = Number(new URLSearchParams(location.search).get("hover"))
    if (hv > 0) setTimeout(() => {
      const hit = document.querySelector<SVGRectElement>('[role=group] svg rect[fill="transparent"]')
      if (!hit) return
      hit.closest("[role=group]")?.scrollIntoView({ block: "center" })
      const b = hit.getBoundingClientRect()
      hit.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: b.left + b.width * hv, clientY: b.top + 40, pointerType: "mouse" }))
    }, 1200)
  }, 50)
}
