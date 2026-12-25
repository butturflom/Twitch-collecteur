// « Par chaîne » : choix de la chaîne avec recherche (remplace la rangée de pastilles, qui ne permettait pas de trouver une chaîne
// parmi 100). Champ de recherche en combobox ARIA : flèches haut et bas, Début et Fin, Entrée pour ouvrir, Échap pour fermer.
// Le choix passe par l'attribut data-open, lu par l'ancien code (clic délégué sur le body) : le clavier déclenche le même clic.
// Repris par Chat (attr « data-chat », option « Toutes les chaînes » de valeur « * ») et Clip (attr « data-clip », même option) ;
// Par chaîne et Chat ont l'habillage Playful Intelligence (« pi », styles : playful/playful.css) ; Clip y passera avec sa page.
import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react"
import { Check, ChevronDown, Search } from "lucide-react"
import { Popover } from "radix-ui"
import { ChannelAvatar } from "@/components/channel-avatar"
import { LivePlanetDot } from "@/components/ui/live-badge"
import { fmt } from "@/lib/format"
import { cn } from "@/lib/utils"
import { Ic } from "@/playful/icones"
import { Planete } from "@/playful/planete"
import type { Who } from "@/legacy/bridge"

/** Sans accents ni majuscules : « Étoiles » se trouve en tapant « etoi ». */
const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()

/** L'option « Toutes les chaînes » (Chat) : valeur « * » pour l'ancien code. */
const ALL = "*"

/** « Par chaîne » se recrée à chaque changement de chaîne, sélecteur compris : le nouveau reprend le focus de l'ancien, sinon le clavier
 *  repart du haut de la page. */
let reprendre = false

