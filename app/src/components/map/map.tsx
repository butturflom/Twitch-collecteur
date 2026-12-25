// Onglet « Carte ». React possède la page : vue et portée, menu de filtres, commandes, panneaux, fiche de la chaîne choisie, messages.
// La carte elle-même (disposition, rotation, glisser, zoom, activité en direct) est dessinée image par image par le moteur de l’ancien
// code (legacy.js, renderMap), dans les éléments que React lui fournit (mount) ; il renvoie ses commandes (MapApi).
// Direction Playful Intelligence (2.15.0, D24-3) : ciel de nuit dans les deux thèmes, panneaux au thème choisi ; styles : playful/carte.css.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps } from "react"
import { Tooltip } from "radix-ui"
import { MapHelp } from "@/components/map/aide"
import { MapLegend, MapStatus, Portee, readLegend, Tool, useNarrow, writeLegend } from "@/components/map/chrome"
import { Constellation, useEtoiles } from "@/components/map/constellation"
import { RaidFactsBand } from "@/components/map/facts"
import { Galaxy } from "@/components/map/galaxy"
import { filtresActifs, GameMenu, rubriqueDev, type Rubrique } from "@/components/map/menu"
import { ShareDialog } from "@/components/map/share-view"
import { deC, MapSheet } from "@/components/map/sheet"
import { useMapData, type MapApi, type MapData, type MapNotice, type MapViewState } from "@/legacy/bridge"
import { pairKey } from "@/lib/overlap-days"
import { useSharedChatPairs } from "@/lib/use-shared-chat"
import repere from "@/assets/playful/nuit/repere.webp"
import { Seg } from "@/playful/briques"
import { Ic, type NomIcone } from "@/playful/icones"
import "@/playful/planete-carte"

const act = (...a: Parameters<NonNullable<Window["mapAction"]>>) => window.mapAction?.(...a)

const VUES: { k: MapData["view"]; label: string }[] = [{ k: "all", label: "Toutes les chaînes" }, { k: "groups", label: "Groupes" }, { k: "sel", label: "Ma sélection" }]

/** Titre d'une carte vide : la cause d'abord, le détail (compté par l'ancien code) dessous. */
const titreVide = (d: MapData) =>
  d.wake ? (d.live.count ? "Presque tout le monde dort" : "Tout le monde dort")
    : d.view === "sel" && d.picked < 2 ? "Choisis tes chaînes"
      : filtresActifs(d) ? "Filtres trop serrés"
        : "Pas encore de carte"

type Cote = { left: number; right: number; top: number; bottom: number }
const touche = (a: Cote, b: Cote) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

