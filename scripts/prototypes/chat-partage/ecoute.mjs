#!/usr/bin/env node
/* Prototype « chat partagé » (Shared Chat de Twitch) : écoute anonyme du chat IRC pour vérifier si Twitch marque les
   messages repris d'une autre chaîne (tags source-room-id, source-id…), afin que le collecteur ne compte pas deux fois
   la même personne.

   Usage : node scripts/prototypes/chat-partage/ecoute.mjs [minutes=10] chaine1 chaine2 ...
   Sans chaîne : littlebigwhale dfg florence ultia.

   Confidentialité (invariant du projet) : le texte des messages n'est jamais lu au-delà du découpage IRC, ni gardé, ni
   écrit. Les pseudos sont hachés en SHA-256 avec un sel aléatoire tiré au lancement, gardé en mémoire et jamais écrit.
   Les identifiants de messages restent en mémoire ; le rapport n'écrit que des agrégats (compteurs, ids publics des chaînes).
   Aucune base, aucune clé, aucun fichier de configuration : IRC anonyme seulement. */
import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = dirname(fileURLToPath(import.meta.url));
const IRC_URL = 'wss://irc-ws.chat.twitch.tv:443';
const DEFAUT = ['littlebigwhale', 'dfg', 'florence', 'ultia'];
const QUASI_SIMULTANE_MS = 2000;   // même personne, deux salons, moins de 2 s d'écart, sans tag source-* : doublon suspect
const SEUIL_NOGO = 3;              // à partir de 3 doublons suspects, on conclut que Twitch ne marque pas les échos
const SEUIL_GO = 0.95;             // taux de correspondance source-id → id d'origine demandé pour GO
const MAX_IDS = 2_000_000;         // garde-fou mémoire

