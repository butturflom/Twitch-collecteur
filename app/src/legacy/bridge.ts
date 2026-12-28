// Pont entre la coque React et l'ancien code (legacy.js), le temps de convertir les onglets un par un.
//
// - legacy.js reste un script « classique » : on l'injecte tel quel après le premier rendu React,
//   quand les éléments qu'il attend (#dot, #btnStart, #period, les <section>…) existent déjà.
// - Il prévient React par des événements : « legacy:tab » (onglet affiché), « legacy:overview » (données de la vue d'ensemble).
// - React l'appelle par les fonctions globales showTab() et openAddStreamer().
// - Les clics sur un élément [data-open="chaîne"] ou [data-goto="onglet"] sont gérés par l'ancien code, même dans React.
import { useSyncExternalStore } from "react"
import legacySrc from "./legacy.js?raw"
import legacyMarkup from "./legacy-markup.html?raw"
import * as periodes from "@/lib/periodes"
import type { ActiveRow, SharedRow } from "@/lib/overlap-days"
import type { RaidBilanLine } from "@/lib/calculs"
import type { MapScene } from "@/lib/share-image"
import type { CoverageRows } from "@/lib/couverture"

export type TabId = "overview" | "channel" | "game" | "chat" | "clip" | "audiences" | "map" | "settings" | "rosters"

/** Une chaîne telle que l'affiche l'ancien code : couleur attribuée et photo de profil (ou ''). */
export interface Who { c: string; color: string; img: string }
/** Graphique en courbes (préparé par lineSpec() dans l'ancien code). */
export interface LineSpec {
  series: { name: string; c: string; color: string; pts: [number, number | null][]; /** précision d'un point, dans son étiquette (« 5 712 300 au total ») */ notes?: string[] | null }[]
  unit: string; pct: boolean; yFloor: number; gaps: [number, number][]; height: number
  /** découpage de la période (lib/periodes.ts, PAS_DE) : les points sont alors à 0, 1, 2…, un par tranche ; absent : axe en millisecondes */
  pas?: { unite: periodes.Pas; T: { court: string; long: string; /** pourquoi la tranche n'a pas de valeur ; « » : le graphique le dit */ vide: string; /** heure ou journée pas encore finie */ encours?: boolean }[] }
}
/** Diagramme en barres. */
export interface BarSpec { items: { k: string; lbl: string; v: number }[]; color: string; unit: string }
export interface Kpi {
  label: string; value: string; hint?: string; trend?: number[] | null; trendLabel?: string
  /** source du détail dont vient la valeur : son étiquette de plage s'affiche ; absent : la période entière */
  src?: DetailSource
  /** valeur tirée des résumés : ce qu'ils couvrent (sinceLabel), « » : toute la période ; passe devant src */
  depuis?: string
  /** la valeur en part du total (« Actifs dans 2 chats ou plus »), pour sa jauge */
  part?: number | null
  /** le total de cette part, quand ce n'est pas la valeur affichée des viewers actifs (autres journées) */
  base?: string
}
export interface ChannelInfo extends Who {
  langs: string[] // codes de langue (fr, us, ru…) : plusieurs = chaîne multilingue
  live: boolean | null // null : état inconnu (pas d'API Twitch)
  game: string; title: string
  viewers: number | null // viewers en direct (intro, export)
  peak: number | null // viewers max relevés sur la période : c'est lui qu'affichent les cartes
  uniq: number; msgs: number
  recent: number | null // msg/min sur les 5 dernières minutes, si l'écoute tourne
  wrote: number | null // part des viewers qui ont écrit pendant le live en cours
  /** la période d'après les résumés quotidiens (null : pas de résumé) ; une valeur null garde celle du détail */
  roll?: { peak: number | null; uniq: number | null; msgs: number } | null
}
export interface PartRow extends Who {
  limited: string; avgV: number; perMin: number; msgK: number; /** actifs de la période ÷ viewers moyens ; null : estimation pas (encore) lue */ uniq: number | null; react: number | null; inter: number | null
}
export interface FollowerRow extends Who { fol: number; avgV: number | null; grow: number | null; /** plage des relevés (« depuis le 24 déc. ») ; « » : toute la période */ depuis?: string }
export interface BrandRow extends Who { with: { msgK: number; perMin: number }; without: { msgK: number; perMin: number } }
/** Une ligne du bloc « Modération du chat ». Compteurs null : inconnus sur la période (résumés quotidiens seulement), 0 : mesuré à zéro. */
export interface ModRow extends Who {
  limited: string; ban: number | null; to: number | null; clr: number | null; del: number | null; rate: number | null; drate: number | null
}

/** Top Streamers : analyse des streamers par viewers, heures de stream, croissance */
export interface TopStreamerRow extends Who {
  viewers: number
  peakViewers: number
  hours: number
  growth: number | null // croissance des followers entre le premier et le dernier relevé (%)
  growthBase: number | null // followers au premier relevé : la base du pourcentage (null : pas assez de relevés)
  activeDays: number
}

/** Communautés les plus impliquées : classées par perMin puis msgK ; subs, bits et raids à part. */
export interface InvestedCommunityRow extends Who {
  viewers: number
  perMin: number // part des viewers qui écrivent chaque minute
  msgK: number // messages par minute pour 1 000 viewers
  subs: number
  subsK: number // subs pour 1 000 viewers
  bits: number
  raidsReceived: number
  raidsViewers: number
}

/** Bandeau des raids reçus (raidTickerData dans legacy.js). older : aucun aujourd'hui, ce sont les derniers relevés. */
export interface RaidTickerData {
  older: boolean
  rows: { t: number; from: (Who & { name: string }) | null; to: Who; n: number; ago: string }[]
}

