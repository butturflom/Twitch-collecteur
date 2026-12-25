// Rapports : CSV et PDF, sans bibliothèque ni script externe.
// Le PDF passe par l'impression du navigateur (« Enregistrer en PDF ») : le rapport est écrit dans une iframe cachée, isolée des styles
// de l'application, puis rangé en pages. Style et mise en pages : lib/rapport-papier.mjs, commun au rapport mensuel.
// 25/11/2026 : remplace html2pdf, qui était téléchargé depuis un CDN au moment de l'export (code tiers exécuté dans une
// page qui contient la clé Supabase, et export impossible hors ligne).
import { pct as formatPct } from "@/lib/format"
import { argile, relief } from "@/lib/argile.mjs"
import { planetColor, rgb } from "@/lib/planet"
import { composer, esc, feuille, rapport, type ChaineRapport } from "@/lib/rapport-papier.mjs"
import { jeuImages, LOGO } from "@/playful/images"
import { image } from "@/playful/planete"

export { esc }

/** Nombre au format français (espaces fines), pour les rapports. */
export const num = (n: number) => n.toLocaleString("fr-FR")
/** Pourcentage des rapports : une décimale au plus ; le formateur est celui de l'application (lib/format.ts), garde « jamais 100 % » comprise. */
export const pct = (x: number) => formatPct(x, "max1")

/** Nom de fichier sans caractères gênants : « Roster FPS / Agence A » → « roster-fps-agence-a ». */
export function slug(s: string): string {
  return (
    s
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "rapport"
  )
}

export const today = () => new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })
// date locale (toISOString donnerait la veille entre minuit et 1 h ou 2 h, heure de Paris)
const isoDay = () => new Date().toLocaleDateString("sv-SE")

/** Télécharge un fichier généré dans le navigateur. */
export function download(name: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }))
  const a = document.createElement("a")
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** CSV pour Excel en français : séparateur « ; », virgule décimale, BOM UTF-8 (accents), guillemets échappés. */
export function downloadCsv(base: string, rows: (string | number)[][]) {
  const cell = (v: string | number) => {
    const s = typeof v === "number" ? String(v).replace(".", ",") : String(v)
    return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
  }
  download(`${base}-${isoDay()}.csv`, "﻿" + rows.map((r) => r.map(cell).join(";")).join("\r\n"), "text/csv;charset=utf-8")
}

/** Les @font-face des rapports (Bricolage Grotesque et Manrope), recopiées de la page. */
function polices(): string {
  let out = ""
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList
    try {
      rules = sheet.cssRules
    } catch {
      continue // feuille d'une autre origine : illisible, et sans nos polices
    }
    for (const r of Array.from(rules)) if (r instanceof CSSFontFaceRule && /Bricolage|Manrope/.test(r.style.fontFamily)) out += r.cssText + "\n"
  }
  return out
}

/** Une chaîne telle que les rapports la dessinent : la planète de l'application, à sa couleur. */
export const enPapier = (nom: string, couleur?: string): ChaineRapport => ({ nom, couleur: rgb(planetColor(nom, couleur)), relief: relief(nom) })

/** Ouvre la boîte d'impression du navigateur sur un rapport (choisir « Enregistrer en PDF »). */
export async function printReport(title: string, contenu: Omit<Parameters<typeof rapport>[0], "date" | "images">): Promise<void> {
  const jeu = jeuImages(true) // papier blanc : les illustrations du thème clair, quel que soit celui de la page
  const frame = document.createElement("iframe")
  frame.setAttribute("aria-hidden", "true")
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden"
  document.body.appendChild(frame)
  const doc = frame.contentDocument!
  doc.open()
  doc.write(
    `<!doctype html><html lang="fr"><head><meta charset="utf-8"><base href="${esc(location.href)}"><title>${esc(title)}</title>` +
      `<style>${feuille(polices())}</style></head><body>${rapport({ ...contenu, date: today(), images: { ...jeu, logo: LOGO } })}</body></html>`
  )
  doc.close()
  const win = frame.contentWindow!
  try {
    const formes = await Promise.all([jeu.corps0, jeu.corps1, jeu.corps2].map(image))
    await Promise.all([doc.fonts.ready, ...Array.from(doc.images, (im) => im.decode().catch(() => {}))]) // sans ça, la première impression part sans elles
    composer(doc, formes, argile)
  } catch {
    /* mise en pages impossible : le rapport part d'un bloc, sans numéros de page */
  }
  const cleanup = () => setTimeout(() => frame.remove(), 500)
  win.addEventListener("afterprint", cleanup, { once: true })
  win.focus()
  win.print()
  setTimeout(() => frame.isConnected && frame.remove(), 60_000) // au cas où « afterprint » ne viendrait pas
}
