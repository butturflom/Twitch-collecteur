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
import { GlobalFilters } from "@/components/global-filters"
import { filtersHtml, loadLegacy, sectionsHtml, usePeriodInfo, type PeriodInfo, type TabId } from "@/legacy/bridge"

const PAGES: Record<TabId, [string, string]> = {
  overview: ["Vue d'ensemble", "L'activité de tes chaînes suivies, le direct, puis le détail."],
  channel: ["Par chaîne", "Le détail d'une chaîne : audience, chat, jeux et chaînes voisines."],
  game: ["Par jeu", "Les catégories streamées, leur audience et l'effet d'un changement de jeu."],
  chat: ["Chat", "Ambiance, types de messages, emotes et mots du chat ; participation et modération."],
  clip: ["Clip", "Les moments forts du chat à clipper, et les clips déjà faits."],
  audiences: ["Audiences", "Migrations, audience en commun et raids reçus. Viewers actifs seulement : ceux qui écrivent."],
  map: ["Carte", ""],
  settings: ["Réglages", "Source des données, chaînes suivies, API Twitch et sauvegardes."],
  rosters: ["Rosters", "Regroupe des chaînes pour mesurer leur audience cumulée sans doublons (Net Reach)."],
}

/** Onglet d'ouverture : la Carte, sauf lien direct vers un onglet interne de la Vue d'ensemble (?ensemble=…), de Par chaîne
 *  (?profil=…), d'Audiences (?audiences=…), de Chat (?chat=…), de Par jeu (?jeu=…), de Rosters (?rosters=…) ou de Réglages
 *  (?reglages=…), ou vers Clip (?clip=…, page sans onglets).
 *  Même règle dans legacy.js (variable « tab ») : les changer ensemble. */
const firstTab = (): TabId => {
  const q = new URLSearchParams(location.search)
  return q.has("ensemble") ? "overview" : q.has("profil") ? "channel" : q.has("audiences") ? "audiences" : q.has("chat") ? "chat" : q.has("clip") ? "clip" : q.has("jeu") ? "game" : q.has("rosters") ? "rosters" : q.has("reglages") ? "settings" : "map"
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

// Zones gérées par l'ancien code : rendues une seule fois, React n'y touche plus jamais. Ses filtres (#period, #langSeg) restent dans
// la page mais cachés : l'ancien code y tient l'état ; la barre supérieure les montre en contrôles segmentés (global-filters.tsx).
const LegacyFilters = memo(() => <div hidden className="legacy" dangerouslySetInnerHTML={{ __html: filtersHtml }} />)
const LegacySections = memo(() => <div className="legacy" dangerouslySetInnerHTML={{ __html: sectionsHtml }} />)

export default function App() {
  // 2.1.0 : le tableau de bord s'ouvre sur la Carte (même valeur de départ dans legacy.js, variable « tab ») ; un lien direct vers un
  // onglet de la Vue d'ensemble (?ensemble=…) l'ouvre sur la Vue d'ensemble.
  const [tab, setTab] = useState<TabId>(firstTab)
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
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-lg focus:border focus:border-white/25 focus:bg-zinc-950 focus:px-4 focus:text-sm focus:font-semibold focus:text-(--text-on-action) focus:shadow-popover focus:outline-2 focus:outline-offset-2 focus:outline-primary-soft"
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
        <main id="contenu" data-surface="fond" tabIndex={-1} className={cn("mx-auto px-4 pb-16 outline-none sm:px-7", tab === "map" ? "max-w-none pt-3.5 pb-0" : "max-w-[1320px]")}>
          {/* tête de page : le titre est dans la barre supérieure ; ici, ce que montre la page et la plage de la période. Sous 1024 px,
              les filtres globaux viennent ici (la barre supérieure n'a plus la place). Rien sur la Carte, qui a ses filtres dans son menu. */}
          {tab !== "map" && (
            <div className={cn("pt-4 pb-5 sm:pt-5", tab === "overview" && "max-sm:pt-3 max-sm:pb-4")}>
              {/* sur téléphone, la phrase de présentation de la Vue d'ensemble cède la place au direct (premier écran) ; la plage de période reste */}
              {sub && <p className={cn("max-w-[72ch] text-[13px] text-muted-foreground", tab === "overview" && "max-sm:hidden")}>{sub}</p>}
              {/* sur téléphone, « Aujourd'hui » : la Vue d'ensemble redit déjà le jour et l'heure dans le titre de son bloc d'activité */}
              {period?.show && <p className={cn("mt-1 max-w-[72ch] text-[13px] text-dusk tabular-nums", tab === "overview" && "max-sm:mt-0", tab === "overview" && period.key === "today" && "max-sm:hidden")}>{periodLine(period, tab)}</p>}
              <GlobalFilters className={cn("mt-3 lg:hidden", tab === "overview" && period?.key === "today" && "max-sm:mt-0")} />
            </div>
          )}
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
