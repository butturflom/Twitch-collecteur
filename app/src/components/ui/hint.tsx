// Définition « ⓘ » : s'ouvre au clic, au toucher et au clavier (Entrée ou Espace sur le déclencheur ; Échap ferme), jamais au survol
// seul (DESIGN.md §5 et §9). Remplace les attributs title=, que seule la souris atteint. Une petite icône d'info (ou un déclencheur
// fourni) ouvre une bulle Radix Popover en verre sombre ; le texte est aussi lié au déclencheur pour les lecteurs d'écran
// (aria-describedby), sans attendre l'ouverture.
// 2.1.0 : l'ouverture au survol est retirée. Elle faisait qu'un clic de souris refermait aussitôt la bulle que le survol venait d'ouvrir.
import { useId, type ReactNode } from "react"
import { Info } from "lucide-react"
import { Popover } from "radix-ui"
import { cn } from "@/lib/utils"

export function Hint({ children, trigger, label, className, side = "top" }: {
  /** Le texte de la définition. */
  children: ReactNode
  /** Élément déclencheur ; par défaut, une icône d'info de 12 px. */
  trigger?: ReactNode
  /** Nom accessible du déclencheur par défaut (« Définition : … »). */
  label?: string
  className?: string
  side?: "top" | "bottom" | "left" | "right"
}) {
  const id = useId()
  return (
    <Popover.Root>
      <Popover.Trigger
        type="button"
        aria-label={trigger ? undefined : label ? `Définition : ${label}` : "Définition"}
        aria-describedby={id}
        className={cn(
          "inline-flex shrink-0 cursor-pointer items-center rounded-sm align-middle text-dusk transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-[state=open]:text-accent-cyan",
          // zone de toucher d'au moins 24 px autour de l'icône (ou, pour un libellé, au-dessus et au-dessous), sans changer la mise en page
          "relative before:absolute before:content-['']",
          trigger ? "before:-inset-y-1.5" : "before:-inset-1.5",
          className,
        )}
      >
        {trigger ?? <Info aria-hidden className="size-3" strokeWidth={2} />}
      </Popover.Trigger>
      <span id={id} hidden>{children}</span>
      <Popover.Portal>
        <Popover.Content
          side={side}
          sideOffset={6}
          collisionPadding={12}
          // une bulle d'aide ne vole pas le focus : le clavier reste sur le déclencheur, Échap la ferme
          onOpenAutoFocus={(e) => e.preventDefault()}
          // verre sombre, au plus opaque (85 %) : la bulle passe au-dessus de chiffres et de texte
          className="z-50 max-w-72 rounded-xl border border-glass-edge bg-(--glass-dense) px-3 py-2 font-sans text-xs leading-relaxed font-normal tracking-normal text-muted-foreground normal-case shadow-popover backdrop-blur-[16px] animate-in fade-in-0 zoom-in-95 duration-150 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 motion-reduce:animate-none"
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
