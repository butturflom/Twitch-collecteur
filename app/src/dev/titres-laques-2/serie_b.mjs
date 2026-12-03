// B3D-9 : contrôles de fichiers de la série B et page autonome serie-b.html (file://, images en data URI) : actuel à côté de B, alignés à gauche.
//   node serie_b.mjs [--rejeu <dossier serie-b d'un second rendu>]     (après serie_b.py ; ligne de base : mesurer_serie.py --rendus rendus/serie-b)
// Écrit aussi rendus/serie-b/fichiers.json (empreintes, poids, boîte commune et valeurs pour src/assets/titres/index.ts). Ne modifie rien ailleurs.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ici = dirname(fileURLToPath(import.meta.url));
const serie = join(ici, "rendus", "serie-b");
const essais = join(ici, "rendus", "couleurs");
const actuels = join(ici, "..", "..", "assets", "titres");
const i = process.argv.indexOf("--rejeu");
const rejeu = i > 0 ? process.argv[i + 1] : null;
const manif = JSON.parse(readFileSync(join(serie, "manifeste.json"), "utf8"));
const titres = manif.variantes[0].titres;
const sha = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
const SUFFIXES = [".png", ".webp", "-masque.png"];

// repères actuels, lus dans index.ts
const ts = readFileSync(join(actuels, "index.ts"), "utf8");
function actuel(texte) {
  const m = ts.match(new RegExp(String.raw`"${texte.replace("’", "'")}": \{ src: \w+, w: (\d+), h: (\d+), base: ([\d.]+), g: (\d+), d: (\d+)`));
  return { w: +m[1], h: +m[2], base: +m[3], g: +m[4], d: +m[5] };
}
const boiteActuelle = { haut: +ts.match(/TITLE_ASCENT = (\d+)/)[1], bas: +ts.match(/TITLE_DESCENT = (\d+)/)[1] };

// (a) mêmes fichiers que les essais B vus par l'utilisateur
const res = { memes_que_les_essais_B: [], rejeu: [] };
for (const slug of ["vue-densemble", "par-jeu"]) for (const s of SUFFIXES) {
  const p = join(essais, `b-${slug}-2x${s}`);
  if (existsSync(p)) res.memes_que_les_essais_B.push({ fichier: `${slug}${s}`, identique: sha(p) === sha(join(serie, `c1-${slug}-2x${s}`)), sha256: sha(join(serie, `c1-${slug}-2x${s}`)) });
}
// (d) rejeu : les titres présents dans le second rendu
if (rejeu) {
  const second = JSON.parse(readFileSync(join(rejeu, "manifeste.json"), "utf8")).variantes[0].titres;
  for (const t of second) res.rejeu.push({ slug: t.slug, fichiers_identiques: SUFFIXES.every((s) => sha(join(rejeu, `c1-${t.slug}-2x${s}`)) === sha(join(serie, `c1-${t.slug}-2x${s}`))),
    manifeste_identique: JSON.stringify(t) === JSON.stringify(titres.find((x) => x.slug === t.slug)), sha256_webp: sha(join(serie, `c1-${t.slug}-2x.webp`)) });
}
// (c) poids
const poids = titres.map((t) => { const n = readFileSync(join(serie, `c1-${t.slug}-2x.webp`)).length; return { slug: t.slug, octets: n, base64: Math.ceil(n / 3) * 4 }; });
const somme = (k) => poids.reduce((a, p) => a + p[k], 0);
res.poids = { titres: poids, octets: somme("octets"), base64: somme("base64"), actuel_octets: titres.reduce((a, t) => a + readFileSync(join(actuels, `c1-${t.slug}-2x.webp`)).length, 0) };
// (f) boîte commune autour de la ligne de base, et valeurs pour index.ts
const haut = Math.max(...titres.map((t) => t.ligne_de_base - t.encre[1])), bas = Math.max(...titres.map((t) => t.encre[3] - t.ligne_de_base));
res.boite = { encre_max_au_dessus: +haut.toFixed(2), encre_max_au_dessous: +bas.toFixed(2), TITLE_ASCENT: Math.ceil(haut), TITLE_DESCENT: Math.ceil(bas), actuelle: boiteActuelle };
const nouveaux = titres.map((t) => ({ slug: t.slug, texte: t.texte, w: t.w, h: t.h, base: t.ligne_de_base, g: t.marges.gauche, d: t.marges.droite }));
res.index_ts = nouveaux.map((n) => `  "${n.texte.replace("’", "'")}": w: ${n.w}, h: ${n.h}, base: ${n.base}, g: ${n.g}, d: ${n.d}`);
res.largeur_lettres = titres.map((t) => { const a = actuel(t.texte), n = nouveaux.find((x) => x.slug === t.slug); return { slug: t.slug, actuelle: a.w - a.g - a.d, B: n.w - n.g - n.d }; });
writeFileSync(join(serie, "fichiers.json"), JSON.stringify(res, null, 1) + "\n");
console.log(JSON.stringify(res, null, 1));

