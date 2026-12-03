// Prototype R5 : assemble planetes-proto.html, UN fichier autonome (images en data URL, aucune requête réseau, ouvrable en file://).
// Lancer : node app/src/dev/planetes/construire.mjs   (après le rendu Blender, voir planetes.py)
// Aucune dépendance. Rien de l'application n'importe ce dossier.
import { readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const ici = dirname(fileURLToPath(import.meta.url))
const manif = JSON.parse(readFileSync(join(ici, "rendus", "manifeste.json"), "utf8"))
const images = {}
const poids = {}
for (const [pid, piste] of Object.entries(manif.pistes)) {
  let b64 = 0, bin = 0
  let uvBin = 0, uvB64 = 0, nUv = 0
  for (const m of piste.modeles) {
    const buf = readFileSync(join(ici, "rendus", m.fichier))
    const url = "data:image/png;base64," + buf.toString("base64")
    images[m.fichier] = url
    bin += buf.length; b64 += url.length
    if (m.uv) { // passe UV (photo collée) : comptée à part, elle s'ajoute à la piste
      const b = readFileSync(join(ici, "rendus", m.uv)), u = "data:image/png;base64," + b.toString("base64")
      images[m.uv] = u; uvBin += b.length; uvB64 += u.length; nUv++
    }
  }
  poids[pid] = { octets: bin, base64: b64, images: piste.modeles.length }
  if (nUv) poids[pid + "photo"] = { octets: bin + uvBin, base64: b64 + uvB64, images: piste.modeles.length + nUv, uv: { octets: uvBin, base64: uvB64, images: nUv } }
}
const gabarit = readFileSync(join(ici, "gabarit.html"), "utf8")
const marque = "/*__DONNEES__*/null"
if (!gabarit.includes(marque)) throw new Error("marque des données absente du gabarit")
// la taille du fichier est écrite dedans : deux passes (le nombre lui-même change à peine la taille)
const donnees = { manifeste: manif, images, poids, tailleFichier: 0 }
donnees.tailleFichier = Buffer.byteLength(gabarit.replace(marque, () => JSON.stringify(donnees)))
const html = gabarit.replace(marque, () => JSON.stringify(donnees))
const sortie = join(ici, "planetes-proto.html")
writeFileSync(sortie, html)
const ko = (n) => (n / 1024).toFixed(1) + " Ko"
for (const [pid, p] of Object.entries(poids)) console.log(`piste ${pid} : ${p.images} images, ${ko(p.octets)} binaire, ${ko(p.base64)} en base64`)
console.log(`écrit : ${sortie} (${ko(Buffer.byteLength(html))})`)
