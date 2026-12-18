// Charge les scripts partagés du Control Center (control-center/marqueurs.js et regroupement.js), écrits pour le
// navigateur, dans un objet local qui tient lieu de globalThis (rien n'est ajouté au global de Node), et lit le registre. Utilisé par cc.mjs, audit-projet.mjs et les tests.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { lireCsv } from './cc-csv.mjs';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CC = path.join(RACINE, 'control-center');

export function chargerScripts() {
  const racine = {};
  for (const f of ['marqueurs.js', 'regroupement.js']) new Function('globalThis', fs.readFileSync(path.join(CC, f), 'utf8') + '\n//# sourceURL=' + f)(racine);
  return { Marqueurs: racine.Marqueurs, Regroupement: racine.Regroupement };
}

// Lignes du registre en objets { colonne: valeur } (texte CSV donné, ou le registre versionné).
export function lireRegistre(texte = fs.readFileSync(path.join(CC, 'data', 'registry.csv'), 'utf8')) {
  const [entete, ...brutes] = lireCsv(texte);
  const noms = entete.map((c) => c.valeur);
  return { colonnes: noms, lignes: brutes.filter((l) => l.length > 1).map((l) => Object.fromEntries(noms.map((n, i) => [n, l[i] ? l[i].valeur : '']))) };
}

// Groupes W-01 à W-08 écrits dans control-center/app.js (alias de l'onglet Avancement).
export function lireAliasW(texte = fs.readFileSync(path.join(CC, 'app.js'), 'utf8')) {
  const debut = texte.indexOf('const workstreams');
  if (debut < 0) return [];
  return new Function(texte.slice(debut, texte.indexOf('];', debut) + 2) + '\nreturn workstreams;')();
}
