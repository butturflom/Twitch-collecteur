// Réglages : chaînes non suivies qui ont raidé des chaînes suivies (table raid_events, lue par raidSuggestions() dans legacy.js).
// Une aide pour choisir quoi suivre : on montre des faits (raids, viewers annoncés, vers qui), sans note ni prédiction.
// Repliées d'abord : la lecture des raids ne part qu'à l'ouverture.
import { useEffect, useRef, useState } from "react"
import { fmt } from "@/lib/format"
import { Avis, nb, pluriel, Tableau, type Colonne } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import type { RaidSuggestions, SettingsData } from "@/legacy/bridge"

const dates = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "Europe/Paris" })
/** « 23 déc. », jamais coupé entre le jour et le mois */
const jour = (t: Parameters<typeof dates.format>[0]) => dates.format(t).replace(/ /g, "\u00a0")
const PAGE = 10

const vers = (to: string[]) => (to.length > 3 ? `${to.slice(0, 3).join(", ")} et ${to.length - 3} ${pluriel(to.length - 3, "autre")}` : to.join(", "))

export function Suggestions({ d }: { d: SettingsData }) {
  const [ouvert, setOuvert] = useState(false)
  return (
    <div role="region" aria-label="Suggestions d’après les raids" className="pi-carte pi-bloc pi-rsug">
      <button type="button" className="pi-repli" aria-expanded={ouvert} aria-controls="reg-suggestions" onClick={() => setOuvert((o) => !o)}>
        <Ic n="fusee" vif />
        <span><b>{ouvert ? "Masquer les suggestions d’après les raids" : "Suggestions d’après les raids"}</b><small>Chaînes que tu ne suis pas et qui ont raidé les tiennes</small></span>
        <Ic n="bas" />
      </button>
      <div id="reg-suggestions" hidden={!ouvert}>{ouvert && <Liste d={d} />}</div>
    </div>
  )
}

type Ligne = RaidSuggestions["items"][number]

function Liste({ d }: { d: SettingsData }) {
  const [data, setData] = useState<RaidSuggestions | null>()
  const [erreur, setErreur] = useState("")
  const [vues, setVues] = useState(PAGE)
  const [essais, setEssais] = useState(0)
  const cadre = useRef<HTMLDivElement>(null)
  const plein = d.chanLimit != null && d.chans.length >= d.chanLimit
  const suivies = new Set(d.chans.map((x) => x.c))

  // relu quand la source change ; ajouter ou retirer une chaîne ne relance pas de requête (l'ancien code garde la réponse 10 min)
  useEffect(() => {
    let parti = false
    setData(undefined)
    setErreur("")
    void (async () => {
      try {
        const r = (await window.raidSuggestions?.()) ?? null
        if (!parti) setData(r)
      } catch (e) {
        if (!parti) setErreur(e instanceof Error ? e.message : String(e))
      }
    })()
    return () => { parti = true }
  }, [d.mode, d.sbUrl, d.sbCode, essais])

  if (erreur) return <Avis erreur><b>Lecture impossible{"\u00a0"}:</b> {erreur} <button type="button" className="pi-lien-txt" onClick={() => setEssais(essais + 1)}>Réessayer</button></Avis>
  if (data === undefined) return <p role="status" className="pi-expl">Lecture des raids…</p>
  if (data === null) return <p className="pi-expl">Disponible avec la base Supabase du collecteur : les raids y sont enregistrés.</p>
  if (!data.items.length) return <p className="pi-expl">Aucune chaîne à proposer pour l’instant. Si la base contient des raids, vérifie le code du tableau de bord.</p>

  // le bouton d'une chaîne ajoutée s'éteint : le clavier passe au suivant
  const suivre = (c: string) => {
    const b = [...(cadre.current?.querySelectorAll<HTMLButtonElement>("[data-suivre]:not(:disabled)") ?? [])]
    const i = b.findIndex((x) => x.dataset.suivre === c)
    ;(b[i + 1] ?? b[i - 1])?.focus()
    window.addFromSearch?.(c, "")
  }
  // « Voir plus » disparaît avec la dernière page : le clavier passe alors à la première ligne ajoutée
  const plus = () => {
    const debut = vues
    setVues(vues + PAGE)
    if (vues + PAGE >= data.items.length) requestAnimationFrame(() => cadre.current?.querySelectorAll<HTMLElement>("tbody .pi-qui")[debut]?.focus())
  }
  const cols: Colonne<Ligne>[] = [
    { tete: <span className="pi-lu">Rang</span>, classe: "pi-rang", cell: (_, i) => i + 1 },
    { tete: "Chaîne", gauche: true, cell: (x) => (
      <>
        <a href={`https://www.twitch.tv/${x.c}`} target="_blank" rel="noreferrer" className="pi-qui" data-lien="" title={`${x.c} sur Twitch (nouvel onglet)`}><span aria-hidden className="pi-inconnu">{x.c[0].toUpperCase()}</span><span>{x.c}</span></a>
        {/* au téléphone, les colonnes du milieu tiennent sous le nom */}
        <small className="pi-rsug-t">{nb(`${fmt(x.raids)} ${pluriel(x.raids, "raid")} · ${fmt(x.viewers)} ${pluriel(x.viewers, "viewer")}`)}<br />{nb(`vers ${vers(x.to)} · ${jour(x.last)}`)}</small>
      </>
    ) },
    { tete: "Raids", classe: "pi-rsug-l", cell: (x) => nb(fmt(x.raids)) },
    { tete: "Viewers envoyés", classe: "pi-rsug-l", cell: (x) => <b>{nb(fmt(x.viewers))}</b> },
    { tete: "Vers", gauche: true, classe: "pi-rsug-l pi-rsug-v", cell: (x) => vers(x.to) },
    { tete: "Dernier", classe: "pi-rsug-l", cell: (x) => jour(x.last) },
    { tete: <span className="pi-lu">Suivre</span>, cell: (x) => {
      const deja = suivies.has(x.c)
      return <button type="button" className="pi-btn pi-clair" data-suivre={x.c} disabled={plein || deja} aria-label={deja ? undefined : `Suivre ${x.c}`} onClick={() => suivre(x.c)}><Ic n={deja ? "coche" : "plus"} />{deja ? "Suivie" : "Suivre"}</button>
    } },
  ]
  return (
    <div ref={cadre}>
      <p className="pi-note">{data.since ? `Depuis le ${jour(data.since)}, classées` : "Classées"} par viewers envoyés à tes chaînes en raid. Les viewers sont ceux que Twitch annonce au moment du raid.</p>
      {plein && <p role="status" className="pi-note">Tu suis déjà {d.chanLimit} chaînes, le maximum : retire-en une avant d’ajouter.</p>}
      <Tableau cols={cols} rows={data.items.slice(0, vues)} cle={(x) => x.c} label="Chaînes suggérées d’après les raids" />
      <div className="pi-rsug-p">
        {vues < data.items.length && <button type="button" className="pi-btn pi-clair pi-suite" onClick={plus}><Ic n="bas" />Voir plus</button>}
        <p className="pi-note">{Math.min(vues, data.items.length)} sur {data.items.length}. Seules comptent les chaînes avec au moins 2 raids ou 20 viewers envoyés.</p>
      </div>
    </div>
  )
}
