// Icônes de la direction Playful Intelligence (référence visuelle C, §3.8) : trait rond de 2, une seule forme remplie d'une teinte
// (--pi-ic, posée par playful.css selon l'endroit). Dessinées pour le projet ; décoratives, le libellé est porté par le bouton.
import type { ReactNode } from "react"

const TRACES = {
  grille: <><rect x="3" y="3" width="8" height="9" rx="2.6" className="pi-ic-a"/><rect x="13" y="3" width="8" height="5.5" rx="2.4" className="pi-ic-b"/><rect x="13" y="11" width="8" height="10" rx="2.6" className="pi-ic-a"/><rect x="3" y="15" width="8" height="6" rx="2.4" className="pi-ic-b"/></>,
  planete: <><circle fill="var(--pi-ic)" cx="12" cy="12" r="6.2"/><path d="M6.3 14.4c-2.7 2-4.2 3.7-3.7 4.6.8 1.3 5.7-.6 11-3.9s8.9-6.9 8.1-8.2c-.5-.8-2.5-.5-5.3.6"/></>,
  cercles: <><circle fill="var(--pi-ic)" cx="8.7" cy="12" r="6"/><circle fill="var(--pi-ic)" cx="15.3" cy="12" r="6"/></>,
  gens: <><circle fill="var(--pi-ic)" cx="9" cy="8" r="3.6"/><path fill="var(--pi-ic)" d="M2.5 19.5c0-3.7 2.8-5.7 6.5-5.7s6.5 2 6.5 5.7c0 .6-.4 1-1 1h-11c-.6 0-1-.4-1-1Z"/><path d="M15.8 4.7a3.5 3.5 0 0 1 0 6.6M18.2 14.3c2.1.8 3.4 2.5 3.4 5"/></>,
  manette: <><path fill="var(--pi-ic)" d="M7.4 7h9.2c2.7 0 4.3 1.8 4.8 4.6l.8 4.2c.4 2.3-2.4 3.6-4 1.9L16 15.4H8l-2.2 2.3c-1.6 1.7-4.4.4-4-1.9l.8-4.2C3.1 8.8 4.7 7 7.4 7Z"/><path d="M8.3 9.6v3.2M6.7 11.2h3.2M15.4 10.2h.01M17.3 12.3h.01"/></>,
  tele: <><rect fill="var(--pi-ic)" x="2.8" y="7" width="18.4" height="13" rx="3.6"/><path d="m8 2.8 4 4 4-4"/></>,
  bulle: <><path fill="var(--pi-ic)" d="M6.5 4h11A3.5 3.5 0 0 1 21 7.5v6a3.5 3.5 0 0 1-3.5 3.5H11l-4.6 3.6c-.5.4-1.2 0-1.2-.6V17A3.5 3.5 0 0 1 3 13.5v-6A3.5 3.5 0 0 1 6.5 4Z"/><path d="M8.3 10.5h.01M12 10.5h.01M15.7 10.5h.01" strokeWidth="2.6"/></>,
  ciseaux: <><circle fill="var(--pi-ic)" cx="6" cy="6.2" r="3"/><circle fill="var(--pi-ic)" cx="6" cy="17.8" r="3"/><path d="M8.6 7.9 20.5 17M8.6 16.1 20.5 7"/></>,
  reglages: <><path d="M3 7h8M17 7h4M3 17h4M13 17h8"/><circle fill="var(--pi-ic)" cx="14" cy="7" r="3"/><circle fill="var(--pi-ic)" cx="10" cy="17" r="3"/></>,
  plus: <><path d="M12 5v14M5 12h14" strokeWidth="2.8"/></>,
  chevron: <><path d="m9 5 7 7-7 7" strokeWidth="3"/></>,
  bas: <><path d="m6 9 6 6 6-6" strokeWidth="2.6"/></>,
  haut: <><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" strokeWidth="3"/></>,
  menu: <><path d="M4 7h16M4 12h16M4 17h11" strokeWidth="2.6"/></>,
  lire: <><path d="M7 4.8v14.4c0 .9 1 1.4 1.7.9l10.3-7.2c.6-.4.6-1.4 0-1.8L8.7 3.9C8 3.4 7 3.9 7 4.8Z" fill="currentColor"/></>,
  stop: <><rect x="6" y="6" width="12" height="12" rx="3" fill="currentColor"/></>,
  barres: <><rect x="3" y="12" width="4.6" height="9" rx="1.8" fill="var(--pi-ic)"/><rect x="9.7" y="7.5" width="4.6" height="13.5" rx="1.8" fill="var(--pi-ic)"/><rect x="16.4" y="3" width="4.6" height="18" rx="1.8" fill="var(--pi-ic)"/></>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11.5V16M12 8h.01" strokeWidth="2.4"/></>,
  courbe: <><path d="m3.5 16 5-5.5 4.5 3.5L20.5 6" strokeWidth="2.6"/></>,
  table: <><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M3.5 10h17M10 10v9.5"/></>,
  fleche: <><path d="M5 12h13M12.5 6l6 6-6 6" strokeWidth="2.6"/></>,
  monte: <><circle cx="12" cy="12" r="9.3" fill="var(--pi-ic)"/><path d="m7 14.5 3.5-3.5 2.5 2.3L17 9M13.6 8.8H17v3.4"/></>,
  cible: <><circle cx="12" cy="12" r="9.3" fill="var(--pi-ic)"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/></>,
  croix: <><path d="M6 6l12 12M18 6 6 18" strokeWidth="2.8"/></>,
  trophee: <><path fill="var(--pi-ic)" d="M7 4h10v6.2a5 5 0 0 1-10 0V4Z"/><path d="M7 5.8H3.8c0 3.2 1.2 5 3.6 5.3M17 5.8h3.2c0 3.2-1.2 5-3.6 5.3M12 15.2v3.3M8.2 20.5h7.6"/></>,
  montee: <><path d="M3.5 17.5 9.5 11l4 4 7-8.5M15.5 6.5h5v5"/></>,
  baisse: <><path d="M3.5 6.5 9.5 13l4-4 7 8.5M15.5 17.5h5v-5"/></>,
  partage: <><circle cx="6" cy="12" r="2.8"/><circle cx="17.5" cy="5.8" r="2.8"/><circle cx="17.5" cy="18.2" r="2.8"/><path d="m8.5 10.7 6.5-3.5M8.5 13.3l6.5 3.5"/></>,
  alerte: <><path d="M12 4 21 19.5H3L12 4ZM12 10v4.2M12 17h.01"/></>,
  coche: <><path d="m5 12.5 4.5 4.5L19 7.5" strokeWidth="3"/></>,
  trajet: <><circle cx="5.2" cy="17" r="3.2" fill="var(--pi-ic)"/><circle cx="18.8" cy="17" r="3.2" fill="var(--pi-ic)"/><path d="M5.5 10.5C7 3.8 16 3.6 18.3 9.6M18.9 5.6l-.4 4.3-4.2-.9"/></>,
  liste: <><path d="M10 6h11M10 12h11M10 18h11"/><circle cx="4.8" cy="6" r="1.9" fill="var(--pi-ic)"/><circle cx="4.8" cy="12" r="1.9" fill="var(--pi-ic)"/><circle cx="4.8" cy="18" r="1.9" fill="var(--pi-ic)"/></>,
  damier: <><rect x="3" y="3" width="8" height="8" rx="2.3" fill="var(--pi-ic)"/><rect x="13" y="3" width="8" height="8" rx="2.3"/><rect x="3" y="13" width="8" height="8" rx="2.3"/><rect x="13" y="13" width="8" height="8" rx="2.3" fill="var(--pi-ic)"/></>,
  fusee: <><path fill="var(--pi-ic)" d="M9.2 14.8c-1-3.8 1.5-9.7 10.3-11.3 1.2-.2 1.4 0 1.2 1.2-1.6 8.8-7.5 11.3-11.3 10.3Z"/><path d="M10 9.6 5.8 10l-2 3.2 4.9.8M14.4 14l-.4 4.2-3.2 2-.8-4.9M6.8 16.3c-1.5.4-2.3 1.9-2.5 4 2.1-.2 3.6-1 4-2.5"/><circle cx="15.2" cy="8.8" r="1.3"/></>,
  paire: <><circle cx="8.7" cy="12" r="5.4"/><circle cx="15.3" cy="12" r="5.4"/></>,
  gauche: <><path d="m15 5-7 7 7 7" strokeWidth="3"/></>,
  pause: <><rect x="6" y="5" width="4.2" height="14" rx="1.6" fill="currentColor"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.6" fill="currentColor"/></>,
  soleil: <><circle cx="12" cy="12" r="4.2" fill="var(--pi-ic)"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4"/></>,
  lune: <><path fill="var(--pi-ic)" d="M20 14.2A8.3 8.3 0 1 1 9.8 4a6.7 6.7 0 0 0 10.2 10.2Z"/></>,
  ecran: <><rect fill="var(--pi-ic)" x="3" y="4.5" width="18" height="12" rx="2.6"/><path d="M8.5 20h7M12 16.5V20"/></>,
  balance: <><path d="M12 4v16M7.5 20.5h9M5 7.5 12 5.5l7 2"/><path fill="var(--pi-ic)" d="M1.8 14.5 5 7.5l3.2 7c-.4 1.9-1.7 2.8-3.2 2.8s-2.8-.9-3.2-2.8ZM15.8 14.5l3.2-7 3.2 7c-.4 1.9-1.7 2.8-3.2 2.8s-2.8-.9-3.2-2.8Z"/></>,
  loupe: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></>,
  tourne: <><path d="M20 11a8 8 0 0 0-14.3-4L3.5 9.5M4 13a8 8 0 0 0 14.3 4l2.2-2.5M3.5 4.5v5h5M20.5 19.5v-5h-5"/></>,
  crayon: <><path d="M4 20l1-4.5L16 4.5a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19 4 20ZM14 6.5l3.5 3.5"/></>,
  poubelle: <><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.8 12c.1.9.7 1.5 1.6 1.5h6.2c.9 0 1.5-.6 1.6-1.5l.8-12M10.2 11v5.5M13.8 11v5.5"/></>,
  choisir: <><path d="M10 6h11M10 12h11M10 18h11"/><path d="m2.8 6 1.4 1.4L6.8 4.8M2.8 17.8l1.4 1.4 2.6-2.6" strokeWidth="1.8"/><circle cx="4.8" cy="12" r="1.2" fill="currentColor"/></>,
  doc: <><path d="M6.5 3h7l5 5v11.5c0 .8-.7 1.5-1.5 1.5H6.5c-.8 0-1.5-.7-1.5-1.5v-15C5 3.7 5.7 3 6.5 3ZM13.5 3v5h5M8.5 13h7M8.5 16.5h5"/></>,
  telecharger: <><path d="M12 3.5v11M7.5 10.5l4.5 4.5 4.5-4.5M4 17.5V19c0 .9.7 1.5 1.5 1.5h13c.8 0 1.5-.6 1.5-1.5v-1.5"/></>,
  charger: <><path d="M12 15.5v-11M7.5 8.5 12 4l4.5 4.5M4 17.5V19c0 .9.7 1.5 1.5 1.5h13c.8 0 1.5-.6 1.5-1.5v-1.5"/></>,
  base: <><ellipse fill="var(--pi-ic)" cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"/></>,
  antenne: <><path d="M7.5 16.5a6.3 6.3 0 0 1 0-9M16.5 16.5a6.3 6.3 0 0 0 0-9M4.7 19.3a10.3 10.3 0 0 1 0-14.6M19.3 19.3a10.3 10.3 0 0 0 0-14.6"/><circle fill="var(--pi-ic)" cx="12" cy="12" r="2.3"/></>,
  cle: <><circle cx="8" cy="15.5" r="4.5"/><path d="m11.3 12.2 8.2-8.2M16.5 7l2.7 2.7M13.7 9.8l1.9 1.9"/></>,
  sortir: <><path d="M13.5 4.5h6v6M19 5l-8.5 8.5M10 5.5H6.5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V14"/></>,
  horloge: <><circle fill="var(--pi-ic)" cx="12" cy="12" r="8.8"/><path d="M12 7v5.3l3.4 2"/></>,
  echange: <><path d="M4 8.5h14.5M15 4.8l3.7 3.7-3.7 3.7M20 15.5H5.5M9 11.8l-3.7 3.7L9 19.2"/></>,
  pouls: <><path d="M2.5 12.5h4l2.6-7 4.6 13 2.9-8 1.5 2h3.4"/></>,
  autocollant: <><path fill="var(--pi-ic)" d="M12.5 20.8A8.9 8.9 0 1 1 20.8 12.5c-4.8-.6-8.9 3.5-8.3 8.3Z"/><path d="M20.8 12.5c-.7 3.8-4.5 7.6-8.3 8.3M8.7 9.6h.01M14.6 9.6h.01"/><path d="M8.2 13.2c.8 1.2 1.9 1.8 3.2 1.8"/></>,
  mots: <><path d="M4 18.5 8.3 6l4.3 12.5M5.5 14.3h5.6"/><path fill="var(--pi-ic)" d="M20.3 12v6.5M20.3 15.3c0 1.9-1.3 3.3-3 3.3s-2.9-1.4-2.9-3.3 1.2-3.3 2.9-3.3 3 1.4 3 3.3Z"/></>,
  annonce: <><path fill="var(--pi-ic)" d="M3.5 10.3v3.4c0 .6.5 1.1 1.1 1.1H8l8.5 4.2V5L8 9.2H4.6c-.6 0-1.1.5-1.1 1.1Z"/><path d="M8 15l1.2 4.7M19.5 9.5c.9.7 1.3 1.5 1.3 2.5s-.4 1.8-1.3 2.5"/></>,
  eclair: <><path fill="var(--pi-ic)" d="M13.5 2.8 5 13.5h5.8L10 21.2l8.5-11h-5.9l.9-7.4Z"/></>,
  pellicule: <><rect fill="var(--pi-ic)" x="3" y="4.5" width="18" height="15" rx="2.8"/><path d="M7.5 4.5v15M16.5 4.5v15M3 9.5h4.5M3 14.5h4.5M16.5 9.5H21M16.5 14.5H21"/></>,
  bouclier: <><path fill="var(--pi-ic)" d="M12 3 19.5 5.8v5.7c0 4.7-3 7.9-7.5 9.7-4.5-1.8-7.5-5-7.5-9.7V5.8L12 3Z"/><path d="m8.7 12 2.4 2.4 4.3-4.6"/></>,
  copier: <><rect x="8.5" y="8.5" width="12" height="12" rx="3"/><path d="M15.5 5.5v-.2a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h.2"/></>,
  /* commandes de la Carte */
  globe: <><circle cx="12" cy="12" r="8.8"/><path d="M3.2 12h17.6M12 3.2c5 5 5 12.6 0 17.6M12 3.2c-5 5-5 12.6 0 17.6"/></>,
  moins: <><path d="M5 12h14" strokeWidth="2.8"/></>,
  cadrer: <><path d="M4 9V5.5C4 4.7 4.7 4 5.5 4H9M15 4h3.5c.8 0 1.5.7 1.5 1.5V9M20 15v3.5c0 .8-.7 1.5-1.5 1.5H15M9 20H5.5C4.7 20 4 19.3 4 18.5V15"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/></>,
  viser: <><circle cx="12" cy="12" r="6"/><path d="M12 2.5V7M12 17v4.5M2.5 12H7M17 12h4.5"/></>,
  aide: <><path d="M8.3 9a3.8 3.8 0 1 1 5.6 3.4c-1.3.7-1.9 1.5-1.9 2.9M12 19.2h.01" strokeWidth="2.7"/></>,
  constellation: <><path d="M5 17.5 10 8l5.5 6L20 5.5"/><circle fill="var(--pi-ic)" cx="5" cy="17.5" r="2.5"/><circle fill="var(--pi-ic)" cx="10" cy="8" r="2.3"/><circle fill="var(--pi-ic)" cx="15.5" cy="14" r="2.3"/><circle fill="var(--pi-ic)" cx="20" cy="5.5" r="2"/></>,
  retour: <><path d="M8.5 4.5 4 9l4.5 4.5"/><path d="M4.5 9H14a5.5 5.5 0 0 1 0 11H8"/></>,
  replier: <><path d="m5.5 14.5 6.5-6 6.5 6" strokeWidth="2.6"/></>,
} satisfies Record<string, ReactNode>

export type NomIcone = keyof typeof TRACES

/** vif : violet d'accent et remplissage clair, pour les titres de bloc. */
export function Ic({ n, vif, className }: { n: NomIcone; vif?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={[vif && "pi-ic-vif", className].filter(Boolean).join(" ") || undefined}>
      {TRACES[n]}
    </svg>
  )
}
