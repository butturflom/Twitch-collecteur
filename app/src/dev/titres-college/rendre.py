# Prototype isolé : titres de pages dans une police OFL de style universitaire, finition laquée de la série B (face cyan #75DFF5, bords indigo #3A22A8).
# L'aspect n'est pas redéfini : serie_b.py est chargé sans son appel final (matières, lumières, caméra, graine, échantillons, ombre, WebP 80). Seule la
# géométrie change : grande initiale et petites capitales construites ici, avec ou sans contour universitaire, par geometrie.py (union exacte + chanfrein).
#
#   blender --background --factory-startup --python rendre.py
# TC_POLICES=<dossier hors dépôt> (obligatoire), TC_VARIANTES=a,b  TC_TITRES=slug,slug  TC_SORTIE=<dossier> (défaut : rendus/ à côté, non versionné)
# TC_MESURE=1 : géométrie seule (tailles des huit titres), aucun rendu.

import bpy, math, os, sys, json, time, struct
import numpy as np

ICI = os.path.dirname(os.path.abspath(__file__))
B_DIR = os.path.join(ICI, "..", "titres-laques-2")
sys.path.insert(0, B_DIR); sys.dont_write_bytecode = True
import geometrie as G

_chemin = os.path.join(B_DIR, "serie_b.py")
with open(_chemin, encoding="utf-8") as f: _src = f.read().rstrip()
assert _src.endswith('S["main"]()')
SB = {"__file__": _chemin, "__name__": "serie_b"}
exec(compile(_src[:-len('S["main"]()')], _chemin, "exec"), SB)
K, S = SB["K"], SB["S"]; C1 = S["C1"]
CFG = C1["VARIANTES"]["c1"]
SS, QUALITE = C1["SS"], C1["QUALITE"]

POLICES = os.environ["TC_POLICES"]
SORTIE = os.environ.get("TC_SORTIE") or os.path.join(ICI, "rendus")
MESURE = os.environ.get("TC_MESURE") == "1"
if os.environ.get("TC_APERCU") == "1": C1["ECHANTILLONS"] = 12        # essais de forme, à écrire dans un autre dossier (TC_SORTIE)
PPE = 199.255                       # échelle de la série B (px à 2x par unité de scène)
CAP = 110.96 / PPE                  # même hauteur de capitale que les titres actuels : 111 px à 2x (unités de scène)
K_PETITE = 0.80                     # petite capitale / grande capitale (Varsity : 0,799)
G_FINE = 1100                       # points de grille par unité
EP = 0.13                           # face à z = EP, comme C1 (extrusion 0,1 + biseau 0,03)
TITRES = [("vue-densemble", "Vue d’ensemble"), ("audiences", "Audiences"), ("rosters", "Rosters"), ("par-chaine", "Par chaîne"),
          ("par-jeu", "Par jeu"), ("chat", "Chat"), ("clip", "Clip"), ("reglages", "Réglages")]
A_RENDRE = ("vue-densemble", "par-chaine", "reglages")

FONTES = {"graduate": "graduate/Graduate-Regular.ttf", "quantico": "quantico/Quantico-Bold.ttf",
          "tourney": "tourney-statique/Tourney-Black.ttf", "tourney-bold": "tourney-statique/Tourney-Bold.ttf"}
# longueurs en fraction de la hauteur de capitale. fut : épaisseur du fût de la police (mesurer_traits.py) ; gras : épaississement ajouté partout
# contour : vide visible (indigo) entre le cœur et le liseré, liseré visible (cyan), chanfrein, débord du fond indigo (Varsity : vide 0,049, liseré 0,051)
SIMPLE = dict(b=0.054, gras=0.018, accent=0.035, ecart=0.13, espace=0.42, contour=None)
CONTOUR = dict(b=0.022, gras=0.022, accent=0.075, ecart=0.265, espace=0.78, contour=dict(vide=0.065, lisere=0.062, debord=0.032, creux=0.11, sillon=0.024))
VARIANTES = {
    "graduate-contour": dict(CONTOUR, police="graduate", fut=0.123, gras=0.045, ouvrir_s=True),
    "graduate": dict(SIMPLE, police="graduate", fut=0.123, gras=0.030),
    "quantico-contour": dict(CONTOUR, police="quantico", fut=0.200),
    "quantico": dict(SIMPLE, police="quantico", fut=0.200),
    "tourney-contour": dict(CONTOUR, police="tourney", fut=0.202, ouvrir_s=True),
    "tourney": dict(SIMPLE, police="tourney", fut=0.202),
    # Tourney Bold : la fente d'origine de la police (0,02 de capitale), sans épaississement des grandes ni contour ajouté
    "tourney-natif": dict(SIMPLE, police="tourney-bold", fut=0.20, gras=0.0, b=0.014, natif=True),
    # choix de l'utilisateur après la première planche : Quantico sans contour, couleurs inversées (face sombre, bords cyan) ; violet = secours lisibilité
    "quantico-inverse": dict(SIMPLE, police="quantico", fut=0.200, face="#3A22A8", bord="#75DFF5", vernis=0.05),
    "quantico-violet": dict(SIMPLE, police="quantico", fut=0.200, face="#7045FF", bord="#75DFF5", vernis=0.05),
}
# teintes et vernis de face de la série B, rétablis pour les variantes qui ne les changent pas
B_FACE, B_BORD, B_VERNIS = K["CYAN"], K["COURANT"]["bleu"], K["FACE"]["vernis"]

