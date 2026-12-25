// Réglages → Rapports : rapport général en PDF (impression du navigateur) et flux en CSV.
// Les données sont recalculées au clic pour la période choisie : pas besoin d'avoir ouvert la Vue d'ensemble ou Audiences avant.
import { useState } from "react"
import { nb } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { usePeriodInfo } from "@/legacy/bridge"
import { currentData, flowsCsv, printGeneralReport } from "@/lib/export-utils"

export function ExportReportButton() {
  const period = usePeriodInfo()
  const [msg, setMsg] = useState("")
  const label = period?.range || "Période en cours"

  const pdf = () => {
    const { overview, flows } = currentData()
    if (!overview || !flows) return setMsg("Les données ne sont pas encore chargées. Réessaie dans quelques secondes.")
    setMsg("")
    void printGeneralReport(overview, flows, label)
  }
  const csv = () => {
    const { flows } = currentData()
    if (!flows) return setMsg("Les données ne sont pas encore chargées. Réessaie dans quelques secondes.")
    setMsg("")
    flowsCsv(flows, label)
  }

  return (
    <>
      <div className="pi-bts">
        <button type="button" className="pi-btn pi-vif" onClick={pdf} title="Ouvre l'impression : choisis « Enregistrer en PDF »"><Ic n="doc" />Rapport PDF</button>
        <button type="button" className="pi-btn pi-clair" onClick={csv} title="Tableur (séparateur ;)"><Ic n="telecharger" />Flux en CSV</button>
      </div>
      <p className="pi-note">{nb(`Période : ${label.replace(/\.$/, "")}. Le PDF s'ouvre dans la fenêtre d'impression : choisis « Enregistrer en PDF ». Le rapport d'un roster s'exporte depuis l'onglet Rosters.`)}</p>
      <p role="status" className="pi-note">{msg}</p>
    </>
  )
}
