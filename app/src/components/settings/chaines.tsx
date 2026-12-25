// Réglages, « Chaînes » : combien sont suivies, l'ajout (une par une ou en liste), la liste avec son filtre et le retrait confirmé, puis les
// suggestions d'après les raids.
import { useEffect, useRef, useState } from "react"
import { selectPageTab } from "@/components/ui/page-tabs"
import { fmt } from "@/lib/format"
import { nb, pluriel, Titre } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { useImages } from "@/playful/images"
import { Planete } from "@/playful/planete"
import { onFocusAdd, type SettingsData } from "@/legacy/bridge"
import { EnListe, Recherche } from "./ajout"
import { Etat } from "./etat"
import { Suggestions } from "./suggestions"
import { SETTINGS_TABS } from "./tabs-param"

type Panneau = "un" | "liste" | null

export function Chaines({ d }: { d: SettingsData }) {
  const [panneau, setPanneau] = useState<Panneau>(null)
  const champ = useRef<HTMLInputElement>(null)

  // « Ajouter un streamer » (menu) : ouvre la recherche et y place le curseur, même si une autre section était affichée.
  useEffect(() => onFocusAdd(() => {
    selectPageTab(SETTINGS_TABS, "chaines")
    setPanneau("un")
    setTimeout(() => { champ.current?.scrollIntoView({ block: "center" }); champ.current?.focus() }, 50)
  }), [])

  return (
    <>
      <div className="pi-r2 pi-reg-id" data-seul={panneau ? undefined : ""}>
        <Combien d={d} panneau={panneau} onPanneau={(p) => setPanneau(panneau === p ? null : p)} />
        {panneau === "un" && <Recherche d={d} champ={champ} />}
        {panneau === "liste" && <EnListe limite={d.chanLimit} />}
      </div>
      <Suivies d={d} />
      <Suggestions d={d} />
    </>
  )
}

/** Combien de chaînes sont suivies, et la limite du collecteur (aucune en mode local). */
function Combien({ d, panneau, onPanneau }: { d: SettingsData; panneau: Panneau; onPanneau: (p: "un" | "liste") => void }) {
  const img = useImages(), n = d.chans.length, max = d.chanLimit
  const libres = max != null ? Math.max(0, max - n) : null
  return (
    <div role="region" aria-label="Nombre de chaînes suivies" className="pi-carte pi-scene pi-premier pi-cha pi-dis pi-reg">
      <div className="pi-podium" aria-hidden><img src={img.atelier} alt="" /></div>
      <div className="pi-scene-t">
        <div className="pi-cha-l"><span className="pi-langue">{max != null ? "Liste lue par le collecteur" : "Liste de ce navigateur"}</span></div>
        <div className="pi-reg-n"><b>{nb(fmt(n))}{max != null && <i>{nb(`/ ${fmt(max)}`)}</i>}</b><strong>{pluriel(n, "chaîne suivie", "chaînes suivies")}</strong></div>
        {max != null && (
          <div role="meter" aria-label="Places utilisées" aria-valuemin={0} aria-valuemax={max} aria-valuenow={n} className="pi-jauge" data-or="" data-plein={libres === 0 ? "" : undefined}>
            <i style={{ width: `${n ? Math.min(100, Math.max(3, (n / max) * 100)) : 0}%` }} />
          </div>
        )}
        <p>
          {libres === 0 ? `Limite atteinte : le collecteur suit ${max} chaînes au maximum. Retire-en une avant d’en ajouter.`
            : libres != null ? `${nb(fmt(libres))} ${pluriel(libres, "place libre", "places libres")} : le collecteur suit ${max} chaînes au maximum.`
            : d.mode === "cloud" ? "Le collecteur les suivra une fois la base reliée, dans « Source et API »."
            : "Sans la base, le tableau de bord écoute lui-même ces chaînes, sans limite fixée."}
        </p>
        <div className="pi-actions">
          <button type="button" className="pi-btn pi-vif" data-ajouter="" aria-expanded={panneau === "un"} onClick={() => onPanneau("un")}>
            <Ic n={panneau === "un" ? "croix" : "plus"} />{panneau === "un" ? "Fermer la recherche" : "Ajouter un streamer"}
          </button>
          <button type="button" className="pi-btn pi-clair" aria-expanded={panneau === "liste"} onClick={() => onPanneau("liste")}>
            <Ic n={panneau === "liste" ? "croix" : "choisir"} />{panneau === "liste" ? "Fermer la liste" : "Ajouter plusieurs"}
          </button>
        </div>
      </div>
    </div>
  )
}

