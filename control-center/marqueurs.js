/* Marqueurs normalisés du registre (ENV-C, lot C-3). Seul endroit qui lit, écrit et valide les marqueurs :
   l'écran (variable globale Marqueurs), scripts/cc.mjs (écriture) et scripts/audit-projet.mjs (contrôle) l'utilisent.

   Le schéma du registre reste à 10 colonnes (D17-13) : les marqueurs s'écrivent en tête de `prochaine_action`,
   entre crochets, avant le texte libre :
     [AUTORISATION : accordée (D17-14)] [MATURITÉ : documentaire] Texte libre…

   Clés reconnues :
   - AUTORISATION : accordée | non accordée | non requise | indéterminée.
       « accordée » exige, entre parenthèses, une DÉCISION identifiable (Dxx, Dxx-n du suivi, DEC-… du registre ou de l'OADS).
       Une référence générique (niveau N0 à N3, paragraphe §…) ne prouve pas qu'une décision autorise ce chantier :
       elle ne suffit pas pour « accordée » ; elle peut justifier « non requise » ou « non accordée ».
       Pas de marqueur = indéterminée : une absence ne veut jamais dire « autorisé ».
       Un seul marqueur invalide sur la ligne (n'importe quelle clé, doublon compris) = indéterminée.
       Le Control Center représente une autorisation consignée ailleurs (SUIVI.md, décisions) ; il ne l'accorde pas.
   - SUSPENDU : la décision qui suspend (Dxx, DEC-…), obligatoire. Suspendu n'est ni abandonné ni bloqué : reprenable, exclu des travaux actifs.
   - REPRISE : conditions de reprise d'un travail suspendu (texte libre).
   - BLOQUÉ PAR : dépendance <id> | autorisation | externe (<cause>).
   - MATURITÉ : documentaire | prototype | validée à l'écran (facultatif ; absente = non renseignée).
   - RATTACHEMENT : <id de chantier> : rattachement organisationnel explicite (≠ dépendance technique). */
