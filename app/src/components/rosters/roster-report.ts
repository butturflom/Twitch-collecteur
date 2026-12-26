// Rapport d'un roster (PDF via l'impression du navigateur, et CSV) : Net Reach, détail par chaîne, synergies, chevauchement sur la durée.
// Les chiffres viennent de reachOf() / reachFromEstimate() (donnees.ts) : mêmes valeurs qu'à l'écran.
// Sur 7 jours et plus (r.estimated), ce sont des estimations HyperLogLog (± 2,3 %) : pas d'exclusifs ni de synergies ; les messages,
// quand ils sont lus, sont ceux des journées terminées de la période. Le chevauchement sur la durée (lib/overlap-days.ts) a sa propre
// fenêtre et figure dans les deux cas.
import { downloadCsv, enPapier, esc, num, pct, printReport, slug, today } from "@/lib/report"
import { avis, barre, chaine, chevauchement, kpi, lire, note, paire, prive, section, tableau, TITRE_CHEVAUCHEMENT } from "@/lib/rapport-papier.mjs"
import { DUP_MARGIN, estimatedDup } from "@/lib/format"
import { cutShort, cutText } from "@/lib/reach"
import { OVERLAP_MIN_DAYS, OVERLAP_PDF_PAIRS, barMax, overlapText, sharedChatText } from "@/lib/overlap-days"
import { overlapStatus, overlapWindow, type Overlap, type Reach, type Roster } from "./donnees"

const p1 = (x: number) => Math.round(x * 1000) / 10
const s = (n: number) => (n > 1 ? "s" : "")

const DEFINITION = overlapText.definition.replace(/^.*? : v/, "V") // sans son titre, écrit au-dessus

/** Section « Chevauchement sur la durée » du PDF et ses définitions ; absente pour un roster d'une seule chaîne. */
function overlapPdf(o: Overlap | null, r: Reach): { bloc: string; definitions: [string, string][] } {
  if (!o) return { bloc: "", definitions: [] }
  const seul = (t: string) => ({ bloc: section(TITRE_CHEVAUCHEMENT, note(esc(`${overlapWindow(o)}. ${t}`))), definitions: [] })
  if (o.s !== "ok") return seul(overlapStatus(o))
  const d = o.r
  if (d.days < OVERLAP_MIN_DAYS) return seul(overlapText.notEnough(d.days))
  const definitions: [string, string][] = [["Part en commun par jour", esc(`${DEFINITION} « En commun par jour » : médiane du nombre de viewers en commun.`)]]
  if (d.pairs.some((p) => p.fragile)) definitions.push(["Paires fragiles", esc(overlapText.fragileRule)])
  if (d.pairs.some((p) => p.sharedChat)) definitions.push(["Chat partagé", esc(sharedChatText.note)])
  const fenetre = `${overlapWindow(o)} : ${overlapText.coverage(d)}`
  const vues = d.pairs.slice(0, OVERLAP_PDF_PAIRS)
  const notes = [d.pairs.length > vues.length ? overlapText.cut(d.pairs, OVERLAP_PDF_PAIRS) : "", d.excluded ? overlapText.excluded(d.excluded) : ""].filter(Boolean)
  if (!vues.length) return { bloc: section(TITRE_CHEVAUCHEMENT, [`${fenetre}.`, overlapText.none, ...notes].map((t) => note(esc(t))).join("")), definitions }
  const couleurs = new Map(r.rows.map((x) => [x.who.c, x.who.color]))
  const qui = (c: string) => (couleurs.has(c) ? enPapier(c, couleurs.get(c)) : { nom: c, couleur: null, relief: 0 })
  return { bloc: chevauchement({ fenetre, vues, max: barMax(vues), T: overlapText, chatPartage: sharedChatText.days, qui, num, pct, notes }), definitions }
}

