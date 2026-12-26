// « Partager cette vue » (2.4.0, D10-1 et D10-2) : logique pure de l'image de la Carte, sans DOM ni canvas.
// Le moteur de la Carte (legacy.js, api.scene) donne la scène ; ici on choisit ce qui entre dans l'image (garde-fous), on écrit
// ses textes, on place planètes, traits et noms ; components/map/share-view.tsx la dessine sur un canvas.
// Garde-fous non négociables (SUIVI.md D10-2) : aucun trait sous 10 viewers actifs en commun ; paires au chat partagé marquées ;
// rien qui mène à la base ou au PC (ni adresse, ni code, ni chemin local, ni métadonnée PNG) ; pas de photo de profil.
import { pairKey } from "./overlap-days.ts"

/** Sous ce nombre de viewers actifs du chat en commun, un lien n'est pas dessiné dans l'image. */
export const SHARE_MIN_COMMON = 10
/** Chat partagé : part des viewers actifs en commun, rapportée à la plus petite des deux chaînes, strictement au-dessus. */
export const SHARED_CHAT_SHARE = 0.8

export type ShareFormat = "paysage" | "carre"
/** Thème de l'image, au choix dans la fenêtre de partage et sombre au départ, quel que soit celui de la page (SUIVI.md D25-11). */
export type ShareTheme = "sombre" | "clair"
/** Taille logique de l'image (pixels CSS) ; elle est dessinée en 2× (SHARE_SCALE). */
export const SHARE_SIZES: Record<ShareFormat, { w: number; h: number }> = { paysage: { w: 1600, h: 900 }, carre: { w: 1080, h: 1080 } }
export const SHARE_SCALE = 2

export type FocusKind = "carte" | "constellation" | "paire" | "chaine" | "groupe"
export interface ScenePlanet {
  name: string
  /** position vue de face, à l'échelle 1 de la carte (pixels de la carte) ; r : rayon à cette échelle */
  x: number; y: number; r: number
  color: string
  /** viewers en direct (0 hors ligne) */
  viewers: number; live: boolean
  /** viewers actifs du chat relevés sur la fenêtre des liens */
  active: number
  /** étoile d'un système (nom en gras sur la carte) */
  star: boolean
}
/** Un lien : n viewers actifs du chat en commun entre a et b. */
export interface SceneLink { a: string; b: string; n: number }
/** Ce que la carte montre (MapApi.scene) : cadre, filtres, planètes, liens, et ce qui est mis en avant. */
export interface MapScene {
  w: number; h: number
  view: "all" | "groups" | "sel"
  /** en direct seulement */
  live: boolean
  /** filtre de langue (« * » : toutes ; vide en vue Ma sélection) ; jeu filtré (vide : tous) */
  lang: string; game: string
  /** début des liens (« 25 novembre ») ; vide sans données */
  since: string
  planets: ScenePlanet[]
  links: SceneLink[]
  /** core : chaînes au cœur de la mise en avant (choisie, constellation, paire, étoile du groupe) ; set : toutes celles mises en avant */
  focus: { kind: FocusKind; core: string[]; set: string[] }
  /** 2.5.1 : paires au chat partagé probable sur les journées des liens (clés « a b », noms triés ; ajoutées par React) */
  likely?: string[]
  /** chaînes à l'anneau d'or : les trois de la vue avec le plus de viewers actifs (window.planetRing ; ajoutées par React) */
  rings?: string[]
}

// ---------------------------------------------------------------- garde-fous

/** Paire au chat partagé : plus de 80 % de viewers actifs en commun, rapporté à la plus petite des deux chaînes. */
export const isSharedChat = (n: number, a: number, b: number) => n / Math.max(1, Math.min(a, b)) > SHARED_CHAT_SHARE

