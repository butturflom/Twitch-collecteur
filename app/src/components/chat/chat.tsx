// Onglet « Chat », en React. Les chiffres viennent de l'ancien code (événement legacy:chat).
// Phase 1 « Deep Space » (DESIGN.md §5) : en tête, la chaîne choisie (recherche, « Toutes les chaînes » par défaut) et un seul bloc
// d'indicateurs en Bento (volume analysé, les quatre tonalités, la répartition des types de messages) ; puis trois onglets à lien direct
// (?chat=…), tous montés : Ambiance (courbes, emotes, mots), Comparaison (tableaux par chaîne), Participation (participation du chat,
// pub déclarée, modération : venus de la Vue d'ensemble). Notes de méthode dans des « ⓘ ». Emotes en texte seulement (aucune image
// tierce, IDEES.md A1). Aucun calcul changé, aucun seuil nouveau.
import { type CSSProperties } from "react"
import { ChannelAvatar } from "@/components/channel-avatar"
import { ChannelSwitcher } from "@/components/channel/channel-switcher"
import { LineChart } from "@/components/charts/line-chart"
import { LangBadge } from "@/components/lang-badge"
import { Cluster, MAIN, MAIN_PAIR, SUB } from "@/components/overview/activity"
import { ChannelCell, DataTable, Empty, MeterList, Section, heat, panel, type Col, Pending } from "@/components/overview/parts"
import { API_NOTE, ClipLink, KindBar, Two } from "@/components/shared/blocks"
import { Hint } from "@/components/ui/hint"
import { LiveBadge, OfflineBadge } from "@/components/ui/live-badge"
import { PageTabs } from "@/components/ui/page-tabs"
import { StatCard } from "@/components/ui/stat-card"
import { fmt, pct } from "@/lib/format"
import { cn } from "@/lib/utils"
import { useChatData, type ChatData } from "@/legacy/bridge"
import { ParticipationTab } from "./participation"
import { CHAT_TABS } from "./tabs-param"

type KindRow = NonNullable<ChatData["kindRows"]>[number]
type MoodRow = NonNullable<ChatData["moodRows"]>[number]
const maxOf = <T,>(a: T[], f: (x: T) => number) => Math.max(0, ...a.map(f)) || 1

/** Libellé d'un indicateur avec sa définition dans un « ⓘ » (clic, toucher, clavier). */
const withHint = (label: string, hint: string) => (
  <span className="inline-flex items-center gap-1.5">{label}<Hint label={label}>{hint}</Hint></span>
)

function KindTable({ rows }: { rows: KindRow[] }) {
  const defs: [string, string, (r: KindRow) => number][] = [
    ["Réactions", "", (r) => r.react], ["dont vagues", "", (r) => r.wave], ["Interactions", "", (r) => r.inter],
    ["→ streamer", "Questions, tutoiement, @ ou réponse au streamer", (r) => r.ad], ["Entre viewers", "Réponses et @ entre viewers", (r) => r.co],
    ["Commentaires", "4 mots ou plus", (r) => r.cm], ["Courts", "« oui », « jsp », sans signal clair", (r) => r.ct],
  ]
  const cols: Col<KindRow>[] = [
    { head: "Chaîne", left: true, cell: (r) => <span className="flex"><ChannelCell who={r} /></span> },
    { head: "Messages triés", cell: (r) => fmt(r.n) },
    ...defs.map(([head, title, f]) => { const mx = maxOf(rows, f); return { head, title: title || undefined, cell: (r: KindRow) => pct(f(r)), style: (r: KindRow) => heat((f(r) / mx) * 0.4) } }),
  ]
  return <DataTable narrowList cols={cols} rows={rows} rowKey={(r) => r.c} />
}

function MoodTable({ rows, labels }: { rows: MoodRow[]; labels: string[] }) {
  const cols: Col<MoodRow>[] = [
    { head: "Chaîne", left: true, cell: (r) => <span className="flex"><ChannelCell who={r} /></span> },
    { head: "Messages", cell: (r) => fmt(r.n) },
    ...labels.map((head, i) => { const mx = maxOf(rows, (r) => r.moods[i]); return { head, cell: (r: MoodRow) => pct(r.moods[i]), style: (r: MoodRow) => heat((r.moods[i] / mx) * 0.4) } }),
    { head: "Emote n°1", left: true, cell: (r) => <span className="block max-w-[140px] truncate">{r.emote || "—"}</span> },
  ]
  return <DataTable phoneList unranked cols={cols} rows={rows} rowKey={(r) => r.c} />
}

