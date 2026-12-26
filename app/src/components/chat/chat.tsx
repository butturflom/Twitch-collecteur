// Onglet « Chat », en React. Les chiffres viennent de l'ancien code (événement legacy:chat).
// Direction Playful Intelligence (design/oads/REFERENCE-VISUELLE-C.md §4 sexies) : en tête, la discussion, les types de messages et les
// quatre tonalités (tete.tsx), partagés par trois onglets internes à lien direct (?chat=…), tous montés : Ambiance (ambiance.tsx),
// Comparaison (comparaison.tsx) et Participation (participation.tsx). Un seul moment illustré, au-dessus des onglets.
import { PageTabs } from "@/components/ui/page-tabs"
import { Attente, Forme } from "@/playful/attente"
import { Ic } from "@/playful/icones"
import { Plage } from "@/playful/plage"
import { useChatData, usePeriodInfo } from "@/legacy/bridge"
import { PAS_DIT } from "@/lib/periodes"
import { Ambiance } from "./ambiance"
import { Comparaison } from "./comparaison"
import { Participation } from "./participation"
import { CHAT_TABS } from "./tabs-param"
import { Scene, Tonalites, Types } from "./tete"

export function Chat() {
  const d = useChatData(), period = usePeriodInfo()
  if (!d) return (
    <Attente>
      <div className="pi-r2 pi-chat-id"><Forme h={19.6} /><Forme h={19.6} /></div>
      <Forme h={10.4} />
      <div className="pi-r2 pi-egal" style={{ marginTop: "calc(3.8 * var(--u))" }}><Forme h={19} /><Forme h={19} /></div>
    </Attente>
  )
  return (
    <>
      <div className="pi-ti"><Plage p={period}>ambiance, types de messages, emotes et mots du chat ; participation et modération</Plage></div>
      <div className="pi-r2 pi-chat-id"><Scene d={d} /><Types k={d.kinds} depuis={d.talkDepuis} /></div>
      <Tonalites moods={d.moods} depuis={d.talkDepuis} />
      <PageTabs param={CHAT_TABS} label="Sections du chat" className="pi-chat-o" tabs={[
        { id: "ambiance", label: "Ambiance", note: `ce qui s’écrit, ${d.moodChart.pas ? PAS_DIT[d.moodChart.pas.unite] : "au fil du temps"}, puis les emotes et les mots`, content: <Ambiance d={d} /> },
        { id: "comparaison", label: "Comparaison", note: "les chaînes côte à côte", content: <Comparaison d={d} /> },
        { id: "participation", label: "Participation", note: "qui écrit, l’effet de la pub déclarée et la modération", content: <Participation d={d} /> },
      ]} />
      {/* vers Clip, sur la même chaîne : le clic est géré par l'ancien code (data-clip) */}
      <button type="button" data-clip={d.all ? "*" : d.ch!.c} className="pi-btn pi-clair pi-vers"><Ic n="ciseaux" vif />{d.all ? "Moments à clipper et clips" : "Ses moments à clipper et ses clips"}<Ic n="fleche" /></button>
    </>
  )
}
