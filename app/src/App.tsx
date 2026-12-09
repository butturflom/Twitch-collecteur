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
import { cn } from "@/lib/utils"
import { BubbleTitle } from "@/components/ui/bubble-title"
import { HeroDecor, OVERVIEW_HERO } from "@/components/overview/hero"
import { filtersHtml, loadLegacy, sectionsHtml, usePeriodInfo, type PeriodInfo, type TabId } from "@/legacy/bridge"

const PAGES: Record<TabId, [string, string]> = {
  overview: ["Vue d'ensemble", "L'activité de tes chaînes suivies, le direct, puis le détail."],
  channel: ["Par chaîne", "Le détail d'une chaîne : audience, chat, jeux et chaînes voisines."],
  game: ["Par jeu", "Les catégories streamées, leur audience et l'effet d'un changement de jeu."],
  chat: ["Chat", "Ambiance, types de messages, emotes et mots du chat."],
  clip: ["Clip", "Les moments forts du chat à clipper, et les clips déjà faits."],
  audiences: ["Audiences", "Raids reçus, déplacements entre chaînes et audience en commun. Viewers actifs seulement : ceux qui écrivent dans le chat."],
  map: ["Carte", ""],
  settings: ["Réglages", "Source des données, chaînes suivies, API Twitch et sauvegardes."],
  rosters: ["Rosters", "Regroupe des chaînes pour mesurer leur audience cumulée sans doublons (Net Reach)."],
}

/** Onglets qui montrent le ciel étoilé (la Carte a le sien). Pour étendre le décor à d'autres pages, ajouter leur identifiant ici. */
const SKY_TABS: TabId[] = ["overview", "channel", "game", "chat", "clip", "audiences", "settings", "rosters"]

/** La ligne de période sous le titre. La plage est celle des relevés détaillés ; sur la Vue d'ensemble, quand certains blocs lisent
 *  les résumés quotidiens (7 jours, 30 jours, Tout), elle ne vaut pas pour toute la page : on le dit. */
function periodLine(p: PeriodInfo, tab: TabId) {
  if (p.key === "today") return p.range
  const range = p.range[0].toLowerCase() + p.range.slice(1)
  // « 7 jours » et « 30 jours » comptent ici le jour en cours : 6 (ou 29) journées terminées + aujourd'hui. Les Rosters et la Comparaison
  // comptent 7, 30 ou 90 journées terminées (voir leurs notes).
  const fenetre = (tab === "overview" || tab === "audiences") && (p.key === "7d" || p.key === "30d") ? ` · ${p.label} = ${p.key === "7d" ? 6 : 29} journées terminées + aujourd'hui` : ""
  return tab === "overview" && p.rollups
    ? `${p.label} : la plage dépend du bloc. Détail (trajets, courbes et tout bloc sans résumé) : ${range}${fenetre}`
    : `${p.label} : ${range}${fenetre}`
}

// Zones gérées par l'ancien code : rendues une seule fois, React n'y touche plus jamais.
const LegacyFilters = memo(() => <div className="legacy" dangerouslySetInnerHTML={{ __html: filtersHtml }} />)
const LegacySections = memo(() => <div className="legacy" dangerouslySetInnerHTML={{ __html: sectionsHtml }} />)

export default function App() {
  const [tab, setTab] = useState<TabId>("overview")
  const [navOpen, setNavOpen] = useState(false)
  const [landing, setLanding] = useState(shouldShowLanding) // page d'accueil, une seule fois (drapeau dans le localStorage)
  const period = usePeriodInfo()

  useEffect(() => {
    // flushSync : la mise en page doit être à jour avant que l'ancien code dessine l'onglet
    // (la carte calcule sa hauteur d'après sa position dans la page).
    const onTab = (e: Event) => flushSync(() => setTab((e as CustomEvent<TabId>).detail))
    window.addEventListener("legacy:tab", onTab)
    loadLegacy()
    return () => window.removeEventListener("legacy:tab", onTab)
  }, [])

  useEffect(() => {
    document.title = PAGES[tab][0] + " · Overlap"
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
  const [title, sub] = PAGES[tab]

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
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-lg focus:border focus:border-white/25 focus:bg-zinc-950 focus:px-4 focus:text-sm focus:font-semibold focus:text-white focus:shadow-popover focus:outline-2 focus:outline-offset-2 focus:outline-primary-soft"
      >
        Aller au contenu
      </a>
      {SKY_TABS.includes(tab) && <div aria-hidden className="to2-sky" />}
      <AppSidebar
        active={tab}
        open={navOpen}
        onNavigate={go}
        onClose={() => setNavOpen(false)}
        onAdd={() => { setNavOpen(false); window.openAddStreamer?.() }}
      />
      <div className="min-w-0 lg:pl-[248px]">
        <AppHeader title={title} onMenu={() => setNavOpen(true)} />
        <main id="contenu" tabIndex={-1} className={cn("mx-auto px-4 pb-16 outline-none sm:px-7", tab === "map" ? "max-w-none pt-3.5 pb-0" : "max-w-[1320px]")}>
          {/* en-tête de page : masqué (mais présent) sur la carte, car l'ancien code pilote les filtres */}
          {/* la Carte n'a pas d'en-tête visible : son titre de page reste pour les lecteurs d'écran (jamais de titre en image ici) */}
          {tab === "map" && <h1 className="sr-only">{title}</h1>}
          <div className={cn("flex flex-wrap items-end justify-between gap-x-6 gap-y-3.5",
            tab === "overview" ? cn(OVERVIEW_HERO, "mt-4 sm:mt-5") : "pt-6 pb-5 sm:pt-7 sm:pb-6", tab === "map" && "hidden")}>
            {tab === "overview" && <HeroDecor />}
            <div className="min-w-0 max-w-full">
              {/* titre image pour les onglets qui en ont une ; la Carte n'en a pas et reste en texte */}
              <BubbleTitle text={title} />
              {/* relative : le texte passe devant l'ombre qui déborde de l'image du titre */}
              {sub && <p className="relative mt-1.5 max-w-[640px] text-[13px] text-muted-foreground">{sub}</p>}
              {period?.show && <p className="relative mt-1 max-w-[640px] text-[13px] text-dusk tabular-nums">{periodLine(period, tab)}</p>}
            </div>
            <LegacyFilters />
            {tab === "overview" && <div id="ov-hero-slot" className="basis-full max-sm:w-full" />}
          </div>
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
