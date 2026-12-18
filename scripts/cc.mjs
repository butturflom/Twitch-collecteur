// Control Center relié au travail (CC2). Node seul. Fonctionne depuis n'importe quel dossier :
// il agit sur le dépôt (ou le worktree) où se trouve ce fichier.
//   node scripts/cc.mjs lot <ID> "<statut>" [--preuve "…"] [--validation "…"] [--resume "…"] [--auteur "…"] [--marqueur "CLÉ : valeur"]
//   node scripts/cc.mjs sync
// « lot » change une ligne de control-center/data/registry.csv et ajoute une note à journal.csv (versionné).
// « sync » régénère journal-auto.csv (non versionné) depuis git et CHANGELOG.md ; il ne modifie aucun fichier versionné.
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { lireCsv, champCsv, ligneCsv } from './cc-csv.mjs';
import { chargerScripts } from './cc-registre.mjs';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DONNEES = path.join(RACINE, 'control-center', 'data');
const REGISTRE = path.join(DONNEES, 'registry.csv');
const JOURNAL = path.join(DONNEES, 'journal.csv');
const JOURNAL_AUTO = path.join(DONNEES, 'journal-auto.csv');
const COLONNES = ['date', 'type', 'ligne_registre', 'resume', 'preuve', 'auteur'];

// Valeurs de control-center/README.md, « Règle d'état du registre »
const STATUTS = ['à faire', 'en cours', 'en revue', 'bloqué', 'abandonné', 'terminé techniquement'];
const VALIDATIONS = ['non demandée', 'en attente', 'validée', 'validée sous conditions', 'refusée'];
const EXIGE_PREUVE = { 'terminé techniquement': 'une preuve', 'abandonné': 'une décision sourcée' };

const USAGE = `Usage :
  node scripts/cc.mjs lot <ID> "<statut>" [--preuve "…"] [--validation "…"] [--resume "…"] [--auteur "…"] [--marqueur "CLÉ : valeur"]
  node scripts/cc.mjs sync
Marqueur : un seul par appel, écrit en tête de prochaine_action et validé par control-center/marqueurs.js
  (ex. --marqueur "AUTORISATION : accordée (D17-14)", "SUSPENDU : D17-9", "BLOQUÉ PAR : autorisation").
  Il recopie une autorisation consignée ailleurs (SUIVI.md, décision) : il n'en accorde aucune.
Statuts : ${STATUTS.join(', ')}
Validations : ${VALIDATIONS.join(', ')}`;

class Refus extends Error {}

const uneLigne = (v) => String(v ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();

// Écriture par fichier temporaire puis renommage : jamais de fichier à moitié écrit.
function ecrire(fichier, contenu) {
  const tmp = fichier + '.tmp';
  fs.writeFileSync(tmp, contenu, 'utf8');
  try { fs.renameSync(tmp, fichier); } catch (e) { fs.rmSync(tmp, { force: true }); throw e; }
}

// ---------- lot ----------

function lireOptions(args) {
  const positions = [], options = {};
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (!a.startsWith('--')) { positions.push(a); continue; }
    const nom = a.slice(2);
    if (!['preuve', 'validation', 'resume', 'auteur', 'marqueur'].includes(nom)) throw new Refus(`option inconnue : ${a}`);
    const v = args[++i];
    if (v === undefined || v.startsWith('--') || !uneLigne(v)) throw new Refus(`${a} attend un texte`);
    options[nom] = uneLigne(v);
  }
  return { positions, options };
}

function idInconnu(id, lignes, col) {
  const ids = lignes.map((l) => l[col.id].valeur);
  const proche = ids.find((x) => x.toLowerCase() === id.toLowerCase())
    || ids.find((x) => x.toLowerCase().replace(/[-_ ]/g, '') === id.toLowerCase().replace(/[-_ ]/g, ''));
  const lots = lignes.filter((l) => l[col.type].valeur === 'lot').map((l) => l[col.id].valeur);
  return `identifiant « ${id} » absent du registre.${proche ? ` Voulais-tu « ${proche} » ?` : ''}
Lots du registre : ${lots.join(', ')}
Autres formes : CH-xx (chantiers), DEC-xx (décisions), ECH-xx, ATT-xx, VER-xx.
Un lot nouveau s'ajoute d'abord comme ligne dans control-center/data/registry.csv.`;
}

// Convention du registre : « Recoupé : » si la preuve cite un commit, une PR, une capture ou une décision datée,
// « Rapporté : » sinon. Un préfixe écrit à la main est gardé.
function qualifier(preuve) {
  if (/^(recoupé|rapporté)\s*:/i.test(preuve)) return preuve;
  const recoupable = /\bPR\s*#\d+|\bcommits?\s+[0-9a-f]{7,40}\b|\bcapture|\.png\b|\bdécision\b.*\d{2}\/\d{2}/i.test(preuve);
  return (recoupable ? 'Recoupé : ' : 'Rapporté : ') + preuve;
}

const aujourdhui = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

