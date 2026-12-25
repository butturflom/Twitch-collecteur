// Aide de la Carte : une fenêtre à trois onglets (Lire, Signaux, Manipuler), ouverte par le bouton « ? ». Styles : playful/carte.css.
import { Tabs } from "radix-ui"
import { Cles, NOTE_REPERE, scopeText } from "@/components/map/chrome"
import type { MapData } from "@/legacy/bridge"
import { SHARED_CHAT_FIXED_FROM, sharedChatText } from "@/lib/overlap-days"
import { FenetrePilotee } from "@/playful/briques"
import cadeau from "@/assets/playful/nuit/cadeau.webp"
import etoile from "@/assets/playful/nuit/etoile.webp"
import fusee from "@/assets/playful/nuit/fusee.webp"
import gemme from "@/assets/playful/nuit/gemme.webp"
import marcheur from "@/assets/playful/nuit/marcheur.webp"

const SIGNAUX: [string, string, string][] = [
  [marcheur, "Un personnage marche sur un trait", "quelqu’un qui écrivait chez une chaîne dans les 3 dernières heures vient d’écrire pour la première fois chez l’autre. Ce n’est pas une personne réelle. Un arc pâle quand les deux ne sont pas reliées."],
  [etoile, "Une étoile s’élève", "un abonnement."],
  [cadeau, "Un cadeau s’élève", "des subs offerts."],
  [gemme, "Une gemme s’élève", "des bits."],
  [fusee, "Une fusée arrive", "un raid, depuis la chaîne qui l’envoie quand elle est sur la carte."],
]

const GESTES: [string, string][] = [
  ["Glisser", "déplacer la carte"],
  ["Molette, pincement, + et −", "zoomer (double-clic sur un endroit : zoomer là)"],
  ["Clic sur une planète", "ouvrir sa fiche et nommer ses voisines"],
  ["Double-clic sur une planète", "ouvrir la page Par chaîne"],
  ["Mode Globe (G), ou Alt et glisser", "tourner la carte en 3D ; lâchée en mouvement, elle garde son élan, un clic l’arrête"],
  ["Maj et glisser autour de Twitch", "tourner la carte à plat"],
  ["Clic droit et glisser", "déplacer une chaîne ou son système ; « Remettre en place » dans le menu"],
  ["0", "tout afficher, sans rotation"],
  ["C", "recentrer"],
  ["P ou Espace", "mettre en pause, relancer"],
  ["M", "ouvrir le menu"],
  ["Tabulation, puis flèches", "passer d’une planète à l’autre ; Entrée ouvre la fiche"],
  ["Flèches, sur la carte", "déplacer la carte"],
  ["Échap", "fermer le menu ou la fiche, effacer la mise en avant"],
]

export function MapHelp({ d, open, onClose, shared, retour }: { d: MapData; open: boolean; onClose: () => void; shared?: boolean; retour: (avant: HTMLElement | null) => HTMLElement | null }) {
  const liens = d.view === "sel" ? 6 : 4
  return (
    <FenetrePilotee ouverte={open} onFermer={onClose} titre="Aide de la carte" retour={retour}>
      <Tabs.Root defaultValue="lire" className="pi-map-aide">
        <Tabs.List aria-label="Rubriques de l’aide" className="pi-seg">
          <Tabs.Trigger value="lire">Lire</Tabs.Trigger>
          <Tabs.Trigger value="signaux">Signaux</Tabs.Trigger>
          <Tabs.Trigger value="manipuler">Manipuler</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="lire">
          {/* la légende, aussi posée sur la carte (repliable) ; sur petit écran, elle n’est qu’ici */}
          <Cles d={d} shared={shared} />
          <p>{scopeText(d)}. Une planète est une chaîne ; sa couleur sert à la reconnaître, elle ne mesure rien.</p>
          <p><b>Un système</b> réunit les chaînes qui partagent leurs viewers actifs. L’étoile en a le plus (ce n’est pas forcément la plus grosse planète) ; les autres tournent autour d’elle, d’autant plus près qu’elles en partagent avec elle. Une chaîne sans groupe reste seule.</p>
          <p><b>Un trait</b> relie deux chaînes qui partagent des viewers actifs : les {liens} liens les plus forts de chaque chaîne. Son épaisseur se lit du côté de la plus petite des deux. Les chiffres, eux, sont toujours la part de la chaîne choisie : le même sur ses traits, dans sa fiche et dans la bulle. La flèche apparaît quand un sens domine nettement (au moins 60 % de 10 passages ou plus).</p>
          <p><b>Traits, groupes et passages</b> ne disent pas l’instant : ils sont calculés sur tout le détail gardé{d.since && <>, <b>depuis le {d.since}</b></>}.</p>
          {d.sinceDay && d.sinceDay < SHARED_CHAT_FIXED_FROM && <p><b>Chat partagé</b> : {sharedChatText.note} Sur la carte, leurs traits sont en pointillé.</p>}
          <p><b>Noms</b> : jusqu’à 30 chaînes, chacun s’affiche dès qu’il a la place, les étoiles d’abord ; au-delà, seuls restent ceux des étoiles, de la chaîne choisie et de ses voisines.</p>
          <p><b>Ma constellation</b> : 1 à 3 chaînes suivies, gardées d’une visite à l’autre. Elles et leurs voisines reliées restent en avant, le reste s’atténue, dans toutes les vues.</p>
          <p>{NOTE_REPERE}</p>
        </Tabs.Content>
        <Tabs.Content value="signaux">
          <ul className="pi-map-sg">
            <li><span aria-hidden className="pi-map-onde" /><span><b>Une onde autour d’une planète</b> : des messages arrivent dans son chat.</span></li>
            {SIGNAUX.map(([src, titre, texte]) => <li key={titre}><img src={src} alt="" /><span><b>{titre}</b> : {texte}</span></li>)}
            <li><svg aria-hidden viewBox="0 0 44 24"><line x1="4" x2="40" y1="12" y2="12" strokeWidth="4.5" strokeDasharray=".1 11" strokeLinecap="round" /></svg><span><b>Des lueurs glissent le long d’un trait</b> : les passages mesurés{d.since && ` depuis le ${d.since}`}, rejoués dans leur sens. Plus il y en a eu, plus elles sont nombreuses.</span></li>
          </ul>
          <p>Le dernier signal est écrit en haut à gauche ; les derniers passages restent dans le menu, rubrique Journal.</p>
        </Tabs.Content>
        <Tabs.Content value="manipuler">
          <table className="pi-map-gestes"><tbody>{GESTES.map(([geste, effet]) => <tr key={geste}><th scope="row">{geste}</th><td>{effet}</td></tr>)}</tbody></table>
        </Tabs.Content>
      </Tabs.Root>
    </FenetrePilotee>
  )
}
