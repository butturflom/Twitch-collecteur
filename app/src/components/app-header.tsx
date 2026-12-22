// Barre supérieure collante : titre de la page, filtres globaux, état de l'écoute ou du collecteur, démarrer / arrêter.
// #dot, #btnStart et #btnStop sont pilotés par l'ancien code (legacy.js) : React les rend une fois et ne change
// jamais leurs attributs ensuite. Le texte de l'état vient de l'événement « legacy:status » (statusOf dans legacy.js).
import { ChevronDown, Menu, Play, Square } from "lucide-react"
import { Popover } from "radix-ui"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { GlobalFilters } from "@/components/global-filters"
import { VITRINE } from "@/lib/mode-vitrine"
import { VitrineBandeau, VitrinePilule } from "@/components/vitrine/bandeau"
import { useStatusData, useTabWithFallback, type StatusData } from "@/legacy/bridge"

// Couleurs du point de statut (légende)
const STATUS_LEGEND = [
  { cls: "dot", label: "État normal", color: "bg-zinc-400" },
  { cls: "dot on", label: "Collecteur en ligne", color: "bg-emerald-400" },
  { cls: "dot err", label: "Erreur", color: "bg-destructive" },
  { cls: '[data-alert]', label: "Alerte", color: "bg-amber-400" },
]

/** Ce que la pilule montre : le problème d'abord (il ne doit jamais être celui que la troncature coupe), puis l'état. */
const alertLbl = (s: StatusData) => (s.alerts.length > 1 ? `${s.alerts.length} problèmes` : s.alerts[0]?.[0] ?? "")
/** Titre d'erreur avec l'onglet concerné pour plus de clarté. */
const alertTitle = (alert: StatusData["alerts"][0], tab: string) => alert[0] + (tab !== "overview" ? ` (${tab})` : "")

/**
 * Pilule d'état : le point (couleur posée par l'ancien code), le problème éventuel puis l'état court, tous deux
 * lisibles même tronqués. Au clic, le détail : problèmes en entier, chiffres du relevé, marche à suivre.
 */
