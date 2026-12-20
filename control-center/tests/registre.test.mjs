// Tests du Control Center (ENV-C, C-3 et C-5) : marqueurs, regroupement, contrôle du registre, filtres et compteurs.
// Lancement : node --test control-center/tests/*.test.mjs   (aussi dans la CI, job verifier). Node seul, sans dépendance.
// Les cas négatifs utilisent des registres fictifs ; seuls les tests « registre versionné » lisent data/registry.csv.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerScripts, lireRegistre, lireAliasW } from '../../scripts/cc-registre.mjs';

const { Marqueurs, Regroupement: R } = chargerScripts();
const L = (id, o = {}) => ({ id, type: 'lot', chantier_ou_tache: id, statut_prudent: 'à faire', priorite: 'P2', dependances: '', responsable: '', preuve_disponible: '', validation_utilisateur: 'non demandée', prochaine_action: '', ...o });
const CH = (id, o = {}) => L(id, { type: 'chantier', ...o });
const codes = (lignes, alias = []) => R.analyser(lignes, alias).map((a) => a.code);
const idsAffiches = (v) => v.groupes.flatMap((g) => g.lignes.map((l) => l.id));

// ---------- registre versionné ----------

test('registre versionné : 10 colonnes, tous les identifiants conservés et affichés une fois en vue complète', () => {
  const { colonnes, lignes } = lireRegistre();
  assert.deepEqual(colonnes, ['id', 'type', 'chantier_ou_tache', 'statut_prudent', 'priorite', 'dependances', 'responsable', 'preuve_disponible', 'validation_utilisateur', 'prochaine_action']);
  const v = R.vue(lignes, lireAliasW(), 'tout');
  assert.deepEqual(idsAffiches(v).sort(), lignes.map((l) => l.id).sort());
  assert.equal(v.totaux.lignes, lignes.length);
  assert.deepEqual(R.regrouper(lignes, lireAliasW()).nonRattachees, []);
});

test('registre versionné : aucune anomalie de gravité « erreur »', () => {
  const { lignes } = lireRegistre();
  const erreurs = R.analyser(lignes, lireAliasW()).filter((a) => a.gravite === 'erreur');
  assert.deepEqual(erreurs, []);
});

test('registre versionné : ATT-15 sous CH-13, lots ENV sous CH-14', () => {
  const { lignes } = lireRegistre();
  const r = R.regrouper(lignes, lireAliasW());
  assert.equal(r.groupeDe['ATT-15'], 'CH-13');
  for (const id of ['ENV-A', 'ENV-B', 'ENV-C', 'ENV-D']) assert.equal(r.groupeDe[id], 'CH-14');
});

// ---------- marqueurs ----------

test('marqueurs : lecture, quatre états d\'autorisation, absence = indéterminée', () => {
  assert.deepEqual(Marqueurs.autorisation(L('A', { prochaine_action: '[AUTORISATION : accordée (D17-14)] suite' })), { etat: 'accordée', source: 'D17-14', explicite: true, invalide: false });
  assert.equal(Marqueurs.autorisation(L('A', { prochaine_action: '[AUTORISATION : non accordée] x' })).etat, 'non accordée');
  assert.equal(Marqueurs.autorisation(L('A', { prochaine_action: '[AUTORISATION : non requise]' })).etat, 'non requise');
  assert.equal(Marqueurs.autorisation(L('A', { prochaine_action: '[AUTORISATION : indéterminée]' })).etat, 'indéterminée');
  assert.deepEqual(Marqueurs.autorisation(L('A', { prochaine_action: 'texte libre seulement' })), { etat: 'indéterminée', source: '', explicite: false, invalide: false });
});

test('marqueurs : accordée sans décision identifiable, valeur inconnue, clé inconnue ou doublon = mal formé, donc indéterminée', () => {
  for (const pa of ['[AUTORISATION : accordée] x', '[AUTORISATION : accordée (parce que)] x', '[AUTORISATION : peut-être]', '[AUTORISATON : accordée (D1)]', '[AUTORISATION : non requise] [AUTORISATION : accordée (D1)]', '[AUTORISATION accordée]']) {
    const l = L('A', { prochaine_action: pa });
    assert.ok(Marqueurs.de(l).erreurs.length, pa);
    assert.ok(codes([l]).includes('marqueur-mal-forme'), pa);
  }
  assert.equal(Marqueurs.autorisation(L('A', { prochaine_action: '[AUTORISATION : accordée] x' })).etat, 'indéterminée');
  assert.ok(Marqueurs.de(L('A', { prochaine_action: 'texte [AUTORISATION : non requise]' })).erreurs.length, 'marqueur après le texte libre');
});

