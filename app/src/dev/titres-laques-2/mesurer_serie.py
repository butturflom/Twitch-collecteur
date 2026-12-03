# B3D-7 : contrôles de la série C1 sur les images rendues par serie_c1.py. Python fourni par Blender (numpy et OpenImageIO inclus) :
#   "C:\Program Files\Blender Foundation\Blender 5.3\5.3\python\bin\python.exe" mesurer_serie.py --reference <dossier d'un rendu de reference_c1.py> --rejeu <autre dossier serie-c1>
#   (--avant <dossier serie-c1 d'avant la retouche du « o »> en plus pour B3D-7bis)
# Écrit rendus/serie-c1/mesures.json (lu par serie.mjs). --rendus <dossier serie-c1> pour mesurer ailleurs.
#
# - Référence : les titres communs avec reference_c1.py, comparés par SHA-256 (png, webp, masque) et pixel à pixel (png).
# - Ligne de base : sur le masque de face, rang bas (au sous-pixel, par la couverture) de chaque lettre à l'abscisse de son point le plus bas, compté depuis la
#   ligne_de_base du manifeste. La même lettre doit tomber au même endroit dans tous les titres où elle figure (écart <= 1 px à 2x).
# - Échelle : hauteur de face de la même lettre d'un titre à l'autre.
import hashlib, json, os, sys
import numpy as np
import OpenImageIO as oiio

ICI = os.path.dirname(os.path.abspath(__file__))
def option(nom, defaut=None): return sys.argv[sys.argv.index(nom) + 1] if nom in sys.argv else defaut
R = option("--rendus", os.path.join(ICI, "rendus", "serie-c1"))
REF = option("--reference", os.path.join(ICI, "rendus", "reference"))
REJEU = option("--rejeu")
AVANT = option("--avant")      # B3D-7bis : copie du dossier serie-c1 d'avant la retouche du « o » (commit 93b225e)

def lire(p):
    i = oiio.ImageInput.open(p); a = np.asarray(i.read_image("uint8")); i.close(); return a
def sha(p):
    with open(p, "rb") as f: return hashlib.sha256(f.read()).hexdigest()

with open(os.path.join(R, "manifeste.json"), encoding="utf-8") as f: manif = json.load(f)
v = manif["variantes"][0]; titres = v["titres"]
res = {}

# ---- référence
if os.path.isdir(REF):
    with open(os.path.join(REF, "manifeste.json"), encoding="utf-8") as f: mr = json.load(f)["variantes"][0]
    lignes = []
    for t in mr["titres"]:
        for suffixe in (".png", ".webp", "-masque.png"):
            nom = f"c1-{t['slug']}-2x{suffixe}"
            a, b = os.path.join(R, nom), os.path.join(REF, nom)
            l = {"fichier": nom, "sha_identique": sha(a) == sha(b), "octets": os.path.getsize(a), "octets_reference": os.path.getsize(b)}
            x, y = lire(a), lire(b)
            l["pixels_differents"] = int((x != y).any(axis=-1).sum()) if x.shape == y.shape else "dimensions différentes"
            lignes.append(l)
    res["reference"] = {"dossier": os.path.abspath(REF), "ppe_reference": mr["ppe"], "ppe": v["ppe"], "titres": len(mr["titres"]), "fichiers": lignes,
                        "identiques": all(l["sha_identique"] for l in lignes)}

# ---- ligne de base et échelle, sur les masques
par_lettre = {}
for t in titres:
    m = lire(os.path.join(R, f"c1-{t['slug']}-2x-masque.png"))[..., 0].astype(np.float64) / 255
    for l in t["lettres"]:
        if not l["c"].isalpha(): continue
        attendu = t["ligne_de_base"] - l["bas_em"] * v["ppe"] - 4          # la face est en retrait d'environ 4 px du contour de la police
        bas = []
        for x in range(int(l["bas_x"]) - 3, int(l["bas_x"]) + 4):
            if not 0 <= x < m.shape[1]: continue
            c = m[:, x]
            r = [i for i in range(max(int(attendu) - 9, 1), min(int(attendu) + 10, len(c) - 3)) if c[i] >= 0.5 and c[i + 1] < 0.5]
            if r:
                i = min(r, key=lambda i: abs(i + 1 - attendu))
                bas.append(i + float(c[i:i + 3].sum()))                    # bord au sous-pixel : couverture des deux rangs suivants
        if bas: par_lettre.setdefault(l["c"], []).append({"titre": t["slug"], "depuis_la_ligne": round(max(bas) - t["ligne_de_base"] + l["bas_em"] * v["ppe"], 2)})
