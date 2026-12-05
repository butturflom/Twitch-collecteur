// États communs (lot D2, variante A « sobre, mat opaque ») : vide, erreur, chargement. Un seul gabarit : signe, titre, phrase,
// action. Surfaces et mouvements : index.css (.to2-state ; immobile avec les mouvements réduits). Posé dans une carte, un état
// vide ou en chargement prend le fond creusé, pour ne pas se confondre avec elle.
import type { ReactNode } from "react"
import { Orbit, TriangleAlert } from "lucide-react"
import { cn } from "@/lib/utils"

interface StateProps {
  title?: ReactNode
  children?: ReactNode
  /** Boutons ou liens proposés sous le texte. */
  action?: ReactNode
  /** Version resserrée, pour un état à l'intérieur d'une carte ou d'une colonne étroite. */
  compact?: boolean
  className?: string
}

function Frame({ kind, role, icon, title, children, action, compact, className, extra }: StateProps & { kind: "empty" | "error" | "load"; role?: "alert" | "status"; icon: ReactNode; extra?: ReactNode }) {
  // une phrase seule se centre sur son signe ; dès qu'il y a plusieurs étages, tout s'aligne en haut
  const single = !title !== !children && !action && !extra
  return (
    <div role={role} className={cn("to2-state", `to2-state-${kind}`, compact && "to2-state-compact", single && "items-center", className)}>
      <span aria-hidden className="to2-state-icon">{icon}</span>
      <div className="min-w-0 flex-1">
        {title && <p className="to2-state-title">{title}</p>}
        {children && <div className={cn("to2-state-body", !!title && "mt-1")}>{children}</div>}
        {extra}
        {action && <div className="mt-2.5 flex flex-wrap gap-2">{action}</div>}
      </div>
    </div>
  )
}

export function EmptyState(p: StateProps) {
  return <Frame {...p} kind="empty" icon={<Orbit />} />
}

/** Annoncé aux lecteurs d'écran dès qu'il apparaît (role="alert"). */
export function ErrorState(p: StateProps) {
  return <Frame {...p} kind="error" role="alert" icon={<TriangleAlert />} />
}

export function LoadingState(p: StateProps) {
  return (
    <Frame
      {...p}
      kind="load"
      role="status"
      icon={<span className="to2-spin" />}
      extra={p.compact ? undefined : <div aria-hidden className="to2-skeleton"><i /><i /><i /></div>}
    />
  )
}
