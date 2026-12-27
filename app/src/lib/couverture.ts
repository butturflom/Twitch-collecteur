// Couverture d'écoute : quelle part d'une journée le collecteur a-t-il vraiment écouté le chat ? Lue dans daily_coverage (schema.sql).
// Fonctions pures. Définition et seuils : ETUDE-STATISTIQUE.md, §10. Un trou n'est jamais comblé ni corrigé par le calcul : il est dit.
import { hhmm } from "./time.ts"

/** Sous cette part, une journée est « partielle » : le chiffre reste, avec une mention. */
export const COUV_COMPLETE = 0.95
/** Sous cette part, elle est « lacunaire » : à ne pas comparer aux autres. */
export const COUV_LACUNAIRE = 0.8
/** Journées citées dans une phrase, les plus basses d'abord. */
const CITEES = 6

export interface CoverageRows { rows: { d: string; c: string; listened_s: number; /** pause voulue, chaîne hors ligne (s) ; absente d'une base pas à jour */ paused_s?: number }[]; /** chaînes suivies aujourd'hui, et leur date d'ajout (ms) */ chans: { c: string; added: number }[] }
/** Part écoutée (0 à 1) de chaque journée terminée ; une journée absente est inconnue, jamais zéro. */
export type Couvertures = ReadonlyMap<string, number>
export type Niveau = "complete" | "partielle" | "lacunaire"

export const niveau = (part: number): Niveau => (part >= COUV_COMPLETE ? "complete" : part >= COUV_LACUNAIRE ? "partielle" : "lacunaire")

/** Minuit à Paris (UTC + 1 h ou + 2 h) au début de la journée « AAAA-MM-JJ ». */
function minuit(d: string) {
  const u = Date.parse(d + "T00:00:00Z")
  return hhmm(u - 7200000) === "00h00" ? u - 7200000 : u - 3600000
}

/** Secondes de la journée de Paris (23, 24 ou 25 h), depuis l'ajout de la chaîne si elle est arrivée ce jour-là ; 0 si elle est arrivée après. */
export function dureeJour(d: string, added = 0): number {
  const lendemain = new Date(Date.parse(d + "T12:00:00Z") + 86400000).toISOString().slice(0, 10)
  return Math.max(0, minuit(lendemain) - Math.max(minuit(d), added)) / 1000
}

/**
 * Σ secondes écoutées ÷ Σ durées, sur les chaînes suivies ce jour-là : celles d'aujourd'hui déjà ajoutées, plus celles qui ont une ligne
 * (retirées depuis). Une chaîne suivie sans ligne n'a pas été écoutée : elle compte zéro. Limite : une chaîne retirée depuis et jamais
 * écoutée ce jour-là n'est plus connue, la part peut alors être un peu haute.
 * Une pause voulue (chaîne hors ligne, place donnée à une autre) sort de la durée : ce n'est pas une panne. Une chaîne en pause toute la
 * journée ne compte donc pas ; si toutes le sont, la journée reste inconnue.
 */
export function couverture(q: CoverageRows | null): Couvertures {
  const out = new Map<string, number>()
  if (!q) return out
  const parJour = new Map<string, Map<string, { lu: number; pause: number }>>()
  for (const r of q.rows) {
    const m = parJour.get(r.d) ?? new Map<string, { lu: number; pause: number }>()
    m.set(r.c, { lu: r.listened_s, pause: r.paused_s ?? 0 }); parJour.set(r.d, m)
  }
  const added = new Map(q.chans.map((x) => [x.c, x.added]))
  for (const [d, lues] of parJour) {
    const pleine = dureeJour(d)
    let s = 0, total = 0
    for (const c of new Set([...lues.keys(), ...added.keys()])) {
      // retirée puis remise : la date d'ajout est la dernière, l'écoute d'avant compte quand même
      const duree = dureeJour(d, added.get(c)), { lu, pause } = lues.get(c) ?? { lu: 0, pause: 0 }
      const base = Math.max(0, (lu > 0 && !duree ? pleine : duree) - pause)
      total += base
      s += Math.min(lu, base)
    }
    if (total > 0) out.set(d, s / total)
  }
  return out
}

export const journeesLacunaires = (c: Couvertures, jours: readonly string[]) => jours.filter((d) => c.has(d) && niveau(c.get(d)!) === "lacunaire")

/** « 44 % » : arrondi vers le bas, pour ne jamais écrire 80 % sur une journée classée sous 80 %. */
export const partEcoutee = (part: number) => `${Math.floor(part * 100 + 1e-9)}\u00a0%`

function liste(c: Couvertures, jours: string[]) {
  const vues = jours.length > CITEES ? [...jours].sort((a, b) => c.get(a)! - c.get(b)!).slice(0, CITEES).sort() : jours
  return `${jours.length > CITEES ? ", dont les plus basses" : ""}\u00a0: ${vues.map((d) => `${d.slice(8)}/${d.slice(5, 7)} (${partEcoutee(c.get(d)!)})`).join(", ")}.`
}

/** Les journées mal écoutées parmi celles montrées ; vide si toutes sont complètes ou inconnues. */
export function phraseCouverture(c: Couvertures, jours: readonly string[]): string {
  const bas = journeesLacunaires(c, jours), part = jours.filter((d) => c.has(d) && niveau(c.get(d)!) === "partielle"), s = (n: number) => (n > 1 ? "s" : "")
  const out: string[] = []
  if (bas.length) out.push(`${bas.length} journée${s(bas.length)} écoutée${s(bas.length)} à moins de 80\u00a0%${liste(c, bas)}`)
  if (part.length) out.push(`${part.length} ${bas.length ? `autre${s(part.length)}` : `journée${s(part.length)} écoutée${s(part.length)}`} entre 80 et 95\u00a0%${liste(c, part)}`)
  return out.join(" ")
}