# ---------------------------------------------------------------- contours des lettres
_cache = {}
def charger(cle):
    chemin = os.path.join(POLICES, FONTES[cle])
    return bpy.data.fonts.load(chemin, check_existing=True)

def glyphe(cle, car):
    """Contours d'un caractère à l'échelle « capitale H = CAP », origine à la plume sur la ligne de base."""
    if cle not in _cache:
        f = charger(cle)
        H = np.vstack([G._echantillonner(s) for s in G._splines("H", f)])
        _cache[cle] = (CAP / float(H[:, 1].max() - H[:, 1].min()), {})
    ech, vus = _cache[cle]
    if car not in vus:
        sp = G._splines(car, charger(cle)); assert sp, f"caractère sans contour : {car!r}"
        vus[car] = [G._echantillonner(s, pas=0.006 / ech) * ech for s in sp]
    return vus[car]

def composer(v, texte):
    """Grande initiale, le reste en capitales réduites. La réduction amincit le trait : chaque petite capitale est d'abord réduite un peu plus, puis
    épaissie, pour que sa hauteur finale soit K_PETITE et son fût celui de la grande. Renvoie [(caractère, contours, épaississement en unités)]."""
    s = v["fut"]
    res, x, premier = [], 0.0, True
    for car in texte:
        if car == " ": x += (v["espace"] - v["ecart"]) * CAP; continue
        if premier:
            k, plus, police = 1.0, 0.0, v["police"]
        elif v.get("natif"):                       # fente d'origine : un épaississement la fermerait ; la graisse Black n'en a pas
            k, plus, police = K_PETITE, 0.0, v["police"]
        else:
            k = (K_PETITE - s) / (1 - s); plus = (1 - k) * s / 2; police = v["police"]
        cs = [c * k for c in glyphe(police, car if premier else car.upper())]
        if car.lower() in "éî":                    # accent décollé : l'épaississement et le contour le soudaient à sa lettre
            cs = [c + (0.0, v["accent"] * CAP) if c[:, 1].min() > k * CAP * 1.02 else c for c in cs]
        d = (v["gras"] + plus) * CAP
        a = np.vstack(cs)
        dx = x - (a[:, 0].min() - d)
        haut = 0.0
        if car in "’'": haut = (1.0 if premier else K_PETITE) * CAP - (a[:, 1].max() + d - plus * CAP)
        res.append((car, [c + (dx, plus * CAP + haut) for c in cs], d))
        x = dx + a[:, 0].max() + d + v["ecart"] * CAP
        premier = False
    return res

# ---------------------------------------------------------------- champs : épaississement octogonal (coins coupés à 45 degrés, pas arrondis)
def _glisse(a, di, dj, n):
    """Maximum glissant de demi-longueur n pas le long de la direction (di, dj)."""
    out = a.copy()
    for k in range(1, n + 1):
        for s in (k, -k):
            np.maximum(out, np.roll(a, (di * s, dj * s), axis=(0, 1)), out=out)
    return out

def dilater(gr, phi, r):
    """Somme de Minkowski de la forme {phi > 0} et d'un octogone régulier d'apothème r (unités) ; r < 0 : érosion."""
    if r == 0: return phi
    if r < 0: return -dilater(gr, -phi, -r)
    a = int(round(r * (math.sqrt(2) - 1) * gr.g)); d = int(round(r * (1 - 1 / math.sqrt(2)) * gr.g))
    for di, dj, n in ((0, 1, a), (1, 0, a), (1, 1, d), (1, -1, d)):
        if n: phi = _glisse(phi, di, dj, n)
    return phi

