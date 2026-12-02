// Prototype B3D-3a : assemble comparaison.html, UN fichier autonome (images en data URL, police Inter de l'application en data URL,
// aucune requête réseau, ouvrable en file://). Lancer : node app/src/dev/bubble-alphabet/construire.mjs   (après le rendu Blender, voir bubble_alphabet.py)
// Option : --comparer <dossier>  compare les empreintes SHA-256 de rendus/ avec celles d'un autre rejeu et l'écrit dans rendus/stabilite.json.
// Aucune dépendance. Rien de l'application n'importe ce dossier.
import { createHash } from "node:crypto"
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const ici = dirname(fileURLToPath(import.meta.url))
const rendus = join(ici, "rendus")
const sha = (f) => createHash("sha256").update(readFileSync(f)).digest("hex")
const liste = (dir) => readdirSync(dir).filter((f) => /\.(webp|png)$/.test(f)).sort()
const fichiers = () => [
  ...liste(rendus).map((f) => f),
  ...(existsSync(join(rendus, "titres-b3d1")) ? liste(join(rendus, "titres-b3d1")).map((f) => join("titres-b3d1", f)) : []),
]

// ---- comparaison de deux rejeux (critère « rejeu »)
const ic = process.argv.indexOf("--comparer")
if (ic > 0) {
  const autre = process.argv[ic + 1]
  const lignes = fichiers().map((f) => ({ f, a: sha(join(rendus, f)), b: existsSync(join(autre, f)) ? sha(join(autre, f)) : null }))
  const identiques = lignes.every((l) => l.a === l.b)
  writeFileSync(join(rendus, "stabilite.json"), JSON.stringify({ identiques, fichiers: lignes.length, differents: lignes.filter((l) => l.a !== l.b).map((l) => l.f) }, null, 1))
  console.log(identiques ? `rejeu identique : ${lignes.length} fichiers, empreintes SHA-256 égales` : `DIFFÉRENCES : ${lignes.filter((l) => l.a !== l.b).map((l) => l.f).join(", ")}`)
}

const manif = JSON.parse(readFileSync(join(rendus, "manifeste.json"), "utf8"))
const KO = 1024
const ko = (n) => (n / KO).toFixed(1).replace(".", ",") + " Ko"
const b64 = (f) => "data:image/webp;base64," + readFileSync(f).toString("base64")

// ---- images des lettres : une par (piste, mot, rang)
const images = {}
for (const g of manif.glyphes) images[`${g.piste}-${g.mot}-${g.rang}`] = b64(join(rendus, `${g.piste}-${g.mot}-${g.rang}-${g.lettre}.webp`))
// titres entiers de B3D-1 (même pipeline que bubble-titre/bubble.py, police Segoe UI Black)
const dt = join(rendus, "titres-b3d1")
const titres = {}
if (existsSync(join(dt, "manifeste.json"))) {
  const tm = JSON.parse(readFileSync(join(dt, "manifeste.json"), "utf8"))
  for (const t of tm.titres) titres[t.texte] = { image: b64(join(dt, `${t.slug}-2x.webp`)), w: t.tailles["2x"].w, h: t.tailles["2x"].h, octets: t.tailles["2x"].webp[String(tm.qualite)].octets, police: tm.police }
}

// ---- poids : par glyphe unique (moyenne si le glyphe est rendu plusieurs fois, ex. « e »), total des 14, extrapolation à ~60
const stats = {}
for (const piste of Object.keys(manif.pistes)) {
  const par = {}
  for (const g of manif.glyphes.filter((x) => x.piste === piste)) (par[g.lettre] ||= []).push(g)
  const lettres = Object.keys(par)
  const detail = lettres.map((c) => ({
    lettre: c, rendus: par[c].length,
    webp: par[c].reduce((s, g) => s + g.webp, 0) / par[c].length, png: par[c].reduce((s, g) => s + g.png, 0) / par[c].length,
    w: par[c][0].w, h: par[c][0].h, secondes: par[c].reduce((s, g) => s + g.secondes, 0) / par[c].length,
  }))
  const total = detail.reduce((s, d) => s + d.webp, 0)
  const occ = manif.glyphes.filter((x) => x.piste === piste)
  stats[piste] = {
    detail, total14: total, moyenne: total / detail.length, extrap60: (total / detail.length) * 60,
    max: detail.reduce((a, b) => (b.webp > a.webp ? b : a)),
    occurrences: occ.length, totalOccurrences: occ.reduce((s, g) => s + g.webp, 0),
    secondesRendu: occ.reduce((s, g) => s + g.secondes, 0),
  }
}
const stab = existsSync(join(rendus, "stabilite.json")) ? JSON.parse(readFileSync(join(rendus, "stabilite.json"), "utf8")) : null
const empreintes = Object.fromEntries(fichiers().map((f) => [f.replace(/\\/g, "/"), sha(join(rendus, f)).slice(0, 12)]))

