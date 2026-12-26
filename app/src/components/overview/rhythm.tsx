// Vue d'ensemble → Rythme des chaînes : celles qui décollent ou qui ralentissent, d'après leurs viewers actifs par jour (rollups
// quotidiens, fonction SQL channels_rhythm, voir schema.sql). Il faut 14 journées agrégées ; avant, une phrase le dit.
import { useEffect, useState } from "react"
import { fmt } from "@/lib/format"
import { journeesLacunaires } from "@/lib/couverture"
import { rhythmOf, type Rhythm } from "@/lib/rhythm"
import { Avis, Info, nb, pluriel, Qui, Tableau, Titre, type Colonne } from "@/playful/briques"
import { useCouverture } from "@/playful/ecoute"
import { Ic } from "@/playful/icones"
import type { RhythmRow } from "@/legacy/bridge"

type State = { s: "loading" } | { s: "none" } | { s: "error"; msg: string } | { s: "ok"; rows: RhythmRow[] }
type Flag = RhythmRow & { r: Rhythm }

const COLS: Colonne<Flag>[] = [
  { tete: "Chaîne", gauche: true, cell: (x) => <Qui who={x} /> },
  { tete: "Tendance", gauche: true, cell: (x) => { const h = x.r.kind === "up"; return <span className="pi-tend" data-baisse={h ? undefined : ""}><Ic n={h ? "montee" : "baisse"} />{h ? "Décolle" : "Ralentit"}</span> } },
  { tete: "7 derniers jours", cell: (x) => nb(fmt(x.recent)) },
  { tete: "Jours d’avant", cell: (x) => nb(fmt(x.base)) },
  { tete: "Écart", cell: (x) => <b>{x.r.rel > 0 ? "+" : "−"}{Math.round(Math.abs(x.r.rel) * 100)}{"\u00a0%"}</b> },
]

export function RhythmBlock() {
  const [st, setSt] = useState<State>({ s: "loading" })
  const f = window.channelsRhythm // relue à chaque rendu : la démo la pose après le premier affichage
  useEffect(() => {
    let live = true
    if (!f) return setSt({ s: "none" })
    f(28).then(
      (rows) => live && setSt(rows ? { s: "ok", rows } : { s: "none" }),
      (e) => live && setSt({ s: "error", msg: String(e?.message ?? e) })
    )
    return () => { live = false }
  }, [f])
  const ecoute = useCouverture(28)
  if (st.s === "loading") return null
  const lues = [...ecoute.keys()].sort(), bas = journeesLacunaires(ecoute, lues).length, recents = journeesLacunaires(ecoute, lues.slice(-7)).length

  const flags: Flag[] = st.s === "ok" ? st.rows.flatMap((x) => { const r = rhythmOf(x); return r ? [{ ...x, r }] : [] }).sort((a, b) => Math.abs(b.r.rel) - Math.abs(a.r.rel)) : []
  return (
    <div role="region" aria-label="Rythme des chaînes" className="pi-carte pi-bloc pi-section">
      <Titre icone="montee"
        info={<Info titre="Rythme des chaînes" label="Comment le rythme est mesuré"><p>Viewers actifs par jour : moyenne des 7 dernières journées agrégées, comparée à celle des journées d’avant (jusqu’à 3 semaines). Une chaîne n’apparaît que si l’écart dépasse 15 % et sort de ses variations habituelles : une petite chaîne, plus irrégulière, demande un changement plus net.</p></Info>}
        fin={flags.length > 0 && <span className="pi-unite">viewers actifs par jour</span>}>Rythme des chaînes</Titre>
      {bas > 0 && st.s === "ok" && st.rows.length > 0 && <Avis><b>Écarts à lire avec prudence.</b> {bas} {pluriel(bas, "journée")} sur les {lues.length} dernières {pluriel(bas, "a été écoutée", "ont été écoutées")} à moins de 80{"\u00a0"}%{recents > 0 && <>, dont {recents} parmi les 7 plus récentes</>} : une partie des variations peut venir de ces trous, pas des chaînes.</Avis>}
      {st.s === "error" ? <Avis erreur><b>Les alertes de rythme n’ont pas pu être lues.</b> Message reçu : <code>{st.msg}</code></Avis>
        : flags.length ? <Tableau cols={COLS} rows={flags} cle={(x) => x.c} label="Rythme des chaînes" />
        : <p className="pi-note">
            {st.s === "none" ? "Les alertes de rythme demandent la base Supabase à jour (schema.sql à rejouer dans le SQL Editor)."
              : st.rows.length === 0 ? "Pas encore 14 journées agrégées : les alertes apparaîtront d’elles-mêmes, sans rien à faire."
              : `Aucune chaîne ne sort de son rythme habituel, sur les ${st.rows.length} suivies qui ont assez de journées.`}
          </p>}
    </div>
  )
}
