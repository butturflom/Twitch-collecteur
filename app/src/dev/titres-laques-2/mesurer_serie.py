# B3D-7 : contrôles de la série C1 sur les images rendues par serie_c1.py. Python fourni par Blender (numpy et OpenImageIO inclus) :
#   "C:\Program Files\Blender Foundation\Blender 5.3\5.3\python\bin\python.exe" mesurer_serie.py --reference <dossier d'un rendu de reference_c1.py> --rejeu <autre dossier serie-c1>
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
