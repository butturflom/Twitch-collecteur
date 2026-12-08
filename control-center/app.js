const state = { rows: [], openRow: null, overrides: {}, history: [], ideas: [], visualReferences: [] };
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
  ["06/12/2026", "Control Center v0.1 construit", "Les spécifications et le stockage/synchronisation proposés ont été validés; le MVP indépendant est disponible.", "done"],
  ["06/12/2026", "D0 à D9 rapportés comme livrés", "Le suivi annonce les lots de campagne design intégrés; les validations sur données réelles restent séparées.", "active"],
  ["05/12/2026", "Lot B Supabase rapporté en production", "État documenté dans SUIVI.md; cette application ne certifie pas directement la production.", "active"],
  ["02/12/2026", "Décisions et baseline C0 consolidées", "Les décisions de design, la hiérarchie des sources et les captures de référence ont été versionnées.", "done"],
  ["30/11/2026", "Y2K DREAMSCAPE devient la direction officielle", "DESIGN.md v1.1 est la référence visuelle selon la hiérarchie documentaire.", "done"]
];
const references = [
  ["CLAUDE.md", "Règles, hiérarchie, architecture", "d81142850d6a3f48bdcc5903e098e4c80d207c1"],
  ["SUIVI.md", "État, décisions, PR et prochaines étapes", "94aebd995c27e255b9eedb00fdedefee511b9974"],
  ["DESIGN.md", "Direction artistique Y2K DREAMSCAPE v1.1", "2918e177da3cb630624f0dfcf7ace34e8eb29b26"],
  ["PRODUCT.md", "Positionnement et périmètre produit", "88012a90c9004b29ebf60a2377fac95eff967131"],
  ["PLAN-AUDIT-OVERLAP.md", "Dossiers d'audit et état", "c4404af971c8476b9a49ce8079a2f8ddf4007d06"],
  ["PLAN-REFONTE-V2.md", "Lots réversibles de refonte", "529a176345ba8f43f24113d640f7f632eac20b56"],
  ["CALCULS.md", "Formules, données et limites", "b023d9e19963e2282bdaa0469d63f525c0eaf4ab"],
  [".claude/agents/orchestrateur.md", "Routage, contrôle et autorisations", "04ebe4516b9353e1631ee3461ae740b2c4640329"],
  ["CONFORMITE.md", "Vie privée et conditions Twitch", "b7e3745b8f57cb7f8d4f8661bf9d24561b8f5b19"],
  ["captures-c0/decisions/DECISIONS-02-12.md", "Décisions consolidées et écarts", "25ee0a933edafb8fc709b6ba521304b88e6397a6"]
];
const decisions = [
  ["D-01", "Valider le verdict produit D6", "Le suivi demande encore de choisir : validé, validé sous conditions ou refusé."],
  ["D-02", "Réconcilier la chronologie D6–D9", "Deux temporalités coexistent dans SUIVI.md; l'état documentaire doit être remis à une date de référence."],
  ["D-03", "Confirmer la rétention active", "Les valeurs documentées 7/1/3/3 ne remplacent pas la lecture de config.json."],
  ["D-04", "Arbitrer la carte des migrations", "D4 est livré sans la retirer; le suivi attend une décision sur sa place."],
  ["D-05", "Définir S5", "S1 à S5 est annoncé, mais les passages consultés d'IDEES détaillent S1 à S4."]
];
const contradictions = [
  ["C-01", "Suivi daté du 05/12 qui rapporte aussi le 06/12", "SUIVI.md contient une section actuelle et une liste Demain qui ne sont pas alignées."],
  ["C-02", "Y2K v1.0 contre v1.1 officielle", "La hiérarchie de CLAUDE.md donne priorité à DESIGN.md v1.1."],
  ["C-03", "OSOS étudié puis écarté", "Les idées S1–S4 restent, mais l'architecture OSOS complète ne doit pas revenir par défaut."],
  ["C-04", "Versions 2.0.49 et 2.0.50", "Le CHANGELOG indique 2.0.50; plusieurs passages historiques gardent 2.0.49."],
  ["C-05", "Rétention 7/14 contre 7/1/3/3", "La configuration active reste inconnue."],
  ["C-06", "Plan de refonte trois thèmes contre thèmes suspendus", "DESIGN.md v1.1 et CLAUDE.md priment sur l'historique."]
];
const recommendations = [
  { id: "REC-01", urgency: "Haute", title: "Obtenir le verdict utilisateur sur D6", why: "Le suivi demande encore une validation explicite; ne pas traiter le résultat comme accepté tant qu'elle n'est pas consignée.", next: "Examiner D6 sur le résultat concerné, puis enregistrer : validé, validé sous conditions ou refusé, avec les réserves éventuelles.", refs: ["OV-001", "OV-002"] },
  { id: "REC-02", urgency: "Haute", title: "Vérifier la rétention réellement active", why: "Les valeurs annoncées dans les documents ne remplacent pas la configuration active, qui demeure inaccessible dans l'audit.", next: "Depuis la machine propriétaire, relever config.json et l'hôte du collecteur; consigner les valeurs et leur preuve avant toute décision liée à la rétention.", refs: ["CC-005", "OV-011"] },
  { id: "REC-03", urgency: "Normale", title: "Réconcilier la chronologie D6–D9", why: "Deux temporalités coexistent dans SUIVI.md et peuvent fausser les prochains jalons.", next: "Choisir la date de référence, séparer dates de rédaction et dates d'exécution, puis mettre à jour le suivi avec une preuve source.", refs: ["CC-002"] },
  { id: "REC-04", urgency: "Normale", title: "Clarifier le périmètre de S5", why: "S1 à S5 est annoncé, mais les passages consultés détaillent uniquement S1 à S4.", next: "Décider si S5 existe, préciser son objectif et ses critères, ou corriger la référence qui annonce cinq lots.", refs: ["OV-010"] },
  { id: "REC-05", urgency: "Basse", title: "Arbitrer la place de la carte des migrations", why: "D4 est rapporté comme livré sans retrait de la carte; le suivi attend encore un arbitrage.", next: "Choisir de la conserver, la déplacer ou la retirer, puis documenter la décision avant une modification de l'interface.", refs: ["OV-006"] },
  { id: "REC-06", urgency: "Haute", title: "Faire la validation D0–D9 sur données et appareils réels", why: "Le suivi rapporte l'intégration, mais la vérification réelle et l'acceptation utilisateur restent distinctes.", next: "Exécuter les scénarios prévus sur les données et appareils cibles, joindre les résultats, puis consigner séparément la validation produit.", refs: ["OV-001", "OV-003"] }
];
const workstreams = [
  { id: "W-01", title: "Control Center", description: "Spécifications validées et MVP indépendant construit.", ids: ["CC-010", "CC-011", "CC-012"] },
  { id: "W-02", title: "Réconciliation documentaire", description: "Sources, chronologie, accès locaux et preuves à consolider.", ids: ["CC-001", "CC-002", "CC-003", "CC-004", "CC-005", "CC-006", "CC-007", "CC-008", "CC-009"] },
  { id: "W-03", title: "Audit Overlap", description: "Dossiers techniques, données, UX et gouvernance déjà documentés avec réserves.", ids: ["OV-017", "OV-019", "OV-020", "OV-021", "OV-022", "OV-023", "OV-024", "OV-025", "OV-026", "OV-027", "OV-028", "OV-029", "OV-030", "OV-031", "OV-032", "OV-033"] },
  { id: "W-04", title: "Campagne design D0–D9", description: "Lots rapportés comme livrés; validations sur données réelles et appareils encore à distinguer.", ids: ["OV-001", "OV-002", "OV-003", "OV-018"] },
  { id: "W-05", title: "Données et études S1–S5", description: "Rythme, définitions, robustesse et arbitrages de données à planifier.", ids: ["OV-005", "OV-006", "OV-007", "OV-008", "OV-009", "OV-010", "OV-011", "OV-012", "OV-013"] },
  { id: "W-06", title: "Produit, agences et conformité", description: "Rapport réel, validation juridique, coûts et entretiens à préparer.", ids: ["OV-014", "OV-015", "OV-034", "OV-035", "OV-036", "OV-037"] },
  { id: "W-07", title: "Idées conservées d'OSOS", description: "Garder les idées utiles sans réintroduire l'architecture OSOS écartée.", ids: ["OV-016", "OV-038"] }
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
    return Object.assign({}, row, { statut_prudent: override.statut_prudent || row.statut_prudent, validation_utilisateur: override.validation_utilisateur || row.validation_utilisateur, prochaine_action: override.note ? override.note : row.prochaine_action, local_override: true });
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
  const options = ["à définir", "à faire", "en cours", "en revue", "bloqué", "abandonné", "terminé techniquement", "validé par utilisateur", "construit MVP 0.1"];
  return options.map(function(option) { return '<option' + (option === current ? " selected" : "") + '>' + option + '</option>'; }).join("");
}
function validationOptions(current) {
  const options = ["non demandée", "en attente", "validée", "validée sous conditions", "refusée"];
  return options.map(function(option) { return '<option' + (option === current ? " selected" : "") + '>' + option + '</option>'; }).join("");
}
function stateClass(value) {
  const s = norm(value);
  if (s.includes("contradic") || s.includes("inconnu") || s.includes("non accessible") || s.includes("arbitr")) return "red";
  if (s.includes("livré") || s.includes("terminé") || s.includes("documenté")) return "green";
  if (s.includes("proposé") || s.includes("planif") || s.includes("confirmer") || s.includes("attend") || s.includes("partiel") || s.includes("faire")) return "amber";
  return "cyan";
}
function isAttention(row) { const s = norm(row.statut_prudent); return s.includes("contradic") || s.includes("inconnu") || s.includes("à confirmer") || s.includes("arbitr") || s.includes("non accessible"); }
function needsValidation(row) { const value = norm(row.validation_utilisateur); return value && !value.startsWith("non") && !value.includes("validée"); }
function renderMetrics() {
  const total = state.rows.length, attention = state.rows.filter(isAttention).length, p0 = state.rows.filter(function(r) { return r.priorite === "P0"; }).length, validation = state.rows.filter(needsValidation).length;
  const values = [["Tâches suivies", total, "registre audité"], ["Points à clarifier", attention, "contradictions et inconnues"], ["Priorité immédiate", p0, "entrées P0"], ["Validation attendue", validation, "accord produit non établi"]];
  $("#metrics").innerHTML = values.map(function(item) { return '<div class="metric"><span class="metric-label">' + item[0] + '</span><strong class="metric-value">' + item[1] + '</strong><span class="metric-note">' + item[2] + '</span></div>'; }).join("");
  $("#nav-count").textContent = total;
}
function renderAttention() {
  const rows = state.rows.filter(isAttention).slice(0, 5);
  $("#attention-list").innerHTML = rows.map(function(r) { return '<div class="attention"><span class="attention-id">' + esc(r.id) + '</span><span class="attention-title">' + esc(r.chantier_ou_tache) + '</span><span class="attention-state">' + esc(r.statut_prudent) + '</span></div>'; }).join("") || '<p class="muted">Aucun point signalé.</p>';
}
function renderBars() {
  const groups = [["À clarifier", isAttention, "red"], ["Rapporté / livré", function(r) { return ["livré", "documenté", "terminé"].some(function(x) { return norm(r.statut_prudent).includes(x); }); }, "green"], ["À faire / planifié", function(r) { return !isAttention(r) && !["livré", "documenté", "terminé"].some(function(x) { return norm(r.statut_prudent).includes(x); }); }, "cyan"]];
  const max = Math.max.apply(null, groups.map(function(g) { return state.rows.filter(g[1]).length; }).concat([1]));
  $("#status-bars").innerHTML = groups.map(function(g) { const count = state.rows.filter(g[1]).length; return '<div class="bar-row"><span>' + g[0] + '</span><div class="bar-track"><div class="bar-fill" style="width:' + count / max * 100 + '%;background:var(--' + g[2] + ')"></div></div><b>' + count + '</b></div>'; }).join("");
}
function taskBucket(row) {
  const s = norm(row.statut_prudent);
  if (s.includes("construit") || s.includes("validé par") || s.includes("livré") || s.includes("terminé") || s.includes("clos") || s.includes("consolidé") || s.includes("évaluation terminée") || s.includes("appliqué selon")) return "done";
  if (s.includes("contradic") || s.includes("inconnu") || s.includes("à confirmer") || s.includes("arbitr") || s.includes("partiel") || s.includes("attend") || s.includes("non accessible") || s.includes("en attente") || s.includes("documenté avec réserves")) return "active";
  if (s.includes("à faire") || s.includes("planif") || s.includes("proposé") || s.includes("non lancé") || s.includes("à préparer") || s.includes("à clarifier")) return "todo";
  return "active";
}
function workstreamState(items) {
  const counts = { done: 0, active: 0, todo: 0 };
  items.forEach(function(item) { counts[taskBucket(item)] += 1; });
  if (counts.done === items.length) return { key: "done", label: "Réalisé selon les sources" };
  if (counts.done > 0 || counts.active > 0) return { key: "active", label: "En cours / à confirmer" };
  return { key: "todo", label: "À réaliser / planifié" };
}
function renderProgress() {
  const byId = Object.fromEntries(state.rows.map(function(row) { return [row.id, row]; }));
  const groups = workstreams.map(function(stream) {
    const items = stream.ids.map(function(id) { return byId[id]; }).filter(Boolean), counts = { done: 0, active: 0, todo: 0 };
    items.forEach(function(item) { counts[taskBucket(item)] += 1; });
    return { stream: stream, items: items, counts: counts, state: workstreamState(items) };
  });
  const totals = groups.reduce(function(acc, group) { Object.keys(acc).forEach(function(key) { acc[key] += group.counts[key]; }); return acc; }, { done: 0, active: 0, todo: 0 });
  $("#progress-metrics").innerHTML = [
    ["Chantiers suivis", groups.length, "regroupements de pilotage"],
    ["Réalisé selon les sources", totals.done, "preuve ou état livré rapporté"],
    ["En cours / à confirmer", totals.active, "réserves, contradictions ou validation"],
    ["À réaliser / planifié", totals.todo, "prochaines tâches identifiées"]
  ].map(function(item) { return '<div class="metric"><span class="metric-label">' + item[0] + '</span><strong class="metric-value">' + item[1] + '</strong><span class="metric-note">' + item[2] + '</span></div>'; }).join("");
  $("#workstream-board").innerHTML = groups.map(function(group) {
    const list = group.items.map(function(item) { const bucket = taskBucket(item); return '<li><span class="mini-dot ' + bucket + '"></span><span><b>' + esc(item.id) + '</b> ' + esc(item.chantier_ou_tache) + '</span><em>' + (bucket === "done" ? "réalisé" : bucket === "active" ? "à confirmer" : "à faire") + '</em></li>'; }).join("");
    const owners = Array.from(new Set(group.items.map(function(item) { return item.responsable || "À attribuer"; }))).join(", "), dependencyCount = group.items.filter(function(item) { return item.dependances; }).length;
    return '<article class="workstream ' + group.state.key + '"><div class="workstream-head"><div><p class="eyebrow">' + group.stream.id + '</p><h2>' + group.stream.title + '</h2><p>' + group.stream.description + '</p></div><span class="tag ' + (group.state.key === "done" ? "green" : group.state.key === "active" ? "amber" : "cyan") + '">' + group.state.label + '</span></div><div class="workstream-counts"><span><b>' + group.counts.done + '</b> réalisé</span><span><b>' + group.counts.active + '</b> en cours</span><span><b>' + group.counts.todo + '</b> à faire</span></div><div class="workstream-meta"><span><b>Responsable(s)</b> ' + esc(owners) + '</span><span><b>Dépendances</b> ' + dependencyCount + ' tâche(s) liées</span></div><ul>' + list + '</ul></article>';
  }).join("");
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
  const q = norm($("#registry-search").value), type = $("#type-filter").value, status = $("#status-filter").value, priority = $("#priority-filter").value;
  const filtered = state.rows.filter(function(r) { return (!q || Object.values(r).some(function(v) { return norm(v).includes(q); })) && (!type || r.type === type) && (!status || r.statut_prudent === status) && (!priority || r.priorite === priority); });
  $("#registry-summary").textContent = filtered.length + " entrée" + (filtered.length > 1 ? "s" : "") + " affichée" + (filtered.length > 1 ? "s" : "") + " sur " + state.rows.length;
  $("#empty-registry").classList.toggle("hidden", filtered.length > 0);
  $("#registry-body").innerHTML = filtered.map(function(r) {
    const open = state.openRow === r.id, local = state.overrides[r.id], detail = open ? '<tr class="detail-row"><td colspan="7"><div class="detail"><div><b>Dépendances</b><p>' + esc(r.dependances || "Aucune indiquée") + '</p></div><div><b>Preuve disponible</b><p>' + esc(r.preuve_disponible) + '</p></div><div><b>Prochaine action</b><p>' + esc(r.prochaine_action) + '</p></div><div><b>Responsable</b><p>' + esc(r.responsable || "À attribuer") + '</p></div><div class="detail-edit"><b>État local</b><select data-edit-status="' + esc(r.id) + '">' + statusOptions(r.statut_prudent) + '</select><b>Validation produit</b><select data-edit-validation="' + esc(r.id) + '">' + validationOptions(r.validation_utilisateur) + '</select><input data-edit-note="' + esc(r.id) + '" placeholder="Note ou prochaine action" value="' + esc(local && local.note ? local.note : "") + '" /><button class="button secondary save-edit" data-save-edit="' + esc(r.id) + '">Enregistrer localement</button><small>Conservé dans ce navigateur uniquement</small></div></div></td></tr>' : "";
    return '<tr><td>' + esc(r.id) + '</td><td>' + esc(r.chantier_ou_tache) + (r.local_override ? ' <span class="tag cyan">local</span>' : '') + '</td><td><span class="tag ' + stateClass(r.statut_prudent) + '">' + esc(r.statut_prudent) + '</span></td><td><span class="tag ' + (r.priorite === "P0" ? "red" : r.priorite === "P1" ? "amber" : "cyan") + '">' + esc(r.priorite) + '</span></td><td>' + esc(r.responsable) + '</td><td>' + esc(r.validation_utilisateur) + '</td><td><button class="row-toggle" data-row="' + esc(r.id) + '" aria-label="Afficher les détails">' + (open ? "−" : "+") + '</button></td></tr>' + detail;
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
  $("#reference-grid").innerHTML = references.map(function(r) { return '<article class="reference"><h3>' + esc(r[0]) + '</h3><p>' + esc(r[1]) + '</p><small>main · ' + esc(r[2]) + '</small></article>'; }).join("");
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
function navigate() {
  const candidate = (location.hash || "#overview").slice(1), allowed = ["overview", "progress", "disciplines", "registry", "decisions", "references", "sync"], active = allowed.includes(candidate) ? candidate : "overview";
  document.querySelectorAll(".view").forEach(function(el) { el.classList.toggle("active", el.dataset.panel === active); });
  document.querySelectorAll(".nav-link").forEach(function(el) { el.classList.toggle("active", el.dataset.view === active); });
}
async function init() {
  loadLocalState();
  try {
    const response = await fetch("data/registry.csv"); if (!response.ok) throw new Error("data/registry.csv introuvable"); state.rows = parseCsv(await response.text()); applyLocalState();
  } catch (error) { state.rows = []; $("#registry-summary").textContent = "Le registre n'a pas pu être chargé. Ouvrez l'application via un serveur local."; }
  renderMetrics(); renderAttention(); renderBars(); renderProgress(); renderTimeline(); renderDisciplines(); populateFilters(); renderRegistry(); renderDecisions(); renderReferences(); await initVisualReferences(); navigate();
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
    state.rows = state.rows.map(function(row) { return row.id === id ? Object.assign({}, row, { statut_prudent: status, validation_utilisateur: validation, prochaine_action: note || row.prochaine_action, local_override: true }) : row; });
    renderMetrics(); renderAttention(); renderBars(); renderProgress(); renderTimeline(); renderRegistry();
  }
  if (event.target.id === "export-csv") downloadCsv();
  if (event.target.id === "sync-github" || event.target.closest("#sync-github")) syncGithub();
});
["registry-search", "type-filter", "status-filter", "priority-filter"].forEach(function(id) { document.addEventListener("input", function(event) { if (event.target.id === id) renderRegistry(); }); });
window.addEventListener("hashchange", navigate);
const visualDropzone = $("#visual-dropzone");
["dragenter", "dragover"].forEach(function(type) { visualDropzone.addEventListener(type, function(event) { event.preventDefault(); visualDropzone.classList.add("dragging"); }); });
["dragleave", "drop"].forEach(function(type) { visualDropzone.addEventListener(type, function(event) { event.preventDefault(); visualDropzone.classList.remove("dragging"); if (type === "drop" && event.dataTransfer.files.length) { $("#visual-files").files = event.dataTransfer.files; $("#visual-files").dispatchEvent(new Event("change", { bubbles: true })); } }); });
init();
