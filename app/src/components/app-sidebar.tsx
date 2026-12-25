// Menu (direction Playful Intelligence, référence visuelle C §3.6) : logo, Vue d'ensemble seule en tête, trois groupes, Réglages, puis en
// pied l'ajout d'une chaîne et la note sur les données. Colonne d'icônes avec libellés entre 1024 et 1270 px, tiroir en dessous.
import { cn } from "@/lib/utils"
import type { TabId } from "@/legacy/bridge"
import { VITRINE } from "@/lib/mode-vitrine"
import { Ic, type NomIcone } from "@/playful/icones"
import { LOGO, useImages } from "@/playful/images"
import { Fenetre } from "@/playful/briques"
import { ChoixTheme } from "@/playful/choix-theme"

interface Entree { id: TabId; label: string; icone: NomIcone }
export const NAV: { label?: string; items: Entree[] }[] = [
  { items: [{ id: "overview", label: "Vue d'ensemble", icone: "grille" }] },
  { label: "Observatoire", items: [{ id: "map", label: "Carte", icone: "planete" }] },
  { label: "Audiences", items: [
    { id: "audiences", label: "Audiences", icone: "cercles" },
    { id: "rosters", label: "Rosters", icone: "gens" },
    { id: "game", label: "Par jeu", icone: "manette" },
  ] },
  { label: "Détail", items: [
    { id: "channel", label: "Par chaîne", icone: "tele" },
    { id: "chat", label: "Chat", icone: "bulle" },
    { id: "clip", label: "Clip", icone: "ciseaux" },
  ] },
  // la vitrine n'a pas de Réglages
  ...(VITRINE ? [] : [{ label: "Configuration", items: [{ id: "settings", label: "Réglages", icone: "reglages" } as Entree] }]),
]

export function AppSidebar({ active, open, onNavigate, onClose, onAdd }: {
  active: TabId; open: boolean; onNavigate: (t: TabId) => void; onClose: () => void; onAdd: () => void
}) {
  const images = useImages()
  return (
    <>
      <aside aria-label="Navigation" className="pi pi-cote" data-ouvert={open ? "" : undefined}>
        <img className="pi-logo" src={LOGO} alt="Overlap" width={640} height={346} />
        <button type="button" className={cn("pi-btn pi-clair pi-rond pi-fermer-menu")} aria-label="Fermer la navigation" onClick={onClose}><Ic n="croix" /></button>
        <nav className="pi-nav" aria-label="Pages">
          {NAV.map((g, i) => (
            <div key={i} role={g.label ? "group" : undefined} aria-label={g.label}>
              {g.label && <h2 aria-hidden>{g.label}</h2>}
              <ul>
                {g.items.map((it) => (
                  <li key={it.id}>
                    <button type="button" aria-current={it.id === active ? "page" : undefined} onClick={() => onNavigate(it.id)}><Ic n={it.icone} />{it.label}</button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="pi-pied">
          <ChoixTheme />
          {!VITRINE && <button type="button" className="pi-btn pi-clair" title="Ajouter un streamer" onClick={onAdd}><Ic n="plus" />Ajouter un streamer</button>}
          {/* vitrine : il n'y a pas de vraies données à pseudonymiser, la note serait fausse */}
          {!VITRINE && (
            <Fenetre titre="Données pseudonymisées" bouton={
              <button type="button" className="pi-prive" aria-label="Données pseudonymisées : en savoir plus"><img src={images.bouclier} alt="" /><b>Données pseudonymisées</b><span className="pi-go"><Ic n="chevron" /></span></button>
            }>
              <p>Les pseudos sont remplacés par une empreinte et le texte des messages n'est jamais conservé.</p>
            </Fenetre>
          )}
        </div>
      </aside>
      <div aria-hidden onClick={onClose} className="pi-voile-menu" data-ouvert={open ? "" : undefined} />
    </>
  )
}
