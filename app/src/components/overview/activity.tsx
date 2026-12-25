// Groupes de chiffres par source (Twitch, chat) des pages Par chaîne, Par jeu, Chat, Clip et Audiences : la grille « Bento » d'avant la
// direction Playful Intelligence. La Vue d'ensemble a ses propres chiffres clés (chiffres.tsx) ; ce fichier partira quand ces pages
// seront reprises à leur tour.
import type { ReactNode } from "react"
import { StatCardGroup } from "@/components/ui/stat-card"
import { cn } from "@/lib/utils"

// KPI en grille « Bento » (DESIGN.md §5), hiérarchisée À L'INTÉRIEUR de chaque groupe par source : le chiffre principal du groupe
// (pic de viewers sur Twitch, viewers actifs uniques dans le chat) prend toute la largeur et domine ; les autres suivent, plus petits.
// Les deux sources restent séparées et ne sont jamais mises côte à côte comme équivalentes (CALCULS.md). Repris par Par chaîne (channel/more.tsx).
const group = "rounded-none bg-transparent shadow-none [&>[data-slot=stat-card]]:flex-[1_1_9rem] [&>[data-slot=stat-card]>div:first-child]:min-h-0 [&>[data-slot=stat-card]>div:first-child>span]:whitespace-normal"
/** Chiffre principal : pleine largeur du groupe, 36 px sur téléphone, 46 px au-delà (40 px pour une valeur de 7 chiffres ou plus). */
export const MAIN = "basis-full !flex-[1_1_100%] px-4 pt-1.5 pb-2.5 sm:px-[18px] sm:pt-2 sm:pb-3.5 [&_[data-slot=stat-card-value]]:text-[36px]/[40px] sm:[&_[data-slot=stat-card-value]]:text-[46px]/[50px] [&_[data-slot=stat-card-value]]:tracking-[-0.035em]"
export const MAIN_LONG = "sm:[&_[data-slot=stat-card-value]]:text-[40px]/[46px]"
/** Sur téléphone, le chiffre principal de chaque groupe partage sa ligne avec le premier secondaire (plus petit) : le premier écran
 *  garde la place du direct. La hiérarchie tient par la taille des chiffres. */
export const MAIN_PAIR = "max-sm:!flex-[1_1_9rem]"
/** Chiffres secondaires du groupe. */
export const SUB = "px-4 pt-2 pb-2.5 sm:px-[18px] sm:pt-2.5 sm:pb-3.5 [&_[data-slot=stat-card-value]]:text-[22px]/[28px] sm:[&_[data-slot=stat-card-value]]:text-[24px]/[30px]"

/** Rôles de couleur (CALCULS.md, DESIGN.md §8) : azur = nombre annoncé par Twitch, sarcelle = viewers actifs comptés dans le chat,
 *  ardoise = messages. Repère de forme, jamais de lueur ; le libellé du groupe porte la source, la couleur ne la porte jamais seule. */
const TONE = { twitch: "bg-(--data-twitch)", chat: "bg-(--data-chat)", msg: "bg-(--data-msg)" } as const
export const Dot = ({ tone }: { tone: keyof typeof TONE }) => <span aria-hidden className={cn("mr-1.5 inline-block size-2.5 shrink-0 rounded-[3px] align-baseline", TONE[tone])} />

export function Cluster({ head, tone, className, children }: { head: string; tone: keyof typeof TONE; className: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={head} className={cn("-mt-px -ml-px flex min-w-0 flex-col border-t border-l border-nebula-border", className)}>
      <h3 className="flex items-center gap-2 px-4 pt-3 text-[13px] font-semibold text-muted-foreground sm:px-[18px] sm:pt-3.5"><Dot tone={tone} />{head}</h3>
      <StatCardGroup className={cn(group, "flex-1")}>{children}</StatCardGroup>
    </div>
  )
}

