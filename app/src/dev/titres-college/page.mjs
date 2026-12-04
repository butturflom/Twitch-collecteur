// Page de comparaison autonome (file://) : Varsity à plat, titres actuels, candidates rendues ; en grand, à la taille de l'application et à 278 px.
// Mesure aussi poids extrapolé, largeurs, rejeu (SHA-256).
//   node page.mjs <dossier scratchpad> [--rendus <dossier>] [--rejeu <dossier d'un second rendu>] [--sortie <fichier.html>]
// Écrit comparaison.html (non versionné) et <rendus>/mesures.json.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ici = dirname(fileURLToPath(import.meta.url));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const S = process.argv[2];
const R = arg("--rendus", join(ici, "rendus"));
const rejeu = arg("--rejeu", null);
const sortie = arg("--sortie", join(ici, "comparaison.html"));
const actuels = join(ici, "..", "..", "assets", "titres");
const TITRES = [["vue-densemble", "Vue d’ensemble"], ["audiences", "Audiences"], ["rosters", "Rosters"], ["par-chaine", "Par chaîne"], ["par-jeu", "Par jeu"], ["chat", "Chat"], ["clip", "Clip"], ["reglages", "Réglages"]];
const MONTRES = ["vue-densemble", "par-chaine", "reglages"];
const NOMS = {
  "quantico-contour": "Quantico Bold + contour construit", "tourney-contour": "Tourney Black + contour construit", "graduate-contour": "Graduate + contour construit",
  quantico: "Quantico Bold, sans contour", tourney: "Tourney Black, sans contour", graduate: "Graduate, sans contour", "tourney-natif": "Tourney Bold, fente d’origine de la police",
};
const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const sha = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
const uri = (p, t = "image/webp") => `data:${t};base64,${readFileSync(p).toString("base64")}`;

// actuel : repères lus dans index.ts
const ts = readFileSync(join(actuels, "index.ts"), "utf8");
const actuel = Object.fromEntries(TITRES.map(([slug, texte]) => {
  const m = ts.match(new RegExp(String.raw`"${texte.replace("’", "'")}": \{ src: \w+, w: (\d+), h: (\d+), base: ([\d.]+), g: (\d+), d: (\d+)`));
  const p = join(actuels, `c1-${slug}-2x.webp`);
  return [slug, { w: +m[1], h: +m[2], base: +m[3], g: +m[4], d: +m[5], src: uri(p), octets: readFileSync(p).length }];
}));

const variantes = Object.keys(NOMS).filter((v) => existsSync(join(R, `${v}.json`)));
const donnees = {}, mesures = { actuel: { octets8: Object.values(actuel).reduce((a, t) => a + t.octets, 0), largeur_vde: actuel["vue-densemble"].w - actuel["vue-densemble"].g - actuel["vue-densemble"].d } };
for (const v of variantes) {
  const d = json(join(R, `${v}.json`));
  for (const t of Object.values(d)) t.src = uri(join(R, `${v}-${t.slug}-2x.webp`));
  donnees[v] = d;
  const faits = Object.values(d), m = { titres: Object.fromEntries(faits.map((t) => [t.slug, { w: t.w, h: t.h, lettres: t.w - t.g - t.d, octets: t.octets }])) };
  m.rognage_max_px = Math.max(...faits.map((t) => t.silhouette_hors_recadrage));
  const tp = join(R, `${v}-tailles.json`);
  if (existsSync(tp) && faits.length >= 3) {
    // poids des titres non rendus : octets par pixel d'image des titres rendus, appliqués à leur taille prévue (silhouette mesurée + marges moyennes)
    const tailles = json(tp), moy = (f) => faits.reduce((a, t) => a + f(t), 0) / faits.length;
    const mw = moy((t) => t.w - tailles[t.slug][0]), mh = moy((t) => t.h - tailles[t.slug][1]);
    const dens = faits.reduce((a, t) => a + t.octets, 0) / faits.reduce((a, t) => a + t.w * t.h, 0);
    const est = TITRES.map(([s]) => d[s]?.octets ?? Math.round(dens * (tailles[s][0] + mw) * (tailles[s][1] + mh)));
    m.octets8_estimes = est.reduce((a, b) => a + b, 0); m.base64_8_estimes = est.reduce((a, b) => a + Math.ceil(b / 3) * 4, 0);
    m.largeur_max_des_huit = Math.round(Math.max(...Object.values(tailles).map((t) => t[0])));
  }
  const L = d["vue-densemble"];
  if (L) {
    const u278 = Math.min(0.38, 246 / (L.w - L.g - L.d));
    Object.assign(m, { u278: +u278.toFixed(4), capitale_css_278: +(111 * u278).toFixed(1), largeur_css_application: Math.round((L.w - L.g - L.d) * 0.38) });
  }
  if (rejeu && existsSync(join(rejeu, `${v}.json`))) m.rejeu = Object.keys(json(join(rejeu, `${v}.json`))).map((s) => {
    const f = [".webp", ".png"].map((x) => ({ fichier: `${v}-${s}-2x${x}`, a: sha(join(R, `${v}-${s}-2x${x}`)), b: sha(join(rejeu, `${v}-${s}-2x${x}`)) }));
    return { slug: s, identique: f.every((x) => x.a === x.b), sha256_webp: f[0].a };
  });
  mesures[v] = m;
}
mesures.actuel.u278 = +(0.0813 * 2.78).toFixed(4); mesures.actuel.capitale_css_278 = +(111 * 0.0813 * 2.78).toFixed(1);
writeFileSync(join(R, "mesures.json"), JSON.stringify(mesures, null, 1) + "\n");
console.log(JSON.stringify(mesures, null, 1));

