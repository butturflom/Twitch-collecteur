// Prototype B3D-1 : assemble comparaison.html, UN fichier autonome (images en data URL, police Inter en data URL, aucune requête réseau,
// ouvrable en file://). Lancer : node app/src/dev/bubble-titre/construire.mjs   (après le rendu Blender, voir bubble.py)
// Option : --comparer <dossier>  compare les empreintes SHA-256 de rendus/ avec celles d'un autre rejeu et l'écrit dans rendus/stabilite.json.
// Aucune dépendance. Rien de l'application n'importe ce dossier.
import { createHash } from "node:crypto"
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const ici = dirname(fileURLToPath(import.meta.url))
const rendus = join(ici, "rendus")
const sha = (f) => createHash("sha256").update(readFileSync(f)).digest("hex")
const fichiers = () => readdirSync(rendus).filter((f) => /\.(webp|png)$/.test(f)).sort()

// ---- comparaison de deux rejeux (critère « stabilité »)
const ic = process.argv.indexOf("--comparer")
if (ic > 0) {
  const autre = process.argv[ic + 1]
  const lignes = fichiers().map((f) => ({ f, a: sha(join(rendus, f)), b: existsSync(join(autre, f)) ? sha(join(autre, f)) : null }))
  const identiques = lignes.every((l) => l.a === l.b)
  writeFileSync(join(rendus, "stabilite.json"), JSON.stringify({ identiques, fichiers: lignes.length, differents: lignes.filter((l) => l.a !== l.b).map((l) => l.f) }, null, 1))
  console.log(identiques ? `rejeu identique : ${lignes.length} fichiers, empreintes SHA-256 égales` : `DIFFÉRENCES : ${lignes.filter((l) => l.a !== l.b).map((l) => l.f).join(", ")}`)
}

const manif = JSON.parse(readFileSync(join(rendus, "manifeste.json"), "utf8"))
const q = String(manif.qualite)
const KO = 1024
const ko = (n) => (n / KO).toFixed(1).replace(".", ",") + " Ko"

// ---- images : WebP retenu, 2x et 1x
const images = {}
for (const t of manif.titres) for (const taille of ["2x", "1x"]) images[`${t.slug}-${taille}`] = "data:image/webp;base64," + readFileSync(join(rendus, `${t.slug}-${taille}.webp`)).toString("base64")
const police = "data:font/woff2;base64," + readFileSync(join(ici, "..", "..", "assets", "fonts", "inter-latin.woff2")).toString("base64")

// ---- empreintes
const empreintes = Object.fromEntries(fichiers().map((f) => [f, sha(join(rendus, f)).slice(0, 12)]))

// ---- mesures
const longs = manif.titres.map((t) => ({ t, o: t.tailles["2x"].webp[q].octets }))
const plusLong = longs.reduce((a, b) => (b.o > a.o ? b : a))
const total10 = { max: plusLong.o * 10, moyenne: Math.round((longs.reduce((s, x) => s + x.o, 0) / longs.length) * 10) }
const vue = manif.titres.find((t) => t.slug === "vue-densemble")
const stab = existsSync(join(rendus, "stabilite.json")) ? JSON.parse(readFileSync(join(rendus, "stabilite.json"), "utf8")) : null

// Verdicts mesurés par ce script (poids, stabilité) ; verdicts de jugement visuel écrits à la main après lecture des rendus et des
// captures (jugements.json, versionné avec ce dossier : voir LISEZMOI.md).
const jugements = existsSync(join(ici, "jugements.json")) ? JSON.parse(readFileSync(join(ici, "jugements.json"), "utf8")) : {}
const criteres = [
  { nom: "Poids : ≤ 40 Ko par titre à 2x (WebP)", verdict: manif.titres.every((t) => t.tailles["2x"].webp[q].octets <= 40 * KO) ? "GO" : "NO-GO",
    mesure: `« Vue d'ensemble » (le plus long) : <b>${ko(vue.tailles["2x"].webp[q].octets)}</b> en WebP q${q} (PNG ${ko(vue.tailles["2x"].png)}). Le plus lourd des trois : ${ko(plusLong.o)}. Dix titres : ${ko(total10.max)} au plus (borne : titres tous aussi longs), ${ko(total10.moyenne)} en moyenne ; la borne est de 400 Ko, soit environ 21 % du HTML unique de 1,88 Mo.` },
  { nom: "Stabilité : deux rejeux donnent les mêmes fichiers", verdict: stab ? (stab.identiques ? "GO" : "NO-GO") : "N/D",
    mesure: stab ? (stab.identiques ? `${stab.fichiers} fichiers (WebP et PNG, 1x et 2x) à l'empreinte SHA-256 identique après deux rejeux complets.` : `Fichiers différents : ${stab.differents.join(", ")}.`) : "Pas encore comparé (node construire.mjs --comparer <dossier d'un autre rejeu>)." },
  ...["nettete", "qualite", "contraste", "file"].map((k) => jugements[k]).filter(Boolean),
]

const limitePolice = manif.police === "inter.ttf"
  ? "Police : Inter 900 convertie depuis le fichier de l'application."
  : `Le rendu B utilise « ${manif.police} » (police système de repli), et non Inter 900 : Blender ne lit pas le woff2, et les modules fontTools et brotli, nécessaires pour le convertir en TTF, ne sont pas disponibles sur la machine (rien n'a été installé). Les lettres de B diffèrent donc de celles de A (chasse, dessin, crénage), et la comparaison de la largeur et du rythme du titre est faussée. L'échelle de B a été réglée pour que la hauteur des lettres égale celle d'Inter à 64 px, pas la largeur. Seuls comptent ici le volume, les reflets, l'ombre, le poids et la netteté.`

const gabarit = readFileSync(join(ici, "gabarit.html"), "utf8")
const marque = "/*__DONNEES__*/null"
if (!gabarit.includes(marque)) throw new Error("marque des données absente du gabarit")
// la taille du fichier est écrite dedans : deux passes (le nombre lui-même change à peine la taille)
const donnees = { manifeste: { ...manif, limitePolice, nivOmbre: manif.nivOmbre }, images, police, criteres, total10, empreintes, tailleFichier: 0 }
donnees.tailleFichier = Buffer.byteLength(gabarit.replace(marque, () => JSON.stringify(donnees)))
const html = gabarit.replace(marque, () => JSON.stringify(donnees))
const sortie = join(ici, "comparaison.html")
writeFileSync(sortie, html)
console.log(`écrit : ${sortie} (${ko(Buffer.byteLength(html))})`)
for (const c of criteres) console.log(`${c.verdict.padEnd(6)} ${c.nom}`)
