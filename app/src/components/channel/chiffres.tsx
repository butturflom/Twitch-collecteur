// Les indicateurs de tête de « Par chaîne ». Ce que Twitch annonce et ce que le chat montre restent dans deux plateaux séparés, comme
// dans la Vue d'ensemble (CALCULS.md). Chiffres et mini-barres (au pas de la période) : renderChannel dans legacy.js. Tant que les résumés
// ne sont pas lus, les barres reprennent les dernières journées de l'historique (useHistory) et la journée en cours.
import { fmt } from "@/lib/format"
import { addDays } from "@/lib/rollup-memo"
import { PAS_DIT } from "@/lib/periodes"
import { dayKey } from "@/lib/time"
import { Chiffre } from "@/components/overview/chiffres"
import { Couvert, nb } from "@/playful/briques"
import { useImages, type NomObjet } from "@/playful/images"
import { MiniBarres, MiniCourbe, type Journee } from "@/playful/mini"
import type { ChannelData, HistoryDay, Kpi, LiveToday } from "@/legacy/bridge"

/** Un chiffre sans tracé : objet, valeur, titre, précision sur une ou deux lignes. */
function Mini({ objet, k, titre }: { objet: NomObjet; k: Kpi | undefined; titre: string }) {
  const images = useImages(), v = nb(k?.value ?? "—")
  return (
    <article className="pi-kpi pi-mini">
      <img src={images[objet]} alt="" />
      <span className="pi-val" data-vide={v === "—" ? "" : undefined} data-long={v.length > 8 ? "" : undefined}>{v}</span>
      <h3>{titre}</h3>
      {k?.hint && <p className="pi-hint">{k.hint.split(" · ").map((x, i) => <span key={i}>{nb(x)}</span>)}</p>}
      <Couvert source={k?.src} depuis={k?.depuis} />
    </article>
  )
}

/** Sur « Aujourd'hui », l'ancien code retire « Viewers max » des indicateurs : on reprend celui du live du jour, déjà calculé. */
function picDuJour(live: LiveToday | null): Kpi {
  const pic = live?.total?.peak ?? live?.today[0]?.peak ?? null, moy = live?.total?.avg ?? live?.today[0]?.avg ?? null, n = live?.today.length ?? 0
  return {
    label: "Viewers max", value: pic == null ? "—" : fmt(pic),
    hint: !n ? (live?.noData ? "aucun relevé aujourd’hui" : "pas de live relevé aujourd’hui") : `${n > 1 ? `${n} lives aujourd’hui` : "live du jour"}${moy != null ? ` · moyenne : ${fmt(moy)}` : ""}`,
  }
}

export function Chiffres({ d, jours }: { d: ChannelData; /** les journées passées, quand elles sont lues */ jours: HistoryDay[] | undefined }) {
  const K = (label: string) => d.main.find((k) => k.label === label)
  const relu = K("Viewers max"), msgs = K("Messages")
  const max = d.gamesInLive ? picDuJour(d.live) : relu && { ...relu, hint: relu.hint || (d.hasApi ? "pas de live relevé sur la période" : "demande l’API Twitch") }
  // sept journées : les six dernières terminées et aujourd'hui quand c'est la période choisie, sinon les sept dernières terminées
  const auj = dayKey(Date.now())
  const barres = (passe: (x: HistoryDay) => number | null, jour: number | null): Journee[] => {
    if (!jours?.length) return []
    const par = new Map(jours.map((x) => [x.d, passe(x)]))
    const cols: Journee[] = Array.from({ length: d.gamesInLive ? 6 : 7 }, (_, i) => addDays(auj, i - (d.gamesInLive ? 6 : 7))).map((x) => ({ d: x, v: par.get(x) ?? null }))
    return d.gamesInLive ? [...cols, { d: auj, v: jour, today: true }] : cols
  }
  const pics = d.bars?.pics ?? barres((x) => x.peak || null, d.live?.total?.peak ?? d.live?.today[0]?.peak ?? null)
  const actifs = d.bars?.actifs ?? barres((x) => x.chatters, d.alsoDays == null ? d.alsoBase || null : null)
  const heures = !!d.bars && d.hist.auj, pas = heures ? "heure par heure" : PAS_DIT[d.hist.pas], moyenne = d.hist.pas !== "jour"
  return (
    <div className="pi-kpis pi-cha-k" role="region" aria-label="Indicateurs de la chaîne">
      <div className="pi-bac" role="group" aria-label="Sur Twitch, nombre annoncé">
        <p className="pi-src"><i className="pi-pt" style={{ background: "var(--pi-twitch)" }} />Sur Twitch · nombre annoncé</p>
        <div className="pi-kt">
          <Chiffre objet="tv" titre="Viewers max" indice={max?.hint} valeur={max?.value ?? null}><MiniBarres cols={pics} label="Pic de viewers" legende={moyenne ? `pic, ${pas}` : pas} /><Couvert source={d.gamesInLive ? undefined : max?.src} /></Chiffre>
          <Mini objet="coeur" k={K("Followers")} titre="Followers" />
        </div>
      </div>
      <div className="pi-bac" role="group" aria-label="Dans le chat, viewers actifs">
        <p className="pi-src"><i className="pi-pt" style={{ background: "var(--pi-chat)" }} />Dans le chat · viewers actifs</p>
        <div className="pi-kc">
          <Chiffre objet="beans" titre="Viewers actifs uniques" indice={K("Viewers actifs uniques")?.hint || "ont écrit au moins un message"} valeur={K("Viewers actifs uniques")?.value ?? null}><MiniBarres cols={actifs} label="Viewers actifs" legende={heures ? `arrivées, ${pas}` : moyenne ? `par jour, ${pas}` : pas} /><Couvert source={K("Viewers actifs uniques")?.src} /></Chiffre>
          <Chiffre objet="bulle" titre="Messages" indice={msgs?.hint || undefined} valeur={msgs?.value ?? null}>
            {msgs?.trend && msgs.trend.length > 1 && <><MiniCourbe pts={msgs.trend} label={msgs.trendLabel ?? ""} /><p className="pi-leg">{msgs.trendLabel}</p></>}
            <Couvert source={msgs?.src} />
          </Chiffre>
          <Mini objet="chrono" k={K("Écrivent chaque minute")} titre="Écrivent chaque minute" />
        </div>
      </div>
    </div>
  )
}
