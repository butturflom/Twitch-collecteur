// Réglages : chaînes non suivies qui ont raidé des chaînes suivies (table raid_events, lue par raidSuggestions() dans legacy.js).
// Une aide pour choisir quoi suivre : on montre des faits (raids, viewers annoncés, vers qui), sans note ni prédiction.
import { useEffect, useState } from "react"
import { Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ChannelAvatar } from "@/components/channel-avatar"
import { Card } from "@/components/settings/card"
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/state"
import type { RaidSuggestions as Data, SettingsData } from "@/legacy/bridge"

const nf = new Intl.NumberFormat("fr-FR")
const day = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "Europe/Paris" })
const PAGE = 10

const targets = (to: string[]) => (to.length > 3 ? `${to.slice(0, 3).join(", ")} et ${to.length - 3} autre(s)` : to.join(", "))

export function RaidSuggestions({ d, embedded }: { d: SettingsData; embedded?: boolean }) {
  const [data, setData] = useState<Data | null>()
  const [error, setError] = useState("")
  const [shown, setShown] = useState(PAGE)
  const [tries, setTries] = useState(0)
  const full = d.chanLimit != null && d.chans.length >= d.chanLimit
  const followed = new Set(d.chans.map((x) => x.c))

  // relu quand la source change ; ajouter ou retirer une chaîne ne relance pas de requête (legacy garde la réponse 10 min)
  useEffect(() => {
    let gone = false
    setData(undefined)
    setError("")
    void (async () => {
      try {
        const r = (await window.raidSuggestions?.()) ?? null
        if (!gone) setData(r)
      } catch (e) {
        if (!gone) setError(e instanceof Error ? e.message : String(e))
      }
    })()
    return () => { gone = true }
  }, [d.mode, d.sbUrl, d.sbCode, tries])

  const desc = <>Chaînes que tu ne suis pas, classées par viewers envoyés à tes chaînes en raid{data?.since ? ` (depuis le ${day.format(data.since)})` : ""}. Les viewers sont ceux que Twitch annonce au moment du raid.</>

  const content = (
    <div className="space-y-3">
        {error ? (
          <ErrorState compact title="Lecture impossible" action={<Button size="sm" variant="secondary" onClick={() => setTries(tries + 1)}>Réessayer</Button>}>{error}</ErrorState>
        ) : data === undefined ? (
          <LoadingState compact title="Lecture des raids…" />
        ) : data === null ? (
          <EmptyState compact>Disponible avec la base Supabase du collecteur : les raids y sont enregistrés.</EmptyState>
        ) : !data.items.length ? (
          <EmptyState compact>Aucune chaîne à proposer pour l'instant. Si la base contient des raids, vérifie le code du tableau de bord.</EmptyState>
        ) : (
          <>
            {full && <p role="status" className="text-[12.5px] text-muted-foreground">Tu suis déjà {d.chanLimit} chaînes, le maximum : retire-en une avant d'ajouter.</p>}
            <ol className="divide-y divide-nebula-border rounded-lg border border-nebula-border">
              {data.items.slice(0, shown).map((x, i) => (
                // sur téléphone, le bouton passe sous le texte : rang, planète et texte gardent la largeur
                <li key={x.c} className="flex items-center gap-3 px-3 py-2 max-sm:grid max-sm:grid-cols-[20px_20px_minmax(0,1fr)] max-sm:gap-y-2 max-sm:py-3">
                  <span aria-hidden className="w-5 shrink-0 text-right font-mono text-xs text-dusk tabular-nums">{i + 1}</span>
                  <ChannelAvatar c={x.c} color="#8796c8" />
                  <div className="min-w-0 flex-1">
                    <a href={`https://www.twitch.tv/${x.c}`} target="_blank" rel="noreferrer" className="text-sm underline-offset-2 hover:underline">{x.c}</a>
                    <p className="text-xs text-muted-foreground">
                      {x.raids} raid(s), {nf.format(x.viewers)} viewers · vers {targets(x.to)} · dernier le {day.format(x.last)}
                    </p>
                  </div>
                  <Button size="sm" variant="secondary" className="max-sm:col-start-3 max-sm:justify-self-start max-sm:px-5" disabled={full || followed.has(x.c)} aria-label={followed.has(x.c) ? undefined : `Ajouter ${x.c}`} onClick={() => window.addFromSearch?.(x.c, "")}>
                    {followed.has(x.c) ? <><Check />Suivie</> : "Ajouter"}
                  </Button>
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap items-center gap-3">
              {shown < data.items.length && <Button size="sm" variant="ghost" onClick={() => setShown(shown + PAGE)}>Voir plus</Button>}
              <p className="text-xs text-muted-foreground">
                {Math.min(shown, data.items.length)} sur {data.items.length}. Seules comptent les chaînes avec au moins 2 raids ou 20 viewers envoyés.
              </p>
            </div>
          </>
        )}
    </div>
  )

  if (embedded) {
    return (
      <div className="space-y-3">
        <div>
          <h4 className="text-sm font-medium">Elles ont raidé tes chaînes</h4>
          <p className="mt-0.5 text-xs text-muted-foreground">{desc}</p>
        </div>
        {content}
      </div>
    )
  }
  return <Card title="Elles ont raidé tes chaînes" desc={desc}>{content}</Card>
}
