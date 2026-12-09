// Vue d'ensemble → bloc d'activité de la période, en tête de page : ce que Twitch annonce (pic de viewers simultanés, chaînes
// passées en live) séparé de ce que le chat montre (viewers actifs). Calculs : activityData() dans legacy.js.
import type { ReactNode } from "react"
import { Badge } from "@/components/ui/badge"
import { StatCard, StatCardGroup } from "@/components/ui/stat-card"
import { fmt } from "@/lib/format"
import { cn } from "@/lib/utils"
import { atTime, dayOnly, dayTime, longDay, span } from "./dates"
import { panel } from "./parts"
import type { ActivityData, Kpi, PeriodInfo } from "@/legacy/bridge"

/** L'indicateur qui mène à l'onglet Audiences. */
const MULTI = "Actifs dans 2 chats ou plus"
const plural = (n: number, one: string, many = one + "s") => (n > 1 ? many : one)

/** Les jours que couvre le détail : « vendredi 27 novembre » ou « du 23 au 27 novembre ». */
const detailDays = (from: number, to: number) => (dayOnly(from) === dayOnly(to) ? longDay(to) : `du ${span(from, to)}`)

/** « Aujourd’hui · vendredi 27 novembre, jusqu’à 21 h 40 » ou « Tout · du 23 au 27 novembre ». rolled : une partie des chiffres vient
 *  des résumés quotidiens, le titre ne peut donc pas porter une seule plage. */
function title(a: ActivityData, p: PeriodInfo | undefined, rolled: boolean) {
  if (!p) return "Activité sur la période"
  if (rolled) return `${p.label} · la plage dépend du chiffre`
  if (a.from == null || a.to == null) return `${p.label} · pas encore de relevé`
  if (p.key === "today") {
    return `Aujourd’hui · ${longDay(a.to)}, ${a.partial ? `de ${atTime(a.from)} à` : "jusqu’à"} ${atTime(a.to)}`
  }
  return `${p.label} · ${detailDays(a.from, a.to)}`
}

/** Sous le titre, quand les deux sources se mélangent : ce qui vient du détail (et jusqu’où) et ce qui vient des résumés quotidiens. */
function Sources({ a }: { a: ActivityData }) {
  const b = "font-semibold text-foreground"
  return (
    <p className="mb-3 max-w-[92ch] text-[12.5px] leading-relaxed text-muted-foreground">
      {a.from == null || a.to == null ? (
        <>Aucun relevé détaillé sur cette période pour le pic et les chaînes passées en live.</>
      ) : a.partial ? (
        <>Les relevés détaillés ne remontent qu’au <b className={b}>{dayTime(a.from)}</b> : le pic et les chaînes passées en live ne couvrent pas les {a.asked} jours demandés.</>
      ) : (
        <>Le pic et les chaînes passées en live viennent des relevés détaillés : <b className={b}>{detailDays(a.from, a.to)}</b>.</>
      )}{" "}
      Les viewers actifs uniques et les messages viennent des résumés quotidiens, aux dates écrites sous chacun. Ils portent sur <b className={b}>tout le réseau collecté, sans filtre de langue</b>, chaînes retirées comprises ; seuls les messages d’aujourd’hui se limitent aux chaînes suivies.
    </p>
  )
}

// KPI en grille « Bento » (DESIGN.md §5), hiérarchisée À L'INTÉRIEUR de chaque groupe par source : le chiffre principal du groupe
// (pic de viewers sur Twitch, viewers actifs uniques dans le chat) prend toute la largeur et domine ; les autres suivent, plus petits.
// Les deux sources restent séparées et ne sont jamais mises côte à côte comme équivalentes (CALCULS.md). Repris par Par chaîne (channel/more.tsx).
const group = "rounded-none bg-transparent shadow-none [&>[data-slot=stat-card]]:flex-[1_1_9rem] [&>[data-slot=stat-card]>div:first-child]:min-h-0 [&>[data-slot=stat-card]>div:first-child>span]:whitespace-normal"
/** Chiffre principal : pleine largeur du groupe, 36 px sur téléphone, 46 px au-delà (40 px pour une valeur de 7 chiffres ou plus). */
export const MAIN = "basis-full !flex-[1_1_100%] px-4 pt-1.5 pb-2.5 sm:px-[18px] sm:pt-2 sm:pb-3.5 [&_[data-slot=stat-card-value]]:text-[36px]/[40px] sm:[&_[data-slot=stat-card-value]]:text-[46px]/[50px] [&_[data-slot=stat-card-value]]:tracking-[-0.035em]"
export const MAIN_LONG = "sm:[&_[data-slot=stat-card-value]]:text-[40px]/[46px]"
/** Sur téléphone, le chiffre principal de chaque groupe partage sa ligne avec le premier secondaire (plus petit) : le premier écran
 *  garde la place du direct. La hiérarchie tient par la taille des chiffres. */
export const MAIN_PAIR = "max-sm:!flex-[1_1_9rem]"
/** Chiffres secondaires du groupe. */
export const SUB = "px-4 pt-2 pb-2.5 sm:px-[18px] sm:pt-2.5 sm:pb-3.5 [&_[data-slot=stat-card-value]]:text-[22px]/[28px] sm:[&_[data-slot=stat-card-value]]:text-[24px]/[30px]"

