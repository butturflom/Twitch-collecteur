// Briques communes des onglets convertis : titre de section, panneau, note, tableau, cellules.
import { useEffect, useId, useState, type ReactNode } from "react"
import { ChevronDown } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Hint } from "@/components/ui/hint"
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/state"
import { Table, TableLabel, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ChannelAvatar } from "@/components/channel-avatar"
import { cn } from "@/lib/utils"
import { pct } from "@/lib/format"
import { useTeinte } from "@/lib/teinte"
import { useNarrow, usePhone } from "@/lib/use-phone"
import type { Who } from "@/legacy/bridge"

/** Section repliable sur téléphone : « summary » décrit le contenu sous le titre ; « jump » : titre visé par « Aller à » s'il diffère ;
 *  « error » : le bloc est en erreur, il s'ouvre d'office (l'erreur peut arriver bien après le montage). */
export interface Fold { summary: string; defaultOpen?: boolean; jump?: string; error?: boolean }

export function Section({ title, note, hint, badge, action, wrapAction, children, className, fold, after }: { title: string; note?: ReactNode; /** définition ou méthode, dans un « ⓘ » à côté du titre (clic, toucher, clavier ; DESIGN.md §5) */ hint?: ReactNode; badge?: string; /** contrôle à droite du titre (bascule de durée, par exemple) */ action?: ReactNode; /** contrôles larges : ils passent sous le titre quand la ligne manque, au lieu de le couper en deux */ wrapAction?: boolean; children: ReactNode; className?: string; /** sans effet à partir de 640 px */ fold?: Fold; /** sous la note */ after?: ReactNode }) {
  const phone = usePhone()
  const noteP = note && <p className="mt-2.5 max-w-[72ch] px-0.5 text-xs leading-relaxed text-dusk [&_b]:font-semibold [&_b]:text-muted-foreground">{note}</p>
  if (fold && phone)
    return (
      <FoldSection title={title} fold={fold} action={action}>
        {/* le titre replié est un bouton : la définition passe en tête du contenu */}
        {hint && <p className="mb-3 text-xs text-dusk"><Hint label={title} side="bottom" trigger={<span className="inline-flex min-h-6 items-center gap-1 underline decoration-dotted underline-offset-[3px]">Comment lire ce bloc</span>}>{hint}</Hint></p>}
        {children}{noteP}{after}
      </FoldSection>
    )
  const head = (
    <h2 className={cn("flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.015em] text-balance", !action && "mb-3")}>
      {title}
      {hint && <Hint label={title} className="-ml-1">{hint}</Hint>}
      {badge && <Badge variant="secondary" className="text-[11px] h-4.5 px-2">{badge}</Badge>}
    </h2>
  )
  return (
    // un <div> et pas un <section> : l'ancien code masque toutes les <section> qui ne sont pas l'onglet affiché
    <div role="region" aria-label={title} className={cn("mt-9 first:mt-0", className)}>
      {action ? <div className={cn("mb-3 flex items-center justify-between gap-4", wrapAction && "flex-wrap gap-y-2 [&>h2]:whitespace-nowrap")}>{head}{action}</div> : head}
      <TableLabel value={title}>{children}</TableLabel>
      {noteP}
      {after}
    </div>
  )
}

/** Choix ouvert / replié gardé le temps de la visite : revenir sur l'onglet ne referme pas ce qu'on lisait. */
const foldMemo = new Map<string, boolean>()
/** Blocs refermés par l'utilisateur alors qu'ils étaient en erreur : on ne les rouvre pas contre son gré pendant la visite. */
const errorClosed = new Set<string>()