/** Activité de la période (activityData dans legacy.js) : les chiffres « nombre annoncé » et ce que couvrent les relevés. */
export interface ActivityData {
  /** début et fin réellement couverts (ms) ; null sans aucun relevé */
  from: number | null; to: number | null
  /** les relevés détaillés commencent après le début de la période demandée : les chiffres ne la couvrent pas toute */
  partial: boolean
  /** jours demandés (null : « Tout ») */
  asked: number | null
  /** pic de viewers simultanés, toutes chaînes ensemble, et son heure (ms) */
  peak: number | null; peakAt: number | null
  /** chaînes passées en live sur la période (null : aucun relevé de l'API) */
  lived: number | null
  followed: number
  /** chaînes en live en ce moment (null : direct inconnu) */
  liveNow: number | null
  /** temps où le collecteur n'a rien écouté sur la période (0 sous 15 min) */
  gapMs: number
  /** le pic vient des résumés quotidiens, plus aujourd'hui ; livedRolled : pareil pour les chaînes passées en live */
  rolled?: boolean
  livedRolled?: boolean
  /** « depuis le 11 déc. » quand les résumés ne portent le chiffre que sur une partie de la période ; « » sinon */
  peakSince?: string
  livedSince?: string
}
/** Journée en cours pour « Jour par jour » : toutes les chaînes suivies, sans la période. */
export interface TodayData { d: string; at: number; peak: number | null; peakAt: number | null; actives: number | null; msgs: number | null; chans: number | null }
export interface LiveGame {
  g: string
  /** les 4 chaînes les plus regardées sur ce jeu ; n : toutes */
  chans: Who[]; n: number
  viewers: number
  /** viewers actifs distincts ayant écrit sur ces chaînes dans les 10 dernières minutes */
  wrote: number
}
export interface RisingRow extends Who {
  game: string; v: number; v30: number; gain: number; rate: number
  /** messages par minute sur les 5 dernières minutes */
  mpm: number
  /** heure du dernier raid reçu pendant les 30 min comparées */
  raidAt: number | null
}
/** « En ce moment » (liveNowData dans legacy.js) : le direct, jamais la période. */
export interface LiveNowData {
  state: "ok" | "noapi" | "off" | "stale" | "loading"
  mode: "local" | "cloud"
  /** dernier relevé de l'API (ms) ; seen : dernier signal du collecteur */
  at: number | null; seen: number | null
  followed: number; live: number
  games: LiveGame[]
  rising: RisingRow[]
  /** chaînes qui remplissent les critères du classement ; young : en live depuis moins de 30 min */
  eligible: number; young: number
  /** des relevés remontent à 30 min */
  history: boolean
}

/** Une heure d'aujourd'hui. actives : personnes dont le premier message du jour tombe dans l'heure ; peak : pic de viewers simultanés ;
 *  null : inconnu (pas d'écoute, pas de relevé). */
export interface OverviewHour { k: string; court: string; long: string; deaf: boolean; peak: number | null; msgs: number | null; actives: number | null; chans: number | null }

export interface OverviewData {
  provisional?: boolean
  activity: ActivityData
  today: TodayData
  /** la journée d'hier d'après le détail (7 jours et plus) : sert seulement tant que la nuit ne l'a pas résumée */
  hier?: TodayData | null
  now: LiveNowData
  kpis: Kpi[]
  channels: ChannelInfo[]
  /** la période d'après les résumés, aujourd'hui compris ; null : pas (encore) lus, cartes et classements montrent le détail.
   *  subs : abonnements et subs offerts (null : aucune journée ne les porte), sur « dates » (« du 27 nov. au 26 déc. ») ;
   *  liveSince, evSince : « depuis le 11 déc. » quand viewers moyens, ou subs et bits, ne couvrent qu'une partie de la période */
  roll?: { subs: number | null; dates: string; liveSince?: string; evSince?: string } | null
  hasApi: boolean
  /** graphiques : chaînes tracées (les plus actives) sur le total suivi */
  chartOf: { shown: number; total: number }
  /** graphiques de Trafic : « depuis le 24 déc. » quand les données commencent après le début de la période ; « » sinon */
  volLabel?: string
  /** croissance des followers du Top des chaînes : « depuis le 23 nov. » quand aucun relevé ne remonte au début demandé */
  folSince?: string
  /** « Aujourd'hui » heure par heure (« Heure par heure » et mini-barres des chiffres) ; null : autre période */
  heures?: OverviewHour[] | null
  /** « Actifs dans 2 chats ou plus » le même jour, sur les journées terminées de la période (± 2,3 %) : n sur base viewers actifs des mêmes
   *  journées ; n null : pas encore de résumé. null : « Aujourd'hui », ou pas (encore) lu */
  deux?: { n: number | null; base: number | null; label: string } | null
  part: PartRow[] | null
  followers: FollowerRow[]
  brand: BrandRow[] | null
  /** « avec ou sans pub » calculé sur tout le détail, faute de comparaison possible aujourd'hui */
  brandWide?: boolean
  raids: RaidTickerData
  mod: { rows: ModRow[]; noDel: boolean } | null
  msgChart: LineSpec
  viewerChart: LineSpec | null
  /** Phase 3 : Top Streamers */
  topStreamers: TopStreamerRow[]
  /** Phase 3 : Communautés Investies */
  investedCommunities: InvestedCommunityRow[]
}