/** Rôles de couleur (CALCULS.md, DESIGN.md §8) : azur = nombre annoncé par Twitch, sarcelle = viewers actifs comptés dans le chat,
 *  ardoise = messages. Repère de forme, jamais de lueur ; le libellé du groupe porte la source, la couleur ne la porte jamais seule. */
const TONE = { twitch: "bg-(--data-twitch)", chat: "bg-(--data-chat)", msg: "bg-(--data-msg)" } as const
export const Dot = ({ tone }: { tone: keyof typeof TONE }) => <span aria-hidden className={cn("mr-1.5 inline-block size-2.5 shrink-0 rounded-[3px] align-baseline", TONE[tone])} />

export function Cluster({ head, tone, className, children }: { head: string; tone: keyof typeof TONE; className: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={head} className={cn("-mt-px -ml-px flex min-w-0 flex-col border-t border-l border-nebula-border", className)}>
      <h3 className="flex items-center gap-2 px-4 pt-3 text-[13px] font-semibold text-muted-foreground sm:px-[18px] sm:pt-3.5"><Dot tone={tone} />{head}</h3>
      <StatCardGroup className={cn(group, "flex-1")}>{children}</StatCardGroup>
    </div>
  )
}

export function Activity({ a, kpis, period, hasApi, rolled }: { a: ActivityData; kpis: Kpi[]; period: PeriodInfo | undefined; hasApi: boolean; /** les chiffres « dans le chat » viennent des résumés quotidiens */ rolled: boolean }) {
  const today = period?.key === "today"
  const noApi = "il faut l’API Twitch"
  const peakHint = a.peak == null || a.peakAt == null
    ? hasApi ? "aucun relevé de viewers sur la période" : noApi
    : `${today ? "à" : "le"} ${today ? atTime(a.peakAt) : dayTime(a.peakAt)} · ${a.filtered ? "les chaînes affichées ensemble" : "toutes tes chaînes ensemble"}`
  const livedHint = a.lived == null
    ? hasApi ? "aucun relevé de viewers sur la période" : noApi
    : `sur ${fmt(a.followed)} ${a.filtered ? "affichées" : plural(a.followed, "suivie")}${a.liveNow != null ? ` · ${fmt(a.liveNow)} en ce moment` : ""}`

  return (
    <div role="region" aria-label="Activité">
      <h2 className="mb-2 flex flex-wrap items-center gap-2.5 text-[14px] font-semibold sm:mb-3 sm:text-[15px] tracking-[-0.015em] text-balance">
        {title(a, period, rolled)}
        {(!hasApi || a.from == null || a.partial) && <Badge variant="secondary" className="h-4.5 px-2 text-[11px]">Données incomplètes</Badge>}
      </h2>
      {rolled && <Sources a={a} />}
      {!rolled && a.partial && a.from != null && a.to != null && (
        <p className="mb-3 max-w-[92ch] text-[12.5px] leading-relaxed text-muted-foreground">
          Les relevés détaillés ne remontent qu’au <b className="font-semibold text-foreground">{dayTime(a.from)}</b>
          {a.asked != null && a.asked > 1 ? <> : ces chiffres ne couvrent pas les {a.asked} jours demandés.</> : <> : ces chiffres ne couvrent pas toute la journée.</>}
          {a.asked != null && a.asked > 1 && <> Le jour par jour, juste en dessous, remonte plus loin.</>}
        </p>
      )}
      <div className={cn(panel, "flex flex-wrap overflow-hidden")}>
        <Cluster head="Sur Twitch · nombre annoncé" tone="twitch" className="flex-[1_1_19rem]">
          <StatCard variant="plain" className={cn(MAIN, MAIN_PAIR, (a.peak ?? 0) >= 1e6 && MAIN_LONG)} label="Pic de viewers simultanés" value={a.peak != null ? fmt(a.peak) : null} hint={peakHint} />
          <StatCard variant="plain" className={SUB} label="Chaînes passées en live" value={a.lived != null ? fmt(a.lived) : null} hint={livedHint} />
        </Cluster>
        <Cluster head="Dans le chat · viewers actifs" tone="chat" className="flex-[2_1_34rem]">
          {kpis.map((k, i) => (
            <StatCard key={k.label} variant="plain" className={i === 0 ? cn(MAIN, MAIN_PAIR, k.value.length > 7 && MAIN_LONG) : SUB}
              label={k.label === MULTI ? <a href="#" data-goto="audiences" data-part="haut" className="-my-1 inline-block py-1 underline decoration-dusk decoration-dotted underline-offset-[3px] hover:text-foreground">{k.label}</a>
                : /^messages/i.test(k.label) ? <><Dot tone="msg" />{k.label}</> : k.label}
              value={k.value} hint={k.hint || undefined} trend={k.trend ?? undefined} trendLabel={k.trendLabel || undefined} />
          ))}
        </Cluster>
      </div>
      {a.gapMs > 0 && (
        <p className="mt-2.5 max-w-[72ch] px-0.5 text-xs leading-relaxed text-dusk">
          Le collecteur n’a rien écouté pendant {duration(a.gapMs)} {rolled ? "sur la plage des relevés détaillés" : "sur cette période"} : le pic a pu être manqué, et les totaux sont plus bas que la réalité.
        </p>
      )}
    </div>
  )
}

function duration(ms: number) {
  const m = Math.round(ms / 60000)
  if (m < 60) return `${m} min`
  if (m < 48 * 60) return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`
  return `${Math.round(m / 1440)} jours`
}
