import { useState } from "react"
import { ChannelAvatar } from "@/components/channel-avatar"

type PlanetStyle = "r5" | "y2k-gloss" | "y2k-iridescent"

const SAMPLES = [
  { c: "antoinedaniel", color: "#7045FF", asleep: false },
  { c: "bagherajones", color: "#F17BD7", asleep: false },
  { c: "kamet0", color: "#75DFF5", asleep: false },
  { c: "etoiles", color: "#FFE08A", asleep: true },
]

/** Planète Y2K Soft 3D / Glossy en CSS/SVG pur (compatible file://, 0 dépendance, rapide à 100 planètes). */
function Y2kPlanet({
  c,
  color,
  size,
  variant,
  asleep,
}: {
  c: string
  color: string
  size: number
  variant: "y2k-gloss" | "y2k-iridescent"
  asleep?: boolean
}) {
  const initial = c[0]?.toUpperCase() ?? "?"
  const iridescent = variant === "y2k-iridescent"
  return (
    <span
      aria-hidden
      className="relative inline-grid shrink-0 place-items-center rounded-full select-none"
      style={{
        width: size,
        height: size,
        background: asleep
          ? "radial-gradient(circle at 32% 28%, #3c3852 0%, #1d1a2c 62%, #0e0c18 100%)"
          : `radial-gradient(circle at 32% 28%, color-mix(in srgb, ${color} 68%, #ffffff) 0%, ${color} 48%, color-mix(in srgb, ${color} 45%, #090914) 100%)`,
        boxShadow: asleep
          ? "inset 0 -2px 6px rgba(0,0,0,0.65)"
          : iridescent
            ? `0 0 ${Math.max(4, Math.round(size * 0.22))}px color-mix(in srgb, ${color} 42%, transparent), inset 0 0 0 1.5px rgba(117,223,245,0.45), inset 0 -3px 8px rgba(9,9,20,0.55)`
            : `0 0 ${Math.max(3, Math.round(size * 0.16))}px color-mix(in srgb, ${color} 34%, transparent), inset 0 -3px 8px rgba(9,9,20,0.55)`,
        filter: asleep ? "saturate(0.25) brightness(0.72)" : undefined,
      }}
    >
      {/* Reflet spéculaire glossy Y2K */}
      <span
        className="pointer-events-none absolute rounded-full bg-white/55"
        style={{
          top: "13%",
          left: "18%",
          width: "34%",
          height: "18%",
          transform: "rotate(-26deg)",
          filter: size >= 40 ? "blur(0.5px)" : undefined,
          opacity: asleep ? 0.2 : 0.65,
        }}
      />
      {/* Rim light bas droit */}
      {!asleep && (
        <span
          className="pointer-events-none absolute inset-[2px] rounded-full"
          style={{
            background: iridescent
              ? "linear-gradient(135deg, transparent 58%, rgba(241,123,215,0.45) 85%, rgba(117,223,245,0.55) 100%)"
              : "linear-gradient(135deg, transparent 64%, rgba(255,255,255,0.28) 100%)",
          }}
        />
      )}
      {size >= 20 && (
        <span
          className="relative font-sans font-bold text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]"
          style={{ fontSize: Math.max(10, Math.round(size * 0.4)) }}
        >
          {initial}
        </span>
      )}
    </span>
  )
}

function PlanetSample({
  style,
  c,
  color,
  size,
  asleep,
}: {
  style: PlanetStyle
  c: string
  color: string
  size: number
  asleep?: boolean
}) {
  if (style === "r5") return <ChannelAvatar c={c} color={color} size={size} asleep={asleep} />
  return <Y2kPlanet c={c} color={color} size={size} variant={style} asleep={asleep} />
}

