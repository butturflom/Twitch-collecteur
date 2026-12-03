// Prototype B3D-6 : assemble comparaison.html, UN fichier autonome (images en data URL, police Inter en data URL, aucune requête réseau, ouvrable en file://).
// Ordre : titres_laques_2.py et reference_c1.py (Blender), mesurer.py (Python de Blender), puis : node app/src/dev/titres-laques-2/construire.mjs
// Option : --comparer <dossier>  compare les empreintes SHA-256 des images de rendus/ (et rendus/reference/) avec celles d'un autre rejeu complet
// et l'écrit dans rendus/stabilite.json.
// Aucune dépendance. Rien de l'application n'importe ce dossier.
import { createHash } from "node:crypto"
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const ici = dirname(fileURLToPath(import.meta.url))
const rendus = join(ici, "rendus")
const lire = (f) => JSON.parse(readFileSync(f, "utf8"))
const sha = (f) => createHash("sha256").update(readFileSync(f)).digest("hex")
const images = (racine) => ["", "reference"].flatMap((d) => readdirSync(join(racine, d)).filter((f) => /-2x(-masque|-q\d+)?\.(webp|png)$/.test(f)).map((f) => (d ? `${d}/${f}` : f))).sort()

// ---- comparaison de deux rejeux (critère « rejeu »)
const ic = process.argv.indexOf("--comparer")
if (ic > 0) {
  const autre = process.argv[ic + 1]
  const lignes = images(rendus).map((f) => ({ f, a: sha(join(rendus, f)), b: existsSync(join(autre, f)) ? sha(join(autre, f)) : null }))
  const differents = lignes.filter((l) => l.a !== l.b).map((l) => l.f)
  writeFileSync(join(rendus, "stabilite.json"), JSON.stringify({ identiques: differents.length === 0, fichiers: lignes.length, differents }, null, 1))
  console.log(differents.length ? `DIFFÉRENCES : ${differents.join(", ")}` : `rejeu identique : ${lignes.length} fichiers, empreintes SHA-256 égales`)
}

const manif = lire(join(rendus, "manifeste.json"))
const ref = lire(join(rendus, "reference", "manifeste.json"))
const mesures = lire(join(rendus, "mesures.json"))
const conf = lire(join(ici, "titres.json"))
const jug = lire(join(ici, "jugements.json"))
const stab = existsSync(join(rendus, "stabilite.json")) ? lire(join(rendus, "stabilite.json")) : null
if (manif.apercu) throw new Error("rendus/ contient un aperçu basse qualité : relancer titres_laques_2.py sans TL_APERCU")

const KO = 1024
const ko = (n) => (n / KO).toFixed(1).replace(".", ",") + " Ko"
const nb = (x, d = 2) => x.toFixed(d).replace(".", ",")
const lot = conf.lot
const texte = Object.fromEntries(conf.serie.map((t) => [t.slug, t.texte]))
const uri = (f) => `data:image/${f.endsWith(".png") ? "png" : "webp"};base64,` + readFileSync(f).toString("base64")

// ---- variantes affichées : C1 de B3D-5 (référence rejouée), puis les propositions
const refC1 = ref.variantes.find((v) => v.id === "c1")
const variantes = [{ v: { ...refC1, nom: "C1 de B3D-5" }, dossier: join(rendus, "reference") }, ...manif.variantes.map((v) => ({ v, dossier: rendus }))].map(({ v, dossier }) => ({
  id: v.id, nom: v.nom, capitale: v.capitale ?? null, hauteur_x: v.hauteur_x ?? null,
  titres: Object.fromEntries(lot.map((slug) => { const t = v.titres.find((x) => x.slug === slug); if (!t) throw new Error(`titre absent : ${v.id} ${slug}`)
    return [slug, { ...t, lettres: undefined, src: uri(join(dossier, `${v.id}-${slug}-2x.webp`)), octets: t.webp["80"].octets, q70: t.webp["70"].octets, psnr: t.webp["80"].psnr }] })),
}))

// ---- poids : estimation de la série de 9 à partir des octets par mégapixel des quatre titres rendus, et des dimensions des cinq autres (aperçu de la série)
const estimation = Object.fromEntries(manif.variantes.map((v) => {
  const surface = (t) => t.w * t.h
  const par = (q) => { const rendus4 = v.titres.filter((t) => lot.includes(t.slug)); return rendus4.reduce((s, t) => s + t.webp[q].octets, 0) / rendus4.reduce((s, t) => s + surface(t), 0) }
  const total = (q) => conf.serie.reduce((s, { slug }) => { const t = v.titres.find((x) => x.slug === slug); if (t) return s + t.webp[q].octets; const [w, h] = jug.dimensions_serie[slug]; return s + par(q) * w * h }, 0)
  return [v.id, { q80: total("80"), q70: total("70"), max: Math.max(...v.titres.map((t) => t.webp["80"].octets)) }]
}))

