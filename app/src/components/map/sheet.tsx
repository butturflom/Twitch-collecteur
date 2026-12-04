// Fiche de la chaîne choisie sur la Carte : compacte, posée par-dessus la carte (46 % de la scène au plus). Elle défile,
// et un fondu en bas le dit tant qu’il reste quelque chose à lire.
import { useEffect, useState } from "react"
import { ChevronDown, Crosshair, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ChannelAvatar } from "@/components/channel-avatar"
import { MeterList } from "@/components/overview/parts"
import { Tool } from "@/components/map/chrome"
import { fmt, pct } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { MapApi, MapNotice } from "@/legacy/bridge"

/** Sens des passages entre la chaîne choisie et une voisine : les deux nombres, puis un verdict court (même règle que les pointes des traits : au moins 10 passages, dont 60 % dans un sens). */
function passWords(c: string, out: number, inn: number) {
  const t = out + inn, m = Math.max(out, inn)
  const verdict = t < 10 ? "trop peu de passages pour un sens" : m / t >= 0.6 ? `surtout ${out > inn ? "vers" : "depuis"} ${c}` : "dans les deux sens"
  return `${fmt(out)} vers ${c} · ${fmt(inn)} depuis ${c} (${verdict})`
}
/** « de » devant un nom de chaîne, élidé devant une voyelle (« Fiche d’etoiles »). */
export const deC = (c: string) => (/^[aeiouyhàâéèêëîïôöûü]/i.test(c) ? "d’" : "de ") + c

/** Vrai tant qu’il reste du contenu sous le bord d’une zone qui défile. */
function useMoreBelow() {
  const [el, ref] = useState<HTMLDivElement | null>(null)
  const [more, setMore] = useState(false)
  useEffect(() => {
    if (!el) return
    const read = () => setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 4)
    const watch = new ResizeObserver(read)
    watch.observe(el)
    if (el.firstElementChild) watch.observe(el.firstElementChild)
    el.addEventListener("scroll", read, { passive: true })
    read()
    return () => { watch.disconnect(); el.removeEventListener("scroll", read) }
  }, [el])
  return [ref, more] as const
}

export function MapSheet({ info, game, api, open, onToggle, allLinks, onAllLinks }: {
  info: NonNullable<MapNotice["info"]>
  /** jeu du live en cours, vide ou nul hors ligne */
  game: string | null | undefined
  api: MapApi | null
  open: boolean
  onToggle: () => void
  allLinks: boolean
  onAllLinks: () => void
}) {
  const [ref, more] = useMoreBelow()
  const btn = "map-tool-sheet"
  return (
    <div role="region" aria-label={`Fiche ${deC(info.c)}`} className="map-glass absolute bottom-3 left-3 z-20 flex max-h-[min(46%,calc(100%-70px))] w-[min(380px,calc(100%-24px))] flex-col overflow-hidden rounded-[20px] animate-in fade-in-0 slide-in-from-bottom-2 duration-200 motion-reduce:animate-none">
      <div ref={ref} className={cn("min-h-0 overflow-y-auto overscroll-contain", more && "map-more-below")}>
        <div className="px-3.5 py-3">
          {/* sur très petit écran, les trois boutons passent sous le nom plutôt que de le rogner */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <ChannelAvatar {...info} size={32} />
            <b className="min-w-24 flex-1 basis-24 truncate text-base font-semibold text-white">{info.c}</b>
            <div className="-me-1.5 ms-auto flex">
              <Tool side="top" className={btn} aria-expanded={open} aria-label={open ? "Réduire la fiche" : "Déplier la fiche"} tip={open ? "Réduire la fiche" : "Déplier la fiche"} onClick={onToggle}><ChevronDown className={cn("transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")} /></Tool>
              <Tool side="top" className={btn} aria-label="Recentrer sur cette chaîne" tip="Recentrer la carte sur cette chaîne" k="C" aria-keyshortcuts="c" onClick={() => api?.recenter()}><Crosshair /></Tool>
              <Tool side="top" className={btn} aria-label="Fermer la fiche" tip="Fermer la fiche" k="Échap" aria-keyshortcuts="Escape" onClick={() => api?.select(null)}><X /></Tool>
            </div>
          </div>
          <p className="mt-1 text-[13px] leading-snug text-(--map-ink-muted) tabular-nums">{info.sub}</p>
          {game && <p className="mt-0.5 text-[13px] leading-snug text-(--map-ink-muted)">Jeu en cours : <span className="text-white">{game}</span></p>}
          {open && (
            <>
              <Button size="sm" className="mt-2.5 h-9 rounded-xl px-3.5 text-[13px] max-[600px]:h-12 max-[600px]:w-full" data-open={info.c}>Ouvrir dans Par chaîne</Button>
              {info.links.length ? (
                <>
                  <p className="mt-2.5 mb-0.5 text-[12.5px] leading-snug text-(--map-ink-muted)">Part de ses viewers actifs qui écrivent aussi chez chaque voisine, puis le nombre de personnes passées dans chaque sens</p>
                  <div className="map-sheet-links">
                    <MeterList
                      max={0.5}
                      thick
                      rows={(allLinks ? info.links : info.links.slice(0, 4)).map((l) => ({
                        key: l.c, v: l.share, color: l.color,
                        right: <>{pct(l.share)} · {fmt(l.n)} pers.</>,
                        sub: l.out + l.inn > 0 ? (
                          <span title={`→ : ${fmt(l.out)} personnes ${deC(info.c)} vers ${l.c} · ← : ${fmt(l.inn)} ${deC(l.c)} vers ${info.c}`}>{passWords(l.c, l.out, l.inn)}</span>
                        ) : undefined,
                        label: <button type="button" onClick={() => api?.select(l.c)} className="inline-flex min-h-6 items-center gap-1.5 rounded transition-colors duration-200 hover:text-primary-soft focus-visible:ring-2 focus-visible:ring-(--dream-cyan) focus-visible:outline-none max-[600px]:min-h-9"><ChannelAvatar {...l} />{l.c}</button>,
                      }))}
                    />
                  </div>
                  {info.links.length > 4 && (
                    <button type="button" aria-expanded={allLinks} onClick={onAllLinks} className="mt-1 inline-flex min-h-9 items-center rounded text-[13px] font-semibold text-(--map-ink-muted) transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-(--dream-cyan) focus-visible:outline-none max-[600px]:min-h-12">
                      {allLinks ? "Voir moins" : info.links.length === 5 ? "Voir 1 autre voisine" : `Voir les ${info.links.length - 4} autres voisines`}
                    </button>
                  )}
                </>
              ) : (
                <p className="mt-2 text-[12.5px] text-(--map-ink-muted)">Aucun viewer actif en commun avec les autres chaînes de la carte.</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
