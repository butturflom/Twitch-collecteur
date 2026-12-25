// Ciel de la Carte (2.15.0, design/oads/REFERENCE-VISUELLE-C.md §4 octies, SUIVI.md D24-3) : un ciel de nuit violet, le même dans les deux
// thèmes. Les nappes de couleur sont un fond CSS (.pi-map-ciel, carte.css) ; ce canvas y pose des étoiles blanches et trois orbites
// autour de la planète repère, un décor sans mesure. Les étoiles suivent la vue du moteur (MapViewState) en parallaxe légère ; les
// orbites sont dans le plan de la galaxie : elles tournent avec le globe et suivent le zoom. Redessiné seulement quand la vue change ;
// jamais d'animation propre, donc rien à couper quand on demande moins de mouvement. Tirage à graine fixe : le ciel est toujours le même.
import { useEffect, useRef, type RefObject } from "react"
import type { MapViewState } from "@/legacy/bridge"
import { CIEL_CARTE } from "@/lib/jetons"

/** Nombres pseudo-aléatoires reproductibles (mulberry32). */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
/** Rotation d'un vecteur par un quaternion [w, x, y, z] (celui du globe de la carte). */
const qRot = (q: number[], v: number[]) => {
  const [w, x, y, z] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0])
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]
}

const r = rng(11)
/** Étoiles, en fractions du cadre : p, part du déplacement de la carte qu'elles suivent (parallaxe). */
const ETOILES = Array.from({ length: 150 }, () => ({ x: r(), y: r(), r: 0.5 + 1.25 * r() ** 2, p: 0.04 + 0.14 * r(), a: 0.35 + 0.65 * r() }))
/** Rayons des orbites de décor, en part du cadre (1 : le bord) ; les deux premières en pointillé. */
const ORBITES = [0.42, 0.68, 0.93]
/** Plan de la galaxie et perspective du moteur (legacy.js, renderMap : TILT et PERS) : les mêmes valeurs. */
const TILT = (16 * Math.PI) / 180, PERS = 0.3

const FLAT: MapViewState = { k: 1, tx: 0, ty: 0, rot: 0, q: [1, 0, 0, 0] }
const modulo = (a: number, n: number) => ((a % n) + n) % n

export function Galaxy({ view }: { view?: RefObject<MapViewState | null> }) {
  const wrap = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = wrap.current, c = cv.current, ctx = c?.getContext("2d")
    if (!el || !c || !ctx) return
    let W = 0, H = 0, dpr = 1, lastKey = "", raf = 0

    const draw = (v: MapViewState) => {
      if (!W || !H) return
      const CX = W / 2, CY = H / 2, fwd = qRot(v.q, [0, 0, 1]), U = Math.min(W, H) * 0.9
      const dx = v.tx + v.k * CX - CX - fwd[0] * U - v.rot * 40, dy = v.ty + v.k * CY - CY - fwd[1] * U
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)
      ctx.fillStyle = CIEL_CARTE.etoile
      for (const s of ETOILES) {
        ctx.globalAlpha = s.a * 0.9
        ctx.beginPath()
        ctx.arc(modulo(s.x * W + dx * s.p, W), modulo(s.y * H + dy * s.p, H), s.r, 0, 2 * Math.PI)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      ctx.strokeStyle = CIEL_CARTE.orbite
      ctx.lineWidth = 1.5
      ctx.lineCap = "round"
      const co = Math.cos(v.rot), si = Math.sin(v.rot), X0 = v.tx + v.k * CX, Y0 = v.ty + v.k * CY
      ORBITES.forEach((R, i) => {
        ctx.setLineDash(i < 2 ? [2, 8] : [])
        ctx.beginPath()
        for (let j = 0; j <= 96; j++) {
          const t = (j / 96) * 2 * Math.PI, y = R * Math.sin(t), p = qRot(v.q, [R * Math.cos(t), y * Math.cos(TILT), y * Math.sin(TILT)]), f = v.k / (1 - PERS * p[2])
          const px = p[0] * CX * f, py = p[1] * CY * f
          ctx.lineTo(X0 + px * co - py * si, Y0 + px * si + py * co)
        }
        ctx.stroke()
      })
      ctx.setLineDash([])
    }
    const resize = () => {
      W = Math.round(el.clientWidth); H = Math.round(el.clientHeight); dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (!W || !H) return
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); lastKey = ""
    }
    // redessiné seulement quand la vue de la carte change (zoom, déplacement, rotation, globe) ; rien quand l'onglet est caché
    const frame = () => {
      raf = requestAnimationFrame(frame)
      const v = view?.current || FLAT, key = `${v.k}|${v.tx}|${v.ty}|${v.rot}|${v.q.join(",")}|${W}x${H}`
      if (key === lastKey) return
      lastKey = key
      draw(v)
    }
    resize(); draw(view?.current || FLAT)
    raf = requestAnimationFrame(frame)
    let t = 0
    const ro = new ResizeObserver(() => { clearTimeout(t); t = window.setTimeout(() => { resize(); draw(view?.current || FLAT) }, 60) })
    ro.observe(el)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); clearTimeout(t) }
  }, [view])

  return (
    <div ref={wrap} aria-hidden="true" className="pi-map-ciel">
      <canvas ref={cv} />
    </div>
  )
}
