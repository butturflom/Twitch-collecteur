// Badge d'intensité d'un pic de chat (« ×6,4 ») : le fond bleu nuit se renforce avec le multiplicateur, sur la même échelle que
// l'ancienne barre « vs normal » des clips (score ÷ 6, plafonné à 1 : shared/blocks.tsx, Clips). Le plus fort de la liste prend le
// liseré cyan (DESIGN.md §3 : le cyan marque le pic). Aucune lueur : c'est une donnée (DESIGN.md §7). Encre : rôle
// --chaleur-encre (blanc en sombre, lisible au plus soutenu, opacité 0,5 au plus ; sombre en clair, où le fond est pâle).
import { fmt1 } from "@/lib/format"
import { cn } from "@/lib/utils"

export function Spike({ score, top }: { score: number | null; top?: boolean }) {
  if (score == null || !isFinite(score)) return <span className="font-sans text-xs text-muted-foreground">—</span>
  const r = Math.min(Math.max(score, 0) / 6, 1)
  return (
    <span
      className={cn("inline-flex min-w-12 items-center justify-center rounded-md px-2 py-0.5 font-mono text-[12.5px] font-semibold text-(--chaleur-encre) tabular-nums",
        top ? "shadow-[inset_0_0_0_1px_var(--accent-cyan)]" : "shadow-[inset_0_0_0_1px_rgba(255,255,255,.08)]")}
      style={{ background: `rgba(var(--data-seq-rgb), ${(0.08 + r * 0.42).toFixed(3)})` }}
    >
      ×{fmt1(score)}
      {top && <span className="sr-only"> (le plus fort de la liste)</span>}
    </span>
  )
}

/** Le plus fort multiplicateur d'une liste (null si aucun). */
export const topScore = (rows: { score: number | null }[]) => {
  const s = rows.map((r) => r.score).filter((x): x is number => x != null && isFinite(x))
  return s.length ? Math.max(...s) : null
}
