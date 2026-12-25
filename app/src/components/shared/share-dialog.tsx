// « Partager cette vue » (2.4.0 pour la Carte, 2.5.0 pour les Rosters et le Comparateur) : le socle commun des images PNG fabriquées
// dans la page. Canvas 2D en 2×, ciel Deep Space, cartouche (titre, sous-titre, mode de lecture), notes, signature « Overlap » et date,
// PNG nettoyé de toute métadonnée, fenêtre d'aperçu obligatoire avant le téléchargement. Aucune capture du DOM, aucune dépendance.
// Chaque page fournit sa composition (components/map/share-view.tsx, rosters/share-roster.ts, compare/share-versus.ts) ; la logique
// pure (garde-fous, textes) est dans lib/share-image.ts et lib/share-cards.ts.
import { useEffect, useRef, useState } from "react"
import { Dialog } from "radix-ui"
import { Check, Copy, Download, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Ic } from "@/playful/icones"
import { CIEL, ROLES } from "@/lib/jetons"
import { cleanPng, SHARE_SCALE, SHARE_SIZES, type ShareFormat } from "@/lib/share-image"

// encres et fond des images de partage : toujours sombres (lib/jetons.ts)
export const INK = ROLES.textPrimary, INK2 = ROLES.textSecondary, INK3 = ROLES.textMuted, CYAN = ROLES.actionPrimary, SPACE = ROLES.surfaceBase, AMBER = ROLES.statusWarning

export type Made = { url: string; blob: Blob; name: string; title: string; notes: string[] } | { error: string }
export type Font = (weight: number, px: number) => string

/** Lignes d'un texte coupé à la largeur max (au plus « max » lignes, la dernière terminée par « … » si besoin). */
export function wrap(x: CanvasRenderingContext2D, text: string, width: number, max = 3): string[] {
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

/** Texte tenu sur une ligne : la police rétrécit jusqu'à minPx, puis le texte est coupé par « … ». Renvoie [texte, taille]. */
export function fit(x: CanvasRenderingContext2D, f: Font, weight: number, text: string, width: number, px: number, minPx: number): [string, number] {
  x.font = f(weight, px)
  while (px > minPx && x.measureText(text).width > width) x.font = f(weight, --px)
  if (x.measureText(text).width <= width) return [text, px]
  let cut = text
  while (cut.length > 1 && x.measureText(`${cut}…`).width > width) cut = cut.slice(0, -1)
  return [`${cut.trimEnd()}…`, px]
}

/** Ciel : fond #080918 uni et étoiles tirées d'une graine fixe (la même image à chaque fois). Pas de nébuleuse en dégradé : son
 *  tramage gonflait le PNG à 3,8 Mo en 2× (moins de 1 Mo sans). */
export function sky(x: CanvasRenderingContext2D, w: number, h: number) {
  x.fillStyle = SPACE
  x.fillRect(0, 0, w, h)
  let seed = 11
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0, n = Math.round((w * h) / 5200); i < n; i++) {
    x.fillStyle = `rgba(${CIEL.etoileRgb},${(0.12 + rnd() * 0.45).toFixed(2)})`
    x.beginPath()
    x.arc(rnd() * w, rnd() * h, 0.35 + rnd() * 0.9, 0, Math.PI * 2)
    x.fill()
  }
}

export interface Sheet { c: HTMLCanvasElement; x: CanvasRenderingContext2D; f: Font; w: number; h: number; square: boolean; pad: number; inner: number }

/** Toile de l'image au format choisi, dessinée en 2× ; polices de la page chargées avant toute mesure. */
export async function startSheet(format: ShareFormat): Promise<Sheet> {
  const font = getComputedStyle(document.body).fontFamily || "Inter, ui-sans-serif, system-ui, sans-serif"
  await Promise.all(["400", "600", "700"].map((wt) => document.fonts?.load(`${wt} 20px ${font}`).catch(() => null)))
  const { w, h } = SHARE_SIZES[format], square = format === "carre"
  const c = document.createElement("canvas")
  c.width = w * SHARE_SCALE
  c.height = h * SHARE_SCALE
  const x = c.getContext("2d")!
  x.scale(SHARE_SCALE, SHARE_SCALE)
  const f: Font = (wt, px) => `${wt} ${px}px ${font}`
  const pad = square ? 48 : 56
  return { c, x, f, w, h, square, pad, inner: w - 2 * pad }
}