/** Les 3 emotes les plus utilisées, en podium : la 1re au centre, la plus haute. Noms seulement (aucune image chargée). */
function Podium({ rows }: { rows: ChatData["emotes"] }) {
  const steps = [{ i: 1, h: "h-12" }, { i: 0, h: "h-20" }, { i: 2, h: "h-8" }]
  return (
    <ol className="grid grid-cols-3 items-end gap-2 px-4 pt-4">
      {steps.map(({ i, h }) => {
        const e = rows[i]
        return (
          <li key={e.k} value={i + 1} className="flex min-w-0 flex-col items-center text-center">
            <span className="max-w-full truncate text-[13.5px] font-semibold" title={e.k}>{e.k}</span>
            <span className="text-xs text-muted-foreground tabular-nums">{fmt(e.v)}</span>
            {e.share != null && <span className="text-[11px] text-dusk tabular-nums">{pct(e.share)} des msg</span>}
            {/* la 1re marche : remplissage indigo avec liseré cyan (l'indigo ne marque jamais seul) ; les autres neutres */}
            <span aria-hidden className={cn("mt-2 grid w-full place-items-center rounded-t-lg border border-b-0 text-lg font-semibold tabular-nums", h,
              i === 0 ? "border-accent-cyan/60 bg-accent-indigo/50 text-white" : "border-white/10 bg-white/[.04] text-muted-foreground")}>{i + 1}</span>
          </li>
        )
      })}
    </ol>
  )
}

function Emotes({ rows }: { rows: ChatData["emotes"] }) {
  const podium = rows.length >= 3, rest = podium ? rows.slice(3) : rows
  return (
    <div className={cn(panel, "overflow-hidden")}>
      {podium && <Podium rows={rows} />}
      {rest.length > 0 && (
        <div className={cn("px-4 py-2", podium && "border-t border-nebula-border")}>
          <MeterList ranked byWidth start={podium ? 4 : 1} max={rows[0].v} rows={rest.map((e) => ({ key: e.k, v: e.v, label: e.k, right: <>{fmt(e.v)}{e.share != null && <> · {pct(e.share)} des msg</>}</> }))} />
        </div>
      )}
    </div>
  )
}

