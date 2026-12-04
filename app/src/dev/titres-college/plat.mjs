// Planches à plat (aperçu Chrome, pas le rendu Blender) : Varsity et les candidates, huit titres. Les polices sont lues hors dépôt et mises en data URI.
//   node plat.mjs <dossier scratchpad> <fichier.html de sortie> <tri|finale>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [S, sortie, mode] = process.argv.slice(2);
const P = join(S, "polices-college");
const TITRES = ["Vue d’ensemble", "Audiences", "Rosters", "Par chaîne", "Par jeu", "Chat", "Clip", "Réglages"];
// cap : hauteur de capitale en em (inspecter.py) : toutes les polices sont montrées à capitale égale
const CAP = { varsity: 0.7, graduate: 0.75, alumni: 0.591, quantico: 0.7, chakra: 0.7, bigshoulders: 0.8, bungee: 0.72, iceland: 0.49, iceberg: 0.691, tourney: 0.7, russo: 0.7, squada: 0.647 };
// pc : « aucune » = Varsity (petites capitales natives), « smcp » = trait OpenType de la police, « simulee » = capitales réduites à 76 %
const F = {
  varsity: ["Varsity (référence, droits non établis)", join(S, "varsity-zip", "Varsity.ttf"), "aucune"],
  graduate: ["Graduate", "graduate/Graduate-Regular.ttf", "simulee"],
  alumni: ["Alumni Sans Collegiate One", "alumnisanscollegiateone/AlumniSansCollegiateOne-Regular.ttf", "smcp"],
  quantico: ["Quantico Bold", "quantico/Quantico-Bold.ttf", "simulee"],
  chakra: ["Chakra Petch Bold", "chakrapetch/ChakraPetch-Bold.ttf", "simulee"],
  bigshoulders: ["Big Shoulders Inline (800)", "bigshouldersinline/BigShouldersInline[opsz,wght].ttf", "smcp", '"wght" 800, "opsz" 72'],
  bungee: ["Bungee Inline", "bungeeinline/BungeeInline-Regular.ttf", "simulee"],
  iceland: ["Iceland", "iceland/Iceland-Regular.ttf", "simulee"],
  iceberg: ["Iceberg", "iceberg/Iceberg-Regular.ttf", "simulee"],
  tourney: ["Tourney ExtraBold", "tourney-statique/Tourney-ExtraBold.ttf", "simulee"],
  russo: ["Russo One", "russoone/RussoOne-Regular.ttf", "simulee"],
  squada: ["Squada One", "squadaone/SquadaOne-Regular.ttf", "simulee"],
};
const choix = mode === "finale" ? (process.argv[5] || "graduate,quantico,tourney,alumni,bigshoulders,chakra").split(",") : Object.keys(F).slice(1);
const cles = ["varsity", ...choix];
const ZOOM = mode === "zoom";
const HC = ZOOM ? 84 : 33;
const faces = cles.map((k) => `@font-face{font-family:${k};src:url(data:font/ttf;base64,${readFileSync(k === "varsity" ? F[k][1] : join(P, F[k][1])).toString("base64")})}`).join("");
function texte(t, pc) {
  if (pc !== "simulee") return t;
  return [...t].map((c, i) => (i === 0 ? c : c === " " ? " " : `<tspan font-size="76%">${c.toUpperCase()}</tspan>`)).join("");
}
const bloc = (k) => {
  const [nom, , pc, v] = F[k];
  const style = `font-family:${k};font-size:${(HC / CAP[k]).toFixed(1)}px;${pc === "smcp" ? "font-variant-caps:small-caps;" : ""}${v ? `font-variation-settings:${v};` : ""}`;
  const liste = ZOOM ? ["Rosters", "Réglages", "chaîne"] : TITRES;
  const w = ZOOM ? 450 : 340, h = ZOOM ? 124 : 60;
  return `<h2>${nom}</h2><div class="g" style="grid-template-columns:repeat(${ZOOM ? 3 : 4},${w}px)">${liste.map((t) => `<svg width="${w}" height="${h}"><text x="6" y="${ZOOM ? 104 : 46}" class="${ZOOM ? "n" : "a"}" style='${style}'>${texte(t, pc)}</text></svg>`).join("")}</div>`;
};
writeFileSync(sortie, `<!doctype html><meta charset="utf-8"><style>${faces}body{margin:0;padding:10px 20px 20px;background:#090914;color:#ccc;font:13px sans-serif;width:1360px}
h2{font-size:13px;margin:10px 0 0;border-top:1px solid #261C3C;padding-top:8px}.g{display:grid}
.n{fill:#fff}
.a{fill:#75DFF5;stroke:#3A22A8;stroke-width:7px;stroke-linejoin:round;paint-order:stroke}</style><body>${cles.map(bloc).join("")}`);
