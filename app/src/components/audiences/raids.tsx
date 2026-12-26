// Onglet « Raids et parcours » d'Audiences. En tête, les derniers raids reçus par les chaînes suivies (o.ctx.raids) : le plus récent dans
// la scène illustrée, les précédents à côté. Dessous, tous les raids de la période et les parcours les plus nomades (legacy:flows).
import { fmt } from "@/lib/format"
import { Info, nb, Qui, Tableau, Titre, type Colonne } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { useImages } from "@/playful/images"
import { Planete } from "@/playful/planete"
import type { FlowsData, RaidTickerData, Who } from "@/legacy/bridge"
import { Note } from "./parts"

type Raid = FlowsData["raids"][number]
type TopRow = FlowsData["top"][number]
type De = (Who & { name: string }) | null
const f = (n: number) => nb(fmt(n))

const Vers = () => <span role="img" aria-label="vers" className="pi-signe"><Ic n="fleche" /></span>
/** La chaîne qui raide n'est pas forcément suivie ; quand Twitch ne la nomme pas, un « ? » prend la place de sa planète. */
const Raideur = ({ de }: { de: De }) => (de ? <Planete {...de} /> : <span aria-hidden className="pi-inconnu">?</span>)
const nom = (de: De) => (de ? de.name : "Raideur inconnu")

export function DerniersRaids({ d }: { d: RaidTickerData }) {
  const images = useImages()
  const [r, ...avant] = d.rows
  return (
    <div role="region" aria-label="Derniers raids" className="pi-r2 pi-raids">
      <div className="pi-carte pi-scene">
        <img src={images.raid} alt="" />
        <div className="pi-scene-t" data-raid={r ? "" : undefined}>
          <span className="pi-live">Dernier raid</span>
          {r ? (
            <>
              <h2><b data-long={fmt(r.n).length > 6 ? "" : undefined}>{f(r.n)}</b>{r.n > 1 ? "viewers annoncés" : "viewer annoncé"}</h2>
              <p className="pi-de"><Raideur de={r.from} /><span title={nom(r.from)}>{nom(r.from)}</span><Vers /><Planete {...r.to} /><span title={r.to.c}>{r.to.c}</span></p>
              <p>il y a {nb(r.ago)}{d.older && " · aucun aujourd’hui"}</p>
            </>
          ) : (
            <><h2 data-long="">Pas encore de raid</h2><p>Il s’affiche ici dès qu’une chaîne suivie en reçoit un.</p></>
          )}
        </div>
      </div>
      <div className="pi-carte pi-bloc">
        <Titre couvert="raids" icone="fusee" fin={<span className="pi-unite">viewers annoncés</span>}>Raids précédents</Titre>
        {avant.length ? (
          <ul className="pi-lr">
            {avant.map((x) => (
              <li key={x.t + x.to.c + (x.from?.c ?? "")} data-raid="">
                <Raideur de={x.from} />
                <div>
                  <p><span title={nom(x.from)}>{nom(x.from)}</span><Vers /><span title={x.to.c}>{x.to.c}</span></p>
                  <small>il y a {nb(x.ago)}</small>
                </div>
                <b>{f(x.n)}<span className="pi-lu"> viewers</span></b>
              </li>
            ))}
          </ul>
        ) : (
          <div className="pi-vide-bloc"><p>{r ? "Aucun autre raid pour l’instant." : "Aucun raid reçu par les chaînes suivies pour l’instant."}</p></div>
        )}
      </div>
    </div>
  )
}

