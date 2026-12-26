// Chat → « Comparaison » : les types de messages et l'ambiance, chaîne par chaîne (sur « Toutes les chaînes » seulement). Le fond d'une
// case dit où ce chiffre pèse le plus dans sa colonne ; le chiffre reste écrit. Les cases servent aussi à l'onglet Participation.
import type { CSSProperties } from "react"
import { pct } from "@/lib/format"
import { useClair } from "@/lib/teinte"
import { Info, nb, Qui, Tableau, Titre, type Colonne } from "@/playful/briques"
import type { ChatData } from "@/legacy/bridge"
import { f } from "./tete"

type LigneTypes = NonNullable<ChatData["kindRows"]>[number]
type LigneAmbiance = NonNullable<ChatData["moodRows"]>[number]

/** Une colonne à cases teintées : la valeur la plus haute de la colonne a la case la plus soutenue. */
export function teintee<R>(rows: R[], tete: string, lire: (r: R) => number | null, titre?: string, dit: (v: number) => string = pct): Colonne<R> {
  const max = Math.max(0, ...rows.map((r) => lire(r) ?? 0)) || 1
  return { tete, titre, cell: (r) => { const v = lire(r); return v == null || !isFinite(v) ? "—" : <span className="pi-teinte" style={{ "--k": `${Math.round((v / max) * 100)}%` } as CSSProperties}>{nb(dit(v))}</span> } }
}

export function Comparaison({ d }: { d: ChatData }) {
  const nuance = useClair() ? "foncée" : "claire"
  if (!d.all || (!d.kindRows && !d.moodRows)) return (
    <div role="region" aria-label="Comparaison des chaînes" className="pi-carte pi-bloc pi-a-voir">
      <p className="pi-expl">{d.all ? "Il faut au moins deux chaînes avec des messages analysés sur la période pour les comparer." : nb("La comparaison met les chaînes côte à côte : elle se lit sur « Toutes les chaînes ».")}</p>
      {/* ce bouton disparaît une fois utilisé : le focus passe à l'onglet ouvert */}
      {!d.all && <button type="button" data-chat="*" className="pi-btn pi-vif" onClick={() => document.querySelector<HTMLElement>('.pi-chat-o [role="tab"][aria-selected="true"]')?.focus()}>Voir toutes les chaînes</button>}
    </div>
  )
  const { kindRows: T, moodRows: A } = d
  const types: Colonne<LigneTypes>[] = T ? [
    { tete: "Chaîne", gauche: true, cell: (r) => <Qui who={r} /> },
    { tete: "Messages triés", cell: (r) => f(r.n) },
    teintee(T, "Réactions", (r) => r.react), teintee(T, "dont vagues", (r) => r.wave), teintee(T, "Interactions", (r) => r.inter),
    teintee(T, "→ streamer", (r) => r.ad, "Questions, tutoiement, @ ou réponse au streamer"), teintee(T, "Entre viewers", (r) => r.co, "Réponses et @ entre viewers"),
    teintee(T, "Commentaires", (r) => r.cm, "4 mots ou plus"), teintee(T, "Courts", (r) => r.ct, "« oui », « jsp », sans signal clair"),
  ] : []
  const ambiance: Colonne<LigneAmbiance>[] = A ? [
    { tete: "Chaîne", gauche: true, cell: (r) => <Qui who={r} /> },
    { tete: "Messages", cell: (r) => f(r.n) },
    ...d.moods.map((m, i) => teintee(A, m.label, (r) => r.moods[i])),
    { tete: nb("Emote n° 1"), gauche: true, classe: "pi-emote", cell: (r) => <b title={r.emote || undefined}>{r.emote || "—"}</b> },
  ] : []
  return (
    <>
      {T && (
        <div role="region" aria-label="Types de messages par chaîne" className="pi-carte pi-bloc pi-section pi-cases">
          <Titre couvert="textes" depuis={d.talkDepuis} icone="bulle" fin={<span className="pi-unite">{nb("de la plus « conversation » à la plus « réaction »")}</span>} info={
            <Info titre="Types de messages par chaîne" label="Comment lire ce tableau">
              <p>Chaînes avec au moins 20 messages triés, de la plus «{"\u00a0"}conversation{"\u00a0"}» à la plus «{"\u00a0"}réaction{"\u00a0"}». La case la plus {nuance} d’une colonne est la chaîne où ce type pèse le plus.</p>
              <p><b>→ streamer</b>{"\u00a0"}: questions, tutoiement, @ ou réponse au streamer. <b>Entre viewers</b>{"\u00a0"}: réponses et @ entre viewers. <b>Commentaires</b>{"\u00a0"}: 4 mots ou plus. <b>Courts</b>{"\u00a0"}: «{"\u00a0"}oui{"\u00a0"}», «{"\u00a0"}jsp{"\u00a0"}», sans signal clair.</p>
            </Info>
          }>Types de messages par chaîne</Titre>
          <Tableau cols={types} rows={T} cle={(r) => r.c} label="Types de messages par chaîne" />
        </div>
      )}
      {A && (
        <div role="region" aria-label="Ambiance par chaîne" className="pi-carte pi-bloc pi-section pi-cases">
          <Titre couvert="textes" depuis={d.talkDepuis} icone="pouls" info={<Info titre="Ambiance par chaîne" label="Comment lire ce tableau"><p>La case la plus {nuance} d’une colonne est la chaîne où cette tonalité pèse le plus.</p><p>{nb("L’emote n° 1 vient des mêmes comptes que le bloc « Emotes » de l’onglet Ambiance")}{d.wordsDepuis && d.wordsDepuis !== d.talkDepuis ? ` (${d.wordsDepuis})` : ""}.</p></Info>}>Ambiance par chaîne</Titre>
          <Tableau cols={ambiance} rows={A} cle={(r) => r.c} label="Ambiance par chaîne" />
        </div>
      )}
    </>
  )
}
