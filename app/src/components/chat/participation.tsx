// Chat → « Participation » : participation du chat pendant les lives, avec ou sans pub déclarée, modération du chat. Toujours sur toutes
// les chaînes affichées, même quand une seule est choisie. Déplacés de la Vue d'ensemble (atelier du 09/12, IDEES.md A1).
// Aucun calcul ici : partData, brandOf et modData dans legacy.js, sur la période choisie (résumés quotidiens et détail du jour), passés par
// l'événement legacy:chat ; « depuis » absent : les chiffres viennent du détail gardé, dont la plage est dite.
import type { ReactNode } from "react"
import { API_NOTE } from "@/components/shared/blocks"
import { ShareButton } from "@/components/share"
import { fmt, fmt1, pct, signedPct } from "@/lib/format"
import { Fenetre, Info, nb, Qui, Tableau, Titre, type Colonne } from "@/playful/briques"
import { Ic, type NomIcone } from "@/playful/icones"
import { Planete } from "@/playful/planete"
import { usePeriodInfo, type BrandRow, type ChatData, type DetailSource, type ModRow, type PartRow, type Who } from "@/legacy/bridge"
import { teintee } from "./comparaison"

const nf = (x: number | null, f: (n: number) => string) => (x != null && isFinite(x) ? nb(f(x)) : "—")

/** Marque « chat limité » : le détail s'ouvre dans une fenêtre, pour se lire aussi au clavier et au doigt. */
const Limite = ({ r }: { r: { c: string; limited: string } }) => (
  <Fenetre titre={`Chat limité : ${r.c}`} bouton={<button type="button" className="pi-lim" aria-label={`Chat limité pendant la période, ${r.c} : ${r.limited}`} title={`Chat limité pendant la période : ${r.limited}`}><Ic n="horloge" /></button>}>
    <p>Chat limité pendant la période{"\u00a0"}: {r.limited}. Ça réduit le nombre de messages sans refléter l’envie d’écrire.</p>
  </Fenetre>
)
const Chaine = <R extends Who & { limited: string }>(): Colonne<R> => ({ tete: "Chaîne", gauche: true, cell: (r) => <span className="pi-qui-l"><Qui who={r} />{r.limited && <Limite r={r} />}</span> })

/** Un tableau de l'onglet : titre, plage, méthode dans le « ⓘ », partage, ce qui change la lecture des chiffres, puis le contenu. */
const Bloc = ({ titre, icone, methode, partage, note, limite, couvert, depuis, children }: { titre: string; icone: NomIcone; couvert?: DetailSource; depuis?: string; methode?: string; partage?: ReactNode; note?: string; /** une ligne au moins porte la marque « chat limité » */ limite?: boolean; children: ReactNode }) => {
  // le mode du chat est relevé avec l'état de la chaîne, gardé 60 jours : au-delà, l'absence de marque ne dit rien
  const key = usePeriodInfo()?.key, vieux = key === "90d" || key === "all"
  return (
    <div role="region" aria-label={titre} className="pi-carte pi-bloc pi-section pi-cases">
      <Titre icone={icone} couvert={couvert} depuis={depuis} info={methode && <Info titre={titre} label="Comment c’est calculé"><p>{nb(methode)}</p></Info>} fin={partage}>{titre}</Titre>
      {note && <p className="pi-note">{nb(note)}</p>}
      {limite && <p className="pi-note"><span className="pi-lim" aria-hidden><Ic n="horloge" /></span><b>chat limité</b> pendant la période (mode lent, abonnés seuls…){"\u00a0"}: ça réduit le nombre de messages sans refléter l’envie d’écrire.{vieux && " Ce réglage n’est connu que sur les 60 derniers jours."}</p>}
      {children}
    </div>
  )
}
const Vide = ({ children }: { children: ReactNode }) => <p className="pi-expl">{children}</p>