// ---- critères mesurés
const M = mesures.titres
const moy = (id, k) => lot.reduce((s, slug) => s + M[id][slug][k], 0) / lot.length
const min = (id, k) => Math.min(...lot.map((slug) => M[id][slug][k]))
const auto = {
  face: Object.fromEntries(manif.variantes.map((v) => {
    const gains = lot.map((s) => M[v.id][s].face_moyenne / M.c1[s].face_moyenne)
    const clair = Math.min(...gains) >= 1.15, contraste = min(v.id, "contraste_zone_sombre") >= 3
    return [v.id, { verdict: clair && contraste ? "GO" : "NO-GO",
      mesure: `Luminance moyenne de la face plate : ${lot.map((s) => `${texte[s]} ${nb(M[v.id][s].face_moyenne)} contre ${nb(M.c1[s].face_moyenne)}`).join(" ; ")} (rapport ${nb(Math.min(...gains))} à ${nb(Math.max(...gains))} ; « nettement supérieure » lu comme au moins 1,15). Zone la plus sombre : ${nb(min(v.id, "face_zone_sombre"), 3)} contre ${nb(min("c1", "face_zone_sombre"), 3)}, contraste ${nb(min(v.id, "contraste_zone_sombre"))}:1 contre ${nb(min("c1", "contraste_zone_sombre"))}:1 sur #090914 (seuil 3:1 ${contraste ? "tenu" : "non tenu"}).` }]
  })),
  alignement: Object.fromEntries(manif.variantes.map((v) => {
    const a = mesures.alignement[v.id], e = a.ecart_max, ok = e.haut_e <= 1 && e.bas_e <= 1
    return [v.id, { verdict: ok ? "GO" : "NO-GO", mesure: `Lettre « e » des quatre titres, rapportée à la ligne de base du manifeste : écart maximal ${nb(e.haut_e)} px en haut et ${nb(e.bas_e)} px en bas à 2x (seuil 1 px). Hauteur de capitale commune : ${nb(v.capitale, 1)} px à 2x (même échelle ${nb(v.ppe, 1)} px par em).` }]
  })),
  poids: Object.fromEntries(manif.variantes.map((v) => {
    const e = estimation[v.id], ok = e.max <= 45 * KO && e.q80 <= 400 * KO
    return [v.id, { verdict: ok ? "GO" : "NO-GO", mesure: `${lot.map((s) => `${texte[s]} ${ko(v.titres.find((t) => t.slug === s).webp["80"].octets)}`).join(", ")} (WebP q80, seuil 45 Ko). Neuf titres estimés : ${ko(e.q80)} en q80 (seuil 400 Ko), ${ko(e.q70)} en q70.` }]
  })),
  rejeu: Object.fromEntries(manif.variantes.map((v) => [v.id, stab
    ? { verdict: stab.identiques ? "GO" : "NO-GO", mesure: stab.identiques ? `Deux rejeux complets (propositions et référence C1) : ${stab.fichiers} images à l'empreinte SHA-256 identique.` : `Fichiers différents : ${stab.differents.join(", ")}.` }
    : { verdict: "N/D", mesure: "Pas encore comparé (node construire.mjs --comparer <dossier d'un autre rejeu>)." }])),
}
const criteres = jug.criteres.map((c) => ({ nom: c.nom, par: c.par ?? auto[c.cle] }))

const police = "data:font/woff2;base64," + readFileSync(join(ici, "..", "..", "assets", "fonts", "inter-latin.woff2")).toString("base64")
const empreintes = Object.fromEntries(images(rendus).filter((f) => /-2x\.webp$/.test(f)).map((f) => [f, sha(join(rendus, f)).slice(0, 12)]))
const donnees = { lot, texte, variantes, mesures, estimation, criteres, avis: jug.avis, notes: jug.notes, police, empreintes, alignement: uri(join(rendus, "alignement.png")), tailleFichier: 0 }
const gabarit = readFileSync(join(ici, "gabarit.html"), "utf8")
const marque = "/*__DONNEES__*/null"
if (!gabarit.includes(marque)) throw new Error("marque des données absente du gabarit")
donnees.tailleFichier = Buffer.byteLength(gabarit.replace(marque, () => JSON.stringify(donnees)))
const html = gabarit.replace(marque, () => JSON.stringify(donnees))
const sortie = join(ici, "comparaison.html")
writeFileSync(sortie, html)
console.log(`écrit : ${sortie} (${ko(Buffer.byteLength(html))})`)
for (const c of criteres) console.log(`${c.nom}\n   ` + manif.variantes.map((v) => `${v.id}: ${c.par[v.id]?.verdict ?? "?"}`).join("  "))
for (const v of manif.variantes) console.log(`${v.id} neuf titres estimés : q80 ${ko(estimation[v.id].q80)}, q70 ${ko(estimation[v.id].q70)}`)
