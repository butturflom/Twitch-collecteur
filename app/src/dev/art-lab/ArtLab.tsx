// Overlap Art Lab (?artlab, dev-only) — Banc d'essai visuel Y2K Dreamscape (LOT 01).
// Exclu du build de production (import.meta.env.DEV) pour garantir 0 octet sur twitch-overlap.html.
import { useEffect, useState } from "react"
import { ArrowLeft, Box, Component, LayoutTemplate, Palette, SplitSquareHorizontal, Type } from "lucide-react"
import "./art-lab.css"
import { BubbleWordmark } from "./BubbleWordmark"
import { Assets3DLab, ColorLab, ComponentLab, TransitionLab, TypographyLab } from "./LabSections"
import { DashboardPreview } from "./DashboardPreview"

type LabTab = "typo" | "colors" | "assets3d" | "components" | "transition" | "dashboard"

const TABS: { id: LabTab; label: string; icon: typeof Type }[] = [
  { id: "typo", label: "Typography Lab", icon: Type },
  { id: "colors", label: "Color & WCAG Lab", icon: Palette },
  { id: "assets3d", label: "3D & Glossy Lab", icon: Box },
  { id: "components", label: "Component Lab", icon: Component },
  { id: "transition", label: "Mixed Transitions", icon: SplitSquareHorizontal },
  { id: "dashboard", label: "Dashboard Preview", icon: LayoutTemplate },
]

function initialTab(): LabTab {
  const v = new URLSearchParams(location.search).get("artlab") as LabTab | null
  return TABS.some((t) => t.id === v) ? v! : "typo"
}

export function ArtLab() {
  const [tab, setTab] = useState<LabTab>(initialTab)

  useEffect(() => {
    document.title = `Overlap Art Lab · ${TABS.find((t) => t.id === tab)?.label}`
  }, [tab])

  const select = (id: LabTab) => {
    setTab(id)
    const u = new URL(location.href)
    u.searchParams.set("artlab", id)
    history.replaceState(null, "", u)
  }

  return (
    <div className="artlab-root pb-16">
      {/* En-tête Art Lab */}
      <header className="sticky top-0 z-30 border-b border-[#393348] bg-[#090914]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-5 py-3">
          <div className="flex items-center gap-3">
            <BubbleWordmark text="OVERLAP" variant="nebula" width={156} height={42} fontSize={26} className="w-[132px]" />
            <span className="rounded-full border border-[#7045FF]/50 bg-[#7045FF]/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#D0BFFF]">
              ART LAB · LOT 01
            </span>
          </div>

          <nav aria-label="Laboratoires" className="flex flex-wrap items-center gap-1.5">
            {TABS.map(({ id, label, icon: Icon }) => {
              const on = tab === id
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={on ? "page" : undefined}
                  onClick={() => select(id)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${
                    on
                      ? "al-gloss-btn font-semibold"
                      : "border border-[#393348] bg-[#171426] text-[#C8C0DF] hover:border-[#B65CFF]/50 hover:text-white"
                  }`}
                >
                  <Icon className="size-3.5" />
                  <span>{label}</span>
                </button>
              )
            })}
          </nav>

          <a
            href="?demo"
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#393348] bg-[#261C3C] px-3 text-xs font-medium text-[#C8C0DF] hover:text-white"
          >
            <ArrowLeft className="size-3.5" /> App ?demo
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-[1380px] px-5 pt-7">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#F7F5FC]">
              {TABS.find((t) => t.id === tab)?.label}
            </h1>
            <p className="mt-1 text-xs text-[#A69CC4]">
              Direction Artistique Y2K Dreamscape — Prototype isolé (dev-only) avant application aux lots de production.
            </p>
          </div>
          <span className="font-mono text-[11px] text-[#A69CC4]">Gate Go/No-Go · ART_DIRECTION.md</span>
        </div>

        {tab === "typo" && <TypographyLab />}
        {tab === "colors" && <ColorLab />}
        {tab === "assets3d" && <Assets3DLab />}
        {tab === "components" && <ComponentLab />}
        {tab === "transition" && <TransitionLab />}
        {tab === "dashboard" && <DashboardPreview />}
      </main>
    </div>
  )
}