def ouvertures(gr, phi0, pts, d):
    """Les deux ouvertures d'un S (en haut vers la droite, en bas vers la gauche), mesurées par fermeture de la lettre : [(rectangle dans la lettre
    épaissie, rectangle de coupe du liseré)], en champs positifs dedans."""
    rc = 0.11 * CAP
    creux = (np.minimum(dilater(gr, dilater(gr, phi0, rc), -rc), -phi0) > 0.002 * CAP)
    X, Y = np.meshgrid(gr.xs(), gr.ys())
    (x0, y0), (x1, y1) = pts.min(0), pts.max(0); xm, ym = (x0 + x1) / 2, (y0 + y1) / 2
    boite = lambda a, b, c, e: np.minimum(np.minimum(X - a, b - X), np.minimum(Y - c, e - Y))
    res = []
    for sens, moitie in ((1, (Y > ym) & (X > xm)), (-1, (Y < ym) & (X < xm))):
        m = creux & moitie & (X > x0 + 0.03 * CAP) & (X < x1 - 0.03 * CAP) & (Y > y0 + 0.1 * CAP) & (Y < y1 - 0.1 * CAP)
        lignes = np.flatnonzero(m.sum(1) > 0.02 * CAP * gr.g)
        assert len(lignes), "ouverture du S introuvable"
        bas, haut = gr.ys()[lignes[0]], gr.ys()[lignes[-1]]
        c, demi = (bas + haut) / 2, max((haut - bas) / 2, 0.035 * CAP)
        loin = x1 + 0.2 * CAP if sens > 0 else x0 - 0.2 * CAP
        a, b = sorted((xm, loin))
        a2, b2 = sorted((xm + sens * 0.08 * CAP, loin))
        res.append((boite(a, b, c - demi, c + demi), boite(a2, b2, c - demi - 0.02 * CAP, c + demi + 0.02 * CAP)))
    return res

def champs(v, liste):
    """(grille, cœur, liseré ou None, fond ou None) : champs positifs dedans."""
    tous = np.vstack([c for _, cs, _ in liste for c in cs])
    mg = 0.30 * CAP + 0.08
    gr = G.Grille(tous[:, 0].min() - mg, tous[:, 1].min() - mg, tous[:, 0].max() + mg, tous[:, 1].max() + mg, G_FINE)
    portee = 0.12
    coeur = np.full((gr.h, gr.w), -portee); second = coeur.copy()      # les deux lettres les plus proches de chaque point
    fentes = []                                         # rectangles qui coupent le liseré devant les ouvertures des S
    for car, cs, d in liste:
        dedans = G.interieur(gr, cs); dist = G.distance(gr, cs, portee)
        phi0 = np.where(dedans, dist, -dist)
        phi = dilater(gr, phi0, d)
        if car in "sS" and v["contour"] and v.get("ouvrir_s"):    # sans cela l'épaississement puis le liseré referment le S, qui se lit 8
            for rect, coupe in ouvertures(gr, phi0, np.vstack(cs), d):
                phi = np.minimum(phi, np.maximum(phi0, -rect))    # dans l'ouverture, le S garde le dessin de la police
                fentes.append(coupe)
        np.maximum(second, np.minimum(coeur, phi), out=second); np.maximum(coeur, phi, out=coeur)
    c = v["contour"]
    if not c: return gr, coeur, None, None
    b = v["b"] * CAP
    r1 = (c["vide"] * CAP) - 2 * b                       # écart des silhouettes : vide visible moins les deux chanfreins
    assert r1 > 0.0015, "vide trop étroit pour ces chanfreins"
    r2 = r1 + c["lisere"] * CAP + 2 * b
    dedans_r1 = dilater(gr, coeur, r1)
    lisere = np.minimum(dilater(gr, coeur, r2), -dedans_r1)
    o = b + 0.012 * CAP                                   # ouverture : les copeaux de liseré dans les creux étroits disparaissent
    lisere = np.minimum(lisere, dilater(gr, dilater(gr, lisere, -o), o))
    # un liseré par lettre, comme Varsity : là où deux liserés se rejoindraient, un sillon indigo suit la médiane des deux lettres
    lisere = np.minimum(lisere, np.maximum(coeur - second - c["sillon"] * CAP / 2, -(second + r2 + 0.02 * CAP)))
    # même sillon là où deux bords d'une même lettre se font face (ouvertures du S, du C, du G) : sans lui le liseré les referme et le S se lit 8
    dist, _ = nettoyer(gr, coeur)
    gy, gx = np.gradient(dist)
    crete = (dist < -0.5 * r1) & (dist > -(r2 + 0.01 * CAP)) & (np.hypot(gx, gy) * gr.g < 0.45)
    champ = dilater(gr, np.where(crete, 1.0, -1.0), c["sillon"] * CAP / 2)
    lisere = np.minimum(lisere, -0.004 * G.flou(champ, 1.5))
    for coupe in fentes: lisere = np.minimum(lisere, -coupe)
    lisere = np.minimum(lisere, dilater(gr, dilater(gr, lisere, -o), o))
    for l in G.isolignes(gr, lisere, 0.0):                     # grains de liseré isolés dans les petits contre-poinçons (R, A) : retirés
        aire = float(np.sum(l[:, 0] * np.roll(l[:, 1], -1) - np.roll(l[:, 0], -1) * l[:, 1])) / 2
        if aire > 0 and np.ptp(l, axis=0).max() < 0.17 * CAP: lisere[G.interieur(gr, [l])] = -0.003
    fond = dilater(gr, np.maximum(dedans_r1, lisere), c["debord"] * CAP)
    for l in G.isolignes(gr, fond, 0.0):                      # jours minuscules au milieu des contre-poinçons : bouchés (ils faisaient un point noir)
        aire = float(np.sum(l[:, 0] * np.roll(l[:, 1], -1) - np.roll(l[:, 0], -1) * l[:, 1])) / 2
        if aire < 0 and np.ptp(l, axis=0).max() < 0.12 * CAP: fond[G.interieur(gr, [l])] = 0.003
    return gr, coeur, lisere, fond

