// Dashboard Preview : maquette vivante de la future Vue d'ensemble Mixed (Dark Cosmic -> Light Editorial)
// utilisant les vraies structures de données et les planètes réelles (ChannelAvatar) d'Overlap.
import {
  Gamepad2, LayoutDashboard, Map as MapIcon, MessageSquare, Play, Plus,
  Scissors, ShieldCheck, SlidersHorizontal, Square, Tv, Users,
} from "lucide-react"
import { ChannelAvatar } from "@/components/channel-avatar"
import { BubbleWordmark } from "./BubbleWordmark"

const CHANNELS = [
  { c: "etoiles", color: "#4d8dff", game: "Teamfight Tactics", peak: "14 520", actives: "1 240", msgs: "412/min", wrote: 68 },
  { c: "mirabelle_tv", color: "#F17BD7", game: "League of Legends", peak: "6 900", actives: "610", msgs: "188/min", wrote: 54 },
  { c: "xari", color: "#ff7a45", game: "Just Chatting", peak: "6 230", actives: "900", msgs: "288/min", wrote: 76 },
  { c: "gotaga", color: "#2fbf71", game: "VALORANT", peak: "8 410", actives: "740", msgs: "204/min", wrote: 49 },
]

export function DashboardPreview() {
  return (
    <div className="overflow-hidden rounded-3xl border border-[#393348] shadow-2xl">
      <div className="grid min-h-[760px] lg:grid-cols-[232px_minmax(0,1fr)]">
        {/* Sidebar Dark Cosmic */}
        <aside className="flex flex-col border-b border-[#393348] bg-[#090914] p-4 lg:border-r lg:border-b-0">
          <div className="mb-6 flex items-center gap-2.5">
            <div className="al-soft-orb grid size-9 shrink-0 place-items-center" style={{ background: "var(--grad-nebula)" }}>
              <svg viewBox="0 0 24 24" className="size-5" fill="none" aria-hidden>
                <circle cx="9.5" cy="12" r="5" stroke="#fff" strokeWidth="1.9" />
                <circle cx="14.5" cy="12" r="5" stroke="#FFE08A" strokeWidth="1.9" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="text-sm font-extrabold tracking-tight text-[#F7F5FC]">Overlap</div>
              <div className="text-[11px] text-[#A69CC4]">Y2K Dreamscape</div>
            </div>
          </div>

          <nav className="flex-1 space-y-5 text-xs">
            <div>
              <div className="mb-1.5 px-2.5 text-[11px] font-medium text-[#A69CC4]">Observatoire</div>
              <div className="space-y-1">
                <div className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[#C8C0DF]"><MapIcon className="size-4" /> Carte</div>
                <div className="al-gloss-btn flex items-center gap-2.5 rounded-xl px-2.5 py-2 font-semibold"><LayoutDashboard className="size-4" /> Vue d’ensemble</div>
              </div>
            </div>
            <div>
              <div className="mb-1.5 px-2.5 text-[11px] font-medium text-[#A69CC4]">Analyse & flux</div>
              <div className="space-y-1 text-[#C8C0DF]">
                <div className="flex items-center gap-2.5 rounded-xl px-2.5 py-2"><Users className="size-4" /> Audiences</div>
                <div className="flex items-center gap-2.5 rounded-xl px-2.5 py-2"><Users className="size-4" /> Rosters</div>
              </div>
            </div>
            <div>
              <div className="mb-1.5 px-2.5 text-[11px] font-medium text-[#A69CC4]">Exploration</div>
              <div className="space-y-1 text-[#C8C0DF]">
                <div className="flex items-center gap-2.5 rounded-xl px-2.5 py-2"><Tv className="size-4" /> Par chaîne</div>
                <div className="flex items-center gap-2.5 rounded-xl px-2.5 py-2"><Gamepad2 className="size-4" /> Par jeu</div>
                <div className="flex items-center gap-2.5 rounded-xl px-2.5 py-2"><MessageSquare className="size-4" /> Chat</div>
                <div className="flex items-center gap-2.5 rounded-xl px-2.5 py-2"><Scissors className="size-4" /> Clip</div>
              </div>
            </div>
            <div>
              <div className="mb-1.5 px-2.5 text-[11px] font-medium text-[#A69CC4]">Configuration</div>
              <div className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[#C8C0DF]"><SlidersHorizontal className="size-4" /> Réglages</div>
            </div>
          </nav>

          <div className="mt-6 space-y-2.5 border-t border-[#393348] pt-4">
            <div className="rounded-2xl border border-[#393348] bg-[#171426] p-3">
              <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#F7F5FC]">
                <ShieldCheck className="size-3.5 text-[#4CE09A]" /> Données pseudonymisées
              </div>
              <p className="mt-1 text-[11px] leading-snug text-[#A69CC4]">Empreintes SHA-256 locales, aucun texte conservé.</p>
            </div>
            <button type="button" className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-[#393348] bg-[#261C3C] text-xs font-medium text-[#F7F5FC]">
              <Plus className="size-3.5" /> Ajouter un streamer
            </button>
          </div>
        </aside>

        {/* Contenu principal Mixed */}
        <div className="flex min-w-0 flex-col">
          {/* Header Dark Cosmic */}
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#393348] bg-[#171426]/95 px-6 py-3 backdrop-blur-md">
            <div className="flex items-center gap-2 text-xs text-[#A69CC4]">
              <span>Overlap</span><span>/</span><span className="font-semibold text-[#F7F5FC]">Vue d’ensemble</span><span>/</span><span>Aujourd’hui</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-8 items-center gap-2 rounded-full border border-[#393348] bg-[#261C3C] px-3 text-xs text-[#C8C0DF]">
                <span className="size-2 rounded-full bg-[#4CE09A] shadow-[0_0_8px_#4CE09A]" /> Collecteur en ligne
              </span>
              <button type="button" className="al-gloss-btn inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold">
                <Play className="size-3 fill-current" /> Démarrer l’écoute
              </button>
              <button type="button" className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#393348] bg-[#261C3C] px-3 text-xs text-[#A69CC4]">
                <Square className="size-3 fill-current" /> Arrêter
              </button>
            </div>
          </header>

          {/* ACTE 1 : ZONE HAUTE DARK COSMIC */}
          <div className="artlab-cosmic px-6 pt-6 pb-12">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight">
                  <span className="al-bubble-text">Vue d’ensemble</span>
                </h2>
                <p className="mt-1 text-xs text-[#C8C0DF]">L’activité de tes chaînes suivies, le direct, puis les analyses éditoriales.</p>
              </div>
              <div className="inline-flex gap-1 rounded-full border border-[#393348] bg-[#090914]/70 p-1 text-xs">
                <span className="px-2.5 py-1 text-[#A69CC4]">Tout</span>
                <span className="rounded-full bg-[#261C3C] px-3 py-1 font-semibold text-[#F7F5FC] shadow-sm">Aujourd’hui</span>
                <span className="px-2.5 py-1 text-[#A69CC4]">7 jours</span>
                <span className="px-2.5 py-1 text-[#A69CC4]">30 jours</span>
              </div>
            </div>

            {/* KPIs Group */}
            <div className="mt-5 grid grid-cols-2 divide-x divide-[#393348] overflow-hidden rounded-2xl border border-[#393348] bg-[#261C3C]/85 shadow-(--al-shadow) lg:grid-cols-4">
              {[
                { l: "Pic simultané", v: "48 300", h: "à 0 h 54 · réseau" },
                { l: "En live", v: "11 / 14", h: "chaînes suivies" },
                { l: "Viewers actifs", v: "18 432", h: "ont écrit ce jour" },
                { l: "Actifs multi-chats", v: "3 271", h: "17,7 % du total" },
              ].map((k) => (
                <div key={k.l} className="p-4">
                  <div className="text-[11px] text-[#A69CC4]">{k.l}</div>
                  <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#F7F5FC]">{k.v}</div>
                  <div className="mt-0.5 text-[11px] text-[#C8C0DF]">{k.h}</div>
                </div>
              ))}
            </div>

            {/* Cartes chaînes en live */}
            <div className="mt-6">
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#C8C0DF]">Chaînes en live ({CHANNELS.length})</span>
                <span className="text-[#FFE08A]">★ Aperçu signature Y2K</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {CHANNELS.map((ch) => (
                  <div key={ch.c} className="relative overflow-hidden rounded-2xl border border-[#393348] bg-[#261C3C]/90 p-3.5 shadow-(--al-shadow)">
                    <span aria-hidden className="absolute inset-x-0 top-0 h-[3px]" style={{ background: `linear-gradient(90deg, ${ch.color}, #F17BD7, transparent 85%)` }} />
                    <div className="flex items-center gap-2.5">
                      <ChannelAvatar c={ch.c} color={ch.color} size={34} />
                      <div className="min-w-0">
                        <div className="truncate text-[13.5px] font-semibold text-[#F7F5FC]">{ch.c}</div>
                        <div className="truncate text-[11px] text-[#A69CC4]">{ch.game}</div>
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-1.5 font-mono text-xs tabular-nums">
                      <div className="rounded-xl bg-[#171426]/80 px-2.5 py-1.5">
                        <div className="font-sans text-[10px] text-[#A69CC4]">Viewers max</div>
                        <div className="font-semibold text-[#F7F5FC]">{ch.peak}</div>
                      </div>
                      <div className="rounded-xl bg-[#171426]/80 px-2.5 py-1.5">
                        <div className="font-sans text-[10px] text-[#A69CC4]">Actifs</div>
                        <div className="font-semibold text-[#F7F5FC]">{ch.actives}</div>
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#C8C0DF]">
                      <span>Écrivent en live</span>
                      <span className="font-mono font-semibold">{ch.wrote} %</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#171426]">
                      <div className="h-full rounded-full" style={{ width: `${ch.wrote}%`, background: `linear-gradient(90deg, ${ch.color}, #F17BD7)` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* COUTURE ORGANIQUE DARK COSMIC -> LIGHT EDITORIAL */}
          <div className="relative -mt-6 bg-[#F7F5FC]">
            <svg viewBox="0 0 1440 68" preserveAspectRatio="none" className="block h-11 w-full" aria-hidden>
              <path d="M0,0 L1440,0 L1440,20 C1020,72 420,-16 0,42 Z" fill="#171426" />
              <path d="M0,42 C420,-16 1020,72 1440,20" fill="none" stroke="#B65CFF" strokeOpacity="0.4" strokeWidth="2" />
            </svg>
          </div>

          {/* ACTE 2 : ZONE BASSE LIGHT EDITORIAL */}
          <div className="artlab-editorial flex-1 px-6 pt-3 pb-8">
            <div className="grid gap-5 lg:grid-cols-[1.05fr_1.4fr]">
              {/* Signature Audiences / Recoupements preview */}
              <div className="flex flex-col justify-between rounded-2xl border border-[#E5DFF2] bg-white p-5 shadow-(--al-shadow)">
                <div>
                  <span className="inline-flex rounded-full bg-[#EEEAF6] px-2.5 py-0.5 text-[11px] font-semibold text-[#5D34E6]">
                    Recoupements · Lecture claire
                  </span>
                  <div className="mt-3 flex items-center gap-4">
                    <BubbleWordmark text="96 %" variant="nebula" width={150} height={68} fontSize={44} className="w-[120px] shrink-0" />
                    <p className="text-xs leading-relaxed text-[#433B59]">
                      des viewers actifs n’écrivent que sur une seule chaîne suivie aujourd’hui.
                    </p>
                  </div>
                </div>
                <div className="mt-4 space-y-2 border-t border-[#E5DFF2] pt-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#171426]">
                      <ChannelAvatar c="xari" color="#ff7a45" size={18} /> xari ↔ <ChannelAvatar c="etoiles" color="#4d8dff" size={18} /> etoiles
                    </span>
                    <span className="font-mono font-semibold text-[#5D34E6] tabular-nums">6,8 % · 134 pers.</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#EEEAF6]">
                    <div className="h-full w-[68%] rounded-full" style={{ background: "var(--grad-nebula)" }} />
                  </div>
                </div>
              </div>

              {/* Table éditoriale participation */}
              <div className="overflow-hidden rounded-2xl border border-[#E5DFF2] bg-white shadow-(--al-shadow)">
                <div className="flex items-center justify-between border-b border-[#E5DFF2] px-4 py-3">
                  <span className="text-sm font-semibold text-[#171426]">Participation du chat pendant les lives</span>
                  <span className="rounded-full bg-[#EEEAF6] px-2.5 py-0.5 text-[11px] font-medium text-[#5C5375]">Light Editorial</span>
                </div>
                <table className="w-full text-xs">
                  <thead className="bg-[#EEEAF6] text-[11px] text-[#5C5375]">
                    <tr>
                      <th className="px-4 py-2 text-left font-medium">Chaîne</th>
                      <th className="px-4 py-2 text-right font-medium">Viewers moy.</th>
                      <th className="px-4 py-2 text-right font-medium">Msg / 1 000 v.</th>
                      <th className="px-4 py-2 text-right font-medium">Interactions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DFF2] font-mono tabular-nums">
                    {CHANNELS.map((ch, idx) => (
                      <tr key={ch.c} className="hover:bg-[#F7F5FC]">
                        <td className="px-4 py-2.5 font-sans font-medium text-[#171426]">
                          <span className="inline-flex items-center gap-2"><ChannelAvatar c={ch.c} color={ch.color} size={20} />{ch.c}</span>
                        </td>
                        <td className="px-4 py-2.5 text-right text-[#433B59]">{ch.peak}</td>
                        <td className="px-4 py-2.5 text-right font-semibold text-[#171426]">{24 + idx * 7},4</td>
                        <td className="px-4 py-2.5 text-right">
                          <span className="text-[#5D34E6]">{18 - idx * 3},2 %</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
