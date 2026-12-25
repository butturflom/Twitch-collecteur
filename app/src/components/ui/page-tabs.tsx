// Onglets internes d'une page (DESIGN.md §5) : trois au plus, rôles ARIA et flèches au clavier (Radix Tabs : tablist, tab, tabpanel ;
// Gauche / Droite, Début / Fin), et un lien direct pour chacun : le paramètre d'adresse `?<param>=<id>` (ex. `?ensemble=courbes`).
// Tous les panneaux restent montés (forceMount) et l'inactif est seulement masqué : les blocs gardent leurs calculs et leurs lectures
// en cours, et rien de ce qui est lu par id ou par région (sauts, retour depuis « En direct ») ne disparaît de la page.
import { useEffect, useState, type ReactNode } from "react"
import { Tabs } from "radix-ui"
import { cn } from "@/lib/utils"
import { useWide } from "@/lib/use-phone"

export interface PageTab { id: string; label: string; content: ReactNode; /** avec « pi » : ce que montre l'onglet, à côté de la liste quand il est ouvert */ note?: string }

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

export function PageTabs({ param, label, tabs, aliases = {}, className, vertical, pi, aCote, entete }: {
  /** Nom du paramètre d'adresse qui porte l'onglet ouvert. */
  param: string
  /** Anciennes valeurs du paramètre → onglet actuel (liens d'avant un renommage). */
  aliases?: Record<string, string>
  /** Nom accessible de la liste d'onglets. */
  label: string
  tabs: PageTab[]
  className?: string
  /** Facultatif (Réglages) : à partir de 1024 px, la liste passe en colonne à gauche du contenu (navigation latérale, flèches Haut et
   *  Bas) ; en dessous, onglets en ligne comme partout. Sans cette prop, rien ne change. */
  vertical?: boolean
  /** Style de la direction Playful Intelligence (playful/playful.css). Les pages y passent une à une. */
  pi?: boolean
  /** Avec « pi » : ce qui suit la liste d'onglets sur sa ligne (la plage couverte), et ce qui reste affiché au-dessus des trois panneaux. */
  aCote?: ReactNode
  entete?: ReactNode
}) {
  const ids = tabs.map((t) => t.id)
  const side = useWide() && !!vertical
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

  if (pi) {
    const note = tabs.find((t) => t.id === value)?.note
    return (
      <Tabs.Root value={value} onValueChange={choose} className={className}>
        <div className="pi-ti">
          <Tabs.List aria-label={label} className="pi-seg">
            {tabs.map((t) => <Tabs.Trigger key={t.id} value={t.id}>{t.label}</Tabs.Trigger>)}
          </Tabs.List>
          {aCote}
          {note && <p className="pi-ti-note">{note}</p>}
        </div>
        {entete}
        {tabs.map((t) => <Tabs.Content key={t.id} value={t.id} forceMount className="pi-panneau">{t.content}</Tabs.Content>)}
      </Tabs.Root>
    )
  }
  return (
    <Tabs.Root value={value} onValueChange={choose} orientation={side ? "vertical" : "horizontal"} className={cn(side && "grid grid-cols-[13rem_minmax(0,1fr)] items-start gap-8", className)}>
      <Tabs.List aria-label={label} className={cn("flex max-w-full gap-1 overflow-x-auto rounded-xl border border-glass-edge bg-(--glass) p-1 [scrollbar-width:none] sm:inline-flex", side && "sticky top-20 flex-col sm:flex")}>
        {tabs.map((t) => (
          <Tabs.Trigger
            key={t.id}
            value={t.id}
            className={cn(
              "inline-flex min-h-12 flex-1 shrink-0 items-center justify-center rounded-lg px-3.5 text-[13.5px] font-medium whitespace-nowrap text-muted-foreground transition-colors duration-200 sm:min-h-9 sm:flex-none",
              side && "justify-start text-left",
              "hover:bg-(--onglet-survol) hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none",
              // actif : remplissage indigo, liseré cyan et texte clair (l'indigo ne marque jamais seul)
              "data-[state=active]:bg-(--choix-fond) data-[state=active]:text-(--choix-encre) data-[state=active]:shadow-(--choix-ombre)",
            )}
          >
            {t.label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {tabs.map((t) => (
        <Tabs.Content key={t.id} value={t.id} forceMount className={cn(side ? "mt-0 min-w-0" : "mt-6", "rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-[state=inactive]:hidden")}>
          {t.content}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  )
}
