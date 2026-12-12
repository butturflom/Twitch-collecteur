// Installation de la vitrine publique (mode de build « vitrine » seulement, importé dynamiquement par main.tsx).
// Rien ici ne réécrit la logique réelle : on prépare l'adresse, on coupe le réseau externe, puis on installe la démo.
import { installDemo } from "./dev/demo"

declare global {
  interface Window { __VITRINE__?: boolean }
}

/** Garde-fou : la vitrine ne parle qu'à son propre hôte. Tout autre hôte (Supabase, Twitch, 7TV, polices, CDN) est refusé. */
function couperLeReseauExterne() {
  const interne = (u: string | URL) => {
    try { const x = new URL(u, location.href); return x.origin === location.origin || x.protocol === "blob:" || x.protocol === "data:" }
    catch { return false }
  }
  const refus = (u: string | URL) => new Error(`Vitrine : requête externe refusée (${String(u).slice(0, 80)})`)
  const fetchReel = window.fetch.bind(window)
  window.fetch = (entree: RequestInfo | URL, init?: RequestInit) => {
    const u = typeof entree === "string" || entree instanceof URL ? entree : entree.url
    return interne(u) ? fetchReel(entree, init) : Promise.reject(refus(u))
  }
  const WebSocketReel = window.WebSocket
  window.WebSocket = new Proxy(WebSocketReel, {
    construct(cible, args: [string | URL, ...unknown[]]) {
      if (!interne(args[0])) throw refus(args[0])
      return Reflect.construct(cible, args)
    },
  })
  const ouvrir = XMLHttpRequest.prototype.open
  XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, methode: string, url: string | URL, ...reste: unknown[]) {
    if (!interne(url)) throw refus(url)
    return (ouvrir as (...a: unknown[]) => void).call(this, methode, url, ...reste)
  } as typeof XMLHttpRequest.prototype.open
}

export function installVitrine() {
  window.__VITRINE__ = true // lu par legacy.js : aucun réglage enregistré (donc ni Supabase ni Twitch), pas de Réglages
  couperLeReseauExterne()
  // Adresse : toujours la démo, ouverte sur la Carte (comme le tableau de bord). `?demo` masque aussi la page d'accueil.
  const q = new URLSearchParams(location.search)
  q.delete("reglages")
  q.delete("accueil") // la page d'accueil renvoie vers les Réglages
  q.set("demo", "map")
  history.replaceState(null, "", `${location.pathname}?${q}${location.hash}`)
}

/** À appeler une fois l'application rendue : la démo remplace les fonctions de l'ancien code dès qu'elles existent. */
export function demarrerDemo() {
  installDemo()
}
