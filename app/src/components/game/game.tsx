// Onglet « Par jeu », en React. Les chiffres viennent de l'ancien code (événement legacy:game).
// Direction Playful Intelligence (design/oads/REFERENCE-VISUELLE-C.md §4 quinquies) : en tête, le podium des catégories et deux indicateurs
// (tete.tsx), partagés par trois onglets internes à lien direct (?jeu=…), tous montés : Classement et Changements (tableaux.tsx),
// Chevauchement (chevauchement.tsx). Un seul moment illustré, au-dessus des onglets ; les onglets restent sobres.
import { useEffect } from "react"
import { regionOf, scrollUnderHeader } from "@/components/shared/jump-nav"
import { PageTabs, selectPageTab } from "@/components/ui/page-tabs"
import { Attente, Forme } from "@/playful/attente"
import { Ic } from "@/playful/icones"
import { useImages } from "@/playful/images"
import { Plage } from "@/playful/plage"
import { onGotoPart, useGameData, usePeriodInfo } from "@/legacy/bridge"
import { Chevauchement } from "./chevauchement"
import { Changements, Classement, TITRE_CHANGEMENTS } from "./tableaux"
import { GAME_TABS } from "./tabs-param"
import { Tete } from "./tete"

function SansApi() {
  const images = useImages()
  return (
    <div role="region" aria-label="API Twitch non configurée" className="pi-carte pi-scene pi-premier pi-jeu pi-jeu-api">
      <div className="pi-jeu-s"><img src={images.eteinte} alt="" /></div>
      <div className="pi-scene-t">
        <h2>L’API Twitch n’est pas configurée</h2>
        <p>Cet onglet a besoin de l’API Twitch pour savoir à quel jeu joue chaque chaîne.</p>
        <div className="pi-actions"><a href="#" data-goto="settings" className="pi-btn pi-vif"><Ic n="reglages" />Configurer</a></div>
      </div>
    </div>
  )
}

export function Game() {
  const d = useGameData(), period = usePeriodInfo()
  const ready = !!d?.hasApi
  // lien venu d'une autre page (Par chaîne) : data-goto="game" data-part="switches" ouvre l'onglet des changements de jeu
  useEffect(() => {
    if (!ready) return
    return onGotoPart((part) => {
      if (part !== "switches") return
      selectPageTab(GAME_TABS, "changements")
      requestAnimationFrame(() => { const r = regionOf(TITRE_CHANGEMENTS); if (r) scrollUnderHeader(r, false) })
    })
  }, [ready])
  if (!d) return (
    <Attente>
      <div className="pi-r2 pi-jeu-id"><Forme h={21} /><div className="pi-jeu-k"><Forme h={10.1} /><Forme h={10.1} /></div></div>
      <Forme h={30} />
    </Attente>
  )
  return (
    <>
      <div className="pi-ti"><Plage p={d.hasApi ? period : undefined}>les catégories streamées, leur public et l’effet d’un changement de jeu</Plage></div>
      {!d.hasApi ? <SansApi /> : (
        <>
          <Tete d={d} />
          <PageTabs param={GAME_TABS} label="Sections de Par jeu" className="pi-jeu-o" tabs={[
            { id: "classement", label: "Classement", note: "toutes les catégories streamées par les chaînes suivies", content: <Classement d={d} /> },
            { id: "changements", label: "Changements", note: "ce qui se passe quand une chaîne change de jeu en plein live", content: <Changements rows={d.switchGames} depuis={d.switchSince} /> },
            { id: "chevauchement", label: "Chevauchement", note: "les jeux qui se partagent le même public", content: <Chevauchement data={d.matrix} byDay={d.matrixByDay} depuis={d.matrixSince} /> },
          ]} />
        </>
      )}
    </>
  )
}
