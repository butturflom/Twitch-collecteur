// « Partager cette vue » d'un roster : l'image du Net Reach, dessinée sur la feuille commune (components/shared/share-canvas.ts).
// Textes et garde-fous : lib/share-cards.ts (rosterShare). Planètes à la couleur des chaînes, jamais de photo de profil (D10-2).
import { shareFileName, unsafeText, type ShareFormat, type ShareTheme } from "@/lib/share-image"
import { rosterShare, rosterTexts, type RosterShareIn } from "@/lib/share-cards"
import { feuille, finir, forbiddenTexts, UNSAFE_ERROR, type Feuille, type Made } from "@/components/shared/share-canvas"

/** Hauteur minimale d'une ligne de chaîne, et nombre de lignes au-delà duquel la liste passe à deux colonnes en paysage. */
const LIGNE_MIN = 30, UNE_COLONNE = 7

/** Colonnes et lignes de la liste dans une zone de hauteur H : assez de colonnes pour tout montrer, au plus deux en paysage, trois en carré. */
function grille(n: number, H: number, carre: boolean) {
  const rangs = Math.max(1, Math.floor(H / LIGNE_MIN)), max = carre ? 3 : 2
  const cols = Math.min(max, Math.max(carre ? Math.min(2, n) : n > UNE_COLONNE ? 2 : 1, Math.ceil(n / rangs)))
  const montrees = Math.min(n, cols * rangs)
  return { cols, rangs: Math.ceil(montrees / cols), montrees }
}

/** Le chiffre du roster : Net Reach, sa définition et l'illustration ; la mise en page se resserre quand la hauteur manque. */
async function chiffre(F: Feuille, r: ReturnType<typeof rosterShare>, X: number, Y: number, W: number, H: number) {
  const { x, P, carre } = F
  const largeurIll = Math.min(carre ? 520 : 448, ((H - 4) * 1013) / 700)
  // la plus grande taille dont le chiffre, son intitulé et sa définition tiennent dans la carte
  const essais = carre ? [[108, 25, 18, 25], [84, 23, 17, 23], [68, 21, 16, 21]] : [[132, 28, 18, 25], [108, 26, 18, 24], [84, 24, 17, 22], [68, 22, 16, 20]]
  const place = W - largeurIll + (carre ? 0 : 6)
  let choix = essais[essais.length - 1], def: string[] = [], haut = 0
  for (const e of essais) {
    F.police(500, e[2])
    def = F.lignes(r.definition, place - 38 - 14)
    haut = e[0] * 0.8 + e[1] * 1.65 + e[2] * 1.15 + def.length * e[3]
    choix = e
    if (haut <= H - 44) break
  }
  const [grand, intitule, petit, pas] = choix
  F.carte(X, Y, W, H, 34, F.lineaire(X, Y, W, H, 105, [[P.scene[0], 0.26], [P.scene[1], 0.72], [P.scene[2], 1]]))
  x.save()
  F.cadre(X, Y, W, H, 34)
  x.clip()
  F.lueur(X + W * 0.76, Y + H * 0.4, W * 0.36, H * 0.62, P.lumiere)
  await F.objet("equipage", X + W - largeurIll, Y + (H - (largeurIll * 700) / 1013) / 2 + 4, largeurIll)
  x.restore()
  let y = Y + (H - haut) / 2 + grand * 0.74
  const [net, px] = F.ajuster(r.big, 800, place - (carre ? 34 : 26), grand, 48, true)
  F.texte(net, X + 34, y, px, { p: 800, coul: P.chiffre, titre: true })
  y += intitule * 1.65
  F.texte(r.bigLabel, X + 38, y, intitule, { p: 700 })
  y += petit * 1.15 + pas * 0.55
  for (const l of def) { F.texte(l, X + 38, y, petit, { coul: P.encre2 }); y += pas }
}

