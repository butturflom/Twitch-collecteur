// Planète d'argile d'une chaîne : la figurine neutre (rendu 3D) teintée à sa couleur. Une seule recette pour les pages, la Carte, les
// images de partage (playful/planete.tsx) et les rapports, y compris le rapport mensuel (scripts/rapport-mensuel.mjs), qui lit ce fichier
// tel quel : d'où le JavaScript simple, sans import. Types : argile.d.mts.

export const hash = (s) => {
  let h = 2166136261
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return h >>> 0
}

/** Lequel des trois reliefs porte une chaîne. */
export const relief = (nom) => hash(nom.toLowerCase()) % 3

/** Peint la figurine en (0, 0) à sa taille. couleur : [r, v, b]. dessus : ce qui s'imprime sur l'argile avant la lumière (la photo de profil). */
export function argile(x, forme, couleur, dessus) {
  const n = forme.naturalWidth
  x.imageSmoothingQuality = "high"
  // la couleur de la chaîne multipliée par la lumière du rendu, un peu relevée
  x.fillStyle = `rgb(${couleur.map((k) => Math.min(255, k * 1.08 + 6)).join(",")})`
  x.fillRect(0, 0, n, n)
  if (dessus) dessus()
  x.globalCompositeOperation = "multiply"
  x.drawImage(forme, 0, 0)
  // reflet : un peu de la lumière du rendu par-dessus, pour que les couleurs foncées gardent leur relief
  x.globalCompositeOperation = "soft-light"
  x.globalAlpha = 0.35
  x.drawImage(forme, 0, 0)
  x.globalAlpha = 1
  x.globalCompositeOperation = "destination-in"
  x.drawImage(forme, 0, 0)
  x.globalCompositeOperation = "source-over"
}
