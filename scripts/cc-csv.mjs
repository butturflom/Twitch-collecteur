// CSV du Control Center (registre et journaux), partagé par cc.mjs et audit-projet.mjs.
// Chaque champ garde sa position dans le texte : on peut en réécrire un seul sans toucher au reste du fichier.

// Renvoie les enregistrements : tableau de lignes, chaque champ valant { valeur, debut, fin } (fin exclue, guillemets compris).
export function lireCsv(texte) {
  const lignes = [];
  let i = texte.charCodeAt(0) === 0xfeff ? 1 : 0; // BOM ignoré à la lecture, conservé dans le texte
  let ligne = [];
  while (i < texte.length) {
    const debut = i;
    let valeur = '';
    if (texte[i] === '"') {
      i++;
      for (;;) {
        if (i >= texte.length) throw new Error('CSV mal formé : guillemet jamais refermé');
        if (texte[i] === '"') {
          if (texte[i + 1] === '"') { valeur += '"'; i += 2; continue; }
          i++;
          break;
        }
        valeur += texte[i++];
      }
    }
    while (i < texte.length && texte[i] !== ',' && texte[i] !== '\n' && texte[i] !== '\r') valeur += texte[i++];
    ligne.push({ valeur, debut, fin: i });
    if (texte[i] === ',') {
      i++;
      if (i >= texte.length) ligne.push({ valeur: '', debut: i, fin: i });
      continue;
    }
    if (texte[i] === '\r') i++;
    if (texte[i] === '\n') i++;
    if (ligne.some((c) => c.valeur !== '')) lignes.push(ligne);
    ligne = [];
  }
  if (ligne.some((c) => c.valeur !== '')) lignes.push(ligne);
  return lignes;
}

export const champCsv = (v) => (/[",\r\n]|^\s|\s$/.test(v) ? '"' + v.replaceAll('"', '""') + '"' : v);
export const ligneCsv = (champs) => champs.map(champCsv).join(',');
