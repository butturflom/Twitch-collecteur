// « Par chaîne » : choix de la chaîne avec recherche (remplace la rangée de pastilles, qui ne permettait pas de trouver une chaîne
// parmi 100). Champ de recherche en combobox ARIA : flèches haut et bas, Début et Fin, Entrée pour ouvrir, Échap pour fermer.
// Le choix passe par l'attribut data-open, lu par l'ancien code (clic délégué sur le body) : le clavier déclenche le même clic.
// Repris par Chat (attr « data-chat », option « Toutes les chaînes » de valeur « * ») et Clip (attr « data-clip », même option).
// Habillage Playful Intelligence (styles : playful/playful.css).
import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react"
import { Popover } from "radix-ui"
import { fmt } from "@/lib/format"
import { cn } from "@/lib/utils"
import { Ic } from "@/playful/icones"
import { Planete } from "@/playful/planete"
import type { Who } from "@/legacy/bridge"

/** Sans accents ni majuscules : « Étoiles » se trouve en tapant « etoi ». */
const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()

/** L'option « Toutes les chaînes » (Chat, Clip) : valeur « * » pour l'ancien code. */
const ALL = "*"

/** « Par chaîne » se recrée à chaque changement de chaîne, sélecteur compris : le nouveau reprend le focus de l'ancien, sinon le clavier
 *  repart du haut de la page. */
let reprendre = false

export function ChannelSwitcher({ list, current, className, attr = "data-open", withAll }: {
  list: (Who & { live: boolean })[]; current: string; className?: string
  /** attribut lu par l'ancien code : data-open (Par chaîne), data-chat (Chat) ou data-clip (Clip) */
  attr?: "data-open" | "data-chat" | "data-clip"
  /** ajoute « Toutes les chaînes » en tête */
  withAll?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState("")
  const [activeChannel, setActiveChannel] = useState<string | null>(null)
  const base = useId()
  const optId = (i: number) => `${base}-o${i}`

  const rows = useMemo(() => {
    const f = fold(q.trim())
    const all: (Who & { live: boolean })[] = withAll ? [{ c: ALL, color: "", img: "", live: false }] : []
    return f ? list.filter((x) => fold(x.c).includes(f)) : [...all, ...list]
  }, [list, q, withAll])
  const live = list.filter((x) => x.live).length

  // Le classement des directs peut changer en cours de recherche. Garder la chaîne, pas son rang.
  const active = Math.max(0, rows.findIndex((x) => x.c === activeChannel))
  const activeId = rows.length ? optId(active) : undefined
  useEffect(() => {
    if (!open || !activeId) return
    // Le portail est positionné après son montage. Ne faire défiler que la liste, jamais la page.
    const frame = requestAnimationFrame(() => {
      const row = document.getElementById(activeId)
      const listbox = row?.parentElement
      if (!row || !listbox) return
      const r = row.getBoundingClientRect(), l = listbox.getBoundingClientRect()
      if (r.top < l.top) listbox.scrollTop += r.top - l.top
      else if (r.bottom > l.bottom) listbox.scrollTop += r.bottom - l.bottom
    })
    return () => cancelAnimationFrame(frame)
  }, [open, activeId, q])

  const bouton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!reprendre) return
    reprendre = false
    bouton.current?.focus()
  }, [])

  const onOpen = (o: boolean) => {
    setOpen(o)
    if (o) {
      setQ("")
      setActiveChannel(current)
    }
  }
  const move = (i: number) => {
    if (!rows.length) return
    const n = (i + rows.length) % rows.length
    setActiveChannel(rows[n].c)
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") { e.preventDefault(); move(active + 1) }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(active - 1) }
    else if (e.key === "Home" && !q) { e.preventDefault(); move(0) }
    else if (e.key === "End" && !q) { e.preventDefault(); move(rows.length - 1) }
    else if (e.key === "Enter") {
      e.preventDefault()
      // même chemin que la souris : le clic remonte jusqu'à l'ancien code (data-open)
      if (activeId) document.getElementById(activeId)?.click()
    }
  }

  const nom = `${current === ALL ? "Choisir une chaîne" : "Changer de chaîne"} (${current === ALL ? "toutes les chaînes affichées" : `chaîne affichée : ${current}`})`
  const champ = {
    type: "text", role: "combobox", "aria-label": "Chercher une chaîne suivie", "aria-expanded": true, "aria-controls": `${base}-list`, "aria-autocomplete": "list",
    "aria-activedescendant": activeId, placeholder: "Chercher une chaîne…", value: q,
    onChange: (e: ChangeEvent<HTMLInputElement>) => { setQ(e.target.value); setActiveChannel(null) }, onKeyDown: onKey, autoComplete: "off", spellCheck: false,
  } as const
  const compte = q ? `${fmt(rows.length)} sur ${fmt(list.length)}` : `${fmt(list.length)} chaîne${list.length > 1 ? "s" : ""} suivie${list.length > 1 ? "s" : ""}${live ? ` · ${fmt(live)} en direct` : ""}`
  const option = (x: (typeof rows)[number], i: number) => ({ id: optId(i), role: "option", "aria-selected": i === active, [attr]: x.c, onMouseMove: () => { if (i !== active) setActiveChannel(x.c) }, onClick: () => { setOpen(false); reprendre = attr === "data-open" && x.c !== current } })
  const ajouter = () => { setOpen(false); window.openAddStreamer?.() }

  return (
    <Popover.Root open={open} onOpenChange={onOpen}>
      <Popover.Trigger ref={bouton} type="button" aria-label={nom} className={cn("pi-btn pi-vif pi-choisir", className)}><Ic n="loupe" />{current === ALL ? "Choisir une chaîne" : "Changer de chaîne"}<i>{fmt(list.length)}</i><Ic n="bas" /></Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="start" sideOffset={8} collisionPadding={12} className="pi pi-choix-ch">
          <div className="pi-champ"><Ic n="loupe" /><input {...champ} /></div>
          <p className="pi-note" aria-live="polite">{compte}</p>
          {rows.length ? (
            <ul id={`${base}-list`} role="listbox" aria-label="Chaînes suivies">
              {rows.map((x, i) => (
                <li key={x.c} {...option(x, i)}>
                  {x.c === ALL ? <><span className="pi-toutes"><Ic n="planete" vif /></span><b>Toutes les chaînes</b></> : <><Planete {...x} /><b>{x.c}</b></>}{x.live && <span className="pi-dir"><i />en direct</span>}
                  {x.c === current && <span className="pi-ici"><Ic n="coche" /><span className="pi-lu">chaîne affichée</span></span>}
                </li>
              ))}
            </ul>
          ) : (
            <div className="pi-choix-vide">
              <p className="pi-note">Aucune chaîne suivie ne correspond à « {q} ».</p>
              <button type="button" className="pi-btn pi-clair" onClick={ajouter}><Ic n="plus" />Ajouter un streamer</button>
            </div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