export interface MomentRow extends Who {
  t: number; when: string; game: string; m: number; score: number; wave: number | null; mood: string; emote: string; vod: string
}
export interface ClipRow extends Who {
  id: string; when: string; exact: boolean; title: string; views: number; /** null : minutes du clip plus gardées */ m: number | null; score: number | null; wave: number | null
}
export interface ClipsData {
  total: number; exact: number; comparable: number; hitRate: number | null; medianScore: number | null; rows: ClipRow[]
  /** 90 jours et Tout, une fois les résumés lus : « depuis le 27 nov. » ou « » ; absent : l'étiquette du détail (30 derniers jours) */
  since?: string
  /** des journées viennent des résumés : au-delà de 30 jours, seuls les 3 clips les plus vus par chaîne et par jour sont listés */
  archived?: boolean
}
/** Recommandation de raid : chaîne cible avec score de synergie */
export interface RaidRecommendation {
  /** Chaîne cible (avec photo et couleur) */
  to: Who
  /** Nom de la chaîne cible (si différent de c) */
  name: string
  /** Statut live de la cible */
  live: boolean | null
  /** Score de synergie (0-100) */
  score: number
  /** Viewers actifs communs ; sur plus d'une journée (raidsLabel défini) : par jour en moyenne */
  viewers: number
  /** Pourcentage des viewers actifs qui se trouvent chez la cible */
  share: number
  /** Personnes passées de la chaîne vers la cible */
  organicAB: number
}
export interface ChannelHead extends Who { langs: string[]; live: boolean | null; game: string; title: string; viewers: number | null; since: string }
/** Un live (relevés consécutifs d'une chaîne), calculé par l'ancien code ou lu dans la base (channel_lives). Heures déjà mises en forme (Paris). */
export interface LiveRun {
  /** premier et dernier relevé en live (ms) */
  s: number; e: number
  /** jour du début ; début et fin avec « hier » ou la date si ce n'est pas aujourd'hui ; heures seules pour la liste */
  day: string; start: string; end: string; startH: string; endH: string
  startKnown: boolean; endKnown: boolean; ongoing: boolean
  /** durée entre les deux relevés, « » pour un seul relevé */
  dur: string
  peak: number | null; peakAt: string; avg: number | null
  /** minimum après les 10 premières minutes ; null si le live est trop court */
  min: number | null
  /** hours : null pour les lives lus dans la base */
  games: { g: string; hours: number | null }[]
}
export interface LiveToday {
  /** les lives qui touchent aujourd'hui, du plus récent au plus ancien */
  today: LiveRun[]
  /** tous lives du jour confondus, s'il y en a plusieurs */
  total: { peak: number; avg: number } | null
  /** aucun live aujourd'hui : le dernier encore dans les relevés gardés */
  last: LiveRun | null
  /** aucun relevé ni période d'écoute aujourd'hui, toutes chaînes confondues */
  noData: boolean
  /** base Supabase : l'historique des lives peut être demandé */
  cloud: boolean
  /** live en cours : début annoncé par Twitch */
  twitchStart: string
}
export interface ChannelData {
  ch: ChannelHead
  list: (Who & { live: boolean })[]
  main: Kpi[]
  more: Kpi[]
  hasApi: boolean
  live: LiveToday | null // null : pas d'API Twitch
  /** période « Aujourd'hui » : les viewers max et les jeux sont dans le bloc du live, pas répétés plus bas */
  gamesInLive: boolean
  /** voisines. Sur la période (alsoDays défini) : n = communs le même jour, additionnés jour par jour ; share = n ÷ alsoBase, sur les
   *  mêmes journées ; perDay : leur nombre moyen par journée terminée. Sinon (détail) : communs et viewers actifs du détail. */
  also: (Who & { share: number; n: number; perDay?: number })[]
  alsoBase: number // viewers actifs de la chaîne : la base des pourcentages de « also »
  /** journées terminées de la chaîne derrière « also » ; absent : « also » vient du détail */
  alsoDays?: number
  alsoLabel?: string
  games: { g: string; hours: number }[] | null // null : pas d'API Twitch
  gamesLabel?: string // défini : « games » vient des résumés
  raids: RaidRecommendation[] | null // null : pas d'API Twitch ou pas en live
  raidsLabel?: string // défini : « raids » porte sur la période, d'après les résumés
  /** mini-barres des indicateurs au pas de la période ; null : résumés pas lus, les dernières journées de l'historique servent */
  bars?: { pics: ChannelBar[]; actifs: ChannelBar[] } | null
  hist: ChannelHist
  /** change quand les échanges de raids sont à relire (source, liste, tranche de 10 min) */
  raidsKey: string
  /** étiquette des deux courbes : « », ou ce que couvre le détail quand les résumés ne sont pas (encore) lus */
  volLabel?: string
  msgChart: LineSpec
  viewerChart: LineSpec | null // null : pas d'API Twitch
  /** journées couvertes par « Activité selon l'heure » (0 sur « Aujourd'hui », où les messages sont cumulés) */
  hourDays?: number
  hourLabel?: string // défini : « Activité selon l'heure » vient des résumés
  hourChart: BarSpec
}
export interface ChannelBar { d: string; nom: string; v: number | null; today: boolean }
/** « Historique », « Arrivées et départs », « Fidélité du chat », « Chemin de croissance », lives et raids passés : ils suivent la période choisie (« Aujourd'hui » : 7 jours). */
export interface ChannelHist {
  pas: periodes.Pas
  /** journées terminées à demander à channel_history et channel_stickiness */
  days: number
  /** première journée demandée (AAAA-MM-JJ) */
  d0: string
  /** période « Aujourd'hui » : les 7 derniers jours, jour par jour */
  auj: boolean
  /** la même fenêtre, en mots : « les 7 derniers jours », « depuis le début du suivi » */
  dit: string
  /** ce que la page sait déjà de chaque journée : celle en cours, et les relevés en live pour pondérer la moyenne des viewers */
  jours: { d: string; chatters: number; msgs: number; peak: number; snaps: number | null; vsum: number | null }[]
  /** passages sur la période, journée en cours comprise ; null : pas (encore) lus, channel_history les donne */
  passes: { out: HistoryRoute[]; in: HistoryRoute[]; days: number; label: string } | null
}

export interface ChatData {
  all: boolean // true : toutes les chaînes
  ch: ChannelHead | null
  list: (Who & { live: boolean })[]
  n: number // messages analysés
  moods: { key: string; label: string; share: number | null }[]
  kinds: {
    n: number; react: number; wave: number; inter: number; ad: number; co: number; cm: number
    parts: { key: string; label: string; desc: string; color: string; share: number }[]
  } | null
  kindRows: (Who & { n: number; react: number; wave: number; inter: number; ad: number; co: number; cm: number; ct: number })[] | null
  moodRows: (Who & { n: number; moods: number[]; emote: string })[] | null
  emotes: { k: string; v: number; share: number | null }[]
  words: { k: string; v: number }[]
  /** ce que couvrent ambiance et types (talk), emotes et mots (words), participation, pub : « depuis le 24 déc. », « » : toute la
   *  période ; absent : le détail gardé, dit par son étiquette habituelle */
  talkDepuis?: string
  wordsDepuis?: string
  partDepuis?: string
  brandDepuis?: string
  /** au pas de la période (LineSpec.pas) ; « Ce navigateur », ou 90 jours et Tout sans résumés : par tranches de 10 minutes */
  moodChart: LineSpec
  kindChart: LineSpec | null
  /** Onglet « Participation et modération » : mêmes données que la Vue d'ensemble d'avant (partData, brandOf, modData dans legacy.js),
   *  sur toutes les chaînes affichées, quelle que soit la chaîne choisie dans Chat. null : pas d'API (part), pas de relevé (brand, mod). */
  part: PartRow[] | null
  brand: BrandRow[] | null
  brandWide?: boolean
  mod: { rows: ModRow[]; noDel: boolean; /** comme talkDepuis */ depuis?: string; /** messages supprimés, quand leur plage diffère */ delDepuis?: string } | null
}