export function D9PlanetProto() {
  const [selected, setSelected] = useState<PlanetStyle>("y2k-gloss")
  const [stress, setStress] = useState(false)

  return (
    <div className="min-h-screen bg-[#090914] px-6 py-10 text-[#F7F5FC]">
      <div className="mx-auto max-w-5xl space-y-10">
        <div className="space-y-2 border-b border-white/10 pb-6">
          <p className="font-mono text-xs text-[#75DFF5]">PROTOTYPE ISOLÉ · D9 PLANÈTE Y2K</p>
          <h1 className="text-2xl font-semibold">Planètes actuelles (R5) vs pistes Y2K Soft 3D</h1>
          <p className="max-w-2xl text-sm text-zinc-400">
            Critères : lisible à 22 px, compatible <code className="text-zinc-200">file://</code>, fluide avec 100 planètes,
            et rendu « hors ligne endormie » clair.
          </p>
        </div>

        {/* Comparaison des 3 pistes */}
        <div className="grid gap-4 md:grid-cols-3">
          {(
            [
              ["r5", "R5 · Actuel (Blender facetté)", "Planète Blender à facettes + photo/initiale."],
              ["y2k-gloss", "Y1 · Soft 3D Glossy", "Sphère lisse, gel plastique et reflet spéculaire net."],
              ["y2k-iridescent", "Y2 · Y2K Irisée", "Sphère glossy + liseré cyan/rose irisé."],
            ] as const
          ).map(([id, title, desc]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSelected(id)}
              className={`flex flex-col items-start gap-4 rounded-2xl border p-5 text-left transition ${
                selected === id ? "border-[#75DFF5] bg-[#261C3C]" : "border-white/10 bg-[#171426] hover:border-white/25"
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className="text-sm font-semibold">{title}</span>
                {selected === id && <span className="rounded-full bg-[#75DFF5]/15 px-2 py-0.5 text-[11px] text-[#75DFF5]">Active</span>}
              </div>
              <div className="flex w-full items-center justify-around rounded-xl bg-[#090914] py-6">
                {SAMPLES.map((s) => (
                  <PlanetSample key={s.c} style={id} c={s.c} color={s.color} size={44} asleep={s.asleep} />
                ))}
              </div>
              <p className="text-xs text-zinc-400">{desc}</p>
            </button>
          ))}
        </div>

        {/* Échelle de tailles */}
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-zinc-300">Échelle de tailles (100 px, 48 px, 32 px, 22 px) — piste {selected.toUpperCase()}</h2>
          <div className="flex flex-wrap items-end gap-8 rounded-2xl border border-white/10 bg-[#171426] p-6">
            {[100, 48, 32, 22].map((sz) => (
              <div key={sz} className="flex flex-col items-center gap-2">
                <PlanetSample style={selected} c="kamet0" color="#7045FF" size={sz} />
                <span className="font-mono text-xs text-zinc-400">{sz}px</span>
              </div>
            ))}
            <div className="flex flex-col items-center gap-2 border-l border-white/10 pl-8">
              <PlanetSample style={selected} c="etoiles" color="#FFE08A" size={48} asleep />
              <span className="font-mono text-xs text-zinc-400">Hors ligne</span>
            </div>
          </div>
        </div>

        {/* Test de charge 100 planètes */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-zinc-300">Test de charge : 100 planètes simultanées</h2>
            <button
              type="button"
              onClick={() => setStress((s) => !s)}
              className="rounded-full border border-white/15 bg-[#171426] px-4 py-1.5 text-xs font-medium hover:border-[#75DFF5]"
            >
              {stress ? "Masquer les 100 planètes" : "Afficher 100 planètes"}
            </button>
          </div>
          {stress && (
            <div className="flex flex-wrap gap-2 rounded-2xl border border-white/10 bg-[#171426] p-5">
              {Array.from({ length: 100 }, (_, i) => {
                const base = SAMPLES[i % SAMPLES.length]
                return <PlanetSample key={i} style={selected} c={`${base.c}${i}`} color={base.color} size={28} asleep={i % 5 === 0} />
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
