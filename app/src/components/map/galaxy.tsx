// Fond de la Carte (2.1.2, D9-16, DESIGN.md §2 et §6) : l'espace profond de la charte, #080918, avec une nébuleuse indigo très
// subtile et un champ d'étoiles discret. Il remplace la galaxie violette en volume (nuées, poussière, milliers de grains
// redessinés huit fois par seconde) : la Carte garde un canvas, seule page qui y a droit, mais deux images peintes une fois.
// Le fond suit la vue du moteur (MapViewState) en parallaxe légère : le zoom, le déplacement et la rotation à plat le font
// glisser un peu (la nébuleuse moins que les étoiles), le globe le décale comme un ciel lointain. Redessiné seulement quand la
// vue change (deux drawImage) ; jamais d'animation propre, donc rien à couper quand on demande moins de mouvement.
// Tirages au sort à graine fixe : le ciel est toujours le même. Rien n'intercepte la souris.
import { useEffect, useRef, type RefObject } from "react"
import type { MapViewState } from "@/legacy/bridge"
import { CIEL } from "@/lib/jetons"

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
/** Les calques sont plus grands que le cadre : la parallaxe ne découvre jamais de bord. */
const OVER = 1.6

/** Nébuleuse : le fond #080918 et trois nappes très faibles (deux indigo, un voile cyan à peine perceptible). */
function paintNebula(w: number, h: number) {
  const c = document.createElement("canvas"), W = Math.round(w * OVER), H = Math.round(h * OVER), M = Math.max(W, H)
  c.width = W; c.height = H
  const g = c.getContext("2d")
  if (!g) return c
  g.fillStyle = CIEL.fond; g.fillRect(0, 0, W, H)
  const nappe = (x: number, y: number, r: number, rgb: string, a: number) => {
    const gr = g.createRadialGradient(x * W, y * H, 0, x * W, y * H, r * M)
    gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.5, `rgba(${rgb},${a * 0.45})`); gr.addColorStop(1, `rgba(${rgb},0)`)
    g.fillStyle = gr; g.fillRect(0, 0, W, H)
  }
  nappe(0.78, 0.22, 0.42, CIEL.nebuleuseIndigoRgb, 0.2)
  nappe(0.18, 0.82, 0.38, CIEL.nebuleuseIndigoRgb, 0.13)
  nappe(0.38, 0.32, 0.3, CIEL.nebuleuseCyanRgb, 0.035)
  return c
}

/** Étoiles discrètes : petits points pâles (blanc bleuté, lavande, rares cyan), une étoile pour 5 000 px² environ. */
function paintStars(w: number, h: number, dpr: number) {
  const c = document.createElement("canvas"), W = Math.round(w * OVER * dpr), H = Math.round(h * OVER * dpr)
  c.width = W; c.height = H
  const g = c.getContext("2d")
  if (!g) return c
  const r = rng(11), n = Math.round((w * OVER * h * OVER) / 5000)
  for (let i = 0; i < n; i++) {
    const big = r() < 0.08, s = (big ? 1.6 : 0.9 + r() * 0.5) * dpr, k = r()
    g.globalAlpha = big ? 0.5 + r() * 0.25 : 0.15 + r() * 0.35
    g.fillStyle = k < 0.7 ? CIEL.etoile : k < 0.94 ? CIEL.etoileLavande : CIEL.etoileCyan
    g.beginPath(); g.arc(r() * W, r() * H, s / 2, 0, 2 * Math.PI); g.fill()
  }
  return c
}

const FLAT: MapViewState = { k: 1, tx: 0, ty: 0, rot: 0, q: [1, 0, 0, 0] }

export function Galaxy({ view }: { view?: RefObject<MapViewState | null> }) {
  const wrap = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = wrap.current, c = cv.current, ctx = c?.getContext("2d")
    if (!el || !c || !ctx) return
    let W = 0, H = 0, dpr = 1, neb: HTMLCanvasElement | null = null, stars: HTMLCanvasElement | null = null, lastKey = "", raf = 0

    // un calque, glissé de la part p du zoom et du déplacement de la carte (parallaxe), tourné avec elle, décalé par le globe
    const layer = (img: HTMLCanvasElement, v: MapViewState, p: number, scale: number) => {
      const CX = W / 2, CY = H / 2, k = Math.min(10, Math.max(0.3, v.k || 1)), kz = Math.pow(k, p)
      const lx = v.tx + k * CX - CX, ly = v.ty + k * CY - CY, fwd = qRot(v.q, [0, 0, 1]), U = Math.min(W, H) * 0.45
      ctx.save()
      ctx.translate(CX + lx * p - fwd[0] * U * p * 2, CY + ly * p - fwd[1] * U * p * 2); ctx.rotate(v.rot); ctx.scale(kz * scale, kz * scale)
      ctx.drawImage(img, -img.width / 2, -img.height / 2)
      ctx.restore()
    }
    const draw = (v: MapViewState) => {
      if (!W || !H || !neb || !stars) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.fillStyle = CIEL.fond; ctx.fillRect(0, 0, W, H)
      layer(neb, v, 0.06, 1)
      layer(stars, v, 0.2, 1 / dpr)
    }
    const resize = () => {
      W = Math.round(el.clientWidth); H = Math.round(el.clientHeight); dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      if (!W || !H) return
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr)
      neb = paintNebula(W, H); stars = paintStars(W, H, dpr); lastKey = ""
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
    <div ref={wrap} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <canvas ref={cv} className="absolute inset-0 h-full w-full" />
    </div>
  )
}
