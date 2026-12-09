// Chat → onglet « Participation » : participation du chat pendant les lives, avec ou sans pub déclarée, modération du chat.
// Ces trois tableaux étaient dans la Vue d'ensemble (annotations de l'atelier du 09/12, IDEES.md A1) : déplacés tels quels, aucun calcul
// changé. Données brutes : partData, brandOf et modData dans legacy.js, passées par l'événement legacy:chat ; fenêtres 7 jours,
// 30 jours et Tout : résumés quotidiens lus ici (window.channelParticipation, participationRange, periodReach, channelModeration).
import { useEffect, useState } from "react"
import { ChannelCell, DataTable, Delta, Empty, Section, heat, type Col } from "@/components/overview/parts"
import { LoadingState } from "@/components/ui/state"
import { ShareButton } from "@/components/share"
import { fmt, fmt1, pct } from "@/lib/format"
import { moderationRange, moderationRows } from "@/lib/moderation"
import { ROLLUP_SPAN, addDays, daysBetween, memo, once } from "@/lib/rollup-memo"
import { readByLots } from "@/lib/reach"
import { dayKey } from "@/lib/time"
import { usePeriodInfo, type BrandRow, type ChannelModeration, type ChatData, type ModRow, type PartRow, type Who } from "@/legacy/bridge"

const maxOf = <T,>(a: T[], f: (x: T) => number | null) => Math.max(0, ...a.map((x) => f(x) ?? 0)) || 1
const nf = (x: number | null, f: (n: number) => string) => (x != null && isFinite(x) ? f(x) : "—")

function Participation({ rows }: { rows: PartRow[] }) {
  const mP = maxOf(rows, (r) => r.perMin), mK = maxOf(rows, (r) => r.msgK), mI = maxOf(rows, (r) => r.inter)
  const cols: Col<PartRow>[] = [
    { head: "Chaîne", left: true, cell: (r) => <ChannelCell who={r} limited={r.limited} /> },
    { head: "Viewers moyens en live", cell: (r) => fmt(r.avgV) },
    { head: "Écrivent chaque minute", title: "Viewers actifs différents par minute ÷ viewers", cell: (r) => pct(r.perMin), style: (r) => heat((r.perMin / mP) * 0.4) },
    { head: "Msg/min pour 1 000 viewers", cell: (r) => fmt1(r.msgK), style: (r) => heat((r.msgK / mK) * 0.4) },
    { head: "Actifs de la période ÷ viewers moyens", title: "Tous ceux qui ont écrit sur la période, comparés au nombre moyen de viewers à un instant", cell: (r) => pct(r.uniq) },
    { head: "Réactions", cell: (r) => pct(r.react) },
    { head: "Interactions", cell: (r) => pct(r.inter), style: (r) => (r.inter != null ? heat((r.inter / mI) * 0.4) : undefined) },
  ]
  return <DataTable limit={10} cols={cols} rows={rows} rowKey={(r) => r.c} />
}

function Brand({ rows }: { rows: BrandRow[] }) {
  const cols: Col<BrandRow>[] = [
    { head: "Chaîne", left: true, cell: (r) => <ChannelCell who={r} link={false} /> },
    { head: "Msg/min pour 1 000 viewers, avec pub", cell: (r) => fmt1(r.with.msgK) },
    { head: "Sans pub", cell: (r) => fmt1(r.without.msgK) },
    { head: "Écart", cell: (r) => <Delta after={r.with.msgK} before={r.without.msgK} /> },
    { head: "Écrivent chaque minute, avec pub", cell: (r) => pct(r.with.perMin) },
    { head: "Sans pub", key: "sans-pub-ecrivent", cell: (r) => pct(r.without.perMin) },
  ]
  return <DataTable limit={10} cols={cols} rows={rows} rowKey={(r) => r.c} />
}

