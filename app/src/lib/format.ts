// Formats de nombres identiques à ceux de l'ancien code (legacy.js : fmt, fmt1, pct).
export const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR")
export const fmt1 = (n: number) => (Math.round(n * 10) / 10).toLocaleString("fr-FR")
export const pct = (x: number | null | undefined) =>
  x != null && isFinite(x) ? (x * 100).toFixed(x < 0.1 ? 1 : 0).replace(".", ",") + " %" : "—"
export const signedPct = (x: number) => (x > 0 ? "+" : "") + pct(x)

/** Part en doublon calculée sur des estimations HyperLogLog (1 − réunion ÷ somme) : une petite différence entre deux grands nombres,
 *  précise à ± 3 points environ. Sous 3 %, aucun chiffre. Recopié dans scripts/rapport-mensuel.mjs : les garder alignés. */
export const DUP_MARGIN = "± 3 points environ"
export const estimatedDup = (x: number, digits = 1) =>
  x < 0.03 ? "moins de 3 %" : "≈ " + (x * 100).toLocaleString("fr-FR", { maximumFractionDigits: digits }) + " %"
