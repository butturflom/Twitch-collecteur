// « Partager cette vue » du Comparateur (2.5.0) : l'image « A face à B », composée sur le socle commun
// (components/shared/share-dialog.tsx). Textes, lignes choisies et garde-fous : lib/share-cards.ts (versusShare).
import { drawPlanet, planetColor } from "@/lib/planet"
import { initialOf, shareFileName, unsafeText, type ShareFormat } from "@/lib/share-image"
import { versusShare, versusTexts, type VersusShareIn } from "@/lib/share-cards"
import { AMBER, CYAN, drawFoot, drawHead, finishPng, fit, footTop, forbiddenTexts, INK, INK2, INK3, measureHead, sky, startSheet, UNSAFE_ERROR, wrap, type Made } from "@/components/shared/share-dialog"

export async function composeVersus(inp: VersusShareIn, format: ShareFormat, now: Date): Promise<Made> {
  const v0 = versusShare(inp, now)
  if (!v0 || unsafeText(versusTexts(v0), forbiddenTexts()) != null) return { error: UNSAFE_ERROR }
  const S = await startSheet(format)
  const { x, f, w, h, square, pad, inner } = S
  let v = v0
  const head = measureHead(S, v)
  // une ligne de notes réservée pour « N paires non montrées faute de place »
  const bottom = footTop(S, v.notes, 1)
  const top0 = head.top + 10
  // paysage : tableau à gauche, paires à droite ; carré : l'un sous l'autre
  const tw = square ? inner : Math.round(inner * 0.58)
  const n = v.cols.length
  const labelW = square ? 330 : 300, colW = (tw - labelW) / n
  // deux chaînes : planètes et valeurs plus grandes (« A face à B »)
  const duo = n <= 2
  const pr = duo ? 32 : n > 3 ? 18 : 22, headH = 2 * pr + 44, valPx = duo ? 26 : 20
  const rowH = duo ? (square ? 56 : 52) : square ? 40 : 44
  const tableH = headH + v.rows.length * rowH
  const px = square ? pad : pad + tw + 48, pw = square ? inner : inner - tw - 48
  const pairsTop0 = square ? top0 + tableH + 30 : top0
  const avail = bottom - pairsTop0
  x.font = f(600, 18)
  const titleLines = wrap(x, v.pairsTitle, pw, 2)
  const titleH = titleLines.length * 24 + 14
  const itemH = Math.max(44, Math.min(58, (avail - titleH) / Math.max(1, v.pairs.length)))
  const fits = Math.max(0, Math.floor((avail - titleH) / itemH))
  const pairs = v.pairs.slice(0, fits)
  const cut = v.pairs.length - pairs.length
  x.font = f(400, 17)
  const pairsH = titleH + (pairs.length ? pairs.length * itemH : wrap(x, v.pairsEmpty, pw, 2).length * 26)
  // contenu centré verticalement dans la place libre : en carré, le tableau et les paires ensemble ; en paysage, chaque colonne
  const free = bottom - top0
  const top = top0 + Math.max(0, (free - (square ? tableH + 30 + pairsH : tableH)) / 2)
  let py = square ? top + tableH + 30 : top0 + Math.max(0, (free - pairsH) / 2)
  if (cut) v = { ...v, notes: [...v.notes, `${cut} paire${cut > 1 ? "s" : ""} non montrée${cut > 1 ? "s" : ""} faute de place.`] }

  sky(x, w, h)
  x.textBaseline = "alphabetic"
  // en-têtes des colonnes : planète de couleur et nom
  v.cols.forEach((c, i) => {
    const cx = pad + labelW + colW * i + colW / 2
    drawPlanet(x, cx, top + pr, pr, planetColor(c.name, c.color), initialOf(c.name))
    x.textAlign = "center"
    const [name, npx] = fit(x, f, 700, c.name, colW - 10, 18, 12)
    x.font = f(700, npx); x.fillStyle = INK; x.fillText(name, cx, top + 2 * pr + 28)
  })
  // lignes : libellé de l'écran, valeur de chaque chaîne ; la meilleure en cyan et en gras, comme à l'écran
  v.rows.forEach((row, j) => {
    const ry = top + headH + j * rowH
    x.fillStyle = "rgba(230,232,245,.10)"; x.fillRect(pad, ry, tw, 1)
    x.textAlign = "left"
    const [lab, lpx] = fit(x, f, 400, row.label, labelW - 14, 17, 12)
    x.font = f(400, lpx); x.fillStyle = INK2; x.fillText(lab, pad, ry + rowH / 2 + 6)
    x.textAlign = "center"
    row.values.forEach((val, i) => {
      const best = row.best[i]
      x.font = f(best ? 700 : 500, valPx)
      x.fillStyle = val === "—" ? INK3 : best ? CYAN : INK2
      x.fillText(val, pad + labelW + colW * i + colW / 2, ry + rowH / 2 + valPx * 0.35)
    })
  })
  // paires : nom des deux chaînes, part (ou « moins de 10 », « chat partagé ») et ce qui la complète
  x.textAlign = "left"
  if (square) { x.fillStyle = "rgba(230,232,245,.10)"; x.fillRect(pad, py - 14, inner, 1) }
  x.font = f(600, 18); x.fillStyle = INK
  for (const l of titleLines) { py += 24; x.fillText(l, px, py) }
  py += 14
  if (!pairs.length) {
    x.font = f(400, 17); x.fillStyle = INK2
    for (const l of wrap(x, v.pairsEmpty, pw, 2)) { py += 26; x.fillText(l, px, py) }
  }
  for (const p of pairs) {
    const value = p.value
    x.font = f(700, 20)
    const vw = x.measureText(value).width
    const [names, npx] = fit(x, f, 600, `${p.a} · ${p.b}`, pw - vw - 20, 18, 12)
    x.textAlign = "left"; x.font = f(600, npx); x.fillStyle = INK; x.fillText(names, px, py + 22)
    x.textAlign = "right"; x.font = f(700, 20); x.fillStyle = p.kind === "ok" || p.kind === "fragile" ? INK : INK2; x.fillText(value, px + pw, py + 22)
    x.textAlign = "left"
    const [det, dpx] = fit(x, f, 400, p.detail, pw, 15, 12)
    x.font = f(400, dpx); x.fillStyle = p.kind === "fragile" ? AMBER : INK3; x.fillText(det, px, py + 42)
    py += itemH
  }
  drawHead(S, head)
  drawFoot(S, v.notes, v.brand, v.stamp)
  return finishPng(S, shareFileName(now, "versus"), v.title, v.notes)
}
