// Badge de direct unique (lot D2) : « En direct » partout, rouge de direct, point qui bat lentement, sans lueur ; il est fixe avec
// les mouvements réduits (index.css). Pendant neutre : « Hors ligne ». Aux endroits étroits, la forme réduite : un point posé sur la
// planète, doublé d'un texte pour les lecteurs d'écran.
import { cn } from "@/lib/utils"

export function LiveBadge({ className }: { className?: string }) {
  return (
    <span className={cn("to2-live", className)}>
      <LiveDot />
      En direct
    </span>
  )
}

export function OfflineBadge({ className }: { className?: string }) {
  return (
    <span className={cn("to2-off", className)}>
      <span aria-hidden className="to2-off-dot" />
      Hors ligne
    </span>
  )
}

/** Le point seul, à côté d'un texte qui dit déjà « en direct » ou « en live ». */
export function LiveDot({ className }: { className?: string }) {
  return <span aria-hidden className={cn("to2-live-dot", className)} />
}

/** Forme réduite : à poser dans un parent « relative », sur le bord de la planète (position donnée par className). */
export function LivePlanetDot({ className }: { className?: string }) {
  return (
    <span className={cn("to2-live-planet", className)}>
      <span className="sr-only">En direct</span>
    </span>
  )
}
