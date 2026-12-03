# B3D-6 : mesures sur les pixels rendus. Lancer avec le Python fourni par Blender (numpy et OpenImageIO inclus), après les deux rendus :
#   "C:\Program Files\Blender Foundation\Blender 5.3\5.3\python\bin\python.exe" mesurer.py [dossier des rendus]
# Écrit <dossier>/mesures.json (lu par construire.mjs) et <dossier>/alignement.png (les titres superposés, calés sur la ligne de base du manifeste).
#
# - Face : pixels du masque « face plate » (au moins 90 % de couverture, érodés d'un pixel), composés sur #090914. Luminance relative WCAG 2.x.
#   Zone la plus sombre : le mot est découpé en 20 colonnes ; dans chacune, 10e centile de la luminance ; on retient la colonne la plus sombre.
# - Tranche (C1+) : pixels opaques ni face ni proches de la face (érosion de 5 px), côté droit des lettres compris.
# - Reflets (C1+) : taches claires (luminance >= 0,68 ; la face médiane est vers 0,38) d'au moins 25 px à 2x, comptées par lettre (colonnes de la lettre dans le manifeste) ;
#   c'est un indice, le jugement « suivent la forme » reste visuel.
# - Ombre : pixels sombres translucides ; poids = somme de leur alpha rapportée au nombre de pixels de lettre ; alpha maximal.
# - Alignement : sur la lettre « e » (présente dans les quatre titres, sans accent), rang haut et rang bas de la face, rapportés à la ligne de base.
import json, os, sys
import numpy as np
import OpenImageIO as oiio

ICI = os.path.dirname(os.path.abspath(__file__))
R = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ICI, "rendus")
BG = np.array([9, 9, 20], np.float64) / 255

def lire(p):
    i = oiio.ImageInput.open(p); a = np.asarray(i.read_image("uint8"), np.float64) / 255; i.close(); return a

def ecrire(p, a):
    o = oiio.ImageOutput.create(p); o.open(p, oiio.ImageSpec(a.shape[1], a.shape[0], 3, "uint8")); o.write_image(np.ascontiguousarray(a)); o.close()

def lum(c):
    l = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return l @ np.array([0.2126, 0.7152, 0.0722])

def compose(a): return a[..., :3] * a[..., 3:4] + BG * (1 - a[..., 3:4])

def eroder(m, n=1):
    for _ in range(n):
        m = m & np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)
    return m

def dilater(m, n=1):
    for _ in range(n):
        m = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
    return m

LF = float(lum(BG))
contraste = lambda l: (l + 0.05) / (LF + 0.05)

def taches(m, mini=25):
    """Centres (colonne) des composantes connexes (8 voisins) d'au moins `mini` pixels."""
    pts = set(zip(*[v.tolist() for v in np.nonzero(m)]))
    res = []
    while pts:
        pile = [pts.pop()]; n = 0; sx = 0
        while pile:
            y, x = pile.pop(); n += 1; sx += x
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    q = (y + dy, x + dx)
                    if q in pts: pts.remove(q); pile.append(q)
        if n >= mini: res.append((sx / n, n))
    return res

def mesurer(dossier, vid, slug):
    base = os.path.join(dossier, f"{vid}-{slug}-2x")
    a = lire(base + ".png"); m = lire(base + "-masque.png")[..., 0]
    f = compose(a)
    face = eroder(m > 0.9, 1)
    L = lum(f)
    xs = np.where(face)[1]
    bornes = np.linspace(xs.min(), xs.max() + 1, 21).astype(int)
    colonnes = []
    for x0, x1 in zip(bornes[:-1], bornes[1:]):
        v = L[:, x0:x1][face[:, x0:x1]]
        if len(v) > 150: colonnes.append((float(np.percentile(v, 10)), float(np.median(v))))
    sombre = min(c[0] for c in colonnes)
    tranche = (a[..., 3] > 0.98) & ~dilater(m > 0.05, 5)
    ombre = (a[..., :3].max(axis=2) <= 14.5 / 255) & (a[..., 3] > 0) & (a[..., 3] < 0.8)
    lettre = a[..., 3] > 0.9
    r = {"ombre_poids": float(a[..., 3][ombre].sum() / lettre.sum()), "ombre_alpha_max": float(np.percentile(a[..., 3][ombre], 99.5)) if ombre.any() else 0.0,
         "pixels_face": int(face.sum()), "face_moyenne": float(L[face].mean()), "face_mediane": float(np.median(L[face])),
         "face_zone_sombre": sombre, "contraste_zone_sombre": contraste(sombre),
         "face_centile1": float(np.percentile(L[face], 1)), "contraste_centile1": contraste(float(np.percentile(L[face], 1))),
         "contraste_moyen": contraste(float(L[face].mean())),
         "tranche_mediane": float(np.median(L[tranche])) if tranche.sum() > 200 else None,
         "reflets_part": float((L[face] > 0.72).mean())}
    t = next(t for v in json.load(open(os.path.join(dossier, "manifeste.json"), encoding="utf-8"))["variantes"] if v["id"] == vid for t in v["titres"] if t["slug"] == slug)
    if "lettres" in t:
        centres = taches((L > 0.68) & (a[..., 3] > 0.9))
        par_lettre = [[l["c"], sum(1 for x, _ in centres if l["x0"] - 2 <= x <= l["x1"] + 2)] for l in t["lettres"]]
        r["reflets_par_lettre"] = par_lettre
        r["reflets_min_lettre"] = min(n for c, n in par_lettre if c not in "\u2019")
    return r

