# B3D-6 : titres de pages « C1+ » (Leckerli One en bloc extrudé, laqué réfléchissant, dégradé violet -> cyan), affinage de la variante C1 de B3D-5 choisie
# par l'utilisateur le 03/12. Prototype de style isolé : rien de l'application n'en dépend. Le C1 d'origine se rejoue avec reference_c1.py.
#
# Lancer (sans variable : les quatre titres du lot, pleine qualité, graine fixe, rejouable à l'identique ; durées dans LISEZMOI.md) :
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --factory-startup --python titres_laques_2.py
# Série complète (liste dans titres.json) : TL_TITRES=tous
# Autres variables : TL_TITRES=audiences,reglages   TL_TEXTES="Mon titre|Autre"   TL_VARIANTES=c1p   TL_APERCU=1 (rapide, basse qualité)
#                    TL_SORTIE=<dossier>   TL_FILS=<fils de calcul, 0 = tous>
# Sorties dans rendus/ (non versionné) : <variante>-<titre>-2x.webp|png, <variante>-<titre>-2x-masque.png (face plate, pour les mesures), manifeste.json.
# La police est à placer dans police/ (non versionné, voir LISEZMOI.md pour l'URL et le SHA-256).

import bpy, math, os, sys, json, time, struct, zlib, re, unicodedata
import numpy as np
from mathutils import Vector, Matrix

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
sys.dont_write_bytecode = True
import geometrie as G

APERCU = os.environ.get("TL_APERCU") == "1"
SORTIE = os.environ.get("TL_SORTIE") or os.path.join(ICI, "rendus")
SEUL_V = [s for s in (os.environ.get("TL_VARIANTES") or "").split(",") if s]
POLICE = os.path.join(ICI, "police", "LeckerliOne-Regular.ttf")
SS = 2                                    # sur-échantillonnage (rendu à ppe*SS puis réduction en boîte)
GRILLE = 480 if APERCU else 720           # finesse des grilles de forme et de la texture de face (points par em)
ECHANTILLONS = 16 if APERCU else 64
QUALITE = 80                              # WebP
BG = (0x09, 0x09, 0x14)
ORBIT, NEBULA, CYAN = "#7045FF", "#B65CFF", "#75DFF5"       # DESIGN.md §4
REFERENCE = "vue-densemble"               # le titre qui fixe l'échelle commune à toute la série
LARGEUR_REF = 1140                        # largeur (px à 2x) des lettres de la référence
CAPITALE = "H"                            # hauteur de capitale mesurée sur le H de la police

COMMUN = dict(
    interlettre=1.0, espace=-0.035, paires={}, decalage=-0.001, soudure=0.007,
    bord=0.029, ep=0.080, lacet=19.0,                        # chanfrein et demi-épaisseur (em), lacet de la caméra (degrés)
    couleurs=((0.0, ORBIT), (0.5, NEBULA), (1.0, CYAN)),
    voile_bas=0.09, voile_haut=0.37, horizon=0.13, perte_chroma=0.46, chanfrein=("#2A1272", 0.18),
    r1=dict(angle=122, bas=0.30, retrait=0.008, large=0.036, force=0.98),
    r2=dict(angle=-55, bas=0.62, retrait=0.004, large=0.016, force=0.80),
    cote=((0.0, "#3A22A6"), (0.5, "#5E24A8"), (1.0, "#12708E")), cote_fond=0.55, cote_vernis=0.22,
    emission=0.95, vernis=0.55, rugosite=0.06,
    # boîtes à lumière du monde : (normale visée : azimut dans le plan, inclinaison depuis la face), rayon intérieur et extérieur (degrés), force
    boites=[((125, 48), 11, 24, 10.0), ((62, 66), 5, 13, 6.0), ((-60, 52), 8, 18, 2.6)],
    ombre=dict(dx=0.012, dy=0.055, flou=0.05, force=0.34),
)
VARIANTES = {
    "c1p": dict(COMMUN, nom="C1+ (proposition)"),
    "c1c": dict(COMMUN, nom="C1+ clair (alternative)", voile_bas=0.66, voile_haut=0.92, horizon=0.07, perte_chroma=0.22, chanfrein=("#4A2BC0", 0.60)),
}