/** Onglet « Clip » : moments à clipper et clips, d'une chaîne ou de toutes. */
export interface ClipTabData {
  all: boolean
  ch: ChannelHead | null
  list: (Who & { live: boolean })[]
  moments: MomentRow[]
  /** les moments des jours sans minutes viennent des résumés : depuis quand la période est couverte (« » : en entier) ; absent : minutes seules */
  momentsSince?: string
  clips: ClipsData | null
}

/** Matrice de chevauchement : cells[i] = part des viewers actifs de la ligne vus aussi chez la colonne i (null sur la diagonale). */
export interface MatrixData { rows: { k: string; size: number; who: Who | null; cells: ({ r: number | null; n: number } | null)[] }[] }
export interface GameData {
  hasApi: boolean
  /** users : viewers actifs distincts ; byDay (résumés lus) : sur les journées terminées, perUser = messages par viewer actif et par
   *  jour ; null : pas compté (jeu vu seulement aujourd'hui, par exemple) */
  games: { g: string; chans: Who[]; air: string; avgV: number | null; users: number | null; msgs: number | null; perUser: number | null }[]
  byDay?: boolean
  /** « depuis le 24 déc. » ou « » quand le classement vient des résumés ; peopleSince : de même pour les personnes et les messages */
  since?: string
  peopleSince?: string
  /** « 24 déc. » quand les viewers actifs (estimés) ne comprennent pas encore la journée d'hier, avant les calculs de la nuit ; sinon « » */
  peopleTo?: string
  switchGames: { g: string; n: number; dv: number | null; dm: number | null }[]
  switchSince?: string
  matrix: MatrixData | null
  /** grille des résumés : « le même jour », nombres en moyenne par jour */
  matrixByDay?: boolean
  matrixSince?: string
}

/** Onglet Audiences, partie « En commun » (renderOverlap dans legacy.js). Le filtre de viewers ne touche pas `spread`. */
export interface OverlapData {
  filter: string
  /** count null : inconnu (compteurs des résumés pas encore lus) ; avec « jours », en moyenne par jour (filtersLabel) */
  filters: { key: string; label: string; tip: string; count: number | null }[]
  filterNote: { count: number | null; desc: string; share: number | null; total: number | null } | null
  /** viewers actifs (total) répartis selon le nombre de chaînes où ils écrivent : one, two, more (3 ou plus). single : un seul
   *  message ; talk3 : au moins 3 messages, dont talk3one sur une seule chaîne. chans : chaînes suivies. */
  spread: { total: number; one: number; two: number; more: number; single: number; talk3: number; talk3one: number; chans: number }
  /** les chaînes qui ont le plus de viewers actifs (7 au plus) */
  matrix: MatrixData
  /** nombre de chaînes qui ont des viewers actifs (la matrice n'en montre qu'une partie) */
  chans: number
  /** les paires les plus proches, rangées sur le pourcentage affiché (share) */
  pairs: { a: Who; b: Who; n: number; share: number; j: number }[]
  /** 2.21.0, 7 jours et plus avec la base : paires et grille comptent les viewers communs d'un même jour, journées additionnées (part) ;
   *  leur n est une moyenne par journée terminée. label : « depuis le 24 déc. » ou « » ; absent : relevés détaillés (personnes) */
  jours?: { label: string }
  /** 2.21.0, de même pour la répartition : « spread » porte alors les totaux des journées (les parts), spreadJours les moyennes par jour */
  spreadJours?: { total: number; one: number; two: number; more: number; label: string }
  /** étiquette des journées des compteurs du filtre */
  filtersLabel?: string
  /** ce que la page lit en plus, recalculé à chaque rendu d'Audiences (elle ne dépend pas de la Vue d'ensemble) */
  ctx: { raids: RaidTickerData
    /** 2.5.1 : première journée montrée par les paires (heure de Paris), pour signaler le chat partagé probable ; vide sans donnée */
    since: string }
}

export interface FlowRoute {
  a: Who; b: Who; n: number; gap: string
  /** un raid a eu lieu sur ce trajet pendant la période (on ne sait pas quels passages en viennent) */
  raid?: boolean
  /** 2.21.0, résumés seulement : nombre de passages (une même personne peut en faire plusieurs) */
  passages?: number
}

/** Onglet Audiences, partie « Qui va où » (renderFlows dans legacy.js) ; sert aussi au rapport général et au CSV. */
export interface FlowsData {
  total: number; routes: number; medianGap: string; raidCount: number; raidViewers: number
  flows: FlowRoute[]
  /** viewers actifs de la période ; ceux qui ont changé de stream au moins une fois (move) et oftenAt fois ou plus (often) */
  actives: number; move: number; often: number; oftenAt: number
  swStart: string // date (jj/mm/aaaa) depuis laquelle les changements sont comptés exactement, ou ''
  /** chaîne par chaîne, par solde décroissant. m : part de ses viewers actifs qui ont changé de stream (null sous 20 actifs) */
  rows: (Who & { n: number; m: number | null; in: number; out: number; net: number })[]
  /** parcours les plus nomades (anonymes : début de l'empreinte) */
  top: { id: string; moves: number; chans: number; path: (Who & { when: string })[]; more: number; span: string }[]
  /** journée en cours pour la carte des migrations (jamais dans byDay ni dans carte) : les 12 plus gros trajets */
  today: { d: string; routes: { a: Who; b: Who; n: number; gap: string; raid: boolean }[] }
  raids: { when: string; from: (Who & { name: string }) | null; to: Who; n: number }[]
  /** 2.21.0, 7 jours et plus avec la base : total, routes, medianGap, flows et rows viennent des journées (personnes de chaque
   *  journée, additionnées ; rows.n en moyenne par jour). dates : « du 3 déc. au 26 déc. » ; labels : « depuis le … » ou « ».
   *  Absent : relevés détaillés */
  jours?: { dates: string; label: string; gapLabel: string; partLabel: string }
  /** 2.21.0 : actives, move et often sont des personnes différentes sur les journées terminées (estimation à ± 2,3 %) */
  uniques?: { label: string }
  /** 2.21.0 : « » quand les raids de 90 jours ou de « Tout » ont été lus en entier ; absent : la copie de 60 jours */
  raidsDepuis?: string
  /** 2.22.0, avec la base : les étapes de la carte des migrations, 12 trajets au plus chacune. 30 jours : « semaine », quatre semaines, n en
   *  moyenne par journée terminée (jours : combien) ; 90 jours et Tout : « periode », un seul condensé, personnes de chaque journée
   *  additionnées. null : lecture en cours ou en échec. Absent : « Aujourd'hui », 7 jours, mode « Ce navigateur » */
  carte?: { pas: "semaine" | "periode"; etapes: { d: string; nom: string; court?: string; jours?: number; routes: { a: Who; b: Who; n: number; raid: boolean }[] }[] } | null
  /** Sur 7 jours, passages des journées passées, par jour et par paire (SQL flows_by_day). Absent si pas de base, base pas à jour ou erreur. Les viewers sont distincts
   *  par jour et par paire : ils ne s'additionnent pas d'un jour à l'autre. `raid` est une borne haute ; organic + raid = passages. */
  byDay?: { d: string; a: Who; b: Who; viewers: number; passages: number; organic: number; raid: number }[]
}

