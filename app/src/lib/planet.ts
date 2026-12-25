// Planète d'une chaîne (lot D9, piste Y1 Soft 3D Glossy) : sphère lisse, reflet spéculaire Y2K et photo de profil
// fusionnée sur la sphère, avec la couleur de la chaîne sur le bord. Sans photo (inconnue ou refusée) : sphère aux tons de sa
// couleur avec son initiale.
// Une seule source pour les deux mondes : ChannelAvatar (React) appelle planetInner ; l'ancien code (legacy.js) appelle
// window.planetInner (av()) et window.planetSvgBody (la Carte). Chaque planète est UNE image tirée d'un cache de compositions.
// Une composition est faite une fois, par petites tranches ; quand elle est prête, seules les images concernées sont remplacées.

import { PLANETE } from "./jetons.ts"

declare global {
  interface Window {
    /** Balisage intérieur d'une planète en HTML (image, anneau éventuel) ; l'enveloppe .planet est posée par l'appelant. */
    planetInner?: (name: string, ring?: boolean, color?: string, img?: string, initial?: boolean) => string
    /** La même planète pour la Carte (SVG), de rayon 1, centrée en (0, 0). */
    planetSvgBody?: (name: string, color: string, img?: string, ring?: boolean) => string
    /** Une photo vient d'arriver ou de changer : les planètes déjà dessinées de la chaîne la prennent. */
    planetPhotoChanged?: (name: string) => void
    /** Photo de profil connue d'une chaîne (ou ''), fournie par l'ancien code. */
    channelPhoto?: (name: string) => string
    /** Chaînes qui portent un anneau (les 3 plus fortes de la vue en cours), tenu à jour par l'ancien code à chaque rendu. */
    planetRing?: Set<string>
  }
}

const RES = 160 // côté des images
const HALF = 1.2 // demi-largeur de l'image, en rayons de planète

export const hash = (s: string) => {
  let h = 2166136261
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return h >>> 0
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)
const borne = (x: number, max = 1) => (x < 0 ? 0 : x > max ? max : x)

/** Couleur de repli stable (teinte tirée du nom) quand une chaîne n'a pas de couleur. */
export function planetColor(name: string, color?: string): string {
  return color || `hsl(${hash(name.toLowerCase()) % 360} 60% 58%)`
}

// ---------------------------------------------------------------- lecture des images
function charger(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, ko) => {
    const im = new Image()
    // les photos Twitch autorisent la lecture de leurs pixels (CORS ouvert) ; mêmes réglages que lib/avatar-color.ts
    im.crossOrigin = "anonymous"
    im.referrerPolicy = "no-referrer"
    im.onload = () => ok(im)
    im.onerror = () => ko(new Error("image illisible"))
    im.src = src
  })
}

function toile(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas")
  c.width = c.height = RES
  return [c, c.getContext("2d", { willReadFrequently: true })!]
}

const photos = new Map<string, Promise<HTMLImageElement | null>>()

/** La photo prête à lire, ou null si elle manque ou si le serveur la refuse. */
export function photo(url: string): Promise<HTMLImageElement | null> {
  let p = photos.get(url)
  if (!p) {
    p = charger(url)
      .catch(() => (url.startsWith("https:") ? charger(`${url}${url.includes("?") ? "&" : "?"}cors=1`) : null))
      .catch(() => null)
    photos.set(url, p)
  }
  return p
}

let sonde: CanvasRenderingContext2D | undefined
/** N'importe quelle couleur CSS (hex, hsl…) en [r, v, b]. */
export function rgb(color: string): number[] {
  sonde ??= document.createElement("canvas").getContext("2d")!
  sonde.fillStyle = PLANETE.sonde
  sonde.fillStyle = color
  const s = sonde.fillStyle as string
  return s.startsWith("#") ? [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) : (s.match(/[\d.]+/g) ?? ["128", "128", "128"]).slice(0, 3).map(Number)
}

// ---------------------------------------------------------------- composition Y1 Soft 3D Glossy
const police = () => getComputedStyle(document.body).fontFamily
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t))

function composer(ph: HTMLImageElement | null, color: string, lettre: string): HTMLCanvasElement {
  const [c, x] = toile()
  peindre(x, RES / 2, RES / 2, RES / (2 * HALF), color, ph, lettre)
  return c
}

/** Planète d'une chaîne sur une toile quelconque, sans photo : sphère à sa couleur et son initiale (image « Partager cette vue », 2.4.0). */
export function drawPlanet(x: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string, lettre: string) {
  peindre(x, cx, cy, r, planetColor(lettre, color), null, lettre)
}