def titres_demandes():
    with open(os.path.join(ICI, "titres.json"), encoding="utf-8") as f: conf = json.load(f)
    serie = {t["slug"]: t["texte"] for t in conf["serie"]}
    libres = [s for s in (os.environ.get("TL_TEXTES") or "").split("|") if s]
    if libres:
        slug = lambda s: re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()).strip("-")
        return [(slug(s), s) for s in libres], serie
    v = os.environ.get("TL_TITRES") or ""
    slugs = list(serie) if v == "tous" else [s for s in v.split(",") if s] or conf["lot"]
    return [(s, serie[s]) for s in slugs], serie

# ---------------------------------------------------------------- couleurs
def srgb(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def lineaire(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def gamma(c): return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 0) ** (1 / 2.4) - 0.055)
M1 = np.array([[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034199, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]])
M2 = np.array([[0.2104542553, 0.7936177850, -0.0040720468], [1.9779984951, -2.4285922050, 0.4505937099], [0.0259040371, 0.7827717662, -0.8086757660]])
def vers_oklab_rvb(c): return M2 @ np.cbrt(M1 @ lineaire(c))
def vers_oklab(h): return vers_oklab_rvb(srgb(h))
def depuis_oklab(lab):
    lms = (lab @ np.linalg.inv(M2).T) ** 3
    return np.clip(gamma(np.clip(lms @ np.linalg.inv(M1).T, 0, 1)), 0, 1)

def degrade(t, arrets):
    """Dégradé interpolé en OKLab (le milieu reste saturé) ; t en 0..1, renvoie du sRGB (..., 3)."""
    pos = [p for p, _ in arrets]; lab = np.array([vers_oklab(h) for _, h in arrets])
    m = np.stack([np.interp(t, pos, lab[:, k]) for k in range(3)], axis=-1)
    return depuis_oklab(m)

