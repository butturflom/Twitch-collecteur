// Rapports sur papier blanc (SUIVI.md D25-11) : style, morceaux de page et mise en pages, communs au rapport de roster et au rapport
// général (lib/report.ts) et au rapport mensuel (scripts/rapport-mensuel.mjs). Ce dernier lit ce fichier tel quel, depuis Node, et en
// recopie `paginer` et `composer` dans la page qu'il écrit : d'où le JavaScript simple, sans import, et deux fonctions qui se suffisent.
// Types : rapport-papier.d.mts. Les textes et les chiffres viennent des appelants, déjà mis en forme ; `esc` protège ce qui est saisi.
//
// Le corps est une suite de blocs ; `paginer` pose chacun sur la première page où il tient. Un tableau ou une liste marqués « data-coupe »
// de plus de six lignes se coupent, avec trois lignes au moins de chaque côté, et le titre et l'en-tête se répètent.

/** Échappe un texte pour l'insérer dans du HTML (noms de roster et de chaîne saisis par l'utilisateur). */
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c])

/* ---------- style ---------- */
/** La feuille de style, polices comprises (règles @font-face). Le papier est blanc quel que soit le thème de l'application. */
export const feuille = (polices) => `${polices}
@page { size: A4; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.rapport { --titre: "Bricolage Grotesque", system-ui, sans-serif; --encre: #0f0545; --encre2: #46376f; --chiffre: #0b0238; --violet: #5a1ec4; --filet: #e3d7fa; --bande: #efe5ff; --carte: #faf6ff; --bord: #dfd0fa; --piste: #e9dfff; --pastille: #e2d6f8; --pastille-encre: #4a1a9e; --hausse: #c9f5d5; --hausse-encre: #0a5a2b; --alerte: #ffe9b0; --alerte-encre: #5c3a00; color: var(--encre); font: 500 9.4pt/1.45 "Manrope", system-ui, sans-serif; }
.rapport:not([data-pages]) { padding: 13mm 14mm; }
.page { position: relative; width: 210mm; height: 297mm; padding: 13mm 14mm 17mm; background: #fff; display: flex; flex-direction: column; overflow: hidden; break-after: page; }
.page:last-child { break-after: auto; }
.page.longue { height: auto; min-height: 297mm; overflow: visible; }
.corps { flex: 1; min-height: 0; }
.rappel { display: flex; justify-content: space-between; align-items: center; gap: 6mm; margin: -3mm 0 6mm; padding-bottom: 2.4mm; border-bottom: .25mm solid var(--filet); font-size: 9pt; font-weight: 600; color: var(--encre2); }
.rappel img { height: 8mm; margin-left: -1mm; }
.rappel span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bas { position: absolute; left: 14mm; right: 14mm; bottom: 8mm; display: flex; justify-content: space-between; font-size: 9pt; font-weight: 600; color: var(--encre2); }
.couv { position: relative; overflow: hidden; display: flex; flex-direction: column; align-items: flex-start; min-height: 60mm; margin: -3mm -3mm 6mm; padding: 5mm 7mm 6mm 5.5mm; border-radius: 6mm; background: radial-gradient(circle at 80% 42%, rgba(255,255,255,.95) 0, transparent 42%), linear-gradient(105deg, #efe5ff 20%, #e2d1ff 66%, #cdb0fb 100%); }
.couv > * { position: relative; }
.couv .logo { height: 11.5mm; }
.couv .illustration { position: absolute; right: 0; bottom: 1mm; height: 56mm; }
.couv .illustration.large { height: 52mm; bottom: 0; }
.couv h1 { max-width: 112mm; margin: 3.2mm 0 1.6mm 1.5mm; font: 800 21pt/1.03 var(--titre); letter-spacing: -.025em; text-wrap: balance; }
.couv .sous { max-width: 100mm; margin: 0 0 4mm 1.5mm; font-size: 9.6pt; font-weight: 600; line-height: 1.38; color: var(--encre2); text-wrap: pretty; overflow-wrap: anywhere; }
.puces { display: flex; flex-wrap: wrap; gap: 2mm; max-width: 104mm; margin: auto 0 0 1.5mm; }
.puces span { padding: .9mm 3mm 1mm; border-radius: 4mm; background: rgba(255,255,255,.72); color: var(--pastille-encre); font-size: 9pt; font-weight: 700; }
.kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3mm; margin-bottom: 7mm; }
.kpi { position: relative; min-height: 29mm; padding: 3.4mm 3.6mm 3.2mm; border: .35mm solid var(--bord); border-radius: 4.5mm; background: var(--carte); }
.kpi b { display: block; max-width: 25mm; min-height: 7.6mm; font-size: 9pt; font-weight: 700; line-height: 1.2; }
.kpi strong { display: block; margin: 2mm 0 1.4mm; font: 800 18pt/1 var(--titre); letter-spacing: -.025em; color: var(--chiffre); white-space: nowrap; }
.kpi strong.long { font-size: 13pt; line-height: 1.38; }
.kpi i { display: block; font-size: 9pt; font-style: normal; line-height: 1.25; color: var(--encre2); }
.kpi img { position: absolute; right: 1.1mm; top: 1.2mm; width: 11.4mm; height: 11.4mm; object-fit: contain; }
.bloc { margin-bottom: 6.5mm; break-inside: avoid; }
h2 { margin: 0 0 .8mm; font: 800 14pt/1.1 var(--titre); letter-spacing: -.02em; }
.chapo { margin-bottom: 2.6mm; font-size: 9.2pt; color: var(--encre2); text-wrap: pretty; }
table { width: 100%; border-collapse: separate; border-spacing: 0; font-variant-numeric: tabular-nums; }
th { padding: 1.9mm 1.8mm; background: var(--bande); font-size: 9pt; font-weight: 700; line-height: 1.22; text-align: right; vertical-align: bottom; box-shadow: .3mm 0 var(--bande); }
th:first-child { border-radius: 2.6mm 0 0 2.6mm; }
th:last-child { border-radius: 0 2.6mm 2.6mm 0; box-shadow: none; }
td { padding: 1.75mm 1.8mm; border-bottom: .25mm solid var(--filet); font-weight: 600; text-align: right; vertical-align: middle; }
tr { break-inside: avoid; }
tr:last-child td { border-bottom: 0; }
.g { text-align: left; }
.fort { font-weight: 800; color: var(--chiffre); }
td small { display: block; white-space: nowrap; font-size: 9pt; font-weight: 500; line-height: 1.25; color: var(--encre2); }
.nom { font-weight: 700; white-space: nowrap; }
.planete { display: inline-block; width: 5.4mm; height: 5.4mm; margin: -1mm 1.6mm -1mm 0; vertical-align: middle; }
.planete + .planete { margin-left: -3.2mm; }
.fleche { padding: 0 1.6mm; font-weight: 800; color: var(--violet); }
.barre { display: flex; align-items: center; justify-content: flex-end; gap: 2.4mm; }
.barre u { flex: 1; min-width: 10mm; height: 2mm; border-radius: 1mm; background: var(--piste); overflow: hidden; text-decoration: none; }
.barre s { display: block; min-width: .9mm; height: 100%; border-radius: 1mm; background: linear-gradient(#a765ff, #7c2bec); }
.barre s.creux { border: .4mm solid #7c2bec; background: #fff; }
.barre em { min-width: 13mm; font-style: normal; font-weight: 800; color: var(--chiffre); white-space: nowrap; }
.pastille { display: inline-block; padding: .15mm 1.9mm .3mm; border-radius: 3mm; background: var(--pastille); color: var(--pastille-encre); font-size: 9pt; font-weight: 700; white-space: nowrap; }
.pastille.hausse { background: var(--hausse); color: var(--hausse-encre); }
.pastille.alerte { background: var(--alerte); color: var(--alerte-encre); }
.ligne { white-space: nowrap; }
.note { margin-top: 2mm; font-size: 9pt; line-height: 1.4; color: var(--encre2); text-wrap: pretty; }
.note b { color: var(--encre); font-weight: 700; }
.avis { padding: 3mm 4.5mm; border-radius: 4mm; background: var(--alerte); color: var(--alerte-encre); font-size: 9.2pt; font-weight: 600; }
.avis + .avis { margin-top: -3.5mm; }
.lire { padding: 4.2mm 5mm 4.4mm; border: .35mm solid var(--bord); border-radius: 4.5mm; background: var(--carte); }
.lire dl { columns: 2; column-gap: 7mm; margin-top: 2mm; }
.lire dl div { margin-bottom: 2.3mm; break-inside: avoid; }
.lire dt { font-size: 9.2pt; font-weight: 800; }
.lire dd { font-size: 9pt; line-height: 1.38; color: var(--encre2); }
.prive { display: flex; align-items: center; gap: 4mm; margin-top: 5mm; font-size: 9pt; line-height: 1.4; color: var(--encre2); }
.prive b { color: var(--encre); }
.prive img { width: 13mm; height: 13mm; flex: none; object-fit: contain; }
@media screen {
  body { background: #cbb6f6; }
  .page { margin: 8mm auto; border-radius: 1.2mm; box-shadow: 0 5mm 14mm -5mm rgba(20,4,80,.5); }
}
`