communes = {c: x for c, x in par_lettre.items() if len({e["titre"] for e in x}) > 1}
ecarts = {c: round(max(e["depuis_la_ligne"] for e in x) - min(e["depuis_la_ligne"] for e in x), 2) for c, x in communes.items()}
tout = [e["depuis_la_ligne"] for x in par_lettre.values() for e in x]
lies = set(e["titre"] for x in communes.values() for e in x)
res["ligne_de_base"] = {"ecart_par_lettre_commune": ecarts, "ecart_max_lettres_communes": max(ecarts.values()), "titres_couverts": len(lies),
                        "mediane_toutes_lettres": round(float(np.median(tout)), 2), "min": min(tout), "max": max(tout), "lettres_mesurees": len(tout),
                        "mediane_par_titre": {t["slug"]: round(float(np.median([e["depuis_la_ligne"] for x in par_lettre.values() for e in x if e["titre"] == t["slug"]])), 2) for t in titres},
                        "detail": par_lettre}
# hauteur de la face de la lettre « e » (colonnes du milieu de la lettre, au sous-pixel) et largeur d'encre moins l'étendue prévue des lettres : même échelle partout
haut, reste = {}, {}
for t in titres:
    m = lire(os.path.join(R, f"c1-{t['slug']}-2x-masque.png"))[..., 0].astype(np.float64) / 255
    reste[t["slug"]] = round((t["encre"][2] - t["encre"][0]) - (max(l["x1"] for l in t["lettres"]) - min(l["x0"] for l in t["lettres"])), 1)
    for l in t["lettres"]:
        if l["c"] != "e": continue
        x0, x1 = int(l["x0"] + 0.3 * (l["x1"] - l["x0"])), int(l["x0"] + 0.6 * (l["x1"] - l["x0"]))
        a, b = int(t["ligne_de_base"] - v["hauteur_x"] - 12), int(t["ligne_de_base"] + 8)
        hauts, bas = [], []
        for x in range(x0, x1):
            c = m[a:b, x]; r = np.where(c >= 0.5)[0]
            if not len(r): continue
            p, q = r[0], r[-1]
            hauts.append(a + p + 1 - c[max(p - 2, 0):p + 1].sum()); bas.append(a + q + c[q:q + 3].sum())
        haut.setdefault(t["slug"], []).append(round(float(max(bas) - min(hauts)), 2))
tous = [h for x in haut.values() for h in x]
res["echelle"] = {"ppe": v["ppe"], "hauteur_face_e": haut, "ecart_hauteur_e": round(max(tous) - min(tous), 2),
                  "largeur_encre_moins_lettres": reste, "ecart_largeur": round(max(reste.values()) - min(reste.values()), 1)}

# ---- poids, rognage
p = {t["slug"]: os.path.getsize(os.path.join(R, f"c1-{t['slug']}-2x.webp")) for t in titres}
res["poids"] = {"octets": p, "total": sum(p.values()), "total_ko_1000": round(sum(p.values()) / 1000, 1), "total_ko_1024": round(sum(p.values()) / 1024, 1)}
res["rognage"] = {t["slug"]: dict(t["controle"], marges=t["marges"]) for t in titres}

# ---- retouche du « o » (B3D-7bis)
if AVANT:
    memes = [f"c1-{t['slug']}-2x{s}" for t in titres if t["slug"] != "rosters" for s in (".png", ".webp", "-masque.png")]
    paires = [(f"c1-rosters-origine-2x{s}", f"c1-rosters-2x{s}") for s in (".png", ".webp", "-masque.png")]
    res["avant"] = {"autres_titres_fichiers": len(memes), "autres_titres_differents": [n for n in memes if sha(os.path.join(R, n)) != sha(os.path.join(AVANT, n))],
                    "origine_egale_ancien_rosters": all(sha(os.path.join(R, a)) == sha(os.path.join(AVANT, b)) for a, b in paires)}
