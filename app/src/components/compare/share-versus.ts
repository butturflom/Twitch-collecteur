// « Partager cette vue » du Comparateur : l'image « A face à B », dessinée sur la feuille commune (components/shared/share-canvas.ts).
// Textes, lignes choisies et garde-fous : lib/share-cards.ts (versusShare).
import { shareFileName, unsafeText, type ShareFormat, type ShareTheme } from "@/lib/share-image"
import { versusShare, versusTexts, type VersusShare, type VersusShareIn } from "@/lib/share-cards"
import { feuille, finir, forbiddenTexts, UNSAFE_ERROR, type Feuille, type Made } from "@/components/shared/share-canvas"

type Paire = VersusShare["pairs"][number]
/** Hauteur minimale d'une paire. */
const PAIRE_MIN = 60

/** Une paire dans sa case : planètes, noms et précisions à gauche, valeur à droite, « chiffre fragile » dessous. */
async function paire(F: Feuille, p: Paire, coul: (c: string) => string, X: number, Y: number, W: number, H: number) {
  const { P } = F, ample = H >= 96, cy = Y + H / 2, r = ample ? 21 : 16, tx = X + (ample ? 90 : 70), fragile = p.kind === "fragile"
  await F.planete(p.b, coul(p.b), X + (ample ? 54 : 41), cy - (ample ? 12 : 8), r)
  await F.planete(p.a, coul(p.a), X + (ample ? 22 : 17), cy - (ample ? 12 : 8), r)
  const part = p.kind === "ok" || fragile
  const [v, vp] = F.ajuster(p.value, 800, W * (part ? 0.3 : 0.34), part ? (ample ? 46 : 36) : ample ? 26 : 20, 17, true)
  const vw = F.texte(v, X + W, cy + (fragile ? (ample ? 2 : 0) : ample ? 10 : 8), vp, { p: 800, coul: part ? P.chiffre : P.encre2, al: "right", titre: true })
  const pw = fragile ? F.pastille("chiffre fragile", X + W, cy + (ample ? 16 : 7), ample ? 28 : 23, ample ? 16 : 13.5, { fond: P.fragile, encre: P.fragileEncre, droite: true }) : 0
  const place = W - (tx - X) - Math.max(vw, pw) - 18
  const [n, px] = F.ajuster(`${p.a} · ${p.b}`, 700, place, ample ? 21 : 19, 14)
  // un fait par ligne ; dans une case basse, la version brève, dont la police rétrécit plutôt que d'être coupée
  const pas = ample ? 23 : 18, dp = ample ? 17 : Math.min(...p.brief.map((d) => F.ajuster(d, 500, place, 15, 12)[1]))
  F.police(500, dp)
  const details = (ample ? p.details : p.brief).flatMap((d) => F.lignes(d, place))
  let y = cy - ((details.length * pas + px) / 2) + px * 0.8
  F.texte(n, tx, y, px, { p: 700 })
  for (const d of details) F.texte(d, tx, (y += pas), dp, { coul: P.encre2 })
}

/** La même, en colonne (carré, trois paires). */
async function colonne(F: Feuille, p: Paire, coul: (c: string) => string, X: number, Y: number, W: number) {
  const { P } = F, part = p.kind === "ok" || p.kind === "fragile"
  await F.planete(p.b, coul(p.b), X + 44, Y + 24, 17)
  await F.planete(p.a, coul(p.a), X + 18, Y + 24, 17)
  const [v, vp] = F.ajuster(p.value, 800, W - 76, part ? 38 : 24, 17, true)
  F.texte(v, X + W, Y + (part ? 38 : 33), vp, { p: 800, coul: part ? P.chiffre : P.encre2, al: "right", titre: true })
  const [n, px] = F.ajuster(`${p.a} · ${p.b}`, 700, W, 19, 14)
  F.texte(n, X, Y + 72, px, { p: 700 })
  F.police(500, 15)
  const details = p.details.flatMap((d) => F.lignes(d, W))
  details.slice(0, 4).forEach((d, i) => F.texte(d, X, Y + 94 + i * 19, 15, { coul: P.encre2 }))
  if (p.kind === "fragile") F.pastille("chiffre fragile", X + W, Y + 47, 23, 13.5, { fond: P.fragile, encre: P.fragileEncre, droite: true })
}

