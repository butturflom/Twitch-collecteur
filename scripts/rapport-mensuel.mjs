// Rapport mensuel d'un client, livré en PDF (+ HTML et CSV). Lit la base du client avec sa clé secrète, sans passer par le navigateur.
//   node scripts/rapport-mensuel.mjs clients/<nom> [jours=30] [--sans-pdf]
// Lit <dossier>/config.json (base) et <dossier>/roster.json (nom, chaînes ; au-delà de 30, seules les 30 premières entrent dans le
// rapport, qui le dit : la réunion de period_reach ne se recompose pas par lots). Écrit <dossier>/rapports/<AAAA-MM-JJ>/ :
// rapport.html, rapport.csv et rapport.pdf (Chrome ou Edge en mode sans fenêtre, s'il est installé).
// Mêmes chiffres que le rapport de roster du tableau de bord : period_reach (viewers actifs uniques, estimation HyperLogLog à ± 2,3 % en général, un peu plus entre 4 000 et 6 000), plus
// l'activité par chaîne (channel_history), la fidélité du chat (channel_stickiness), les alertes de rythme (channels_rhythm, mêmes
// seuils que app/src/lib/rhythm.ts), le chevauchement sur la durée (rollups quotidiens, même calcul que app/src/lib/overlap-days.ts)
// et les passages entre chaînes. Rien n'est inventé : pas de sponsors, de démographie ni de prédiction.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { argile, relief } from '../app/src/lib/argile.mjs';
import { avis, barre, chaine, chevauchement as blocChevauchement, composer, esc, feuille, kpi, lire as encadre, note, paginer, pastille, prive, rapport, section, tableau, TITRE_CHEVAUCHEMENT, trajet } from '../app/src/lib/rapport-papier.mjs';

const args = process.argv.slice(2);
const sansPdf = args.includes('--sans-pdf');
const [dossierArg, joursArg] = args.filter(a => !a.startsWith('--'));
if (!dossierArg) { console.error('Usage : node scripts/rapport-mensuel.mjs clients/<nom> [jours=30] [--sans-pdf]'); process.exit(1); }
const dossier = path.resolve(dossierArg);
const JOURS = Math.min(Math.max(parseInt(joursArg || '30', 10) || 30, 7), 90);

const lire = f => { try { return JSON.parse(fs.readFileSync(path.join(dossier, f), 'utf8')); } catch (e) { console.error(`Lecture de ${f} impossible : ${e.message}`); process.exit(1); } };
const cfg = lire('config.json');
const roster = lire('roster.json');
if (!cfg.supabaseUrl || /COLLE/i.test(cfg.supabaseUrl) || !cfg.supabaseSecretKey || /COLLE/i.test(cfg.supabaseSecretKey)) { console.error('config.json : renseigner supabaseUrl et supabaseSecretKey.'); process.exit(1); }
const toutes = [...new Set((roster.chaines || []).map(c => String(c).toLowerCase()))];
const chaines = toutes.slice(0, 30), laissees = toutes.slice(30);
if (!chaines.length) { console.error('roster.json : aucune chaîne.'); process.exit(1); }
const portee = laissees.length ? `${chaines.length} chaînes sur ${toutes.length}` : '';
const avertissement = portee ? `Ce rapport ne couvre pas tout le roster : il ne porte que sur ses ${chaines.length} premières chaînes (ordre de roster.json), sur ${toutes.length}, Net Reach compris, car le calcul sur plusieurs jours (period_reach) n'en lit pas davantage.` : '';
if (avertissement) console.warn(`Attention : ${avertissement} Non comptées : ${laissees.join(', ')}.`);

