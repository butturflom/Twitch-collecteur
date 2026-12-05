import { useEffect, useState } from "react"
import { OverlapMark } from "@/components/ui/overlap-logo"

/**
 * Prototype isolé D8 — Intro 4 s (Cosmos + rencontre des deux orbes → logo Overlap A3).
 * Accessible en dev uniquement via ?proto=d8 (exclu du build de production).
 */
export function D8IntroProto() {
  const reduced = typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches
  const [run, setRun] = useState(0)
  const [phase, setPhase] = useState<"approach" | "meet" | "done">(reduced ? "done" : "approach")

  useEffect(() => {
    if (reduced) {
      setPhase("done")
      return
    }
    setPhase("approach")
    const t1 = setTimeout(() => setPhase("meet"), 1900)
    const t2 = setTimeout(() => setPhase("done"), 3600)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [run, reduced])

  const joined = phase === "meet" || phase === "done"

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#090914] text-[#F7F5FC] select-none">
      {/* Ciel étoilé subtil */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60 transition-transform duration-[4000ms] ease-out"
        style={{
          backgroundImage:
            "radial-gradient(1px 1px at 18% 24%, #fff 90%, transparent), radial-gradient(1.5px 1.5px at 72% 18%, #75DFF5 90%, transparent), radial-gradient(1px 1px at 42% 38%, #FFE08A 80%, transparent), radial-gradient(1px 1px at 84% 52%, #fff 85%, transparent), radial-gradient(1.5px 1.5px at 26% 64%, #B65CFF 85%, transparent)",
          transform: joined ? "scale(1.06)" : "scale(1)",
        }}
      />

      {/* Horizon de planète en bas */}
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-[42vw] left-1/2 h-[54vw] w-[130vw] -translate-x-1/2 rounded-[100%] border-t border-[#75DFF5]/35 bg-gradient-to-b from-[#261C3C]/85 via-[#171426] to-[#090914] shadow-[0_-24px_90px_rgba(112,69,255,0.35)] transition-transform duration-[4000ms] ease-out"
        style={{ transform: `translateX(-50%) translateY(${joined ? "0px" : "24px"})` }}
      />

      {/* Scène centrale : deux orbes qui se rejoignent */}
      <div key={run} className="relative z-10 flex flex-col items-center">
        <div className="relative flex h-32 w-64 items-center justify-center">
          {/* Halo au moment du chevauchement */}
          <div
            aria-hidden
            className="absolute size-28 rounded-full bg-[#75DFF5]/25 blur-2xl transition-opacity duration-700"
            style={{ opacity: joined ? 1 : 0 }}
          />

          {/* Orbe gauche (#7045FF) */}
          <div
            className="absolute size-16 rounded-full bg-[#7045FF] mix-blend-screen shadow-[0_0_28px_rgba(112,69,255,0.45)] transition-all duration-[1900ms] ease-[cubic-bezier(.22,1,.36,1)]"
            style={{
              transform: joined ? "translateX(-16px) scale(0.95)" : "translateX(-96px) scale(0.85)",
              opacity: phase === "done" ? 0 : 1,
            }}
          />

          {/* Orbe droit (#75DFF5) */}
          <div
            className="absolute size-16 rounded-full bg-[#75DFF5]/85 mix-blend-screen shadow-[0_0_28px_rgba(117,223,245,0.4)] transition-all duration-[1900ms] ease-[cubic-bezier(.22,1,.36,1)]"
            style={{
              transform: joined ? "translateX(16px) scale(0.95)" : "translateX(96px) scale(0.85)",
              opacity: phase === "done" ? 0 : 1,
            }}
          />

          {/* Symbole officiel A3 figé à l'arrivée (blanc adouci pour raccorder avec la luminosité des orbes) */}
          <div
            className="relative transition-all duration-700 ease-out"
            style={{
              opacity: phase === "done" ? 1 : 0,
              transform: phase === "done" ? "scale(1)" : "scale(0.95)",
              filter: "drop-shadow(0 0 16px rgba(117, 223, 245, 0.18))",
            }}
          >
            <OverlapMark size={84} overlapOpacity={0.55} />
          </div>
        </div>

        {/* Mot OVERLAP en capitales espacées */}
        <p
          className="mt-4 font-sans text-2xl font-bold tracking-[0.34em] text-[#F7F5FC] uppercase transition-all duration-700 ease-out"
          style={{
            opacity: joined ? 1 : 0,
            transform: joined ? "translateY(0)" : "translateY(10px)",
          }}
        >
          OVERLAP
        </p>
        <p
          className="mt-2 text-xs text-zinc-400 transition-opacity duration-700"
          style={{ opacity: phase === "done" ? 1 : 0 }}
        >
          {reduced ? "Mode mouvements réduits actif (état final direct)" : "Séquence 4 s · D8 Intro"}
        </p>
      </div>

      {/* Contrôles du prototype */}
      <div className="fixed bottom-6 z-20 flex items-center gap-3">
        <button
          type="button"
          onClick={() => setRun((r) => r + 1)}
          className="rounded-full border border-white/15 bg-[#171426]/90 px-4 py-2 text-xs font-medium text-zinc-100 transition hover:border-[#75DFF5]"
        >
          Rejouer (4 s)
        </button>
        <button
          type="button"
          onClick={() => setPhase("done")}
          className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-zinc-300 transition hover:text-white"
        >
          Passer
        </button>
      </div>
    </div>
  )
}