// page : la boîte de chaque titre reproduit components/ui/bubble-title.tsx (taille des lettres, image décalée de -g et de la ligne de base)
const H = Math.max(res.boite.TITLE_ASCENT, boiteActuelle.haut), B = Math.max(res.boite.TITLE_DESCENT, boiteActuelle.bas);
const uri = (p) => `data:image/webp;base64,${readFileSync(p).toString("base64")}`;
function titre(src, r, texte, u) {
  const px = (n) => `${(n * u).toFixed(2)}px`;
  return `<span class="boite" style="width:${px(r.w - r.g - r.d)};height:${px(H + B)}"><img src="${src}" alt="${texte}" style="width:${px(r.w)};height:${px(r.h)};left:${px(-r.g)};top:${px(H - r.base)}"></span>`;
}
const images = titres.map((t) => ({ t, a: uri(join(actuels, `c1-${t.slug}-2x.webp`)), b: uri(join(serie, `c1-${t.slug}-2x.webp`)), ra: actuel(t.texte), rb: nouveaux.find((n) => n.slug === t.slug) }));
const tableau = (u, classe) => `<div class="tableau ${classe}"><b>Actuel</b><b>B (indigo)</b>
${images.map((x) => `<div class="page">${titre(x.a, x.ra, x.t.texte, u)}<p>${x.t.texte} : début du contenu de la page.</p></div>
<div class="page">${titre(x.b, x.rb, x.t.texte, u)}<p>${x.t.texte} : début du contenu de la page.</p></div>`).join("\n")}
</div>`;
const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Titres : série B</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{background:#090914;color:#d9d6ee;font:14px/1.5 system-ui,sans-serif;padding:24px}
h1{font-size:18px}h2{font-size:15px;margin:28px 0 12px;border-top:1px solid #24223c;padding-top:16px}
.tableau{display:grid;gap:12px;grid-template-columns:repeat(2,minmax(0,540px))}.tableau.tel{grid-template-columns:repeat(2,minmax(0,360px))}
b{font-size:12px;color:#a7a3c4;font-weight:600}
.page{overflow:hidden;border:1px solid #24223c;border-radius:10px;padding:18px 20px 14px}
.boite{display:block;position:relative}.boite img{position:absolute;max-width:none}
p{position:relative;color:#b9b5d3;font-size:13px;margin-top:10px}
@media (max-width:760px){body{padding:12px}.tableau,.tableau.tel{grid-template-columns:minmax(0,1fr)}}
</style></head><body>
<h1>Titres de pages : série B (face cyan, bords indigo), à côté de l’actuel</h1>
<h2>Taille de l’application (1 pixel d’image = 0,38 px CSS)</h2>
${tableau(0.38, "app")}
<h2>Taille téléphone (0,26)</h2>
${tableau(0.26, "tel")}
</body></html>
`;
writeFileSync(join(ici, "serie-b.html"), html);
console.log(`serie-b.html : ${Math.round(Buffer.byteLength(html) / 1024)} Ko`);
