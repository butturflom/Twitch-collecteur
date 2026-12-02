// Prototype R5 : mesure la fluidité de la Carte dense (planetes-proto.html?banc) dans Chrome, par le protocole DevTools.
// Aucune dépendance (WebSocket natif de Node 22+). Profil Chrome temporaire, jetable.
//   node app/src/dev/planetes/mesurer.mjs            -> fenêtre réelle (GPU, vsync) : la mesure qui compte
//   node app/src/dev/planetes/mesurer.mjs headless   -> sans écran : chiffres indicatifs seulement
//   ajouter « zoom » pour le pire cas (zoom continu, les images sont redimensionnées à chaque image)
//   ajouter « lent » pour ralentir le processeur 4 fois (portable modeste)
import { spawn } from "node:child_process"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const args = process.argv.slice(2), headless = args.includes("headless"), zoom = args.includes("zoom"), lent = args.includes("lent")
const chrome = process.env.CHROME || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
const page = pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), "planetes-proto.html")).href + "?banc&carte" + (zoom ? "&zoom" : "")
const profil = mkdtempSync(join(tmpdir(), "planetes-chrome-")), port = 9300 + Math.floor(Math.random() * 500)
const proc = spawn(chrome, [`--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, "--no-first-run", "--no-default-browser-check",
  "--window-size=1440,1000", // une fenêtre cachée par d'autres ne doit pas être mise en pause pendant la mesure
  "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--disable-background-timer-throttling",
  ...(headless ? ["--headless=new"] : []), page], { stdio: "ignore" })
const attendre = (ms) => new Promise((r) => setTimeout(r, ms))
let ws
try {
  let cible
  for (let i = 0; i < 50 && !cible; i++) { await attendre(300); try { cible = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page") } catch {} }
  if (!cible) throw new Error("Chrome ne répond pas")
  ws = new WebSocket(cible.webSocketDebuggerUrl); await new Promise((r, k) => { ws.onopen = r; ws.onerror = k })
  let id = 0; const enAttente = new Map()
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (enAttente.has(m.id)) { enAttente.get(m.id)(m); enAttente.delete(m.id) } }
  const evaluer = (expr) => new Promise((r) => { const n = ++id; enAttente.set(n, r); ws.send(JSON.stringify({ id: n, method: "Runtime.evaluate", params: { expression: expr, returnByValue: true } })) })
  // « lent » : processeur ralenti 4 fois (émulation DevTools ; le GPU n'est pas ralenti), pour imiter un portable modeste
  if (lent) await new Promise((r) => { const n = ++id; enAttente.set(n, r); ws.send(JSON.stringify({ id: n, method: "Emulation.setCPUThrottlingRate", params: { rate: 4 } })) })
  let res
  for (let i = 0; i < 150 && !res; i++) { await attendre(1000); const t = (await evaluer("document.title")).result?.result?.value || ""; if (t.startsWith("BANC ")) res = JSON.parse(t.slice(5)) }
  if (!res) throw new Error("pas de résultat en 150 s")
  const ua = (await evaluer("navigator.userAgent")).result.result.value
  console.log(`${/Headless/.test(ua) ? "headless" : "fenêtre réelle"}${zoom ? ", zoom continu" : ""}${lent ? ", processeur ralenti ×4" : ""} — ${ua.match(/Chrome\/[\d.]+/)?.[0]}`)
  const n = (v, d) => (typeof v === "number" ? v.toFixed(d) : "–")
  for (const [k, v] of Object.entries(res)) if (v && typeof v === "object") console.log(`  ${k.padEnd(9)} médiane ${n(v.fps, 1)} i/s · 5e centile ${n(v.p5, 1)} i/s · script ${n(v.js, 2)} ms · ${v.n} images${v.compo != null ? ` · composition de 100 planètes ${n(v.compo, 0)} ms` : ""}`)
} finally {
  try { ws?.close() } catch {}
  proc.kill(); await attendre(800); try { rmSync(profil, { recursive: true, force: true }) } catch {}
}
