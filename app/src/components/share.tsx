import { useState } from "react"
import { Share2, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { usePeriodInfo } from "@/legacy/bridge"

export function ShareButton({ title, kpis, className }: { title: string; kpis?: { label: string; value: string }[]; /** remplace le style par défaut */ className?: string }) {
  const [copied, setCopied] = useState(false)
  const period = usePeriodInfo()

  const handleShare = async () => {
    // Texte seulement (titre, période, chiffres) : jamais d'adresse. En file://, window.location contient le chemin local du PC
    // (C:/Users/<nom>/…) ; l'adresse calculée ici jusqu'à la 2.3.0, jamais copiée, est retirée en 2.4.0 avec ShareLink qui la copiait.
    const shareText = period
      ? `${title}\n\nPériode: ${period.label}\n\nKPIs:\n${kpis?.map(k => `• ${k.label}: ${k.value}`).join("\n") || ""}`
      : `${title}\n\n${kpis?.map(k => `• ${k.label}: ${k.value}`).join("\n") || ""}`

    try {
      await navigator.clipboard.writeText(shareText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (e) {
      // Fallback pour navigateurs sans clipboard API
      navigator.clipboard.writeText(shareText).catch(() => {
        // Dernière alternative : créer un textarea temporaire
        const ta = document.createElement("textarea")
        ta.value = shareText
        document.body.appendChild(ta)
        ta.select()
        document.execCommand("copy")
        document.body.removeChild(ta)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      })
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className={className ?? cn(
        "ml-auto inline-flex items-center gap-1.5 rounded-md bg-muted/30 px-2.5 py-1.5 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      )}
      title="Partager cette analyse"
      data-partager>
      {copied ? (
        <>
          <Check className="size-3.5 text-green-500" />
          <span className="text-green-600 dark:text-green-400">Copié !</span>
        </>
      ) : (
        <>
          <Share2 className="size-3.5" />
          <span>Partager</span>
        </>
      )}
    </button>
  )
}