export interface SettingsData {
  mode: "local" | "cloud"; modeNote: string
  sbUrl: string; sbKey: string; sbCode: string; sbMsg: string
  /** état réel de la liaison ; local : mode « Ce navigateur » ; vide : adresse ou clé manquante ; attente : pas encore de réponse.
   *  sbVu : dernière synchro et dernier signal du collecteur, en mots */
  sbEtat: "local" | "vide" | "attente" | "erreur" | "ok"; sbVu: string
  /** live : en direct d'après le dernier relevé ; faux si le relevé est arrêté */
  chans: (Who & { live: boolean })[]; chanLimit: number | null; chansMsg: string
  addSearch: { msg: string; items: { login: string; name: string; img: string; live: boolean; viewers: number | null; lang: string; game: string; unchecked: boolean; followed: boolean }[] } | null
  apiReady: boolean; pendingLocal: string[]
  clientId: string; token: string; apiMsg: string
  /** API Twitch de ce navigateur ; attente : jeton enregistré, pas encore essayé depuis l'ouverture de la page */
  apiEtat: "vide" | "attente" | "erreur" | "ok"
  /** dbMsg : message ponctuel (restauration), vide sinon ; dbLignes : lignes de la copie de ce navigateur ; garde : jours gardés dans la
   *  base (null en mode local) */
  dbNote: string; dbMsg: string
  dbLignes: { presence: number; minutes: number; releves: number; evenements: number }
  garde: { minutes: number; presence: number; releves: number; evenements: number } | null
}

/** Chaînes non suivies qui ont raidé des chaînes suivies (raidSuggestions dans legacy.js). since : plus ancien raid lu (ms). */
export interface RaidSuggestions {
  since: number
  items: { c: string; raids: number; viewers: number; to: string[]; last: number }[]
}

/** « Échanges de raids » d'une chaîne (raidExchanges dans legacy.js) : un partenaire par ligne, triés par viewers. */
export interface RaidPartner extends Who {
  raids: number; viewers: number; last: number
  /** followed : chaîne suivie, sa fiche peut s'ouvrir ; both : présente dans les deux listes */
  followed: boolean; both: boolean
}
/** since : plus ancien raid lu, toutes chaînes confondues (ms ; 0 : aucun raid lu). sent : cibles suivies seulement. */
export interface RaidExchanges { since: number; received: RaidPartner[]; sent: RaidPartner[] }

/** Un raid reçu et son bilan des viewers (raidBilans dans legacy.js, table raid_bilan). Who : la chaîne qui a raidé. */
export interface RaidBilanRow extends Who {
  ts: number
  /** viewers annoncés par Twitch */
  viewers: number
  /** chaîne suivie et affichée : sa fiche peut s'ouvrir */
  open: boolean
  /** « complet », sinon la cause : les chiffres sont alors partiels et ne s'affichent pas */
  etat: string
  /** hausse plus forte que d'habitude (colonne lisible, calculée en SQL) */
  readable: boolean
  before: number | null; peak: number | null; after30: number | null
  /** hausse habituelle sans raid à dépasser ; null : trop peu de moments de comparaison */
  threshold: number | null
  msgBefore: number | null; msgAfter: number | null
  /** autres raids reçus par la chaîne dans la même fenêtre */
  others: number
}
/** local : pas de base Supabase ; absent : table pas encore créée (schema.sql) ; denied : accès refusé. rows : le plus récent d'abord. */
export type RaidBilans = { state: "local" | "absent" | "denied" } | { state: "ok"; rows: RaidBilanRow[]; truncated: boolean }
/** Faits marquants de la Carte (2.3.0) : bilans de raid des 7 dernières journées résumées, toutes chaînes suivies (raidFactRows dans
 *  legacy.js, table raid_bilan). lo..hi : la fenêtre lue (ms, minuit à Paris, hi exclu) ; rows : du plus ancien au plus récent ;
 *  truncated : plafond de lignes atteint, le début de la fenêtre manque. */
export type RaidFactRows = { state: "local" | "absent" | "denied" } | { state: "ok"; lo: number; hi: number; rows: RaidBilanLine[]; truncated: boolean }