export async function composeRoster(inp: RosterShareIn, format: ShareFormat, now: Date, theme: ShareTheme): Promise<Made> {
  const F = await feuille(format, theme)
  const { x, P, carre, marge: X, large: W } = F
  let r = rosterShare(inp, now)
  // garde-fou : le nom du roster est saisi par l'utilisateur ; un texte qui ressemble à une adresse ou un chemin bloque l'image
  if (unsafeText(rosterTexts(r), forbiddenTexts()) != null) return { error: UNSAFE_ERROR }

  const tete = F.entete(r), y0 = tete.bas, n = r.chans.length
  // paysage : chiffre et faits à gauche, chaînes à droite ; carré : l'un sous l'autre, le chiffre moins haut si la liste est longue
  const gw = carre ? W : 868, titre = carre ? 0 : 58
  const mesures = (bas: number) => {
    const H = bas - y0, faits = !r.facts.length ? 0 : carre ? 128 : H < 460 ? 132 : 158
    const heros = carre ? Math.max(200, Math.min(!faits ? 560 : n <= 4 ? 420 : 292, H - (faits && faits + 20) - 20 - 24 - Math.min(8, Math.ceil(n / (n > 12 ? 3 : 2))) * (n > 6 ? LIGNE_MIN : n > 4 ? 56 : 90))) : H - (faits && faits + 22)
    const ly = carre ? y0 + heros + (faits && faits + 20) + 20 : y0, lh = bas - ly
    return { faits, heros, ly, lh, ...grille(n, lh - titre - 24, carre) }
  }
  let pied = F.pied(r.notes, r.stamp), m = mesures(pied.haut)
  if (m.montrees < n) { // la note qui le dit prend elle-même de la place : on remesure
    r = rosterShare(inp, now, n - m.montrees)
    pied = F.pied(r.notes, r.stamp)
    m = mesures(pied.haut)
    r = rosterShare(inp, now, n - m.montrees)
    pied = F.pied(r.notes, r.stamp)
  }

  F.fond()
  tete.dessiner()
  await chiffre(F, r, X, y0, gw, m.heros)

  const ecart = 20, fw = (gw - (r.facts.length - 1) * ecart) / Math.max(1, r.facts.length), fy = y0 + m.heros + (carre ? 20 : 22)
  r.facts.forEach((ft, i) => {
    const a = X + i * (fw + ecart)
    F.carte(a, fy, fw, m.faits, 26, P.tuile)
    const [l, p] = F.ajuster(ft.label, 700, fw - 40, 19, 15)
    F.texte(l, a + 22, fy + (m.faits > 140 ? 38 : 34), p, { p: 700 })
    const [d, q] = F.ajuster(ft.detail, 500, fw - 40, 16, 14)
    F.texte(d, a + 22, fy + (m.faits > 140 ? 62 : 56), q, { coul: P.encre2 })
    const [v, s] = F.ajuster(ft.value, 800, fw - 40, m.faits > 140 ? 56 : 46, 26, true)
    F.texte(v, a + 22, fy + m.faits - (m.faits > 140 ? 28 : 22), s, { p: 800, coul: P.chiffre, titre: true })
  })

  // chaînes : planète, nom, viewers actifs et barre ; sous le seuil des 10, rien qui trahisse les effectifs (ni valeur, ni barre, ni anneau)
  const lx = carre ? X : X + gw + 24, lw = carre ? W : W - gw - 24
  F.carte(lx, m.ly, lw, m.lh)
  if (titre) {
    F.texte("Les chaînes", lx + 28, m.ly + 46, 28, { p: 800, titre: true })
    if (!r.low) F.texte("viewers actifs", lx + lw - 28, m.ly + 44, 18, { p: 600, coul: P.encre2, al: "right" })
  }
  const bord = m.cols > 1 ? 14 : 0, cw = (lw - 2 * bord) / m.cols, rh = Math.min(120, (m.lh - titre - 24) / m.rangs), max = Math.max(1, ...r.chans.map((c) => c.viewers))
  const oy = m.ly + titre + 12 + (m.lh - titre - 24 - rh * m.rangs) / 2
  const epais = Math.round(Math.min(11, rh * 0.17)), chiffrePx = Math.round(Math.min(m.cols > 1 && !carre ? 21 : 24, rh * 0.52))
  const pr = Math.min(27, rh * 0.34), retrait = m.cols > 1 ? 14 : 28, debutNom = retrait + 2 * pr + (rh < 44 ? 14 : m.cols > 1 && !carre ? 18 : 22), finNom = cw - (m.cols > 1 ? 18 : 28)
  // une seule taille pour tous les noms : la plus grande qui laisse le plus long tenir à côté de sa valeur
  const montrees = r.chans.slice(0, m.montrees)
  const nom = Math.min(...montrees.map((c) => {
    F.police(800, chiffrePx, true)
    const vw = c.value ? F.largeur(c.value) + 12 : 0
    return F.ajuster(c.name, 700, finNom - debutNom - vw, chiffrePx - 1, 14)[1]
  }))
  for (const [i, c] of montrees.entries()) {
    const a = lx + bord + Math.floor(i / m.rangs) * cw, cy = oy + (i % m.rangs) * rh + rh / 2
    const tx = a + debutNom, fin = a + finNom
    await F.planete(c.name, c.color, a + retrait + pr, cy, pr, { anneau: !r.low && n > 3 && i < 3 })
    const base = r.low ? cy + nom * 0.35 : cy - (rh < 44 ? -nom * 0.1 : 3)
    const vw = c.value ? F.texte(c.value, fin, base, chiffrePx, { p: 800, coul: P.chiffre, al: "right", titre: true }) : 0
    const [t, px] = F.ajuster(c.name, 700, fin - tx - vw - 12, nom, nom)
    F.texte(t, tx, base, px, { p: 700 })
    if (r.low) continue
    const by = base + (rh < 44 ? 5 : 13), long = Math.max(epais, ((fin - tx) * c.viewers) / max)
    x.fillStyle = P.piste
    F.cadre(tx, by, fin - tx, epais, epais / 2)
    x.fill()
    x.fillStyle = F.lineaire(tx, by, long, epais, 180, P.barre)
    F.cadre(tx, by, long, epais, epais / 2)
    x.fill()
  }
  await pied.dessiner()
  return finir(F, shareFileName(now, "roster"), r.title, r.notes)
}
