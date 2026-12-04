// Titres de pages rendus dans Blender, lettrage laqué en face cyan unie (#75DFF5) et bords indigo (#3A22A8), sans contour, grande initiale et petites
// capitales, WebP à 2x, recopiés tels quels.
// Origine : app/src/dev/titres-college/rendre.py, variante q1 (rendus/q1/, dimensions tirées de son q1.json).
// Police rendue : Quantico Bold (Matthew Desmond), SIL Open Font License 1.1. La police elle-même n'est pas embarquée.
// Les anciens c1-*.webp (Leckerli One, jusqu'à la 2.0.32) restent dans ce dossier mais ne sont plus importés.
import audiences from "./q1-audiences-2x.webp"
import chat from "./q1-chat-2x.webp"
import clip from "./q1-clip-2x.webp"
import parChaine from "./q1-par-chaine-2x.webp"
import parJeu from "./q1-par-jeu-2x.webp"
import reglages from "./q1-reglages-2x.webp"
import rosters from "./q1-rosters-2x.webp"
import vueDensemble from "./q1-vue-densemble-2x.webp"

/** Toutes les mesures sont en pixels de l'image : w, h, ligne de base (depuis le haut), marges transparentes ou d'ombre à gauche (g) et à droite (d). */
export type TitleArt = { src: string; w: number; h: number; base: number; g: number; d: number }

/** Boîte commune à tous les titres, autour de la ligne de base : plus haute encre au-dessus (122,1 : l'accent du « î »), le reste au-dessous pour
 *  l'extrusion et l'ombre (aucun jambage en petites capitales). La somme (165) est celle de la 2.0.32 : le contenu sous le titre ne bouge pas. */
export const TITLE_ASCENT = 123
export const TITLE_DESCENT = 42

// Clé : texte exact du titre (table PAGES d'App.tsx), apostrophe droite. La Carte n'y figure pas : elle n'a jamais de titre image.
const ART: Record<string, TitleArt> = {
  "Vue d'ensemble": { src: vueDensemble, w: 1106, h: 240, base: 159.62, g: 10, d: 82 },
  "Audiences": { src: audiences, w: 778, h: 236, base: 156.62, g: 11, d: 73 },
  "Rosters": { src: rosters, w: 642, h: 240, base: 160.62, g: 14, d: 71 },
  "Par chaîne": { src: parChaine, w: 830, h: 238, base: 159.13, g: 10, d: 73 },
  "Par jeu": { src: parJeu, w: 588, h: 232, base: 154.62, g: 16, d: 72 },
  "Chat": { src: chat, w: 424, h: 236, base: 158.48, g: 16, d: 69 },
  "Clip": { src: clip, w: 352, h: 240, base: 163.48, g: 13, d: 69 },
  "Réglages": { src: reglages, w: 706, h: 250, base: 170.69, g: 12, d: 71 },
}

export const titleArt = (text: string): TitleArt | undefined => ART[text.replace(/’/g, "'").normalize("NFC")]
