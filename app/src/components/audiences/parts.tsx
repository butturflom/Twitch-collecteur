// Briques propres à l'onglet Audiences : note d'une ligne, paire ou trajet à deux chaînes, liste classée.
// Phase 1 « Deep Space » : les titres de bloc passent par Section (overview/parts.tsx, définitions dans un « ⓘ ») ; « Part » et
// « Block » sont retirés, les trois parties de la page sont des onglets (audiences.tsx).
import type { ComponentProps, ReactNode } from "react"
import { ChannelAvatar } from "@/components/channel-avatar"
import { panel } from "@/components/overview/parts"
import { useTeinte } from "@/lib/teinte"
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
 * hot / onHot : ligne mise en avant, synchronisée avec un autre dessin (la carte des migrations) ; survol, toucher et clavier.
 * columns (2.2.1) : la liste se répartit sur autant de colonnes, lues de haut en bas puis de gauche à droite (l'ordre du
 * classement et du clavier ne change pas) ; dans chaque colonne, les barres restent alignées. `stacked` : colonnes étroites
 * (moins de 440 px, que la requête de conteneur ne voit pas), libellé dessus, barre et valeur dessous. */
export function RankList({ rows, hot, onHot, label, columns = 1, stacked = false }: {
  rows: { key: string; label: ReactNode; v: number; right: ReactNode; color?: string }[]
  hot?: string | null
  onHot?: (k: string | null) => void
  /** nom accessible de la liste, quand ses lignes se parcourent au clavier */
  label?: string
  columns?: number
  stacked?: boolean
}) {
  const teinte = useTeinte()
  const mx = Math.max(0, ...rows.map((r) => r.v)) || 1
  // lignes par colonne, puis colonnes réellement remplies (5 lignes sur 3 colonnes : 2, 2, 1)
  const per = Math.ceil(rows.length / Math.max(1, Math.min(columns, rows.length)))
  const cols = Math.max(1, Math.ceil(rows.length / Math.max(1, per)))
  const multi = cols > 1
  // par colonne : libellé, barre, valeur (ou, empilées : libellé au-dessus de la barre et de la valeur) ; entre deux colonnes,
  // une piste vide de 8 px, plus les deux écarts de 12 px
  const tracks = stacked ? 2 : 3
  const template = multi ? Array.from({ length: cols }, () => (stacked ? "minmax(0,1fr) auto" : "minmax(0,1fr) 40px auto")).join(" 8px ") : undefined
  return (
    // une seule grille pour toutes les lignes (subgrid) : les barres commencent et finissent au même endroit
    <div className="@container">
      <ul aria-label={label} className={cn(panel, "grid grid-cols-[minmax(0,1fr)_40px_auto] gap-x-3 px-2 py-2 text-[13px] @max-[440px]:grid-cols-[minmax(0,1fr)_auto]")} style={template ? { gridTemplateColumns: template } : undefined}>
        {rows.map((r, i) => (
          <li
            key={r.key}
            tabIndex={onHot ? 0 : undefined}
            onPointerEnter={onHot && (() => onHot(r.key))}
            onPointerLeave={onHot && ((e) => { if (e.pointerType === "mouse") onHot(null) })}
            onFocus={onHot && (() => onHot(r.key))}
            onBlur={onHot && (() => onHot(null))}
            style={multi ? { gridColumn: `${Math.floor(i / per) * (tracks + 1) + 1} / span ${tracks}`, gridRow: (i % per) + 1 } : undefined}
            className={cn(
              "col-span-full grid grid-cols-subgrid items-center rounded-lg px-2 py-2 transition-colors duration-150 outline-none @max-[440px]:gap-y-1.5 motion-reduce:transition-none",
              i % per > 0 && "border-t border-nebula-border",
              multi && stacked && "gap-y-1.5",
              onHot && "focus-visible:ring-2 focus-visible:ring-ring",
              // ligne active : fond et liseré cyan (l'élément actif), sans lueur
              hot === r.key && "bg-(--ligne-active) shadow-[inset_2px_0_0_var(--accent-cyan)]",
            )}
          >
            <div className={cn("min-w-0 @max-[440px]:col-span-2", multi && stacked && "col-span-2")}>{r.label}</div>
            <div aria-hidden className="h-0.5 overflow-hidden rounded-full bg-(--piste-mince)">
              <div className="h-full rounded-full bg-(--data-neutral)" style={{ width: `${Math.max((r.v / mx) * 100, 3).toFixed(1)}%`, background: r.color && teinte(r.color) }} />
            </div>
            <div className="text-right font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums">{r.right}</div>
          </li>
        ))}
      </ul>
    </div>
  )
}
