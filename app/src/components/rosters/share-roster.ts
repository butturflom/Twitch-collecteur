// « Partager cette vue » d'un roster (2.5.0) : l'image du Net Reach, composée sur le socle commun (components/shared/share-dialog.tsx).
// Textes et garde-fous : lib/share-cards.ts (rosterShare). Planètes de couleur avec leur initiale, jamais de photo de profil (D10-2).
import { drawPlanet, planetColor } from "@/lib/planet"
import { initialOf, shareFileName, unsafeText, type ShareFormat } from "@/lib/share-image"
import { rosterShare, rosterTexts, type RosterShareIn } from "@/lib/share-cards"
import { drawFoot, drawHead, finishPng, fit, footTop, forbiddenTexts, INK, INK2, INK3, measureHead, sky, startSheet, UNSAFE_ERROR, wrap, type Made } from "@/components/shared/share-dialog"

const CELL_W = 150, CELL_H = 124

export async function composeRoster(inp: RosterShareIn, format: ShareFormat, now: Date): Promise<Made> {
  const S = await startSheet(format)
  const { x, f, w, h, square, pad, inner } = S
  let r = rosterShare(inp, now)
  // garde-fou : le nom du roster est saisi par l'utilisateur ; un texte qui ressemble à une adresse ou un chemin bloque l'image
  if (unsafeText(rosterTexts(r), forbiddenTexts()) != null) return { error: UNSAFE_ERROR }

  const head = measureHead(S, r)
  // une ligne de notes réservée pour « N autres chaînes non dessinées faute de place »
  const bottom = footTop(S, r.notes, 1)
  const top = head.top + (square ? 8 : 14)
  // bloc du chiffre : à gauche en paysage, en haut en carré
  const bw = square ? inner : 560
  let y = top + (square ? 66 : 76)
  const block: (() => void)[] = []
  const bigPx = square ? 72 : 84
  const by = y
  block.push(() => { x.font = f(700, bigPx); x.fillStyle = INK; x.fillText(r.big, pad, by) })
  x.font = f(700, bigPx)
  const bigW = x.measureText(r.big).width
  // en carré, l'intitulé suit le chiffre sur la même ligne s'il tient
  x.font = f(500, 22)
  const side = square && bigW + 20 + x.measureText(r.bigLabel).width <= bw
  const ly = side ? by : (y += 36)
  block.push(() => { x.font = f(500, 22); x.fillStyle = INK2; x.fillText(r.bigLabel, side ? pad + bigW + 20 : pad, ly) })
  y += 14
  x.font = f(400, 16)
  for (const l of wrap(x, r.definition, bw, 3)) { const yy = (y += 22); block.push(() => { x.font = f(400, 16); x.fillStyle = INK3; x.fillText(l, pad, yy) }) }
  y += 12
  // faits : libellé à gauche, valeur à droite, filet entre les lignes ; en carré, deux colonnes
  const cols = square && r.facts.length > 1 ? 2 : 1, fw = cols === 2 ? (bw - 40) / 2 : bw
  r.facts.forEach((ft, i) => {
    const cx = pad + (i % cols) * (fw + 40), cy = y + Math.floor(i / cols) * 40
    block.push(() => {
      x.fillStyle = "rgba(230,232,245,.10)"; x.fillRect(cx, cy, fw, 1)
      x.font = f(700, 20); const vw = x.measureText(ft.value).width
      const [lab, lpx] = fit(x, f, 400, ft.label, fw - vw - 16, 17, 13)
      x.font = f(400, lpx); x.fillStyle = INK2; x.textAlign = "left"; x.fillText(lab, cx, cy + 27)
      x.font = f(700, 20); x.fillStyle = INK; x.textAlign = "right"; x.fillText(ft.value, cx + fw, cy + 27); x.textAlign = "left"
    })
  })
  y += Math.ceil(r.facts.length / cols) * 40
  // chaînes : grille de planètes (taille selon les viewers actifs), nom et viewers actifs dessous
  const gx = square ? pad : pad + bw + 56, gy = square ? y + 28 : top, gw = square ? inner : inner - bw - 56, gh = Math.max(CELL_H, bottom - gy)
  const ncMax = Math.max(1, Math.floor(gw / CELL_W)), nr = Math.max(1, Math.floor(gh / CELL_H))
  const all = r.chans, cap = ncMax * nr
  // grille équilibrée : 6 chaînes sur 5 colonnes possibles font 2 rangs de 3, pas 5 + 1
  const nc = all.length > cap ? ncMax : Math.max(1, Math.ceil(all.length / Math.max(1, Math.ceil(all.length / ncMax))))
  const shown = all.length > cap ? all.slice(0, cap) : all
  const hidden = all.length - shown.length
  if (hidden) r = rosterShare(inp, now, hidden)
  const used = Math.min(nc, shown.length), cw = Math.min(gw / nc, square ? gw / nc : 200)
  const max = Math.max(1, ...shown.map((c) => c.viewers))

  sky(x, w, h)
  x.textBaseline = "alphabetic"
  x.textAlign = "left"
  for (const d of block) d()
  // la grille est centrée verticalement dans sa zone (à droite du chiffre en paysage, dessous en carré)
  const rowsUsed = Math.ceil(shown.length / nc)
  const oy = gy + Math.max(0, (gh - rowsUsed * CELL_H) / 2)
  const ox = gx + (square ? 0 : Math.max(0, (gw - used * cw) / 2))
  shown.forEach((c, i) => {
    const cx = ox + (i % nc) * cw + cw / 2, cy = oy + Math.floor(i / nc) * CELL_H
    // taille selon les viewers actifs ; sous le seuil des 10, même taille pour toutes (les tailles trahiraient les effectifs)
    const pr = r.low ? 28 : 16 + 18 * Math.sqrt(c.viewers / max)
    drawPlanet(x, cx, cy + 36, pr, planetColor(c.name, c.color), initialOf(c.name))
    x.textAlign = "center"
    const [name, npx] = fit(x, f, 700, c.name, cw - 10, 17, 12)
    x.font = f(700, npx); x.fillStyle = INK; x.fillText(name, cx, cy + 36 + 34 + 22)
    if (c.value) { x.font = f(500, 15); x.fillStyle = INK2; x.fillText(c.value, cx, cy + 36 + 34 + 42) }
  })
  drawHead(S, head)
  drawFoot(S, r.notes, r.brand, r.stamp)
  return finishPng(S, shareFileName(now, "roster"), r.title, r.notes)
}