/** Commandes du moteur de la Carte (dessin image par image, dans legacy.js). */
export interface MapApi {
  zoomIn: () => void; zoomOut: () => void; fit: () => void; recenter: () => void
  select: (id: string | null) => void; find: (id: string) => void; group: (g: number | null) => void; stop: () => void
  /** lecture / pause du mouvement des orbites (gardé dans la configuration) */
  togglePause: () => void
  /** mode Globe : glisser fait tourner l'univers en 3D au lieu de déplacer la vue */
  toggleGlobe: () => void
  /** le HUD a changé de taille (Ma Constellation, 2.2.0) : zones relues, vue d’ensemble recadrée */
  zonesChanged: () => void
  /** Faits marquants (2.3.0) : met en avant et cadre ces chaînes (celles qui sont sur la carte, renvoyées) ; null : efface */
  pair: (list: string[] | null) => string[]
  /** « Partager cette vue » (2.4.0) : la scène montrée à cet instant (planètes, liens, mise en avant), pour l'image composée en React */
  scene: () => MapScene
  /** 2.5.1 : liens au chat partagé probable (clés « a b », noms triés), tracés en pointillé ; les autres redeviennent pleins */
  sharedChat: (keys: string[]) => void
}
/** Ce que le moteur signale à React : fiche de la chaîne choisie, noms masqués, chaînes déplacées, groupe mis en avant. */
export interface MapNotice {
  /** links : voisines reliées par un trait ; share : part des viewers actifs de la chaîne vue chez la voisine ; out / inn : passages mesurés vers elle / depuis elle.
   *  Fiche à trois informations (2.1.2) : v, viewers en direct (0 hors ligne) ; near, la chaîne la plus proche (lien le plus épais ;
   *  share = communs ÷ viewers actifs de la chaîne choisie, le chiffre de l’étiquette du lien) ; spark, relevés de viewers du jour [heure, viewers ou null]. */
  info?: (Who & { sub: string; /** place dans son système (« étoile · 2 planètes »), et son groupe dans la vue Groupes */ role: string; v: number; live: boolean; near: (Who & { share: number; n: number }) | null; spark: [number, number | null][]; links: (Who & { share: number; n: number; out: number; inn: number })[] }) | null
  pins?: number; grp?: number | null
  /** mouvement des orbites mis en pause par l'utilisateur */
  paused?: boolean
  /** mode Globe actif */
  globe?: boolean
  /** derniers passages vus en direct (le plus récent d'abord) : heure, de, vers, nombre */
  log?: { t: number; from: string; to: string; n: number }[]
  /** Faits marquants (2.3.0) : les deux chaînes du fait mis en avant sur la carte ; null : aucun */
  pair?: string[] | null
}
export interface MapData {
  open: boolean // menu de gauche déplié
  view: "all" | "groups" | "sel"
  /** pour la ligne de statut et la fiche : jeu filtré (vide : tous), jeu du live en cours d’une chaîne */
  status: { game: string; gameOf: (c: string) => string | null | undefined }
  picked: number
  live: { on: boolean; count: number; total: number } // on : en direct seulement (défaut) ; count : en direct ; total : hors ligne comprises
  since: string // début des données qui portent les liens et les groupes (« 25 novembre ») ; vide sans données
  wake: boolean // carte vide parce que trop peu de chaînes sont en direct : proposer les hors ligne
  games: { key: string; label: string; count: number; on: boolean }[] | null // jeu en cours des chaînes en direct ; null : moins de 2 jeux
  mins: { key: string; label: string; count: number; on: boolean }[] | null // audience minimale (viewers en direct) ; null : aucun seuil utile
  pick: (Who & { langs: string[]; n: number; on: boolean })[] | null // vue « Ma sélection »
  pins: number
  empty: string // message quand il n'y a pas assez de chaînes pour une carte
  find: string[]
  /** les mêmes, de la plus regardée à la moins regardée : v, viewers en direct ; et, étoile de son système ; n, viewers actifs */
  places: (Who & { v: number; live: boolean; et: boolean; n: number })[]
  groups: { i: number; color: string; members: Who[]; viewers: number }[] | null
  solo: Who[]
  /** Ma Constellation (2.2.0) : chaînes choisies (1 à 3, encore suivies), chaînes suivies pour la recherche, et jour (« AAAA-MM-JJ »)
   *  du début des liens de la carte, fenêtre des recommandations ; vide sans données */
  stars: string[]
  chans: Who[]
  sinceDay: string
  /** Faits marquants (2.3.0) : bandeau déplié (gardé dans la configuration, mapAction("facts")) */
  facts: boolean
  /** zones : rectangles occupés par le HUD (statut, commandes, légende, fiche), en pixels de la scène ; k = « sheet » pour la fiche (2.1.2) */
  mount: ((els: { stage: HTMLElement; radar: HTMLElement; box: HTMLElement; notify: (n: MapNotice) => void; view?: (v: MapViewState) => void; zones?: () => { x: number; y: number; w: number; h: number; k: string }[] }) => MapApi) | null
}
/**
 * Vue de la carte, envoyée par le moteur à chaque dessin (le fond en volume la suit) : zoom k, déplacement tx/ty (pixels de
 * la carte de base), rotation à plat rot (radians) et rotation du globe q (quaternion [w, x, y, z]).
 */
export interface MapViewState { k: number; tx: number; ty: number; rot: number; q: number[] }

/** Historique d'une chaîne lu dans les rollups quotidiens (une ligne par jour agrégé). */
export interface HistoryDay { d: string; chatters: number; msgs: number; mins: number; peak: number; avg: number; out: number; in: number }
export interface HistoryRoute extends Who { n: number; raid: number }
export interface ChannelHistory { days: HistoryDay[]; out: HistoryRoute[]; in: HistoryRoute[] }

/**
 * Fidélité du chat d'une chaîne (« Sticky-Factor »), lue dans les rollups quotidiens : par jour, les viewers actifs et ceux qui ont
 * écrit chez une autre chaîne suivie juste après (partis). Le score sur 100 se calcule côté React : 100 × (1 − partis / actifs).
 * Sur la période, `actives` et `leavers` sont des sommes de jours : des personnes-jours, pas des personnes distinctes.
 */
export interface StickyDay { d: string; actives: number; leavers: number }
/** Quartiles du score parmi les chaînes suivies assez actives sur la période (n : leur nombre) ; null tant qu'aucune chaîne ne compte. */
export interface StickyNet { n: number; q1: number | null; med: number | null; q3: number | null }
/** old : journées de la période dont les partants sont encore la somme des trajets (absent : base pas à jour). */
export interface ChannelSticky { days: StickyDay[]; actives: number; leavers: number; net: StickyNet; old?: number }

/** Rythme d'une chaîne : viewers actifs par jour, moyenne des 7 derniers jours agrégés (recent) et des jours d'avant (base, écart type sd). */
export interface RhythmRow extends Who { nr: number; nb: number; recent: number; base: number; sd: number }

