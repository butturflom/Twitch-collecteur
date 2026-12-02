# Prototype B3D-3a : test de style d'un alphabet « Bubble » rendu dans Blender (prototype isolé et jetable, rien de l'application n'en dépend).
#
# Deux pistes de lettres, même matière, même éclairage, même cadre que B3D-1 (bubble-titre/bubble.py, réutilisé sans être modifié) :
#   S : « sur mesure par squelette » : chaque lettre est dessinée comme des traits (squelettes.json), chaque trait devient un tube
#       (courbe à biseau rond + sphères aux bouts), les traits d'une lettre sont fusionnés par remaillage voxel puis lissés : un seul volume.
#   I : « Inter Black gonflée » : le contour d'Inter Black (TTF officiel, OFL) est maillé puis gonflé par l'équation de Poisson, comme bubble.py.
# Jeu de 14 glyphes : A u d i e n c s O v r l a p (assez pour « Audiences » et « Overlap »). Chaque lettre est rendue SÉPARÉMENT, à sa place
# dans le mot (le dégradé Nebula Dream couvre le mot entier), en 2x avec alpha, cadre serré, WebP qualité 80, ombre quantifiée en 12 niveaux.
#
# Lancer (sans argument, graine fixe, rejouable à l'identique) :
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --factory-startup --python bubble_alphabet.py
# Police : police/Inter-Black.ttf (non versionnée ; voir LISEZMOI.md pour la télécharger et vérifier son empreinte) ou BUBBLE_POLICE=<chemin>.
# Variables d'environnement (essais seulement) : BUBBLE_MODE=apercu|S|I|T|SIT (défaut SIT ; T = titres entiers de B3D-1) ; BUBBLE_SORTIE=<dossier> ; BUBBLE_MOTS=Audiences,Overlap.
#   apercu : dessine seulement les squelettes en 2D (quelques secondes), pour régler les proportions sans lancer Cycles.
# Sorties dans rendus/ (non versionné) : <piste>-<mot>-<rang>-<lettre>.webp|png, apercu-squelettes.png, manifeste.json.
# Aucune installation : Blender, son Python, numpy et OpenImageIO suffisent.

import bpy, bmesh, math, os, sys, json, time, hashlib
import numpy as np
from mathutils import Vector, Matrix

ICI = os.path.dirname(os.path.abspath(__file__))
SORTIE = os.environ.get("BUBBLE_SORTIE") or os.path.join(ICI, "rendus")
MODE = os.environ.get("BUBBLE_MODE", "SIT")
MOTS = [m for m in (os.environ.get("BUBBLE_MOTS") or "Audiences,Overlap").split(",") if m]
BUBBLE = os.path.join(ICI, "..", "bubble-titre", "bubble.py")
POLICE = os.environ.get("BUBBLE_POLICE") or os.path.join(ICI, "police", "Inter-Black.ttf")
POLICE_SHA256 = "6342d3ea6dc088b43867f615e807d898adf100c93edb978b8e52c5eb71a264da"   # Inter-Black.ttf, Inter 4.1 (extras/ttf)

QUALITE = 80
LARG_REF = 6.0                  # largeur de référence (em) de l'éclairage : les lumières sont placées comme pour un titre de cette largeur, autour de chaque lettre
ECHELLE_S = 0.63                # piste S : les squelettes sont dessinés en em ; on les met à l'échelle des unités de B3D-1 (la taille de texte 1,0 de Blender donne
                                # une hauteur d'x de 0,386 et une capitale de 0,515 : 0,63 x (0,62 ; 0,80) égale la hauteur d'x d'Inter Black). Même relief, même ombre qu'Inter.
VOXEL = 0.005                   # piste S : taille du voxel du remaillage (em du dessin, avant mise à l'échelle)
LISSE_S = (0.55, 14)            # piste S : facteur et nombre de passes du lissage du volume fusionné
GONFLE_S = 0.003                # piste S : léger gonflement (em) pour compenser le rétrécissement du lissage
CRENAGE_I = {"Ov": -0.02, "Au": -0.01, "ve": -0.01}   # piste I : Blender n'applique pas le crénage GPOS d'Inter ; table minimale écrite à la main (unités B3D-1)
SUIVI_I = 0.015                 # piste I : espace ajouté entre lettres (unités B3D-1) : les lettres gonflées + décalage du contour se touchent sinon

