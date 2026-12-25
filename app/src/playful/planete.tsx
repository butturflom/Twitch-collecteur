// Planète d'une chaîne, version Playful Intelligence : une figurine d'argile neutre (rendu 3D, trois reliefs) teintée à la couleur de la
// chaîne, sa photo Twitch imprimée dessus quand elle existe, et un anneau d'or pour les trois plus fortes de la vue en cours (même règle
// que ChannelAvatar). Sert au menu, à l'en-tête et à la Vue d'ensemble ; les autres pages gardent ChannelAvatar (lib/planet.ts).
// Chaque composition est faite une fois sur un canvas, puis gardée en image.
import { useEffect, useState } from "react"
import { hash, hasRing, photo, planetColor, rgb } from "@/lib/planet"
import { cn } from "@/lib/utils"
import { useImages, type Images } from "./images"
import type { Who } from "@/legacy/bridge"

const faites = new Map<string, Promise<string>>()
const pretes = new Map<string, string>()

const chargees = new Map<string, Promise<HTMLImageElement>>()
function image(src: string) {
  let p = chargees.get(src)
  if (!p) {
    p = new Promise<HTMLImageElement>((ok, ko) => {
      const im = new Image()
      im.onload = () => ok(im)
      im.onerror = () => ko(new Error("rendu illisible"))
      im.src = src
    })
    chargees.set(src, p)
  }
  return p
}

/** Rayon de la planète et de sa photo dans le cadre des rendus (l'anneau occupe le reste). */
const RAYON = 1 / 3.1, RAYON_PHOTO = RAYON * 0.84

/** La figurine peinte sur une toile (sert aussi à la Carte : planete-carte.ts). */
export async function peindre(corps: string, anneau: string | null, couleur: string, url: string | undefined): Promise<HTMLCanvasElement> {
  const [forme, or, ph] = await Promise.all([image(corps), anneau ? image(anneau) : null, url ? photo(url) : null])
  const n = forme.naturalWidth, m = n / 2
  const c = document.createElement("canvas")
  c.width = c.height = n
  const x = c.getContext("2d")!
  x.imageSmoothingQuality = "high"
  // argile : la couleur de la chaîne multipliée par la lumière du rendu, un peu relevée
  const [r, v, b] = rgb(couleur).map((k) => Math.min(255, k * 1.08 + 6))
  x.fillStyle = `rgb(${r},${v},${b})`
  x.fillRect(0, 0, n, n)
  if (ph) {
    const w = ph.naturalWidth, h = ph.naturalHeight, s = Math.min(w, h), R = n * RAYON_PHOTO
    x.save()
    x.beginPath()
    x.arc(m, m, R, 0, Math.PI * 2)
    x.clip()
    x.drawImage(ph, (w - s) / 2, (h - s) / 2, s, s, m - R, m - R, R * 2, R * 2)
    x.restore()
  }
  x.globalCompositeOperation = "multiply"
  x.drawImage(forme, 0, 0)
  // reflet : un peu de la lumière du rendu par-dessus, pour que les couleurs foncées gardent leur relief
  x.globalCompositeOperation = "soft-light"
  x.globalAlpha = 0.35
  x.drawImage(forme, 0, 0)
  x.globalAlpha = 1
  x.globalCompositeOperation = "destination-in"
  x.drawImage(forme, 0, 0)
  x.globalCompositeOperation = "source-over"
  if (or) x.drawImage(or, 0, 0, n, n)
  return c
}

async function composer(corps: string, anneau: string | null, couleur: string, url: string | undefined): Promise<string> {
  try { return (await peindre(corps, anneau, couleur, url)).toDataURL("image/webp", 0.92) } catch { return composer(corps, anneau, couleur, undefined) } // photo qui interdit la lecture
}

/** L'image de la planète, ou undefined le temps de la composer (quelques millisecondes). */
export function usePlanete(who: Pick<Who, "c" | "color"> & { img?: string }, { grande, anneau }: { grande?: boolean; anneau?: boolean } = {}): string | undefined {
  const jeu: Images = useImages()
  const avecAnneau = anneau ?? hasRing(who.c)
  const corps = grande ? jeu.corps1Grand : [jeu.corps0, jeu.corps1, jeu.corps2][hash(who.c.toLowerCase()) % 3]
  const or = avecAnneau ? (grande ? jeu.anneauGrand : jeu.anneau) : null
  const couleur = planetColor(who.c, who.color), url = who.img || window.channelPhoto?.(who.c) || undefined
  const cle = `${grande ? "g" : "p"}|${corps.length}|${corps.slice(-24)}|${or ? 1 : 0}|${couleur}|${url ?? ""}`
  const [src, setSrc] = useState(() => pretes.get(cle))
  useEffect(() => {
    const deja = pretes.get(cle)
    if (deja) return setSrc(deja)
    let actif = true
    let p = faites.get(cle)
    if (!p) { p = composer(corps, or, couleur, url); faites.set(cle, p) }
    p.then((u) => { pretes.set(cle, u); if (actif) setSrc(u) }, () => faites.delete(cle))
    return () => { actif = false }
  }, [cle, corps, or, couleur, url])
  return pretes.get(cle) ?? src
}

export function Planete({ c, color, img, dort, grande, anneau, className }: { c: string; color: string; img?: string; /** hors ligne : grisée */ dort?: boolean; grande?: boolean; anneau?: boolean; className?: string }) {
  const src = usePlanete({ c, color, img }, { grande, anneau })
  return <span aria-hidden className={cn("pi-pla", className)} data-dort={dort ? "" : undefined}>{src && <img src={src} alt="" />}</span>
}