/** Le titre entier est le bouton. Le contenu n'est monté qu'au premier dépliage : un graphique ne se mesure jamais masqué. */
function FoldSection({ title, fold, action, children }: { title: string; fold: Fold; action?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(() => foldMemo.get(title) ?? !!fold.defaultOpen)
  const [seen, setSeen] = useState(open)
  const id = useId()
  // ouverture d'office en cas d'erreur : elle n'est pas retenue comme un choix, le bloc se replie à nouveau à la visite suivante
  useEffect(() => {
    if (!fold.error || errorClosed.has(title)) return
    setOpen(true)
    setSeen(true)
  }, [fold.error, title])
  const toggle = () => {
    if (open && fold.error) errorClosed.add(title)
    else if (!open) errorClosed.delete(title)
    foldMemo.set(title, !open)
    setOpen(!open)
    setSeen(true)
  }
  return (
    <div role="region" aria-label={title} data-fold data-jump={fold.jump} className="mt-9 [[data-fold]+&]:mt-3">
      <h2>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={toggle}
          className={cn(panel, "flex min-h-16 w-full items-center gap-3 py-2.5 pr-2.5 pl-4 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none")}>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] leading-snug font-semibold tracking-[-0.015em] text-balance">{title}</span>
            <span className="mt-0.5 block text-xs leading-snug font-normal text-muted-foreground">{fold.summary}</span>
          </span>
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl border border-border bg-(--encart-fond)">
            <ChevronDown className={cn("size-4 transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")} />
          </span>
        </button>
      </h2>
      <div id={id} hidden={!open} className="pt-3 pb-3 [&>:first-child]:mt-0">
        {seen && (
          <>
            {action && <div className="mb-3 flex justify-end [&_button]:min-h-11 [&_button]:px-4">{action}</div>}
            <TableLabel value={title}>{children}</TableLabel>
          </>
        )}
      </div>
    </div>
  )
}

/** Surface d'une carte : verre sombre (DESIGN.md §2 ; fond --glass par bg-deep-space, flou par « to2-card », index.css), bord nebula-border,
 *  rayon 16, aucun reflet. « to2-card » : un état posé dedans prend le fond creusé. Tableaux et matrices ajoutent « surface-dense ». */
export const panel = "to2-card rounded-2xl border border-nebula-border bg-deep-space shadow-flat"

/**
 * En attendant les données d'un onglet. Rien pendant 400 ms (un chargement rapide ne clignote pas), puis l'état de
 * chargement ; au-delà de 10 s, un état d'erreur dit quoi vérifier au lieu de laisser croire que ça charge.
 */
export function Pending({ stuck }: { stuck?: ReactNode }) {
  const [phase, setPhase] = useState<0 | 1 | 2>(0)
  useEffect(() => {
    const a = window.setTimeout(() => setPhase(1), 400), b = window.setTimeout(() => setPhase(2), 10000)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [])
  if (phase === 0) return null
  if (phase === 2)
    return (
      <ErrorState>
        {stuck ?? (
          <>
            Les données n'arrivent pas. Vérifie la source des données et la connexion dans{" "}
            <a href="#" data-goto="settings" className="text-primary-soft underline underline-offset-2">Réglages</a>.{" "}
            Pour revoir l'explication,{" "}
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event("to2:landing"))}
              className="rounded-sm text-primary-soft underline underline-offset-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              reviens à la page d'accueil
            </button>.
          </>
        )}
      </ErrorState>
    )
  return <LoadingState title="Chargement des données…" />
}

/** Rien à montrer : l'état vide commun, avec les actions proposées s'il y en a. */
export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return <EmptyState action={action}>{children}</EmptyState>
}

/** Teinte des repères de valeur (barres, matrices) : la rampe bleu nuit des données (--data-seq-rgb, index.css ; DESIGN.md §8). */
const ACCENT = "var(--data-seq-rgb)"

/**
 * Petite barre bleu nuit sous la valeur d'une cellule, proportionnelle au maximum de la colonne
 * (r de 0 à 0,4, comme heat() dans l'ancien code). Remplace l'ancien fond bleu plein :
 * plus discret et compréhensible d'un coup d'œil (barre longue = valeur haute).
 */