const ASC = 135, DESC = 55;
function image(t, u, texte) {
  const px = (n) => `${(n * u).toFixed(2)}px`;
  return `<span class="boite" style="width:${px(t.w - t.g - t.d)};height:${px(ASC + DESC)}"><img src="${t.src}" alt="${texte}" style="width:${px(t.w)};height:${px(t.h)};left:${px(-t.g)};top:${px(ASC - t.base)}"></span>`;
}
// Varsity : aperçu à plat seulement (référence), à la même hauteur de capitale ; é et î viennent d'une police de secours
const plat = (texte, u, maxi) => `<svg class="v" data-max="${maxi ?? ""}" height="${((ASC + DESC) * u).toFixed(1)}" width="${(1300 * u).toFixed(0)}"><text x="${(14 * u).toFixed(1)}" y="${(ASC * u).toFixed(1)}" style="font-size:${(111 * u / 0.783).toFixed(2)}px;stroke-width:${(16 * u).toFixed(2)}px">${texte}</text></svg>`;
const lignes = (u278, mode) => MONTRES.map((slug) => {
  const texte = TITRES.find((t) => t[0] === slug)[1];
  const u = (v) => mode === "grand" ? 0.5 : mode === "app" ? 0.38 : u278(v);
  const cases = [["Varsity à plat (référence, jamais livrée)", plat(texte, u("varsity"), mode === "tel" ? 246 : null)], ["Actuel : Leckerli One", image(actuel[slug], u("actuel"), texte)],
    ...variantes.filter((v) => donnees[v][slug] && (mode !== "tel" || mesures[v].u278)).map((v) => [NOMS[v], image(donnees[v][slug], u(v), texte)])];
  return `<h3>${texte}</h3><div class="grille ${mode}">${cases.map(([n, c]) => `<figure><figcaption>${n}</figcaption>${c}</figure>`).join("")}</div>`;
}).join("");
const u278 = (v) => v === "varsity" ? 0.226 : v === "actuel" ? mesures.actuel.u278 : mesures[v].u278;
const police = existsSync(join(S, "varsity-zip", "Varsity.ttf")) ? uri(join(S, "varsity-zip", "Varsity.ttf"), "font/ttf") : "";
const page = (corps) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Titres : polices universitaires</title><style>
@font-face{font-family:Varsity;src:url(${police})}
*{box-sizing:border-box;margin:0;padding:0}body{background:#090914;color:#d9d6ee;font:13px/1.4 system-ui,sans-serif;padding:20px}
h1{font-size:18px}h2{font-size:15px;margin:22px 0 4px;border-top:1px solid #35315a;padding-top:12px}h3{font-size:12px;color:#8d89ad;margin:10px 0 4px}
figure{overflow:hidden;padding:6px 14px 4px;border:1px solid #1d1b33;border-radius:8px}figcaption{font-size:11px;color:#a7a3c4;margin-bottom:4px}
.grille{display:grid;gap:8px}.grand{grid-template-columns:repeat(2,690px)}.app{grid-template-columns:repeat(2,540px)}.tel{grid-template-columns:repeat(4,278px)}.tel figure{padding:6px 16px 4px}
.boite{display:block;position:relative}.boite img{position:absolute;max-width:none}
.v{display:block;overflow:visible}.v text{font-family:Varsity;fill:#75DFF5;stroke:#3A22A8;stroke-linejoin:round;paint-order:stroke}
</style></head><body>${corps}<script>document.fonts.ready.then(()=>{for(const s of document.querySelectorAll('.v[data-max]')){if(!s.dataset.max)continue;const t=s.querySelector('text'),l=t.getBBox().width;if(l>+s.dataset.max){const k=+s.dataset.max/l;t.style.fontSize=parseFloat(t.style.fontSize)*k+'px';t.style.strokeWidth=parseFloat(t.style.strokeWidth)*k+'px'}}})</script></body></html>
`;
const sections = {
  grand: `<h2>En grand (1 px d’image = 0,5 px CSS)</h2>${lignes(u278, "grand")}`,
  app: `<h2>Taille de l’application (1 px d’image = 0,38 px CSS, capitale 42 px)</h2>${lignes(u278, "app")}`,
  tel: `<h2>Écran de 278 px (chaque police réduite pour que « Vue d’ensemble » tienne dans 246 px)</h2>${lignes(u278, "tel")}`,
};
writeFileSync(sortie, page(`<h1>Titres de pages : polices libres au style universitaire, finition laquée B</h1>${sections.app}${sections.tel}${sections.grand}`));
for (const [n, c] of Object.entries(sections)) writeFileSync(sortie.replace(/\.html$/, `-${n}.html`), page(c));
