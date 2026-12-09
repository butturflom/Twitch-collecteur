// « Par chaîne » → onglet « Lives et raids » : un seul bloc pour les recommandations (en direct), les échanges (30 jours) et le bilan
// des raids reçus. Hors direct, les recommandations ne sont pas calculées : une ligne le dit, à la place d'un bloc vide.
import { Section } from "@/components/overview/parts"
import type { ChannelData } from "@/legacy/bridge"
import { RaidBilanBlock } from "./raid-bilan"
import { RaidCopiedToast, RaidRecos } from "./raid-reco"
import { RaidExchangesBlock } from "./raids"

export function RaidsBlock({ d }: { d: ChannelData }) {
  const offline = d.hasApi && d.ch.live !== true
  return (
    <Section className="mt-9" title="Raids">
      <div className="space-y-8">
        {offline ? (
          <p className="text-xs text-dusk">Recommandations de raid : calculées seulement pendant un direct de la chaîne.</p>
        ) : (
          <RaidRecos d={d} />
        )}
        <RaidExchangesBlock ch={d.ch.c} refresh={d.raidsKey} />
        <RaidBilanBlock ch={d.ch.c} refresh={d.raidsKey} />
      </div>
      <RaidCopiedToast />
    </Section>
  )
}