res = {"fond": "#090914", "titres": {}}
manif = json.load(open(os.path.join(R, "manifeste.json"), encoding="utf-8"))
ref_dir = os.path.join(R, "reference")
variantes = [(v["id"], R) for v in manif["variantes"]]
if os.path.exists(os.path.join(ref_dir, "manifeste.json")): variantes.insert(0, ("c1", ref_dir))
for vid, d in variantes:
    mf = json.load(open(os.path.join(d, "manifeste.json"), encoding="utf-8"))
    v = next(x for x in mf["variantes"] if x["id"] == vid)
    res["titres"][vid] = {t["slug"]: mesurer(d, vid, t["slug"]) for t in v["titres"]}

# alignement : lettre « e » de chaque titre (colonnes centrales de la lettre), puis montage superposé
res["alignement"] = {}
for v in manif["variantes"]:
    lignes = {}
    for t in v["titres"]:
        es = [l for l in t["lettres"] if l["c"] == "e"]
        if not es: continue
        e = es[-1]; lg = e["x1"] - e["x0"]
        x0, x1 = int(e["x0"] + 0.30 * lg), int(e["x0"] + 0.55 * lg)
        m = lire(os.path.join(R, f"{v['id']}-{t['slug']}-2x-masque.png"))[..., 0]
        col = m[:, x0:x1]
        def rang(profil, depuis_haut):
            """Rang (fraction de pixel) où la couverture maximale des colonnes passe 50 %."""
            p = profil if depuis_haut else profil[::-1]
            i = int(np.argmax(p > 0.5))
            frac = i + (0.5 - p[i - 1]) / (p[i] - p[i - 1]) - 1 if i > 0 else float(i)
            return frac if depuis_haut else len(p) - 1 - frac
        prof = col.max(axis=1)
        haut, bas = rang(prof, True), rang(prof, False)
        lignes[t["slug"]] = {"haut_e": round(t["ligne_de_base"] - haut, 2), "bas_e": round(t["ligne_de_base"] - bas, 2)}
    if lignes:
        ecart = {k: round(max(l[k] for l in lignes.values()) - min(l[k] for l in lignes.values()), 2) for k in ("haut_e", "bas_e")}
        res["alignement"][v["id"]] = {"titres": lignes, "ecart_max": ecart, "ligne_de_base_manifeste": {t["slug"]: t["ligne_de_base"] for t in v["titres"]}}

# montage : les titres de la première variante, calés sur leur ligne de base et leur marge gauche, en transparence les uns sur les autres puis en pile
v = manif["variantes"][0]
W = max(t["w"] for t in v["titres"]) + 60; HB = 190; H = 290
couches, pile = [], []
for t in v["titres"]:
    a = lire(os.path.join(R, f"{v['id']}-{t['slug']}-2x.png"))
    c = np.zeros((H, W, 4)); y = HB - t["ligne_de_base"]; x = 30 - t["marges"]["gauche"]
    x0 = max(x, 0); c[y:y + t["h"], x0:x + t["w"]] = a[:, x0 - x:]
    couches.append(c)
    g = compose(c)
    g[HB] = (0.35, 0.85, 0.35); g[int(round(HB - v["capitale"]))] = (0.9, 0.4, 0.4); g[int(round(HB - v["hauteur_x"]))] = (0.9, 0.75, 0.3)
    pile.append(g)
sup = np.tile(BG, (H, W, 1))
for c in couches: al = c[..., 3:4] * 0.45; sup = c[..., :3] * al + sup * (1 - al)
sup[HB] = (0.35, 0.85, 0.35); sup[int(round(HB - v["capitale"]))] = (0.9, 0.4, 0.4); sup[int(round(HB - v["hauteur_x"]))] = (0.9, 0.75, 0.3)
img = np.vstack([sup] + pile)
ecrire(os.path.join(R, "alignement.png"), np.clip(img * 255 + 0.5, 0, 255).astype(np.uint8))

json.dump(res, open(os.path.join(R, "mesures.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for vid, ts in res["titres"].items():
    for slug, r in ts.items():
        tr = f"{r['tranche_mediane']:.3f}" if r["tranche_mediane"] is not None else "-"
        print(f"{vid:4} {slug:14} face moy {r['face_moyenne']:.3f} med {r['face_mediane']:.3f} sombre {r['face_zone_sombre']:.3f} ({r['contraste_zone_sombre']:.2f}:1) c1% {r['contraste_centile1']:.2f}:1 moy {r['contraste_moyen']:.2f}:1 tranche {tr} reflets {100*r['reflets_part']:.0f} %")
print(json.dumps(res["alignement"], ensure_ascii=False))
