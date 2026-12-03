// Titres de pages rendus dans Blender, style « C1 » (lettrage laqué violet -> cyan), WebP à 2x, recopiés tels quels.
// Origine : branche b3d-7, app/src/dev/titres-laques-2/serie_c1.py (rendus/serie-c1/, dimensions tirées de son manifeste.json).
// Police rendue : Leckerli One (Gesine Todt), SIL Open Font License 1.1. La police elle-même n'est pas embarquée.
import audiences from "./c1-audiences-2x.webp"
import chat from "./c1-chat-2x.webp"
import clip from "./c1-clip-2x.webp"
import parChaine from "./c1-par-chaine-2x.webp"
import parJeu from "./c1-par-jeu-2x.webp"
import reglages from "./c1-reglages-2x.webp"
import rosters from "./c1-rosters-2x.webp"
import vueDensemble from "./c1-vue-densemble-2x.webp"

/** Toutes les mesures sont en pixels de l'image : w, h, ligne de base (depuis le haut), marges transparentes ou d'ombre à gauche (g) et à droite (d). */
export type TitleArt = { src: string; w: number; h: number; base: number; g: number; d: number }

/** Boîte commune à tous les titres, autour de la ligne de base : plus haute encre au-dessus (120,1), plus bas jambage au-dessous (43,1). */
export const TITLE_ASCENT = 121
export const TITLE_DESCENT = 44

// Clé : texte exact du titre (table PAGES d'App.tsx), apostrophe droite. La Carte n'y figure pas : elle n'a jamais de titre image.
const ART: Record<string, TitleArt> = {
  "Vue d'ensemble": { src: vueDensemble, w: 1168, h: 242, base: 162.09, g: 11, d: 73 },
  "Audiences": { src: audiences, w: 760, h: 224, base: 143.07, g: 11, d: 72 },
  "Rosters": { src: rosters, w: 588, h: 214, base: 135.05, g: 11, d: 74 },
  "Par chaîne": { src: parChaine, w: 846, h: 218, base: 136.89, g: 10, d: 72 },
  "Par jeu": { src: parJeu, w: 612, h: 256, base: 137.87, g: 11, d: 73 },
  "Chat": { src: chat, w: 408, h: 240, base: 161.64, g: 11, d: 72 },
  "Clip": { src: clip, w: 376, h: 282, base: 166.21, g: 11, d: 72 },
  "Réglages": { src: reglages, w: 706, h: 284, base: 166.8, g: 11, d: 72 },
}

export const titleArt = (text: string): TitleArt | undefined => ART[text.replace(/’/g, "'").normalize("NFC")]
