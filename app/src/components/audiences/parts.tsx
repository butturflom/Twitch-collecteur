// Briques propres à l'onglet Audiences : titre d'une partie, bloc, note et liste classée à deux chaînes.
import type { ComponentProps, ReactNode } from "react"
import { ChannelAvatar } from "@/components/channel-avatar"
import { panel } from "@/components/overview/parts"
import { TableLabel } from "@/components/ui/table"
import { cn } from "@/lib/utils"

/** Titre d'une des deux parties de la page, au format des titres de section des autres pages ; le filet et l'écart au-dessus
 *  séparent les deux parties. `id` : cible des raccourcis « Aller à ». */
export function Part({ id, title, sub, children }: { id: string; title: string; sub: string; children: ReactNode }) {
  return (
    <div id={id} role="region" aria-label={title} tabIndex={-1} className="mt-12 border-t border-border pt-[22px] outline-none">
      <div className="mb-5">
        <h2 className="text-[15px] font-semibold tracking-[-0.015em]">{title}</h2>
        <p className="mt-1 max-w-[70ch] text-[13px] text-muted-foreground">{sub}</p>
      </div>
      <TableLabel value={title}>{children}</TableLabel>
    </div>
  )
}

export function Note({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("mt-2.5 max-w-[72ch] px-0.5 text-xs leading-relaxed text-dusk [&_b]:font-semibold [&_b]:text-muted-foreground", className)}>{children}</p>
}

/** Bloc d'une partie : un titre de niveau 3 (la partie porte le niveau 2). sub : sous-titre à 13,5 px, comme ceux d'« En ce
 *  moment » (Vue d'ensemble). La Carte des migrations ne le demande pas : son bloc ne change pas avant qu'elle soit jugée. */
export function Block({ id, title, sub, children, className }: { id?: string; title: string; sub?: boolean; children: ReactNode; className?: string }) {
  return (
    // un <div> et pas un <section> : l'ancien code masque toutes les <section> qui ne sont pas l'onglet affiché
    <div id={id} role="region" aria-label={title} tabIndex={id ? -1 : undefined} className={cn("min-w-0 outline-none", className)}>
      <h3 className={cn("mb-3 font-semibold", sub ? "text-[13.5px] tracking-[-0.01em]" : "text-[15px] tracking-[-0.015em]")}>{title}</h3>
      <TableLabel value={title}>{children}</TableLabel>
    </div>
  )
}

/** Une paire ou un trajet : deux chaînes et le signe qui les relie. La seconde passe à la ligne (avec son signe) quand la
 * place manque : un nom n'est tronqué que s'il dépasse à lui seul la ligne entière (nom complet au survol et à la lecture d'écran). */
export function TwoChans({ a, b, sign }: { a: ComponentProps<typeof ChannelAvatar>; b: ComponentProps<typeof ChannelAvatar>; sign: ReactNode }) {
  const chan = "flex max-w-full min-w-0 items-center gap-1.5"
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
      <span className={chan}><ChannelAvatar {...a} /><span className="truncate" title={a.c}>{a.c}</span></span>
      <span className={chan}>{sign}<ChannelAvatar {...b} /><span className="truncate" title={b.c}>{b.c}</span></span>
    </span>
  )
}

/** Liste classée à deux chaînes : libellé, petite barre (relative au maximum), valeur. Dans un bloc étroit (moins de 440 px),
 * le libellé prend toute la largeur, la barre et la valeur passent dessous. */
export function RankList({ rows }: { rows: { key: string; label: ReactNode; v: number; right: ReactNode; color?: string }[] }) {
  const mx = Math.max(0, ...rows.map((r) => r.v)) || 1
  return (
    // une seule grille pour toutes les lignes (subgrid) : les barres commencent et finissent au même endroit
    <div className="@container">
      <ul className={cn(panel, "grid grid-cols-[minmax(0,1fr)_40px_auto] gap-x-3 px-4 py-2 text-[13px] @max-[440px]:grid-cols-[minmax(0,1fr)_auto]")}>
        {rows.map((r, i) => (
          <li key={r.key} className={cn("col-span-full grid grid-cols-subgrid items-center py-2 @max-[440px]:gap-y-1.5", i > 0 && "border-t border-nebula-border")}>
            <div className="min-w-0 @max-[440px]:col-span-2">{r.label}</div>
            <div aria-hidden className="h-0.5 overflow-hidden rounded-full bg-white/5">
              <div className="h-full rounded-full bg-(--data-neutral)" style={{ width: `${Math.max((r.v / mx) * 100, 3).toFixed(1)}%`, background: r.color }} />
            </div>
            <div className="text-right font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums">{r.right}</div>
          </li>
        ))}
      </ul>
    </div>
  )
}
