// Panneaux fixes de la Carte (styles : playful/carte.css) : commandes et leur infobulle, état en haut à gauche, légende repliable.
// Rien ici ne dessine la carte : le moteur de l’ancien code reste seul maître de la scène.
import { useEffect, useRef, useState, useSyncExternalStore, type ComponentProps, type ReactNode, type RefObject } from "react"
import { Tooltip } from "radix-ui"
import type { MapData } from "@/legacy/bridge"
import { SHARED_CHAT_FIXED_FROM, sharedChatText } from "@/lib/overlap-days"
import { Info } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { Planete } from "@/playful/planete"
import marcheur from "@/assets/playful/nuit/marcheur.webp"

/** Écran étroit (< 600 px) : les commandes passent sous la carte. */
const NARROW = "(max-width: 599.98px)"
const watchNarrow = (f: () => void) => { const m = matchMedia(NARROW); m.addEventListener("change", f); return () => m.removeEventListener("change", f) }
export const useNarrow = () => useSyncExternalStore(watchNarrow, () => matchMedia(NARROW).matches)

/** Le ✦ d'une étoile, comme devant son nom sur la carte. */
export const Etoile = ({ nom }: { nom?: string }) => (
  <svg viewBox="0 0 16 16" className="pi-map-et" role={nom ? "img" : undefined} aria-label={nom} aria-hidden={nom ? undefined : true}><path d="M8 .8 9.9 6.1 15.2 8 9.9 9.9 8 15.2 6.1 9.9.8 8l5.3-1.9Z" /></svg>
)

/** Bouton de la carte : son infobulle (au survol et au focus clavier, Échap la ferme) dit ce qu’il fait et sa touche. */
export function Tool({ tip, k, side = "left", children, ...rest }: ComponentProps<"button"> & { tip: ReactNode; /** touche affichée dans l’infobulle */ k?: string; side?: "left" | "top" }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild><button type="button" className="pi-map-b" {...rest}>{children}</button></Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content side={side} sideOffset={10} collisionPadding={8} className="pi pi-map-infob"><span>{tip}</span>{k && <kbd className="pi-map-k">{k}</kbd>}</Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}

/** Trois exemples de couleurs de chaînes pour la légende : deux planètes sans nom. */
const EXEMPLES = [{ c: "exemple", color: "#ff4f8e" }, { c: "exemple b", color: "#35b84b" }]

/** Les clés de lecture de la carte : dans la légende posée sur la carte et dans l’aide. */
export function Cles({ d, shared }: { d: MapData; /** 2.5.1 : un lien au chat partagé probable est sur la carte */ shared?: boolean }) {
  const trait = (l: number, x: number) => <line x1={x} x2={x + 15} y1="12" y2="12" strokeWidth={l} strokeLinecap="round" />
  return (
    <dl className="pi-map-cles">
      <div><dt aria-hidden><Planete {...EXEMPLES[0]} anneau={false} /><Planete {...EXEMPLES[1]} anneau={false} /></dt><dd><b>Taille</b> : viewers en direct. Hors ligne, petite et éteinte.</dd></div>
      <div><dt aria-hidden><span className="pi-map-nom"><Etoile />Nom</span></dt><dd><b>Étoile</b> du système : le plus de viewers actifs. Plus une planète est près d’elle, plus elles en partagent.</dd></div>
      <div><dt aria-hidden><svg viewBox="0 0 66 24">{trait(2.5, 3)}{trait(6, 26)}{trait(10.5, 49)}</svg></dt><dd><b>Trait</b> : viewers actifs en commun, 10 %, 30 %, puis 50 % et plus{d.since && `, depuis le ${d.since}`}. Flèche : sens le plus fréquent.</dd></div>
      {shared && <div><dt aria-hidden><svg viewBox="0 0 66 24"><line x1="5" x2="62" y1="12" y2="12" strokeWidth="5" strokeDasharray=".1 11" strokeLinecap="round" /></svg></dt><dd><b>Pointillé</b> : {sharedChatText.pair}, part surestimée avant le 12/12/2026.</dd></div>}
      <div><dt aria-hidden><img src={marcheur} alt="" /></dt><dd><b>Passage</b> d’un chat à l’autre. Le personnage n’est pas une personne réelle.</dd></div>
      {d.groups && <div><dt aria-hidden>{d.groups.slice(0, 4).map((g) => <i key={g.i} className="pi-map-teinte" style={{ background: g.color }} />)}</dt><dd><b>Halo</b> : un groupe qui partage ses viewers.</dd></div>}
    </dl>
  )
}
export const NOTE_REPERE = "Twitch, au centre, est un repère. Les places sur la carte ne sont pas des mesures."

