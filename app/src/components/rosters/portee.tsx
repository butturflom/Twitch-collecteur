// Rosters → Mes rosters : la liste des rosters, le roster choisi (le moment illustré de l'onglet), ses trois indicateurs et le détail
// chaîne par chaîne. Aucun calcul ici : tout vient de donnees.ts (Vue).
import { useEffect, useRef, useState, type ReactNode } from "react"
import { DUP_MARGIN, estimatedDup } from "@/lib/format"
import { cutShort, cutText } from "@/lib/reach"
import { Avis, Couvert, Info, LienReglages, nb, Suite, Titre } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { useImages, type NomObjet } from "@/playful/images"
import { Planete } from "@/playful/planete"
import type { RosterChannel } from "@/legacy/bridge"
import { duAu, f, nChaines, pct, texte } from "./chevauchement"
import { missingText, type Reach, type Vue } from "./donnees"

const approx = (r: Reach) => (r.estimated ? "≈\u00a0" : "")

/** Trois planètes au plus, qui se recouvrent, puis « +3 ». */
export const Grappe = ({ chaines, max = 3, total = chaines.length }: { chaines: RosterChannel[]; max?: number; total?: number }) => (
  <span aria-hidden className="pi-grappe">
    {chaines.slice(0, max).map((c) => <Planete key={c.c} {...c} />)}
    {chaines.length > 0 && total > Math.min(max, chaines.length) && <i>+{total - Math.min(max, chaines.length)}</i>}
  </span>
)

