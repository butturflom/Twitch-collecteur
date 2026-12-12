import { createRoot } from "react-dom/client"
import "./index.css"
import App from "./App"
import { VITRINE } from "./lib/mode-vitrine"

// Pas de <StrictMode> : il monte les composants deux fois en développement,
// et l'ancien code (injecté une seule fois) n'aime pas que ses éléments soient recréés.
const root = createRoot(document.getElementById("root")!)
const params = new URLSearchParams(location.search)

if (VITRINE) {
  // Vitrine publique (`npm run build:vitrine`) : jeu de données fictif, sans Supabase ni Twitch, sans Réglages.
  // Constante de build : dans le build normal, ce bloc et src/vitrine.ts (donc la démo) disparaissent du bundle.
  import("./vitrine").then((m) => {
    m.installVitrine() // avant le rendu : l'adresse et les drapeaux sont lus au montage
    root.render(<App />)
    m.demarrerDemo()
  })
} else if (import.meta.env.DEV && params.has("artlab")) {
  // Overlap Art Lab (LOT 01, dev uniquement) : exclu du build de production.
  import("./dev/art-lab/ArtLab").then((m) => root.render(<m.ArtLab />))
} else if (import.meta.env.DEV && params.get("proto") === "d7") {
  // Prototype isolé D7 (dev uniquement) : exclu du build de production.
  import("./dev/d7-logo/D7LogoProto").then((m) => root.render(<m.D7LogoProto />))
} else if (import.meta.env.DEV && params.get("proto") === "d9") {
  // Prototype isolé D9 (dev uniquement) : exclu du build de production.
  import("./dev/d9-planet/D9PlanetProto").then((m) => root.render(<m.D9PlanetProto />))
} else {
  root.render(<App />)

  // Mode démo (développement seulement) : http://localhost:5173/?demo
  if (import.meta.env.DEV && params.has("demo")) {
    import("./dev/demo").then((m) => m.installDemo())
  }
}
