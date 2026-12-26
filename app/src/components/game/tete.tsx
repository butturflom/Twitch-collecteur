// En tête de « Par jeu », partagé par les trois onglets : la première catégorie et le podium (le moment illustré de la page), puis les deux
// autres indicateurs, chacun sous sa source. Le n° 1 en engagement est cherché parmi les 8 jeux qui ont le plus de viewers actifs, la même
// limite que la grille de l'ancien code (renderGame, « top »).
import type { ReactNode } from "react"
import { fmt, fmt1, signedPct } from "@/lib/format"
import { avecInfo, Couvert, Info, nb, pluriel } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { useImages, type NomObjet } from "@/playful/images"
import { Planete } from "@/playful/planete"
import type { GameData, Who } from "@/legacy/bridge"

export type Jeu = GameData["games"][number]
export type Passage = GameData["switchGames"][number]

/** Limite de la grille dans l'ancien code (renderGame : les 8 jeux qui ont le plus de viewers actifs). Reprise, pas inventée. */
export const TOP_GRILLE = 8

export const f = (n: number) => nb(fmt(n))
/** « +24 % », « −6 % » : le signe est toujours écrit. */
export const signe = (x: number) => nb(signedPct(x))

/** Les chaînes d'un jeu, en petites planètes qui se touchent, puis « +2 » ; leurs noms au survol et pour les lecteurs d'écran. */
export function Tas({ chaines, max }: { chaines: Who[]; max: number }) {
  if (!chaines.length) return null
  const noms = chaines.map((c) => c.c).join(", ")
  return (
    <span className="pi-tas" role="img" aria-label={noms} title={noms}>
      {chaines.slice(0, max).map((c) => <Planete key={c.c} {...c} />)}
      {chaines.length > max && <i>+{chaines.length - max}</i>}
    </span>
  )
}

/** Un nom de jeu peut être long : le titre rétrécit par paliers au lieu de déborder. */
const taille = (g: string, long: number, tres: number) => (g.length > tres ? "tres" : g.length > long ? "oui" : undefined)

/** Des viewers actifs comptés (null : pas compté, 0 : personne n'a écrit). */
const suivi = (g: Jeu) => (g.users ?? 0) > 0

function Vedette({ jeux, depuis }: { jeux: Jeu[]; depuis?: string }) {
  const images = useImages(), un = jeux.find(suivi)
  const podium = jeux.length >= 3 && suivi(jeux[2])
  return (
    <div role="region" aria-label="Les catégories les plus suivies" className="pi-carte pi-scene pi-premier pi-jeu">
      <div className="pi-jeu-s">
        <img src={podium ? images.podium : un ? images.borne : images.eteinte} alt="" />
        {podium && (
          <ol aria-label="Podium des catégories, en viewers actifs">
            {jeux.slice(0, 3).map((g, i) => (
              <li key={g.g}>
                <b title={g.g}><span className="pi-lu">{i ? `${i + 1}e` : "1re"} : </span>{g.g}</b>
                <span><strong>{f(g.users!)}<span className="pi-lu"> viewers actifs</span></strong><Tas chaines={g.chans.slice(0, 3)} max={3} /></span>
              </li>
            ))}
          </ol>
        )}
      </div>
      <div className="pi-scene-t">
        {un ? (
          <>
            <span className="pi-tit"><Ic n="trophee" />N°{"\u00a0"}1 en audience</span>
            <h2 title={un.g} data-long={taille(un.g, 18, 30)}>{un.g}</h2>
            {!!depuis && <Couvert depuis={depuis} />}
            <div className="pi-net"><b>{f(un.users!)}</b><span><strong>{pluriel(un.users!, "viewer actif", "viewers actifs")}</strong><br />pendant un stream du jeu</span></div>
            <p>{un.avgV != null && <><b>{f(un.avgV)}</b> viewers en moyenne sur Twitch<br /></>}<b>{nb(un.air)}</b> de stream</p>
            <div className="pi-actions"><Tas chaines={un.chans} max={un.chans.length > 8 ? 6 : 8} /><span>{f(un.chans.length)} {pluriel(un.chans.length, "chaîne")}</span></div>
          </>
        ) : jeux.length ? (
          <>
            <h2>Pas encore de viewer actif</h2>
            <p className="pi-gros">Des jeux ont été relevés en live, mais personne n’a encore écrit dans le chat pendant ces streams.</p>
          </>
        ) : (
          <>
            <h2>Pas encore de jeu relevé</h2>
            <p className="pi-gros">Pas encore de données sur cette période. Lance l’écoute pendant que les chaînes sont en live.</p>
          </>
        )}
      </div>
    </div>
  )
}

function Indicateur({ source, point, objet, titre, info, jeu, children }: { source: string; point: string; objet: NomObjet; titre: string; info: ReactNode; jeu?: string; children: ReactNode }) {
  const images = useImages()
  return (
    <div className="pi-bac" role="group" aria-label={source}>
      <p className="pi-src"><i className="pi-pt" style={{ background: point }} />{source}</p>
      <article className="pi-kpi pi-couche">
        <img src={images[objet]} alt="" />
        <div>
          <h3>{avecInfo(titre, <Info titre={titre} label={`Définition : ${titre}`}>{info}</Info>)}</h3>
          <span className="pi-val pi-mot" title={jeu} data-vide={jeu ? undefined : ""} data-long={jeu && taille(jeu, 16, 26)}>{jeu ?? "—"}</span>
          <p className="pi-hint">{children}</p>
        </div>
      </article>
    </div>
  )
}

export function Tete({ d }: { d: GameData }) {
  const bavard = d.games.filter(suivi).slice(0, TOP_GRILLE).filter((g) => g.perUser != null)
    .reduce<Jeu | null>((b, g) => (!b || g.perUser! > b.perUser! ? g : b), null)
  const gain = d.switchGames.filter((s) => s.dv != null).reduce<Passage | null>((b, s) => (!b || s.dv! > b.dv! ? s : b), null)
  return (
    <div className="pi-r2 pi-jeu-id">
      <Vedette jeux={d.games} depuis={d.since} />
      <div className="pi-jeu-k">
        <Indicateur source="Dans le chat · messages" point="var(--pi-chat)" objet="bavard" titre="N° 1 en engagement du chat" jeu={bavard?.g}
          info={<p>Messages par viewer actif{d.byDay && " et par jour"}, parmi les {TOP_GRILLE} jeux qui ont le plus de viewers actifs : un jeu suivi par trois personnes très bavardes ne passe pas devant.</p>}>
          {bavard ? <><b>{nb(fmt1(bavard.perUser!))} messages</b> par viewer actif{d.byDay && " et par jour"}</> : "pas encore de message"}
        </Indicateur>
        <Indicateur source="Sur Twitch · viewers annoncés" point="var(--pi-twitch)" objet="manette" titre="Meilleur gain de viewers" jeu={gain?.g}
          info={<p>Effet médian sur les viewers quand une chaîne passe sur ce jeu : 20 minutes après le changement, comparées aux 20 minutes avant. <b>Fiable à partir de quelques dizaines de passages.</b></p>}>
          {/* le nombre de passages change la lecture du gain : il reste visible */}
          {gain ? <><b>{signe(gain.dv!)}</b> (médiane), sur {f(gain.n)}{"\u00a0"}{pluriel(gain.n, "passage")}</> : "pas encore de changement mesuré"}
        </Indicateur>
      </div>
    </div>
  )
}
