// Réglages, « Source et API » : la liaison avec la base du collecteur et avec Twitch. La scène et les deux cartes montrent l'état réel,
// toujours écrit en mots ; dessous, les deux formulaires.
import { useState, type ReactNode } from "react"
import { nb, Titre } from "@/playful/briques"
import { Ic, type NomIcone } from "@/playful/icones"
import { useImages } from "@/playful/images"
import type { SettingsData } from "@/legacy/bridge"
import { Etat } from "./etat"

const aller = (id: string) => {
  const e = document.getElementById(id)
  e?.scrollIntoView({ block: "center" })
  e?.focus({ preventScroll: true })
}
/** Le jeton de ce navigateur est là et Twitch ne l'a pas refusé. */
const apiReliee = (d: SettingsData) => d.apiEtat === "ok" || d.apiEtat === "attente"

export function Connexions({ d }: { d: SettingsData }) {
  const nuage = d.mode === "cloud"
  const base = { local: ["Mode local", "tout reste dans ce navigateur"], vide: ["À relier", "adresse ou clé manquante"], attente: ["Connexion…", "première lecture de la base"], erreur: ["En erreur", d.sbVu || "la base n’a pas répondu"], ok: ["Connectée", d.sbVu] }[d.sbEtat]
  const api = { vide: ["À configurer", nuage ? "recherche par nom indisponible ici" : "viewers et jeux non relevés"], attente: ["Configurée", "pas encore essayée depuis l’ouverture"], erreur: ["En erreur", "Twitch a refusé la dernière demande"], ok: ["Configurée", nuage ? "recherche par nom et photos des chaînes" : "viewers, jeux et clips relevés"] }[d.apiEtat]
  return (
    <>
      <div className="pi-r2 pi-reg-id">
        <Prises d={d} />
        <div className="pi-bac pi-liens">
          <p className="pi-src"><i className="pi-pt" style={{ background: "var(--pi-twitch)" }} />État des connexions</p>
          <Lien icone="base" titre="Base Supabase" etat={base} ok={d.sbEtat === "ok"} />
          <Lien icone="antenne" titre="API Twitch" etat={api} ok={apiReliee(d)} />
        </div>
      </div>
      <div className="pi-r2 pi-deux-f">
        <Source d={d} />
        <Api d={d} />
      </div>
    </>
  )
}

const Lien = ({ icone, titre, etat: [mot, detail], ok }: { icone: NomIcone; titre: string; etat: string[]; ok: boolean }) => (
  <article className="pi-kpi pi-couche" data-relie={ok ? "" : undefined}>
    <span aria-hidden className="pi-prise"><Ic n={icone} vif /></span>
    <div><h3>{titre}</h3><span className="pi-val" data-vide={ok ? undefined : ""}>{mot}</span><p className="pi-hint">{nb(detail)}</p></div>
  </article>
)

function Prises({ d }: { d: SettingsData }) {
  const img = useImages(), base = d.sbEtat === "ok", changer = base || d.sbEtat === "attente", api = apiReliee(d), n = +base + +api
  const [titre, texte] = base && api ? ["Tout est relié", "Le tableau de bord lit la base du collecteur, et l’API Twitch complète le direct."]
    : base ? ["La base est reliée", "Le tableau de bord lit la base du collecteur. Il reste l’API Twitch de ce navigateur, pour chercher une chaîne par son nom."]
    : d.sbEtat === "attente" ? ["Connexion…", "Le tableau de bord attend la première réponse de la base."]
    : d.sbEtat === "erreur" ? ["Liaison à vérifier", "La dernière lecture de la base a échoué. La page montre la copie gardée dans ce navigateur."]
    : d.sbEtat === "vide" ? ["Base à relier", "Colle l’adresse et la clé publique du projet Supabase du collecteur, juste en dessous."]
    : api ? ["L’API Twitch est reliée", "Le tableau de bord écoute le chat lui-même ; Twitch lui donne les viewers, le jeu en cours et les clips."]
    : ["Rien n’est relié", "Le tableau de bord écoute le chat seul : ni historique partagé, ni viewers, ni jeu en cours."]
  return (
    <div role="region" aria-label="Connexions" className="pi-carte pi-scene pi-premier pi-cha pi-dis pi-reg">
      <div className="pi-podium" aria-hidden><img src={base ? img.prise : img.debranche} alt="" /></div>
      <div className="pi-scene-t">
        <div className="pi-cha-l"><span className="pi-langue">{n} {n > 1 ? "connexions" : "connexion"} sur 2</span></div>
        <h2>{titre}</h2>
        <p>{nb(texte)}</p>
        <div className="pi-actions">
          <button type="button" className={`pi-btn ${changer ? "pi-clair" : "pi-vif"}`} onClick={() => aller("reg-url")}>{changer ? "Changer de base" : d.sbEtat === "erreur" ? "Vérifier la base" : "Relier la base"}</button>
          <button type="button" className="pi-btn pi-clair" onClick={() => aller("reg-client")}>{d.apiReady ? "Renouveler le jeton" : "Configurer l’API"}</button>
        </div>
      </div>
    </div>
  )
}

const Champ = ({ id, label, aide, children }: { id: string; label: string; aide?: string; children: (props: { id: string; "aria-describedby"?: string; autoComplete: string; spellCheck: false }) => ReactNode }) => (
  <div>
    <label htmlFor={id}>{label}</label>
    {children({ id, "aria-describedby": aide && `${id}-aide`, autoComplete: "off", spellCheck: false })}
    {aide && <p id={`${id}-aide`} className="pi-note">{nb(aide)}</p>}
  </div>
)

