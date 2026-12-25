// Briques propres à l'onglet Audiences (direction Playful Intelligence, styles : playful/playful.css) : les listes à barre des trajets et
// des paires. Le reste (titre, tableau, « ⓘ ») vient de playful/briques.tsx.
import type { ReactNode } from "react"
import { planetColor } from "@/lib/planet"
import { cn } from "@/lib/utils"
import { Ic } from "@/playful/icones"
import { Planete } from "@/playful/planete"
import type { Who } from "@/legacy/bridge"

/** Note qui change la lecture d'un chiffre : reste visible. Le reste va dans le « ⓘ » du titre. */
export const Note = ({ children }: { children: ReactNode }) => <p className="pi-note">{children}</p>

export interface LigneBarre { key: string; a: Who; b: Who; v: number; right: ReactNode; /** barre à la couleur de cette chaîne */ couleur?: Who; /** mention sous les noms */ sous?: ReactNode }

/** Liste classée à deux chaînes : noms, valeur, puis la barre (relative au maximum, ou à 100 % avec `max`).
 * `paire` : deux cercles entre les noms et pas une flèche, une paire n'a pas de sens de lecture, ce n'est pas un trajet.
 * hot / onHot : ligne mise en avant, synchronisée avec la carte des migrations ; survol, toucher et clavier.
 * Dans une liste étroite, les noms prennent toute la largeur, la barre et la valeur passent dessous. Un nom coupé est entier au survol. */
export function ListeBarres({ rows, paire, hot, onHot, label, max, className }: {
  rows: LigneBarre[]; paire?: boolean; hot?: string | null; onHot?: (k: string | null) => void; max?: number; className?: string
  /** nom accessible de la liste, quand ses lignes se parcourent au clavier */
  label?: string
}) {
  const mx = max ?? (Math.max(0, ...rows.map((r) => r.v)) || 1)
  return (
    <ul aria-label={label} className={cn("pi-lb", className)}>
      {rows.map((r) => {
        const c = r.couleur && planetColor(r.couleur.c, r.couleur.color)
        return (
          <li key={r.key} data-on={hot === r.key ? "" : undefined} tabIndex={onHot ? 0 : undefined}
            onPointerEnter={onHot && (() => onHot(r.key))} onPointerLeave={onHot && ((e) => { if (e.pointerType === "mouse") onHot(null) })}
            onFocus={onHot && (() => onHot(r.key))} onBlur={onHot && (() => onHot(null))}>
            <div>
              <span className="pi-lb-n">
                <Planete {...r.a} /><b title={r.a.c}>{r.a.c}</b>
                <span role="img" aria-label={paire ? "et" : "vers"} className="pi-signe"><Ic n={paire ? "paire" : "fleche"} /></span>
                <Planete {...r.b} /><b title={r.b.c}>{r.b.c}</b>
              </span>
              {r.sous && <small>{r.sous}</small>}
            </div>
            <span className="pi-lb-v">{r.right}</span>
            <div aria-hidden className="pi-jauge"><i style={{ width: `${Math.min(100, Math.max((r.v / mx) * 100, 1.5)).toFixed(1)}%`, background: c && `linear-gradient(color-mix(in srgb, ${c} 50%, #fff), ${c} 55%)` }} /></div>
          </li>
        )
      })}
    </ul>
  )
}