/* ---------- morceaux ---------- */
/** Un chiffre clé. objet : son illustration, un nom du jeu d'images de l'application. */
export const kpi = (objet, titre, valeur, detail) =>
  `<div class="kpi"><img data-objet="${objet}" alt=""><b>${esc(titre)}</b><strong${valeur.length > 9 ? ' class="long"' : ""}>${esc(valeur)}</strong>${detail ? `<i>${esc(detail)}</i>` : ""}</div>`

// couleur : [r, v, b] ; null : chaîne sans couleur connue (pas suivie), donc sans planète
const planete = ({ couleur, relief }) => (couleur ? `<i class="planete" data-argile="${relief}|${couleur.join(",")}"></i>` : "")
/** Le nom d'une chaîne, avec sa planète. */
export const chaine = (x) => `<span class="nom">${planete(x)}${esc(x.nom)}</span>`
/** Deux chaînes, sans ordre entre elles. */
export const paire = (a, b) => `<span class="nom">${planete(a)}${planete(b)}${esc(a.nom)}</span> · <span class="nom">${esc(b.nom)}</span>`
/** D'une chaîne vers une autre. */
export const trajet = (a, b) => `${chaine(a)}<span class="fleche">→</span>${chaine(b)}`

/** Une barre et sa valeur écrite. part : 0 à 1, de la plus longue ; creux : en contour (chiffre fragile). */
export const barre = (part, texte, creux = false) =>
  `<span class="barre"><u>${part > 0 ? `<s${creux ? ' class="creux"' : ""} style="width:${(part * 100).toFixed(1)}%"></s>` : ""}</u><em>${esc(texte)}</em></span>`

