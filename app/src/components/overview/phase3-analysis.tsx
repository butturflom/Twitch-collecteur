// Vue d'ensemble → Hall of Fame : classement des chaînes par viewers moyens, ou des communautés par part de viewers qui écrivent.
// Chiffres calculés dans legacy.js (topStreamersData, investedCommunitiesData), déjà triés.
import { useState } from "react"
import { fmt, fmt1, pct } from "@/lib/format"
import { quartiles } from "@/lib/universe"
import { Couvert, nb, Part, pluriel, Qui, Seg, Tableau, Titre, type Colonne } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { useImages, type NomObjet } from "@/playful/images"
import { Planete } from "@/playful/planete"
import { usePeriodInfo, type InvestedCommunityRow, type OverviewData, type TopStreamerRow, type Who } from "@/legacy/bridge"

/** Followers au premier relevé en dessous desquels un pourcentage de croissance ne dit rien (une chaîne passée de 60 à 110
 *  followers affiche 83 %, une autre de 1 à 1 790 affiche 179 000 %). Sous ce seuil la ligne montre « — ». */
const GROWTH_BASE_MIN = 100
/** Nombre minimal de chaînes (de base suffisante) pour donner une médiane. */
const GROWTH_CHANS_MIN = 3
const hasGrowth = (r: TopStreamerRow) => r.growth != null && r.growthBase != null && r.growthBase >= GROWTH_BASE_MIN

const f = (n: number) => nb(fmt(n))
const p = (x: number | null) => nb(pct(x))
const somme = <T,>(rows: T[], g: (r: T) => number) => rows.reduce((s, r) => s + g(r), 0)

type Onglet = "top" | "invested"

function Indicateur({ objet, titre, valeur, indice }: { objet: NomObjet; titre: string; valeur: string; indice: string }) {
  const images = useImages()
  return (
    <article className="pi-kpi">
      <img src={images[objet]} alt="" />
      <div><h3>{titre}</h3><span className="pi-val" data-vide={valeur === "—" ? "" : undefined}>{valeur}</span><p className="pi-hint">{indice}</p></div>
    </article>
  )
}

/** La première du classement, sur le podium. */
function Premiere({ rows, badge, valeur, unite, detail }: { rows: (Who & { v: string })[]; badge: string; valeur: string; unite: string; detail: string[] }) {
  const images = useImages(), [a, b, c] = rows
  return (
    <div role="region" aria-label="Première du classement" className="pi-carte pi-scene pi-premier">
      <div className="pi-podium" aria-hidden><Planete {...a} grande anneau={false} /><img src={images.trophee} alt="" /></div>
      <div className="pi-scene-t">
        <span className="pi-pastille">{badge}</span>
        <h2 data-long={a.c.length > 12 ? "" : undefined}>{a.c}</h2>
        <div className="pi-net"><b>{valeur}</b><span><strong>{unite}</strong>{detail.map((d) => <span key={d}><br />{d}</span>)}</span></div>
        {b && <p>Devant {b.c} ({b.v}){c && <> et {c.c} ({c.v})</>}.</p>}
        <div className="pi-actions"><button type="button" className="pi-btn pi-vif" data-open={a.c}>Ouvrir sa page<Ic n="fleche" /></button></div>
      </div>
    </div>
  )
}

const RANG = { tete: <span className="pi-lu">Rang</span>, gauche: true, classe: "pi-rang", cell: (_: unknown, i: number) => i + 1 }
const mille = "1\u00a0000"

