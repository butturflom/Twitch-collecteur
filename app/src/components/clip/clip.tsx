// Onglet « Clip », en React. Les chiffres viennent de l'ancien code (événement legacy:clip).
// Direction Playful Intelligence (design/oads/REFERENCE-VISUELLE-C.md §4 septies) : en tête, la scène de tournage et les deux indicateurs
// des clips (tete.tsx), puis deux blocs, sans onglets : les moments à clipper (moments.tsx) et les clips (clips.tsx), 12 de chaque au plus.
import { Attente, Forme } from "@/playful/attente"
import { Plage } from "@/playful/plage"
import { useClipData, usePeriodInfo } from "@/legacy/bridge"
import { Clips } from "./clips"
import { Moments } from "./moments"
import { PendantLesClips, Scene } from "./tete"

export function Clip() {
  const d = useClipData(), period = usePeriodInfo()
  if (!d) return (
    <Attente>
      <div className="pi-r2 pi-clip-id"><Forme h={19.6} /><Forme h={19.6} /></div>
      <Forme h={24} />
    </Attente>
  )
  const auj = period?.key === "today", sel = d.all ? "*" : d.ch!.c
  return (
    <>
      <div className="pi-ti"><Plage p={period}>les moments forts du chat à clipper, et les clips déjà faits</Plage></div>
      <div className="pi-r2 pi-clip-id"><Scene d={d} /><PendantLesClips c={d.clips} /></div>
      {/* une autre chaîne repart des moments en direct et du tri par vues */}
      <Moments key={`m${sel}`} d={d} auj={auj} />
      <Clips key={`c${sel}`} d={d} auj={auj} />
    </>
  )
}
