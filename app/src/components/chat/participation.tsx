// Chat → « Participation » : participation du chat pendant les lives, avec ou sans pub déclarée, modération du chat. Toujours sur toutes
// les chaînes affichées, même quand une seule est choisie. Déplacés de la Vue d'ensemble (atelier du 09/12, IDEES.md A1).
// Données brutes : partData, brandOf et modData dans legacy.js, passées par l'événement legacy:chat ; fenêtres 7 jours, 30 jours et
// Tout : résumés quotidiens lus ici (window.channelParticipation, participationRange, periodReach, channelModeration).
import { useEffect, useState, type ReactNode } from "react"
import { Lecture } from "@/components/channel/listes"
import { API_NOTE } from "@/components/shared/blocks"
import { ShareButton } from "@/components/share"
import { fmt, fmt1, pct, signedPct } from "@/lib/format"
import { moderationRange, moderationRows } from "@/lib/moderation"
import { ROLLUP_SPAN, addDays, daysBetween, memo, once, useTic } from "@/lib/rollup-memo"
import { readByLots } from "@/lib/reach"
import { dayKey } from "@/lib/time"
import { Fenetre, Info, nb, Qui, Tableau, Titre, type Colonne } from "@/playful/briques"
import { Ic, type NomIcone } from "@/playful/icones"
import { Planete } from "@/playful/planete"
import { usePeriodInfo, type BrandRow, type ChannelModeration, type ChatData, type DetailSource, type ModRow, type PartRow, type Who } from "@/legacy/bridge"
import { teintee } from "./comparaison"

const nf = (x: number | null, f: (n: number) => string) => (x != null && isFinite(x) ? nb(f(x)) : "—")

/** Marque « chat limité » : le détail s'ouvre dans une fenêtre, pour se lire aussi au clavier et au doigt. */
const Limite = ({ r }: { r: { c: string; limited: string } }) => (
  <Fenetre titre={`Chat limité : ${r.c}`} bouton={<button type="button" className="pi-lim" aria-label={`Chat limité pendant la période, ${r.c} : ${r.limited}`} title={`Chat limité pendant la période : ${r.limited}`}><Ic n="horloge" /></button>}>
    <p>Chat limité pendant la période{"\u00a0"}: {r.limited}. Ça réduit le nombre de messages sans refléter l’envie d’écrire.</p>
  </Fenetre>
)
const Chaine = <R extends Who & { limited: string }>(): Colonne<R> => ({ tete: "Chaîne", gauche: true, cell: (r) => <span className="pi-qui-l"><Qui who={r} />{r.limited && <Limite r={r} />}</span> })

/** Un tableau de l'onglet : titre, méthode dans le « ⓘ », partage, ce qui change la lecture des chiffres, puis le contenu. */
const Bloc = ({ titre, icone, methode, partage, note, limite, couvert, children }: { titre: string; icone: NomIcone; couvert?: DetailSource; methode?: string; partage?: ReactNode; note?: string; /** une ligne au moins porte la marque « chat limité » */ limite?: boolean; children: ReactNode }) => (
  <div role="region" aria-label={titre} className="pi-carte pi-bloc pi-section pi-cases">
    <Titre icone={icone} couvert={couvert} info={methode && <Info titre={titre} label="Comment c’est calculé"><p>{nb(methode)}</p></Info>} fin={partage}>{titre}</Titre>
    {note && <p className="pi-note">{nb(note)}</p>}
    {limite && <p className="pi-note"><span className="pi-lim" aria-hidden><Ic n="horloge" /></span><b>chat limité</b> pendant la période (mode lent, abonnés seuls…){"\u00a0"}: ça réduit le nombre de messages sans refléter l’envie d’écrire.</p>}
    {children}
  </div>
)
const Vide = ({ children }: { children: ReactNode }) => <p className="pi-expl">{children}</p>

