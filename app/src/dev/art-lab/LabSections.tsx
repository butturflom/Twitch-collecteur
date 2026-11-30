// Les 5 laboratoires modulaires de l'Overlap Art Lab (Typography, Color/Contrast, 3D/Glossy, Dual-Surface Components, Transitions).
import { useState } from "react"
import { Check, Gamepad2, Languages, Play, Search, Sparkles, Square, Users } from "lucide-react"
import { ChannelAvatar } from "@/components/channel-avatar"
import { BubbleWordmark, type BubbleVariant } from "./BubbleWordmark"
import { Soft3DScene } from "./Soft3DScene"
import { contrastRatio, wcagBadge } from "./wcag"

/* --------------------------------------------------------------------------------------------------------------------------
   1. TYPOGRAPHY LAB
-------------------------------------------------------------------------------------------------------------------------- */
export function TypographyLab() {
  const [variant, setVariant] = useState<BubbleVariant>("nebula")
  const [bg, setBg] = useState<"cosmic" | "editorial">("cosmic")

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#393348] bg-[#171426] p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-2 text-xs font-medium text-[#A69CC4]">Finition Bubble 3D :</span>
          {(["nebula", "candy", "cosmic"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setVariant(v)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                variant === v ? "al-gloss-btn" : "border border-[#393348] bg-[#261C3C] text-[#C8C0DF] hover:text-white"
              }`}
            >
              {v === "nebula" ? "Nebula Dream" : v === "candy" ? "Candy Orbit" : "Cosmic Flow"}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[#A69CC4]">Fond de test :</span>
          {(["cosmic", "editorial"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setBg(m)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                bg === m ? "bg-[#7045FF] text-white" : "border border-[#393348] bg-[#261C3C] text-[#C8C0DF]"
              }`}
            >
              {m === "cosmic" ? "Dark Cosmic" : "Light Editorial"}
            </button>
          ))}
        </div>
      </div>

      {/* Vitrine Wordmark & Display */}
      <div className={`rounded-3xl border p-8 transition-colors ${bg === "cosmic" ? "artlab-cosmic border-[#393348]" : "artlab-editorial border-[#E5DFF2]"}`}>
        <p className="mb-4 text-xs font-medium text-(--al-ink-muted)">Niveau 1 — Brand & Expressive Bubble / 3D Typography (hors-ligne, 0 CDN)</p>
        <div className="grid items-center gap-8 lg:grid-cols-2">
          <div className="flex flex-col items-center rounded-2xl border border-(--al-border) bg-(--al-card) p-6 shadow-(--al-shadow)">
            <BubbleWordmark text="OVERLAP" variant={variant} width={420} height={110} fontSize={68} className="w-full max-w-[380px]" />
            <span className="mt-2 text-xs text-(--al-ink-muted)">Wordmark SVG multi-calques (extrusion + gel spéculaire + ombre teintée)</span>
          </div>
          <div className="flex flex-col items-center justify-center rounded-2xl border border-(--al-border) bg-(--al-card) p-6 text-center shadow-(--al-shadow)">
            <BubbleWordmark text="96 %" variant={variant} width={260} height={106} fontSize={72} className="w-full max-w-[220px]" />
            <p className="mt-1 max-w-[32ch] text-sm font-medium text-(--al-ink-2)">
              des viewers actifs n’écrivent que sur une seule de tes chaînes suivies
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-(--al-border) bg-(--al-card) p-5">
            <p className="text-xs text-(--al-ink-muted)">Titre dynamique CSS Glossy (Hero Landing)</p>
            <h2 className="mt-2 text-3xl leading-tight font-extrabold tracking-tight text-(--al-ink)">
              Cartographie les{" "}
              <span className={variant === "candy" ? "al-bubble-candy" : "al-bubble-text"}>flux invisibles</span>{" "}
              des communautés Twitch.
            </h2>
          </div>
          <div className="rounded-2xl border border-(--al-border) bg-(--al-card) p-5">
            <p className="text-xs text-(--al-ink-muted)">Niveau 2 — Functional Typography (Inter / Plus Jakarta Sans + JetBrains Mono)</p>
            <div className="mt-3 space-y-2">
              <div className="flex items-baseline justify-between border-b border-(--al-border) pb-1.5">
                <span className="text-[13.5px] font-semibold text-(--al-ink)">Vue d’ensemble · Chaînes suivies</span>
                <span className="font-mono text-[13px] font-medium tabular-nums text-(--al-ink)">48 300</span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-(--al-ink-muted)">Note méthodologique (12 px) : viewers actifs = au moins 1 message</span>
                <span className="font-mono text-xs tabular-nums text-(--al-primary-link)">17,7 %</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* --------------------------------------------------------------------------------------------------------------------------
   2. COLOR & CONTRAST LAB
