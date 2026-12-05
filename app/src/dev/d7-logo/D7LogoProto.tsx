import { useState } from "react"

type Variant = "a1" | "a2" | "a3"

/**
 * Prototype isolé D7 — Logo Overlap (Piste A : deux orbes qui se chevauchent).
 * Accessible en dev uniquement via ?proto=d7 (exclu du build de production).
 */
function MarkA1({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="d7-orb-l" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#B65CFF" stopOpacity="0.95" />
          <stop offset="65%" stopColor="#7045FF" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#3A22A8" stopOpacity="0.9" />
        </radialGradient>
        <radialGradient id="d7-orb-r" cx="65%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFE08A" stopOpacity="0.85" />
          <stop offset="42%" stopColor="#F17BD7" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#75DFF5" stopOpacity="0.85" />
        </radialGradient>
        <clipPath id="d7-clip-l">
          <circle cx="24" cy="32" r="17" />
        </clipPath>
      </defs>
      {/* Orbe gauche */}
      <circle cx="24" cy="32" r="17" fill="url(#d7-orb-l)" />
      {/* Orbe droit */}
      <circle cx="40" cy="32" r="17" fill="url(#d7-orb-r)" fillOpacity="0.82" />
      {/* Zone d'intersection lumineuse (Overlap) */}
      <circle cx="40" cy="32" r="17" fill="#75DFF5" fillOpacity="0.38" clipPath="url(#d7-clip-l)" />
      {/* Reflets spéculaires */}
      <ellipse cx="18" cy="24" rx="5.5" ry="2.8" transform="rotate(-28 18 24)" fill="#FFFFFF" fillOpacity="0.55" />
      <ellipse cx="45" cy="24" rx="5" ry="2.4" transform="rotate(24 45 24)" fill="#FFFFFF" fillOpacity="0.48" />
      {/* Liseré net */}
      <circle cx="24" cy="32" r="16.5" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1" />
      <circle cx="40" cy="32" r="16.5" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="1" />
    </svg>
  )
}

function MarkA2({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="d7-a2-l" x1="8" y1="16" x2="40" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7045FF" />
          <stop offset="100%" stopColor="#B65CFF" />
        </linearGradient>
        <linearGradient id="d7-a2-r" x1="24" y1="16" x2="56" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#75DFF5" />
          <stop offset="100%" stopColor="#F17BD7" />
        </linearGradient>
        <clipPath id="d7-a2-clip">
          <circle cx="24" cy="32" r="16.5" />
        </clipPath>
      </defs>
      <circle cx="24" cy="32" r="16.5" fill="url(#d7-a2-l)" fillOpacity="0.32" stroke="url(#d7-a2-l)" strokeWidth="2.5" />
      <circle cx="40" cy="32" r="16.5" fill="url(#d7-a2-r)" fillOpacity="0.28" stroke="url(#d7-a2-r)" strokeWidth="2.5" />
      <circle cx="40" cy="32" r="16.5" fill="#F7F5FC" fillOpacity="0.88" clipPath="url(#d7-a2-clip)" />
    </svg>
  )
}

function MarkA3Flat({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <defs>
        <clipPath id="d7-flat-clip">
          <circle cx="9" cy="12" r="6.5" />
        </clipPath>
      </defs>
      <circle cx="9" cy="12" r="6.5" fill="#7045FF" />
      <circle cx="15" cy="12" r="6.5" fill="#75DFF5" fillOpacity="0.88" />
      <circle cx="15" cy="12" r="6.5" fill="#F7F5FC" clipPath="url(#d7-flat-clip)" />
    </svg>
  )
}

function LogoLockup({ variant, size = 40 }: { variant: Variant; size?: number }) {
  const Mark = variant === "a1" ? MarkA1 : variant === "a2" ? MarkA2 : MarkA3Flat
  return (
    <span className="inline-flex items-center gap-3 select-none">
      <Mark size={size} />
      <span className="font-sans text-lg font-bold tracking-[0.28em] text-[#F7F5FC] uppercase">OVERLAP</span>
    </span>
  )
}

export function D7LogoProto() {
  const [selected, setSelected] = useState<Variant>("a1")
  return (
    <div className="min-h-screen bg-[#090914] px-6 py-10 text-[#F7F5FC]">
      <div className="mx-auto max-w-4xl space-y-10">
        <header className="space-y-2 border-b border-white/10 pb-6">
          <p className="font-mono text-xs text-[#75DFF5]">PROTOTYPE ISOLÉ · D7 LOGO (PISTE A)</p>
          <h1 className="text-2xl font-semibold">Deux orbes qui se chevauchent</h1>
          <p className="max-w-2xl text-sm text-zinc-400">
            Critères : lisible à 22 px en version plate, chevauchement reconnaissable en 1 s, contraste sur #090914,
            compatible <code className="text-zinc-200">file://</code>, sans police non libre ni dépendance ajoutée.
          </p>
        </header>

        {/* Aperçu centré en situation */}
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-zinc-300">Aperçu centré (en-tête / accueil)</h2>
          <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#171426] py-10">
            <LogoLockup variant={selected} size={48} />
            <p className="mt-3 text-xs text-zinc-400">Variante active : {selected.toUpperCase()}</p>
          </div>
        </div>

        {/* 3 déclinaisons */}
        <div className="grid gap-4 md:grid-cols-3">
          {(
            [
              ["a1", "A1 · Orbes glossy Y2K", "Reflets spéculaires et lentille cyan à l'intersection."],
              ["a2", "A2 · Orbes & lentille nette", "Contours francs et cœur lumineux très lisible."],
              ["a3", "A3 · Symbole plat", "Version épurée pour petits formats et favicon."],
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
                {selected === id && <span className="rounded-full bg-[#75DFF5]/15 px-2 py-0.5 text-[11px] text-[#75DFF5]">Sélectionnée</span>}
              </div>
              <div className="flex w-full items-center justify-center rounded-xl bg-[#090914] py-6">
                <LogoLockup variant={id} size={40} />
              </div>
              <p className="text-xs text-zinc-400">{desc}</p>
            </button>
          ))}
        </div>

        {/* Test de lisibilité multi-tailles */}
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-zinc-300">Test de lisibilité (symbole seul : 64 px, 32 px, 22 px, 16 px)</h2>
          <div className="grid gap-4 rounded-2xl border border-white/10 bg-[#171426] p-6 sm:grid-cols-3">
            {(
              [
                ["A1 Glossy", MarkA1],
                ["A2 Lentille", MarkA2],
                ["A3 Plat", MarkA3Flat],
              ] as const
            ).map(([label, Comp]) => (
              <div key={label} className="space-y-3 rounded-xl bg-[#090914] p-4">
                <p className="text-xs font-medium text-zinc-400">{label}</p>
                <div className="flex items-end gap-4">
                  {[64, 32, 22, 16].map((sz) => (
                    <div key={sz} className="flex flex-col items-center gap-1.5">
                      <Comp size={sz} />
                      <span className="font-mono text-[10px] text-zinc-500">{sz}px</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
