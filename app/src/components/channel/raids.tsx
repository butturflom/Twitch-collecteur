// « Par chaîne » → Échanges de raids : qui a raidé la chaîne, qui elle a raidé (raidExchanges dans legacy.js, table raid_events,
// sur la période choisie). Une liste de faits, sans bilan ni conseil : en base, très peu de paires sont réciproques.
import { useEffect, useState } from "react"
import { fmt } from "@/lib/format"
import { Info, nb, pluriel, Suite, Titre } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { BaseAJour, Echec, Lecture, Nom, Raideur } from "./listes"
import type { ChannelHist, RaidExchanges, RaidPartner } from "@/legacy/bridge"

/** Lignes visibles avant « Afficher les N autres » (une seule ligne cachée ne vaut pas un bouton : on la montre). */
const LIMIT = 5

const ddmm = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", timeZone: "Europe/Paris" })

type State = { ch: string; d0: string } & ({ s: "loading" } | { s: "error"; msg: string } | { s: "ok"; d: RaidExchanges | null })

function Sens({ titre, rows, vide }: { titre: string; rows: RaidPartner[]; vide: string }) {
  const [tout, setTout] = useState(false)
  const coupe = rows.length > LIMIT + 1
  return (
    <div role="group" aria-label={titre}>
      <h3>{titre}{rows.length > 0 && <span>{fmt(rows.length)} {pluriel(rows.length, "chaîne")}</span>}</h3>
      {rows.length ? (
        <ul className="pi-rdl">
          {(coupe && !tout ? rows.slice(0, LIMIT) : rows).map((p) => (
            <li key={p.c}>
              <Raideur who={p} suivie={p.followed} />
              <div>
                <p><Nom c={p.c} suivie={p.followed} />{p.both && <span className="pi-etq"><Ic n="echange" />dans les deux sens</span>}</p>
                <small>{fmt(p.raids)} {pluriel(p.raids, "raid")} · dernier le {ddmm.format(p.last)}{p.followed ? "" : " · non suivie"}</small>
              </div>
              <b title="viewers annoncés">{nb(fmt(p.viewers))}<span className="pi-lu"> {pluriel(p.viewers, "viewer")}</span></b>
            </li>
          ))}
        </ul>
      ) : <p className="pi-expl">{vide}</p>}
      {coupe && <Suite ouvert={tout} onToggle={() => setTout((o) => !o)} reste={rows.length - LIMIT} noun={["chaîne", "chaînes"]} />}
    </div>
  )
}

/** refresh : clé donnée par l'ancien code ; quand elle change, on relit sans effacer ce qui est affiché. hist : la fenêtre des raids. */
export function RaidExchangesBlock({ ch, refresh, hist: { d0, dit } }: { ch: string; refresh: string; hist: ChannelHist }) {
  const [st, setSt] = useState<State>({ ch, d0, s: "loading" })
  const [tries, setTries] = useState(0)

  useEffect(() => {
    let gone = false
    const f = window.raidExchanges
    if (!f) return setSt({ ch, d0, s: "ok", d: null })
    f(ch, d0).then(
      (d) => { if (!gone) setSt({ ch, d0, s: "ok", d }) },
      (e) => { if (!gone) setSt({ ch, d0, s: "error", msg: e instanceof Error ? e.message : String(e) }) }
    )
    return () => { gone = true }
  }, [ch, d0, refresh, tries])

  // jamais le résultat d'une autre chaîne ou d'une autre période, même le temps d'un rendu
  const cur: State = st.ch === ch && st.d0 === d0 ? st : { ch, d0, s: "loading" }
  const d = cur.s === "ok" ? cur.d : null
  const listes = !!d?.since && (d.received.length > 0 || d.sent.length > 0)

  return (
    <div role="region" aria-label="Échanges de raids" className="pi-carte pi-bloc pi-section">
      <Titre icone="echange" fin={listes && <span className="pi-unite">{dit} · viewers annoncés</span>} info={!!d?.since && (
        <Info titre="Échanges de raids" label="Quels raids sont relevés">
          <p>Raids relevés depuis le {ddmm.format(d.since)} ({dit}). Viewers : le nombre annoncé par Twitch au moment du raid.</p>
        </Info>
      )}>Échanges de raids</Titre>
      {cur.s === "loading" ? <Lecture>Lecture des raids…</Lecture>
        : cur.s === "error" ? <Echec titre="Les raids n’ont pas pu être lus." msg={cur.msg} onRetry={() => { setSt({ ch, d0, s: "loading" }); setTries((n) => n + 1) }} />
        : !d ? <BaseAJour>Les échanges de raids demandent</BaseAJour>
        : !d.since ? <p className="pi-expl">Aucun raid lu ({dit}). Si la base contient des raids, vérifie le code du tableau de bord.</p>
        : !listes ? <p className="pi-expl">Aucun raid relevé pour cette chaîne ({dit}), ni reçu ni envoyé vers une chaîne suivie.</p>
        : (
          <div className="pi-c2">
            <Sens titre="L’ont raidée" rows={d.received} vide="Aucun raid reçu relevé." />
            <Sens titre="Elle a raidé" rows={d.sent} vide="Aucun raid vers une chaîne suivie relevé." />
          </div>
        )}
      {!!d?.since && <p className="pi-note"><b>Seuls les raids reçus par une chaîne suivie sont relevés</b> : un raid vers une chaîne non suivie est invisible.</p>}
    </div>
  )
}
