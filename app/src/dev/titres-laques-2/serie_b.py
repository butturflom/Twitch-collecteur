# B3D-9 : la série des 8 titres de pages dans la variante B retenue par l'utilisateur (face cyan unie, bords bleu indigo, reflets tels quels).
# L'aspect n'est pas redéfini ici : couleurs_cyan.py est chargé sans son appel final main(), et la boucle, l'échelle et le manifeste sont ceux de
# serie_c1.py. Seuls changent le bleu (B), la liste (sans « Overlap ») et le dossier de sortie. Noms de fichiers inchangés (c1-<slug>-2x.webp).
#
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --factory-startup --python serie_b.py
# Sorties dans rendus/serie-b/ (non versionné). TL_SORTIE=<dossier> écrit dans <dossier>/serie-b/. TL_TITRES=a,b limite les titres (même échelle).
# Ne pas poser TL_FACE, TL_COTE, TL_CHANFREIN, TL_FORCE_FACE ni TL_APERCU : les valeurs par défaut sont celles que l'utilisateur a vues.

import os

ICI = os.path.dirname(os.path.abspath(__file__))
assert not [v for v in ("TL_FACE", "TL_COTE", "TL_CHANFREIN", "TL_FORCE_FACE", "TL_FORME_O", "TL_ESSAIS_O") if os.environ.get(v)], "réglage d'essai posé dans l'environnement"
_chemin = os.path.join(ICI, "couleurs_cyan.py")
with open(_chemin, encoding="utf-8") as f: _src = f.read().rstrip()
assert _src.endswith("\nmain()"), "couleurs_cyan.py ne se termine plus par main()"
K = {"__file__": _chemin, "__name__": "couleurs_cyan"}
exec(compile(_src[:-len("main()")], _chemin, "exec"), K)
S = K["S"]

K["COURANT"]["bleu"] = K["VARIANTES"]["b"][1]
S["TITRES"] = [(slug, texte) for slug, texte in S["TITRES"] if slug != "overlap"]
S["SORTIE"] = os.path.join(os.environ.get("TL_SORTIE") or os.path.join(ICI, "rendus"), "serie-b")
S["C1"]["VARIANTES"]["c1"]["nom"] = "B3D-9 B : face cyan #75DFF5, bords indigo #3A22A8"
S["main"]()
