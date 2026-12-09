// Onglets internes d'une page (DESIGN.md §5) : trois au plus, rôles ARIA et flèches au clavier (Radix Tabs : tablist, tab, tabpanel ;
// Gauche / Droite, Début / Fin), et un lien direct pour chacun : le paramètre d'adresse `?<param>=<id>` (ex. `?ensemble=courbes`).
// Tous les panneaux restent montés (forceMount) et l'inactif est seulement masqué : les blocs gardent leurs calculs et leurs lectures
// en cours, et rien de ce qui est lu par id ou par région (sauts, retour depuis « En direct ») ne disparaît de la page.
import { useEffect, useState, type ReactNode } from "react"
import { Tabs } from "radix-ui"
import { cn } from "@/lib/utils"

export interface PageTab { id: string; label: string; content: ReactNode }

const EVENT = "to2:page-tab"

/** L'onglet demandé par l'adresse, s'il existe ; un ancien nom (alias) mène à l'onglet qui l'a remplacé, pour qu'aucun lien ne casse. */
const fromUrl = (param: string, ids: string[], aliases: Record<string, string>) => {
  const raw = new URLSearchParams(location.search).get(param)
  const v = raw && (aliases[raw] ?? raw)
  return v && ids.includes(v) ? v : null
}

/** Ouvre un onglet depuis un autre composant (ex. le bloc « En direct », qui renvoie vers « En direct et chaînes »). */
export function selectPageTab(param: string, id: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { param, id } }))
}

export function PageTabs({ param, label, tabs, aliases = {}, className }: {
  /** Nom du paramètre d'adresse qui porte l'onglet ouvert. */
  param: string
  /** Anciennes valeurs du paramètre → onglet actuel (liens d'avant un renommage). */
  aliases?: Record<string, string>
  /** Nom accessible de la liste d'onglets. */
  label: string
  tabs: PageTab[]
  className?: string
}) {
  const ids = tabs.map((t) => t.id)
  const [value, setValue] = useState(() => fromUrl(param, ids, aliases) ?? ids[0])

  const choose = (id: string) => {
    setValue(id)
    // le lien direct suit l'onglet ouvert, sans nouvelle entrée d'historique ; les autres paramètres (?demo…) sont gardés
    try {
      const u = new URL(location.href)
      u.searchParams.set(param, id)
      history.replaceState(history.state, "", u)
    } catch { /* adresse non modifiable (file:// dans certains navigateurs) : l'onglet change quand même */ }
  }

  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ param: string; id: string }>).detail
      const id = aliases[d.id] ?? d.id
      if (d.param === param && ids.includes(id)) choose(id)
    }
    window.addEventListener(EVENT, on)
    return () => window.removeEventListener(EVENT, on)
  })

  return (
    <Tabs.Root value={value} onValueChange={choose} className={className}>
      <Tabs.List aria-label={label} className="flex max-w-full gap-1 overflow-x-auto rounded-xl border border-glass-edge bg-(--glass) p-1 [scrollbar-width:none] sm:inline-flex">
        {tabs.map((t) => (
          <Tabs.Trigger
            key={t.id}
            value={t.id}
            className={cn(
              "inline-flex min-h-12 flex-1 shrink-0 items-center justify-center rounded-lg px-3.5 text-[13.5px] font-medium whitespace-nowrap text-muted-foreground transition-colors duration-200 sm:min-h-9 sm:flex-none",
              "hover:bg-white/[.05] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none",
              // actif : remplissage indigo, liseré cyan et texte clair (l'indigo ne marque jamais seul)
              "data-[state=active]:bg-accent-indigo data-[state=active]:text-white data-[state=active]:shadow-[inset_0_0_0_1px_var(--accent-cyan)]",
            )}
          >
            {t.label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {tabs.map((t) => (
        <Tabs.Content key={t.id} value={t.id} forceMount className="mt-6 rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-[state=inactive]:hidden">
          {t.content}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  )
}
