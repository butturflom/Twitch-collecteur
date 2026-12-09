// Bloc « En direct » de la Vue d'ensemble (direct + renvoi vers les raids reçus). 2.1.0 : le Hero (décor Soft 3D, ciel propre, titre
// en image) est retiré avec la charte Y2K (D9-13) ; le titre et les filtres sont dans la barre supérieure (app-header.tsx).
import { ArrowRight } from "lucide-react"
import { LiveDot } from "@/components/ui/live-badge"
import { regionOf, scrollUnderHeader } from "@/components/shared/jump-nav"
import { selectPageTab } from "@/components/ui/page-tabs"
import { OVERVIEW_TABS } from "./tabs-param"
import { panel } from "./parts"
import { fmt } from "@/lib/format"
import { cn } from "@/lib/utils"
import { atTime, dayOnly, dayTime } from "./dates"
import type { LiveNowData, RaidTickerData } from "@/legacy/bridge"

const plural = (n: number, one: string, many = one + "s") => (n > 1 ? many : one)
const when = (t: number) => (dayOnly(t) === dayOnly(Date.now()) ? atTime(t) : dayTime(t))
/** « En direct et chaînes » est dans l'onglet « Radar » : on l'ouvre, puis on défile jusqu'à la section (deux images : le
 *  panneau est affiché et mis en page). */
const toSection = (title: string) => {
  selectPageTab(OVERVIEW_TABS, "radar")
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const region = regionOf(title)
    if (region) scrollUnderHeader(region)
  }))
}

/** Une ligne par état sans direct à compter, mêmes mots que « En ce moment » (NoLive). */
function noLive(d: LiveNowData) {
  if (d.state === "loading") return "Chargement du direct…"
  if (d.state === "noapi") return "Le direct (lives, viewers, jeux) demande l’API Twitch."
  if (d.state === "off")
    return d.mode === "cloud"
      ? <>Le collecteur est hors ligne{d.seen != null && <> depuis {when(d.seen)}</>} : le direct n’est pas connu.</>
      : "L’écoute est à l’arrêt : démarre-la pour voir le direct."
  if (d.state === "stale") {
    const last = d.at ?? d.seen
    return <>Le relevé de l’API Twitch est interrompu ou trop vieux{last != null && <> (dernier relevé : {when(last)})</>}.</>
  }
  return "Aucune chaîne suivie à montrer."
}

/** « En direct » : décompte déjà calculé pour « En ce moment » (chaînes en live sur suivies, relevé), avec renvoi des raids vers Audiences. */
export function HeroLive({ now, raids }: { now: LiveNowData; raids: RaidTickerData }) {
  const ok = now.state === "ok" && now.followed > 0
  const hasRaids = raids.rows.length > 0
  return (
    <div className={cn(panel, "mt-3 px-4 py-3 sm:mt-4 sm:px-5 sm:py-4")}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 sm:gap-y-3">
        <div>
          <h2 className="flex items-center gap-2 text-[15px] font-semibold">
            {ok && now.live > 0 && <LiveDot className="to2-beat" />}
            En direct
          </h2>
          {ok ? (
            <p className="mt-1 text-[15px] text-muted-foreground sm:mt-1.5">
              <b className="mr-1.5 text-[28px] sm:text-[32px] font-bold tracking-[-0.02em] text-foreground tabular-nums">{fmt(now.live)}</b>
              {plural(now.live, "chaîne")} en live sur {fmt(now.followed)}
              {now.at != null && <span className="mt-0.5 block text-[13px] text-dusk">relevé de {when(now.at)}</span>}
            </p>
          ) : (
            <p role={now.state === "loading" ? "status" : undefined} className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{noLive(now)}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" onClick={() => toSection("En direct et chaînes")}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-md text-[13px] font-semibold text-primary-soft hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:outline-none">
            {/* sur téléphone, libellés courts : les deux renvois tiennent sur une ligne */}
            <span className="max-sm:hidden">Voir « En direct et chaînes » dans Radar</span><span className="sm:hidden">Chaînes en direct</span> <ArrowRight aria-hidden className="size-3.5" />
          </button>
          {hasRaids && (
            <a href="#" data-goto="audiences" data-part="raids"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md text-[13px] font-semibold text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:outline-none">
              <span className="max-sm:hidden">Voir les {fmt(raids.rows.length)} derniers raids dans Audiences</span><span className="sm:hidden">{fmt(raids.rows.length)} derniers raids</span> <ArrowRight aria-hidden className="size-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