function Participations({ rows }: { rows: PartRow[] }) {
  const cols: Colonne<PartRow>[] = [
    Chaine<PartRow>(),
    { tete: "Viewers moyens en live", cell: (r) => nb(fmt(r.avgV)) },
    teintee(rows, "Écrivent chaque minute", (r) => r.perMin, "Viewers actifs différents par minute ÷ viewers"),
    teintee(rows, nb("Msg/min pour 1 000 viewers"), (r) => r.msgK, undefined, fmt1),
    { tete: "Actifs de la période ÷ viewers moyens", titre: "Personnes différentes qui ont écrit sur la période, comparées au nombre moyen de viewers à un instant. Sur plusieurs jours : estimation (± 2,3 %) sur les journées terminées", cell: (r) => nb(pct(r.uniq)) },
    { tete: "Réactions", cell: (r) => nb(pct(r.react)) },
    teintee(rows, "Interactions", (r) => r.inter),
  ]
  return <Tableau limite={10} cols={cols} rows={rows} cle={(r) => r.c} label="Participation du chat pendant les lives" />
}

/** L'écart avec et sans pub. Entre −2 % et +2 %, ni hausse ni baisse. */
function Ecart({ avec, sans }: { avec: number | null; sans: number | null }) {
  if (sans == null || !isFinite(sans) || sans <= 0) return "—"
  if (avec == null || !isFinite(avec)) return "en cours"
  const x = avec / sans - 1
  return <span className="pi-ecart" data-sens={x > 0.02 ? "plus" : x < -0.02 ? "moins" : undefined}>{nb(signedPct(x))}</span>
}

function Pub({ rows }: { rows: BrandRow[] }) {
  const cols: Colonne<BrandRow>[] = [
    { tete: "Chaîne", gauche: true, cell: (r) => <span className="pi-qui"><Planete {...r} /><span>{r.c}</span></span> },
    { tete: nb("Msg/min pour 1 000 viewers, avec pub"), cell: (r) => nf(r.with.msgK, fmt1) },
    { tete: "Sans pub", cell: (r) => nf(r.without.msgK, fmt1) },
    { tete: "Écart", cell: (r) => <Ecart avec={r.with.msgK} sans={r.without.msgK} /> },
    { tete: "Écrivent chaque minute, avec pub", cell: (r) => nb(pct(r.with.perMin)) },
    { tete: "Sans pub", cell: (r) => nb(pct(r.without.perMin)) },
  ]
  return <Tableau limite={10} cols={cols} rows={rows} cle={(r) => r.c} label="Avec ou sans pub déclarée" />
}

function Moderation({ rows, noDel }: { rows: ModRow[]; noDel: boolean }) {
  const cols: Colonne<ModRow>[] = [
    Chaine<ModRow>(),
    { tete: "Bans", cell: (r) => nf(r.ban, fmt) },
    { tete: "Timeouts", cell: (r) => nf(r.to, fmt) },
    { tete: "Messages supprimés", titre: "Messages supprimés un par un par un modérateur ou un bot", cell: (r) => (noDel ? "—" : nf(r.del, fmt)) },
    { tete: "Chat vidé", titre: "Chat entièrement vidé par un modérateur (/clear)", cell: (r) => nf(r.clr, fmt) },
    teintee(rows, nb("Sanctions / 1 000 msg"), (r) => r.rate, "(Bans + timeouts) ÷ messages, depuis le début du relevé", fmt1),
    teintee(rows, nb("Supprimés / 1 000 msg"), (r) => r.drate, "Messages supprimés ÷ messages, depuis le début du relevé", fmt1),
  ]
  return <Tableau limite={10} cols={cols} rows={rows} cle={(r) => r.c} label="Modération du chat" />
}

const MOD_METHOD = "Compté à partir des annonces de Twitch dans le chat, quel que soit l’auteur (modérateur, bot ou AutoMod). Un message bloqué par AutoMod avant d’être affiché n’est pas annoncé, donc pas compté. Ni les pseudos, ni le modérateur, ni le texte des messages supprimés ne sont gardés. Les rapports aux messages ne sont calculés qu’à partir de 200 messages, et seulement depuis le début du relevé (collecteur 1.6 pour les sanctions, 1.6.1 pour les messages supprimés), pour ne pas les diluer avec les jours d’avant."


