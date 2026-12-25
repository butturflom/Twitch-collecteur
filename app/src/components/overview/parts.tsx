// Ce que Réglages, dernier onglet à l'ancien habillage, garde des briques d'origine : la surface d'une carte et l'attente des données.
import { useEffect, useState, type ReactNode } from "react"
import { ErrorState, LoadingState } from "@/components/ui/state"

/** Surface d'une carte : verre sombre (DESIGN.md §2 ; fond --glass par bg-deep-space, flou par « to2-card », index.css), bord nebula-border,
 *  rayon 16, aucun reflet. « to2-card » : un état posé dedans prend le fond creusé. */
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
