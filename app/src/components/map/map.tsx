// Onglet « Carte ». React possède la page : menu de filtres, boutons, fiche de la chaîne choisie, messages.
// La carte elle-même (radar, disposition, rotation, glisser, zoom, activité en direct) est dessinée image par image par le
// moteur de l’ancien code, dans les éléments que React lui fournit (mount) ; il renvoie ses commandes (MapApi).
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from "react"
import { CircleQuestionMark, Crosshair, Globe, Maximize2, Menu, Minus, Pause, Play, Plus, RotateCcw, Share2, X } from "lucide-react"
import { Tabs, Tooltip } from "radix-ui"
import { Button } from "@/components/ui/button"
import { Kbd, LegendRows, MapLegend, MapStatus, Tool, useLegend, useNarrow } from "@/components/map/chrome"
import { Galaxy } from "@/components/map/galaxy"
import { Constellation } from "@/components/map/constellation"
import { RaidFactsBand } from "@/components/map/facts"
import { GameMenu } from "@/components/map/menu"
import { deC, MapSheet } from "@/components/map/sheet"
import { ShareDialog } from "@/components/map/share-view"
import { useMapData, type MapApi, type MapData, type MapNotice, type MapViewState } from "@/legacy/bridge"
import { pairKey, SHARED_CHAT_FIXED_FROM, sharedChatText } from "@/lib/overlap-days"
import { useSharedChatPairs } from "@/lib/use-shared-chat"

const act = (...a: Parameters<NonNullable<Window["mapAction"]>>) => window.mapAction?.(...a)

/** Quelles chaînes sont sur la carte : dit dans l’aide et dans la bulle ⓘ du statut. */
const scopeText = (d: MapData) => (d.view === "all" ? "Les chaînes suivies" : d.view === "sel" ? "Les chaînes cochées, quelle que soit la langue" : "Les chaînes avec au moins 5 viewers actifs") + (d.live.on ? " en direct en ce moment" : ", hors ligne comprises (planètes éteintes)")