/* ---------- arguments ---------- */
const args = process.argv.slice(2);
let minutes = 10;
if (args.length && /^\d+(\.\d+)?$/.test(args[0])) minutes = +args.shift();
const chaines = [...new Set((args.length ? args : DEFAUT).map(c => c.replace(/^#/, '').toLowerCase()).filter(Boolean))];
if (!chaines.length || minutes <= 0) { console.error('Usage : node ecoute.mjs [minutes=10] chaine1 chaine2 ...'); process.exit(1); }

/* ---------- empreintes (jamais écrites) ---------- */
const SEL = randomBytes(32).toString('hex');
const empreinte = login => createHash('sha256').update(SEL + ':' + login.toLowerCase()).digest('hex');

/* ---------- état ---------- */
const debut = Date.now();
const salons = {};          // nom → compteurs
for (const c of chaines) salons[c] = {
  roomId: null, joint: false, messages: 0, annonces: 0, avecSourceRoomId: 0, sourceEgaleRoom: 0, echos: 0,
  personnes: new Set(), personnesOrigine: new Set(), echosVers: {}
};
const nomDeRoom = new Map(); // room-id → nom de salon écouté
const originaux = new Map(); // id de message original → { room, ts }
const sourceIdSalons = new Map(); // source-id (ou id hors session) → Set des salons où il a été vu
const echos = [];            // { sourceId, sourceRoom, room, ts } (en mémoire seulement)
const clesSource = {};       // clé de tag source-* → nombre d'occurrences
const sourceOnly = {};       // valeur de source-only → nombre
const derniers = new Map();  // empreinte → [{ c, t, tag }] récents, pour les doublons suspects
const doublonsMinute = new Map(); // empreinte|minute → Set des salons (messages sans tag source-*)
let doublonsSuspects = 0, lignes = 0, connexions = 0, fini = false;

/* ---------- IRC ---------- */
function parseIrc(line) {
  let tags = {}, rest = line;
  if (rest[0] === '@') { const i = rest.indexOf(' '); for (const kv of rest.slice(1, i).split(';')) { const j = kv.indexOf('='); tags[kv.slice(0, j)] = kv.slice(j + 1); } rest = rest.slice(i + 1); }
  let prefix = ''; if (rest[0] === ':') { const i = rest.indexOf(' '); prefix = rest.slice(1, i); rest = rest.slice(i + 1); }
  const sp = rest.indexOf(' '), cmd = sp < 0 ? rest : rest.slice(0, sp), params = sp < 0 ? '' : rest.slice(sp + 1);
  const m = params.match(/^#(\S+)/);
  // Le texte (après « :») n'est pas extrait : on n'en a pas besoin.
  return { tags, nick: prefix.split('!')[0], cmd, chan: m ? m[1].toLowerCase() : '', params };
}

function traiter(m, t) {
  const s = salons[m.chan]; if (!s) return;
  const tags = m.tags;
  if (tags['room-id']) { s.roomId = tags['room-id']; nomDeRoom.set(tags['room-id'], m.chan); }
  if (m.cmd === 'ROOMSTATE' || m.cmd === 'JOIN') { if (m.cmd === 'ROOMSTATE') s.joint = true; return; }
  if (m.cmd !== 'PRIVMSG' && m.cmd !== 'USERNOTICE') return;

  if (m.cmd === 'PRIVMSG') s.messages++; else s.annonces++;
  let aSource = false;
  for (const k in tags) if (k.startsWith('source-')) { aSource = true; clesSource[k] = (clesSource[k] || 0) + 1; }
  if ('source-only' in tags) sourceOnly[tags['source-only'] || '(vide)'] = (sourceOnly[tags['source-only'] || '(vide)'] || 0) + 1;

  const room = tags['room-id'] || s.roomId, srcRoom = tags['source-room-id'], id = tags.id, srcId = tags['source-id'];
  const ts = +tags['tmi-sent-ts'] || t;
  let echo = false;
  if (srcRoom) {
    s.avecSourceRoomId++;
    if (srcRoom === room) s.sourceEgaleRoom++;
    else { echo = true; s.echos++; s.echosVers[srcRoom] = (s.echosVers[srcRoom] || 0) + 1; echos.push({ sourceId: srcId, sourceRoom: srcRoom, room, ts }); }
  }
  if (!echo && id && originaux.size < MAX_IDS) originaux.set(id, { room, ts });
  const cle = srcId || id;
  if (cle && sourceIdSalons.size < MAX_IDS) { let e = sourceIdSalons.get(cle); if (!e) sourceIdSalons.set(cle, e = new Set()); e.add(m.chan); }

  if (m.cmd !== 'PRIVMSG') return;
  const login = tags.login || tags['display-name'] || m.nick;
  if (!login) return;
  const u = empreinte(login);
  s.personnes.add(u);
  if (!echo) s.personnesOrigine.add(u);

  if (!aSource) {
    // Doublons « par minute » (indicatif : une personne peut écrire dans deux chats la même minute).
    const km = u + '|' + Math.floor(t / 60000);
    let e = doublonsMinute.get(km); if (!e) doublonsMinute.set(km, e = new Set()); e.add(m.chan);
    // Doublons quasi simultanés (< 2 s, deux salons, aucun tag source-*) : la signature d'un écho non marqué.
    const r = (derniers.get(u) || []).filter(x => t - x.t <= QUASI_SIMULTANE_MS);
    if (r.some(x => x.c !== m.chan && !x.tag)) doublonsSuspects++;
    r.push({ c: m.chan, t, tag: false }); derniers.set(u, r);
  }
}

let ws = null, backoff = 3000, dernierRecu = Date.now(), minuteurReco = null;
function connecter() {
  if (fini) return;
  const s = ws = new WebSocket(IRC_URL);
  s.onopen = () => {
    connexions++; backoff = 3000; dernierRecu = Date.now();
    s.send('CAP REQ :twitch.tv/tags twitch.tv/commands'); s.send('PASS SCHMOOPIIE');
    s.send('NICK justinfan' + Math.floor(1000 + Math.random() * 80000));
    chaines.forEach((c, i) => setTimeout(() => { if (ws === s && s.readyState === 1) s.send('JOIN #' + c); }, i * 600));
    console.log(`Connecté (connexion ${connexions}), ${chaines.length} salons : ${chaines.join(', ')}.`);
  };
  s.onmessage = e => {
    const t = dernierRecu = Date.now();
    for (const line of String(e.data).split('\r\n')) {
      if (!line) continue;
      lignes++;
      if (line.startsWith('PING')) { s.send('PONG' + line.slice(4)); continue; }
      const m = parseIrc(line);
      if (m.cmd === 'RECONNECT') { relancer('Twitch demande une reconnexion'); return; }
      if (m.cmd === 'NOTICE' && m.chan) console.log(`Avis Twitch pour #${m.chan} : ${m.tags['msg-id'] || '?'}`);
      traiter(m, t);
    }
  };
  s.onclose = () => {
    if (ws !== s || fini) return;
    console.log(`Chat coupé, nouvelle tentative dans ${backoff / 1000} s.`);
    clearTimeout(minuteurReco); minuteurReco = setTimeout(connecter, backoff); backoff = Math.min(backoff * 2, 60000);
  };
  s.onerror = () => {};
}
function relancer(pourquoi) {
  if (fini) return;
  console.log(`${pourquoi}, reconnexion.`);
  const old = ws; ws = null;
  if (old) { old.onopen = old.onmessage = old.onclose = old.onerror = null; try { old.close(); } catch {} }
  clearTimeout(minuteurReco); minuteurReco = setTimeout(connecter, 1000);
}
// Chien de garde : PING après 2 min de silence, reconnexion après 6 min.
const garde = setInterval(() => {
  const silence = Date.now() - dernierRecu;
  if (silence > 6 * 60000) relancer('Aucune donnée depuis 6 min');
  else if (silence > 2 * 60000 && ws && ws.readyState === 1) ws.send('PING :tmi.twitch.tv');
}, 30000);
const nettoyage = setInterval(() => {
  const lim = Date.now() - QUASI_SIMULTANE_MS;
  for (const [u, r] of derniers) if (!r.some(x => x.t >= lim)) derniers.delete(u);
}, 10000);

/* ---------- rapport ---------- */
const nom = roomId => nomDeRoom.get(roomId) || ('id:' + roomId);
function rapport(cause) {
  // Correspondance : chaque écho doit renvoyer (source-id) à un message original vu dans le salon source-room-id.
  let verifiables = 0, correspondants = 0; const delais = [];
  for (const e of echos) {
    if (!nomDeRoom.has(e.sourceRoom)) continue; // salon d'origine non écouté : invérifiable
    verifiables++;
    const o = e.sourceId && originaux.get(e.sourceId);
    if (o && o.room === e.sourceRoom) { correspondants++; delais.push(e.ts - o.ts); }
  }
  delais.sort((a, b) => a - b);
  const taux = verifiables ? correspondants / verifiables : null;

  const repartition = {}; let doublonsConfirmes = 0;
  for (const set of sourceIdSalons.values()) if (set.size > 1) { doublonsConfirmes++; repartition[set.size] = (repartition[set.size] || 0) + 1; }

  let doublonsMinuteSansTag = 0;
  for (const set of doublonsMinute.values()) if (set.size > 1) doublonsMinuteSansTag++;

  const paires = {};
  for (const [c, s] of Object.entries(salons)) for (const [src, n] of Object.entries(s.echosVers)) {
    const k = [c, nom(src)].sort().join(' + '); paires[k] = (paires[k] || 0) + n;
  }

  const nbEchos = echos.length;
  let verdict, raison;
  if (doublonsSuspects >= SEUIL_NOGO && !nbEchos) {
    verdict = 'NO-GO'; raison = `${doublonsSuspects} doublons quasi simultanés (même personne, plusieurs salons, < 2 s) sans aucun tag source-*.`;
  } else if (!nbEchos) {
    verdict = 'NON CONCLUANT'; raison = 'Aucun écho observé : pas de session de chat partagé entre les salons écoutés pendant l\'écoute.';
  } else if (!verifiables) {
    verdict = 'NON CONCLUANT'; raison = `${nbEchos} échos observés, mais aucun salon d'origine n'était écouté : correspondance source-id → id invérifiable. Relancer en ajoutant la chaîne d'origine.`;
  } else if (taux >= SEUIL_GO) {
    verdict = 'GO'; raison = `${nbEchos} échos ; ${correspondants}/${verifiables} vérifiables retrouvés comme message original dans le salon source-room-id (${(taux * 100).toFixed(1)} %).`;
  } else {
    verdict = 'NO-GO'; raison = `Échos marqués, mais seulement ${correspondants}/${verifiables} (${(taux * 100).toFixed(1)} %) renvoient à un message original vu dans le salon d'origine.`;
  }
  if (doublonsSuspects && nbEchos) raison += ` Attention : ${doublonsSuspects} doublons quasi simultanés sans tag source-* malgré tout.`;

  const r = {
    debut: new Date(debut).toISOString(), fin: new Date().toISOString(), cause,
    dureeMinutes: +((Date.now() - debut) / 60000).toFixed(2), minutesDemandees: minutes, connexions, lignesIrc: lignes,
    salons: Object.fromEntries(Object.entries(salons).map(([c, s]) => [c, {
      roomId: s.roomId, joint: s.joint, actif: s.messages > 0,
      messages: s.messages, annonces: s.annonces,
      avecSourceRoomId: s.avecSourceRoomId, sourceEgaleRoom: s.sourceEgaleRoom, echos: s.echos,
      echosParSalonOrigine: Object.fromEntries(Object.entries(s.echosVers).map(([k, n]) => [nom(k), n])),
      personnesBrutes: s.personnes.size, personnesOrigineSeule: s.personnesOrigine.size,
      personnesEnTrop: s.personnes.size - s.personnesOrigine.size
    }])),
    clesSourceObservees: clesSource, valeursSourceOnly: sourceOnly,
    doublonsConfirmes: { sourceIdDansPlusieursSalons: doublonsConfirmes, parNombreDeSalons: repartition },
    correspondance: { echos: nbEchos, verifiables, correspondants, taux: taux === null ? null : +taux.toFixed(4),
      delaiMedianMs: delais.length ? delais[delais.length >> 1] : null },
    pairesEnSession: paires,
    doublonsSansTag: { quasiSimultanes: doublonsSuspects, memeMinute: doublonsMinuteSansTag,
      note: 'memeMinute est indicatif : une personne peut écrire dans deux chats la même minute.' },
    verdict, raison
  };

  console.log('\n===== Rapport chat partagé =====');
  console.log(`Écoute : ${r.dureeMinutes} min (${cause}), ${connexions} connexion(s), ${lignes} lignes IRC.`);
  console.log('Salon            room-id      msgs  annon  src-id  =room  échos  pers.brutes  pers.origine');
  for (const [c, s] of Object.entries(r.salons))
    console.log(`${c.padEnd(16)} ${String(s.roomId || '?').padEnd(11)} ${String(s.messages).padStart(5)}  ${String(s.annonces).padStart(5)}  ${String(s.avecSourceRoomId).padStart(6)}  ${String(s.sourceEgaleRoom).padStart(5)}  ${String(s.echos).padStart(5)}  ${String(s.personnesBrutes).padStart(11)}  ${String(s.personnesOrigineSeule).padStart(12)}`);
  console.log('Clés source-* observées :', Object.keys(clesSource).length ? JSON.stringify(clesSource) : 'aucune');
  console.log(`source-id vus dans plusieurs salons : ${doublonsConfirmes}`, Object.keys(repartition).length ? JSON.stringify(repartition) : '');
  console.log('Paires en session :', Object.keys(paires).length ? JSON.stringify(paires) : 'aucune');
  console.log(`Correspondance : ${correspondants}/${verifiables} vérifiables (${nbEchos} échos)${r.correspondance.delaiMedianMs !== null ? `, délai médian ${r.correspondance.delaiMedianMs} ms` : ''}.`);
  console.log(`Doublons sans tag : ${doublonsSuspects} quasi simultanés, ${doublonsMinuteSansTag} même minute (indicatif).`);
  console.log(`VERDICT : ${verdict} — ${raison}`);

  const dossier = join(ICI, 'resultats'); mkdirSync(dossier, { recursive: true });
  const fichier = join(dossier, `ecoute-${new Date(debut).toISOString().replace(/[:.]/g, '-').slice(0, 19)}.json`);
  writeFileSync(fichier, JSON.stringify(r, null, 2));
  console.log(`Rapport écrit : ${fichier}`);
}

function terminer(cause) {
  if (fini) return; fini = true;
  clearInterval(garde); clearInterval(nettoyage); clearTimeout(minuteurReco); clearTimeout(minuteurFin);
  const old = ws; ws = null;
  if (old) { old.onopen = old.onmessage = old.onclose = old.onerror = null; try { old.close(); } catch {} }
  try { rapport(cause); } catch (e) { console.error('Rapport impossible :', e.message); process.exitCode = 1; }
  setTimeout(() => process.exit(), 200);
}
const minuteurFin = setTimeout(() => terminer('durée atteinte'), minutes * 60000);
process.on('SIGINT', () => terminer('interrompu (Ctrl+C)'));
process.on('SIGTERM', () => terminer('arrêté'));
console.log(`Écoute de ${minutes} min. Ctrl+C pour arrêter plus tôt (le rapport est écrit quand même).`);
connecter();
