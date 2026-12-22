// « Par chaîne » → Raids → Recommandations de raid. Calculées par l'ancien code (raidRecommendations) seulement pendant un direct de la chaîne.
import React from "react"
import { ChannelAvatar } from "@/components/channel-avatar"
import { Button } from "@/components/ui/button"
import { LiveBadge } from "@/components/ui/live-badge"
import { Empty, MeterList, panel } from "@/components/overview/parts"
import { API_NOTE } from "@/components/shared/blocks"
import { fmt, fmt1 } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { ChannelData } from "@/legacy/bridge"
import { RaidPart } from "./raid-part"

// Copie la commande de raid dans le presse-papiers et prévient le message de retour (RaidCopiedToast)
function copyRaidCommand(channelName: string) {
  const cmd = `/raid ${channelName}`
  navigator.clipboard.writeText(cmd).then(() => {
    window.dispatchEvent(new CustomEvent("raid-copied", { detail: { channel: channelName } }))
  })
}

// Retour visuel après « Copier la commande de raid ». Composant à part : ses hooks ne doivent jamais suivre les
// « return » anticipés de Channel (sinon React plante avec l'erreur #310 quand les données arrivent).
export function RaidCopiedToast() {
  const [channel, setChannel] = React.useState<string | null>(null)
  React.useEffect(() => {
    let timer = 0
    const handle = (e: CustomEvent<{ channel: string }>) => {
      setChannel(e.detail.channel)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setChannel(null), 2000)
    }
    window.addEventListener("raid-copied", handle as EventListener)
    return () => { window.removeEventListener("raid-copied", handle as EventListener); window.clearTimeout(timer) }
  }, [])
  if (!channel) return null
  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 rounded-full bg-(--retour-fond) px-4 py-2 text-sm font-medium text-white shadow-lg animate-in fade-in-0" role="status" aria-live="polite">
      Commande copiée : <code className="rounded bg-white/20 px-1 font-mono">/raid {channel}</code>
    </div>
  )
}

export function RaidRecos({ d }: { d: ChannelData }) {
  return (
    <RaidPart title="Recommandations de raid" hint="Classées par les personnes passées de cette chaîne vers la cible, avec un bonus quand elles reviennent. La barre est relative : la première a toujours la plus longue. Les passages qui suivent un raid sont comptés.">
      {/* raids vaut null sans API, hors direct, ou sans viewers actifs : trois messages différents */}
      {!d.hasApi ? (
        <Empty>{API_NOTE} pour recommander des raids.</Empty>
      ) : d.ch.live !== true ? (
        <Empty>Calculées seulement pendant un direct de la chaîne.</Empty>
      ) : !d.raids ? (
        <Empty>Pas assez de données pour recommander des raids pour l'instant.</Empty>
      ) : d.raids.length ? (
        <div className={cn(panel, "px-4 py-2")}>
          <MeterList
            ranked
            rows={d.raids.map((r) => ({
              key: r.to.c,
              v: r.score,
              max: 100,
              color: r.to.color,
              right: (
                <span className="inline-flex items-center gap-3 max-sm:flex-wrap max-sm:gap-y-1">
                  {/* sur téléphone, la ligne ne se coupe qu'entre ces trois morceaux */}
                  <span>
                    <span className="whitespace-nowrap">{fmt(r.organicAB)} passés ·</span>{" "}
                    <span className="whitespace-nowrap">{fmt(r.viewers)} en commun</span>{" "}
                    <span className="whitespace-nowrap">({fmt1(r.share)}%)</span>
                  </span>
                </span>
              ),
              label: (
                <button type="button" data-open={r.to.c} className="inline-flex items-center gap-2 hover:text-primary-soft">
                  <ChannelAvatar {...r.to} className="pointer-events-none" />
                  <span className="pointer-events-none font-medium">{r.name}</span>
                  {r.live && <LiveBadge className="pointer-events-none" />}
                </button>
              ),
              sub: (
                <Button size="xs" variant="outline" aria-label={`Copier la commande de raid vers ${r.name}`} onClick={(e) => { e.stopPropagation(); copyRaidCommand(r.name) }} className="text-muted-foreground">
                  Copier la commande de raid
                </Button>
              ),
            }))}
          />
        </div>
      ) : (
        <Empty>Aucune recommandation pour l'instant.</Empty>
      )}
    </RaidPart>
  )
}
