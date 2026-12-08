// « Par chaîne » → Raids : un seul bloc pour les recommandations (en direct), les échanges (30 jours) et le bilan des raids reçus.
// Sur téléphone, le bloc est replié d'un coup ; les trois parties sont lues quand on l'ouvre.
import { Section } from "@/components/overview/parts"
import type { ChannelData } from "@/legacy/bridge"
import { RaidBilanBlock } from "./raid-bilan"
import { RaidCopiedToast, RaidRecos } from "./raid-reco"
import { RaidExchangesBlock } from "./raids"

export function RaidsBlock({ d }: { d: ChannelData }) {
  return (
    <Section className="mt-9" title="Raids" fold={{ summary: "Recommandations, échanges et bilan des raids reçus" }}>
      <div className="space-y-8">
        <RaidRecos d={d} />
        <RaidExchangesBlock ch={d.ch.c} refresh={d.raidsKey} />
        <RaidBilanBlock ch={d.ch.c} refresh={d.raidsKey} />
      </div>
      <RaidCopiedToast />
    </Section>
  )
}
