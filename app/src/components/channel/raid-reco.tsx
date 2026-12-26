// « Par chaîne » → Recommandations de raid. Calculées par l'ancien code (raidRecommendations) seulement pendant un direct de la chaîne.
import { useEffect, useRef, useState } from "react"
import { API_NOTE } from "@/components/shared/blocks"
import { fmt, fmt1 } from "@/lib/format"
import { Info, nb, pluriel, Titre } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { EnDirect, Rangs } from "./listes"
import type { ChannelData } from "@/legacy/bridge"

/** Retour après « /raid » : la commande copiée, ou à recopier si le navigateur refuse. Lu à voix haute (role="status", toujours là). */
function useRetour() {
  const [retour, setRetour] = useState<{ cmd: string; ok: boolean } | null>(null)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const copier = async (nom: string) => {
    const cmd = `/raid ${nom}`
    const ok = await Promise.resolve(navigator.clipboard?.writeText(cmd).then(() => true) ?? false).catch(() => false)
    setRetour({ cmd, ok })
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setRetour(null), ok ? 2000 : 6000)
  }
  return { copier, message: <div role="status" className="pi-retour">{retour && <p>{retour.ok ? "Commande copiée" : "Copie refusée par le navigateur, à taper"} : <code>{retour.cmd}</code></p>}</div> }
}

export function RaidRecos({ d }: { d: ChannelData }) {
  const { copier, message } = useRetour()
  // raidsLabel défini : passages et communs de toute la période, jour par jour ; sinon ceux du détail
  const periode = d.raidsLabel !== undefined
  // raids vaut null sans API, hors direct, ou sans viewers actifs : trois messages différents
  const phrase = !d.hasApi ? `${API_NOTE} pour recommander des raids.`
    : d.ch.live !== true ? "Calculées seulement pendant un direct de la chaîne."
    : !d.raids ? "Pas assez de données pour recommander des raids pour l’instant."
    : !d.raids.length ? "Aucune recommandation pour l’instant." : null
  return (
    <div role="region" aria-label="Recommandations de raid" className="pi-carte pi-bloc pi-reco" data-ligne={phrase ? "" : undefined}>
      <Titre icone="fusee" couvert={phrase ? undefined : "pres"} depuis={phrase ? undefined : d.raidsLabel} info={!phrase && (
        <Info titre="Recommandations de raid" label="Comment ces chaînes sont classées">
          <p>Classées par les personnes passées de cette chaîne vers la cible{periode ? " sur la période choisie (une personne compte une fois par jour)" : ""}, avec un bonus quand elles reviennent. La barre est relative : la première a toujours la plus longue. Les passages qui suivent un raid sont comptés.</p>
          <p>{periode ? "« en commun » : ses viewers actifs qui écrivent aussi chez la cible le même jour, en nombre moyen par jour puis en part." : "« en commun » : ses viewers actifs qui écrivent aussi chez la cible, en nombre puis en part."}</p>
        </Info>
      )}>Recommandations de raid</Titre>
      {phrase ? <p className="pi-expl">{phrase}</p> : (
        <Rangs label="Chaînes à raider" rows={d.raids!.map((r) => ({
          who: r.to, part: r.score / 100, valeur: null,
          plus: r.live === true ? <EnDirect /> : r.live === false ? <span className="pi-etq">hors ligne</span> : null,
          sous: (
            <div className="pi-reco-b">
              <small><b>{nb(fmt(r.organicAB))} {pluriel(r.organicAB, "passé")}</b> · {nb(periode && r.viewers < 10 ? fmt1(r.viewers) : fmt(r.viewers))} en commun{periode ? " par jour" : ""} ({nb(fmt1(r.share))}&nbsp;%)</small>
              <button type="button" className="pi-btn pi-clair" aria-label={`Copier la commande de raid vers ${r.name}`} title={`Copier /raid ${r.name}`} onClick={() => void copier(r.name)}><Ic n="copier" />/raid</button>
            </div>
          ),
        }))} />
      )}
      {message}
    </div>
  )
}
