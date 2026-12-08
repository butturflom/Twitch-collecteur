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

const group = "rounded-none bg-transparent shadow-none [&>[data-slot=stat-card]]:flex-[1_1_9rem] [&>[data-slot=stat-card]>div:first-child]:min-h-10 [&>[data-slot=stat-card]>div:first-child>span]:whitespace-normal [&_[data-slot=stat-card-value]]:[font-size:clamp(22px,6.2vw,34px)]"
/** 34 px dès `sm`. Une valeur longue (7 chiffres) tomberait hors de sa carte à 1440 px : 28 px jusqu'à 2xl dans ce cas. */
const BIG = "sm:[&_[data-slot=stat-card-value]]:text-[34px]/[38px]"
const BIG_LONG = "sm:[&_[data-slot=stat-card-value]]:text-[28px]/[36px] 2xl:[&_[data-slot=stat-card-value]]:text-[34px]/[38px]"

/** Rôles de couleur (CALCULS.md) : cyan = nombre annoncé par Twitch, violet = viewers actifs, rose = messages. Repère de forme, jamais de lueur. */
const TONE = { twitch: "bg-[#75dff5]", chat: "bg-[#b65cff]", msg: "bg-[#f17bd7]" } as const
const Dot = ({ tone }: { tone: keyof typeof TONE }) => <span aria-hidden className={cn("mr-1.5 inline-block size-2.5 shrink-0 rounded-[3px] align-baseline", TONE[tone])} />

function Cluster({ head, tone, className, long, children }: { head: string; tone: keyof typeof TONE; className: string; long?: boolean; children: ReactNode }) {
  return (
    <div role="group" aria-label={head} className={cn("-mt-px -ml-px flex min-w-0 flex-col border-t border-l border-nebula-border", className)}>
      <h3 className="flex items-center gap-2 px-[18px] pt-3.5 text-[13px] font-semibold text-muted-foreground"><Dot tone={tone} />{head}</h3>
      <StatCardGroup className={cn(group, long ? BIG_LONG : BIG, "flex-1")}>{children}</StatCardGroup>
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
      <h2 className="mb-3 flex flex-wrap items-center gap-2.5 text-[15px] font-semibold tracking-[-0.015em] text-balance">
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
        <Cluster head="Sur Twitch · nombre annoncé" tone="twitch" long={(a.peak ?? 0) >= 1e6} className="flex-[1_1_21rem]">
          <StatCard variant="plain" className="px-3 pt-2 pb-4 sm:px-[18px]" label="Pic de viewers simultanés" value={a.peak != null ? fmt(a.peak) : null} hint={peakHint} />
          <StatCard variant="plain" className="px-3 pt-2 pb-4 sm:px-[18px]" label="Chaînes passées en live" value={a.lived != null ? fmt(a.lived) : null} hint={livedHint} />
        </Cluster>
        <Cluster head="Dans le chat · viewers actifs" tone="chat" long={kpis.some((k) => k.value.length > 7)} className="flex-[2_1_36rem]">
          {kpis.map((k) => (
            <StatCard key={k.label} variant="plain" className="px-3 pt-2 pb-4 sm:px-[18px]"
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
