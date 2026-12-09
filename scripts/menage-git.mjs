// Ménage git : range les worktrees et les branches locales périmés.
// SIMULATION PAR DÉFAUT : sans option, rien n'est modifié, le plan complet est affiché.
// Usage : node scripts/menage-git.mjs                       (simulation, lecture seule)
//         node scripts/menage-git.mjs --appliquer           (supprime réellement)
// Options : --inclure-equivalents  supprime aussi les worktrees propres dont le contenu est déjà dans main (fusion par squash)
//           --garder nom1,nom2     worktrees (dossier ou branche) à ne jamais toucher, en plus de b3d-9 et lot4a-hero
//           --depot <chemin>       dépôt visé (défaut : dossier courant) ; sert aux essais sur un dépôt jetable
//           --ignorer-pr           ne pas interroger GitHub (gh) : pour un dépôt sans GitHub, par exemple un essai
//           --aide
// Sûretés : jamais `git worktree remove --force`, jamais `git branch -D` ; une branche non fusionnée n'est jamais
// supprimée ; aucune commande n'est passée par un shell. Journal des suppressions écrit hors du dépôt.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';

const argv = process.argv.slice(2);
const connues = new Set(['--appliquer', '--aide', '--inclure-equivalents', '--garder', '--depot', '--ignorer-pr']);
const valeurDe = (opt) => { const i = argv.indexOf(opt); return i >= 0 ? argv[i + 1] : undefined; };

const AIDE = `Ménage git : range les worktrees et les branches locales périmés.

  node scripts/menage-git.mjs                  simulation (par défaut) : n'affiche que le plan, ne change rien
  node scripts/menage-git.mjs --appliquer      supprime réellement ce que le plan annonce

Options
  --inclure-equivalents  supprime aussi les worktrees propres dont les commits ont un équivalent dans main
  --garder a,b           worktrees (nom du dossier ou de la branche) à ne jamais toucher
  --depot <chemin>       dépôt visé (par défaut : le dossier courant)
  --ignorer-pr           ne pas interroger GitHub (sans gh, aucune branche n'est supprimée, sauf avec cette option)
  --aide                 cette aide

Ne sont jamais supprimés : b3d-9 et lot4a-hero (décision D7), le dossier principal, main, archive/*,
les branches ayant une PR ouverte, les worktrees avec des fichiers modifiés ou des commits hors de main.
Toute branche non fusionnée est seulement signalée : pas de \`git branch -D\`.`;

// Option inconnue : on refuse plutôt que d'ignorer une faute de frappe (« --appliqer » lancerait une simulation sans le dire).
const valeursAttendues = new Set([valeurDe('--garder'), valeurDe('--depot')].filter((v) => v !== undefined));
const inconnues = argv.filter((a) => !connues.has(a) && !valeursAttendues.has(a));
if (inconnues.length) {
  console.error(`Option inconnue : ${inconnues.join(' ')}\n`);
  console.error(AIDE);
  process.exit(2);
}
if (argv.includes('--aide')) { console.log(AIDE); process.exit(0); }

const APPLIQUER = argv.includes('--appliquer');
const EQUIVALENTS = argv.includes('--inclure-equivalents');
const IGNORER_PR = argv.includes('--ignorer-pr');
if ((argv.includes('--depot') && !valeurDe('--depot')) || (argv.includes('--garder') && !valeurDe('--garder'))) {
  console.error('Il manque la valeur d\'une option (--depot <chemin>, --garder a,b).'); process.exit(2);
}
const GARDES = new Set(['b3d-9', 'lot4a-hero', ...(valeurDe('--garder') || '').split(',').map((s) => s.trim()).filter(Boolean)]);

// ---------- utilitaires git ----------
const run = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
const lignes = (s) => s.split(/\r?\n/).filter(Boolean);
const norm = (p) => { const n = path.resolve(p).replaceAll('\\', '/').replace(/\/+$/, ''); return process.platform === 'win32' ? n.toLowerCase() : n; };
const joli = (p) => path.resolve(p).replaceAll('\\', '/');
const msgErreur = (e) => String(e.stderr || e.message || e).trim().split(/\r?\n/)[0];
const stop = (msg) => { console.error(`ARRÊT : ${msg}`); process.exit(1); };

// Racine du dépôt PRINCIPAL, même si on est lancé depuis un worktree (git-common-dir pointe sur le .git principal).
const depart = path.resolve(valeurDe('--depot') || process.cwd());
let root;
let worktreeCourant = null;
try {
  const commun = run(['rev-parse', '--path-format=absolute', '--git-common-dir'], depart).trim();
  root = path.dirname(path.resolve(commun));
  if (path.basename(path.resolve(commun)) !== '.git') stop(`dépôt « bare » ou structure inattendue (${commun}).`);
  const haut = run(['rev-parse', '--show-toplevel'], depart).trim();
  if (norm(haut) !== norm(root)) worktreeCourant = haut;
} catch (e) {
  stop(`${depart} n'est pas un dépôt git utilisable (${msgErreur(e)}).`);
}
const git = (args, cwd = root) => run(args, cwd);
const essai = (args, cwd = root) => { try { return git(args, cwd); } catch { return null; } };

