// Morceaux communs aux blocs de « Par chaîne » : nom d'une chaîne qui s'ouvre, liste à barre avec rang, états d'une lecture.
import type { ReactNode } from "react"
import { VITRINE } from "@/lib/mode-vitrine"
import { Avis, Jauge, LienReglages, Seg, useApres } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { Planete } from "@/playful/planete"
import type { Who } from "@/legacy/bridge"

/** Le nom d'une chaîne : ouvre « Par chaîne » si elle est suivie (data-open, géré par le pont legacy), sinon Twitch. */
export function Nom({ c, suivie = true }: { c: string; suivie?: boolean }) {
  if (suivie) return <button type="button" className="pi-nm" data-open={c} title={`${c} : voir le détail dans Par chaîne`}>{c}</button>
  // vitrine : aucun lien vers Twitch (un nom fictif pourrait coïncider avec un vrai compte)
  if (VITRINE) return <b className="pi-nm">{c}</b>
  return <a className="pi-nm" href={`https://www.twitch.tv/${encodeURIComponent(c)}`} target="_blank" rel="noreferrer" title={`${c} : ouvrir sur Twitch`}><span>{c}</span><Ic n="sortir" /></a>
}

/** L'autre chaîne d'un raid : sa planète si elle est suivie, sinon un repère neutre avec son initiale. */
export const Raideur = ({ who, suivie }: { who: Who; suivie: boolean }) => (suivie ? <Planete {...who} /> : <span className="pi-neu" aria-hidden>{who.c.slice(0, 1).toUpperCase()}</span>)

export const EnDirect = () => <span className="pi-dir"><i />en direct</span>

export interface Rang { who: Who; valeur: ReactNode; part: number; /** à côté du nom */ plus?: ReactNode; /** sous la barre */ sous?: ReactNode }

/** Chaînes classées, avec une barre relative à la première. */
export const Rangs = ({ rows, label, peu }: { rows: Rang[]; label: string; /** peu de lignes : groupées en haut du bloc */ peu?: boolean }) => (
  <ol className="pi-rgs" aria-label={label} data-peu={peu ? "" : undefined}>
    {rows.map((r, i) => (
      <li key={r.who.c}>
        <span className="pi-rg">{i + 1}</span><Planete {...r.who} />
        <div>
          <p><span className="pi-rgs-n"><Nom c={r.who.c} />{r.plus}</span>{r.valeur != null && <span className="pi-rgs-v">{r.valeur}</span>}</p>
          <Jauge part={r.part} />
          {r.sous}
        </div>
      </li>
    ))}
  </ol>
)

/** Pendant une lecture : rien tout de suite (un chargement rapide ne clignote pas), puis ce qui se lit. */
export function Lecture({ children }: { children: ReactNode }) {
  return useApres(400) ? <p className="pi-expl" role="status">{children}</p> : null
}

/** Ce que demande un bloc lu dans la base quand elle n'est pas reliée, ou pas à jour. */
export const BaseAJour = ({ children }: { children: ReactNode }) => (
  <Avis>{children} une base Supabase à jour. Relie la base dans <LienReglages /> ; si elle est déjà reliée, rejoue schema.sql dans le SQL Editor de Supabase.</Avis>
)

/** Lecture en échec : ce qui n'a pas pu être lu, le message reçu, et de quoi réessayer quand le bloc le permet. */
export const Echec = ({ titre, msg, onRetry }: { titre: string; msg?: ReactNode; onRetry?: () => void }) => (
  <Avis erreur>
    <b>{titre}</b> {msg != null && <>Message reçu : <code>{msg}</code></>}
    {onRetry && <button type="button" className="pi-btn pi-clair pi-reessayer" onClick={onRetry}><Ic n="tourne" />Réessayer</button>}
  </Avis>
)

/** Durée de l'historique (30 ou 90 jours), la même dans les deux onglets qui le lisent. */
export type Days = 30 | 90
export const Duree = ({ days, setDays, label }: { days: Days; setDays: (d: Days) => void; label: string }) => (
  <Seg className="pi-petit" label={label} value={String(days)} onChange={(k) => setDays(k === "90" ? 90 : 30)} choix={[{ k: "30", label: "30 jours" }, { k: "90", label: "90 jours" }]} />
)
