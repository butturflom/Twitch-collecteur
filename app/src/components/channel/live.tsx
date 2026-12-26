// « Par chaîne » → Lives et raids, première partie. Live du jour : les lives qui touchent aujourd'hui (début, fin, viewers max, moyenne,
// minimum, jeux), calculés par l'ancien code sur les relevés gardés (liveRuns dans legacy.js) ; dessous, les lives précédents lus dans la
// base (fonction SQL channel_lives, voir schema.sql) sur la période choisie. Formules et limites : CALCULS.md.
import { useEffect, useState, type ReactNode } from "react"
import { API_NOTE } from "@/components/shared/blocks"
import { fmt, fmt1 } from "@/lib/format"
import { Info, nb, pluriel, Tableau, Titre, type Colonne } from "@/playful/briques"
import { BaseAJour, Echec, Lecture } from "./listes"
import { RaidRecos } from "./raid-reco"
import type { ChannelData, LiveRun } from "@/legacy/bridge"

type Hist = { s: "off" } | { s: "loading" } | { s: "none" } | { s: "error"; msg: string } | { s: "ok"; lives: LiveRun[] }

const num = (n: number | null) => (n == null ? "—" : nb(fmt(n)))
/** Même moment couvert : la base et le navigateur ne découpent pas forcément à la milliseconde près. */
const overlaps = (a: LiveRun, b: LiveRun) => a.s <= b.e && a.e >= b.s

/** Jeux du live, du premier au dernier de la liste : dégradé de la barre et point de la légende. Au-delà de trois, une même couleur. */
const COULEURS = [["var(--pi-serie1-haut)", "var(--pi-serie1)"], ["#ffd84d", "#ffb800"], ["#ff85b1", "#f0407f"], ["var(--pi-neutre-haut)", "var(--pi-neutre)"]]
const couleur = (i: number) => COULEURS[Math.min(i, 3)]

const Fait = ({ label, value, hint, grand }: { label: string; value: ReactNode; hint?: ReactNode; grand?: boolean }) => (
  <div data-grand={grand ? "" : undefined}><dt>{label}</dt><dd>{value}</dd>{hint && <dd className="pi-run-h">{hint}</dd>}</div>
)

function Run({ l, twitch }: { l: LiveRun; twitch?: string }) {
  const duree = !l.dur ? <b>un seul relevé</b> : <>{l.startKnown && (l.endKnown || l.ongoing) ? "" : "au moins "}<b>{nb(l.dur)}</b>{l.ongoing ? " à ce stade" : ""}</>
  const debut = [l.startKnown ? "" : "déjà en direct : début non observé", twitch ? `Twitch annonce ${twitch}` : ""].filter(Boolean).join(" · ")
  const total = l.games.reduce((s, g) => s + (g.hours ?? 0), 0)
  return (
    <article className="pi-run">
      {/* un live fini n'est pas un état « hors ligne » de la chaîne : il est « terminé » */}
      <p>{l.ongoing ? <span className="pi-live"><i className="pi-pt" />En direct</span> : <span className="pi-live" data-off="">{l.endKnown ? "Terminé" : "Fin non observée"}</span>}<span>Durée : {duree}</span></p>
      <dl>
        <Fait grand label="Viewers max" value={num(l.peak)} hint={!l.peakAt ? undefined : l.peakAt.includes(" ") ? l.peakAt : `à ${l.peakAt}`} />
        <Fait label={l.startKnown ? "Début" : "Premier relevé"} value={l.start} hint={debut} />
        {l.ongoing ? <Fait label="Fin" value="En cours" hint={`dernier relevé ${l.end}`} /> : <Fait label={l.endKnown ? "Fin" : "Dernier relevé"} value={l.end} hint={l.endKnown ? undefined : "fin non observée"} />}
        <Fait label="Viewers moyens" value={num(l.avg)} />
        <Fait label="Minimum" value={num(l.min)} hint={l.min == null ? "moins de 10 minutes relevées" : "après les 10 premières minutes"} />
      </dl>
      {l.games.length > 0 && (
        <div className="pi-run-j">
          {total > 0 && <div aria-hidden>{l.games.map((g, i) => <i key={g.g} style={{ flexGrow: ((g.hours ?? 0) / total) * 100, background: `linear-gradient(${couleur(i).join(", ")})` }} />)}</div>}
          <ul aria-label="Jeux du live">{l.games.map((g, i) => <li key={g.g}><i className="pi-pt" style={{ background: couleur(i)[1] }} /><span title={g.g}>{g.g}</span>{g.hours != null && <b>{nb(fmt1(g.hours))}&nbsp;h</b>}</li>)}</ul>
        </div>
      )}
    </article>
  )
}

