// Bloc « Modération du chat » sur une fenêtre lue dans les résumés quotidiens (SQL channel_moderation, voir schema.sql).
// Mêmes rapports et même tri que modData() (legacy.js), qui reste le calcul sur le détail brut. Formules et limites : CALCULS.md.
import type { ChannelModeration, ModRow, Who } from "@/legacy/bridge"

/** En dessous, un rapport aux messages ne veut rien dire (même seuil que modData). */
const MIN_MSGS = 200
const per1000 = (n: number | null, msgs: number | null) => (n != null && msgs != null && msgs >= MIN_MSGS ? (n / msgs) * 1000 : null)

/** Les lignes des chaînes affichées. Pas de pastille « chat limité » : les modes du chat ne sont pas gardés par jour. */
export function moderationRows(read: ChannelModeration, channels: Who[]): { rows: ModRow[]; noDel: boolean } {
  const byC = new Map(channels.map((w) => [w.c, w]))
  const rows: ModRow[] = []
  for (const r of read.chans) {
    const w = byC.get(r.c)
    if (!w) continue
    const sanctions = r.ban != null && r.timeout != null ? r.ban + r.timeout : null
    rows.push({ c: w.c, color: w.color, img: w.img, limited: "", ban: r.ban, to: r.timeout, clr: r.clear, del: r.del,
      rate: per1000(sanctions, r.msgs), drate: per1000(r.del, r.delMsgs) })
  }
  const v = (x: number | null) => x ?? -1
  rows.sort((a, b) => v(b.rate) - v(a.rate) || (b.ban ?? 0) + (b.to ?? 0) - ((a.ban ?? 0) + (a.to ?? 0)) || v(b.drate) - v(a.drate))
  return { rows, noDel: read.delFrom == null }
}

const jm = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`
const span = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400000) + 1
const counted = (from: string, to: string, days: number) =>
  (from === to ? `le ${jm(from)}` : `du ${jm(from)} au ${jm(to)}`) + (days < span(from, to) ? ` (${days} journées comptées sur ${span(from, to)})` : "")

/** La plage réellement couverte, en tête de la note du bloc. windowStart : première journée de la fenêtre demandée (AAAA-MM-JJ).
 *  null sans aucune journée de sanctions : le bloc reste alors au détail brut. */
export function moderationRange(read: ChannelModeration, windowStart: string): string | null {
  const { from, to, days, delFrom, delTo, delDays } = read
  if (!from || !to) return null
  const c = counted(from, to, days)
  let s = `${c[0].toUpperCase()}${c.slice(1)}, ${from === to ? "jour terminé" : "jours terminés"} (aujourd’hui exclu). `
  if (from > windowStart) s += `Rien avant le ${jm(from)} : les sanctions ne sont gardées en détail que quelques jours, et leur historique commence avec le résumé quotidien. `
  if (!delFrom || !delTo) s += "Les messages supprimés ne sont pas encore résumés. "
  else if (delFrom !== from || delTo !== to || delDays !== days) s += `Messages supprimés : ${counted(delFrom, delTo, delDays)}. `
  return s + "Le chat limité (mode lent, abonnés seuls…) n’est pas pris en compte sur cette période : aucune pastille ne le signale. "
}
