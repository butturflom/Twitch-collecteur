// Quantico Bold sans contour, couleurs inversées : planche à part (actuelle face cyan, inversion exacte, violet, Leckerli One), contrastes mesurés sur les
// pixels rendus (PNG + masque de face) et poids extrapolé des huit titres.
//   TC_SORTIE=<ici>/rendus/inversion blender … rendre.py (variantes quantico, quantico-inverse, quantico-violet, puis TC_MESURE=1), puis node inversion.mjs
// Écrit planche-inversion.html (rendus/inversion/) et mesures.json. La capture PNG se fait avec Chrome headless.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";

const ici = dirname(fileURLToPath(import.meta.url));
const R = join(ici, "rendus", "inversion"), avant = join(ici, "rendus"), actuels = join(ici, "..", "..", "assets", "titres");
const TITRES = [["vue-densemble", "Vue d’ensemble"], ["audiences", "Audiences"], ["rosters", "Rosters"], ["par-chaine", "Par chaîne"], ["par-jeu", "Par jeu"], ["chat", "Chat"], ["clip", "Clip"], ["reglages", "Réglages"]];
const MONTRES = ["vue-densemble", "par-chaine", "reglages"];
const NOMS = { quantico: "Quantico sans contour, face cyan (planche précédente)", "quantico-inverse": "1. Inversion exacte : face indigo #3A22A8, bords cyan",
  "quantico-violet": "2. Secours : face violet #7045FF, bords cyan", actuel: "Actuel : Leckerli One" };
const uri = (p) => `data:image/webp;base64,${readFileSync(p).toString("base64")}`;
const sha = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
const json = (p) => JSON.parse(readFileSync(p, "utf8"));

/** PNG RVBA 8 bits (ceux de reference_c1.py) -> { w, h, px } */
function lirePng(p) {
  const d = readFileSync(p); let o = 8, w, h; const idat = [];
  while (o < d.length) { const n = d.readUInt32BE(o), t = d.toString("latin1", o + 4, o + 8), c = d.subarray(o + 8, o + 8 + n); if (t === "IHDR") { w = c.readUInt32BE(0); h = c.readUInt32BE(4); } if (t === "IDAT") idat.push(c); o += n + 12; }
  const brut = inflateSync(Buffer.concat(idat)), L = w * 4, px = Buffer.alloc(L * h);
  for (let y = 0; y < h; y++) {
    const f = brut[y * (L + 1)];
    for (let x = 0; x < L; x++) {
      const a = x >= 4 ? px[y * L + x - 4] : 0, b = y ? px[(y - 1) * L + x] : 0, c = x >= 4 && y ? px[(y - 1) * L + x - 4] : 0, q = a + b - c;
      const paeth = Math.abs(q - a) <= Math.abs(q - b) && Math.abs(q - a) <= Math.abs(q - c) ? a : Math.abs(q - b) <= Math.abs(q - c) ? b : c;
      px[y * L + x] = (brut[y * (L + 1) + 1 + x] + [0, a, b, (a + b) >> 1, paeth][f]) & 255;
    }
  }
  return { w, h, px };
}
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const FOND = lum(9, 9, 20);
const contraste = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const centile = (t, q) => t[Math.min(t.length - 1, Math.floor(q * t.length))];