def nettoyer(gr, phi):
    """Distance exacte recalculée sur les contours du champ -> (distance signée, boucles)."""
    boucles = G.isolignes(gr, phi, 0.0)
    d = G.distance(gr, boucles, 0.16)
    return np.where(phi > 0, d, -d), boucles

# ---------------------------------------------------------------- solide : un seul objet, dans l'ordre de matières attendu par couleurs_cyan.py
def maillage(v, texte, mats):
    gr, coeur, lisere, fond = champs(v, composer(v, texte))
    b = v["b"] * CAP
    objs = []
    def ajouter(phi, rayon, ep, tout_cote=False):
        d, boucles = nettoyer(gr, phi)
        o, _ = G.solide(gr, d, boucles, rayon, ep, nom=f"p{len(objs)}")
        me = o.data
        idx = np.empty(len(me.polygons), int); me.polygons.foreach_get("material_index", idx)
        # solide : 0 face, 1 chanfrein, 2 tranche -> 0 face et chanfrein (couleurs_cyan repeint le chanfrein d'après z), 1 tranche
        idx = np.ones_like(idx) if tout_cote else np.where(idx == 2, 1, 0)
        me.materials.clear()
        for m in mats: me.materials.append(m)
        me.polygons.foreach_set("material_index", idx.astype(np.int32)); me.update()
        objs.append(o)
    if lisere is None: ajouter(coeur, b, EP)
    else:
        ajouter(np.maximum(coeur, lisere), b, EP)
        ajouter(fond, 0.3 * b, EP - v["contour"]["creux"] * CAP, tout_cote=True)     # fond indigo en retrait : il ferme le vide et borde le tout
        with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs): bpy.ops.object.join()
    objs[0].name = "bloc"
    return objs[0]