function ModerationBloc({ mod }: { mod: ChatData["mod"] }) {
  const sum = (f: (r: ModRow) => number | null) => mod?.rows.reduce((a, r) => a + (f(r) ?? 0), 0) ?? 0
  return (
    <Bloc
      titre="Modération du chat" icone="bouclier" couvert="pres" depuis={mod?.depuis}
      note={mod?.delDepuis ? `Messages supprimés : ${mod.delDepuis}.` : undefined}
      limite={mod?.rows.some((r) => r.limited)}
      methode={mod?.rows.length ? MOD_METHOD : undefined}
      partage={<ShareButton className="pi-btn pi-clair" title="Modération du chat" kpis={[ { label: "Chaînes analysées", value: String(mod?.rows.length ?? 0) }, { label: "Total Bans", value: fmt(sum((r) => r.ban)) }, { label: "Total Timeouts", value: fmt(sum((r) => r.to)) }, ...dit(mod?.depuis) ]} />}
    >
      {!mod ? (
        <Vide>Bans, timeouts et messages supprimés relevés à partir du collecteur 1.6{"\u00a0"}: ils apparaîtront ici dès la première sanction.</Vide>
      ) : mod.rows.length ? (
        <Moderation rows={mod.rows} noDel={mod.noDel} />
      ) : (
        <Vide>Aucune sanction ni message supprimé sur cette période.</Vide>
      )}
    </Bloc>
  )
}

const PART_METHOD = "Rapporte l’activité du chat à la taille de l’audience, pour comparer des chaînes de tailles différentes. Calculé uniquement pendant les lives, sur toutes les minutes de la période additionnées. Les très grosses chaînes ont presque toujours un taux plus bas (mode lent, chat qui défile trop vite pour suivre). « Actifs de la période ÷ viewers moyens » compte chaque personne une seule fois : sur plusieurs jours, c’est une estimation (± 2,3 %) sur les journées terminées, et le rapport peut dépasser 100 %."
const BRAND_METHOD = "Compare le chat d’une même chaîne quand le stream est déclaré « contenu de marque » (sponsorisé) et quand il ne l’est pas. Calculé sur les minutes de live de la période où le chat a écrit, avec au moins 15 minutes de chaque côté."

/** La plage dans l'image partagée, quand les résumés ne couvrent pas toute la période. */
const dit = (depuis: string | undefined) => (depuis ? [{ label: "Données", value: depuis }] : [])

/** L'onglet entier : les trois tableaux, dans l'ordre où la Vue d'ensemble les montrait. */
export function Participation({ d }: { d: ChatData }) {
  const rows = d.part
  return (
    <>
      {!d.all && d.ch && <p className="pi-hors">Ces tableaux comparent toutes les chaînes affichées, pas seulement {d.ch.c}.</p>}
      <Bloc
        titre="Participation du chat pendant les lives" icone="gens" couvert="pres" depuis={d.partDepuis}
        limite={rows?.some((r) => r.limited)}
        methode={rows?.length ? PART_METHOD : undefined}
        partage={rows?.length ? <ShareButton className="pi-btn pi-clair" title="Participation du chat pendant les lives" kpis={[ { label: "Chaînes analysées", value: String(rows.length) }, { label: "Viewers moyens", value: fmt(rows.reduce((a, r) => a + r.avgV, 0) / rows.length) }, ...dit(d.partDepuis) ]} /> : undefined}
      >
        {rows === null ? <Vide>{API_NOTE} pour relever les viewers et la participation du chat.</Vide>
          : rows.length ? <Participations rows={rows} />
          : <Vide>Il faut au moins 10 minutes de live d’une chaîne suivie sur la période.</Vide>}
      </Bloc>

      {d.brand && (
        <Bloc
          titre="Avec ou sans pub déclarée" icone="annonce" couvert={d.brandWide ? undefined : "pres"} depuis={d.brandDepuis}
          note={d.brand.length && d.brandWide ? "Rien à comparer sur aujourd’hui : calculé sur tout le détail gardé." : undefined}
          methode={d.brand.length ? BRAND_METHOD : undefined}
          partage={<ShareButton className="pi-btn pi-clair" title="Avec ou sans pub déclarée" kpis={[ { label: "Chaînes analysées", value: String(d.brand.length) }, { label: "Écarts pub", value: `${d.brand.length === 0 ? "-" : d.brand.map(r => r.with.msgK - r.without.msgK).filter(d => d !== 0).length}/${d.brand.length}` }, ...dit(d.brandDepuis) ]} />}
        >
          {d.brand.length ? <Pub rows={d.brand} /> : <Vide>{nb("Pas encore de chaîne avec des lives à la fois avec et sans « contenu de marque » : la comparaison apparaît dès qu’une chaîne a eu les deux, avec au moins 15 minutes de chat de chaque côté.")}</Vide>}
        </Bloc>
      )}

      <ModerationBloc mod={d.mod} />
    </>
  )
}