/** La sphère (et la photo si elle est là) de centre (mx, my) et de rayon r. */
function peindre(x: CanvasRenderingContext2D, mx: number, my: number, r: number, color: string, ph: HTMLImageElement | null, lettre: string) {
  const col = rgb(color)
  const light = mix(col, [255, 255, 255], 0.42)
  const dark = mix(col, [9, 9, 20], 0.62)
  const m = mx

  x.save()
  x.beginPath()
  x.arc(mx, my, r, 0, Math.PI * 2)
  x.clip()

  // 1. Sphère de base aux tons de la chaîne
  const base = x.createRadialGradient(m - r * 0.36, my - r * 0.42, r * 0.08, m, my, r)
  base.addColorStop(0, `rgb(${light.join(",")})`)
  base.addColorStop(0.5, `rgb(${col.join(",")})`)
  base.addColorStop(1, `rgb(${dark.join(",")})`)
  x.fillStyle = base
  x.fillRect(m - r, my - r, r * 2, r * 2)

  // 2. Photo de profil fusionnée sur la sphère (recadrée au carré, adoucie par l'éclairage 3D)
  if (ph) {
    const w = ph.naturalWidth, h = ph.naturalHeight, s = Math.min(w, h)
    x.save()
    x.globalAlpha = 0.88
    x.imageSmoothingQuality = "high"
    x.drawImage(ph, (w - s) / 2, (h - s) / 2, s, s, m - r, my - r, r * 2, r * 2)
    x.restore()

    // Ombrage sphérique pour galber la photo
    const shade = x.createRadialGradient(m - r * 0.34, my - r * 0.38, r * 0.15, m + r * 0.1, my + r * 0.1, r * 1.05)
    shade.addColorStop(0, `rgba(${PLANETE.lumiereRgb},0.06)`)
    shade.addColorStop(0.55, `rgba(${PLANETE.ombreRgb},0.08)`)
    shade.addColorStop(1, `rgba(${PLANETE.ombreRgb},0.58)`)
    x.fillStyle = shade
    x.fillRect(m - r, my - r, r * 2, r * 2)
  }

  // 3. Bord coloré de la chaîne (anneau interne doux)
  const rim = x.createRadialGradient(m, my, r * 0.66, m, my, r)
  rim.addColorStop(0, `rgba(${col.join(",")},0)`)
  rim.addColorStop(0.65, `rgba(${col.join(",")},0.34)`)
  rim.addColorStop(1, `rgba(${col.join(",")},0.92)`)
  x.fillStyle = rim
  x.fillRect(m - r, my - r, r * 2, r * 2)

  // 4. Reflet spéculaire Y2K (en haut à gauche)
  x.save()
  x.translate(m - r * 0.34, my - r * 0.42)
  x.rotate(-0.45)
  const spec = x.createRadialGradient(0, 0, 0, 0, 0, r * 0.42)
  spec.addColorStop(0, `rgba(${PLANETE.lumiereRgb},0.62)`)
  spec.addColorStop(0.55, `rgba(${PLANETE.lumiereRgb},0.18)`)
  spec.addColorStop(1, `rgba(${PLANETE.lumiereRgb},0)`)
  x.fillStyle = spec
  x.scale(1, 0.52)
  x.beginPath()
  x.arc(0, 0, r * 0.42, 0, Math.PI * 2)
  x.fill()
  x.restore()

  // 5. Initiale si pas de photo
  if (!ph && lettre) {
    x.font = `700 ${r * 0.92}px ${police()}`
    x.textAlign = "center"
    x.textBaseline = "middle"
    x.shadowColor = PLANETE.ombreInitiale
    x.shadowBlur = r * 0.14
    x.shadowOffsetY = r * 0.05
    x.fillStyle = PLANETE.initiale
    x.fillText(lettre, m, my + r * 0.05)
  }

  x.restore()
}

// ---------------------------------------------------------------- cache, file par tranches, remplacement des images
interface Entree { id: string; url: string }
const cache = new Map<string, Entree>()
const parId = new Map<string, Entree>()

// Composer prend quelques millisecondes : on s'arrête toutes les 6 ms pour laisser la page se dessiner (la Carte anime).
const file: (() => void)[] = []
let enCours = false
function tranche() {
  const t0 = performance.now()
  while (file.length && performance.now() - t0 < 6) {
    try { file.shift()!() } catch { /* cette planète garde son disque d'attente */ }
  }
  if (file.length) setTimeout(tranche, 16)
  else enCours = false
}

let pose = 0
const planifierPose = () => { pose ||= window.setTimeout(poser, 40) }
/** Remplace l'image des seules planètes dont la composition est arrivée : rien d'autre n'est redessiné. */
function poser() {
  pose = 0
  for (const el of document.querySelectorAll("[data-planet]")) {
    const e = parId.get(el.getAttribute("data-planet")!)
    if (!e?.url) continue
    const a = el.localName === "image" ? "href" : "src"
    if (el.getAttribute(a) !== e.url) el.setAttribute(a, e.url)
  }
}

