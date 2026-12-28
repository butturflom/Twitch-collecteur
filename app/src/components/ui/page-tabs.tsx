// Onglets internes d'une page (DESIGN.md §5) : trois au plus, rôles ARIA et flèches au clavier (Radix Tabs : tablist, tab, tabpanel ;
// Gauche / Droite, Début / Fin), et un lien direct pour chacun : le paramètre d'adresse `?<param>=<id>` (ex. `?ensemble=courbes`).
// Tous les panneaux restent montés (forceMount) et l'inactif est seulement masqué : les blocs gardent leurs calculs et leurs lectures
// en cours, et rien de ce qui est lu par id ou par région (sauts, retour depuis « En direct ») ne disparaît de la page.
import { memo, useEffect, useState, type ReactNode } from "react"
import { Tabs } from "radix-ui"

export interface PageTab { id: string; label: string; content: ReactNode; /** ce que montre l'onglet, à côté de la liste quand il est ouvert */ note?: string }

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

// Garder l'état des contrôles déjà visités, sans recalculer le contenu masqué.
const DeferredPanel = memo(function DeferredPanel({ active, children }: { active: boolean; children: ReactNode }) {
  return active ? children : null
}, (_, next) => !next.active)

export function PageTabs({ param, label, tabs, aliases = {}, className, aCote, entete, defer }: {
  defer?: boolean
  /** Nom du paramètre d'adresse qui porte l'onglet ouvert. */
  param: string
  /** Anciennes valeurs du paramètre → onglet actuel (liens d'avant un renommage). */
  aliases?: Record<string, string>
  /** Nom accessible de la liste d'onglets. */
  label: string
  tabs: PageTab[]
  className?: string
  /** Ce qui suit la liste d'onglets sur sa ligne (la plage couverte), et ce qui reste affiché au-dessus des trois panneaux. */
  aCote?: ReactNode
  entete?: ReactNode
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
      {tabs.map((t) => <Tabs.Content key={t.id} value={t.id} forceMount className="pi-panneau">
        {defer ? <DeferredPanel active={t.id === value}>{t.content}</DeferredPanel> : t.content}
      </Tabs.Content>)}
    </Tabs.Root>
  )
}
