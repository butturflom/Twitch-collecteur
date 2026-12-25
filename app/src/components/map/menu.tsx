// Menu de la Carte (styles : playful/carte.css) : un panneau à gauche, ouvert par le bouton « Menu » (ou sous la carte sur téléphone), en
// quatre rubriques. La carte garde toute la largeur et reste visible à droite du panneau : chaque réglage se voit tout de suite.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { Tabs } from "radix-ui"
import { sentence, show } from "@/components/lang-badge"
import { Etoile } from "@/components/map/chrome"
import { fmt } from "@/lib/format"
import type { MapApi, MapData, MapNotice } from "@/legacy/bridge"
import { pluriel } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { Planete } from "@/playful/planete"

const act = (...a: Parameters<NonNullable<Window["mapAction"]>>) => window.mapAction?.(...a)

export type Rubrique = "filtres" | "vue" | "aller" | "journal"
const RUBRIQUES: [Rubrique, string][] = [["filtres", "Filtres"], ["vue", "Vue"], ["aller", "Aller à"], ["journal", "Journal"]]
/** En développement, ?menu=vue (ou aller, journal) ouvre le menu sur cette rubrique : sert aux captures d'écran. */
export const rubriqueDev = (): Rubrique | null => {
  const m = import.meta.env.DEV ? new URLSearchParams(location.search).get("menu") : null
  return m == null ? null : RUBRIQUES.some(([k]) => k === m) ? (m as Rubrique) : "filtres"
}
type Opt = { key: string; label: string; on: boolean; count?: number }

/** Combien de filtres ne sont pas à leur valeur d'origine : dit sur le bouton Menu. */
export const filtresActifs = (d: MapData) =>
  Number(!d.live.on) + Number(!!d.langs?.some((l) => l.on && l.key !== "*")) + Number(!!d.games?.some((g) => g.on && g.key !== "*")) + Number(!!d.mins?.some((m) => m.on && m.key !== "0"))

const sansAccent = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
export const contient = (nom: string, q: string) => sansAccent(nom).includes(sansAccent(q.trim()))

/** Une rangée d'options, une seule active. */
const Choix = ({ label, items, onPick, note }: { label: string; items: Opt[]; onPick: (k: string) => void; note?: string }) => (
  <div className="pi-map-fl">
    <h3>{label}</h3>
    <div role="group" aria-label={label} className="pi-map-puces">
      {items.map((o) => <button key={o.key} type="button" aria-pressed={o.on} onClick={() => onPick(o.key)}>{o.label}{o.count != null && <i className="pi-map-n">{o.count}</i>}</button>)}
    </div>
    {note && <p className="pi-note">{note}</p>}
  </div>
)

const Filtres = ({ d }: { d: MapData }) => (
  <>
    <div className="pi-map-defile">
      <Choix label="Statut" items={[{ key: "live", label: "En direct", count: d.live.count, on: d.live.on }, { key: "all", label: "Avec les hors ligne", count: d.live.total, on: !d.live.on }]} onPick={(k) => act("live", k)} />
      {d.langs && <Choix label="Langue" items={d.langs} onPick={(k) => act("lang", k)} note="La langue vaut aussi pour les autres pages." />}
      {d.games && <Choix label="Jeu en cours" items={d.games} onPick={(k) => act("game", k)} note="Le jeu du live en ce moment. Une chaîne hors ligne n’en a pas." />}
      {d.mins && <Choix label="Audience minimale" items={d.mins} onPick={(k) => act("min", k)} note="En viewers en direct, pour alléger une carte chargée." />}
    </div>
    <button type="button" className="pi-btn pi-clair pi-map-raz" disabled={!filtresActifs(d)} onClick={() => act("reset")}>Réinitialiser les filtres</button>
  </>
)

/** Une chaîne d'un groupe : un clic la choisit sur la carte. */
const Membre = ({ c, color, img, go }: { c: string; color: string; img: string; go: (c: string) => void }) => (
  <button type="button" className="pi-map-qui" onClick={() => go(c)}><Planete c={c} color={color} img={img} /><span>{c}</span></button>
)

