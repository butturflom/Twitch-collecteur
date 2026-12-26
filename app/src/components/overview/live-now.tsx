// Vue d'ensemble → le direct, jamais la période : les jeux du moment et les streamers montants, puis les repères de la période.
// Calculs et état du relevé : liveNowData() dans legacy.js. Un relevé trop vieux n'est pas montré comme le direct.
import { useId, useState, type ReactNode } from "react"
import { fmt } from "@/lib/format"
import { Fenetre, Info, LienReglages, nb, pluriel, Qui, Tableau, Titre, type Colonne } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { useImages, type NomObjet } from "@/playful/images"
import { Planete } from "@/playful/planete"
import { atTime, quand } from "./dates"
import type { ActivityData, Kpi, LiveGame, LiveNowData, RaidTickerData, RisingRow } from "@/legacy/bridge"

const f = (n: number) => nb(fmt(n))
const hausse = (r: number) => (r < 0.01 ? "<\u00a01\u00a0%" : `+${f(r * 100)}\u00a0%`)

/** Pourquoi il n'y a pas de direct à montrer. La scène « En direct » dit déjà l'état : ici, une phrase. */
function sansDirect(d: LiveNowData): ReactNode {
  if (d.state === "loading") return "Chargement du direct…"
  if (d.state === "noapi") return <>Demande l’API Twitch. Configure-la dans <LienReglages />, ou dans config.json pour le collecteur.</>
  if (d.state === "off") return d.mode === "cloud" ? <>Le collecteur est hors ligne{d.seen != null && <> depuis {quand(d.seen)}</>}&nbsp;: le direct n’est pas connu.</> : "L’écoute est à l’arrêt : démarre-la pour voir le direct."
  if (d.state === "stale") { const t = d.at ?? d.seen; return <>Le relevé de l’API Twitch est interrompu ou trop vieux{t != null && <> (dernier relevé&nbsp;: {quand(t)})</>}&nbsp;: il n’est pas montré comme le direct.</> }
  return null
}
const Vide = ({ children }: { children: ReactNode }) => <div className="pi-vide-bloc"><p>{typeof children === "string" ? nb(children) : children}</p></div>

/* ---------- les jeux du moment ---------- */
const COULEURS = [["var(--pi-serie1-haut)", "var(--pi-serie1)"], ["#ffd84d", "#ffb800"], ["#ff85b1", "#f0407f"], ["var(--pi-neutre-haut)", "var(--pi-neutre)"]]
/** Part du disque : les trois premiers jeux, puis « Autres » quand il y en a plus de quatre. */
interface Tranche { nom: string; viewers: number; detail: string; coul: string[] }
const tranches = (rows: LiveGame[]): Tranche[] => {
  const t = (g: LiveGame, i: number): Tranche => ({ nom: g.g, viewers: g.viewers, detail: `${f(g.n)} ${pluriel(g.n, "chaîne")} · ${f(g.wrote)} ${pluriel(g.wrote, "écrit", "écrivent")}`, coul: COULEURS[i] })
  if (rows.length <= 4) return rows.map(t)
  const reste = rows.slice(3), n = reste.reduce((s, g) => s + g.n, 0)
  return [...rows.slice(0, 3).map(t), { nom: "Autres jeux", viewers: reste.reduce((s, g) => s + g.viewers, 0), detail: `${reste.length} jeux · ${f(n)} ${pluriel(n, "chaîne")}`, coul: COULEURS[3] }]
}

function Anneau({ parts, montre, setMontre, total }: { parts: Tranche[]; montre: number | null; setMontre: (i: number | null) => void; total: number }) {
  const id = useId(), somme = parts.reduce((s, p) => s + p.viewers, 0)
  const pt = (r: number, a: number) => `${100 + r * Math.sin(a)},${100 - r * Math.cos(a)}`
  let a = 0
  return (
    <div className="pi-anneau">
      <svg viewBox="0 0 200 200" role="img" aria-label={`Viewers en direct par jeu : ${parts.map((p) => `${p.nom} ${f(p.viewers)}`).join(", ")}`}>
        <defs>{parts.map((p, i) => <linearGradient key={i} id={id + i} x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stopColor={p.coul[0]} /><stop offset="1" stopColor={p.coul[1]} /></linearGradient>)}</defs>
        {parts.map((p, i) => {
          if (!p.viewers) return null
          const b = a + (p.viewers / somme) * 2 * Math.PI, seul = p.viewers === somme
          const g = seul ? 0 : Math.min(0.022, (b - a) / 5), A = a + g, B = seul ? a + 2 * Math.PI - 0.0001 : b - g, l = B - A > Math.PI ? 1 : 0
          a = b
          return (
            <g key={i} style={{ opacity: montre == null || montre === i ? 1 : 0.35 }} onPointerEnter={() => setMontre(i)} onPointerLeave={() => setMontre(null)}>
              <path d={`M${pt(97, A)}A97 97 0 ${l} 1 ${pt(97, B)}L${pt(60, B)}A60 60 0 ${l} 0 ${pt(60, A)}Z`} fill={`url(#${id}${i})`} stroke={seul ? "none" : `url(#${id}${i})`} strokeWidth="4" strokeLinejoin="round" />
              {B - A > 0.25 && <path d={`M${pt(91, A + 0.07)}A91 91 0 ${B - A - 0.14 > Math.PI ? 1 : 0} 1 ${pt(91, B - 0.07)}`} fill="none" stroke="#fff" strokeOpacity=".42" strokeWidth="3.4" strokeLinecap="round" />}
            </g>
          )
        })}
      </svg>
      <div className="pi-anneau-c"><b>{montre == null ? `${total} ${pluriel(total, "jeu", "jeux")}` : f(parts[montre].viewers)}</b>viewers<br />en direct</div>
    </div>
  )
}

