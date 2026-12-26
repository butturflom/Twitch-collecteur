// Dessin des images « Partager cette vue » : une feuille (canvas 2D en 2×) avec les matières des pages Playful Intelligence, en sombre ou
// en clair au choix (palettes : lib/jetons.ts, PARTAGE). Cartes, pastilles, planètes, en-tête et pied communs aux trois compositions
// (components/map/share-view.tsx, rosters/share-roster.ts, compare/share-versus.ts). Aucune capture du DOM, aucune dépendance.
import { relief } from "@/lib/argile.mjs"
import { planetColor } from "@/lib/planet"
import { PARTAGE, PARTAGE_CIEL as CIEL, type PalettePartage } from "@/lib/jetons"
import { cleanPng, SHARE_SCALE as K, SHARE_SIZES, type ShareFormat, type ShareTheme } from "@/lib/share-image"
import { nb } from "@/playful/briques"
import { jeuImages, LOGO, type NomObjet } from "@/playful/images"
import { image, peindre } from "@/playful/planete"
import corps0Grand from "@/assets/playful/nuit/planete-corps0-grand.webp"
import corps1Grand from "@/assets/playful/nuit/planete-corps1-grand.webp"
import corps2Grand from "@/assets/playful/nuit/planete-corps2-grand.webp"

export type Made = { url: string; blob: Blob; name: string; title: string; notes: string[] } | { error: string }

const TITRE = '"Bricolage Grotesque", system-ui, sans-serif', TEXTE = '"Manrope", system-ui, sans-serif'
const NUIT_GRANDS = [corps0Grand, corps1Grand, corps2Grand]
/** Côté du cadre d'une figurine, en rayons de planète (l'anneau occupe le reste). */
const CADRE = 3.1

/** Typographie des pages, et le « % » qui ne se détache pas de son nombre. */
const typo = (t: string) => nb(t).replace(/ %/g, "\u00a0%")

type Arrets = readonly (readonly [string, number])[]
export interface Style { /** graisse ; 500 si absente */ p?: number; coul?: string; al?: CanvasTextAlign; /** police des titres et des chiffres */ titre?: boolean }
export interface OptPlanete { anneau?: boolean; /** hors ligne : voilée */ dort?: boolean; /** toujours de nuit (ciel de la Carte) */ nuit?: boolean }

export type Feuille = Awaited<ReturnType<typeof feuille>>