/** Nom de chaîne dessinable : lettres, chiffres, « _ », « - », espace ; ni « : », ni « / », ni « \ », ni point. Sinon null. */
export function cleanName(s: string): string | null {
  const t = (s ?? "").trim()
  return /^[\p{L}\p{N}_](?:[\p{L}\p{N}_ -]{0,38}[\p{L}\p{N}_])?$/u.test(t) ? t : null
}

/** Motifs qui ne doivent jamais entrer dans le texte de l'image : adresses, base, chemins locaux. */
const UNSAFE = [/supabase/i, /:\/\//, /\bfile:/i, /\bhttps?:/i, /\bwww\./i, /\b[a-z]:[\\/]/i, /\\/, /\/users\//i, /localhost/i, /127\.0\.0\.1/, /\.(?:co|com|io|net|org|app|dev|fr|html?)\b/i, /x-board-code/i, /codeTableau/i, /eyJ[\w-]{10,}/]

/**
 * Premier texte qui ne doit pas entrer dans l'image (motif interdit, ou valeur secrète de cette installation : adresse de la base,
 * clé, code du tableau, adresse de la page), ou null si tout est sûr.
 */
export function unsafeText(texts: string[], forbidden: string[] = []): string | null {
  const secrets = forbidden.map((s) => (s ?? "").trim().toLowerCase()).filter((s) => s.length >= 4)
  for (const t of texts) {
    const l = t.toLowerCase()
    if (UNSAFE.some((re) => re.test(t)) || secrets.some((s) => l.includes(s))) return t
  }
  return null
}

/** Nom du fichier : neutre, daté du jour de Paris (overlap-carte-, overlap-roster-, overlap-versus-AAAA-MM-JJ.png). */
export function shareFileName(now: Date, kind: "carte" | "roster" | "versus" = "carte"): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now).map((x) => [x.type, x.value]))
  return `overlap-${kind}-${p.year}-${p.month}-${p.day}.png`
}

/** Date de fabrication écrite sur l'image, heure de Paris : « 10 décembre 2026, 14 h 32 ». */
export function shareStamp(now: Date): string {
  const d = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" }).format(now)
  const h = Object.fromEntries(new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(now).map((x) => [x.type, x.value]))
  return `${d}, ${Number(h.hour)} h ${h.minute}`
}

/** Plage de journées en toutes lettres : « du 28 novembre au 9 décembre », « du 13 au 24 décembre », « le 9 décembre » ; l'année est dite si
 *  la plage en change. Vide si une date manque ou ne se lit pas. */
export function sharePlage(from: string | null, to: string | null): string {
  const lire = (d: string | null) => (/^\d{4}-\d\d-\d\d$/.test(d ?? "") ? new Date(`${d}T12:00:00Z`) : null)
  const a = lire(from), b = lire(to)
  if (!a || !b) return ""
  const ans = a.getUTCFullYear() !== b.getUTCFullYear()
  const dire = (d: Date, mois = true) => new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric", ...(mois && { month: "long" }), ...(ans && { year: "numeric" }) }).format(d)
  if (from === to) return `le ${dire(b)}`
  return `du ${dire(a, ans || a.getUTCMonth() !== b.getUTCMonth())} au ${dire(b)}`
}

/** Longueur maximale d'un texte saisi par l'utilisateur dans l'image (nom de roster), en caractères. */
export const SHARE_LABEL_MAX = 60
/**
 * Texte saisi par l'utilisateur (nom de roster) prêt pour l'image : caractères de contrôle et invisibles retirés, espaces resserrés,
 * coupé proprement à max caractères (au dernier mot entier s'il est proche, puis « … »). Il passe ensuite, comme tous les textes de
 * l'image, par unsafeText : une adresse ou un chemin dans le nom bloque l'image.
 */
export function cleanLabel(s: string, max = SHARE_LABEL_MAX): string {
  const t = [...(s ?? "").replace(/[\p{C}]/gu, " ").replace(/\s+/g, " ").trim()]
  if (t.length <= max) return t.join("")
  const cut = t.slice(0, max - 1).join("")
  const sp = cut.lastIndexOf(" ")
  return `${(sp >= max - 16 ? cut.slice(0, sp) : cut).replace(/[\s,;:·–-]+$/u, "")}…`
}

