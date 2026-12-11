// Rapport d'un roster (PDF via l'impression du navigateur, et CSV) : Net Reach, détail par chaîne, synergies, chevauchement sur la durée.
// Les chiffres viennent de reachOf() / reachFromEstimate() (rosters.tsx) : mêmes valeurs qu'à l'écran.
// Sur 7, 30 ou 90 jours (r.estimated), ce sont des estimations HyperLogLog (± 2,3 %) : pas d'exclusifs, de messages ni de synergies.
// Le chevauchement sur la durée (lib/overlap-days.ts) a sa propre fenêtre et figure dans les deux cas.
import { downloadCsv, esc, num, pct, printReport, privacyFooter, slug, today } from "@/lib/report"
import { DUP_MARGIN, estimatedDup } from "@/lib/format"
import { cutShort, cutText } from "@/lib/reach"
import { OVERLAP_MIN_DAYS, OVERLAP_PDF_PAIRS, barMax, overlapText, sharedChatText, type OverlapPair } from "@/lib/overlap-days"
import { overlapStatus, overlapWindow, type Overlap, type Reach, type Roster } from "./rosters"

const kpi = (l: string, v: string, h = "") => `<div class="kpi"><div class="l">${esc(l)}</div><div class="v">${esc(v)}</div>${h ? `<div class="h">${esc(h)}</div>` : ""}</div>`

const p1 = (x: number) => Math.round(x * 1000) / 10

/** Les paires du tableau en barres, dans le même ordre : noms, part et communs écrits, lisible sans couleur (contour = fragile). */
function overlapChart(shown: OverlapPair[]): string {
  const max = barMax(shown)
  if (max === null) return ""
  const rows = shown.map(
    (p) =>
      `<div class="g-ligne"><span class="g-nom">${esc(p.a)} · ${esc(p.b)}${p.fragile ? `<span class="fragile">⚠\uFE0E ${esc(overlapText.fragile)}</span>` : ""}</span>` +
      `<span class="g-piste">${p.median > 0 ? `<i${p.fragile ? ' class="creux"' : ""} style="width:${((p.median / max) * 100).toFixed(1)}%"></i>` : ""}</span>` +
      `<span class="g-val">${pct(p.median)}</span><span class="g-val">${num(p.shared)} en commun par jour</span></div>`
  )
  return `<div class="graphe"><p class="legende">${esc(`${overlapText.chart} ${overlapText.scale(pct(max), shown.some((p) => p.fragile))}`)}</p>${rows.join("")}</div>`
}