function Participations({ rows }: { rows: PartRow[] }) {
  const cols: Colonne<PartRow>[] = [
    Chaine<PartRow>(),
    { tete: "Viewers moyens en live", cell: (r) => nb(fmt(r.avgV)) },
    teintee(rows, "Écrivent chaque minute", (r) => r.perMin, "Viewers actifs différents par minute ÷ viewers"),
    teintee(rows, nb("Msg/min pour 1 000 viewers"), (r) => r.msgK, undefined, fmt1),
    { tete: "Actifs de la période ÷ viewers moyens", titre: "Tous ceux qui ont écrit sur la période, comparés au nombre moyen de viewers à un instant", cell: (r) => nb(pct(r.uniq)) },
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

interface RollPart { rows: PartRow[]; from: string; to: string }

/** Participation sur une fenêtre rollup : mêmes formules que participation() (legacy.js), sur les journées terminées de la fenêtre qui
 *  ont une participation (de « from » à « to »). null : pas de base, base pas à jour, plage illisible ou actifs impossibles à aligner. */
async function rollupPart(channels: Who[], todayD: string, span: number): Promise<RollPart | null> {
  const fp = window.channelParticipation, fg = window.participationRange, fr = window.periodReach
  if (!fp || !fg || !fr) return null
  const days = span === 366 ? 366 : span - 1
  // les sommes et la plage qu'elles couvrent sont lues et gardées ensemble ; une lecture vide n'est pas gardée, elle sera retentée
  const key = `part|${todayD}|${days}`
  const read = await once(key, async () => {
    const [rows, range] = await Promise.all([fp(days), fg(addDays(todayD, -days), todayD)])
    return rows && range ? { rows, range } : null
  })
  if (!read) { memo.delete(key); return null }
  const { rows, range } = read
  const byC = new Map(channels.map((ch) => [ch.c, ch]))
  const shown = rows.filter((r) => byC.has(r.c))
  // « actifs de la période » : viewers distincts par chaîne (period_reach ne lit que 30 chaînes à la fois : lib/reach.ts). Les relevés étant purgés
  // bien avant les esquisses, on ne remonte que jusqu'à la première journée qui a une participation : period_reach(…, n) lit de
  // aujourd'hui − n à hier. S'il compte des actifs après la dernière, le rapport serait faux : on revient au détail brut.
  const n = daysBetween(range.from, todayD)
  const uniq = new Map<string, number>()
  const parts = await readByLots(shown.map((r) => r.c), async (names) => {
    const k = `partReach|${todayD}|${n}|${names.join(",")}`
    const p = await once(k, () => fr(names, n))
    if (!p || (p.to !== null && p.to > range.to)) { memo.delete(k); return null }
    return p
  })
  if (!parts) { memo.delete(key); return null }
  parts.forEach((p) => p.chans.forEach((x) => uniq.set(x.c, x.n)))
  const out: PartRow[] = []
  for (const r of shown) {
    const u = uniq.get(r.c)
    // mêmes gardes que participation() : des relevés live, des viewers, et au moins 10 minutes de live
    if (!r.snaps || !(r.vsum > 0) || r.mins < 10 || u === undefined) continue
    const avgV = r.vsum / r.snaps
    out.push({ ...byC.get(r.c)!, limited: "", avgV, perMin: r.writers / r.mins / avgV, msgK: (r.msgs / r.mins / avgV) * 1000,
      uniq: u / avgV, react: r.total ? r.react / r.total : null, inter: r.total ? r.inter / r.total : null })
  }
  return { rows: out.sort((a, b) => b.avgV - a.avgV), from: range.from, to: range.to }
}

/** La plage réellement couverte, en tête de la note du bloc Participation. Les modes du chat ne sont pas gardés par jour : la pastille
 *  « chat limité » n'existe pas sur ces fenêtres, et la note le dit. */
function covered({ from, to }: RollPart) {
  const jm = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`
  const days = from === to ? `Le ${jm(from)}, jour terminé` : `Du ${jm(from)} au ${jm(to)}, jours terminés`
  return `${days} (aujourd’hui exclu). Le chat limité (mode lent, abonnés seuls…) n’est pas pris en compte sur cette période : aucune pastille ne le signale. `
}

/** Participation de la fenêtre choisie : undefined pendant le chargement, null hors des fenêtres rollup, sans base ou sans API. */
function useRollupPart(key: string | undefined, channels: Who[] | undefined, todayD: string | undefined): RollPart | null | undefined {
  const span = key ? ROLLUP_SPAN[key] : undefined
  const want = span && todayD && channels ? `${span}|${todayD}|${channels.map((c) => c.c).join(",")}` : ""
  const [st, setSt] = useState<{ k: string; v: RollPart | null } | null>(null)
  const tic = useTic()
  useEffect(() => {
    if (!span || !todayD || !channels) return
    let live = true
    const done = (v: RollPart | null) => { if (live) setSt((old) => (!v && old?.k === want && old.v ? old : { k: want, v })) }
    rollupPart(channels, todayD, span).then(done, () => done(null))
    return () => { live = false }
  }, [span, todayD, want, tic]) // la liste des chaînes entre dans « want » : elle relance le calcul quand elle change
  if (!span || !todayD || !channels) return null
  return st?.k === want ? st.v : undefined
}

interface RollMod { read: ChannelModeration; range: string }

/** Modération sur une fenêtre rollup (journées terminées). null : pas de base, base pas à jour ou aucune journée résumée. */
async function rollupMod(todayD: string, span: number): Promise<RollMod | null> {
  const fm = window.channelModeration
  if (!fm) return null
  const days = span === 366 ? 366 : span - 1
  const key = `mod|${todayD}|${days}`
  const read = await once(key, () => fm(days))
  const range = read ? moderationRange(read, addDays(todayD, -days)) : null
  // une lecture vide n'est pas gardée : elle sera retentée
  if (!read || range === null) { memo.delete(key); return null }
  return { read, range }
}

/** Modération de la fenêtre choisie : undefined pendant le chargement, null hors des fenêtres rollup ou sans résumé (on garde le brut). */
function useRollupMod(key: string | undefined, todayD: string | undefined): RollMod | null | undefined {
  const span = key ? ROLLUP_SPAN[key] : undefined
  const want = span && todayD ? `${span}|${todayD}` : ""
  const [st, setSt] = useState<{ k: string; v: RollMod | null } | null>(null)
  const tic = useTic()
  useEffect(() => {
    if (!span || !todayD) return
    let live = true
    const done = (v: RollMod | null) => { if (live) setSt((old) => (!v && old?.k === want && old.v ? old : { k: want, v })) }
    rollupMod(todayD, span).then(done, () => done(null))
    return () => { live = false }
  }, [span, todayD, want, tic])
  if (!span || !todayD) return null
  return st?.k === want ? st.v : undefined
}

const MOD_METHOD = "Compté à partir des annonces de Twitch dans le chat, quel que soit l’auteur (modérateur, bot ou AutoMod). Un message bloqué par AutoMod avant d’être affiché n’est pas annoncé, donc pas compté. Ni les pseudos, ni le modérateur, ni le texte des messages supprimés ne sont gardés. Les rapports aux messages ne sont calculés qu’à partir de 200 messages, et seulement depuis le début du relevé (collecteur 1.6 pour les sanctions, 1.6.1 pour les messages supprimés), pour ne pas les diluer avec les jours d’avant."

/**
 * « Modération du chat ». « roll » : undefined pendant la lecture des résumés quotidiens, null sur le détail brut (« Aujourd'hui »,
 * pas de base ou base pas à jour). « detailOnly » : une période longue est demandée à une base qui n'a pas ce résumé, on le dit.
 */
function ModerationBloc({ raw, roll, channels, detailOnly }: { raw: ChatData["mod"]; roll: RollMod | null | undefined; channels: Who[]; detailOnly: boolean }) {
  const mod = roll ? moderationRows(roll.read, channels) : roll === null ? raw : undefined
  const scope = roll ? roll.range : detailOnly ? "Faute de résumé quotidien de la modération, ces chiffres viennent des relevés détaillés, gardés quelques jours : ils peuvent ne pas couvrir toute la période. " : ""
  const sum = (f: (r: ModRow) => number | null) => mod?.rows.reduce((a, r) => a + (f(r) ?? 0), 0) ?? 0
  // la plage couverte change la lecture des chiffres : visible ; la méthode passe dans le « ⓘ »
  return (
    <Bloc
      titre="Modération du chat" icone="bouclier"
      note={scope.trim() || undefined}
      limite={mod?.rows.some((r) => r.limited)}
      methode={mod?.rows.length ? MOD_METHOD : undefined}
      partage={roll === undefined ? undefined : <ShareButton className="pi-btn pi-clair" title="Modération du chat" kpis={[ { label: "Chaînes analysées", value: String(mod?.rows.length ?? 0) }, { label: "Total Bans", value: fmt(sum((r) => r.ban)) }, { label: "Total Timeouts", value: fmt(sum((r) => r.to)) }, ...(roll ? [{ label: "Journées", value: `du ${roll.read.from} au ${roll.read.to}, aujourd'hui exclu` }] : []) ]} />}
    >
      {roll === undefined ? (
        <Lecture>Lecture des résumés quotidiens…</Lecture>
      ) : !mod ? (
        <Vide>Bans, timeouts et messages supprimés relevés à partir du collecteur 1.6{"\u00a0"}: ils apparaîtront ici dès la première sanction.</Vide>
      ) : mod.rows.length ? (
        <Moderation rows={mod.rows} noDel={mod.noDel} />
      ) : (
        <Vide>{roll ? "Aucune journée résumée pour les chaînes affichées sur cette plage." : "Aucune sanction ni message supprimé sur cette période."}</Vide>
      )}
    </Bloc>
  )
}

const PART_METHOD = "Rapporte l’activité du chat à la taille de l’audience, pour comparer des chaînes de tailles différentes. Calculé uniquement pendant les lives. Les très grosses chaînes ont presque toujours un taux plus bas (mode lent, chat qui défile trop vite pour suivre). « Actifs de la période ÷ viewers moyens » peut dépasser 100 %, surtout sur plusieurs jours."
const BRAND_METHOD = "Compare le chat d’une même chaîne quand le stream est déclaré « contenu de marque » (sponsorisé) et quand il ne l’est pas. Calculé sur les minutes où le chat a écrit."

/** L'onglet entier : les trois tableaux, dans l'ordre où la Vue d'ensemble les montrait. */
export function Participation({ d }: { d: ChatData }) {
  const period = usePeriodInfo()
  const rollKey = period?.key && ROLLUP_SPAN[period.key] ? period.key : undefined
  const todayD = dayKey(Date.now())
  const rollPart = useRollupPart(rollKey, d.part ? d.list : undefined, todayD)
  const rollMod = useRollupMod(rollKey, todayD)
  // hors des fenêtres rollup, ou tant que la base n'a pas répondu : on garde le détail brut (undefined = pas encore)
  const partRows = rollKey && rollPart !== null ? rollPart?.rows : d.part
  const partRange = rollKey && rollPart ? covered(rollPart) : ""
  return (
    <>
      {!d.all && d.ch && <p className="pi-hors">Ces tableaux comparent toutes les chaînes affichées, pas seulement {d.ch.c}.</p>}
      <Bloc
        titre="Participation du chat pendant les lives" icone="gens"
        note={partRange.trim() || undefined}
        limite={partRows?.some((r) => r.limited)}
        methode={partRows?.length ? PART_METHOD : undefined}
        partage={partRows?.length ? <ShareButton className="pi-btn pi-clair" title="Participation du chat pendant les lives" kpis={[ { label: "Chaînes analysées", value: String(partRows.length) }, { label: "Viewers moyens", value: fmt(partRows.reduce((a, r) => a + r.avgV, 0) / partRows.length) } ]} /> : undefined}
      >
        {d.part === null ? <Vide>{API_NOTE} pour relever les viewers et la participation du chat.</Vide>
          : !partRows ? <Lecture>Lecture des résumés quotidiens…</Lecture>
          : partRows.length ? <Participations rows={partRows} />
          : <Vide>Il faut au moins 10 minutes de live d’une chaîne suivie sur la période.</Vide>}
      </Bloc>

      {d.brand && (
        <Bloc
          titre="Avec ou sans pub déclarée" icone="annonce" couvert={d.brandWide ? undefined : "pres"}
          note={d.brand.length && d.brandWide ? "Rien à comparer sur aujourd’hui : calculé sur tout le détail gardé." : undefined}
          methode={d.brand.length ? BRAND_METHOD : undefined}
          partage={<ShareButton className="pi-btn pi-clair" title="Avec ou sans pub déclarée" kpis={[ { label: "Chaînes analysées", value: String(d.brand.length) }, { label: "Écarts pub", value: `${d.brand.length === 0 ? "-" : d.brand.map(r => r.with.msgK - r.without.msgK).filter(d => d !== 0).length}/${d.brand.length}` } ]} />}
        >
          {d.brand.length ? <Pub rows={d.brand} /> : <Vide>{nb("Pas encore de chaîne avec des lives à la fois avec et sans « contenu de marque » : la comparaison apparaît dès qu’une chaîne a eu les deux, avec au moins 15 minutes de chat de chaque côté.")}</Vide>}
        </Bloc>
      )}

      <ModerationBloc raw={d.mod} roll={rollMod} channels={d.list} detailOnly={!!rollKey && rollMod === null && !!period?.rollups} />
    </>
  )
}