export function heat(r: number | null | undefined): React.CSSProperties | undefined {
  if (r == null || !isFinite(r) || r <= 0) return undefined
  const w = Math.max(Math.min(r / 0.4, 1) * 100, 3)
  return {
    backgroundImage: `linear-gradient(90deg,rgba(${ACCENT},.35),rgb(${ACCENT})),linear-gradient(var(--piste-cellule),var(--piste-cellule))`,
    backgroundSize: `${w.toFixed(1)}% 2px, 100% 2px`,
    backgroundPosition: "right bottom -5px, right bottom -5px",
    backgroundRepeat: "no-repeat",
    backgroundOrigin: "content-box",
  }
}

/** Fond de case de matrice selon la valeur (r de 0 à 1) : bleu nuit de plus en plus soutenu. */
export function heatFill(r: number | null | undefined): React.CSSProperties | undefined {
  if (r == null || !isFinite(r) || r <= 0) return undefined
  const a = Math.min(0.05 + r * 0.9, 0.5)
  return { background: `rgba(${ACCENT},${a.toFixed(2)})`, color: a > 0.32 ? "var(--chaleur-encre)" : undefined }
}

/** Nom de chaîne cliquable (ouvre l'onglet Par chaîne), avec sa photo et un badge « chat limité » éventuel. */
export function ChannelCell({ who, limited, link = true }: { who: Who; limited?: string; link?: boolean }) {
  return (
    <span className="inline-flex max-w-full min-w-0 items-center gap-2 max-sm:flex-wrap max-sm:gap-y-1">
      <ChannelAvatar {...who} />
      {link ? (
        <button type="button" data-open={who.c} title={who.c.length > 18 ? who.c : undefined} className="-my-0.5 min-w-6 max-w-[18ch] max-sm:max-w-[11ch] cursor-pointer truncate py-0.5 font-medium decoration-dusk decoration-dotted underline-offset-4 hover:text-primary-soft hover:underline">
          {who.c}
        </button>
      ) : (
        <span title={who.c.length > 18 ? who.c : undefined} className="max-w-[18ch] max-sm:max-w-[11ch] truncate font-medium">{who.c}</span>
      )}
      {limited && (
        <Hint trigger={<Badge variant="outline" className="h-5 border-input px-1.5 text-[11px] text-muted-foreground">chat limité</Badge>}>
          Chat limité pendant la période : {limited}. Ça réduit le nombre de messages sans refléter l'envie d'écrire.
        </Hint>
      )}
    </span>
  )
}

export interface Col<R> {
  head: string
  /** Clé React, si deux colonnes ont le même titre. */
  key?: string
  title?: string
  cell: (r: R) => ReactNode
  style?: (r: R) => React.CSSProperties | undefined
  left?: boolean
  /** En liste seulement. « wide » : toute la ligne sur téléphone, deux colonnes au-delà ; « full » : toute la ligne sur téléphone,
   *  quatre colonnes sur six au-delà (à côté de la chaîne) ;
   *  « action » : lien de la ligne, en bas du bloc et sans libellé (rien si la cellule est vide). */
  list?: "wide" | "full" | "action"
}

/** bare : sans panneau, pour un tableau posé dans un panneau existant (pas de carte dans une carte). */
/** Titre de colonne avec sa définition : l'icône reste collée au dernier mot, même quand le titre passe à la ligne. */
function HeadWithHint({ head, title }: { head: string; title: string }) {
  const i = head.lastIndexOf(" ")
  return (
    <>
      {i > 0 && head.slice(0, i + 1)}
      <span className="whitespace-nowrap">
        {head.slice(i + 1)}
        <Hint label={head} className="ml-1 -translate-y-px">{title}</Hint>
      </span>
    </>
  )
}

/**
 * Bouton « afficher / masquer le reste » : à 100 chaînes suivies, une liste complète noie la page.
 * Le libellé dit combien d'éléments sont cachés, jamais un simple « Voir plus ».
 */
