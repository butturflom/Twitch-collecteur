// Briques propres à l'onglet Audiences : note d'une ligne, paire ou trajet à deux chaînes, liste classée.
// Phase 1 « Deep Space » : les titres de bloc passent par Section (overview/parts.tsx, définitions dans un « ⓘ ») ; « Part » et
// « Block » sont retirés, les trois parties de la page sont des onglets (audiences.tsx).
import type { ComponentProps, ReactNode } from "react"
import { ChannelAvatar } from "@/components/channel-avatar"
import { panel } from "@/components/overview/parts"
import { cn } from "@/lib/utils"

/** Note qui change la lecture d'un chiffre : reste visible (DESIGN.md §5). Le reste va dans le « ⓘ » du titre. */
export function Note({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("mt-2.5 max-w-[72ch] px-0.5 text-xs leading-relaxed text-dusk [&_b]:font-semibold [&_b]:text-muted-foreground", className)}>{children}</p>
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
 * le libellé prend toute la largeur, la barre et la valeur passent dessous.
 * hot / onHot : ligne mise en avant, synchronisée avec un autre dessin (la carte des migrations) ; survol, toucher et clavier. */
export function RankList({ rows, hot, onHot, label }: {
  rows: { key: string; label: ReactNode; v: number; right: ReactNode; color?: string }[]
  hot?: string | null
  onHot?: (k: string | null) => void
  /** nom accessible de la liste, quand ses lignes se parcourent au clavier */
  label?: string
}) {
  const mx = Math.max(0, ...rows.map((r) => r.v)) || 1
  return (
    // une seule grille pour toutes les lignes (subgrid) : les barres commencent et finissent au même endroit
    <div className="@container">
      <ul aria-label={label} className={cn(panel, "grid grid-cols-[minmax(0,1fr)_40px_auto] gap-x-3 px-2 py-2 text-[13px] @max-[440px]:grid-cols-[minmax(0,1fr)_auto]")}>
        {rows.map((r, i) => (
          <li
            key={r.key}
            tabIndex={onHot ? 0 : undefined}
            onPointerEnter={onHot && (() => onHot(r.key))}
            onPointerLeave={onHot && ((e) => { if (e.pointerType === "mouse") onHot(null) })}
            onFocus={onHot && (() => onHot(r.key))}
            onBlur={onHot && (() => onHot(null))}
            className={cn(
              "col-span-full grid grid-cols-subgrid items-center rounded-lg px-2 py-2 transition-colors duration-150 outline-none @max-[440px]:gap-y-1.5 motion-reduce:transition-none",
              i > 0 && "border-t border-nebula-border",
              onHot && "focus-visible:ring-2 focus-visible:ring-ring",
              // ligne active : fond et liseré cyan (l'élément actif), sans lueur
              hot === r.key && "bg-white/[.05] shadow-[inset_2px_0_0_var(--accent-cyan)]",
            )}
          >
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
