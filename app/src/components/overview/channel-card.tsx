// Vue d'ensemble → « En direct et chaînes » : une carte par chaîne en live (ou d'état inconnu, sans API Twitch), une ligne par chaîne
// hors ligne avec sa planète endormie. Toute la carte et toute la ligne mènent à « Par chaîne » (data-open, géré par le pont legacy).
// 12 cartes (6 sur téléphone) et 5 lignes visibles, le reste derrière un bouton.
import { useState } from "react"
import { fmt, fmt1, pct } from "@/lib/format"
import { sentence, show } from "@/components/lang-badge"
import { usePhone } from "@/lib/use-phone"
import { Couvert, Jauge, nb, Suite } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { Planete } from "@/playful/planete"
import { CHAINES } from "./hero"
import type { ChannelInfo } from "@/legacy/bridge"

const PIC = "Le pic de viewers relevé sur la période (un relevé toutes les 2 minutes environ)"
const ACTIFS = "Viewers différents qui ont écrit au moins un message sur la période"
/** Compte de la période : sans aucun relevé, « 0 » n'est pas une mesure (« — »). */
const compte = (n: number | null, noData: boolean) => (n == null || (noData && n === 0) ? "—" : nb(fmt(n)))
// la période d'après les résumés, sinon le détail ; un chiffre que les résumés n'ont pas reste « — », jamais celui du détail
const pic = (ch: ChannelInfo) => (ch.roll ? ch.roll.peak : ch.peak)
const actifs = (ch: ChannelInfo) => (ch.roll ? ch.roll.uniq : ch.uniq)
const messages = (ch: ChannelInfo) => (ch.roll ? ch.roll.msgs : ch.msgs)
const max = (ch: ChannelInfo) => { const v = pic(ch); return v != null ? nb(fmt(v)) : "—" }
const vide = (ch: ChannelInfo, noData: boolean) => noData && !ch.roll

const Langue = ({ langs }: { langs: string[] }) => (langs?.length ? <span className="pi-langue" title={sentence(langs)} aria-label={sentence(langs)}>{langs.map(show).join(" · ")}</span> : null)

function Carte({ ch, noData }: { ch: ChannelInfo; noData: boolean }) {
  const chiffres: [string, string, string][] = [
    ["Max", max(ch), PIC],
    ["Actifs", compte(actifs(ch), vide(ch, noData)), ch.roll?.uniq != null ? ACTIFS + " (journées terminées, aujourd’hui exclu)" : ACTIFS],
    ["Msg", compte(messages(ch), vide(ch, noData)), "Messages sur la période"],
    ["Msg/min", ch.recent != null ? nb(fmt1(ch.recent)) : "—", "Messages par minute sur les 5 dernières minutes"],
  ]
  return (
    <button type="button" data-open={ch.c} title={`${ch.c} : voir le détail dans Par chaîne`} className="pi-carte pi-ch">
      <span className="pi-ch-h">
        <Planete {...ch} />
        <span>
          <span className="pi-nom"><span>{ch.c}</span><Langue langs={ch.langs} /></span>
          <small>{ch.live === true ? ch.game || "En live" : "État inconnu"}</small>
        </span>
        {ch.live === true && ch.viewers != null && <span className="pi-vv">{nb(fmt(ch.viewers))}<small>viewers</small></span>}
      </span>
      <dl>{chiffres.map(([t, v, aide]) => <div key={t} title={aide}><dt>{t}</dt><dd>{v}</dd></div>)}</dl>
      {ch.wrote != null && (
        <>
          <span className="pi-ecrit" title="Part des viewers qui ont écrit pendant ce live"><span>Ont écrit pendant ce live</span><span>{nb(pct(ch.wrote))}</span></span>
          <Jauge part={ch.wrote} />
        </>
      )}
    </button>
  )
}

function Ligne({ ch, noData }: { ch: ChannelInfo; noData: boolean }) {
  return (
    <li>
      <button type="button" data-open={ch.c} title={`${ch.c} : voir le détail dans Par chaîne`}>
        <Planete {...ch} dort />
        <span className="pi-nom"><span>{ch.c}</span><Langue langs={ch.langs} /></span>
        <span className="pi-hl-m">
          <span title={PIC}>Viewers max <b>{max(ch)}</b></span>
          <span title={ACTIFS}>Actifs <b>{compte(actifs(ch), vide(ch, noData))}</b></span>
          <span>Messages <b>{compte(messages(ch), vide(ch, noData))}</b></span>
        </span>
        <Ic n="chevron" />
      </button>
    </li>
  )
}

export function Chaines({ channels, noData, detail }: { channels: ChannelInfo[]; /** aucun relevé sur la période */ noData: boolean; /** résumés pas lus : les chiffres viennent du détail */ detail: boolean }) {
  const [cartes, setCartes] = useState(false)
  const [lignes, setLignes] = useState(false)
  const limite = usePhone() ? 6 : 12, LIGNES = 5
  const live = channels.filter((c) => c.live !== false), hors = channels.filter((c) => c.live === false)
  const enLive = live.some((c) => c.live === true)
  // une seule chaîne de plus que la limite est montrée d'emblée : un bouton prendrait la même place
  const coupeC = live.length > limite + 1, coupeL = hors.length > LIGNES + 1
  return (
    <div role="region" aria-label={CHAINES}>
      <h2 className="pi-st">{CHAINES}</h2>
      {channels.length === 0 ? (
        <p className="pi-hors">Ajoute des chaînes avec le bouton « Ajouter un streamer ».</p>
      ) : (
        <>
          {detail && <p className="pi-couvre"><Couvert source="pres" /></p>}
          <h3 className="pi-ss">{live.length === 0 ? "Aucune chaîne en live en ce moment" : `${enLive ? "Chaînes en live" : "Chaînes suivies"} (${live.length})`}</h3>
          {live.length > 0 && <div className="pi-cc">{(coupeC && !cartes ? live.slice(0, limite) : live).map((ch) => <Carte key={ch.c} ch={ch} noData={noData} />)}</div>}
          {coupeC && <Suite ouvert={cartes} onToggle={() => setCartes((o) => !o)} reste={live.length - limite} noun={["chaîne en live", "chaînes en live"]} />}
          {hors.length > 0 && (
            <>
              <h3 className="pi-ss" style={{ marginTop: "calc(1.4 * var(--u))" }}>Hors ligne ({hors.length})</h3>
              <ul className="pi-carte pi-hl">{(coupeL && !lignes ? hors.slice(0, LIGNES) : hors).map((ch) => <Ligne key={ch.c} ch={ch} noData={noData} />)}</ul>
              {coupeL && <Suite ouvert={lignes} onToggle={() => setLignes((o) => !o)} reste={hors.length - LIGNES} noun={["chaîne hors ligne", "chaînes hors ligne"]} />}
            </>
          )}
        </>
      )}
    </div>
  )
}