/** Viewers actifs uniques sur plusieurs jours, estimés par HyperLogLog (± 2,3 %) : réunion des chaînes (net) et chaque chaîne. */
export interface PeriodReach { from: string | null; to: string | null; days: number; net: number; chans: { c: string; n: number }[] }

/** Historique du réseau entier lu dans les rollups quotidiens (Vue d'ensemble). */
/** actives, peak, peakAt : absents (undefined) tant que schema.sql n'a pas été rejoué ; null : pas de calcul pour cette journée. */
export interface NetworkDay { d: string; msgs: number; avg: number; chans: number; actives?: number | null; peak?: number | null; peakAt?: number | null }
export interface NetworkTop extends Who { msgs: number; avg: number }
export interface NetworkHistory { days: NetworkDay[]; top: NetworkTop[] }

/** Couleur d'un message d'état : erreur, réussite constatée, ou neutre. */
export type BulkTone = "bad" | "good" | "idle"
/** « Ajouter plusieurs » après la réponse de la base : rest, ce qui reste dans le champ (pas ajouté) ; report, le message sous le formulaire. */
export interface BulkResult { rest: string; report: string; tone: BulkTone }

declare global {
  interface Window {
    /** null : pas de base Supabase (mode local) ou base pas à jour */
    networkHistory?: (days: number) => Promise<NetworkHistory | null>
    /** Secondes écoutées par chaîne et par journée terminée (daily_coverage), pour « c » ou toutes les chaînes ; null : pas de base, ou base
     *  sans la table. Calcul et seuils : lib/couverture.ts. */
    dailyCoverage?: (days: number, c?: string) => Promise<CoverageRows | null>
    periodReach?: (chans: string[], days: number) => Promise<PeriodReach | null>
    /** 2.21.0 : « depuis le 24 déc. » si ce qui commence ce jour-là (AAAA-MM-JJ) ne couvre pas la période, sinon « » */
    sinceLabel?: (first: string) => string
    /** lignes des rollups quotidiens (lib/overlap-days.ts) : chevauchement sur la durée et recoupements en personnes-jours ; null : pas de
     *  base ou base pas à jour. max : matrice limitée aux max chaînes les plus actives de la fenêtre, rendues dans « kept ». */
    overlapRows?: (chans: string[], days: number, max?: number) => Promise<{ actives: ActiveRow[]; shared: SharedRow[]; kept: string[] } | null>
    /** Ma Constellation (2.2.0) : lignes de daily_overlap_matrix touchant l'une des chaînes choisies, depuis d0 (« AAAA-MM-JJ »).
     *  null : pas de base Supabase, ou base sans la table. Une seule requête (par pages de 1 000). */
    constellationRows?: (stars: string[], d0: string) => Promise<SharedRow[] | null>
    /** 2.5.1 : lignes de daily_overlap_matrix de d0 à until exclu (shared_viewers ≥ 6, avec a_only et b_only), pour signaler le chat
     *  partagé probable sur la Carte et dans « En commun » ; [] si d0 ≥ until (aucune requête), null sans base. */
    sharedChatRows?: (d0: string, until: string) => Promise<SharedRow[] | null>
    channelHistory?: (c: string, days: number) => Promise<ChannelHistory | null>
    /** null : fonction SQL absente (base pas à jour) ; liste vide en mode local */
    channelLives?: (c: string, days: number) => Promise<LiveRun[] | null>
    channelSticky?: (c: string, days: number) => Promise<ChannelSticky | null>
    channelsRhythm?: (days: number) => Promise<RhythmRow[] | null>
    raidSuggestions?: () => Promise<RaidSuggestions | null>
    /** null : pas de base Supabase (mode local) ou base sans la table raid_events */
    raidExchanges?: (c: string, d0: string) => Promise<RaidExchanges | null>
    raidBilans?: (c: string, d0: string) => Promise<RaidBilans>
    raidFactRows?: () => Promise<RaidFactRows>
    showTab?: (t: TabId) => void
    openAddStreamer?: () => void
    setOverlapFilter?: (f: string) => void
    // Réglages (actions de l'ancien code)
    settingsMode?: (m: "local" | "cloud") => Promise<void>
    saveSupabase?: (url: string, key: string, code: string) => Promise<void>
    /** change seulement le code du tableau de bord (en-tête x-board-code) et relance la synchro */
    saveBoardCode?: (code: string) => Promise<void>
    runAddSearch?: (q: string) => Promise<void>
    addFromSearch?: (login: string, img: string) => void
    importLocal?: () => void
    dropLocal?: () => void
    removeChan?: (c: string) => void
    saveChanList?: (text: string) => void
    /** ajoute plusieurs chaînes (pseudos ou adresses séparés par des espaces, virgules ou retours à la ligne) ; over : au-delà de la limite ;
     *  result : null sans envoi à la base, sinon le compte rendu à l'arrivée de la réponse */
    addChanList?: (text: string) => { added: number; already: number; invalid: string[]; over: string[]; result: Promise<BulkResult> | null }
    saveApi?: (clientId: string, token: string) => void
    genToken?: (clientId: string, secret: string) => Promise<boolean>
    exportDb?: () => void
    importDbFile?: (f: File) => Promise<void>
    resetDb?: () => Promise<void>
    forceFullResync?: () => Promise<boolean>
    // Carte
    /** « Partager cette vue » (2.4.0) : adresse de la base, clé, code du tableau de cette installation, à chercher dans le texte de l'image */
    shareForbidden?: () => string[]
    mapAction?: (a: "side" | "game" | "view" | "live" | "pick" | "pins" | "relayout" | "min" | "reset" | "stars" | "facts", v?: string | string[] | boolean, on?: boolean) => void
    __legacyLoaded?: boolean
    /** calculs des périodes (lib/periodes.ts), lus par legacy.js */
    periodes?: typeof periodes
  }
}

// Le balisage ancien est coupé en deux : les filtres (dans l'en-tête de page React) et les onglets.
const cut = legacyMarkup.indexOf('<section id="t-overview"')
export const filtersHtml = legacyMarkup.slice(0, cut)
export const sectionsHtml = legacyMarkup.slice(cut)

export function loadLegacy() {
  if (window.__legacyLoaded) return
  window.__legacyLoaded = true
  window.periodes = periodes
  const s = document.createElement("script")
  s.textContent = legacySrc
  document.body.appendChild(s)
}

