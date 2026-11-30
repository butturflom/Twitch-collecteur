// Calculateur WCAG 2.1 réel pour le Color & Contrast Lab de l'Art Lab.

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim()
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ]
}

function luminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = luminance(fgHex)
  const l2 = luminance(bgHex)
  const hi = Math.max(l1, l2)
  const lo = Math.min(l1, l2)
  return (hi + 0.05) / (lo + 0.05)
}

export function wcagBadge(ratio: number): { level: "AAA" | "AA" | "AA Large" | "Échec"; ok: boolean } {
  if (ratio >= 7) return { level: "AAA", ok: true }
  if (ratio >= 4.5) return { level: "AA", ok: true }
  if (ratio >= 3) return { level: "AA Large", ok: false }
  return { level: "Échec", ok: false }
}
