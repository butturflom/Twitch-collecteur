// Page « Réglages ». L'état vient de l'ancien code (événement legacy:settings) ; chaque bouton appelle une de ses actions
// (window.saveSupabase, window.genToken…), qui renvoie le nouvel état. Trois sections en onglets à lien direct (?reglages=…), une scène
// illustrée par section : Chaînes (l'usage courant), Source et API (la liaison avec la base et Twitch), Données (copie, rapports, zone de
// danger). Référence : design/oads/REFERENCE-VISUELLE-C.md §4 septies.
import { PageTabs } from "@/components/ui/page-tabs"
import { Attente, Forme } from "@/playful/attente"
import { useSettingsData } from "@/legacy/bridge"
import { Chaines } from "./chaines"
import { Connexions } from "./connexions"
import { Donnees } from "./donnees"
import { SETTINGS_TABS } from "./tabs-param"

export function Settings() {
  const d = useSettingsData()
  if (!d) return (
    <Attente souci="Les réglages ne se chargent pas. Recharge la page ; si ça persiste, rouvre le tableau de bord depuis son raccourci.">
      <div className="pi-r2 pi-reg-id" data-seul=""><Forme h={17.4} /></div>
      <Forme h={13.5} />
    </Attente>
  )
  return (
    <PageTabs param={SETTINGS_TABS} label="Sections de Réglages"
      aCote={<p className="pi-ti-note">Source des données, chaînes suivies, API Twitch et sauvegardes</p>}
      tabs={[
        { id: "chaines", label: "Chaînes", content: <Chaines d={d} /> },
        { id: "connexions", label: "Source et API", content: <Connexions d={d} /> },
        { id: "donnees", label: "Données", content: <Donnees d={d} /> },
      ]} />
  )
}
