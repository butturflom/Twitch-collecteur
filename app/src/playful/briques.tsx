// Briques communes de la direction Playful Intelligence (styles : playful.css) : sélecteur segmenté, fenêtre, avis, tableau, mesures et
// tracés des graphiques.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Dialog } from "radix-ui"
import { cn } from "@/lib/utils"
import { Ic, type NomIcone } from "./icones"
import { Planete } from "./planete"
import { usePeriodInfo, type DetailSource, type Who } from "@/legacy/bridge"

/** Les polices embarquées n'ont pas l'espace fine insécable que pose toLocaleString : on met l'insécable normale. « : », « ; », « · »
 *  et « ± » ne se détachent pas non plus en fin ou en début de ligne, ni les milliers d'un nombre écrit dans la phrase. */
export const nb = (s: string) => s.replace(/\u202f/g, "\u00a0").replace(/ (?=[:;!?·»])/g, "\u00a0").replace(/([±≈«]) /g, "$1\u00a0").replace(/(\d) (?=\d{3}(?!\d))/g, "$1\u00a0")
export const pluriel = (n: number, un: string, plusieurs = un + "s") => (n > 1 ? plusieurs : un)

export interface Choix<K extends string> { k: K; label: ReactNode; /** nom lu quand le bouton n'a qu'une icône */ nom?: string }

/** Choix exclusif, en boutons à deux états. */
export function Seg<K extends string>({ label, value, onChange, choix, className }: { label: string; value: K; onChange: (k: K) => void; choix: Choix<K>[]; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn("pi-seg", className)}>
      {choix.map((o) => <button key={o.k} type="button" aria-pressed={o.k === value} aria-label={o.nom} title={o.nom} onClick={() => onChange(o.k)}>{o.label}</button>)}
    </div>
  )
}

/** Graphique ou tableau, en deux icônes. */
export type Affichage = "graphique" | "tableau"
export const SegAffichage = ({ value, onChange, label }: { value: Affichage; onChange: (a: Affichage) => void; label: string }) => (
  <Seg className="pi-petit" label={label} value={value} onChange={onChange} choix={[{ k: "graphique", label: <Ic n="courbe" />, nom: "Graphique" }, { k: "tableau", label: <Ic n="table" />, nom: "Tableau" }]} />
)

/** Le cadre d'une fenêtre : titre, contenu qui défile, bouton de fermeture. */
const Cadre = ({ titre, children, onCloseAutoFocus }: { titre: string; children: ReactNode; onCloseAutoFocus?: (e: Event) => void }) => (
  <Dialog.Portal>
    <Dialog.Overlay className="pi-voile" />
    <Dialog.Content className="pi pi-fenetre" aria-describedby={undefined} onCloseAutoFocus={onCloseAutoFocus}>
      <Dialog.Title asChild><h2>{titre}</h2></Dialog.Title>
      <div className="pi-fenetre-c" tabIndex={-1}>{children}</div>
      <Dialog.Close className="pi-btn pi-clair pi-rond pi-x" aria-label="Fermer"><Ic n="croix" /></Dialog.Close>
    </Dialog.Content>
  </Dialog.Portal>
)

/** Fenêtre ouverte par son bouton : focus gardé dedans, Échap pour fermer, focus rendu au bouton (Radix). */
export const Fenetre = ({ titre, bouton, children }: { titre: string; bouton: ReactNode; children: ReactNode }) => (
  <Dialog.Root><Dialog.Trigger asChild>{bouton}</Dialog.Trigger><Cadre titre={titre}>{children}</Cadre></Dialog.Root>
)

/** Fenêtre pilotée par la page (son contenu peut changer sans la fermer). À la fermeture, le focus revient à l'élément qui l'avait à
 *  l'ouverture ; s'il a disparu, ou si la page veut l'envoyer ailleurs, à celui que rend retour(). */
export function FenetrePilotee({ ouverte, onFermer, titre, retour, children }: { ouverte: boolean; onFermer: () => void; titre: string; retour: (avant: HTMLElement | null) => HTMLElement | null; children: ReactNode }) {
  const avant = useRef<HTMLElement | null>(null)
  // lu pendant le rendu qui ouvre : après lui, le focus est déjà dans la fenêtre
  const etait = useRef(false)
  if (ouverte && !etait.current) avant.current = document.activeElement as HTMLElement | null
  etait.current = ouverte
  return (
    <Dialog.Root open={ouverte} onOpenChange={(o) => { if (!o) onFermer() }}>
      <Cadre titre={titre} onCloseAutoFocus={(e) => { e.preventDefault(); retour(avant.current?.isConnected ? avant.current : null)?.focus() }}>{children}</Cadre>
    </Dialog.Root>
  )
}