/** ton : "", "hausse" ou "alerte" ; toujours avec son texte, jamais la couleur seule. */
export const pastille = (texte, ton = "") => `<span class="pastille ${ton}">${esc(texte)}</span>`

const titreBloc = (t) => `<h2>${esc(t)}</h2>`
export const note = (html) => `<p class="note">${html}</p>`

/** Un tableau : son titre, une phrase, les colonnes [titre HTML, largeur en %, classe] et les lignes (cellules HTML). apres : notes. */
export const tableau = (titre, chapo, colonnes, lignes, apres = "") =>
  `<section class="bloc">${titreBloc(titre)}${chapo ? `<p class="chapo">${chapo}</p>` : ""}<table><colgroup>${colonnes.map((c) => `<col style="width:${c[1]}%">`).join("")}</colgroup>` +
  `<thead><tr>${colonnes.map((c) => `<th scope="col" class="${c[2] ?? ""}">${c[0]}</th>`).join("")}</tr></thead>` +
  `<tbody data-coupe>${lignes.map((l) => `<tr>${l.map((h, i) => `<td class="${colonnes[i][2] ?? ""}">${h}</td>`).join("")}</tr>`).join("")}</tbody></table>${apres ? `<div class="apres">${apres}</div>` : ""}</section>`

/** Une section sans tableau. */
export const section = (titre, html) => `<section class="bloc">${titreBloc(titre)}${html}</section>`
/** Un avertissement, en tête du rapport. */
export const avis = (texte) => `<p class="bloc avis">${esc(texte)}</p>`