rosters = next((t for t in titres if t["slug"] == "rosters"), None)
essais = {e["forme_o"]: e for e in v.get("essais", [])}
if rosters and "origine" in essais:
    o = essais["origine"]; res["retouche"] = {}
    for e in [rosters] + [e for f, e in essais.items() if f != "origine"]:
        # les deux images sont calées sur la ligne de base et sur le bord gauche de la première lettre
        dx, dy = round(e["lettres"][0]["x0"] - o["lettres"][0]["x0"]), round(e["ligne_de_base"] - o["ligne_de_base"])
        lettre = next(l for l in e["lettres"] if l["c"] == "o")
        r = {"fichier": e["fichier"], "w_h": [e["w"], e["h"]], "w_h_origine": [o["w"], o["h"]], "decalage_cadre_px": [dx, dy],
             "ligne_de_base": e["ligne_de_base"], "ligne_de_base_origine": o["ligne_de_base"], "ecart_ligne_hors_decalage_px": round(e["ligne_de_base"] - o["ligne_de_base"] - dy, 3),
             "colonnes_du_o": [lettre["x0"], lettre["x1"]]}
        for nom, suffixe in (("face", "-masque.png"), ("image", ".png")):
            a = lire(os.path.join(R, o["fichier"] + suffixe)).astype(np.float64); b = lire(os.path.join(R, e["fichier"] + suffixe)).astype(np.float64)
            if nom == "image":
                fond = np.array([9, 9, 20.]); a, b = (x[..., :3] * x[..., 3:] / 255 + fond * (1 - x[..., 3:] / 255) for x in (a, b))
            else: a, b = a[..., :1], b[..., :1]
            y0, y1 = max(dy, 0), min(a.shape[0] + dy, b.shape[0]); x0, x1 = max(dx, 0), min(a.shape[1] + dx, b.shape[1])
            d = np.abs(b[y0:y1, x0:x1] - a[y0 - dy:y1 - dy, x0 - dx:x1 - dx]).max(axis=2)
            zone = np.zeros(d.shape, bool); zone[:, max(int(lettre["x0"]) - 16 - x0, 0):int(lettre["x1"]) + 16 - x0] = True
            m = {"pixels_compares": int(d.size), "colonnes_zone_o": [int(lettre["x0"]) - 16, int(lettre["x1"]) + 16]}
            for seuil in (8, 32):
                ys, xs = np.where(d > seuil)
                m[f"ecart_sup_{seuil}"] = {"pixels": int(len(xs)), "boite_xyxy": [int(xs.min()) + x0, int(ys.min()) + y0, int(xs.max()) + x0 + 1, int(ys.max()) + y0 + 1] if len(xs) else None,
                                            "hors_zone_o": int(((d > seuil) & ~zone).sum())}
            m["ecart_max_hors_zone_o"] = int(round(d[~zone].max()))
            r[nom] = m
        res["retouche"][e["forme_o"]] = r

# ---- rejeu
if REJEU:
    noms = sorted(n for n in os.listdir(R) if n.startswith("c1-") or n == "manifeste.json")
    diff = [n for n in noms if not os.path.exists(os.path.join(REJEU, n)) or sha(os.path.join(R, n)) != sha(os.path.join(REJEU, n))]
    res["rejeu"] = {"fichiers": len(noms), "differents": diff, "identique": not diff, "empreintes": {n: sha(os.path.join(R, n)) for n in noms}}

with open(os.path.join(R, "mesures.json"), "w", encoding="utf-8", newline="\n") as f: json.dump(res, f, ensure_ascii=False, indent=1)
resume = json.loads(json.dumps(res))
resume["ligne_de_base"].pop("detail")
if "rejeu" in resume: resume["rejeu"].pop("empreintes")
if "reference" in resume: resume["reference"]["fichiers"] = [l for l in resume["reference"]["fichiers"] if not l["sha_identique"]] or f"{len(res['reference']['fichiers'])} fichiers identiques"
print(json.dumps(resume, ensure_ascii=False))