function StatusPill() {
  const s = useStatusData()
  const tab = useTabWithFallback()
  const alert = s ? alertLbl(s) : ""
  // annoncé aux lecteurs d'écran à chaque changement d'état (pas à chaque rafraîchissement des chiffres)
  const spoken = s ? [alert, s.head].filter(Boolean).join(" · ") : ""
  // heure du dernier relevé : déjà calculée par l'ancien code (statusOf), affichée dans la barre d'état du mobile
  const lastSeen = s?.facts.find(([k]) => k === "Dernier signal du collecteur")?.[1]
  return (
    <>
      <Popover.Root>
        <Popover.Trigger
          type="button"
          aria-label={spoken ? `État : ${spoken}. Afficher le détail` : "État du relevé"}
          className="group flex min-w-0 cursor-pointer items-center rounded-full border border-(--commande-bord) bg-(--commande-fond) px-3 text-xs font-medium text-zinc-400 tabular-nums shadow-inset-top transition-colors hover:border-(--commande-bord-survol) hover:text-zinc-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-[state=open]:border-(--commande-bord-survol) data-[state=open]:text-zinc-200 max-[599px]:col-span-full max-[599px]:row-start-2 max-[599px]:h-12 max-[599px]:w-full max-[599px]:gap-2 max-[599px]:text-[13px] min-[600px]:h-9 min-[600px]:max-w-[min(520px,45vw)] min-[600px]:flex-none lg:flex-initial"
        >
          <span id="dot" className="dot" />
          {/* barre d'état : problème · état en toutes lettres (jamais réduit au point), et sur mobile l'heure du dernier relevé */}
          <span className="min-w-0 truncate max-[599px]:flex-1 max-[599px]:text-left">
            {alert && <span className="font-semibold text-destructive">{alert}</span>}
            {alert && s?.head && <span className="text-dusk"> · </span>}
            {s?.head}
          </span>
          {lastSeen && <span className="shrink-0 text-xs text-zinc-400 max-[359px]:hidden min-[600px]:hidden">Signal {lastSeen}</span>}
          <ChevronDown aria-hidden className="ms-1.5 size-3.5 shrink-0 text-dusk transition-transform duration-200 max-[599px]:ms-0 group-data-[state=open]:rotate-180 motion-reduce:transition-none" />
        </Popover.Trigger>
        {s && (
          <Popover.Portal>
            <Popover.Content
              align="end"
              sideOffset={8}
              collisionPadding={12}
              className="z-50 w-[min(340px,calc(100vw-24px))] rounded-xl border border-glass-edge bg-(--glass-dense) p-4 text-xs shadow-popover backdrop-blur-[16px] animate-in fade-in-0 zoom-in-95 duration-150 data-[state=closed]:animate-out data-[state=closed]:fade-out-0"
            >
              <p className="text-[13px] font-semibold text-foreground">{s.head}</p>

              {/* Légende des couleurs du point */}
              <div className="my-3 border-t border-border pt-3">
                <p className="mb-1.5 text-[11px] font-medium text-dusk">Couleurs du point</p>
                <div className="flex flex-wrap gap-2">
                  {STATUS_LEGEND.map((item) => (
                    <div key={item.cls} className="flex items-center gap-1.5">
                      <span className={cn("dot", item.color)} />
                      <span className="text-[11px] text-muted-foreground">{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {s.alerts.length > 0 && (
                <ul className="mt-3 space-y-2.5 border-t border-border pt-3">
                  {s.alerts.map(([title, text, raw, goto]) => (
                    <li key={title}>
                      <p className="font-semibold text-destructive">{alertTitle([title, text, raw, goto], tab)}</p>
                      <p className="mt-0.5 leading-relaxed break-words text-muted-foreground">{text}</p>
                      {goto && (
                        <Popover.Close asChild>
                          <a href="#" data-goto={goto} className="mt-1.5 inline-flex items-center rounded-md text-[12.5px] font-medium text-primary-soft underline underline-offset-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">Ouvrir les Réglages</a>
                        </Popover.Close>
                      )}
                      {raw && (
                        <div className="mt-1.5">
                          <p className="text-[11px] leading-snug text-dusk">Message reçu :</p>
                          <p className="font-mono text-[11px] leading-snug break-words text-dusk">{raw}</p>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {s.facts.length > 0 && (
                <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 border-t border-border pt-3">
                  {s.facts.map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="text-right font-mono text-foreground tabular-nums">{v}</dd>
                    </div>
                  ))}
                </dl>
              )}

              {s.note && <p className="mt-3 border-t border-border pt-3 leading-relaxed text-dusk">{s.note}</p>}
              {s.action && (
                <Popover.Close asChild>
                  <a href="#" data-goto={s.action.goto} className="mt-3 inline-flex items-center rounded-md text-[12.5px] font-medium text-primary-soft underline underline-offset-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                    {s.action.label}
                  </a>
                </Popover.Close>
              )}
            </Popover.Content>
          </Popover.Portal>
        )}
      </Popover.Root>
      <span role="status" className="sr-only">{spoken}</span>
    </>
  )
}

export function AppHeader({ title, onMenu }: { title: string; onMenu: () => void }) {
  // Barre supérieure unique et compacte (DESIGN.md §5, « GlobalTopBar ») : le titre de la page à gauche, les filtres globaux (Période,
  // Langue) à droite dès 1024 px, puis l'état du relevé et les commandes d'écoute. Sous 1024 px, les filtres passent en tête du contenu
  // (App.tsx) : la barre reste sur une ligne (deux sous 600 px : la barre d'état prend la seconde, pleine largeur).
  // Si la ligne manque entre 1024 et 1440 px, l'état et les commandes passent à la ligne ; le titre et les filtres restent en haut.
  return (
    <header data-surface="chrome" className="surface-glass sticky top-0 z-20 grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-x-2 gap-y-2 border-b px-4 py-2 min-[600px]:flex min-[600px]:min-h-[58px] min-[600px]:flex-wrap min-[600px]:gap-x-3 min-[600px]:px-7 lg:gap-x-5">
      {VITRINE && <VitrineBandeau />}
      <Button variant="secondary" size="icon" className="size-12 border border-input min-[600px]:size-10 lg:hidden" aria-label="Ouvrir la navigation" onClick={onMenu}>
        <Menu />
      </Button>
      <h1 className="min-w-0 truncate text-[17px] font-semibold tracking-[-0.015em] text-foreground min-[600px]:flex-1 lg:flex-none lg:text-lg">{title}</h1>
      <GlobalFilters className="ms-auto justify-end max-lg:hidden" />
      {VITRINE ? <VitrinePilule /> : <StatusPill />}
      <Button id="btnStart" hidden={VITRINE} title="Démarrer l'écoute" aria-label="Démarrer l'écoute" className="size-12 px-0 shadow-action min-[600px]:h-12 min-[600px]:w-auto min-[600px]:px-4">
        <Play className="fill-current" /><span className="hidden min-[600px]:inline">Démarrer l'écoute</span>
      </Button>
      <Button id="btnStop" hidden={VITRINE} variant="secondary" title="Arrêter" aria-label="Arrêter" className="size-12 border border-(--commande-bord) bg-(--commande-fond) px-0 transition-colors duration-200 hover:bg-(--commande-survol-fort) min-[600px]:h-10 min-[600px]:w-auto min-[600px]:px-4" disabled>
        <Square className="fill-current" /><span className="hidden min-[600px]:inline">Arrêter</span>
      </Button>
    </header>
  )
}
