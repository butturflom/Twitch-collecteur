// B3D-7 : assemble serie.html, UN fichier autonome (images en data URI, aucune requête réseau, ouvrable en file://) : les neuf titres C1 calés sur la ligne de
// base du manifeste, à taille normale (moitié du 2x) puis réduits par un facteur commun (278 px de large au plus), avec à côté les titres de la référence.
// Après serie_c1.py (Blender) :  node app/src/dev/titres-laques-2/serie.mjs [--reference <dossier d'un rendu de reference_c1.py>]
// Aucune dépendance. Rien de l'application n'importe ce dossier. serie.html est généré et non versionné (.gitignore).
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const ici = dirname(fileURLToPath(import.meta.url))
const rendus = join(ici, "rendus", "serie-c1")
const i = process.argv.indexOf("--reference")
const dRef = i > 0 ? resolve(process.argv[i + 1]) : join(ici, "rendus", "reference")
const lire = (f) => JSON.parse(readFileSync(f, "utf8"))
const uri = (f) => "data:image/webp;base64," + readFileSync(f).toString("base64")

const v = lire(join(rendus, "manifeste.json")).variantes[0]
const ref = existsSync(join(dRef, "manifeste.json")) ? lire(join(dRef, "manifeste.json")).variantes[0] : null
if (!ref) console.warn(`pas de référence dans ${dRef} : la colonne de comparaison sera vide`)
const mesures = existsSync(join(rendus, "mesures.json")) ? lire(join(rendus, "mesures.json")) : null

const normale = 1 / v.echelle || 0.5
const largeurMax = Math.max(...v.titres.map((t) => t.w)) / 2
const telephone = Math.min(1, 278 / largeurMax)
// boîte commune : même hauteur au-dessus et au-dessous de la ligne de base pour toutes les rangées (px à 2x)
const dessus = Math.max(...v.titres.map((t) => t.ligne_de_base))
const dessous = Math.max(...v.titres.map((t) => t.h - t.ligne_de_base))
const gauche = Math.max(...v.titres.map((t) => t.marges.gauche))

