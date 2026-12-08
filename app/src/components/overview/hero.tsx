// Haut de la Vue d'ensemble, en sombre : composition Soft 3D décorative et bloc « En direct » (direct + raids reçus en liste fixe).
// Le titre et le sélecteur de période sont dans l'en-tête de page (App.tsx) ; ce fichier fournit son décor et son habillage.
import { ArrowRight } from "lucide-react"
import { LiveDot } from "@/components/ui/live-badge"
import { regionOf, scrollUnderHeader } from "@/components/shared/jump-nav"
import { panel } from "./parts"
import { fmt } from "@/lib/format"
import { cn } from "@/lib/utils"
import { atTime, dayOnly, dayTime } from "./dates"
import type { LiveNowData, RaidTickerData } from "@/legacy/bridge"

/** Habillage de l'en-tête de page quand l'onglet est la Vue d'ensemble : ciel étoilé, filtres sous le titre. */
export const OVERVIEW_HERO =
  "relative isolate mb-5 flex-col !items-start !justify-start overflow-hidden rounded-3xl border border-white/10 px-4 py-6 max-sm:-mx-4 max-sm:rounded-none max-sm:border-x-0 sm:px-8 sm:py-8 " +
  "bg-[radial-gradient(60%_90%_at_88%_0%,rgba(98,52,240,.22),transparent_70%),radial-gradient(40%_70%_at_0%_100%,rgba(117,223,245,.07),transparent_70%),linear-gradient(180deg,#100c24,#090914)]"

const stars = "radial-gradient(1.2px 1.2px at 12% 18%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 33% 62%,#fff 50%,transparent 51%),radial-gradient(1.4px 1.4px at 71% 34%,#ffe08a 50%,transparent 51%),radial-gradient(1px 1px at 56% 12%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 86% 76%,#75dff5 50%,transparent 51%),radial-gradient(1.2px 1.2px at 24% 88%,#fff 50%,transparent 51%)"

/** Étoiles de fond et composition Soft 3D (planète à anneau, bulle, capsule, étoile) : décor immobile, sans lueur. */
export function HeroDecor() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <div className="absolute inset-0 opacity-70" style={{ backgroundImage: stars, backgroundSize: "340px 260px" }} />
      <div className="absolute top-5 right-6 hidden h-[150px] w-[340px] min-[1320px]:block">
        <i className="absolute top-[10px] right-[58px] size-[118px] rounded-full" style={{ background: "radial-gradient(circle at 34% 28%,#fff 0 5%,#e6d6ff 12%,#b65cff 40%,#5b32e8 72%,#26154f 100%)" }} />
        <i className="absolute top-[48px] right-[22px] h-[46px] w-[190px] -rotate-[14deg] rounded-[50%] border-[3px] border-[rgba(117,223,245,.55)] border-t-transparent" />
        <i className="absolute top-[62px] right-[210px] size-[46px] rounded-full" style={{ background: "radial-gradient(circle at 32% 28%,#fff 0 8%,#fbd3f2 16%,#f17bd7 46%,#a23cc9 100%)" }} />
        <i className="absolute top-[18px] right-[250px] h-[22px] w-[54px] rounded-xl" style={{ background: "linear-gradient(180deg,#fff2c4,#ffe08a 45%,#e0a93a)", boxShadow: "inset 0 -3px 5px rgba(120,70,0,.35)" }} />
        <svg viewBox="0 0 24 24" className="absolute top-[2px] right-[16px] size-6"><path d="M12 1.5l2.9 6.6 7.1.7-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 8.8l7.1-.7z" fill="#75dff5" /></svg>
      </div>
    </div>
  )
}

const plural = (n: number, one: string, many = one + "s") => (n > 1 ? many : one)
const when = (t: number) => (dayOnly(t) === dayOnly(Date.now()) ? atTime(t) : dayTime(t))
const toSection = (title: string) => {
  const region = regionOf(title)
  if (region) scrollUnderHeader(region)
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
    <div className={cn(panel, "mt-4 px-5 py-4")}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div>
          <h2 className="flex items-center gap-2 text-[15px] font-semibold">
            {ok && now.live > 0 && <LiveDot className="to2-beat" />}
            En direct
          </h2>
          {ok ? (
            <p className="mt-1.5 text-[15px] text-muted-foreground">
              <b className="mr-1.5 text-[32px] font-bold tracking-[-0.02em] text-foreground tabular-nums">{fmt(now.live)}</b>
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
            Voir « En direct et chaînes » <ArrowRight aria-hidden className="size-3.5" />
          </button>
          {hasRaids && (
            <a href="#" data-goto="audiences" data-part="raids"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md text-[13px] font-semibold text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:outline-none">
              Voir les {fmt(raids.rows.length)} derniers raids dans Audiences <ArrowRight aria-hidden className="size-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