/** Morceaux PNG gardés : image et couleur. Tout le reste (tEXt, iTXt, zTXt, eXIf, tIME…) est retiré : aucune métadonnée. */
const PNG_KEEP = new Set(["IHDR", "PLTE", "tRNS", "IDAT", "IEND", "sRGB", "gAMA", "cHRM", "iCCP", "pHYs"])
/** PNG sans métadonnée : recopie les seuls morceaux d'image (leurs CRC restent justes : chaque morceau est recopié entier). */
export function cleanPng(bytes: Uint8Array): Uint8Array {
  const SIG = [137, 80, 78, 71, 13, 10, 26, 10]
  if (bytes.length < 8 || SIG.some((v, i) => bytes[i] !== v)) throw new Error("pas un PNG")
  const out: Uint8Array[] = [bytes.subarray(0, 8)]
  let at = 8
  while (at + 12 <= bytes.length) {
    const len = ((bytes[at] << 24) | (bytes[at + 1] << 16) | (bytes[at + 2] << 8) | bytes[at + 3]) >>> 0
    const type = String.fromCharCode(...bytes.subarray(at + 4, at + 8))
    const end = at + 12 + len
    if (end > bytes.length) throw new Error("PNG tronqué")
    if (PNG_KEEP.has(type)) out.push(bytes.subarray(at, end))
    at = end
    if (type === "IEND") break
  }
  const r = new Uint8Array(out.reduce((s, c) => s + c.length, 0))
  let o = 0
  for (const c of out) { r.set(c, o); o += c.length }
  return r
}
/** Types des morceaux d'un PNG, dans l'ordre (vérification). */
export function pngChunks(bytes: Uint8Array): string[] {
  const t: string[] = []
  let at = 8
  while (at + 12 <= bytes.length) {
    const len = ((bytes[at] << 24) | (bytes[at + 1] << 16) | (bytes[at + 2] << 8) | bytes[at + 3]) >>> 0
    t.push(String.fromCharCode(...bytes.subarray(at + 4, at + 8)))
    at += 12 + len
  }
  return t
}

// ---------------------------------------------------------------- ce qui entre dans l'image

export interface PickedLink extends SceneLink {
  /** part en commun rapportée à la plus petite des deux (épaisseur du trait, comme sur la carte) */
  share: number
  /** chat partagé : trait en pointillé, épaisseur fixe */
  shared: boolean
}
export interface ShareSelection {
  kind: FocusKind
  /** noms au cœur de la mise en avant, présents dans l'image */
  core: string[]
  planets: ScenePlanet[]
  links: PickedLink[]
  /** liens de la vue écartés parce qu'ils ont moins de 10 viewers actifs en commun */
  dropped: number
  /** paires au chat partagé dessinées en pointillé */
  sharedN: number
  /** planètes au nom non dessinable (écartées de l'image) */
  badNames: number
  /** voisines écartées : mises en avant sur la carte, mais sans aucun trait d'au moins 10 en commun dans l'image */
  orphans: number
}

/**
 * Planètes et liens de l'image : la vue d'ensemble entière, ou seulement ce qui est mis en avant (constellation, paire, chaîne
 * choisie, groupe), avec les mêmes traits que la carte allume. Garde-fous : lien sous 10 en commun écarté ; chat partagé marqué ;
 * planète au nom suspect écartée. Hors vue d'ensemble et paire, une voisine qui ne garde aucun trait est écartée aussi : sa
 * présence seule dirait qu'elle a moins de 10 viewers actifs en commun avec la chaîne choisie.
 */