// Dernières données reçues pour un événement, gardées hors des composants : l'ancien code les envoie
// pendant son rendu, parfois avant que le composant qui les affiche soit monté.
function legacyStore<T>(event: string) {
  let value: T | undefined = undefined // undefined : rien reçu pour l'instant
  const subs = new Set<() => void>()
  window.addEventListener(event, (e) => {
    value = (e as CustomEvent<T>).detail
    subs.forEach((f) => f())
  })
  const subscribe = (f: () => void) => (subs.add(f), () => void subs.delete(f))
  return () => useSyncExternalStore(subscribe, () => value)
}

// « Par chaîne » : undefined tant que rien n'est reçu, null s'il n'y a aucune chaîne suivie
export const useChannelData = legacyStore<ChannelData | null>("legacy:channel")

export const useOverviewData = legacyStore<OverviewData>("legacy:overview")
export const useOverviewPending = legacyStore<boolean>("legacy:overviewPending")
/** La période choisie : son nom, la plage réelle couverte par les relevés détaillés, et si les filtres sont affichés (ni Réglages ni
 *  Carte). rollups : avec une base, hors « Aujourd'hui », certains blocs de la Vue d'ensemble remontent plus loin que cette plage. */
export type DetailSource = "pres" | "mins" | "snaps" | "textes" | "raids"
export interface PeriodInfo {
  key: string; label: string
  /** la plage du détail ; asked : la plage demandée (bornée à la première journée résumée), sur « days » jours */
  range: string; asked?: string; days?: number
  /** par source du détail, ce qu'elle couvre quand la période demandée dépasse sa durée de conservation ; « » : tout est couvert */
  detail?: Record<DetailSource, string>
  rollups: boolean; show: boolean
}
export const usePeriodInfo = legacyStore<PeriodInfo>("legacy:period")
/** Onglet actuellement affiché. */
export const useCurrentTab = legacyStore<TabId>("legacy:tab")

// Hook pour obtenir l'onglet actuel avec fallback
export function useTabWithFallback(fallback: TabId = "overview"): TabId {
  const tab = useCurrentTab()
  return tab ?? fallback
}

/** État du relevé (pilule de l'en-tête) : état court, problèmes [titre, détail], chiffres [libellé, valeur]. */
export interface StatusData {
  collectorVersion?: string
  head: string
  /** l'état en un ou deux mots, pour la pilule sur téléphone */
  short: string
  /** [titre, ce qui se passe et quoi faire, message technique brut, onglet où régler le problème] */
  alerts: [string, string, string?, string?][]
  facts: [string, string][]
  /** marche à suivre quand rien ne tourne encore */
  note: string
  /** bouton vers un onglet (data-goto) */
  action: { label: string; goto: string } | null
}
export const useStatusData = legacyStore<StatusData>("legacy:status")

export const useChatData = legacyStore<ChatData>("legacy:chat")
export const useGameData = legacyStore<GameData>("legacy:game")
export const useClipData = legacyStore<ClipTabData>("legacy:clip")
export const useAudienceState = legacyStore<"loading" | "ready" | "empty" | "error">("legacy:audienceState")
export const useOverlapData = legacyStore<OverlapData>("legacy:overlap")
export const useFlowsData = legacyStore<FlowsData>("legacy:flows")
export const useRaidRecommendations = legacyStore<RaidRecommendation[]>("legacy:raid-recommendations")

/** Rosters : une ligne par chaîne suivie, avec l'ensemble des viewers actifs (empreintes) de la période. */
export interface RosterChannel extends Who {
  users: Set<string>; msgs: number
  /** 2.21.0 : messages des journées terminées de la période (mêmes journées que period_reach) ; null : pas lus */
  msgsLong?: number | null
  /** la part de msgsLong qui vient de la journée d'hier */
  hier?: { d: string; msgs: number } | null
  /** « Aujourd'hui » seulement : viewers moyens et pic des relevés en live (Comparateur) */
  avg?: number | null; peak?: number
}
/** span : journées terminées à lire avec period_reach (7 jours et plus, avec la base ; 0 : les ensembles « users » font foi) */
export interface RostersData { chans: RosterChannel[]; span: number; today: boolean; proches: RostersProches | null }
/** Ce qui sert aux suggestions sur la période (résumés) : chaînes par viewers actifs, duos par communs du même jour (n : par journée
 *  terminée, en moyenne). null : les ensembles « users » servent. */
export interface RostersProches { top: string[]; duos: { a: string; b: string; n: number }[]; label: string }
export const useRostersData = legacyStore<RostersData>("legacy:rosters")

/** Type pour les données de requête du legacy.js (retour de la fonction Q()) */
export interface LegacyQuery {
  t0: number
  p0?: number
  tM?: number
  tS?: number
  pres: any[]
  mins: any[]
  snaps: any[]
  events: any[]
  clips?: any[]
  sw?: any[]
}

export const useSettingsData = legacyStore<SettingsData>("legacy:settings")

// « Ajouter un streamer » (barre latérale) : ouvre les Réglages puis place le curseur dans la recherche.
// La demande est gardée ici, car elle arrive parfois avant que la page Réglages soit affichée.
let focusAdd = false
const focusSubs = new Set<() => void>()
window.addEventListener("legacy:focus-add", () => { focusAdd = true; focusSubs.forEach((f) => f()) })
export function onFocusAdd(cb: () => void) {
  const run = () => { if (focusAdd) { focusAdd = false; cb() } }
  focusSubs.add(run)
  run()
  return () => void focusSubs.delete(run)
}
export const useMapData = legacyStore<MapData>("legacy:map")

// Lien vers une partie d'une page (data-goto="audiences" data-part="raids") : la demande est gardée ici, car elle arrive
// avant que la page soit affichée.
let wantedPart = ""
const partSubs = new Set<() => void>()
window.addEventListener("legacy:goto-part", (e) => { wantedPart = (e as CustomEvent<string>).detail; partSubs.forEach((f) => f()) })
export function onGotoPart(cb: (part: string) => void) {
  const run = () => { if (wantedPart) { const p = wantedPart; wantedPart = ""; cb(p) } }
  partSubs.add(run)
  run()
  return () => void partSubs.delete(run)
}
