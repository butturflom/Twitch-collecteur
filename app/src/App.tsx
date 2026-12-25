import { memo, useEffect, useState } from "react"
import { flushSync } from "react-dom"
import { AppSidebar } from "@/components/app-sidebar"
import { AppHeader } from "@/components/app-header"
import { Overview } from "@/components/overview/overview"
import { Channel } from "@/components/channel/channel"
import { Chat } from "@/components/chat/chat"
import { Clip } from "@/components/clip/clip"
import { Game } from "@/components/game/game"
import { Audiences } from "@/components/audiences/audiences"
import { Settings } from "@/components/settings/settings"
import { MapView } from "@/components/map/map"
import { Rosters } from "@/components/rosters/rosters"
import { Landing, markLandingSeen, shouldShowLanding } from "@/components/landing/landing"
import { GlobalFilters } from "@/components/global-filters"
import { filtersHtml, loadLegacy, sectionsHtml, type TabId } from "@/legacy/bridge"

const PAGES: Record<TabId, string> = {
  overview: "Vue d'ensemble",
  channel: "Par chaîne",
  game: "Par jeu",
  chat: "Chat",
  clip: "Clip",
  audiences: "Audiences",
  map: "Carte",
  settings: "Réglages",
  rosters: "Rosters",
}

/** Onglet d'ouverture : la Carte, sauf lien direct vers un onglet interne de la Vue d'ensemble (?ensemble=…), de Par chaîne
 *  (?profil=…), d'Audiences (?audiences=…), de Chat (?chat=…), de Par jeu (?jeu=…), de Rosters (?rosters=…) ou de Réglages
 *  (?reglages=…), ou vers Clip (?clip=…, page sans onglets).
 *  Même règle dans legacy.js (variable « tab ») : les changer ensemble. */
const firstTab = (): TabId => {
  const q = new URLSearchParams(location.search)
  return q.has("ensemble") ? "overview" : q.has("profil") ? "channel" : q.has("audiences") ? "audiences" : q.has("chat") ? "chat" : q.has("clip") ? "clip" : q.has("jeu") ? "game" : q.has("rosters") ? "rosters" : q.has("reglages") ? "settings" : "map"
}

// Zones gérées par l'ancien code : rendues une seule fois, React n'y touche plus jamais. Ses filtres (#period, #langSeg) restent dans
// la page mais cachés : l'ancien code y tient l'état ; l'en-tête les montre en contrôles segmentés (global-filters.tsx).
const LegacyFilters = memo(() => <div hidden className="legacy" dangerouslySetInnerHTML={{ __html: filtersHtml }} />)
const LegacySections = memo(() => <div className="legacy" dangerouslySetInnerHTML={{ __html: sectionsHtml }} />)

export default function App() {
  // 2.1.0 : le tableau de bord s'ouvre sur la Carte (même valeur de départ dans legacy.js, variable « tab ») ; un lien direct vers un
  // onglet de la Vue d'ensemble (?ensemble=…) l'ouvre sur la Vue d'ensemble.
  const [tab, setTab] = useState<TabId>(firstTab)
  const [navOpen, setNavOpen] = useState(false)
  const [landing, setLanding] = useState(shouldShowLanding) // page d'accueil, une seule fois (drapeau dans le localStorage)

  useEffect(() => {
    // flushSync : la mise en page doit être à jour avant que l'ancien code dessine l'onglet
    // (la carte calcule sa hauteur d'après sa position dans la page).
    const onTab = (e: Event) => flushSync(() => setTab((e as CustomEvent<TabId>).detail))
    window.addEventListener("legacy:tab", onTab)
    loadLegacy()
    return () => window.removeEventListener("legacy:tab", onTab)
  }, [])

  useEffect(() => {
    document.title = PAGES[tab] + " · Overlap"
  }, [tab])

  // Un écran vide (« Les données n'arrivent pas ») peut rouvrir la page d'accueil, sans toucher au drapeau « déjà vue »
  useEffect(() => {
    const onLanding = () => setLanding(true)
    window.addEventListener("to2:landing", onLanding)
    return () => window.removeEventListener("to2:landing", onLanding)
  }, [])

  useEffect(() => {
    if (!navOpen) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setNavOpen(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [navOpen])

  // Naviguer vers un onglet - utilise showTab si disponible, sinon change l'état directement
  const go = (t: TabId) => {
    setNavOpen(false)
    if (window.showTab) {
      window.showTab(t)
    } else {
      // Fallback: changer l'onglet directement si le legacy n'est pas chargé
      setTab(t)
    }
  }
  const enter = (t?: TabId) => {
    markLandingSeen()
    setLanding(false)
    if (t) go(t)
  }
  // toutes les pages suivent la direction Playful Intelligence (playful/playful.css), sauf la Carte, qui a encore son propre habillage
  const carte = tab === "map"

  return (
    <>
    {/* l'accueil est posée par-dessus : le tableau de bord se charge dessous (l'ancien code a besoin de ses éléments), inerte tant qu'elle est là */}
    {landing && <Landing onEnter={enter} />}
    <div inert={landing} className="relative isolate min-h-screen bg-background font-sans text-foreground antialiased">
      {/* lien d'évitement : premier arrêt de tabulation du tableau de bord ; invisible tant qu'il n'a pas le focus. Un onClick et pas
          un simple href : le focus doit entrer dans <main> (tabIndex -1), pas seulement le défilement. */}
      <a
        href="#contenu"
        onClick={(e) => { e.preventDefault(); const m = document.getElementById("contenu"); m?.focus({ preventScroll: true }); m?.scrollIntoView({ block: "start" }) }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-lg focus:border focus:border-white/25 focus:bg-zinc-950 focus:px-4 focus:text-sm focus:font-semibold focus:text-(--text-on-action) focus:shadow-popover focus:outline-2 focus:outline-offset-2 focus:outline-primary-soft"
      >
        Aller au contenu
      </a>
      {!carte && <div aria-hidden className="pi-fond" />}
      <AppSidebar
        active={tab}
        open={navOpen}
        onNavigate={go}
        onClose={() => setNavOpen(false)}
        onAdd={() => { setNavOpen(false); window.openAddStreamer?.() }}
      />
      <div className="pi-page">
        <AppHeader title={PAGES[tab]} carte={carte} onMenu={() => setNavOpen(true)} />
        <main id="contenu" data-surface={carte ? "fond" : undefined} tabIndex={-1} className={carte ? "mx-auto max-w-none px-4 pt-3.5 pb-0 outline-none sm:px-7" : "pi pi-main"}>
          {/* sous 1024 px, les filtres globaux viennent ici (l'en-tête n'a plus la place) ; la Carte a les siens dans son menu */}
          {!carte && <GlobalFilters contenu />}
          <LegacyFilters />
          {tab === "overview" && <Overview />}
          {tab === "channel" && <Channel />}
          {tab === "chat" && <Chat />}
          {tab === "clip" && <Clip />}
          {tab === "game" && <Game />}
          {tab === "audiences" && <Audiences />}
          {tab === "settings" && <Settings />}
          {tab === "map" && <MapView />}
          {tab === "rosters" && <Rosters />}
          <LegacySections />
        </main>
      </div>
    </div>
    </>
  )
}
