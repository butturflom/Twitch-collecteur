// Prototype B3D-5 : assemble comparaison.html, UN fichier autonome (images en data URL, police Inter en data URL, aucune requête réseau,
// ouvrable en file://). Lancer : node app/src/dev/titres-laques-2/construire.mjs   (après le rendu Blender, voir titres_laques_2.py)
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
// Référence : le meilleur rendu de B3D-4 (V1, MV Boli ; worktree b3d-4, lecture seule). Absent : la page l'omet.
const REF_DIR = join(ici, "..", "..", "..", "..", "..", "b3d-4", "app", "src", "dev", "titres-laques", "rendus")
const REF_FICHIERS = { "vue-densemble": join(REF_DIR, "v1-vue-densemble-2x.webp"), "par-chaine": join(REF_DIR, "v1-par-chaine-2x.webp") }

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
const q = String(manif.qualite)
const KO = 1024
const ko = (n) => (n / KO).toFixed(1).replace(".", ",") + " Ko"

// ---- images : WebP retenu
const images = {}
for (const v of manif.variantes) for (const t of v.titres) images[`${v.id}-${t.slug}`] = "data:image/webp;base64," + readFileSync(join(rendus, `${v.id}-${t.slug}-2x.webp`)).toString("base64")
const refManif = existsSync(join(REF_DIR, "manifeste.json")) ? JSON.parse(readFileSync(join(REF_DIR, "manifeste.json"), "utf8")).variantes.find((v) => v.id === "v1") : null
const ref = Object.fromEntries(Object.entries(REF_FICHIERS).filter(([, f]) => existsSync(f)).map(([k, f]) => [k, { src: "data:image/webp;base64," + readFileSync(f).toString("base64"), octets: readFileSync(f).length, w: refManif?.titres.find((t) => t.slug === k)?.w ?? 0 }]))
const police = "data:font/woff2;base64," + readFileSync(join(ici, "..", "..", "assets", "fonts", "inter-latin.woff2")).toString("base64")
const empreintes = Object.fromEntries(fichiers().map((f) => [f, sha(join(rendus, f)).slice(0, 12)]))

// ---- contraste : couleur de face la plus sombre (Orbit Purple) contre le fond de l'application, formule WCAG 2.x
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] }
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }
const contraste = { orbit: ratio("#7045FF", "#090914"), nebula: ratio("#B65CFF", "#090914"), cyan: ratio("#75DFF5", "#090914") }

// ---- verdicts : poids et rejeu mesurés par ce script ; jugements visuels écrits à la main après lecture des rendus (jugements.json)
const jug = existsSync(join(ici, "jugements.json")) ? JSON.parse(readFileSync(join(ici, "jugements.json"), "utf8")) : { criteres: [], avis: {}, polices: [] }
const stab = existsSync(join(rendus, "stabilite.json")) ? JSON.parse(readFileSync(join(rendus, "stabilite.json"), "utf8")) : null
const mesures = {}
for (const v of manif.variantes) {
  const o = v.titres.map((t) => ({ slug: t.slug, o: t.webp[q].octets, p: t.png }))
  const max = Math.max(...o.map((x) => x.o)), moy = o.reduce((s, x) => s + x.o, 0) / o.length
  mesures[v.id] = { max, moy, dix: Math.round(moy * 10), dixMax: max * 10 }
}
const criteresAuto = [
  { cle: "poids", nom: "Poids : ≤ 60 Ko par titre à 2x (WebP)", par: Object.fromEntries(manif.variantes.map((v) => {
    const m = mesures[v.id], ok = m.max <= 60 * KO
    const lib = v.titres.map((t) => `${t.slug === "vue-densemble" ? "Vue d'ensemble" : "Par chaîne"} ${ko(t.webp[q].octets)}`).join(", ")
    return [v.id, { verdict: ok ? "GO" : "NO-GO", mesure: `${lib} (WebP q${q}). ${m.max > 40 * KO ? "Au-dessus de 40 Ko : voir qualités plus basses dans le tableau des poids. " : ""}Dix titres : ${ko(m.dix)} en moyenne, ${ko(m.dixMax)} au plus (cible ≤ 600 Ko).` }]
  })) },
  { cle: "rejeu", nom: "Rejeu : deux rejeux complets donnent les mêmes fichiers", par: Object.fromEntries(manif.variantes.map((v) => [v.id, stab
    ? { verdict: stab.identiques ? "GO" : "NO-GO", mesure: stab.identiques ? `${stab.fichiers} fichiers (WebP, PNG, qualités d'essai) à l'empreinte SHA-256 identique entre deux rejeux (A1 et A2 : deux rejeux complets de la commande sans argument ; B1 et C1 : deux rejeux de ces deux variantes seules, après le dernier réglage de l'espacement).` : `Fichiers différents : ${stab.differents.join(", ")}.` }
    : { verdict: "N/D", mesure: "Pas encore comparé (node construire.mjs --comparer <dossier d'un autre rejeu>)." }])) },
  { cle: "contraste", nom: "Contraste : grand texte ≥ 3:1 pour la couleur de face la plus sombre", par: Object.fromEntries(manif.variantes.map((v) => [v.id, {
    verdict: contraste.orbit >= 3 ? "GO" : "NO-GO",
    mesure: `Orbit Purple #7045FF contre #090914 : ${contraste.orbit.toFixed(2).replace(".", ",")}:1 (Nebula ${contraste.nebula.toFixed(1).replace(".", ",")}:1, Dream Cyan ${contraste.cyan.toFixed(1).replace(".", ",")}:1). Estimation sur la couleur de base : la laque réfléchit aussi de la lumière, qui éclaircit la face.` }])) },
]
const ordre = ["reflets", "graphique", "lisibilite", "poids", "net", "contraste", "rejeu", "file"]
const tous = [...criteresAuto, ...jug.criteres].sort((a, b) => ordre.indexOf(a.cle) - ordre.indexOf(b.cle))

const gabarit = readFileSync(join(ici, "gabarit.html"), "utf8")
const marque = "/*__DONNEES__*/null"
if (!gabarit.includes(marque)) throw new Error("marque des données absente du gabarit")
const donnees = { manifeste: manif, images, ref, police, criteres: tous, avis: jug.avis, polices: jug.polices, notes: jug.notes || {}, mesures, empreintes, tailleFichier: 0 }
donnees.tailleFichier = Buffer.byteLength(gabarit.replace(marque, () => JSON.stringify(donnees)))
const html = gabarit.replace(marque, () => JSON.stringify(donnees))
const sortie = join(ici, "comparaison.html")
writeFileSync(sortie, html)
console.log(`écrit : ${sortie} (${ko(Buffer.byteLength(html))})`)
for (const c of tous) console.log(`${c.nom}\n   ` + manif.variantes.map((v) => `${v.id}: ${c.par[v.id]?.verdict ?? "?"}`).join("  "))
