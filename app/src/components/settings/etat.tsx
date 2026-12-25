// Message d'état des Réglages : un point et une phrase. La couleur répète ce que le texte dit déjà.
import { cn } from "@/lib/utils"
import { nb } from "@/playful/briques"
import type { BulkTone } from "@/legacy/bridge"

/** Rouge pour une erreur, vert pour un succès, neutre sinon. Sans « ton », il est déduit du texte (messages de l'ancien code). La ligne
 *  reste dans la page même vide : un lecteur d'écran n'annonce que ce qui change dans une zone déjà là. */
export function Etat({ texte, ton, className }: { texte: string; ton?: BulkTone; className?: string }) {
  const non = ton ? ton === "bad" : /^(Erreur|Échec|C'est la clé secrète|Pseudo invalide|Recherche impossible|Le collecteur suit \d+ chaînes au maximum)/.test(texte)
  const oui = ton ? ton === "good" : /^(Connecté|API connectée|Sauvegarde restaurée|Copie resynchronisée|\d+ ajoutée)/.test(texte) || /(ajoutée?s?|retirée|enregistrées)\b/.test(texte)
  return <p role="status" className={cn("pi-note pi-dit", className)} data-ton={non ? "non" : oui ? "oui" : undefined}>{texte && <><i aria-hidden />{nb(texte)}</>}</p>
}
