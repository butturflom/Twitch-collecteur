/* Regroupement, contrôle et filtres du registre (ENV-C, lots C-2 et C-3).
   Partagé par le navigateur (variable globale Regroupement), scripts/audit-projet.mjs et les tests
   (control-center/tests/). Charger marqueurs.js avant ce fichier.

   Deux sortes de liens, à ne pas confondre :
   - rattachement ORGANISATIONNEL : à quel chantier une ligne appartient (groupe W qui la cite, marqueur
     [RATTACHEMENT : CH-xx], ou dépendance vers une ligne de type « chantier ») ;
   - dépendance TECHNIQUE : ce qui doit être fait avant (colonne `dependances` vers une ligne qui n'est pas un chantier).

   Règle du rattachement principal, dans l'ordre :
   1. un groupe W (W-01 à W-08, écrits dans app.js, gardés comme alias) qui cite la ligne ;
   2. une ligne de type chantier est son propre groupe ; son parent (sous-chantier) est son marqueur
      RATTACHEMENT, sinon sa première dépendance vers un chantier ;
   3. le marqueur [RATTACHEMENT : CH-xx] ;
   4. la première dépendance vers un chantier ;
   5. la première dépendance technique rattachée, de proche en proche (dans l'ordre de la colonne) ;
   6. sinon « Non rattachées ».
   Les autres groupes atteints sont des rattachements secondaires : affichés, jamais comptés deux fois.
   Une anomalie (identifiant inconnu, cycle, doublon…) est signalée ; elle ne retire jamais une ligne de l'écran. */
