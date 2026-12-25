// Couche de jetons (OPT-T4) pour ce qui ne lit pas les variables CSS : canvas (planètes, ciel de la Carte, images de partage) et
// rapports PDF. Valeurs du thème sombre, le seul rendu aujourd'hui : le thème des exports n'est pas tranché (SUIVI.md D20-2).
// Les rôles communs avec ../index.css sont tenus à parité par jetons.test.ts, de même que la copie du style des rapports dans
// scripts/rapport-mensuel.mjs (qui ne dépend pas de l'application et garde ses valeurs écrites).

/** Rôles communs avec index.css (--surface-base, --text-primary…). */
export const ROLES = {
  surfaceBase: "#080918",
  textPrimary: "#e6e8f5",
  textSecondary: "#aeb4d6",
  textMuted: "#8189b3",
  actionPrimary: "#75dff5",
  actionPrimaryStrong: "#3a22a8",
  statusWarning: "#fbbf24",
} as const

/** Ciel Deep Space dessiné au canvas. Les triplets « r,g,b » servent aux rgba() à opacité variable. */
export const CIEL = {
  fond: ROLES.surfaceBase,
  etoile: ROLES.textPrimary,
  etoileLavande: "#c7d2fe",
  etoileCyan: ROLES.actionPrimary,
  etoileRgb: "230,232,245",
  nebuleuseIndigoRgb: "58,34,168",
  nebuleuseCyanRgb: "117,223,245",
} as const

/** Ciel de la Carte (components/map/galaxy.tsx) : de nuit dans les deux thèmes (SUIVI.md D24-3) ; ses nappes sont dans playful.css. */
export const CIEL_CARTE = { etoile: "#ffffff", orbite: "rgba(190,160,255,.26)" } as const

/** Couleurs des chaînes (données) en thème clair : mêmes teintes, assombries et un peu plus saturées (lib/teinte.ts). */
export const CHAINE_CLAIR = { luminosite: 0.78, saturation: 1.35 } as const

/** Rendu des planètes (lib/planet.ts) : lumière et ombre d'un volume, indépendantes du thème ; la couleur est celle de la chaîne. */
export const PLANETE = {
  sonde: "#808080", // repli si la couleur d'une chaîne est illisible par le canvas
  lumiereRgb: "255,255,255",
  ombreRgb: "9,9,20",
  initiale: "#fafafa",
  ombreInitiale: "rgba(5,4,26,.7)",
} as const

/** Rapports PDF (lib/report.ts, scripts/rapport-mensuel.mjs) : fond sombre conservé à l'impression. */
export const RAPPORT = {
  fond: "#09090b",
  texte: "#f4f4f5",
  texteSecondaire: "#a1a1aa",
  texteDiscret: "#868693",
  carte: "#121217",
  carteHaute: "#16161c",
  bordure: "rgba(255,255,255,.08)",
  bordureLigne: "rgba(255,255,255,.05)",
  piste: "rgba(255,255,255,.07)",
  donnee: "#8796c8", // --data-2
  succes: "#3ccf86",
  fragile: "#e0ad4a",
  alerte: "#f0aa3c", // rapport mensuel : alertes et baisses
  alerteBordure: "rgba(240,170,60,.4)",
} as const
