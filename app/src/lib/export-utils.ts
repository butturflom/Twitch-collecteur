// Rapport général (Réglages → Rapports) : vue d'ensemble et flux, en PDF (impression du navigateur) ou en CSV.
// 25/11/2026 : réécrit sur src/lib/report.ts. L'ancienne version téléchargeait html2pdf depuis un CDN au moment de
// l'export et classait en « organique » tout flux positif (donc tous) dans le CSV.
import type { OverviewData, FlowsData, LegacyQuery, Who } from "@/legacy/bridge"
import { downloadCsv, enPapier, esc, num, printReport, today } from "@/lib/report"
import { barre, chaine, kpi, lire, note, prive, section, tableau, trajet } from "@/lib/rapport-papier.mjs"

type W = Window & {
  renderOverview?: (q: LegacyQuery) => void
  renderFlows?: (q: LegacyQuery, t?: string) => void
  getCurrentQuery?: () => LegacyQuery
}

/** Recalcule une donnée de l'ancien code pour la période en cours et la renvoie (l'onglet concerné n'a pas besoin d'être ouvert). */
function fresh<T>(event: string, run: (w: W, q: LegacyQuery) => void): T | null {
  const w = window as W
  if (!w.getCurrentQuery) return null
  let got: T | null = null
  const on = (e: Event) => (got = (e as CustomEvent<T>).detail)
  window.addEventListener(event, on)
  try {
    run(w, w.getCurrentQuery()) // les fonctions render* émettent leur événement de façon synchrone
  } finally {
    window.removeEventListener(event, on)
  }
  return got
}

export function currentData(): { overview: OverviewData | null; flows: FlowsData | null } {
  return {
    overview: fresh<OverviewData>("legacy:overview", (w, q) => w.renderOverview?.(q)),
    flows: fresh<FlowsData>("legacy:flows", (w, q) => w.renderFlows?.(q, "all")),
  }
}

const s = (n: number) => (n > 1 ? "s" : "")
const qui = (x: Who, nom = x.c) => enPapier(nom, x.color)

export function printGeneralReport(o: OverviewData, f: FlowsData, period: string) {
  const top = [...o.channels].sort((a, b) => b.uniq - a.uniq).slice(0, 10)
  const flows = [...f.flows].sort((a, b) => b.n - a.n).slice(0, 10)
  const raids = f.raids.slice(0, 15)
  const max = Math.max(1, ...top.map((c) => c.uniq))
  const objets = ["beans", "anneaux", "discussion", "somme"] // dans l'ordre des chiffres de legacy:overview
  return printReport("Rapport Overlap", {
    titre: "Rapport d'audience et de migrations",
    sous: "Toutes les chaînes suivies",
    puces: [period, `${o.channels.length} chaîne${s(o.channels.length)}`],
    court: "Audience et migrations · Toutes les chaînes suivies",
    illustration: ["raid", true],
    chiffres: o.kpis.slice(0, 4).map((k, i) => kpi(objets[i], k.label, k.value, k.hint)),
    blocs: [
      top.length ? tableau(
        "Chaînes les plus actives",
        o.channels.length > top.length ? `Les ${top.length} premières en viewers actifs sur la période.` : "",
        [["Chaîne", 32, "g"], ["Viewers actifs", 32], ["Messages", 18], ["Viewers (API)", 18]],
        top.map((c) => [chaine(qui(c)), barre(c.uniq / max, num(c.uniq)), num(c.msgs), c.viewers != null ? num(c.viewers) : "—"])
      ) : section("Chaînes les plus actives", note("Aucune chaîne suivie.")),
      flows.length
        ? tableau(
            "Principales migrations",
            // résumés journée par journée : les mêmes dates et la même façon de compter qu'à l'écran
            `${f.jours ? `Trajets ${esc(f.jours.dates)}, personnes comptées chaque jour (une même personne revenue un autre jour compte à nouveau). ` : ""}Au total : ${num(f.total)} migration${s(f.total)} sur ${num(f.routes)} trajet${s(f.routes)} différent${s(f.routes)}.${f.routes > flows.length ? ` Les ${flows.length} plus suivis :` : ""}`,
            [["Trajet", 58, "g"], ["Personnes", 20, "fort"], ["Délai médian", 22]],
            flows.map((x) => [trajet(qui(x.a), qui(x.b)), num(x.n), esc(x.gap)])
          )
        : section("Principales migrations", note("Aucune migration repérée sur la période.")),
      raids.length
        ? tableau(
            "Raids reçus",
            `${f.raidCount > raids.length ? `Les ${raids.length} plus récents sur ${num(f.raidCount)}. ` : ""}${f.raidsDepuis !== undefined ? "Tous les raids de la période." : "Les raids sont gardés 60 jours dans ce navigateur : ils peuvent remonter avant la plage du détail."}`,
            [["Quand", 26, "g"], ["De", 29, "g"], ["Vers", 29, "g"], ["Viewers", 16, "fort"]],
            raids.map((r) => [esc(r.when), r.from ? chaine(qui(r.from, r.from.name)) : "—", chaine(qui(r.to)), num(r.n)])
          )
        : section("Raids reçus", note("Aucun raid reçu par les chaînes suivies sur la période.")),
      lire(
        "Comment lire ce rapport",
        [
          ["Viewers actifs", "Personnes qui ont écrit au moins un message sur la période."],
          ["Viewers (API)", "Dernier relevé de Twitch, si l'API est configurée."],
          ["Migration", "Quelqu'un qui écrit chez A, puis chez B moins de 3 h après son dernier message chez A."],
        ],
        prive(today())
      ),
    ],
  })
}

/** CSV des flux : chaque trajet (et s'il a connu un raid), puis les raids reçus. */
export function flowsCsv(f: FlowsData, period: string) {
  downloadCsv("flux-viewers", [
    ["Période", period],
    ...(f.jours ? [["Trajets", f.jours.dates], ["Méthode", "Personnes comptées chaque jour puis additionnées : une même personne revenue un autre jour compte à nouveau."]] : []),
    [],
    ["Source", "Cible", "Personnes", "Délai médian", "Raid sur le trajet", ...(f.jours ? ["Passages"] : [])],
    ...f.flows.map((x) => [x.a.c, x.b.c, x.n, x.gap, x.raid ? "oui" : "", ...(f.jours ? [x.passages ?? ""] : [])]),
    [],
    ["Raids reçus : quand", "De", "Vers", "Viewers"],
    ...f.raids.map((r) => [r.when, r.from?.name ?? "", r.to.c, r.n]),
  ])
}
