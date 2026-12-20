#!/usr/bin/env bash
# SessionStart : SUIVI.md §0 réduit à « Échéances » et « Attend l'utilisateur » (titre de chaque point),
# état git, audit court. Ménage du contexte (20/12) : le reste du §0 (état, prochaines actions, ouvert,
# pièges) se lit à la demande, avec grep, aux lignes indiquées. Ne bloque jamais : sortie 0.
cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0

debut=$(grep -n '^## 0\.' SUIVI.md 2>/dev/null | head -1 | cut -d: -f1)
fin=$(grep -n '^## 1\.' SUIVI.md 2>/dev/null | head -1 | cut -d: -f1)
echo "=== Rappel de session : SUIVI.md §0, échéances et attentes (tout le §0 : lignes ${debut:-?} à ${fin:-?}, à lire avec grep) ==="
LC_ALL=C awk '
  /^## 0\./ {z=1; next}
  /^## 1\./ {z=0}
  !z {next}
  /^\*\*/ { f = ($0 ~ /^\*\*(Échéances|Attend l.utilisateur)/); if (f) print; next }
  !f || /^[[:space:]]*$/ {next}
  {
    t=$0
    # titre du point : le gras d ouverture, sinon jusqu au premier « : » (après 10 octets), sinon coupe vers 150 octets sur un espace
    m=match(t, /^[[:space:]]*([-*]|[0-9]+\.)[[:space:]]+/); d=(m ? RLENGTH : 0)
    p=index(substr(t, d + 1), " : "); if (p) p+=d
    if (substr(t, d + 1, 2) == "**") { q=index(substr(t, d + 3), "**"); if (q && d + q + 3 < 150) p=d + q + 4 }
    if (p > d + 10 && p < 150) { t=substr(t, 1, p - 1) " …" }
    else if (length(t) > 150) {
      c=150; while (c > 0 && substr(t, c, 1) != " ") c--
      t=substr(t, 1, (c ? c : 150)) "…"
    }
    print t
  }' SUIVI.md 2>/dev/null

echo "=== État git ==="
echo "Branche : $(git branch --show-current 2>/dev/null)"
git status --short 2>/dev/null | head -20

echo "=== Audit (détail : /audit) ==="
node scripts/audit-projet.mjs --court 2>/dev/null || echo "Audit indisponible (node absent)"
exit 0
