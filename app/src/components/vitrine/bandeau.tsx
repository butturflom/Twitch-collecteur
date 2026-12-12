// Vitrine publique (build `vitrine` seulement) : bandeau permanent « Démo : données fictives » et panneau « À propos de cette démo ».
// Le bandeau est posé DANS la barre supérieure collante (app-header.tsx) : il reste visible sur toutes les pages, sans rien masquer.
// Le panneau est un dialogue Radix (focus gardé dedans, Échap pour fermer, focus rendu au bouton). Aucun appel à l'action ici :
// ni lien de contact, ni formulaire, ni inscription.
import { useEffect, useRef, useState } from "react"
import { Dialog } from "radix-ui"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"

/** Hauteur de la barre supérieure d'un tableau de bord normal (une ligne sur ordinateur, deux sous 600 px) : la Carte en retire 84 px
 *  (143 sous 600 px). Le bandeau allonge la barre ; l'écart est publié dans --bandeau-h pour que la Carte garde sa place (map.tsx). */
const BARRE_NORMALE = (): number => (window.innerWidth < 600 ? 121 : 58)

export function VitrineBandeau() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const barre = ref.current?.closest("header")
    if (!barre) return
    const racine = document.documentElement
    const mesurer = () => racine.style.setProperty("--bandeau-h", `${Math.max(0, barre.offsetHeight - BARRE_NORMALE())}px`)
    mesurer()
    const o = new ResizeObserver(mesurer)
    o.observe(barre)
    window.addEventListener("resize", mesurer)
    return () => { o.disconnect(); window.removeEventListener("resize", mesurer); racine.style.removeProperty("--bandeau-h") }
  }, [])

  return (
    <div
      ref={ref}
      role="region"
      aria-label="Information sur la démo"
      data-vitrine-bandeau
      className="col-span-full flex w-full basis-full flex-wrap items-center justify-between gap-x-3 rounded-lg border border-glass-edge bg-white/[.04] ps-3 pe-1 text-xs text-muted-foreground"
    >
      <p className="min-w-0 flex-1 py-1.5">Démo : données fictives, aucune donnée de Twitch</p>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger
          type="button"
          className="inline-flex h-12 shrink-0 cursor-pointer items-center rounded-md px-2.5 text-xs font-semibold text-primary-soft underline underline-offset-2 transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none min-[600px]:h-9"
        >
          À propos de cette démo
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 animate-in fade-in-0 duration-150 motion-reduce:animate-none" />
          <Dialog.Content
            data-vitrine-apropos
            className={cn(
              "fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-24px)] w-[min(520px,calc(100vw-24px))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto",
              "rounded-2xl border border-glass-edge bg-(--surface-solid) p-5 font-sans text-[13.5px] leading-relaxed text-foreground shadow-popover outline-none max-[600px]:p-4",
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <Dialog.Title className="text-base font-semibold text-white">À propos de cette démo</Dialog.Title>
              <Dialog.Close
                aria-label="Fermer (Échap)"
                className="-mt-1.5 -me-1.5 grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none max-[600px]:size-12"
              >
                <X aria-hidden className="size-4" />
              </Dialog.Close>
            </div>
            <Dialog.Description className="sr-only">Ce qu'est Overlap, et pourquoi les données de cette démo sont fictives.</Dialog.Description>
            <div className="flex flex-col gap-3 text-muted-foreground">
              <p><strong className="font-semibold text-foreground">Overlap</strong> est un observatoire de communautés de streamers : il montre comment les audiences de plusieurs chaînes se recoupent, circulent d'une chaîne à l'autre et réagissent.</p>
              <p><strong className="font-semibold text-foreground">Tout est inventé ici.</strong> Les chaînes, les jeux, les emotes, les chiffres, les raids et les événements sont fictifs. Toute ressemblance avec une chaîne ou une personne réelle serait fortuite.</p>
              <p><strong className="font-semibold text-foreground">Aucun lien avec Twitch.</strong> Overlap n'est pas affilié à Twitch et n'est pas approuvé par Twitch. Cette démo n'utilise aucune donnée de Twitch.</p>
              <p><strong className="font-semibold text-foreground">Rien n'est demandé.</strong> Cette démo ne demande aucune donnée personnelle, n'a aucun formulaire et ne dépose aucun cookie. Les rosters d'exemple restent dans ton navigateur et ne sont envoyés nulle part.</p>
            </div>
            <Dialog.Close className="inline-flex h-12 cursor-pointer items-center justify-center self-end rounded-lg border border-glass-edge bg-white/[.06] px-4 text-sm font-medium text-foreground transition-colors hover:bg-white/[.1] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none min-[600px]:h-10">
              Fermer
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}

/** Pilule d'état de la vitrine : un texte fixe à la place de l'état du collecteur (il n'y en a pas). Masquée sous 600 px : le bandeau le dit déjà. */
export function VitrinePilule() {
  return (
    <>
      <span id="dot" hidden /> {/* l'ancien code y écrit l'état du relevé ; ici il ne montre rien */}
      <span className="flex h-9 flex-none items-center gap-2 rounded-full border border-glass-edge bg-white/[.04] px-3 text-xs font-medium text-zinc-300 shadow-inset-top max-[599px]:hidden">
        <span aria-hidden className="size-2 rounded-full bg-primary-soft" />
        Démo · données fictives
      </span>
    </>
  )
}
