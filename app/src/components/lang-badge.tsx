// Langue(s) d'une chaîne : sigle affiché (FR, US, UA…) et phrase lue par l'infobulle et les lecteurs d'écran.
// La pastille est dessinée par chaque page (.pi-langue, playful.css) ; plusieurs langues y sont mises en avant (RU · EN).
const NAMES: Record<string, string> = {
  fr: "français", en: "anglais", us: "anglais (américain)", es: "espagnol", pt: "portugais", de: "allemand",
  it: "italien", ru: "russe", uk: "ukrainien", pl: "polonais", ja: "japonais", ko: "coréen", zh: "chinois",
  ar: "arabe", tr: "turc", nl: "néerlandais",
}
// « uk » est le code de l'ukrainien : affiché UA pour ne pas le confondre avec le Royaume-Uni.
const SHOW: Record<string, string> = { uk: "UA" }
export const show = (l: string) => SHOW[l] ?? l.toUpperCase()
const name = (l: string) => NAMES[l] ?? l.toUpperCase()

export function sentence(langs: string[]) {
  const n = langs.map(name)
  if (langs.length === 1) return langs[0] === "us" ? "Streamer américain, en anglais" : `Stream en ${n[0]}`
  return `Multilingue : stream en ${n.slice(0, -1).join(", ")} et en ${n[n.length - 1]}`
}
