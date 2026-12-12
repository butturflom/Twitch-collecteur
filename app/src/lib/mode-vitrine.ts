// Vitrine publique : build `vite build --mode vitrine` (npm run build:vitrine). Jeu de données 100 % fictif (src/dev/demo.ts),
// aucune connexion à Supabase ni à Twitch, pas de Réglages. Constante figée à la compilation : dans le build normal, elle vaut
// `false` et tout ce qui en dépend (dont la démo) est retiré du bundle.
export const VITRINE: boolean = import.meta.env.MODE === "vitrine"
