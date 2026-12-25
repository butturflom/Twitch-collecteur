// Choix du thème, en pied de menu : clair, sombre ou celui du système. Rien ne s'affiche si le thème clair n'est pas disponible
// (THEME_CLAIR_EN_PRODUCTION coupé, main.tsx) : il n'y aurait rien à choisir. Sans choix, le sombre est retenu (lib/theme.ts).
import { choisirTheme, useTheme, type Theme } from "@/lib/theme"
import { Ic, type NomIcone } from "./icones"

const CHOIX: { k: Theme; nom: string; icone: NomIcone }[] = [
  { k: "clair", nom: "Clair", icone: "soleil" },
  { k: "sombre", nom: "Sombre", icone: "lune" },
  { k: "systeme", nom: "Système", icone: "ecran" },
]

export function ChoixTheme() {
  const { choix, disponible } = useTheme()
  if (!disponible) return null
  return (
    <div className="pi-theme" role="group" aria-label="Thème">
      <div className="pi-seg">
        {CHOIX.map((t) => (
          <button key={t.k} type="button" aria-pressed={choix === t.k} aria-label={t.nom} title={t.k === "systeme" ? "Suivre le thème du système" : `Thème ${t.nom.toLowerCase()}`} onClick={() => choisirTheme(t.k)}>
            <Ic n={t.icone} /><span>{t.nom}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
