// « Par chaîne » → Courbes, première partie : la période choisie (messages par minute, viewers, activité selon l'heure, jeux streamés) ;
// l'historique jour par jour suit (history.tsx), puis ce qui se lit sur d'autres pages. Séries : renderChannel dans legacy.js.
import { useMemo, useState, type ReactNode } from "react"
import { API_NOTE } from "@/components/shared/blocks"
import { fmt1 } from "@/lib/format"
import { Info, Jauge, nb, pluriel, SegAffichage, Suite, Titre, type Affichage } from "@/playful/briques"
import { Barres, Courbe, TITRE_MESSAGES, Valeurs, ValeursBarres } from "@/playful/courbes"
import { Ic, type NomIcone } from "@/playful/icones"
import type { ChannelData, DetailSource, LineSpec } from "@/legacy/bridge"

/** Un graphique et sa vue tableau. tableau absent : rien à mettre en tableau, pas de bascule. */
export function Graphe({ titre, icone, info, tableau, couvert, depuis, children }: { titre: string; icone: NomIcone; /** à côté du titre */ info?: ReactNode; tableau?: ReactNode; couvert?: DetailSource; depuis?: string; children: ReactNode }) {
  const [vue, setVue] = useState<Affichage>("graphique")
  return (
    <div role="region" aria-label={titre} className="pi-carte pi-bloc">
      <Titre icone={icone} info={info} couvert={couvert} depuis={depuis} fin={tableau && <SegAffichage label={`${titre} : affichage`} value={vue} onChange={setVue} />}>{titre}</Titre>
      {tableau && vue === "tableau" ? tableau : children}
    </div>
  )
}

const VIDE = "Pas encore de données sur cette période."

/** Messages ou viewers au pas de la période : heure par heure, jour par jour, puis par semaine ou par mois. */
function AuPas({ titre, icone, spec, depuis, trou, info }: { titre: string; icone: NomIcone; spec: LineSpec; depuis?: string; /** ce que veut dire une tranche sans valeur */ trou: string; info: string }) {
  const traces = useMemo(() => spec.series.slice(0, 1).map((s) => ({ nom: s.name, pts: s.pts, notes: s.notes })), [spec])
  return (
    <Graphe titre={titre} icone={icone} depuis={depuis} info={<Info titre={titre} label="Comment lire ce graphique"><p>{info}</p></Info>} tableau={spec.series.length > 0 && <Valeurs spec={spec} label={titre} />}>
      {spec.pas && <Courbe label={titre} traces={traces} pas={spec.pas} trou={trou} vide={VIDE} />}
    </Graphe>
  )
}

const JEUX = 5

function Jeux({ games, depuis }: { games: ChannelData["games"]; depuis?: string }) {
  const [tout, setTout] = useState(false)
  const coupe = !!games && games.length > JEUX + 1, vus = coupe && !tout ? games.slice(0, JEUX) : games ?? []
  return (
    <div role="region" aria-label="Jeux streamés" className="pi-carte pi-bloc">
      <Titre icone="manette" couvert="snaps" depuis={depuis}>Jeux streamés</Titre>
      {!games ? <p className="pi-expl">{API_NOTE} pour savoir quels jeux sont streamés.</p>
        : !games.length ? <p className="pi-expl">Pas encore de live relevé sur cette période.</p>
        : (
          <ul className="pi-lch">
            {vus.map((g) => <li key={g.g}><div><p><b title={g.g}>{g.g}</b><span><strong>{nb(fmt1(g.hours))}&nbsp;h</strong></span></p><Jauge part={g.hours / Math.max(games[0].hours, 0.0001)} /></div></li>)}
          </ul>
        )}
      {coupe && <Suite ouvert={tout} onToggle={() => setTout((o) => !o)} reste={games.length - JEUX} noun={["jeu", "jeux"]} />}
    </div>
  )
}

