// Fenêtre « Partager cette vue » (Carte, Rosters, Comparateur) : une image PNG fabriquée dans la page, au format et au thème choisis,
// montrée avant tout téléchargement. Chaque page fournit sa composition (components/map/share-view.tsx, rosters/share-roster.ts,
// compare/share-versus.ts), dessinée sur la feuille commune (share-canvas.ts) ; la logique pure (garde-fous, textes) est dans
// lib/share-image.ts et lib/share-cards.ts.
import { useEffect, useRef, useState } from "react"
import { Dialog } from "radix-ui"
import { Ic } from "@/playful/icones"
import { SHARE_SIZES, type ShareFormat, type ShareTheme } from "@/lib/share-image"
import type { Made } from "./share-canvas"

const canCopy = () => typeof ClipboardItem !== "undefined" && !!navigator.clipboard?.write

/**
 * Fenêtre « Partager cette vue » : take() prend la vue au moment de l'ouverture (la page peut changer derrière), compose() fabrique
 * l'image, montrée avant tout téléchargement ; format paysage (1600 × 900) ou carré (1080 × 1080), dessinés en 2×. Thème de l'image :
 * sombre à chaque ouverture, clair au choix, sans lien avec celui de la page (D25-11).
 */
export function ShareDialog<T>({ open, onOpenChange, take, compose, takeError }: {
  open: boolean
  onOpenChange: (v: boolean) => void
  take: () => T | null
  compose: (snap: T, format: ShareFormat, now: Date, theme: ShareTheme) => Promise<Made>
  takeError: string
}) {
  const [snap, setSnap] = useState<{ v: T } | null>(null)
  const [format, setFormat] = useState<ShareFormat>("paysage")
  const [theme, setTheme] = useState<ShareTheme>("sombre")
  const [made, setMade] = useState<Made | null>(null)
  const [said, setSaid] = useState("")
  const when = useRef(new Date())
  const fn = useRef({ take, compose })
  fn.current = { take, compose }
  // pas de Dialog.Trigger (le bouton peut être une commande de la carte) : le focus revient à l'élément qui l'avait à l'ouverture
  const back = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!open) { setSnap(null); setMade(null); setSaid(""); setTheme("sombre"); return }
    back.current = document.activeElement as HTMLElement | null
    when.current = new Date()
    try { const v = fn.current.take(); setSnap(v == null ? null : { v }) } catch { setMade({ error: takeError }) }
  }, [open, takeError])
  useEffect(() => {
    if (!snap) return
    let live = true, url = ""
    setMade(null)
    fn.current.compose(snap.v, format, when.current, theme)
      .then((m) => { if ("url" in m) url = m.url; if (live) setMade(m); else if (url) URL.revokeObjectURL(url) })
      .catch(() => live && setMade({ error: "Le navigateur n’a pas pu fabriquer l’image." }))
    return () => { live = false; if (url) URL.revokeObjectURL(url) }
  }, [snap, format, theme])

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
  const themes = [["sombre", "Sombre", "lune"], ["clair", "Clair", "soleil"]] as const
  const apercu = !made ? <p role="status">Fabrication de l’image…</p>
    : "error" in made ? <p role="alert">{made.error}</p>
    : <img src={made.url} alt={`Aperçu de l’image : ${made.title}`} />
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="pi-voile" />
        <Dialog.Content data-share-dialog className="pi pi-fenetre pi-partage" onCloseAutoFocus={(e) => { if (back.current?.isConnected) { e.preventDefault(); back.current.focus() } }}>
          <Dialog.Title asChild><h2>Partager cette vue</h2></Dialog.Title>
          <div className="pi-fenetre-c">
            <Dialog.Description asChild><p>Une image fabriquée dans cette page, sans lien vers la base ni photo de profil. Relis-la avant de la publier.</p></Dialog.Description>
            <div className="pi-partage-choix">
              <div role="radiogroup" aria-label="Format de l’image" className="pi-seg">
                {formats.map(([k, nom]) => <button key={k} type="button" role="radio" aria-checked={format === k} onClick={() => setFormat(k)}>{nom}</button>)}
              </div>
              <div role="radiogroup" aria-label="Thème de l’image" className="pi-seg">
                {themes.map(([k, nom, icone]) => <button key={k} type="button" role="radio" aria-checked={theme === k} onClick={() => setTheme(k)}><Ic n={icone} />{nom}</button>)}
              </div>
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
}
