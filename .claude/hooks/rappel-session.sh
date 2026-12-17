#!/usr/bin/env bash
# SessionStart : résumé de SUIVI.md §0 (une ligne par point), état git, audit court.
# ENV-A (A-01) : chaque point est coupé à sa première phrase (après 30 octets) ou vers 260 octets ;
# le détail reste dans SUIVI.md §0 (lignes indiquées). Ne bloque jamais : sortie 0.
cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0

debut=$(grep -n '^## 0\.' SUIVI.md 2>/dev/null | head -1 | cut -d: -f1)
fin=$(grep -n '^## 1\.' SUIVI.md 2>/dev/null | head -1 | cut -d: -f1)
echo "=== Rappel de session : SUIVI.md §0 résumé (détail : SUIVI.md lignes ${debut:-?} à ${fin:-?}) ==="
LC_ALL=C awk '
  /^## 0\./ {f=1; next}
  /^## 1\./ {f=0}
  !f || /^[[:space:]]*$/ {next}
  /^(#|\*\*)/ {print; next}
  {
    t=$0
    # coupe à la première fin de phrase après le repère de liste (caractères ASCII : jamais au milieu d un caractère)
    m=match(t, /^[[:space:]]*([-*]|[0-9]+\.)[[:space:]]+/); d=(m ? RLENGTH : 0)
    p=index(substr(t, d + 1), ". "); if (p) p+=d
    if (p > d + 30 && p < 260) { t=substr(t, 1, p) " …" }
    else if (length(t) > 260) {
      c=260; while (c > 0 && substr(t, c, 1) != " ") c--
      t=substr(t, 1, (c ? c : 260)) "…"
    }
    print t
  }' SUIVI.md 2>/dev/null

echo "=== État git ==="
echo "Branche : $(git branch --show-current 2>/dev/null)"
git status --short 2>/dev/null | head -20

echo "=== Audit (détail : /audit) ==="
node scripts/audit-projet.mjs --court 2>/dev/null || echo "Audit indisponible (node absent)"
exit 0