-------------------------------------------------------------------------------------------------------------------------- */
const PRIMARY_COLORS = [
  { name: "Orbit Purple", hex: "#7045FF", role: "Accent principal, focus, série 1" },
  { name: "Nebula Purple", hex: "#B65CFF", role: "Dégradés, états actifs, halos" },
  { name: "Bubble Pink", hex: "#F17BD7", role: "Highlights glossy, Y2K accents" },
  { name: "Dream Cyan", hex: "#75DFF5", role: "Reflets froids, flux organiques" },
  { name: "Stardust Gold", hex: "#FFE08A", role: "Étoiles centrales, podium #1" },
  { name: "Candy Coral", hex: "#FF8DAD", role: "Accents chauds, capsules Soft 3D" },
]

const DARK_PALETTE = [
  { name: "Cosmic Black", hex: "#090914" },
  { name: "Deep Space", hex: "#171426" },
  { name: "Orbit Surface", hex: "#261C3C" },
  { name: "Nebula Border", hex: "#393348" },
]

const LIGHT_PALETTE = [
  { name: "Pure White", hex: "#FFFFFF" },
  { name: "Dream White", hex: "#F7F5FC" },
  { name: "Soft Lavender", hex: "#EEEAF6" },
  { name: "Lavender Gray", hex: "#E5DFF2" },
]

const CONTRAST_PAIRS = [
  { label: "Texte principal Dark Cosmic", fg: "#F7F5FC", bg: "#171426" },
  { label: "Texte atténué Dark Cosmic", fg: "#A69CC4", bg: "#261C3C" },
  { label: "Lien violet sur Orbit Surface", fg: "#D0BFFF", bg: "#261C3C" },
  { label: "Bouton Orbit Purple + blanc", fg: "#FFFFFF", bg: "#7045FF" },
  { label: "Texte principal Light Editorial", fg: "#171426", bg: "#FFFFFF" },
  { label: "Texte atténué Light Editorial", fg: "#5C5375", bg: "#F7F5FC" },
  { label: "Bouton Editorial assombri + blanc", fg: "#FFFFFF", bg: "#5D34E6" },
  { label: "Vert signal sur Pure White", fg: "#0E7A48", bg: "#FFFFFF" },
  { label: "Ambre alerte sur Dream White", fg: "#946000", bg: "#F7F5FC" },
]

