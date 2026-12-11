// « Partager cette vue » (2.4.0, D10-1 et D10-2) : une image PNG de ce que la Carte montre, fabriquée dans la page.
// Composée sur un canvas 2D à partir de la scène du moteur (api.scene) : planètes de couleur avec leur initiale (jamais de photo
// de profil), traits, noms, cartouche. Aucune capture du DOM, aucune dépendance. Aperçu obligatoire avant le téléchargement.
// Garde-fous dans lib/share-image.ts (liens sous 10, chat partagé, textes interdits, PNG sans métadonnée).
import { drawPlanet } from "@/lib/planet"
import type { MapApi } from "@/legacy/bridge"
import { CYAN, drawFoot, drawHead, finishPng, footTop, forbiddenTexts, INK, measureHead, ShareDialog as ShareView, sky, startSheet, UNSAFE_ERROR, type Made } from "@/components/shared/share-dialog"
import { layoutShare, pickShare, shareCopy, shareFileName, shareTexts, unsafeText, type MapScene, type ShareFormat } from "@/lib/share-image"

const LINK = [195, 204, 235]

/** Compose l'image : textes d'abord (ils fixent la place de la carte), garde-fous vérifiés avant tout dessin. */
async function compose(scene: MapScene, format: ShareFormat, now: Date): Promise<Made> {
  const S = await startSheet(format)
  const { x, f, w, h, square, pad, inner } = S
  const labelPx = square ? 18 : 19

  const sel = pickShare(scene)
  let copy = shareCopy(scene, sel, now)
  // en-tête : titre, sous-titre, mode de lecture ; pied : notes (garde-fous), une ligne réservée pour « N noms omis », signature et date
  const head = measureHead(S, copy)
  const top = head.top
  const bottom = footTop(S, copy.notes, 1)
  const area = { x: pad, y: top, w: inner, h: Math.max(120, bottom - top) }
  x.font = f(600, labelPx)
  const lay = layoutShare(scene, sel, area, (t, bold) => { x.font = f(bold ? 700 : 600, labelPx); return x.measureText(t).width }, labelPx)
  copy = shareCopy(scene, sel, now, lay.hidden)

  // garde-fou final : aucun texte de l'image ne contient d'adresse, de chemin, de clé ni de secret de cette installation
  if (unsafeText(shareTexts(copy, lay), forbiddenTexts()) != null) return { error: UNSAFE_ERROR }

  sky(x, w, h)
  // traits : liseré sombre puis trait clair, comme sur la carte ; chat partagé en pointillé, épaisseur fixe
  x.lineCap = "round"
  for (const l of lay.links) {
    const lw = l.shared ? 2.2 : 1.3 * (1 + 3.5 * l.w)
    const path = () => { x.beginPath(); x.moveTo(l.x1, l.y1); x.quadraticCurveTo(l.cx, l.cy, l.x2, l.y2) }
    x.setLineDash(l.shared ? [10, 8] : [])
    path(); x.strokeStyle = "rgba(2,2,2,.55)"; x.lineWidth = lw + 3; x.stroke()
    path(); x.strokeStyle = `rgba(${LINK.join(",")},${l.shared ? 0.85 : (0.5 + 0.3 * l.w).toFixed(2)})`; x.lineWidth = lw; x.stroke()
  }
  x.setLineDash([])
  // planètes : sphère à la couleur de la chaîne et son initiale ; hors ligne, éteintes
  for (const p of [...lay.planets].sort((a, b) => b.r - a.r)) {
    x.globalAlpha = p.live ? 1 : 0.55
    drawPlanet(x, p.x, p.y, p.r, p.color, p.r >= 12 ? p.letter : "")
  }
  x.globalAlpha = 1
  // noms : pilule sombre, texte clair (≥ 13:1), liseré cyan pour les chaînes au cœur de la mise en avant
  x.textAlign = "center"
  x.textBaseline = "middle"
  for (const l of lay.labels) {
    if (l.lead) { x.strokeStyle = "rgba(174,180,214,.75)"; x.lineWidth = 1; x.beginPath(); x.moveTo(l.lead[0], l.lead[1]); x.lineTo(l.lead[2], l.lead[3]); x.stroke() }
    x.beginPath()
    x.roundRect(l.x - l.w / 2, l.y - l.h / 2, l.w, l.h, l.h / 2)
    x.fillStyle = "rgba(8,9,24,.82)"
    x.fill()
    x.strokeStyle = l.core ? CYAN : "rgba(230,232,245,.14)"
    x.lineWidth = l.core ? 1.5 : 1
    x.stroke()
    x.fillStyle = INK
    x.font = f(l.bold ? 700 : 600, labelPx)
    x.fillText(l.text, l.x, l.y + 1)
  }
  // textes de l'en-tête et du pied
  drawHead(S, head)
  drawFoot(S, copy.notes, copy.brand, copy.stamp)
  return finishPng(S, shareFileName(now), copy.title, copy.notes)
}

/**
 * Fenêtre « Partager cette vue » de la Carte : la scène est prise au moment du clic (la carte continue de tourner derrière). Socle
 * commun (aperçu, formats, PNG sans métadonnée) : components/shared/share-dialog.tsx.
 */
export function ShareDialog({ api, open, onOpenChange, likely }: { api: MapApi | null; open: boolean; onOpenChange: (v: boolean) => void; /** 2.5.1 : paires au chat partagé probable */ likely?: string[] }) {
  const take = () => { const s = api?.scene(); return s ? { ...s, likely } : null }
  return <ShareView open={open} onOpenChange={onOpenChange} take={take} compose={compose} takeError="La carte n’a pas pu donner sa vue. Réessaie quand elle est affichée." />
}
