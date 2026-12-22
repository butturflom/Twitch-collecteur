// Onglet « Audiences » (il remplace « Chevauchement » et « Flux »). Les chiffres viennent de l'ancien code (événements legacy:overlap
// et legacy:flows). Phase 1 « Deep Space » (DESIGN.md §5) : en tête, les indicateurs en Bento (comme la Vue d'ensemble et Par chaîne),
// puis trois onglets internes à lien direct (?audiences=…), tous montés : Migrations (carte en grand et liste synchronisée, chaîne par
// chaîne), En commun (filtre, paires, matrice en heatmap), Raids et parcours. Aucun bloc ni chiffre n'est retiré, seulement rangé.
import { useEffect } from "react"
import { Cluster, MAIN, MAIN_PAIR, SUB } from "@/components/overview/activity"
import { Pending, panel } from "@/components/overview/parts"
import { RaidTicker } from "@/components/overview/raid-ticker"
import { scrollUnderHeader } from "@/components/shared/jump-nav"
import { Hint } from "@/components/ui/hint"
import { PageTabs, selectPageTab } from "@/components/ui/page-tabs"
import { StatCard } from "@/components/ui/stat-card"
import { fmt, pct } from "@/lib/format"
import { cn } from "@/lib/utils"
import { onGotoPart, useFlowsData, useOverlapData, usePeriodInfo, type FlowsData, type OverlapData } from "@/legacy/bridge"
import { ROLLUP_SPAN } from "@/lib/rollup-memo"
import { useRollupPairs } from "@/lib/rollup-pairs"
import { Commun } from "./commun"
import { Note } from "./parts"
import { AUDIENCES_PARTS, AUDIENCES_TABS } from "./tabs-param"
import { Nomads, Raids, Trajets, switchNote } from "./trajets"

// un seul formateur (lib/format.ts) ; ici : une décimale dans la répartition, aucune pour le chiffre mis en avant
const pct1 = (x: number) => pct(x, "fixed1")
const pctBig = (x: number) => pct(x, "round0")

/** Va à une partie de la page (lien venu d'une autre page) : ouvre l'onglet qui la porte, puis place les onglets sous l'en-tête. */
function goTo(part: string) {
  const tab = AUDIENCES_PARTS[part]
  if (!tab) return window.scrollTo(0, 0) // « haut » : le chiffre en tête
  selectPageTab(AUDIENCES_TABS, tab)
  requestAnimationFrame(() => {
    const el = document.getElementById("aud-onglets")
    if (!el) return
    scrollUnderHeader(el, false)
    el.querySelector<HTMLElement>('[role="tab"][data-state="active"]')?.focus({ preventScroll: true })
  })
}

/** Libellé d'un indicateur avec sa définition dans un « ⓘ » (clic, toucher, clavier). */
const withHint = (label: string, hint: string) => (
  <span className="inline-flex items-center gap-1.5">{label}<Hint label={label}>{hint}</Hint></span>
)

/**
 * Le chiffre en tête : part des viewers actifs qui n'écrivent que sur une seule chaîne suivie, avec la répartition 1 / 2 / 3 chaînes
 * ou plus. Toujours sur tous les viewers actifs, sans le filtre de viewers (onglet En commun). Même rôle qu'une StatCard (data-slot),
 * pour prendre la taille de chiffre principal du Bento (MAIN).
 */
