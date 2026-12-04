// Titre de page : une image par titre (Quantico Bold, petites capitales, lettrage laqué rendu dans Blender, src/assets/titres/).
// Réservé aux titres de pages, jamais à la Carte (décision du 02/12). Rien n'est animé, aucune police ni dépendance ajoutée.
// Le h1 contient le vrai texte (masqué à l'œil) et l'image est décorative. Couleurs forcées : le texte s'affiche, l'image disparaît.
// Sans image pour ce texte, ou si elle ne se charge pas : h1 en texte simple.
import { useState } from "react"
import { TITLE_ASCENT, TITLE_DESCENT, titleArt } from "@/assets/titres"
import { cn } from "@/lib/utils"

/** Longueur CSS de n pixels d'image. */
const px = (n: number) => `calc(var(--titre-u) * ${+n.toFixed(2)})`

export function BubbleTitle({ text, as: Tag = "h1", className }: { text: string; as?: "h1" | "h2"; className?: string }) {
  const [broken, setBroken] = useState<string>()
  const art = titleArt(text)
  if (!art || broken === art.src)
    return <Tag className={cn("text-[21px] leading-tight font-semibold tracking-[-0.025em] sm:text-2xl", className)}>{text}</Tag>
  return (
    // --titre-u : taille CSS d'un pixel d'image, la même pour tous les titres (jamais une largeur par titre : la hauteur de capitale, 111 px d'image, changerait).
    // 0,38 px : capitale d'environ 42 px. En dessous de 453 px de large, il suit l'écran pour que « Vue d'ensemble » tienne (capitale d'environ 30 px à 320 px).
    <Tag className={cn("m-0 block [--titre-u:min(0.38px,0.084vw)]", className)}>
      <span className="sr-only forced-colors:not-sr-only forced-colors:text-2xl forced-colors:leading-tight forced-colors:font-semibold">{text}</span>
      {/* la boîte a la taille des lettres et la même ligne de base d'un titre à l'autre ; les marges et l'ombre de l'image débordent sans prendre de place */}
      <span aria-hidden className="relative block forced-colors:hidden" style={{ width: px(art.w - art.g - art.d), height: px(TITLE_ASCENT + TITLE_DESCENT) }}>
        <img key={art.src} src={art.src} alt="" aria-hidden width={art.w} height={art.h} decoding="sync" draggable={false} onError={() => setBroken(art.src)}
          className="pointer-events-none absolute max-w-none select-none"
          style={{ width: px(art.w), height: px(art.h), left: px(-art.g), top: px(TITLE_ASCENT - art.base) }} />
      </span>
    </Tag>
  )
}