export function pickShare(scene: MapScene): ShareSelection {
  const { kind } = scene.focus
  const okName = scene.planets.filter((p) => cleanName(p.name) === p.name)
  const set = new Set(kind === "carte" ? okName.map((p) => p.name) : scene.focus.set)
  const planets = okName.filter((p) => set.has(p.name))
  const by = new Map(planets.map((p) => [p.name, p]))
  const core = scene.focus.core.filter((c) => by.has(c))
  const on = (l: SceneLink) => {
    if (!by.has(l.a) || !by.has(l.b)) return false
    if (kind === "chaine" || kind === "constellation") return core.includes(l.a) || core.includes(l.b)
    return true
  }
  const seen = new Set<string>()
  const links: PickedLink[] = []
  let dropped = 0
  for (const l of scene.links) {
    const key = [l.a, l.b].sort().join("\n")
    if (seen.has(key) || !on(l)) continue
    seen.add(key)
    if (!(l.n >= SHARE_MIN_COMMON)) { dropped++; continue }
    const A = by.get(l.a)!.active, B = by.get(l.b)!.active
    links.push({ ...l, share: l.n / Math.max(1, Math.min(A, B)), shared: isSharedChat(l.n, A, B) })
  }
  let kept = planets
  if (kind === "chaine" || kind === "constellation" || kind === "groupe") {
    const tied = new Set([...core, ...links.flatMap((l) => [l.a, l.b])])
    kept = planets.filter((p) => tied.has(p.name))
  }
  return { kind, core, planets: kept, links, dropped, sharedN: links.filter((l) => l.shared).length, badNames: scene.planets.length - okName.length, orphans: planets.length - kept.length }
}

// ---------------------------------------------------------------- textes