/** Légende repliée ou dépliée : repliée à la première visite (dépliée, elle peut couvrir des planètes), puis telle qu’on l’a laissée. */
const LEGEND_KEY = "to2-map-legend"
export const readLegend = () => { try { return localStorage.getItem(LEGEND_KEY) === "1" } catch { return false } }
export const writeLegend = (v: boolean) => { try { localStorage.setItem(LEGEND_KEY, v ? "1" : "0") } catch { /* stockage refusé : la légende restera repliée à chaque visite */ } }

/** Le clavier suit le bouton qui remplace celui qu’on vient d’actionner (replier, déplier). */
export function useSuivi() {
  const suivre = useRef(false)
  return { suivi: () => { suivre.current = true }, prend: (el: HTMLButtonElement | null) => { if (el && suivre.current) { suivre.current = false; el.focus({ preventScroll: true }) } } }
}

export function MapLegend({ d, open, onOpen, shared, cache }: { d: MapData; shared?: boolean; open: boolean; onOpen: (v: boolean) => void; cache?: boolean }) {
  const { suivi, prend } = useSuivi()
  const bascule = (v: boolean) => { suivi(); onOpen(v) }
  return (
    <aside data-hud-zone={cache ? undefined : "legend"} data-panneau="legende" data-bouton={open ? undefined : ""} data-cache={cache ? "" : undefined} aria-label="Légende de la carte" className={open ? "pi-map-p pi-map-leg pi-map-defile" : "pi-map-p pi-map-leg"}>
      {open ? (
        <>
          <div className="pi-bt"><h2>Légende</h2><button ref={prend} type="button" className="pi-btn pi-clair pi-rond" aria-expanded aria-label="Replier la légende" onClick={() => bascule(false)}><Ic n="bas" /></button></div>
          <Cles d={d} shared={shared} />
          <p className="pi-note">{NOTE_REPERE}</p>
        </>
      ) : <button ref={prend} type="button" className="pi-btn pi-clair" aria-expanded={false} onClick={() => bascule(true)}><Ic n="info" />Légende</button>}
    </aside>
  )
}

type Radar = { mood: string; hidden: string; why: string; view: string; log: string }
const SILENT: Radar = { mood: "", hidden: "", why: "", view: "", log: "" }

/**
 * Ce que le moteur écrit dans son bandeau « radar » (activité des chats, noms masqués, pause, Globe, rotation, dernier
 * passage). Le bandeau d’origine reste dans la page, invisible : on le recopie ici à chaque changement.
 */
