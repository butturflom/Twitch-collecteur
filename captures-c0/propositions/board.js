/* Planche des maquettes : recopie l'écran (<template id="screen">) dans
   chaque cadre, puis laisse la page remplir ses graphiques (window.fillFrame).
   Paramètres d'URL, pour les captures seulement :
     ?only=<clé du cadre>  n'affiche que ce cadre, sans marge
     &y=<px>               décale la vue vers le bas (capture par tranches)
   Aucun accès réseau, aucune dépendance. */
(function () {
  var q = new URLSearchParams(location.search)
  var tpl = document.getElementById("screen")
  document.querySelectorAll(".frame").forEach(function (f) {
    var t = f.dataset.tpl ? document.getElementById(f.dataset.tpl) : tpl
    f.appendChild(t.content.cloneNode(true))
    var w = parseInt(f.style.width, 10) || f.clientWidth
    if (window.fillPage) window.fillPage(f, w, f.dataset)
    if (window.OV) window.OV.fillShell(f)
    if (window.fillFrame) window.fillFrame(f, w, f.dataset)
    /* typographie française : espace fine insécable entre milliers et avant k / % */
    var tw = document.createTreeWalker(f, NodeFilter.SHOW_TEXT), n
    while ((n = tw.nextNode())) if (/\d [\dk%]/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/(\d) (?=[\dk%])/g, "$1 ")
    tw = document.createTreeWalker(f, NodeFilter.SHOW_TEXT)
    while ((n = tw.nextNode())) if (/\d h \d/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/(\d) h (\d)/g, "$1 h $2")
  })
  var only = q.get("only")
  if (only) {
    document.body.classList.add("only")
    document.querySelectorAll(".frame-wrap").forEach(function (w) {
      if (w.dataset.key === only) w.classList.add("on")
    })
  }
  if (only) setTimeout(function () { document.title = "H=" + document.querySelector(".frame-wrap.on").offsetHeight }, 3000)
  var y = parseInt(q.get("y") || "0", 10)
  if (y) document.body.style.marginTop = -y + "px"
})()