/** Encadré de définitions : [terme, explication en HTML]. apres : ce qui suit l'encadré. */
export const lire = (titre, definitions, apres = "") =>
  `<section class="bloc"><div class="lire">${titreBloc(titre)}<dl data-coupe>${definitions.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${d}</dd></div>`).join("")}</dl></div>${apres ? `<div class="apres">${apres}</div>` : ""}</section>`

/** Rappel de la pseudonymisation, à la fin de chaque rapport. */
export const prive = (date) =>
  `<div class="prive"><img data-objet="coeur" alt=""><p><b>Données pseudonymisées.</b> Les pseudos sont remplacés par une empreinte (SHA-256 salée) avant d'être enregistrés ; le texte des messages n'est jamais conservé. Aucun pseudo n'apparaît dans ce rapport. Généré par Overlap le ${esc(date)}.</p></div>`

/** « Chevauchement sur la durée » (lib/overlap-days.ts) : les paires en tableau, leur part en barre (la plus longue vaut `max`, null : sans
 *  barre). T : overlapText ; chatPartage : la ligne « dont n journées… » ; qui : une chaîne par son nom ; notes : textes sous le tableau. */
export const chevauchement = ({ fenetre, vues, max, T, chatPartage, qui, num, pct, notes }) =>
  tableau(
    TITRE_CHEVAUCHEMENT,
    esc([`${fenetre}.`, max === null ? "" : T.scale(pct(max), vues.some((p) => p.fragile))].filter(Boolean).join(" ")),
    [["Paire de chaînes", 39, "g"], ["Part en commun<br>par jour (médiane)", 21], ["Journées", 10], ["Min – max", 17, "ligne"], ["En commun<br>par jour", 13, "ligne"]],
    vues.map((p) => [
      paire(qui(p.a), qui(p.b)) + (p.fragile ? ` ${pastille("chiffre fragile", "alerte")}` : "") + (p.sharedChat ? `<small>${esc(chatPartage(p.sharedChat))}</small>` : ""),
      max === null ? `<span class="fort">${pct(p.median)}</span>` : barre(p.median / max, pct(p.median), p.fragile),
      num(p.days), `${pct(p.min)} – ${pct(p.max)}`, num(p.shared),
    ]),
    notes.map((n) => note(esc(n))).join("")
  )
export const TITRE_CHEVAUCHEMENT = "Chevauchement sur la durée"

/** « du 13 au 24 décembre 2026 », depuis deux jours AAAA-MM-JJ. */
const duAu = (a, b) => {
  const mois = (d, o) => new Date(`${d}T12:00:00Z`).toLocaleDateString("fr-FR", { timeZone: "UTC", ...o })
  const annee = a.slice(0, 4) !== b.slice(0, 4), autreMois = a.slice(0, 7) !== b.slice(0, 7)
  return `du ${mois(a, { day: "numeric", ...(autreMois && { month: "long" }), ...(annee && { year: "numeric" }) })} au ${mois(b, { day: "numeric", month: "long", year: "numeric" })}`
}

/** Le corps d'un rapport. court : rappel en haut des pages suivantes ; date : pied de page ; illustration : [nom, large ?] ; images : adresse
 *  de chaque illustration par son nom, et `logo`. */
export function rapport({ titre, sous, puces, court, date, illustration, chiffres, blocs, images }) {
  const [scene, large] = illustration
  return (
    `<main class="rapport" data-court="${esc(court)}" data-date="${esc(date)}">` +
    `<header class="couv"><img class="illustration${large ? " large" : ""}" data-objet="${scene}" alt=""><img class="logo" data-objet="logo" alt="Overlap"><h1>${esc(titre)}</h1><p class="sous">${esc(sous)}</p><p class="puces">${puces.map((p) => `<span>${esc(p)}</span>`).join("")}</p></header>` +
    `<div class="kpis">${chiffres.join("")}</div>${blocs.filter(Boolean).join("")}</main>`
  )
    .replace(/(\d{4}-\d\d-\d\d) → (\d{4}-\d\d-\d\d)/g, (_, a, b) => duAu(a, b))
    .replace(/\u202f/g, "\u00a0") // les polices n'ont pas l'espace fine
    .replace(/ ([:;!?»%])/g, "\u00a0$1")
    .replace(/([«±≈]) /g, "$1\u00a0")
    .replace(/data-objet="(\w+)"/g, (_, nom) => `src="${images[nom]}"`)
}

