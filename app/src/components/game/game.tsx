// Onglet « Par jeu », en React. Les chiffres viennent de l'ancien code (événement legacy:game).
// Phase 1 « Deep Space » (DESIGN.md §5) : en tête, trois indicateurs en Bento (n° 1 en audience, n° 1 en engagement du chat, meilleur
// gain de viewers après un changement de jeu), chacun sous la teinte de sa source ; puis trois onglets à lien direct (?jeu=…), tous
// montés : Classement (podium des trois premières catégories, recherche, Top 10 puis « Afficher les N autres »), Changements de jeu
// (Top 10 de même), Chevauchement (la matrice existante). Aucun calcul changé, aucun seuil nouveau : le n° 1 en engagement est cherché
// parmi les 8 jeux qui ont le plus de viewers actifs, la même limite que la matrice de l'ancien code (renderGame, « top »).
import { useEffect, useState } from "react"
import { Search } from "lucide-react"
import { ChannelAvatar } from "@/components/channel-avatar"
import { Cluster, SUB } from "@/components/overview/activity"
import { DataTable, Delta, Empty, Pending, Section, heat, muted, panel, type Col } from "@/components/overview/parts"
import { Matrix } from "@/components/shared/matrix"
import { regionOf, scrollUnderHeader } from "@/components/shared/jump-nav"
import { Hint } from "@/components/ui/hint"
import { PageTabs, selectPageTab } from "@/components/ui/page-tabs"
import { StatCard } from "@/components/ui/stat-card"
import { fmt, fmt1, signedPct } from "@/lib/format"
import { cn } from "@/lib/utils"
import { onGotoPart, useGameData, type GameData } from "@/legacy/bridge"
import { GAME_TABS } from "./tabs-param"

type GameRow = GameData["games"][number]
type SwitchGame = GameData["switchGames"][number]

/** Limite de la matrice dans l'ancien code (renderGame : les 8 jeux qui ont le plus de viewers actifs). Reprise, pas inventée. */
const TOP_MATRIX = 8
/** Lignes visibles avant « Afficher les N autres » (Top 10 retenu à l'atelier, IDEES.md A1). */
const TOP = 10

/** Sans accents ni majuscules : « Pokémon » se trouve en tapant « poke ». */
const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()

const withHint = (label: string, hint: string) => (
  <span className="inline-flex items-center gap-1.5">{label}<Hint label={label}>{hint}</Hint></span>
)

function AvatarStack({ list, max = 5 }: { list: GameRow["chans"]; max?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="flex -space-x-1.5">
        {list.slice(0, max).map((c) => <span key={c.c} title={c.c}><ChannelAvatar {...c} /></span>)}
        {list.length > max && <span className="z-10 grid size-5 place-items-center rounded-full bg-accent font-sans text-[9px] font-semibold text-muted-foreground ring-[1.5px] ring-background">+{list.length - max}</span>}
      </span>
      <span className="min-w-5 text-right">{list.length}</span>
    </span>
  )
}

/** Valeur textuelle (nom de jeu) dans une Stat Card : elle passe à la ligne au lieu de déborder. */
const NAME = "[&_[data-slot=stat-card-value]]:shrink [&_[data-slot=stat-card-value]]:whitespace-normal [&_[data-slot=stat-card-value]]:[overflow-wrap:anywhere] [&_[data-slot=stat-card-value]]:text-balance"