export function ShowMore({ hidden, open, onToggle, noun, className }: { hidden: number; open: boolean; onToggle: () => void; noun: [string, string]; className?: string }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={onToggle}
      className={cn("inline-flex items-center gap-1.5 rounded-md text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none", className)}
    >
      <ChevronDown aria-hidden className={cn("size-3.5 transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")} />
      {open ? "Afficher moins" : `Afficher ${hidden > 1 ? `les ${fmtInt(hidden)} autres ${noun[1]}` : `l'autre ${noun[0]}`}`}
    </button>
  )
}
const fmtInt = (n: number) => n.toLocaleString("fr-FR")

/** Nom ou titre tronqué dans le tableau : en liste, le bloc a la place, il s'écrit en entier. */
const unclip = "[&_.truncate]:overflow-visible [&_.truncate]:whitespace-normal [&_.truncate]:[overflow-wrap:anywhere] [&_.truncate]:max-w-full"

/** limit : nombre de lignes visibles avant le bouton « Afficher les N autres » (noun : singulier, pluriel).
 *  phoneList : sur téléphone, une liste classée à la place du tableau (la première colonne en titre de bloc, les autres en dessous
 *  avec leur libellé). narrowList : la même liste sous 1200 px, sur six colonnes à partir de 640 px. unranked : l'ordre des lignes
 *  n'est pas un classement, pas de numéro. */
