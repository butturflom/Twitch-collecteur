// Build du prototype OPT-T5, à part du build normal : npx vite build --config src/dev/t5-par-chaine/vite.config.ts
import path from "node:path"
import { defineConfig, type Plugin } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { viteSingleFile } from "vite-plugin-singlefile"

/** L'ancien code porte en dur la liste de départ avec de vrais noms de chaînes et des langues forcées par chaîne
 * (jamais affichées ici) : on les retire du fichier livré. */
const sansVraisNoms = (): Plugin => ({
  name: "t5-sans-vrais-noms",
  enforce: "pre",
  transform(code, id) {
    if (!/legacy[\\/](legacy\.js|legacy-markup\.html)|components[\\/]map[\\/]sheet\.tsx/.test(id)) return null
    return code.replace(/const LANG_FIX=\{[\s\S]*?\};/, "const LANG_FIX={};").replace(/\b(etoiles|xari|gotaga|kamet0)\b/gi, "orbitale")
  },
})

export default defineConfig({
  root: import.meta.dirname,
  plugins: [sansVraisNoms(), react(), tailwindcss(), viteSingleFile()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "../..") } },
  build: { outDir: "dist", emptyOutDir: true },
})
