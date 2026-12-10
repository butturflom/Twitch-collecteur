// « Partager cette vue » (2.4.0, D10-1 et D10-2) : une image PNG de ce que la Carte montre, fabriquée dans la page.
// Composée sur un canvas 2D à partir de la scène du moteur (api.scene) : planètes de couleur avec leur initiale (jamais de photo
// de profil), traits, noms, cartouche. Aucune capture du DOM, aucune dépendance. Aperçu obligatoire avant le téléchargement.
// Garde-fous dans lib/share-image.ts (liens sous 10, chat partagé, textes interdits, PNG sans métadonnée).
import { useEffect, useRef, useState } from "react"
import { Dialog } from "radix-ui"
import { Check, Copy, Download, X } from "lucide-react"
import { drawPlanet } from "@/lib/planet"
import { cn } from "@/lib/utils"
import type { MapApi } from "@/legacy/bridge"
import {
  cleanPng, layoutShare, pickShare, SHARE_SCALE, SHARE_SIZES, shareCopy, shareFileName, shareTexts, unsafeText,
  type MapScene, type ShareFormat,
} from "@/lib/share-image"

const INK = "#E6E8F5", INK2 = "#AEB4D6", INK3 = "#8189B3", CYAN = "#75DFF5", SPACE = "#080918", LINK = [195, 204, 235]

type Made = { url: string; blob: Blob; name: string; title: string; notes: string[] } | { error: string }

/** Lignes d'un texte coupé à la largeur max (au plus « max » lignes, la dernière terminée par « … » si besoin). */
function wrap(x: CanvasRenderingContext2D, text: string, width: number, max = 3): string[] {
  const words = text.split(" "), out: string[] = []
  let line = ""
  for (const w of words) {
    const t = line ? `${line} ${w}` : w
    if (x.measureText(t).width <= width || !line) line = t
    else { out.push(line); line = w }
  }
  if (line) out.push(line)
  if (out.length > max) {
    const last = out.slice(max - 1).join(" ")
    let cut = last
    while (cut.length > 1 && x.measureText(`${cut}…`).width > width) cut = cut.slice(0, -1)
    return [...out.slice(0, max - 1), `${cut.trimEnd()}…`]
  }
  return out
}

/** Ciel : fond #080918 uni et étoiles tirées d'une graine fixe (la même image à chaque fois). Pas de nébuleuse en dégradé : son
 *  tramage gonflait le PNG à 3,8 Mo en 2× (moins de 1 Mo sans). */
function sky(x: CanvasRenderingContext2D, w: number, h: number) {
  x.fillStyle = SPACE
  x.fillRect(0, 0, w, h)
  let seed = 11
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0, n = Math.round((w * h) / 5200); i < n; i++) {
    x.fillStyle = `rgba(230,232,245,${(0.12 + rnd() * 0.45).toFixed(2)})`
    x.beginPath()
    x.arc(rnd() * w, rnd() * h, 0.35 + rnd() * 0.9, 0, Math.PI * 2)
    x.fill()
  }
}

