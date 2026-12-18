// Audit du dépôt : liens et chemins cités dans la documentation, réglages Claude,
// worktrees et branches. Lecture seule : il signale, il ne corrige ni ne supprime rien.
// Usage : node scripts/audit-projet.mjs            (rapport complet)
//         node scripts/audit-projet.mjs --court    (une ligne, pour le démarrage de session)
// Lancer depuis la racine du dépôt ou d'un worktree. Sortie toujours 0 : c'est un constat, pas un blocage.
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { lireCsv } from './cc-csv.mjs';

const COURT = process.argv.includes('--court');
const git = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const root = git(['rev-parse', '--show-toplevel'], process.cwd());
const rel = (p) => path.relative(root, p).replaceAll('\\', '/');

// Fichiers qui n'existent que sur le PC de l'utilisateur (générés, secrets, données locales) : pas des liens cassés.
const LOCAUX = new Set([
  'config.json', 'en-attente.json', 'twitch-overlap.html', 'arreter.flag', 'collecteur.pid',
  'rapport.html', 'rapport.csv', 'rapport.pdf', 'INSTALLATION.md', 'Prompt.txt', '.hallmark/run.txt',
  // propre au PC, ignoré par git (.gitignore) : jamais présent dans un clone
  '.claude/settings.local.json', 'settings.local.json',
  // régénéré par scripts/cc.mjs sync, ignoré par git
  'journal-auto.csv',
  // pages et manifestes générés par les scripts de prototypes et de titres, ignorés par git
  'planetes-proto.html', 'comparaison.html', 'couleurs.html', 'serie.html', 'serie-b.html', 'rendus/manifeste.json', 'rendus/serie-b/fichiers.json',
]);
// Chemins cités qui ne sont pas des liens cassés, par document (seulement ces noms : le reste reste contrôlé).
const CHEMINS_CONNUS = {
  // sorties des scripts de rendu, non versionnées (rendus/ est ignoré par git dans titres-college et titres-laques-2)
  'app/LISEZMOI.md': ['manifeste.json'], // planetes.py : rendus/ à côté du script
  'app/src/dev/titres-college/LISEZMOI.md': ['rendus/q1/q1.json', 'rendus/mesures.json'], // rendre.py
  'app/src/dev/titres-laques-2/LISEZMOI.md': ['rendus/serie-c1/manifeste.json'], // série C1, rendus/ ignoré
  // données hors dépôt : dossier C:/Users/User/Documents/overlap-archives/2026-12-05-d0/ (dit en ligne 3 du document)
  'captures-c0/d0/ETAT-DES-LIEUX.md': ['mesures.json'],
  // entrée d'historique : overview/recoup.tsx a été supprimé par la 2.0.52 (une entrée de CHANGELOG ne se réécrit pas)
  'CHANGELOG.md': ['overview/recoup.tsx'],
};

// Documents non audités : archives (historique) et docs de skills tiers (fournisseur).
const DOCS_EXCLUS = /^(archives\/|\.claude\/skills\/(react-three-fiber|ui-ux-pro-max|three-js|vercel-|web-design|writing-|impeccable))/;
const INDEX_EXCLUS = /(^|\/)(node_modules|\.git|\.claude\/worktrees|\.impeccable|\.hallmark)(\/|$)/;
const EXT = 'md|mjs|js|ts|tsx|sql|json|bat|py|css|html|txt|csv|sh|yml|yaml|cmd';

// Index de tous les fichiers suivis ou présents (pour noms seuls et chemins abrégés)
const tout = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (INDEX_EXCLUS.test(rel(p))) continue;
    if (e.isDirectory()) walk(p);
    else tout.push(rel(p));
  }
})(root);
const existe = (t, dossier) =>
  fs.existsSync(path.resolve(root, t)) || fs.existsSync(path.resolve(dossier, t)) || tout.some((f) => f === t || f.endsWith('/' + t));

const rapport = { liens: [], reglages: new Set(), worktrees: [], branches: [], autres: [] };