export function Raids({ d, period }: { d: FlowsData; period: string }) {
  const cols: Colonne<Raid>[] = [
    {
      tete: "Quand", gauche: true,
      // « ven. 27 nov. 21h22 » : l’heure seule sur « Aujourd’hui », sinon la date au-dessus (colonne étroite)
      cell: (r) => {
        const at = r.when.lastIndexOf(" ")
        return <>{period !== "today" && <small>{r.when.slice(0, at)}</small>}{r.when.slice(at + 1)}</>
      },
    },
    { tete: "De", gauche: true, cell: (r) => <span className="pi-qui"><Raideur de={r.from} />{r.from ? <span title={r.from.name}>{r.from.name}</span> : <span>—<span className="pi-lu"> raideur inconnu</span></span>}</span> },
    { tete: "Vers", gauche: true, cell: (r) => <Qui who={r.to} /> },
    { tete: "Viewers", cell: (r) => <b>{f(r.n)}</b> },
  ]
  return (
    <div role="region" aria-label="Raids reçus" className="pi-carte pi-bloc">
      <Titre couvert="raids" depuis={d.raidsDepuis} icone="liste" info={
        <Info titre="Raids reçus" label="D’où viennent ces raids">
          <p>L’annonce d’un raid passe dans le chat de la chaîne qui le reçoit : seuls les raids qui arrivent sur une chaîne suivie sont vus. Viewers : le nombre annoncé.</p>
        </Info>
      }>Raids reçus</Titre>
      {d.raids.length ? <Tableau cols={cols} rows={d.raids} cle={(r) => r.when + r.to.c + (r.from?.c ?? "") + r.n} limite={4} noun={["raid", "raids"]} label="Raids reçus" /> : <p className="pi-expl">Aucun raid reçu par les chaînes suivies sur cette période.</p>}
      {/* change la lecture du compte : reste visible */}
      <Note>Seuls les raids reçus par une chaîne suivie sont vus{d.raidCount > d.raids.length && <> ; la liste garde les {d.raids.length} plus récents, sur {f(d.raidCount)}</>}.</Note>
    </div>
  )
}

/** Parcours d'un viewer : planètes des chaînes dans l'ordre (survol : chaîne et heure). */
const Parcours = ({ r }: { r: TopRow }) => (
  <>
    <span className="pi-parcours">
      <span className="pi-lu">{r.path.map((p) => p.c).join(", puis ")}</span>
      {r.path.map((p, i) => <span key={i} aria-hidden title={`${p.c} · ${p.when}`}>{i > 0 && <Ic n="fleche" />}<Planete {...p} /></span>)}
      {r.more > 0 && <em>… +{r.more}</em>}
    </span>
    {/* une plage courte ne se coupe pas au milieu de sa date */}
    <small>{r.chans} chaînes · <span className={r.span.length < 30 ? "pi-insec" : undefined}>{r.span}</span></small>
  </>
)

export function Nomads({ rows, period }: { rows: TopRow[]; period: string }) {
  const cols: Colonne<TopRow>[] = [
    { tete: "Viewer (anonyme)", gauche: true, cell: (r) => <code>{r.id}</code> },
    { tete: "Changements", cell: (r) => <b>{f(r.moves)}</b> },
    { tete: "Parcours", gauche: true, cell: (r) => <Parcours r={r} /> },
  ]
  return (
    <div role="region" aria-label="Les parcours les plus nomades" className="pi-carte pi-bloc">
      <Titre couvert="pres" icone="trajet" info={
        <Info titre="Les parcours les plus nomades" label="Comment lire ces parcours">
          <p>Chaque viewer n’est connu que par une empreinte, jamais son pseudo : on voit qu’une même personne passe d’un chat à l’autre, pas qui elle est.</p>
          <p>Le parcours montre les chaînes dans l’ordre de ses premiers messages de chaque journée ; le nombre de changements, lui, compte chaque aller-retour.</p>
        </Info>
      }>Les parcours les plus nomades</Titre>
      {rows.length ? <Tableau cols={cols} rows={rows} cle={(r) => r.id + r.span} limite={4} noun={["parcours", "parcours"]} label="Les parcours les plus nomades" /> : <p className="pi-expl">Personne n’a encore changé de stream sur cette période.</p>}
      <Note>Un viewer n’est connu que par une empreinte, jamais par son pseudo.{period !== "today" && " Ces parcours ne viennent que des relevés détaillés, gardés quelques jours : au-delà, aucune trace de chaque personne n’est conservée."}</Note>
    </div>
  )
}
