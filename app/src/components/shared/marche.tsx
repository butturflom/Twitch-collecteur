// Marche de podium, commune à « Par jeu » (catégories) et « Chat » (emotes) : le rang écrit dans un bloc dont la hauteur dit la place.
// Couleurs : rôles --marche-* (index.css ; valeurs claires dans themes/clair-candidat.css).
import { cn } from "@/lib/utils"

export function Marche({ rang, h }: { rang: number; h: string }) {
  return (
    // la 1re marche : remplissage indigo avec liseré cyan (l'indigo ne marque jamais seul) ; les autres neutres
    <span aria-hidden className={cn("mt-2 grid w-full place-items-center rounded-t-lg border border-b-0 text-lg font-semibold tabular-nums", h,
      rang === 1 ? "border-(--marche-1-bord) bg-(--marche-1-fond) text-(--marche-1-encre)" : "border-(--marche-bord) bg-(--marche-fond) text-muted-foreground")}>{rang}</span>
  )
}
