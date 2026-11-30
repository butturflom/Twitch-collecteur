import { createRoot } from "react-dom/client"
import "./index.css"
import App from "./App"

// Pas de <StrictMode> : il monte les composants deux fois en développement,
// et l'ancien code (injecté une seule fois) n'aime pas que ses éléments soient recréés.
const root = createRoot(document.getElementById("root")!)
const params = new URLSearchParams(location.search)

if (import.meta.env.DEV && params.has("artlab")) {
  // Overlap Art Lab (LOT 01, dev uniquement) : exclu du build de production.
  import("./dev/art-lab/ArtLab").then((m) => root.render(<m.ArtLab />))
} else {
  root.render(<App />)

  // Mode démo (développement seulement) : http://localhost:5173/?demo
  if (import.meta.env.DEV && params.has("demo")) {
    import("./dev/demo").then((m) => m.installDemo())
  }
}