/**
 * Connexion à la base : URL, clé publique et code du tableau de bord. Le code (« codeTableau » dans config.json) ouvre la lecture des
 * données ET la modification de la liste des chaînes : sans lui, la base ne rend aucune ligne. Depuis le mode local, se connecter passe
 * sur la base ; les données de ce navigateur restent à part (setMode dans legacy.js).
 */
function Source({ d }: { d: SettingsData }) {
  const [url, setUrl] = useState(d.sbUrl), [cle, setCle] = useState(d.sbKey), [code, setCode] = useState(d.sbCode)
  const [envoi, setEnvoi] = useState(false)
  const nuage = d.mode === "cloud", pareil = nuage && url.trim() === d.sbUrl && cle.trim() === d.sbKey
  const relier = async () => {
    setEnvoi(true)
    try {
      // seul le code change : pas besoin de vider et retélécharger la copie locale
      if (pareil) await window.saveBoardCode?.(code); else await window.saveSupabase?.(url, cle, code)
    } finally { setEnvoi(false) }
  }
  // une base jamais lue ne doit pas enfermer : le mode local et ses données se retrouvent d'un clic
  const jamaisLue = nuage && (d.sbEtat === "vide" || d.sbEtat === "erreur") && !d.sbVu
  return (
    <div role="region" aria-label="Source des données" className="pi-carte pi-bloc">
      <Titre icone="base" fin={<Mode label="Mode">{nuage ? "Nuage" : "Local"}</Mode>}>Source des données</Titre>
      <p className="pi-expl">Les données sont stockées localement dans le navigateur. Elles peuvent être synchronisées vers Supabase pour plusieurs appareils.</p>
      <form className="pi-form" onSubmit={(e) => { e.preventDefault(); void relier() }}>
        <Champ id="reg-url" label="URL du projet Supabase">{(p) => <input {...p} type="text" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://….supabase.co" />}</Champ>
        <Champ id="reg-cle" label="Clé publique" aide="La clé « publishable » ou « anon », jamais la clé secrète : elle reste dans config.json sur le PC du collecteur.">{(p) => <input {...p} type="text" className="pi-mono" value={cle} onChange={(e) => setCle(e.target.value)} />}</Champ>
        <Champ id="reg-code" label="Code du tableau de bord" aide="« codeTableau » dans config.json. Sans lui, la base ne rend aucune donnée et la liste des chaînes reste en lecture seule.">{(p) => <input {...p} type="password" className="pi-mono" value={code} onChange={(e) => setCode(e.target.value)} />}</Champ>
        <div className="pi-form-b">
          <Etat texte={d.sbMsg || (nuage ? "" : "Colle l'URL et la clé publique du projet Supabase du collecteur. Les données de ce navigateur restent à part.")} />
          {jamaisLue && <button type="button" className="pi-btn pi-clair" onClick={() => void window.settingsMode?.("local")}>Revenir au mode local</button>}
          <button type="submit" className="pi-btn pi-vif" disabled={envoi || !url.trim() || !cle.trim()}>{envoi ? "Connexion…" : "Se connecter"}</button>
        </div>
      </form>
    </div>
  )
}

/** Client ID et secret servent à obtenir un jeton ; le secret n'est pas enregistré. */
function Api({ d }: { d: SettingsData }) {
  const [id, setId] = useState(d.clientId), [secret, setSecret] = useState("")
  const [envoi, setEnvoi] = useState(false)
  const generer = async () => {
    setEnvoi(true)
    try {
      if (await window.genToken?.(id, secret)) setSecret("")
    } finally { setEnvoi(false) }
  }
  return (
    <div role="region" aria-label="API Twitch" className="pi-carte pi-bloc">
      <Titre icone="antenne" fin={<Mode label="État">{d.apiReady ? "Configurée" : "Non configurée"}</Mode>}>API Twitch</Titre>
      <p className="pi-expl">{d.mode === "cloud" ? "Le collecteur a la sienne pour les viewers, les jeux et les clips. Celle-ci sert à chercher une chaîne par son nom et à afficher sa photo."
        : "Elle relève les viewers, le jeu en cours et les clips. Elle sert aussi à chercher une chaîne par son nom."}</p>
      <form className="pi-form" onSubmit={(e) => { e.preventDefault(); void generer() }}>
        <Champ id="reg-client" label="Client ID" aide="« twitchClientId » dans config.json, ou sur dev.twitch.tv/console/apps.">{(p) => <input {...p} type="text" className="pi-mono" value={id} onChange={(e) => setId(e.target.value)} />}</Champ>
        <Champ id="reg-secret" label="Client secret" aide="« twitchClientSecret » dans config.json. Il sert une fois à demander un jeton à Twitch et n’est pas enregistré.">{(p) => <input {...p} type="password" className="pi-mono" value={secret} onChange={(e) => setSecret(e.target.value)} placeholder="à coller pour demander un jeton" />}</Champ>
        <div className="pi-form-b">
          <Etat texte={d.apiMsg} />
          <button type="submit" className="pi-btn pi-vif" disabled={envoi || !id.trim() || !secret.trim()}><Ic n="cle" />{envoi ? "Génération…" : d.apiReady ? "Générer un nouveau jeton" : "Générer un jeton"}</button>
        </div>
      </form>
    </div>
  )
}

const Mode = ({ label, children }: { label: string; children: ReactNode }) => <span className="pi-mode">{label}<b>{children}</b></span>