function Lead({ s, period }: { s: OverlapData["spread"]; period: string }) {
  const when = period === "today" ? "Aujourd’hui" : "Sur la période"
  const one = s.total ? s.one / s.total : 0
  const talk3 = s.talk3 ? s.talk3one / s.talk3 : null
  const dist = [
    { k: "1 seule chaîne", v: s.one, c: "bg-(--data-3)" },
    { k: "2 chaînes", v: s.two, c: "bg-(--data-2)" },
    { k: "3 chaînes ou plus", v: s.more, c: "bg-(--data-1)" },
  ]
  return (
    <div data-slot="stat-card" className={cn("flex min-w-0 flex-col gap-1 text-[0.875rem]/[1.25rem]", MAIN)}>
      <div className="flex min-w-0 items-center gap-1.5 text-[0.8125rem]/[1.25rem] text-(color:--chatcn-fg-subtle)">
        <span>N’écrivent que sur une seule de tes chaînes</span>
        <Hint label="viewers actifs sur une seule chaîne">
          Un <b className="font-semibold text-foreground">viewer actif</b> a écrit au moins un message ; les viewers silencieux ne sont pas comptés.
          Seules les chaînes suivies sont vues : quelqu’un qui écrit aussi ailleurs sur Twitch compte ici « sur une seule ».
          Ce chiffre porte sur tous les viewers actifs : le filtre de viewers de l’onglet En commun ne le change pas.
        </Hint>
      </div>
      {s.total ? (
        <>
          <div className="flex min-w-0 flex-wrap items-center gap-x-8 gap-y-3">
            <span data-slot="stat-card-value" className="shrink-0 font-semibold whitespace-nowrap tabular-nums">{pctBig(one)}</span>
            <div className="min-w-[14rem] flex-1 sm:max-w-[30rem]">
              <div role="img" aria-label="Répartition des viewers actifs selon le nombre de chaînes où ils écrivent (détail à côté)" className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-(--piste-mince)">
                {dist.filter((x) => x.v > 0).map((x) => <span key={x.k} className={cn("h-full min-w-[3px]", x.c)} style={{ width: `${((x.v / s.total) * 100).toFixed(2)}%` }} />)}
              </div>
              <ul className="mt-2 grid gap-0.5 text-[12.5px]">
                {dist.map((x) => (
                  <li key={x.k} className="grid grid-cols-[10px_minmax(0,1fr)_auto_auto] items-center gap-2.5">
                    <i aria-hidden className={cn("size-2.5 rounded-[3px]", x.c)} />
                    <span className="text-muted-foreground">{x.k}</span>
                    <span className="min-w-[4.5rem] text-right font-mono text-xs tabular-nums">{fmt(x.v)}</span>
                    <span className="min-w-[3.5rem] text-right font-mono text-xs text-muted-foreground tabular-nums">{pct1(x.v / s.total)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          {/* ce qui change la lecture du chiffre reste visible (CALCULS.md : la page montre les trois) */}
          <p className="text-[0.75rem]/[1rem] text-(color:--chatcn-fg-subtle) tabular-nums">
            {when}, {fmt(s.total)} viewer{s.total > 1 ? "s" : ""} actif{s.total > 1 ? "s" : ""} sur les {fmt(s.chans)} chaînes {s.filtered ? "affichées (filtre de langue)" : "suivies"}
          </p>
          {(s.single > 0 || talk3 != null) && (
            <p className="text-[0.75rem]/[1rem] text-dusk tabular-nums">
              {s.single > 0 && <>{pctBig(s.single / s.total)} n’ont écrit qu’un message</>}
              {s.single > 0 && talk3 != null && " · "}
              {talk3 != null && <>à 3 messages ou plus, {talk3 < one ? "la part tombe à" : "la part est de"} <b className="font-semibold text-muted-foreground">{pctBig(talk3)}</b></>}
            </p>
          )}
        </>
      ) : (
        <>
          <span data-slot="stat-card-value" className="font-semibold tabular-nums">—</span>
          <p className="text-[0.75rem]/[1rem] text-(color:--chatcn-fg-subtle)">
            Aucun viewer actif relevé {period === "today" ? "aujourd’hui" : "sur cette période"} : le chiffre apparaît dès qu’un message est écrit dans le chat d’une chaîne suivie.
          </p>
        </>
      )}
    </div>
  )
}

/** Les indicateurs en tête, groupés par source comme sur la Vue d'ensemble : ce que le chat compte, ce que les raids annoncent. */
function Bento({ o, f, period }: { o: OverlapData; f: FlowsData; period: string }) {
  const note = switchNote(f)
  return (
    <>
      <div role="region" aria-label="Indicateurs d’audience" className={cn(panel, "flex flex-wrap overflow-hidden")}>
        <Cluster head="Dans le chat · viewers actifs" tone="chat" className="flex-[2_1_34rem]">
          <Lead s={o.spread} period={period} />
          <StatCard
            variant="plain"
            className={SUB}
            label={withHint("Ont changé de stream", "Viewers actifs qui écrivent chez une chaîne, puis chez une autre moins de 3 h après, au moins une fois sur la période. " + note.text)}
            value={fmt(f.move)}
            hint={f.actives ? `${pct(f.move / f.actives)} des viewers actifs` : "au moins une fois"}
          />
          <StatCard variant="plain" className={SUB} label="Changent souvent" value={fmt(f.often)} hint={`${f.oftenAt} changements ou plus`} />
          <StatCard
            variant="plain"
            className={SUB}
            label={withHint("Délai médian", "Entre le dernier message chez A et le premier chez B, sur les changements de stream de la période.")}
            value={f.medianGap || "—"}
            hint="entre deux chats"
          />
        </Cluster>
        <Cluster head="Raids reçus · nombre annoncé" tone="twitch" className="flex-[1_1_17rem]">
          <StatCard variant="plain" className={cn(MAIN, MAIN_PAIR)} label="Raids reçus" value={fmt(f.raidCount)} hint="par les chaînes suivies" />
          <StatCard
            variant="plain"
            className={SUB}
            label="Viewers apportés"
            value={fmt(f.raidViewers)}
            hint="annoncés au moment du raid"
          />
        </Cluster>
      </div>
      {/* change la lecture des changements de stream (estimés, ou aucun) : reste visible, en une ligne */}
      {(note.estimated || !f.move) && <Note>{note.text}</Note>}
    </>
  )
}

export function Audiences() {
  const o = useOverlapData()
  const f = useFlowsData()
  const info = usePeriodInfo()
  const period = info?.key ?? "today"
  // 7 jours, 30 jours, Tout : les paires en personnes-jours se lisent dans les résumés quotidiens. Chaînes, jour en cours, seuils et raids
  // viennent de legacy:overlap (o.ctx), recalculé à chaque rendu d'Audiences : la page ne lit plus la Vue d'ensemble.
  const rollKey = ROLLUP_SPAN[period] ? period : undefined
  const roll = useRollupPairs(rollKey, o?.ctx.channels, o?.ctx.todayD, o?.ctx.pairMax, o?.ctx.pairMin)
  const ready = !!o && !!f

  // lien venu d'une autre page vers une partie précise (data-goto="audiences" data-part="raids|trajets|commun|haut")
  useEffect(() => {
    if (!ready) return
    return onGotoPart((part) => requestAnimationFrame(() => goTo(part)))
  }, [ready])

  if (!o || !f) return <Pending />

  return (
    <div className="animate-in fade-in-0 slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
      <Bento o={o} f={f} period={period} />
      <div id="aud-onglets" className="mt-6">
        <PageTabs param={AUDIENCES_TABS} label="Sections d’Audiences" tabs={[
          { id: "migrations", label: "Migrations", content: <Trajets d={f} period={period} /> },
          { id: "commun", label: "En commun", content: (
            <Commun
              d={o}
              rp={{
                roll, rolled: !!rollKey, pairMin: o.ctx.pairMin, pairMax: o.ctx.pairMax, detail: info?.range ?? "",
                detailOnly: !!rollKey && roll === null && !!info?.rollups && o.ctx.channels.length > 1,
              }}
            />
          ) },
          { id: "raids", label: "Raids et parcours", content: (
            <div id="aud-raids">
              {o.ctx.raids.rows.length > 0 && <div className={panel}><RaidTicker d={o.ctx.raids} embedded /></div>}
              <Raids d={f} period={period} />
              <Nomads rows={f.top} />
            </div>
          ) },
        ]} />
      </div>
    </div>
  )
}
