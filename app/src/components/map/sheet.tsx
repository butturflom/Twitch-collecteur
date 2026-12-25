// Fiche de la chaîne choisie sur la Carte (2.1.2, D9-18) : trois informations seulement — le nom, les viewers en direct, la
// chaîne la plus proche avec la part de ses viewers actifs qui y écrivent aussi — et une micro-courbe des viewers du jour. Tout le reste
// (voisines, passages) est dans Par chaîne, derrière « Voir la chaîne ». En bas à gauche ; styles : playful/carte.css.
import type { MapApi, MapNotice } from "@/legacy/bridge"
import type { Etoiles } from "@/components/map/constellation"
import { fmt, pct } from "@/lib/format"
import { sharedChatText } from "@/lib/overlap-days"
import { nb } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { Planete } from "@/playful/planete"

/** « de » devant un nom de chaîne, élidé devant une voyelle (« Fiche d’orbitale »). */
export const deC = (c: string) => (/^[aeiouyhàâéèêëîïôöûü]/i.test(c) ? "d’" : "de ") + c

type Info = NonNullable<MapNotice["info"]>
const hm = (t: number) => new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })

/** Micro-courbe des viewers relevés aujourd’hui (nombre annoncé par Twitch). Les trous (hors live, relevés manquants) coupent la ligne.
 *  Sans au moins deux relevés, rien n’est dessiné et la fiche le dit. */
function Jour({ pts }: { pts: Info["spark"] }) {
  const ok = pts.filter((p): p is [number, number] => p[1] != null)
  if (ok.length < 2) return <p className="pi-note">Pas assez de relevés de viewers aujourd’hui pour une courbe.</p>
  const W = 300, H = 54, t0 = ok[0][0], t1 = ok[ok.length - 1][0], lo = Math.min(...ok.map((p) => p[1])), hi = Math.max(...ok.map((p) => p[1]))
  const x = (t: number) => ((t - t0) / (t1 - t0 || 1)) * (W - 6) + 3
  const y = (v: number) => H - 5 - ((v - lo) / (hi - lo || 1)) * (H - 12)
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
  const d = runs.join(""), last = ok[ok.length - 1]
  const label = `Viewers relevés aujourd’hui, de ${hm(t0)} à ${hm(t1)} : entre ${fmt(lo)} et ${fmt(hi)}, ${fmt(last[1])} au dernier relevé`
  return (
    <figure className="pi-map-jour">
      <svg role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
        <title>{label}</title>
        <path d={d} stroke="var(--pi-tube-ombre)" strokeWidth={4} transform="translate(0 .9)" vectorEffect="non-scaling-stroke" />
        <path d={d} stroke="var(--pi-tube)" strokeWidth={3.4} vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption><span>{hm(t0)}</span><span>aujourd’hui · {fmt(lo)} à {fmt(hi)} viewers</span><span>{hm(t1)}</span></figcaption>
    </figure>
  )
}

export function MapSheet({ info, api, jeu, choix, shared, cache }: { info: Info; api: MapApi | null; /** jeu du live en cours */ jeu?: string | null; choix: Etoiles; /** 2.5.1 : la paire (chaîne, plus proche) est au chat partagé probable */ shared?: boolean; /** le menu prend la place */ cache?: boolean }) {
  const near = info.near, choisie = choix.stars.includes(info.c)
  return (
    <div role="region" data-hud-zone={cache ? undefined : "sheet"} data-panneau="fiche" data-cache={cache ? "" : undefined} aria-label={`Fiche ${deC(info.c)}`} className="pi-map-p pi-map-fiche pi-map-defile">
      <div className="pi-map-fh">
        <Planete c={info.c} color={info.color} img={info.img} grande dort={!info.live} />
        <div>
          <h2 data-long={info.c.length > 12 ? "" : undefined}>{info.c}</h2>
          <p>{info.live ? <span className="pi-live"><i aria-hidden className="pi-pt" />En direct</span> : <span className="pi-live" data-off="">Hors ligne</span>}<span>{info.role}</span></p>
        </div>
        <div className="pi-map-fa">
          <button type="button" className="pi-btn pi-clair pi-rond" aria-label="Recentrer sur cette chaîne (C)" title="Recentrer sur cette chaîne (C)" onClick={() => api?.recenter()}><Ic n="viser" /></button>
          <button type="button" className="pi-btn pi-clair pi-rond" aria-label="Fermer la fiche (Échap)" title="Fermer la fiche (Échap)" onClick={() => api?.select(null)}><Ic n="croix" /></button>
        </div>
      </div>
      {info.live && <div className="pi-net"><b>{fmt(info.v)}</b><span><strong>viewers en ce moment</strong>{jeu && <><br />{jeu}</>}</span></div>}
      {/* la chaîne la plus proche : son lien le plus épais ; la part est celle de la chaîne choisie (même chiffre que l’étiquette du lien) */}
      <p className="pi-map-pr">
        {near ? (
          <>
            Plus proche : <button type="button" className="pi-map-voisine" title={`Choisir ${near.c} sur la carte`} onClick={() => api?.select(near.c)}>{near.c}</button><br />
            <span title={`${fmt(near.n)} viewers actifs ${deC(info.c)} écrivent aussi chez ${near.c} (même chiffre que sur le trait)`}><strong>{nb(pct(near.share))}</strong> de ses viewers actifs y écrivent aussi</span>
            {shared && <><br />{sharedChatText.pair} : part surestimée avant le 12/12/2026</>}
          </>
        ) : "Aucune chaîne reliée sur la carte."}
      </p>
      <Jour pts={info.spark} />
      {/* le reste de l’ancienne fiche (voisines, passages) : dans Par chaîne ; data-open est géré par l’ancien code */}
      <div className="pi-map-act">
        <button type="button" className="pi-btn pi-vif" data-open={info.c}>Voir la chaîne<Ic n="fleche" /></button>
        <button type="button" className="pi-btn pi-clair" disabled={choix.plein && !choisie} title={choix.plein && !choisie ? "3 chaînes : c’est le maximum" : undefined} onClick={() => (choisie ? choix.retire(info.c) : choix.ajoute(info.c))}>{choisie ? "Retirer de" : "Ajouter à"} ma constellation</button>
      </div>
    </div>
  )
}