// 1. Liens et chemins cités dans les documents
const docs = tout.filter((f) => f.endsWith('.md') && !DOCS_EXCLUS.test(f));
for (const rf of docs) {
  const dossier = path.dirname(path.join(root, rf));
  fs.readFileSync(path.join(root, rf), 'utf8').split('\n').forEach((ligne, i) => {
    const ou = `${rf}:${i + 1}`;
    for (const m of ligne.matchAll(/\]\(([^)\s]+)\)/g)) {
      let t = m[1];
      if (/^(https?:|mailto:|#)/.test(t)) continue;
      t = t.split('#')[0].replace(/^\/+/, '');
      if (t && !existe(t, dossier) && !LOCAUX.has(t)) rapport.liens.push(`${ou} : lien vers « ${t} » introuvable`);
    }
    for (const m of ligne.matchAll(new RegExp('`([^`\\s]+\\.(?:' + EXT + '))`', 'g'))) {
      const t = m[1];
      if (/[*<>{}$@]|^https?:|\.\.\.|^\/app\/|^\.\//.test(t) || LOCAUX.has(t) || LOCAUX.has(path.basename(t))) continue;
      if (!existe(t, dossier) && !(CHEMINS_CONNUS[rf] || []).includes(t)) rapport.liens.push(`${ou} : chemin « ${t} » introuvable`);
    }
  });
}

// 2. Réglages Claude : JSON valide, scripts des hooks présents, serveurs MCP définis, en-têtes des agents et skills
const lire = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
for (const f of ['.claude/settings.json', '.claude/settings.local.json']) {
  const p = path.join(root, f);
  if (!fs.existsSync(p)) continue;
  let r;
  try { r = lire(p); } catch (e) { rapport.reglages.push(`${f} : JSON invalide (${e.message})`); continue; }
  const cmds = [];
  for (const evt of Object.values(r.hooks || {})) for (const g of evt) for (const h of g.hooks || []) cmds.push(h.command || '');
  for (const c of cmds) {
    for (const m of c.matchAll(/\$\{CLAUDE_PROJECT_DIR\}\/([^"\s]+)/g)) {
      if (!fs.existsSync(path.join(root, m[1]))) rapport.reglages.add(`${f} : hook qui appelle « ${m[1]} », fichier absent`);
    }
    if (/impeccable/i.test(c)) rapport.reglages.add(`${f} : hook Impeccable encore présent (à retirer)`);
  }
  if (r.enabledMcpjsonServers) {
    const mcp = fs.existsSync(path.join(root, '.mcp.json')) ? lire(path.join(root, '.mcp.json')).mcpServers || {} : {};
    for (const s of r.enabledMcpjsonServers) if (!mcp[s]) rapport.reglages.add(`${f} : serveur MCP « ${s} » activé mais absent de .mcp.json`);
  }
}
const enTete = (p) => {
  const txt = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n'); // fins de ligne CRLF sous Windows
  const m = txt.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return `${rel(p)} : pas d'en-tête (--- ... ---)`;
  for (const c of ['name', 'description']) if (!new RegExp('^' + c + ':', 'm').test(m[1])) return `${rel(p)} : en-tête sans « ${c} »`;
  return null;
};
for (const f of tout.filter((f) => /^\.claude\/agents\/[^/]+\.md$/.test(f) || /^\.claude\/skills\/[^/]+\/SKILL\.md$/.test(f))) {
  const e = enTete(path.join(root, f));
  if (e) rapport.reglages.add(e);
}

// 3. Worktrees : modifications non commitées et branche
const blocs = git(['worktree', 'list', '--porcelain'], root).split('\n\n');
for (const b of blocs) {
  const chemin = (b.match(/^worktree (.+)$/m) || [])[1];
  const branche = ((b.match(/^branch refs\/heads\/(.+)$/m) || [])[1]) || '(détachée)';
  if (!chemin) continue;
  const modif = git(['status', '--porcelain'], chemin).split('\n').filter(Boolean).length;
  if (modif) rapport.worktrees.push(`${chemin} [${branche}] : ${modif} fichier(s) non commité(s)`);
}

// 4. Branches : fusionnées (à supprimer sans risque) et main par rapport à origin
try {
  const fusionnees = git(['branch', '--merged', 'origin/main', '--format=%(refname:short)'], root).split('\n').filter((b) => b && b !== 'main');
  if (fusionnees.length) rapport.branches.push(`branches locales déjà fusionnées dans origin/main (supprimables avec git branch -d) : ${fusionnees.join(', ')}`);
  const retard = git(['rev-list', '--count', 'main..origin/main'], root);
  if (retard !== '0') rapport.branches.push(`main local en retard de ${retard} commit(s) sur origin/main (git pull)`);
} catch { rapport.branches.push('origin/main introuvable (git fetch origin)'); }

// 5. Crochet post-fusion (rebuild automatique du tableau de bord)
const crochet = path.resolve(root, git(['rev-parse', '--git-path', 'hooks/post-merge'], root)); // chemin absolu dans un worktree
if (!fs.existsSync(crochet)) rapport.autres.push('crochet .git/hooks/post-merge absent : copier scripts/hooks/post-merge');
else {
  const texte = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  const versionne = path.join(root, 'scripts/hooks/post-merge');
  if (fs.existsSync(versionne) && texte(crochet) !== texte(versionne)) rapport.autres.push('crochet .git/hooks/post-merge différent de scripts/hooks/post-merge : le recopier');
}

// 6. Control Center : le registre (vue dérivée de SUIVI.md) doit suivre SUIVI.md et la version du tableau de bord
{
  const registre = 'control-center/data/registry.csv';
  const readme = 'control-center/README.md';
  // date du dernier commit ; si le fichier a des modifications non commitées, c'est sa date de modification
  const quand = (f) => {
    if (!fs.existsSync(path.join(root, f))) return null;
    try {
      if (git(['status', '--porcelain', '--', f], root)) return Math.floor(fs.statSync(path.join(root, f)).mtimeMs / 1000);
      return Number(git(['log', '-1', '--format=%ct', '--', f], root)) || null;
    } catch { return null; }
  };
  if (!fs.existsSync(path.join(root, registre))) {
    rapport.autres.push(registre + ' absent : le Control Center n’a plus de registre');
  } else {
    const tSuivi = quand('SUIVI.md'), tReg = quand(registre);
    if (tSuivi && tReg && tSuivi > tReg) {
      const jours = ((tSuivi - tReg) / 86400).toFixed(1);
      rapport.autres.push('SUIVI.md a été modifié par un commit plus récent que ' + registre + ' (' + jours + ' j) : resynchroniser le registre (vue dérivée, SUIVI.md fait foi)');
    }
    try {
      const version = JSON.parse(fs.readFileSync(path.join(root, 'app/package.json'), 'utf8')).version;
      const texte = fs.readFileSync(path.join(root, registre), 'utf8') + (fs.existsSync(path.join(root, readme)) ? fs.readFileSync(path.join(root, readme), 'utf8') : '');
      if (version && !texte.includes(version)) rapport.autres.push('la version ' + version + ' de app/package.json n’apparaît ni dans' + registre + ' ni dans ' + readme + ' : mettre le registre à jour');
    } catch (e) { rapport.autres.push('contrôle de version du registre impossible (' + e.message + ')'); }
  }
}

// 7. Control Center : chaque note de journal.csv doit désigner une ligne du registre
try {
  const colonne = (f, nom) => {
    const [entete, ...lignes] = lireCsv(fs.readFileSync(path.join(root, f), 'utf8'));
    const i = entete.findIndex((c) => c.valeur === nom);
    if (i < 0) throw new Error(f + ' : colonne ' + nom + ' absente');
    return lignes.map((l) => (l[i] ? l[i].valeur : ''));
  };
  const journal = 'control-center/data/journal.csv';
  if (fs.existsSync(path.join(root, journal))) {
    const ids = new Set(colonne('control-center/data/registry.csv', 'id'));
    const inconnus = [...new Set(colonne(journal, 'ligne_registre').filter((id) => id && !ids.has(id)))];
    if (inconnus.length) rapport.autres.push(journal + ' cite des identifiants absents du registre : ' + inconnus.join(', '));
  }
} catch (e) { rapport.autres.push('contrôle du journal impossible (' + e.message + ')'); }

// 8. Control Center (ENV-C, C-1 et C-3) : contrôle du registre et écarts avec SUIVI.md et IDEES.md
//    a) même calcul que l'écran (control-center/marqueurs.js et regroupement.js) : lignes sans groupe, identifiants
//       vides ou en double, dépendances inconnues, auto-dépendances, cycles, alias W invalides, marqueurs mal formés,
//       autorisations indéterminées, blocages sans cause ; rattachements ambigus et dépendances abandonnées pour information ;
//    b) identifiants cités dans SUIVI.md §0 et §4 et dans « Plan en cours » d'IDEES.md, absents du registre ;
//       décisions de l'OADS (DEC-0xx) citées sans ligne du registre qui les mentionne ;
//    c) date affichée dans les titres de SUIVI.md §0 plus ancienne que le dernier commit de SUIVI.md.
//    d) contrôles de clôture (C-5) : chantier terminé sur des lignes rattachées ouvertes, attente close sans décision
//       (à compléter) ; preuve seulement rapportée, autorisation « indéterminée » consignée (information) ;
//       commits de la branche (depuis origin/main) qui modifient SUIVI.md sans le registre (information, D5).
//    Tout est en lecture seule : aucun contrôle ne corrige le registre.
try {
  const lu = (f) => fs.readFileSync(path.join(root, f), 'utf8');
  const { chargerScripts, lireRegistre, lireAliasW } = await import('./cc-registre.mjs');
  const { Regroupement } = chargerScripts();
  const { lignes } = lireRegistre(lu('control-center/data/registry.csv'));
  const workstreams = lireAliasW(lu('control-center/app.js'));
  const { nonRattachees } = Regroupement.regrouper(lignes, workstreams);
  if (nonRattachees.length) rapport.autres.push('registre : ' + nonRattachees.length + ' ligne(s) sans groupe dans l’onglet Avancement (« Non rattachées ») : ' + nonRattachees.join(', ') + ' ; leur donner un chantier ou une dépendance');
  const anomalies = Regroupement.analyser(lignes, workstreams);
  for (const a of anomalies.filter((x) => x.gravite === 'erreur')) rapport.autres.push('registre, ' + a.code + (a.id ? ' (' + a.id + ')' : '') + ' : ' + a.detail);
  const parCode = (g) => {
    const m = {};
    for (const a of anomalies.filter((x) => x.gravite === g)) (m[a.code] = m[a.code] || []).push(a.id);
    return Object.entries(m).map(([c, ids]) => c + ' : ' + ids.length + ' (' + ids.join(', ') + ')');
  };
  for (const t of parCode('à compléter')) rapport.autres.push('registre, à compléter, ' + t);
  if (!COURT) for (const t of parCode('information')) rapport.autres.push('registre, information, ' + t);

  const ids = new Set(lignes.map((l) => l.id));
  const texteRegistre = lignes.map((l) => Object.values(l).join(' ')).join('\n');
  // ENV-07 à 09 et REC-07 à 09 sont des alias des lots ENV-A à ENV-D (décision du 17/12), pas des lignes.
  const alias = /^(ENV|REC)-0\d$/;
  const famille = /(?<![\w-])(?:CH|ATT|VER|ECH|DEC|ENV|OPT|AUD|CC|META|ARB)-[A-Z0-9]+(?:-[A-Z0-9]+)?(?![\w-])/g;
  const section = (texte, debut, fin) => (texte.split(debut)[1] || '').split(fin)[0];
  const suivi = lu('SUIVI.md');
  const s0 = section(suivi, /^## 0\./m, /^## 1\./m);
  const sources = [
    ['SUIVI.md §0', s0],
    ['SUIVI.md §4', section(suivi, /^## 4\./m, /^## 5\./m)],
    ['IDEES.md « Plan en cours »', fs.existsSync(path.join(root, 'IDEES.md')) ? section(lu('IDEES.md'), /^## Plan en cours/m, /^## /m) : ''],
  ];
  for (const [nom, texte] of sources) {
    if (!texte) { rapport.autres.push(nom + ' introuvable : écarts avec le registre non contrôlés'); continue; }
    const cites = [...new Set(texte.match(famille) || [])];
    const absents = cites.filter((id) => !/^DEC-\d{3}$/.test(id) && !ids.has(id) && !alias.test(id));
    if (absents.length) rapport.autres.push(nom + ' cite des identifiants absents du registre : ' + absents.join(', '));
    const oads = cites.filter((id) => /^DEC-\d{3}$/.test(id) && !texteRegistre.includes(id));
    if (oads.length) rapport.autres.push(nom + ' cite des décisions de l’OADS qu’aucune ligne du registre ne mentionne : ' + oads.join(', '));
  }
  const dernier = Number(git(['log', '-1', '--format=%ct', '--', 'SUIVI.md'], root)) || 0;
  if (s0 && dernier) {
    const annee = new Date(dernier * 1000).getFullYear();
    // titre de §0 (sa première ligne, après « ## 0. ») et sous-titres « ### » de la section
    const titres = s0.split('\n').filter((l, i) => i === 0 || /^### /.test(l)).join(' ');
    const dates = [...titres.matchAll(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/g)].map((m) => Date.UTC(Number(m[3] || annee), Number(m[2]) - 1, Number(m[1])) / 1000);
    if (dates.length) {
      const affichee = Math.max(...dates), jours = Math.floor((dernier - affichee) / 86400);
      if (jours >= 2) rapport.autres.push('SUIVI.md §0 se dit à jour au ' + new Date(affichee * 1000).toLocaleDateString('fr-FR', { timeZone: 'UTC' }) + ' mais le fichier a été commité le ' + new Date(dernier * 1000).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' }) + ' (' + jours + ' j) : mettre à jour la date des titres de §0');
    }
  }
  // d) D5 : SUIVI.md et le registre changent dans la même PR. Commits propres à la branche seulement (fusions exclues).
  let base = '';
  try { base = git(['merge-base', 'HEAD', 'origin/main'], root); } catch { base = ''; }
  if (base) {
    const seuls = git(['log', '--no-merges', '--format=%h', base + '..HEAD', '--', 'SUIVI.md'], root).split('\n').filter(Boolean)
      .filter((h) => !git(['show', '--name-only', '--format=', h], root).split('\n').includes('control-center/data/registry.csv'));
    if (seuls.length && !COURT) rapport.autres.push('registre, information, suivi-sans-registre : ' + seuls.length + ' commit(s) de la branche modifient SUIVI.md sans control-center/data/registry.csv (' + seuls.join(', ') + ') ; vérifier que le registre suit dans la même PR (D5)');
  } else if (!COURT) rapport.autres.push('registre, information : origin/main introuvable, contrôle SUIVI.md sans registre (D5) non fait');
} catch (e) { rapport.autres.push('contrôle SUIVI.md / registre impossible (' + e.message + ')'); }

// Restitution
rapport.reglages = [...rapport.reglages];
const total = Object.values(rapport).reduce((n, l) => n + l.length, 0);
const liensN = rapport.liens.length, reglN = rapport.reglages.length;
const modifN = rapport.worktrees.filter((l) => l.includes('non commité')).length;
if (COURT) {
  console.log(`Audit : ${liensN} lien(s) ou chemin(s) cassé(s), ${reglN} réglage(s) à revoir, ${modifN} worktree(s) avec modifications non commitées${total ? '' : ' (tout est en ordre)'}. Détail : node scripts/audit-projet.mjs`);
} else {
  const section = (titre, lignes, vide) => {
    console.log(`\n## ${titre}`);
    if (!lignes.length) console.log(`  OK${vide ? ' : ' + vide : ''}`);
    for (const l of lignes) console.log('  - ' + l);
  };
  console.log(`Audit du dépôt : ${docs.length} documents, ${tout.length} fichiers indexés.`);
  section('Liens et chemins cités dans la documentation', rapport.liens, 'aucun lien cassé');
  section('Réglages Claude (hooks, MCP, en-têtes)', rapport.reglages, 'réglages cohérents');
  section('Worktrees', rapport.worktrees, '');
  section('Branches et main', rapport.branches, '');
  section('Autres', rapport.autres, '');
  console.log(`\n${total} point(s) à regarder.`);
}
