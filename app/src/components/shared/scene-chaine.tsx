// En tête de « Chat » et de « Clip » : le moment illustré de la page, avec la chaîne affichée (ou toutes), son choix par recherche et le
// chiffre principal. Une seule chaîne : sa planète passe derrière les personnages. Le choix passe par data-chat ou data-clip, lu par
// l'ancien code.
import type { ReactNode } from "react"
import { sentence, show } from "@/components/lang-badge"
import { ChannelSwitcher } from "@/components/channel/channel-switcher"
import { fmt } from "@/lib/format"
import { nb, pluriel } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { Planete } from "@/playful/planete"
import type { ChatData } from "@/legacy/bridge"

export function SceneChaine({ quoi, attr, ch, list, image, planete, suite = "", n, titre, note, children }: {
  /** « Chat » ou « Clips » : le nom lu de la région */
  quoi: string
  attr: "data-chat" | "data-clip"
  ch: ChatData["ch"]
  list: ChatData["list"]
  image: string
  /** la planète d'une chaîne seule : derrière les personnages, dans le coin libre de l'image, ou absente */
  planete?: "fond" | "coin"
  /** après « 12 chaînes affichées » */
  suite?: string
  n: number; titre: string; note: ReactNode
  children: ReactNode
}) {
  const aucune = !list.length
  return (
    <div role="region" aria-label={ch ? `${quoi} de ${ch.c}` : `${quoi} de toutes les chaînes`} className="pi-carte pi-scene pi-premier pi-cha pi-dis">
      <div className="pi-podium" data-coin={planete === "coin" ? "" : undefined} aria-hidden>{ch && planete && <Planete {...ch} grande />}<img src={image} alt="" /></div>
      <div className="pi-scene-t">
        <div className="pi-cha-l">
          {ch ? (
            <>
              {ch.live != null && <span className="pi-live" data-off={ch.live ? undefined : ""}>{ch.live ? <><i className="pi-pt" />En direct</> : "Hors ligne"}</span>}
              {ch.langs?.length > 0 && <span className="pi-langue" title={sentence(ch.langs)} aria-label={sentence(ch.langs)}>{ch.langs.map(show).join(" · ")}</span>}
            </>
          ) : <span className="pi-langue">{aucune ? "Aucune chaîne suivie" : `${nb(fmt(list.length))} ${pluriel(list.length, "chaîne affichée", "chaînes affichées")}${suite}`}</span>}
        </div>
        <h2 data-long={!ch || ch.c.length > 14 ? "" : undefined}>{ch ? ch.c : "Toutes les chaînes"}</h2>
        <div className="pi-net"><b>{nb(fmt(n))}</b><span><strong>{titre}</strong><br />{note}</span></div>
        <p>{children}</p>
        <div className="pi-actions">
          {aucune ? <button type="button" className="pi-btn pi-vif" onClick={() => window.openAddStreamer?.()}><Ic n="plus" />Ajouter un streamer</button>
            : <ChannelSwitcher withAll list={list} current={ch ? ch.c : "*"} attr={attr} />}
          {/* ce bouton disparaît une fois utilisé : le focus passe au choix de la chaîne, à côté */}
          {ch && <button type="button" {...{ [attr]: "*" }} className="pi-btn pi-clair" onClick={(e) => e.currentTarget.parentElement?.querySelector("button")?.focus()}>Toutes les chaînes</button>}
        </div>
      </div>
    </div>
  )
}
