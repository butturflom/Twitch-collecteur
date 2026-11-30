// Scène Soft 3D / Glossy en Three.js pur (même dépendance que intro.tsx, zéro paquet externe).
// Montre une planète centrale vernie, une capsule gel, un anneau orbital et des sphères douces éclairées en studio.
import { useEffect, useRef, useState } from "react"
import {
  AmbientLight,
  CapsuleGeometry,
  Color,
  DirectionalLight,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PointLight,
  Scene,
  SphereGeometry,
  TorusGeometry,
  WebGLRenderer,
} from "three"

export function Soft3DScene({ height = 300 }: { height?: number }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let renderer: WebGLRenderer
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" })
    } catch {
      setFallback(true)
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    host.appendChild(renderer.domElement)

    const scene = new Scene()
    const cam = new PerspectiveCamera(36, 1, 0.1, 100)
    cam.position.set(0, 0.4, 7.2)

    // Éclairage studio chaud + nébuleuse (pas de rendu métallique froid)
    scene.add(new AmbientLight(0xeeeaf6, 1.3))
    const key = new DirectionalLight(0xffffff, 2.4)
    key.position.set(4, 6, 5)
    scene.add(key)

    const fillPink = new PointLight(0xf17bd7, 8, 18)
    fillPink.position.set(-4, -1.5, 3)
    scene.add(fillPink)

    const rimCyan = new PointLight(0x75dff5, 7, 18)
    rimCyan.position.set(4.5, 2.2, -2)
    scene.add(rimCyan)

    const rig = new Group()
    scene.add(rig)

    const geoms: (SphereGeometry | TorusGeometry | CapsuleGeometry)[] = []
    const mats: MeshPhysicalMaterial[] = []

    // 1. Sphère centrale glossy gel (Orbit Purple)
    const coreG = new SphereGeometry(1.15, 48, 36)
    const coreM = new MeshPhysicalMaterial({
      color: new Color("#7045FF"),
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      reflectivity: 0.9,
    })
    geoms.push(coreG); mats.push(coreM)
    const core = new Mesh(coreG, coreM)
    rig.add(core)

    // 2. Anneau orbital incliné (Bubble Pink translucide)
    const ringG = new TorusGeometry(1.95, 0.09, 24, 96)
    const ringM = new MeshPhysicalMaterial({
      color: new Color("#F17BD7"),
      roughness: 0.18,
      metalness: 0.02,
      clearcoat: 0.95,
      clearcoatRoughness: 0.1,
    })
    geoms.push(ringG); mats.push(ringM)
    const ring = new Mesh(ringG, ringM)
    ring.rotation.set(1.15, 0.35, -0.25)
    rig.add(ring)

    // 3. Capsule Soft 3D (Dream Cyan)
    const capG = new CapsuleGeometry(0.32, 0.72, 16, 32)
    const capM = new MeshPhysicalMaterial({
      color: new Color("#75DFF5"),
      roughness: 0.16,
      metalness: 0.02,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    })
    geoms.push(capG); mats.push(capM)
    const cap = new Mesh(capG, capM)
    cap.position.set(-2.35, 0.55, 0.3)
    cap.rotation.set(0.4, 0.3, 0.65)
    rig.add(cap)

    // 4. Planète bonbon (Candy Coral) + satellite or (Stardust Gold)
    const sat1G = new SphereGeometry(0.46, 36, 24)
    const sat1M = new MeshPhysicalMaterial({
      color: new Color("#FF8DAD"),
      roughness: 0.15,
      clearcoat: 1,
      clearcoatRoughness: 0.07,
    })
    geoms.push(sat1G); mats.push(sat1M)
    const sat1 = new Mesh(sat1G, sat1M)
    sat1.position.set(2.3, -0.35, 0.4)
    rig.add(sat1)

    const sat2G = new SphereGeometry(0.26, 32, 20)
    const sat2M = new MeshPhysicalMaterial({
      color: new Color("#FFE08A"),
      roughness: 0.18,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    })
    geoms.push(sat2G); mats.push(sat2M)
    const sat2 = new Mesh(sat2G, sat2M)
    sat2.position.set(1.35, 1.32, -0.4)
    rig.add(sat2)

    const resize = () => {
      const w = Math.max(host.clientWidth, 1)
      const h = Math.max(host.clientHeight, 1)
      renderer.setSize(w, h)
      cam.aspect = w / h
      cam.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(host)

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const t = reduced ? 0 : (now - t0) / 1000
      rig.rotation.y = Math.sin(t * 0.45) * 0.25
      ring.rotation.z = -0.25 + t * 0.22
      cap.position.y = 0.55 + Math.sin(t * 1.1) * 0.16
      sat1.position.y = -0.35 + Math.cos(t * 0.95) * 0.14
      sat2.position.y = 1.32 + Math.sin(t * 1.4 + 1) * 0.12
      renderer.render(scene, cam)
      if (!reduced) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      geoms.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    }
  }, [])

  if (fallback) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-[#393348] bg-[#171426] text-xs text-[#C8C0DF]" style={{ height }}>
        WebGL indisponible — repli CSS Soft 3D actif ci-contre.
      </div>
    )
  }

  return (
    <div
      ref={hostRef}
      style={{ height }}
      className="relative w-full overflow-hidden rounded-2xl border border-[#393348] bg-[radial-gradient(circle_at_50%_40%,rgba(112,69,255,0.28),rgba(9,9,20,0.96))]"
    />
  )
}
