const state = { rows: [], anomalies: [], openRow: null, overrides: {}, history: [], ideas: [], visualReferences: [] };
const STORAGE_OVERRIDES = "overlap-control-center-overrides-v1";
const STORAGE_HISTORY = "overlap-control-center-history-v1";
const STORAGE_IDEAS = "overlap-control-center-ideas-v1";
const VISUAL_DB_NAME = "overlap-control-center-visual-references-v1";
const VISUAL_STORE_NAME = "images";
const VISUAL_MAX_FILE_SIZE = 20 * 1024 * 1024;
let visualDbPromise = null;
const visualObjectUrls = new Map();
const visualCategories = { current: "État actuel", mockup: "Maquette à venir", inspiration: "Inspiration / référence" };
const disciplines = [
  { id: "product", title: "Produit & métier", scope: "Valeur utilisateur, règles métier, priorités et périmètre.", technical: "Fonctionnalités, parcours, rôles agences/streamers, critères d’acceptation.", routes: "Expert métier Overlap; propriétaire pour arbitrage.", evidence: "Demande, scénario utilisateur, décision produit." },
  { id: "design", title: "Design & expérience", scope: "Direction artistique, architecture d’information, interface et mobile.", technical: "React UI, CSS, composants, responsive, prototypes et assets.", routes: "Spécialiste UI/UX; DESIGN.md fait référence.", evidence: "Capture, page, appareil, largeur et état de l’interface." },
  { id: "data", title: "Données & analyses", scope: "Définitions, formules, qualité, couverture et limites des métriques.", technical: "SQL, rollups, HLL, fenêtres temporelles, exports et rapports.", routes: "Data Engineer + expert métier pour les définitions.", evidence: "Formule, source de données, échantillon et limites." },
  { id: "collector", title: "Collecteur & Twitch", scope: "Collecte, résilience, exactitude et fonctionnement du collecteur.", technical: "Node.js, IRC/Helix, buffer, retry, Docker et tâches planifiées.", routes: "Data Engineer / responsable collecteur.", evidence: "Journal, version, charge, chaîne et heure locale." },
  { id: "frontend", title: "Application & frontend", scope: "Tableau de bord, navigation et intégration du code React/legacy.", technical: "React, TypeScript, Vite, bridge legacy et HTML autonome.", routes: "Développeur frontend; CLAUDE.md et app/CLAUDE.md.", evidence: "Page, version, console, capture et étapes de reproduction." },
  { id: "backend", title: "Backend & base", scope: "Schéma, fonctions, droits, rétention et données persistées.", technical: "Supabase, PostgreSQL, RPC, RLS, cron et migrations SQL.", routes: "Auditeur Supabase + Data Engineer; accès/écriture selon accord.", evidence: "Nom de fonction/table, migration, environnement et résultat en lecture seule." },
  { id: "security", title: "Sécurité & conformité", scope: "Confidentialité, secrets, accès et conditions de Twitch.", technical: "RLS, clés, pseudonymisation, journaux, permissions et conformité.", routes: "Auditeur Supabase; validation propriétaire/juridique si nécessaire.", evidence: "Surface, permission, donnée exposée et preuve de contrôle." },
  { id: "quality", title: "Qualité & performance", scope: "Régression, accessibilité, compatibilité, fiabilité et vitesse.", technical: "Build, tests ciblés, Playwright, clavier, contraste, FPS et poids HTML.", routes: "Vérificateur + spécialiste du domaine modifié.", evidence: "Commande/résultat, appareil, navigateur, scénario et seuil." },
  { id: "governance", title: "Gouvernance & agents", scope: "Instructions, responsabilités, skills, autorisations et cohérence documentaire.", technical: "Claude Code, agents, hooks, MCP, hiérarchie des sources et suivi.", routes: "Orchestrateur; mainteneur des règles pour les changements de politique.", evidence: "Fichier de règle, agent concerné, conflit observé et proposition." }
];
const timeline = [
  ["09/12/2026", "Nouvelle direction « Deep Space » : référentiel maître adopté", "D9-13 à D9-20 : grand public en plus des agences, outil privé, Y2K retirée, DESIGN.md v2.0, feuille de route en 4 phases.", "active"],
  ["09/12/2026", "Control Center 0.5.0 : lancement par double-clic, registre resynchronisé", "serveur.mjs et lancer-control-center.bat ; registre réécrit depuis SUIVI.md et IDEES.md ; le dossier audit/ est archivé.", "active"],
  ["08/12/2026", "Audit complet : décisions D1 à D8 et plan L1 à L12", "28 constats (0 critique, 5 hautes) ; PR #191 ; Control Center gardé comme vue dérivée (D5).", "done"],
  ["08/12/2026", "Onglets réorganisés (2.0.52) et correctif de la Carte (2.0.53)", "PR #189 et #190 ; la Carte est validée par l'utilisateur sur ses vraies données, la réorganisation attend son verdict.", "active"],
  ["07/12/2026", "Orbites de la Carte (2.0.51), Control Center 0.4 et verdict D6", "PR #185 à #188, travail hors session avec Codex ; D6 validé par l'utilisateur.", "done"],
  ["05/12/2026", "Lot B Supabase en production ; campagne design D0 à D6", "Lot B lancé par l'utilisateur dans le SQL Editor ; D0 à D5 fusionnés (PR #173 à #184).", "done"],
  ["30/11/2026", "Y2K DREAMSCAPE devient la direction officielle", "DESIGN.md v1.1 est la référence visuelle selon la hiérarchie documentaire.", "done"]
];
const references = [
  ["CLAUDE.md", "Règles, hiérarchie, architecture", "d81142850d6a3f48bdcc5903e098e4c80d207c1"],
  ["SUIVI.md", "État, décisions, PR et prochaines étapes", ""],
  ["DESIGN.md", "Direction artistique Deep Space v2.0", ""],
  ["PRODUCT.md", "Positionnement et périmètre produit", ""],
  ["PLAN-AUDIT-OVERLAP.md", "Dossiers d'audit et état", ""],
  ["PLAN-REFONTE-V2.md", "Historique (Y2K, remplacé le 09/12)", ""],
  ["CALCULS.md", "Formules, données et limites", ""],
  [".claude/agents/orchestrateur.md", "Routage, contrôle et autorisations", ""],
  ["CONFORMITE.md", "Vie privée et conditions Twitch", ""],
  ["captures-c0/decisions/DECISIONS-02-12.md", "Décisions consolidées et écarts", ""]
];
const decisions = [
  ["D1", "Rétention alignée sur 7, 1, 3, 3 jours", "Défauts du code et texte de l'alerte de stockage ; exécutée par L7, après la séance de lecture seule D8."],
  ["D2", "Horaires de présence arrondis à la minute", "À l'ingestion, après vérification que build_lives n'a pas besoin de la milliseconde ; le sel quotidien reste écarté."],
  ["D3", "Table words filtrée à l'ingestion", "Adresses, mélanges lettres-chiffres, mots rares ; citée dans CONFORMITE.md §1."],
  ["D4", "Code du tableau de 16 caractères au moins", "Après vérification que le code en service les a."],
  ["D5", "control-center/ gardé comme vue dérivée", "SUIVI.md et IDEES.md font foi ; lancement local seulement (127.0.0.1)."],
  ["D6", "CI GitHub Actions et protection de main", "npm ci, tsc, npm test, test de fumée de la Carte, numéro de version."],
  ["D7", "Ménage des branches et worktrees par un script", "Lancé par l'utilisateur ; b3d-9 et lot4a-hero gardés."],
  ["D8", "Séance de lecture seule sur la production", "Transaction read only, statement_timeout, sans query_logs ; le test d'en-têtes par RPC demande un accord à part."]
];
const contradictions = [
  ["C-01", "En-tête de SUIVI.md encore daté du 07/12", "La section « Reprise » est à jour au 08/12 ; le registre suit la section la plus récente."],
  ["C-02", "Rétention : 7 et 14 jours contre 7, 1, 3, 3", "CLAUDE.md garde la formule du 02/12 ; D1 (08/12) tranche 7, 1, 3, 3. Valeurs de config.json à confirmer par l'utilisateur."],
  ["C-03", "Version du tableau de bord dans CLAUDE.md", "Le fichier dit « 2.0.45 depuis le 05/12 » ; app/package.json porte 2.0.53."]
];
const recommendations = [
  { id: "REC-01", urgency: "Haute", title: "Donner le verdict sur la réorganisation des onglets (2.0.52)", why: "Livrée le 08/12 ; la validation produit n'est pas consignée.", next: "Regarder Vue d'ensemble, Audiences, Par chaîne et Réglages sur les vraies données, puis consigner : validé, validé sous conditions ou refusé.", refs: ["CH-02", "ATT-01", "DEC-CARTE"] },
  { id: "REC-02", urgency: "Haute", title: "Relire et fusionner L1 (PR #192)", why: "Régression d'Audiences de la 2.0.52 : la page lit les données de la Vue d'ensemble, périmées après un changement de période.", next: "Vérifier à l'écran, fusionner, puis lancer L2 (test de fumée).", refs: ["L1", "L2"] },
  { id: "REC-03", urgency: "Haute", title: "Autoriser la séance de lecture seule sur la production", why: "Elle précède D1 (rétention) et L7 ; l'accord de principe est donné (D8), la séance reste à faire.", next: "Lancer AUD-D8 avec le skill overlap-supabase-auditor ; consigner les tailles de tables et les droits.", refs: ["AUD-D8", "DEC-D8", "L7"] },
  { id: "REC-04", urgency: "Haute", title: "Faire la validation D0 à D9 sur données et appareils réels", why: "Le suivi rapporte l'intégration ; la vérification réelle et l'acceptation utilisateur restent distinctes (butoir du 20/12).", next: "Regarder les versions 2.0.43 à 2.0.50, joindre les résultats, consigner séparément la validation produit ; couper D9 puis D8 si le temps manque.", refs: ["CH-01", "ATT-02", "ATT-03", "ECH-01"] },
  { id: "REC-05", urgency: "Normale", title: "Confirmer la rétention réelle dans config.json", why: "Les valeurs documentées (7, 1, 3, 3) ne remplacent pas la configuration active, que l'agent ne peut pas lire.", next: "Relever les valeurs sur le PC du collecteur et les consigner.", refs: ["DEC-RETENTION", "DEC-D1"] },
  { id: "REC-06", urgency: "Normale", title: "Planifier l'échéance du 23/12 (trajectoire à 30 jours)", why: "Premier calcul statistique de l'étude ; jamais une prédiction.", next: "Lancer S1 pour cadrer les métriques, puis prévoir la trajectoire dans le rapport mensuel.", refs: ["ECH-02", "S1"] },
  { id: "REC-07", urgency: "Basse", title: "Écrire puis lancer le script de ménage git", why: "L'audit du dépôt signale des branches fusionnées et des worktrees non commités.", next: "L10 écrit le script ; l'utilisateur le lance.", refs: ["L10", "ATT-10"] }
];
const workstreams = [
  { id: "W-01", title: "Campagne design D0 à D9", description: "Lots livrés ; verdicts sur données réelles et appareils à consigner, butoir du 20/12.", ids: ["CH-01", "D0", "D1", "D2", "D3", "D5", "D4", "D6", "D7", "D8", "D9", "ATT-02", "ATT-03", "ECH-01"] },
  { id: "W-02", title: "Onglets et Carte (2.0.51 à 2.0.53)", description: "Réorganisation livrée le 08/12, Carte corrigée ; verdict de la réorganisation en attente.", ids: ["CH-02", "CH-03", "CH-04", "DEC-CARTE", "ATT-01"] },
  { id: "W-03", title: "Audit complet : corrections L1 à L12", description: "Un lot à la fois sur « lance » ; L1 en revue (PR #192).", ids: ["CH-06", "L1", "AUD-D8", "L2", "L3", "L7", "CC1", "L9", "L4", "L8", "L5", "L6", "L10", "L11", "L12"] },
  { id: "W-04", title: "Décisions du 08/12 et règles en vigueur", description: "D1 à D8 validées par l'utilisateur ; exécution portée par les lots L.", ids: ["DEC-D1", "DEC-D2", "DEC-D3", "DEC-D4", "DEC-D5", "DEC-D6", "DEC-D7", "DEC-D8", "DEC-RETENTION", "DEC-OSOS", "DEC-PUBLIC"] },
  { id: "W-05", title: "Étude statistique S1 à S5", description: "Après la campagne design et l'audit ; trajectoire à 30 jours le 23/12.", ids: ["CH-07", "S1", "S2", "S3", "S4", "S5", "ECH-02"] },
  { id: "W-06", title: "Agences, rapport mensuel et prospection", description: "Fin décembre à janvier ; rendez-vous et premier client.", ids: ["CH-08", "ECH-03", "ATT-04"] },
  { id: "W-07", title: "Control Center", description: "Vue dérivée de SUIVI.md et IDEES.md ; lancement par double-clic.", ids: ["CH-05", "CC2", "META-001"] },
  { id: "W-08", title: "À regarder et à vérifier", description: "Contrôles, alertes et vérifications qui attendent l'utilisateur ou une séance de lecture.", ids: ["ECH-04", "ATT-05", "ATT-06", "ATT-07", "ATT-08", "ATT-09", "ATT-10", "VER-01", "VER-02", "VER-03", "VER-04", "VER-05"] }
];
const $ = function(selector) { return document.querySelector(selector); };
const esc = function(value) { return String(value == null ? "" : value).replace(/[&<>"']/g, function(c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); };
function parseCsv(text) {
  const rows = [], headers = []; let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], next = text[i + 1];
    if (c === '"' && quoted && next === '"') { cell += '"'; i++; continue; }
    if (c === '"') { quoted = !quoted; continue; }
    if (c === "," && !quoted) { row.push(cell); cell = ""; continue; }
    if ((c === "\n" || c === "\r") && !quoted) { if (c === "\r" && next === "\n") i++; row.push(cell); if (row.some(Boolean)) rows.push(row); row = []; cell = ""; continue; }
    cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  if (!rows.length) return [];
  headers.push.apply(headers, rows.shift());
  return rows.map(function(values) { const result = {}; headers.forEach(function(header, i) { result[header] = values[i] || ""; }); return result; });
}
function norm(value) { return String(value || "").toLowerCase(); }
function loadLocalState() {
  try {
    state.overrides = JSON.parse(localStorage.getItem(STORAGE_OVERRIDES) || "{}");
    state.history = JSON.parse(localStorage.getItem(STORAGE_HISTORY) || "[]");
    state.ideas = JSON.parse(localStorage.getItem(STORAGE_IDEAS) || "[]");
  } catch (error) { state.overrides = {}; state.history = []; state.ideas = []; }
}
function applyLocalState() {
  state.rows = state.rows.map(function(row) {
    const override = state.overrides[row.id];
    if (!override) return row;
    return Object.assign({}, row, { statut_prudent: override.statut_prudent || row.statut_prudent, validation_utilisateur: override.validation_utilisateur || row.validation_utilisateur, prochaine_action: override.note ? override.note : row.prochaine_action, prochaine_action_source: row.prochaine_action, local_override: true });
  });
}
function saveLocalOverride(id, status, validation, note) {
  const previous = state.rows.find(function(row) { return row.id === id; });
  const now = new Date().toISOString();
  state.overrides[id] = { statut_prudent: status, validation_utilisateur: validation, note: note, updatedAt: now };
  state.history.unshift({ id: id, before: previous ? previous.statut_prudent : "", after: status, validation: validation, note: note, at: now });
  state.history = state.history.slice(0, 100);
  localStorage.setItem(STORAGE_OVERRIDES, JSON.stringify(state.overrides));
  localStorage.setItem(STORAGE_HISTORY, JSON.stringify(state.history));
}
function statusOptions(current) {
  const options = ["à faire", "en cours", "en revue", "bloqué", "abandonné", "terminé techniquement"];
  return options.map(function(option) { return '<option' + (option === current ? " selected" : "") + '>' + option + '</option>'; }).join("");
}
function validationOptions(current) {
  const options = ["non demandée", "en attente", "validée", "validée sous conditions", "refusée"];
  return options.map(function(option) { return '<option' + (option === current ? " selected" : "") + '>' + option + '</option>'; }).join("");
}
function stateClass(value) {
  const s = norm(value);
  if (s.includes("bloqué") || s.includes("contradic") || s.includes("inconnu") || s.includes("non accessible") || s.includes("arbitr")) return "red";
  if (s.includes("livré") || s.includes("terminé") || s.includes("documenté")) return "green";
  if (s.includes("en revue") || s.includes("proposé") || s.includes("planif") || s.includes("confirmer") || s.includes("attend") || s.includes("partiel") || s.includes("faire")) return "amber";
  return "cyan";
}
function isAttention(row) { const s = norm(row.statut_prudent); return s.includes("bloqué") || s.includes("contradic") || s.includes("inconnu") || s.includes("à confirmer") || s.includes("arbitr") || s.includes("non accessible") || norm(row.validation_utilisateur) === "en attente"; }
function needsValidation(row) { const value = norm(row.validation_utilisateur); return value && !value.startsWith("non") && !value.includes("validée"); }
function renderMetrics() {
  const total = state.rows.length, attention = state.rows.filter(isAttention).length, p0 = state.rows.filter(function(r) { return r.priorite === "P0"; }).length, validation = state.rows.filter(needsValidation).length;
  const values = [["Tâches suivies", total, "vue dérivée de SUIVI.md et IDEES.md"], ["Points en attente", attention, "bloqués ou validation attendue"], ["Priorité immédiate", p0, "entrées P0"], ["Validation attendue", validation, "accord produit non établi"]];
  $("#metrics").innerHTML = values.map(function(item) { return '<div class="metric"><span class="metric-label">' + item[0] + '</span><strong class="metric-value">' + item[1] + '</strong><span class="metric-note">' + item[2] + '</span></div>'; }).join("");
  $("#nav-count").textContent = total;
}
function renderAttention() {
  const rows = state.rows.filter(isAttention).sort(function(x, y) { return String(x.priorite).localeCompare(String(y.priorite)); }).slice(0, 5);
  $("#attention-list").innerHTML = rows.map(function(r) { return '<div class="attention"><span class="attention-id">' + esc(r.id) + '</span><span class="attention-title">' + esc(r.chantier_ou_tache) + '</span><span class="attention-state">' + esc(r.statut_prudent) + '</span></div>'; }).join("") || '<p class="muted">Aucun point signalé.</p>';
}
function renderBars() {
  const groups = [["En attente / bloqué", isAttention, "red"], ["Terminé techniquement", function(r) { return ["livré", "documenté", "terminé"].some(function(x) { return norm(r.statut_prudent).includes(x); }); }, "green"], ["À faire / planifié", function(r) { return !isAttention(r) && !["livré", "documenté", "terminé"].some(function(x) { return norm(r.statut_prudent).includes(x); }); }, "cyan"]];
  const max = Math.max.apply(null, groups.map(function(g) { return state.rows.filter(g[1]).length; }).concat([1]));
  $("#status-bars").innerHTML = groups.map(function(g) { const count = state.rows.filter(g[1]).length; return '<div class="bar-row"><span>' + g[0] + '</span><div class="bar-track"><div class="bar-fill" style="width:' + count / max * 100 + '%;background:var(--' + g[2] + ')"></div></div><b>' + count + '</b></div>'; }).join("");
}
// Étape d'une ligne : règle partagée avec l'audit et les tests (regroupement.js).
function taskBucket(row) { return Regroupement.etape(row); }
function workstreamState(items) {
  const counts = { done: 0, active: 0, todo: 0 };
  items.forEach(function(item) { counts[taskBucket(item)] += 1; });
  if (counts.done === items.length) return { key: "done", label: "Réalisé selon les sources" };
  if (counts.done > 0 || counts.active > 0) return { key: "active", label: "En cours / à confirmer" };
  return { key: "todo", label: "À réaliser / planifié" };
}
// Pastilles d'une ligne : état, validation, autorisation, maturité, suspension, anomalies. Le Control Center
// représente des autorisations consignées ailleurs (SUIVI.md, décisions) ; il n'en accorde aucune.
const AUTH_TAG = { "accordée": "green", "non accordée": "red", "non requise": "cyan", "indéterminée": "amber" };
function rowTags(row, anomalies) {
  const lu = Marqueurs.de(row), a = Marqueurs.autorisation(row), tags = [];
  // Sans marqueur, l'autorisation est « indéterminée » : affichée pour les lots ouverts (ceux qui exécutent), comme l'audit.
  if (a.explicite || a.invalide || (row.type === "lot" && Regroupement.categorie(row) === "ouvert")) tags.push('<span class="tag ' + AUTH_TAG[a.etat] + '" title="' + esc(a.invalide ? "Marqueur invalide sur la ligne : autorisation indéterminée" : a.explicite ? "Autorisation consignée : " + a.etat + (a.source ? " (" + a.source + ")" : "") : "Aucun marqueur AUTORISATION : indéterminée, jamais « autorisé » par défaut") + '">autorisation ' + esc(a.etat) + (a.source ? " · " + esc(a.source) : "") + '</span>');
  if (lu.marqueurs.SUSPENDU) tags.push('<span class="tag violet" title="' + esc(lu.marqueurs.REPRISE ? "Reprise : " + lu.marqueurs.REPRISE : "Suspendu, ni abandonné ni bloqué") + '">suspendu · ' + esc(lu.marqueurs.SUSPENDU) + '</span>');
  if (lu.marqueurs["BLOQUÉ PAR"]) tags.push('<span class="tag red">bloqué par ' + esc(lu.marqueurs["BLOQUÉ PAR"]) + '</span>');
  if (lu.marqueurs["MATURITÉ"]) tags.push('<span class="tag cyan">maturité ' + esc(lu.marqueurs["MATURITÉ"]) + '</span>');
  const errs = (anomalies[row.id] || []).filter(function(x) { return x.gravite === "erreur"; });
  if (errs.length) tags.push('<span class="tag red" title="' + esc(errs.map(function(x) { return x.detail; }).join(" ; ")) + '">⚠ ' + errs.length + ' anomalie' + (errs.length > 1 ? "s" : "") + '</span>');
  return tags.join(" ");
}
function rowLinks(row, rattachement, byId) {
  const parts = [], d = Regroupement.deps(row);
  const tech = d.filter(function(id) { return !(byId[id] && byId[id].type === "chantier"); });
  if (tech.length) parts.push("dépend de " + tech.map(function(id) { const t = byId[id]; return esc(id) + (t ? " (" + esc(t.statut_prudent) + ")" : " (inconnu)"); }).join(", "));
  if (rattachement && rattachement.secondaires.length) parts.push("aussi lié à " + rattachement.secondaires.map(function(x) { return esc(x.cle) + " via " + esc(x.via); }).join(", "));
  return parts.length ? '<small class="row-links">' + parts.join(" · ") + '</small>' : "";
}
function anomaliesById() {
  const map = {};
  state.anomalies.forEach(function(x) { (map[x.id] = map[x.id] || []).push(x); });
  return map;
}
function renderProgress() {
  // Groupes calculés depuis le registre (regroupement.js, ENV-C C-2 et C-3) : chaque ligne retenue apparaît une fois,
  // les groupes W-01 à W-08 restent des alias, les rattachements secondaires sont affichés sans double comptage.
  const filtre = ($("#progress-filter") && $("#progress-filter").value) || "ouverts";
  const v = Regroupement.vue(state.rows, workstreams, filtre), anomalies = anomaliesById();
  const byId = {}; state.rows.forEach(function(row) { if (!(row.id in byId)) byId[row.id] = row; });
  const indexOf = new Map(state.rows.map(function(row, i) { return [row, i]; }));
  const complets = {}; v.regroupement.groupes.forEach(function(g) { complets[g.cle] = g.lignes; });
  const groups = v.groupes.map(function(g) {
    const orphan = g.cle === Regroupement.NON_RATTACHEES;
    const eyebrow = orphan ? "À rattacher" : [g.chantier ? g.chantier.id : null, g.alias ? g.alias.id : null].filter(Boolean).join(" · ") + (g.parent ? " · sous-chantier de " + g.parent : "");
    const title = orphan ? "Non rattachées" : g.alias ? g.alias.title : g.chantier.chantier_ou_tache;
    const description = orphan ? "Lignes du registre sans chantier ni dépendance rattachée : à relier dans registry.csv." : g.alias ? g.alias.description : (g.chantier.statut_prudent || "");
    return { stream: { id: esc(eyebrow), title: esc(title), description: esc(description) }, items: g.lignes, counts: g.comptes, state: workstreamState(complets[g.cle] || g.lignes) }; // état du chantier entier, quel que soit le filtre
  });
  const pc = v.parCategorie, label = { ouverts: "travaux ouverts", suspendus: "chantiers suspendus", historique: "historique", termines: "terminés", abandonnes: "abandonnés", tout: "vue complète" }[filtre];
  $("#progress-scope").textContent = v.totaux.lignes + " ligne(s) affichée(s), " + label + ". Registre : " + state.rows.length + " lignes : " + pc.ouvert + " ouvertes (autorisées ou non), " + pc.suspendu + " suspendues (exclues des travaux ouverts), " + pc["terminé"] + " terminées, " + pc["abandonné"] + " abandonnées. Rien n'est supprimé.";
  $("#progress-metrics").innerHTML = [
    ["Chantiers suivis", groups.length, "regroupements affichés"],
    ["Réalisé selon les sources", v.totaux.done, "preuve ou état livré rapporté"],
    ["En cours / à confirmer", v.totaux.active, "réserves, contradictions ou validation"],
    ["À réaliser / planifié", v.totaux.todo, "prochaines tâches identifiées"]
  ].map(function(item) { return '<div class="metric"><span class="metric-label">' + item[0] + '</span><strong class="metric-value">' + item[1] + '</strong><span class="metric-note">' + item[2] + '</span></div>'; }).join("");
  const errs = state.anomalies.filter(function(x) { return x.gravite === "erreur"; }), todo = state.anomalies.filter(function(x) { return x.gravite === "à compléter"; }), info = state.anomalies.filter(function(x) { return x.gravite === "information"; });
  $("#registry-check").innerHTML = '<details><summary><b>Contrôle du registre</b> · ' + errs.length + ' anomalie(s), ' + todo.length + ' à compléter, ' + info.length + ' information(s)</summary><ul>' + state.anomalies.map(function(x) { return '<li><span class="tag ' + (x.gravite === "erreur" ? "red" : x.gravite === "à compléter" ? "amber" : "cyan") + '">' + esc(x.gravite) + '</span> <b>' + esc(x.id) + '</b> ' + esc(x.detail) + '</li>'; }).join("") + '</ul><p class="muted">Même contrôle que <code>node scripts/audit-projet.mjs</code>. Une anomalie ne retire aucune ligne de l\'écran.</p></details>';
  $("#workstream-board").innerHTML = groups.map(function(group) {
    const list = group.items.map(function(item) { const bucket = taskBucket(item); return '<li><span class="mini-dot ' + bucket + '"></span><span><b>' + esc(item.id) + '</b> ' + esc(item.chantier_ou_tache) + ' ' + rowTags(item, anomalies) + rowLinks(item, v.rattachements[indexOf.get(item)], byId) + '</span><em>' + (bucket === "done" ? "réalisé" : bucket === "active" ? "à confirmer" : "à faire") + '</em></li>'; }).join("");
    const owners = Array.from(new Set(group.items.map(function(item) { return item.responsable || "À attribuer"; }))).join(", "), dependencyCount = group.items.filter(function(item) { return item.dependances; }).length;
    return '<article class="workstream ' + group.state.key + '"><div class="workstream-head"><div><p class="eyebrow">' + group.stream.id + '</p><h2>' + group.stream.title + '</h2><p>' + group.stream.description + '</p></div><span class="tag ' + (group.state.key === "done" ? "green" : group.state.key === "active" ? "amber" : "cyan") + '">' + group.state.label + '</span></div><div class="workstream-counts"><span><b>' + group.counts.done + '</b> réalisé</span><span><b>' + group.counts.active + '</b> en cours</span><span><b>' + group.counts.todo + '</b> à faire</span></div><div class="workstream-meta"><span><b>Responsable(s)</b> ' + esc(owners) + '</span><span><b>Dépendances</b> ' + dependencyCount + ' tâche(s) liées</span></div><ul>' + list + '</ul></article>';
  }).join("") || '<p class="muted">Aucune ligne pour ce filtre.</p>';
}
function renderTimeline() {
  const sourceItems = timeline.map(function(item) { return '<div class="timeline-item"><span class="timeline-date">' + item[0] + '</span><span class="timeline-node ' + item[3] + '"></span><div><h3>' + item[1] + '</h3><p>' + item[2] + '</p></div></div>'; }).join("");
  const localItems = state.history.slice(0, 8).map(function(item) { return '<div class="timeline-item local"><span class="timeline-date">' + new Date(item.at).toLocaleDateString("fr-FR") + '</span><span class="timeline-node active"></span><div><h3>Modification locale ' + esc(item.id) + '</h3><p>' + esc(item.before) + ' → ' + esc(item.after) + (item.note ? " · " + esc(item.note) : "") + '</p></div></div>'; }).join("");
  $("#timeline").innerHTML = sourceItems + (localItems ? '<p class="timeline-label">Historique de ce navigateur</p>' + localItems : "");
}
function renderDisciplines() {
  $("#discipline-grid").innerHTML = disciplines.map(function(d) {
    return '<article class="discipline-card"><div class="discipline-title"><span class="discipline-icon">' + esc(d.id.slice(0, 2).toUpperCase()) + '</span><div><p class="eyebrow">' + esc(d.id) + '</p><h2>' + esc(d.title) + '</h2></div></div><p>' + esc(d.scope) + '</p><div class="discipline-detail"><b>Domaines techniques</b><span>' + esc(d.technical) + '</span></div><div class="discipline-detail"><b>Routage</b><span>' + esc(d.routes) + '</span></div><div class="discipline-detail"><b>Preuve utile</b><span>' + esc(d.evidence) + '</span></div></article>';
  }).join("");
  $("#idea-primary").innerHTML = '<option value="">Choisir la discipline principale</option>' + disciplines.map(function(d) { return '<option value="' + d.id + '">' + esc(d.title) + '</option>'; }).join("");
  $("#idea-domains").innerHTML = disciplines.map(function(d) { return '<label class="domain-option"><input type="checkbox" name="domains" value="' + d.id + '"><span>' + esc(d.title) + '</span></label>'; }).join("");
  renderIdeas();
}
function renderIdeas() {
  $("#idea-count").textContent = state.ideas.length;
  if (!state.ideas.length) { $("#idea-inbox").innerHTML = '<div class="sync-placeholder"><p>Aucune proposition locale pour le moment. Utilisez le formulaire pour commencer un triage.</p></div>'; return; }
  $("#idea-inbox").innerHTML = state.ideas.map(function(idea) {
    const names = [idea.primary].concat(idea.domains || []).filter(function(id, i, all) { return id && all.indexOf(id) === i; }).map(function(id) { const d = disciplines.find(function(item) { return item.id === id; }); return d ? d.title : id; });
    const primary = disciplines.find(function(d) { return d.id === idea.primary; });
    return '<article class="idea-card"><div class="idea-card-head"><span class="tag cyan">' + esc(idea.id) + '</span><select data-idea-status="' + esc(idea.id) + '" aria-label="État de ' + esc(idea.id) + '">' + ["À analyser", "En analyse", "À planifier", "Retenue", "Écartée"].map(function(s) { return '<option' + (idea.status === s ? " selected" : "") + '>' + s + '</option>'; }).join("") + '</select></div><h3>' + esc(idea.title) + '</h3><span class="idea-kind">' + esc(idea.kind) + '</span><p>' + esc(idea.description) + '</p><div class="idea-tags">' + names.map(function(name) { return '<span class="tag amber">' + esc(name) + '</span>'; }).join("") + '</div><div class="idea-analysis"><b>Routage initial</b><span>Responsable suggéré : ' + esc(primary ? primary.routes : "à déterminer") + '</span><span>À examiner : impacts sur code et données, dépendances, risques, critères de validation et preuve attendue.</span>' + (idea.evidence ? '<span>Contexte/preuve : ' + esc(idea.evidence) + '</span>' : "") + '</div><small>Reçue ' + new Date(idea.createdAt).toLocaleString("fr-FR") + ' · conservée dans ce navigateur</small></article>';
  }).join("");
}
function submitIdea(event) {
  event.preventDefault();
  const form = event.target, data = new FormData(form), title = String(data.get("title") || "").trim(), description = String(data.get("description") || "").trim(), primary = String(data.get("primary") || "");
  const domains = data.getAll("domains").map(String);
  if (!title || !description || !primary) return;
  const sequence = state.ideas.length + 1, id = "IDEA-" + String(sequence).padStart(3, "0");
  state.ideas.unshift({ id: id, title: title, kind: String(data.get("kind") || "Correction"), description: description, primary: primary, domains: domains, evidence: String(data.get("evidence") || "").trim(), status: "À analyser", createdAt: new Date().toISOString() });
  localStorage.setItem(STORAGE_IDEAS, JSON.stringify(state.ideas));
  form.reset(); renderIdeas();
}
function renderRegistry() {
  const q = norm($("#registry-search").value), type = $("#type-filter").value, status = $("#status-filter").value, priority = $("#priority-filter").value, category = $("#category-filter").value, anomalies = anomaliesById();
  const filtered = state.rows.filter(function(r) { return (!q || Object.values(r).some(function(v) { return norm(v).includes(q); })) && (!type || r.type === type) && (!status || r.statut_prudent === status) && (!priority || r.priorite === priority) && (!category || Regroupement.categorie(r) === category); });
  $("#registry-summary").textContent = filtered.length + " entrée" + (filtered.length > 1 ? "s" : "") + " affichée" + (filtered.length > 1 ? "s" : "") + " sur " + state.rows.length;
  $("#empty-registry").classList.toggle("hidden", filtered.length > 0);
  $("#registry-body").innerHTML = filtered.map(function(r) {
    const open = state.openRow === r.id, local = state.overrides[r.id], detail = open ? '<tr class="detail-row"><td colspan="7"><div class="detail"><div><b>Dépendances</b><p>' + esc(r.dependances || "Aucune indiquée") + '</p></div><div><b>Preuve disponible</b><p>' + esc(r.preuve_disponible) + '</p></div><div><b>Prochaine action</b><p>' + esc(r.prochaine_action) + '</p></div><div><b>Autorisation, suspension, maturité</b><p>' + (rowTags(r, anomalies) || "—") + '</p></div><div><b>Contrôle</b><p>' + esc((anomalies[r.id] || []).map(function(x) { return x.gravite + " : " + x.detail; }).join(" ; ") || "Aucune remarque") + '</p></div><div><b>Responsable</b><p>' + esc(r.responsable || "À attribuer") + '</p></div><div class="detail-edit"><b>État local</b><select data-edit-status="' + esc(r.id) + '">' + statusOptions(r.statut_prudent) + '</select><b>Validation produit</b><select data-edit-validation="' + esc(r.id) + '">' + validationOptions(r.validation_utilisateur) + '</select><input data-edit-note="' + esc(r.id) + '" placeholder="Note ou prochaine action" value="' + esc(local && local.note ? local.note : "") + '" /><button class="button secondary save-edit" data-save-edit="' + esc(r.id) + '">Enregistrer localement</button><small>Conservé dans ce navigateur uniquement</small></div></div></td></tr>' : "";
    return '<tr><td>' + esc(r.id) + '</td><td>' + esc(r.chantier_ou_tache) + (r.local_override ? ' <span class="tag cyan">local</span>' : '') + '</td><td><span class="tag ' + stateClass(r.statut_prudent) + '">' + esc(r.statut_prudent) + '</span>' + (norm(r.preuve_disponible).startsWith("rapporté") ? ' <span class="tag amber" title="État tiré d un document, pas encore recoupé">rapporté</span>' : '') + '</td><td><span class="tag ' + (r.priorite === "P0" ? "red" : r.priorite === "P1" ? "amber" : "cyan") + '">' + esc(r.priorite) + '</span></td><td>' + esc(r.responsable) + '</td><td>' + esc(r.validation_utilisateur) + '</td><td><button class="row-toggle" data-row="' + esc(r.id) + '" aria-label="Afficher les détails">' + (open ? "−" : "+") + '</button></td></tr>' + detail;
  }).join("");
}
function populateFilters() {
  const types = Array.from(new Set(state.rows.map(function(r) { return r.type; }))).sort(), statuses = Array.from(new Set(state.rows.map(function(r) { return r.statut_prudent; }))).sort();
  $("#type-filter").innerHTML += types.map(function(v) { return '<option value="' + esc(v) + '">' + esc(v) + '</option>'; }).join("");
  $("#status-filter").innerHTML += statuses.map(function(v) { return '<option value="' + esc(v) + '">' + esc(v) + '</option>'; }).join("");
}
function renderDecisions() {
  $("#decision-list").innerHTML = decisions.map(function(d) { return '<div class="decision-item"><span class="decision-code">' + d[0] + '</span><div><strong>' + d[1] + '</strong><p>' + d[2] + '</p></div></div>'; }).join("");
  $("#contradiction-list").innerHTML = contradictions.map(function(d) { return '<div class="decision-item"><span class="decision-code">' + d[0] + '</span><div><strong>' + d[1] + '</strong><p>' + d[2] + '</p></div></div>'; }).join("");
  renderRecommendations();
}
function renderRecommendations() {
  const filter = $("#urgency-filter").value;
  const shown = recommendations.filter(function(item) { return !filter || item.urgency === filter; });
  $("#recommendation-count").textContent = shown.length + " recommandation" + (shown.length > 1 ? "s" : "") + " affichée" + (shown.length > 1 ? "s" : "") + " sur " + recommendations.length;
  $("#recommendation-list").innerHTML = shown.map(function(item) {
    const level = item.urgency === "Bloquante" ? "red" : item.urgency === "Haute" ? "amber" : item.urgency === "Normale" ? "cyan" : "green";
    return '<article class="recommendation-item"><div class="recommendation-item-head"><span class="decision-code">' + esc(item.id) + '</span><span class="tag ' + level + '">Urgence ' + esc(item.urgency) + '</span></div><div class="recommendation-content"><h3>' + esc(item.title) + '</h3><p>' + esc(item.why) + '</p><div class="recommendation-next"><b>Prochaine étape suggérée</b><span>' + esc(item.next) + '</span></div><small>Justification liée au registre : ' + item.refs.map(esc).join(" · ") + '</small></div></article>';
  }).join("") || '<p class="muted">Aucune recommandation à ce niveau.</p>';
}
function renderReferences() {
  $("#reference-grid").innerHTML = references.map(function(r) { return '<article class="reference"><h3>' + esc(r[0]) + '</h3><p>' + esc(r[1]) + '</p><small>main' + (r[2] ? ' · ' + esc(r[2]) : '') + '</small></article>'; }).join("");
}
function openVisualDatabase() {
  if (!window.indexedDB) return Promise.reject(new Error("Le stockage de fichiers de ce navigateur n'est pas disponible."));
  if (visualDbPromise) return visualDbPromise;
  visualDbPromise = new Promise(function(resolve, reject) {
    const request = indexedDB.open(VISUAL_DB_NAME, 1);
    request.onupgradeneeded = function() { if (!request.result.objectStoreNames.contains(VISUAL_STORE_NAME)) request.result.createObjectStore(VISUAL_STORE_NAME, { keyPath: "id" }); };
    request.onsuccess = function() { resolve(request.result); };
    request.onerror = function() { reject(request.error || new Error("Impossible d'ouvrir la bibliothèque visuelle.")); };
  });
  return visualDbPromise;
}
async function readVisualReferences() {
  const db = await openVisualDatabase();
  return new Promise(function(resolve, reject) {
    const request = db.transaction(VISUAL_STORE_NAME, "readonly").objectStore(VISUAL_STORE_NAME).getAll();
    request.onsuccess = function() { resolve(request.result.sort(function(a, b) { return b.createdAt.localeCompare(a.createdAt); })); };
    request.onerror = function() { reject(request.error || new Error("Impossible de lire la bibliothèque visuelle.")); };
  });
}
async function storeVisualReferences(items) {
  const db = await openVisualDatabase();
  return new Promise(function(resolve, reject) {
    const transaction = db.transaction(VISUAL_STORE_NAME, "readwrite"), store = transaction.objectStore(VISUAL_STORE_NAME);
    items.forEach(function(item) { store.put(item); });
    transaction.oncomplete = function() { resolve(); };
    transaction.onerror = function() { reject(transaction.error || new Error("L'enregistrement des images a échoué.")); };
    transaction.onabort = function() { reject(transaction.error || new Error("L'enregistrement des images a été interrompu.")); };
  });
}
function renderVisualReferences() {
  visualObjectUrls.forEach(function(url) { URL.revokeObjectURL(url); }); visualObjectUrls.clear();
  $("#visual-reference-count").textContent = state.visualReferences.length + " image" + (state.visualReferences.length === 1 ? "" : "s");
  if (!state.visualReferences.length) { $("#visual-reference-grid").innerHTML = '<div class="visual-empty">Aucune image déposée. Ajoute une capture d’écran ou une maquette pour commencer la bibliothèque.</div>'; return; }
  $("#visual-reference-grid").innerHTML = state.visualReferences.map(function(item) {
    const url = URL.createObjectURL(item.blob); visualObjectUrls.set(item.id, url);
    const size = item.size < 1024 * 1024 ? (item.size / 1024).toFixed(0) + " Ko" : (item.size / 1024 / 1024).toFixed(1) + " Mo";
    return '<article class="visual-reference-card"><a class="visual-preview" href="' + url + '" target="_blank" rel="noopener" aria-label="Ouvrir ' + esc(item.name) + '"><img src="' + url + '" alt="Aperçu : ' + esc(item.name) + '" loading="lazy"></a><div class="visual-reference-info"><div class="visual-reference-top"><span class="tag cyan">' + esc(visualCategories[item.category] || "Autre") + '</span><small>' + new Date(item.createdAt).toLocaleDateString("fr-FR") + '</small></div><h3>' + esc(item.name) + '</h3>' + (item.note ? '<p>' + esc(item.note) + '</p>' : '') + '<small>' + size + '</small><a class="button secondary visual-download" href="' + url + '" download="' + esc(item.name) + '">Télécharger le PNG ↓</a></div></article>';
  }).join("");
}
async function initVisualReferences() {
  try { state.visualReferences = await readVisualReferences(); renderVisualReferences(); }
  catch (error) { $("#visual-reference-status").textContent = error.message; $("#visual-reference-grid").innerHTML = '<div class="visual-empty">La bibliothèque de fichiers ne peut pas être ouverte dans ce navigateur.</div>'; }
}
async function submitVisualReferences(event) {
  event.preventDefault();
  const form = event.target, files = Array.from($("#visual-files").files), data = new FormData(form), status = $("#visual-reference-status"), button = form.querySelector("button[type=submit]");
  if (!files.length) { status.textContent = "Choisis au moins un fichier PNG."; return; }
  button.disabled = true; status.textContent = "Vérification et enregistrement des images…";
  try {
    const entries = [];
    for (const file of files) {
      if (file.size > VISUAL_MAX_FILE_SIZE) throw new Error(file.name + " dépasse la limite de 20 Mo.");
      const signature = new Uint8Array(await file.slice(0, 8).arrayBuffer());
      if (signature.length !== 8 || [137, 80, 78, 71, 13, 10, 26, 10].some(function(value, index) { return signature[index] !== value; })) throw new Error(file.name + " n'est pas un PNG valide.");
      const id = "VIS-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
      entries.push({ id: id, name: file.name, category: String(data.get("category") || "current"), note: String(data.get("note") || "").trim(), createdAt: new Date().toISOString(), size: file.size, blob: file });
    }
    await storeVisualReferences(entries);
    state.visualReferences = await readVisualReferences(); renderVisualReferences(); form.reset();
    status.textContent = entries.length + " image" + (entries.length > 1 ? "s" : "") + " ajoutée" + (entries.length > 1 ? "s" : "") + " à cette bibliothèque.";
  } catch (error) { status.textContent = error.message + " Recharge la page et vérifie la bibliothèque avant de réessayer."; }
  finally { button.disabled = false; }
}
function downloadCsv() {
  const header = Object.keys(state.rows[0] || {}).join(","), body = state.rows.map(function(r) { return Object.values(r).map(function(v) { return '"' + String(v).replaceAll('"', '""') + '"'; }).join(","); }).join("\n");
  const blob = new Blob([header + "\n" + body], { type: "text/csv;charset=utf-8" }), link = document.createElement("a");
  link.href = URL.createObjectURL(blob); link.download = "overlap-control-center-registre.csv"; link.click(); URL.revokeObjectURL(link.href);
}
async function syncGithub() {
  const button = $("#sync-github"), result = $("#sync-result"); button.disabled = true; button.innerHTML = "Lecture…";
  try {
    const headers = { Accept: "application/vnd.github+json" };
    const responses = await Promise.all([fetch("https://api.github.com/repos/butturflom/Twitch-collecteur", { headers: headers }), fetch("https://api.github.com/repos/butturflom/Twitch-collecteur/commits/main", { headers: headers })]);
    if (!responses[0].ok) throw new Error("GitHub a répondu " + responses[0].status);
    const repo = await responses[0].json(), commit = responses[1].ok ? await responses[1].json() : {}, date = new Date().toLocaleString("fr-FR");
    const current = { name: repo.full_name, branch: repo.default_branch, pushed_at: repo.pushed_at, updated_at: repo.updated_at, sha: commit.sha || "", readAt: date };
    const previous = JSON.parse(localStorage.getItem("overlap-control-center-github-snapshot") || "null");
    localStorage.setItem("overlap-control-center-github-snapshot", JSON.stringify(current));
    result.innerHTML = '<div class="sync-data"><div><b>Dernière lecture</b><span>' + date + '</span></div><div><b>Branche par défaut</b><span>' + esc(repo.default_branch) + '</span></div><div><b>Visibilité</b><span>' + (repo.private ? "Privé" : "Public") + '</span></div><div><b>Dernier changement</b><span>' + (repo.pushed_at ? new Date(repo.pushed_at).toLocaleDateString("fr-FR") : "—") + '</span></div></div>';
    renderGithubDiff(previous, current);
  } catch (error) {
    result.innerHTML = '<div class="sync-placeholder"><span class="tag red">Erreur</span><p>' + esc(error.message) + '. Le registre local reste disponible.</p></div>';
  } finally { button.disabled = false; button.innerHTML = "Lire GitHub <span>↗</span>"; }
}
function renderGithubDiff(previous, current) {
  if (!previous) { $("#sync-diff").innerHTML = '<div class="diff-note"><span class="tag cyan">Premier instantané</span><p>Ce résultat est maintenant conservé dans ce navigateur. Une prochaine lecture permettra de comparer le SHA du commit et les dates du dépôt.</p></div>'; return; }
  const changes = [];
  if (previous.sha !== current.sha) changes.push("SHA du commit main");
  if (previous.pushed_at !== current.pushed_at) changes.push("date du dernier push");
  if (previous.default_branch !== current.default_branch) changes.push("branche par défaut");
  $("#sync-diff").innerHTML = changes.length ? '<div class="diff-note changed"><span class="tag amber">Changement détecté</span><p>' + esc(changes.join(", ")) + ' depuis la lecture du ' + esc(previous.readAt) + '.</p></div>' : '<div class="diff-note"><span class="tag green">Aucun changement</span><p>Le dépôt correspond au dernier instantané conservé dans ce navigateur.</p></div>';
}
async function readJournal(file, origin) {
  const response = await fetch(file);
  if (!response.ok) throw new Error(String(response.status));
  return parseCsv((await response.text()).replace(/^\uFEFF/, "")).map(function(row) { return Object.assign({ origin: origin }, row); });
}
function frenchDate(iso) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ""); return m ? m[3] + "/" + m[2] + "/" + m[1] : "sans date"; }
function journalItem(date, tags, text, details) {
  return '<li class="journal-item"><span class="journal-date">' + esc(date) + '</span><div><div class="journal-tags">' + tags + '</div><p>' + esc(text) + '</p>' + (details ? '<small>' + esc(details) + '</small>' : '') + '</div></li>';
}
function journalTag(color, text) { return '<span class="tag ' + color + '">' + esc(text) + '</span>'; }
// Fusion des deux journaux. Les valeurs viennent de messages de commit : tout passe par esc().
async function initJournal() {
  const results = await Promise.allSettled([readJournal("data/journal.csv", "note"), readJournal("data/journal-auto.csv", "git")]);
  const messages = [];
  if (results[0].status === "rejected") messages.push("Notes de lot illisibles : data/journal.csv n'a pas pu être chargé.");
  if (results[1].status === "rejected") messages.push("Journal automatique absent : les PR et les versions ne sont pas listées. Relance lancer-control-center.bat, ou node scripts/cc.mjs sync à la racine du projet.");
  const notes = results[0].status === "fulfilled" ? results[0].value.reverse() : [];
  const auto = results[1].status === "fulfilled" ? results[1].value : [];
  const entries = notes.concat(auto).sort(function(a, b) { return String(b.date).localeCompare(String(a.date)); });
  $("#journal-messages").innerHTML = messages.map(function(m) { return '<p class="journal-warning">' + esc(m) + '</p>'; }).join("");
  $("#journal-count").textContent = entries.length + " entrée" + (entries.length > 1 ? "s" : "");
  $("#journal-list").innerHTML = entries.map(function(e) {
    const tags = journalTag(e.origin === "git" ? "cyan" : "green", e.origin) + journalTag("amber", e.type) + (e.ligne_registre ? journalTag("cyan", e.ligne_registre) : "");
    return journalItem(frenchDate(e.date), tags, e.resume, [e.preuve, e.auteur].filter(Boolean).join(" · "));
  }).join("") || '<li class="journal-info">Aucune entrée.</li>';
}
function renderLocalNotes() {
  const notes = state.history.map(function(h) { return { at: h.at, id: h.id, text: h.before + " → " + h.after + " ; validation : " + h.validation, details: h.note }; })
    .concat(state.ideas.map(function(i) { return { at: i.createdAt, id: i.id, text: "Proposition : " + i.title, details: i.status }; }))
    .concat(state.visualReferences.map(function(v) { return { at: v.createdAt, id: "image", text: "Image ajoutée : " + v.name, details: v.note }; }))
    .sort(function(a, b) { return String(b.at).localeCompare(String(a.at)); });
  $("#journal-local").innerHTML = notes.map(function(n) {
    return journalItem(new Date(n.at).toLocaleDateString("fr-FR"), journalTag("amber", "note locale") + journalTag("cyan", n.id), n.text, n.details);
  }).join("") || '<li class="journal-info">Aucune note locale dans ce navigateur.</li>';
}
function navigate() {
  const candidate = (location.hash || "#overview").slice(1), allowed = ["overview", "progress", "disciplines", "registry", "journal", "decisions", "references", "sync"], active = allowed.includes(candidate) ? candidate : "overview";
  document.querySelectorAll(".view").forEach(function(el) { el.classList.toggle("active", el.dataset.panel === active); });
  document.querySelectorAll(".nav-link").forEach(function(el) { el.classList.toggle("active", el.dataset.view === active); });
  if (active === "journal") renderLocalNotes();
}
async function init() {
  loadLocalState();
  let loadError = "";
  try {
    const response = await fetch("data/registry.csv"); if (!response.ok) throw new Error("data/registry.csv introuvable"); state.rows = parseCsv(await response.text()); applyLocalState(); state.anomalies = Regroupement.analyser(state.rows, workstreams);
  } catch (error) { state.rows = []; loadError = "Le registre n'a pas pu être chargé. Lance lancer-control-center.bat à la racine du projet (ouvrir index.html par double-clic ne suffit pas : le navigateur refuse de lire data/registry.csv en file://)."; }
  renderMetrics(); renderAttention(); renderBars(); renderProgress(); renderTimeline(); renderDisciplines(); populateFilters(); renderRegistry(); renderDecisions(); renderReferences();
  if (loadError) { const banner = document.createElement("div"); banner.setAttribute("role", "alert"); banner.textContent = loadError; banner.style.cssText = "position:sticky;top:0;z-index:50;padding:14px 20px;background:#7a1f2b;color:#fff;font:600 15px/1.4 system-ui,sans-serif;text-align:center"; document.body.insertBefore(banner, document.body.firstChild); }
  await initJournal(); await initVisualReferences(); navigate();
}
document.addEventListener("submit", function(event) {
  if (event.target.id === "idea-form") submitIdea(event);
  if (event.target.id === "visual-reference-form") submitVisualReferences(event);
});
document.addEventListener("change", function(event) {
  if (event.target.id === "urgency-filter") { renderRecommendations(); return; }
  if (event.target.id === "visual-files") { $("#visual-reference-status").textContent = event.target.files.length ? event.target.files.length + " PNG sélectionné(s)." : "Aucun fichier sélectionné."; return; }
  const select = event.target.closest("[data-idea-status]");
  if (!select) return;
  const idea = state.ideas.find(function(item) { return item.id === select.dataset.ideaStatus; });
  if (!idea) return;
  idea.status = select.value;
  idea.updatedAt = new Date().toISOString();
  localStorage.setItem(STORAGE_IDEAS, JSON.stringify(state.ideas));
  renderIdeas();
});
document.addEventListener("click", function(event) {
  const row = event.target.closest("[data-row]"); if (row) { state.openRow = state.openRow === row.dataset.row ? null : row.dataset.row; renderRegistry(); }
  const saveButton = event.target.closest("[data-save-edit]");
  if (saveButton) {
    const id = saveButton.dataset.saveEdit, status = document.querySelector("[data-edit-status='" + id + "']").value, validation = document.querySelector("[data-edit-validation='" + id + "']").value, note = document.querySelector("[data-edit-note='" + id + "']").value;
    saveLocalOverride(id, status, validation, note);
    state.rows = state.rows.map(function(row) { return row.id === id ? Object.assign({}, row, { statut_prudent: status, validation_utilisateur: validation, prochaine_action: note || row.prochaine_action, prochaine_action_source: row.prochaine_action_source != null ? row.prochaine_action_source : row.prochaine_action, local_override: true }) : row; });
    state.anomalies = Regroupement.analyser(state.rows, workstreams);
    renderMetrics(); renderAttention(); renderBars(); renderProgress(); renderTimeline(); renderRegistry();
  }
  if (event.target.id === "export-csv") downloadCsv();
  if (event.target.id === "sync-github" || event.target.closest("#sync-github")) syncGithub();
});
document.addEventListener("change", function(event) { if (event.target.id === "progress-filter") renderProgress(); });
["registry-search", "type-filter", "status-filter", "priority-filter", "category-filter"].forEach(function(id) { document.addEventListener("input", function(event) { if (event.target.id === id) renderRegistry(); }); });
window.addEventListener("hashchange", navigate);
const visualDropzone = $("#visual-dropzone");
["dragenter", "dragover"].forEach(function(type) { visualDropzone.addEventListener(type, function(event) { event.preventDefault(); visualDropzone.classList.add("dragging"); }); });
["dragleave", "drop"].forEach(function(type) { visualDropzone.addEventListener(type, function(event) { event.preventDefault(); visualDropzone.classList.remove("dragging"); if (type === "drop" && event.dataTransfer.files.length) { $("#visual-files").files = event.dataTransfer.files; $("#visual-files").dispatchEvent(new Event("change", { bubbles: true })); } }); });
init();