export function MapView() {
  const d = useMapData()
  const univers = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), radar = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null)
  const boutonMenu = useRef<HTMLButtonElement>(null)
  const [api, setApi] = useState<MapApi | null>(null)
  const [aide, setAide] = useState(false)
  // « Partager cette vue » (2.4.0) : fenêtre d'aperçu et de téléchargement de l'image
  const [share, setShare] = useState(false)
  // le menu passe par-dessus la carte : fermé au départ, la carte garde toute la largeur
  const [menu, setMenu] = useState(() => rubriqueDev() !== null)
  const [rubrique, setRubrique] = useState<Rubrique>(() => rubriqueDev() ?? "filtres")
  const narrow = useNarrow()
  const [st, setSt] = useState<Required<MapNotice>>({ info: null, pins: 0, grp: null, paused: false, globe: false, log: [], pair: null })
  const info = st.info
  // panneaux : la légende et les faits marquants sont tels qu'on les a laissés ; Ma constellation est dépliée quand la place le permet
  const [legende, setLegende] = useState(readLegend)
  const [faits, setFaits] = useState(true)
  const [constel, setConstel] = useState(() => innerWidth >= 1200)
  // téléphone : les recommandations de Ma constellation dépliées passent par-dessus la carte ; les faits marquants s'effacent dessous
  const [starsOver, setStarsOver] = useState(false)
  const choix = useEtoiles(d)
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
  // Ouverture en deux temps (2.1.2, D9-16) : la carte d'abord, les panneaux 0,9 s plus tard, en fondu.
  // Mouvements réduits : tout est posé tout de suite. Une fois par visite de la Carte (pas à chaque filtre), à partir de la
  // première carte dessinée ; une carte vide (message à la place, données pas encore là) n'est pas retenue (voir data-hud).
  const [hud, setHud] = useState(still)
  const drawn = !!d?.mount
  useEffect(() => {
    if (hud || !drawn) return
    const t = window.setTimeout(() => setHud(true), 900)
    return () => clearTimeout(t)
  }, [hud, drawn])
  // vue du moteur (globe, zoom, déplacement), lue par le ciel à chaque image ; sans re-rendu React
  const skyView = useRef<MapViewState | null>(null)

  const ouvrirAide = () => { setMenu(false); setAide(true) }
  const ouvrirMenu = (r?: Rubrique) => { if (r) setRubrique(r); devant("menu"); setMenu(true) }
  // le menu fermé, le clavier revient à son bouton (s'il n'est pas déjà ailleurs)
  const etaitOuvert = useRef(menu)
  useEffect(() => {
    if (etaitOuvert.current && !menu && !aide && (!document.activeElement || document.activeElement === document.body)) boutonMenu.current?.focus({ preventScroll: true })
    etaitOuvert.current = menu
  }, [menu, aide])

  // raccourcis de la carte, quand on n'écrit pas et qu'aucune fenêtre n'est ouverte ; le menu et l'aide répondent aussi sur une carte vide
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as Element | null
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || t?.closest?.(".mapsvg, input, select, textarea, [contenteditable]")) return
      const k = e.key
      if (t?.closest?.(".pi-fenetre")) { if (aide && k === "?") { e.preventDefault(); setAide(false) } return }
      if (k === "?") ouvrirAide()
      else if (k === "m" || k === "M") { if (menu) setMenu(false); else ouvrirMenu() }
      else if (!api) return
      else if (k === "p" || k === "P") api.togglePause()
      else if (k === "g" || k === "G") api.toggleGlobe()
      else if (k === "c" || k === "C") api.recenter()
      else if (k === "+" || k === "=") api.zoomIn()
      else if (k === "-" || k === "_") api.zoomOut()
      else if (k === "0") api.fit()
      else return
      e.preventDefault()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [api, aide, menu])

  // Échap ferme d’abord le menu (écouté en capture, avant la fermeture de la fiche) ; les fenêtres se ferment elles-mêmes
  useEffect(() => {
    if (!menu) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      e.preventDefault()
      setMenu(false)
    }
    document.addEventListener("keydown", onKey, true)
    return () => document.removeEventListener("keydown", onKey, true)
  }, [menu])

  useEffect(() => {
    if (!info && !st.pair) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || (e.target as Element | null)?.closest?.(".mapsvg")) return
      // la fiche d'abord ; sinon les deux chaînes d'un fait marquant mises en avant (2.3.0)
      if (info) api?.select(null); else api?.pair(null)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [info, st.pair, api])

  // Les panneaux de React occupent des rectangles ([data-hud-zone]) où le moteur ne met ni planète, ni nom, ni « Tout voir » (2.1.2) ;
  // l'état en haut à gauche compte toujours pour deux lignes pleines (la seconde, l'état de la vue et le dernier signal, va et vient)
  const zones = () => {
    const u = univers.current, s = stage.current?.getBoundingClientRect()
    return u && s ? [...u.querySelectorAll<HTMLElement>("[data-hud-zone]:not([data-cache], [data-dessous])")].map((el) => {
      const r = el.getBoundingClientRect(), k = el.dataset.hudZone || ""
      return { x: r.left - s.left, y: r.top - s.top, w: k === "status" ? Math.max(r.width, 300) : r.width, h: k === "status" ? Math.max(r.height, 70) : r.height, k }
    }) : []
  }
  const vues = useRef("")
  const signer = () => zones().filter((z) => z.k !== "status" && z.k !== "sheet").map((z) => [z.k, z.x, z.y, z.w, z.h].map((v) => (typeof v === "number" ? Math.round(v) : v)).join(" ")).join("|")

  // à chaque nouvelle carte (filtres, vue, taille de la fenêtre…), le moteur est lancé dans les éléments de la page
  useLayoutEffect(() => {
    if (!d || !stage.current || !radar.current || !box.current) return
    setSt((s) => ({ info: null, pins: d.pins, grp: null, paused: s.paused, globe: s.globe, log: s.log, pair: null }))
    if (!d.mount) { box.current.innerHTML = ""; radar.current.innerHTML = ""; setApi(null); return }
    const a = d.mount({ stage: stage.current, radar: radar.current, box: box.current, notify: (n) => setSt((s) => ({ ...s, ...n })), view: (v) => { skyView.current = v }, zones })
    vues.current = signer()
    setApi(a)
    return () => a.stop()
  }, [d]) // eslint-disable-line react-hooks/exhaustive-deps

  // les faits marquants s'ouvrent comme on les a laissés (configuration), une fois par visite ; repliés sur téléphone, où la carte est petite
  const lu = useRef(false)
  useLayoutEffect(() => { if (d && !lu.current) { lu.current = true; setFaits(d.facts && !narrow) } }, [d]) // eslint-disable-line react-hooks/exhaustive-deps

  // Deux panneaux ne se recouvrent jamais : quand la place manque, le dernier ouvert replie celui qu'il touche (sans changer ce qui est
  // enregistré), et cache son bouton s'il le touche encore (data-dessous). Contrôlé à chaque rendu et à chaque changement de taille ; le moteur relit alors les zones occupées.
  const ordre = useRef(["menu", "fiche", "constellation", "faits", "legende"])
  const devant = (nom: string) => { ordre.current = [nom, ...ordre.current.filter((x) => x !== nom)] }
  const fiche = info?.c
  useLayoutEffect(() => { if (fiche) devant("fiche") }, [fiche])
  const ranger = () => {
    const replier: Record<string, (v: boolean) => void> = { constellation: setConstel, faits: setFaits, legende: setLegende }
    const l = [...(univers.current?.querySelectorAll<HTMLElement>("[data-panneau]:not([data-cache])") ?? [])]
      .map((el) => ({ el, nom: el.dataset.panneau || "", plie: el.hasAttribute("data-bouton") || el.hasAttribute("data-repli"), r: el.getBoundingClientRect() }))
      .sort((a, b) => ordre.current.indexOf(a.nom) - ordre.current.indexOf(b.nom))
    l.forEach((b, j) => {
      const dessous = l.slice(0, j).some((a) => (!a.plie || !b.plie) && touche(a.r, b.r))
      if (dessous && !b.plie) replier[b.nom]?.(false)
      b.el.toggleAttribute("data-dessous", dessous && b.plie)
    })
    const s = signer()
    if (api && s !== vues.current) { vues.current = s; requestAnimationFrame(() => api.zonesChanged()) }
  }
  const dernier = useRef(ranger)
  dernier.current = ranger
  useLayoutEffect(() => {
    ranger()
    const u = univers.current
    if (!u) return
    const o = new ResizeObserver(() => dernier.current())
    for (const el of [u, ...u.querySelectorAll("[data-panneau]")]) o.observe(el)
    return () => o.disconnect()
  }) // eslint-disable-line react-hooks/exhaustive-deps

  // même cadre pour la préparation, la carte et la carte vide
  if (!d)
    return (
      <div className="pi-map">
        <div className="pi-map-u" role="status">
          <Galaxy view={skyView} />
          <img src={repere} alt="" className="pi-map-repere" />
          <p className="pi-map-prepare">Préparation de la carte…</p>
        </div>
      </div>
    )

  // ---------- les commandes : une seule description, posée en colonne à droite, ou sous la carte sur téléphone ----------
  type Cmd = { id: string; icone: NomIcone; label: string; court: string; tip: string; k?: string; ks?: string; props: ComponentProps<"button"> }
  const cMenu: Cmd = { id: "menu", icone: "menu", label: "Menu de la carte", court: "Menu", tip: "Menu de la carte : filtres, vue, recherche, journal", k: "M", ks: "m", props: { "aria-expanded": menu, "aria-controls": "map-menu", "data-on": menu || undefined, onClick: () => (menu ? setMenu(false) : ouvrirMenu()) } as ComponentProps<"button"> }
  const cPause: Cmd | null = still ? null : {
    id: "pause", icone: st.paused ? "lire" : "pause", label: st.paused ? "Relancer le mouvement" : "Mettre en pause le mouvement", court: st.paused ? "Relancer" : "Pause", k: "P", ks: "p",
    tip: st.paused
      ? "Relancer le mouvement des orbites et des lueurs"
      : info
        ? "Mouvement arrêté tant qu’une chaîne est choisie. Mettre en pause pour qu’il reste arrêté après."
        : "Mettre en pause le mouvement des orbites et des lueurs. Les signaux en direct continuent.",
    props: { "aria-pressed": st.paused, onClick: () => api?.togglePause() },
  }
  const cGlobe: Cmd = { id: "globe", icone: "globe", label: "Mode Globe : glisser pour tourner en 3D", court: "Globe", k: "G", ks: "g", tip: st.globe ? "Mode Globe : glisser fait tourner l’univers en 3D. Cliquer pour revenir au déplacement de la carte" : "Mode Globe : glisser fera tourner l’univers en 3D au lieu de déplacer la carte (ou Alt en glissant)", props: { "aria-pressed": st.globe, onClick: () => api?.toggleGlobe() } }
  const cPlus: Cmd = { id: "plus", icone: "plus", label: "Zoomer", court: "Zoomer", tip: "Zoomer", k: "+", ks: "+", props: { onClick: () => api?.zoomIn() } }
  const cMoins: Cmd = { id: "moins", icone: "moins", label: "Dézoomer", court: "Dézoomer", tip: "Dézoomer", k: "−", ks: "-", props: { onClick: () => api?.zoomOut() } }
  const cTout: Cmd = { id: "tout", icone: "cadrer", label: narrow ? "Tout voir : tout afficher" : "Tout afficher", court: "Tout voir", tip: "Tout afficher, sans rotation", k: "0", ks: "0", props: { onClick: () => api?.fit() } }
  const cCentre: Cmd = { id: "centre", icone: "viser", label: "Recentrer la carte", court: "Centrer", tip: "Recentrer : la chaîne choisie, le groupe mis en avant, ou sinon le centre de la carte", k: "C", ks: "c", props: { onClick: () => api?.recenter() } }
  const cRetour: Cmd | null = st.pins > 0 ? { id: "retour", icone: "retour", label: "Remettre les chaînes à leur place", court: "Remettre", tip: "Remettre à leur place les chaînes déplacées", props: { onClick: () => act("pins") } } : null
  const cPartage: Cmd = { id: "partage", icone: "partage", label: "Partager cette vue : fabriquer une image", court: "Partager", tip: "Partager cette vue : une image PNG de la carte, à relire puis télécharger", props: { "aria-haspopup": "dialog", "aria-expanded": share, disabled: !api, onClick: () => { setMenu(false); setShare(true) } } }
  const cAide: Cmd = { id: "aide", icone: "aide", label: "Aide de la carte", court: "Aide", tip: "Aide : lire, signaux, manipuler", k: "?", ks: "?", props: { "aria-haspopup": "dialog", "aria-expanded": aide, onClick: ouvrirAide } }
  const cmd = (c: Cmd | null, barre = false) => c && (
    <Tool key={c.id} ref={c.id === "menu" ? boutonMenu : undefined} side={barre ? "top" : "left"} tip={c.tip} k={c.k} aria-label={c.label} aria-keyshortcuts={c.ks} {...c.props}>
      <Ic n={c.icone} />{barre && <span aria-hidden>{c.court}</span>}
    </Tool>
  )
  const groupe = (...c: (Cmd | null)[]) => <div className="pi-map-gr">{c.map((x) => cmd(x))}</div>
  const filtres = filtresActifs(d)
  // le bouton Menu reste là même quand les filtres vident la carte : c'est par lui qu'on les élargit
  const menuBtn = (
    <button ref={boutonMenu} type="button" className="pi-btn pi-clair" title="Filtres, vue, recherche, journal (M)" aria-expanded={menu} aria-controls="map-menu" aria-keyshortcuts="m" onClick={() => ouvrirMenu()}>
      <Ic n="menu" />Menu{filtres > 0 && <span className="pi-map-n"><span aria-hidden>{filtres}</span><span className="pi-lu"> : {filtres} filtre{filtres > 1 ? "s actifs" : " actif"}</span></span>}
    </button>
  )
  return (
    <Tooltip.Provider delayDuration={300}>
      <div className="pi-map">
        <div className="pi-map-h">
          <Seg label="Vue de la carte" value={d.view} onChange={(k) => { if (k !== d.view) act("view", k) }} choix={VUES} />
          <p><Portee d={d} /></p>
        </div>
        <div ref={univers} className="pi-map-u" data-hud={hud || d.empty ? "on" : "off"} data-globe={st.globe ? "" : undefined}>
          {/* zone du moteur : styles de l’ancienne interface (.legacy) pour le dessin SVG et son bandeau, recopié par MapStatus */}
          <div className="legacy">
            <div className="panel mappanel">
              <div className="mapstage" ref={stage}>
                <Galaxy view={skyView} />
                <div className="radar" ref={radar} />
                <div className="chart mapbox" ref={box} />
              </div>
            </div>
          </div>

          {menu && (
            <GameMenu
              d={d} api={api} grp={st.grp} log={st.log} pins={st.pins} rubrique={rubrique} onRubrique={setRubrique} onClose={() => setMenu(false)}
              aide={<button type="button" className="pi-btn pi-clair pi-rond" aria-haspopup="dialog" aria-label="Aide de la carte (?)" title="Aide de la carte (?)" onClick={ouvrirAide}><Ic n="aide" /></button>}
            />
          )}

          {d.empty ? (
            <>
              <img src={repere} alt="" className="pi-map-repere" />
              <div className="pi-map-hg" data-cache={menu ? "" : undefined}><div className="pi-map-lig">{menuBtn}</div></div>
              <div role="status" className="pi-map-p pi-map-vide">
                <h2>{titreVide(d)}</h2>
                <p>{d.empty}</p>
                <div>
                  {d.wake && <button type="button" className="pi-btn pi-vif" onClick={() => act("live", "all")}>Afficher aussi les hors ligne</button>}
                  {!d.wake && d.view === "sel" && d.picked < 2 && <button type="button" className="pi-btn pi-vif" onClick={() => ouvrirMenu("vue")}>Cocher des chaînes</button>}
                  {!d.wake && !(d.view === "sel" && d.picked < 2) && filtres > 0 && <button type="button" className="pi-btn pi-vif" onClick={() => act("reset")}>Réinitialiser les filtres</button>}
                  {d.view === "sel" && <button type="button" className="pi-btn pi-clair" onClick={() => act("view", "all")}>Afficher toutes les chaînes</button>}
                </div>
              </div>
            </>
          ) : (
            <>
              <MapStatus d={d} radar={radar} menu={narrow ? null : menuBtn} cache={menu} />
              <div data-hud-zone="tools" data-cache={narrow && (info || menu) ? "" : undefined} className="pi-map-cmd">
                {narrow ? groupe(cPlus, cMoins, cRetour) : <>{groupe(cPause, cGlobe)}{groupe(cPlus, cMoins, cTout, cCentre, cRetour)}{groupe(cPartage, cAide)}</>}
              </div>
              <Constellation d={d} api={api} choix={choix} open={constel} onOpen={(v) => { devant("constellation"); setConstel(v) }} narrow={narrow} cache={narrow && (menu || !!info)} onOver={setStarsOver} />
              <RaidFactsBand d={d} api={api} open={faits} onOpen={(v) => { devant("faits"); setFaits(v); act("facts", v) }} cache={menu || !!info || starsOver} pair={st.pair} />
              {!narrow && <MapLegend d={d} shared={sharedKeys.length > 0} open={legende} onOpen={(v) => { devant("legende"); setLegende(v); writeLegend(v) }} />}
              <p className="pi-lu" aria-live="polite">{info ? `Fiche ${deC(info.c)} : ${info.live ? `${info.v.toLocaleString("fr-FR")} viewers en direct` : "hors ligne"}${info.near ? ` · plus proche : ${info.near.c}, ${Math.round(info.near.share * 100)} % de ses viewers actifs y écrivent aussi` : ""}` : ""}</p>
              {info && <MapSheet info={info} api={api} jeu={d.status.gameOf(info.c)} choix={choix} shared={!!info.near && flagged.has(pairKey(info.c, info.near.c))} cache={menu} />}
              <ShareDialog api={api} open={share} onOpenChange={setShare} likely={sharedKeys} />
            </>
          )}
        </div>
        {narrow && !d.empty && (
          <div role="group" aria-label="Commandes de la carte" data-hud={hud ? "on" : "off"} className="pi-map-barre">
            {[cMenu, cPause, cGlobe, cTout, cCentre, cPartage, cAide].map((c) => cmd(c, true))}
          </div>
        )}
        <MapHelp d={d} open={aide} onClose={() => setAide(false)} shared={sharedKeys.length > 0} retour={(avant) => avant ?? boutonMenu.current} />
      </div>
    </Tooltip.Provider>
  )
}