/* ---------- mise en pages (dans la page du rapport) ---------- */
/** Range les blocs en pages A4 numérotées. Sans effet la seconde fois. */
export function paginer(doc) {
  const rapport = doc.querySelector(".rapport")
  if (!rapport || rapport.dataset.pages) return
  const blocs = [...rapport.children], logo = rapport.querySelector(".logo")
  const el = (nom, classe, ...enfants) => {
    const e = doc.createElement(nom)
    e.className = classe
    e.append(...enfants)
    return e
  }
  const pages = []
  let corps
  rapport.dataset.pages = "1" // retire la marge de secours : les mesures se font sur les vraies pages
  rapport.replaceChildren()
  const nouvelle = () => {
    corps = el("div", "corps")
    const p = el("section", "page")
    if (pages.length) p.append(el("div", "rappel", Object.assign(logo.cloneNode(), { className: "" }), el("span", "", rapport.dataset.court)))
    p.append(corps)
    rapport.append(p)
    pages.push(p)
  }
  const deborde = () => corps.lastElementChild.getBoundingClientRect().bottom > corps.getBoundingClientRect().bottom + 1
  const MIN = 3

  const poser = (bloc) => {
    corps.append(bloc)
    if (!deborde()) return
    const seul = corps.children.length === 1
    const liste = bloc.querySelector("[data-coupe]"), total = liste ? liste.children.length : 0
    if (total > 2 * MIN || (seul && total > 1)) {
      const apres = bloc.querySelector(".apres"), suite = bloc.cloneNode(true), min = seul ? 1 : MIN, ote = []
      apres?.remove()
      const oter = () => { ote.unshift(liste.lastElementChild); liste.lastElementChild.remove() }
      while (liste.children.length && deborde()) oter()
      while (ote.length < min && liste.children.length > min) oter()
      if (liste.children.length >= min && ote.length) {
        suite.querySelector(".chapo")?.remove()
        const h = suite.querySelector("h2")
        if (!h.textContent.endsWith("(suite)")) h.append(" (suite)")
        suite.querySelector("[data-coupe]").replaceChildren(...ote)
        nouvelle()
        return poser(suite)
      }
      liste.append(...ote)
      if (apres) bloc.append(apres)
    }
    // plus haut qu'une page à lui seul : la page s'allonge, rien n'est coupé
    if (seul) return void corps.parentElement.classList.add("longue")
    bloc.remove()
    nouvelle()
    poser(bloc)
  }
  nouvelle()
  for (const b of blocs) poser(b)
  pages.forEach((p, i) => p.append(el("div", "bas", el("span", "", "Overlap · données pseudonymisées"), el("span", "", `${rapport.dataset.date} · page ${i + 1} sur ${pages.length}`))))
}

/** Teinte les planètes, puis range en pages, d'un seul trait : polices et images doivent être prêtes. formes : les trois reliefs d'argile,
 *  images chargées ; argile : lib/argile.mjs. */
export function composer(doc, formes, argile) {
  for (const im of doc.querySelectorAll("[data-argile]")) {
    const [i, couleur] = im.dataset.argile.split("|"), forme = formes[i], n = forme.naturalWidth
    if (!n) continue
    const toile = (cote) => Object.assign(doc.createElement("canvas"), { width: cote, height: cote })
    const c = toile(n), p = toile(96), x = p.getContext("2d")
    argile(c.getContext("2d"), forme, couleur.split(",").map(Number))
    // le cadre du rendu laisse la place d'un anneau : on ne garde que la planète
    x.imageSmoothingQuality = "high"
    x.drawImage(c, n * 0.1675, n * 0.1675, n * 0.665, n * 0.665, 0, 0, 96, 96)
    p.className = im.className
    im.replaceWith(p)
  }
  paginer(doc)
}