export function CourbesPeriode({ d }: { d: ChannelData }) {
  const unite = d.msgChart.pas?.unite ?? "jour", moyenne = unite === "semaine" || unite === "mois"
  const heures = d.hourChart, vide = "Aucun message sur la période."
  // hors « Aujourd’hui » : des moyennes par jour, pas des cumuls (chanHours, legacy.js ; sans résumés, hourlyAverage)
  const n = d.hourDays ?? 0, moy = n > 0, resume = d.hourLabel !== undefined, titreH = moy ? "Activité selon l’heure, en moyenne par jour" : "Activité selon l’heure"
  return (
    <>
      <div className="pi-r2 pi-egal">
        <AuPas titre={TITRE_MESSAGES[unite]} icone="bulle" spec={d.msgChart} depuis={d.volLabel} trou="aucun message" info={moyenne
          ? `Moyenne par journée terminée de ${unite === "mois" ? "chaque mois" : "chaque semaine"} : les tranches n’ont pas toutes la même longueur. Le cumul est dans l’étiquette du point.`
          : unite === "jour" ? "Tous les messages de la journée ; aujourd’hui est en cours." : "Tous les messages de l’heure, à l’heure de Paris ; la dernière est en cours."} />
        {d.viewerChart ? <AuPas titre="Viewers en moyenne" icone="tele" spec={d.viewerChart} depuis={d.volLabel} trou="pas de live relevé" info="Moyenne des viewers annoncés par Twitch pendant les lives (un relevé toutes les 2 minutes) ; le maximum est dans l’étiquette du point." />
          : <div role="region" aria-label="Viewers" className="pi-carte pi-bloc"><Titre icone="tele">Viewers</Titre><p className="pi-expl">{API_NOTE} pour suivre les viewers.</p></div>}
      </div>
      {/* sur « Aujourd'hui », les jeux sont dans le live du jour (onglet Lives et raids) : l'activité prend toute la largeur */}
      <div className="pi-r2 pi-heures" data-seul={d.gamesInLive ? "" : undefined}>
        <Graphe titre={titreH} icone="horloge" couvert="mins" depuis={d.hourLabel}
          info={<Info titre="Activité selon l’heure" label="Comment lire ce graphique"><p>{moy && resume
            ? "Messages par heure de la journée, à l’heure de Paris, en moyenne par jour : les messages de chaque heure sont rapportés au temps où la chaîne y a été écoutée, sur la période choisie."
            : moy
            ? "Messages par heure de la journée, à l’heure de Paris, en moyenne par jour : chaque heure est divisée par le nombre de journées qui la couvrent en entier. Une journée où la chaîne n’était pas écoutée à cette heure ne compte pas, et l’heure en cours est écartée dès qu’un autre jour la couvre."
            : "Messages par heure de la journée, cumulés sur la période, à l’heure de Paris."}</p></Info>}
          tableau={heures.items.some((x) => x.v > 0) && <ValeursBarres spec={heures} label={titreH} tete={moy ? "Messages par jour" : "Messages"} vide={vide} />}>
          <Barres spec={heures} label={titreH} vide={vide} />
          {moy && resume && <p className="pi-note">Moyenne sur {n} {pluriel(n, "journée")} d’écoute.</p>}
        </Graphe>
        {!d.gamesInLive && <Jeux games={d.games} depuis={d.gamesLabel} />}
      </div>
    </>
  )
}

/** Ce qui n'est pas détaillé ici : types de messages et ambiance (Chat), changements de jeu (Par jeu), clips (Clip). Clics : pont legacy. */
export function VoirAussi({ ch }: { ch: string }) {
  const carte = (icone: NomIcone, titre: string, texte: string, data: Record<string, string>) => (
    <button type="button" className="pi-carte" {...data}><Ic n={icone} vif /><span><b>{titre}</b><small>{texte}</small></span><Ic n="fleche" /></button>
  )
  return (
    <div role="group" aria-label="Voir aussi" className="pi-voir">
      {carte("bulle", "Types de messages et ambiance", `page Chat, sur ${ch}`, { "data-chat": ch })}
      {carte("manette", "Changements de jeu", "page Par jeu, toutes chaînes confondues", { "data-goto": "game", "data-part": "switches" })}
      {carte("ciseaux", "Ses moments à clipper et ses clips", `page Clip, sur ${ch}`, { "data-clip": ch })}
    </div>
  )
}
