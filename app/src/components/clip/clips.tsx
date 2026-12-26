// Clip → « Clips et chat » : les clips les plus vus que le chat couvre, triables par vues, messages par minute ou multiplicateur.
import { useState } from "react"
import { VITRINE } from "@/lib/mode-vitrine"
import { Info, nb, Qui, Seg, Tableau, Titre, type Colonne } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import type { ClipRow, ClipTabData } from "@/legacy/bridge"
import { Multiplicateur, Quand } from "./cellules"
import { f, p } from "./tete"

type Tri = "views" | "m" | "score"
const TRIS: { k: Tri; label: string }[] = [{ k: "views", label: "Vues" }, { k: "m", label: "Msg/min" }, { k: "score", label: "vs normal" }]
const ESTIME = "Moment estimé : la position exacte dans le replay n’est pas connue."

export function Clips({ d, auj }: { d: ClipTabData; auj: boolean }) {
  const [tri, setTri] = useState<Tri>("views")
  const c = d.clips
  const rows = c ? [...c.rows].sort((a, b) => (b[tri] ?? -1) - (a[tri] ?? -1)) : []
  const haut = Math.max(...rows.map((r) => r.score ?? -1))
  const cols: Colonne<ClipRow>[] = [
    { tete: "Quand", gauche: true, classe: d.all ? undefined : "pi-colle", cell: (r) => <><Quand w={r.when} auj={auj} />{!r.exact && <span className="pi-est" role="img" aria-label="moment estimé" title={ESTIME}>~</span>}</> },
    ...(d.all ? [{ tete: "Chaîne", gauche: true, classe: "pi-colle", cell: (r: ClipRow) => <Qui who={r} /> }] : []),
    { tete: "Clip", gauche: true, cell: (r) => <span className="pi-coupe pi-clip-t" title={r.title}>{r.title || "—"}</span> },
    { tete: "Vues", cell: (r) => f(r.views) },
    { tete: "Msg/min", cell: (r) => (r.m == null ? "—" : f(r.m)) },
    { tete: "vs normal", cell: (r) => <Multiplicateur x={r.score} haut={r.score != null && r.score === haut} /> },
    { tete: "En vague", titre: "Part des messages de cette minute repris en chœur", cell: (r) => p(r.wave) },
    ...(VITRINE ? [] : [{ tete: <span className="pi-lu">Clip sur Twitch</span>, cell: (r: ClipRow) => (
      <a href={`https://clips.twitch.tv/${encodeURIComponent(r.id)}`} target="_blank" rel="noopener" className="pi-btn pi-clair pi-ext" aria-label={`Clip « ${r.title || r.when} » sur Twitch (nouvel onglet)`}>Clip<Ic n="sortir" /></a>
    ) }]),
  ]
  return (
    <div role="region" aria-label="Clips et chat" className="pi-carte pi-bloc pi-clip-b">
      {/* le tri porte sur ces clips-là, les plus vus : on le dit dès qu'il y en a d'autres */}
      <Titre couvert="textes" depuis={c?.since} icone="pellicule" fin={rows.length > 1 && <>{c!.total > rows.length && <span className="pi-unite">les {rows.length} plus vus</span>}<span className="pi-unite">Trier par</span><Seg className="pi-petit" label="Trier les clips" value={tri} onChange={setTri} choix={TRIS} /></>} info={
        <Info titre="Clips et chat" label="Comment les clips sont comparés au chat">
          <p>Les meilleurs clips de la période (jusqu’à 100 par chaîne), placés sur la minute exacte du live grâce à leur position dans le replay. Le tableau montre les 12 plus vus.</p>
          {c?.archived && <p>Les clips de plus de 30 jours ne sont plus gardés un par un{"\u00a0"}: les chiffres les comptent tous, mais seuls les 3 plus vus de chaque chaîne et de chaque jour peuvent apparaître dans le tableau.</p>}
          <p><b>vs normal</b>{"\u00a0"}: le chat pendant le clip, comparé aux 20 minutes d’avant. Un clip sur un pic de chat est un vrai moment fort.</p>
          <p><b>En vague</b>{"\u00a0"}: part des messages de cette minute repris en chœur par plusieurs personnes.</p>
        </Info>
      }>Clips et chat</Titre>
      {rows.length > 0 ? <Tableau cols={cols} rows={rows} cle={(r) => r.id} label="Clips et chat" />
        : <p className="pi-expl">{c ? "Les clips sont relevés, mais le chat de cette période ne les couvre pas encore (le détail minute par minute n’est gardé que quelques jours)."
          : "Aucun clip relevé sur cette période. Le collecteur 1.2 récupère les meilleurs clips de chaque chaîne (7 jours au démarrage, puis toutes les 15 minutes)."}</p>}
      {rows.some((r) => !r.exact) && <p className="pi-note">~{"\u00a0"}{nb(ESTIME[0].toLowerCase() + ESTIME.slice(1))}</p>}
    </div>
  )
}