function Moderation({ rows, noDel }: { rows: ModRow[]; noDel: boolean }) {
  const mR = maxOf(rows, (r) => r.rate), mD = maxOf(rows, (r) => r.drate)
  const cols: Col<ModRow>[] = [
    { head: "Chaîne", left: true, cell: (r) => <ChannelCell who={r} limited={r.limited} /> },
    { head: "Bans", cell: (r) => nf(r.ban, fmt) },
    { head: "Timeouts", cell: (r) => nf(r.to, fmt) },
    { head: "Messages supprimés", title: "Messages supprimés un par un par un modérateur ou un bot", cell: (r) => (noDel ? "—" : nf(r.del, fmt)) },
    { head: "Chat vidé", title: "Chat entièrement vidé par un modérateur (/clear)", cell: (r) => nf(r.clr, fmt) },
    { head: "Sanctions / 1 000 msg", title: "(Bans + timeouts) ÷ messages, depuis le début du relevé", cell: (r) => nf(r.rate, fmt1), style: (r) => (r.rate != null ? heat((r.rate / mR) * 0.4) : undefined) },
    { head: "Supprimés / 1 000 msg", title: "Messages supprimés ÷ messages, depuis le début du relevé", cell: (r) => nf(r.drate, fmt1), style: (r) => (r.drate != null ? heat((r.drate / mD) * 0.4) : undefined) },
  ]
  return <DataTable limit={10} cols={cols} rows={rows} rowKey={(r) => r.c} />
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
  return { rows: out.sort((a, b) => b.perMin - a.perMin), from: range.from, to: range.to }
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
  useEffect(() => {
    if (!span || !todayD || !channels) return
    let live = true
    const done = (v: RollPart | null) => { if (live) setSt({ k: want, v }) }
    rollupPart(channels, todayD, span).then(done, () => done(null))
    return () => { live = false }
  }, [span, todayD, want]) // la liste des chaînes entre dans « want » : elle relance le calcul quand elle change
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
  useEffect(() => {
    if (!span || !todayD) return
    let live = true
    const done = (v: RollMod | null) => { if (live) setSt({ k: want, v }) }
    rollupMod(todayD, span).then(done, () => done(null))
    return () => { live = false }
  }, [span, todayD, want])
  if (!span || !todayD) return null
  return st?.k === want ? st.v : undefined
}

const MOD_METHOD = "Compté à partir des annonces de Twitch dans le chat, quel que soit l'auteur (modérateur, bot ou AutoMod). Un message bloqué par AutoMod avant d'être affiché n'est pas annoncé, donc pas compté. Ni les pseudos, ni le modérateur, ni le texte des messages supprimés ne sont gardés. Les rapports aux messages ne sont calculés qu'à partir de 200 messages, et seulement depuis le début du relevé (collecteur 1.6 pour les sanctions, 1.6.1 pour les messages supprimés), pour ne pas les diluer avec les jours d'avant."

/**
 * « Modération du chat ». « roll » : undefined pendant la lecture des résumés quotidiens, null sur le détail brut (« Aujourd'hui »,
 * pas de base ou base pas à jour). « detailOnly » : une période longue est demandée à une base qui n'a pas ce résumé, on le dit.
 */
function ModerationBlock({ raw, roll, channels, detailOnly }: { raw: ChatData["mod"]; roll: RollMod | null | undefined; channels: Who[]; detailOnly: boolean }) {
  const mod = roll ? moderationRows(roll.read, channels) : roll === null ? raw : undefined
  const scope = roll ? roll.range : detailOnly ? "Faute de résumé quotidien de la modération, ces chiffres viennent des relevés détaillés, gardés quelques jours : ils peuvent ne pas couvrir toute la période. " : ""
  const sum = (f: (r: ModRow) => number | null) => mod?.rows.reduce((a, r) => a + (f(r) ?? 0), 0) ?? 0
  // la plage couverte change la lecture des chiffres : visible ; la méthode passe dans le « ⓘ »
  return (
    <Section
      title="Modération du chat"
      note={scope.trim() || undefined}
      hint={mod?.rows.length ? MOD_METHOD : undefined}
      action={roll === undefined ? undefined : <ShareButton title="Modération du chat" kpis={[ { label: "Chaînes analysées", value: String(mod?.rows.length ?? 0) }, { label: "Total Bans", value: fmt(sum((r) => r.ban)) }, { label: "Total Timeouts", value: fmt(sum((r) => r.to)) }, ...(roll ? [{ label: "Journées", value: `du ${roll.read.from} au ${roll.read.to}, aujourd'hui exclu` }] : []) ]} />}
    >
      {roll === undefined ? (
        <LoadingState title="Lecture des résumés quotidiens…" />
      ) : !mod ? (
        <Empty>Bans, timeouts et messages supprimés relevés à partir du collecteur 1.6 : ils apparaîtront ici dès la première sanction.</Empty>
      ) : mod.rows.length ? (
        <Moderation rows={mod.rows} noDel={mod.noDel} />
      ) : (
        <Empty>{roll ? "Aucune journée résumée pour les chaînes affichées sur cette plage." : "Aucune sanction ni message supprimé sur cette période."}</Empty>
      )}
    </Section>
  )
}

