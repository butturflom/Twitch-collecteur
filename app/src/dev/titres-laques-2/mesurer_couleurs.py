# B3D-9a : mesures des essais de couleur (contrastes sur #090914, unité de la face, poids WebP q80).
#   "C:\Program Files\Blender Foundation\Blender 5.3\5.3\python\bin\python.exe" -B mesurer_couleurs.py
import os, re, json, glob
import numpy as np
import OpenImageIO as oiio

ICI = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(ICI, "rendus", "couleurs")
ACT = os.path.join(ICI, "..", "..", "assets", "titres")
BG = np.array((9, 9, 20), np.float32) / 255
CYAN = np.array((117, 223, 245), np.float32) / 255

def lire(p):
    i = oiio.ImageInput.open(p); a = i.read_image("float"); i.close(); return np.asarray(a, np.float32)
def lum(c):
    l = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    return l @ np.array((.2126, .7152, .0722), np.float32)
def contraste(a, b): return (max(a, b) + .05) / (min(a, b) + .05)
def hexa(c): return "#" + "".join(f"{int(round(float(x) * 255)):02X}" for x in c)

with open(os.path.join(R, "manifeste.json"), encoding="utf-8") as f: manif = json.load(f)
fond = float(lum(BG))
# ligne de base et bord gauche des images actuelles (src/assets/titres/index.ts)
with open(os.path.join(ACT, "index.ts"), encoding="utf-8") as f: ts = f.read()
serie = []
for slug, nom in (("vue-densemble", "Vue d'ensemble"), ("par-jeu", "Par jeu")):
    x = re.search('"' + nom + r'": \{[^}]*base: ([\d.]+), g: (\d+)', ts)
    serie.append({"slug": slug, "ligne": float(x[1]), "gauche": int(x[2])})
res = {}
for slug in ("vue-densemble", "par-jeu"):
    act = lire(os.path.join(ACT, f"c1-{slug}-2x.webp"))
    # l'image actuelle est recalée sur le cadre des essais par la ligne de base et le bord gauche de l'encre (même caméra, même échelle)
    ref = manif["variantes"]["a"]["titres"][slug]
    d = next(t for t in serie if t["slug"] == slug)
    dy, dx = round(ref["ligne_de_base"] - d["ligne"]), ref["encre"][0] - d["gauche"]
    cadre = np.zeros((ref["h"], ref["w"], 4), np.float32)
    ys, xs = max(dy, 0), max(dx, 0); yo, xo = max(-dy, 0), max(-dx, 0)
    h, w = min(act.shape[0] - yo, ref["h"] - ys), min(act.shape[1] - xo, ref["w"] - xs)
    cadre[ys:ys + h, xs:xs + w] = act[yo:yo + h, xo:xo + w]
    for v in ["actuel"] + sorted(manif["variantes"]):
        m = lire(os.path.join(R, f"{'a' if v == 'actuel' else v}-{slug}-2x-masque.png"))[..., 0]
        a = cadre if v == "actuel" else lire(os.path.join(R, f"{v}-{slug}-2x.png"))
        if v != "actuel" and a.shape == cadre.shape:
            o = (a[..., :3].max(axis=2) <= 12 / 255) & (cadre[..., :3].max(axis=2) <= 12 / 255) & (np.maximum(a[..., 3], cadre[..., 3]) > .05) & (np.maximum(a[..., 3], cadre[..., 3]) < .99)
            print(f"ombre {v} {slug} : alpha moyen {a[o, 3].mean():.3f} contre {cadre[o, 3].mean():.3f} (actuel), écart moyen {np.abs(a[o, 3] - cadre[o, 3]).mean():.3f}")
        assert a.shape[:2] == m.shape, f"cadre différent : {v} {slug} {a.shape[:2]} {m.shape}"
        rgb = a[..., :3] * a[..., 3:4] + BG * (1 - a[..., 3:4])
        face = (m > .985) & (a[..., 3] > .99)
        # bords : pixels opaques des lettres hors face (chanfrein et tranche), sans l'ombre (presque noire)
        bord = (m < .015) & (a[..., 3] > .99) & (a[..., :3].max(axis=2) > 24 / 255)
        f, b = rgb[face], rgb[bord]
        lf, lb = lum(f), lum(b)
        sombre = float(np.percentile(lf, 5))
        med_f, med_b = f[np.argsort(lf)[len(lf) // 2]], np.median(b, 0)
        e = {"face_sombre_L": round(sombre, 3), "face_sombre_contraste_fond": round(contraste(sombre, fond), 1),
             "face_mediane": hexa(np.median(f, 0)), "face_p5_couleur": hexa(np.median(f[lf <= sombre], 0)),
             "bord_median": hexa(med_b), "bord_L_median": round(float(np.median(lb)), 3),
             "contraste_face_bord": round(contraste(float(np.median(lf)), float(np.median(lb))), 2),
             "contraste_face_sombre_bord": round(contraste(sombre, float(np.median(lb))), 2),
             "contraste_bord_fond": round(contraste(float(np.median(lb)), fond), 2),
             "contraste_bord_sombre_fond": round(contraste(float(np.percentile(lb, 10)), fond), 2)}
        if v != "actuel":
            d = np.abs(f - CYAN).max(axis=1) * 255
            # teinte de la face : tout pixel est-il sur le segment cyan -> blanc ? écart au mélange le plus proche
            u = 1 - CYAN; t = np.clip(((f - CYAN) @ u) / (u @ u), 0, 1)
            h = np.abs(f - (CYAN + t[:, None] * u)).max(axis=1) * 255
            e.update(part_face_cyan_a_16=round(float((d <= 16).mean()), 3), part_face_blanchie=round(float((t > .6).mean()), 3),
                     part_hors_cyan_blanc_a_12=round(float((h > 12).mean()), 4))
            p = os.path.join(R, f"{v}-{slug}-2x.webp")
            e["webp_q80"] = os.path.getsize(p)
        else:
            e["webp_q80"] = os.path.getsize(os.path.join(ACT, f"c1-{slug}-2x.webp"))
        res[f"{v} {slug}"] = e
        print(v, slug, json.dumps(e))
tailles = {os.path.basename(p)[3:-8]: os.path.getsize(p) for p in glob.glob(os.path.join(ACT, "c1-*-2x.webp"))}
total = sum(tailles.values())
base = tailles["vue-densemble"] + tailles["par-jeu"]
print(f"actuel : {len(tailles)} titres, {total} octets")
for v in sorted(manif["variantes"]):
    s = res[f"{v} vue-densemble"]["webp_q80"] + res[f"{v} par-jeu"]["webp_q80"]
    res[f"estimation {v}"] = round(total * s / base)
    print(f"{v} : deux titres {s} octets (actuel {base}), 8 titres estimés {total * s / base:.0f} octets")
with open(os.path.join(R, "mesures.json"), "w", encoding="utf-8", newline="\n") as f: json.dump(res, f, ensure_ascii=False, indent=1)