/** Compose l'image : textes d'abord (ils fixent la place de la carte), garde-fous vérifiés avant tout dessin. */
async function compose(scene: MapScene, format: ShareFormat, now: Date): Promise<Made> {
  const font = getComputedStyle(document.body).fontFamily || "Inter, ui-sans-serif, system-ui, sans-serif"
  await Promise.all(["400", "600", "700"].map((wt) => document.fonts?.load(`${wt} 20px ${font}`).catch(() => null)))
  const { w, h } = SHARE_SIZES[format], square = format === "carre"
  const c = document.createElement("canvas")
  c.width = w * SHARE_SCALE
  c.height = h * SHARE_SCALE
  const x = c.getContext("2d")!
  x.scale(SHARE_SCALE, SHARE_SCALE)
  const f = (wt: number, px: number) => `${wt} ${px}px ${font}`
  const pad = square ? 48 : 56, inner = w - 2 * pad, labelPx = square ? 18 : 19

  const sel = pickShare(scene)
  let copy = shareCopy(scene, sel, now)
  // en-tête : titre (rétréci jusqu'à 28 px pour tenir sur une ligne), sous-titre, mode de lecture
  let tpx = square ? 38 : 42
  x.font = f(700, tpx)
  while (tpx > 28 && x.measureText(copy.title).width > inner) x.font = f(700, --tpx)
  const titleLines = wrap(x, copy.title, inner, 2)
  x.font = f(500, 22)
  const subLines = wrap(x, copy.subtitle, inner, 2)
  x.font = f(400, 16)
  const methodLines = wrap(x, copy.method, inner, 3)
  let y = pad + tpx * 0.82
  const head: [string, string, number][] = [] // [texte, police, ligne de base]
  for (const l of titleLines) { head.push([l, f(700, tpx), y]); y += tpx * 1.15 }
  y += 4
  for (const l of subLines) { head.push([l, f(500, 22), y]); y += 29 }
  y += 2
  for (const l of methodLines) { head.push([l, f(400, 16), y]); y += 22 }
  const top = y + 6
  // pied : notes (garde-fous), puis la signature et la date ; une ligne réservée pour « N noms omis »
  const brandBase = h - pad + 6
  x.font = f(400, 16)
  const notesN = copy.notes.reduce((s, n) => s + wrap(x, n, inner, 2).length, 0) + 1
  const bottom = brandBase - 30 - 16 - notesN * 22
  const area = { x: pad, y: top, w: inner, h: Math.max(120, bottom - top) }
  x.font = f(600, labelPx)
  const lay = layoutShare(scene, sel, area, (t, bold) => { x.font = f(bold ? 700 : 600, labelPx); return x.measureText(t).width }, labelPx)
  copy = shareCopy(scene, sel, now, lay.hidden)

  // garde-fou final : aucun texte de l'image ne contient d'adresse, de chemin, de clé ni de secret de cette installation
  const forbidden = [...(window.shareForbidden?.() ?? []), location.href, decodeURI(location.pathname)]
  const bad = unsafeText(shareTexts(copy, lay), forbidden)
  if (bad != null) return { error: "Image non fabriquée : un nom ou un texte ressemble à une adresse ou à un chemin. Rien n’a été dessiné." }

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
  x.textAlign = "left"
  x.textBaseline = "alphabetic"
  head.forEach(([t, ft, by], i) => { x.font = ft; x.fillStyle = i < titleLines.length ? INK : ft.startsWith("500") ? INK2 : INK3; x.fillText(t, pad, by) })
  x.font = f(400, 16)
  x.fillStyle = INK2
  let ny = brandBase - 30 - 16 - (copy.notes.reduce((s, n) => s + wrap(x, n, inner, 2).length, 0) - 1) * 22
  for (const n of copy.notes) for (const l of wrap(x, n, inner, 2)) { x.fillText(l, pad, ny); ny += 22 }
  x.fillStyle = "rgba(230,232,245,.12)"
  x.fillRect(pad, brandBase - 36, inner, 1)
  x.font = f(700, 28)
  x.fillStyle = INK
  x.fillText(copy.brand, pad, brandBase)
  x.font = f(400, 16)
  x.fillStyle = INK3
  x.textAlign = "right"
  x.fillText(copy.stamp, w - pad, brandBase)

  const raw = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/png"))
  if (!raw) return { error: "Le navigateur n’a pas pu fabriquer l’image." }
  const blob = new Blob([cleanPng(new Uint8Array(await raw.arrayBuffer())) as BlobPart], { type: "image/png" })
  return { url: URL.createObjectURL(blob), blob, name: shareFileName(now), title: copy.title, notes: copy.notes }
}

const canCopy = () => typeof ClipboardItem !== "undefined" && !!navigator.clipboard?.write

/**
 * Fenêtre « Partager cette vue » : la scène est prise au moment du clic (la carte continue de tourner derrière), l'image est
 * fabriquée et montrée avant tout téléchargement ; format paysage (1600 × 900) ou carré (1080 × 1080), dessinés en 2×.
 */