(function(racine) {
  "use strict";
  var AUTORISATIONS = ["accordée", "non accordée", "non requise", "indéterminée"];
  var MATURITES = ["documentaire", "prototype", "validée à l'écran"];
  var CLES = ["AUTORISATION", "SUSPENDU", "REPRISE", "BLOQUÉ PAR", "MATURITÉ", "RATTACHEMENT"];
  // Décision identifiable : décision du suivi (D17-14, D9-7, D1), décision du registre ou de l'OADS (DEC-…).
  var DECISION = /\bD\d{1,2}(?:-\d{1,3})?\b|\bDEC-[A-Z0-9-]+/;
  // Source acceptable pour une suspension ou une autorisation non requise : une décision, ou une règle générique
  // (niveau N0 à N3, paragraphe §…). Une règle générique ne vaut jamais permission effective.
  var SOURCE = /\bD\d{1,2}(?:-\d{1,3})?\b|\bDEC-[A-Z0-9-]+|\bN[0-3]\b|§\s?\d/;
  var BLOC = /^\s*\[([^\]]*)\]/;

  function nettoyer(v) { return String(v == null ? "" : v).replace(/\s+/g, " ").trim(); }

  // Lit les blocs [CLÉ : valeur] en tête du texte. Renvoie { marqueurs: {CLÉ: valeur}, erreurs: [], reste }.
  function lire(texte) {
    var reste = String(texte == null ? "" : texte), marqueurs = {}, erreurs = [], m;
    while ((m = BLOC.exec(reste))) {
      var contenu = m[1], i = contenu.indexOf(":");
      reste = reste.slice(m[0].length);
      if (i < 0) { erreurs.push("bloc sans « : » : [" + contenu + "]"); continue; }
      var cle = nettoyer(contenu.slice(0, i)).toUpperCase(), valeur = nettoyer(contenu.slice(i + 1));
      if (CLES.indexOf(cle) < 0) { erreurs.push("clé inconnue : « " + cle + " »"); continue; }
      if (Object.prototype.hasOwnProperty.call(marqueurs, cle)) { erreurs.push("clé en double : « " + cle + " »"); continue; }
      var e = validerValeur(cle, valeur);
      if (e) { erreurs.push(e); continue; }
      marqueurs[cle] = valeur;
    }
    if (/\[\s*(AUTORISATION|SUSPENDU|REPRISE|BLOQUÉ PAR|MATURITÉ|RATTACHEMENT)\s*:/i.test(reste)) erreurs.push("marqueur placé après le texte libre : les marqueurs vont en tête");
    return { marqueurs: marqueurs, erreurs: erreurs, reste: reste.trim() };
  }

  function sansSource(v) { return nettoyer(v.replace(/\(.*\)\s*$/, "")); }

  // Renvoie un message d'erreur, ou null si la valeur est valide pour la clé.
  function validerValeur(cle, valeur) {
    if (!valeur) return "« " + cle + " » sans valeur";
    if (cle === "AUTORISATION") {
      var etat = sansSource(valeur);
      if (AUTORISATIONS.indexOf(etat) < 0) return "autorisation « " + valeur + " » inconnue (valeurs : " + AUTORISATIONS.join(", ") + ")";
      if (etat === "accordée") {
        var src = /\(([^)]*)\)\s*$/.exec(valeur);
        if (!src || !DECISION.test(src[1])) return "autorisation accordée sans décision identifiable entre parenthèses (ex. « accordée (D17-14) ») ; un niveau N0 à N3 ou un paragraphe ne vaut pas permission";
      }
      return null;
    }
    if (cle === "SUSPENDU") return DECISION.test(valeur) ? null : "suspension sans décision identifiable (ex. « SUSPENDU : D17-9 »)";
    if (cle === "MATURITÉ") return MATURITES.indexOf(valeur) < 0 ? "maturité « " + valeur + " » inconnue (valeurs : " + MATURITES.join(", ") + ")" : null;
    if (cle === "BLOQUÉ PAR") return /^(dépendance\s+\S+|autorisation|externe\b.*)$/.test(valeur) ? null : "cause de blocage « " + valeur + " » non reconnue (dépendance <id>, autorisation, externe (…))";
    if (cle === "RATTACHEMENT") return /^\S+$/.test(valeur) ? null : "rattachement « " + valeur + " » : un seul identifiant de chantier attendu";
    return null; // REPRISE : texte libre
  }

  // Autorisation lue d'une ligne : { etat, source, explicite, invalide }. Absente = indéterminée.
  // Au moins un marqueur invalide sur la ligne, quelle que soit sa clé (doublon compris) = indéterminée, même si un
  // marqueur AUTORISATION valide a été lu : une ligne mal formée ne prouve aucune autorisation.
  function autorisation(ligne) {
    var lu = lire(ligne && (ligne.prochaine_action_source != null ? ligne.prochaine_action_source : ligne.prochaine_action));
    if (lu.erreurs.length) return { etat: "indéterminée", source: "", explicite: false, invalide: true };
    var v = lu.marqueurs.AUTORISATION;
    if (!v) return { etat: "indéterminée", source: "", explicite: false, invalide: false };
    var s = /\(([^)]*)\)\s*$/.exec(v);
    return { etat: sansSource(v), source: s ? s[1] : "", explicite: true, invalide: false };
  }

  function de(ligne) { return lire(ligne && (ligne.prochaine_action_source != null ? ligne.prochaine_action_source : ligne.prochaine_action)); }

  // Écrit (ou remplace) un marqueur en tête du texte ; refuse une valeur invalide. Les autres marqueurs et le texte libre restent.
  function ecrire(texte, cle, valeur) {
    cle = nettoyer(cle).toUpperCase(); valeur = nettoyer(valeur);
    if (CLES.indexOf(cle) < 0) throw new Error("clé inconnue : « " + cle + " » (clés : " + CLES.join(", ") + ")");
    var e = validerValeur(cle, valeur);
    if (e) throw new Error(e);
    var lu = lire(texte);
    if (lu.erreurs.length) throw new Error("marqueurs existants mal formés, à corriger d'abord : " + lu.erreurs.join(" ; "));
    lu.marqueurs[cle] = valeur;
    var tete = CLES.filter(function(k) { return lu.marqueurs[k]; }).map(function(k) { return "[" + k + " : " + lu.marqueurs[k] + "]"; }).join(" ");
    return (tete + (lu.reste ? " " + lu.reste : "")).trim();
  }

  var api = { lire: lire, de: de, ecrire: ecrire, autorisation: autorisation, validerValeur: validerValeur, AUTORISATIONS: AUTORISATIONS, MATURITES: MATURITES, CLES: CLES };
  racine.Marqueurs = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