test('non-régression : un marqueur invalide n\'importe où sur la ligne rend l\'autorisation indéterminée', () => {
  for (const pa of [
    '[AUTORISATION : accordée (D17-14)] [MATURITÉ : impossible]',
    '[AUTORISATION : accordée (D17-14)] [AUTORISATION : non accordée]',
    '[AUTORISATION : accordée (D17-14)] [INCONNU : x]',
    '[AUTORISATION : accordée (D17-14)] [SUSPENDU : plus tard]',
    '[AUTORISATION : accordée (D17-14)] texte [MATURITÉ : prototype]',
  ]) {
    const a = Marqueurs.autorisation(L('A', { prochaine_action: pa }));
    assert.equal(a.etat, 'indéterminée', pa);
    assert.equal(a.explicite, false, pa);
    assert.equal(a.invalide, true, pa);
  }
});

test('non-régression : une référence générique (N0 à N3, §) ne vaut jamais permission effective', () => {
  for (const pa of ['[AUTORISATION : accordée (N0)]', '[AUTORISATION : accordée (N3)]', '[AUTORISATION : accordée (§4)]', '[AUTORISATION : accordée (selon N0, D17)]x'.replace('D17', 'règle'), '[AUTORISATION : accordée] (D17-14)']) {
    const l = L('A', { prochaine_action: pa });
    assert.notEqual(Marqueurs.autorisation(l).etat, 'accordée', pa);
    assert.ok(codes([l]).includes('marqueur-mal-forme'), pa);
  }
  assert.throws(() => Marqueurs.ecrire('', 'AUTORISATION', 'accordée (N0)'));
  assert.equal(Marqueurs.autorisation(L('A', { prochaine_action: '[AUTORISATION : non requise (N0)]' })).etat, 'non requise');
  assert.equal(Marqueurs.autorisation(L('A', { prochaine_action: '[AUTORISATION : accordée (DEC-061)]' })).etat, 'accordée');
  assert.ok(Marqueurs.de(L('A', { prochaine_action: '[SUSPENDU : N0]' })).erreurs.length, 'suspension sans décision');
});

test('marqueurs : écriture centralisée, remplace sans toucher au texte libre ni aux autres marqueurs, refuse l\'invalide', () => {
  const t1 = Marqueurs.ecrire('Faire la suite.', 'AUTORISATION', 'non accordée (D17-14)');
  assert.equal(t1, '[AUTORISATION : non accordée (D17-14)] Faire la suite.');
  const t2 = Marqueurs.ecrire(t1, 'MATURITÉ', 'documentaire');
  const t3 = Marqueurs.ecrire(t2, 'AUTORISATION', 'accordée (D18-1)');
  assert.equal(t3, '[AUTORISATION : accordée (D18-1)] [MATURITÉ : documentaire] Faire la suite.');
  assert.throws(() => Marqueurs.ecrire(t1, 'AUTORISATION', 'accordée'));
  assert.throws(() => Marqueurs.ecrire(t1, 'INVENTÉ', 'x'));
  assert.throws(() => Marqueurs.ecrire('[AUTORISATION : peut-être] x', 'MATURITÉ', 'prototype'));
});

// ---------- anomalies (registres fictifs) ----------

test('références inconnues, auto-dépendances, cycles : signalés, et le calcul se termine', () => {
  const lignes = [CH('CH-1'), L('A', { dependances: 'B' }), L('B', { dependances: 'A' }), L('C', { dependances: 'C' }), L('D', { dependances: 'ZZZ' }), L('E', { dependances: 'F' }), L('F', { dependances: 'G' }), L('G', { dependances: 'E, CH-1' })];
  const c = codes(lignes);
  assert.ok(c.includes('dependance-inconnue'));
  assert.ok(c.includes('auto-dependance'));
  assert.equal(c.filter((x) => x === 'cycle').length, 2);
  const v = R.vue(lignes, [], 'tout');
  assert.deepEqual(idsAffiches(v).sort(), lignes.map((l) => l.id).sort());
});

