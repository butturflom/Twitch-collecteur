// Vue d'ensemble → « En direct » : la scène illustrée de Radar et le bandeau des deux autres onglets. Même contenu : combien de chaînes
// sont en live, l'heure du relevé, le renvoi vers les cartes des chaînes (Radar) et vers les derniers raids (Audiences).
import type { ReactNode } from "react"
import { regionOf, scrollUnderHeader } from "@/components/shared/jump-nav"
import { selectPageTab } from "@/components/ui/page-tabs"
import { fmt } from "@/lib/format"
import { LienReglages, nb, pluriel } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { useImages } from "@/playful/images"
import { quand } from "./dates"
import { OVERVIEW_TABS } from "./tabs-param"
import type { LiveNowData, RaidTickerData } from "@/legacy/bridge"

export const CHAINES = "En direct et chaînes"
/** Ouvre Radar, puis défile jusqu'à la section (deux images : le panneau est affiché et mis en page). */
const versChaines = () => {
  selectPageTab(OVERVIEW_TABS, "radar")
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const region = regionOf(CHAINES)
    if (region) scrollUnderHeader(region)
  }))
}

interface Direct { titre: string; texte: ReactNode; /** état court, à la place de « En direct » */ off?: string }
/** Un état par situation. Un relevé trop vieux n'est jamais montré comme le direct. */
function direct(d: LiveNowData): Direct {
  const suivies = `${nb(fmt(d.followed))} ${pluriel(d.followed, "suivie")}`
  if (d.state === "loading") return { off: "Direct", titre: "Chargement du direct…", texte: "" }
  if (d.state === "noapi") return { off: "Direct inconnu", titre: `${nb(fmt(d.followed))} ${pluriel(d.followed, "chaîne suivie", "chaînes suivies")}`, texte: <>Le direct (lives, viewers, jeux) demande l’API Twitch. <LienReglages>Configurer</LienReglages></> }
  if (d.state === "off") return d.mode === "cloud"
    ? { off: "Direct inconnu", titre: "Collecteur hors ligne", texte: <>{d.seen != null && <>Sans signal depuis {quand(d.seen)}. </>}Le direct reviendra dès qu’il aura redémarré.{d.at != null && <> Dernier relevé de l’API Twitch : {quand(d.at)}.</>}</> }
    : { off: "Direct inconnu", titre: "Écoute à l’arrêt", texte: "Démarre l’écoute pour voir le direct." }
  if (d.state === "stale") { const t = d.at ?? d.seen; return { off: "Direct inconnu", titre: "Relevé interrompu", texte: <>L’API Twitch ne répond plus, ou le relevé est trop vieux{t != null && <> (dernier : {quand(t)})</>}. L’état du collecteur, en haut de page, dit s’il signale un problème.</> } }
  if (!d.followed) return { off: "Hors ligne", titre: "Aucune chaîne", texte: "Ajoute des chaînes avec le bouton « Ajouter un streamer »." }
  const texte = `sur ${suivies}${d.at != null ? ` · relevé ${quand(d.at)}` : ""}`
  return d.live > 0 ? { titre: `${nb(fmt(d.live))} ${pluriel(d.live, "chaîne")} en live`, texte } : { off: "Hors ligne", titre: "Aucune chaîne en live", texte }
}

const Etat = ({ off }: { off?: string }) => (off ? <span className="pi-live" data-off="">{off}</span> : <span className="pi-live"><i className="pi-pt" />En direct</span>)

function Actions({ now, raids }: { now: LiveNowData; raids: RaidTickerData }) {
  const n = raids.rows.length
  return (
    <div className="pi-actions">
      {now.followed > 0 && <button type="button" className="pi-btn pi-vif" onClick={versChaines}>Voir les chaînes<Ic n="fleche" /></button>}
      {n > 0 && <a href="#" data-goto="audiences" data-part="raids" className="pi-btn pi-clair" title="Dans Audiences">{n > 1 ? `Voir les ${n} derniers raids` : "Voir le dernier raid"}</a>}
    </div>
  )
}

/** La scène de Radar : la seule illustration de l'onglet. */
export function SceneDirect({ now, raids }: { now: LiveNowData; raids: RaidTickerData }) {
  const images = useImages(), d = direct(now)
  return (
    <div role="region" aria-label="En direct" className="pi-carte pi-scene">
      <img src={images.scene} alt="" />
      <div className="pi-scene-t" role={now.state === "loading" ? "status" : undefined}>
        <Etat off={d.off} />
        <h2 data-long={d.off ? "" : undefined}>{d.titre}</h2>
        {d.texte && <p>{d.texte}</p>}
        <Actions now={now} raids={raids} />
      </div>
    </div>
  )
}

/** Le bandeau de Trafic (avec la scène, amincie) et de Hall of Fame (sans : l'illustration y est celle du podium). */
export function BandeDirect({ now, raids, image }: { now: LiveNowData; raids: RaidTickerData; image?: boolean }) {
  const images = useImages(), d = direct(now)
  return (
    <div role="region" aria-label="En direct" className="pi-carte pi-bande" data-image={image ? "" : undefined}>
      {image && <img src={images.scene} alt="" />}
      <div className="pi-bd">
        <Etat off={d.off} />
        <div className="pi-bd-t"><strong>{d.titre}</strong>{d.texte && <span>{d.texte}</span>}</div>
        <Actions now={now} raids={raids} />
      </div>
    </div>
  )
}