/** Section « Chevauchement sur la durée » du PDF ; absente pour un roster d'une seule chaîne. */
function overlapHtml(o: Overlap | null): string {
  if (!o) return ""
  const head = `<h2>Chevauchement sur la durée</h2>`
  const note = (t: string) => `<p class="note">${esc(t)}</p>`
  // titre, ligne de couverture et tableau dans un même bloc insécable : le titre ne reste jamais seul en bas de page
  const bloc = (contenu: string) => `<div class="bloc">${head}${contenu}</div>`
  if (o.s !== "ok") return bloc(note(`${overlapWindow(o)}. ${overlapStatus(o)}`))
  const d = o.r
  if (d.days < OVERLAP_MIN_DAYS) return bloc(note(`${overlapWindow(o)}. ${overlapText.notEnough(d.days)}`))
  const shown = d.pairs.slice(0, OVERLAP_PDF_PAIRS)
  const table = shown.length
    ? `<table class="pairs">
  <thead><tr><th>Paire de chaînes</th><th>Part en commun par jour (médiane)</th><th>Journées</th><th>Min – max</th><th>En commun par jour</th></tr></thead>
  <tbody>${shown
    .map((p) => `<tr><td class="name">${esc(p.a)} · ${esc(p.b)}${p.fragile ? `<span class="fragile">⚠\uFE0E ${esc(overlapText.fragile)}</span>` : ""}${p.sharedChat ? `<span class="fragile">${esc(sharedChatText.days(p.sharedChat))}</span>` : ""}</td><td>${pct(p.median)}</td><td>${num(p.days)}</td><td>${pct(p.min)} – ${pct(p.max)}</td><td>${num(p.shared)}</td></tr>`)
    .join("")}</tbody>
</table>`
    : `<p class="empty">${esc(overlapText.none)}</p>`
  return (
    bloc(`<p class="note" style="margin:0 0 2.5mm">${esc(`${overlapWindow(o)} : ${overlapText.coverage(d)}.`)}</p>` + table) +
    overlapChart(shown) +
    (d.pairs.length > shown.length ? note(overlapText.cut(d.pairs, OVERLAP_PDF_PAIRS)) : "") +
    (d.pairs.some((p) => p.fragile) ? note(overlapText.fragileRule) : "") +
    (d.pairs.some((p) => p.sharedChat) ? note(sharedChatText.note) : "") +
    (d.excluded ? note(overlapText.excluded(d.excluded)) : "") +
    note(`${overlapText.definition} « En commun par jour » : médiane du nombre de viewers en commun.`)
  )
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
  const head = est
    ? `<th>Chaîne</th><th>Viewers actifs uniques (≈)</th>`
    : `<th>Chaîne</th><th>Viewers actifs</th><th>Exclusifs</th><th>Part exclusive</th><th>Messages</th>`
  const body = `
<h1>Rapport d'audience croisée</h1>
<p class="sub">Roster « ${esc(roster.name)} »${roster.description ? ` · ${esc(roster.description)}` : ""}</p>
<p class="meta">${esc(period)} · ${cut ? esc(cutShort(cut.total)) : `${r.rows.length} chaîne${r.rows.length > 1 ? "s" : ""}`} · généré le ${esc(today())}</p>
${cut ? `<p class="fragile" style="margin:0 0 4mm">⚠︎ ${esc(cutText(cut.total))} Non comptées : ${esc(cut.left.join(", "))}.</p>` : ""}
<div class="kpis" style="--n:4">
  ${kpi("Net Reach", ap + num(r.net), "viewers actifs uniques" + (cut ? ` · ${cutShort(cut.total)}` : ""))}
  ${kpi("Audience brute", ap + num(r.gross), "somme des chaînes")}
  ${kpi("Cannibalisation", r.gross ? (est ? estimatedDup(r.cannibal) : pct(r.cannibal)) : "—", est ? `audience en doublon · ${DUP_MARGIN}` : "audience en doublon")}
  ${r.multi !== null ? kpi("Sur 2 chaînes ou plus", num(r.multi), "viewers partagés") : kpi("Jours couverts", num(r.estimated!.days), "jours complets agrégés")}
</div>
<p class="note"><b>Net Reach</b> : chaque viewer actif est compté une seule fois, quel que soit le nombre de chaînes du roster où il a écrit. <b>Cannibalisation</b> : part de l'audience brute qui fait doublon (1 − Net Reach ÷ audience brute) ; plus elle est basse, plus les chaînes se complètent.${
    est ? " <b>Estimations</b> : ces chiffres sont calculés par HyperLogLog, une méthode d'estimation sans conservation des pseudos, avec une erreur type de 2,3 % en général, un peu plus entre 4 000 et 6 000 (la cannibalisation à ± 3 points environ)." : ""
  }</p>

<h2>Détail par chaîne</h2>
<table>
  <thead><tr>${head}</tr></thead>
  <tbody>${r.rows
    .map(
      (x) => `<tr><td class="name"><span class="dot" style="background:${esc(x.who.color)}"></span>${esc(x.who.c)}</td>
      <td><span class="bar" style="width:${Math.round((x.viewers / maxV) * 22)}mm"></span>${ap}${num(x.viewers)}</td>${
        est
          ? ""
          : `<td>${num(x.exclusive ?? 0)}</td><td>${x.viewers ? pct((x.exclusive ?? 0) / x.viewers) : "—"}</td><td>${num(x.msgs ?? 0)}</td>`
      }</tr>`
    )
    .join("")}</tbody>
</table>
${est ? "" : `<p class="note"><b>Exclusifs</b> : viewers qu'aucune autre chaîne du roster n'a eus sur la période ; c'est ce que la chaîne apporte en propre au roster.</p>`}

${
  est
    ? ""
    : `<div class="bloc"><h2>Synergies d'audience</h2>
${
  r.pairs.length
    ? `<table>
  <thead><tr><th>Paire de chaînes</th><th>Viewers en commun</th><th>Part de la plus petite</th></tr></thead>
  <tbody>${r.pairs
    .slice(0, 10)
    .map((p) => `<tr><td class="name">${esc(p.a.c)} · ${esc(p.b.c)}</td><td>${num(p.shared)}</td><td>${pct(p.share)}</td></tr>`)
    .join("")}</tbody>
</table>
<p class="note">Les ${Math.min(10, r.pairs.length)} paires qui partagent le plus de viewers actifs. <b>Part de la plus petite</b> : viewers en commun rapportés à l'audience de la plus petite des deux chaînes.</p>`
    : `<p class="empty">Aucune paire de chaînes ne partage de viewers sur la période.</p>`
}</div>`
}
${overlapHtml(ov)}
${r.missing.length ? `<p class="note">Chaînes du roster qui ne sont plus suivies, donc absentes du calcul : ${esc(r.missing.join(", "))}.</p>` : ""}
<p class="note"><b>Viewers actifs</b> : personnes qui ont écrit au moins un message dans le chat pendant la période. Les spectateurs silencieux ne sont pas visibles.</p>
${privacyFooter}`
  return printReport(`Rapport ${roster.name}`, body)
}

export function rosterCsv(roster: Roster, r: Reach, period: string, ov: Overlap | null) {
  const est = !!r.estimated
  const cut = r.estimated?.cut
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
    est ? ["Chaîne", "Viewers actifs uniques estimés"] : ["Chaîne", "Viewers actifs", "Exclusifs", "Part exclusive (%)", "Messages"],
    ...r.rows.map((x) => (est ? [x.who.c, x.viewers] : [x.who.c, x.viewers, x.exclusive ?? "", x.viewers ? p1((x.exclusive ?? 0) / x.viewers) : "", x.msgs ?? ""])),
    ...(est ? [] : [[], ["Chaîne A", "Chaîne B", "Viewers en commun", "Part de la plus petite (%)"], ...r.pairs.map((p) => [p.a.c, p.b.c, p.shared, p1(p.share)])]),
    ...overlapCsv(ov),
  ])
}
