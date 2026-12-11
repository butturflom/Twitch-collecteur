// Test des envois retenus du collecteur (1.6.19, IO-2). Node 22, sans dépendance, lecture seule.
// Le collecteur se lance dès qu'on l'importe (verrou, config, connexion) : ce test ne l'importe pas. Il lit le bloc marqué
// « // <envois-retenus> … // </envois-retenus> » (seal et ses minuteurs) et les fonctions du tampon (emptyBuf, mergeBuf,
// bufToPayload, payloadToBuf…) dans les deux copies (racine et Docker), vérifie qu'ils sont identiques, les évalue à part avec
// une horloge simulée, puis rejoue deux heures de chat : envois toutes les 30 s, présences qui se répètent, périodes d'écoute,
// clips relevés toutes les 15 min, un arrêt brutal avec rechargement de en-attente.json.
// Il vérifie : rythme des tables retenues, aucune donnée perdue ni comptée deux fois (somme des n, f et l comme les agrège la
// base), lots scellés jamais modifiés, arrêt propre (force) qui envoie tout. Il estime enfin la baisse des lignes envoyées.
// Usage : node scripts/test-envois-retenus.mjs     Code de sortie : 0 si tout passe, 1 sinon.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const COPIES = ['collecteur.mjs', 'collecteur/collecteur.mjs'];
let echecs = 0, reussis = 0;
function verifier(nom, ok, detail = '') {
  if (ok) { reussis++; console.log('  ok    ' + nom); }
  else { echecs++; console.log('  ÉCHEC ' + nom + (detail ? ' — ' + detail : '')); }
}
const lire = rel => fs.readFileSync(path.join(racine, rel), 'utf8').replace(/\r\n/g, '\n');
function extraire(src, debut, fin, rel) {
  const i = src.indexOf(debut), j = i < 0 ? -1 : src.indexOf(fin, i + debut.length);
  if (i < 0 || j < 0) throw new Error(`${rel} : « ${debut} » introuvable`);
  return src.slice(i, j + fin.length);
}

console.log('1. Les deux copies du collecteur');
const MORCEAUX = {
  bloc: ['// <envois-retenus>', '// </envois-retenus>'],
  emptyBuf: ['function emptyBuf() {', '}\n'],
  inc: ['const inc = ', ';\n'],
  mergeBuf: ['function mergeBuf(into, b) {', '\n}\n'],
  bufToPayload: ['function bufToPayload(b) {', '\n}\n'],
  payloadToBuf: ['function payloadToBuf(p) {', '\n}\n'],
  bufEmpty: ['const bufEmpty = ', ';\n'],
};
// Lignes de onChat et de noteListening que la simulation recopie : elles doivent rester celles du collecteur.
const LIGNES_RECOPIEES = [
  "const mt = Math.floor(t / MIN) * MIN;",
  "let p = buf.presence.get(k); if (!p) buf.presence.set(k, p = { u, c, d, g, f: mt, l: mt, n: 0 });",
  "p.l = mt; p.n++;",
  "const p = ecoute[c] ||= { s: now, e: now }; p.e = now;",
  "buf.ecoute.set(c + '|' + p.s, { c, s: p.s, e: now });",
];
const sources = Object.fromEntries(COPIES.map(rel => [rel, lire(rel)]));
const extraits = {};
for (const rel of COPIES) {
  extraits[rel] = {};
  for (const [nom, [debut, fin]] of Object.entries(MORCEAUX)) extraits[rel][nom] = extraire(sources[rel], debut, fin, rel);
}
for (const nom of Object.keys(MORCEAUX))
  verifier(`${nom} identique dans les deux copies`, extraits[COPIES[0]][nom] === extraits[COPIES[1]][nom]);
for (const rel of COPIES) {
  const src = sources[rel];
  verifier(`${rel} : lignes de présence et d'écoute recopiées par le test toujours présentes`, LIGNES_RECOPIEES.every(l => src.includes(l)),
    LIGNES_RECOPIEES.filter(l => !src.includes(l)).join(' | '));
  verifier(`${rel} : une seule fonction seal, dans le bloc`, src.split('function seal(').length === 2 && extraits[rel].bloc.includes('function seal('));
  verifier(`${rel} : l'arrêt envoie tout (seal(true))`, src.includes('seal(true); savePending(); await sendInflight(8000);'));
  verifier(`${rel} : l'ancien minuteur des mots a disparu`, !/WORDS_MS|lastWords/.test(src));
}
const FLUSH_MS = +(/^const FLUSH_MS = (\d+)/m.exec(sources[COPIES[0]]) || [])[1];
const MIN = +(/^const MIN = (\d+)/m.exec(sources[COPIES[0]]) || [])[1];
verifier('FLUSH_MS et MIN lus dans le collecteur', FLUSH_MS === 30000 && MIN === 60000, `FLUSH_MS ${FLUSH_MS}, MIN ${MIN}`);

