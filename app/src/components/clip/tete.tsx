// En tête de « Clip » : la scène de tournage (le moment illustré de la page) avec les clips relevés et le choix de la chaîne, puis les deux
// indicateurs qui rapprochent les clips du chat. Aucun calcul ici : clipsData dans legacy.js.
import type { ReactNode } from "react"
import { SceneChaine } from "@/components/shared/scene-chaine"
import { fmt, pct } from "@/lib/format"
import { avecInfo, Info, Jauge, nb, pluriel } from "@/playful/briques"
import { useImages } from "@/playful/images"
import type { ClipTabData } from "@/legacy/bridge"

export const f = (n: number) => nb(fmt(n))
export const p = (x: number | null) => nb(pct(x))
/** « ×2,3 » : toujours une décimale, pour que les multiplicateurs se comparent d'un coup d'œil. */
export const fois = (x: number) => "×" + x.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export function Scene({ d }: { d: ClipTabData }) {
  const { ch, clips: c, list } = d, images = useImages()
  return (
    <SceneChaine quoi="Clips" attr="data-clip" ch={ch} list={list} image={c ? images.tournage : images.coupez} planete={c ? "fond" : "coin"}
      n={c?.total ?? 0} titre={c && c.total > 1 ? "clips relevés" : "clip relevé"} note={c ? <>{f(c.exact)} {pluriel(c.exact, "calé")} sur le moment exact</> : "sur la période"}>
      {!list.length ? "Ajoute un streamer pour voir ses clips et ses moments forts ici."
        : !c ? nb("Le collecteur 1.2 récupère les meilleurs clips de chaque chaîne : 7 jours au démarrage, puis toutes les 15 minutes.")
        : ch ? (ch.live === true && ch.game ? ch.game : "Temps forts du chat et clips sur la période")
        : "Jusqu’à 100 clips par chaîne, relevés toutes les 15 minutes."}
    </SceneChaine>
  )
}

function Indicateur({ image, titre, info, children }: { image: string; titre: string; info: ReactNode; children: ReactNode }) {
  return (
    <article className="pi-kpi pi-couche">
      <img src={image} alt="" />
      <div>
        <h3>{avecInfo(titre, <Info titre={titre} label={`Définition : ${titre}`}>{info}</Info>)}</h3>
        {children}
      </div>
    </article>
  )
}

export function PendantLesClips({ c }: { c: ClipTabData["clips"] }) {
  const images = useImages(), sans = c ? "pas assez de chat autour des clips" : "aucun clip relevé"
  const part = c?.hitRate ?? null, fort = c?.medianScore ?? null
  return (
    <div className="pi-bac pi-clip-k" role="group" aria-label="Dans le chat · pendant les clips">
      <p className="pi-src"><i className="pi-pt" style={{ background: "var(--pi-chat)" }} />Dans le chat · pendant les clips</p>
      <Indicateur image={images.cible} titre="Tombent sur un pic de chat" info={
        <p>Part des clips pendant lesquels le chat écrivait au moins 2,5× plus que sa normale des 20 minutes d’avant. Seuls les clips dont le chat est couvert comptent.</p>
      }>
        <span className="pi-val" data-vide={part == null ? "" : undefined}>{p(part)}</span>
        <Jauge part={part ?? 0} vide={part == null} />
        <p className="pi-hint">{c?.comparable ? `sur ${f(c.comparable)} ${pluriel(c.comparable, "clip comparable", "clips comparables")}` : sans}</p>
      </Indicateur>
      <Indicateur image={images.jauge} titre="Chat pendant le clip vs normal" info={
        <p>Messages par minute pendant le clip, rapportés à la normale des 20 minutes d’avant. Médiane des clips comparables.</p>
      }>
        <span className="pi-val" data-vide={fort == null ? "" : undefined}>{fort == null ? "—" : fois(fort)}</span>
        <p className="pi-hint">{fort == null ? sans : nb("médiane des clips · 1 = le chat d’avant")}</p>
      </Indicateur>
    </div>
  )
}
