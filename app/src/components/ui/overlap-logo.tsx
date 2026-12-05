import { useId } from "react"
import { cn } from "@/lib/utils"

/**
 * Symbole officiel Overlap (D7, piste A3 version plat) :
 * deux cercles qui se chevauchent avec intersection lumineuse.
 */
export function OverlapMark({ size = 24, className, overlapOpacity = 1 }: { size?: number; className?: string; overlapOpacity?: number }) {
  const id = useId()
  const clipId = `overlap-mark-${id}`
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={cn("shrink-0", className)}>
      <defs>
        <clipPath id={clipId}>
          <circle cx="9" cy="12" r="6.5" />
        </clipPath>
      </defs>
      <circle cx="9" cy="12" r="6.5" fill="#7045FF" />
      <circle cx="15" cy="12" r="6.5" fill="#75DFF5" fillOpacity="0.88" />
      <circle cx="15" cy="12" r="6.5" fill="#F7F5FC" fillOpacity={overlapOpacity} clipPath={`url(#${clipId})`} />
    </svg>
  )
}

/** Symbole + mot OVERLAP en capitales espacées. */
export function OverlapLogo({ size = 26, className, textClassName }: { size?: number; className?: string; textClassName?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <OverlapMark size={size} />
      <span className={cn("font-sans text-sm font-bold tracking-[0.26em] text-foreground uppercase whitespace-nowrap", textClassName)}>
        OVERLAP
      </span>
    </span>
  )
}