export interface Head { lines: [string, string, number][]; nTitle: number; top: number }

/** En-tête : titre (rétréci jusqu'à 28 px pour tenir sur une ligne, 2 lignes au plus), sous-titre, mode de lecture ; top : sous l'en-tête. */
export function measureHead(s: Sheet, t: { title: string; subtitle: string; method: string }): Head {
  const { x, f, square, pad, inner } = s
  let tpx = square ? 38 : 42
  x.font = f(700, tpx)
  while (tpx > 28 && x.measureText(t.title).width > inner) x.font = f(700, --tpx)
  const titleLines = wrap(x, t.title, inner, 2)
  x.font = f(500, 22)
  const subLines = wrap(x, t.subtitle, inner, 2)
  x.font = f(400, 16)
  const methodLines = wrap(x, t.method, inner, 3)
  let y = pad + tpx * 0.82
  const lines: [string, string, number][] = [] // [texte, police, ligne de base]
  for (const l of titleLines) { lines.push([l, f(700, tpx), y]); y += tpx * 1.15 }
  y += 4
  for (const l of subLines) { lines.push([l, f(500, 22), y]); y += 29 }
  y += 2
  for (const l of methodLines) { lines.push([l, f(400, 16), y]); y += 22 }
  return { lines, nTitle: titleLines.length, top: y + 6 }
}

export function drawHead(s: Sheet, head: Head) {
  const { x, pad } = s
  x.textAlign = "left"
  x.textBaseline = "alphabetic"
  head.lines.forEach(([t, ft, by], i) => { x.font = ft; x.fillStyle = i < head.nTitle ? INK : ft.startsWith("500") ? INK2 : INK3; x.fillText(t, pad, by) })
}

/** Lignes des notes (garde-fous) au pied de l'image. */
const noteLines = (s: Sheet, notes: string[]) => {
  s.x.font = s.f(400, 16)
  return notes.reduce((n, t) => n + wrap(s.x, t, s.inner, 2).length, 0)
}
/** Bas de la zone libre : au-dessus des notes, de la signature et de la date ; « reserve » lignes de notes en plus, gardées libres. */
export function footTop(s: Sheet, notes: string[], reserve = 0): number {
  return s.h - s.pad + 6 - 30 - 16 - (noteLines(s, notes) + reserve) * 22
}

/** Pied : notes, filet, signature « Overlap » et date de fabrication. */
export function drawFoot(s: Sheet, notes: string[], brand: string, stamp: string) {
  const { x, f, pad, inner, w, h } = s
  const brandBase = h - pad + 6
  x.textAlign = "left"
  x.textBaseline = "alphabetic"
  x.font = f(400, 16)
  x.fillStyle = INK2
  let ny = brandBase - 30 - 16 - (noteLines(s, notes) - 1) * 22
  x.font = f(400, 16)
  for (const n of notes) for (const l of wrap(x, n, inner, 2)) { x.fillText(l, pad, ny); ny += 22 }
  x.fillStyle = `rgba(${CIEL.etoileRgb},.12)`
  x.fillRect(pad, brandBase - 36, inner, 1)
  x.font = f(700, 28)
  x.fillStyle = INK
  x.fillText(brand, pad, brandBase)
  x.font = f(400, 16)
  x.fillStyle = INK3
  x.textAlign = "right"
  x.fillText(stamp, w - pad, brandBase)
}

/** Valeurs secrètes de cette installation et adresse de la page : aucune ne doit entrer dans l'image (lib/share-image.ts, unsafeText). */
export const forbiddenTexts = () => [...(window.shareForbidden?.() ?? []), location.href, decodeURI(location.pathname)]

export const UNSAFE_ERROR = "Image non fabriquée : un nom ou un texte ressemble à une adresse ou à un chemin. Rien n’a été dessiné."

/** PNG de la toile, sans aucune métadonnée. */
export async function finishPng(s: Sheet, name: string, title: string, notes: string[]): Promise<Made> {
  const raw = await new Promise<Blob | null>((ok) => s.c.toBlob(ok, "image/png"))
  if (!raw) return { error: "Le navigateur n’a pas pu fabriquer l’image." }
  const blob = new Blob([cleanPng(new Uint8Array(await raw.arrayBuffer())) as BlobPart], { type: "image/png" })
  return { url: URL.createObjectURL(blob), blob, name, title, notes }
}

