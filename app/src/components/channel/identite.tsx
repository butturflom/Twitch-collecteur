// En tête de « Par chaîne », partagé par les trois onglets : la chaîne dans son ciel (le moment illustré de la page), son direct ou son
// dernier live connu, le choix de la chaîne, puis ses indicateurs secondaires, toujours visibles.
import { sentence, show } from "@/components/lang-badge"
import { fmt } from "@/lib/format"
import { VITRINE } from "@/lib/mode-vitrine"
import { API_NOTE } from "@/components/shared/blocks"
import { Couvert, nb, Titre } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { useImages } from "@/playful/images"
import { Planete } from "@/playful/planete"
import { ChannelSwitcher } from "./channel-switcher"
import type { ChannelData, Kpi } from "@/legacy/bridge"

/** Ce que fait la chaîne : son direct, ses lives du jour, ou son dernier live connu. */
function Etat({ d }: { d: ChannelData }) {
  const { ch, live } = d, today = live?.today ?? [], last = live?.last
  if (ch.live === true) {
    const depuis = live?.twitchStart || ch.since
    const suite = [ch.game, depuis && `depuis ${depuis}`].filter(Boolean)
    return (
      <>
        <div className="pi-net">
          {ch.viewers != null && <b>{nb(fmt(ch.viewers))}</b>}
          <span>{ch.viewers != null && <><strong>viewers en ce moment</strong><br /></>}{suite.map((x, i) => <span key={i}>{i > 0 && <br />}{x}</span>)}</span>
        </div>
        {ch.title && <p title={ch.title}>{ch.title}</p>}
      </>
    )
  }
  if (!live) return <p className="pi-gros">{API_NOTE} pour connaître l’état du direct.</p>
  if (today.length) {
    const pic = live.total?.peak ?? today[0].peak
    return <p className="pi-gros"><b>{today.length > 1 ? `${today.length} lives aujourd’hui` : "Un live aujourd’hui"}</b>, {today.length > 1 ? "terminés" : "terminé"}{pic != null && <><br />pic <b>{nb(fmt(pic))}</b> viewers</>}</p>
  }
  if (last) return <p className="pi-gros">Dernier live relevé : <b>{nb(last.day)}</b>{last.dur && ` · ${last.dur}`}{last.peak != null && <><br />pic <b>{nb(fmt(last.peak))}</b> viewers</>}</p>
  return <p className="pi-gros">Aucun live dans les relevés gardés.</p>
}

export function Identite({ d }: { d: ChannelData }) {
  const { ch } = d, images = useImages()
  return (
    <div role="region" aria-label={`Chaîne ${ch.c}`} className="pi-carte pi-scene pi-premier pi-cha">
      <div className="pi-podium" aria-hidden><Planete {...ch} grande /><img src={ch.live === true ? images.antenne : images.veille} alt="" /></div>
      <div className="pi-scene-t">
        <div className="pi-cha-l">
          {ch.live != null && <span className="pi-live" data-off={ch.live ? undefined : ""}>{ch.live ? <><i className="pi-pt" />En direct</> : "Hors ligne"}</span>}
          {ch.langs?.length > 0 && <span className="pi-langue" title={sentence(ch.langs)} aria-label={sentence(ch.langs)}>{ch.langs.map(show).join(" · ")}</span>}
        </div>
        <h2 data-long={ch.c.length > 14 ? "" : undefined}>{ch.c}</h2>
        <Etat d={d} />
        <div className="pi-actions">
          <ChannelSwitcher list={d.list} current={ch.c} />
          {/* vitrine : aucun lien vers Twitch (un nom fictif pourrait coïncider avec un vrai compte) */}
          {!VITRINE && <a href={`https://www.twitch.tv/${encodeURIComponent(ch.c)}`} target="_blank" rel="noopener" className="pi-btn pi-clair">Ouvrir sur Twitch<Ic n="sortir" /></a>}
        </div>
      </div>
    </div>
  )
}

/** Communauté, soutiens, modération : les indicateurs secondaires (« more » dans renderChannel, legacy.js). */
export function Autres({ more }: { more: Kpi[] }) {
  return (
    <div role="region" aria-label="Autres indicateurs" className="pi-carte pi-bloc">
      <Titre icone="cible" fin={<span className="pi-unite">sur la période choisie</span>}>Autres indicateurs</Titre>
      <dl className="pi-la">
        {more.map((k) => <div key={k.label}><dt>{k.label}</dt><dd data-vide={k.value === "—" ? "" : undefined}>{nb(k.value)}</dd>{k.hint && <dd className="pi-la-h">{nb(k.hint)}</dd>}{(k.depuis ?? k.src) && <dd className="pi-la-h"><Couvert source={k.src} depuis={k.depuis} /></dd>}</div>)}
      </dl>
    </div>
  )
}