function overlapCsv(o: Overlap | null): (string | number)[][] {
  if (!o) return []
  const head: (string | number)[][] = [[], ["Chevauchement sur la durée", overlapWindow(o)]]
  if (o.s !== "ok") return [...head, [overlapStatus(o)]]
  const d = o.r
  if (d.days < OVERLAP_MIN_DAYS) return [...head, [overlapText.notEnough(d.days)]]
  const table: (string | number)[][] = d.pairs.length
    ? [
        ["Chaîne A", "Chaîne B", "Part en commun par jour, médiane (%)", "Journées", "Minimum (%)", "Maximum (%)", "Viewers en commun par jour, médiane", "Repère"],
        ...d.pairs.map((p) => [p.a, p.b, p1(p.median), p.days, p1(p.min), p1(p.max), p.shared, [p.fragile ? overlapText.fragile : "", p.sharedChat ? sharedChatText.days(p.sharedChat) : ""].filter(Boolean).join(" ; ")]),
      ]
    : [[overlapText.none]]
  return [...head, ["Journées couvertes", overlapText.coverage(d)], ["Méthode", overlapText.definition], ...(d.pairs.some((p) => p.fragile) ? [["Repère", overlapText.fragileRule]] : []), ...(d.pairs.some((p) => p.sharedChat) ? [["Repère", sharedChatText.note]] : []), ...(d.excluded ? [[overlapText.excluded(d.excluded)]] : []), ...table]
}

export function printRosterReport(roster: Roster, r: Reach, period: string, ov: Overlap | null) {
  const est = !!r.estimated
  const cut = r.estimated?.cut // roster trop grand pour period_reach : le PDF et le CSV le disent, comme l'écran
  const ap = est ? "≈ " : ""
  const maxV = Math.max(1, ...r.rows.map((x) => x.viewers))
  const o = overlapPdf(ov, r)
  const msgs = est && r.rows.some((x) => x.msgs !== null)
  const detail = tableau(
    "Détail par chaîne",
    est ? (msgs ? "Messages : ceux des journées terminées de la période." : "") : "Exclusifs : les viewers qu'aucune autre chaîne du roster n'a eus sur la période, ce que la chaîne apporte en propre au roster.",
    est ? (msgs ? [["Chaîne", 36, "g"], ["Viewers actifs uniques (≈)", 46], ["Messages", 18]] : [["Chaîne", 42, "g"], ["Viewers actifs uniques (≈)", 58]]) : [["Chaîne", 32, "g"], ["Viewers actifs", 27], ["Exclusifs", 13], ["Part exclusive", 14], ["Messages", 14]],
    r.rows.map((x) => [
      chaine(enPapier(x.who.c, x.who.color)),
      barre(x.viewers / maxV, ap + num(x.viewers)),
      ...(est ? (msgs ? [num(x.msgs ?? 0)] : []) : [num(x.exclusive ?? 0), `<span class="fort">${x.viewers ? pct((x.exclusive ?? 0) / x.viewers) : "—"}</span>`, num(x.msgs ?? 0)]),
    ])
  )
  const paires = r.pairs.slice(0, 10)
  const synergies = est
    ? ""
    : paires.length
      ? tableau(
          "Synergies d'audience",
          paires.length > 1 ? `Les ${paires.length} paires qui partagent le plus de viewers actifs. La part se rapporte à la plus petite des deux chaînes.` : "La seule paire qui partage des viewers actifs. La part se rapporte à la plus petite des deux chaînes.",
          [["Paire de chaînes", 52, "g"], ["Viewers en commun", 22], ["Part de la plus petite", 26, "fort"]],
          paires.map((p) => [paire(enPapier(p.a.c, p.a.color), enPapier(p.b.c, p.b.color)), num(p.shared), pct(p.share)])
        )
      : section("Synergies d'audience", note("Aucune paire de chaînes ne partage de viewers sur la période."))
  return printReport(`Rapport ${roster.name}`, {
    titre: "Rapport d'audience croisée",
    sous: `Roster « ${roster.name} »${roster.description ? ` · ${roster.description}` : ""}`,
    puces: [period, cut ? cutShort(cut.total) : `${r.rows.length} chaîne${s(r.rows.length)}`],
    court: `Audience croisée · ${roster.name}`,
    illustration: ["equipage"],
    chiffres: [
      kpi("beans", "Net Reach", ap + num(r.net), "viewers actifs uniques" + (cut ? ` · ${cutShort(cut.total)}` : "")),
      kpi("somme", "Audience brute", ap + num(r.gross), "somme des chaînes"),
      kpi("double", "Cannibalisation", r.gross ? (est ? estimatedDup(r.cannibal) : pct(r.cannibal)) : "—", est ? `audience en doublon · ${DUP_MARGIN}` : "audience en doublon"),
      r.multi !== null ? kpi("anneaux", "Sur 2 chaînes ou plus", num(r.multi), "viewers partagés") : kpi("chrono", "Jours couverts", num(r.estimated!.days), "jours complets agrégés"),
    ],
    blocs: [
      cut ? avis(`${cutText(cut.total)} Non comptées : ${cut.left.join(", ")}.`) : "",
      r.missing.length ? avis(`Chaînes du roster qui ne sont plus suivies, donc absentes du calcul : ${r.missing.join(", ")}.`) : "",
      detail,
      synergies,
      o.bloc,
      lire(
        "Comment lire ce rapport",
        [
          ["Net Reach", "Chaque viewer actif est compté une seule fois, quel que soit le nombre de chaînes du roster où il a écrit."],
          ["Cannibalisation", "Part de l'audience brute qui fait doublon (1 − Net Reach ÷ audience brute). Plus elle est basse, plus les chaînes se complètent."],
          ...(est ? [["Des estimations", "Ces chiffres sont calculés par HyperLogLog, une méthode d'estimation sans conservation des pseudos, avec une erreur type de 2,3 % en général, un peu plus entre 4 000 et 6 000 (la cannibalisation à ± 3 points environ)."] as [string, string]] : []),
          ["Viewers actifs", "Personnes qui ont écrit au moins un message dans le chat pendant la période. Les spectateurs silencieux ne sont pas visibles."],
          ...o.definitions,
        ],
        prive(today())
      ),
    ],
  })
}