/** En tête : la chaîne choisie (ou toutes) et le choix par recherche. Le choix passe par data-chat, lu par l'ancien code. */
function Head({ d, sel }: { d: ChatData; sel: string }) {
  const ch = d.ch
  return (
    <div role="region" aria-label={ch ? `Chat de ${ch.c}` : "Chat de toutes les chaînes"} className={cn(panel, "relative flex flex-wrap items-center gap-x-4 gap-y-3 overflow-hidden p-4")}
      style={ch ? ({ "--c": ch.color } as CSSProperties) : undefined}>
      {ch && <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-(--c) to-transparent to-70%" />}
      {ch ? (
        <ChannelAvatar {...ch} size={44} className="relative" />
      ) : (
        <span aria-hidden className="flex shrink-0 -space-x-2.5">{d.list.slice(0, 3).map((x) => <ChannelAvatar key={x.c} {...x} size={32} />)}</span>
      )}
      <div className="relative min-w-0 flex-1 basis-48">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[19px] leading-tight font-semibold tracking-[-0.02em] [overflow-wrap:anywhere]">{ch ? ch.c : "Toutes les chaînes"}</h2>
          {ch && <LangBadge langs={ch.langs} />}
          {ch && (ch.live === true ? <LiveBadge /> : ch.live === false ? <OfflineBadge /> : null)}
        </div>
        <p className="mt-0.5 truncate text-[13px] text-muted-foreground tabular-nums">
          {ch ? (ch.live === true && ch.game ? ch.game : "Chat de la chaîne sur la période") : `${fmt(d.list.length)} chaîne${d.list.length > 1 ? "s" : ""} affichée${d.list.length > 1 ? "s" : ""}, chats réunis`}
        </p>
      </div>
      <ChannelSwitcher list={d.list} current={sel} attr="data-chat" withAll className="relative w-full sm:w-auto" />
    </div>
  )
}

/** Les indicateurs en tête, en un seul bloc : le volume analysé et les tonalités, puis la répartition des types de messages. */
function Bento({ d }: { d: ChatData }) {
  const k = d.kinds
  return (
    <div role="region" aria-label="Indicateurs du chat" className={cn(panel, "mt-4 flex flex-wrap overflow-hidden")}>
      <Cluster head="Ambiance · messages analysés" tone="msg" className="flex-[3_1_32rem]">
        <StatCard
          variant="plain"
          className={cn(MAIN, MAIN_PAIR)}
          label={withHint("Messages analysés", "Messages dont le texte a été lu pour l'ambiance, les emotes et les mots, puis jeté : le texte n'est jamais gardé, seuls les comptes le sont.")}
          value={fmt(d.n)}
          hint={d.all ? "toutes les chaînes affichées" : "sur la période"}
        />
        {d.moods.map((m) => (
          <StatCard key={m.key} variant="plain" className={SUB} label={m.label === "Questions" ? "Questions" : `« ${m.label} »`} value={pct(m.share)} hint="des messages analysés" />
        ))}
      </Cluster>
      <Cluster head="Types de messages · messages triés" tone="msg" className="flex-[2_1_24rem]">
        {k ? (
          <>
            <StatCard variant="plain" className={SUB} label="Réactions" value={pct(k.react)} hint={`dont ${pct(k.wave)} en vagues`} />
            <StatCard
              variant="plain"
              className={SUB}
              label={withHint("Interactions", "Messages adressés à quelqu'un. Les viewers taguent rarement le streamer : une question ou un tutoiement compte comme « vers le streamer ».")}
              value={pct(k.inter)}
              hint={`${pct(k.ad)} vers le streamer · ${pct(k.co)} entre viewers`}
            />
            <StatCard variant="plain" className={SUB} label={withHint("Commentaires", "4 mots ou plus, sans s'adresser à quelqu'un.")} value={pct(k.cm)} hint={`sur ${fmt(k.n)} messages triés`} />
            <div data-slot="stat-card" className="basis-full !flex-[1_1_100%] px-4 pt-2 pb-3.5 sm:px-[18px]">
              <KindBar parts={k.parts} />
            </div>
          </>
        ) : (
          <div data-slot="stat-card" className="basis-full !flex-[1_1_100%] px-4 py-3 text-[13px] text-muted-foreground sm:px-[18px]">
            Le tri des messages démarre avec le collecteur 1.1 : les premiers chiffres arrivent quelques minutes après sa mise à jour.
          </div>
        )}
      </Cluster>
    </div>
  )
}

/** Onglet Ambiance : les deux courbes côte à côte, puis les emotes et les mots. */
function Ambiance({ d }: { d: ChatData }) {
  return (
    <>
      <Two>
        <Section title="Réactions ou interactions" hint="Part des réactions, des interactions et des commentaires parmi les messages triés, par tranches de 10 minutes.">
          {d.kindChart ? <LineChart spec={d.kindChart} label="Types de messages au fil du temps" /> : <Empty>Pas encore de messages triés sur cette période.</Empty>}
        </Section>
        <Section title="Ambiance au fil du temps" hint="Part des messages de chaque tonalité, par tranches de 10 minutes.">
          <LineChart spec={d.moodChart} label="Ambiance du chat au fil du temps" />
        </Section>
      </Two>
      <Two>
        <Section title="Emotes" hint="Emotes Twitch, 7TV, BTTV et FFZ, reconnues par leur nom. Aucune image n'est chargée depuis ces services.">
          {d.emotes.length ? <Emotes rows={d.emotes} /> : <Empty>Pas encore d'emote relevée sur cette période.</Empty>}
        </Section>
        <Section title="Mots les plus utilisés" hint="Depuis le collecteur 1.1, les emotes 7TV, BTTV et FFZ ne comptent plus comme des mots. Les jours d'avant peuvent encore en contenir.">
          {d.words.length ? (
            <div className={cn(panel, "px-4 py-2")}>
              <MeterList ranked byWidth rows={d.words.map((w) => ({ key: w.k, v: w.v, label: w.k, right: fmt(w.v) }))} />
            </div>
          ) : (
            <Empty>Pas encore de mot relevé sur cette période.</Empty>
          )}
        </Section>
      </Two>
    </>
  )
}

/** Onglet Comparaison : les types de messages et l'ambiance, chaîne par chaîne (toutes les chaînes seulement). */
function Compare({ d }: { d: ChatData }) {
  const all = <button type="button" data-chat="*" className="inline-flex min-h-10 items-center rounded-md text-[13px] font-semibold text-primary-soft hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">Voir toutes les chaînes</button>
  if (!d.all) return <Empty action={all}>La comparaison met les chaînes côte à côte : elle se lit sur « Toutes les chaînes ».</Empty>
  if (!d.kindRows && !d.moodRows) return <Empty>Il faut au moins deux chaînes avec des messages analysés sur la période pour les comparer.</Empty>
  return (
    <>
      {d.kindRows && (
        <Section title="Types de messages par chaîne" hint="Chaînes avec au moins 20 messages triés, de la plus « conversation » à la plus « réaction ». La case la plus foncée d'une colonne est la chaîne où ce type pèse le plus.">
          <KindTable rows={d.kindRows} />
        </Section>
      )}
      {d.moodRows && (
        <Section title="Ambiance par chaîne" hint="La case la plus foncée d'une colonne est la chaîne où cette tonalité pèse le plus.">
          <MoodTable rows={d.moodRows} labels={d.moods.map((m) => m.label)} />
        </Section>
      )}
    </>
  )
}

export function Chat() {
  const d = useChatData()
  if (!d) return <Pending />
  const sel = d.all ? "*" : d.ch!.c
  return (
    <div className="animate-in fade-in-0 slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
      <Head d={d} sel={sel} />
      <Bento d={d} />
      {!d.n && <div className="mt-3"><Empty>Pas encore de messages analysés sur cette période : l'analyse du texte démarre avec le collecteur 1.1.</Empty></div>}

      <PageTabs param={CHAT_TABS} label="Sections du chat" className="mt-7" tabs={[
        { id: "ambiance", label: "Ambiance", content: <Ambiance d={d} /> },
        { id: "comparaison", label: "Comparaison", content: <Compare d={d} /> },
        { id: "participation", label: "Participation", content: <ParticipationTab d={d} api={API_NOTE} /> },
      ]} />

      <ClipLink chan={sel} className="mt-9" />
    </div>
  )
}