test('identifiants dupliqués : signalés, les deux lignes restent affichées', () => {
  const lignes = [CH('CH-1'), L('A', { dependances: 'CH-1' }), L('A', { dependances: 'CH-1', chantier_ou_tache: 'doublon' })];
  assert.ok(codes(lignes).includes('id-duplique'));
  const v = R.vue(lignes, [], 'tout');
  assert.equal(v.totaux.lignes, 3);
  assert.equal(idsAffiches(v).filter((x) => x === 'A').length, 2);
});

test('alias invalides : identifiant inconnu et groupe W en double', () => {
  const lignes = [CH('CH-1'), L('A', { dependances: 'CH-1' })];
  const alias = [{ id: 'W-01', title: 't', description: 'd', ids: ['CH-1', 'INCONNU'] }, { id: 'W-01', title: 't', description: 'd', ids: ['A'] }];
  const c = codes(lignes, alias);
  assert.ok(c.includes('alias-invalide'));
  assert.ok(c.includes('alias-duplique'));
  assert.equal(R.vue(lignes, alias, 'tout').totaux.lignes, 2);
});

test('rattachement : organisationnel avant technique, secondaires sans double comptage', () => {
  const lignes = [CH('CH-1'), CH('CH-2'), L('X', { dependances: 'CH-2' }), L('T', { dependances: 'X, CH-1' }), L('U', { dependances: 'X', prochaine_action: '[RATTACHEMENT : CH-1] suite' })];
  const r = R.regrouper(lignes, []);
  assert.equal(r.groupeDe.T, 'CH-1'); // la dépendance vers un chantier passe avant la dépendance technique
  assert.equal(r.groupeDe.U, 'CH-1'); // marqueur RATTACHEMENT
  const t = r.rattachements[3];
  assert.equal(t.principal.nature, 'organisationnel');
  assert.deepEqual(t.secondaires.map((s) => [s.cle, s.via, s.nature]), [['CH-2', 'X', 'technique']]);
  assert.ok(codes(lignes).includes('rattachement-ambigu'));
  const v = R.vue(lignes, [], 'tout');
  assert.equal(v.totaux.lignes, lignes.length);
  assert.ok(codes([CH('CH-1'), L('V', { prochaine_action: '[RATTACHEMENT : V2]' })]).includes('rattachement-invalide'));
});

test('ligne sans rattachement : groupe « Non rattachées », jamais masquée', () => {
  const lignes = [CH('CH-1'), L('SEULE')];
  const r = R.regrouper(lignes, []);
  assert.deepEqual(r.nonRattachees, ['SEULE']);
  assert.ok(idsAffiches(R.vue(lignes, [], 'tout')).includes('SEULE'));
});

test('autorisations indéterminées, exécution non autorisée, blocage sans cause', () => {
  const c = codes([CH('CH-1'), L('A', { dependances: 'CH-1' }), L('B', { dependances: 'CH-1', statut_prudent: 'en cours', prochaine_action: '[AUTORISATION : non accordée (D17-14)]' }), L('C', { dependances: 'CH-1', statut_prudent: 'bloqué', prochaine_action: '[AUTORISATION : non requise]' }), L('D', { dependances: 'CH-1', statut_prudent: 'bloqué', prochaine_action: '[AUTORISATION : non requise] [BLOQUÉ PAR : autorisation]' })]);
  assert.equal(c.filter((x) => x === 'autorisation-indeterminee').length, 1); // A seulement
  assert.ok(c.includes('execution-non-autorisee'));
  assert.equal(c.filter((x) => x === 'bloque-sans-cause').length, 1); // C seulement
});

// ---------- suspendus, filtres, compteurs ----------

