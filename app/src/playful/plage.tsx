// À côté des onglets d'une page Playful Intelligence : la plage couverte par la période affichée, et ce que montre la page.
import { nb } from "./briques"
import type { PeriodInfo } from "@/legacy/bridge"

/** « Aujourd’hui, 22 déc. · … » : la plage de la période, puis ce que montre la page (children). « 7 jours » et « 30 jours » comptent ici
 *  le jour en cours : 6 (ou 29) journées terminées + aujourd'hui. Les fenêtres 7, 30 et 90 jours des Rosters et du Comparateur comptent des
 *  journées terminées (voir leurs notes). */
export function Plage({ p, children }: { p: PeriodInfo | undefined; children: string }) {
  const plage = !p ? "" : p.key === "today" ? p.range : `${p.label} : ${p.range[0].toLowerCase()}${p.range.slice(1)}`
  const jours = p?.key === "7d" ? 6 : p?.key === "30d" ? 29 : 0
  return (
    <div className="pi-sous">
      <p>{plage && <><b>{nb(plage)}</b> · </>}{jours > 0 && <>{jours} journées terminées + aujourd’hui · </>}{nb(plage ? children : children[0].toUpperCase() + children.slice(1))}</p>
    </div>
  )
}
