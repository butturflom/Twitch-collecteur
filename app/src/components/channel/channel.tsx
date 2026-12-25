// Onglet « Par chaîne », en React. Les chiffres viennent de l'ancien code (événement legacy:channel).
// Direction Playful Intelligence (design/oads/REFERENCE-VISUELLE-C.md §4 quater) : en tête, la chaîne dans son ciel et ses indicateurs,
// partagés par trois onglets internes à lien direct (?profil=…), tous montés : Voisinage (toutes les relations entre chaînes), Courbes
// (période choisie, puis historique), Lives et raids. Un seul moment illustré, au-dessus des onglets ; les onglets restent sobres.
import { useRef, useState } from "react"
import { PageTabs } from "@/components/ui/page-tabs"
import { Attente, Forme } from "@/playful/attente"
import { Ic } from "@/playful/icones"
import { useImages } from "@/playful/images"
import { Plage } from "@/playful/plage"
import { Chiffres } from "./chiffres"
import { CourbesPeriode, VoirAussi } from "./courbes"
import { History, HistoryRoutes, useHistory } from "./history"
import { Autres, Identite } from "./identite"
import type { Days } from "./listes"
import { Lives } from "./live"
import { RaidBilanBlock } from "./raid-bilan"
import { RaidExchangesBlock } from "./raids"
import { CHANNEL_TABS } from "./tabs-param"
import { Croissance, useTailles, Voisines } from "./universe"
import { useChannelData, usePeriodInfo, type ChannelData, type HistoryDay } from "@/legacy/bridge"

/** Durée de l'historique (30 ou 90 jours), la même pour les deux onglets qui le lisent ; gardée d'une chaîne à l'autre. */
let lastDays: Days = 30

/** Le contenu, à part : ses hooks ne suivent jamais les « return » anticipés de Channel. */
function ChannelPage({ d }: { d: ChannelData }) {
  const period = usePeriodInfo()
  const [days, setDaysState] = useState<Days>(lastDays)
  const setDays = (n: Days) => { lastDays = n; setDaysState(n) }
  const hist = useHistory(d.ch.c, days), tailles = useTailles(d.list)
  // les mini-barres gardent les dernières journées lues pendant qu'on passe de 30 à 90 jours
  const lues = useRef<HistoryDay[] | undefined>(undefined)
  if (hist.st.s === "ok") lues.current = hist.st.h.days

  return (
    <>
      <div className="pi-ti"><Plage p={period}>le détail d’une chaîne : audience, chat, jeux et chaînes voisines</Plage></div>
      <div className="pi-r2 pi-cha-id"><Identite d={d} />{d.more.length > 0 && <Autres more={d.more} />}</div>
      <Chiffres d={d} jours={lues.current} />

      <PageTabs pi param={CHANNEL_TABS} label={`Sections de la chaîne ${d.ch.c}`} tabs={[
        { id: "voisinage", label: "Voisinage", note: "avec qui elle partage son public, et où vont ses viewers", content: (
          <>
            <Voisines d={d} sizes={tailles.sizes} />
            <div className="pi-r2 pi-mvt"><Croissance d={d} t={tailles} /><HistoryRoutes days={days} setDays={setDays} st={hist.st} /></div>
          </>
        ) },
        { id: "courbes", label: "Courbes", note: "la période choisie, puis l’historique jour par jour", content: (
          <>
            <CourbesPeriode d={d} />
            <History ch={d.ch.c} chans={d.list.map((x) => x.c)} days={days} setDays={setDays} {...hist} />
            <VoirAussi ch={d.ch.c} />
          </>
        ) },
        { id: "lives", label: "Lives et raids", note: "ce qui se passe aujourd’hui, puis les raids des 30 derniers jours", content: (
          <>
            <Lives d={d} />
            <RaidExchangesBlock ch={d.ch.c} refresh={d.raidsKey} />
            <RaidBilanBlock ch={d.ch.c} refresh={d.raidsKey} />
          </>
        ) },
      ]} />
    </>
  )
}

function Aucune() {
  const images = useImages()
  return (
    <div role="region" aria-label="Aucune chaîne suivie" className="pi-carte pi-scene pi-premier pi-aucun pi-cha-vide">
      <img src={images.veille} alt="" />
      <div className="pi-scene-t">
        <h2>Aucune chaîne suivie</h2>
        <p>Ajoute des chaînes avec le bouton « Ajouter un streamer » : leur page se remplit dès les premiers relevés.</p>
        <div className="pi-actions"><button type="button" className="pi-btn pi-vif" onClick={() => window.openAddStreamer?.()}><Ic n="plus" />Ajouter un streamer</button></div>
      </div>
    </div>
  )
}

export function Channel() {
  const d = useChannelData()
  if (d === undefined) return (
    <Attente>
      <div className="pi-r2 pi-cha-id"><Forme h={17.9} /><Forme h={17.9} /></div>
      <div className="pi-kpis pi-cha-k"><Forme h={15.5} /><Forme h={15.5} /></div>
      <div className="pi-r2"><Forme h={24} /><Forme h={24} /></div>
    </Attente>
  )
  if (d === null) return <Aucune />
  // recréée à chaque changement de chaîne : aucun état (lectures, replis) ne passe d'une chaîne à l'autre ; l'onglet ouvert est
  // relu dans l'adresse
  return <ChannelPage key={d.ch.c} d={d} />
}