# ---------------------------------------------------------------- réutilisation de bubble.py (non modifié)
def charger_bubble(original=False):
    """Charge les fonctions de bubble.py sans l'exécuter (on coupe l'appel final main()). Version « lettre » : une seule substitution,
    l'alignement du texte (gauche + ligne de base au lieu de centré), pour que l'origine d'une lettre soit sa plume ; elle est vérifiée par assert.
    Version « original » : bubble.py tel quel (sert à rendre les titres entiers de B3D-1 pour la comparaison)."""
    src = open(BUBBLE, encoding="utf-8").read()
    corps, sep, fin = src.rpartition("\nmain()")
    assert sep and not fin.strip(), "bubble.py a changé : l'appel final main() est introuvable"
    if not original:
        avant = "cu.align_x = 'CENTER'; cu.align_y = 'CENTER'"
        assert avant in corps, "bubble.py a changé : alignement du texte introuvable"
        corps = corps.replace(avant, "cu.align_x = 'LEFT'; cu.align_y = 'BOTTOM_BASELINE'")
    ns = {"__file__": BUBBLE, "__name__": "bubble_b3d1"}
    exec(compile(corps, BUBBLE, "exec"), ns)
    return ns

B = charger_bubble()

def titres_b3d1():
    """Rend « Audiences » et « Overlap » avec le pipeline B3D-1 d'origine (titre entier, Segoe UI Black), dans rendus/titres-b3d1/."""
    ns = charger_bubble(original=True)
    ns["SORTIE"] = os.path.join(SORTIE, "titres-b3d1"); ns["SEUL"] = []
    ns["TITRES"] = [("audiences", "Audiences"), ("overlap", "Overlap")]
    ns["main"]()
PPE2, SS, COULEURS = B["PPE2"], B["SS"], B["COULEURS"]

# ---------------------------------------------------------------- scène : même cadre, même éclairage que bubble.py, cadre explicite
def scene_neuve(cadre, cx, cy):
    """cadre = (xl, xr, yb, yt) en em, alignés sur la grille des pixels 2x. Éclairage : les trois boîtes de bubble.py, placées autour de la lettre."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    c = sc.cycles
    c.device = 'CPU'; c.samples = B["ECHANTILLONS"]; c.use_adaptive_sampling = False
    c.seed = 7; c.use_animated_seed = False; c.use_denoising = True
    try: c.denoiser = 'OPENIMAGEDENOISE'
    except Exception: pass
    c.max_bounces = 6; c.glossy_bounces = 4; c.diffuse_bounces = 2
    sc.render.film_transparent = True; sc.render.filter_size = 1.2
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '16'
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; sc.render.resolution_percentage = 100
    w = bpy.data.worlds.new("monde"); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes.get("Background"); bg.inputs[0].default_value = (0.05, 0.045, 0.09, 1); bg.inputs[1].default_value = 1.0
    xl, xr, yb, yt = cadre
    sc.render.resolution_x = int(round((xr - xl) * PPE2 * SS)); sc.render.resolution_y = int(round((yt - yb) * PPE2 * SS))
    cam = bpy.data.cameras.new("cam"); cam.type = 'ORTHO'
    cam.ortho_scale = max(sc.render.resolution_x, sc.render.resolution_y) / (PPE2 * SS)      # l'échelle ortho vaut pour la plus grande dimension
    co = bpy.data.objects.new("cam", cam); sc.collection.objects.link(co); sc.camera = co
    co.location = ((xl + xr) / 2, (yb + yt) / 2, 8); co.rotation_euler = (0, 0, 0)
    cible = (cx, cy, 0.05); L = LARG_REF
    B["boite"](sc, "cle", (cx - 2.2 * L / 3, cy + 1.6, 4.2), cible, (3.6, 2.2), 450)
    B["boite"](sc, "appoint", (cx + 2.4 * L / 3, cy - 1.0, 3.0), cible, (3.0, 1.6), 130, (1.0, 0.82, 0.95))
    B["boite"](sc, "contre", (cx, cy + 2.4, 1.8), cible, (4.5, 0.8), 190, (0.9, 0.9, 1.0))
    bpy.ops.mesh.primitive_plane_add(size=1, location=(cx, cy, -0.1))
    pl = bpy.context.active_object; pl.scale = (12, 12, 1); pl.is_shadow_catcher = True
    return sc

def matiere(x0, x1):
    """Matière de bubble.py ; le dégradé suit l'abscisse MONDE (coordonnées d'objet, objet à l'origine) : x0 -> x1 = le mot entier."""
    m = bpy.data.materials.new("bulle"); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes.get("Principled BSDF")
    tc = nt.nodes.new("ShaderNodeTexCoord"); sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    mr = nt.nodes.new("ShaderNodeMapRange"); mr.clamp = True
    mr.inputs["From Min"].default_value = x0; mr.inputs["From Max"].default_value = x1
    rp = nt.nodes.new("ShaderNodeValToRGB")
    nt.links.new(tc.outputs["Object"], sep.inputs[0]); nt.links.new(sep.outputs["X"], mr.inputs["Value"]); nt.links.new(mr.outputs["Result"], rp.inputs["Fac"])
    cs = rp.color_ramp.elements
    cs[0].position = 0.0; cs[0].color = B["lin"](COULEURS[0]); cs[1].position = 1.0; cs[1].color = B["lin"](COULEURS[2])
    e = cs.new(0.5); e.color = B["lin"](COULEURS[1])
    nt.links.new(rp.outputs["Color"], b.inputs["Base Color"])
    def reg(nom, v):
        try: b.inputs[nom].default_value = v
        except KeyError: pass
    reg("Roughness", 0.30); reg("Metallic", 0.0); reg("IOR", 1.45)
    reg("Coat Weight", 1.0); reg("Coat Roughness", 0.04)
    reg("Subsurface Weight", 0.25); reg("Subsurface Radius", (0.25, 0.1, 0.2))
    return m