/** Le « ⓘ » d'un titre : la méthode du bloc, dans une fenêtre. */
export const Info = ({ titre, label, children }: { titre: string; label: string; children: ReactNode }) => (
  <Fenetre titre={titre} bouton={<button type="button" className="pi-info" aria-label={label}><Ic n="info" /></button>}>{children}</Fenetre>
)

/** Le « ⓘ » reste collé au dernier mot du titre d'un indicateur. */
export const avecInfo = (titre: string, info: ReactNode) => {
  const i = titre.lastIndexOf(" ") + 1
  return <>{titre.slice(0, i)}<span className="pi-insec">{titre.slice(i)} {info}</span></>
}

/** L'étiquette d'un bloc dont la source ne couvre pas toute la période demandée ; rien sinon, ni sur « Aujourd'hui ». */
export function Couvert({ source, depuis }: { source?: DetailSource; /** déjà calculée (sinceLabel, legacy.js) : « depuis le 24 déc. », ou « » ; passe devant source */ depuis?: string }) {
  const p = usePeriodInfo()
  const texte = depuis ?? (source && p && p.key !== "today" ? p.detail?.[source] : "")
  return texte ? <span className="pi-pastille pi-couvert" title={`Ce bloc ne couvre pas toute la période demandée : ${texte}`}>{nb(texte[0].toUpperCase() + texte.slice(1))}</span> : null
}

/** Titre d'un bloc : icône, titre, « ⓘ » éventuel, étiquette de plage (couvert), commandes à droite. */
export const Titre = ({ icone, children, info, fin, couvert, depuis }: { icone: NomIcone; children: ReactNode; info?: ReactNode; fin?: ReactNode; couvert?: DetailSource; depuis?: string }) => (
  <div className="pi-bt"><Ic n={icone} vif /><h2>{children}</h2>{info}<Couvert source={couvert} depuis={depuis} />{fin && <div className="pi-fin">{fin}</div>}</div>
)

/** Ce qui manque ou ce qui n'a pas pu être lu, dit dans le bloc concerné. */
export const Avis = ({ erreur, children }: { erreur?: boolean; children: ReactNode }) => (
  <div className="pi-avis" role={erreur ? "alert" : undefined} data-erreur={erreur ? "" : undefined}><Ic n={erreur ? "alerte" : "info"} /><div>{children}</div></div>
)
export const LienReglages = ({ children = "Réglages", partie }: { children?: ReactNode; partie?: string }) => (
  <a href="#" data-goto="settings" data-part={partie} className="pi-lien-txt">{children}</a>
)

export interface Colonne<R> { tete: ReactNode; titre?: string; gauche?: boolean; classe?: string; cell: (r: R, i: number) => ReactNode }

/** Tableau sans décor, en-tête toujours visible (D22-11). limite : lignes montrées d'abord, le reste derrière un bouton. */
export function Tableau<R>({ cols, rows, cle, limite, noun = ["chaîne", "chaînes"], serre, label }: { cols: Colonne<R>[]; rows: R[]; cle: (r: R) => string; limite?: number; noun?: [string, string]; serre?: boolean; label?: string }) {
  const [tout, setTout] = useState(false)
  // une seule ligne de plus que la limite est montrée d'emblée : un bouton prendrait la même place
  const coupe = limite != null && rows.length > limite + 1
  const vues = coupe && !tout ? rows.slice(0, limite) : rows
  return (
    <>
      <div className="pi-large">
        <table className={cn("pi-tab", serre && "pi-serre")} aria-label={label}>
          <thead><tr>{cols.map((c, i) => <th key={i} scope="col" title={c.titre} className={cn(c.gauche && "pi-g", c.classe)}>{c.tete}</th>)}</tr></thead>
          <tbody>{vues.map((r, i) => <tr key={cle(r)}>{cols.map((c, j) => <td key={j} className={cn(c.gauche && "pi-g", c.classe)}>{c.cell(r, i)}</td>)}</tr>)}</tbody>
        </table>
      </div>
      {coupe && <Suite ouvert={tout} onToggle={() => setTout((o) => !o)} reste={rows.length - limite} noun={noun} />}
    </>
  )
}

