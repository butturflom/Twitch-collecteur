import type { argile } from "./argile.mjs"

/** Une chaîne dans un rapport ; couleur null : pas de planète. */
export interface ChaineRapport { nom: string; couleur: readonly number[] | null; relief: number }
export type Colonne = readonly [titre: string, largeur: number, classe?: string]
/** Une paire de lib/overlap-days.ts. */
export interface PaireRapport { a: string; b: string; median: number; min: number; max: number; shared: number; fragile: boolean; days: number; sharedChat: number }

export function esc(s: unknown): string
export function feuille(polices: string): string
export function kpi(objet: string, titre: string, valeur: string, detail?: string): string
export function chaine(x: ChaineRapport): string
export function paire(a: ChaineRapport, b: ChaineRapport): string
export function trajet(a: ChaineRapport, b: ChaineRapport): string
export function barre(part: number, texte: string, creux?: boolean): string
export function pastille(texte: string, ton?: "" | "hausse" | "alerte"): string
export function note(html: string): string
export function tableau(titre: string, chapo: string, colonnes: readonly Colonne[], lignes: readonly (readonly string[])[], apres?: string): string
export function section(titre: string, html: string): string
export function avis(texte: string): string
export function lire(titre: string, definitions: readonly (readonly [string, string])[], apres?: string): string
export function prive(date: string): string
export const TITRE_CHEVAUCHEMENT: string
export function chevauchement(o: {
  fenetre: string; vues: readonly PaireRapport[]; max: number | null; T: { scale: (max: string, fragile: boolean) => string }
  chatPartage: (n: number) => string; qui: (nom: string) => ChaineRapport; num: (n: number) => string; pct: (x: number) => string; notes: readonly string[]
}): string
export function rapport(o: {
  titre: string; sous: string; puces: readonly string[]; court: string; date: string; illustration: readonly [nom: string, large?: boolean]
  chiffres: readonly string[]; blocs: readonly string[]; images: Readonly<Record<string, string>>
}): string
export function paginer(doc: Document): void
export function composer(doc: Document, formes: readonly HTMLImageElement[], dessiner: typeof argile): void