function Jeux({ rows }: { rows: LiveGame[] }) {
  const [montre, setMontre] = useState<number | null>(null)
  const parts = tranches(rows)
  return (
    <div className="pi-jeux">
      <Anneau parts={parts} montre={montre} setMontre={setMontre} total={rows.length} />
      <ul className="pi-lj" data-quatre={parts.length > 3 ? "" : undefined}>
        {parts.map((p, i) => (
          <li key={p.nom} onPointerEnter={() => setMontre(i)} onPointerLeave={() => setMontre(null)}>
            <div><i className="pi-pt" style={{ background: p.coul[1] }} /><span title={p.nom}>{p.nom}</span><b>{f(p.viewers)}</b></div>
            <small>{p.detail}</small>
          </li>
        ))}
      </ul>
    </div>
  )
}

const COLS_JEUX: Colonne<LiveGame>[] = [
  { tete: "Jeu", gauche: true, cell: (g) => <b>{g.g}</b> },
  { tete: "Chaînes en live", cell: (g) => <span title={g.chans.map((c) => c.c).join(", ") + (g.n > g.chans.length ? "…" : "")} style={{ display: "inline-flex", alignItems: "center", gap: "calc(.3 * var(--u))" }}>{g.chans.map((c) => <Planete key={c.c} {...c} className="pi-pla-mini" />)}{f(g.n)}</span> },
  { tete: "Viewers en direct", cell: (g) => f(g.viewers) },
  { tete: "Écrivent (10 min)", cell: (g) => f(g.wrote) },
]

export function JeuxDuMoment({ d }: { d: LiveNowData }) {
  const ok = d.state === "ok", plein = ok && d.games.length > 0
  return (
    <div role="region" aria-label="Les jeux du moment" className="pi-carte pi-bloc">
      <Titre icone="manette" info={
        <Info titre="Les jeux du moment" label="Les jeux du moment : détail et méthode">
          {plein && <Tableau cols={COLS_JEUX} rows={d.games} cle={(g) => g.g} label="Jeux du moment" />}
          <p>Classés par <b>viewers en direct</b> cumulés de tes chaînes suivies sur ce jeu : ce n’est pas l’audience du jeu sur Twitch. « Écrivent » : viewers actifs distincts qui ont écrit sur ces chaînes dans les 10 dernières minutes.</p>
        </Info>
      }>Les jeux du moment</Titre>
      {plein ? <Jeux rows={d.games} /> : <Vide>{ok ? d.followed === 0 ? "Aucune chaîne suivie à montrer." : "Aucune chaîne suivie n’est en live. Les jeux reviennent au prochain live." : sansDirect(d)}</Vide>}
    </div>
  )
}

/* ---------- les streamers montants ---------- */
const COLS_MONTANTS: Colonne<RisingRow>[] = [
  { tete: "Chaîne", gauche: true, cell: (r) => <><Qui who={r} />{(r.game || r.raidAt != null) && <small>{[r.game, r.raidAt != null && `raid reçu à ${atTime(r.raidAt)}`].filter(Boolean).join(" · ")}</small>}</> },
  { tete: "Viewers en direct", cell: (r) => f(r.v) },
  { tete: "Sur 30 min", cell: (r) => <span title={`${f(r.v30)} viewers il y a 30 min, ${f(r.v)} maintenant`}>{hausse(r.rate)}<small>+{f(r.gain)}</small></span> },
  { tete: "Msg/min (5 min)", cell: (r) => f(r.mpm) },
]