export function Liste({ vues, choisi, onChoisir, byChan }: { vues: Vue[]; choisi: string; onChoisir: (id: string) => void; byChan: Map<string, RosterChannel> }) {
  const ul = useRef<HTMLUListElement>(null)
  // la liste défile quand il y a beaucoup de rosters : celui qui est choisi (créé à l'instant, par exemple) reste en vue
  useEffect(() => {
    const u = ul.current, b = u?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!u || !b || u.scrollHeight <= u.clientHeight) return
    const haut = b.offsetTop, bas = haut + b.offsetHeight
    if (haut < u.scrollTop) u.scrollTop = haut - 6
    else if (bas > u.scrollTop + u.clientHeight) u.scrollTop = bas - u.clientHeight + 6
  }, [choisi, vues.length])
  return (
    <div className="pi-carte pi-bloc pi-mes-l">
      <Titre icone="gens" fin={<span className="pi-unite">viewers uniques</span>}>Mes rosters</Titre>
      <ul ref={ul} className="pi-lro">
        {vues.map(({ roster, followed, r, status }) => (
          <li key={roster.id}>
            <button type="button" aria-pressed={roster.id === choisi} onClick={() => onChoisir(roster.id)}>
              <Grappe chaines={followed.flatMap((c) => byChan.get(c) ?? [])} total={roster.channels.length} />
              <span className="pi-lro-n"><b title={roster.name}>{roster.name}</b><small>{roster.channels.length ? nChaines(roster.channels.length) : "aucune chaîne"}</small></span>
              <span className="pi-lro-v">{r ? approx(r) + f(r.net) : status.kind === "load" ? <span aria-label="en cours de lecture">…</span> : "—"}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Le roster choisi : son nom, son Net Reach en très grand, ce qui en change la lecture, et ses actions (actions). */
export function Choisi({ v, tarde, onModifier, onSupprimer, actions }: {
  v: Vue
  /** les données de la période ne sont pas arrivées après 10 s */
  tarde: boolean
  onModifier: () => void; onSupprimer: () => void; actions: ReactNode
}) {
  const images = useImages(), { roster, r, status, repli } = v, e = r?.estimated
  return (
    <div role="region" aria-label="Roster choisi" className="pi-carte pi-scene pi-premier pi-equipe">
      <img src={images.equipage} alt="" />
      <div className="pi-scene-t">
        <div className="pi-equipe-l">
          <span className="pi-live">{roster.channels.length ? nChaines(roster.channels.length) : "aucune chaîne"}</span>
          <button type="button" className="pi-btn pi-clair pi-rond" onClick={onModifier} aria-label="Modifier le nom et la description" title="Modifier le nom et la description"><Ic n="crayon" /></button>
          <button type="button" className="pi-btn pi-clair pi-rond pi-danger" onClick={onSupprimer} aria-label="Supprimer ce roster" title="Supprimer ce roster"><Ic n="poubelle" /></button>
        </div>
        <h2 data-long={roster.name.length > 40 ? "" : undefined}>{roster.name}</h2>
        {roster.description && <p>{roster.description}</p>}
        {r ? (
          <>
            <div className="pi-net">
              <b>{approx(r)}{f(r.net)}</b>
              <span><strong>viewers actifs uniques</strong><br />chacun compté une fois<br />(Net Reach{e?.cut ? `, ${cutShort(e.cut.total)}` : ""})</span>
            </div>
            {e && <p className="pi-equipe-e">Estimation sur {e.days} {e.days > 1 ? "jours complets" : "jour complet"}{e.from && ` (${duAu(e.from, e.to)})`} : {nb("± 2,3 % en général, un peu plus entre 4 000 et 6 000.")} <Couvert depuis={e.from ? window.sinceLabel?.(e.from) ?? "" : ""} /></p>}
            {e?.cut && <Avis>{texte(cutText(e.cut.total))}</Avis>}
            {!e && !repli && <p className="pi-equipe-e"><Couvert source="pres" /></p>}
            {repli && (repli.kind === "error" ? <Avis erreur><b>L’estimation n’a pas pu être lue.</b> {repli.text} En attendant, chiffres exacts des relevés détaillés. <Couvert source="pres" /></Avis>
              : <p role={repli.kind === "load" ? "status" : undefined} className="pi-equipe-e">{repli.text} {repli.kind === "none" && <>Relie la base dans <LienReglages />, ou rejoue schema.sql. </>}En attendant, chiffres exacts des relevés détaillés. <Couvert source="pres" /></p>)}
          </>
        ) : status.kind === "load" && tarde ? <Avis>Les données de la période n’arrivent pas. Vérifie la source des données et la connexion dans les <LienReglages />.</Avis>
          : <p role={status.kind === "load" ? "status" : undefined} className="pi-equipe-s"><strong>{status.text}</strong></p>}
        <div className="pi-actions">{actions}</div>
      </div>
    </div>
  )
}

/** Un indicateur couché : l'objet à gauche, le chiffre et sa phrase à droite. */
export function Couche({ objet, titre, info, valeur, indice, children }: { objet: NomObjet; titre: string; info?: ReactNode; valeur: string | null; indice: string; children?: ReactNode }) {
  const images = useImages()
  return (
    <article className="pi-kpi pi-couche">
      <img src={images[objet]} alt="" />
      <div>
        <h3>{titre}{info && <> {info}</>}</h3>
        <span className="pi-val" data-vide={valeur === null ? "" : undefined} data-long={valeur && valeur.length > 9 ? "" : undefined}>{valeur ?? "—"}</span>
        {children}
        <p className="pi-hint">{nb(indice)}</p>
      </div>
    </article>
  )
}

export function Indicateurs({ r }: { r: Reach | null }) {
  const vide = !r || !r.gross, est = !!r?.estimated, n = r?.rows.length ?? 0
  return (
    <div role="region" aria-label="Détail de la portée" className="pi-bac pi-ros-k">
      <p className="pi-src"><i className="pi-pt" style={{ background: "var(--pi-chat)" }} />Dans le chat · viewers actifs du roster</p>
      <div className="pi-trois-k">
        <Couche objet="somme" titre="Audience brute" valeur={r ? approx(r) + f(r.gross) : null}
          indice={!r ? "la somme des chaînes, doublons compris" : est || n < 2 ? `${nChaines(n)} ${n > 1 ? "additionnées, doublons compris" : "suivie"}` : `${nChaines(n)} additionnées, dont ${f(r.gross - r.net)} en double`}>
          {r && !vide && <div aria-hidden className="pi-deux-t"><i style={{ width: `${((r.net / r.gross) * 100).toFixed(1)}%` }} />{r.net < r.gross && <u />}</div>}
        </Couche>
        <Couche objet="double" titre="Cannibalisation" valeur={vide ? null : est ? nb(estimatedDup(r.cannibal)) : pct(r.cannibal)}
          indice={`de l’audience brute fait doublon${est ? ` · ${DUP_MARGIN}` : ""}`}
          info={(
            <Info titre="Cannibalisation" label="Définition : cannibalisation">
              <p>Part de l’audience brute qui fait doublon : 1 − Net Reach ÷ audience brute.</p>
              <p>Une personne qui écrit chez trois chaînes du roster compte trois fois dans l’audience brute, une seule fois dans le Net Reach.</p>
              <p>En estimation, la précision est de {DUP_MARGIN} ; sous 3 %, aucun chiffre n’est donné.</p>
            </Info>
          )} />
        <Couche objet="anneaux" titre="Sur 2 chaînes ou plus" valeur={r?.multi != null ? f(r.multi) : null}
          indice={est ? "pas calculé sur plusieurs jours : seulement pour « Aujourd’hui »" : "viewers vus chez plusieurs chaînes du roster"} />
      </div>
    </div>
  )
}

/** Au-delà, le reste derrière un bouton : un roster peut avoir 30 chaînes et plus. */
const CHAINES_MONTREES = 8

export function ChaineParChaine({ v }: { v: Vue }) {
  const [tout, setTout] = useState(false)
  const { r, status, roster } = v, rows = r?.rows ?? []
  const exact = rows.some((x) => x.exclusive !== null), haut = Math.max(1, ...rows.map((x) => x.viewers))
  const coupe = rows.length > CHAINES_MONTREES + 1, vues = coupe && !tout ? rows.slice(0, CHAINES_MONTREES) : rows
  const absentes = r?.missing ?? (status.kind === "empty" ? v.roster.channels.filter((c) => !v.followed.includes(c)) : [])
  return (
    <div className="pi-carte pi-bloc">
      <Titre couvert={exact ? "pres" : undefined} icone="tele" fin={rows.length > 0 && <span className="pi-unite">{exact ? "viewers · exclusifs" : "viewers actifs uniques, estimation"}</span>} info={(
        <Info titre="Chaîne par chaîne" label="Comment lire ces barres">
          <p><b>Exclusifs</b> : les viewers actifs qu’aucune autre chaîne du roster n’a eus, donc ce que la chaîne apporte vraiment au groupe. <b>Partagés</b> : vus aussi chez au moins une autre.</p>
          <p>La longueur de la barre suit la plus grande chaîne du roster. Sur 7 jours et plus (estimation), les exclusifs ne se calculent pas : la différence de deux estimations serait trop imprécise.</p>
        </Info>
      )}>Chaîne par chaîne</Titre>
      {exact && (
        <ul className="pi-lgr">
          <li><i className="pi-pt" style={{ background: "var(--pi-serie1)" }} />exclusifs (apport net)</li>
          <li><i className="pi-pt" style={{ background: "#ffb905" }} />partagés avec le roster</li>
        </ul>
      )}
      {rows.length ? (
        <ul className="pi-lch">
          {vues.map((x) => (
            <li key={x.who.c}>
              <Planete {...x.who} />
              <div>
                <p><b title={x.who.c}>{x.who.c}</b><span><strong>{r && approx(r)}{f(x.viewers)}</strong>{x.exclusive !== null && <span title="Viewers qu’aucune autre chaîne du roster n’a eus"> · {f(x.exclusive)}{x.viewers > 0 && ` (${pct(x.exclusive / x.viewers)})`}</span>}</span></p>
                <div aria-hidden className="pi-deux-t">
                  {x.viewers > 0 && <div style={{ width: `${((x.viewers / haut) * 100).toFixed(1)}%` }}><i style={{ width: x.exclusive === null ? "100%" : `${((x.exclusive / x.viewers) * 100).toFixed(1)}%` }} />{x.exclusive !== null && x.exclusive < x.viewers && <u />}</div>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="pi-vide-bloc">{!roster.channels.length ? "Le détail apparaît dès que le roster a des chaînes." : status.kind === "load" ? status.text : "Rien à montrer pour l’instant."}</p>}
      {coupe && <Suite ouvert={tout} onToggle={() => setTout((o) => !o)} reste={rows.length - CHAINES_MONTREES} noun={["chaîne", "chaînes"]} />}
      {absentes.length > 0 && <p className="pi-note">{texte(missingText(absentes))}.</p>}
    </div>
  )
}