const PART_METHOD = "Rapporte l'activité du chat à la taille de l'audience, pour comparer des chaînes de tailles différentes. Calculé uniquement pendant les lives. Les très grosses chaînes ont presque toujours un taux plus bas (mode lent, chat qui défile trop vite pour suivre). « Actifs de la période ÷ viewers moyens » peut dépasser 100 %, surtout sur plusieurs jours."
const BRAND_METHOD = "Compare le chat d'une même chaîne quand le stream est déclaré « contenu de marque » (sponsorisé) et quand il ne l'est pas. Calculé sur les minutes où le chat a écrit."

/** L'onglet entier : les trois tableaux, dans l'ordre où la Vue d'ensemble les montrait. Toujours sur toutes les chaînes affichées. */
export function ParticipationTab({ d, api }: { d: ChatData; /** sans API Twitch : ni viewers ni participation */ api: string }) {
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
      {!d.all && d.ch && (
        <p className="mb-5 text-xs text-dusk">Ces tableaux comparent toutes les chaînes affichées, pas seulement {d.ch.c}.</p>
      )}
      {d.part === null ? (
        <Section title="Participation du chat pendant les lives">
          <Empty>{api} pour relever les viewers et la participation du chat.</Empty>
        </Section>
      ) : partRows && (
        <Section
          title="Participation du chat pendant les lives"
          note={partRange.trim() || undefined}
          hint={partRows.length ? PART_METHOD : undefined}
          action={partRows.length ? <ShareButton title="Participation du chat pendant les lives" kpis={[ { label: "Chaînes analysées", value: String(partRows.length) }, { label: "Viewers moyens", value: fmt(partRows.reduce((a, r) => a + r.avgV, 0) / partRows.length) } ]} /> : undefined}
        >
          {partRows.length ? <Participation rows={partRows} /> : <Empty>Il faut au moins 10 minutes de live d'une chaîne suivie sur la période.</Empty>}
        </Section>
      )}

      {d.brand && (
        <Section
          title="Avec ou sans pub déclarée"
          note={d.brand.length && d.brandWide ? "Rien à comparer sur aujourd'hui : calculé sur tout le détail gardé." : undefined}
          hint={d.brand.length ? BRAND_METHOD : undefined}
          action={<ShareButton title="Avec ou sans pub déclarée" kpis={[ { label: "Chaînes analysées", value: String(d.brand.length) }, { label: "Écarts pub", value: `${d.brand.length === 0 ? "-" : d.brand.map(r => r.with.msgK - r.without.msgK).filter(d => d !== 0).length}/${d.brand.length}` } ]} />}
        >
          {d.brand.length ? <Brand rows={d.brand} /> : <Empty>Pas encore de chaîne avec des lives à la fois avec et sans « contenu de marque » : la comparaison apparaît dès qu'une chaîne a eu les deux, avec au moins 15 minutes de chat de chaque côté.</Empty>}
        </Section>
      )}

      <ModerationBlock raw={d.mod} roll={rollMod} channels={d.list} detailOnly={!!rollKey && rollMod === null && !!period?.rollups} />
    </>
  )
}