console.log(`Ménage git — ${APPLIQUER ? 'APPLICATION RÉELLE' : 'SIMULATION (rien n\'est modifié)'}`);
console.log(`Dépôt principal : ${joli(root)}`);
if (worktreeCourant) console.log(`Lancé depuis le worktree : ${joli(worktreeCourant)} (protégé)`);

// ---------- fetch ----------
let fetchOk = true;
try { git(['fetch', 'origin', 'main']); console.log('git fetch origin main : ok'); }
catch (e) { fetchOk = false; console.log(`git fetch origin main : ÉCHEC (${msgErreur(e)}). Comparaison avec la dernière copie locale d'origin/main.`); }
if (!fetchOk && APPLIQUER) stop('le fetch a échoué : rien n\'est supprimé avec --appliquer. Corrige la connexion et relance.');
if (essai(['rev-parse', '--verify', '--quiet', 'refs/remotes/origin/main']) === null) stop('origin/main est introuvable : impossible de comparer.');
const BASE = 'origin/main';

// ---------- PR ouvertes ----------
let prOk = false;
const branchesPR = new Set();
if (IGNORER_PR) {
  prOk = true; console.log('PR ouvertes : non interrogées (--ignorer-pr).');
} else {
  try {
    const out = execFileSync('gh', ['pr', 'list', '--state', 'open', '--limit', '500', '--json', 'headRefName'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    for (const p of JSON.parse(out)) branchesPR.add(p.headRefName);
    prOk = true; console.log(`PR ouvertes : ${branchesPR.size}${branchesPR.size ? ' (' + [...branchesPR].join(', ') + ')' : ''}`);
  } catch (e) {
    console.log(`PR ouvertes : gh a échoué (${msgErreur(e)}). AUCUNE branche ne sera supprimée (les worktrees restent traités).`);
  }
}

// ---------- worktrees ----------
const blocs = git(['worktree', 'list', '--porcelain']).split(/\r?\n\r?\n/).filter((b) => b.trim());
const worktrees = blocs.map((b) => {
  const w = { path: '', head: '', branch: null, detache: false, verrou: false, absent: false };
  for (const l of lignes(b)) {
    if (l.startsWith('worktree ')) w.path = l.slice(9);
    else if (l.startsWith('HEAD ')) w.head = l.slice(5);
    else if (l.startsWith('branch ')) w.branch = l.slice(7).replace(/^refs\/heads\//, '');
    else if (l === 'detached') w.detache = true;
    else if (l.startsWith('locked')) w.verrou = true;
    else if (l.startsWith('prunable')) w.absent = true;
  }
  w.nom = path.basename(w.path);
  return w;
});
const dossierWorktrees = norm(path.join(root, '.claude', 'worktrees'));

const aSupprimer = [];  // { w, note }
const adecider = [];    // lignes de texte
const protegesWt = [];  // lignes de texte
const aElaguer = [];

const etatCherry = (ref) => {
  const l = lignes(essai(['cherry', BASE, ref]) || '');
  return { total: l.length, equivalents: l.filter((x) => x.startsWith('-')).length, tous: l.length > 0 && l.every((x) => x.startsWith('-')) };
};

for (const w of worktrees) {
  if (norm(w.path) === norm(root)) continue;
  const etiquette = `${w.nom}${w.branch ? ` (branche ${w.branch})` : ' (HEAD détaché)'}`;
  if (!norm(w.path).startsWith(dossierWorktrees + '/')) { protegesWt.push(`${etiquette} : ${joli(w.path)} est hors de .claude/worktrees (autre outil, ex. Codex) : signalé, jamais touché`); continue; }
  if (GARDES.has(w.nom) || (w.branch && GARDES.has(w.branch))) { protegesWt.push(`${etiquette} : à garder (décision D7 ou --garder)`); w.protege = true; continue; }
  if (worktreeCourant && norm(w.path) === norm(worktreeCourant)) { protegesWt.push(`${etiquette} : worktree d'où le script est lancé`); w.protege = true; continue; }
  if (w.verrou) { protegesWt.push(`${etiquette} : verrouillé (git worktree lock)`); w.protege = true; continue; }
  if (w.absent || !fs.existsSync(w.path)) { aElaguer.push(etiquette); w.elague = true; continue; }

  const fichiers = essai(['status', '--porcelain'], w.path);
  if (fichiers === null) { adecider.push(`Worktree ${etiquette} : état illisible, rien fait.`); w.protege = true; continue; }
  const nbModifies = lignes(fichiers).length;
  const nonFusionnes = lignes(essai(['log', '--oneline', `${BASE}..${w.head}`]) || '');
  const cherry = nonFusionnes.length ? etatCherry(w.head) : null;

  if (nbModifies === 0 && nonFusionnes.length === 0) { aSupprimer.push({ w, note: 'propre, tout est dans origin/main' }); continue; }
  if (nbModifies === 0 && cherry && cherry.tous) {
    if (EQUIVALENTS) { aSupprimer.push({ w, note: `propre, ${nonFusionnes.length} commit(s) dont le contenu est déjà dans main (--inclure-equivalents)` }); continue; }
    adecider.push(`Worktree ${etiquette} : propre, ${nonFusionnes.length} commit(s) hors de main mais contenu déjà dans main : sûr à supprimer. Relance avec --inclure-equivalents pour l'inclure.\n` + nonFusionnes.map((l) => `      ${l}`).join('\n'));
    w.protege = true; continue;
  }
  let t = `Worktree ${etiquette} : `;
  const parts = [];
  if (nonFusionnes.length) parts.push(`${nonFusionnes.length} commit(s) non fusionné(s)${cherry && cherry.equivalents ? ` (dont ${cherry.equivalents} déjà équivalent(s) dans main)` : ''}`);
  if (nbModifies) parts.push(`${nbModifies} fichier(s) modifié(s) ou non suivi(s)`);
  t += parts.join(' ; ');
  if (nonFusionnes.length) t += '\n' + nonFusionnes.map((l) => `      ${l}`).join('\n');
  adecider.push(t);
  w.protege = true;
}
const cheminsASupprimer = new Set(aSupprimer.map((a) => norm(a.w.path)));

// ---------- dossiers orphelins ----------
const orphelins = [];
const orphelinsAdecider = [];
const enregistres = new Set(worktrees.map((w) => norm(w.path)));
try {
  for (const e of fs.readdirSync(path.join(root, '.claude', 'worktrees'), { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const p = path.join(root, '.claude', 'worktrees', e.name);
    if (enregistres.has(norm(p))) continue;
    if (fs.readdirSync(p).length === 0) orphelins.push(p);
    else orphelinsAdecider.push(`Dossier ${joli(p)} : pas un worktree enregistré, mais non vide (${fs.readdirSync(p).length} élément(s)). À examiner à la main.`);
  }
} catch { /* pas de dossier .claude/worktrees */ }

// ---------- branches ----------
const branchesLocales = lignes(git(['for-each-ref', '--format=%(refname:short)\t%(objectname)', 'refs/heads'])).map((l) => { const [nom, sha] = l.split('\t'); return { nom, sha }; });
const fusionnees = new Set(lignes(git(['branch', '--merged', BASE, '--format=%(refname:short)'])));
const courante = (essai(['symbolic-ref', '--short', '-q', 'HEAD']) || '').trim();
const wtParBranche = new Map(worktrees.filter((w) => w.branch).map((w) => [w.branch, w]));

const brASupprimer = [];
const brProteges = [];
const brAdecider = [];
for (const b of branchesLocales) {
  let raison = null;
  const w = wtParBranche.get(b.nom);
  if (b.nom === 'main') raison = 'branche principale';
  else if (b.nom.startsWith('archive/')) raison = 'archive';
  else if (b.nom === courante) raison = 'branche courante du dépôt principal';
  else if (GARDES.has(b.nom)) raison = 'à garder (D7 ou --garder)';
  else if (w && GARDES.has(w.nom)) raison = `worktree ${w.nom} gardé`;
  else if (w && norm(w.path) !== norm(root) && !cheminsASupprimer.has(norm(w.path))) raison = `utilisée par le worktree ${w.nom}, qui n'est pas supprimé dans ce passage`;
  else if (branchesPR.has(b.nom)) raison = 'PR ouverte';
  if (raison) { brProteges.push(`${b.nom} : ${raison}`); continue; }
  if (fusionnees.has(b.nom)) { brASupprimer.push({ ...b, w }); continue; }
  const dernier = (essai(['log', '-1', '--format=%cs  %s', b.nom]) || '').trim();
  const c = etatCherry(b.nom);
  const etat = c.total === 0 ? 'aucun commit propre' : c.tous ? 'contenu déjà dans main (squash), sûr ; suppression à la main : git branch -D' : `${c.total - c.equivalents} commit(s) pas dans main`;
  brAdecider.push(`Branche ${b.nom} : non fusionnée, dernier commit ${dernier} ; ${etat}`);
}

// ---------- affichage du plan ----------
const titre = (t) => console.log(`\n=== ${t} ===`);
titre('Worktrees');
const verbe = APPLIQUER ? 'À supprimer' : 'Suppression prévue';
if (!aSupprimer.length && !aElaguer.length) console.log('Aucun worktree à supprimer.');
for (const { w, note } of aSupprimer) console.log(`  ${verbe} : ${w.nom} (${w.branch || 'HEAD détaché'}) — ${note}`);
for (const e of aElaguer) console.log(`  Dossier absent, nettoyé par git worktree prune : ${e}`);
for (const o of orphelins) console.log(`  ${verbe} : dossier vide non enregistré ${joli(o)}`);

titre('Branches');
if (!prOk) console.log('  (gh indisponible : aucune branche supprimée)');
else if (!brASupprimer.length) console.log('  Aucune branche fusionnée à supprimer.');
for (const b of prOk ? brASupprimer : []) console.log(`  ${verbe} : ${b.nom} (${b.sha.slice(0, 9)}, fusionnée dans origin/main)`);

titre('À décider par l\'utilisateur');
const tout = [...adecider, ...orphelinsAdecider, ...brAdecider];
if (!tout.length) console.log('  Rien.');
for (const t of tout) console.log(`  - ${t}`);

titre('Ignoré (protégé)');
for (const t of protegesWt) console.log(`  - Worktree ${t}`);
for (const t of brProteges) console.log(`  - Branche ${t}`);

// ---------- application ----------
let nbWt = 0, nbBr = 0;
const journal = [];
if (!APPLIQUER) {
  nbWt = aSupprimer.length + orphelins.length; nbBr = prOk ? brASupprimer.length : 0;
} else {
  titre('Application');
  const echecsWt = new Set();
  for (const { w } of aSupprimer) {
    try {
      git(['worktree', 'remove', w.path]); // sans --force : git refuse s'il reste des modifications
      nbWt++; journal.push(`worktree ${joli(w.path)} branche=${w.branch || '(détaché)'} sha=${w.head}`);
      console.log(`  worktree supprimé : ${w.nom}`);
    } catch (e) { echecsWt.add(norm(w.path)); console.log(`  worktree NON supprimé : ${w.nom} (${msgErreur(e)})`); }
  }
  try { git(['worktree', 'prune']); console.log('  git worktree prune : ok'); } catch (e) { console.log(`  git worktree prune : échec (${msgErreur(e)})`); }
  for (const o of orphelins) {
    try { fs.rmdirSync(o); nbWt++; console.log(`  dossier vide supprimé : ${joli(o)}`); }
    catch (e) {
      console.log(`  dossier ${joli(o)} NON supprimé (${e.code || e.message}). À la main, dans PowerShell : Remove-Item -LiteralPath "${path.resolve(o)}" -Force, ou depuis l'Explorateur. Sinon, laisse-le, il est inoffensif.`);
    }
  }
  if (!prOk) console.log('  branches : ignorées (liste des PR ouvertes indisponible)');
  else for (const b of brASupprimer) {
    if (b.w && echecsWt.has(norm(b.w.path))) { console.log(`  branche conservée : ${b.nom} (son worktree n'a pas pu être supprimé)`); continue; }
    try { git(['branch', '-d', b.nom]); nbBr++; journal.push(`branche ${b.nom} sha=${b.sha}`); console.log(`  branche supprimée : ${b.nom}`); }
    catch (e) { console.log(`  branche NON supprimée : ${b.nom} (${msgErreur(e)})`); }
  }
}

// ---------- journal ----------
if (APPLIQUER && journal.length) {
  const jour = new Date().toLocaleDateString('sv-SE');
  const fichier = path.join(os.tmpdir(), `menage-git-${jour}.txt`);
  const texte = [
    `Ménage git du ${jour} — dépôt ${joli(root)}`,
    'Restaurer une branche : git branch <nom> <sha>      Restaurer un worktree : git worktree add <chemin> <sha>',
    '', ...journal, '',
  ].join('\n');
  fs.appendFileSync(fichier, texte);
  console.log(`\nJournal des suppressions : ${joli(fichier)} (hors dépôt)`);
  console.log('Restaurer une branche : git branch <nom> <sha>  (sha du journal) ; un worktree : git worktree add <chemin> <sha>');
}

// ---------- récapitulatif ----------
const nbDecider = tout.length;
console.log(`\n${nbWt} worktree(s) et ${nbBr} branche(s) ${APPLIQUER ? 'supprimés' : 'à supprimer (simulation)'} ; ${nbDecider} à décider.`);
console.log('Rappel : b3d-9 et lot4a-hero sont gardés (décision D7).');
if (!APPLIQUER) console.log('Pour appliquer : node scripts/menage-git.mjs --appliquer');
