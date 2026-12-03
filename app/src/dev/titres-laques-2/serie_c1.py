# B3D-7 : la série complète des titres (titres.json, « serie ») dans la variante C1 retenue par l'utilisateur. L'aspect de C1 n'est pas redéfini ici :
# reference_c1.py est chargé tel quel (sans son appel final main()) et ce script réutilise sa géométrie, ses matières, ses lumières, sa caméra, sa graine,
# son traitement d'image et son export. Seuls changent la liste des titres et le manifeste (ligne de base, boîte d'encre, marges, lettres).
#
# « Rosters » reçoit un « o » redessiné (o_rosters.py) ; TL_FORME_O=<forme> et TL_ESSAIS_O=<formes> choisissent, TL_APERCU=1 pour essayer vite.
#
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --factory-startup --python serie_c1.py
# Sorties dans rendus/serie-c1/ (non versionné). TL_SORTIE=<dossier> écrit dans <dossier>/serie-c1/. TL_TITRES=a,b limite les titres (même échelle).

import bpy, math, os, sys, json, time
import numpy as np

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
sys.dont_write_bytecode = True
import geometrie as G
import o_rosters as O

_chemin = os.path.join(ICI, "reference_c1.py")
with open(_chemin, encoding="utf-8") as f: _src = f.read().rstrip()
assert _src.endswith("\nmain()"), "reference_c1.py ne se termine plus par main()"
C1 = {"__file__": _chemin, "__name__": "reference_c1"}
exec(compile(_src[:-len("main()")], _chemin, "exec"), C1)

SORTIE = os.path.join(os.environ.get("TL_SORTIE") or os.path.join(ICI, "rendus"), "serie-c1")
SEULS = [s for s in (os.environ.get("TL_TITRES") or "").split(",") if s]
TITRES = list(C1["_serie"].items())
REFERENCE = C1["TITRES"][0]                      # « Vue d'ensemble » : fixe l'échelle commune, comme dans reference_c1.py
SS, QUALITE = C1["SS"], C1["QUALITE"]
# B3D-7bis : « o » redessiné de « Rosters » (o_rosters.py), NON RETENU : le 03/12 l'utilisateur garde le « o » de la police (« origine », le défaut).
# Pour revoir les essais : TL_FORME_O=ovale TL_ESSAIS_O=origine,bec (RETENUE devient c1-rosters-2x ; ESSAIS sont rendus à côté).
RETENUE = os.environ.get("TL_FORME_O") or "origine"
ESSAIS = [s for s in os.environ.get("TL_ESSAIS_O", "").split(",") if s]
APERCU = os.environ.get("TL_APERCU") == "1"      # essais de forme rapides (24 échantillons), à écrire dans un autre dossier (TL_SORTIE)
if APERCU: C1["ECHANTILLONS"] = 24

def contours(texte, police, esp):
    """Contours des lettres (em, y = 0 sur la ligne de base, mise en page de Blender)."""
    return G.lettres(texte, police, esp)

def calage(texte, police, esp):
    """Décalage (dx, dy) entre le texte centré de C1 et les contours posés sur la ligne de base : dy est l'ordonnée de la ligne de base dans la scène."""
    C1["ESPACEMENT"][0] = esp
    o = C1["objet_texte"](texte, police, 0.0, 0.0, 0.0, 1, 0.0, "calage")
    mn, mx = C1["limites"](o); bpy.data.objects.remove(o)
    liste = contours(texte, police, esp)
    pts = np.vstack([c for _, cs in liste for c in cs])
    a, b = pts.min(0), pts.max(0)
    ecart = np.abs((mx[:2] - mn[:2]) - (b - a))
    assert ecart.max() < 0.004, f"mise en page différente pour {texte!r} : {ecart}"
    d = ((mn[:2] + mx[:2]) - (a + b)) / 2
    return liste, float(d[0]), float(d[1])

