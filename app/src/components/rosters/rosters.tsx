// Page « Rosters », dans la direction Playful Intelligence (styles : playful/playful.css ; référence :
// design/oads/REFERENCE-VISUELLE-C.md §4 ter). Deux onglets à lien direct (?rosters=…), tous montés. « Mes rosters » : la fenêtre des
// chiffres et les actions, la liste, le roster choisi et son détail ; sans roster, la création et des suggestions en un clic.
// « Comparateur » : 2 à 4 chaînes côte à côte (components/compare). Les calculs sont dans donnees.ts ; le PDF et le CSV d'un roster dans
// roster-report.ts, son image dans share-roster.ts.
import { useEffect, useMemo, useRef, useState } from "react"
import { useRostersData, usePeriodInfo, type RosterChannel, type RostersProches } from "@/legacy/bridge"
import { Compare } from "@/components/compare/compare"
import { ShareDialog } from "@/components/shared/share-dialog"
import { PageTabs } from "@/components/ui/page-tabs"
import { OVERLAP_MIN_DAYS } from "@/lib/overlap-days"
import type { RosterShareIn } from "@/lib/share-cards"
import { Couvert, FenetrePilotee, Info, LienReglages, nb, Titre, useApres } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { useImages } from "@/playful/images"
import { Plage } from "@/playful/plage"
import { Chevauchement, InfoChevauchement } from "./chevauchement"
import { followedOf, reachOf, suggestionsOf, useEstimates, useOverlap, useRosters, vueDe, type Overlap, type Reach, type Suggestion, type Vue } from "./donnees"
import { ChoixChaines, Formulaire, Suppression } from "./fenetres"
import { ChaineParChaine, Choisi, Grappe, Indicateurs, Liste } from "./portee"
import { printRosterReport, rosterCsv } from "./roster-report"
import { composeRoster } from "./share-roster"
import { ROSTERS_TABS } from "./tabs-param"