function Methode({ d }: { d: LiveNowData }) {
  return (
    <>
      <p>Classés par <b>gain de viewers sur les 30 dernières minutes</b>, en part (dernier relevé de l’API Twitch contre celui d’il y a 30 min). Seulement les chaînes <b>en live depuis 30 min au moins</b>, avec <b>100 viewers ou plus</b> il y a 30 min, et qui montent. Un raid reçu fait monter d’un coup : il est signalé sous le nom.</p>
      {d.young > 0 && <p>{f(d.young)} {pluriel(d.young, "chaîne")} en live depuis moins de 30 min {d.young > 1 ? "ne sont pas encore classées" : "n’est pas encore classée"}.</p>}
    </>
  )
}

export function StreamersMontants({ d }: { d: LiveNowData }) {
  const ok = d.state === "ok", rows = ok ? d.rising : []
  return (
    <div role="region" aria-label="Les streamers montants" className="pi-carte pi-bloc">
      <Titre icone="monte"
        info={ok && !rows.length ? <Info titre="Les streamers montants" label="Comment sont classés les streamers montants"><Methode d={d} /></Info> : undefined}
        fin={rows.length > 0 && (
          <Fenetre titre="Les streamers montants" bouton={<button type="button" className="pi-lien">Voir tout<Ic n="fleche" /></button>}>
            <Tableau cols={COLS_MONTANTS} rows={rows} cle={(r) => r.c} label="Streamers montants" />
            <Methode d={d} />
          </Fenetre>
        )}>Les streamers montants</Titre>
      {rows.length ? (
        <ul className="pi-lm">
          {rows.slice(0, 3).map((r) => (
            <li key={r.c}>
              <button type="button" data-open={r.c} title={`${r.c} : voir le détail dans Par chaîne`}>
                <Planete {...r} />
                <span><b>{r.c}</b><small>{r.raidAt != null ? `raid reçu à ${atTime(r.raidAt)}` : r.game || "en live"}</small></span>
                <span className="pi-n">{f(r.v)}</span>
                <span className="pi-plus" title={`+${f(r.gain)} viewers en 30 min`}><Ic n="haut" />{hausse(r.rate)}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <Vide>
          {!ok ? sansDirect(d)
            : d.followed === 0 ? "Aucune chaîne suivie à montrer."
            : d.live === 0 ? "Aucune chaîne suivie n’est en live. Le classement revient au prochain live."
            : d.eligible > 0 ? `Personne ne monte en ce moment : aucune des ${d.eligible > 1 ? `${f(d.eligible)} chaînes classables` : "chaînes classables"} n’a plus de viewers qu’il y a 30 min.`
            : !d.history ? "Pas encore 30 minutes de relevés : le classement apparaîtra ensuite."
            : "Aucune chaîne ne remplit les critères pour l’instant."}
        </Vide>
      )}
    </div>
  )
}

/* ---------- repères ---------- */
export function Reperes({ a, subs, raids, hasApi }: { a: ActivityData; subs: Kpi; raids: RaidTickerData; hasApi: boolean }) {
  const images = useImages(), r = raids.rows[0]
  const Img = ({ n }: { n: NomObjet }) => <img src={images[n]} alt="" />
  const V = ({ children }: { children: string | null }) => <b data-vide={children == null || children === "—" ? "" : undefined}>{children == null ? "—" : nb(children)}</b>
  return (
    <div role="region" aria-label="Repères" className="pi-carte pi-bloc">
      <Titre icone="cible">Repères</Titre>
      <div className="pi-tuiles">
        <div className="pi-tuile"><Img n="micro" /><V>{a.lived != null ? fmt(a.lived) : null}</V><span>{pluriel(a.lived ?? 2, "chaîne passée", "chaînes passées")} en live</span>
          <small>{a.lived == null ? (hasApi ? "aucun relevé sur la période" : "demande l’API Twitch") : `sur ${f(a.followed)} ${pluriel(a.followed, "suivie")}${a.livedSince ? ` · ${a.livedSince}` : ""}`}</small></div>
        <div className="pi-tuile"><Img n="cadeau" /><V>{subs.value}</V><span>abonnements et subs offerts</span><small>{subs.value === "—" ? "détail gardé quelques jours" : subs.hint}</small></div>
        {r ? (
          <a href="#" data-goto="audiences" data-part="raids" className="pi-tuile" title={`Raid de ${r.from ? r.from.name : "raideur inconnu"}. Voir les raids dans Audiences`}><Img n="fusee" /><V>{fmt(r.n)}</V><span>{pluriel(r.n, "viewer")}, dernier raid</span><small>vers {r.to.c}<br />il y a {r.ago}</small></a>
        ) : (
          <div className="pi-tuile"><Img n="fusee" /><V>—</V><span>dernier raid</span><small>aucun raid reçu relevé</small></div>
        )}
      </div>
    </div>
  )
}