test('chantiers suspendus : visibles et filtrables, exclus des travaux ouverts, distincts des abandons', () => {
  const lignes = [CH('CH-1'), L('S', { dependances: 'CH-1', prochaine_action: '[AUTORISATION : non accordée (D17-9)] [SUSPENDU : D17-9] [REPRISE : après OPT-T5]' }), L('A', { dependances: 'CH-1', statut_prudent: 'abandonné' }), L('E', { dependances: 'CH-1', statut_prudent: 'en cours', prochaine_action: '[AUTORISATION : non requise]' })];
  assert.equal(R.categorie(lignes[1]), 'suspendu');
  assert.equal(R.categorie(lignes[2]), 'abandonné');
  assert.deepEqual(idsAffiches(R.vue(lignes, [], 'suspendus')), ['S']);
  assert.ok(!idsAffiches(R.vue(lignes, [], 'ouverts')).includes('S'));
  assert.ok(!idsAffiches(R.vue(lignes, [], 'abandonnes')).includes('S'));
  assert.ok(codes([CH('CH-1'), L('S2', { dependances: 'CH-1', prochaine_action: '[SUSPENDU : plus tard]' })]).includes('marqueur-mal-forme'));
});

test('terminés et abandonnés restent distincts ; l\'historique les réunit', () => {
  const lignes = [CH('CH-1'), L('T', { dependances: 'CH-1', statut_prudent: 'terminé techniquement' }), L('A', { dependances: 'CH-1', statut_prudent: 'abandonné' })];
  assert.deepEqual([R.categorie(lignes[1]), R.categorie(lignes[2])], ['terminé', 'abandonné']);
  assert.deepEqual(idsAffiches(R.vue(lignes, [], 'termines')), ['T']);
  assert.deepEqual(idsAffiches(R.vue(lignes, [], 'abandonnes')), ['A']);
  assert.deepEqual(idsAffiches(R.vue(lignes, [], 'historique')).sort(), ['A', 'T']);
});

test('filtres et compteurs cohérents : ouverts + suspendus + terminés + abandonnés = vue complète, totaux = lignes affichées', () => {
  for (const [nom, lignes, alias] of [['fictif', [CH('CH-1'), L('A', { dependances: 'CH-1' }), L('B', { dependances: 'CH-1', statut_prudent: 'terminé techniquement' }), L('C', { dependances: 'CH-1', prochaine_action: '[SUSPENDU : D17-9]' }), L('D')], []], ['versionné', lireRegistre().lignes, lireAliasW()]]) {
    const vs = Object.fromEntries(R.FILTRES.map((f) => [f, R.vue(lignes, alias, f)]));
    for (const f of R.FILTRES) {
      const v = vs[f];
      assert.equal(v.totaux.done + v.totaux.active + v.totaux.todo, v.totaux.lignes, nom + ' ' + f);
      assert.equal(idsAffiches(v).length, v.totaux.lignes, nom + ' ' + f);
      assert.equal(new Set(v.groupes.flatMap((g) => g.lignes)).size, v.totaux.lignes, nom + ' ' + f + ' : une ligne dans un seul groupe');
    }
    assert.equal(vs.ouverts.totaux.lignes + vs.suspendus.totaux.lignes + vs.termines.totaux.lignes + vs.abandonnes.totaux.lignes, vs.tout.totaux.lignes, nom);
    assert.equal(vs.termines.totaux.lignes + vs.abandonnes.totaux.lignes, vs.historique.totaux.lignes, nom);
    assert.equal(vs.tout.totaux.lignes, lignes.length, nom);
    assert.deepEqual({ ...vs.tout.parCategorie }, { ouvert: vs.ouverts.totaux.lignes, suspendu: vs.suspendus.totaux.lignes, terminé: vs.termines.totaux.lignes, abandonné: vs.abandonnes.totaux.lignes }, nom);
  }
  assert.throws(() => R.vue([], [], 'inconnu'));
});

// ---------- C-5 : clôture, suspensions affichées, non-régression du registre versionné ----------

test('registre versionné (C-5, STO-01 le 20/12) : 134 lignes uniques, 16 suspensions, S4 → S3 conservé en information', () => {
  const { lignes } = lireRegistre();
  assert.equal(lignes.length, 134);
  assert.equal(new Set(lignes.map((l) => l.id)).size, 134);
  const suspendus = lignes.filter((l) => R.categorie(l) === 'suspendu').map((l) => l.id).sort();
  assert.deepEqual(suspendus, ['CH-09-3B', 'CH-09-4', ...Array.from({ length: 14 }, (_, i) => 'SUS-0' + (61 + i))].sort());
  const s4 = R.analyser(lignes, lireAliasW()).filter((a) => a.id === 'S4');
  assert.deepEqual(s4.map((a) => a.gravite + ':' + a.code), ['information:termine-sur-ouvert']);
});

