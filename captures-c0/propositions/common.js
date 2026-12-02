/* Aides partagées des maquettes (aucune dépendance, aucun réseau). */
window.OV = (function () {
  var C = {
    etoiles: "#4d8dff", mirabelle_tv: "#ff7aa8", xari: "#ff7a45", zorvan: "#2bb3a3", lunaestra: "#e8b23a",
    orionlive: "#3a7bff", velvetfox: "#9b5cff", sablier: "#e07a4a", gotaga: "#2fbf71", kamet0: "#f5b83d",
    tidou: "#3fb6d9", nopalgames: "#4caf50", zerator: "#d94f6b", mynthos: "#2fae4f", jbzz: "#6b6bff", maghla: "#c77dff"
  }
  function pl(name, size) {
    var c = C[name.toLowerCase()] || "#8f7bd8"
    return '<span class="pl ' + (size || "") + '" style="--c:' + c + '" aria-hidden="true">' + name[0].toUpperCase() + "</span>"
  }
  function ch(name, size) { return '<span class="ch">' + pl(name, size) + "<span>" + name + "</span></span>" }
  function fr(n, d) { return n.toLocaleString("fr-FR", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }).replace(/ | /g, " ") }
  /* Titre Bubble 3D : texte SVG gonflé (contour rond), dégradé de marque,
     reflet spéculaire et ombre douce. Décor seulement : le vrai titre est
     dans un .sr-only juste avant (lecteurs d'écran, copier-coller). */
  function bubble(el) {
    var t = el.dataset.text
    var size = parseFloat(el.dataset.size || "84")
    el.innerHTML = '<span class="sr-only">' + t + '</span><svg aria-hidden="true" focusable="false"><text x="12" y="' + (size * 0.96) + '" font-family="Inter, Segoe UI, sans-serif" font-weight="900" font-size="' + size + '" letter-spacing="' + (size * 0.03) + '" fill="url(#bubble-fill)" stroke="url(#bubble-fill)" stroke-width="' + (size * 0.075) + '" stroke-linejoin="round" paint-order="stroke" filter="url(#bubble-gloss)">' + t.replace(/'/g, "’") + '</text><text x="12" y="' + (size * 0.96) + '" font-family="Inter, Segoe UI, sans-serif" font-weight="900" font-size="' + size + '" letter-spacing="' + (size * 0.03) + '" fill="url(#bubble-shine)" stroke="none" opacity=".9" style="mix-blend-mode:screen">' + t.replace(/'/g, "’") + "</text></svg>"
    var svg = el.querySelector("svg")
    var fit = function () {
      var b = svg.querySelector("text").getBBox()
      var pad = size * 0.16
      svg.setAttribute("viewBox", (b.x - pad) + " " + (b.y - pad) + " " + (b.width + pad * 2) + " " + (b.height + pad * 2.4))
      svg.style.width = el.dataset.width || "100%"
    }
    fit()
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit)
  }
  /* Graphique en lignes 2D : axes, graduations espacées (pas d'étiquettes
     qui se touchent : une étiquette tous les N points selon la largeur),
     zone grisée « pas d'écoute ». */
  function lines(el, series, opts) {
    var W = el.clientWidth || 500, H = opts.h || 220, L = 44, R = 12, T = 12, B = 28
    var n = series[0].v.length, max = opts.max
    var x = function (i) { return L + (W - L - R) * i / (n - 1) }
    var y = function (v) { return T + (H - T - B) * (1 - v / max) }
    var s = '<svg width="' + W + '" height="' + H + '" role="img" aria-label="' + opts.label + '">'
    for (var k = 0; k <= 4; k++) {
      var v = max * k / 4, yy = y(v)
      s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + yy + '" y2="' + yy + '" stroke="var(--grid-line)"/>'
      s += '<text x="' + (L - 8) + '" y="' + (yy + 4) + '" text-anchor="end" font-size="12" fill="var(--text-subtle)" font-family="var(--font-mono)">' + opts.fmt(v) + "</text>"
    }
    if (opts.gap) s += '<rect x="' + x(opts.gap[0]) + '" y="' + T + '" width="' + (x(opts.gap[1]) - x(opts.gap[0])) + '" height="' + (H - T - B) + '" fill="var(--surface-2)" opacity=".9"/><text x="' + ((x(opts.gap[0]) + x(opts.gap[1])) / 2) + '" y="' + (T + 14) + '" text-anchor="middle" font-size="12" fill="var(--text-subtle)">pas d’écoute</text>'
    var minGap = 64, last = -1e9
    opts.xl.forEach(function (lab, i) { if (lab && x(i) - last >= minGap) { last = x(i); s += '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="12" fill="var(--text-subtle)" font-family="var(--font-mono)">' + lab + "</text>" } })
    series.forEach(function (se) {
      var d = se.v.map(function (v, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1) }).join(" ")
      s += '<path d="' + d + '" fill="none" stroke="' + se.c + '" stroke-width="1.8" stroke-linejoin="round"/>'
    })
    el.innerHTML = s + "</svg>"
  }
  function rnd(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 } }

  /* ---- Shell partagé : barre latérale, en-tête, barre d'état, tiroir ---- */
  var NAV = [
    ["Observatoire", [["map", "Carte", "map"], ["overview", "Vue d’ensemble", "grid"]]],
    ["Analyse et flux", [["audiences", "Audiences", "overlap"], ["rosters", "Rosters", "users"]]],
    ["Exploration", [["channel", "Par chaîne", "tv"], ["game", "Par jeu", "game"], ["chat", "Chat", "chat"], ["clip", "Clip", "clip"]]],
    ["Configuration", [["settings", "Réglages", "sliders"]]]
  ]
  function ic(n) { return '<svg class="i" aria-hidden="true"><use href="#i-' + n + '"/></svg>' }
  function nav(active) {
    return '<nav class="nav" aria-label="Navigation principale">' + NAV.map(function (g) {
      return "<h3>" + g[0] + "</h3>" + g[1].map(function (it) {
        return '<a href="#"' + (it[0] === active ? ' aria-current="page"' : "") + ">" + ic(it[2]) + it[1] + "</a>"
      }).join("")
    }).join("") + "</nav>"
  }
  var BRAND = '<div class="brand"><span class="brand-orb" aria-hidden="true"><i></i><i></i></span><span><b>Overlap</b><small>Analyse d’audience</small></span></div>'
  var FOOT = '<div class="side-foot"><div class="privacy"><b>' + ic("shield") + "Données anonymisées</b>Les pseudos sont remplacés par une empreinte et le texte des messages n’est jamais conservé.</div>" +
    '<button class="btn" type="button">' + ic("plus") + "Ajouter un streamer</button></div>"
  function fillShell(root) {
    root.querySelectorAll('[data-shell="sidebar"]').forEach(function (el) { el.classList.add("theme-dark"); el.innerHTML = BRAND + nav(el.dataset.active) + FOOT })
    root.querySelectorAll('[data-shell="topbar"]').forEach(function (el) {
      var period = el.dataset.period
      el.innerHTML = '<button class="btn icon burger ghost" type="button" aria-label="Ouvrir la navigation">' + ic("menu") + "</button>" +
        '<nav class="crumbs" aria-label="Fil d’Ariane"><span class="root">Overlap</span><span class="sep">/</span><span class="here" aria-current="page">' + el.dataset.page + "</span>" +
        (period ? '<span class="sep">/</span><span class="crumb-period">Période : ' + period + "</span>" : "") + "</nav>" +
        '<div class="top-actions"><button class="status-pill" type="button" aria-haspopup="dialog"><span class="dot" aria-hidden="true"></span>Collecteur en ligne' + ic("chev", "sm") + "</button>" +
        '<button class="btn primary" type="button" aria-label="Démarrer l’écoute">' + ic("play", "sm") + '<span class="lbl">Démarrer l’écoute</span></button>' +
        '<button class="btn ghost" type="button" aria-label="Arrêter">' + ic("stop", "sm") + '<span class="lbl">Arrêter</span></button></div>'
    })
    root.querySelectorAll('[data-shell="statusbar"]').forEach(function (el) {
      el.innerHTML = '<button class="status-pill" type="button" aria-haspopup="dialog"><span class="dot" aria-hidden="true"></span>Collecteur en ligne' + ic("chev", "sm") + "</button>" +
        '<span class="when">' + (el.dataset.when || "") + "</span>"
    })
    root.querySelectorAll('[data-shell="drawer"]').forEach(function (el) {
      el.classList.add("theme-dark")
      el.innerHTML = '<div class="drawer-scrim" aria-hidden="true"></div><div class="drawer" role="dialog" aria-modal="true" aria-label="Navigation">' +
        BRAND.replace("</span></div>", '</span><button class="btn icon ghost" type="button" aria-label="Fermer la navigation">' + ic("x") + "</button></div>") +
        nav(el.dataset.active) + FOOT + "</div>"
    })
    root.querySelectorAll(".bubble-title[data-text]").forEach(bubble)
  }
  return { C: C, pl: pl, ch: ch, fr: fr, bubble: bubble, lines: lines, rnd: rnd, ic: ic, fillShell: fillShell }
})()
