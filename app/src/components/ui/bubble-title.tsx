// Titre « Bubble 3D » : texte SVG gonflé (contour rond), dégradé Nebula Dream, reflet spéculaire et ombre douce.
// Réservé aux titres de pages, jamais à la Carte (décision du 02/12). Rien n'est animé, aucune police ni dépendance ajoutée :
// la police est l'Inter déjà embarquée. Couleurs forcées : texte plein en CanvasText, sans filtre ni reflet. Le titre est un vrai h1 nommé par aria-label (apostrophe droite) ; le SVG est décoratif et son texte n'est écrit qu'une fois.
import { useEffect, useId, useRef, useState } from "react"
import { cn } from "@/lib/utils"

/** Le filtre d'éclairage manque (vieux navigateur) : on garde le dégradé plat, lisible. Les couleurs forcées sont traitées en CSS (classes forced-colors:). */
const canLight = () => typeof window !== "undefined" && "SVGFESpecularLightingElement" in window

export function BubbleTitle({ text, size = 64, as: Tag = "h1", className }: { text: string; size?: number; as?: "h1" | "h2"; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "")
  const ref = useRef<SVGUseElement>(null)
  const light = useState(canLight)[0]
  const pad = size * 0.16
  // cadre de départ estimé sur Inter (il réserve la place) ; le titre reste invisible jusqu'à ce que la police soit chargée et le cadre mesuré : pas de saut visible
  const [box, setBox] = useState<[number, number, number, number]>([0, 0, text.length * size * 0.64 + 24, size * 1.6])
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let live = true
    const fit = () => {
      const t = ref.current
      if (!live || !t) return
      const b = t.getBBox()
      if (b.width > 0) setBox([b.x - pad, b.y - pad, b.width + pad * 2, b.height + pad * 2.4])
    }
    // fonts.ready seul peut répondre avant qu'Inter soit demandée : on la charge explicitement pour ce texte
    const done = () => { fit(); if (live) setReady(true) }
    if (document.fonts?.load) document.fonts.load(`900 ${size}px Inter`, text).then(() => document.fonts.ready).then(done, done)
    else done()
    return () => { live = false }
  }, [text, size, pad])
  const y = size * 0.96
  const common = { x: 12, y, fontFamily: "Inter, 'Segoe UI', sans-serif", fontWeight: 900, fontSize: size, letterSpacing: size * 0.03 } as const
  const label = text
  return (
    <Tag aria-label={text} className={cn("m-0 block leading-none", className)}>
      <svg aria-hidden="true" focusable="false" viewBox={box.join(" ")}
        className="select-none forced-colors:[&_use]:[fill:CanvasText] forced-colors:[&_use]:[filter:none] forced-colors:[&_use]:[stroke:none]"
        style={{ width: box[2], maxWidth: "100%", height: "auto", display: "block", overflow: "visible", visibility: ready ? "visible" : "hidden" }}>
        <defs>
          <linearGradient id={`bf${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFD9F6" /><stop offset=".36" stopColor="#F59BE0" /><stop offset=".7" stopColor="#B98BFF" /><stop offset="1" stopColor="#8F6BFF" />
          </linearGradient>
          <linearGradient id={`bs${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset=".3" stopColor="#fff" stopOpacity=".3" /><stop offset=".44" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <filter id={`bg${uid}`} x="-6%" y="-25%" width="112%" height="160%" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceAlpha" stdDeviation={size * 0.045} result="b" />
            <feSpecularLighting in="b" surfaceScale="5" specularConstant=".95" specularExponent="20" lightingColor="#ffffff" result="s"><feDistantLight azimuth="240" elevation="50" /></feSpecularLighting>
            <feComposite in="s" in2="SourceAlpha" operator="in" result="s2" />
            <feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".6" k4="0" result="lit" />
            <feGaussianBlur in="SourceAlpha" stdDeviation={size * 0.1} result="sh" /><feOffset in="sh" dy={size * 0.125} result="sho" />
            <feFlood floodColor="#05040c" floodOpacity=".65" /><feComposite in2="sho" operator="in" result="shadow" />
            <feMerge><feMergeNode in="shadow" /><feMergeNode in="lit" /></feMerge>
          </filter>
        </defs>
        {/* le texte n'est écrit qu'une fois, dans <defs> (hors du texte de la page : Ctrl+F et copier-coller ne le voient pas), puis dessiné par <use> */}
        <defs><text id={`bt${uid}`} {...common}>{label}</text></defs>
        <use ref={ref} href={`#bt${uid}`} fill={`url(#bf${uid})`} stroke={light ? `url(#bf${uid})` : "none"} strokeWidth={size * 0.075} strokeLinejoin="round" paintOrder="stroke" filter={light ? `url(#bg${uid})` : undefined} />
        {light && <use href={`#bt${uid}`} className="forced-colors:hidden" fill={`url(#bs${uid})`} stroke="none" opacity=".9" style={{ mixBlendMode: "screen" }} />}
      </svg>
    </Tag>
  )
}