export function Classements({ d }: { d: OverviewData }) {
  const [onglet, setOnglet] = useState<Onglet>("top")
  const top = d.topStreamers, inv = d.investedCommunities
  // les raids ne sont gardés que 60 jours : sur une période plus longue, on le dit
  const raids = usePeriodInfo()?.detail?.raids
  // la croissance n'est donnée que pour les chaînes dont la base est assez grande ; la médiane résiste aux valeurs extrêmes d'une petite base
  const mesurables = top.filter(hasGrowth), mediane = quartiles(mesurables.map((r) => r.growth!), GROWTH_CHANS_MIN)?.med ?? null
  const maxV = Math.max(1, ...top.map((r) => r.viewers)), maxP = Math.max(0, ...inv.map((r) => r.perMin)) || 1
  // colonnes des résumés qui ne couvrent qu'une partie de la période : leur date de départ est écrite sous le tableau
  const { liveSince = "", evSince = "" } = d.roll ?? {}
  const surTop = onglet === "top", vide = surTop ? !top.length : !inv.length

  const colsTop: Colonne<TopStreamerRow>[] = [
    RANG,
    { tete: "Chaîne", gauche: true, cell: (r) => <Qui who={r} /> },
    { tete: "Viewers", titre: "Viewers moyens pendant les lives", cell: (r) => <Part part={r.viewers / maxV}>{f(r.viewers)}</Part> },
    { tete: "Peak", cell: (r) => f(r.peakViewers) },
    { tete: "Heures", cell: (r) => `${nb(String(r.hours).replace(".", ","))}\u00a0h` },
    { tete: "Croissance", titre: "Followers gagnés entre le premier et le dernier relevé de la période", cell: (r) => (hasGrowth(r) ? p(r.growth! / 100) : "—") },
    { tete: "Jours actifs", cell: (r) => f(r.activeDays) },
  ]
  const colsInv: Colonne<InvestedCommunityRow>[] = [
    RANG,
    { tete: "Chaîne", gauche: true, cell: (r) => <Qui who={r} /> },
    { tete: "Viewers moyens", cell: (r) => f(r.viewers) },
    { tete: "Écrivent chaque minute", titre: "Viewers actifs différents par minute ÷ viewers : c'est l'ordre du classement", cell: (r) => <Part part={r.perMin / maxP}>{p(r.perMin)}</Part> },
    { tete: `Msg/min pour ${mille} viewers`, cell: (r) => nb(fmt1(r.msgK)) },
    { tete: `Subs pour ${mille} viewers`, titre: "Abonnements et subs offerts de toute la période, pour 1 000 viewers en moyenne", cell: (r) => nb(fmt1(r.subsK)) },
    { tete: "Subs", cell: (r) => f(r.subs) },
    { tete: "Bits", cell: (r) => f(r.bits) },
    { tete: "Raids", cell: (r) => (r.raidsReceived ? <>{f(r.raidsReceived)} <span className="pi-doux">({f(r.raidsViewers)} viewers)</span></> : "0") },
  ]

  return (
    <div role="region" aria-label="Classements · audience et communautés">
      <div className="pi-filtre">
        <span>Classements · audience et communautés</span>
        <Seg className="pi-relief" label="Classement affiché" value={onglet} onChange={setOnglet} choix={[{ k: "top", label: <>Top des chaînes <i>{top.length}</i></> }, { k: "invested", label: <>Communautés investies <i>{inv.length}</i></> }]} />
      </div>
      {!d.roll && <p className="pi-couvre"><Couvert source="pres" /></p>}
      {vide ? (
        <div className="pi-carte pi-bloc pi-section"><p className="pi-note">
          {surTop
            ? "Pas encore assez de données pour classer les chaînes : il faut au moins un relevé de viewers par chaîne et des viewers actifs sur la période."
            : "Pas encore assez de données : il faut une chaîne avec au moins 10 minutes de live et 50 viewers en moyenne sur la période (API Twitch requise)."}
        </p></div>
      ) : (
        <>
          <div className="pi-hof">
            {surTop
              ? <Premiere rows={top.slice(0, 3).map((r) => ({ ...r, v: f(r.viewers) }))} badge="n° 1 en viewers moyens" valeur={f(top[0].viewers)} unite="viewers en moyenne" detail={[`pic ${f(top[0].peakViewers)}`, `${nb(String(top[0].hours).replace(".", ","))}\u00a0h de live`]} />
              : <Premiere rows={inv.slice(0, 3).map((r) => ({ ...r, v: p(r.perMin) }))} badge="n° 1 en part de viewers qui écrivent" valeur={p(inv[0].perMin)} unite="écrivent chaque minute" detail={[`${f(inv[0].viewers)} viewers en moyenne`]} />}
            <div className="pi-bac pi-pile" data-quatre={surTop ? undefined : ""}>
              <p className="pi-src"><i className="pi-pt" style={{ background: surTop ? "var(--pi-twitch)" : "var(--pi-chat)" }} />{surTop ? "Sur Twitch · toutes les chaînes classées" : "Dans le chat · toutes les chaînes classées"}</p>
              {surTop ? (
                <>
                  <Indicateur objet="tv" titre="Peak maximum" valeur={f(Math.max(...top.map((r) => r.peakViewers)))} indice="plus haut pic d’audience relevé" />
                  <Indicateur objet="chrono" titre="Heures cumulées" valeur={`${f(somme(top, (r) => r.hours))}\u00a0h`} indice="heures de stream cumulées" />
                  <Indicateur objet="aimant" titre="Croissance médiane" valeur={p(mediane == null ? null : mediane / 100)}
                    indice={mediane == null ? `moins de ${GROWTH_CHANS_MIN} chaînes avec au moins ${GROWTH_BASE_MIN} followers au départ : pas de médiane` : `followers gagnés, sur ${mesurables.length} ${pluriel(mesurables.length, "chaîne")} de ${GROWTH_BASE_MIN} followers ou plus au départ`} />
                </>
              ) : (
                <>
                  <Indicateur objet="cadeau" titre="Subs totaux" valeur={f(somme(inv, (r) => r.subs))} indice="abonnés et subs offerts" />
                  <Indicateur objet="gemme" titre="Bits totaux" valeur={f(somme(inv, (r) => r.bits))} indice="bits envoyés, cumulés" />
                  <Indicateur objet="fusee" titre="Raids reçus" valeur={f(somme(inv, (r) => r.raidsReceived))} indice={`${f(somme(inv, (r) => r.raidsViewers))} viewers apportés`} />
                  <Indicateur objet="micro" titre="Chaînes classées" valeur={f(inv.length)} indice="au moins 10 min de live et 50 viewers en moyenne" />
                </>
              )}
            </div>
          </div>
          <div className="pi-carte pi-bloc pi-section">
            <Titre icone="trophee" fin={<span className="pi-unite">{surTop ? "classées par viewers moyens" : "classées par part de viewers qui écrivent chaque minute"}</span>}>{surTop ? "Top des chaînes" : "Communautés investies"}</Titre>
            {surTop
              ? <Tableau key="top" limite={10} cols={colsTop} rows={top} cle={(r) => r.c} label="Top des chaînes" />
              : <Tableau key="invested" limite={10} cols={colsInv} rows={inv} cle={(r) => r.c} label="Communautés investies" />}
            {liveSince && <p className="pi-note">{surTop ? "Viewers moyens et heures" : "Viewers moyens, part qui écrit et messages"} : {liveSince}, première journée où ils sont résumés.</p>}
            {!surTop && evSince && <p className="pi-note">Subs et bits : {evSince}, première journée où ils sont résumés.</p>}
            {surTop && d.folSince && <p className="pi-note">Croissance : {d.folSince}, premier relevé de followers gardé.</p>}
            {!surTop && raids && <p className="pi-note">Raids reçus : {raids} seulement.</p>}
            {surTop
              ? top.some((r) => !hasGrowth(r)) && <p className="pi-note">— : moins de {GROWTH_BASE_MIN} followers au premier relevé, ou pas assez de relevés : une croissance n’y dirait rien.</p>
              : <p className="pi-note">Les subs pour {mille} viewers grandissent avec la durée de la période : ne compare que des chiffres pris sur la même période.</p>}
          </div>
        </>
      )}
    </div>
  )
}