export async function composeVersus(inp: VersusShareIn, format: ShareFormat, now: Date, theme: ShareTheme): Promise<Made> {
  let v = versusShare(inp, now)
  if (!v || unsafeText(versusTexts(v), forbiddenTexts()) != null) return { error: UNSAFE_ERROR }
  const F = await feuille(format, theme)
  const { x, P, carre, marge: X, large: W } = F
  const teintes = new Map(v.cols.map((c) => [c.name, c.color])), coul = (c: string) => teintes.get(c) ?? ""
  const tete = F.entete(v), y0 = tete.bas, n = v.cols.length, np = v.pairs.length
  // paysage : tableau à gauche, paires à droite ; carré : l'un sous l'autre, paires en colonnes
  const cols = !carre ? 1 : np === 3 ? 3 : Math.min(2, Math.max(1, np)), rangs = Math.max(1, Math.ceil(np / cols))
  const enTete = carre ? 56 : 92
  const mesures = (bas: number) => {
    const H = bas - y0, ph = !carre ? H : !np ? 110 : np === 3 ? 222 : enTete + 18 + rangs * (np > 2 ? PAIRE_MIN + 4 : 104)
    return { gh: carre ? H - ph - 20 : H, ph, tiennent: carre ? np : Math.max(1, Math.floor((H - enTete - 18) / PAIRE_MIN)) }
  }
  let pied = F.pied(v.notes, v.stamp), m = mesures(pied.haut)
  if (m.tiennent < np) {
    const cut = np - m.tiennent
    v = { ...v, pairs: v.pairs.slice(0, m.tiennent), notes: [...v.notes, `${cut} paire${cut > 1 ? "s" : ""} non montrée${cut > 1 ? "s" : ""} faute de place.`] }
    pied = F.pied(v.notes, v.stamp)
    m = mesures(pied.haut)
  }

  F.fond()
  tete.dessiner()
  // tableau : une planète par colonne sur la scène, puis une ligne par mesure, la meilleure valeur surlignée
  const gw = carre ? W : 960, gh = m.gh, sh = Math.min(carre ? 172 : 208, gh * 0.38), lab = carre ? 330 : 350, cw = (gw - lab - 16) / n
  F.carte(X, y0, gw, gh)
  x.save()
  F.cadre(X + 1, y0 + 1, gw - 2, gh - 2, 33)
  x.clip()
  x.fillStyle = F.lineaire(X, y0, gw, sh, 105, [[P.scene[0], 0.1], [P.scene[1], 0.62], [P.scene[2], 1]])
  x.fillRect(X, y0, gw, sh)
  F.lueur(X + lab + (gw - lab) / 2, y0 + sh * 0.45, gw * 0.36, sh * 0.9, [P.lumiere[0], P.lumiere[P.lumiere.length - 1]])
  await F.objet("nuage", X - 26, y0 + sh - 112, 150)
  if (sh > 130) await F.objet("etoile", X + 64, y0 + 22, 34)
  x.restore()
  F.police(600, 18)
  const regle = v.method ? F.lignes(v.method, lab - 150, 3) : []
  regle.forEach((l, i) => F.texte(l, X + 130, y0 + sh / 2 - (regle.length * 24) / 2 + 18 + i * 24, 18, { p: 600, coul: P.encre2 }))
  const pr = Math.min(carre ? 46 : 58, cw * 0.3, (sh - 52) / 2), cyP = y0 + Math.min(sh * 0.42, (sh - 44) / 2 + 3)
  for (const [i, c] of v.cols.entries()) {
    const a = X + lab + cw * (i + 0.5)
    await F.planete(c.name, c.color, a, cyP, pr, { anneau: true })
    const [t, px] = F.ajuster(c.name, 800, cw - 36, 22, 13)
    F.police(800, px)
    const l = F.largeur(t) + 30
    x.fillStyle = P.plaque
    F.cadre(a - l / 2, y0 + sh - 44, l, 36, 18)
    x.fill()
    x.strokeStyle = P.plaqueTrait
    x.lineWidth = 1.5
    x.stroke()
    F.texte(t, a, y0 + sh - 26 + px * 0.35, px, { p: 800, coul: P.plaqueEncre, al: "center" })
  }
  const rh = (gh - sh - 10) / v.rows.length
  // une seule taille pour tout le tableau : la plus grande qui tient dans la colonne la plus chargée
  const vp = Math.min(...v.rows.flatMap((r) => r.values.map((q) => F.ajuster(q, 800, cw - 42, Math.min(carre ? 27 : 33, rh * 0.56), 15, true)[1])))
  v.rows.forEach((row, j) => {
    const ry = y0 + sh + 5 + j * rh, cy = ry + rh / 2
    if (j) F.filet(X + 28, ry, gw - 56)
    // la précision entre parenthèses passe sous le libellé quand la ligne est assez haute
    const [, nom, precision] = row.label.match(/^(.+?) \((.+)\)$/) ?? [], deux = !!precision && rh >= 44
    const [l, lp] = F.ajuster(deux ? nom : row.label, 600, lab - 44, 21, 14)
    F.texte(l, X + 28, cy + (deux ? -2 : lp * 0.34), lp, { p: 600 })
    if (deux) F.texte(precision, X + 28, cy + 18, 16, { coul: P.encre2 })
    row.values.forEach((q, i) => {
      const a = X + lab + cw * (i + 0.5), gagne = row.best[i]
      F.police(800, vp, true)
      if (gagne) {
        const L = F.largeur(q) + 36, H = Math.min(vp + 16, rh - 6)
        x.fillStyle = P.gagnant
        F.cadre(a - L / 2, cy - H / 2, L, H, H / 2)
        x.fill()
      }
      F.texte(q, a, cy + vp * 0.34, vp, { p: gagne ? 800 : 700, coul: gagne ? P.gagnantEncre : P.encre2, al: "center", titre: true })
    })
  })
  // paires
  const px = carre ? X : X + gw + 24, py = carre ? y0 + gh + 20 : y0, pw = carre ? W : W - gw - 24
  F.carte(px, py, pw, m.ph)
  F.texte(v.pairsTitle, px + 28, py + (carre ? 38 : 46), carre ? 24 : 28, { p: 800, titre: true })
  if (carre) F.texte(v.pairsDetail, px + pw - 28, py + 38, 18, { p: 600, coul: P.encre2, al: "right" })
  else F.texte(v.pairsDetail, px + 28, py + 74, 18, { p: 600, coul: P.encre2 })
  const haut = py + enTete, bw = (pw - 56 - (cols - 1) * 36) / cols, bh = Math.min(carre ? 200 : 170, (m.ph - enTete - 14) / rangs)
  if (!np) F.paragraphe(v.pairsEmpty, px + 28, haut + 24, pw - 56, 19, 27)
  for (const [i, p] of v.pairs.entries()) {
    const c = i % cols, l = Math.floor(i / cols), a = px + 28 + c * (bw + 36), b = haut + l * bh
    if (c) F.filet(a - 18, b + 6, 1.5, bh - 14)
    if (l) F.filet(a, b, bw)
    if (carre && np === 3) await colonne(F, p, coul, a, b, bw)
    else await paire(F, p, coul, a, b, bw, bh)
  }
  await pied.dessiner()
  return finir(F, shareFileName(now, "versus"), v.title, v.notes)
}
