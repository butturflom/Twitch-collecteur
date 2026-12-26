// Illustrations de la direction Playful Intelligence (rendus 3D faits pour le projet). Le jeu de nuit est celui du thème sombre ; le
// jeu clair vient avec la feuille du thème clair (images-claires.ts, main.tsx) : il sort du fichier publié si THEME_CLAIR_EN_PRODUCTION
// est coupé.
import { useClair } from "@/lib/teinte"
import logo from "@/assets/playful/logo.webp"
import aimant from "@/assets/playful/nuit/aimant.webp"
import anneaux from "@/assets/playful/nuit/anneaux.webp"
import antenne from "@/assets/playful/nuit/antenne.webp"
import atelier from "@/assets/playful/nuit/atelier.webp"
import bavard from "@/assets/playful/nuit/bavard.webp"
import beans from "@/assets/playful/nuit/beans.webp"
import borne from "@/assets/playful/nuit/borne.webp"
import bouclier from "@/assets/playful/nuit/bouclier.webp"
import bulle from "@/assets/playful/nuit/bulle.webp"
import cadeau from "@/assets/playful/nuit/cadeau.webp"
import chrono from "@/assets/playful/nuit/chrono.webp"
import cible from "@/assets/playful/nuit/cible.webp"
import coeur from "@/assets/playful/nuit/coeur.webp"
import coffre from "@/assets/playful/nuit/coffre.webp"
import coupez from "@/assets/playful/nuit/coupez.webp"
import debranche from "@/assets/playful/nuit/debranche.webp"
import discussion from "@/assets/playful/nuit/discussion.webp"
import double from "@/assets/playful/nuit/double.webp"
import equipage from "@/assets/playful/nuit/equipage.webp"
import eteinte from "@/assets/playful/nuit/eteinte.webp"
import etoile from "@/assets/playful/nuit/etoile.webp"
import fusee from "@/assets/playful/nuit/fusee.webp"
import gemme from "@/assets/playful/nuit/gemme.webp"
import hype from "@/assets/playful/nuit/hype.webp"
import jauge from "@/assets/playful/nuit/jauge.webp"
import manette from "@/assets/playful/nuit/manette.webp"
import marcheur from "@/assets/playful/nuit/marcheur.webp"
import megaphone from "@/assets/playful/nuit/megaphone.webp"
import micro from "@/assets/playful/nuit/micro.webp"
import negatif from "@/assets/playful/nuit/negatif.webp"
import nuage from "@/assets/playful/nuit/nuage.webp"
import anneauGrand from "@/assets/playful/nuit/planete-anneau-grand.webp"
import anneau from "@/assets/playful/nuit/planete-anneau.webp"
import corps0 from "@/assets/playful/nuit/planete-corps0.webp"
import corps1Grand from "@/assets/playful/nuit/planete-corps1-grand.webp"
import corps1 from "@/assets/playful/nuit/planete-corps1.webp"
import corps2 from "@/assets/playful/nuit/planete-corps2.webp"
import podium from "@/assets/playful/nuit/podium.webp"
import prise from "@/assets/playful/nuit/prise.webp"
import question from "@/assets/playful/nuit/question.webp"
import raid from "@/assets/playful/nuit/raid.webp"
import rire from "@/assets/playful/nuit/rire.webp"
import saut from "@/assets/playful/nuit/saut.webp"
import scene from "@/assets/playful/nuit/scene.webp"
import seule from "@/assets/playful/nuit/seule.webp"
import silence from "@/assets/playful/nuit/silence.webp"
import somme from "@/assets/playful/nuit/somme.webp"
import soucoupe from "@/assets/playful/nuit/soucoupe.webp"
import souvent from "@/assets/playful/nuit/souvent.webp"
import tournage from "@/assets/playful/nuit/tournage.webp"
import trophee from "@/assets/playful/nuit/trophee.webp"
import tv from "@/assets/playful/nuit/tv.webp"
import veille from "@/assets/playful/nuit/veille.webp"

const NUIT = { aimant, anneaux, beans, bouclier, bulle, cadeau, chrono, fusee, gemme, micro, anneau, anneauGrand, corps0, corps1, corps1Grand, corps2, scene, trophee, tv, etoile, marcheur, megaphone, nuage, raid, saut, seule, souvent, double, equipage, somme, soucoupe, antenne, coeur, veille, podium, borne, eteinte, bavard, manette, discussion, hype, negatif, question, rire, silence, cible, coupez, jauge, tournage, atelier, prise, debranche, coffre }

export type Images = typeof NUIT
export type NomObjet = keyof Images

let claires: Images | null = null
/** Pose le jeu clair, avant que le thème clair ne s'affiche. */
export const poserImagesClaires = (x: Images) => { claires = x }

/** Le logo garde ses couleurs dans les deux thèmes. */
export const LOGO = logo

/** Les illustrations d'un thème donné, quel que soit celui de la page (images de partage). */
export const jeuImages = (clair: boolean): Images => (clair && claires ? claires : NUIT)
/** Les illustrations du thème rendu. */
export const useImages = (): Images => jeuImages(useClair())