function useRadar(radar: RefObject<HTMLDivElement | null>) {
  const [s, setS] = useState(SILENT)
  useEffect(() => {
    const el = radar.current
    if (!el) return
    let last = ""
    const read = () => {
      const text = (q: string) => (el.querySelector(q)?.textContent ?? "").replace(/^\s*·\s*/, "")
      const log = el.querySelector(".radar-log")
      const next: Radar = { mood: text(".radar-hud .act"), hidden: text(".radar-hud .hid"), why: el.querySelector(".radar-hud")?.getAttribute("title") ?? "", view: text(".radar-hud .cap"), log: log?.classList.contains("on") ? (log.textContent ?? "") : "" }
      const key = JSON.stringify(next)
      if (key !== last) { last = key; setS(next) }
    }
    const watch = new MutationObserver(read)
    watch.observe(el, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class", "title"] })
    read()
    return () => watch.disconnect()
  }, [radar])
  return s
}

const LANGS: Record<string, string> = { fr: "francophones", en: "anglophones", autre: "(autres langues)" }

/** Ce que la carte montre, en une ligne : combien de chaînes, avec quels filtres, et depuis quand les liens sont calculés. */
export function Portee({ d }: { d: MapData }) {
  const n = d.live.on ? d.live.count : d.live.total
  const lang = d.view === "sel" ? "" : (LANGS[d.status.lang] ?? "")
  const min = d.mins?.find((m) => m.on && m.key !== "0")
  const suite = [d.status.game, min && `${min.key} viewers et plus`, d.since && `liens depuis le ${d.since}`].filter(Boolean)
  return <>{d.empty ? "Carte en attente" : <><b>{n} chaîne{n > 1 ? "s" : ""}{lang && ` ${lang}`}</b>{d.live.on ? " en direct" : ", hors ligne comprises"}</>}{suite.map((s) => ` · ${s}`).join("")}</>
}

/** Quelles chaînes sont sur la carte : dit dans l’aide et dans « Ce que montre la carte ». */
export const scopeText = (d: MapData) => (d.view === "all" ? "Les chaînes suivies" : d.view === "sel" ? "Les chaînes cochées, quelle que soit la langue" : "Les chaînes avec au moins 5 viewers actifs") + (d.live.on ? " en direct en ce moment" : ", hors ligne comprises (planètes éteintes)")

/**
 * En haut à gauche : le bouton Menu, l’activité des chats et le « ⓘ » qui dit ce que montre la carte. Dessous, quand il y a lieu :
 * l’état de la vue (pause, Globe, rotation, noms masqués) et le dernier signal, annoncé aux lecteurs d’écran.
 */
export function MapStatus({ d, radar, menu, cache }: { d: MapData; radar: RefObject<HTMLDivElement | null>; /** le bouton Menu (sur téléphone, il est sous la carte) */ menu: ReactNode; cache?: boolean }) {
  const r = useRadar(radar)
  const [n, unite] = r.mood.split(/\s(?=msg)/)
  const vue = [r.view, r.hidden].filter(Boolean).join(" · ")
  return (
    <div data-hud-zone={cache ? undefined : "status"} data-cache={cache ? "" : undefined} className="pi-map-hg">
      <div className="pi-map-lig">
        {menu}
        <div className="pi-map-stat">
          {r.mood && <><i aria-hidden className="pi-pt" /><p>{unite ? <><b>{n}</b> {unite} dans le chat</> : "Chat calme"}</p></>}
          {!r.mood && <p>Ce que montre la carte</p>}
          <Info titre="Ce que montre la carte" label="Ce que montre la carte">
            <p>{scopeText(d)}{d.since && <>, avec les liens depuis le <b>{d.since}</b></>}.</p>
            <p><b>Une planète</b> est une chaîne ; sa <b>taille</b> dit ses viewers en direct. Hors ligne, elle est petite et éteinte.</p>
            <p><b>Traits, groupes et passages</b> ne disent pas l’instant : ils sont calculés sur tout le détail gardé{d.since && <>, <b>depuis le {d.since}</b></>}.</p>
            {d.sinceDay && d.sinceDay < SHARED_CHAT_FIXED_FROM && <p><b>Chat partagé</b> : {sharedChatText.note} Sur la carte, leurs traits sont en pointillé.</p>}
            <p><b>Les places sur la carte ne sont pas des mesures</b> : seule la distance d’une planète à son étoile suit la part de viewers en commun.</p>
            {r.hidden && <p><b>{r.hidden}</b>. {r.why}.</p>}
          </Info>
        </div>
      </div>
      <div className="pi-map-suite">
        {vue && <p title={r.why || undefined} className="pi-map-etq">{vue}</p>}
        <div role="status">{r.log && <p title={r.log} className="pi-map-etq">{r.log}</p>}</div>
      </div>
    </div>
  )
}
