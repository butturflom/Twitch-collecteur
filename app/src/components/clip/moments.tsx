// Clip → « Moments à clipper » : les trois plus forts sur une bande de pellicule, avec le moment et l'habitude en deux barres, puis le
// reste en tableau. Filtre anti-bruit : les moments relevés pendant que la chaîne était hors ligne sont masqués par défaut (aucun seuil
// ajouté : le volume minimal reste celui de l'ancien code, 10 messages dans la minute).
import { useState } from "react"
import { VITRINE } from "@/lib/mode-vitrine"
import { dayLbl, hhmm } from "@/lib/time"
import { Info, nb, pluriel, Qui, Tableau, Titre, type Colonne } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { Planete } from "@/playful/planete"
import type { ClipTabData, MomentRow } from "@/legacy/bridge"
import { Multiplicateur, Quand, sansJour } from "./cellules"
import { f, fois, p } from "./tete"

/** Jeu noté par l'ancien code quand la chaîne n'est pas en live (OFFLINE dans legacy.js). */
const OFFLINE = "Hors ligne"
const PODIUM = 3

const Vod = ({ r }: { r: MomentRow }) => (VITRINE || !r.vod ? null : (
  <a href={r.vod} target="_blank" rel="noopener" className="pi-btn pi-clair pi-ext" aria-label={`VOD de ${r.c}, 30 s avant le moment de ${hhmm(r.t)} (nouvel onglet)`}>VOD<Ic n="sortir" /></a>
))

function Carte({ r, rang, toutes, auj }: { r: MomentRow; rang: number; toutes: boolean; auj: boolean }) {
  const jeu = r.game || "Jeu non relevé"
  return (
    <li>
      <div className="pi-film-h">
        <span className="pi-film-n">{rang}</span>
        {toutes ? (
          <>
            <Planete {...r} />
            <div><button type="button" className="pi-nm" data-open={r.c} data-lien="" title={`${r.c} : voir le détail dans Par chaîne`}>{r.c}</button><small title={jeu}>{jeu}</small></div>
          </>
        ) : <div><b title={jeu}>{jeu}</b></div>}
        <time dateTime={new Date(r.t).toISOString()}>{hhmm(r.t)}{!(auj && sansJour(r.when)) && <small>{nb(dayLbl(r.t))}</small>}</time>
      </div>
      <p className="pi-film-x"><strong>{fois(r.score)}</strong><span>le rythme<br />normal du chat</span></p>
      {/* l'habitude : la médiane des 20 minutes d'avant, celle qui a servi au multiplicateur (moments() dans legacy.js : messages ÷ médiane) */}
      <dl className="pi-film-b">
        <div><dt>Ce moment</dt><dd><i style={{ width: "100%" }} /></dd><dd>{f(r.m)} msg</dd></div>
        <div data-avant=""><dt>D’habitude</dt><dd><i style={{ width: `${Math.min(100, 100 / r.score).toFixed(1)}%` }} /></dd><dd>{f(r.m / r.score)} msg</dd></div>
      </dl>
      <div className="pi-film-p">
        {r.wave != null && <span>{p(r.wave)} en vague</span>}
        {r.mood && <span>{r.mood}</span>}
        {r.emote && <span title={r.emote}>{r.emote}</span>}
        <Vod r={r} />
      </div>
    </li>
  )
}

