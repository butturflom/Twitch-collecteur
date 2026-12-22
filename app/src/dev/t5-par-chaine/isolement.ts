// À importer AVANT tout le reste. Ouvert en file://, ce prototype partagerait le stockage du navigateur avec le vrai tableau de bord
// (réglages Supabase, base locale) : on ne lit ni n'écrit rien de tout cela.
const memoire = (): Storage => {
  const m = new Map<string, string>()
  return {
    get length() { return m.size },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
  }
}
Object.defineProperty(window, "localStorage", { configurable: true, value: memoire() })
Object.defineProperty(window, "sessionStorage", { configurable: true, value: memoire() })
Object.defineProperty(window, "indexedDB", { configurable: true, value: undefined })