const mesures = { hex: { "#3A22A8": +contraste(lum(0x3a, 0x22, 0xa8), FOND).toFixed(2), "#7045FF": +contraste(lum(0x70, 0x45, 0xff), FOND).toFixed(2), "#75DFF5": +contraste(lum(0x75, 0xdf, 0xf5), FOND).toFixed(2) } };
const donnees = {};
for (const v of ["quantico", "quantico-inverse", "quantico-violet"]) {
  const d = json(join(R, `${v}.json`)), face = [], bord = [], couleurs = [];
  for (const s of MONTRES) {
    const im = lirePng(join(R, `${v}-${s}-2x.png`)), m = lirePng(join(R, `${v}-${s}-2x-masque.png`));
    for (let i = 0; i < im.px.length; i += 4) {
      if (im.px[i + 3] < 250 || m.px[i + 3] < 250) continue;          // intérieur des lettres seulement
      const c = [im.px[i], im.px[i + 1], im.px[i + 2]], l = lum(...c);
      if (m.px[i] >= 250) { face.push(l); couleurs.push([l, c]); } else if (m.px[i] <= 5) bord.push(l);
    }
    d[s].src = uri(join(R, `${v}-${s}-2x.webp`));
  }
  face.sort((a, b) => a - b); bord.sort((a, b) => a - b); couleurs.sort((a, b) => a[0] - b[0]);
  const resume = (t) => ({ pixels: t.length, sombre_p5: +contraste(centile(t, 0.05), FOND).toFixed(2), median: +contraste(centile(t, 0.5), FOND).toFixed(2), clair_p95: +contraste(centile(t, 0.95), FOND).toFixed(2) });
  const hex = (q) => "#" + centile(couleurs, q)[1].map((x) => x.toString(16).padStart(2, "0")).join("").toUpperCase();
  const tailles = json(join(R, `${v}-tailles.json`)), faits = MONTRES.map((s) => d[s]), moy = (f) => faits.reduce((a, t) => a + f(t), 0) / faits.length;
  const mw = moy((t) => t.w - tailles[t.slug][0]), mh = moy((t) => t.h - tailles[t.slug][1]), dens = faits.reduce((a, t) => a + t.octets, 0) / faits.reduce((a, t) => a + t.w * t.h, 0);
  const est = TITRES.map(([s]) => (MONTRES.includes(s) ? d[s].octets : Math.round(dens * (tailles[s][0] + mw) * (tailles[s][1] + mh))));
  const L = d["vue-densemble"];
  mesures[v] = { face: { ...resume(face), couleur_p5: hex(0.05), couleur_mediane: hex(0.5), couleur_p95: hex(0.95) }, bord: resume(bord),
    face_sur_bord_median: +contraste(centile(face, 0.5), centile(bord, 0.5)).toFixed(2), octets3: faits.reduce((a, t) => a + t.octets, 0),
    octets8_estimes: est.reduce((a, b) => a + b, 0), base64_8_estimes: est.reduce((a, b) => a + Math.ceil(b / 3) * 4, 0),
    u278: +Math.min(0.38, 246 / (L.w - L.g - L.d)).toFixed(4), rognage_max_px: Math.max(...faits.map((t) => t.silhouette_hors_recadrage)) };
  donnees[v] = d;
}
mesures.rejeu_face_cyan = MONTRES.filter((s) => existsSync(join(avant, `quantico-${s}-2x.webp`))).map((s) => ({ slug: s, identique: sha(join(avant, `quantico-${s}-2x.webp`)) === sha(join(R, `quantico-${s}-2x.webp`)) }));

const ts = readFileSync(join(actuels, "index.ts"), "utf8");
donnees.actuel = Object.fromEntries(MONTRES.map((s) => {
  const texte = TITRES.find((t) => t[0] === s)[1];
  const m = ts.match(new RegExp(String.raw`"${texte.replace("’", "'")}": \{ src: \w+, w: (\d+), h: (\d+), base: ([\d.]+), g: (\d+), d: (\d+)`));
  return [s, { w: +m[1], h: +m[2], base: +m[3], g: +m[4], d: +m[5], src: uri(join(actuels, `c1-${s}-2x.webp`)) }];
}));
writeFileSync(join(R, "mesures.json"), JSON.stringify(mesures, null, 1) + "\n");
console.log(JSON.stringify(mesures, null, 1));

const ASC = 135, DESC = 55;
function image(t, u, texte) {
  const px = (n) => `${(n * u).toFixed(2)}px`;
  return `<span class="boite" style="width:${px(t.w - t.g - t.d)};height:${px(ASC + DESC)}"><img src="${t.src}" alt="${texte}" style="width:${px(t.w)};height:${px(t.h)};left:${px(-t.g)};top:${px(ASC - t.base)}"></span>`;
}
const colonnes = Object.keys(NOMS);
const section = (classe, u) => MONTRES.map((s) => {
  const texte = TITRES.find((t) => t[0] === s)[1];
  return `<div class="grille ${classe}">${colonnes.map((v) => `<figure><figcaption>${classe === "app" ? NOMS[v] : NOMS[v].split(/ :|,| \(/)[0]}</figcaption>${image(donnees[v][s], u(v), texte)}</figure>`).join("")}</div>`;
}).join("");
writeFileSync(join(R, "planche-inversion.html"), `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Titres : couleurs inversées</title><style>
*{box-sizing:border-box;margin:0;padding:0}body{background:#090914;color:#d9d6ee;font:13px/1.4 system-ui,sans-serif;padding:20px;width:1160px}
h2{font-size:15px;margin:0 0 8px}h2+.grille{margin-top:0}.grille{display:grid;gap:8px;margin-top:14px}.app{grid-template-columns:repeat(2,556px)}.tel{grid-template-columns:repeat(4,278px)}
figure{overflow:hidden;padding:6px 16px 4px;border:1px solid #1d1b33;border-radius:8px}figcaption{font-size:11px;color:#a7a3c4;margin-bottom:4px;white-space:nowrap}
.boite{display:block;position:relative}.boite img{position:absolute;max-width:none}hr{border:0;border-top:1px solid #35315a;margin:20px 0 12px}
</style></head><body><h2>Taille de l’application (1 px d’image = 0,38 px CSS)</h2>${section("app", () => 0.38)}<hr><h2>Écran de 278 px (« Vue d’ensemble » tient dans 246 px)</h2>${section("tel", (v) => (v === "actuel" ? 0.226 : mesures[v].u278))}</body></html>
`);
