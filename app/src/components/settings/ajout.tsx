// Réglages, « Chaînes » : les deux façons d'ajouter, à côté de la scène. Recherche d'un streamer (la réponse vient de l'ancien code), ou
// liste collée, ajoutée sans rien retirer.
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type RefObject } from "react"
import { fmt } from "@/lib/format"
import { Avis, nb } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { Planete } from "@/playful/planete"
import type { BulkTone, SettingsData } from "@/legacy/bridge"
import { Etat } from "./etat"

type Trouve = NonNullable<SettingsData["addSearch"]>["items"][number]

const langues = new Intl.DisplayNames(["fr"], { type: "language" })

/** Ligne sous le nom d'un résultat : pseudo, direct et audience, jeu, langue. */
function decrire(x: Trouve) {
  if (x.unchecked) return "Pseudo non vérifié sur Twitch"
  const direct = !x.live ? "" : x.viewers == null ? "en direct" : `en direct, ${fmt(x.viewers)} viewers`
  return nb([x.login, direct, x.game, x.lang.length === 2 ? langues.of(x.lang) : ""].filter(Boolean).join(" · "))
}

/** Flèches haut et bas : passe de la saisie aux boutons « Ajouter » ; Échap revient à la saisie. */
function fleches(e: KeyboardEvent<HTMLFormElement>, champ: HTMLInputElement | null) {
  if (e.key === "Escape") { e.preventDefault(); champ?.focus(); champ?.select(); return }
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return
  const arrets: (HTMLElement | null)[] = [champ, ...e.currentTarget.querySelectorAll<HTMLButtonElement>("[data-resultat]:not(:disabled)")]
  const suivant = arrets[arrets.indexOf(document.activeElement as HTMLElement) + (e.key === "ArrowDown" ? 1 : -1)]
  if (suivant) { e.preventDefault(); suivant.focus() }
}

/** Message de la recherche : un échec est encadré ; attente, rien trouvé et pseudo invalide restent une ligne. */
const Message = ({ texte }: { texte: string }) =>
  texte.startsWith("Recherche impossible") ? <Avis erreur>{texte}</Avis> : <Etat texte={texte} ton={/^(Recherche…|Aucun)/.test(texte) ? "idle" : undefined} />