/** Une feuille vierge au format et au thème choisis ; polices chargées avant toute mesure. */
export async function feuille(format: ShareFormat, theme: ShareTheme) {
  await Promise.all([[700, TITRE], [800, TITRE], ...[500, 600, 700, 800].map((p) => [p, TEXTE])].map(([p, f]) => document.fonts?.load(`${p} 20px ${f}`).catch(() => null)))
  const { w, h } = SHARE_SIZES[format], carre = format === "carre", clair = theme === "clair"
  const c = document.createElement("canvas")
  c.width = w * K
  c.height = h * K
  const x = c.getContext("2d", { willReadFrequently: true })! // les couleurs sont relues à la fin (alleger)
  x.scale(K, K)
  x.imageSmoothingQuality = "high"
  const P: PalettePartage = PARTAGE[theme], jeu = jeuImages(clair), jeuDe = (nuit: boolean) => (nuit ? jeuImages(false) : jeu)
  const marge = carre ? 44 : 48

  const police = (p: number, px: number, titre = false) => { x.font = `${p} ${px}px ${titre ? TITRE : TEXTE}` }
  /** Largeur d'un texte dans la police en cours. */
  const largeur = (t: string) => x.measureText(typo(t)).width
  const cadre = (X: number, Y: number, W: number, H: number, r: number) => { x.beginPath(); x.roundRect(X, Y, W, H, r) }

  /** Dégradé linéaire à l'angle CSS ; arrêts répartis, ou placés un à un. */
  const lineaire = (X: number, Y: number, W: number, H: number, deg: number, arrets: readonly string[] | Arrets) => {
    const a = ((deg - 90) * Math.PI) / 180, l = (Math.abs(W * Math.cos(a)) + Math.abs(H * Math.sin(a))) / 2, cx = X + W / 2, cy = Y + H / 2
    const g = x.createLinearGradient(cx - Math.cos(a) * l, cy - Math.sin(a) * l, cx + Math.cos(a) * l, cy + Math.sin(a) * l)
    arrets.forEach((s, i) => (typeof s === "string" ? g.addColorStop(i / Math.max(1, arrets.length - 1), s) : g.addColorStop(s[1], s[0])))
    return g
  }
  /** Tache de lumière elliptique. */
  const lueur = (cx: number, cy: number, rx: number, ry: number, arrets: Arrets) => {
    x.save()
    x.translate(cx, cy)
    x.scale(rx, ry)
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 1)
    for (const [coul, p] of arrets) g.addColorStop(p, coul)
    x.fillStyle = g
    x.fillRect(-1, -1, 2, 2)
    x.restore()
  }
  const voile = (rgb: string, force: number): Arrets => [[`rgba(${rgb},${force})`, 0], [`rgba(${rgb},0)`, 1]]

  /** Écrit sur la ligne de base (X, Y) ; renvoie la largeur. */
  const texte = (t: string, X: number, Y: number, px: number, { p = 500, coul = P.encre, al = "left", titre = false }: Style = {}) => {
    police(p, px, titre)
    x.fillStyle = coul
    x.textAlign = al
    x.textBaseline = "alphabetic"
    x.fillText(typo(t), X, Y)
    return largeur(t)
  }
  const couper = (t: string, W: number) => {
    let s = t
    while (s.length > 1 && largeur(`${s}…`) > W) s = s.slice(0, -1)
    return `${s.trimEnd()}…`
  }
  /** Tient sur une ligne : la police rétrécit jusqu'à min, puis le texte est coupé par « … ». Renvoie [texte, taille]. */
  const ajuster = (t: string, p: number, W: number, px: number, min: number, titre = false): [string, number] => {
    police(p, px, titre)
    while (px > min && largeur(t) > W) police(p, --px, titre)
    return [largeur(t) > W ? couper(t, W) : t, px]
  }
  /** Lignes d'un texte à la largeur W, dans la police en cours ; au plus max, la dernière terminée par « … » si besoin. */
  const lignes = (t: string, W: number, max = 9): string[] => {
    const out: string[] = []
    let l = ""
    for (const mot of typo(t).split(" ")) {
      const n = l ? `${l} ${mot}` : mot
      if (!l || largeur(n) <= W) l = n
      else { out.push(l); l = mot }
    }
    if (l) out.push(l)
    return out.length > max ? [...out.slice(0, max - 1), couper(out.slice(max - 1).join(" "), W)] : out
  }
  /** Paragraphe ; renvoie la ligne de base suivante. */
  const paragraphe = (t: string, X: number, Y: number, W: number, px: number, pas: number, { max = 9, ...s }: Style & { max?: number } = {}) => {
    police(s.p ?? 500, px)
    for (const l of lignes(t, W, max)) { texte(l, X, Y, px, { coul: P.encre2, ...s }); Y += pas }
    return Y
  }

  /** Carte posée sur le fond : ombre, dégradé, arête claire en haut, bord. */
  const carte = (X: number, Y: number, W: number, H: number, r = 34, matiere: readonly string[] | CanvasGradient = P.carte) => {
    x.save()
    x.shadowColor = P.ombre
    x.shadowBlur = 30 * K
    x.shadowOffsetY = 14 * K
    x.fillStyle = matiere instanceof CanvasGradient ? matiere : lineaire(X, Y, W, H, 180, matiere)
    cadre(X, Y, W, H, r)
    x.fill()
    x.restore()
    x.save()
    cadre(X, Y, W, H, r)
    x.clip()
    x.strokeStyle = P.arete
    x.lineWidth = 3
    cadre(X + 0.5, Y + 1, W - 1, H + 30, r)
    x.stroke()
    x.restore()
    x.strokeStyle = P.bord
    x.lineWidth = 1.5
    cadre(X + 0.75, Y + 0.75, W - 1.5, H - 1.5, r)
    x.stroke()
  }
  const filet = (X: number, Y: number, W: number, H = 1.5) => { x.fillStyle = P.filet; x.fillRect(X, Y, W, H) }
  /** Pastille ; point : petit rond devant le texte. Renvoie sa largeur. */
  const pastille = (t: string, X: number, Y: number, H: number, px: number, { fond = P.pastille, encre = P.pastilleEncre, point = "", droite = false } = {}) => {
    police(700, px)
    const l = largeur(t), d = point ? px * 0.95 : 0, W = l + d + H * 0.8, a = droite ? X - W : X
    x.fillStyle = fond
    cadre(a, Y, W, H, H / 2)
    x.fill()
    if (point) { x.fillStyle = point; x.beginPath(); x.arc(a + H * 0.4 + px * 0.27, Y + H / 2, px * 0.27, 0, 7); x.fill() }
    texte(t, a + H * 0.4 + d, Y + H / 2 + px * 0.35, px, { p: 700, coul: encre })
    return W
  }

  const figurines = new Map<string, HTMLCanvasElement>()
  /** Planète d'une chaîne, de rayon r : la figurine des pages, à sa couleur, jamais avec sa photo de profil (D10-2). */
  const planete = async (nom: string, couleur: string, X: number, Y: number, r: number, { anneau = false, dort = false, nuit = false }: OptPlanete = {}) => {
    const i = relief(nom), d = r * CADRE, grande = d * K > 224, J = jeuDe(nuit)
    const corps = grande ? (J === jeu && clair ? J.corps1Grand : NUIT_GRANDS[i]) : [J.corps0, J.corps1, J.corps2][i]
    const teinte = planetColor(nom, couleur), cle = [i, grande, J === jeu, anneau, teinte, dort].join("|")
    let f = figurines.get(cle)
    if (!f) {
      f = await peindre(corps, anneau ? (grande ? J.anneauGrand : J.anneau) : null, teinte, undefined)
      if (dort) {
        const y = f.getContext("2d")!
        y.globalCompositeOperation = "source-atop"
        y.fillStyle = CIEL.sommeil
        y.fillRect(0, 0, f.width, f.height)
      }
      figurines.set(cle, f)
    }
    x.save()
    x.shadowColor = nuit ? CIEL.ombre : P.ombreObjet
    x.shadowBlur = r * 0.35 * K
    x.shadowOffsetY = r * 0.16 * K
    x.drawImage(f, X - d / 2, Y - d / 2, d, d)
    x.restore()
  }
  /** Une illustration, à la largeur W ; renvoie sa hauteur. */
  const objet = async (nom: NomObjet, X: number, Y: number, W: number, nuit = false) => {
    const i = await image(jeuDe(nuit)[nom]), H = (W * i.naturalHeight) / i.naturalWidth
    x.drawImage(i, X, Y, W, H)
    return H
  }

  /** Fond de la feuille. */
  const fond = () => {
    x.fillStyle = lineaire(0, 0, w, h, 168, P.fond)
    x.fillRect(0, 0, w, h)
    const places = [[0.82, -0.06, 0.5, 0.62], [0.18, 1.06, 0.46, 0.6]]
    P.halos.forEach(([rgb, force], i) => { const [a, b, l, m] = places[i]; lueur(w * a, h * b, w * l, h * m, voile(rgb, force)) })
  }
  /** Ciel de la Carte, le même dans les deux thèmes ; étoiles tirées d'une graine fixe (la même image à chaque fois). */
  const ciel = (X: number, Y: number, W: number, H: number) => {
    x.fillStyle = lineaire(X, Y, W, H, 170, CIEL.fond)
    x.fillRect(X, Y, W, H)
    for (const n of CIEL.nappes) lueur(X + W * n.x, Y + H * n.y, W * n.l, H * n.h, voile(n.rgb, n.force))
    let graine = 11
    const hasard = () => (graine = (graine * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < (W * H) / 7000; i++) {
      x.fillStyle = `rgba(${CIEL.etoileRgb},${(0.2 + hasard() * 0.7).toFixed(2)})`
      x.beginPath()
      x.arc(X + hasard() * W, Y + hasard() * H, 0.5 + hasard() * 1.1, 0, 7)
      x.fill()
    }
  }

  /**
   * En-tête : titre (rétréci jusqu'à 36 px, puis sur 2 lignes), pastille et suite, date à droite en paysage. Mesuré d'abord : bas (haut de
   * la zone libre), large (bord droit du texte), puis dessiner().
   */
  const entete = (t: { title: string; chip: string; context: string; stamp: string }, { encre = P.encre, encre2 = P.encreFond, puce = {} as { fond?: string; encre?: string; point?: string } } = {}) => {
    const W = w - 2 * marge, place = carre ? W : W - 320
    let px = carre ? 50 : 56
    police(800, px, true)
    while (px > 36 && largeur(t.title) > place) police(800, --px, true)
    const titre = lignes(t.title, place, 2)
    const large = Math.max(...titre.map(largeur))
    let y = (carre ? 36 : 40) + titre.length * px * 1.08 + 20
    const hautPuce = y
    police(700, 19)
    const lp = largeur(t.chip) + (puce.point ? 18 : 0) + 38 * 0.8
    // la suite : à côté de la pastille si elle y tient, sinon dessous, un peu plus petite plutôt que sur deux lignes
    police(600, 20)
    const acote = !t.context || largeur(t.context) <= W - lp - 16
    const sp = acote ? 20 : ajuster(t.context, 600, W, 20, 18)[1]
    const suite = acote ? [t.context] : lignes(t.context, W, 2)
    y += 38 + (acote ? 0 : 8 + suite.length * 26)
    return {
      bas: y + 22,
      large: marge + Math.max(large, lp + (acote && t.context ? 16 + largeur(t.context) : 0), acote ? 0 : Math.max(...suite.map(largeur))),
      dessiner() {
        titre.forEach((l, i) => texte(l, marge, (carre ? 36 : 40) + px * (0.98 + i * 1.08), px, { p: 800, coul: encre, titre: true }))
        if (!carre) texte(t.stamp, w - marge, 78, 19, { p: 600, coul: encre2, al: "right" })
        pastille(t.chip, marge, hautPuce, 38, 19, puce)
        if (acote) texte(t.context, marge + lp + 16, hautPuce + 26, 20, { p: 600, coul: encre2 })
        else suite.forEach((l, i) => texte(l, marge, hautPuce + 38 + 28 + i * 26, sp, { p: 600, coul: encre2 }))
      },
    }
  }
  /** Pied : logo, notes en entier (plus petites quand il y en a beaucoup) et, en carré, la date. Même principe : haut, puis dessiner(). */
  const pied = (notes: string[], stamp: string, { W = w - 2 * marge, encre = P.encreFond } = {}) => {
    const X = marge, bas = h - 34, large = carre ? W : W - 196
    let px = 17, pas = 23
    const composer = () => { police(500, px); return notes.flatMap((n) => lignes(n, large)) }
    let l = composer()
    if (l.length > 5) { px = 15; pas = 20; l = composer() }
    const H = l.length * pas
    return {
      large: W,
      haut: carre ? h - 36 - 70 - (l.length ? H + 14 : 0) - 18 : bas - Math.max(80, H) - 22,
      async dessiner() {
        const i = await image(LOGO), H1 = carre ? 72 : 82, L1 = (H1 * i.naturalWidth) / i.naturalHeight
        if (carre) {
          x.drawImage(i, X - 6, bas - H1, L1, H1)
          texte(stamp, X + W, bas - 26, 19, { p: 600, coul: encre, al: "right" })
          l.forEach((t, k) => texte(t, X, h - 36 - 70 - H - 14 + 18 + k * pas, px, { coul: encre }))
        } else {
          const milieu = bas - Math.max(80, H) / 2
          x.drawImage(i, X - 8, milieu - H1 / 2, L1, H1)
          l.forEach((t, k) => texte(t, X + 196, milieu - H / 2 + px + k * pas, px, { coul: encre }))
        }
      },
    }
  }

  return { c, x, w, h, carre, clair, marge, large: w - 2 * marge, P, police, largeur, cadre, lineaire, lueur, texte, ajuster, lignes, paragraphe, carte, filet, pastille, planete, objet, fond, ciel, entete, pied }
}