def objet_depuis(V, F, mat):
    me = bpy.data.meshes.new("lettre"); me.from_pydata([tuple(map(float, v)) for v in V], [], [tuple(int(i) for i in f) for f in F]); me.update()
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.materials.append(mat)
    o = bpy.data.objects.new("lettre", me); bpy.context.scene.collection.objects.link(o)
    return o

# ---------------------------------------------------------------- squelettes (piste S)
DONNEES_S = json.load(open(os.path.join(ICI, "squelettes.json"), encoding="utf-8"))
RAYON = DONNEES_S["rayon"]
PAS_S = 0.01      # pas d'échantillonnage des traits (em)

def echantillonner(trait):
    """Trait (liste de primitives l / b / a de squelettes.json) -> points (N,2) espacés d'au plus PAS_S, bouts à bouts."""
    pts = []
    def ajoute(P):
        P = np.asarray(P, float)
        if pts and np.hypot(*(P[0] - pts[-1])) < 1e-6: P = P[1:]
        pts.extend(list(P))
    for p in trait:
        if "l" in p:
            P = np.array(p["l"], float); out = [P[0]]
            for a, b in zip(P[:-1], P[1:]):
                n = max(1, math.ceil(np.hypot(*(b - a)) / PAS_S)); out += [a + (b - a) * k / n for k in range(1, n + 1)]
            ajoute(out)
        elif "b" in p:
            P = np.array(p["b"], float); out = [P[0]]
            for k in range((len(P) - 1) // 3):
                p0, c1, c2, p1 = P[3 * k], P[3 * k + 1], P[3 * k + 2], P[3 * k + 3]
                n = max(8, math.ceil((np.hypot(*(c1 - p0)) + np.hypot(*(c2 - c1)) + np.hypot(*(p1 - c2))) / PAS_S))
                for j in range(1, n + 1):
                    t = j / n; u = 1 - t
                    out.append(u ** 3 * p0 + 3 * u * u * t * c1 + 3 * u * t * t * c2 + t ** 3 * p1)
            ajoute(out)
        elif "a" in p:
            cx, cy, rx, ry, a0, a1 = p["a"]
            n = max(8, math.ceil(abs(math.radians(a1 - a0)) * max(rx, ry) / PAS_S))
            t = np.radians(np.linspace(a0, a1, n + 1))
            ajoute(np.stack([cx + rx * np.cos(t), cy + ry * np.sin(t)], 1))
    return np.array(pts)

def glyphe_S_mesh(ch):
    """Squelette -> volume : tubes (courbes à biseau rond) + sphères aux bouts -> remaillage voxel -> lissage -> léger gonflement. Renvoie (V, F) à la plume 0."""
    g = DONNEES_S["glyphes"][ch]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    Vs, Fs = [], []
    def ajoute_mesh(me):
        base = sum(len(v) for v in Vs)
        Vs.append(np.array([v.co[:] for v in me.vertices])); Fs.extend([[base + i for i in p.vertices] for p in me.polygons])
    spheres = []
    for trait in g["traits"]:
        P = echantillonner(trait)
        cyc = np.hypot(*(P[0] - P[-1])) < 1e-6
        if cyc: P = P[:-1]
        cu = bpy.data.curves.new("t", 'CURVE'); cu.dimensions = '3D'
        sp = cu.splines.new('POLY'); sp.points.add(len(P) - 1)
        for i, (x, y) in enumerate(P): sp.points[i].co = (x, y, 0.0, 1.0)
        sp.use_cyclic_u = bool(cyc)
        cu.bevel_depth = RAYON; cu.bevel_resolution = 8; cu.use_fill_caps = False
        ob = bpy.data.objects.new("t", cu); sc.collection.objects.link(ob)
        bpy.context.view_layer.update()
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); ajoute_mesh(me)
        if not cyc: spheres += [(P[0][0], P[0][1], RAYON), (P[-1][0], P[-1][1], RAYON)]
    spheres += [tuple(p) for p in g.get("pastilles", [])]
    for x, y, r in spheres:
        bm = bmesh.new()
        try: bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=r, matrix=Matrix.Translation((x, y, 0.0)))
        except TypeError: bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, diameter=r, matrix=Matrix.Translation((x, y, 0.0)))
        me = bpy.data.meshes.new("s"); bm.to_mesh(me); bm.free(); ajoute_mesh(me)
    me = bpy.data.meshes.new("union"); me.from_pydata([tuple(v) for v in np.vstack(Vs)], [], [tuple(f) for f in Fs]); me.update()
    ob = bpy.data.objects.new("union", me); sc.collection.objects.link(ob)
    m = ob.modifiers.new("remaillage", 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = VOXEL; m.adaptivity = 0.0; m.use_smooth_shade = True
    s = ob.modifiers.new("lissage", 'SMOOTH'); s.factor = LISSE_S[0]; s.iterations = LISSE_S[1]
    d = ob.modifiers.new("gonflement", 'DISPLACE'); d.strength = GONFLE_S; d.mid_level = 0.0; d.direction = 'NORMAL'
    bpy.context.view_layer.update()
    ev = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    V = np.array([v.co[:] for v in ev.vertices]) * ECHELLE_S; F = [list(p.vertices) for p in ev.polygons]
    return V, F

# ---------------------------------------------------------------- Inter Black gonflée (piste I)
def glyphe_I_mesh(ch, police):
    bm, segs = B["maillage_plat"](ch, police)
    B["gonfler"](bm, segs)
    bm.verts.ensure_lookup_table(); bm.verts.index_update()
    V = np.array([v.co[:] for v in bm.verts]); F = [[v.index for v in f.verts] for f in bm.faces]
    bm.free()
    return V, F

def avances_I(chars, police):
    """Avance de chaque lettre, mesurée dans Blender : largeur d'encre de « cc » moins celle de « c » (même décalage de contour des deux côtés)."""
    def largeur(texte):
        cu = bpy.data.curves.new("m", 'FONT'); cu.body = texte; cu.font = police
        for a in ("font_bold", "font_italic", "font_bold_italic"): setattr(cu, a, police)
        cu.size = 1.0; cu.align_x = 'LEFT'; cu.align_y = 'BOTTOM_BASELINE'; cu.extrude = 0.0; cu.fill_mode = 'BOTH'; cu.resolution_u = 12
        ob = bpy.data.objects.new("m", cu); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.update()
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        xs = [v.co.x for v in me.vertices]
        bpy.data.objects.remove(ob); bpy.data.curves.remove(cu); bpy.data.meshes.remove(me)
        return max(xs) - min(xs)
    return {c: round(largeur(c + c) - largeur(c), 4) for c in chars}

# ---------------------------------------------------------------- composition d'un mot
def avance_S(ch): return DONNEES_S["glyphes"][ch]["advance"] * ECHELLE_S
def pens(mot, avance, crenage, suivi):
    p = [0.0]
    for i in range(len(mot) - 1): p.append(p[-1] + avance(mot[i]) + crenage.get(mot[i:i + 2], 0.0) + suivi)
    return p

# ---------------------------------------------------------------- images (fonctions de bubble.py + cadre avec décalages)
def recadrer_boite(a):
    """Comme bubble.recadrer (alpha < 8/255 mis à zéro, cadre serré), et renvoie aussi le coin haut gauche du cadre."""
    al = a[..., 3].copy(); al[al < 8 / 255] = 0
    a = a.copy(); a[..., 3] = al; a[al == 0, :3] = 0
    ys, xs = np.where(al > 0)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    return a[y0:y1, x0:x1], int(x0), int(y0)

def rendre_lettre(V, F, pen, x0mot, x1mot, chemin_base, tmp):
    """Rend une lettre posée à la plume `pen` dans un mot dont l'encre va de x0mot à x1mot. Renvoie les infos d'image."""
    V = V.copy(); V[:, 0] += pen
    xs, ys = V[:, 0], V[:, 1]
    cx, cy = float((xs.max() + xs.min()) / 2), float((ys.max() + ys.min()) / 2)
    mg, md, mh, mb = 0.10, 0.34, 0.10, 0.44
    xl = math.floor((xs.min() - mg) * PPE2) / PPE2; xr = math.ceil((xs.max() + md) * PPE2) / PPE2
    yb = math.floor((ys.min() - mb) * PPE2) / PPE2; yt = math.ceil((ys.max() + mh) * PPE2) / PPE2
    sc = scene_neuve((xl, xr, yb, yt), cx, cy)
    objet_depuis(V, F, matiere(x0mot, x1mot))
    sc.render.filepath = tmp
    bpy.ops.render.render(write_still=True)
    a, ox, oy = recadrer_boite(B["reduire"](B["lire"](tmp), SS))
    arr = B["quantifier_ombre"](B["u8"](a)); H, W = arr.shape[:2]
    png = B["png"](chemin_base + ".png", arr)
    octets = B["webp"](chemin_base + ".webp", arr, QUALITE)
    return {"w": W, "h": H, "gx": round(xl * PPE2) + ox, "gy": -round(yt * PPE2) + oy, "webp": octets, "png": png,
            "ink": [round(float(xs.min()), 4), round(float(xs.max()), 4), round(float(ys.min()), 4), round(float(ys.max()), 4)]}

def piste(nom, fabrique, avance, crenage, suivi, manif):
    cache = {}
    t0 = time.time()
    for ch in sorted(set("".join(MOTS))):
        t = time.time(); cache[ch] = fabrique(ch)
        print(f"[alphabet] {nom} : maillage de « {ch} » : {len(cache[ch][0])} sommets, {time.time() - t:.1f} s", flush=True)
    manif["pistes"][nom]["maillages_s"] = round(time.time() - t0, 1)
    tmp = os.path.join(SORTIE, f"_brut-{nom}.png")
    for mot in MOTS:
        pn = pens(mot, avance, crenage, suivi)
        x0 = min(pn[i] + cache[c][0][:, 0].min() for i, c in enumerate(mot)); x1 = max(pn[i] + cache[c][0][:, 0].max() for i, c in enumerate(mot))
        for i, ch in enumerate(mot):
            t = time.time()
            base = os.path.join(SORTIE, f"{nom}-{mot}-{i}-{ch}")
            info = rendre_lettre(*cache[ch], pn[i], x0, x1, base, tmp)
            info.update({"piste": nom, "mot": mot, "rang": i, "lettre": ch, "pen": round(pn[i], 4), "secondes": round(time.time() - t, 1)})
            manif["glyphes"].append(info)
            print(f"[alphabet] {nom} {mot}[{i}] « {ch} » {info['w']}x{info['h']} px, webp {info['webp']} o, png {info['png']} o, {info['secondes']} s", flush=True)
        manif["pistes"][nom].setdefault("mots", {})[mot] = {"pens": [round(x, 4) for x in pn], "encre": [round(float(x0), 4), round(float(x1), 4)]}
    if os.path.exists(tmp): os.remove(tmp)

# ---------------------------------------------------------------- aperçu 2D des squelettes (sans Cycles)
def apercu():
    """Dessine les 14 squelettes (tubes de rayon RAYON en violet clair, lignes centrales en blanc, repères base / hauteur d'x / capitale en pointillés)."""
    ppe = 260; chars = list(DONNEES_S["glyphes"]); marge = 0.1
    W, H = int((sum(DONNEES_S["glyphes"][c]["advance"] for c in chars) + marge * 2) * ppe), int(1.4 * ppe)
    img = np.zeros((H, W, 4), np.uint8); img[...] = (9, 9, 20, 255)
    yy, xx = np.mgrid[0:H, 0:W]; X = (xx + 0.5) / ppe - marge; Y = (H - yy - 0.5) / ppe - 0.25
    pen = 0.0
    for c in chars:
        g = DONNEES_S["glyphes"][c]; traits = [echantillonner(t) for t in g["traits"]]
        sel = (X >= pen - 0.05) & (X < pen + g["advance"] + 0.05)
        px, py = X[sel], Y[sel]; dm = np.full(px.shape, 9.0)
        for P in traits:
            for k in range(0, len(P), 40):
                Q = P[k:k + 40] + [pen, 0.0]
                dm = np.minimum(dm, np.sqrt((px[:, None] - Q[:, 0]) ** 2 + (py[:, None] - Q[:, 1]) ** 2).min(1))
        masque = np.zeros(X.shape, bool); masque[sel] = dm <= RAYON
        for p in g.get("pastilles", []): masque |= (np.hypot(X - (pen + p[0]), Y - p[1]) <= p[2])
        img[masque] = (200, 170, 255, 255)
        for P in traits:
            for (x, y) in P:
                ix, iy = int((x + pen + marge) * ppe), int(H - (y + 0.25) * ppe)
                if 0 <= ix < W and 0 <= iy < H: img[iy, ix] = (255, 255, 255, 255)
        pen += g["advance"]
    for yv in (0.0, 0.62, 0.80): img[int(H - (yv + 0.25) * ppe), ::4] = (90, 90, 140, 255)
    B["png"](os.path.join(SORTIE, "apercu-squelettes.png"), img)
    print("[alphabet] aperçu écrit", flush=True)

# ---------------------------------------------------------------- principal
def main():
    t0 = time.time()
    os.makedirs(SORTIE, exist_ok=True)
    if MODE == "apercu":
        apercu(); return
    if "T" in MODE:
        titres_b3d1()
        if MODE == "T": return
    manif = {"mots": MOTS, "ppe2": PPE2, "qualite": QUALITE, "nivOmbre": B["NIV_OMBRE"], "rayonS": RAYON, "pistes": {}, "glyphes": []}
    if "S" in MODE:
        manif["pistes"]["S"] = {}
        piste("S", glyphe_S_mesh, avance_S, {k: v * ECHELLE_S for k, v in DONNEES_S["crenage"].items()}, DONNEES_S["suivi"] * ECHELLE_S, manif)
    if "I" in MODE:
        if not os.path.exists(POLICE): sys.exit(f"[alphabet] police introuvable : {POLICE} (voir LISEZMOI.md)")
        sha = hashlib.sha256(open(POLICE, "rb").read()).hexdigest()
        if sha != POLICE_SHA256: print(f"[alphabet] ATTENTION : empreinte de la police différente de celle attendue ({sha})", flush=True)
        manif["pistes"]["I"] = {"police": os.path.basename(POLICE), "sha256": sha}
        bpy.ops.wm.read_factory_settings(use_empty=True)
        police = bpy.data.fonts.load(POLICE)
        av = avances_I(sorted(set("".join(MOTS))), police)
        manif["pistes"]["I"]["avances"] = av
        print("[alphabet] avances Inter Black (em) :", av, flush=True)
        def fabrique(ch):
            bpy.ops.wm.read_factory_settings(use_empty=True)
            return glyphe_I_mesh(ch, bpy.data.fonts.load(POLICE))
        piste("I", fabrique, lambda c: av[c], CRENAGE_I, SUIVI_I, manif)
    manif["secondes"] = round(time.time() - t0, 1)
    nom = "manifeste.json" if MODE == "SIT" else f"manifeste-{MODE}.json"
    with open(os.path.join(SORTIE, nom), "w", encoding="utf-8") as f: json.dump(manif, f, ensure_ascii=False, indent=1)
    print(f"[alphabet] fini en {time.time() - t0:.0f} s", flush=True)

main()
