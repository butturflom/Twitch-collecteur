// En attendant les données d'une page : rien pendant 400 ms (un chargement rapide ne clignote pas), puis la forme de la page ; au-delà de
// 10 s, ce qu'il faut vérifier, au lieu de laisser croire que ça charge.
import type { ReactNode } from "react"
import { LienReglages, useApres } from "./briques"

/** Un bloc de la forme de la page, d'une hauteur en --u. */
export const Forme = ({ h }: { h: number }) => <div className="pi-attente" style={{ height: `calc(${h} * var(--u))` }} />

/** children : la forme de la page, sous la place laissée aux onglets. souci : quoi faire quand rien n'arrive (par défaut, vérifier la
 *  source des données). */
export function Attente({ souci, children }: { souci?: ReactNode; children: ReactNode }) {
  const visible = useApres(400), long = useApres(10000)
  if (long) return (
    <div className="pi-carte pi-souci" role="alert">
      <h2>Les données n’arrivent pas</h2>
      <p>{souci ?? <>Vérifie la source des données et la connexion dans les <LienReglages />.</>}</p>
      <p>Pour revoir l’explication, <button type="button" className="pi-lien-txt" onClick={() => window.dispatchEvent(new Event("to2:landing"))}>reviens à la page d’accueil</button>.</p>
    </div>
  )
  if (!visible) return null
  return (
    <div role="status" aria-label="Chargement des données" style={{ paddingTop: "calc(2.9 * var(--u))" }}>
      <span className="pi-lu">Chargement des données…</span>
      {children}
    </div>
  )
}
