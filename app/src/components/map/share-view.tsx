// « Partager cette vue » de la Carte (D10-1 et D10-2) : une image PNG de ce que la Carte montre, fabriquée dans la page à partir de la
// scène du moteur (api.scene) : planètes à la couleur de leur chaîne (jamais de photo de profil), traits, noms. Ciel de nuit dans les deux
// thèmes, comme à l'écran (D24-3) : en clair, il est dans un cadre. Garde-fous dans lib/share-image.ts (liens sous 10, chat partagé,
// textes interdits, PNG sans métadonnée) ; dessin commun aux images : components/shared/share-canvas.ts.
import { PARTAGE, PARTAGE_CIEL as CIEL } from "@/lib/jetons"
import { hasRing } from "@/lib/planet"
import type { MapApi } from "@/legacy/bridge"
import { ShareDialog as ShareView } from "@/components/shared/share-dialog"
import { feuille, finir, forbiddenTexts, UNSAFE_ERROR, type Feuille, type Made } from "@/components/shared/share-canvas"
import { initialOf, layoutShare, pickShare, shareCopy, shareFileName, shareTexts, unsafeText, type MapScene, type ShareFormat, type ShareSign, type ShareTheme } from "@/lib/share-image"

/** Le signe d'une ligne de la légende, centré dans une case de 44 px. */
async function signe(F: Feuille, s: ShareSign["sign"], X: number, Y: number) {
  const { x, P } = F, NEUTRE = CIEL.exemple
  if (s === "taille") { await F.planete("", NEUTRE, X + 12, Y, 14); await F.planete("", NEUTRE, X + 37, Y + 6, 7.5) }
  else if (s === "trait" || s === "partage") {
    x.lineCap = "round"
    x.strokeStyle = P.trait
    if (s === "partage") x.setLineDash([9, 8])
    for (const [dy, e] of s === "trait" ? [[-7, 2.5], [7, 7]] : [[0, 3]]) { x.lineWidth = e; x.beginPath(); x.moveTo(X + 3, Y + dy); x.lineTo(X + 41, Y + dy); x.stroke() }
    x.setLineDash([])
  } else if (s === "halo") {
    F.lueur(X + 22, Y, 26, 26, [[`rgba(${CIEL.halo},.95)`, 0], [`rgba(${CIEL.halo},.5)`, 0.62], [`rgba(${CIEL.halo},0)`, 1]])
    await F.planete("", NEUTRE, X + 22, Y, 12)
  } else await F.planete("", NEUTRE, X + 22, Y, 13, { anneau: s === "anneau", dort: s === "voile" })
}

