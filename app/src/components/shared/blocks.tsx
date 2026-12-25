// Phrases communes à plusieurs pages : ce qu'il faut pour l'API Twitch (Par chaîne, Chat), méthode et états vides des clips (Clip).
export const API_NOTE = "Il faut l'API Twitch (dans Réglages, ou dans config.json pour le collecteur)"

export const CLIPS_NOTE = "Les meilleurs clips de la période (jusqu'à 100 par chaîne), placés sur la minute exacte du live grâce à leur position dans le replay. « vs normal » compare le chat pendant le clip aux 20 minutes d'avant : un clip sur un pic de chat est un vrai moment fort."
export const NO_CLIPS = "Aucun clip relevé sur cette période. Le collecteur 1.2 récupère les meilleurs clips de chaque chaîne (7 jours au démarrage, puis toutes les 15 minutes)."
export const NO_MOMENTS = "Aucun pic net pour l'instant. Il faut quelques minutes de chat actif pour avoir une base de comparaison."