/** Les trois indicateurs de tête, chacun sous sa source (DESIGN.md §8 : une source, une teinte, nommée par le libellé). */
function Bento({ d }: { d: GameData }) {
  const first = d.games.find((g) => g.users > 0)
  const engaged = d.games.filter((g) => g.users > 0).slice(0, TOP_MATRIX).filter((g) => g.perUser != null)
    .reduce<GameRow | null>((b, g) => (!b || g.perUser! > b.perUser! ? g : b), null)
  const gain = d.switchGames.filter((s) => s.dv != null).reduce<SwitchGame | null>((b, s) => (!b || s.dv! > b.dv! ? s : b), null)
  const cell = cn(SUB, NAME)
  return (
    <div role="region" aria-label="Indicateurs des catégories" className={cn(panel, "flex flex-wrap overflow-hidden")}>
      <Cluster head="Audience · viewers actifs" tone="chat" className="flex-[1_1_16rem]">
        <StatCard variant="plain" className={cell} label="N° 1 en audience" value={first?.g ?? "—"} hint={first ? `${fmt(first.users)} viewers actifs` : "pas encore de viewer actif"} />
      </Cluster>
      <Cluster head="Engagement · messages" tone="msg" className="flex-[1_1_16rem]">
        <StatCard
          variant="plain"
          className={cell}
          label={withHint("N° 1 en engagement du chat", `Messages par viewer actif, parmi les ${TOP_MATRIX} jeux qui ont le plus de viewers actifs : un jeu suivi par trois personnes très bavardes ne passe pas devant.`)}
          value={engaged?.g ?? "—"}
          hint={engaged ? `${fmt1(engaged.perUser!)} msg par viewer actif` : "pas encore de message"}
        />
      </Cluster>
      <Cluster head="Changement de jeu · viewers Twitch" tone="twitch" className="flex-[1_1_16rem]">
        <StatCard
          variant="plain"
          className={cell}
          label={withHint("Meilleur gain de viewers", "Effet médian sur les viewers quand une chaîne passe sur ce jeu : 20 minutes après le changement comparées aux 20 minutes avant. Fiable à partir de quelques dizaines de passages.")}
          value={gain?.g ?? "—"}
          // le nombre de passages change la lecture du gain : il reste visible
          hint={gain ? `${signedPct(gain.dv!)} (médiane), sur ${fmt(gain.n)} passage${gain.n > 1 ? "s" : ""}` : "pas encore de changement mesuré"}
        />
      </Cluster>
    </div>
  )
}

/** Les trois premières catégories en audience, en podium : la 1re au centre, la plus haute. */
function Podium({ rows }: { rows: GameRow[] }) {
  const steps = [{ i: 1, h: "h-12" }, { i: 0, h: "h-20" }, { i: 2, h: "h-8" }]
  return (
    <ol aria-label="Podium des catégories (viewers actifs)" className={cn(panel, "mb-4 grid grid-cols-3 items-end gap-2 px-3 pt-4 sm:gap-4 sm:px-6")}>
      {steps.map(({ i, h }) => {
        const g = rows[i]
        return (
          <li key={g.g} value={i + 1} className="flex min-w-0 flex-col items-center text-center">
            <span className="line-clamp-2 max-w-full text-[13px] leading-snug font-semibold [overflow-wrap:anywhere] sm:text-[14px]" title={g.g}>{g.g}</span>
            <span className="mt-0.5 text-xs text-muted-foreground tabular-nums">{fmt(g.users)} viewers actifs</span>
            <span aria-hidden className="mt-1.5 flex -space-x-1.5">{g.chans.slice(0, 4).map((c) => <ChannelAvatar key={c.c} {...c} />)}</span>
            {/* la 1re marche : remplissage indigo avec liseré cyan (l'indigo ne marque jamais seul) ; les autres neutres */}
            <span aria-hidden className={cn("mt-2 grid w-full place-items-center rounded-t-lg border border-b-0 text-lg font-semibold tabular-nums", h,
              i === 0 ? "border-accent-cyan/60 bg-accent-indigo/50 text-white" : "border-white/10 bg-white/[.04] text-muted-foreground")}>{i + 1}</span>
          </li>
        )
      })}
    </ol>
  )
}

function Games({ rows }: { rows: GameRow[] }) {
  const mx = Math.max(1, ...rows.map((r) => r.users))
  const cols: Col<GameRow>[] = [
    { head: "Jeu / catégorie", left: true, cell: (r) => <span className="block max-w-[280px] truncate font-medium" title={r.g}>{r.g}</span> },
    { head: "Chaînes", list: "wide", cell: (r) => <AvatarStack list={r.chans} /> },
    { head: "Temps de stream", cell: (r) => r.air },
    { head: "Viewers moyens", cell: (r) => (r.avgV != null ? fmt(r.avgV) : "—") },
    // barre sous la valeur : la part du n° 1 (même repère que les autres tableaux)
    { head: "Viewers actifs", cell: (r) => fmt(r.users), style: (r) => heat((r.users / mx) * 0.4) },
    { head: "Messages", cell: (r) => fmt(r.msgs) },
    { head: "Msg / viewer actif", cell: (r) => (r.perUser != null ? fmt1(r.perUser) : "—") },
  ]
  return <DataTable narrowList cols={cols} rows={rows} rowKey={(r) => r.g} limit={TOP} noun={["catégorie", "catégories"]} />
}