/** Compose l'image : textes d'abord (ils fixent la place de la carte), garde-fous vérifiés avant tout dessin. */
export async function composeCarte(scene: MapScene, format: ShareFormat, now: Date, theme: ShareTheme): Promise<Made> {
  const F = await feuille(format, theme)
  const { x, P, carre, clair, marge: X, large: W, w, h } = F
  const sel = pickShare(scene), n = sel.planets.length
  let copy = shareCopy(scene, sel, now)
  // sur le ciel, les encres de nuit ; en clair, l'en-tête et le pied sont sur le fond clair
  const encre = clair ? P.encre : PARTAGE.sombre.encre, encre2 = clair ? P.encreFond : PARTAGE.sombre.encreFond
  const tete = F.entete(copy, { encre, encre2, puce: scene.live ? { point: CIEL.direct } : {} })

  // légende : colonne de gauche en paysage, bande sous la carte en carré (les deux premiers signes en entier, les autres en bref)
  const lg = carre ? W : 470, brefs = carre ? copy.legend.slice(2) : []
  const lignesDe = (t: string) => { F.police(500, 18); return F.lignes(t, lg - 124).length }
  const hauteurs = copy.legend.map((l) => 34 + lignesDe(l.text) * 24)
  const px = n <= 14 ? 23 : n <= 30 ? 20 : 18
  const mesurer = (t: string, star: boolean) => { F.police(800, px); return F.largeur(t) + 12 + (star ? px + 1 : 0) }

  const placer = () => {
    // pied : dans la colonne de la légende si les notes y tiennent, sinon sur toute la largeur
    const etroit = F.pied(copy.notes, copy.stamp, { W: lg, encre: encre2 })
    const colonne = !carre && etroit.haut >= h - 34 - 96 - 22
    const pied = colonne ? etroit : F.pied(copy.notes, copy.stamp, { encre: encre2 })
    const bande = brefs.length ? 146 : 104
    // zone de la carte ; en-tête plus large que la légende : elle passe dessous
    const haut = carre || tete.large > X + lg ? tete.bas : clair ? 112 : 96
    const zone = carre ? { x: X, y: tete.bas, w: W, h: pied.haut - tete.bas - bande - 14 }
      : { x: X + lg + 24, y: haut, w: W - lg - 24, h: (colonne ? h - 44 : pied.haut) - haut }
    const retrait = carre || clair ? 16 : 0
    const utile = { x: zone.x + retrait, y: zone.y + retrait, w: zone.w - 2 * retrait, h: zone.h - 2 * retrait }
    return { pied, bande, zone, lay: layoutShare(scene, sel, utile, mesurer, px) }
  }
  let p = placer()
  if (p.lay.hidden) { // la note qui le dit prend elle-même de la place : on replace
    copy = shareCopy(scene, sel, now, p.lay.hidden)
    p = placer()
    copy = shareCopy(scene, sel, now, p.lay.hidden)
    p.pied = F.pied(copy.notes, copy.stamp, { W: p.pied.large, encre: encre2 })
  }
  const { pied, bande, zone, lay } = p

  // garde-fou final : aucun texte de l'image ne contient d'adresse, de chemin, de clé ni de secret de cette installation
  if (unsafeText(shareTexts(copy, lay), forbiddenTexts()) != null) return { error: UNSAFE_ERROR }

  if (!clair) F.ciel(0, 0, w, h)
  else {
    F.fond()
    x.save()
    F.cadre(zone.x, zone.y, zone.w, zone.h, carre ? 34 : 40)
    x.clip()
    F.ciel(zone.x, zone.y, zone.w, zone.h)
    x.restore()
  }
  tete.dessiner()

  // orbites du ciel (décor)
  x.save()
  if (clair) { F.cadre(zone.x, zone.y, zone.w, zone.h, carre ? 34 : 40); x.clip() }
  x.strokeStyle = CIEL.orbite
  x.lineWidth = 1.4
  for (const [e, tirets] of [[0.3, []], [0.44, [3, 7]], [0.58, []]] as [number, number[]][]) {
    x.setLineDash(tirets)
    x.beginPath()
    x.ellipse(zone.x + zone.w / 2, zone.y + zone.h / 2, zone.w * e, zone.h * e * 0.86, 0, 0, 7)
    x.stroke()
  }
  x.restore()

  // traits : liseré de nuit puis trait clair, comme sur la carte ; chat partagé en pointillé, épaisseur fixe ; plus fins quand il y en a beaucoup
  const fin = n <= 14 ? 1 : n <= 30 ? 0.7 : 0.5
  x.lineCap = "round"
  for (const l of lay.links) {
    const e = l.shared ? 3 : (2.2 + 7 * l.w) * fin
    for (const [coul, ep, op] of [[CIEL.lienBord, e + 6 * fin, 0.8], [CIEL.lien, e, l.shared ? 0.95 : 0.62 + 0.38 * l.w]] as const) {
      x.setLineDash(l.shared ? [12, 10] : [])
      x.strokeStyle = coul
      x.globalAlpha = op
      x.lineWidth = ep
      x.beginPath()
      x.moveTo(l.x1, l.y1)
      x.quadraticCurveTo(l.cx, l.cy, l.x2, l.y2)
      x.stroke()
    }
  }
  x.setLineDash([])
  x.globalAlpha = 1

  for (const q of [...lay.planets].sort((a, b) => b.r - a.r)) {
    if (q.star) F.lueur(q.x, q.y, q.r * 1.75, q.r * 1.75, [[`rgba(${CIEL.halo},.75)`, 0.5], [`rgba(${CIEL.halo},.28)`, 0.72], [`rgba(${CIEL.halo},0)`, 1]])
    await F.planete(q.name, q.color, q.x, q.y, q.r, { nuit: true, anneau: q.ring, dort: !q.live })
    if (q.unnamed && q.r >= 10) {
      x.save()
      x.shadowColor = CIEL.initiale
      x.shadowBlur = 8
      F.texte(initialOf(q.name), q.x, q.y + q.r * 0.34, Math.round(q.r * 0.95), { p: 800, coul: CIEL.encre, al: "center", titre: true })
      x.restore()
    }
  }
  // noms : pastille de nuit ; liseré d'or pour les chaînes au cœur de la mise en avant, étoile devant celles qui en sont une
  for (const l of lay.labels) {
    if (l.lead) { x.strokeStyle = CIEL.attache; x.lineWidth = 1.2; x.beginPath(); x.moveTo(l.lead[0], l.lead[1]); x.lineTo(l.lead[2], l.lead[3]); x.stroke() }
    F.cadre(l.x - l.w / 2, l.y - l.h / 2, l.w, l.h, l.h / 2)
    x.fillStyle = CIEL.nom
    x.fill()
    x.strokeStyle = l.core ? CIEL.nomTraitChoisi : CIEL.nomTrait
    x.lineWidth = l.core ? 2 : 1.5
    x.stroke()
    const g = l.x - l.w / 2 + 15
    if (l.star) await F.objet("etoile", g - 4, l.y - px / 2 + 0.5, px - 1, true)
    F.texte(l.text, g + (l.star ? px + 1 : 0), l.y + px * 0.35, px, { p: 800, coul: CIEL.encre })
  }

  if (carre) {
    const ly = zone.y + zone.h + 14, k = [0, 330]
    F.carte(X, ly, W, bande, 26)
    for (const [i, l] of copy.legend.slice(0, 2).entries()) {
      const a = X + 24 + k[i], tx = a + 62, large = i ? X + W - 24 - tx : k[1] - 70
      F.police(500, 16)
      const texte = F.lignes(l.text, large, 2), y = ly + 52 - ((texte.length + 1) * 21) / 2 + 17
      await signe(F, l.sign, a, ly + 52)
      F.texte(l.title, tx, y, 19, { p: 800 })
      texte.forEach((t, j) => F.texte(t, tx, y + 23 + j * 20, 16, { coul: P.encre2 }))
    }
    if (brefs.length) {
      F.filet(X + 24, ly + 100, W - 48)
      let a = X + 24
      for (const l of brefs) {
        await signe(F, l.sign, a, ly + 123)
        const court = l.sign === "anneau" ? "le plus de viewers actifs" : l.sign === "halo" ? "étoile du groupe" : l.sign === "partage" ? "chat partagé" : "hors ligne"
        a += 52 + F.texte(court, a + 52, ly + 129, 16, { p: 600 }) + 30
      }
    }
  } else {
    // la légende se resserre si elle dépasse la place au-dessus du pied
    const somme = hauteurs.reduce((a, b) => a + b, 0), libre = pied.haut - tete.bas - 6 - 68
    const pas = Math.max(2, Math.min(20, (libre - somme) / copy.legend.length)), lh = 60 + somme + pas * copy.legend.length
    F.carte(X, tete.bas + 6, lg, lh, 30)
    F.texte("Lire la carte", X + 26, tete.bas + 46, 26, { p: 800, titre: true })
    let y = tete.bas + 68 - 8 + pas / 4
    for (const [i, l] of copy.legend.entries()) {
      await signe(F, l.sign, X + 28, y + hauteurs[i] / 2 + 4)
      F.texte(l.title, X + 96, y + 26, 20, { p: 800 })
      F.paragraphe(l.text, X + 96, y + 51, lg - 124, 18, 24)
      y += hauteurs[i] + pas
    }
  }
  await pied.dessiner()
  return finir(F, shareFileName(now), copy.title, copy.notes)
}

/**
 * Fenêtre « Partager cette vue » de la Carte : la scène est prise au moment du clic (la carte continue de tourner derrière). Fenêtre
 * commune (aperçu, format, thème, PNG sans métadonnée) : components/shared/share-dialog.tsx.
 */
export function ShareDialog({ api, open, onOpenChange, likely }: { api: MapApi | null; open: boolean; onOpenChange: (v: boolean) => void; /** 2.5.1 : paires au chat partagé probable */ likely?: string[] }) {
  const take = () => { const s = api?.scene(); return s ? { ...s, likely, rings: s.planets.map((p) => p.name).filter(hasRing) } : null }
  return <ShareView open={open} onOpenChange={onOpenChange} take={take} compose={composeCarte} takeError="La carte n’a pas pu donner sa vue. Réessaie quand elle est affichée." />
}