function lot(args) {
  const { positions, options } = lireOptions(args);
  if (positions.length !== 2) throw new Refus('il faut un identifiant et un statut (entre guillemets).\n' + USAGE);
  const id = uneLigne(positions[0]), statut = uneLigne(positions[1]);
  if (!STATUTS.includes(statut)) throw new Refus(`statut « ${statut} » non autorisé. Statuts : ${STATUTS.join(', ')}`);
  if (options.validation && !VALIDATIONS.includes(options.validation)) {
    throw new Refus(`validation « ${options.validation} » non autorisée. Validations : ${VALIDATIONS.join(', ')}`);
  }
  if (EXIGE_PREUVE[statut] && !options.preuve) throw new Refus(`« ${statut} » exige ${EXIGE_PREUVE[statut]} : ajoute --preuve "…"`);

  const texte = fs.readFileSync(REGISTRE, 'utf8');
  const [entete, ...lignes] = lireCsv(texte);
  const col = Object.fromEntries(entete.map((c, i) => [c.valeur, i]));
  for (const c of ['id', 'type', 'statut_prudent', 'preuve_disponible', 'validation_utilisateur', 'prochaine_action']) {
    if (col[c] === undefined) throw new Refus(`colonne « ${c} » absente du registre`);
  }
  const trouvees = lignes.filter((l) => l[col.id].valeur === id);
  if (!trouvees.length) throw new Refus(idInconnu(id, lignes, col));
  if (trouvees.length > 1) throw new Refus(`identifiant « ${id} » présent ${trouvees.length} fois dans le registre : à corriger d'abord`);
  const ligne = trouvees[0];
  if (ligne.length !== entete.length) throw new Refus(`la ligne « ${id} » n'a pas ${entete.length} colonnes : à corriger d'abord`);

  const avant = { statut: ligne[col.statut_prudent].valeur, validation: ligne[col.validation_utilisateur].valeur };
  const changements = {};
  if (statut !== avant.statut) changements.statut_prudent = statut;
  if (options.preuve) {
    // Une preuve recoupée n'est jamais remplacée par une preuve seulement rapportée : celle-ci s'ajoute à la suite.
    const ancienne = ligne[col.preuve_disponible].valeur;
    let preuve = qualifier(options.preuve);
    if (/^recoupé/i.test(ancienne) && /^rapporté/i.test(preuve)) preuve = ancienne.includes(preuve) ? ancienne : `${ancienne}. ${preuve}`;
    if (preuve !== ancienne) changements.preuve_disponible = preuve;
  }
  if (options.validation && options.validation !== avant.validation) changements.validation_utilisateur = options.validation;
  if (options.marqueur) {
    const i = options.marqueur.indexOf(':');
    if (i < 0) throw new Refus('--marqueur attend « CLÉ : valeur »');
    const ancienne = ligne[col.prochaine_action].valeur;
    let nouvelle;
    try { nouvelle = chargerScripts().Marqueurs.ecrire(ancienne, options.marqueur.slice(0, i), options.marqueur.slice(i + 1)); }
    catch (e) { throw new Refus(`marqueur refusé : ${e.message}`); }
    if (nouvelle !== ancienne) changements.prochaine_action = nouvelle;
  }
  if (!Object.keys(changements).length && !options.resume) throw new Refus(`rien à changer sur « ${id} » (ajoute --resume "…" pour une simple note)`);

  // Seuls les champs modifiés sont réécrits, de la fin vers le début : le reste du fichier reste identique à l'octet près.
  let nouveau = texte;
  Object.entries(changements)
    .map(([nom, valeur]) => ({ ...ligne[col[nom]], texte: champCsv(valeur) }))
    .sort((a, b) => b.debut - a.debut)
    .forEach((c) => { nouveau = nouveau.slice(0, c.debut) + c.texte + nouveau.slice(c.fin); });

  const etat = statut === avant.statut ? `statut « ${statut} »` : `« ${avant.statut} » → « ${statut} »`;
  const valid = changements.validation_utilisateur ? ` ; validation « ${avant.validation} » → « ${options.validation} »` : '';
  const note = [
    aujourdhui(),
    ligne[col.type].valeur,
    id,
    (options.resume ? `${options.resume} (${etat}${valid})` : etat + valid) + (changements.prochaine_action ? ` ; marqueur ${options.marqueur}` : ''),
    options.preuve ? qualifier(options.preuve) : '',
    options.auteur || 'non précisé',
  ];

  const journal = fs.existsSync(JOURNAL) ? fs.readFileSync(JOURNAL, 'utf8') : COLONNES.join(',') + '\n';
  const fdl = journal.includes('\r\n') ? '\r\n' : '\n';
  const suite = (journal.endsWith('\n') ? journal : journal + fdl) + ligneCsv(note) + fdl;

  if (nouveau !== texte) ecrire(REGISTRE, nouveau);
  try { ecrire(JOURNAL, suite); } catch (e) {
    if (nouveau !== texte) ecrire(REGISTRE, texte); // pas de statut changé sans sa note
    throw e;
  }
  console.log(`${id} : ${etat}${valid}. Note ajoutée à control-center/data/journal.csv.`);
}

// ---------- sync ----------