const VUES: [MapData["view"], string, string][] = [
  ["all", "Toutes les chaînes", "Toutes les chaînes suivies."],
  ["groups", "Groupes", "Au moins 5 viewers actifs, une couleur par groupe qui partage ses viewers."],
  ["sel", "Ma sélection", "Seulement les chaînes que tu coches, au moins 2."],
]
function Vue({ d, api, grp, go }: { d: MapData; api: MapApi | null; grp: number | null; go: (c: string) => void }) {
  const [q, setQ] = useState("")
  const vues = useMemo(() => (d.pick ?? []).filter((c) => contient(c.c, q)), [d.pick, q])
  return (
    <div className="pi-map-defile">
      <div role="group" aria-label="Vue de la carte" className="pi-map-vues">
        {VUES.map(([k, nom, texte]) => <button key={k} type="button" className="pi-map-opt" aria-pressed={d.view === k} onClick={() => act("view", k)}><b>{nom}</b><small>{texte}</small></button>)}
      </div>

      {d.pick && (
        <>
          <label className="pi-champ"><Ic n="loupe" /><span className="pi-lu">Chercher une chaîne à cocher</span><input type="text" autoComplete="off" spellCheck={false} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher une chaîne…" /></label>
          <div className="pi-map-tc">
            <span><b>{d.picked}</b> {pluriel(d.picked, "cochée")}</span>
            <button type="button" className="pi-lien" onClick={() => act("pick", vues.map((c) => c.c), true)}>Tout cocher</button>
            <button type="button" className="pi-lien" onClick={() => act("pick", vues.map((c) => c.c), false)}>Tout décocher</button>
          </div>
          <ul className="pi-map-l">
            {vues.map((c) => (
              <li key={c.c}>
                <label>
                  <input type="checkbox" checked={c.on} onChange={(e) => act("pick", c.c, e.target.checked)} />
                  <Planete c={c.c} color={c.color} img={c.img} /><b>{c.c}</b>{c.langs?.length > 0 && <span className="pi-langue" title={sentence(c.langs)} aria-label={sentence(c.langs)}>{c.langs.map(show).join(" · ")}</span>}
                  <span className="pi-map-v">{fmt(c.n)} {pluriel(c.n, "actif")}</span>
                </label>
              </li>
            ))}
            {!vues.length && <li className="pi-note">Aucune chaîne suivie de ce nom.</li>}
          </ul>
        </>
      )}

      {d.groups && (
        <ul className="pi-map-grps">
          {d.groups.map((g) => (
            <li key={g.i}>
              <button type="button" className="pi-map-opt" aria-pressed={grp === g.i} onClick={() => api?.group(grp === g.i ? null : g.i)}>
                <i aria-hidden className="pi-map-teinte" style={{ background: g.color }} />
                <span><b>{g.members.map((m) => m.c).join(", ")}</b><small>Groupe {g.i + 1} · {g.members.length} chaînes · {fmt(g.viewers)} viewers actifs</small></span>
              </button>
              {grp === g.i && <div className="pi-map-membres">{g.members.map((m) => <Membre key={m.c} {...m} go={go} />)}</div>}
            </li>
          ))}
        </ul>
      )}
      {d.groups && d.solo.length > 0 && (
        <>
          <p className="pi-note"><b>{d.solo.length > 1 ? "Isolées" : "Isolée"}</b>, aucun lien fort :</p>
          <div className="pi-map-membres">{d.solo.map((m) => <Membre key={m.c} {...m} go={go} />)}</div>
        </>
      )}
    </div>
  )
}

/** « Aller à une chaîne » : une recherche qui filtre la liste, au lieu d'un menu déroulant de 100 noms. */
function Aller({ d, go }: { d: MapData; go: (c: string) => void }) {
  const [q, setQ] = useState("")
  const liste = d.places.filter((p) => contient(p.c, q))
  if (!d.places.length) return <p className="pi-note">Aucune chaîne sur la carte.</p>
  return (
    <>
      <label className="pi-champ"><Ic n="loupe" /><span className="pi-lu">Chercher une chaîne sur la carte</span><input type="text" autoComplete="off" spellCheck={false} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher une chaîne…" /></label>
      <ul className="pi-map-defile pi-map-l">
        {liste.map((p) => (
          <li key={p.c}><button type="button" onClick={() => go(p.c)}><Planete c={p.c} color={p.color} img={p.img} dort={!p.live} /><b>{p.c}</b>{p.et && <Etoile nom="étoile" />}<span className="pi-map-v">{p.live ? `${fmt(p.v)} viewers` : "hors ligne"}</span></button></li>
        ))}
        {!liste.length && <li className="pi-note">Aucune chaîne de ce nom sur la carte.</li>}
      </ul>
    </>
  )
}

