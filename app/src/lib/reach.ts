// La fonction SQL period_reach ne lit que 30 chaînes par appel (chans[1:30], schema.sql) ; les suivantes sont ignorées sans erreur.
//  - Les tailles par chaîne (« n ») se lisent par lots et se rassemblent sans erreur.
//  - La réunion (« net ») ne se recompose pas : deux réunions ne s'additionnent pas. Au-delà de 30 chaînes, un Net Reach ne porte donc
//    que sur les 30 premières envoyées, et il faut le dire.
// Même découpage dans scripts/rapport-mensuel.mjs (lots de 30, 2 à la fois) : les garder alignés.
import type { PeriodReach } from "@/legacy/bridge"

/** Chaînes lues par appel de period_reach. */
export const REACH_MAX = 30
/** Lots en cours en même temps : la requête SQL est coûteuse. */
const PARALLEL = 2
/** Durée pendant laquelle des tailles lues en entier sont réutilisées (changement de chaîne, passage de 30 à 90 jours). */
const KEEP_MS = 600_000

/** Tailles des chaînes rassemblées de plusieurs appels. Pas de « net » : il ne se recompose pas. */
export type ChanSizes = Pick<PeriodReach, "days" | "chans">
type Fetch = (chans: string[], days: number) => Promise<PeriodReach | null>

/** Lit toutes les chaînes par lots de 30, 2 lots à la fois ; les réponses sont rendues dans l'ordre des lots. Tout ou rien : null si
 *  un lot rend null, rejet si un lot échoue, et aucun autre lot n'est alors lancé. */
export async function readByLots(chans: string[], read: (lot: string[]) => Promise<PeriodReach | null>): Promise<PeriodReach[] | null> {
  const lots: string[][] = []
  for (let i = 0; i < chans.length; i += REACH_MAX) lots.push(chans.slice(i, i + REACH_MAX))
  const out: PeriodReach[] = []
  let next = 0, stopped = false
  const worker = async () => {
    while (!stopped && next < lots.length) {
      const i = next++
      try {
        const p = await read(lots[i])
        if (p) out[i] = p
        else stopped = true
      } catch (e) {
        stopped = true
        throw e
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(PARALLEL, lots.length) }, worker))
  return stopped ? null : out
}

const memo = new Map<string, { fetch: Fetch; until: number; p: Promise<ChanSizes | null> }>()

/** Viewers actifs uniques de chaque chaîne de la liste, de la plus grande à la plus petite. null : pas de base, ou base pas à jour.
 *  Rejette si un lot échoue. Deux demandes de la même liste partagent la lecture ; un échec ou une lecture vide n'est pas gardé. */
export function chanSizes(fetch: Fetch, chans: string[], days: number): Promise<ChanSizes | null> {
  const names = [...new Set(chans)].sort() // l'ordre de la liste suit le direct : il ne doit ni changer les lots ni relancer la lecture
  const key = `${days}|${names.join(",")}`
  const hit = memo.get(key)
  if (hit && hit.fetch === fetch && Date.now() < hit.until) return hit.p
  const p = readByLots(names, (lot) => fetch(lot, days)).then(
    (parts): ChanSizes | null =>
      parts && { days: Math.max(0, ...parts.map((x) => x.days)), chans: parts.flatMap((x) => x.chans).sort((a, b) => b.n - a.n) }
  )
  const entry = { fetch, until: Infinity, p }
  memo.set(key, entry)
  const drop = () => { if (memo.get(key) === entry) memo.delete(key) }
  p.then((r) => { if (r && r.days > 0) entry.until = Date.now() + KEEP_MS; else drop() }, drop)
  return p
}

/** « 30 chaînes sur 42 suivies » : ce que couvre le Net Reach d'un roster trop grand (total : ses chaînes encore suivies). */
export const cutShort = (total: number) => `${REACH_MAX} chaînes sur ${total} suivies`
/** La phrase qui accompagne ce Net Reach, à l'écran, au PDF et au CSV. */
export const cutText = (total: number) =>
  `Pas tout le roster : Net Reach, audience brute, cannibalisation et détail par chaîne ne portent que sur ses ${REACH_MAX} premières chaînes suivies (ordre d'ajout), sur ${total} suivies, car le calcul sur plusieurs jours n'en lit pas davantage.`
