// Formats de nombres identiques à ceux de l'ancien code (legacy.js : fmt, fmt1, pct).
export const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR")
export const fmt1 = (n: number) => (Math.round(n * 10) / 10).toLocaleString("fr-FR")

/** Les façons d'écrire un pourcentage selon l'endroit (le nombre de décimales dépend du contexte ; la garde de `pct` est la même partout) :
 *  - "auto" (défaut) : une décimale sous 10 %, aucune au-dessus ;
 *  - "round0" : aucune décimale (chiffre mis en avant) ;
 *  - "fixed1" : toujours une décimale (« 25,0 % ») ;
 *  - "max1" : une décimale au plus, sans zéro final (« 25 % », « 25,3 % ») : rapports PDF, CSV et Rosters. */
export type PctStyle = "auto" | "round0" | "fixed1" | "max1"

/** Le seul formateur de pourcentage de l'application. x est une part (0,25 pour 25 %) ; « — » si x n'est pas un nombre.
 *  Il n'annonce jamais « 100 % » tant qu'il reste quelqu'un à côté (x < 1) : l'arrondi qui atteindrait 100 donne « > 99 % »
 *  (« > 99,9 % » avec une décimale). Recopié dans scripts/rapport-mensuel.mjs et, pour le style « auto », dans legacy.js : les garder alignés
 *  (le test de parité de src/lib/calculs.test.ts les compare). */
export function pct(x: number | null | undefined, style: PctStyle = "auto"): string {
  if (x == null || !isFinite(x)) return "—"
  const p = x * 100
  const text =
    style === "max1" ? p.toLocaleString("fr-FR", { maximumFractionDigits: 1 })
    : style === "fixed1" ? p.toFixed(1).replace(".", ",")
    : style === "round0" ? p.toFixed(0)
    : p.toFixed(x < 0.1 ? 1 : 0).replace(".", ",")
  if (x < 1 && parseFloat(text.replace(",", ".")) >= 100) return style === "max1" || style === "fixed1" ? "> 99,9 %" : "> 99 %"
  return text + " %"
}
/** Une variation, signe toujours écrit (« +24 % », « −6,0 % ») : une hausse et une baisse de même taille ont le même nombre de décimales. */
export const signedPct = (x: number) => (x > 0 ? "+" : x < 0 ? "−" : "") + (Math.abs(x) * 100).toFixed(Math.abs(x) < 0.1 ? 1 : 0).replace(".", ",") + " %"

/** Part en doublon calculée sur des estimations HyperLogLog (1 − réunion ÷ somme) : une petite différence entre deux grands nombres,
 *  précise à ± 3 points environ. Sous 3 %, aucun chiffre. Recopié dans scripts/rapport-mensuel.mjs : les garder alignés. */
export const DUP_MARGIN = "± 3 points environ"
export const estimatedDup = (x: number, digits = 1) =>
  x < 0.03 ? "moins de 3 %" : "≈ " + (x * 100).toLocaleString("fr-FR", { maximumFractionDigits: digits }) + " %"
