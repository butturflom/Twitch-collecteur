// Par jeu → « Classement » (toutes les catégories, avec recherche) et « Changements » (l'effet d'un changement de jeu en plein live).
// Aucun calcul ici : les lignes, leur ordre et les médianes viennent de l'ancien code (renderGame).
import { useMemo, useState } from "react"
import { fmt1 } from "@/lib/format"
import { Info, nb, Part, pluriel, Tableau, Titre, type Colonne } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import type { GameData } from "@/legacy/bridge"
import { f, signe, Tas, type Jeu, type Passage } from "./tete"

/** Lignes visibles avant « Afficher les N autres » (Top 10 retenu à l'atelier, IDEES.md A1). */
const TOP = 10

/** Sans accents ni majuscules : « Pokémon » se trouve en tapant « poke ». */
const plie = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()

export function Classement({ d }: { d: GameData }) {
  const [q, setQ] = useState("")
  const jeux = useMemo(() => d.games.map((g, i) => ({ ...g, rang: i + 1 })), [d.games])
  const mot = plie(q.trim()), rows = mot ? jeux.filter((g) => plie(g.g).includes(mot)) : jeux
  const max = Math.max(1, ...jeux.map((r) => r.users ?? 0))
  const cols: Colonne<Jeu & { rang: number }>[] = [
    { tete: "Jeu ou catégorie", gauche: true, cell: (r) => <span className="pi-jeu-n"><i>{r.rang}</i><b title={r.g}>{r.g}</b></span> },
    { tete: "Chaînes", gauche: true, cell: (r) => <span className="pi-jeu-c"><Tas chaines={r.chans} max={5} />{f(r.chans.length)}</span> },
    { tete: "Temps de stream", cell: (r) => nb(r.air) },
    { tete: "Viewers moyens", cell: (r) => (r.avgV != null ? f(r.avgV) : "—") },
    { tete: "Viewers actifs", cell: (r) => (r.users == null ? "—" : <Part part={r.users / max}>{f(r.users)}</Part>) },
    { tete: "Messages", cell: (r) => (r.msgs == null ? "—" : f(r.msgs)) },
    { tete: d.byDay ? "Messages par viewer actif et par jour" : "Messages par viewer actif", cell: (r) => (r.perUser != null ? nb(fmt1(r.perUser)) : "—") },
  ]
  return (
    <div role="region" aria-label="Classement des catégories" className="pi-carte pi-bloc pi-cla">
      <Titre couvert="pres" depuis={d.since} icone="barres" info={
        <Info titre="Classement des catégories" label="Comment ce classement est fait">
          <p>Rangées par <b>viewers actifs</b> (ceux qui écrivent dans le chat) pendant un stream du jeu.</p>
          {d.byDay && <p><b>Viewers actifs</b>{"\u00a0"}: les personnes différentes sur la période, chacune comptée une fois, sur les journées terminées (aujourd’hui n’y est pas encore), à quelques pour cent près. <b>Messages</b>{"\u00a0"}: tous, aujourd’hui compris. <b>Par viewer actif et par jour</b>{"\u00a0"}: les messages d’une journée divisés par les personnes qui ont écrit ce jour-là, en moyenne sur les journées terminées.</p>}
          <p>Viewers moyens et temps de stream viennent des relevés Twitch, toutes les 2 minutes.</p>
        </Info>
      } fin={jeux.length > TOP + 1 && (
        <label className="pi-champ">
          <span className="pi-lu">Chercher un jeu</span>
          <Ic n="loupe" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher un jeu" autoComplete="off" spellCheck={false} />
        </label>
      )}>Classement des catégories</Titre>
      <p className="pi-lu" role="status">{mot && `${rows.length} ${pluriel(rows.length, "catégorie")} sur ${jeux.length}`}</p>
      {!jeux.length ? <p className="pi-expl">Pas encore de données sur cette période. Lance l’écoute pendant que les chaînes sont en live.</p>
        : rows.length ? <Tableau cols={cols} rows={rows} cle={(r) => r.g} limite={TOP} noun={["catégorie", "catégories"]} label="Classement des catégories" />
        : <p className="pi-expl">Aucun jeu ne correspond à « {q.trim()} ».</p>}
      {/* les personnes et les messages sont résumés depuis moins longtemps que le temps de stream : on le dit à part */}
      {!!d.peopleSince && d.peopleSince !== d.since && <p className="pi-note">{nb(`Viewers actifs et messages : ${d.peopleSince.replace(/\.$/, "")}.`)}</p>}
      {!!d.peopleTo && <p className="pi-note">{nb(`Viewers actifs : jusqu’au ${d.peopleTo}, la journée d’hier s’y ajoute à la fin de la nuit.`)}</p>}
    </div>
  )
}