def lisse(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---------------------------------------------------------------- filtres numpy
flou = G.flou

def demi_largeur(gr, phi, rayon=0.11, pas=4):
    """Demi-largeur locale du trait : maximum de la distance au contour dans un voisinage (calcul sur grille réduite, puis lissé et agrandi)."""
    p = np.maximum(phi[::pas, ::pas], 0)
    r = int(rayon * gr.g / pas)
    for axe in (0, 1):
        m = p.copy()
        for d in range(1, r + 1):
            a = np.roll(p, d, axe); b = np.roll(p, -d, axe)
            np.maximum(m, a, out=m); np.maximum(m, b, out=m)
        p = m
    p = flou(p, r * 0.5)
    yy = np.arange(gr.h) / pas; xx = np.arange(gr.w) / pas
    iy = np.clip(yy, 0, p.shape[0] - 1.001); ix = np.clip(xx, 0, p.shape[1] - 1.001)
    i, j = iy.astype(int), ix.astype(int); ty, tx = (iy - i)[:, None], (ix - j)[None, :]
    return (p[np.ix_(i, j)] * (1 - ty) * (1 - tx) + p[np.ix_(i + 1, j)] * ty * (1 - tx) + p[np.ix_(i, j + 1)] * (1 - ty) * tx + p[np.ix_(i + 1, j + 1)] * ty * tx)

# ---------------------------------------------------------------- texture de la face : couleur, voile de lumière et reflets qui épousent la lettre
def texture_face(cfg, gr, phi, x_min, x_max, capitale):
    xs = gr.xs()[None, :]; ys = gr.ys()[:, None]
    t = np.clip((xs - x_min) / (x_max - x_min), 0, 1)
    base = np.broadcast_to(degrade(t, cfg["couleurs"]), (gr.h, gr.w, 3)).copy()
    # voile de lumière : plus clair vers le haut, avec une ligne d'horizon ondulée (reflet d'un plafond clair dans un vernis)
    yn = ys / capitale
    voile = cfg["voile_bas"] + (cfg["voile_haut"] - cfg["voile_bas"]) * lisse(-0.15, 1.15, yn)
    ligne = 0.50 + 0.075 * np.sin(xs * 4.3 + 0.7) - 0.10 * (yn - 0.5)
    voile = voile + cfg["horizon"] * lisse(-0.018, 0.018, yn - ligne) * (1 - 0.55 * lisse(0.55, 1.2, yn - ligne))
    blanc = np.array([0.97, 0.95, 1.0])
    # éclaircissement en OKLab : la clarté monte, la saturation reste (un mélange avec du blanc délaverait le cyan)
    table_t = np.linspace(0, 1, 257)
    lab = np.array([vers_oklab_rvb(c) for c in degrade(table_t, cfg["couleurs"])])
    lab_x = np.stack([np.interp(t, table_t, lab[:, k]) for k in range(3)], axis=-1)
    v = np.clip(voile, 0, 1) * np.ones((gr.h, gr.w))
    # les teintes déjà claires (cyan) reçoivent moins de voile, sinon elles blanchissent
    v = v * (1 - 0.5 * lisse(0.62, 0.84, lab_x[..., 0]))
    L = lab_x[..., 0] + (0.975 - lab_x[..., 0]) * v
    c = 1 - cfg["perte_chroma"] * v
    coul = depuis_oklab(np.stack([L, lab_x[..., 1] * c, lab_x[..., 2] * c], axis=-1))
    # chanfrein : un peu plus profond que la face, le monde y allume les reflets
    c_coul, c_force = cfg["chanfrein"]
    k = (1 - lisse(cfg["bord"] * 0.55, cfg["bord"] * 1.05, phi)) * c_force
    coul = coul + (srgb(c_coul) - coul) * k[..., None]
    # reflets peints : bandes à distance constante du bord, dont la largeur suit l'orientation du bord (trait de pinceau qui s'effile)
    nx, ny, _ = G.normales_sortantes(gr, phi, 0.017)                      # normale sortante du contour le plus proche
    hw = demi_largeur(gr, phi)
    aa = 0.9 / gr.g
    masques = []
    for r in (cfg["r1"], cfg["r2"]):
        a = math.radians(r["angle"])
        s = lisse(r["bas"], 0.97, nx * math.cos(a) + ny * math.sin(a))
        s = flou(s, 0.006 * gr.g)
        large = np.minimum(r["large"], 0.46 * hw) * s ** 0.8
        retrait = np.minimum(cfg["bord"] + r["retrait"], np.maximum(0.38 * hw, cfg["bord"] * 0.7))
        centre = retrait + np.minimum(r["large"], 0.46 * hw) * 0.5
        m = np.clip((large * 0.5 - np.abs(phi - centre)) / aa + 0.5, 0, 1) * lisse(0.004, 0.012, large) * (phi > 0)
        masques.append(m * r["force"])
    teinte2 = base + (blanc - base) * 0.82
    coul = coul + (teinte2 - coul) * masques[1][..., None]
    coul = coul + (np.array([1.0, 0.99, 1.0]) - coul) * masques[0][..., None]
    return np.clip(coul, 0, 1).astype(np.float32)

def image_blender(nom, rvb):
    h, w, _ = rvb.shape
    im = bpy.data.images.new(nom, w, h, alpha=True)
    rgba = np.ones((h, w, 4), np.float32); rgba[..., :3] = rvb
    im.pixels.foreach_set(rgba.ravel()); im.pack()
    return im

# ---------------------------------------------------------------- matières
def reg(b, nom, v):
    try: b.inputs[nom].default_value = v
    except KeyError: pass

def principled(nom, cfg, vernis, rug_vernis):
    m = bpy.data.materials.new(nom); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes.get("Principled BSDF")
    reg(b, "Base Color", (0, 0, 0, 1)); reg(b, "Metallic", 0.0); reg(b, "Roughness", 0.4); reg(b, "IOR", 1.5); reg(b, "Specular IOR Level", 0.0)
    reg(b, "Coat Weight", vernis); reg(b, "Coat Roughness", rug_vernis); reg(b, "Coat IOR", 1.6)
    reg(b, "Emission Strength", cfg["emission"])
    return m, nt, b

def mat_face(cfg, tex):
    m, nt, b = principled("face", cfg, cfg["vernis"], cfg["rugosite"])
    it = nt.nodes.new("ShaderNodeTexImage"); it.image = tex; it.extension = 'EXTEND'; it.interpolation = 'Linear'
    uv = nt.nodes.new("ShaderNodeUVMap"); uv.uv_map = "plan"; nt.links.new(uv.outputs[0], it.inputs[0])
    nt.links.new(it.outputs["Color"], b.inputs["Emission Color"])
    return m

def mat_cote(cfg, x_min, x_max):
    """Tranche : même dégradé en version profonde, plus sombre vers le fond, vernie."""
    m, nt, b = principled("cote", cfg, cfg["cote_vernis"], 0.08)
    ge = nt.nodes.new("ShaderNodeNewGeometry"); sep = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(ge.outputs["Position"], sep.inputs[0])
    mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = x_min; mr.inputs["From Max"].default_value = x_max
    nt.links.new(sep.outputs["X"], mr.inputs["Value"])
    rp = nt.nodes.new("ShaderNodeValToRGB"); el = rp.color_ramp.elements
    l = lambda h: tuple(lineaire(srgb(h))) + (1.0,)
    el[0].position, el[0].color = 0.0, l(cfg["cote"][0][1]); el[1].position, el[1].color = 1.0, l(cfg["cote"][2][1])
    e = el.new(cfg["cote"][1][0]); e.color = l(cfg["cote"][1][1])
    nt.links.new(mr.outputs["Result"], rp.inputs["Fac"])
    pz = nt.nodes.new("ShaderNodeMapRange"); pz.inputs["From Min"].default_value = -cfg["ep"]; pz.inputs["From Max"].default_value = cfg["ep"] - cfg["bord"]
    pz.inputs["To Min"].default_value = cfg["cote_fond"]; pz.inputs["To Max"].default_value = 1.05
    nt.links.new(sep.outputs["Z"], pz.inputs["Value"])
    mu = nt.nodes.new("ShaderNodeVectorMath"); mu.operation = 'SCALE'; nt.links.new(rp.outputs["Color"], mu.inputs[0]); nt.links.new(pz.outputs["Result"], mu.inputs["Scale"])
    nt.links.new(mu.outputs[0], b.inputs["Emission Color"])
    return m

def mat_plate(nom, v):
    m = bpy.data.materials.new(nom); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    em = nt.nodes.new("ShaderNodeEmission"); so = nt.nodes.new("ShaderNodeOutputMaterial")
    em.inputs["Color"].default_value = (v, v, v, 1); nt.links.new(em.outputs[0], so.inputs[0])
    return m

# ---------------------------------------------------------------- scène
def direction_camera(lacet):
    a = math.radians(lacet); return Vector((math.sin(a), 0.0, math.cos(a)))

def monde(cfg, sc):
    """Monde invisible (fond transparent), noir sauf des boîtes à lumière à l'infini vues par les seuls rayons de reflet. Pas d'image d'environnement : les
    petites lampes de studio.exr semaient des points clairs sur le chanfrein. Chaque boîte est placée là où la renvoie un chanfrein d'orientation donnée :
    elle dessine un filet net tout au long des bords ainsi orientés, sur chaque lettre."""
    w = bpy.data.worlds.new("monde"); sc.world = w; w.use_nodes = True
    nt = w.node_tree; nt.nodes.clear()
    tc = nt.nodes.new("ShaderNodeTexCoord"); lp = nt.nodes.new("ShaderNodeLightPath")
    v = direction_camera(cfg["lacet"])
    somme = None
    for (az, inc), r0, r1, force in cfg["boites"]:
        a, i = math.radians(az), math.radians(inc)
        n = Vector((math.sin(i) * math.cos(a), math.sin(i) * math.sin(a), math.cos(i)))
        R = (2 * n.dot(v) * n - v).normalized()
        dp = nt.nodes.new("ShaderNodeVectorMath"); dp.operation = 'DOT_PRODUCT'; dp.inputs[1].default_value = R
        nt.links.new(tc.outputs["Generated"], dp.inputs[0])
        mr = nt.nodes.new("ShaderNodeMapRange"); mr.interpolation_type = 'SMOOTHSTEP'
        # l'angle du rayon réfléchi varie deux fois plus vite que celui de la normale
        mr.inputs["From Min"].default_value = math.cos(math.radians(min(2 * r1, 175))); mr.inputs["From Max"].default_value = math.cos(math.radians(min(2 * r0, 170)))
        mr.inputs["To Max"].default_value = force
        nt.links.new(dp.outputs["Value"], mr.inputs["Value"])
        if somme is None: somme = mr.outputs["Result"]
        else:
            ad = nt.nodes.new("ShaderNodeMath"); ad.operation = 'ADD'; nt.links.new(somme, ad.inputs[0]); nt.links.new(mr.outputs["Result"], ad.inputs[1]); somme = ad.outputs[0]
    mu = nt.nodes.new("ShaderNodeMath"); mu.operation = 'MULTIPLY'; nt.links.new(somme, mu.inputs[0]); nt.links.new(lp.outputs["Is Glossy Ray"], mu.inputs[1])
    boites = nt.nodes.new("ShaderNodeBackground"); boites.inputs[0].default_value = (0.95, 0.96, 1.0, 1.0); nt.links.new(mu.outputs[0], boites.inputs[1])
    so = nt.nodes.new("ShaderNodeOutputWorld"); nt.links.new(boites.outputs[0], so.inputs[0])

def scene(cfg, sommets, ppe):
    """Caméra orthographique en lacet seul (la ligne de base reste horizontale et la hauteur n'est pas déformée). La hauteur du cadre et la position de la
    ligne de base dans le cadre sont les MÊMES pour tous les titres (ligne de base sur un nombre entier de pixels à 2x)."""
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    cy = sc.cycles
    cy.device = 'CPU'; cy.samples = ECHANTILLONS; cy.use_adaptive_sampling = False; cy.seed = 7; cy.use_animated_seed = False
    cy.use_denoising = False
    cy.max_bounces = 3; cy.glossy_bounces = 2; cy.diffuse_bounces = 1; cy.sample_clamp_indirect = 3.0; cy.sample_clamp_direct = 6.0
    fils = int(os.environ.get("TL_FILS") or 0)
    if fils: sc.render.threads_mode = 'FIXED'; sc.render.threads = fils
    sc.render.film_transparent = True; sc.render.filter_size = 1.2
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '16'
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    sc.render.resolution_percentage = 100
    d = direction_camera(cfg["lacet"]); xc = Vector((0, 1, 0)).cross(d).normalized(); yc = d.cross(xc)
    px = sommets @ np.array(xc)
    mg = 0.28
    larg = int(round((px.max() - px.min() + 2 * mg) * ppe / 2)) * 2
    haut = int(round(1.75 * ppe / 2)) * 2
    base = int(round(1.17 * ppe))                      # rang de la ligne de base (px à 2x, depuis le haut du cadre)
    cu, cv = (px.max() + px.min()) / 2, (base - haut / 2) / ppe
    sc.render.resolution_x = larg * SS; sc.render.resolution_y = haut * SS
    cam = bpy.data.cameras.new("cam"); cam.type = 'ORTHO'; cam.ortho_scale = max(larg, haut) / ppe
    co = bpy.data.objects.new("cam", cam); sc.collection.objects.link(co); sc.camera = co
    co.location = xc * float(cu) + yc * float(cv) + d * 12
    co.rotation_euler = Matrix(((xc.x, yc.x, d.x), (xc.y, yc.y, d.y), (xc.z, yc.z, d.z))).to_euler()
    monde(cfg, sc)
    return sc, base, (float(cu) - larg / ppe / 2)

# ---------------------------------------------------------------- images (reprises de B3D-5 : alpha quantifié, PNG maison, WebP)
def lire(path):
    import OpenImageIO as oiio
    inp = oiio.ImageInput.open(path); a = inp.read_image("float"); inp.close()
    return np.asarray(a, dtype=np.float32)

def reduire(a, k):
    h, w, _ = a.shape; pm = a.copy(); pm[..., :3] *= pm[..., 3:4]
    pm = pm[:h // k * k, :w // k * k].reshape(h // k, k, w // k, k, 4).mean(axis=(1, 3))
    out = pm.copy(); al = np.maximum(pm[..., 3:4], 1e-6)
    out[..., :3] = np.where(pm[..., 3:4] > 0, pm[..., :3] / al, 0)
    return out

def ombrer(a, cfg, ppe):
    """Ombre portée douce, ajoutée après le rendu (aucun bruit, aucune lueur) : silhouette décalée et floutée, sous les lettres."""
    o = cfg["ombre"]
    al = a[..., 3]
    dx, dy = int(round(o["dx"] * ppe)), int(round(o["dy"] * ppe))
    s = flou(np.roll(np.roll(al, dy, 0), dx, 1).astype(np.float64), o["flou"] * ppe) * o["force"]
    couleur = np.array([5, 4, 12], np.float32) / 255
    tot = al + s * (1 - al)
    rvb = (a[..., :3] * al[..., None] + couleur * (s * (1 - al))[..., None]) / np.maximum(tot, 1e-6)[..., None]
    return np.dstack([rvb, tot]).astype(np.float32)

def cadre(al, marge=8, seuil=0.07):
    ys, xs = np.where(al > seuil)
    h, w = al.shape
    y0, y1, x0, x1 = max(ys.min() - marge, 0), min(ys.max() + 1 + marge, h), max(xs.min() - marge, 0), min(xs.max() + 1 + marge, w)
    if (y1 - y0) % 2: y1 += 1
    if (x1 - x0) % 2: x1 += 1
    return y0, y1, x0, x1

def u8(a): return np.clip(np.round(a * 255), 0, 255).astype(np.uint8)

def quantifier(arr, niv=20):
    """Alpha de l'ombre (pixels sombres translucides) ramené à `niv` niveaux ; pixels invisibles mis à zéro : moins de poids."""
    a = arr.copy()
    ombre = (a[..., :3].max(axis=2) <= 14) & (a[..., 3] < 128)
    al = a[..., 3].astype(np.float32)
    a[..., 3] = np.where(ombre, np.round(al / 255 * niv * 2.5) / (niv * 2.5) * 255, al).astype(np.uint8)
    a[ombre, :3] = (5, 4, 12)
    a[a[..., 3] < 6] = 0
    return a

def png(path, arr):
    h, w, c = arr.shape; bpp = c
    raw = bytearray(); prev = np.zeros(w * c, dtype=np.int16)
    for y in range(h):
        line = arr[y].reshape(-1).astype(np.int16)
        left = np.concatenate([np.zeros(bpp, np.int16), line[:-bpp]])
        upleft = np.concatenate([np.zeros(bpp, np.int16), prev[:-bpp]])
        p = left + prev - upleft
        pa, pb, pc = np.abs(p - left), np.abs(p - prev), np.abs(p - upleft)
        paeth = np.where((pa <= pb) & (pa <= pc), left, np.where(pb <= pc, prev, upleft))
        cands = [line, line - left, line - prev, line - ((left + prev) // 2), line - paeth]
        best = min(range(5), key=lambda k: int(np.abs(((cands[k] + 128) % 256) - 128).sum()))
        raw.append(best); raw += (cands[best] % 256).astype(np.uint8).tobytes()
        prev = line
    def chunk(t, d): return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    data = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6 if c == 4 else 2, 0, 0, 0)) \
        + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")
    with open(path, "wb") as f: f.write(data)
    return len(data)

def webp(path, arr, q):
    import OpenImageIO as oiio
    h, w, c = arr.shape
    sp = oiio.ImageSpec(w, h, 4, "uint8"); sp["compression"] = f"webp:{q}"
    out = oiio.ImageOutput.create(path); out.open(path, sp); out.write_image(arr); out.close()
    return os.path.getsize(path)

def sur_fond(a):
    bg = np.array(BG, np.float32) / 255
    return a[..., :3] * a[..., 3:4] + bg * (1 - a[..., 3:4])

def psnr(ref, x):
    mse = float(((sur_fond(ref) - sur_fond(x)) ** 2).mean())
    return 99.0 if mse <= 0 else -10 * math.log10(mse)

# ---------------------------------------------------------------- un titre
def mot(cfg, texte, police):
    liste = G.lettres(texte, police, cfg["interlettre"], cfg["paires"], cfg["espace"])
    gr, phi, boucles = G.forme(liste, GRILLE, cfg["decalage"], cfg["soudure"])
    return liste, gr, phi, boucles

def hauteur(police, car):
    pts = np.vstack([c for _, cs in G.lettres(car, police) for c in cs])
    return float(pts[:, 1].max())

def rendre(cfg, cle_v, slug, texte, ppe_ref):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    police = bpy.data.fonts.load(POLICE)
    capitale, bas_x = hauteur(police, CAPITALE), hauteur(police, "x")
    liste, gr, phi, boucles = mot(cfg, texte, police)
    pts = np.vstack(boucles); x_min, x_max = float(pts[:, 0].min()), float(pts[:, 0].max())
    o, S = G.solide(gr, phi, boucles, cfg["bord"], cfg["ep"])
    tex = image_blender("face", texture_face(cfg, gr, phi, x_min, x_max, capitale))
    fm = mat_face(cfg, tex)
    for m in (fm, fm, mat_cote(cfg, x_min, x_max)): o.data.materials.append(m)
    print(f"[titres] {cle_v} {slug} : {len(o.data.vertices)} sommets, {len(o.data.polygons)} faces", flush=True)
    sc, base, u0 = scene(cfg, S, ppe_ref)
    tmp = os.path.join(SORTIE, f"_brut-{cle_v}.png")
    sc.render.filepath = tmp
    bpy.ops.render.render(write_still=True)
    net = reduire(lire(tmp), SS)
    # masque de la face plate (blanc), tranche et chanfrein noirs : sert aux mesures de luminance et de contraste, et au contrôle d'alignement
    blanc, noir = mat_plate("plat-blanc", 1.0), mat_plate("plat-noir", 0.0)
    for i, m in enumerate((blanc, noir, noir)): o.data.materials[i] = m
    sc.cycles.samples = 4; sc.world.node_tree.nodes.clear()
    bpy.ops.render.render(write_still=True)
    masque = reduire(lire(tmp), SS)
    os.remove(tmp)
    encre_al = net[..., 3]
    complet = ombrer(net, cfg, ppe_ref)
    y0, y1, x0, x1 = cadre(complet[..., 3])
    arr = quantifier(u8(complet[y0:y1, x0:x1]))
    H, W = arr.shape[:2]
    ys, xs = np.where(encre_al[y0:y1, x0:x1] > 0.5)
    encre = [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]
    nom = os.path.join(SORTIE, f"{cle_v}-{slug}-2x")
    fm8 = u8(masque[y0:y1, x0:x1, 0] * masque[y0:y1, x0:x1, 3])
    png(nom + "-masque.png", np.repeat(fm8[..., None], 3, 2))
    # abscisses (px à 2x) de chaque lettre sur la ligne de base, face avant : pour les contrôles
    a = math.radians(cfg["lacet"])
    col = lambda x: round(float((x * math.cos(a) - cfg["ep"] * math.sin(a) - u0) * ppe_ref - x0), 1)
    e = {"slug": slug, "texte": texte, "w": W, "h": H,
         "ligne_de_base": int(base - y0), "encre": encre,
         "marges": {"gauche": encre[0], "haut": encre[1], "droite": W - encre[2], "bas": H - encre[3]},
         "lettres": [{"c": ch, "x0": col(min(c[:, 0].min() for c in cs)), "x1": col(max(c[:, 0].max() for c in cs))} for ch, cs in liste],
         "png": png(nom + ".png", arr)}
    if APERCU:
        fond = u8(sur_fond(arr.astype(np.float32) / 255)); png(nom + "-fond.png", fond)
    else:
        e["webp"] = {}
        for q in (70, 80):
            p = nom + (".webp" if q == QUALITE else f"-q{q}.webp")
            e["webp"][str(q)] = {"octets": webp(p, arr, q), "psnr": round(psnr(arr.astype(np.float32) / 255, lire(p)), 2)}
    return e, capitale, bas_x

def main():
    t0 = time.time()
    os.makedirs(SORTIE, exist_ok=True)
    titres, serie = titres_demandes()
    chemin = os.path.join(SORTIE, "manifeste.json")
    ancien = None
    if os.path.exists(chemin):
        with open(chemin, encoding="utf-8") as f: ancien = json.load(f)
        if ancien.get("apercu") != APERCU: ancien = None
    manif = {"qualite": QUALITE, "echelle": 2, "unites": "pixels de l'image à 2x (en CSS, diviser par 2) ; ligne_de_base et marges comptées depuis le haut et les bords de l'image",
             "police": "Leckerli One (SIL OFL 1.1, Gesine Todt)", "apercu": APERCU, "variantes": []}
    for cle_v, cfg in VARIANTES.items():
        if SEUL_V and cle_v not in SEUL_V: continue
        # échelle commune : fixée par le titre de référence, quels que soient les titres demandés
        bpy.ops.wm.read_factory_settings(use_empty=True)
        police = bpy.data.fonts.load(POLICE)
        pts = np.vstack([c for _, cs in G.lettres(serie[REFERENCE], police, cfg["interlettre"], cfg["paires"], cfg["espace"]) for c in cs])
        a = math.radians(cfg["lacet"])
        ppe = round((LARGEUR_REF if not APERCU else int(os.environ.get("TL_LARGEUR") or LARGEUR_REF)) / ((pts[:, 0].max() - pts[:, 0].min()) * math.cos(a)), 2)
        ppe = float(ppe)
        v = {"id": cle_v, "nom": cfg["nom"], "ppe": ppe, "titres": []}
        avant = next((x for x in (ancien or {}).get("variantes", []) if x["id"] == cle_v and x["ppe"] == ppe), None)
        for slug, texte in titres:
            e, capitale, bas_x = rendre(cfg, cle_v, slug, texte, ppe)
            v["capitale"] = round(capitale * ppe, 2); v["hauteur_x"] = round(bas_x * ppe, 2)
            v["titres"].append(e)
            print(f"[titres] {cle_v} {slug} {e['w']}x{e['h']} base {e['ligne_de_base']} png {e['png']} o" + (f" webp q80 {e['webp']['80']['octets']} o" if not APERCU else "") + f" ({time.time() - t0:.0f} s)", flush=True)
        if avant:        # rendu partiel : on garde les titres déjà rendus à la même échelle
            faits = {t["slug"] for t in v["titres"]}
            v["titres"] += [t for t in avant["titres"] if t["slug"] not in faits]
        ordre = list(serie)
        v["titres"].sort(key=lambda t: ordre.index(t["slug"]) if t["slug"] in ordre else 99)
        manif["variantes"].append(v)
    if SEUL_V and ancien:
        refaites = {v["id"] for v in manif["variantes"]}
        manif["variantes"] = sorted([v for v in ancien["variantes"] if v["id"] not in refaites and v["id"] in VARIANTES] + manif["variantes"], key=lambda v: list(VARIANTES).index(v["id"]))
    with open(chemin, "w", encoding="utf-8") as f: json.dump(manif, f, ensure_ascii=False, indent=1)
    print(f"[titres] fini en {time.time() - t0:.0f} s", flush=True)

main()