/**
 * Couleurs arrondies au pas de 3 : les dégradés d'un canvas portent un grain d'un niveau, invisible, qui double le poids du PNG.
 */
function alleger(F: Feuille) {
  const d = F.x.getImageData(0, 0, F.c.width, F.c.height), a = d.data
  for (let i = 0; i < a.length; i++) if (i % 4 !== 3) a[i] = Math.round(a[i] / 3) * 3
  F.x.putImageData(d, 0, 0)
}

/** Valeurs secrètes de cette installation et adresse de la page : aucune ne doit entrer dans l'image (lib/share-image.ts, unsafeText). */
export const forbiddenTexts = () => [...(window.shareForbidden?.() ?? []), location.href, decodeURI(location.pathname)]

export const UNSAFE_ERROR = "Image non fabriquée : un nom ou un texte ressemble à une adresse ou à un chemin. Rien n’a été dessiné."

/** PNG de la feuille, sans aucune métadonnée. */
export async function finir(F: Feuille, name: string, title: string, notes: string[]): Promise<Made> {
  alleger(F)
  const raw = await new Promise<Blob | null>((ok) => F.c.toBlob(ok, "image/png"))
  if (!raw) return { error: "Le navigateur n’a pas pu fabriquer l’image." }
  const blob = new Blob([cleanPng(new Uint8Array(await raw.arrayBuffer())) as BlobPart], { type: "image/png" })
  return { url: URL.createObjectURL(blob), blob, name, title, notes }
}
