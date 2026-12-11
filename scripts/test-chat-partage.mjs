// Test du filtre « chat partagé » du collecteur (1.6.18). Node 22, sans dépendance, lecture seule.
// Le collecteur se lance dès qu'on l'importe (verrou, config, connexion) : ce test ne l'importe pas. Il lit le bloc
// marqué « // <chat-partage> … // </chat-partage> » et parseIrc dans les deux copies (racine et Docker), vérifie
// qu'ils sont identiques, les évalue à part, puis passe des lignes IRC construites à la main.
// Usage : node scripts/test-chat-partage.mjs     Code de sortie : 0 si tout passe, 1 sinon.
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
const sources = Object.fromEntries(COPIES.map(rel => [rel, lire(rel)]));
const blocs = {}, parsers = {};
for (const rel of COPIES) {
  blocs[rel] = extraire(sources[rel], '// <chat-partage>', '// </chat-partage>', rel);
  parsers[rel] = extraire(sources[rel], 'function parseIrc(line) {', '\n}\n', rel);
}
verifier('bloc <chat-partage> identique dans les deux copies', blocs[COPIES[0]] === blocs[COPIES[1]]);
verifier('parseIrc identique dans les deux copies', parsers[COPIES[0]] === parsers[COPIES[1]]);
for (const rel of COPIES) {
  const src = sources[rel];
  const recv = src.indexOf('s.onmessage = e => {'), fin = src.indexOf('s.onclose', recv);
  const h = recv < 0 ? '' : src.slice(recv, fin);
  const iData = h.indexOf('lastData = Date.now()'), iChan = h.indexOf('chans.includes(m.chan)) continue;');
  const iSkip = h.indexOf('if (skipSharedEcho(m)) continue;'), iPriv = h.indexOf("m.cmd === 'PRIVMSG'");
  verifier(`${rel} : réception → lastData, chaînes suivies, filtre, puis PRIVMSG/USERNOTICE/CLEARCHAT/CLEARMSG`,
    iData >= 0 && iChan > iData && iSkip > iChan && iPriv > iSkip, `positions ${[iData, iChan, iSkip, iPriv]}`);
  verifier(`${rel} : journal périodique et à l'arrêt`,
    src.includes('setInterval(logSharedEchoes, SHARED_LOG_MS);') && src.includes('track(); logSharedEchoes();'));
  verifier(`${rel} : rien ajouté au payload (aucune mention de sharedEchoes hors du bloc)`,
    src.replace(blocs[rel], '').split('sharedEchoes').length - 1 === 0);
}

// Évaluation isolée du bloc et de parseIrc (aucune variable du collecteur n'y est utilisée).
const mod = new Function(parsers[COPIES[0]] + '\n' + blocs[COPIES[0]] +
  '\nreturn { parseIrc, isSharedEcho, skipSharedEcho, takeSharedEchoReport };')();

console.log('2. isSharedEcho');
const cas = [
  ['sans tags source (hors session)', { 'room-id': '111' }, false],
  ['original (source-room-id = room-id)', { 'room-id': '111', 'source-room-id': '111' }, false],
  ['copie (source-room-id ≠ room-id)', { 'room-id': '111', 'source-room-id': '222' }, true],
  ['room-id absent', { 'source-room-id': '222' }, false],
  ['room-id vide', { 'room-id': '', 'source-room-id': '222' }, false],
  ['source-room-id vide', { 'room-id': '111', 'source-room-id': '' }, false],
  ['tags absents', undefined, false],
];
for (const [nom, tags, attendu] of cas) verifier(nom, mod.isSharedEcho(tags) === attendu, `attendu ${attendu}`);

console.log('3. Lignes IRC (même ordre que la boucle du collecteur)');
const chans = ['hiro_llol', 'autre'];
const ligne = (tags, reste) => '@' + Object.entries(tags).map(([k, v]) => k + '=' + v).join(';') + ' ' + reste;
const priv = (chan, tags, texte = 'salut') => ligne({ login: 'viewer', ...tags }, `:viewer!viewer@viewer.tmi.twitch.tv PRIVMSG #${chan} :${texte}`);
const lignes = [
  ['PRIVMSG sans tag source', priv('hiro_llol', { 'room-id': '111' }), true],
  ['PRIVMSG original', priv('hiro_llol', { 'room-id': '111', 'source-room-id': '111', 'source-id': 'abc', 'source-only': '0' }), true],
  ['PRIVMSG copie', priv('hiro_llol', { 'room-id': '111', 'source-room-id': '222', 'source-id': 'abc', 'source-only': '0' }), false],
  ['USERNOTICE raid en copie', ligne({ 'msg-id': 'raid', 'msg-param-login': 'raideur', 'msg-param-viewerCount': '50', 'room-id': '111', 'source-room-id': '222' }, ':tmi.twitch.tv USERNOTICE #hiro_llol'), false],
  ['PRIVMSG room-id absent', priv('hiro_llol', { 'source-room-id': '222' }), true],
  ['CLEARCHAT en copie', ligne({ 'room-id': '111', 'source-room-id': '222' }, ':tmi.twitch.tv CLEARCHAT #hiro_llol :quelquun'), false],
  ['USERNOTICE raid original', ligne({ 'msg-id': 'raid', 'msg-param-login': 'raideur', 'room-id': '111', 'source-room-id': '111' }, ':tmi.twitch.tv USERNOTICE #hiro_llol'), true],
];
const traites = [];
for (const [nom, l, attendu] of lignes) {
  const m = mod.parseIrc(l);
  if (!m.chan || !chans.includes(m.chan)) { verifier(nom + ' (chaîne lue)', false, `chan « ${m.chan} »`); continue; }
  const compte = !mod.skipSharedEcho(m);
  if (compte) traites.push(m.cmd);
  verifier(`${nom} : ${attendu ? 'compté' : 'ignoré'}`, compte === attendu, `cmd ${m.cmd}`);
}
verifier('les lignes comptées gardent leur commande', traites.join(',') === 'PRIVMSG,PRIVMSG,PRIVMSG,USERNOTICE', traites.join(','));

console.log('4. Compteur et ligne de journal');
mod.skipSharedEcho(mod.parseIrc(priv('autre', { 'room-id': '333', 'source-room-id': '111' })));
const rapport = mod.takeSharedEchoReport();
verifier('ligne non vide, par chaîne, la plus touchée d\'abord', rapport === "Chat partagé : 4 copie(s) venue(s) d'autres salons ignorée(s) — hiro_llol 3, autre 1.", rapport);
verifier('compteurs remis à zéro (ligne vide ensuite)', mod.takeSharedEchoReport() === '');

console.log(`\n${reussis} réussi(s), ${echecs} échec(s).`);
process.exit(echecs ? 1 : 0);