export function ChannelSwitcher({ list, current, className, attr = "data-open", withAll, pi }: {
  list: (Who & { live: boolean })[]; current: string; className?: string
  /** attribut lu par l'ancien code : data-open (Par chaîne), data-chat (Chat) ou data-clip (Clip) */
  attr?: "data-open" | "data-chat" | "data-clip"
  /** ajoute « Toutes les chaînes » en tête */
  withAll?: boolean
  /** habillage Playful Intelligence */
  pi?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState("")
  const [active, setActive] = useState(0)
  const base = useId()
  const optId = (i: number) => `${base}-o${i}`

  const rows = useMemo(() => {
    const f = fold(q.trim())
    const all: (Who & { live: boolean })[] = withAll ? [{ c: ALL, color: "", img: "", live: false }] : []
    return f ? list.filter((x) => fold(x.c).includes(f)) : [...all, ...list]
  }, [list, q, withAll])
  const live = list.filter((x) => x.live).length

  const bouton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!pi || !reprendre) return
    reprendre = false
    bouton.current?.focus()
  }, [pi])

  const onOpen = (o: boolean) => {
    setOpen(o)
    if (o) {
      setQ("")
      setActive(Math.max(0, (withAll && current !== ALL ? 1 : 0) + list.findIndex((x) => x.c === current)))
    }
  }
  const move = (i: number) => {
    if (!rows.length) return
    const n = (i + rows.length) % rows.length
    setActive(n)
    document.getElementById(optId(n))?.scrollIntoView({ block: "nearest" })
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") { e.preventDefault(); move(active + 1) }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(active - 1) }
    else if (e.key === "Home" && !q) { e.preventDefault(); move(0) }
    else if (e.key === "End" && !q) { e.preventDefault(); move(rows.length - 1) }
    else if (e.key === "Enter") {
      e.preventDefault()
      // même chemin que la souris : le clic remonte jusqu'à l'ancien code (data-open)
      document.getElementById(optId(active))?.click()
    }
  }

  const nom = `${pi && current === ALL ? "Choisir une chaîne" : "Changer de chaîne"} (${current === ALL ? "toutes les chaînes affichées" : `chaîne affichée : ${current}`})`
  const champ = {
    type: "text", role: "combobox", "aria-label": "Chercher une chaîne suivie", "aria-expanded": true, "aria-controls": `${base}-list`, "aria-autocomplete": "list",
    "aria-activedescendant": rows.length ? optId(Math.min(active, rows.length - 1)) : undefined, placeholder: "Chercher une chaîne…", value: q,
    onChange: (e: ChangeEvent<HTMLInputElement>) => { setQ(e.target.value); setActive(0) }, onKeyDown: onKey, autoComplete: "off", spellCheck: false,
  } as const
  const compte = q ? `${fmt(rows.length)} sur ${fmt(list.length)}` : `${fmt(list.length)} chaîne${list.length > 1 ? "s" : ""} suivie${list.length > 1 ? "s" : ""}${live ? ` · ${fmt(live)} en direct` : ""}`
  const option = (x: (typeof rows)[number], i: number) => ({ id: optId(i), role: "option", "aria-selected": i === active, [attr]: x.c, onMouseMove: () => { if (i !== active) setActive(i) }, onClick: () => { setOpen(false); reprendre = attr === "data-open" && !!pi && x.c !== current } })
  const ajouter = () => { setOpen(false); window.openAddStreamer?.() }

  if (pi) return (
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
  return (
    <Popover.Root open={open} onOpenChange={onOpen}>
      <Popover.Trigger
        type="button"
        aria-label={nom}
        className={cn(
          "inline-flex min-h-12 items-center gap-2 rounded-xl border border-(--commande-bord) bg-(--commande-fond) px-3.5 text-[13.5px] font-medium text-foreground transition-colors sm:min-h-10",
          "hover:border-input hover:bg-(--commande-survol) focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-[state=open]:border-accent-cyan",
          className,
        )}
      >
        <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <span className="flex-1 text-left">Changer de chaîne</span>
        <span className="text-xs text-dusk tabular-nums">{fmt(list.length)}</span>
        <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          collisionPadding={12}
          className="z-50 w-[min(22rem,calc(100vw-24px))] overflow-hidden rounded-xl border border-glass-edge bg-(--glass-dense) shadow-popover backdrop-blur-[16px] animate-in fade-in-0 zoom-in-95 duration-150 motion-reduce:animate-none"
        >
          <div className="flex items-center gap-2 border-b border-nebula-border px-3 focus-within:shadow-[inset_0_-2px_0_var(--accent-cyan)]">
            <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            <input {...champ} className="h-12 min-w-0 flex-1 bg-transparent text-[14px] text-foreground outline-none placeholder:text-dusk" />
          </div>
          <p className="px-3 pt-2 pb-1 text-xs text-dusk tabular-nums" aria-live="polite">
            {compte}
          </p>
          {rows.length ? (
            <ul id={`${base}-list`} role="listbox" aria-label="Chaînes suivies" className="max-h-[min(22rem,55vh)] overflow-y-auto p-1.5 pt-0">
              {rows.map((x, i) => (
                <li
                  key={x.c}
                  {...option(x, i)}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-[13.5px] [&>*]:pointer-events-none",
                    i === active ? "bg-(--option-fond) text-(--option-encre) shadow-(--option-ombre)" : "text-foreground",
                  )}
                >
                  {x.c === ALL ? (
                    <span className="flex shrink-0 -space-x-2">{list.slice(0, 3).map((y) => <ChannelAvatar key={y.c} {...y} size={20} />)}</span>
                  ) : (
                    <span className="relative shrink-0">
                      <ChannelAvatar {...x} size={24} />
                      {x.live && <LivePlanetDot className="top-0 left-[18px]" />}
                    </span>
                  )}
                  <span className="min-w-0 flex-1 truncate">{x.c === ALL ? "Toutes les chaînes" : x.c}</span>
                  {x.live && <span className="text-xs text-muted-foreground">en direct</span>}
                  {x.c === current && <Check aria-label="chaîne affichée" className="size-4 shrink-0 text-(--accent-texte)" />}
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-3 pt-1 pb-3 text-[13px] text-muted-foreground">
              <p>Aucune chaîne suivie ne correspond à « {q} ».</p>
              <button type="button" onClick={ajouter}
                className="mt-2 inline-flex min-h-10 items-center rounded-md text-[13px] font-semibold text-primary-soft hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                Ajouter un streamer
              </button>
            </div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
