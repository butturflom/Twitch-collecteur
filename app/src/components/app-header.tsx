// En-tête de page (direction Playful Intelligence, référence visuelle C §3.5) : titre, filtres globaux, état du collecteur, démarrer /
// arrêter. Il défile avec la page (la maquette ne le fige pas).
// #dot, #btnStart et #btnStop sont pilotés par l'ancien code (legacy.js) : React les rend une fois et ne change
// jamais leurs attributs ensuite. Le texte de l'état vient de l'événement « legacy:status » (statusOf dans legacy.js).
import { useEffect, useRef } from "react"
import { Popover } from "radix-ui"
import { GlobalFilters } from "@/components/global-filters"
import { VITRINE } from "@/lib/mode-vitrine"
import { VitrineBandeau, VitrinePilule } from "@/components/vitrine/bandeau"
import { Ic } from "@/playful/icones"
import { useStatusData, useTabWithFallback, type StatusData } from "@/legacy/bridge"

// Couleurs du point de statut (légende)
const STATUS_LEGEND = [
  { label: "État normal", color: "var(--pi-eteint)" },
  { label: "Collecteur en ligne", color: "var(--pi-en-ligne)" },
  { label: "Erreur", color: "var(--pi-erreur-trait)" },
  { label: "Alerte", color: "var(--pi-alerte)" },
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
          className="pi-btn pi-clair pi-etat"
        >
          <span id="dot" className="dot" />
          {/* problème · état en toutes lettres (jamais réduit au point), et sur téléphone l'heure du dernier relevé */}
          <span className="pi-etat-txt">
            {alert && <b>{alert}</b>}
            {alert && s?.head && " · "}
            {s?.head}
          </span>
          {lastSeen && <span className="pi-etat-vu">Signal {lastSeen}</span>}
          <Ic n="bas" />
        </Popover.Trigger>
        {s && (
          <Popover.Portal>
            <Popover.Content align="end" sideOffset={8} collisionPadding={12} className="pi pi-bulle">
              <p>{s.head}</p>
              <div className="pi-legende" role="group" aria-label="Couleurs du point">
                {STATUS_LEGEND.map((item) => <span key={item.label}><i style={{ background: item.color }} />{item.label}</span>)}
              </div>
              {s.alerts.length > 0 && (
                <ul>
                  {s.alerts.map(([title, text, raw, goto]) => (
                    <li key={title}>
                      <b className="pi-err">{alertTitle([title, text, raw, goto], tab)}</b>
                      <p>{text}</p>
                      {goto && <Popover.Close asChild><a href="#" data-goto={goto} className="pi-lien-txt">Ouvrir les Réglages</a></Popover.Close>}
                      {raw && <><p>Message reçu :</p><p className="pi-brut">{raw}</p></>}
                    </li>
                  ))}
                </ul>
              )}
              {s.facts.length > 0 && <dl>{s.facts.map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
              {s.note && <p>{s.note}</p>}
              {s.action && <p><Popover.Close asChild><a href="#" data-goto={s.action.goto} className="pi-lien-txt">{s.action.label}</a></Popover.Close></p>}
            </Popover.Content>
          </Popover.Portal>
        )}
      </Popover.Root>
      <span role="status" className="pi-lu">{spoken}</span>
    </>
  )
}

/** Hauteur d'en-tête que la Carte retire déjà de la sienne (map.tsx : 84 px, 143 sous 600 px, marges comprises). Ce qui dépasse (bandeau
 *  de la vitrine, commandes passées à la ligne) est publié dans --bandeau-h pour que la Carte garde sa place dans la fenêtre. */
const HAUTEUR_CARTE = (): number => (window.innerWidth <= 600 ? 121 : 58)

export function AppHeader({ title, carte, onMenu }: { title: string; /** la Carte : hauteur fixe, titre à la couleur de son fond */ carte?: boolean; onMenu: () => void }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const barre = ref.current
    if (!barre) return
    const racine = document.documentElement
    const mesurer = () => racine.style.setProperty("--bandeau-h", `${Math.max(0, barre.offsetHeight - HAUTEUR_CARTE())}px`)
    mesurer()
    const o = new ResizeObserver(mesurer)
    o.observe(barre)
    window.addEventListener("resize", mesurer)
    return () => { o.disconnect(); window.removeEventListener("resize", mesurer); racine.style.removeProperty("--bandeau-h") }
  }, [])
  // Sous 1024 px, les filtres passent en tête du contenu (App.tsx) ; sous 640 px, l'état du collecteur prend sa propre ligne.
  return (
    <header ref={ref} className="pi pi-tete" data-page={carte ? "carte" : undefined} data-vitrine={VITRINE ? "" : undefined}>
      {VITRINE && <VitrineBandeau />}
      <button type="button" className="pi-btn pi-clair pi-rond pi-menu-btn" aria-label="Ouvrir la navigation" onClick={onMenu}><Ic n="menu" /></button>
      <h1>{title}</h1>
      <div className="pi-cmd">
        <GlobalFilters />
        {VITRINE ? <VitrinePilule /> : <StatusPill />}
        <div className="pi-duo" hidden={VITRINE}>
          <button id="btnStart" type="button" className="pi-btn pi-vif" title="Démarrer l'écoute" aria-label="Démarrer l'écoute"><Ic n="lire" /><span>Démarrer l'écoute</span></button>
          <button id="btnStop" type="button" className="pi-btn pi-clair pi-rond" title="Arrêter" aria-label="Arrêter" disabled><Ic n="stop" /></button>
        </div>
      </div>
    </header>
  )
}
