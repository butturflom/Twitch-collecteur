// Fiche de la chaîne choisie sur la Carte (2.1.2, D9-18) : trois informations seulement — le nom, les viewers en direct, la
// chaîne la plus proche avec la part de ses viewers actifs qui y écrivent aussi — et une micro-courbe des viewers du jour. Tout le reste (place dans le système,
// voisines, passages, jeu) est dans Par chaîne, derrière « Voir la chaîne ». Posée en bas à gauche, en verre sombre.
import { Crosshair, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ChannelAvatar } from "@/components/channel-avatar"
import { Tool } from "@/components/map/chrome"
import { fmt, pct } from "@/lib/format"
import type { MapApi, MapNotice } from "@/legacy/bridge"
import { sharedChatText } from "@/lib/overlap-days"

/** « de » devant un nom de chaîne, élidé devant une voyelle (« Fiche d’etoiles »). */
export const deC = (c: string) => (/^[aeiouyhàâéèêëîïôöûü]/i.test(c) ? "d’" : "de ") + c

type Info = NonNullable<MapNotice["info"]>
const hm = (t: number) => new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })

/**
 * Micro-courbe des viewers relevés aujourd’hui (nombre annoncé par Twitch : teinte data-twitch, DESIGN.md §8). Les trous
 * (hors live, relevés manquants) coupent la ligne. Sans au moins deux relevés, rien n’est dessiné et la fiche le dit.
 */
function Spark({ pts }: { pts: Info["spark"] }) {
  const ok = pts.filter((p): p is [number, number] => p[1] != null)
  if (ok.length < 2) return <p className="mt-2 text-[12.5px] text-(--map-ink-muted)">Pas assez de relevés de viewers aujourd’hui pour une courbe.</p>
  const W = 300, H = 40, t0 = ok[0][0], t1 = ok[ok.length - 1][0], lo = Math.min(...ok.map((p) => p[1])), hi = Math.max(...ok.map((p) => p[1]))
  const x = (t: number) => ((t - t0) / (t1 - t0 || 1)) * (W - 4) + 2
  const y = (v: number) => H - 3 - ((v - lo) / (hi - lo || 1)) * (H - 6)
  // un tracé par morceau continu ; un relevé isolé entre deux trous reste visible (petit trait)
  const runs: string[] = []
  let cur: [number, number][] = []
  const flush = () => {
    if (cur.length === 1) runs.push(`M${(cur[0][0] - 1.5).toFixed(1)} ${cur[0][1].toFixed(1)}h3`)
    else if (cur.length) runs.push(cur.map(([a, b], i) => `${i ? "L" : "M"}${a.toFixed(1)} ${b.toFixed(1)}`).join(""))
    cur = []
  }
  for (const [t, v] of pts) {
    if (v == null) flush()
    else cur.push([x(t), y(v)])
  }
  flush()
  const last = ok[ok.length - 1]
  const label = `Viewers relevés aujourd’hui, de ${hm(t0)} à ${hm(t1)} : entre ${fmt(lo)} et ${fmt(hi)}, ${fmt(last[1])} au dernier relevé`
  return (
    <figure className="mt-2.5">
      <svg role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block h-10 w-full overflow-visible">
        <title>{label}</title>
        {runs.map((d, i) => <path key={i} d={d} fill="none" style={{ stroke: "var(--data-twitch)" }} strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />)}
      </svg>
      <figcaption className="mt-1 flex justify-between text-[11.5px] text-(--map-ink-muted) tabular-nums">
        <span>{hm(t0)}</span><span>aujourd’hui · {fmt(lo)} à {fmt(hi)} viewers</span><span>{hm(t1)}</span>
      </figcaption>
    </figure>
  )
}

export function MapSheet({ info, api, shared }: { info: Info; api: MapApi | null; /** 2.5.1 : la paire (chaîne, plus proche) est au chat partagé probable */ shared?: boolean }) {
  const near = info.near
  return (
    <div role="region" data-hud-zone="sheet" aria-label={`Fiche ${deC(info.c)}`} className="map-glass absolute bottom-3 left-3 z-20 flex max-h-[calc(100%-70px)] w-[min(340px,calc(100%-24px))] flex-col overflow-y-auto rounded-[20px] px-3.5 py-3 animate-in fade-in-0 slide-in-from-bottom-2 duration-200 motion-reduce:animate-none">
      <div className="flex items-center gap-2.5">
        <ChannelAvatar {...info} size={32} />
        {/* 1. le nom */}
        <b className="min-w-0 flex-1 truncate text-base font-semibold text-(--map-ink)">{info.c}</b>
        <div className="-me-1.5 flex">
          <Tool side="top" className="map-tool-sheet" aria-label="Recentrer sur cette chaîne" tip="Recentrer la carte sur cette chaîne" k="C" aria-keyshortcuts="c" onClick={() => api?.recenter()}><Crosshair /></Tool>
          <Tool side="top" className="map-tool-sheet" aria-label="Fermer la fiche" tip="Fermer la fiche" k="Échap" aria-keyshortcuts="Escape" onClick={() => api?.select(null)}><X /></Tool>
        </div>
      </div>
      <dl className="mt-1.5 grid gap-1 text-[13px] leading-snug">
        {/* 2. les viewers en direct */}
        <div className="flex gap-1.5">
          <dt className="sr-only">Viewers en direct</dt>
          <dd className="text-(--map-ink) tabular-nums">{info.live ? <><b className="font-semibold">{fmt(info.v)}</b> viewers en direct</> : "Hors ligne"}</dd>
        </div>
        {/* 3. la chaîne la plus proche : son lien le plus épais ; la part est celle de la chaîne choisie (même chiffre que l’étiquette du lien) */}
        <div className="flex min-w-0 flex-wrap items-center gap-x-1.5">
          <dt className="text-(--map-ink-muted)">Plus proche :</dt>
          <dd className="contents">
            {near ? (
              <>
                <button type="button" onClick={() => api?.select(near.c)} className="inline-flex min-h-7 min-w-0 items-center gap-1.5 rounded font-semibold text-(--map-ink) transition-colors hover:text-(--accent-cyan) focus-visible:ring-2 focus-visible:ring-(--accent-cyan) focus-visible:outline-none max-[600px]:min-h-10" title={`Choisir ${near.c} sur la carte`}>
                  <ChannelAvatar {...near} /><span className="truncate">{near.c}</span>
                </button>
                {/* la part sur sa propre ligne : le nom de la voisine n'est jamais rogné par la phrase */}
                <span className="basis-full text-(--map-ink) tabular-nums" title={`${fmt(near.n)} viewers actifs ${deC(info.c)} écrivent aussi chez ${near.c} (même chiffre que sur le trait)`}><b className="font-semibold">{pct(near.share)}</b> de ses viewers actifs y écrivent aussi</span>
                {shared && <span className="basis-full text-[12px] text-(--map-ink-muted)">{sharedChatText.pair} : part surestimée avant le 12/12/2026</span>}
              </>
            ) : <span className="text-(--map-ink-muted)">aucune chaîne reliée</span>}
          </dd>
        </div>
      </dl>
      <Spark pts={info.spark} />
      {/* le reste de l’ancienne fiche (système, voisines, passages, jeu) : dans Par chaîne ; data-open est géré par l’ancien code */}
      <Button size="sm" variant="outline" className="mt-2.5 h-9 self-start rounded-xl px-3.5 text-[13px] max-[600px]:h-12 max-[600px]:w-full" data-open={info.c}>Voir la chaîne</Button>
    </div>
  )
}