// la référence n'a pas de ligne de base dans son manifeste : on lui applique celle du titre de même nom (même image si le critère « référence » est tenu)
function boite(t, src, k, titre) {
  const f = k / 2, px = (n) => (n * f).toFixed(2) + "px"
  const large = Math.ceil(largeurMax * k) + 12
  return `<div class="boite" style="width:${large}px;height:${px(dessus + dessous)}"><i style="top:${px(dessus)}"></i>` +
    `<img src="${src}" alt="${titre}" style="left:${px(gauche - t.marges.gauche)};top:${px(dessus - t.ligne_de_base)};width:${px(t.w)};height:${px(t.h)}"></div>`
}
const images = Object.fromEntries(v.titres.map((t) => [t.slug, uri(join(rendus, `c1-${t.slug}-2x.webp`))]))
const imagesRef = Object.fromEntries((ref?.titres ?? []).map((t) => [t.slug, uri(join(dRef, `c1-${t.slug}-2x.webp`))]))
const bloc = (k) => v.titres.map((t) => {
  const r = ref?.titres.find((x) => x.slug === t.slug)
  const droite = r ? boite({ ...t, w: r.w, h: r.h }, imagesRef[t.slug], k, `référence ${t.texte}`) : `<div class="vide">pas dans la référence</div>`
  return `<tr><th>${t.texte}<small>${t.w} x ${t.h} à 2x, ${(t.webp["80"].octets / 1000).toFixed(1).replace(".", ",")} ko</small></th><td>${boite(t, images[t.slug], k, t.texte)}</td><td>${droite}</td></tr>`
}).join("\n")
// B3D-7bis : « Rosters » avant, correction retenue, autre essai (serie_c1.py les range dans « essais »)
const essais = v.essais ?? []
const NOMS = { origine: "avant : le « o » de la police", ovale: "boucle fermée", bec: "boucle fermée avec bec", noue: "boucle nouée" }
const rosters = v.titres.find((t) => t.slug === "rosters")
const trio = rosters?.forme_o ? [
  ["Avant", essais.find((e) => e.forme_o === "origine")], ["Correction recommandée", rosters], ...essais.filter((e) => e.forme_o !== "origine").map((e) => ["Autre essai", e]),
].filter(([, e]) => e).map(([titre, e]) => [`${titre}<small>${NOMS[e.forme_o] ?? e.forme_o}, ${(e.webp["80"].octets / 1000).toFixed(1).replace(".", ",")} ko</small>`, e, uri(join(rendus, `${e.fichier}.webp`))]) : []
const retouche = trio.length ? `<h2>Rosters : avant / correction recommandée / autre essai</h2>
<div class="defile"><table><thead><tr><th></th><th>Taille normale</th><th>Taille téléphone (même facteur)</th></tr></thead><tbody>
${trio.map(([titre, e, src]) => `<tr><th>${titre}</th><td>${boite(e, src, 1, "Rosters")}</td><td>${boite(e, src, telephone, "Rosters")}</td></tr>`).join("")}
</tbody></table></div>` : ""
const total = v.titres.reduce((s, t) => s + t.webp["80"].octets, 0)
const nb = (x) => String(x).replace(".", ",")
const resume = [
  `${v.titres.length} titres, ${nb((total / 1000).toFixed(1))} ko (10^3 octets) soit ${nb((total / 1024).toFixed(1))} Ko (1024) en WebP q80 ; ${nb(v.ppe)} px par em à 2x pour tous.`,
  mesures?.reference ? `Référence C1 : ${mesures.reference.identiques ? `${mesures.reference.titres} titres identiques fichier pour fichier` : "des fichiers diffèrent"}.` : "",
  mesures?.ligne_de_base ? `Ligne de base : écart maximal ${nb(mesures.ligne_de_base.ecart_max_lettres_communes)} px à 2x entre lettres identiques.` : "",
  mesures?.rejeu ? `Rejeu : ${mesures.rejeu.identique ? `${mesures.rejeu.fichiers} fichiers identiques (SHA-256)` : "différences"}.` : "",
].filter(Boolean).join(" ")

const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Titres C1 : la série (B3D-7)</title>
<style>
body{margin:0;padding:24px;background:#090914;color:#c9c7dc;font:14px/1.5 system-ui,sans-serif}
h1{font-size:18px}h2{font-size:15px;margin-top:32px}
.defile{overflow-x:auto}table{border-collapse:collapse}th,td{padding:4px 12px 4px 0;vertical-align:middle;text-align:left}
th{font-weight:500;white-space:nowrap}th small{display:block;color:#8582a0}thead th{color:#8582a0;font-size:12px}
.boite{position:relative}.boite img{position:absolute;max-width:none}.boite i{position:absolute;left:0;right:0;height:1px;background:#75dff5;opacity:.35;display:none}
body.lignes .boite i{display:block}.vide{color:#55536c;font-size:12px}
.tel{width:278px;border:1px solid #2a2845;border-radius:12px;padding:8px 12px}.tel .boite{width:auto!important}
</style></head><body>
<h1>Titres de pages, variante C1 : la série complète</h1>
<p>${resume}</p>
<p><label><input type="checkbox" onchange="document.body.classList.toggle('lignes',this.checked)"> montrer la ligne de base</label></p>
${retouche}
<h2>Taille normale (moitié de l'image à 2x)</h2>
<div class="defile"><table><thead><tr><th></th><th>B3D-7, série</th><th>Référence C1 (quatre titres déjà vus)</th></tr></thead><tbody>
${bloc(1)}
</tbody></table></div>
<h2>Aperçu téléphone : facteur commun ${nb(telephone.toFixed(3))} (le plus large tient dans 278 px)</h2>
<div class="tel">
${v.titres.map((t) => boite(t, images[t.slug], telephone, t.texte)).join("\n")}
</div>
</body></html>
`
writeFileSync(join(ici, "serie.html"), html)
console.log(`${join(ici, "serie.html")} : ${(html.length / 1024).toFixed(0)} Ko, facteur téléphone ${telephone.toFixed(3)}`)