/** Aide de la carte : une fenêtre à trois onglets (Lire, Signaux, Manipuler), ouverte par le bouton « ? » de la colonne de contrôles. */
function MapHelp({ d, onClose, shared }: { d: MapData; onClose: () => void; shared?: boolean }) {
  const tab = "rounded-md px-2.5 py-1 text-xs font-medium text-dusk transition-colors duration-200 hover:text-zinc-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-[state=active]:bg-white/[.07] data-[state=active]:text-zinc-100"
  const list = "mt-2.5 list-disc space-y-1.5 ps-4 leading-relaxed marker:text-zinc-600 [&_b]:font-semibold [&_b]:text-zinc-100"
  const links = d.view === "sel" ? 6 : 4
  return (
    <div role="dialog" aria-label="Aide de la carte" className="map-glass absolute top-2.5 right-[66px] z-30 flex max-h-[calc(100%-20px)] w-[min(400px,calc(100%-76px))] flex-col rounded-2xl bg-(--map-glass-solid) p-3 text-xs text-zinc-300 max-[600px]:top-2 max-[600px]:right-2 max-[600px]:max-h-[calc(100%-16px)] max-[600px]:w-[calc(100%-16px)]">
      <div className="mb-2 flex items-center justify-between gap-2">
        <b className="text-sm font-semibold text-zinc-100">Aide de la carte</b>
        <button type="button" className="grid size-6 place-items-center rounded-md text-zinc-400 transition-colors duration-200 hover:text-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none" aria-label="Fermer l’aide (Échap)" title="Fermer l’aide (Échap)" onClick={onClose}><X className="size-4" /></button>
      </div>
      <Tabs.Root defaultValue="lire" className="min-h-0 overflow-y-auto">
        <Tabs.List aria-label="Sections de l’aide" className="flex gap-1">
          <Tabs.Trigger value="lire" className={tab}>Lire</Tabs.Trigger>
          <Tabs.Trigger value="signaux" className={tab}>Signaux</Tabs.Trigger>
          <Tabs.Trigger value="manipuler" className={tab}>Manipuler</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="lire" className="outline-none">
          {/* la légende, aussi posée sur la carte (repliable) ; sur petit écran, elle n’est qu’ici */}
          <div className="mt-2.5 border-b border-white/10 pb-2.5">
            <LegendRows d={d} shared={shared} />
          </div>
          <ul className={list}>
            <li>{scopeText(d)}.</li>
            <li><b>Une planète</b> est une chaîne ; sa <b>taille</b> dit ses viewers en direct. Hors ligne, elle est petite et éteinte. Au centre, la planète Twitch.</li>
            <li><b>Traits, groupes et passages</b> ne disent pas l’instant : ils sont calculés sur tout le détail gardé{d.since && <>, <b>depuis le {d.since}</b></>}.</li>
            {d.sinceDay && d.sinceDay < SHARED_CHAT_FIXED_FROM && <li><b>Chat partagé</b> : {sharedChatText.note} Sur la carte, leurs traits sont en pointillé.</li>}
            <li>Les chaînes qui partagent leurs viewers forment un <b>système</b> : l’<b>étoile</b> (nom en gras) est celle qui a le plus de viewers actifs (pas forcément la plus grosse planète), les autres tournent autour d’elle, d’autant plus près qu’elles ont de viewers en commun avec elle. Les chaînes sans groupe restent seules.</li>
            <li>Un <b>trait</b> relie deux chaînes qui partagent des viewers actifs (les {links} liens les plus forts de chaque chaîne). Plus il est épais, plus la part en commun est grande, jusqu’à 50 % et plus.</li>
            <li>L’épaisseur d’un trait se lit du côté de la plus petite des deux chaînes. Les chiffres, eux, sont toujours la part de la chaîne choisie : la part de ses viewers actifs qui écrivent aussi chez l’autre, le même chiffre sur ses traits, dans sa fiche (« plus proche » : son trait le plus épais) et dans la bulle.</li>
            <li><b>Noms</b> : jusqu’à 30 chaînes, chacun s’affiche dès qu’il a la place (les étoiles d’abord) ; au-delà, seuls restent ceux des étoiles, de la chaîne choisie et de ses voisines.</li>
          </ul>
        </Tabs.Content>
        <Tabs.Content value="signaux" className="outline-none">
          <ul className={list}>
            <li><b>Comète</b> : quelqu’un qui écrivait chez une chaîne dans les 3 dernières heures vient d’écrire pour la première fois chez une autre. Le bandeau l’écrit (arc pâle si les deux ne sont pas reliées).</li>
            <li><b>Lueurs le long d’un trait</b> : les passages mesurés{d.since && <> depuis le {d.since}</>}, rejoués dans leur sens. Plus il y en a eu, plus elles sont nombreuses.</li>
            <li><b>Pointe au milieu d’un trait</b> : le sens le plus fréquent, quand il domine nettement (au moins 60 % de 10 passages ou plus).</li>
            <li><b>Onde sur une planète</b> : son chat vient d’écrire. <b>Pastilles</b> : abonnements, subs offerts, bits et raids.</li>
            <li>Dans la fiche, le sens est écrit « 7 vers X · 3 depuis X » ; sous 10 passages, on ne dit pas de sens.</li>
          </ul>
        </Tabs.Content>
        <Tabs.Content value="manipuler" className="outline-none">
          <ul className={list}>
            <li><b>Déplacer la carte</b> : glisser (un doigt sur téléphone). <b>Zoomer</b> : molette, pincement, boutons + et −, ou double-clic sur un endroit.</li>
            <li><b>Tourner en 3D</b> : bouton Globe (<Kbd>G</Kbd>), ou <Kbd>Alt</Kbd> enfoncé en glissant. Lâché en mouvement, le globe garde son élan ; un clic l’arrête. <b>Tourner à plat</b> : <Kbd>Maj</Kbd> + glisser autour du logo.</li>
            <li><b>Déplacer une chaîne ou un système</b> : glisser avec le clic droit. « Remettre les chaînes à leur place » remet tout en place.</li>
            <li><b>Ma constellation</b> : choisis 1 à 3 chaînes suivies dans le champ en haut de la carte. Elles et leurs voisines reliées restent en avant, le reste s’atténue, dans toutes les vues ; le choix est gardé d’une visite à l’autre. Dessous, les chaînes qui ont le plus de viewers actifs du chat en commun avec elles (en personnes-jours, au moins une journée à 10 en commun).</li>
            <li><b>Choisir une chaîne</b> : un clic affiche sa fiche (viewers en direct, chaîne la plus proche, courbe du jour) et les noms de ses voisines ; « Voir la chaîne » ou un double-clic l’ouvre dans Par chaîne.</li>
          </ul>
          <dl className="mt-3 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 border-t border-white/10 pt-3">
            {([
              [["+", "−"], "zoomer"], [["0"], "tout afficher"], [["C"], "recentrer"], [["P", "Espace"], "pause"], [["G"], "globe"],
              [["←", "→", "↑", "↓"], "déplacer la carte (chaîne choisie)"], [["?"], "cette aide"], [["Échap"], "fermer l’aide ou la fiche"],
            ] as [string[], string][]).map(([keys, what]) => (
              <div key={what} className="col-span-2 grid grid-cols-subgrid items-center">
                <dt className="flex flex-wrap gap-1">{keys.map((k) => <Kbd key={k}>{k}</Kbd>)}</dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  )
}

/** Curseur en mode Globe : crosshair au lieu de grab/grabbing pour signaler la rotation 3D. */
const GLOBE_CURSOR = "crosshair"
const MAP_CURSOR_DEFAULT = "grab"
const MAP_CURSOR_DRAGGING = "grabbing"

export function MapView() {
  const d = useMapData()
  const stage = useRef<HTMLDivElement>(null), radar = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const [api, setApi] = useState<MapApi | null>(null)
  const [help, setHelp] = useState(false)
  // « Partager cette vue » (2.4.0) : fenêtre d'aperçu et de téléchargement de l'image
  const [share, setShare] = useState(false)
  // menu façon jeu vidéo, par-dessus la carte : fermé au départ, la carte garde toute la largeur
  const [menu, setMenu] = useState(() => import.meta.env.DEV && new URLSearchParams(location.search).has("menu"))
  // bulle ⓘ du statut ; légende repliable ; sur petit écran les commandes passent sous la carte
  const [about, setAbout] = useState(false)
  const [legend, setLegend] = useLegend()
  const narrow = useNarrow()
  const [st, setSt] = useState<Required<MapNotice>>({ info: null, pins: 0, grp: null, paused: false, globe: false, log: [], pair: null })
  // téléphone : les recommandations de Ma Constellation dépliées passent par-dessus la carte ; le bandeau des faits s'efface dessous
  const [starsOver, setStarsOver] = useState(false)
  // 2.5.1 : liens au chat partagé probable sur les journées des traits (rien à partir du 12/12/2026) : pointillé, fiche et légende
  const flagged = useSharedChatPairs(d?.sinceDay || undefined)
  const sharedKeys = useMemo(() => {
    const on = new Set(d?.find ?? [])
    return [...flagged.keys()].filter((k) => k.split(" ").every((c) => on.has(c))).sort()
  }, [flagged, d?.find])
  const sharedKey = sharedKeys.join(",")
  useEffect(() => { api?.sharedChat?.(sharedKeys) }, [api, sharedKey]) // eslint-disable-line react-hooks/exhaustive-deps
  // sans animation demandée par le système, la carte ne bouge pas : le bouton lecture / pause n’a pas lieu d’être
  const still = useMemo(() => matchMedia("(prefers-reduced-motion: reduce)").matches, [])
  // Ouverture en deux temps (2.1.2, D9-16) : la carte d'abord, le HUD (statut, commandes, légende) 0,9 s plus tard, en fondu.
  // Mouvements réduits : tout est posé tout de suite. Une fois par visite de la Carte (pas à chaque filtre), à partir de la
  // première carte dessinée ; une carte vide (message à la place, données pas encore là) n'est pas retenue (voir data-hud).
  const [hud, setHud] = useState(still)
  const drawn = !!d?.mount
  useEffect(() => {
    if (hud || !drawn) return
    const t = window.setTimeout(() => setHud(true), 900)
    return () => clearTimeout(t)
  }, [hud, drawn])
  // vue du moteur (globe, zoom, déplacement), lue par le fond en volume à chaque image ; sans re-rendu React
  const skyView = useRef<MapViewState | null>(null)

  // à chaque nouvelle carte (filtres, vue, taille de la fenêtre…), le moteur est lancé dans les éléments de la page
  useEffect(() => {
    if (!api) return
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as Element | null
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || t?.closest?.(".mapsvg, input, select, textarea, [contenteditable], [data-share-dialog]")) return
      const k = e.key
      if (k === "p" || k === "P") api.togglePause()
      else if (k === "g" || k === "G") api.toggleGlobe()
      else if (k === "c" || k === "C") api.recenter()
      else if (k === "+" || k === "=") api.zoomIn()
      else if (k === "-" || k === "_") api.zoomOut()
      else if (k === "0") api.fit()
      else if (k === "?") { setAbout(false); setMenu(false); setHelp((h) => !h) }
      else if (k === "m" || k === "M") { setAbout(false); setHelp(false); setMenu((m) => !m) }
      else return
      e.preventDefault()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [api])

  // Échap ferme l’aide d’abord, puis le menu (écouté en capture, avant la fermeture de la fiche)
  useEffect(() => {
    if (!help && !menu) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      e.preventDefault()
      if (help) setHelp(false); else setMenu(false)
    }
    document.addEventListener("keydown", onKey, true)
    return () => document.removeEventListener("keydown", onKey, true)
  }, [help, menu])

  // Met à jour le curseur du SVG quand le mode Globe change
  useEffect(() => {
    if (!svgRef.current) return
    svgRef.current.style.cursor = st.globe ? GLOBE_CURSOR : MAP_CURSOR_DEFAULT
    return () => {
      if (svgRef.current) svgRef.current.style.cursor = MAP_CURSOR_DEFAULT
    }
  }, [st.globe])

  useEffect(() => {
    if (!st.info && !st.pair) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || (e.target as Element | null)?.closest?.(".mapsvg")) return
      // la fiche d'abord ; sinon les deux chaînes d'un fait marquant mises en avant (2.3.0)
      if (st.info) api?.select(null); else api?.pair(null)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [st.info, st.pair, api])

  useLayoutEffect(() => {
    if (!d || !stage.current || !radar.current || !box.current) return
    setSt((s) => ({ info: null, pins: d.pins, grp: null, paused: s.paused, globe: s.globe, log: s.log, pair: null }))
    if (!d.mount) { box.current.innerHTML = ""; radar.current.innerHTML = ""; setApi(null); return }
    // zones du HUD (2.1.2, DESIGN.md §10) : le moteur garde planètes, « Tout voir » et noms hors de ces rectangles ([data-hud-zone]) ;
    // la ligne de statut compte toujours deux lignes (le journal des passages apparaît et disparaît)
    const st0 = stage.current
    const zones = () => {
      const s = st0.getBoundingClientRect(), fr = st0.closest(".map-frame")
      return fr ? [...fr.querySelectorAll<HTMLElement>("[data-hud-zone]")].map((el) => {
        const r = el.getBoundingClientRect(), k = el.dataset.hudZone || ""
        return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: k === "status" ? Math.max(r.height, 70) : r.height, k }
      }) : []
    }
    const a = d.mount({ stage: stage.current, radar: radar.current, box: box.current, notify: (n) => setSt((s) => ({ ...s, ...n })), view: (v) => { skyView.current = v }, zones })
    setApi(a)
    // Le SVG de la carte est le premier enfant du conteneur .chart.mapbox
    const svg = box.current.querySelector("svg") as SVGSVGElement | null
    if (svg) {
      svgRef.current = svg
      // Curseur adaptatif selon le mode Globe
      svg.style.cursor = st.globe ? GLOBE_CURSOR : MAP_CURSOR_DEFAULT
    }
    return () => {
      a.stop()
      if (svgRef.current) svgRef.current.style.cursor = MAP_CURSOR_DEFAULT
    }
  }, [d])

  // même hauteur pour la préparation et la carte : sous 600 px l’en-tête tient sur deux lignes (121 px)
  const frame = "relative flex h-[calc(100dvh-84px-var(--bandeau-h,0px))] min-h-[420px] flex-col max-[600px]:h-[calc(100dvh-143px-var(--bandeau-h,0px))] max-[600px]:min-h-[424px]"
  if (!d)
    return (
      <div className={frame}>
        <div className="map-state grid flex-1 place-items-center rounded-2xl border border-white/10" role="status">
          <div className="flex flex-col items-center gap-4">
            <span aria-hidden className="size-[90px] animate-spin rounded-full border-2 border-(--dream-cyan)/50 border-t-transparent [animation-duration:1.6s] motion-reduce:animate-none motion-reduce:border-dashed motion-reduce:border-t-(--dream-cyan)/50" />
            <p className="text-sm text-(--map-ink-muted)">Préparation de la carte…</p>
          </div>
        </div>
      </div>
    )
  const info = st.info
  const openHelp = () => { setAbout(false); setMenu(false); setHelp((h) => !h) }
  // ---------- les commandes : une seule description, posée en colonne à droite, ou sous la carte sur petit écran ----------
  type Cmd = { id: string; icon: ReactNode; label: string; short: string; tip: string; k?: string; ks?: string; on?: boolean; props: ComponentProps<"button"> }
  // le bouton Menu reste là même quand les filtres vident la carte : c'est par lui qu'on les élargit
  const cMenu: Cmd = { id: "menu", icon: <Menu />, label: "Menu de la carte", short: "Menu", tip: "Menu de la carte : filtres, vue, recherche", k: "M", ks: "m", on: menu, props: { "aria-expanded": menu, "aria-controls": "map-menu", onClick: () => { setAbout(false); setHelp(false); setMenu((m) => !m) } } }
  const cPause: Cmd | null = still ? null : {
    id: "pause", icon: st.paused ? <Play /> : <Pause />, label: st.paused ? "Relancer le mouvement" : "Mettre en pause le mouvement", short: st.paused ? "Relancer" : "Pause", k: "P", ks: "p", on: st.paused,
    tip: st.paused
      ? "Relancer le mouvement des orbites et des lueurs"
      : info
        ? "Mouvement arrêté tant qu’une chaîne est choisie. Mettre en pause pour qu’il reste arrêté après."
        : "Mettre en pause le mouvement des orbites et des lueurs. Les signaux en direct (comètes, ondes) continuent.",
    props: { "aria-pressed": st.paused, onClick: () => api?.togglePause() },
  }
  const cGlobe: Cmd = { id: "globe", icon: <Globe />, label: "Mode Globe : glisser pour tourner en 3D", short: "Globe", k: "G", ks: "g", on: st.globe, tip: st.globe ? "Mode Globe : glisser fait tourner l’univers en 3D. Cliquer pour revenir au déplacement de la carte" : "Mode Globe : glisser fera tourner l’univers en 3D au lieu de déplacer la carte (ou Alt en glissant)", props: { "aria-pressed": st.globe, onClick: () => api?.toggleGlobe() } }
  const cIn: Cmd = { id: "in", icon: <Plus />, label: "Zoomer", short: "Zoomer", tip: "Zoomer", k: "+", ks: "+", props: { onClick: () => api?.zoomIn() } }
  const cOut: Cmd = { id: "out", icon: <Minus />, label: "Dézoomer", short: "Dézoomer", tip: "Dézoomer", k: "−", ks: "-", props: { onClick: () => api?.zoomOut() } }
  const cFit: Cmd = { id: "fit", icon: <Maximize2 />, label: narrow ? "Tout voir : tout afficher" : "Tout afficher", short: "Tout voir", tip: "Tout afficher, sans rotation", k: "0", ks: "0", props: { onClick: () => api?.fit() } }
  const cCenter: Cmd = { id: "center", icon: <Crosshair />, label: "Recentrer la carte", short: "Recentrer", tip: "Recentrer : la chaîne choisie, le groupe mis en avant, ou sinon le centre de la carte", k: "C", ks: "c", props: { onClick: () => api?.recenter() } }
  const cPins: Cmd | null = st.pins > 0 ? { id: "pins", icon: <RotateCcw />, label: "Remettre les chaînes à leur place", short: "Remettre", tip: "Remettre à leur place les chaînes déplacées", props: { onClick: () => act("pins") } } : null
  const cShare: Cmd = { id: "share", icon: <Share2 />, label: "Partager cette vue : fabriquer une image", short: "Partager", tip: "Partager cette vue : une image PNG de la carte, à relire puis télécharger", on: share, props: { "aria-haspopup": "dialog", "aria-expanded": share, disabled: !api, onClick: () => { setAbout(false); setMenu(false); setHelp(false); setShare(true) } } }
  const cHelp: Cmd = { id: "help", icon: <CircleQuestionMark />, label: "Aide de la carte", short: "Aide", tip: "Aide : lire, signaux, manipuler", k: "?", ks: "?", on: help, props: { "aria-haspopup": "dialog", "aria-expanded": help, onClick: openHelp } }
  const cmd = (c: Cmd | null, side: "left" | "top" = "left", bar = false) => c && (
    <Tool key={c.id} side={side} tip={c.tip} k={c.k} aria-label={c.label} aria-keyshortcuts={c.ks} data-on={c.on || undefined} className={bar ? "map-tool-bar" : "max-[600px]:size-12"} {...c.props}>
      {c.icon}{bar && <span aria-hidden>{c.short}</span>}
    </Tool>
  )
  const group = (...c: (Cmd | null)[]) => <div className="map-glass pointer-events-auto flex flex-col gap-0.5 rounded-2xl p-0.5">{c.map((x) => cmd(x))}</div>
  const column = "pointer-events-none absolute top-2.5 right-2.5 z-10 flex flex-col items-end gap-1.5"
  return (
    <Tooltip.Provider delayDuration={300}>
    <div className={frame}>
      <div className="map-frame relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-white/10 shadow-2xl shadow-black/50" data-hud={hud || d.empty ? "on" : "off"}>
        {/* zone du moteur : styles de l’ancienne interface (.legacy) pour le radar et le dessin SVG */}
        <div className="legacy h-full">
          <div className="panel mappanel h-full">
            <div className="mapstage" ref={stage}>
              <Galaxy view={skyView} />
              <div className="radar" ref={radar} />
              <div className="chart mapbox" ref={box} />
            </div>
          </div>
        </div>

        {menu && <GameMenu d={d} api={api} grp={st.grp} log={st.log} onClose={() => setMenu(false)} openHelp={() => { setMenu(false); setHelp(true) }} />}

        {d.empty ? (
          <div className="absolute inset-0 grid place-items-center p-4">
            <div className={column}>{group(cMenu)}</div>
            <div className="map-glass flex max-h-full w-full max-w-md flex-col items-center gap-3 overflow-y-auto rounded-[20px] border-dashed border-white/25 px-5 py-6 text-center">
              <p className="text-sm leading-relaxed">{d.empty}</p>
              {d.wake && <Button size="sm" className="h-10 rounded-xl text-[13px] max-[600px]:h-12 max-[600px]:w-full" onClick={() => act("live", "all")}>Afficher aussi les hors ligne</Button>}
              {d.view === "sel" && <Button size="sm" variant={d.wake ? "outline" : "default"} className="h-10 rounded-xl text-[13px] max-[600px]:h-12 max-[600px]:w-full" onClick={() => act("view", "all")}>Afficher toutes les chaînes</Button>}
            </div>
          </div>
        ) : (
          <>
            <MapStatus d={d} radar={radar} scope={scopeText(d)} open={about} onOpenChange={(v) => { if (v) { setMenu(false); setHelp(false) } setAbout(v) }} />
            {narrow ? (
              // sous la ligne de statut, là où le moteur réserve déjà la place des boutons (aucun nom dessous)
              <div data-hud-zone="tools" className="pointer-events-none absolute top-[50px] right-2 z-10 flex flex-col items-end">{group(cIn, cOut, cPins)}</div>
            ) : (
              <div data-hud-zone="tools" className={column}>{group(cMenu)}{group(cPause, cGlobe)}{group(cIn, cOut, cFit, cCenter, cPins)}{group(cShare)}{group(cHelp)}</div>
            )}
            <Constellation d={d} api={api} narrow={narrow} sheet={!!info} hidden={menu || help} onOver={setStarsOver} />
            <RaidFactsBand d={d} api={api} narrow={narrow} sheet={!!info} hidden={menu || help || starsOver} legend={legend && !narrow} pair={st.pair} />
            {!narrow && <MapLegend d={d} shared={sharedKeys.length > 0} open={legend} onOpen={setLegend} sheet={!!info} hidden={menu || help} />}
            {help && <MapHelp d={d} shared={sharedKeys.length > 0} onClose={() => setHelp(false)} />}
            <p className="sr-only" aria-live="polite">{info ? `Fiche ${deC(info.c)} : ${info.live ? `${info.v.toLocaleString("fr-FR")} viewers en direct` : "hors ligne"}${info.near ? ` · plus proche : ${info.near.c}, ${Math.round(info.near.share * 100)} % de ses viewers actifs y écrivent aussi` : ""}` : ""}</p>
            {info && <MapSheet info={info} api={api} shared={!!info.near && flagged.has(pairKey(info.c, info.near.c))} />}
            <ShareDialog api={api} open={share} onOpenChange={setShare} likely={sharedKeys} />
          </>
        )}
      </div>
      {narrow && !d.empty && (
        <div role="group" aria-label="Commandes de la carte" data-hud={hud ? "on" : "off"} className="map-hud-bar mt-1.5 flex h-12 shrink-0 gap-0.5 max-[360px]:-mx-2 max-[360px]:gap-0">
          {[cMenu, cPause, cGlobe, cFit, cCenter, cShare, cHelp].map((c) => cmd(c, "top", true))}
        </div>
      )}
    </div>
    </Tooltip.Provider>
  )
}