export const TITRE_CHANGEMENTS = "Quand une chaîne passe sur ce jeu"

/** Effet médian : la barre part du milieu, à droite pour une hausse, à gauche pour une baisse. Entre −2 % et +2 %, ni l'un ni l'autre :
 *  la couleur reste neutre (même seuil que Ecart, chat/participation.tsx). */
function Effet({ x, max }: { x: number | null; max: number }) {
  if (x == null) return <span className="pi-doux">—</span>
  return (
    <span className="pi-solde" data-sens={x > 0 ? "plus" : x < 0 ? "moins" : undefined} data-faible={Math.abs(x) <= 0.02 ? "" : undefined}>
      <span aria-hidden className="pi-axe"><i style={{ width: `${(Math.abs(x) / max) * 50}%` }} /></span>
      <b>{signe(x)}</b>
    </span>
  )
}

export function Changements({ rows, depuis }: { rows: Passage[]; depuis?: string }) {
  // une seule échelle pour les deux colonnes, jamais plus serrée que ± 5 %
  const max = Math.max(0.05, ...rows.flatMap((r) => [Math.abs(r.dv ?? 0), Math.abs(r.dm ?? 0)]))
  const total = rows.reduce((s, r) => s + r.n, 0)
  const cols: Colonne<Passage>[] = [
    { tete: "Nouveau jeu", gauche: true, cell: (r) => <span className="pi-jeu-n"><b title={r.g}>{r.g}</b></span> },
    { tete: "Passages", cell: (r) => f(r.n) },
    { tete: "Effet médian sur les viewers", cell: (r) => <Effet x={r.dv} max={max} /> },
    { tete: "Effet médian sur le chat", cell: (r) => <Effet x={r.dm} max={max} /> },
  ]
  return (
    <div role="region" aria-label={TITRE_CHANGEMENTS} className="pi-carte pi-bloc pi-chg">
      <Titre couvert="pres" depuis={depuis} icone="echange" fin={rows.length > 0 && <span className="pi-unite">{f(total)} {pluriel(total, "passage")}, toutes chaînes confondues</span>} info={
        <Info titre={TITRE_CHANGEMENTS} label="Comment cet effet est mesuré">
          <p>Compare les 20 minutes après le changement aux 20 minutes avant (moins si le live a commencé ou s’est arrêté entre-temps), toutes chaînes suivies confondues.</p>
        </Info>
      }>{TITRE_CHANGEMENTS}</Titre>
      {rows.length ? (
        <>
          <Tableau cols={cols} rows={rows} cle={(r) => r.g} limite={TOP} noun={["jeu", "jeux"]} label={TITRE_CHANGEMENTS} />
          <p className="pi-note"><b>Effets médians : fiables à partir de quelques dizaines de passages.</b> Une demi-barre pleine vaut {signe(max).slice(1)}, dans les deux colonnes.</p>
        </>
      ) : <p className="pi-expl">Aucun changement de jeu repéré sur cette période.</p>}
    </div>
  )
}