COURANT = {}
def _construire(cfg, texte, cle_police, ppe=None):
    """Remplace reference_c1.construire sous couleurs_cyan.construire : mêmes matières de départ, géométrie de ce prototype."""
    xmin, xmax = 0.0, 1.0
    face = C1["laque"]("face", C1["COULEURS"], 1.0, xmin, xmax, rug=0.05)
    cote = C1["laque"]("cote", cfg["flanc_couleurs"], 1.0, xmin, xmax, rug=0.25, vernis=0.3, spec=0.5, emis=cfg.get("flanc_emis", 0.25))
    o = maillage(COURANT["v"], texte, [face, cote])
    mn, mx = C1["limites"](o)
    return [o], ((mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2), float(mx[0] - mn[0]), float(mx[1] - mn[1])
K["_construire"] = _construire

def rendre(nom, slug, texte):
    bpy.ops.wm.read_factory_settings(use_empty=True); _cache.clear()
    v = COURANT["v"] = VARIANTES[nom]
    K["CYAN"], K["COURANT"]["bleu"] = v.get("face", B_FACE), v.get("bord", B_BORD)
    K["FACE"]["vernis"] = float(os.environ.get("TC_VERNIS") or v.get("vernis", B_VERNIS))
    objs, centre, larg, haut = C1["construire"](CFG, texte, None)
    sc = C1["scene_neuve"](CFG, centre, larg, haut, PPE)
    rx, ry = sc.render.resolution_x, sc.render.resolution_y
    assert rx >= ry
    tmp = os.path.join(SORTIE, f"_brut-{os.getpid()}.png")
    sc.render.filepath = tmp
    bpy.ops.render.render(write_still=True)
    brut = C1["reduire"](C1["lire"](tmp), SS)
    zmax = max(p.co.z for p in objs[0].data.vertices)
    masque = C1["masque_face"](sc, objs, tmp)
    arr = C1["quantifier_ombre"](C1["u8"](C1["recadrer"](brut)), CFG["niv_ombre"]); H, W = arr.shape[:2]
    y0, y1, x0, x1 = C1["bornes"](brut)
    m = masque[y0:y1, x0:x1]
    ys, xs = np.where(m[..., 3] > 0.5)
    encre = [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]
    base = os.path.join(SORTIE, f"{nom}-{slug}-2x")
    ligne = ry / (2 * SS) + centre[1] * PPE - y0
    octets = C1["webp"](base + ".webp", arr, QUALITE)
    C1["png"](base + ".png", arr)
    C1["png"](base + "-masque.png", C1["u8"](np.dstack([m[..., 0] * m[..., 3]] * 3 + [m[..., 3]])))     # face en blanc, bords en noir : mesures
    os.remove(tmp)
    return {"slug": slug, "texte": texte, "w": W, "h": H, "base": round(float(ligne), 2), "g": encre[0], "d": W - encre[2], "encre": encre,
            "silhouette_hors_recadrage": int((masque[..., 3] > 0.004).sum() - (m[..., 3] > 0.004).sum()), "octets": octets}

def mesurer(nom):
    """Largeur et hauteur (px à 2x) de la silhouette des huit titres, sans rendu (grille grossière)."""
    global G_FINE
    res, fine, G_FINE = {}, G_FINE, 500
    v = VARIANTES[nom]
    for slug, texte in TITRES:
        gr, coeur, lisere, fond = champs(v, composer(v, texte))
        ys, xs = np.where((coeur if fond is None else fond) > 0)
        res[slug] = [round((xs.max() - xs.min()) / gr.g * PPE, 1), round((ys.max() - ys.min()) / gr.g * PPE, 1)]
    G_FINE = fine
    return res

def main():
    t0 = time.time(); os.makedirs(SORTIE, exist_ok=True)
    noms = [n for n in (os.environ.get("TC_VARIANTES") or ",".join(VARIANTES)).split(",") if n]
    slugs = [n for n in (os.environ.get("TC_TITRES") or ",".join(A_RENDRE)).split(",") if n]
    textes = dict(TITRES)
    for nom in noms:
        chemin = os.path.join(SORTIE, f"{nom}.json")
        if MESURE:
            bpy.ops.wm.read_factory_settings(use_empty=True); _cache.clear()
            with open(os.path.join(SORTIE, f"{nom}-tailles.json"), "w", encoding="utf-8") as f: json.dump(mesurer(nom), f)
            print(f"[college] {nom} mesuré ({time.time() - t0:.0f} s)", flush=True); continue
        faits = {}
        if os.path.exists(chemin):
            with open(chemin, encoding="utf-8") as f: faits = json.load(f)
        for slug in slugs:
            faits[slug] = rendre(nom, slug, textes[slug])
            with open(chemin, "w", encoding="utf-8", newline="\n") as f: json.dump(faits, f, ensure_ascii=False, indent=1)
            e = faits[slug]
            print(f"[college] {nom} {slug} {e['w']}x{e['h']} webp {e['octets']} o ({time.time() - t0:.0f} s)", flush=True)

main()