test('registre versionné (C-5) : rattachements secondaires affichés une fois chacun, sans double comptage', () => {
  const { lignes } = lireRegistre();
  const alias = lireAliasW();
  const v = R.vue(lignes, alias, 'tout');
  assert.equal(new Set(idsAffiches(v)).size, idsAffiches(v).length);
  const ambigus = R.analyser(lignes, alias).filter((a) => a.code === 'rattachement-ambigu').map((a) => a.id);
  const avecSecondaires = lignes.filter((l, i) => v.rattachements[i].secondaires.length).map((l) => l.id);
  assert.deepEqual(ambigus.sort(), avecSecondaires.sort());
  assert.equal(ambigus.length, 17);
});

test('cartes : un chantier entièrement suspendu affiche « Suspendu — décision consignée », un chantier mixte non', () => {
  const sus = (id) => L(id, { prochaine_action: '[SUSPENDU : D17-9]' });
  assert.deepEqual(R.etatGroupe([CH('C1', { prochaine_action: '[SUSPENDU : DEC-061]' })]), { key: 'suspended', label: 'Suspendu — décision consignée' });
  assert.equal(R.etatGroupe([sus('a'), sus('b')]).key, 'suspended');
  assert.equal(R.etatGroupe([sus('a'), L('b')]).key, 'todo');
  assert.equal(R.etatGroupe([L('a', { statut_prudent: 'terminé techniquement' })]).key, 'done');
  // registre versionné : chaque SUS-0xx est un groupe suspendu
  const { lignes } = lireRegistre();
  const r = R.regrouper(lignes, lireAliasW());
  for (const g of r.groupes.filter((x) => /^SUS-/.test(x.cle))) assert.equal(R.etatGroupe(g.lignes).key, 'suspended', g.cle);
});

test('cartes : un chantier clos avec abandons affiche « Clos — avec abandons documentés », jamais « Réalisé selon les sources »', () => {
  const fait = (id) => L(id, { statut_prudent: 'terminé techniquement' });
  const ab = (id) => L(id, { statut_prudent: 'abandonné' });
  const clos = { key: 'closed', label: 'Clos — avec abandons documentés' };
  assert.deepEqual(R.etatGroupe([fait('a'), ab('b')]), clos);
  assert.deepEqual(R.etatGroupe([ab('a')]), clos);
  assert.deepEqual(R.etatGroupe([fait('a'), fait('b')]), { key: 'done', label: 'Réalisé selon les sources' });
  assert.equal(R.etatGroupe([ab('a'), L('b')]).key, 'active');
  // non-régression : sur le registre versionné, aucun groupe contenant une ligne abandonnée n'est « Réalisé selon les sources »,
  // et la lecture ne change ni statut ni catégorie
  const { lignes } = lireRegistre();
  const avant = JSON.stringify(lignes);
  const r = R.regrouper(lignes, lireAliasW());
  for (const g of r.groupes) {
    const e = R.etatGroupe(g.lignes);
    if (g.lignes.some((l) => R.categorie(l) === 'abandonné')) assert.notEqual(e.key, 'done', g.cle);
    if (e.key === 'closed') assert.ok(g.lignes.every((l) => R.etape(l) === 'done'), g.cle);
  }
  assert.equal(JSON.stringify(lignes), avant);
});

test('autorisation « indéterminée » consignée : reste repérable (information), jamais accordée', () => {
  const l = L('x', { prochaine_action: '[AUTORISATION : indéterminée] recoupement fait' });
  assert.equal(Marqueurs.autorisation(l).etat, 'indéterminée');
  const a = R.analyser([l]).filter((x) => x.id === 'x').map((x) => x.gravite + ':' + x.code);
  assert.deepEqual(a, ['information:indeterminee-explicite']);
  assert.ok(!codes([L('y', { statut_prudent: 'terminé techniquement', prochaine_action: '[AUTORISATION : indéterminée]' })]).includes('indeterminee-explicite'));
});

