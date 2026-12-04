# Épaisseur du fût (barre du I à mi-hauteur) et largeur de la fente intérieure, en fraction de la hauteur de capitale ; rapport des petites capitales de Varsity.
#   blender --background --factory-startup --python mesurer_traits.py -- <fichier.ttf> [...]
import bpy, sys, os
import numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(ICI, "..", "titres-laques-2")); sys.dont_write_bytecode = True
import geometrie as G
for p in sys.argv[sys.argv.index("--") + 1:]:
    f = bpy.data.fonts.load(p)
    def contours(c): return [G._echantillonner(s) for s in G._splines(c, f)]
    H = np.vstack(contours("H")); h = H[:, 1].max() - H[:, 1].min()
    res = []
    for car in "IT":
        cs = contours(car); a = np.vstack(cs)
        gr = G.Grille(a[:, 0].min() - .05, a[:, 1].min() - .05, a[:, 0].max() + .05, a[:, 1].max() + .05, 4000)
        ligne = G.interieur(gr, cs)[int((0.5 * h - gr.y0) * gr.g) if car == "I" else int((0.3 * h - gr.y0) * gr.g)]
        i = np.flatnonzero(np.diff(ligne.astype(int))); seg = np.diff(i) / gr.g / h
        res.append(f"{car} pleins {np.round(seg[0::2], 3).tolist()} vides {np.round(seg[1::2], 3).tolist()}")
    x = np.vstack(contours("x"))
    print("[traits]", os.path.basename(p), "x/H", round(float((x[:, 1].max() - x[:, 1].min()) / h), 3), "|", " | ".join(res), flush=True)