/** Adresse blob: de l'image. Encodage immédiat (environ 1 ms pour 160 px) : canvas.toBlob et convertToBlob attendent un temps
 *  mort de la page, rare quand la Carte anime (0,5 à 1 s par image mesurées). */
function adresse(c: HTMLCanvasElement): string {
  const bin = atob(c.toDataURL("image/png").split(",")[1])
  return URL.createObjectURL(new Blob([Uint8Array.from(bin, (x) => x.charCodeAt(0))], { type: "image/png" }))
}

async function preparer(e: Entree, color: string, url: string, lettre: string) {
  const [ph] = await Promise.all([url ? photo(url) : null, lettre ? document.fonts?.load(`700 64px ${police()}`) : null])
  file.push(() => {
    const u = adresse(composer(ph, color, lettre)), im = new Image()
    im.src = u
    // image décodée avant d'être posée : pas de trou le temps d'une image à l'écran
    im.decode().catch(() => {}).then(() => { e.url = u; planifierPose() })
  })
  if (!enCours) { enCours = true; setTimeout(tranche, 0) }
}

function entree(name: string, color: string, url: string, initial: boolean): Entree {
  const lettre = initial ? ([...(name || "?")][0] || "?").toUpperCase() : ""
  const cle = [color, url, lettre].join("\n")
  let e = cache.get(cle)
  if (!e) {
    e = { id: String(cache.size), url: "" }
    cache.set(cle, e)
    parId.set(e.id, e)
    preparer(e, color, url, lettre).catch(() => {}) // en cas d'échec, le disque d'attente reste
  }
  return e
}

const photoDe = (name: string, img?: string) => {
  const u = img || window.channelPhoto?.(name) || ""
  return /^(https:|blob:|data:image\/)/.test(u) ? u : ""
}

/** En attendant la composition : un disque pâle de la couleur de la chaîne. */
const attente = (color: string) =>
  "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 -60 120 120"><circle r="50" fill="${color}" fill-opacity=".35"/></svg>`)

function marques(name: string, color: string, img: string | undefined, initial: boolean) {
  const e = entree(name, color, photoDe(name, img), initial)
  return { src: e.url || attente(color), data: `data-planet="${e.id}" data-pc="${esc(name)}" data-col="${esc(color)}" data-pi="${initial ? 1 : 0}"` }
}

const RING_BACK = '<svg class="pn-ring" viewBox="-70 -70 140 140" aria-hidden="true"><path d="M-66 0A66 17 0 0 1 66 0"/></svg>'
const RING_FRONT = '<svg class="pn-ring pn-front" viewBox="-70 -70 140 140" aria-hidden="true"><path d="M-66 0A66 17 0 0 0 66 0"/></svg>'

/** Balisage intérieur de la planète d'une chaîne (HTML). initial : initiale quand la photo manque (pas sous 20 px). */
export function planetInner(name: string, ring = false, color?: string, img?: string, initial = true): string {
  const m = marques(name, planetColor(name, color), img, initial)
  return (ring ? RING_BACK : "") + `<img class="pn-img" alt="" draggable="false" src="${esc(m.src)}" ${m.data}>` + (ring ? RING_FRONT : "")
}

/** La planète de la Carte : mêmes image et anneau, en SVG, pour un rayon 1 (le moteur la place et la met à l'échelle). */
function planetSvgBody(name: string, color: string, img?: string, ring = false): string {
  const m = marques(name, color, img, true)
  const arc = (devant: number) => (ring ? `<path class="pn-orb${devant ? "" : " pn-back"}" style="color:${esc(color)}" transform="rotate(-18)" d="M-1.32 0A1.32 .34 0 0 ${devant ? 0 : 1} 1.32 0"/>` : "")
  return arc(0) + `<image class="pn-img" x="${-HALF}" y="${-HALF}" width="${2 * HALF}" height="${2 * HALF}" href="${esc(m.src)}" ${m.data}/>` + arc(1)
}

function planetPhotoChanged(name: string) {
  const url = photoDe(name)
  if (!url) return
  for (const el of document.querySelectorAll("[data-planet]")) {
    if (el.getAttribute("data-pc") !== name) continue
    el.setAttribute("data-planet", entree(name, el.getAttribute("data-col")!, url, el.getAttribute("data-pi") === "1").id)
  }
  planifierPose()
}

/** La chaîne porte-t-elle un anneau dans la vue en cours ? */
export const hasRing = (name: string) => !!window.planetRing?.has(name)

if (typeof window !== "undefined") {
  window.planetInner = planetInner
  window.planetSvgBody = planetSvgBody
  window.planetPhotoChanged = planetPhotoChanged
}