// Une « instance » du collecteur réduite au tampon : son propre buf, inflight et ses minuteurs, sur une horloge simulée.
const E = extraits[COPIES[0]];
const corps = [E.emptyBuf, E.inc, E.mergeBuf, E.bufToPayload, E.payloadToBuf, E.bufEmpty,
  'let buf = emptyBuf(), inflight = null; const ecoute = {};', E.bloc, `
function chat(u, c, d, g, t) { // presence et words, comme onChat
  const k = u + '|' + c + '|' + d + '|' + g;
  ${LIGNES_RECOPIEES[0]}
  ${LIGNES_RECOPIEES[1]}
  ${LIGNES_RECOPIEES[2]}
  const wk = c + '|' + d; let W = buf.words.get(wk);
  if (!W) buf.words.set(wk, W = { c, d, w: {}, e: {}, moods: { rire: 0, hype: 0, negatif: 0, question: 0 }, k: {}, n: 0 });
  W.n++; inc(W.w, 'salut');
}
function ecouter(c, now) { // noteListening, une chaîne qui répond
  ${LIGNES_RECOPIEES[3]}
  ${LIGNES_RECOPIEES[4]}
}
return {
  chat, ecouter, seal,
  get buf() { return buf; }, get enCours() { return !!inflight; }, vide: () => bufEmpty(buf),
  prendre() { const x = inflight; inflight = null; return x; }, // envoi réussi
  sauver() { return JSON.stringify({ v: 2, inflight, buf: { ...bufToPayload(buf), trackedInc: buf.trackedInc } }); }, // savePending
  recharger(s) { const j = JSON.parse(s); inflight = j.inflight || null; mergeBuf(buf, payloadToBuf(j.buf || {})); }, // loadPending
};`].join('\n');
let horloge = 0, numLot = 0;
const fauxDate = { now: () => horloge };
const fauxCrypto = { randomUUID: () => 'lot-' + (++numLot) };
const nouvelleInstance = () => new Function('MIN', 'FLUSH_MS', 'Date', 'crypto', corps)(MIN, FLUSH_MS, fauxDate, fauxCrypto);

