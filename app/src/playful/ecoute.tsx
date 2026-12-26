// Couverture d'écoute à l'écran : lecture de daily_coverage et phrase sous un graphique jour par jour. Règles et seuils : lib/couverture.ts.
import { useEffect, useState } from "react"
import { couverture, phraseCouverture, type Couvertures } from "@/lib/couverture"
import { once } from "@/lib/rollup-memo"
import { dayKey } from "@/lib/time"
import { Info } from "./briques"

const RIEN: Couvertures = new Map()

/** Part écoutée des « days » dernières journées terminées, pour une chaîne ou toutes. Vide tant que la base n'a pas répondu, sans base, ou
 *  si la lecture échoue : la mention manque, les chiffres restent. */
export function useCouverture(days: number, c?: string): Couvertures {
  const [lu, setLu] = useState<{ k: string; v: Couvertures }>({ k: "", v: RIEN })
  const lire = window.dailyCoverage // relue à chaque rendu : la démo la pose après le premier affichage
  const k = `ecoute|${dayKey(Date.now())}|${days}|${c ?? "*"}`
  useEffect(() => {
    if (!lire) return
    let live = true
    once(k, () => lire(days, c).then((q) => { if (!q?.rows.length) throw new Error("rien à lire"); return couverture(q) })).then((v) => live && setLu({ k, v }), () => {})
    return () => { live = false }
  }, [k, days, c, lire])
  return lu.k === k ? lu.v : RIEN
}

/** Les journées mal écoutées parmi celles montrées ; rien si tout est complet. trait : le graphique les souligne. */
export function NoteEcoute({ c, jours, trait }: { c: Couvertures; jours: readonly string[]; trait?: boolean }) {
  const phrase = phraseCouverture(c, jours)
  if (!phrase) return null
  return (
    <p className="pi-note pi-ecoute">
      {trait && <i className="pi-ecoute-t" aria-hidden />}{phrase}{" "}
      <Info titre="Journées incomplètes" label="Ce que veut dire une journée incomplète">
        <p>Part de la journée pendant laquelle le collecteur lisait le chat. Le reste du temps, il était arrêté ou coupé (PC éteint ou en veille, par exemple).</p>
        <p>Ces journées comptent moins de viewers actifs et de messages qu’il n’y en a eu : une baisse peut venir du trou. Rien n’est corrigé ni estimé à la place.</p>
      </Info>
    </p>
  )
}
