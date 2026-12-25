// Onglet « Audiences », dans la direction Playful Intelligence (styles : playful/playful.css ; référence :
// design/oads/REFERENCE-VISUELLE-C.md §4 bis). Les chiffres viennent de l'ancien code (événements legacy:overlap et legacy:flows).
// Trois onglets internes à lien direct (?audiences=…), tous montés, et au-dessus, toujours visibles, la plage couverte et les
// indicateurs : Migrations (carte et trajets synchronisés, chaîne par chaîne), En commun (filtre, paires, grille), Raids et parcours.
import { useEffect } from "react"
import { behavior, scrollUnderHeader } from "@/components/shared/jump-nav"
import { PageTabs, selectPageTab } from "@/components/ui/page-tabs"
import { ROLLUP_SPAN } from "@/lib/rollup-memo"
import { useRollupPairs } from "@/lib/rollup-pairs"
import { onGotoPart, useFlowsData, useOverlapData, usePeriodInfo } from "@/legacy/bridge"
import { Attente, Forme } from "@/playful/attente"
import { Plage } from "@/playful/plage"
import { Indicateurs } from "./chiffres"
import { Commun } from "./commun"
import { DerniersRaids, Nomads, Raids } from "./raids"
import { AUDIENCES_PARTS, AUDIENCES_TABS } from "./tabs-param"
import { Trajets } from "./trajets"

/** Va à une partie de la page (lien venu d'une autre page) : ouvre l'onglet qui la porte. S'il commence trop bas pour être vu (écran
 *  étroit, où les indicateurs s'empilent), la page descend jusqu'à lui. */
function goTo(part: string) {
  window.scrollTo(0, 0) // « haut » : les indicateurs
  const tab = AUDIENCES_PARTS[part]
  if (!tab) return
  selectPageTab(AUDIENCES_TABS, tab)
  requestAnimationFrame(() => {
    const racine = document.getElementById("aud-onglets"), panneau = racine?.querySelector<HTMLElement>('[role="tabpanel"][data-state="active"]')
    if (!panneau) return
    const loin = panneau.getBoundingClientRect().top > window.innerHeight * 0.6
    if (loin) scrollUnderHeader(panneau, behavior() === "smooth")
    ;(loin ? panneau : racine!.querySelector<HTMLElement>('[role="tab"][data-state="active"]'))?.focus({ preventScroll: true })
  })
}

export function Audiences() {
  const o = useOverlapData()
  const f = useFlowsData()
  const info = usePeriodInfo()
  const period = info?.key ?? "today"
  // 7 jours, 30 jours, Tout : les paires en personnes-jours se lisent dans les résumés quotidiens. Chaînes, jour en cours, seuils et raids
  // viennent de legacy:overlap (o.ctx), recalculé à chaque rendu d'Audiences : la page ne lit plus la Vue d'ensemble.
  const rollKey = ROLLUP_SPAN[period] ? period : undefined
  const roll = useRollupPairs(rollKey, o?.ctx.channels, o?.ctx.todayD, o?.ctx.pairMax, o?.ctx.pairMin)
  const ready = !!o && !!f

  // lien venu d'une autre page vers une partie précise (data-goto="audiences" data-part="raids|trajets|commun|haut")
  useEffect(() => {
    if (!ready) return
    return onGotoPart((part) => requestAnimationFrame(() => goTo(part)))
  }, [ready])

  if (!o || !f) return (
    <Attente>
      <div className="pi-kpis pi-aud"><Forme h={15.5} /><Forme h={15.5} /></div>
      <div className="pi-section"><Forme h={25.4} /></div>
      <Forme h={12} />
    </Attente>
  )

  return (
    <div id="aud-onglets">
      <PageTabs pi param={AUDIENCES_TABS} label="Sections d’Audiences" aCote={<Plage p={info}>viewers actifs seulement : ceux qui écrivent</Plage>} entete={<Indicateurs o={o} f={f} period={period} />} tabs={[
        { id: "migrations", label: "Migrations", content: <Trajets d={f} period={period} /> },
        { id: "commun", label: "En commun", content: (
          <Commun
            d={o}
            rp={{
              roll, rolled: !!rollKey, pairMin: o.ctx.pairMin, pairMax: o.ctx.pairMax, detail: info?.range ?? "",
              detailOnly: !!rollKey && roll === null && !!info?.rollups && o.ctx.channels.length > 1,
            }}
          />
        ) },
        { id: "raids", label: "Raids et parcours", content: (
          <div id="aud-raids">
            <DerniersRaids d={o.ctx.raids} />
            <div className="pi-r2 pi-deux-tab"><Raids d={f} period={period} /><Nomads rows={f.top} /></div>
          </div>
        ) },
      ]} />
    </div>
  )
}
