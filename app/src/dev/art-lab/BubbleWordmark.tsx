// Générateur SVG de typographie Bubble / 3D / Glossy Gel 100 % autonome (zéro police externe requise).
// Utilisé dans le Typography Lab, l'aperçu Dashboard et la vitrine Art Lab.
import { useId } from "react"

export type BubbleVariant = "nebula" | "candy" | "cosmic"

const GRADIENTS: Record<BubbleVariant, [string, string, string, string]> = {
  nebula: ["#7045FF", "#B65CFF", "#F17BD7", "#261C3C"],
  candy: ["#F17BD7", "#FF8DAD", "#FFE08A", "#393348"],
  cosmic: ["#75DFF5", "#B65CFF", "#7045FF", "#171426"],
}

export function BubbleWordmark({
  text = "OVERLAP",
  variant = "nebula",
  width = 420,
  height = 104,
  fontSize = 66,
  className,
}: {
  text?: string
  variant?: BubbleVariant
  width?: number
  height?: number
  fontSize?: number
  className?: string
}) {
  const uid = useId().replace(/:/g, "")
  const [c1, c2, c3, depth] = GRADIENTS[variant]

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={text}
      className={className}
    >
      <defs>
        <linearGradient id={`bg-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={c1} />
          <stop offset="52%" stopColor={c2} />
          <stop offset="100%" stopColor={c3} />
        </linearGradient>
        <linearGradient id={`rim-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="100%" stopColor={c1} stopOpacity="0.3" />
        </linearGradient>
        <linearGradient id={`gloss-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
          <stop offset="58%" stopColor="#FFFFFF" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        {/* Effet gel volumétrique : biseau doux interne + ombre teintée */}
        <filter id={`gel-${uid}`} x="-12%" y="-18%" width="124%" height="145%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="3.2" result="blur" />
          <feOffset dx="0" dy="3" in="blur" result="off" />
          <feComposite in="SourceAlpha" in2="off" operator="arithmetic" k2="-1" k3="1" result="innerShadow" />
          <feFlood floodColor="#FFFFFF" floodOpacity="0.72" result="light" />
          <feComposite in="light" in2="innerShadow" operator="in" result="spec" />
          <feDropShadow dx="0" dy="7" stdDeviation="6" floodColor={c1} floodOpacity="0.42" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="spec" />
          </feMerge>
        </filter>
        <clipPath id={`clip-${uid}`}>
          <rect x="0" y="0" width={width} height={height * 0.56} />
        </clipPath>
      </defs>

      {/* Extrusion douce arrière */}
      <text
        x="50%"
        y="57%"
        textAnchor="middle"
        dominantBaseline="middle"
        fill={depth}
        stroke={depth}
        strokeWidth={fontSize * 0.16}
        strokeLinejoin="round"
        strokeLinecap="round"
        transform="translate(0, 5)"
        style={{
          fontFamily: '"Arial Rounded MT Bold", "Inter", ui-rounded, system-ui, sans-serif',
          fontSize,
          fontWeight: 900,
          letterSpacing: "-0.03em",
        }}
      >
        {text}
      </text>

      {/* Corps gonflé dégradé + biseau */}
      <g filter={`url(#gel-${uid})`}>
        <text
          x="50%"
          y="55%"
          textAnchor="middle"
          dominantBaseline="middle"
          fill={`url(#bg-${uid})`}
          stroke={`url(#rim-${uid})`}
          strokeWidth={fontSize * 0.11}
          strokeLinejoin="round"
          strokeLinecap="round"
          paintOrder="stroke fill"
          style={{
            fontFamily: '"Arial Rounded MT Bold", "Inter", ui-rounded, system-ui, sans-serif',
            fontSize,
            fontWeight: 900,
            letterSpacing: "-0.03em",
          }}
        >
          {text}
        </text>
      </g>

      {/* Reflet spéculaire supérieur style gel Y2K */}
      <text
        x="50%"
        y="53.5%"
        textAnchor="middle"
        dominantBaseline="middle"
        fill={`url(#gloss-${uid})`}
        clipPath={`url(#clip-${uid})`}
        aria-hidden="true"
        style={{
          fontFamily: '"Arial Rounded MT Bold", "Inter", ui-rounded, system-ui, sans-serif',
          fontSize: fontSize * 0.985,
          fontWeight: 900,
          letterSpacing: "-0.03em",
          mixBlendMode: "screen",
        }}
      >
        {text}
      </text>
    </svg>
  )
}
