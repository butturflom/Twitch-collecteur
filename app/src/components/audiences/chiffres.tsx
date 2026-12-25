// Audiences → les indicateurs, au-dessus des trois onglets, groupés par source comme sur la Vue d'ensemble : ce que le chat compte, ce que
// les raids annoncent. La plage couverte, à côté des onglets, est dans playful/plage.tsx.
import type { ReactNode } from "react"
import { fmt, pct } from "@/lib/format"
import { Info, nb, pluriel } from "@/playful/briques"
import { useImages, type NomObjet } from "@/playful/images"
import type { FlowsData, OverlapData } from "@/legacy/bridge"
import { switchNote } from "./trajets"

const f = (n: number) => nb(fmt(n))
// un seul formateur (lib/format.ts) ; ici : une décimale dans la répartition, aucune pour le chiffre mis en avant
const pct1 = (x: number) => nb(pct(x, "fixed1"))
const pctBig = (x: number) => nb(pct(x, "round0"))

/** Le « ⓘ » reste collé au dernier mot du titre. */
const avecInfo = (titre: string, info: ReactNode) => {
  const i = titre.lastIndexOf(" ") + 1
  return <>{titre.slice(0, i)}<span className="pi-insec">{titre.slice(i)} {info}</span></>
}

const PARTS = [
  { k: "one", nom: "1 seule chaîne", point: "var(--pi-serie1)", fond: "linear-gradient(var(--pi-barre-haut), var(--pi-barre-bas))" },
  { k: "two", nom: "2 chaînes", point: "#ffb800", fond: "linear-gradient(#ffdf5d, #f9b200)" },
  { k: "more", nom: "3 chaînes ou plus", point: "#f0407f", fond: "linear-gradient(#ff85b1, #e8356f)" },
] as const

/**
 * Le chiffre en tête : part des viewers actifs qui n'écrivent que sur une seule chaîne suivie, avec la répartition 1 / 2 / 3 chaînes
 * ou plus. Toujours sur tous les viewers actifs, sans le filtre de viewers (onglet En commun).
 */
function UneSeule({ s, period }: { s: OverlapData["spread"]; period: string }) {
  const images = useImages(), today = period === "today", vide = !s.total
  const one = s.total ? s.one / s.total : 0
  const talk3 = s.talk3 ? s.talk3one / s.talk3 : null
  return (
    <article className="pi-kpi pi-seule">
      <div className="pi-l1">
        <span className="pi-obj"><img src={images.seule} alt="" /></span>
        <div>
          <h3>{avecInfo("N’écrivent que sur une seule de tes chaînes", (
            <Info titre="Une seule de tes chaînes" label="Définition : viewers actifs sur une seule chaîne">
              <p>Un <b>viewer actif</b> a écrit au moins un message ; les viewers silencieux ne sont pas comptés.</p>
              <p>Seules les chaînes suivies sont vues : quelqu’un qui écrit aussi ailleurs sur Twitch compte ici « sur une seule ».</p>
              <p>Ce chiffre porte sur tous les viewers actifs : le filtre de viewers de l’onglet En commun ne le change pas.</p>
            </Info>
          ))}</h3>
          <p className="pi-hint">{vide
            ? `aucun viewer actif relevé ${today ? "aujourd’hui" : "sur cette période"}`
            : <>{today ? "aujourd’hui" : "sur la période"}, {f(s.total)} {pluriel(s.total, "viewer actif", "viewers actifs")} sur les {f(s.chans)} chaînes {s.filtered ? "affichées (filtre de langue)" : "suivies"}</>}</p>
        </div>
      </div>
      <div className="pi-rep">
        <span className="pi-val" data-vide={vide ? "" : undefined}>{vide ? "—" : pctBig(one)}</span>
        <ul>
          {PARTS.map((x) => (
            <li key={x.k}><i className="pi-pt" style={{ background: x.point }} />{x.nom}<b>{vide ? "—" : f(s[x.k])}</b><span>{vide ? "" : pct1(s[x.k] / s.total)}</span></li>
          ))}
        </ul>
      </div>
      <div className="pi-trois-parts" data-vide={vide ? "" : undefined} role="img" aria-label="Répartition des viewers actifs selon le nombre de chaînes où ils écrivent (détail au-dessus)">
        {!vide && PARTS.filter((x) => s[x.k] > 0).map((x) => <i key={x.k} style={{ flexGrow: s[x.k], background: x.fond }} />)}
      </div>
      {/* ce qui change la lecture du chiffre reste visible (CALCULS.md : la page montre les trois) */}
      <p className="pi-leg">{vide ? "Le chiffre apparaît dès qu’un message est écrit dans le chat d’une chaîne suivie." : (
        <>
          {s.single > 0 && <>{pctBig(s.single / s.total)} n’ont écrit qu’un message</>}
          {s.single > 0 && talk3 != null && " · "}
          {talk3 != null && <>à 3 messages ou plus, {talk3 < one ? "la part tombe à" : "la part est de"} <b>{pctBig(talk3)}</b></>}
        </>
      )}</p>
    </article>
  )
}