/* ---------- accès à la base ---------- */
const headers = { apikey: cfg.supabaseSecretKey, 'Content-Type': 'application/json' };
if (!cfg.supabaseSecretKey.startsWith('sb_')) headers.Authorization = 'Bearer ' + cfg.supabaseSecretKey; // ancienne clé service_role (JWT)
async function rpc(fn, body) {
  const r = await fetch(cfg.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/rpc/' + fn, { method: 'POST', headers, body: JSON.stringify(body) });
  const t = await r.text();
  if (!r.ok) throw new Error(`${fn} : ${r.status} ${t.slice(0, 160)}${/PGRST202|404/.test(t) ? ' (relancer schema.sql dans Supabase)' : ''}`);
  return JSON.parse(t);
}
async function lireTout(chemin) { // PostgREST rend au plus 1 000 lignes par réponse : on avance jusqu'à une réponse vide
  const lignes = [];
  for (let page = 0; page < 200; page++) {
    const r = await fetch(cfg.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/' + chemin + '&limit=1000&offset=' + lignes.length, { headers });
    const t = await r.text();
    if (!r.ok) throw new Error(`${chemin.split('?')[0]} : ${r.status} ${t.slice(0, 160)}`);
    const lot = JSON.parse(t);
    if (!lot.length) return lignes;
    lignes.push(...lot);
  }
  throw new Error(`${chemin.split('?')[0]} : trop de lignes à lire`);
}
async function enLots(items, taille, f) { // peu d'appels en parallèle : on ne charge pas la base du client
  const out = [];
  for (let i = 0; i < items.length; i += taille) out.push(...(await Promise.all(items.slice(i, i + taille).map(f))));
  return out;
}

/* ---------- dates (jour de Paris) ---------- */
const jourParis = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
const moins = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
const aujourdhui = jourParis();
const d0 = moins(aujourdhui, JOURS), d00 = moins(aujourdhui, 2 * JOURS); // période : [d0, aujourd'hui) ; précédente : [d00, d0)
const fmtJour = iso => new Date(iso + 'T12:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/* ---------- formats ---------- */
const DEF_HEURES = 'minutes où au moins un message a été écrit ; ce n’est pas la durée du live';
const num = n => Math.round(n).toLocaleString('fr-FR');
// pourcentage : copie du style « max1 » de pct (app/src/lib/format.ts, une décimale au plus, jamais « 100 % » s'il reste quelqu'un) : les garder alignés
const pct = x => {
  if (x == null || !isFinite(x)) return '—';
  const t = (x * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  return x < 1 && parseFloat(t.replace(',', '.')) >= 100 ? '> 99,9 %' : t + ' %';
};
// part en doublon sur des estimations (copie de estimatedDup, app/src/lib/format.ts : les garder alignés) : sous 3 %, aucun chiffre
const DUP_MARGIN = '± 3 points environ';
const estimatedDup = x => (x < 0.03 ? 'moins de 3 %' : '≈ ' + (x * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' %');
const evol = (cur, prev, ok) =>(!ok || !(prev > 0)) ? '—' : (cur >= prev ? '+' : '−') + Math.abs(Math.round((cur - prev) / prev * 100)) + ' %';

/* ---------- chevauchement sur la durée (copie de app/src/lib/overlap-days.ts : les garder alignés) ---------- */
const OVERLAP_MIN_ACTIVES = 20, OVERLAP_MIN_DAYS = 7, OVERLAP_PDF_PAIRS = 10;
const OVERLAP_FRAGILE_SHARED = 20; // sous cette médiane (arrondie) de viewers en commun par jour : paire « fragile », classée après les autres
function median(values) { // moyenne des deux valeurs du milieu quand leur nombre est pair
  const s = [...values].sort((x, y) => x - y), m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
const pairKey = (a, b) => (a < b ? `${a} ${b}` : `${b} ${a}`); // l'ordre a/b de la base n'est pas supposé
// Chat partagé probable (2.5.1) : copie de isSharedChatLikely (app/src/lib/overlap-days.ts). Avant le collecteur 1.6.18, les messages
// recopiés par le chat partagé de Twitch comptaient chez chaque chaîne : ces journées sont gardées dans les chiffres, mais signalées.
const SHARED_CHAT_FIXED_FROM = '2026-12-12'; // premier jour complet compté par le collecteur 1.6.18 ; à partir de là, rien n'est signalé
const SHARED_CHAT_LIKELY = 0.5, SHARED_CHAT_MIN_BASE = 10;
function isSharedChatLikely(r) {
  if (!(String(r.d) < SHARED_CHAT_FIXED_FROM) || r.a_only == null || r.b_only == null) return false;
  const n = Number(r.shared_viewers), ao = Number(r.a_only), bo = Number(r.b_only);
  if (!Number.isFinite(n) || !Number.isFinite(ao) || !Number.isFinite(bo)) return false;
  const base = Math.min(n + ao, n + bo);
  return base >= SHARED_CHAT_MIN_BASE && n / base > SHARED_CHAT_LIKELY;
}
function overlapDays(chans, actives, shared, minDays = OVERLAP_MIN_DAYS) {
  const list = [...new Set(chans)].sort();
  const inList = new Set(list);
  const byChan = new Map(list.map(c => [c, new Map()]));
  const allDays = new Set();
  for (const r of actives) {
    if (!inList.has(r.c)) continue;
    allDays.add(r.d);
    byChan.get(r.c).set(r.d, r.unique_chatters);
  }
  const dates = [...allDays].sort();
  const out = { days: dates.length, from: dates[0] ?? null, to: dates[dates.length - 1] ?? null, pairs: [], excluded: 0 };
  if (dates.length < minDays) return out;
  const common = new Map(shared.map(r => [`${r.d} ${pairKey(r.a, r.b)}`, r.shared_viewers]));
  const flagged = new Set(shared.filter(isSharedChatLikely).map(r => `${r.d} ${pairKey(r.a, r.b)}`));
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      const shares = [], counts = [];
      let sc = 0;
      for (const [d, na] of byChan.get(a)) {
        const nb = byChan.get(b).get(d);
        if (nb === undefined || na < OVERLAP_MIN_ACTIVES || nb < OVERLAP_MIN_ACTIVES) continue;
        const n = common.get(`${d} ${pairKey(a, b)}`) ?? 0; // la matrice ne garde que les paires avec au moins un commun
        counts.push(n);
        shares.push(n / Math.min(na, nb));
        if (flagged.has(`${d} ${pairKey(a, b)}`)) sc++;
      }
      if (!shares.length || shares.length < minDays) { out.excluded++; continue; }
      const typical = Math.round(median(counts));
      out.pairs.push({ a, b, median: median(shares), min: Math.min(...shares), max: Math.max(...shares), shared: typical, fragile: typical < OVERLAP_FRAGILE_SHARED, days: shares.length, sharedChat: sc });
    }
  out.pairs.sort((x, y) => Number(x.fragile) - Number(y.fragile) || y.median - x.median || y.shared - x.shared || x.a.localeCompare(y.a) || x.b.localeCompare(y.b));
  return out;
}
function barMax(shown) { // part qui fait la barre la plus longue du graphique ; null : pas de barres (une seule paire montrée, ou toutes à 0)
  const max = shown.length > 1 ? Math.max(...shown.map(p => p.median)) : 0;
  return max > 0 ? max : null;
}
const pl = n => (n > 1 ? 's' : '');
const overlapText = {
  definition: `Part en commun par jour : viewers actifs (au moins un message) de la plus petite des deux chaînes ce jour-là, vus aussi chez l'autre ; médiane des journées où les deux ont au moins ${OVERLAP_MIN_ACTIVES} viewers actifs. Journées terminées, heure de Paris. Les jours ne s'additionnent pas.`,
  notEnough: days => `${days} journée${pl(days)} agrégée${pl(days)} sur ${OVERLAP_MIN_DAYS} nécessaires.`,
  coverage: r => `${r.days} journée${pl(r.days)} agrégée${pl(r.days)} (${r.from} → ${r.to})`,
  excluded: n => `${n} paire${pl(n)} écartée${pl(n)} : moins de ${OVERLAP_MIN_DAYS} journées où les deux chaînes ont au moins ${OVERLAP_MIN_ACTIVES} viewers actifs.`,
  none: `Aucune paire n'a ${OVERLAP_MIN_DAYS} journées qui comptent.`,
  fragile: 'peu de viewers en commun, chiffre fragile',
  scale: (max, fragile) => `La barre la plus longue vaut ${max}.${fragile ? ' Barre en contour : chiffre fragile.' : ''}`,
  fragileRule: `« Chiffre fragile » : la médiane des viewers en commun par jour (arrondie) est sous ${OVERLAP_FRAGILE_SHARED}. Ces paires sont classées après les autres.`,
  cut: (pairs, max) => {
    const hidden = pairs.slice(max);
    if (!hidden.length) return '';
    const shown = pairs.length - hidden.length;
    const f = hidden.filter(p => p.fragile).length;
    return f
      ? `${shown} paires montrées sur ${pairs.length}. Non montrées : ${hidden.length}, dont ${f} fragile${pl(f)}${higher(pairs, max)} ; toutes sont dans le CSV.`
      : `Les ${shown} paires les plus fortes sur ${pairs.length} ; toutes sont dans le CSV.`;
  },
};
// copie de sharedChatText (app/src/lib/overlap-days.ts) : les garder alignés
const sharedChatText = {
  days: n => `dont ${n} journée${pl(n)} en chat partagé probable`,
  note: 'Avant le 12/12/2026, les chaînes en chat partagé (Twitch) sont surestimées : leurs messages recopiés comptaient chez chacune. Les journées probables (plus de 50 % en commun) sont signalées.',
};
function higher(pairs, max) { // une paire fragile non montrée a-t-elle une part plus élevée qu'une paire montrée ?
  const floor = Math.min(...pairs.slice(0, max).map(p => p.median));
  return pairs.slice(max).some(p => p.fragile && p.median > floor) ? ' (une part fragile peut dépasser une part montrée)' : '';
}

const NOTE_PASSAGES = 'Les passages sont un minimum : seules les 8 principales destinations de chaque chaîne sont comptées.'; // limite de channel_history (schema.sql)

/* ---------- fidélité du chat : groupe de référence (fonctions pures, sans réseau) ---------- */
// Même règle que l'écran (app/src/components/channel/sticky.tsx et app/src/lib/universe.ts : les garder alignés) :
//  1. la chaîne est comparée à ses 8 voisines de taille proche (taille = viewers actifs uniques sur 30 jours, period_reach), si au moins 5
//     d'entre elles ont 200 personnes-jours de viewers actifs sur la période ; les quartiles sont ceux de leurs scores (la chaîne elle-même n'y est pas) ;
//  2. sinon, aux quartiles de tout le réseau suivi (champ « net » de channel_stickiness : au moins 5 chaînes de 200 personnes-jours de viewers actifs) ;
//  3. sinon, pas de situation (le score seul est affiché).
// « quart haut » : score ≥ 3e quartile ; « quart bas » : score < 1er quartile ; « milieu » : entre les deux.
/* DEBUT-FONCTIONS-PURES */
const STICKY_MIN = 200; // personnes-jours de viewers actifs sur la période (somme des jours) en dessous desquels le score n'est pas donné (idem channel_stickiness)
const NET_MIN = 5; // chaînes nécessaires pour situer la fidélité (voisines éligibles, ou réseau)
const VOISINES = 8; // chaînes de taille voisine interrogées
const stickyScore = (leavers, actives) => (actives > 0 ? 100 * (1 - Math.min(1, (leavers || 0) / actives)) : null);
function bySize(reach, wanted) { // chaînes de la plus grande à la plus petite ; vide si aucune journée n'est agrégée
  if (!reach || !(reach.days > 0)) return [];
  const set = new Set(wanted);
  return (reach.chans || []).filter(x => set.has(x.c) && x.n > 0).sort((a, b) => b.n - a.n);
}
function peersOf(sized, c, k) { // les k chaînes les plus proches en taille (échelle logarithmique), sans c ; [] si c n'a pas de taille
  const me = sized.find(x => x.c === c);
  if (!me) return [];
  return sized.filter(x => x.c !== c).sort((a, b) => Math.abs(Math.log(a.n / me.n)) - Math.abs(Math.log(b.n / me.n))).slice(0, k);
}
function quartiles(values, min = NET_MIN) { // interpolation linéaire ; null s'il y a moins de min valeurs
  if (values.length < min) return null;
  const v = [...values].sort((a, b) => a - b);
  const at = p => { const i = (v.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return v[lo] + (v[hi] - v[lo]) * (i - lo); };
  return { q1: at(0.25), med: at(0.5), q3: at(0.75) };
}
// stats(c) rend { actives, leavers } (réponse de channel_stickiness) ou null. netReseau : le champ « net » de channel_stickiness.
// Rend { type: 'voisines' | 'reseau', n, q1, q3 } ou null.
function groupeReference(c, sized, nUnivers, stats, netReseau) {
  if (nUnivers >= NET_MIN + 1) { // l'écran ne cherche pas de voisines avec moins de 6 chaînes suivies
    const scores = peersOf(sized, c, VOISINES).flatMap(p => { const r = stats(p.c); return r && r.actives >= STICKY_MIN ? [stickyScore(r.leavers, r.actives)] : []; });
    const q = quartiles(scores, NET_MIN);
    if (q) return { type: 'voisines', n: scores.length, q1: q.q1, q3: q.q3 };
  }
  if (netReseau && netReseau.n >= NET_MIN && netReseau.q1 != null && netReseau.q3 != null) return { type: 'reseau', n: netReseau.n, q1: netReseau.q1, q3: netReseau.q3 };
  return null;
}
const classerFidelite = (score, g) => (score == null || !g ? '' : score >= g.q3 ? 'quart haut' : score < g.q1 ? 'quart bas' : 'milieu');
const texteReference = g => !g ? 'trop peu de chaînes pour situer' : g.type === 'voisines' ? `comparée à ${g.n} chaînes de taille voisine` : `comparée à l'ensemble du réseau suivi (${g.n} chaînes), faute de voisines comparables`;
/* FIN-FONCTIONS-PURES */

/* ---------- collecte ---------- */
console.log(`Client « ${roster.nom || path.basename(dossier)} » : ${chaines.length} chaîne(s), ${JOURS} jours (du ${d0} au ${moins(aujourdhui, 1)}).`);
const reach = await rpc('period_reach', { chans: chaines, days: JOURS });
const rythme = await rpc('channels_rhythm', { days: 28 }).catch(() => []);
const det = await enLots(chaines, 5, async c => {
  const [h, s] = await Promise.all([rpc('channel_history', { ch: c, days: 2 * JOURS }), rpc('channel_stickiness', { ch: c, days: JOURS }).catch(() => null)]);
  return { c, h, s };
});

// Voisines de taille proche, comme à l'écran : parmi toutes les chaînes suivies de la base (table channels) plus le roster.
// period_reach ne lit que 30 chaînes par appel (schema.sql) : on interroge par lots de 30, 2 à la fois, pour que toutes soient classées
// par taille (même découpage que app/src/lib/reach.ts : les garder alignés). Un lot en échec : aucun classement, pas un classement partiel.
// Les tailles sont celles des 30 derniers jours (comme l'écran), quelle que soit la durée du rapport.
let univers = chaines, suivies = chaines;
try {
  suivies = (await lireTout('channels?select=c&order=added.asc')).map(r => String(r.c).toLowerCase());
  univers = [...new Set([...chaines, ...suivies])];
}
catch (e) { console.warn(`Liste des chaînes suivies illisible (${e.message}) : voisines cherchées dans le roster seul.`); }
let tailles = [], taillesIllisibles = '';
if (univers.length >= NET_MIN + 1) {
  const lots = []; for (let i = 0; i < univers.length; i += 30) lots.push(univers.slice(i, i + 30));
  try {
    const rs = await enLots(lots, 2, l => rpc('period_reach', { chans: l, days: 30 }));
    tailles = bySize({ days: Math.max(0, ...rs.map(r => r.days || 0)), chans: rs.flatMap(r => r.chans || []) }, univers);
  } catch (e) {
    taillesIllisibles = 'Les tailles des chaînes n’ont pas pu être lues en entier : aucune fidélité n’est comparée aux chaînes de taille voisine.';
    console.warn(`${taillesIllisibles} (${e.message})`);
  }
}
const statsDe = new Map(det.map(({ c, s }) => [c, s]));
const voisinesVues = new Set(chaines.flatMap(c => peersOf(tailles, c, VOISINES).map(p => p.c)).filter(c => !statsDe.has(c)));
if (voisinesVues.size) await enLots([...voisinesVues], 5, async c => { statsDe.set(c, await rpc('channel_stickiness', { ch: c, days: JOURS }).catch(() => null)); });

// null : roster d'une seule chaîne, pas de paire
let chevauchement = null;
if (chaines.length >= 2) {
  const liste = 'in.(' + chaines.map(encodeURIComponent).join(',') + ')', fenetre = `d=gte.${d0}&d=lt.${aujourdhui}`;
  const actifsJour = await lireTout(`daily_streamer_rollup?select=d,c,unique_chatters&c=${liste}&${fenetre}&order=d.asc,c.asc`);
  const communsJour = await lireTout(`daily_overlap_matrix?select=d,a,b,shared_viewers,a_only,b_only&a=${liste}&b=${liste}&${fenetre}&order=d.asc,a.asc,b.asc`);
  chevauchement = overlapDays(chaines, actifsJour, communsJour);
}

const nParChaine = new Map((reach.chans || []).map(x => [x.c, x.n]));
const net = reach.net || 0;
const brut = [...nParChaine.values()].reduce((a, b) => a + b, 0);
const cannibal = brut ? 1 - net / brut : 0;
const joursCouverts = reach.days || 0;

const lignes = det.map(({ c, h, s }) => {
  const jours = (h.days || []).filter(d => d.d < aujourdhui);
  const cur = jours.filter(d => d.d >= d0), prev = jours.filter(d => d.d >= d00 && d.d < d0);
  const enLive = a => a.filter(d => d.avg > 0);
  const moy = a => (a.length ? a.reduce((x, d) => x + d.avg, 0) / a.length : 0);
  const msgs = a => a.reduce((x, d) => x + d.msgs, 0);
  const actifs = s?.actives || 0;
  const score = actifs >= STICKY_MIN ? stickyScore(s.leavers, actifs) : null;
  const groupe = score == null ? null : groupeReference(c, tailles, univers.length, x => statsDe.get(x) ?? null, s?.net);
  const lecture = classerFidelite(score, groupe);
  return {
    c, uniques: nParChaine.has(c) ? nParChaine.get(c) : null, pic: Math.max(0, ...cur.map(d => d.peak || 0)),
    avg: moy(enLive(cur)), avgPrev: moy(enLive(prev)), msgs: msgs(cur), msgsPrev: msgs(prev),
    heures: cur.reduce((x, d) => x + (d.mins || 0), 0) / 60, nCur: cur.length, nPrev: prev.length,
    score, lecture, groupe, out: h.out || [],
  };
}).sort((a, b) => (b.uniques ?? 0) - (a.uniques ?? 0)); // une chaîne sans esquisse passe après les autres

const dansRoster = new Set(chaines);
const rythmeRoster = (Array.isArray(rythme) ? rythme : []).filter(r => dansRoster.has(r.c)).map(r => {
  if (!(r.base >= 30) || r.nr < 2) return null; // mêmes règles que rhythmOf (app/src/lib/rhythm.ts)
  const rel = (r.recent - r.base) / r.base, se = r.sd / Math.sqrt(r.nr);
  const z = se > 0 ? (r.recent - r.base) / se : Math.sign(rel) * Infinity;
  return Math.abs(rel) < 0.15 || Math.abs(z) < 2 ? null : { c: r.c, up: rel > 0, rel, recent: r.recent, base: r.base };
}).filter(Boolean).sort((a, b) => Math.abs(b.rel) - Math.abs(a.rel));

const paires = new Map(); let versAilleurs = new Map();
for (const l of lignes) for (const o of l.out) {
  if (o.c === l.c) continue;
  if (dansRoster.has(o.c)) { const k = `${l.c} → ${o.c}`; paires.set(k, (paires.get(k) || 0) + o.n); }
  else versAilleurs.set(o.c, (versAilleurs.get(o.c) || 0) + o.n);
}
const topPaires = [...paires].sort((a, b) => b[1] - a[1]).slice(0, 10);
const topAilleurs = [...versAilleurs].sort((a, b) => b[1] - a[1]).slice(0, 8);

/* ---------- HTML ---------- */
// Style, morceaux et mise en pages : app/src/lib/rapport-papier.mjs, commun aux rapports de l'application. Polices et illustrations du
// thème clair sont lues dans app/src/assets et écrites dans le fichier : il s'ouvre et s'imprime sans réseau.
const ASSETS = new URL('../app/src/assets/', import.meta.url);
const donnees = (f, type) => `data:${type};base64,${fs.readFileSync(new URL(f, ASSETS)).toString('base64')}`;
const rendu = nom => donnees(`playful/clair/${nom}.webp`, 'image/webp');
const police = (nom, graisses, f) => `@font-face { font-family: "${nom}"; font-weight: ${graisses}; src: url("${donnees(`fonts/${f}.woff2`, 'font/woff2')}") format("woff2"); }`;
const POLICES = [police('Bricolage Grotesque', '700 800', 'bricolage-grotesque-latin'), police('Manrope', '500 800', 'manrope-latin')].join('\n');
const IMAGES = { logo: donnees('playful/logo.webp', 'image/webp'), ...Object.fromEntries(['scene', 'beans', 'somme', 'double', 'chrono', 'coeur'].map(n => [n, rendu(n)])) };

// couleurs des planètes : celles de l'écran sans filtre de langue (PAL et colorOf, app/src/legacy/legacy.js), par rang dans la liste suivie
const PAL = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#0ca30c', '#9085e9', '#e66767'], AUTRE = '#8a8a93';
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const qui = c => ({ nom: c, couleur: rgb(PAL[suivies.indexOf(c)] ?? AUTRE), relief: relief(c) });

const titre = roster.nom || path.basename(dossier);
const est = '≈ ';
const maxU = Math.max(1, ...lignes.map(l => l.uniques ?? 0));
const court = joursCouverts < 7;
const pastilleEvol = (cur, prev, ok) => {
  const t = evol(cur, prev, ok);
  return t === '—' ? '<small>pas comparé</small>' : `<small>${pastille(t, /^[+−]0 /.test(t) ? '' : t[0] === '+' ? 'hausse' : 'alerte')}</small>`;
};

// une ligne par groupe de comparaison : « comparée à 8 chaînes de taille voisine : orbitale, perseide… »
const groupes = new Map();
for (const l of lignes) if (l.score != null) { const t = texteReference(l.groupe); groupes.set(t, [...(groupes.get(t) || []), l.c]); }
const groupesFidelite = [...groupes].map(([t, cs]) => `${t[0].toUpperCase()}${t.slice(1)} : ${cs.join(', ')}.`).join(' ');

const blocDetail = tableau('Détail par chaîne',
  `L'évolution, en pastille, compare aux ${JOURS} jours d'avant ; elle s'affiche seulement si cette période précédente est assez couverte.`,
  [['Chaîne', 18, 'g'], ['Viewers actifs<br>uniques (≈)', 20], ['Viewers moy.<br>(moy. des jours)', 16, 'ligne'], ['Pic', 9], ['Messages', 13], ['Heures avec<br>messages', 12.5], ['Fidélité<br>sur 100', 11.5, 'fort']],
  lignes.map(l => {
    const ok = l.nPrev >= Math.max(3, Math.floor(JOURS / 2));
    return [
      chaine(qui(l.c)), l.uniques == null ? '—' : barre(l.uniques / maxU, est + num(l.uniques)),
      num(l.avg) + pastilleEvol(l.avg, l.avgPrev, ok), num(l.pic), num(l.msgs) + pastilleEvol(l.msgs, l.msgsPrev, ok), num(l.heures),
      l.score == null ? '—' : Math.round(l.score) + (l.lecture ? `<small>${l.lecture}</small>` : ''),
    ];
  }));

const defs = []; // définitions du chevauchement, seulement si la section montre des paires
function sectionChevauchement() {
  const o = chevauchement;
  if (!o) return '';
  if (o.days < OVERLAP_MIN_DAYS) return section(TITRE_CHEVAUCHEMENT, note(esc(`Sur ${JOURS} jours. ${overlapText.notEnough(o.days)}`)));
  defs.push(['Part en commun par jour', esc(`${overlapText.definition.replace(/^.*? : v/, 'V')} « En commun par jour » : médiane du nombre de viewers en commun.`)]);
  if (o.pairs.some(p => p.fragile)) defs.push(['Paires fragiles', esc(overlapText.fragileRule)]);
  if (o.pairs.some(p => p.sharedChat)) defs.push(['Chat partagé', esc(sharedChatText.note)]);
  const fenetre = `Sur ${JOURS} jours : ${overlapText.coverage(o)}`, vues = o.pairs.slice(0, OVERLAP_PDF_PAIRS);
  const notes = [o.pairs.length > vues.length ? overlapText.cut(o.pairs, OVERLAP_PDF_PAIRS) : '', o.excluded ? overlapText.excluded(o.excluded) : ''].filter(Boolean);
  if (!vues.length) return section(TITRE_CHEVAUCHEMENT, [`${fenetre}.`, overlapText.none, ...notes].map(t => note(esc(t))).join(''));
  return blocChevauchement({ fenetre, vues, max: barMax(vues), T: overlapText, chatPartage: sharedChatText.days, qui, num, pct, notes });
}

const blocRythme = rythmeRoster.length
  ? tableau('Rythme récent', "Viewers actifs par jour. Une chaîne apparaît seulement si l'écart dépasse 15 % et sort de ses variations habituelles (au moins 14 journées agrégées).",
    [['Chaîne', 34, 'g'], ['7 derniers jours', 22, 'fort'], ["Jours d'avant", 22], ['Écart', 22]],
    rythmeRoster.map(r => [chaine(qui(r.c)), num(r.recent), num(r.base), pastille(`${r.up ? '↑ décolle' : '↓ ralentit'} ${(r.rel > 0 ? '+' : '−') + Math.abs(Math.round(r.rel * 100))} %`, r.up ? 'hausse' : 'alerte')]))
  : section('Rythme récent', note('Aucune chaîne du roster ne sort nettement de son rythme habituel (ou moins de 14 journées agrégées).'));

const ailleurs = topAilleurs.length ? note(`<b>Vers des chaînes hors ${portee ? `des ${chaines.length} chaînes de ce rapport` : 'du roster'}</b> (les mieux suivies) : ${topAilleurs.map(([c, n]) => `${esc(c)} (${num(n)})`).join(', ')}.`) : '';
const blocPassages = topPaires.length
  ? tableau('Où vont les viewers', '', [["Passage d'une chaîne à l'autre", 70, 'g'], ['Passages', 30, 'fort']], topPaires.map(([k, n]) => [trajet(...k.split(' → ').map(qui)), num(n)]), ailleurs)
  : section('Où vont les viewers', note('Aucun passage mesuré entre chaînes du roster sur la période.') + ailleurs);

const blocs = [
  avertissement && avis(`${avertissement} Non comptées : ${laissees.join(', ')}.`),
  court && avis(`Données encore courtes : ${joursCouverts} journée${pl(joursCouverts)} agrégée${pl(joursCouverts)} sur ${JOURS}. Les chiffres de viewers actifs uniques ne couvrent que ce qui a été collecté ; ne pas les lire comme un mois complet.`),
  taillesIllisibles && avis(taillesIllisibles),
  blocDetail, sectionChevauchement(), blocRythme, blocPassages,
  encadre('Comment lire ce rapport', [
    ['Net Reach', 'Chaque viewer actif est compté une seule fois, quel que soit le nombre de chaînes du roster où il a écrit.'],
    ['Cannibalisation', "Part de l'audience brute en doublon (1 − Net Reach ÷ audience brute). Plus elle est basse, plus les chaînes se complètent."],
    ['Des estimations', 'Net Reach, audience brute et cannibalisation sont estimés (HyperLogLog, erreur type 2,3 % en général, un peu plus entre 4 000 et 6 000, la cannibalisation à ± 3 points environ), sans conserver aucun pseudo. « — » dans la colonne des viewers actifs uniques : aucune estimation pour cette chaîne.'],
    ['Viewers moy. (moyenne des jours)', 'Moyenne des viewers moyens des jours où la chaîne était en live ; un jour court pèse autant qu’un long.'],
    ['Heures avec messages', `${DEF_HEURES[0].toUpperCase()}${DEF_HEURES.slice(1)}.`],
    ['Fidélité', `Score sur 100 : part des personnes-jours de viewers actifs qui ne partent pas écrire chez une autre chaîne suivie dans les 3 h (une personne qui écrit 3 jours compte 3 fois). Elle décrit le comportement du chat, pas la cause d'un départ. Journées avant le 27/11 : score approximatif. « — » : moins de ${STICKY_MIN} personnes-jours de viewers actifs.`],
    ['Fidélité : à quoi elle est comparée', `« Quart haut » ou « quart bas » la situe parmi des chaînes suivies de taille voisine (les ${VOISINES} les plus proches en viewers actifs uniques sur 30 jours, si au moins ${NET_MIN} ont ${STICKY_MIN} personnes-jours de viewers actifs sur la période), sinon parmi l'ensemble du réseau suivi. Comparer des chaînes de tailles différentes reste approximatif. ${esc(groupesFidelite)}`],
    ...defs,
    ['Passage', `Un viewer actif qui écrit chez une autre chaîne suivie moins de 3 h après avoir écrit sur la première. C'est un mouvement observé, pas une cause. ${esc(NOTE_PASSAGES)}`],
  ]),
  encadre('Ce que ce rapport ne mesure pas', [
    ['Les spectateurs silencieux', 'Les viewers actifs sont les personnes qui ont écrit au moins un message : les autres ne sont pas visibles.'],
    ["Ce qui n'est pas collecté", 'Ni revenus, ni sponsors, ni démographie, ni indicateur de brand safety, ni prédiction.'],
  ], prive(fmtJour(aujourdhui))),
];

const corps = rapport({
  titre: "Rapport mensuel d'audience",
  sous: `${titre}${roster.description ? ` · ${roster.description}` : ''}`,
  puces: [`${d0} → ${moins(aujourdhui, 1)}`, portee || `${chaines.length} chaîne${pl(chaines.length)}`],
  court: `Rapport mensuel · ${titre}`, date: fmtJour(aujourdhui), illustration: ['scene'],
  chiffres: [
    kpi('beans', 'Net Reach', est + num(net), 'viewers actifs uniques' + (portee ? ` · ${portee}` : '')),
    kpi('somme', 'Audience brute', est + num(brut), 'somme des chaînes'),
    kpi('double', 'Cannibalisation', brut ? estimatedDup(cannibal) : '—', `audience en doublon · ${DUP_MARGIN}`),
    kpi('chrono', 'Jours couverts', num(joursCouverts), `sur ${JOURS} demandés`),
  ],
  blocs, images: IMAGES,
});

// La page se range en pages à son chargement, d'un seul trait : Chrome sans fenêtre imprime juste après.
const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Rapport ${esc(titre)}</title><style>${feuille(POLICES)}</style></head><body>${corps}${[0, 1, 2].map(i => `<img class="forme" src="${rendu(`planete-corps${i}`)}" alt="" hidden>`).join('')}
<script>
${argile}
${paginer}
${composer}
addEventListener('load', () => composer(document, [...document.querySelectorAll('.forme')], argile));
</script></body></html>`;

/* ---------- CSV (Excel en français : « ; », virgule décimale, BOM) ---------- */
const cell = v => { const s = typeof v === 'number' ? String(Math.round(v * 10) / 10).replace('.', ',') : String(v); return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const lignesCsv = [
  ['Client', titre], ['Période', `${d0} au ${moins(aujourdhui, 1)}`], ['Jours agrégés', joursCouverts], ['Méthode', 'Viewers actifs uniques : estimation HyperLogLog, erreur type 2,3 % en général, un peu plus entre 4 000 et 6 000'],
  ...(avertissement ? [['Attention', avertissement], ['Chaînes non comptées', laissees.join(', ')]] : []),
  ...(taillesIllisibles ? [['Attention', taillesIllisibles]] : []),
  [portee ? `Net Reach estimé, ${portee}` : 'Net Reach estimé', net], ['Audience brute estimée', brut], [`Cannibalisation (%), ${DUP_MARGIN}`, !brut ? '' : cannibal < 0.03 ? estimatedDup(cannibal) : Math.round(cannibal * 1000) / 10], ['Heures avec messages', DEF_HEURES], [],
  ['Chaîne', 'Viewers actifs uniques estimés', 'Viewers moyens (moyenne des jours)', 'Évolution viewers (%)', 'Pic', 'Messages', 'Évolution messages (%)', 'Heures avec messages', 'Fidélité (/100)', 'Fidélité : situation', 'Fidélité : groupe de référence'],
  ...lignes.map(l => {
    const ok = l.nPrev >= Math.max(3, Math.floor(JOURS / 2));
    const e = (c, p) => (ok && p > 0 ? Math.round((c - p) / p * 100) : '');
    return [l.c, l.uniques ?? '', l.avg, e(l.avg, l.avgPrev), l.pic, l.msgs, e(l.msgs, l.msgsPrev), l.heures, l.score == null ? '' : l.score, l.lecture, l.score == null ? '' : texteReference(l.groupe)];
  }),
  [], ['Repère', NOTE_PASSAGES], ['Passage', 'Nombre'], ...topPaires.map(([k, n]) => [k, n]),
];
if (chevauchement) {
  const o = chevauchement, p1 = x => Math.round(x * 1000) / 10;
  lignesCsv.push([], ['Chevauchement sur la durée', `Sur ${JOURS} jours`]);
  if (o.days < OVERLAP_MIN_DAYS) lignesCsv.push([overlapText.notEnough(o.days)]);
  else {
    lignesCsv.push(['Journées couvertes', overlapText.coverage(o)], ['Méthode', overlapText.definition]);
    if (o.pairs.some(p => p.fragile)) lignesCsv.push(['Repère', overlapText.fragileRule]);
    if (o.pairs.some(p => p.sharedChat)) lignesCsv.push(['Repère', sharedChatText.note]);
    if (o.excluded) lignesCsv.push([overlapText.excluded(o.excluded)]);
    if (o.pairs.length) lignesCsv.push(
      ['Chaîne A', 'Chaîne B', 'Part en commun par jour, médiane (%)', 'Journées', 'Minimum (%)', 'Maximum (%)', 'Viewers en commun par jour, médiane', 'Repère'],
      ...o.pairs.map(p => [p.a, p.b, p1(p.median), p.days, p1(p.min), p1(p.max), p.shared, [p.fragile ? overlapText.fragile : '', p.sharedChat ? sharedChatText.days(p.sharedChat) : ''].filter(Boolean).join(' ; ')]));
    else lignesCsv.push([overlapText.none]);
  }
}
const csv = '\uFEFF' + lignesCsv.map(r => r.map(cell).join(';')).join('\r\n');

/* ---------- écriture ---------- */
const sortie = path.join(dossier, 'rapports', moins(aujourdhui, 0));
fs.mkdirSync(sortie, { recursive: true });
const fHtml = path.join(sortie, 'rapport.html');
fs.writeFileSync(fHtml, html);
fs.writeFileSync(path.join(sortie, 'rapport.csv'), csv);
console.log(`Écrit : ${fHtml} et rapport.csv`);

if (!sansPdf) {
  const candidats = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  const chrome = candidats.find(p => fs.existsSync(p));
  if (!chrome) console.log('Chrome ou Edge introuvable : ouvre rapport.html et imprime en PDF (ou définis CHROME_PATH).');
  else {
    const pdf = path.join(sortie, 'rapport.pdf');
    try {
      execFileSync(chrome, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${pdf}`, 'file:///' + fHtml.replace(/\\/g, '/')], { stdio: 'ignore', timeout: 60000 });
      console.log(`Écrit : ${pdf}`);
    } catch (e) { console.log('PDF non produit (' + e.message.split('\n')[0] + ') : imprime rapport.html depuis le navigateur.'); }
  }
}
