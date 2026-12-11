// Chat partagé probable (2.5.1) sur les vues qui lisent le détail brut (liens de la Carte, « En commun » d'Audiences) : les paires qui
// ont au moins une journée signalée dans les résumés quotidiens, depuis le premier jour du détail. La règle est dans lib/overlap-days.ts
// (isSharedChatLikely, CALCULS.md) ; la lecture dans legacy.js (window.sharedChatRows), qui ne lit rien à partir de la date de bascule.
import { useEffect, useState } from "react"
import { SHARED_CHAT_FIXED_FROM, sharedChatPairs } from "./overlap-days.ts"

// une lecture par jour de départ, gardée 5 min : la Carte se redessine souvent
const cache = new Map<string, { t: number; p: Promise<Map<string, number>> }>()
const TTL = 5 * 60_000

function read(d0: string): Promise<Map<string, number>> {
  const hit = cache.get(d0)
  if (hit && Date.now() - hit.t < TTL) return hit.p
  const f = window.sharedChatRows
  const p = (f ? f(d0, SHARED_CHAT_FIXED_FROM) : Promise.resolve(null)).then((rows) => sharedChatPairs(rows ?? []))
  // un échec n'est pas gardé : rien n'est signalé, et la lecture sera retentée
  p.catch(() => cache.delete(d0))
  cache.set(d0, { t: Date.now(), p })
  return p
}

/** Paires signalées (clé pairKey, noms triés : « a b ») et leur nombre de journées signalées depuis d0. Vide pendant la lecture, sans
 *  base ou en cas d'échec : rien n'est signalé plutôt que de bloquer l'affichage. */
export function useSharedChatPairs(d0: string | undefined): Map<string, number> {
  const [st, setSt] = useState<{ d0: string; m: Map<string, number> } | null>(null)
  useEffect(() => {
    if (!d0) return
    let live = true
    read(d0).then((m) => { if (live) setSt({ d0, m }) }, () => {})
    return () => { live = false }
  }, [d0])
  return st && st.d0 === d0 ? st.m : EMPTY
}
const EMPTY = new Map<string, number>()