const COLS: Colonne<LiveRun>[] = [
  { tete: "Jour", gauche: true, cell: (l) => nb(l.day) },
  { tete: "Horaires", gauche: true, cell: (l) => <span className="pi-insec">{l.startKnown ? "" : "avant "}{l.startH} → {l.ongoing ? "en direct" : `${l.endKnown ? "" : "après "}${l.endH}`}</span> },
  { tete: "Durée", cell: (l) => (l.dur ? <span className="pi-insec">{l.startKnown && l.endKnown ? "" : "≥\u00a0"}{nb(l.dur)}</span> : "—") },
  { tete: "Viewers max", cell: (l) => <b>{num(l.peak)}</b> },
  { tete: "Viewers moyens", cell: (l) => num(l.avg) },
  { tete: "Minimum", cell: (l) => num(l.min) },
  { tete: "Jeux", gauche: true, classe: "pi-tab-jx", cell: (l) => l.games.map((g) => g.g).join(", ") || "—" },
]

/** Les autres lives de la période, cinq puis la suite. */
function Precedents({ h, rows, seul, dit }: { h: Hist; rows: LiveRun[]; /** aucun live affiché au-dessus */ seul: boolean; dit: string }) {
  if (h.s === "off") return null // mode local : pas d'historique
  return (
    <div role="region" aria-label="Lives précédents" className="pi-carte pi-bloc pi-section">
      <Titre icone="liste" fin={rows.length > 0 && <span className="pi-unite">{fmt(rows.length)} {pluriel(rows.length, "live")} · {dit}</span>}>Lives précédents</Titre>
      {h.s === "loading" ? <Lecture>Lecture des lives précédents…</Lecture>
        : h.s === "none" ? <BaseAJour>L’historique des lives demande</BaseAJour>
        : h.s === "error" ? <Echec titre="L’historique des lives n’a pas pu être lu." msg={h.msg} />
        : !rows.length ? <p className="pi-expl">{seul ? "Aucun live" : "Pas d’autre live"} dans l’historique ({dit}).</p>
        : (
          <>
            <Tableau cols={COLS} rows={rows} cle={(l) => String(l.s)} limite={5} noun={["live", "lives"]} label="Lives précédents" />
            {rows.some((l) => !l.startKnown || (!l.endKnown && !l.ongoing)) && <p className="pi-note">« avant » : déjà en direct au premier relevé. « après » : fin non observée, heure du dernier relevé.</p>}
          </>
        )}
    </div>
  )
}

export function Lives({ d }: { d: ChannelData }) {
  const { live } = d, ch = d.ch.c, cloud = !!live?.cloud, jours = d.hist.days
  const [h, setH] = useState<Hist>({ s: "loading" })

  useEffect(() => {
    let on = true
    const f = window.channelLives
    if (!cloud || !f) return setH({ s: "off" })
    setH({ s: "loading" })
    f(ch, jours).then(
      (lives) => on && setH(lives ? { s: "ok", lives } : { s: "none" }),
      (e) => on && setH({ s: "error", msg: String(e?.message ?? e) })
    )
    return () => { on = false }
  }, [ch, cloud, jours])

  const past = h.s === "ok" ? h.lives : [], today = live?.today ?? [], n = today.length
  // aucun live aujourd'hui : le plus récent connu, dans les relevés gardés ou dans l'historique de la base
  const last = n || !live ? null : past[0] && (!live.last || past[0].s > live.last.e) ? past[0] : live.last
  const shown = n ? today : last ? [last] : []
  const recos = d.hasApi && d.ch.live === true && !!d.raids?.length // sinon une phrase, en pleine largeur
  return (
    <>
      <div className="pi-r2 pi-ljr" data-seul={recos ? undefined : ""}>
        <div role="region" aria-label="Live du jour" className="pi-carte pi-bloc">
          <Titre icone="tele" info={
            <Info titre="Live du jour" label="Comment les lives sont relevés">
              <p>Relevés Twitch, un toutes les 2 minutes environ : heures précises à environ 2 minutes. Un live s’arrête à un relevé hors ligne ou à un trou de plus de 10 minutes.</p>
              <p>Les lives qui touchent aujourd’hui (heure de Paris) sont entiers, même commencés la veille : la période choisie ne change rien ici.</p>
            </Info>
          } fin={<span className="pi-unite">{live?.total ? <>{n} lives aujourd’hui · tous confondus : max <b>{num(live.total.peak)}</b>, moyenne <b>{num(live.total.avg)}</b></> : "la période choisie ne change rien ici"}</span>}>Live du jour</Titre>
          {!live ? <p className="pi-expl">{API_NOTE} pour relever les lives.</p> : (
            <div className="pi-runs">
              {n === 0 && (
                <p className="pi-expl">
                  <b>{live.noData ? "Aucun relevé aujourd’hui, toutes chaînes confondues." : "Pas de live relevé aujourd’hui."}</b><br />
                  {live.noData && "Le collecteur ne tournait pas, ou la synchronisation n’est pas finie. "}
                  {last ? `Dernier live connu, ci-dessous : ${last.day}` : "Aucun live dans les relevés gardés."}
                </p>
              )}
              {shown.map((l, i) => <Run key={l.s} l={l} twitch={n && i === 0 ? live.twitchStart : undefined} />)}
            </div>
          )}
        </div>
        <RaidRecos d={d} />
      </div>
      <Precedents dit={d.hist.dit} h={h} rows={past.filter((p) => !shown.some((x) => overlaps(p, x)))} seul={!shown.length} />
    </>
  )
}