const LANGS: Record<string, string> = { fr: " francophones", en: " anglophones", autre: " d’autres langues" }
const fmtN = (n: number) => Math.round(n).toLocaleString("fr-FR")
const plural = (n: number, one: string, many: string) => (n > 1 ? many : one)
const list = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} et ${names[names.length - 1]}`)

/** Un signe de la Carte et ce qu'il veut dire ; seuls ceux que l'image montre sont expliqués. */
export interface ShareSign { sign: "taille" | "trait" | "partage" | "halo" | "anneau" | "voile"; title: string; text: string }

export interface ShareCopy {
  title: string
  /** pastille sous le titre : ce que l'image compte (« 8 chaînes en direct ») */
  chip: string
  /** suite de la pastille, sur sa ligne ; vide si elle dit tout */
  context: string
  /** comment lire l'image, un signe par ligne, avec la fenêtre des liens */
  legend: ShareSign[]
  /** garde-fous appliqués, une ligne chacun */
  notes: string[]
  /** date de fabrication (heure de Paris) */
  stamp: string
}

/** Textes de l'image. hiddenNames : noms omis faute de place (placement fait après). Vocabulaire D9-18 : jamais « audience ». */
export function shareCopy(scene: MapScene, sel: ShareSelection, now: Date, hiddenNames = 0): ShareCopy {
  const n = sel.planets.length
  const since = scene.since ? `, liens depuis le ${scene.since}` : ""
  let title: string, chip: string, context = ""
  const scope = `${n} ${plural(n, "chaîne", "chaînes")}`
  if (sel.kind === "paire" && sel.core.length === 2) {
    const [a, b] = sel.core
    title = `${a} et ${b}`
    const l = sel.links.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a))
    chip = scope
    context = l
      ? l.shared
        ? `Chat partagé : plus de 80 % de viewers actifs du chat en commun${since}`
        : `${fmtN(l.n)} viewers actifs du chat en commun${since}`
      : `Moins de ${SHARE_MIN_COMMON} viewers actifs du chat en commun${since} : pas de trait`
  } else if (sel.kind === "constellation" && sel.core.length) {
    title = `Ma constellation : ${list(sel.core)}`
    chip = scope
    context = plural(sel.core.length, "la chaîne choisie et ses voisines reliées", "les chaînes choisies et leurs voisines reliées")
  } else if (sel.kind === "chaine" && sel.core.length) {
    title = `Autour de ${sel.core[0]}`
    chip = scope
    context = `${sel.core[0]} et ${n - 1} ${plural(n - 1, "voisine reliée", "voisines reliées")}`
  } else if (sel.kind === "groupe" && sel.core.length) {
    title = `Groupe de ${sel.core[0]}`
    chip = scope
    context = "qui partagent des viewers actifs du chat"
  } else {
    title = "Carte des chaînes"
    chip = `${scope}${scene.view === "sel" ? " choisies" : LANGS[scene.lang] ?? ""}${scene.live ? " en direct" : ", hors ligne comprises"}`
    context = scene.game
  }
  const legend: ShareSign[] = [{ sign: "taille", title: "Taille d’une planète", text: "ses viewers en direct" }]
  if (sel.links.some((l) => !l.shared)) legend.push({ sign: "trait", title: "Trait entre deux chaînes", text: `viewers actifs du chat en commun${scene.since ? ` depuis le ${scene.since}` : ""} ; plus épais, plus grande part de la plus petite des deux` })
  if (sel.sharedN) legend.push({ sign: "partage", title: "Trait en pointillé", text: "chat partagé entre les deux chaînes" })
  if (sel.planets.some((p) => p.star)) legend.push({ sign: "halo", title: "Halo doré", text: "l’étoile de son groupe" })
  if (sel.planets.some((p) => scene.rings?.includes(p.name))) legend.push({ sign: "anneau", title: "Anneau d’or", text: "les trois chaînes de la vue avec le plus de viewers actifs" })
  if (sel.planets.some((p) => !p.live)) legend.push({ sign: "voile", title: "Planète éteinte", text: "chaîne hors ligne" })
  const notes = [`Liens de moins de ${SHARE_MIN_COMMON} viewers actifs en commun non dessinés${sel.dropped ? ` (${sel.dropped}\u00a0ici)` : ""}.`]
  if (sel.sharedN) notes.push(`Pointillés : chat partagé (plus de 80 % de viewers actifs en commun, rapporté à la plus petite chaîne) ; épaisseur non significative.`)
  // 2.5.1 : une paire de l'image au chat partagé probable (avant le 12/12/2026) : la même mention courte qu'à l'écran ; sinon rien
  const likely = new Set(scene.likely ?? [])
  const flagged = sel.links.filter((l) => likely.has(pairKey(l.a, l.b))).map((l) => `${l.a} · ${l.b}`)
  if (flagged.length) notes.push(`Chat partagé probable : ${list(flagged.slice(0, 3))}${flagged.length > 3 ? ` et ${flagged.length - 3} autre${flagged.length > 4 ? "s" : ""}` : ""} (part surestimée avant le 12/12/2026).`)
  if (hiddenNames) notes.push(`${hiddenNames} ${plural(hiddenNames, "nom omis", "noms omis")} faute de place.`)
  return { title, chip, context, legend, notes, stamp: shareStamp(now) }
}

// ---------------------------------------------------------------- disposition

export interface Box { x: number; y: number; w: number; h: number }
export interface DrawPlanet { name: string; letter: string; x: number; y: number; r: number; color: string; live: boolean; star: boolean; core: boolean; /** anneau d'or */ ring: boolean; /** nom omis faute de place : l'image garde l'initiale */ unnamed: boolean }
export interface DrawLink { x1: number; y1: number; cx: number; cy: number; x2: number; y2: number; /** 0 à 1 : part / 50 % */ w: number; shared: boolean }
export interface DrawLabel { text: string; star: boolean; core: boolean; /** centre de la pilule */ x: number; y: number; w: number; h: number; /** trait vers la planète, si le nom est posé à l'écart */ lead: [number, number, number, number] | null }
export interface ShareLayout { planets: DrawPlanet[]; links: DrawLink[]; labels: DrawLabel[]; hidden: number }

/** Initiale de la planète, comme sur la Carte. */
export const initialOf = (name: string) => ([...(name || "?")][0] || "?").toUpperCase()

const hit = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const circleHit = (b: Box, x: number, y: number, r: number) => {
  const dx = x - Math.max(b.x, Math.min(x, b.x + b.w)), dy = y - Math.max(b.y, Math.min(y, b.y + b.h))
  return dx * dx + dy * dy < r * r
}
/** Un nom touche une planète, ou les bouts de son anneau d'or (incliné, il dépasse d'un tiers de chaque côté). */
const planetHit = (b: Box, p: DrawPlanet) =>
  circleHit(b, p.x, p.y, p.r + 2) || (p.ring && (circleHit(b, p.x - p.r * 1.3, p.y + p.r * 0.3, p.r * 0.2) || circleHit(b, p.x + p.r * 1.3, p.y - p.r * 0.3, p.r * 0.2)))

/**
 * Place la sélection dans la zone de l'image : positions mises à l'échelle et centrées (proportions de la carte gardées),
 * rayons à la même échelle (de 9 à 90 px), traits courbes comme sur la carte (bombés vers l'extérieur), noms sans chevauchement.
 * measure(texte, étoile) : largeur du nom à la taille fontPx, avec l'étoile dessinée devant celui d'une étoile de groupe.
 */
export function layoutShare(scene: MapScene, sel: ShareSelection, area: Box, measure: (t: string, star: boolean) => number, fontPx: number): ShareLayout {
  if (!sel.planets.length) return { planets: [], links: [], labels: [], hidden: 0 }
  // planètes écartées les unes des autres (12 px d'écart au moins) : sur une carte chargée ou sur téléphone, le moteur resserre les
  // orbites et des ronds se recouvrent ; une image fixe doit les montrer tous. Leur disposition générale est gardée.
  const P = sel.planets.map((p) => ({ ...p }))
  for (let it = 0; it < 120; it++) {
    let moved = false
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const a = P[i], b = P[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, m = a.r + b.r + 12
      if (d >= m) continue
      const f = (m - d) / d / 2
      a.x -= dx * f; a.y -= dy * f; b.x += dx * f; b.y += dy * f
      moved = true
    }
    if (!moved) break
  }
  const padX = 90, padY = 44
  const x0 = Math.min(...P.map((p) => p.x - p.r)), x1 = Math.max(...P.map((p) => p.x + p.r))
  const y0 = Math.min(...P.map((p) => p.y - p.r)), y1 = Math.max(...P.map((p) => p.y + p.r))
  const natural = Math.min(area.w / Math.max(1, scene.w), area.h / Math.max(1, scene.h))
  const s = Math.min((area.w - 2 * padX) / Math.max(1, x1 - x0), (area.h - 2 * padY) / Math.max(1, y1 - y0), natural * 2)
  const ox = area.x + area.w / 2 - ((x0 + x1) / 2) * s, oy = area.y + area.h / 2 - ((y0 + y1) / 2) * s
  const core = new Set(sel.core)
  const planets: DrawPlanet[] = P.map((p) => ({
    name: p.name, letter: initialOf(p.name), x: ox + p.x * s, y: oy + p.y * s, r: Math.max(9, Math.min(90, p.r * s)),
    color: p.color, live: p.live, star: p.star, core: core.has(p.name), ring: !!scene.rings?.includes(p.name), unnamed: false,
  }))
  const at = new Map(planets.map((p) => [p.name, p]))
  const mx = area.x + area.w / 2, my = area.y + area.h / 2
  const links: DrawLink[] = sel.links.map((l) => {
    const a = at.get(l.a)!, b = at.get(l.b)!
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2
    const out = nx * (cx - mx) + ny * (cy - my) < 0 ? -1 : 1, bend = Math.min(len * 0.18, 80) * out
    return { x1: a.x, y1: a.y, cx: cx + nx * bend, cy: cy + ny * bend, x2: b.x, y2: b.y, w: Math.min(1, l.share / 0.5), shared: l.shared }
  })
  // points des traits (courbes échantillonnées) : un nom évite d'abord de couvrir un trait (le pointillé du chat partagé surtout)
  const along: [number, number][] = links.flatMap((l) => Array.from({ length: 15 }, (_, k) => {
    const t = (k + 1) / 16, u = 1 - t
    return [u * u * l.x1 + 2 * u * t * l.cx + t * t * l.x2, u * u * l.y1 + 2 * u * t * l.cy + t * t * l.y2] as [number, number]
  }))
  // noms : le cœur d'abord, puis les étoiles, puis les plus grosses ; sous la planète, au-dessus, à droite, à gauche, puis à l'écart
  const order = [...planets].sort((a, b) => Number(b.core) - Number(a.core) || Number(b.star) - Number(a.star) || b.r - a.r)
  const h = Math.round(fontPx * 1.55), gap = 6, placed: Box[] = []
  const labels: DrawLabel[] = []
  let hidden = 0
  for (const p of order) {
    const w = Math.ceil(measure(p.name, p.star)) + 18
    const d0 = p.r + gap, cands: [number, number, boolean][] = [
      [0, d0 + h / 2, false], [0, -(d0 + h / 2), false], [d0 + w / 2, 0, false], [-(d0 + w / 2), 0, false],
    ]
    for (const k of [1, 2]) {
      const e = 20 * k
      cands.push([0, d0 + e + h / 2, true], [0, -(d0 + e + h / 2), true], [d0 + e + w / 2, 0, true], [-(d0 + e + w / 2), 0, true],
        [(d0 + e) * 0.7 + w / 2, (d0 + e) * 0.7 + h / 2, true], [-((d0 + e) * 0.7 + w / 2), (d0 + e) * 0.7 + h / 2, true],
        [(d0 + e) * 0.7 + w / 2, -((d0 + e) * 0.7 + h / 2), true], [-((d0 + e) * 0.7 + w / 2), -((d0 + e) * 0.7 + h / 2), true])
    }
    let done = false
    for (const strict of [true, false]) for (const [dx, dy, far] of cands) {
      if (done) break
      const b: Box = { x: p.x + dx - w / 2, y: p.y + dy - h / 2, w, h }
      if (b.x < area.x || b.y < area.y || b.x + b.w > area.x + area.w || b.y + b.h > area.y + area.h) continue
      const pad: Box = { x: b.x - 4, y: b.y - 3, w: b.w + 8, h: b.h + 6 }
      if (placed.some((o) => hit(pad, o)) || planets.some((q) => planetHit(pad, q))) continue
      if (strict && along.some(([ax, ay]) => circleHit(pad, ax, ay, 3))) continue
      placed.push(b)
      // trait vers la planète : du bord de la planète au bord le plus proche de la pilule
      const lead: DrawLabel["lead"] = far ? (() => {
        const tx = Math.max(b.x, Math.min(p.x, b.x + b.w)), ty = Math.max(b.y, Math.min(p.y, b.y + b.h)), L = Math.hypot(tx - p.x, ty - p.y) || 1
        return [p.x + ((tx - p.x) / L) * (p.r + 2), p.y + ((ty - p.y) / L) * (p.r + 2), tx, ty]
      })() : null
      labels.push({ text: p.name, star: p.star, core: p.core, x: b.x + w / 2, y: b.y + h / 2, w, h, lead })
      done = true
    }
    if (!done) { hidden++; p.unnamed = true }
  }
  return { planets, links, labels, hidden }
}

/** Tous les textes que l'image va porter (vérifiés par unsafeText avant le dessin). */
export function shareTexts(copy: ShareCopy, layout: ShareLayout): string[] {
  return [copy.title, copy.chip, copy.context, ...copy.legend.flatMap((l) => [l.title, l.text]), ...copy.notes, copy.stamp, ...layout.labels.map((l) => l.text), ...layout.planets.map((p) => p.letter)]
}
