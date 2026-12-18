/* Regroupement de l'onglet Avancement, calculé à partir du registre (ENV-C, lot C-2).
   Partagé par le navigateur (variable globale Regroupement) et par scripts/audit-projet.mjs.
   Règle :
   1. Un groupe par chantier (ligne de type « chantier »).
   2. Les groupes écrits à la main (W-01 à W-08 dans app.js) restent des alias : un groupe W qui cite
      un chantier lui donne son titre et sa description, et ses lignes rejoignent ce chantier ;
      un groupe W sans chantier (décisions, vérifications) reste un groupe thématique.
   3. Toute autre ligne rejoint le groupe de sa première dépendance rattachée (colonne `dependances`,
      de proche en proche).
   4. Ce qui ne se rattache à rien va dans « Non rattachées » : rien ne disparaît de l'écran. */
(function(racine) {
  "use strict";
  var NON_RATTACHEES = "NON-RATTACHEES";

  function deps(ligne) {
    return String(ligne.dependances || "").split(/[,;]/).map(function(x) { return x.trim(); }).filter(Boolean);
  }

  function regrouper(lignes, alias) {
    alias = alias || [];
    var parId = {}, groupeDe = {}, groupes = {}, ordre = [];
    lignes.forEach(function(l) { parId[l.id] = l; });
    function groupe(cle, def) {
      if (!groupes[cle]) { groupes[cle] = { cle: cle, ids: [], alias: null, chantier: null }; ordre.push(cle); }
      if (def) Object.keys(def).forEach(function(k) { if (def[k] != null) groupes[cle][k] = def[k]; });
      return groupes[cle];
    }
    // 1. Alias W : la clé est le premier chantier cité, sinon l'identifiant W.
    alias.forEach(function(w) {
      var ch = (w.ids || []).filter(function(id) { return parId[id] && parId[id].type === "chantier"; })[0];
      var cle = ch || w.id;
      groupe(cle, { alias: w, chantier: ch ? parId[ch] : null });
      (w.ids || []).forEach(function(id) { if (parId[id] && !groupeDe[id]) groupeDe[id] = cle; });
    });
    // 2. Chantiers sans alias : leur propre groupe.
    lignes.forEach(function(l) {
      if (l.type === "chantier" && !groupeDe[l.id]) { groupeDe[l.id] = l.id; groupe(l.id, { chantier: l }); }
    });
    // 3. Les autres lignes suivent leurs dépendances.
    function resoudre(id, vus) {
      if (groupeDe[id]) return groupeDe[id];
      var l = parId[id];
      if (!l || vus[id]) return null;
      vus[id] = true;
      var d = deps(l);
      for (var i = 0; i < d.length; i++) { var g = resoudre(d[i], vus); if (g) return g; }
      return null;
    }
    lignes.forEach(function(l) {
      if (groupeDe[l.id]) return;
      var g = resoudre(l.id, {});
      groupeDe[l.id] = g || NON_RATTACHEES;
    });
    // 4. Remplissage, dans l'ordre du registre.
    lignes.forEach(function(l) {
      var cle = groupeDe[l.id];
      groupe(cle, cle === NON_RATTACHEES ? { chantier: null } : null).ids.push(l.id);
    });
    // Sous-chantier : chantier dont une dépendance est un autre chantier.
    ordre.forEach(function(cle) {
      var g = groupes[cle];
      if (g.chantier) {
        var parent = deps(g.chantier).filter(function(id) { return parId[id] && parId[id].type === "chantier"; })[0];
        g.parent = parent || null;
      }
    });
    var liste = ordre.map(function(c) { return groupes[c]; }).filter(function(g) { return g.ids.length; });
    liste.sort(function(a, b) { return (a.cle === NON_RATTACHEES) - (b.cle === NON_RATTACHEES); });
    return { groupes: liste, groupeDe: groupeDe, nonRattachees: (groupes[NON_RATTACHEES] || { ids: [] }).ids };
  }

  var api = { regrouper: regrouper, NON_RATTACHEES: NON_RATTACHEES };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else racine.Regroupement = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