/** Aucun roster : ce qu'est un roster, le bouton de création et des suggestions en un clic. */
function Aucun({ chans, proches, ready, period, onNeuf, onCreate }: { chans: RosterChannel[]; proches: RostersProches | null; ready: boolean; period: string; onNeuf: () => void; onCreate: (s: Suggestion) => void }) {
  const images = useImages()
  // le calcul des duos parcourt toutes les paires : une fois par lecture des chaînes, et seulement quand aucun roster n'existe
  const list = useMemo(() => suggestionsOf(chans, period, proches), [chans, period, proches])
  const by = new Map(chans.map((c) => [c.c, c]))
  return (
    <>
      <div role="region" aria-label="Aucun roster" className="pi-carte pi-scene pi-premier pi-aucun">
        <img src={images.soucoupe} alt="" />
        <div className="pi-scene-t">
          <h2>Aucun roster<br />pour l’instant</h2>
          <p>Un roster regroupe des chaînes pour mesurer leur audience cumulée : chaque viewer actif n’y compte qu’une fois (Net Reach).</p>
          <div className="pi-actions"><button type="button" id="roster-neuf" className="pi-btn pi-vif" onClick={onNeuf}><Ic n="plus" />Créer un roster</button></div>
        </div>
      </div>
      <h2 className="pi-st pi-sug-t">Ou pars d’une suggestion <Info titre="Suggestions" label="D’où viennent ces suggestions">
        <p>Tirées de tes chaînes suivies et de leurs viewers actifs sur la période choisie en haut de page{proches && " ; en commun : ceux qui écrivent sur les deux chaînes le même jour, en moyenne par jour"}. Tu pourras changer les chaînes ensuite.</p>
      </Info> <Couvert source="pres" depuis={proches?.label} /></h2>
      {list.length ? (
        <ul className="pi-sug">
          {list.map((s) => (
            <li key={s.id}>
              <button type="button" className="pi-carte" onClick={() => onCreate(s)}>
                <Grappe chaines={s.channels.flatMap((c) => by.get(c) ?? [])} max={5} />
                <b><Ic n="plus" /><span>{s.name}</span></b>
                <span>{nb(s.why)}</span>
                <small>{s.channels.join(", ")}</small>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="pi-hors">
          {!ready ? "Lecture des chaînes suivies…" : chans.length ? "Pas encore assez de viewers actifs sur cette période pour proposer des rosters." : <>Ajoute d’abord des chaînes à suivre dans les <LienReglages />.</>}
        </p>
      )}
    </>
  )
}

/** Choisir les chaînes, PDF, CSV, image : ce que le roster choisi permet. */
function Actions({ v, ov, span, period, onChoisir }: { v: Vue; ov: Overlap | null; span: number; period: string; onChoisir: () => void }) {
  const { roster, r } = v, e = r?.estimated
  const when = e ? `${e.days} jour${e.days > 1 ? "s" : ""} complet${e.days > 1 ? "s" : ""} (${e.from} → ${e.to}), estimation à ± 2,3 %` : period
  // pendant la lecture des journées, pas d'export : le PDF et le CSV doivent montrer les mêmes blocs que l'écran
  const canExport = !!r && r.rows.length > 0 && ov?.s !== "loading" && v.repli?.kind !== "load"
  // « Partager cette vue » (2.5.0) : l'image du Net Reach affiché, prise au clic (lib/share-cards.ts, garde-fous de la Carte)
  const [share, setShare] = useState(false)
  const takeShare = (): RosterShareIn | null => {
    if (!r) return null
    const o = ov?.s === "ok" && ov.r.days >= OVERLAP_MIN_DAYS ? ov.r : null
    return {
      name: roster.name,
      chans: r.rows.map((x) => ({ c: x.who.c, color: x.who.color, viewers: x.viewers })),
      net: r.net, gross: r.gross, cannibal: r.cannibal, multi: r.multi,
      estimated: r.estimated ? { days: r.estimated.days, from: r.estimated.from, to: r.estimated.to, cutTotal: r.estimated.cut?.total ?? null } : null,
      period, missing: r.missing.length,
      pairs: r.pairs.map((p) => ({ a: p.a.c, b: p.b.c, n: p.shared })),
      dayPairs: o ? o.pairs.map((p) => ({ a: p.a, b: p.b, median: p.median, shared: p.shared, sharedChat: p.sharedChat })) : [],
    }
  }
  const partager = `Partager cette vue : image PNG du roster « ${roster.name} »`
  return (
    <>
      <button type="button" id="roster-choisir" className="pi-btn pi-vif" onClick={onChoisir}><Ic n="choisir" />Choisir les chaînes</button>
      <button type="button" className="pi-btn pi-clair" disabled={!canExport} onClick={() => r && void printRosterReport(roster, r, when, ov)} title="Ouvre l’impression : choisis « Enregistrer en PDF »"><Ic n="doc" />PDF</button>
      <button type="button" className="pi-btn pi-clair" disabled={!canExport} onClick={() => r && rosterCsv(roster, r, when, ov)} title="Tableur (séparateur ;)"><Ic n="telecharger" />CSV</button>
      <button type="button" className="pi-btn pi-clair" disabled={!canExport} onClick={() => setShare(true)} aria-haspopup="dialog" aria-label={partager} title={partager}><Ic n="partage" />Partager</button>
      {/* la clé remet la fenêtre à zéro quand on change de roster ou de période */}
      <ShareDialog key={`${roster.id}|${span}`} open={share} onOpenChange={setShare} take={takeShare} compose={composeRoster} takeError="Le roster n’a pas pu être lu. Réessaie quand son Net Reach est affiché." />
    </>
  )
}

/** La fenêtre ouverte, et le roster qu'elle concerne. */
type Ouverte = { k: "neuf" } | { k: "modifier" | "choisir" | "supprimer"; id: string }

/** Le roster choisi, gardé tant que la page n'est pas rechargée : changer de page et revenir ne le perd pas. */
let dernier = ""

export function Rosters() {
  const { rosters, createRoster, updateRoster, addChannelsToRoster, removeChannelFromRoster, deleteRoster, refresh } = useRosters()
  const data = useRostersData(), ready = !!data, chans = data?.chans ?? []
  const period = usePeriodInfo()
  const byChan = useMemo(() => new Map((data?.chans ?? []).map((c) => [c.c, c])), [data])
  const [choisi, setChoisi] = useState(dernier)
  const [fen, setFen] = useState<Ouverte | null>(null)
  const [dit, setDit] = useState("")
  const tarde = useApres(10000)
  const range = period?.range || "période en cours"
  // 7 jours et plus, avec la base : journées terminées de la période (period_reach) ; sinon les ensembles exacts du détail, dits avec ce
  // que le détail couvre (suggestions, exports)
  const span = data?.span ?? 0, court = period?.detail?.pres
  const detail = court ? `${range} (détail : ${court})` : range

  const choisir = (id: string) => { dernier = id; setChoisi(id) }
  // focus après une action qui fait disparaître son bouton : une suggestion (au rendu suivant), une suppression (à la fermeture)
  const apres = useRef(false), retour = useRef("")
  useEffect(() => {
    if (!apres.current) return
    apres.current = false
    document.getElementById("roster-choisir")?.focus()
  })

  // le calcul exact d'un roster n'est refait que si ses chaînes ou les viewers changent
  const exacts = useMemo(() => new WeakMap<string[], Reach>(), [byChan])
  const exact = (c: string[]) => { let r = exacts.get(c); if (!r) exacts.set(c, (r = reachOf(c, byChan))); return r }
  const est = useEstimates(ready ? rosters.map((r) => followedOf(r.channels, byChan)) : [], span)
  const vues = rosters.map((r) => vueDe(r, byChan, ready, span, () => exact(r.channels), est(followedOf(r.channels, byChan))))
  const v = vues.find((x) => x.roster.id === choisi) ?? vues[0]
  // seules les chaînes suivies comptent, comme pour le Net Reach (les autres sont signalées « plus suivies »)
  const ov = useOverlap(v?.followed ?? [], span)

  const fermer = () => setFen(null)
  const concerne = fen && fen.k !== "neuf" ? rosters.find((r) => r.id === fen.id) : undefined
  const creer = (name: string, description: string) => {
    const r = createRoster(name, description)
    choisir(r.id)
    setFen({ k: "choisir", id: r.id }) // enchaîne directement sur le choix des chaînes
  }
  const suggerer = (s: Suggestion) => { choisir(createRoster(s.name, s.desc, s.channels).id); apres.current = true }
  const supprimer = (id: string, name: string) => {
    deleteRoster(id)
    setDit(`« ${name} » est supprimé.`)
    retour.current = '.pi-lro [aria-pressed="true"], #roster-neuf'
    fermer()
  }
  const titre = !fen ? "" : fen.k === "neuf" ? "Nouveau roster" : fen.k === "modifier" ? "Modifier le roster" : fen.k === "supprimer" ? "Supprimer ce roster ?" : nb(`Chaînes de « ${concerne?.name ?? ""} »`)

  const mine = (
    <>
      <div className="pi-filtre pi-ros-b">
        <p>
          {span ? nb("Journées terminées de la période, aujourd’hui exclu : estimation à ± 2,3 %.") : "Calcul exact sur la période choisie en haut de page."}{" "}
          <Info titre="Chiffres des rosters" label="Comment sont calculés les chiffres des rosters">
            <p><b>Aujourd’hui</b> : calcul exact sur les viewers actifs relevés.</p>
            <p><b>7 jours et plus</b> : viewers actifs uniques sur les journées terminées de la période, aujourd’hui exclu, estimés à {nb("± 2,3 % en général, un peu plus entre 4 000 et 6 000")}. La plage exacte est sur chaque roster. Tant que ces journées ne sont pas lues, les chiffres sont ceux des relevés détaillés.</p>
            <p>Viewers actifs : au moins un message. Les rosters sont gardés dans ce navigateur.</p>
          </Info>
        </p>
        {rosters.length > 0 && (
          <div className="pi-fin">
            <button type="button" className="pi-btn pi-clair" onClick={() => { refresh(); setDit("Rosters relus dans ce navigateur.") }} title="Relit les rosters gardés dans ce navigateur"><Ic n="tourne" />Actualiser</button>
            <button type="button" className="pi-btn pi-vif" onClick={() => setFen({ k: "neuf" })}><Ic n="plus" />Nouveau roster</button>
          </div>
        )}
      </div>
      <p role="status" className="pi-lu">{dit}</p>
      {!v ? <Aucun chans={chans} proches={data?.proches ?? null} ready={ready} period={data?.proches ? period?.asked ?? range : detail} onNeuf={() => setFen({ k: "neuf" })} onCreate={suggerer} /> : (
        <>
          <div className="pi-r2 pi-mes">
            <Liste vues={vues} choisi={v.roster.id} onChoisir={choisir} byChan={byChan} />
            <Choisi v={v} tarde={tarde && !ready} onModifier={() => setFen({ k: "modifier", id: v.roster.id })} onSupprimer={() => setFen({ k: "supprimer", id: v.roster.id })}
              actions={<Actions v={v} ov={ov} span={span} period={detail} onChoisir={() => setFen({ k: "choisir", id: v.roster.id })} />} />
          </div>
          <Indicateurs r={v.r} />
          <div className="pi-r2 pi-det">
            <ChaineParChaine key={v.roster.id} v={v} />
            <div className="pi-carte pi-bloc">
              <Titre icone="cercles" info={<InfoChevauchement titre="Chevauchement sur la durée" />}>Chevauchement sur la durée</Titre>
              {v.status.kind === "load" && !v.followed.length ? <p className="pi-vide-bloc">Lecture des chaînes suivies…</p> : <Chevauchement o={ov} qui={byChan} precision="médiane par jour" />}
            </div>
          </div>
        </>
      )}
    </>
  )

  return (
    <>
      <PageTabs param={ROSTERS_TABS} label="Sections de Rosters" aCote={<Plage p={period}>audience cumulée de tes groupes de chaînes, sans doublons</Plage>} tabs={[
        { id: "mes-rosters", label: "Mes rosters", content: mine },
        { id: "comparateur", label: "Comparateur", content: <Compare chans={chans} ready={ready} span={span} today={!!data?.today} period={period} /> },
      ]} />
      <FenetrePilotee ouverte={!!fen && (fen.k === "neuf" || !!concerne)} onFermer={fermer} titre={titre}
        retour={(avant) => {
          const vers = retour.current || (avant ? "" : "#roster-choisir, #roster-neuf")
          retour.current = ""
          return vers ? document.querySelector<HTMLElement>(vers) : avant
        }}>
        {fen?.k === "neuf" ? <Formulaire onSubmit={creer} onCancel={fermer} />
          : !fen || !concerne ? null
          : fen.k === "modifier" ? <Formulaire roster={concerne} onSubmit={(name, desc) => { updateRoster(concerne.id, name, desc); fermer() }} onCancel={fermer} />
          : fen.k === "supprimer" ? <Suppression roster={concerne} onSupprimer={() => supprimer(concerne.id, concerne.name)} onCancel={fermer} />
          : <ChoixChaines roster={concerne} chans={chans} onToggle={(c, on) => (on ? addChannelsToRoster(concerne.id, [c]) : removeChannelFromRoster(concerne.id, c))} onFini={fermer} />}
      </FenetrePilotee>
    </>
  )
}
