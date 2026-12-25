// Fenêtres des Rosters : créer ou modifier un roster, choisir ses chaînes, confirmer sa suppression. Le cadre est commun
// (FenetrePilotee, playful/briques.tsx) ; seul son contenu change.
import { useState } from "react"
import { nb } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { Planete } from "@/playful/planete"
import type { RosterChannel } from "@/legacy/bridge"
import { nChaines } from "./chevauchement"
import type { Roster } from "./donnees"

/** Champ de recherche avec sa loupe ; label : nom lu, le champ n'a pas de libellé visible. */
export const Recherche = ({ label, value, onChange, placeholder, disabled, id, auto }: { label: string; value: string; onChange: (v: string) => void; placeholder: string; disabled?: boolean; id?: string; auto?: boolean }) => (
  <div className="pi-champ">
    <Ic n="loupe" />
    <input id={id} type="text" autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} disabled={disabled} aria-label={label} autoFocus={auto} />
  </div>
)

/** Création (sans roster) ou modification du nom et de la description. */
export function Formulaire({ roster, onSubmit, onCancel }: { roster?: Roster; onSubmit: (name: string, description: string) => void; onCancel: () => void }) {
  const [name, setName] = useState(roster?.name ?? "")
  const [description, setDescription] = useState(roster?.description ?? "")
  return (
    <>
      <p>{roster ? "Modifie les informations de ce groupe de chaînes." : "Donne un nom et une description à ton nouveau groupe de chaînes."}</p>
      <form className="pi-form" onSubmit={(e) => { e.preventDefault(); if (name.trim()) onSubmit(name.trim(), description.trim()) }}>
        <label htmlFor="roster-name">Nom du roster</label>
        <input id="roster-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" placeholder="ex. : créateurs indé, streamers amis…" />
        <label htmlFor="roster-description">Description (facultatif)</label>
        <textarea id="roster-description" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Une courte description du thème ou de l’organisation…" />
        <div className="pi-form-b">
          <button type="button" className="pi-btn pi-clair" onClick={onCancel}>Annuler</button>
          <button className="pi-btn pi-vif" disabled={!name.trim()}>{roster ? "Sauvegarder" : "Créer et choisir les chaînes"}</button>
        </div>
      </form>
    </>
  )
}

/** Choix des chaînes d'un roster parmi les chaînes suivies : chaque clic est gardé aussitôt. */
export function ChoixChaines({ roster, chans, onToggle, onFini }: { roster: Roster; chans: RosterChannel[]; onToggle: (c: string, on: boolean) => void; onFini: () => void }) {
  const [q, setQ] = useState("")
  const dedans = new Set(roster.channels)
  const list = chans.filter((c) => c.c.includes(q.trim().toLowerCase()))
  return (
    <>
      <p>Clique sur une chaîne suivie pour l’ajouter au roster ou l’en retirer.</p>
      <Recherche label="Filtrer les chaînes suivies" value={q} onChange={setQ} placeholder="Filtrer les chaînes suivies…" auto />
      <div className="pi-pils pi-choix-c">
        {list.map((c) => {
          const on = dedans.has(c.c)
          return <button key={c.c} type="button" className="pi-pil pi-plein" aria-pressed={on} onClick={() => onToggle(c.c, !on)}><Planete {...c} /><span>{c.c}</span>{on && <Ic n="coche" />}</button>
        })}
        {!list.length && <p className="pi-note">{chans.length ? "Aucune chaîne suivie ne correspond." : "Aucune chaîne suivie pour l’instant."}</p>}
      </div>
      <div className="pi-form-b">
        <p role="status" className="pi-note">{roster.channels.length ? nChaines(roster.channels.length) : "Aucune chaîne"} dans le roster.</p>
        <button type="button" className="pi-btn pi-vif" onClick={onFini}>Terminé</button>
      </div>
    </>
  )
}

export const Suppression = ({ roster, onSupprimer, onCancel }: { roster: Roster; onSupprimer: () => void; onCancel: () => void }) => (
  <>
    <p>{nb(`« ${roster.name} »`)} sera retiré de ce navigateur. Les chaînes restent suivies. Cette action est irréversible.</p>
    <div className="pi-form-b">
      <button type="button" className="pi-btn pi-clair" onClick={onCancel}>Annuler</button>
      <button type="button" className="pi-btn pi-rouge" onClick={onSupprimer}>Supprimer</button>
    </div>
  </>
)