const canCopy = () => typeof ClipboardItem !== "undefined" && !!navigator.clipboard?.write

/**
 * Fenêtre « Partager cette vue » : take() prend la vue au moment de l'ouverture (la page peut changer derrière), compose() fabrique
 * l'image, montrée avant tout téléchargement ; format paysage (1600 × 900) ou carré (1080 × 1080), dessinés en 2×.
 */
export function ShareDialog<T>({ open, onOpenChange, take, compose, takeError, pi }: {
  /** Habillage de la direction Playful Intelligence (playful/playful.css) ; la Carte garde le sien. */
  pi?: boolean
  open: boolean
  onOpenChange: (v: boolean) => void
  take: () => T | null
  compose: (snap: T, format: ShareFormat, now: Date) => Promise<Made>
  takeError: string
}) {
  const [snap, setSnap] = useState<{ v: T } | null>(null)
  const [format, setFormat] = useState<ShareFormat>("paysage")
  const [made, setMade] = useState<Made | null>(null)
  const [said, setSaid] = useState("")
  const when = useRef(new Date())
  const fn = useRef({ take, compose })
  fn.current = { take, compose }
  // pas de Dialog.Trigger (le bouton peut être une commande de la carte) : le focus revient à l'élément qui l'avait à l'ouverture
  const back = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!open) { setSnap(null); setMade(null); setSaid(""); return }
    back.current = document.activeElement as HTMLElement | null
    when.current = new Date()
    try { const v = fn.current.take(); setSnap(v == null ? null : { v }) } catch { setMade({ error: takeError }) }
  }, [open, takeError])
  useEffect(() => {
    if (!snap) return
    let live = true, url = ""
    setMade(null)
    fn.current.compose(snap.v, format, when.current)
      .then((m) => { if ("url" in m) url = m.url; if (live) setMade(m); else if (url) URL.revokeObjectURL(url) })
      .catch(() => live && setMade({ error: "Le navigateur n’a pas pu fabriquer l’image." }))
    return () => { live = false; if (url) URL.revokeObjectURL(url) }
  }, [snap, format])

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
  const formats = [["paysage", "Paysage 1600 × 900"], ["carre", "Carré 1080 × 1080"]] as const
  const apercu = !made ? <p role="status">Fabrication de l’image…</p>
    : "error" in made ? <p role="alert">{made.error}</p>
    : <img src={made.url} alt={`Aperçu de l’image : ${made.title}`} />
  if (pi) return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="pi-voile" />
        <Dialog.Content data-share-dialog className="pi pi-fenetre pi-partage" onCloseAutoFocus={(e) => { if (back.current?.isConnected) { e.preventDefault(); back.current.focus() } }}>
          <Dialog.Title asChild><h2>Partager cette vue</h2></Dialog.Title>
          <div className="pi-fenetre-c">
            <Dialog.Description asChild><p>Une image fabriquée dans cette page, sans lien vers la base ni photo de profil. Relis-la avant de la publier.</p></Dialog.Description>
            <div role="radiogroup" aria-label="Format de l’image" className="pi-seg">
              {formats.map(([k, nom]) => <button key={k} type="button" role="radio" aria-checked={format === k} onClick={() => setFormat(k)}>{nom}</button>)}
            </div>
            <div className="pi-apercu" style={{ aspectRatio: `${w} / ${h}` }}>{apercu}</div>
            {ok && <ul className="pi-note">{ok.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
          </div>
          <div className="pi-form-b">
            <p role="status" className="pi-note">{said}</p>
            {canCopy() && <button type="button" className="pi-btn pi-clair" disabled={!ok} onClick={copy}><Ic n="copier" />Copier l’image</button>}
            <button type="button" className="pi-btn pi-vif" disabled={!ok} onClick={download}><Ic n="telecharger" />Télécharger l’image</button>
          </div>
          <Dialog.Close className="pi-btn pi-clair pi-rond pi-x" aria-label="Fermer"><Ic n="croix" /></Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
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
