// Réglages, « Données » : la copie gardée par ce navigateur (sauvegarde, restauration, resynchronisation), ce qu'elle contient, les
// rapports, puis la zone de danger, à part.
import { useEffect, useRef, useState } from "react"
import { ExportReportButton } from "@/components/export/export-report"
import { fmt } from "@/lib/format"
import { avecInfo, Info, nb, Titre } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { useImages } from "@/playful/images"
import type { SettingsData } from "@/legacy/bridge"
import { Etat } from "./etat"

export function Donnees({ d }: { d: SettingsData }) {
  // l'ancien code ne dit pas comment la resynchronisation s'est finie : la page le retient jusqu'au message suivant
  const [resync, setResync] = useState<{ en: boolean; msg: string }>({ en: false, msg: "" })
  const relire = async () => {
    setResync({ en: true, msg: "" })
    try {
      await window.forceFullResync?.()
      setResync({ en: false, msg: "Copie resynchronisée." })
    } catch (e) {
      setResync({ en: false, msg: `Échec de la resynchronisation : ${e instanceof Error ? e.message : String(e)}` })
    }
  }
  return (
    <>
      <div className="pi-r2 pi-reg-id">
        <Copie d={d} enCours={resync.en} onResync={relire} />
        <Contenu d={d} msg={d.dbMsg || resync.msg} />
      </div>
      <div className="pi-r2 pi-deux-f">
        <div role="region" aria-label="Rapports" className="pi-carte pi-bloc">
          <Titre icone="doc">Rapports</Titre>
          <p className="pi-expl">Exporter les données affichées dans un rapport PDF ou CSV.</p>
          <ExportReportButton />
        </div>
        <Danger nuage={d.mode === "cloud"} />
      </div>
    </>
  )
}

function Copie({ d, enCours, onResync }: { d: SettingsData; enCours: boolean; onResync: () => void }) {
  const img = useImages(), fichier = useRef<HTMLInputElement>(null), nuage = d.mode === "cloud"
  return (
    <div role="region" aria-label="Copie de ce navigateur" className="pi-carte pi-scene pi-premier pi-cha pi-dis pi-reg pi-coffre">
      <div className="pi-podium" aria-hidden><img src={img.coffre} alt="" /></div>
      <div className="pi-scene-t">
        <div className="pi-cha-l"><span className="pi-langue">{nuage ? "La base Supabase fait foi" : "Seule copie de tes données"}</span></div>
        <h2>{avecInfo("Copie de ce navigateur", <Info titre="Copie de ce navigateur" label="Ce que garde cette copie, et combien de temps"><p>{nb(d.dbNote)}</p></Info>)}</h2>
        <p>{nuage ? "Ce navigateur en garde une copie pour s’afficher vite." : "Tout reste dans ce navigateur : la sauvegarde JSON est la seule copie."}</p>
        <div className="pi-actions">
          <button type="button" className="pi-btn pi-vif" onClick={() => window.exportDb?.()}><Ic n="telecharger" />Sauvegarde complète (JSON)</button>
          <input ref={fichier} type="file" accept=".json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) window.importDbFile?.(f); e.target.value = "" }} />
          <button type="button" className="pi-btn pi-clair" onClick={() => fichier.current?.click()}><Ic n="charger" />Restaurer</button>
          {nuage && <button type="button" className="pi-btn pi-clair" aria-disabled={enCours || undefined} onClick={() => !enCours && onResync()}><Ic n="tourne" />{enCours ? "Synchronisation…" : "Resync depuis le début"}</button>}
        </div>
      </div>
    </div>
  )
}

const jours = (n: number) => `${n} jour${n > 1 ? "s" : ""}`

function Contenu({ d, msg }: { d: SettingsData; msg: string }) {
  const l = d.dbLignes, g = d.garde, rien = !l.presence && !l.minutes && !l.releves && !l.evenements
  const tuiles: [string, number][] = [["Lignes de présence", l.presence], ["Minutes", l.minutes], ["Relevés de viewers", l.releves], ["Événements", l.evenements]]
  return (
    <div role="region" aria-label="Dans cette copie" className="pi-carte pi-bloc pi-copie">
      <Titre icone="base">Dans cette copie</Titre>
      <dl>{tuiles.map(([nom, n]) => <div key={nom}><dt>{nom}</dt><dd>{nb(fmt(n))}</dd></div>)}</dl>
      <Etat texte={msg || (rien ? "Rien à sauvegarder pour l'instant."
        : g ? `Dans la base : minutes gardées ${jours(g.minutes)}, relevés ${jours(g.releves)}, événements ${jours(g.evenements)}, présences ${jours(g.presence)}.`
        : "Fais une sauvegarde avant de changer de navigateur.")} />
    </div>
  )
}

/** Effacement à deux temps : armer, puis confirmer. Le clavier arrive sur « Annuler », et un double clic n'efface rien. */
function Danger({ nuage }: { nuage: boolean }) {
  const [arme, setArme] = useState(false)
  const annuler = useRef<HTMLButtonElement>(null), effacer = useRef<HTMLButtonElement>(null), avant = useRef(false)
  useEffect(() => {
    if (arme) annuler.current?.focus()
    else if (avant.current) effacer.current?.focus()
    avant.current = arme
  }, [arme])
  return (
    <div role="region" aria-label="Zone de danger" className="pi-carte pi-bloc pi-zone">
      <Titre icone="alerte">Zone de danger</Titre>
      <p className="pi-expl">{nb(nuage ? "« Tout effacer » vide la copie de ce navigateur puis la retélécharge depuis la base." : "« Tout effacer » vide les données de ce navigateur. Sans sauvegarde JSON, elles sont perdues.")}</p>
      <div className="pi-bts" onKeyDown={(e) => { if (e.key === "Escape" && arme) setArme(false) }}>
        {arme ? (
          <>
            <button key="oui" type="button" className="pi-btn pi-rouge" onClick={(e) => { if (e.detail > 1) return; setArme(false); void window.resetDb?.() }}><Ic n="poubelle" />Confirmer l’effacement</button>
            <button key="non" ref={annuler} type="button" className="pi-btn pi-clair" onClick={() => setArme(false)}>Annuler</button>
          </>
        ) : <button key="armer" ref={effacer} type="button" className="pi-btn pi-clair pi-danger" onClick={() => setArme(true)}><Ic n="poubelle" />Tout effacer</button>}
      </div>
    </div>
  )
}