def rendre(cfg, slug, texte, ppe, forme=None, fichier=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    objs, centre, larg, haut = C1["construire"](cfg, texte, cfg["police"])
    print(f"[serie] {slug} géométrie {larg:.2f} x {haut:.2f} em, ppe {ppe:.2f}", flush=True)
    retouche = None
    if forme and forme != "origine":          # même cadrage que le titre d'origine : l'encombrement du mot ne change pas (contrôlé)
        police = C1["police_charger"](cfg["police"])
        _, dx, dy = calage(texte, police, cfg["esp"])
        retouche = O.remplacer(C1, cfg, objs, texte, forme, dx, dy)
        print(f"[serie] retouche du o : {json.dumps(retouche)}", flush=True)
        assert retouche["temoin"]["ecart_max_em"] < 1e-3 and retouche["ecart_encombrement_titre_em"] < 1e-4
    sc = C1["scene_neuve"](cfg, centre, larg, haut, ppe)
    rx, ry = sc.render.resolution_x, sc.render.resolution_y
    assert rx >= ry, "cadre plus haut que large : l'échelle orthographique ne serait plus celle des autres titres"
    tmp = os.path.join(SORTIE, "_brut.png")
    sc.render.filepath = tmp
    bpy.ops.render.render(write_still=True)
    brut = C1["reduire"](C1["lire"](tmp), SS)
    zmax = max(v.co.z for v in objs[0].data.vertices)
    # le rendu de masque de la référence vient APRÈS l'image ; son alpha donne en plus la silhouette des lettres (le plan d'ombre est retiré)
    masque = C1["masque_face"](sc, objs, tmp)
    arr = C1["quantifier_ombre"](C1["u8"](C1["recadrer"](brut)), cfg["niv_ombre"]); H, W = arr.shape[:2]
    y0, y1, x0, x1 = C1["bornes"](brut)
    m = masque[y0:y1, x0:x1]
    assert m.shape[:2] == (H, W)
    fichier = fichier or f"c1-{slug}-2x"
    base = os.path.join(SORTIE, fichier)
    m8 = C1["u8"](m[..., 0] * m[..., 3])
    C1["png"](base + "-masque.png", np.dstack([m8, m8, m8, np.full_like(m8, 255)]))
    ys, xs = np.where(m[..., 3] > 0.5)
    encre = [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]
    # rognage : silhouette dans le cadre de rendu complet (avant recadrage) et alpha de l'image sur les bords du cadre de rendu et du recadrage
    fy, fx = np.where(masque[..., 3] > 0.004)
    bord = lambda al: float(max(al[0].max(), al[-1].max(), al[:, 0].max(), al[:, -1].max()))
    controle = {"silhouette_aux_bords_du_rendu_px": int(min(fx.min(), fy.min(), masque.shape[1] - 1 - fx.max(), masque.shape[0] - 1 - fy.max())),
                "pixels_silhouette_hors_recadrage": int((masque[..., 3] > 0.004).sum() - (m[..., 3] > 0.004).sum()),
                "alpha_max_bord_rendu": round(bord(brut[..., 3]), 3), "alpha_max_bord_image": round(bord(arr[..., 3]) / 255, 3)}
    police = C1["police_charger"](cfg["police"])
    liste, dx, dy = calage(texte, police, cfg["esp"])
    ligne = ry / (2 * SS) - (dy - centre[1]) * ppe - y0
    a = math.radians(cfg["cam"][1])
    col = lambda x: float(rx / (2 * SS) + ((x + dx - centre[0]) * math.cos(a) - zmax * math.sin(a)) * ppe - x0)
    lettres = []
    for ch, cs in liste:
        p = np.vstack(cs); bas = p[np.argmin(p[:, 1])]
        lettres.append({"c": ch, "x0": round(col(p[:, 0].min()), 1), "x1": round(col(p[:, 0].max()), 1), "bas_x": round(col(bas[0]), 1), "bas_em": round(float(bas[1]), 4)})
    p80 = base + ".webp"
    octets = C1["webp"](p80, arr, QUALITE)
    e = {"slug": slug, "texte": texte, "w": W, "h": H, "ligne_de_base": round(float(ligne), 2), "encre": encre,
         "marges": {"gauche": encre[0], "haut": encre[1], "droite": W - encre[2], "bas": H - encre[3]},
         "lettres": lettres, "controle": controle, "png": C1["png"](base + ".png", arr),
         "webp": {str(QUALITE): {"octets": octets, "psnr": round(C1["psnr"](arr.astype(np.float32) / 255, C1["lire"](p80)), 2)}}}
    os.remove(tmp)
    if forme: e.update(fichier=fichier, forme_o=forme)
    if retouche: e["retouche"] = retouche
    return e

def main():
    t0 = time.time()
    os.makedirs(SORTIE, exist_ok=True)
    cfg = C1["VARIANTES"]["c1"]
    # échelle : exactement le calcul de reference_c1.py
    bpy.ops.wm.read_factory_settings(use_empty=True)
    objs, centre, larg, haut = C1["construire"](cfg, REFERENCE[1], cfg["police"])
    ppe = C1["LARGEUR_CIBLE"] / larg
    police = C1["police_charger"](cfg["police"])
    mesure = lambda car: float(np.vstack([c for _, cs in contours(car, police, 1.0) for c in cs])[:, 1].max())
    capitale, bas_x = mesure("H") * ppe, mesure("x") * ppe
    chemin = os.path.join(SORTIE, "manifeste.json")
    faits, essais = [], []
    if SEULS and os.path.exists(chemin):
        with open(chemin, encoding="utf-8") as f: v = json.load(f)["variantes"][0]
        faits = [t for t in v["titres"] if t["slug"] not in SEULS]
        if "rosters" not in SEULS: essais = v.get("essais", [])
    for slug, texte in TITRES:
        if SEULS and slug not in SEULS: continue
        e = rendre(cfg, slug, texte, ppe, RETENUE if slug == "rosters" and RETENUE != "origine" else None)
        faits.append(e)
        if slug == "rosters":
            essais = [rendre(cfg, slug, texte, ppe, f, f"c1-{slug}-{f}-2x") for f in ESSAIS]
        print(f"[serie] {slug} {e['w']}x{e['h']} base {e['ligne_de_base']} webp {e['webp'][str(QUALITE)]['octets']} o ({time.time() - t0:.0f} s)", flush=True)
    ordre = [s for s, _ in TITRES]
    faits.sort(key=lambda t: ordre.index(t["slug"]))
    manif = {"qualite": QUALITE, "echelle": 2,
             "unites": "pixels de l'image à 2x (en CSS, diviser par 2) ; ligne_de_base (décimale) et marges comptées depuis le haut et les bords de l'image",
             "police": "Leckerli One (SIL OFL 1.1, Gesine Todt)", "apercu": APERCU,
             "variantes": [{"id": "c1", "nom": cfg["nom"], "ppe": round(ppe, 3), "capitale": round(capitale, 2), "hauteur_x": round(bas_x, 2), "titres": faits, "essais": essais}]}
    with open(chemin, "w", encoding="utf-8", newline="\n") as f: json.dump(manif, f, ensure_ascii=False, indent=1)
    print(f"[serie] fini en {time.time() - t0:.0f} s", flush=True)

main()
