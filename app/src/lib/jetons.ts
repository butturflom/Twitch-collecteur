// Couleurs de ce qui ne lit pas les variables CSS (OPT-T4) : planètes et ciel de la Carte, images de partage. Aucune autre couleur n'est
// écrite dans ces fichiers (jetons.test.ts). Les rapports ont les leurs, sur papier blanc, dans rapport-papier.mjs.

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

/** Images « Partager cette vue » (components/shared/share-canvas.ts), en sombre ou en clair au choix, quel que soit le thème de la page
 *  (SUIVI.md D25-11). Mêmes matières que les pages : playful.css et themes/playful-clair.css. Listes : arrêts d'un dégradé. */
export interface PalettePartage {
  encre: string; encre2: string; /** posé à même le fond */ encreFond: string; chiffre: string
  fond: readonly string[]; /** halos du fond : couleur, opacité ; vide en clair */ halos: readonly (readonly [string, number])[]
  carte: readonly string[]; tuile: readonly string[]; scene: readonly string[]; /** lumière derrière l'illustration */ lumiere: readonly (readonly [string, number])[]
  bord: string; arete: string; ombre: string; ombreObjet: string; filet: string
  piste: string; barre: readonly string[]
  gagnant: string; gagnantEncre: string; pastille: string; pastilleEncre: string; fragile: string; fragileEncre: string
  plaque: string; plaqueEncre: string; plaqueTrait: string; trait: string
}
export const PARTAGE: Record<"sombre" | "clair", PalettePartage> = {
  sombre: {
    encre: "#f8f4ff", encre2: "#cbbdf4", encreFond: "#ddd2fb", chiffre: "#ffffff",
    fond: ["#22136a", "#1a0f52", "#140a40"], halos: [["134,70,255", 0.34], ["96,48,230", 0.3]],
    carte: ["#33227f", "#291b69"], tuile: ["#412a9c", "#2f1f78"], scene: ["#2d1d74", "#3a2392", "#4d2bb4"],
    lumiere: [["rgba(150,82,255,.7)", 0], ["rgba(110,58,230,.25)", 0.6], ["rgba(110,58,230,0)", 1]],
    bord: "rgba(178,142,255,.32)", arete: "rgba(222,200,255,.34)", ombre: "rgba(5,0,34,.6)", ombreObjet: "rgba(5,0,34,.6)", filet: "#46359a",
    piste: "#3f2f8c", barre: ["#dcb8ff", "#a765ff"],
    gagnant: "#6a35cf", gagnantEncre: "#ffffff", pastille: "#553fb0", pastilleEncre: "#f3ebff", fragile: "#5a4210", fragileEncre: "#ffe08a",
    plaque: "#1f1259", plaqueEncre: "#ffffff", plaqueTrait: "rgba(178,142,255,.5)", trait: "#bc9eff",
  },
  clair: {
    encre: "#0f0545", encre2: "#46376f", encreFond: "#1e0c55", chiffre: "#0b0238",
    fond: ["#b197f3", "#a585ee", "#9b78ea"], halos: [],
    carte: ["#fdfbff", "#f6f0ff"], tuile: ["#ffffff", "#f8f2ff"], scene: ["#efe3ff", "#e9dbff", "#d3b9fc"],
    lumiere: [["#ffffff", 0], ["rgba(255,255,255,0)", 1]],
    bord: "rgba(255,255,255,.9)", arete: "#ffffff", ombre: "rgba(60,14,165,.34)", ombreObjet: "rgba(60,14,165,.3)", filet: "#e3d7fa",
    piste: "#e2d6f8", barre: ["#b478ff", "#7c2bec"],
    gagnant: "#eadbff", gagnantEncre: "#4a10ad", pastille: "#e2d6f8", pastilleEncre: "#4a1a9e", fragile: "#ffe9b0", fragileEncre: "#5c3a00",
    plaque: "#ffffff", plaqueEncre: "#0f0545", plaqueTrait: "#e6dafb", trait: "#8b37f5",
  },
}

/** Ciel de la Carte dans les images : de nuit dans les deux thèmes, comme à l'écran (D24-3). nappes : centre et demi-axes en part du cadre. */
export const PARTAGE_CIEL = {
  fond: ["#2a1a72", "#25166a", "#180d50"],
  nappes: [
    { rgb: "128,66,246", force: 0.62, x: 0.56, y: 0.48, l: 0.46, h: 0.54 },
    { rgb: "84,50,220", force: 0.55, x: 0.08, y: 0.98, l: 0.42, h: 0.48 },
    { rgb: "118,52,226", force: 0.55, x: 0.94, y: 0.04, l: 0.4, h: 0.46 },
    { rgb: "196,60,170", force: 0.28, x: 0.92, y: 0.98, l: 0.28, h: 0.32 },
  ],
  etoileRgb: "236,226,255", orbite: CIEL_CARTE.orbite, encre: "#ffffff",
  lien: "#bc9eff", lienBord: "#180c4e",
  nom: "rgba(24,12,78,.92)", nomTrait: "rgba(190,160,255,.5)", nomTraitChoisi: "#ffd04a", attache: "rgba(214,196,255,.8)",
  halo: "255,196,40", sommeil: "rgba(104,90,158,.68)", ombre: "rgba(5,0,34,.6)", initiale: "rgba(20,6,70,.75)",
  direct: "#2fd07c", /** planète des exemples de la légende */ exemple: "#9085e9",
} as const