// Générateur pseudo-aléatoire à graine : le scénario est le même à chaque lancement.
function graine(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Scénario : 1 000 personnes, un message toutes les 2 min en moyenne (loi exponentielle), 2 h, une chaîne, un jeu, un jour.
const T0 = Date.UTC(2026, 11, 11, 9, 0, 0), DUREE = 2 * 3600000, GENS = 1000, MOYENNE = 120000;
const C = 'chaine', D = '2026-12-11', G = 'jeu';
const alea = graine(42), messages = [];
for (let i = 0; i < GENS; i++) {
  let t = T0 + -Math.log(1 - alea()) * MOYENNE;
  while (t < T0 + DUREE) { messages.push({ t: Math.floor(t), u: 'u' + i }); t += -Math.log(1 - alea()) * MOYENNE; }
}
messages.sort((a, b) => a.t - b.t);
// Vérité : ce que la base devrait contenir à la fin (f = min, l = max à la minute, n = nombre de messages).
const verite = new Map();
for (const m of messages) {
  const k = m.u + '|' + C + '|' + D + '|' + G, mt = Math.floor(m.t / MIN) * MIN, o = verite.get(k);
  if (!o) verite.set(k, { f: mt, l: mt, n: 1 }); else { o.f = Math.min(o.f, mt); o.l = Math.max(o.l, mt); o.n++; }
}

// Base simulée : applique chaque lot une seule fois par identifiant (ingested_batches), avec les règles de ingest (schema.sql).
function nouvelleBase() {
  return { ids: new Set(), presence: new Map(), mots: 0, ecoute: new Map(), clips: new Map(), lignes: { presence: 0, ecoute: 0, clips: 0, words: 0 } };
}
function appliquer(base, lot) {
  if (base.ids.has(lot.id)) return; base.ids.add(lot.id);
  const p = lot.payload;
  for (const x of p.presence) { base.lignes.presence++; const k = x.u + '|' + x.c + '|' + x.d + '|' + x.g, o = base.presence.get(k);
    if (!o) base.presence.set(k, { f: x.f, l: x.l, n: x.n }); else { o.f = Math.min(o.f, x.f); o.l = Math.max(o.l, x.l); o.n += x.n; } }
  for (const x of p.words) { base.lignes.words++; base.mots += x.n; }
  for (const x of p.ecoute) { base.lignes.ecoute++; const k = x.c + '|' + x.s, o = base.ecoute.get(k); if (!o || x.e > o.e) base.ecoute.set(k, { s: x.s, e: x.e }); }
  for (const x of p.clips) { base.lignes.clips++; const o = base.clips.get(x.id); if (!o || x.v > o.v) base.clips.set(x.id, { v: x.v }); }
}

// Déroulé : envois à +7 s de chaque demi-minute (± 200 ms), écoute à +19 s, clips toutes les 15 min. options.forcer : chaque envoi en
// seal(true), soit le comportement d'avant pour les présences, les clips et l'écoute. options.panne : instant d'un arrêt brutal.
function derouler({ forcer = false, panne = null, panneAvecLotPerdu = false } = {}) {
  horloge = T0; numLot = 0;
  let inst = nouvelleInstance();
  const base = nouvelleBase(), envois = [], instantanes = [];
  const evts = messages.map(m => ({ t: m.t, q: 1, m }));
  const gigue = graine(7); // le minuteur de 30 s tombe à ± 200 ms près
  for (let t = T0 + 7000; t < T0 + DUREE; t += FLUSH_MS) evts.push({ t: t + Math.round((gigue() - 0.5) * 400), q: 3, f: true });
  for (let t = T0 + 19000; t < T0 + DUREE; t += 30000) evts.push({ t, q: 2, e: true });
  for (let t = T0 + 60000, n = 0; t < T0 + DUREE; t += 15 * MIN, n++) evts.push({ t, q: 2, clips: n });
  if (panne) evts.push({ t: panne, q: 4, panne: true });
  evts.sort((a, b) => a.t - b.t || a.q - b.q);
  let derniereEcoute = 0, derniersClips = new Map();
  const partir = () => { // sendInflight réussi
    const lot = inst.prendre(); if (!lot) return;
    if (!instantanes.some(([l]) => l === lot)) instantanes.push([lot, JSON.stringify(lot)]);
    envois.push({ t: horloge, n: { presence: lot.payload.presence.length, words: lot.payload.words.length, ecoute: lot.payload.ecoute.length, clips: lot.payload.clips.length, minutes: lot.payload.minutes.length } });
    appliquer(base, lot);
  };
  const envoyer = force => { // comme flush : un lot rechargé repart d'abord, puis ce qui s'est accumulé
    const retry = inst.enCours;
    inst.seal(force); partir();
    if (retry && !inst.vide()) { inst.seal(force); partir(); }
  };
  for (const ev of evts) {
    horloge = ev.t;
    if (ev.m) inst.chat(ev.m.u, C, D, G, ev.m.t);
    else if (ev.e) { inst.ecouter(C, horloge); derniereEcoute = horloge; }
    else if (ev.clips != null) for (let i = 0; i < 20; i++) { const v = 10 * (ev.clips + 1) + i; inst.buf.clips.set(C + '|clip' + i, { c: C, id: 'clip' + i, ts: T0, d: 30, v, ti: 'clip', ex: 1 }); derniersClips.set('clip' + i, v); }
    else if (ev.f) { inst.buf.minutes.push({ c: C, t: horloge }); envoyer(forcer); }
    else if (ev.panne) {
      // Arrêt brutal : le lot en cours a peut-être été enregistré (réponse perdue), en-attente.json garde le lot et le tampon.
      let fichier;
      if (panneAvecLotPerdu) { inst.seal(); const lot = inst.prendre(); instantanes.push([lot, JSON.stringify(lot)]); appliquer(base, lot);
        fichier = JSON.parse(inst.sauver()); fichier.inflight = lot; fichier = JSON.stringify(fichier); }
      else fichier = inst.sauver();
      inst = nouvelleInstance(); inst.recharger(fichier); // nouveau processus, minuteurs repartis de zéro ; le prochain envoi
    } // renvoie d'abord le lot rechargé, avec son identifiant : la base l'ignore s'il l'a déjà
  }
  horloge = T0 + DUREE; envoyer(true); // arrêt propre : tout part
  const reste = inst.buf;
  return { base, envois, instantanes, reste, derniereEcoute, derniersClips };
}
function bilan(nom, r) {
  let n = 0, ok = r.base.presence.size === verite.size, detail = '';
  for (const [k, v] of verite) { const o = r.base.presence.get(k); n += o ? o.n : 0;
    if (!o || o.f !== v.f || o.l !== v.l || o.n !== v.n) { ok = false; detail ||= `${k} : attendu ${JSON.stringify(v)}, en base ${JSON.stringify(o)}`; } }
  verifier(`${nom} : présences en base = reçues (${verite.size} lignes, somme des n ${n} = ${messages.length} messages, f et l)`, ok && n === messages.length, detail);
  verifier(`${nom} : mots en base = messages (${r.base.mots})`, r.base.mots === messages.length);
  const ec = [...r.base.ecoute.values()];
  verifier(`${nom} : période d'écoute en base jusqu'au dernier relevé`, ec.length >= 1 && Math.max(...ec.map(x => x.e)) === r.derniereEcoute);
  verifier(`${nom} : clips en base au dernier relevé`, [...r.derniersClips].every(([id, v]) => r.base.clips.get(id)?.v === v));
  verifier(`${nom} : lots scellés jamais modifiés après leur départ`, r.instantanes.every(([lot, json]) => JSON.stringify(lot) === json));
  verifier(`${nom} : tampon vide après l'arrêt propre (force)`, !r.reste.presence.size && !r.reste.words.size && !r.reste.ecoute.size && !r.reste.clips.size);
}

console.log('2. Rythme des envois (2 h, 1 000 personnes, un message toutes les 2 min en moyenne)');
const avec = derouler();
const departs = cle => avec.envois.filter(e => e.n[cle] > 0).map(e => e.t);
const ecarts = ts => ts.slice(1).map((t, i) => t - ts[i]);
const ePres = ecarts(departs('presence').slice(0, -1)); // le dernier départ est l'arrêt propre
const proche = (x, ms) => Math.abs(x - ms) <= 1000;
verifier(`présences : un départ toutes les 5 min (${ePres.length + 1} départs avant l'arrêt)`, ePres.length > 0 && ePres.every(x => proche(x, 5 * MIN)), `écarts (s) ${[...new Set(ePres.map(x => Math.round(x / 1000)))].join(', ')}`);
verifier('mots et clips partent avec les présences (même minuteur)',
  departs('words').slice(0, -1).every(t => departs('presence').includes(t)) && departs('clips').every(t => departs('presence').includes(t)));
const eEc = ecarts(departs('ecoute').slice(0, -1));
verifier('périodes d\'écoute : un départ par minute', eEc.length > 0 && eEc.every(x => proche(x, MIN)), `écarts (s) ${[...new Set(eEc.map(x => Math.round(x / 1000)))].join(', ')}`);
verifier('détail minute : dans chaque lot (rythme inchangé)', avec.envois.slice(0, -1).every(e => e.n.minutes === 1)); // le dernier : l'arrêt propre
console.log('3. Aucune perte, aucun double compte');
bilan('sans panne', avec);
bilan('arrêt brutal au milieu d\'une retenue', derouler({ panne: T0 + 47 * MIN + 10000 }));
bilan('arrêt brutal, lot déjà enregistré mais réponse perdue', derouler({ panne: T0 + 63 * MIN + 40000, panneAvecLotPerdu: true }));
const avant = derouler({ forcer: true });
bilan('comportement d\'avant (tout à chaque envoi)', avant);

console.log('4. Estimation');
const L = r => r.base.lignes;
const pct = (a, b) => Math.round((1 - a / b) * 100);
console.log(`  présences envoyées : ${L(avant).presence} lignes avant, ${L(avec).presence} avec la retenue (-${pct(L(avec).presence, L(avant).presence)} %) ; lignes en base : ${verite.size}`);
console.log(`  mises à jour de presence (envois - lignes créées) : ${L(avant).presence - verite.size} avant, ${L(avec).presence - verite.size} après (-${pct(L(avec).presence - verite.size, L(avant).presence - verite.size)} %)`);
console.log(`  périodes d'écoute envoyées (une chaîne) : ${L(avant).ecoute} avant, ${L(avec).ecoute} après ; clips : ${L(avant).clips} avant, ${L(avec).clips} après`);
verifier('la retenue envoie moins de lignes de présence', L(avec).presence < L(avant).presence);

console.log(`\n${reussis} vérification(s) réussie(s), ${echecs} échec(s).`);
process.exit(echecs ? 1 : 0);
