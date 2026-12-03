// Titres de pages rendus dans Blender, lettrage laqué « C1 » en face cyan unie (#75DFF5) et bords indigo (#3A22A8), WebP à 2x, recopiés tels quels.
// Origine : app/src/dev/titres-laques-2/serie_b.py (rendus/serie-b/, dimensions tirées de son manifeste.json).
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

/** Boîte commune à tous les titres, autour de la ligne de base : plus haute encre au-dessus (120,2), plus bas jambage au-dessous (43,1). */
export const TITLE_ASCENT = 121
export const TITLE_DESCENT = 44

// Clé : texte exact du titre (table PAGES d'App.tsx), apostrophe droite. La Carte n'y figure pas : elle n'a jamais de titre image.
const ART: Record<string, TitleArt> = {
  "Vue d'ensemble": { src: vueDensemble, w: 1168, h: 246, base: 166.09, g: 11, d: 73 },
  "Audiences": { src: audiences, w: 760, h: 230, base: 150.07, g: 11, d: 72 },
  "Rosters": { src: rosters, w: 588, h: 216, base: 137.05, g: 13, d: 72 },
  "Par chaîne": { src: parChaine, w: 846, h: 226, base: 145.89, g: 10, d: 72 },
  "Par jeu": { src: parJeu, w: 612, h: 260, base: 141.87, g: 11, d: 73 },
  "Chat": { src: chat, w: 406, h: 244, base: 165.64, g: 11, d: 70 },
  "Clip": { src: clip, w: 374, h: 288, base: 172.21, g: 11, d: 70 },
  "Réglages": { src: reglages, w: 706, h: 288, base: 169.8, g: 11, d: 72 },
}

export const titleArt = (text: string): TitleArt | undefined => ART[text.replace(/’/g, "'").normalize("NFC")]