export function ShareDialog({ api, open, onOpenChange }: { api: MapApi | null; open: boolean; onOpenChange: (v: boolean) => void }) {
  const [scene, setScene] = useState<MapScene | null>(null)
  const [format, setFormat] = useState<ShareFormat>("paysage")
  const [made, setMade] = useState<Made | null>(null)
  const [said, setSaid] = useState("")
  const when = useRef(new Date())
  // pas de Dialog.Trigger (le bouton est une commande de la carte) : le focus revient à l'élément qui l'avait à l'ouverture
  const back = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!open) { setScene(null); setMade(null); setSaid(""); return }
    back.current = document.activeElement as HTMLElement | null
    when.current = new Date()
    try { setScene(api?.scene() ?? null) } catch { setMade({ error: "La carte n’a pas pu donner sa vue. Réessaie quand elle est affichée." }) }
  }, [open, api])
  useEffect(() => {
    if (!scene) return
    let live = true, url = ""
    setMade(null)
    compose(scene, format, when.current)
      .then((m) => { if ("url" in m) url = m.url; if (live) setMade(m); else if (url) URL.revokeObjectURL(url) })
      .catch(() => live && setMade({ error: "Le navigateur n’a pas pu fabriquer l’image." }))
    return () => { live = false; if (url) URL.revokeObjectURL(url) }
  }, [scene, format])

  const ok = made && "url" in made ? made : null
  const download = () => {
    if (!ok) return
    const a = document.createElement("a")
    a.href = ok.url
    a.download = ok.name
    document.body.appendChild(a)
    a.click()
    a.remove()
    setSaid(`Image enregistrée : ${ok.name}`)
  }
  const copy = async () => {
    if (!ok) return
    try { await navigator.clipboard.write([new ClipboardItem({ "image/png": ok.blob })]); setSaid("Image copiée : colle-la où tu veux la publier.") }
    catch { setSaid("Copie refusée par le navigateur : télécharge l’image.") }
  }
  const { w, h } = SHARE_SIZES[format]
  const seg = "flex h-9 items-center rounded-lg px-3 text-[13px] font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-(--dream-cyan) focus-visible:outline-none max-[600px]:h-11 max-[600px]:flex-1 max-[600px]:justify-center"
  const btn = "inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-[13px] font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-(--dream-cyan) focus-visible:outline-none disabled:opacity-50 max-[600px]:h-12 max-[600px]:w-full"
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 animate-in fade-in-0 duration-150 motion-reduce:animate-none" />
        <Dialog.Content
          data-share-dialog
          onEscapeKeyDown={(e) => { e.preventDefault(); onOpenChange(false) }}
          onCloseAutoFocus={(e) => { if (back.current?.isConnected) { e.preventDefault(); back.current.focus() } }}
          className="map-glass fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-24px)] w-[min(820px,calc(100vw-24px))] -translate-x-1/2 -translate-y-1/2 flex-col gap-3 overflow-y-auto rounded-2xl bg-(--map-glass-solid) p-4 font-sans text-[13px] text-(--map-ink) outline-none max-[600px]:p-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="text-[15px] font-semibold text-white">Partager cette vue</Dialog.Title>
              <Dialog.Description className="mt-0.5 leading-relaxed text-(--map-ink-muted)">
                Une image fabriquée dans cette page, sans lien vers la base ni photo de profil. Relis-la avant de la publier.
              </Dialog.Description>
            </div>
            <Dialog.Close aria-label="Fermer (Échap)" className="-mt-1 -me-1 grid size-9 shrink-0 place-items-center rounded-lg text-(--map-ink-muted) transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-(--dream-cyan) focus-visible:outline-none max-[600px]:size-12">
              <X aria-hidden className="size-4" />
            </Dialog.Close>
          </div>
          <div role="radiogroup" aria-label="Format de l’image" className="flex gap-1 self-start rounded-xl bg-white/[.05] p-1 max-[600px]:self-stretch">
            {(["paysage", "carre"] as const).map((k) => (
              <button key={k} type="button" role="radio" aria-checked={format === k} onClick={() => setFormat(k)}
                className={cn(seg, format === k ? "bg-(--map-press) text-white ring-1 ring-(--map-press-edge)" : "text-(--map-ink-muted) hover:text-white")}>
                {k === "paysage" ? "Paysage 1600 × 900" : "Carré 1080 × 1080"}
              </button>
            ))}
          </div>
          <div className="grid place-items-center overflow-hidden rounded-xl border border-white/10 bg-[#080918]" style={{ aspectRatio: `${w} / ${h}`, maxHeight: "min(60dvh, 560px)" }}>
            {!made ? (
              <p role="status" className="text-(--map-ink-muted)">Fabrication de l’image…</p>
            ) : "error" in made ? (
              <p role="alert" className="max-w-md p-4 text-center leading-relaxed">{made.error}</p>
            ) : (
              <img src={made.url} alt={`Aperçu de l’image : ${made.title}`} className="h-full w-full object-contain" />
            )}
          </div>
          {ok && <ul className="list-disc space-y-0.5 ps-4 text-[12.5px] leading-relaxed text-(--map-ink-muted)">{ok.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
          <div className="flex flex-wrap items-center gap-2 max-[600px]:flex-col">
            <button type="button" disabled={!ok} onClick={download} className={cn(btn, "bg-(--dream-cyan) text-[#080918] hover:bg-white")}>
              <Download aria-hidden className="size-4" />Télécharger l’image
            </button>
            {canCopy() && (
              <button type="button" disabled={!ok} onClick={copy} className={cn(btn, "bg-white/[.08] text-white hover:bg-white/[.14]")}>
                <Copy aria-hidden className="size-4" />Copier l’image
              </button>
            )}
            <p role="status" aria-live="polite" className="flex min-h-5 items-center gap-1.5 text-[12.5px] text-(--map-ink-muted)">
              {said && <><Check aria-hidden className="size-3.5 text-(--dream-cyan)" />{said}</>}
            </p>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