function Ranking({ d }: { d: GameData }) {
  const [q, setQ] = useState("")
  if (!d.games.length) return <Empty>Pas encore de données sur cette période. Lance l'écoute pendant que les chaînes sont en live.</Empty>
  const f = fold(q.trim())
  const rows = f ? d.games.filter((g) => fold(g.g).includes(f)) : d.games
  const search = d.games.length > TOP + 1 && (
    <label className="relative block w-full sm:w-64">
      <span className="sr-only">Chercher un jeu</span>
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher un jeu"
        className="h-12 w-full rounded-lg border border-glass-edge bg-(--glass) pr-3 pl-8 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-9" />
    </label>
  )
  return (
    <>
      {!f && d.games.length >= 3 && <Podium rows={d.games} />}
      <Section title="Classement des catégories" hint="Rangées par viewers actifs (ceux qui écrivent dans le chat) pendant un stream du jeu. Viewers moyens et temps de stream viennent des relevés Twitch, toutes les 2 minutes." action={search || undefined} wrapAction>
        {rows.length ? <Games rows={rows} /> : <Empty>Aucun jeu ne correspond à « {q.trim()} ».</Empty>}
      </Section>
    </>
  )
}

function Switches({ rows }: { rows: SwitchGame[] }) {
  const eff = (x: number | null) => (x == null ? muted("—") : <Delta after={1 + x} before={1} />)
  const cols: Col<SwitchGame>[] = [
    { head: "Nouveau jeu", left: true, cell: (r) => <span className="block max-w-[320px] truncate font-medium" title={r.g}>{r.g}</span> },
    { head: "Passages", cell: (r) => fmt(r.n) },
    { head: "Effet médian sur les viewers", cell: (r) => eff(r.dv) },
    { head: "Effet médian sur le chat", cell: (r) => eff(r.dm) },
  ]
  return <DataTable narrowList cols={cols} rows={rows} rowKey={(r) => r.g} limit={TOP} noun={["jeu", "jeux"]} />
}

const SWITCHES_TITLE = "Quand une chaîne passe sur ce jeu"

export function Game() {
  const d = useGameData()
  const ready = !!d?.hasApi
  // lien venu d'une autre page (Par chaîne) : data-goto="game" data-part="switches" ouvre l'onglet des changements de jeu
  useEffect(() => {
    if (!ready) return
    return onGotoPart((part) => {
      if (part !== "switches") return
      selectPageTab(GAME_TABS, "changements")
      requestAnimationFrame(() => { const r = regionOf(SWITCHES_TITLE); if (r) scrollUnderHeader(r, false) })
    })
  }, [ready])
  if (!d) return <Pending />
  if (!d.hasApi)
    return (
      <div className="animate-in fade-in-0 slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
        <Empty>
          Cet onglet a besoin de l'API Twitch pour savoir à quel jeu joue chaque chaîne.{" "}
          <a href="#" data-goto="settings" className="text-primary-soft underline underline-offset-2">Configurer</a>
        </Empty>
      </div>
    )
  return (
    <div className="animate-in fade-in-0 slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
      <Bento d={d} />
      <PageTabs param={GAME_TABS} label="Sections de Par jeu" className="mt-7" tabs={[
        { id: "classement", label: "Classement", content: <Ranking d={d} /> },
        {
          id: "changements", label: "Changements", content: (
            <Section title={SWITCHES_TITLE}
              hint="Compare les 20 minutes après le changement aux 20 minutes avant (moins si le live a commencé ou s'est arrêté entre-temps), toutes chaînes suivies confondues."
              note={d.switchGames.length ? "Effets médians : fiables à partir de quelques dizaines de passages." : undefined}>
              {d.switchGames.length ? <Switches rows={d.switchGames} /> : <Empty>Aucun changement de jeu repéré sur cette période.</Empty>}
            </Section>
          ),
        },
        {
          id: "chevauchement", label: "Chevauchement", content: (
            <Section title="Chevauchement entre jeux"
              hint="% des viewers actifs d'un jeu (toutes chaînes confondues) qu'on a aussi vus écrire pendant un stream de l'autre jeu."
              note={d.matrix ? `Limité aux ${TOP_MATRIX} jeux qui ont le plus de viewers actifs.` : undefined}>
              <Matrix data={d.matrix} label="Viewers actifs de" />
            </Section>
          ),
        },
      ]} />
    </div>
  )
}