test('clôture : chantier terminé avec sous-lignes ouvertes, par rattachement organisationnel seulement', () => {
  const ch = CH('C1', { statut_prudent: 'terminé techniquement' });
  // organisationnel (dépendance vers le chantier, marqueur RATTACHEMENT, sous-chantier) : signalé
  for (const enfant of [L('a', { dependances: 'C1' }), L('a', { prochaine_action: '[RATTACHEMENT : C1]' }), CH('a', { prochaine_action: '[RATTACHEMENT : C1]' })]) {
    const r = R.analyser([ch, enfant]).filter((x) => x.code === 'chantier-termine-sous-lignes-ouvertes');
    assert.equal(r.length, 1); assert.equal(r[0].gravite, 'à compléter'); assert.match(r[0].detail, /\ba\b/);
  }
  // technique seulement (la ligne dépend d'une sous-ligne close du chantier) : pas signalé
  const t = [ch, L('b', { dependances: 'C1', statut_prudent: 'terminé techniquement' }), L('c', { dependances: 'b' })];
  assert.ok(!codes(t).includes('chantier-termine-sous-lignes-ouvertes'));
  // sous-ligne suspendue, terminée ou abandonnée : pas ouverte
  for (const o of [{ prochaine_action: '[SUSPENDU : D17-9]' }, { statut_prudent: 'terminé techniquement' }, { statut_prudent: 'abandonné' }])
    assert.ok(!codes([ch, L('a', { dependances: 'C1', ...o })]).includes('chantier-termine-sous-lignes-ouvertes'));
  // chantier ouvert : pas de contrôle
  assert.ok(!codes([CH('C1'), L('a', { dependances: 'C1' })]).includes('chantier-termine-sous-lignes-ouvertes'));
});

test('clôture : attente utilisateur close sans décision citée', () => {
  const A = (o) => L('A1', { type: 'attente utilisateur', statut_prudent: 'terminé techniquement', ...o });
  const signale = (l) => R.analyser([l]).filter((x) => x.code === 'attente-close-sans-decision').map((x) => x.gravite);
  assert.deepEqual(signale(A({ preuve_disponible: 'Rapporté : fait le 11/12' })), ['à compléter']);
  assert.deepEqual(signale(A({ preuve_disponible: 'Recoupé : SUIVI.md §4 (D17-14)' })), []);
  assert.deepEqual(signale(A({ preuve_disponible: 'Recoupé : DEC-061' })), []);
  assert.deepEqual(signale(A({ prochaine_action: 'Tranché par message de HU du 18/12' })), []);
  assert.deepEqual(signale(A({ statut_prudent: 'abandonné' })), []);
  assert.deepEqual(signale(A({ statut_prudent: 'à faire' })), []);
});

test('clôture : preuve seulement rapportée = information, pas une erreur ; abandonné jamais compté comme réalisé', () => {
  const t = R.analyser([L('a', { statut_prudent: 'terminé techniquement', preuve_disponible: 'Rapporté : PR #1' })]);
  assert.deepEqual(t.map((x) => x.gravite + ':' + x.code), ['information:termine-sur-preuve-rapportee']);
  assert.deepEqual(R.analyser([L('a', { statut_prudent: 'terminé techniquement', preuve_disponible: 'Recoupé : PR #1' })]), []);
  assert.equal(R.categorie(L('b', { statut_prudent: 'abandonné' })), 'abandonné');
  const v = R.vue([L('a', { statut_prudent: 'terminé techniquement' }), L('b', { statut_prudent: 'abandonné' })], [], 'termines');
  assert.deepEqual(idsAffiches(v), ['a']);
});

test('contrôles en lecture seule : analyser et etatGroupe ne modifient aucune ligne', () => {
  const { lignes } = lireRegistre();
  const avant = JSON.stringify(lignes);
  R.analyser(lignes, lireAliasW());
  R.regrouper(lignes, lireAliasW()).groupes.forEach((g) => R.etatGroupe(g.lignes));
  assert.equal(JSON.stringify(lignes), avant);
});