/** Toutes les chaînes suivies, filtrables ; le retrait demande une confirmation. */
function Suivies({ d }: { d: SettingsData }) {
  const [filtre, setFiltre] = useState("")
  const [arme, setArme] = useState("")
  const liste = useRef<HTMLUListElement>(null)
  /** Où rendre le clavier après « Garder » ou un retrait : le bouton de cette chaîne, ou l'ajout si la liste est vide. */
  const retour = useRef<string | null>(null)
  const f = filtre.trim().toLowerCase()
  const lignes = d.chans.filter((x) => x.c.includes(f)).sort((a, b) => a.c.localeCompare(b.c))

  useEffect(() => {
    if (arme || retour.current == null) return
    const vers = liste.current?.querySelector<HTMLButtonElement>(`[data-retirer="${retour.current}"]`) ?? document.querySelector<HTMLButtonElement>("[data-ajouter]")
    retour.current = null
    vers?.focus()
  }, [arme])
  const garder = () => { retour.current = arme; setArme("") }
  const retirer = (c: string, i: number) => { retour.current = (lignes[i + 1] ?? lignes[i - 1])?.c ?? ""; setArme(""); window.removeChan?.(c) }

  return (
    <div role="region" aria-label="Chaînes suivies" className="pi-carte pi-bloc pi-suivies">
      <Titre icone="planete" info={d.chans.length > 0 && <span className="pi-unite">{nb(fmt(d.chans.length))} {pluriel(d.chans.length, "chaîne")}</span>}
        fin={d.chans.length > 0 && (
          <label className="pi-champ"><Ic n="loupe" /><span className="pi-lu">Filtrer les chaînes suivies</span>
            <input type="text" value={filtre} onChange={(e) => { setFiltre(e.target.value); setArme("") }} placeholder="Filtrer les chaînes suivies…" autoComplete="off" spellCheck={false} />
          </label>
        )}>Chaînes suivies</Titre>
      <Etat texte={d.chansMsg} />
      {!lignes.length && <p className="pi-expl">{d.chans.length ? `Aucune chaîne suivie ne contient ${nb(`« ${filtre.trim()} »`)}.` : `Aucune chaîne suivie. Ajoute la première avec le bouton ${nb("« Ajouter un streamer »")}.`}</p>}
      <ul ref={liste} hidden={!lignes.length}>
        {lignes.map((x, i) => (arme === x.c ? (
          <li key={x.c} data-arme="" onKeyDown={(e) => { if (e.key === "Escape") garder() }}>
            <p><b>{x.c}</b><small>Les données déjà collectées restent.</small></p>
            <button type="button" className="pi-btn pi-rouge" onClick={() => retirer(x.c, i)}>Retirer {x.c}</button>
            <button type="button" className="pi-btn pi-clair" autoFocus onClick={garder}>Garder</button>
          </li>
        ) : (
          <li key={x.c}>
            <Planete {...x} />
            <button type="button" className="pi-suivie-n" data-open={x.c} data-lien="" title={`${x.c} : voir le détail dans Par chaîne`}>{x.c}</button>
            {x.live && <span className="pi-dir"><i />en direct</span>}
            <button type="button" className="pi-btn pi-clair pi-rond" data-retirer={x.c} aria-label={`Retirer ${x.c}`} title="Retirer" onClick={() => setArme(x.c)}><Ic n="poubelle" /></button>
          </li>
        )))}
      </ul>
    </div>
  )
}