export function rosterCsv(roster: Roster, r: Reach, period: string, ov: Overlap | null) {
  const est = !!r.estimated
  const cut = r.estimated?.cut
  const msgs = est && r.rows.some((x) => x.msgs !== null)
  downloadCsv(`roster-${slug(roster.name)}${est ? "-estimation" : ""}`, [
    ["Roster", roster.name],
    ["Période", period],
    ...(est ? [["Méthode", "Estimation HyperLogLog, erreur type 2,3 % en général, un peu plus entre 4 000 et 6 000"]] : []),
    ...(cut ? [["Attention", cutText(cut.total)], ["Chaînes non comptées", cut.left.join(", ")]] : []),
    ...(r.missing.length ? [["Chaînes plus suivies, absentes du calcul", r.missing.join(", ")]] : []),
    [(est ? "Net Reach estimé (viewers actifs uniques)" : "Net Reach (viewers actifs uniques)") + (cut ? `, ${cutShort(cut.total)}` : ""), r.net],
    [est ? "Audience brute estimée" : "Audience brute", r.gross],
    [est ? `Cannibalisation (%), ${DUP_MARGIN}` : "Cannibalisation (%)", !r.gross ? "" : est && r.cannibal < 0.03 ? estimatedDup(r.cannibal) : p1(r.cannibal)],
    ...(r.multi !== null ? [["Viewers sur 2 chaînes ou plus", r.multi]] : [["Jours complets agrégés", r.estimated!.days]]),
    [],
    est ? ["Chaîne", "Viewers actifs uniques estimés", ...(msgs ? ["Messages (journées terminées)"] : [])] : ["Chaîne", "Viewers actifs", "Exclusifs", "Part exclusive (%)", "Messages"],
    ...r.rows.map((x) => (est ? [x.who.c, x.viewers, ...(msgs ? [x.msgs ?? ""] : [])] : [x.who.c, x.viewers, x.exclusive ?? "", x.viewers ? p1((x.exclusive ?? 0) / x.viewers) : "", x.msgs ?? ""])),
    ...(est ? [] : [[], ["Chaîne A", "Chaîne B", "Viewers en commun", "Part de la plus petite (%)"], ...r.pairs.map((p) => [p.a.c, p.b.c, p.shared, p1(p.share)])]),
    ...overlapCsv(ov),
  ])
}