/** « Afficher les 5 autres chaînes » / « Afficher moins ». */
export const Suite = ({ ouvert, onToggle, reste, noun }: { ouvert: boolean; onToggle: () => void; reste: number; noun: [string, string] }) => (
  <button type="button" className="pi-btn pi-clair pi-suite" aria-expanded={ouvert} onClick={onToggle}>
    <Ic n="bas" />{ouvert ? "Afficher moins" : reste > 1 ? `Afficher les ${reste} autres ${noun[1]}` : `Afficher l'autre ${noun[0]}`}
  </button>
)

/** Une chaîne dans un tableau : sa planète et son nom, qui mènent à « Par chaîne » (data-open, géré par le pont legacy). */
export const Qui = ({ who }: { who: Who }) => (
  <button type="button" className="pi-qui" data-open={who.c} data-lien="" title={`${who.c} : voir le détail dans Par chaîne`}><Planete {...who} /><span>{who.c}</span></button>
)

export const Jauge = ({ part, or, vide }: { part: number; or?: boolean; vide?: boolean }) => (
  <div className="pi-jauge" data-or={or ? "" : undefined} data-vide={vide ? "" : undefined}>{!vide && <i style={{ width: `${Math.min(100, Math.max(part > 0 ? 1 : 0, part * 100))}%` }} />}</div>
)
/** Valeur d'une colonne qui classe, avec sa barre relative à la plus haute. */
export const Part = ({ part, children }: { part: number; children: ReactNode }) => <span className="pi-part"><Jauge part={part} /><b>{children}</b></span>

/** Taille du cadre d'un graphique, en pixels, et valeur de l'unité --u (le cadre a une taille de texte de 1 --u). */
export function useCadre<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null)
  const [t, setT] = useState({ w: 0, h: 0, u: 16 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const lire = () => {
      const w = el.clientWidth, h = el.clientHeight, u = parseFloat(getComputedStyle(el).fontSize) || 16
      setT((a) => (a.w === w && a.h === h && a.u === u ? a : { w, h, u }))
    }
    lire()
    const o = new ResizeObserver(lire)
    o.observe(el)
    return () => o.disconnect()
  }, [])
  return [ref, t] as const
}

/** Courbe « tube » : trait foncé dessous, trait vif, reflet. or : la seconde série d'un graphique, en jaune. */
export function Tube({ d, l, or }: { d: string; l: number; or?: boolean }) {
  const t = { d, fill: "none", strokeLinejoin: "round", strokeLinecap: "round" } as const
  return (
    <>
      <path {...t} stroke={or ? "#b97a00" : "var(--pi-tube-ombre)"} strokeWidth={l} transform={`translate(0 ${l * 0.22})`} />
      <path {...t} stroke={or ? "#ffb905" : "var(--pi-tube)"} strokeWidth={l * 0.86} />
      <path {...t} stroke={or ? "#ffe48a" : "var(--pi-tube-reflet)"} strokeWidth={l * 0.24} transform={`translate(0 ${-l * 0.2})`} />
    </>
  )
}
type Point = [number, number]
/** Chemin adouci passant par tous les points. */
export const doux = (P: Point[], k = 0.12) => P.map((p, i) => {
  if (!i) return `M${p[0]} ${p[1]}`
  const a = P[i - 2] ?? P[i - 1], b = P[i - 1], n = P[i + 1] ?? p
  const entre = (y: number) => Math.min(Math.max(y, Math.min(b[1], p[1])), Math.max(b[1], p[1])) // la courbe ne dépasse jamais les deux valeurs qu'elle relie
  return `C${b[0] + (p[0] - a[0]) * k} ${entre(b[1] + (p[1] - a[1]) * k)} ${p[0] - (n[0] - b[0]) * k} ${entre(p[1] - (n[1] - b[1]) * k)} ${p[0]} ${p[1]}`
}).join("")

/** Haut d'axe « rond », juste au-dessus du maximum : les quatre graduations tombent sur des valeurs lisibles. */
export function hautAxe(m: number) {
  const p = 10 ** Math.floor(Math.log10(m || 1))
  return [1, 1.2, 1.6, 2, 2.4, 3.2, 4, 6, 8, 10, 12].map((k) => k * p).find((v) => v >= m * 1.02) ?? m
}

/** Vrai après un délai : un chargement rapide ne clignote pas. */
export function useApres(ms: number) {
  const [ok, setOk] = useState(false)
  useEffect(() => { const t = window.setTimeout(() => setOk(true), ms); return () => clearTimeout(t) }, [ms])
  return ok
}
