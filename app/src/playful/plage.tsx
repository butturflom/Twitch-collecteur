// À côté des onglets d'une page Playful Intelligence : la plage couverte par la période affichée, et ce que montre la page.
import { nb } from "./briques"
import type { PeriodInfo } from "@/legacy/bridge"

/** « Aujourd’hui, 22 déc. · … » : la plage de la période, puis ce que montre la page (children). « 7 jours », « 30 jours » et « 90 jours » comptent
 *  ici le jour en cours : 6 (29, 89) journées terminées + aujourd'hui. Les estimations des Rosters et du Comparateur sur ces périodes ne
 *  comptent que les journées terminées (voir leurs notes). */
export function Plage({ p, children }: { p: PeriodInfo | undefined; children: string }) {
  // la période demandée avec ses vraies dates ; un bloc qui n'en couvre qu'une partie porte sa propre étiquette
  const dates = !p ? "" : p.key === "today" ? p.range : p.asked ?? p.range
  const plage = !p || p.key === "today" ? dates : `${p.label} : ${dates[0].toLowerCase()}${dates.slice(1)}`
  const plein = p ? { "7d": 7, "30d": 30, "90d": 90 }[p.key] : undefined
  const jours = plein ? (p!.days || plein) - 1 : 0
  return (
    <div className="pi-sous">
      <p>{plage && <><b>{nb(plage)}</b> · </>}{jours > 0 && <>{jours} {jours > 1 ? "journées terminées" : "journée terminée"} + aujourd’hui · </>}{nb(plage ? children : children[0].toUpperCase() + children.slice(1))}</p>
    </div>
  )
}
