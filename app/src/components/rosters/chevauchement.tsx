// « Chevauchement sur la durée » : ce que les chaînes ont en commun jour après jour, paire par paire (lib/overlap-days.ts). Le même bloc
// sert au roster choisi (les cinq paires les plus fortes) et au Comparateur (toutes, six au plus). Ce qui change la lecture d'un chiffre
// reste visible (fenêtre, chiffre fragile, chat partagé, paires écartées) ; la méthode est dans le « ⓘ » (InfoChevauchement).
import type { ReactNode } from "react"
import { fmt, pct as formatPct } from "@/lib/format"
import { barMax, OVERLAP_FRAGILE_SHARED, OVERLAP_MIN_ACTIVES, OVERLAP_MIN_DAYS, OVERLAP_SCREEN_PAIRS, overlapText, sharedChatText } from "@/lib/overlap-days"
import { cn } from "@/lib/utils"
import { Avis, Info, LienReglages, nb, pluriel } from "@/playful/briques"
import { Ic } from "@/playful/icones"
import { Planete } from "@/playful/planete"
import type { Who } from "@/legacy/bridge"
import type { Overlap } from "./donnees"

export const f = (n: number) => nb(fmt(n))
/** Même formateur que le PDF et le CSV (lib/format.ts). */
export const pct = (x: number) => nb(formatPct(x, "max1"))
/** Phrases partagées avec le PDF et le CSV, à la typographie de l'écran. */
export const texte = (s: string) => nb(s).replace(/'/g, "’")
/** « 2026-12-13 » → « 13/12 ». */
export const jm = (d: string | null) => d?.replace(/^\d{4}-(\d\d)-(\d\d)$/, "$2/$1") ?? ""
/** « du 13/12 au 24/12 », ou « le 24/12 » pour une seule journée. */
export const duAu = (from: string | null, to: string | null) => (!from ? "" : from === to ? `le ${jm(from)}` : `du ${jm(from)} au ${jm(to)}`)

/** Une chaîne retirée de la liste suivie n'a plus de couleur connue : planetColor en tire une de son nom. */
const quelle = (c: string, qui: Map<string, Who>): Who => qui.get(c) ?? { c, color: "", img: "" }

export function Chevauchement({ o, qui, max = OVERLAP_SCREEN_PAIRS, precision, colonnes }: {
  o: Overlap | null; qui: Map<string, Who>; max?: number
  /** ce que dit la valeur, après la plage */
  precision: string
  /** paires sur trois colonnes (Comparateur) */
  colonnes?: boolean
}) {
  if (!o) return <p className="pi-vide-bloc">Il faut au moins deux chaînes suivies.</p>
  if (o.s === "loading") return <p role="status" className="pi-vide-bloc">Lecture des journées agrégées…</p>
  if (o.s === "error") return <Avis erreur><b>Le chevauchement n’a pas pu être lu.</b> {o.msg}</Avis>
  if (o.s === "none") return <Avis>Ce bloc demande une base Supabase à jour. Relie la base dans <LienReglages /> ; si elle est déjà reliée, rejoue schema.sql dans le SQL Editor.</Avis>
  const r = o.r, vues = r.pairs.slice(0, max), haut = barMax(vues)
  const pied = [haut !== null && `La barre la plus longue vaut ${pct(haut)}.`, overlapText.rest(r.pairs, max), r.excluded > 0 && overlapText.excluded(r.excluded)].filter(Boolean).join(" ")
  return (
    <>
      <p className="pi-note pi-chv-t">
        <b>Sur {o.days} jours</b>{o.forced && " (la période affichée ne s’applique pas à ce bloc)"}
        {r.days >= OVERLAP_MIN_DAYS && nb(` · ${r.days} journées agrégées, ${duAu(r.from, r.to)} · ${precision}`)}
      </p>
      {r.days < OVERLAP_MIN_DAYS ? <p className="pi-vide-bloc">{texte(overlapText.notEnough(r.days))}</p>
        : !vues.length ? <p className="pi-vide-bloc">{texte(overlapText.none)}</p> : (
          <ul className={cn("pi-lb pi-chv", colonnes ? "pi-trois" : "pi-etale")}>
            {vues.map((p) => (
              <li key={`${p.a} ${p.b}`}>
                <div>
                  <span className="pi-lb-n">
                    <Planete {...quelle(p.a, qui)} /><b title={p.a}>{p.a}</b>
                    <span role="img" aria-label="et" className="pi-signe"><Ic n="paire" /></span>
                    <Planete {...quelle(p.b, qui)} /><b title={p.b}>{p.b}</b>
                  </span>
                </div>
                <span className="pi-lb-v"><b>{pct(p.median)}</b></span>
                {/* la valeur est écrite au-dessus : la barre ne fait que la dessiner ; hachurée quand le chiffre est fragile */}
                {haut !== null && <div aria-hidden className="pi-jauge" data-fragile={p.fragile ? "" : undefined}>{p.median > 0 && <i style={{ width: `${Math.max((p.median / haut) * 100, 1.5).toFixed(1)}%` }} />}</div>}
                <small>
                  <span>{nb(`${p.days < r.days ? `sur ${p.days} des ${r.days} journées · ` : ""}de ${pct(p.min)} à ${pct(p.max)} · ${f(p.shared)} en commun par jour${p.sharedChat > 0 ? ` · ${sharedChatText.days(p.sharedChat)}` : ""}`)}</span>
                  {p.fragile && <span className="pi-fragile"><Ic n="alerte" />{overlapText.fragile}</span>}
                </small>
              </li>
            ))}
          </ul>
        )}
      {pied && <p className="pi-note pi-chv-p">{texte(pied)}</p>}
    </>
  )
}

export const InfoChevauchement = ({ titre, children }: { titre: string; children?: ReactNode }) => (
  <Info titre={titre} label={`Comment lire : ${titre.toLowerCase()}`}>
    {children}
    <p><b>Part en commun par jour</b> : viewers actifs de la plus petite des deux chaînes vus aussi chez l’autre, en médiane sur les journées qui comptent. Une journée compte si les deux chaînes ont au moins {OVERLAP_MIN_ACTIVES} viewers actifs ; il en faut {OVERLAP_MIN_DAYS}. Les jours ne s’additionnent pas.</p>
    <p><b>Chiffre fragile</b> : la médiane des viewers en commun par jour est sous {OVERLAP_FRAGILE_SHARED}. Ces paires ont une barre hachurée et sont classées après les autres.</p>
    <p>{texte(sharedChatText.note)}</p>
  </Info>
)

export const nChaines = (n: number) => `${f(n)} ${pluriel(n, "chaîne")}`