export function ColorLab() {
  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-[#F7F5FC]">Palette Principale (6 couleurs Y2K Dreamscape)</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PRIMARY_COLORS.map((c) => (
            <div key={c.hex} className="flex items-center gap-3.5 rounded-2xl border border-[#393348] bg-[#171426] p-3.5">
              <div className="al-soft-orb size-12 shrink-0" style={{ background: c.hex }} />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{c.name}</span>
                  <code className="rounded bg-[#261C3C] px-1.5 py-0.5 font-mono text-[11px] text-[#D0BFFF]">{c.hex}</code>
                </div>
                <p className="mt-0.5 text-xs text-[#A69CC4]">{c.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#393348] bg-[#171426] p-5">
          <h3 className="mb-3 text-sm font-semibold">Dark Cosmic Palette</h3>
          <div className="grid grid-cols-2 gap-3">
            {DARK_PALETTE.map((c) => (
              <div key={c.hex} className="rounded-xl border border-[#393348] p-3" style={{ background: c.hex }}>
                <div className="text-xs font-semibold text-[#F7F5FC]">{c.name}</div>
                <div className="font-mono text-[11px] text-[#C8C0DF]">{c.hex}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-[#E5DFF2] bg-[#F7F5FC] p-5 text-[#171426]">
          <h3 className="mb-3 text-sm font-semibold">Light Editorial Palette</h3>
          <div className="grid grid-cols-2 gap-3">
            {LIGHT_PALETTE.map((c) => (
              <div key={c.hex} className="rounded-xl border border-[#E5DFF2] p-3" style={{ background: c.hex }}>
                <div className="text-xs font-semibold text-[#171426]">{c.name}</div>
                <div className="font-mono text-[11px] text-[#5C5375]">{c.hex}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Dégradés */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { name: "Nebula Dream", css: "var(--grad-nebula)", sub: "#7045FF → #B65CFF → #F17BD7" },
          { name: "Cosmic Flow", css: "var(--grad-cosmic)", sub: "#75DFF5 → #B65CFF" },
          { name: "Candy Orbit", css: "var(--grad-candy)", sub: "#F17BD7 → #FF8DAD → #FFE08A" },
          { name: "Deep Universe", css: "var(--grad-universe)", sub: "#261C3C → #7045FF → #090914" },
        ].map((g) => (
          <div key={g.name} className="overflow-hidden rounded-2xl border border-[#393348] bg-[#171426]">
            <div className="h-20 w-full" style={{ background: g.css }} />
            <div className="p-3">
              <div className="text-xs font-semibold">{g.name}</div>
              <div className="font-mono text-[10.5px] text-[#A69CC4]">{g.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Audit WCAG temps réel */}
      <div className="rounded-2xl border border-[#393348] bg-[#171426] p-5">
        <h3 className="mb-3 text-sm font-semibold">Matrice de Contraste WCAG 2.1 (calculée en direct)</h3>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {CONTRAST_PAIRS.map((p) => {
            const r = contrastRatio(p.fg, p.bg)
            const b = wcagBadge(r)
            return (
              <div key={p.label} className="flex items-center justify-between gap-3 rounded-xl border border-[#393348] p-3" style={{ background: p.bg, color: p.fg }}>
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold">{p.label}</div>
                  <div className="font-mono text-[10.5px] opacity-85">{p.fg} / {p.bg}</div>
                </div>
                <span className="shrink-0 rounded-full border border-current/30 px-2 py-0.5 font-mono text-[11px] font-semibold">
                  {r.toFixed(1)}:1 · {b.level}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/* --------------------------------------------------------------------------------------------------------------------------
   3. 3D & GLOSSY ASSET LAB
-------------------------------------------------------------------------------------------------------------------------- */
const DEMO_PLANETS = [
  { c: "etoiles", color: "#4d8dff" },
  { c: "xari", color: "#ff7a45" },
  { c: "gotaga", color: "#2fbf71" },
  { c: "kamet0", color: "#f5b83d" },
  { c: "mirabelle_tv", color: "#F17BD7" },
]

export function Assets3DLab() {
  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        <div>
          <h3 className="mb-2 text-sm font-semibold">Scène Soft 3D Interactive (Three.js studio lighting)</h3>
          <Soft3DScene height={320} />
          <p className="mt-2 text-xs text-[#A69CC4]">
            Imports ciblés depuis <code className="text-[#D0BFFF]">three</code> déjà embarqué pour l’intro. Aucun fichier .glb externe, lumière studio chaude sans métal froid.
          </p>
        </div>

        <div className="space-y-4 rounded-2xl border border-[#393348] bg-[#171426] p-5">
          <h3 className="text-sm font-semibold">Éléments Soft 3D CSS/SVG (0 poids JS)</h3>
          <div className="flex flex-wrap items-center justify-around gap-4 py-4">
            <div className="al-soft-orb al-float size-16" style={{ background: "radial-gradient(circle at 30% 30%, #FFE08A, #F17BD7 60%, #7045FF)" }} title="Sphère Nebula" />
            <div className="al-soft-orb h-11 w-24" style={{ background: "linear-gradient(135deg, #75DFF5, #7045FF)" }} title="Capsule Dream" />
            <div className="al-soft-orb size-14" style={{ background: "radial-gradient(circle at 35% 28%, #FFFFFF, #FF8DAD 50%, #B65CFF)" }} title="Perle Candy" />
            <svg viewBox="0 0 64 64" className="size-14 drop-shadow-[0_0_12px_rgba(255,224,138,0.55)]" aria-hidden>
              <defs>
                <linearGradient id="al-star" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="45%" stopColor="#FFE08A" />
                  <stop offset="100%" stopColor="#FF8DAD" />
                </linearGradient>
              </defs>
              <path d="M32 4 Q35 28 60 32 Q35 36 32 60 Q29 36 4 32 Q29 28 32 4 Z" fill="url(#al-star)" />
            </svg>
          </div>

          <div className="border-t border-[#393348] pt-4">
            <p className="mb-3 text-xs font-medium text-[#A69CC4]">Planètes existantes (<code className="text-[#D0BFFF]">lib/planet.ts</code>) sur les deux univers :</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-center gap-3 rounded-xl border border-[#393348] bg-[#090914] p-3">
                {DEMO_PLANETS.map((p) => <ChannelAvatar key={p.c} {...p} size={32} />)}
              </div>
              <div className="flex items-center justify-center gap-3 rounded-xl border border-[#E5DFF2] bg-[#FFFFFF] p-3">
                {DEMO_PLANETS.map((p) => <ChannelAvatar key={p.c} {...p} size={32} />)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Podium Soft 3D / Glossy (Chat Emotes) */}
      <div className="rounded-2xl border border-[#393348] bg-[#171426] p-6">
        <h3 className="mb-4 text-sm font-semibold">Prototype Podium Emotes Soft 3D (Onglet Chat)</h3>
        <div className="mx-auto grid max-w-xl grid-cols-3 items-end gap-3 pt-4">
          {[
            { rank: 2, label: "KEKW", count: "4 820", h: "h-20", bg: "linear-gradient(180deg, rgba(117,223,245,0.45), rgba(112,69,255,0.35))" },
            { rank: 1, label: "LULW", count: "9 140", h: "h-28", bg: "var(--grad-candy)" },
            { rank: 3, label: "PogChamp", count: "3 210", h: "h-14", bg: "linear-gradient(180deg, rgba(182,92,255,0.45), rgba(38,28,60,0.9))" },
          ].map((item) => (
            <div key={item.rank} className="flex flex-col items-center">
              <span className="text-sm font-bold text-[#F7F5FC]">{item.label}</span>
              <span className="font-mono text-xs text-[#C8C0DF] tabular-nums">{item.count}</span>
              <div
                className={`mt-2 flex w-full items-center justify-center rounded-t-2xl border border-b-0 border-white/25 font-mono text-xl font-extrabold shadow-[inset_0_2px_1px_rgba(255,255,255,0.45)] ${item.h}`}
                style={{ background: item.bg, color: item.rank === 1 ? "#171426" : "#FFFFFF" }}
              >
                #{item.rank}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* --------------------------------------------------------------------------------------------------------------------------
   4. DUAL-SURFACE COMPONENT LAB
-------------------------------------------------------------------------------------------------------------------------- */
function ComponentColumn({ mode }: { mode: "cosmic" | "editorial" }) {
  const [seg, setSeg] = useState("today")
  const dark = mode === "cosmic"

  return (
    <div className={`space-y-5 rounded-3xl border p-6 ${dark ? "artlab-cosmic border-[#393348]" : "artlab-editorial border-[#E5DFF2]"}`}>
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold">{dark ? "Univers Dark Cosmic" : "Univers Light Editorial"}</span>
        <span className="rounded-full border border-(--al-border) bg-(--al-card) px-2.5 py-0.5 font-mono text-[11px] text-(--al-ink-muted)">
          {dark ? ".surface-cosmic" : ".surface-editorial"}
        </span>
      </div>

      {/* Boutons */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button type="button" className="al-gloss-btn inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold">
          <Play className="size-3.5 fill-current" /> Démarrer l’écoute
        </button>
        <button type="button" className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-(--al-border-strong) bg-(--al-card) px-3.5 text-xs font-medium text-(--al-ink) shadow-(--al-shadow)">
          <Square className="size-3.5" /> Secondaire
        </button>
        <button type="button" className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-(--al-ink-muted) hover:text-(--al-ink)">
          Ghost
        </button>
      </div>

      {/* Badges + Segmented */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-(--al-live)/40 bg-(--al-live)/15 px-2.5 py-0.5 text-[11px] font-semibold text-(--al-live)">
            <span className="size-1.5 rounded-full bg-(--al-live)" /> Live
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-(--al-border) bg-(--al-subtle) px-2 py-0.5 font-mono text-[11px] text-(--al-ink-2)">
            FR
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#7045FF]/40 bg-[#7045FF]/15 px-2 py-0.5 font-mono text-[11px] text-(--al-primary-link)">
            <Languages className="size-3" /> FR · EN
          </span>
        </div>

        <div className="inline-flex gap-0.5 rounded-full border border-(--al-border) bg-(--al-subtle) p-1">
          {[["all", "Tout"], ["today", "Aujourd’hui"], ["7d", "7 j"]].map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setSeg(k)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                seg === k ? "bg-(--al-elevated) text-(--al-ink) shadow-sm" : "text-(--al-ink-muted)"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* Input */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-2.5 left-3.5 size-4 text-(--al-ink-muted)" />
        <input
          readOnly
          value="etoiles"
          aria-label="Champ de recherche"
          className="h-9 w-full rounded-xl border border-(--al-border-strong) bg-(--al-card) pr-3 pl-9 text-xs text-(--al-ink) outline-none focus:ring-2 focus:ring-[#7045FF]"
        />
      </div>

      {/* StatCardGroup */}
      <div className="grid grid-cols-3 divide-x divide-(--al-border) overflow-hidden rounded-2xl border border-(--al-border) bg-(--al-card) shadow-(--al-shadow)">
        {[
          { l: "Pic viewers", v: "48 300", d: "+12,4 %" },
          { l: "Actifs", v: "18 432", d: "17,7 %" },
          { l: "Messages", v: "246 k", d: "stable" },
        ].map((k) => (
          <div key={k.l} className="p-3.5">
            <div className="text-[11px] text-(--al-ink-muted)">{k.l}</div>
            <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-(--al-ink)">{k.v}</div>
            <div className="mt-0.5 font-mono text-[11px] text-(--al-green)">{k.d}</div>
          </div>
        ))}
      </div>

      {/* ChannelCard prototype */}
      <div className="relative overflow-hidden rounded-2xl border border-(--al-border) bg-(--al-card) p-4 shadow-(--al-shadow)">
        <span aria-hidden className="absolute inset-x-0 top-0 h-[3px]" style={{ background: "linear-gradient(90deg, #4d8dff, #F17BD7, transparent 85%)" }} />
        <div className="flex items-center gap-3">
          <ChannelAvatar c="etoiles" color="#4d8dff" size={38} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold">etoiles</span>
              <span className="inline-flex items-center gap-1 text-[11px] text-(--al-ink-muted)"><Gamepad2 className="size-3" /> Teamfight Tactics</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-(--al-subtle)">
              <div className="h-full w-[64%] rounded-full" style={{ background: "var(--grad-cosmic)" }} />
            </div>
          </div>
          <div className="text-right font-mono text-xs tabular-nums">
            <div className="font-semibold text-(--al-ink)">14 520</div>
            <div className="text-[11px] text-(--al-ink-muted)"><Users className="mr-0.5 inline size-3" />max</div>
          </div>
        </div>
      </div>

      {/* DataTable + Chart miniature */}
      <div className="overflow-hidden rounded-2xl border border-(--al-border) bg-(--al-card) shadow-(--al-shadow)">
        <table className="w-full text-xs">
          <thead className="bg-(--al-subtle) text-[11px] text-(--al-ink-muted)">
            <tr>
              <th className="px-3 py-2 text-left font-medium">Chaîne</th>
              <th className="px-3 py-2 text-right font-medium">Viewers</th>
              <th className="px-3 py-2 text-right font-medium">Part</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-(--al-border) font-mono tabular-nums">
            {[
              { c: "etoiles", col: "#4d8dff", v: "14 520", p: "6,8 %", w: "85%" },
              { c: "xari", col: "#ff7a45", v: "6 230", p: "5,9 %", w: "68%" },
            ].map((r) => (
              <tr key={r.c}>
                <td className="px-3 py-2 font-sans font-medium text-(--al-ink)">
                  <span className="inline-flex items-center gap-2"><ChannelAvatar c={r.c} color={r.col} size={20} />{r.c}</span>
                </td>
                <td className="px-3 py-2 text-right">{r.v}</td>
                <td className="px-3 py-2 text-right">
                  <div>{r.p}</div>
                  <div className="mt-1 ml-auto h-[2px] rounded-full" style={{ width: r.w, background: "var(--grad-nebula)" }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function ComponentLab() {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <ComponentColumn mode="cosmic" />
      <ComponentColumn mode="editorial" />
    </div>
  )
}

/* --------------------------------------------------------------------------------------------------------------------------
   5. MIXED BACKGROUND & TRANSITION LAB
-------------------------------------------------------------------------------------------------------------------------- */
export function TransitionLab() {
  const [style, setStyle] = useState<"wave" | "mist" | "pill">("wave")

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#393348] bg-[#171426] p-4">
        <span className="mr-2 text-xs font-medium text-[#A69CC4]">Piste de transition Dark Cosmic → Light Editorial :</span>
        {[
          ["wave", "Piste A · Courbe organique + lueur"],
          ["mist", "Piste B · Brume lavande progressive"],
          ["pill", "Piste C · Séparation nette + capsule flottante"],
        ].map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setStyle(k as typeof style)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
              style === k ? "al-gloss-btn" : "border border-[#393348] bg-[#261C3C] text-[#C8C0DF]"
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-3xl border border-[#393348] shadow-2xl">
        {/* Zone Haute Dark Cosmic */}
        <div className="artlab-cosmic px-8 pt-8 pb-12">
          <div className="flex items-center justify-between">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#7045FF]/25 px-2.5 py-0.5 text-[11px] font-semibold text-[#D0BFFF]">
                <Sparkles className="size-3" /> Zone Immersion (Dark Cosmic)
              </span>
              <h3 className="mt-2 text-xl font-bold">Direct, Activité & Cartes des Chaînes</h3>
            </div>
            <Check className="size-5 text-[#4CE09A]" />
          </div>
        </div>

        {/* Couture */}
        {style === "wave" && (
          <div className="relative -mt-6 bg-[#F7F5FC]">
            <svg viewBox="0 0 1440 72" preserveAspectRatio="none" className="block h-12 w-full" aria-hidden>
              <path d="M0,0 L1440,0 L1440,22 C1080,76 360,-18 0,44 Z" fill="#171426" />
              <path d="M0,44 C360,-18 1080,76 1440,22" fill="none" stroke="#B65CFF" strokeOpacity="0.45" strokeWidth="2.5" />
            </svg>
          </div>
        )}
        {style === "mist" && (
          <div className="h-14" style={{ background: "linear-gradient(180deg, #171426 0%, #393348 34%, #E5DFF2 75%, #F7F5FC 100%)" }} />
        )}
        {style === "pill" && (
          <div className="relative bg-[#F7F5FC] pt-5">
            <div className="absolute inset-x-0 top-0 h-px bg-[#E5DFF2]" />
            <div className="mx-auto -mt-8 flex w-fit items-center gap-2 rounded-full border border-[#E5DFF2] bg-white px-4 py-1 text-xs font-semibold text-[#5D34E6] shadow-md">
              Analyses détaillées & classements
            </div>
          </div>
        )}

        {/* Zone Basse Light Editorial */}
        <div className="artlab-editorial px-8 pt-4 pb-8">
          <span className="inline-flex rounded-full bg-[#EEEAF6] px-2.5 py-0.5 text-[11px] font-semibold text-[#5D34E6]">
            Zone Lecture (Light Editorial)
          </span>
          <h3 className="mt-2 text-lg font-bold text-[#171426]">Tableaux, Courbes & Comparaisons</h3>
          <p className="mt-1 text-xs text-[#5C5375]">
            Fond #F7F5FC et cartes #FFFFFF sans bruit visuel pour lire 100 chaînes et les notes méthodologiques sans fatigue oculaire.
          </p>
        </div>
      </div>
    </div>
  )
}