export function Recherche({ d, champ }: { d: SettingsData; champ: RefObject<HTMLInputElement | null> }) {
  const [saisie, setSaisie] = useState("")
  const q = saisie.trim()
  const plein = d.chanLimit != null && d.chans.length >= d.chanLimit

  useEffect(() => champ.current?.focus(), [champ])
  // La recherche part toute seule, un court instant après la dernière frappe.
  useEffect(() => {
    const t = setTimeout(() => void window.runAddSearch?.(q.length >= 2 ? q : ""), 350)
    return () => clearTimeout(t)
  }, [q, d.apiReady])

  const res = q.length >= 2 ? d.addSearch : null
  return (
    <form role="region" aria-label="Rechercher un streamer" className="pi-carte pi-bloc pi-ajout" onKeyDown={(e) => fleches(e, champ.current)} onSubmit={(e) => { e.preventDefault(); void window.runAddSearch?.(q) }}>
      <label htmlFor="reg-recherche">Rechercher un streamer</label>
      <div className="pi-champ"><Ic n="loupe" />
        <input id="reg-recherche" ref={champ} type="text" value={saisie} onChange={(e) => setSaisie(e.target.value)} placeholder="Nom de la chaîne Twitch…" autoComplete="off" spellCheck={false} aria-describedby="reg-recherche-aide" />
      </div>
      <p id="reg-recherche-aide" className="pi-note">{d.apiReady ? "Nom, pseudo ou adresse twitch.tv, dès deux lettres. Flèches pour parcourir les résultats." : nb("Sans API Twitch dans ce navigateur, tape le pseudo exact ou l’adresse twitch.tv. Pour chercher par nom, configure l’API dans la section « Source et API ».")}</p>
      {res && (
        <div className="pi-resultats">
          {res.msg && <Message texte={res.msg} />}
          {res.items.length > 0 && (
            <ul>
              {res.items.map((x) => (
                <li key={x.login}>
                  {x.img ? <Planete c={x.login} color="#8796c8" img={x.img} /> : <span aria-hidden className="pi-inconnu">{x.name[0]?.toUpperCase()}</span>}
                  <p><b>{x.name}</b><small>{decrire(x)}</small></p>
                  <button type="button" className="pi-btn pi-clair" data-resultat="" disabled={x.followed || plein} aria-label={x.followed ? undefined : `Ajouter ${x.name}`}
                    onClick={() => { window.addFromSearch?.(x.login, x.img); champ.current?.focus() }}>
                    <Ic n={x.followed ? "coche" : "plus"} />{x.followed ? "Suivie" : "Ajouter"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </form>
  )
}

/**
 * Champ et compte rendu de l'ajout en bloc, gardés hors du composant : avec la base, la réponse arrive plus tard, et fermer le panneau
 * ou changer d'onglet ne doit pas perdre la liste. garder : un envoi à la base est en cours ou a laissé quelque chose dans le champ.
 */
interface EnBloc { texte: string; bilan: string; ton?: BulkTone; envoi: boolean; garder: boolean }
const vide: EnBloc = { texte: "", bilan: "", envoi: false, garder: false }
let bloc = vide
const abonnes = new Set<() => void>()
const abonner = (f: () => void) => (abonnes.add(f), () => void abonnes.delete(f))
function changer(x: Partial<EnBloc>) {
  bloc = { ...bloc, ...x }
  abonnes.forEach((f) => f())
}

/** Ajout en bloc : une liste collée, ajoutée sans rien retirer. */
export function EnListe({ limite }: { limite: number | null }) {
  const { texte, bilan, ton, envoi } = useSyncExternalStore(abonner, () => bloc)
  const champ = useRef<HTMLTextAreaElement>(null)
  useEffect(() => champ.current?.focus(), [])
  // rien à garder (mode local, liste jamais envoyée, ajout réussi) : fermer le panneau efface tout
  useEffect(() => () => { if (!bloc.garder) bloc = vide }, [])
  const ajouter = () => {
    if (bloc.envoi) return
    const r = window.addChanList?.(texte)
    if (!r) return
    if (r.result) {
      // le champ garde tout et ne se modifie plus jusqu'à la réponse : pas de double envoi, rien de tapé entre-temps à écraser
      changer({ envoi: true, garder: true, ton: "idle", bilan: `${r.added} chaîne${r.added > 1 ? "s" : ""} en cours d'envoi à la base. La liste reste dans le champ jusqu'à la réponse.` })
      champ.current?.focus() // le bouton s'éteint pendant l'envoi : le clavier revient au champ
      void r.result.then((x) => changer({ envoi: false, garder: !!x.rest, texte: x.rest, bilan: x.report, ton: x.tone }))
      return
    }
    // sans envoi à la base : il ne reste dans le champ que ce qui n'a pas pu être ajouté, pour le corriger
    const reste = [...r.invalid, ...r.over].join("\n")
    changer({
      texte: reste,
      garder: limite != null && !!reste,
      // avec la base, rien n'a été envoyé : jamais en vert
      ton: limite == null ? undefined : reste ? "bad" : "idle",
      bilan: [
        !r.added ? "Aucune chaîne ajoutée" : `${r.added} ajoutée(s)`,
        r.already ? `${r.already} déjà suivie(s)` : "",
        r.invalid.length ? `pseudo(s) invalide(s) : ${r.invalid.join(", ")}` : "",
        r.over.length ? `au-delà de la limite de ${limite} : ${r.over.join(", ")}` : "",
      ].filter(Boolean).join(" · "),
    })
    champ.current?.focus()
  }
  return (
    <form role="region" aria-label="Ajouter plusieurs chaînes" className="pi-carte pi-bloc pi-form pi-ajout" aria-busy={envoi} onSubmit={(e) => { e.preventDefault(); ajouter() }}>
      <label htmlFor="reg-liste">Liste de chaînes</label>
      <textarea id="reg-liste" ref={champ} className="pi-mono" value={texte} readOnly={envoi} onChange={(e) => changer({ texte: e.target.value, garder: bloc.garder && !!e.target.value.trim() })} rows={3} spellCheck={false} aria-describedby="reg-liste-aide" />
      <p id="reg-liste-aide" className="pi-note">Pseudos ou adresses twitch.tv, séparés par des espaces, des virgules ou des retours à la ligne. Aucune chaîne déjà suivie n’est retirée.</p>
      <div className="pi-form-b">
        <Etat texte={bilan} ton={ton} />
        <button type="submit" className="pi-btn pi-vif" disabled={envoi || !texte.trim()}><Ic n="plus" />{envoi ? "Envoi…" : "Ajouter la liste"}</button>
      </div>
    </form>
  )
}
