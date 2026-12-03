// B3D-9a : page autonome couleurs.html (file://, images en data URI) qui compare les titres actuels et les trois bleus de bord.
//   node couleurs.mjs   (après couleurs_cyan.py ; --sortie <dossier> si les rendus sont ailleurs que rendus/couleurs/)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ici = dirname(fileURLToPath(import.meta.url));
const i = process.argv.indexOf("--sortie");
const rendus = i > 0 ? process.argv[i + 1] : join(ici, "rendus", "couleurs");
const manif = JSON.parse(readFileSync(join(rendus, "manifeste.json"), "utf8"));
const actuels = join(ici, "..", "..", "assets", "titres");

// dimensions lues dans l'en-tête WebP (VP8X, VP8L ou VP8)
function taille(b) {
  const t = b.toString("ascii", 12, 16);
  if (t === "VP8X") return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (t === "VP8L") { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >>> 14) & 0x3fff) + 1]; }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}
function image(chemin) {
  const b = readFileSync(chemin), [w, h] = taille(b);
  return { w, h, src: `data:image/webp;base64,${b.toString("base64")}` };
}

// repères des images : ligne de base et marges gauche et droite (le titre est centré sur son encre, pas sur l'image avec son ombre)
const ts = readFileSync(join(actuels, "index.ts"), "utf8");
function repere(k, slug, texte) {
  if (k !== "actuel") { const t = manif.variantes[k].titres[slug]; return { base: t.ligne_de_base, g: t.marges.gauche, d: t.marges.droite }; }
  const m = ts.match(new RegExp(String.raw`"${texte.replace("’", "'")}": \{[^}]*base: ([\d.]+), g: (\d+), d: (\d+)`));
  return { base: +m[1], g: +m[2], d: +m[3] };
}

const TITRES = [
  ["vue-densemble", "Vue d’ensemble", "Ce que les chaînes suivies ont fait ces derniers jours."],
  ["par-jeu", "Par jeu", "Les audiences regroupées par catégorie diffusée."],
];
const versions = [
  ["actuel", "Actuel (dégradé)", null],
  ...Object.entries(manif.variantes).sort().map(([k, v]) => [k, v.nom, v.bord]),
];
const donnees = TITRES.map(([slug, texte, sous]) => ({
  texte, sous,
  v: versions.map(([k, nom, bord]) => ({ nom, bord, ...repere(k, slug, texte), ...image(k === "actuel" ? join(actuels, `c1-${slug}-2x.webp`) : join(rendus, `${k}-${slug}-2x.webp`)) })),
}));

// même ligne de base et même hauteur de bloc d'une version à l'autre, quel que soit le cadrage de l'image
function bloc(t, v, e) {
  const haut = Math.max(...t.v.map((x) => x.base)), bas = Math.max(...t.v.map((x) => x.h - x.base));
  const px = (n) => `${(n * e).toFixed(2)}px`;
  return `<figure>
<figcaption>${v.nom}${v.bord ? ` <i style="background:${v.bord}"></i><code>${v.bord}</code>` : ""}</figcaption>
<div class="page"><img src="${v.src}" alt="${t.texte}" style="width:${px(v.w)};height:${px(v.h)};margin:${px(haut - v.base)} 0 ${px(bas - (v.h - v.base))};transform:translateX(${px((v.d - v.g) / 2)})"><p>${t.sous}</p><div class="cartes"><span></span><span></span><span></span></div></div>
</figure>`;
}

const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Titres : face cyan unie, trois bleus de bord</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{background:#090914;color:#d9d6ee;font:14px/1.5 system-ui,sans-serif;padding:24px}
h1{font-size:18px}h2{font-size:15px;margin:32px 0 12px;border-top:1px solid #24223c;padding-top:16px}
.intro{color:#a7a3c4;margin-top:4px}
.grille{display:grid;gap:16px;justify-content:center}
.app{grid-template-columns:repeat(2,600px)}.tel{grid-template-columns:repeat(4,360px)}
figcaption{font-size:12px;color:#a7a3c4;margin-bottom:6px}
figcaption i{display:inline-block;width:10px;height:10px;border-radius:2px;margin:0 4px 0 6px}
.page{overflow:hidden;background:#090914;border:1px solid #24223c;border-radius:10px;display:flex;flex-direction:column;align-items:center;padding:12px 12px 16px;text-align:center}
.page img{display:block}
.page p{color:#b9b5d3;font-size:13px;margin-top:2px}.tel .page p{font-size:12px}
.cartes{display:flex;gap:8px;width:100%;margin-top:14px}.cartes span{flex:1;height:34px;border-radius:8px;background:#14132a}
@media (max-width:1550px){.tel{grid-template-columns:repeat(2,360px)}}
@media (max-width:1260px){.app{grid-template-columns:600px}}
@media (max-width:760px){body{padding:12px}.app,.tel{grid-template-columns:minmax(0,1fr)}}
</style></head><body>
<h1>Titres de pages : face cyan ${manif.face}, trois bleus de bord</h1>
<p class="intro">Essai isolé B3D-9a. Taille de l’application : 1 pixel d’image = 0,38 px CSS ; téléphone : 0,26.</p>
${donnees.map((t) => `<h2>${t.texte} : taille de l’application</h2><div class="grille app">${t.v.map((v) => bloc(t, v, 0.38)).join("")}</div>
<h2>${t.texte} : taille téléphone</h2><div class="grille tel">${t.v.map((v) => bloc(t, v, 0.26)).join("")}</div>`).join("\n")}
</body></html>
`;
writeFileSync(join(ici, "couleurs.html"), html);
console.log(`couleurs.html : ${Math.round(Buffer.byteLength(html) / 1024)} Ko, ${donnees.length} titres, ${versions.length} versions`);
