// Figurines de la Carte : le moteur (legacy.js, renderMap) dessine en SVG et demande ici l'image de chaque planète, déjà peinte (même
// argile teintée que Planete, planete.tsx), avec son ombre. La Carte a un ciel de nuit dans les deux thèmes (SUIVI.md D24-3) : toujours le
// jeu de nuit, jamais le jeu clair. Une planète est peinte une fois par état (couleur, photo, anneau, hors ligne, petite ou grande).
import { relief } from "@/lib/argile.mjs"
import { planetColor } from "@/lib/planet"
import { peindre } from "./planete"
import anneau from "@/assets/playful/nuit/planete-anneau.webp"
import anneauGrand from "@/assets/playful/nuit/planete-anneau-grand.webp"
import cadeau from "@/assets/playful/nuit/cadeau.webp"
import corps0 from "@/assets/playful/nuit/planete-corps0.webp"
import corps0Grand from "@/assets/playful/nuit/planete-corps0-grand.webp"
import corps1 from "@/assets/playful/nuit/planete-corps1.webp"
import corps1Grand from "@/assets/playful/nuit/planete-corps1-grand.webp"
import corps2 from "@/assets/playful/nuit/planete-corps2.webp"
import corps2Grand from "@/assets/playful/nuit/planete-corps2-grand.webp"
import etoile from "@/assets/playful/nuit/etoile.webp"
import fusee from "@/assets/playful/nuit/fusee.webp"
import gemme from "@/assets/playful/nuit/gemme.webp"
import marcheur from "@/assets/playful/nuit/marcheur.webp"
import repere from "@/assets/playful/nuit/repere.webp"

export interface EtatPlanete { /** l'une des trois plus fortes de la vue */ anneau?: boolean; /** affichée à plus de 72 px de rayon réel */ grande?: boolean; /** hors ligne */ dort?: boolean }
export interface Figurines {
  /** Côté de l'image, en rayons de planète. */
  cote: number
  /** Donne l'image à « pose » : tout de suite un disque de la couleur, puis la figurine dès qu'elle est peinte. */
  planete: (nom: string, couleur: string, photo: string, etat: EtatPlanete, pose: (src: string) => void) => void
  objets: Record<"repere" | "marcheur" | "etoile" | "cadeau" | "gemme" | "fusee", { src: string; /** largeur ÷ hauteur */ rapport: number }>
}
declare global { interface Window { figurines?: Figurines } }

const PETITS = [corps0, corps1, corps2], GRANDS = [corps0Grand, corps1Grand, corps2Grand]
const COTE = 3.1
/** Voile d'une planète endormie et ombre portée, sur le ciel de nuit. */
const SOMMEIL = "rgba(104,90,158,.68)", OMBRE = "rgba(5,0,34,.6)"

const pretes = new Map<string, string>(), encours = new Map<string, Promise<string>>()

const disque = (couleur: string) =>
  "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-COTE / 2} ${-COTE / 2} ${COTE} ${COTE}"><circle r="1" fill="${couleur}" fill-opacity=".45"/></svg>`)

async function fabriquer(nom: string, couleur: string, photo: string, e: EtatPlanete): Promise<string> {
  const i = relief(nom)
  const nue = await peindre((e.grande ? GRANDS : PETITS)[i], e.anneau ? (e.grande ? anneauGrand : anneau) : null, couleur, photo || undefined)
  const x = nue.getContext("2d")!, n = nue.width
  if (e.dort) {
    x.globalCompositeOperation = "source-atop"
    x.fillStyle = SOMMEIL
    x.fillRect(0, 0, n, n)
  }
  const c = document.createElement("canvas")
  c.width = c.height = n
  const y = c.getContext("2d")!
  y.shadowColor = OMBRE
  y.shadowBlur = n * 0.05
  y.shadowOffsetY = n * 0.035
  y.drawImage(nue, 0, 0)
  const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/webp", 0.92))
  if (!b) throw new Error("figurine illisible")
  return URL.createObjectURL(b)
}

window.figurines = {
  cote: COTE,
  planete(nom, couleur, photo, etat, pose) {
    const teinte = planetColor(nom, couleur), url = /^(https:|blob:|data:image\/)/.test(photo) ? photo : ""
    const cle = [relief(nom), teinte, url, etat.anneau ? 1 : 0, etat.grande ? 1 : 0, etat.dort ? 1 : 0].join("|")
    const deja = pretes.get(cle)
    if (deja) return pose(deja)
    pose(disque(teinte))
    let p = encours.get(cle)
    if (!p) {
      p = fabriquer(nom, teinte, url, etat).catch(() => fabriquer(nom, teinte, "", etat)) // photo qui interdit la lecture : la figurine sans elle
      encours.set(cle, p)
    }
    p.then((src) => { pretes.set(cle, src); pose(src) }, () => encours.delete(cle)) // en cas d'échec, le disque reste
  },
  objets: {
    repere: { src: repere, rapport: 1 }, marcheur: { src: marcheur, rapport: 80 / 72 }, etoile: { src: etoile, rapport: 1 },
    cadeau: { src: cadeau, rapport: 158 / 160 }, gemme: { src: gemme, rapport: 194 / 160 }, fusee: { src: fusee, rapport: 142 / 160 },
  },
}