export function Moments({ d, auj }: { d: ClipTabData; auj: boolean }) {
  const [avecHors, setAvecHors] = useState(false)
  const hors = d.moments.filter((r) => r.game === OFFLINE).length
  const rows = avecHors ? d.moments : d.moments.filter((r) => r.game !== OFFLINE)
  const reste = rows.slice(PODIUM), combien = d.all ? "12" : "10"
  const cols: Colonne<MomentRow>[] = [
    { tete: <span className="pi-lu">Rang</span>, gauche: true, classe: "pi-rang", cell: (_, i) => i + 1 + PODIUM },
    { tete: "Quand", gauche: true, classe: d.all ? undefined : "pi-colle", cell: (r) => <Quand w={r.when} auj={auj} /> },
    ...(d.all ? [{ tete: "Chaîne", gauche: true, classe: "pi-colle", cell: (r: MomentRow) => <Qui who={r} /> }] : []),
    { tete: "Jeu", gauche: true, cell: (r) => <span className="pi-coupe" title={r.game}>{r.game || "—"}</span> },
    { tete: "Messages", cell: (r) => f(r.m) },
    { tete: "vs normal", cell: (r) => <Multiplicateur x={r.score} /> },
    { tete: "En vague", titre: "Part des messages de cette minute repris en chœur par plusieurs personnes", cell: (r) => p(r.wave) },
    // Ambiance et Emote disparaissent quand elles sont vides sur toutes les lignes
    ...(reste.some((r) => r.mood) ? [{ tete: "Ambiance", gauche: true, classe: "pi-ecarte", cell: (r: MomentRow) => r.mood || "—" }] : []),
    ...(reste.some((r) => r.emote) ? [{ tete: "Emote", gauche: true, classe: "pi-ecarte", cell: (r: MomentRow) => <span className="pi-coupe" title={r.emote}>{r.emote || "—"}</span> }] : []),
    ...(VITRINE ? [] : [{ tete: <span className="pi-lu">Rediffusion</span>, cell: (r: MomentRow) => <Vod r={r} /> }]),
  ]
  return (
    <div role="region" aria-label="Moments à clipper" className="pi-carte pi-bloc pi-clip-b">
      <Titre couvert="mins" depuis={d.momentsSince} icone="eclair" fin={rows.length > 0 && <span className="pi-unite">les {combien} plus forts de la période, au plus</span>} info={
        <Info titre="Moments à clipper" label="Comment les moments sont choisis">
          <p>Minutes où le chat a écrit au moins 2,5× plus que sa normale des 20 minutes précédentes (et au moins 10 messages), les plus fortes d’abord, espacées d’au moins 10 minutes sur une même chaîne{"\u00a0"}: les {combien} plus fortes de la période.</p>
          <p><b>En vague</b>{"\u00a0"}: part des messages de cette minute repris en chœur par plusieurs personnes.</p>
          {d.momentsSince !== undefined && <p>Le détail minute par minute n’est gardé que quelques jours. Avant, seuls les 3 plus forts moments de chaque chaîne et de chaque jour sont conservés{"\u00a0"}: le classement les compare avec les autres.</p>}
          {!VITRINE && <p>Le lien VOD ouvre la rediffusion 30 s avant (API Twitch requise, et VOD activée par le streamer).</p>}
        </Info>
      }>Moments à clipper</Titre>
      {hors > 0 && (
        <div className="pi-clip-h">
          <p className="pi-note" aria-live="polite">{!rows.length ? "Tous les pics relevés ont eu lieu hors live."
            : avecHors ? nb(`Dont ${f(hors)} hors live : la chaîne n’était pas en direct.`)
            : `${f(hors)} ${pluriel(hors, "moment hors live masqué", "moments hors live masqués")} (chat sans direct).`}</p>
          <button type="button" className="pi-btn pi-clair" onClick={() => setAvecHors((x) => !x)}>
            {avecHors ? "Masquer les moments hors live" : `Afficher ${hors > 1 ? `les ${f(hors)} moments` : "le moment"} hors live`}
          </button>
        </div>
      )}
      {rows.length > 0 && (
        <ol className="pi-film" aria-label="Les plus forts moments">
          {rows.slice(0, PODIUM).map((r, i) => <Carte key={r.c + r.t} r={r} rang={i + 1} toutes={d.all} auj={auj} />)}
          {/* moins de trois moments : la pellicule garde ses trois images, les dernières restent vides */}
          {Array.from({ length: Math.max(0, PODIUM - rows.length) }, (_, i) => <li key={i} data-vide="" aria-hidden="true" />)}
        </ol>
      )}
      {reste.length > 0 && <Tableau cols={cols} rows={reste} cle={(r) => r.c + r.t} label="Moments à clipper, à partir du quatrième" />}
      {!rows.length && !hors && <p className="pi-expl">Aucun pic net pour l’instant. Il faut quelques minutes de chat actif pour avoir une base de comparaison.</p>}
    </div>
  )
}
