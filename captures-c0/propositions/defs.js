/* Icônes et filtres SVG partagés, injectés une seule fois hors des cadres
   (un dégradé défini dans un élément masqué ne s'affiche pas dans Chrome). */
document.body.insertAdjacentHTML("afterbegin", '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' +
  '<linearGradient id="bubble-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD9F6"/><stop offset=".36" stop-color="#F17BD7"/><stop offset=".7" stop-color="#B65CFF"/><stop offset="1" stop-color="#6234F0"/></linearGradient>' +
  '<linearGradient id="bubble-shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".3" stop-color="#fff" stop-opacity=".35"/><stop offset=".44" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
  '<filter id="bubble-gloss" x="-6%" y="-25%" width="112%" height="160%" color-interpolation-filters="sRGB">' +
  '<feGaussianBlur in="SourceAlpha" stdDeviation="3.2" result="b"/>' +
  '<feSpecularLighting in="b" surfaceScale="5" specularConstant=".95" specularExponent="20" lighting-color="#ffffff" result="s"><feDistantLight azimuth="240" elevation="50"/></feSpecularLighting>' +
  '<feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/>' +
  '<feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".6" k4="0" result="lit"/>' +
  '<feGaussianBlur in="SourceAlpha" stdDeviation="7" result="sh"/><feOffset in="sh" dy="9" result="sho"/>' +
  '<feFlood flood-color="#05040c" flood-opacity=".65"/><feComposite in2="sho" operator="in" result="shadow"/>' +
  '<feMerge><feMergeNode in="shadow"/><feMergeNode in="lit"/></feMerge></filter>' +
  '<pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="currentColor" opacity=".35"/><rect width="3" height="6" fill="currentColor"/></pattern>' +
  "</defs>" +
  ["map|<path d='M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z'/><path d='M9 4v14M15 6v14'/>",
   "grid|<rect x='3' y='3' width='7' height='7' rx='1.5'/><rect x='14' y='3' width='7' height='7' rx='1.5'/><rect x='3' y='14' width='7' height='7' rx='1.5'/><rect x='14' y='14' width='7' height='7' rx='1.5'/>",
   "overlap|<circle cx='9' cy='12' r='6'/><circle cx='15' cy='12' r='6'/>",
   "users|<circle cx='9' cy='8' r='3.5'/><path d='M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5'/><path d='M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.8.7 3 2.4 3.5 5.2'/>",
   "tv|<rect x='3' y='7' width='18' height='13' rx='2'/><path d='m8 3 4 4 4-4'/>",
   "game|<rect x='2.5' y='7' width='19' height='11' rx='4'/><path d='M7 12.5h4M9 10.5v4'/><path d='M16 11.5h.01M17.5 13.8h.01'/>",
   "chat|<path d='M4 5h16v11H9l-5 4z'/>",
   "clip|<circle cx='6' cy='6' r='3'/><circle cx='6' cy='18' r='3'/><path d='M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12'/>",
   "sliders|<path d='M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12'/><circle cx='16' cy='6' r='2'/><circle cx='10' cy='12' r='2'/><circle cx='18' cy='18' r='2'/>",
   "shield|<path d='M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z'/><path d='m9 12 2 2 4-4'/>",
   "plus|<path d='M12 5v14M5 12h14'/>", "minus|<path d='M5 12h14'/>",
   "play|<path d='M7 4.5v15l12-7.5z' fill='currentColor'/>", "stop|<rect x='6' y='6' width='12' height='12' rx='2' fill='currentColor'/>",
   "chev|<path d='m6 9 6 6 6-6'/>", "menu|<path d='M4 7h16M4 12h16M4 17h16'/>", "x|<path d='M6 6l12 12M18 6 6 18'/>",
   "info|<circle cx='12' cy='12' r='9'/><path d='M12 11v5M12 8h.01'/>", "arrow|<path d='M5 12h14M13 6l6 6-6 6'/>",
   "pause|<path d='M9 5v14M15 5v14'/>", "globe|<circle cx='12' cy='12' r='9'/><path d='M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18'/>",
   "max|<path d='M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7'/>", "target|<circle cx='12' cy='12' r='8'/><circle cx='12' cy='12' r='2'/><path d='M12 2v4M12 18v4M2 12h4M18 12h4'/>",
   "help|<circle cx='12' cy='12' r='9'/><path d='M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01'/>",
   "search|<circle cx='11' cy='11' r='7'/><path d='m20 20-4-4'/>", "filter|<path d='M4 5h16l-6 8v6l-4-2v-4z'/>",
   "share|<circle cx='18' cy='5' r='2.5'/><circle cx='6' cy='12' r='2.5'/><circle cx='18' cy='19' r='2.5'/><path d='m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4'/>",
   "ext|<path d='M14 4h6v6M20 4l-9 9M18 14v5H5V6h5'/>", "layers|<path d='m12 3 9 5-9 5-9-5z'/><path d='m3 13 9 5 9-5'/>",
   "reset|<path d='M4 4v6h6'/><path d='M5 15a8 8 0 1 0 2-8.5L4 10'/>", "list|<path d='M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01'/>",
   "table|<rect x='3' y='4' width='18' height='16' rx='2'/><path d='M3 10h18M9 4v16'/>", "chart|<path d='M5 20V11M11 20V5M17 20v-7M3 20h18'/>",
   "raid|<path d='M4 18c3-7 8-10 15-10'/><path d='m15 4 4 4-4 4'/>", "eye|<path d='M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z'/><circle cx='12' cy='12' r='3'/>"
  ].map(function (s) { var p = s.split("|"); return '<symbol id="i-' + p[0] + '" viewBox="0 0 24 24">' + p[1] + "</symbol>" }).join("") +
  "</svg>")
window.I = function (n, cls) { return '<svg class="i ' + (cls || "") + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>' }