// Les crochets git posent GIT_DIR et compagnie : on les retire pour viser le dépôt de ce fichier.
function git(args) {
  const env = { ...process.env };
  for (const v of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR', 'GIT_PREFIX']) delete env[v];
  return execFileSync('git', args, { cwd: RACINE, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
}

// origin/main d'abord : les PR sont fusionnées sur GitHub, alors que HEAD peut être une branche de travail
// ou un main local en retard. HEAD seulement si le dépôt n'a pas d'origin/main.
function brancheDeReference() {
  try { git(['rev-parse', '--verify', '--quiet', 'origin/main']); return 'origin/main'; } catch { return 'HEAD'; }
}

function prFusionnees(ref) {
  const sortie = git(['log', ref, '--merges', '-z', '--format=%H%x1f%cs%x1f%an%x1f%s%x1f%b']);
  const vues = new Map();
  for (const bloc of sortie.split('\0')) {
    const [sha, date, auteur, sujet, corps = ''] = bloc.split('\x1f');
    const m = /^Merge pull request #(\d+) from (\S+)/.exec(sujet || '');
    if (!m || vues.has(m[1])) continue;
    const titre = uneLigne(corps.split('\n').find((l) => l.trim()) || m[2]);
    vues.set(m[1], { date, type: 'PR fusionnée', ligne: '', resume: titre, preuve: `PR #${m[1]} (commit ${sha.slice(0, 7)})`, auteur: uneLigne(auteur), rang: Number(m[1]) });
  }
  return [...vues.values()].sort((a, b) => b.rang - a.rang);
}

// Les trois formes de titre de CHANGELOG.md. Une version sans date écrite reste sans date.
function versions() {
  const lignes = fs.readFileSync(path.join(RACINE, 'CHANGELOG.md'), 'utf8').split(/\r?\n/);
  const vues = new Map();
  lignes.forEach((l, i) => {
    let nom, date = '', m;
    if ((m = /^## (?:Ce que mesure|Ce qui change avec) la version (\d+(?:\.\d+)+)/.exec(l))) nom = `Version ${m[1]}`;
    else if ((m = /^## (.+? \d+(?:\.\d+)+)\s*(?:\((\d{2})\/(\d{2})\/(\d{4})\))?\s*$/.exec(l))) {
      nom = m[1];
      if (m[2]) date = `${m[4]}-${m[3]}-${m[2]}`;
    } else if ((m = /^\*\*Version (\d+(?:\.\d+)+)\*\*\s*(\([^)]*\))?/.exec(l))) nom = `Version ${m[1]}${m[2] ? ' ' + m[2] : ''}`;
    else return;
    let premiere = '';
    for (let j = i + 1; j < lignes.length && !/^(## |\*\*Version )/.test(lignes[j]); j++) {
      if (lignes[j].trim()) { premiere = uneLigne(lignes[j].replace(/^\s*[-*] /, '').replace(/\*\*|`/g, '')); break; }
    }
    if (premiere.length > 200) premiere = premiere.slice(0, 199).trimEnd() + '…';
    const cle = nom + '|' + date;
    if (!vues.has(cle)) {
      vues.set(cle, { date, type: 'version', ligne: '', resume: premiere ? `${nom} : ${premiere}` : nom, preuve: `CHANGELOG.md, « ${nom} »`, auteur: '', rang: nom.match(/\d+(\.\d+)+/)[0] });
    }
  });
  if (!vues.size) throw new Error('aucune version reconnue dans CHANGELOG.md');
  return [...vues.values()].sort((a, b) => b.rang.localeCompare(a.rang, 'fr', { numeric: true }));
}

function sync() {
  const ref = brancheDeReference();
  const pr = prFusionnees(ref), v = versions();
  // Du plus récent au plus ancien ; les entrées sans date à la fin. Tri stable, aucun horodatage dans le fichier.
  const entrees = [...v, ...pr].sort((a, b) => b.date.localeCompare(a.date));
  const contenu = [COLONNES, ...entrees.map((e) => [e.date, e.type, e.ligne, e.resume, e.preuve, e.auteur])].map(ligneCsv).join('\n') + '\n';
  const ancien = fs.existsSync(JOURNAL_AUTO) ? fs.readFileSync(JOURNAL_AUTO, 'utf8') : null;
  if (contenu !== ancien) ecrire(JOURNAL_AUTO, contenu);
  console.log(`Journal automatique ${contenu === ancien ? 'déjà à jour' : 'régénéré'} : ${pr.length} PR fusionnées (${ref}), ${v.length} versions (${v.filter((e) => !e.date).length} sans date).`);
}

// ---------- entrée ----------

const [commande, ...reste] = process.argv.slice(2);
try {
  if (commande === 'lot') lot(reste);
  else if (commande === 'sync') {
    if (reste.length) throw new Refus('« sync » ne prend pas d\'argument');
    sync();
  } else throw new Refus((commande ? `commande inconnue : ${commande}\n` : '') + USAGE);
} catch (e) {
  const message = e instanceof Refus ? e.message : String(e.stderr || e.message).trim().split('\n')[0];
  console.error(`cc : ${message}`);
  process.exitCode = 1;
}
