// Intro de la page d'accueil (lot D8, validé sur prototype ?proto=d8 le 05/12/2026).
// Calque posé PAR-DESSUS la page d'accueil (landing.tsx) pendant 4,0 s au plus, une seule fois (drapeau `to2-intro-seen`).
// Horizon de planète, ciel étoilé, deux orbes (#7045FF et #75DFF5) qui se rejoignent pour former le logo Overlap (A3 plat).
import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { OverlapMark } from "@/components/ui/overlap-logo"

export interface IntroProps {
  /** L'arrivée commence (ou tout de suite si on passe l'intro) : la page d'accueil se révèle. `fast` : fondu de 0,2 s. */
  onArrive: (fast: boolean) => void
  /** L'intro est finie (fin naturelle, « Passer », Échap) : le calque peut être retiré. */
  onDone: () => void
  /** Conservé pour compatibilité d'interface avec landing.tsx. */
  getTarget: () => DOMRect | null
}

export function Intro({ onArrive, onDone }: IntroProps) {
  const [phase, setPhase] = useState<"approach" | "meet" | "done" | "leave">("approach")
  const finished = useRef(false)

  const skip = (fast: boolean) => {
    if (finished.current) return
    finished.current = true
    setPhase("leave")
    onArrive(fast)
    setTimeout(onDone, fast ? 200 : 350)
  }

  useEffect(() => {
    const tMeet = setTimeout(() => setPhase("meet"), 1900)
    const tDone = setTimeout(() => setPhase("done"), 3100)
    const tEnd = setTimeout(() => skip(false), 3800)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault()
        skip(true)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => {
      clearTimeout(tMeet)
      clearTimeout(tDone)
      clearTimeout(tEnd)
      window.removeEventListener("keydown", onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const joined = phase === "meet" || phase === "done" || phase === "leave"

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Introduction d'Overlap"
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden bg-[#090914] text-[#F7F5FC] select-none transition-opacity duration-300"
      style={{ opacity: phase === "leave" ? 0 : 1 }}
    >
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

      {/* Scène centrale : deux orbes qui se rejoignent pour former le logo */}
      <div className="relative z-10 flex flex-col items-center">
        <div className="relative flex h-32 w-64 items-center justify-center">
          <div
            aria-hidden
            className="absolute size-28 rounded-full bg-[#75DFF5]/20 blur-2xl transition-opacity duration-700"
            style={{ opacity: joined ? 1 : 0 }}
          />

          <div
            className="absolute size-16 rounded-full bg-[#7045FF] mix-blend-screen shadow-[0_0_28px_rgba(112,69,255,0.45)] transition-all duration-[1900ms] ease-[cubic-bezier(.22,1,.36,1)]"
            style={{
              transform: joined ? "translateX(-16px) scale(0.95)" : "translateX(-96px) scale(0.85)",
              opacity: phase === "done" || phase === "leave" ? 0 : 1,
            }}
          />

          <div
            className="absolute size-16 rounded-full bg-[#75DFF5]/85 mix-blend-screen shadow-[0_0_28px_rgba(117,223,245,0.4)] transition-all duration-[1900ms] ease-[cubic-bezier(.22,1,.36,1)]"
            style={{
              transform: joined ? "translateX(16px) scale(0.95)" : "translateX(96px) scale(0.85)",
              opacity: phase === "done" || phase === "leave" ? 0 : 1,
            }}
          />

          <div
            className="relative transition-all duration-700 ease-out"
            style={{
              opacity: phase === "done" || phase === "leave" ? 1 : 0,
              transform: phase === "done" || phase === "leave" ? "scale(1)" : "scale(0.95)",
              filter: "drop-shadow(0 0 16px rgba(117, 223, 245, 0.18))",
            }}
          >
            <OverlapMark size={84} overlapOpacity={0.55} />
          </div>
        </div>

        <p
          className="mt-4 font-sans text-2xl font-bold tracking-[0.34em] text-[#F7F5FC] uppercase transition-all duration-700 ease-out"
          style={{
            opacity: joined ? 1 : 0,
            transform: joined ? "translateY(0)" : "translateY(10px)",
          }}
        >
          OVERLAP
        </p>
      </div>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => skip(true)}
        className="fixed right-6 bottom-6 z-20 rounded-full border border-white/10 bg-white/5 px-4 text-xs text-zinc-300 hover:bg-white/10 hover:text-white"
      >
        Passer
      </Button>
    </div>
  )
}