(function(racine) {
  "use strict";
  var NON_RATTACHEES = "NON-RATTACHEES";
  // « ouverts » : ni terminés, ni abandonnés, ni suspendus. Ouvert ne veut pas dire autorisé (voir l'autorisation de la ligne).
  var FILTRES = ["ouverts", "suspendus", "historique", "termines", "abandonnes", "tout"];

  function M() {
    if (!racine.Marqueurs) throw new Error("marqueurs.js doit être chargé avant regroupement.js");
    return racine.Marqueurs;
  }
  function deps(ligne) {
    return String(ligne.dependances || "").split(/[,;|]/).map(function(x) { return x.trim(); }).filter(Boolean);
  }
  // Décision de l'utilisateur citée : Dxx, Dxx-n, DEC-…, ou un message daté de l'utilisateur (« message de HU du 18/12 »).
  var DECISION_UTILISATEUR = /\bD\d{1,2}(?:-\d{1,3})?\b|\bDEC-[A-Z0-9-]+|\b(?:utilisateur|HU|propriétaire)\b[^.]{0,40}\b\d{1,2}\/\d{1,2}\b|\b\d{1,2}\/\d{1,2}\b[^.]{0,40}\b(?:utilisateur|HU|propriétaire)\b/i;
  function historique(ligne) { return ligne.statut_prudent === "terminé techniquement" || ligne.statut_prudent === "abandonné"; }

  // Catégorie : « terminé » et « abandonné » restent distincts (l'historique les réunit seulement à l'affichage) ;
  // « suspendu » (marqueur SUSPENDU) n'est jamais un abandon ; le reste est « ouvert », qu'il soit autorisé ou non.
  function categorie(ligne) {
    if (ligne.statut_prudent === "terminé techniquement") return "terminé";
    if (ligne.statut_prudent === "abandonné") return "abandonné";
    if (M().de(ligne).marqueurs.SUSPENDU) return "suspendu";
    return "ouvert";
  }
  var GARDE = { ouverts: ["ouvert"], suspendus: ["suspendu"], historique: ["terminé", "abandonné"], termines: ["terminé"], abandonnes: ["abandonné"], tout: null };

  // Étape d'avancement d'une ligne (reprend la règle de l'écran depuis l'édition 0.5).
  function etape(ligne) {
    var s = String(ligne.statut_prudent || "").toLowerCase();
    if (/construit|validé par|livré|terminé|abandonné|clos|consolidé|évaluation terminée|appliqué selon/.test(s)) return "done";
    if (/en cours|en revue|bloqué|contradic|inconnu|à confirmer|arbitr|partiel|attend|non accessible|en attente|documenté avec réserves/.test(s)) return "active";
    if (/à faire|planif|proposé|non lancé|à préparer|à clarifier/.test(s)) return "todo";
    return "active";
  }

  // État affiché d'un chantier, calculé sur toutes ses lignes (quel que soit le filtre). Un chantier dont toutes les
  // lignes sont suspendues l'affiche explicitement (ENV-C, C-5) : la suspension n'est ni « à faire » ni un abandon ;
  // un chantier clos avec abandons ne se lit pas « réalisé ».
  function etatGroupe(lignes) {
    if (lignes.length && lignes.every(function(l) { return categorie(l) === "suspendu"; })) return { key: "suspended", label: "Suspendu — décision consignée" };
    var c = { done: 0, active: 0, todo: 0 };
    lignes.forEach(function(l) { c[etape(l)]++; });
    // Toutes closes dont au moins une abandonnée : lecture visuelle seulement, aucun statut ni donnée modifiés (C-5).
    if (c.done === lignes.length && lignes.some(function(l) { return categorie(l) === "abandonné"; })) return { key: "closed", label: "Clos — avec abandons documentés" };
    if (c.done === lignes.length) return { key: "done", label: "Réalisé selon les sources" };
    if (c.done > 0 || c.active > 0) return { key: "active", label: "En cours / à confirmer" };
    return { key: "todo", label: "À réaliser / planifié" };
  }

  function regrouper(lignes, alias) {
    alias = alias || [];
    var idx = {}, groupes = {}, ordre = [], aliasDe = {};
    lignes.forEach(function(l, i) { if (l.id && !(l.id in idx)) idx[l.id] = i; });
    function ligneDe(id) { return id in idx ? lignes[idx[id]] : null; }
    function estChantier(id) { var l = ligneDe(id); return !!(l && l.type === "chantier"); }
    function groupe(cle, def) {
      if (!groupes[cle]) { groupes[cle] = { cle: cle, ids: [], lignes: [], alias: null, chantier: null, parent: null }; ordre.push(cle); }
      if (def) Object.keys(def).forEach(function(k) { if (def[k] != null) groupes[cle][k] = def[k]; });
      return groupes[cle];
    }
    // Groupes W : la clé est le premier chantier cité, sinon l'identifiant W.
    alias.forEach(function(w) {
      var ids = w.ids || [], ch = ids.filter(estChantier)[0], cle = ch || w.id;
      groupe(cle, { alias: w, chantier: ch ? ligneDe(ch) : null });
      ids.forEach(function(id) { if (id in idx) { (aliasDe[id] = aliasDe[id] || []); if (aliasDe[id].indexOf(cle) < 0) aliasDe[id].push(cle); } });
    });
    lignes.forEach(function(l) { if (l.type === "chantier" && !aliasDe[l.id] && l.id) groupe(l.id, { chantier: l }); });

    var memo = {};
    function cleChantier(id) { var p = principal(idx[id], {}); return p ? p.cle : null; }
    function marqueRattachement(l) { var r = M().de(l).marqueurs.RATTACHEMENT; return r && estChantier(r) ? r : null; }
    // Rattachement principal de la ligne d'indice i : { cle, via, nature } ou null.
    function principal(i, vus) {
      if (memo[i] !== undefined) return memo[i];
      if (vus[i]) return null; // cycle : rompu ici, signalé par analyser()
      vus[i] = true;
      var l = lignes[i], res = null, d = deps(l), k;
      if (aliasDe[l.id]) res = { cle: aliasDe[l.id][0], via: "groupe W", nature: "organisationnel" };
      else if (l.type === "chantier" && l.id && groupes[l.id]) res = { cle: l.id, via: "chantier", nature: "organisationnel" };
      if (!res) { var mr = marqueRattachement(l); if (mr && mr !== l.id) { k = cleChantier(mr); if (k) res = { cle: k, via: mr, nature: "organisationnel" }; } }
      if (!res) for (var a = 0; a < d.length && !res; a++) if (estChantier(d[a]) && d[a] !== l.id) { k = cleChantier(d[a]); if (k) res = { cle: k, via: d[a], nature: "organisationnel" }; }
      if (!res) for (var b = 0; b < d.length && !res; b++) if (d[b] in idx && !estChantier(d[b]) && d[b] !== l.id) { var p = principal(idx[d[b]], vus); if (p) res = { cle: p.cle, via: d[b], nature: "technique" }; }
      memo[i] = res;
      return res;
    }

    var rattachements = lignes.map(function(l, i) {
      var p = principal(i, {}) || { cle: NON_RATTACHEES, via: "", nature: "" }, sec = [], vu = {};
      vu[p.cle] = true;
      function ajoute(cle, via, nature) { if (cle && !vu[cle]) { vu[cle] = true; sec.push({ cle: cle, via: via, nature: nature }); } }
      if (l.type !== "chantier") {
        (aliasDe[l.id] || []).forEach(function(c) { ajoute(c, "groupe W", "organisationnel"); });
        var mr = marqueRattachement(l); if (mr) ajoute(cleChantier(mr), mr, "organisationnel");
        deps(l).forEach(function(d) {
          if (!(d in idx) || d === l.id) return;
          if (estChantier(d)) ajoute(cleChantier(d), d, "organisationnel");
          else { var q = principal(idx[d], {}); if (q) ajoute(q.cle, d, "technique"); }
        });
      }
      return { principal: p, secondaires: sec };
    });

    lignes.forEach(function(l, i) {
      var cle = rattachements[i].principal.cle, g = groupe(cle, cle === NON_RATTACHEES ? { chantier: null } : null);
      g.ids.push(l.id); g.lignes.push(l);
    });
    // Sous-chantier : marqueur RATTACHEMENT du chantier, sinon sa première dépendance vers un chantier.
    ordre.forEach(function(cle) {
      var g = groupes[cle];
      if (g.chantier) g.parent = marqueRattachement(g.chantier) || deps(g.chantier).filter(function(id) { return estChantier(id) && id !== g.chantier.id; })[0] || null;
    });
    var liste = ordre.map(function(c) { return groupes[c]; }).filter(function(g) { return g.lignes.length; });
    liste.sort(function(a, b) { return (a.cle === NON_RATTACHEES) - (b.cle === NON_RATTACHEES); });
    var groupeDe = {};
    lignes.forEach(function(l, i) { if (!(l.id in groupeDe)) groupeDe[l.id] = rattachements[i].principal.cle; });
    return {
      groupes: liste, groupeDe: groupeDe, rattachements: rattachements,
      nonRattachees: (groupes[NON_RATTACHEES] || { ids: [] }).ids
    };
  }

  // Contrôle du registre : [{ gravite: "erreur" | "à compléter" | "information", code, id, detail }].
  function analyser(lignes, alias) {
    alias = alias || [];
    var out = [], idx = {}, vus = {};
    function signale(gravite, code, id, detail) { out.push({ gravite: gravite, code: code, id: id || "", detail: detail }); }
    lignes.forEach(function(l, i) {
      if (!l.id) { signale("erreur", "id-vide", "", "ligne " + (i + 2) + " du registre sans identifiant"); return; }
      if (l.id in idx) { if (!vus[l.id]) signale("erreur", "id-duplique", l.id, "identifiant présent plusieurs fois : toutes les lignes restent affichées"); vus[l.id] = true; }
      else idx[l.id] = i;
    });
    function ligneDe(id) { return id in idx ? lignes[idx[id]] : null; }
    lignes.forEach(function(l) {
      var lu = M().de(l), d = deps(l), ouvert = !historique(l);
      lu.erreurs.forEach(function(e) { signale("erreur", "marqueur-mal-forme", l.id, e); });
      d.forEach(function(x) {
        if (x === l.id) signale("erreur", "auto-dependance", l.id, "dépend d'elle-même");
        else if (!(x in idx)) signale("erreur", "dependance-inconnue", l.id, "dépend de « " + x + " », absent du registre");
        else if (ouvert && ligneDe(x).statut_prudent === "abandonné") signale("information", "dependance-abandonnee", l.id, "ligne ouverte qui dépend de " + x + " (abandonné) : historique à recouper avant toute correction");
        else if (l.statut_prudent === "terminé techniquement" && !historique(ligneDe(x)) && ligneDe(x).type !== "chantier") signale("information", "termine-sur-ouvert", l.id, "terminée alors que " + x + " est « " + ligneDe(x).statut_prudent + " »");
      });
      var m = lu.marqueurs;
      if (m.RATTACHEMENT && !(ligneDe(m.RATTACHEMENT) && ligneDe(m.RATTACHEMENT).type === "chantier")) signale("erreur", "rattachement-invalide", l.id, "RATTACHEMENT vers « " + m.RATTACHEMENT + " », qui n'est pas un chantier du registre");
      var bp = /^dépendance\s+(\S+)/.exec(m["BLOQUÉ PAR"] || "");
      if (bp && !(bp[1] in idx)) signale("erreur", "blocage-inconnu", l.id, "BLOQUÉ PAR une dépendance « " + bp[1] + " » absente du registre");
      if (l.statut_prudent === "bloqué" && !m["BLOQUÉ PAR"]) signale("à compléter", "bloque-sans-cause", l.id, "« bloqué » sans marqueur BLOQUÉ PAR (dépendance, autorisation ou externe)");
      if (m.SUSPENDU && !ouvert) signale("information", "suspendu-historique", l.id, "marqueur SUSPENDU sur une ligne " + l.statut_prudent);
      if (m.REPRISE && !m.SUSPENDU) signale("information", "reprise-sans-suspension", l.id, "REPRISE sans SUSPENDU");
      if (ouvert && l.type === "lot" && !M().autorisation(l).explicite) signale("à compléter", "autorisation-indeterminee", l.id, "lot ouvert sans marqueur AUTORISATION : indéterminée (jamais « autorisé » par défaut)");
      var a = M().autorisation(l);
      if (ouvert && a.explicite && a.etat === "indéterminée") signale("information", "indeterminee-explicite", l.id, "autorisation consignée comme « indéterminée » : ni accordée ni refusée, à trancher");
      if (l.statut_prudent === "terminé techniquement" && /^\s*Rapporté/i.test(l.preuve_disponible || "")) signale("information", "termine-sur-preuve-rapportee", l.id, "terminée sur une preuve seulement rapportée : à recouper, pas invalide pour autant");
      if (l.type === "attente utilisateur" && l.statut_prudent === "terminé techniquement" && !DECISION_UTILISATEUR.test((l.preuve_disponible || "") + " " + (l.prochaine_action || ""))) signale("à compléter", "attente-close-sans-decision", l.id, "attente utilisateur close sans décision citée (Dxx, DEC-… ou message daté de l'utilisateur)");
      if (a.explicite && a.etat === "non accordée" && /^(en cours|en revue)$/.test(l.statut_prudent)) signale("erreur", "execution-non-autorisee", l.id, "« " + l.statut_prudent + " » alors que l'autorisation est « non accordée »");
    });
    // Cycles (parcours en profondeur, chaque cycle signalé une fois).
    var etat = {}, cycles = {};
    function dfs(id, chemin) {
      if (etat[id] === 1) { var c = chemin.slice(chemin.indexOf(id)); var cle = c.slice().sort().join(","); if (!cycles[cle]) { cycles[cle] = true; signale("erreur", "cycle", id, "cycle de dépendances : " + c.concat(id).join(" → ")); } return; }
      if (etat[id] === 2 || !(id in idx)) return;
      etat[id] = 1;
      deps(ligneDe(id)).forEach(function(x) { if (x !== id) dfs(x, chemin.concat(id)); });
      etat[id] = 2;
    }
    Object.keys(idx).forEach(function(id) { dfs(id, []); });
    // Groupes W : identifiants cités inconnus, identifiant W en double.
    var wvus = {};
    alias.forEach(function(w) {
      if (wvus[w.id]) signale("erreur", "alias-duplique", w.id, "groupe W défini deux fois dans app.js");
      wvus[w.id] = true;
      (w.ids || []).forEach(function(x) { if (!(x in idx)) signale("erreur", "alias-invalide", w.id, "le groupe " + w.id + " cite « " + x + " », absent du registre"); });
    });
    var r = regrouper(lignes, alias);
    // Chantier terminé dont une ligne rattachée est encore ouverte. Seuls comptent les rattachements organisationnels
    // (groupe W, marqueur RATTACHEMENT, dépendance vers le chantier) et les sous-chantiers ; une dépendance technique
    // ne fait pas d'une ligne une sous-ligne. Une ligne suspendue n'est pas ouverte.
    var ouvertesDe = {};
    lignes.forEach(function(l, i) {
      var p = r.rattachements[i].principal;
      if (l.type !== "chantier" && p.nature === "organisationnel" && categorie(l) === "ouvert") (ouvertesDe[p.cle] = ouvertesDe[p.cle] || []).push(l.id);
    });
    r.groupes.forEach(function(g) { if (g.parent && g.chantier && categorie(g.chantier) === "ouvert") (ouvertesDe[g.parent] = ouvertesDe[g.parent] || []).push(g.chantier.id); });
    r.groupes.forEach(function(g) {
      var c = g.chantier;
      if (c && c.statut_prudent === "terminé techniquement" && ouvertesDe[g.cle]) signale("à compléter", "chantier-termine-sous-lignes-ouvertes", c.id, "chantier terminé alors que ces lignes rattachées sont ouvertes : " + ouvertesDe[g.cle].join(", "));
    });
    // Rattachements ambigus : information, la ligne reste dans un seul groupe.
    lignes.forEach(function(l, i) {
      var s = r.rattachements[i].secondaires;
      if (s.length) signale("information", "rattachement-ambigu", l.id, "principal " + r.rattachements[i].principal.cle + " ; aussi " + s.map(function(x) { return x.cle + " (via " + x.via + ", " + x.nature + ")"; }).join(", "));
    });
    return out;
  }

  // Vue de l'onglet Avancement pour un filtre : groupes stables (calculés sur tout le registre), lignes filtrées,
  // comptes par groupe et totaux. Chaque ligne retenue apparaît dans exactement un groupe.
  function vue(lignes, alias, filtre) {
    filtre = filtre || "ouverts";
    if (FILTRES.indexOf(filtre) < 0) throw new Error("filtre inconnu : " + filtre);
    var garde = GARDE[filtre];
    var r = regrouper(lignes, alias), totaux = { done: 0, active: 0, todo: 0, lignes: 0 }, parCategorie = { ouvert: 0, suspendu: 0, terminé: 0, abandonné: 0 };
    lignes.forEach(function(l) { parCategorie[categorie(l)]++; });
    var groupes = r.groupes.map(function(g) {
      var ls = g.lignes.filter(function(l) { return !garde || garde.indexOf(categorie(l)) >= 0; }), comptes = { done: 0, active: 0, todo: 0 };
      ls.forEach(function(l) { comptes[etape(l)]++; });
      return { cle: g.cle, alias: g.alias, chantier: g.chantier, parent: g.parent, lignes: ls, comptes: comptes };
    }).filter(function(g) { return g.lignes.length; });
    groupes.forEach(function(g) { Object.keys(g.comptes).forEach(function(k) { totaux[k] += g.comptes[k]; }); totaux.lignes += g.lignes.length; });
    return { filtre: filtre, groupes: groupes, totaux: totaux, parCategorie: parCategorie, rattachements: r.rattachements, regroupement: r };
  }

  racine.Regroupement = { regrouper: regrouper, analyser: analyser, vue: vue, etatGroupe: etatGroupe, categorie: categorie, etape: etape, deps: deps, NON_RATTACHEES: NON_RATTACHEES, FILTRES: FILTRES };
})(typeof globalThis !== "undefined" ? globalThis : this);
