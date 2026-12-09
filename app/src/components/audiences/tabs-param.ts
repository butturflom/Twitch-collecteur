/** Paramètre d'adresse des onglets internes d'Audiences : ?audiences=migrations|commun|raids (lien direct ; ouvre Audiences).
 *  Même règle d'ouverture dans App.tsx (firstTab) et legacy.js (variable « tab ») : les changer ensemble. */
export const AUDIENCES_TABS = "audiences"
/** Anciennes parties de la page (cibles de data-part, « Aller à ») → onglet qui les porte désormais. */
export const AUDIENCES_PARTS: Record<string, string> = { trajets: "migrations", commun: "commun", raids: "raids" }