function Mini({ objet, valeur, titre, indice }: { objet: NomObjet; valeur: string; titre: ReactNode; indice: string }) {
  const images = useImages(), v = nb(valeur), min = /^(\d+)\u00a0?min$/.exec(v.replace(" ", "\u00a0"))
  return (
    <article className="pi-kpi pi-mini">
      <img src={images[objet]} alt="" />
      <span className="pi-val" data-vide={v === "—" ? "" : undefined} data-long={!min && v.length > 6 ? "" : undefined}>{min ? <>{min[1]}<small>{"\u00a0"}min</small></> : v}</span>
      <h3>{titre}</h3>
      <p className="pi-hint">{nb(indice)}</p>
    </article>
  )
}

export function Indicateurs({ o, f: d, period }: { o: OverlapData; f: FlowsData; period: string }) {
  const note = switchNote(d)
  return (
    <>
      <div role="region" aria-label="Indicateurs d’audience" className="pi-kpis pi-aud">
        <div className="pi-bac" role="group" aria-label="Dans le chat, viewers actifs">
          <p className="pi-src"><i className="pi-pt" style={{ background: "var(--pi-chat)" }} />Dans le chat · viewers actifs</p>
          <div className="pi-quatre">
            <UneSeule s={o.spread} period={period} />
            <Mini objet="saut" valeur={fmt(d.move)} indice={d.actives ? `${pct(d.move / d.actives)} des viewers actifs` : "au moins une fois"} titre={avecInfo("Ont changé de stream", (
              <Info titre="Ont changé de stream" label="Définition : ont changé de stream">
                <p>Viewers actifs qui écrivent chez une chaîne, puis chez une autre moins de 3 h après, au moins une fois sur la période.</p>
                <p>{note.text}</p>
              </Info>
            ))} />
            <Mini objet="souvent" valeur={fmt(d.often)} titre="Changent souvent" indice={`${d.oftenAt} changements ou plus`} />
            <Mini objet="chrono" valeur={d.medianGap || "—"} indice="entre deux chats" titre={avecInfo("Délai médian", (
              <Info titre="Délai médian" label="Définition : délai médian"><p>Entre le dernier message chez A et le premier chez B, sur les changements de stream de la période.</p></Info>
            ))} />
          </div>
        </div>
        <div className="pi-bac" role="group" aria-label="Raids reçus, nombre annoncé">
          <p className="pi-src"><i className="pi-pt" style={{ background: "var(--pi-twitch)" }} />Raids reçus · nombre annoncé</p>
          <div className="pi-deux">
            <Mini objet="fusee" valeur={fmt(d.raidCount)} titre="Raids reçus" indice="par les chaînes suivies" />
            <Mini objet="megaphone" valeur={fmt(d.raidViewers)} titre="Viewers apportés" indice="annoncés au moment du raid" />
          </div>
        </div>
      </div>
      {/* change la lecture des changements de stream (estimés, ou aucun) : reste visible */}
      {(note.estimated || !d.move) && <p className="pi-hors">{nb(note.text)}</p>}
    </>
  )
}
