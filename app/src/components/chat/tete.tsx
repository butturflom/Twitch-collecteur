// En tête de « Chat », partagé par les trois onglets : la discussion (le moment illustré de la page) avec la chaîne choisie et les
// messages analysés, la répartition des types de messages, puis les quatre tonalités. Aucun calcul ici : renderChat dans legacy.js.
import { SceneChaine } from "@/components/shared/scene-chaine"
import { fmt, pct } from "@/lib/format"
import { Couvert, Info, nb, pluriel, Titre } from "@/playful/briques"
import { useImages, type NomObjet } from "@/playful/images"
import type { ChatData } from "@/legacy/bridge"

export const f = (n: number) => nb(fmt(n))
export const p = (x: number | null) => nb(pct(x))

/** Le chat affiché : une chaîne ou toutes, et les messages analysés. */
export function Scene({ d }: { d: ChatData }) {
  const { ch, n, list, talkDepuis } = d, images = useImages()
  return (
    <SceneChaine quoi="Chat" attr="data-chat" ch={ch} list={list} image={n ? images.discussion : images.silence} planete={n ? "fond" : undefined} suite=", chats réunis"
      n={n} titre={pluriel(n, "message analysé", "messages analysés")} note={ch ? talkDepuis || "sur la période" : "toutes les chaînes affichées"}>
      {!list.length ? "Ajoute un streamer pour suivre son chat ici."
        : !n ? "Pas encore de messages analysés sur cette période : l’analyse du texte démarre avec le collecteur 1.1."
        : ch ? (ch.live === true && ch.game ? ch.game : "Chat de la chaîne sur la période")
        : nb("Le texte est lu, compté, puis jeté : il n’est jamais gardé.")}
    </SceneChaine>
  )
}

/** Une couleur par famille de messages, la même que dans les courbes. Clés : KINDS dans legacy.js. */
const FOND: Record<string, string> = {
  re: "var(--pi-ambre)", va: "var(--pi-ambre-doux)", ad: "var(--pi-violet)", co: "var(--pi-violet-doux)", cm: "var(--pi-canard)", ct: "var(--pi-courts)", cmd: "var(--pi-commandes)",
}
const fond = (k: string) => ({ background: FOND[k] ?? "var(--pi-neutre)" })
/** Les colonnes de la légende : réactions, interactions, puis le reste. */
const COLONNES = [["re", "va"], ["ad", "co"]]

export function Types({ k, depuis }: { k: ChatData["kinds"]; depuis?: string }) {
  const chiffres = [
    { nom: "Réactions", x: k?.react, note: k && `dont ${p(k.wave)} en vagues` },
    { nom: "Interactions", x: k?.inter, note: k && `${p(k.ad)} vers le streamer, ${p(k.co)} entre viewers` },
    { nom: "Commentaires", x: k?.cm, note: k && "4 mots ou plus" },
  ]
  const colonnes = k && [...COLONNES.map((c) => k.parts.filter((x) => c.includes(x.key))), k.parts.filter((x) => !COLONNES.flat().includes(x.key))]
  return (
    <div role="region" aria-label="Types de messages" className="pi-carte pi-bloc">
      <Titre icone="bulle" couvert="textes" depuis={depuis} fin={k && <span className="pi-unite">{f(k.n)} {pluriel(k.n, "message trié", "messages triés")}</span>} info={k && (
        <Info titre="Types de messages" label="Ce que contient chaque type de message">
          <dl className="pi-def">
            {k.parts.map((x) => <div key={x.key}><dt><i className="pi-pt" style={fond(x.key)} />{x.label}</dt><dd>{nb(x.desc)}</dd></div>)}
          </dl>
          <p><b>Interactions</b>{"\u00a0"}: messages adressés à quelqu’un. Les viewers taguent rarement le streamer{"\u00a0"}: une question ou un tutoiement compte comme «{"\u00a0"}vers le streamer{"\u00a0"}».</p>
        </Info>
      )}>Types de messages</Titre>
      <div className="pi-typ">
        <dl>
          {chiffres.map((c) => <div key={c.nom}><dt>{c.nom}</dt><dd data-vide={k ? undefined : ""}>{k ? p(c.x!) : "—"}</dd>{c.note && <dd className="pi-typ-h">{c.note}</dd>}</div>)}
        </dl>
        {k ? (
          <>
            <div className="pi-typ-b" role="img" aria-label={k.parts.map((x) => `${x.label} ${p(x.share)}`).join(", ")}>
              {k.parts.filter((x) => x.share > 0).map((x) => <i key={x.key} title={`${x.label} : ${p(x.share)}`} style={{ ...fond(x.key), flexGrow: x.share * 100 }} />)}
            </div>
            <div className="pi-typ-l">
              {colonnes!.map((c, i) => <ul key={i}>{c.map((x) => <li key={x.key}><i className="pi-pt" style={fond(x.key)} />{x.label}<b>{p(x.share)}</b></li>)}</ul>)}
            </div>
          </>
        ) : (
          <>
            <div className="pi-typ-b" data-vide="" />
            <p className="pi-expl">Le tri des messages démarre avec le collecteur 1.1{"\u00a0"}: les premiers chiffres arrivent quelques minutes après sa mise à jour.</p>
          </>
        )}
      </div>
    </div>
  )
}

const OBJET: Record<string, NomObjet> = { rire: "rire", hype: "hype", negatif: "negatif", question: "question" }

export function Tonalites({ moods, depuis }: { moods: ChatData["moods"]; depuis?: string }) {
  const images = useImages()
  return (
    <div className="pi-bac pi-amb" role="group" aria-label="Dans le chat · ambiance des messages">
      <p className="pi-src">
        <i className="pi-pt" style={{ background: "var(--pi-chat)" }} />Dans le chat · ambiance des messages
        <Info titre="Ambiance des messages" label="Comment l’ambiance est mesurée">
          <p>Part des messages analysés qui contiennent un mot ou une emote de chaque tonalité. L’exemple écrit sur chaque bulle en fait partie.</p>
          <p><b>Messages analysés</b>{"\u00a0"}: messages dont le texte a été lu pour l’ambiance, les emotes et les mots, puis jeté. Le texte n’est jamais gardé, seuls les comptes le sont.</p>
        </Info>
        <Couvert source="textes" depuis={depuis} />
      </p>
      <div className="pi-amb-q">
        {moods.map((m) => (
          <article key={m.key} className="pi-kpi pi-couche">
            {OBJET[m.key] && <img src={images[OBJET[m.key]]} alt="" />}
            <div>
              <h3>{m.key === "question" ? m.label : nb(`« ${m.label} »`)}</h3>
              <span className="pi-val" data-vide={m.share == null ? "" : undefined}>{p(m.share)}</span>
              <p className="pi-hint">des messages analysés</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