function Journal({ d, log, go }: { d: MapData; log: NonNullable<MapNotice["log"]>; go: (c: string) => void }) {
  if (!log.length) return <p className="pi-note">Aucun passage depuis l’ouverture de la carte. Ils s’ajoutent ici quand quelqu’un passe d’un chat à l’autre.</p>
  const qui = (c: string) => d.chans.find((w) => w.c === c) ?? { c, color: "", img: "" }
  return (
    <>
      <p className="pi-note">{log.length > 1 ? `Les ${log.length} derniers passages vus` : "Le passage vu"} sur la carte. Un clic choisit la chaîne d’arrivée.</p>
      <ol className="pi-map-defile pi-map-l pi-map-jr">
        {log.map((p) => (
          <li key={p.t + p.from + p.to}>
            <button type="button" onClick={() => go(p.to)}>
              <time>{new Date(p.t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })}</time>
              <Planete {...qui(p.from)} /><b>{p.from}</b><Ic n="fleche" /><span className="pi-lu">vers</span><Planete {...qui(p.to)} /><b>{p.to}</b>
              {p.n > 1 && <span className="pi-map-v">× {p.n}</span>}
            </button>
          </li>
        ))}
      </ol>
    </>
  )
}

/** Le panneau : titre, rubriques, contenu de la rubrique, et en bas ce qui range la carte. */
export function GameMenu({ d, api, grp, log, pins, rubrique, onRubrique, onClose, aide }: {
  d: MapData; api: MapApi | null; grp: number | null; log: NonNullable<MapNotice["log"]>; /** chaînes déplacées à la main */ pins: number
  rubrique: Rubrique; onRubrique: (r: Rubrique) => void; onClose: () => void; /** le bouton de l'aide */ aide: ReactNode
}) {
  // « Aller à » quitte aussi le groupe mis en avant ; une chaîne prise dans son groupe ou dans le journal le garde
  const go = (c: string) => { onClose(); api?.find(c) }, choisir = (c: string) => { onClose(); api?.select(c) }
  // à l'ouverture, le clavier entre dans le menu, sur la rubrique affichée
  const boite = useRef<HTMLDivElement>(null)
  useEffect(() => { boite.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true }) }, [])
  return (
    <Tabs.Root ref={boite} id="map-menu" role="dialog" aria-label="Menu de la carte" data-hud-zone="menu" data-panneau="menu" value={rubrique} onValueChange={(v) => onRubrique(v as Rubrique)} className="pi-map-p pi-map-menu">
      <div className="pi-bt"><h2>Menu</h2><button type="button" className="pi-btn pi-clair pi-rond" aria-label="Fermer le menu (Échap)" onClick={onClose}><Ic n="croix" /></button></div>
      <Tabs.List aria-label="Rubriques du menu" className="pi-seg">{RUBRIQUES.map(([k, nom]) => <Tabs.Trigger key={k} value={k}>{nom}</Tabs.Trigger>)}</Tabs.List>
      <Tabs.Content value="filtres" className="pi-map-mc"><Filtres d={d} /></Tabs.Content>
      <Tabs.Content value="vue" className="pi-map-mc"><Vue d={d} api={api} grp={grp} go={choisir} /></Tabs.Content>
      <Tabs.Content value="aller" className="pi-map-mc"><Aller d={d} go={go} /></Tabs.Content>
      <Tabs.Content value="journal" className="pi-map-mc"><Journal d={d} log={log} go={choisir} /></Tabs.Content>
      <div className="pi-map-outils">
        <button type="button" className="pi-btn pi-clair" disabled={d.empty !== ""} title="Recalcule toute la disposition ; les chaînes déplacées à la main reprennent aussi leur place" onClick={() => act("relayout")}>Réorganiser</button>
        <button type="button" className="pi-btn pi-clair" disabled={!pins} title="Remet à leur place les chaînes déplacées à la main" onClick={() => act("pins")}>Remettre en place</button>
        {aide}
      </div>
    </Tabs.Root>
  )
}