// ---- verdicts : poids et rejeu sont mesurés ici ; lisibilité, qualité « bulle », coût du dessin et avis sont des jugements écrits à la main
// après lecture des rendus (jugements.json, versionné avec ce dossier).
const jugements = existsSync(join(ici, "jugements.json")) ? JSON.parse(readFileSync(join(ici, "jugements.json"), "utf8")) : {}
const criteres = {}
for (const piste of Object.keys(manif.pistes)) {
  const s = stats[piste], j = jugements[piste] || {}
  criteres[piste] = [
    { nom: "Poids : ≤ 5 Ko par glyphe en moyenne (WebP 2x), ≈ 60 glyphes ≤ 300 Ko", verdict: s.moyenne <= 5 * KO && s.extrap60 <= 300 * KO ? "GO" : "NO-GO",
      mesure: `Moyenne <b>${ko(s.moyenne)}</b> par glyphe (14 glyphes : ${ko(s.total14)} ; le plus lourd « ${s.max.lettre} » ${ko(s.max.webp)}). Extrapolation à 60 glyphes : <b>${ko(s.extrap60)}</b> (borne 300 Ko). Les ${s.occurrences} rendus coloriés par position pèsent ${ko(s.totalOccurrences)}.` },
    { nom: "Rejeu : deux rejeux donnent des fichiers identiques", verdict: stab ? (stab.identiques ? "GO" : "NO-GO") : "N/D",
      mesure: stab ? (stab.identiques ? `${stab.fichiers} fichiers (WebP et PNG des deux pistes et des titres B3D-1) à l'empreinte SHA-256 identique après deux rejeux complets.` : `Fichiers différents : ${stab.differents.join(", ")}.`) : "Pas encore comparé (node construire.mjs --comparer <dossier d'un autre rejeu>)." },
    ...["lisibilite", "bulle", "cout"].map((k) => j[k]).filter(Boolean),
  ]
}

const gabarit = readFileSync(join(ici, "gabarit.html"), "utf8")
const marque = "/*__DONNEES__*/null"
if (!gabarit.includes(marque)) throw new Error("marque des données absente du gabarit")
const police = "data:font/woff2;base64," + readFileSync(join(ici, "..", "..", "assets", "fonts", "inter-latin.woff2")).toString("base64")
const sq = JSON.parse(readFileSync(join(ici, "squelettes.json"), "utf8"))
const echelleS = Number(/^ECHELLE_S = ([0-9.]+)/m.exec(readFileSync(join(ici, "bubble_alphabet.py"), "utf8"))[1])   // lue dans le script de rendu
const avancesS = Object.fromEntries(Object.entries(sq.glyphes).map(([c, g]) => [c, Math.round(g.advance * echelleS * 10000) / 10000]))
const donnees = { manifeste: manif, avancesS, echelleS, images, titres, police, stats, criteres, avis: jugements.avis || "", limites: jugements.limites || [], empreintes, tailleFichier: 0 }
donnees.tailleFichier = Buffer.byteLength(gabarit.replace(marque, () => JSON.stringify(donnees)))
const html = gabarit.replace(marque, () => JSON.stringify(donnees))
const sortie = join(ici, "comparaison.html")
writeFileSync(sortie, html)
console.log(`écrit : ${sortie} (${ko(Buffer.byteLength(html))})`)
for (const [p, cs] of Object.entries(criteres)) for (const c of cs) console.log(`${p} ${c.verdict.padEnd(6)} ${c.nom}`)
for (const [p, s] of Object.entries(stats)) console.log(`${p} : ${ko(s.moyenne)} par glyphe, 14 : ${ko(s.total14)}, 60 : ${ko(s.extrap60)}`)