export function DataTable<R>({ cols, rows, rowKey, bare, limit, noun = ["chaîne", "chaînes"], phoneList, narrowList, unranked }: { cols: Col<R>[]; rows: R[]; rowKey: (r: R) => string; bare?: boolean; limit?: number; noun?: [string, string]; phoneList?: boolean; narrowList?: boolean; unranked?: boolean }) {
  const [open, setOpen] = useState(false)
  const phone = usePhone(), narrow = useNarrow()
  // une seule ligne cachée ne vaut pas un bouton : on la montre
  const cut = limit != null && rows.length > limit + 1 && !open
  const shown = cut ? rows.slice(0, limit) : rows
  const more = limit != null && rows.length > limit + 1 && (
    <div className="border-t border-nebula-border px-3.5 py-2.5">
      <ShowMore hidden={rows.length - limit} open={open} onToggle={() => setOpen((o) => !o)} noun={noun} />
    </div>
  )
  if ((phoneList && phone) || (narrowList && narrow))
    return (
      <div className={cn(panel, "surface-dense overflow-hidden")}>
        <ol className="divide-y divide-nebula-border">
          {shown.map((r, i) => (
            <li key={rowKey(r)} className={cn("grid", unranked ? "grid-cols-[minmax(0,1fr)]" : "grid-cols-[20px_minmax(0,1fr)]", "gap-x-3 px-3.5 py-3.5")}>
              {/* la liste ordonnée donne déjà le rang aux lecteurs d'écran */}
              {!unranked && <span aria-hidden className="pt-0.5 text-right font-mono text-xs text-dusk tabular-nums">{i + 1}</span>}
              <div className="min-w-0">
                {/* le bloc a toute la largeur : les noms s'écrivent en entier */}
                <div className={cn("min-w-0 text-[13px]", unclip)}>{cols[0].cell(r)}</div>
                <dl className={cn("mt-2.5 grid grid-cols-3 gap-x-2 gap-y-1", narrowList && "sm:grid-cols-6")}>
                  {/* libellés d'une part, valeurs de l'autre : elles restent alignées quand un libellé passe à la ligne */}
                  {cols.slice(1).filter((c) => c.list !== "action").map((c) => {
                    const bar = c.style?.(r)
                    return (
                      <div key={c.key ?? c.head} className={cn("row-span-2 grid min-w-0 grid-rows-subgrid items-start", c.list === "wide" && "max-sm:col-span-full sm:col-span-2", c.list === "full" && "max-sm:col-span-full sm:col-span-4")}>
                        <dt className="text-[11px] leading-snug text-dusk">{c.title ? <HeadWithHint head={c.head} title={c.title} /> : c.head}</dt>
                        <dd className={cn("font-mono text-[12.5px] font-medium tabular-nums", (c.left || c.list) && ["min-w-0", unclip], c.left && "font-sans text-[13px]")}>
                          {/* la barre de repère part de la gauche, comme la valeur */}
                          <span className="block pb-1.5" style={bar && { ...bar, backgroundPosition: "left bottom -5px, left bottom -5px" }}>{c.cell(r)}</span>
                        </dd>
                      </div>
                    )
                  })}
                </dl>
                {cols.filter((c) => c.list === "action").map((c) => {
                  const link = c.cell(r)
                  // cible de 48 px sur téléphone, 36 px au-delà
                  return link && <div key={c.key ?? c.head} className="-mb-2 flex [&_a]:min-h-9 [&_a]:min-w-12 max-sm:[&_a]:min-h-12">{link}</div>
                })}
              </div>
            </li>
          ))}
        </ol>
        {more}
      </div>
    )
  return (
    <div className={bare ? "-mx-4 -mb-4 overflow-hidden border-t border-nebula-border" : cn(panel, "surface-dense overflow-hidden")}>
      <Table className="font-mono text-[12.5px] tabular-nums">
        <TableHeader>
          <TableRow className="border-nebula-border hover:bg-transparent">
            {cols.map((c) => (
              <TableHead key={c.key ?? c.head} className={cn("h-10 px-3.5 py-2 align-bottom font-sans text-[11px] leading-snug font-medium whitespace-normal text-dusk", c.left ? "text-left max-sm:w-36" : "text-right max-sm:min-w-[5.75rem]")}>
                {c.title ? <HeadWithHint head={c.head} title={c.title} /> : c.head}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {shown.map((r) => (
            <TableRow key={rowKey(r)} className="border-nebula-border hover:bg-primary/[.045]">
              {cols.map((c) => (
                <TableCell key={c.key ?? c.head} style={c.style?.(r)} className={cn("px-3.5 py-2.5", c.left ? "text-left font-sans text-[13px] max-sm:w-36" : "text-right")}>
                  {c.cell(r)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {more}
    </div>
  )
}

export const muted = (s: string) => <span className="font-sans text-xs text-muted-foreground">{s}</span>

/** Écart relatif après / avant, en vert ou rouge (deltaHtml dans l'ancien code). « en cours » si l'après n'est pas encore connu. */
export function Delta({ after, before }: { after: number | null; before: number | null }) {
  if (before == null || !isFinite(before) || before <= 0) return muted("—")
  if (after == null || !isFinite(after)) return muted("en cours")
  const r = after / before - 1
  return <span className={r > 0.02 ? "text-signal-green" : r < -0.02 ? "text-destructive" : undefined}>{(r > 0 ? "+" : "") + pct(r)}</span>
}

/** Liste de barres horizontales (meterRows dans l'ancien code) : libellé, barre relative au maximum, valeur. */
/** wide : colonne des libellés plus large (libellés à deux chaînes, par exemple). */
/** ranked : liste classée (lot D3, « Par chaîne ») : numéro de rang, barre de 6 px ; sur téléphone, la valeur passe sous la barre.
 *  start : premier numéro (la suite d'un podium). byWidth : la valeur passe sous la barre selon la largeur du bloc (moins de 440 px)
 *  et non de la fenêtre, pour une liste posée dans une colonne étroite. */
export function MeterList({ rows, wide, max, thick, ranked, start = 1, byWidth }: { rows: { key: string; label: ReactNode; v: number; right: ReactNode; color?: string; sub?: ReactNode }[]; wide?: boolean; max?: number; thick?: boolean; ranked?: boolean; start?: number; byWidth?: boolean }) {
  // max : valeur de la barre pleine (échelle fixe, avec un repère au bout) ; sans elle, la plus grande valeur remplit la barre
  const teinte = useTeinte()
  const mx = max ?? (Math.max(0, ...rows.map((r) => r.v)) || 1)
  // thick : barres progressivement plus épaisses selon la valeur (comme les traits de la carte)
  // 4 paliers : ≤10% = 1.5px (traits fins), ≤30% = 2.5px, ≤50% = 3.5px, >50% = 4.5px
  const barHeight = thick
    ? rows.map((r) => {
        const pct = mx > 0 ? r.v / mx : 0
        if (pct <= 0.1) return 1.5
        if (pct <= 0.3) return 2.5
        if (pct <= 0.5) return 3.5
        return 4.5
      })
    : rows.map(() => 1.5)
  const fill = (r: (typeof rows)[number]) => ({ width: `${Math.min(Math.max((r.v / mx) * 100, 1), 100).toFixed(1)}%`, background: r.color ? teinte(r.color) : `linear-gradient(90deg,rgba(${ACCENT},.45),rgb(${ACCENT}))` })
  const end = max != null && "after:absolute after:inset-y-0 after:right-0 after:w-px after:bg-(--piste-repere)"
  if (ranked) {
    // classes écrites en entier : Tailwind ne les devine pas à partir d'un préfixe
    const cls = byWidth
      ? { grid: "@min-[440px]:grid-cols-[20px_minmax(90px,1.4fr)_3fr_auto]", bar: "@max-[439px]:col-start-2", val: "@max-[439px]:col-start-2 @min-[440px]:text-right" }
      : { grid: "sm:grid-cols-[20px_minmax(140px,1.4fr)_3fr_auto]", bar: "max-sm:col-start-2", val: "max-sm:col-start-2 sm:text-right" }
    const list = (
      <ol start={start} className={cn("grid grid-cols-[20px_minmax(0,1fr)] gap-x-3 text-[13px]", cls.grid)}>
        {rows.map((r, i) => (
          <li key={r.key} className={cn("col-span-full grid grid-cols-subgrid items-center gap-y-1.5 py-2.5", i > 0 && "border-t border-nebula-border")}>
            {/* la liste ordonnée donne déjà le rang aux lecteurs d'écran */}
            <span aria-hidden className="text-right font-mono text-xs text-dusk tabular-nums">{start + i}</span>
            <div className="min-w-0 truncate">{r.label}</div>
            <div className={cn("relative h-1.5 overflow-hidden rounded-full bg-(--piste)", cls.bar, end)}>
              <div className="h-full min-w-1 rounded-full" style={fill(r)} />
            </div>
            <div className={cn("font-mono text-xs text-muted-foreground tabular-nums", cls.val)}>{r.right}</div>
            {r.sub ? <div className="col-start-2 -col-end-1 text-[11px] text-dusk">{r.sub}</div> : null}
          </li>
        ))}
      </ol>
    )
    return byWidth ? <div className="@container">{list}</div> : list
  }
  // une seule grille pour toutes les lignes (subgrid) : les barres commencent et finissent au même endroit
  return (
    // sur téléphone : le libellé sur toute la largeur, puis la barre et la valeur en dessous ; la barre garde au moins 80 px,
    // une valeur longue passe à la ligne
    <div className={cn("grid gap-x-3 text-[13px] max-sm:grid-cols-[minmax(80px,1fr)_minmax(0,auto)]", wide ? "sm:grid-cols-[minmax(0,2.2fr)_minmax(60px,1.6fr)_auto]" : "sm:grid-cols-[minmax(120px,1.4fr)_3fr_auto]")}>
      {rows.map((r, i) => (
        <div key={r.key} className={cn("col-span-full grid grid-cols-subgrid items-center py-2 max-sm:gap-y-1.5", i > 0 && "border-t border-nebula-border")}>
          <div className="min-w-0 truncate max-sm:col-span-2">{r.label}</div>
          <div className={cn("relative h-[1.5px] overflow-hidden rounded-full bg-(--piste-fine)", end, thick && "h-auto")}>
            <div
              className="rounded-full"
              style={{ height: thick ? `${barHeight[i]}px` : "100%", ...fill(r) }}
            />
          </div>
          <div className="text-right font-mono text-xs text-muted-foreground tabular-nums">{r.right}</div>
          {/* précision sur toute la largeur, sous la ligne (sans élargir la colonne des valeurs) */}
          {r.sub ? <div className="col-span-full mt-1 text-[11px] text-dusk">{r.sub}</div> : null}
        </div>
      ))}
    </div>
  )
}
