// Cases communes aux deux tableaux de « Clip ».
import type { CSSProperties } from "react"
import { dayLbl } from "@/lib/time"
import { nb } from "@/playful/briques"
import { fois } from "./tete"

/** L'heure seule quand la date écrite par l'ancien code (« jeu. 25 déc. 15h36 ») est celle d'aujourd'hui, sinon null. */
export const sansJour = (w: string) => { const i = w.lastIndexOf(" "); return w.slice(0, i) === dayLbl(Date.now()) ? w.slice(i + 1) : null }

/** Sur « Aujourd'hui », la date ne se répète pas à chaque ligne. */
export const Quand = ({ w, auj }: { w: string; auj: boolean }) => <>{nb((auj && sansJour(w)) || w)}</>

/** Multiplicateur d'un pic de chat : la case se renforce avec lui, sur une échelle fixe (×6 et plus : la plus soutenue). haut : le plus
 *  fort de la liste. */
export const Multiplicateur = ({ x, haut }: { x: number | null; haut?: boolean }) => (x == null || !isFinite(x) ? <>—</> : (
  <span className="pi-teinte pi-fois" data-haut={haut ? "" : undefined} style={{ "--k": `${Math.round(Math.min(Math.max(x, 0) / 6, 1) * 100)}%` } as CSSProperties}>
    {fois(x)}{haut && <span className="pi-lu"> (le plus fort de la liste)</span>}
  </span>
))
