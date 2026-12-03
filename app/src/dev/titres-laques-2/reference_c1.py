# Référence B3D-6 : la variante C1 « Leckerli One en bloc » de B3D-5, telle quelle (copie du script de B3D-5, commit e508c0b, réduite à cette variante : mêmes
# géométrie, matières, lumières, graine et traitement d'image), rendue sur les titres du lot de titres.json pour la comparaison avec « C1+ ».
# Seul ajout : après chaque rendu, un second rendu écrit le masque de la face plate (mesures de luminance) sans toucher à l'image.
#
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --factory-startup --python reference_c1.py
# Sorties dans rendus/reference/ (non versionné). TL_SORTIE=<dossier> écrit dans <dossier>/reference/. TL_TITRES=a,b limite les titres.

import bpy, bmesh, math, os, json, time, struct, zlib
import numpy as np
from mathutils import Vector

ICI = os.path.dirname(os.path.abspath(__file__))
APERCU = False
SORTIE = os.path.join(os.environ.get("TL_SORTIE") or os.path.join(ICI, "rendus"), "reference")
SEUL_V = []
SEUL_T = [s for s in (os.environ.get("TL_TITRES") or "").split(",") if s]

# ---------------------------------------------------------------- réglages
P = os.path.join(ICI, "police") + os.sep
POLICES = {"leckerli": (P + "LeckerliOne-Regular.ttf", "Leckerli One", "SIL OFL 1.1 (Gesine Todt)")}
with open(os.path.join(ICI, "titres.json"), encoding="utf-8") as f: _conf = json.load(f)
_serie = {t["slug"]: t["texte"] for t in _conf["serie"]}
TITRES = [(s, _serie[s]) for s in _conf["lot"]]      # le premier (« Vue d'ensemble ») fixe l'échelle, comme en B3D-5
SS = 2                                   # sur-échantillonnage (rendu à PPE*SS puis réduction en boîte)
LARGEUR_CIBLE = 1152                     # largeur visée du titre « Vue d'ensemble » à 2x (576 px CSS)
ECHANTILLONS = 24 if APERCU else 80
QUALITE = 80                             # WebP
BG = (0x09, 0x09, 0x14)
COULEURS = ["#7045FF", "#B65CFF", "#75DFF5"]          # Orbit Purple, Nebula Purple, Dream Cyan (DESIGN.md §4)
HDRI = r"C:\Program Files\Blender Foundation\Blender 5.3\5.3\datafiles\studiolights\world\studio.exr"   # CC0 (Poly Haven, Greg Zaal)

def lin(h, k=1.0):
    """#RRGGBB -> couleur linéaire (Blender), multipliée par k."""
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(min(1.0, k * (x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4)) for x in c) + (1.0,)

# Chaque variante : police par défaut, paramètres de géométrie, de matière et de caméra (essais consignés dans LISEZMOI.md).
VARIANTES = {
    "c1": dict(nom="C1 Leckerli One en bloc", police="leckerli", mode="bloc",
               offset=-0.02, bord=0.03, bord_res=6, ep=0.1, cam=(0, 22), esp=1.1, cle=40, bande=30, contre=30, hdri_force=0.3, plan_z=-0.2, soleil=(5.0, 1.4), flanc_emis=0.25,
               balayages=[(-1.8, 0.0, 0.6, 28, 6), (0.2, 0.0, 0.35, 28, 6), (1.9, 0.0, 0.6, 28, 6)], niv_ombre=16, flanc_couleurs=("#3A22A8", "#5B2FD0", "#1B7EA8")),
}

# ---------------------------------------------------------------- matières
def rampe(nt, couleurs, k=1.0, xmin=0.0, xmax=1.0):
    """Dégradé horizontal sur la largeur du mot (coordonnée d'objet X, ramenée à 0..1 par xmin/xmax)."""
    tc = nt.nodes.new("ShaderNodeTexCoord"); sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    mr = nt.nodes.new("ShaderNodeMapRange"); rp = nt.nodes.new("ShaderNodeValToRGB")
    mr.inputs["From Min"].default_value = xmin; mr.inputs["From Max"].default_value = xmax; mr.clamp = True
    ng = nt.nodes.new("ShaderNodeNewGeometry"); nt.links.new(ng.outputs["Position"], sep.inputs[0]); nt.links.new(sep.outputs["X"], mr.inputs["Value"]); nt.links.new(mr.outputs["Result"], rp.inputs["Fac"])
    cs = rp.color_ramp.elements
    cs[0].position = 0.0; cs[0].color = lin(couleurs[0], k); cs[1].position = 1.0; cs[1].color = lin(couleurs[2], k)
    e = cs.new(0.5); e.color = lin(couleurs[1], k)
    return rp

def reg(b, nom, v):
    try: b.inputs[nom].default_value = v
    except KeyError: pass

def laque(nom, couleurs, k, xmin, xmax, rug=0.06, vernis=1.0, spec=0.9, emis=0.0):
    """Laque : peinture colorée + vernis (coat) très lisse, spéculaire marqué, reflets nets."""
    m = bpy.data.materials.new(nom); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes.get("Principled BSDF")
    rp = rampe(nt, couleurs, k, xmin, xmax); nt.links.new(rp.outputs["Color"], b.inputs["Base Color"])
    reg(b, "Metallic", 0.0); reg(b, "Roughness", rug); reg(b, "IOR", 1.5); reg(b, "Specular IOR Level", spec)
    if emis > 0:      # la plaque de flanc éclairée à plat resterait presque noire sur le fond sombre : un peu d'émission la garde lisible
        nt.links.new(rp.outputs["Color"], b.inputs["Emission Color"]); reg(b, "Emission Strength", emis)
    reg(b, "Coat Weight", vernis); reg(b, "Coat Roughness", 0.0); reg(b, "Coat IOR", 1.6)
    return m

# ---------------------------------------------------------------- géométrie
def police_charger(cle):
    return bpy.data.fonts.load(POLICES[cle][0])

ESPACEMENT = [1.0]   # facteur d'espacement des caractères de la variante en cours

def objet_texte(texte, police, offset, ep, bord, bord_res, z, nom, mat=None):
    cu = bpy.data.curves.new(nom, 'FONT')
    cu.body = texte; cu.font = police
    for a in ("font_bold", "font_italic", "font_bold_italic"): setattr(cu, a, police)
    cu.size = 1.0; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    cu.fill_mode = 'BOTH'; cu.resolution_u = 24; cu.space_character = ESPACEMENT[0]
    cu.offset = offset; cu.extrude = ep; cu.bevel_depth = bord; cu.bevel_resolution = bord_res
    if mat is not None: cu.materials.append(mat)
    o = bpy.data.objects.new(nom, cu); bpy.context.scene.collection.objects.link(o)
    o.location = (0, 0, z)
    return o

def tache_plate(texte, police):
    """Arbre de recherche de la surface pleine du texte, à plat (z = 0) : sert à mesurer la distance d'un point au texte."""
    from mathutils.bvhtree import BVHTree
    o = objet_texte(texte, police, 0.0, 0.0, 0.0, 1, 0.0, "tache")
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    bvh = BVHTree.FromPolygons([Vector((v.co.x, v.co.y, 0.0)) for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
    bpy.data.meshes.remove(me)
    return bvh

def aplatir_pointes(me, bvh, r, tol=1.06):
    """Le biseau de courbe de Blender fait des pointes aux cuspides des contours superposés des polices script. Tout sommet plus éloigné du texte plein
    que le rayon du biseau (r) est ramené sur le cercle de rayon r : la pointe s'écrase, le reste ne bouge pas. Renvoie le nombre de sommets corrigés."""
    n = 0
    for v in me.vertices:
        p = Vector((v.co.x, v.co.y, 0.0))
        hit = bvh.find_nearest(p)
        if hit[0] is None: continue
        q, d = hit[0], hit[3]
        if d > r * tol:
            nv = q + (p - q) * (r / d); v.co.x, v.co.y = nv.x, nv.y; n += 1
    return n

def vers_maillage(o, mat_face, mat_cote, bvh=None, r=0.0, ep=0.1, angle=40):
    """Courbe extrudée -> maillage. Matière de face pour tout ce qui est au-dessus du plan avant de la tranche (z > ep : cap et chanfrein avant),
    matière de côté pour la tranche (z entre -ep et ep) et le chanfrein arrière. La coupure suit un anneau de sommets régulier (B3D-4 coupait selon
    la normale de chaque triangle : frontière en dents de scie, d'où le pointillé sur les chanfreins)."""
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    nom, loc = o.name, o.location.copy()
    bpy.data.objects.remove(o)
    if bvh is not None: print(f"[titres] pointes écrasées : {aplatir_pointes(me, bvh, r)} sommets", flush=True)
    me.materials.clear(); me.materials.append(mat_face); me.materials.append(mat_cote)
    bm = bmesh.new(); bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    for f in bm.faces:
        c = f.calc_center_median()
        f.material_index = 0 if min(v.co.z for v in f.verts) > ep - 1e-4 else 1
        f.smooth = True
    lim = math.radians(angle)
    for e in bm.edges:
        e.smooth = True
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > lim: e.smooth = False
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(ob); ob.location = loc
    return ob

def limites(o):
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    P = np.array([(o.matrix_world @ v.co)[:] for v in me.vertices]); bpy.data.meshes.remove(me)
    return P.min(0), P.max(0)

# ---------------------------------------------------------------- scène
def boite(sc, nom, loc, cible, taille, force, couleur=(1, 1, 1)):
    l = bpy.data.lights.new(nom, 'AREA'); l.energy = force; l.color = couleur
    l.shape = 'RECTANGLE'; l.size = taille[0]; l.size_y = taille[1]
    o = bpy.data.objects.new(nom, l); sc.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(cible) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False     # la boîte se reflète dans la laque mais n'apparaît pas dans l'image
    return o

def carte_reflet(sc, nom, vise, R, lg, ht, ang, force):
    """Carte émissive qui n'existe que pour les rayons de reflet (Light Path : Is Glossy Ray) : invisible de la caméra, sans ombre, et sans
    éclairage diffus, donc elle ne se voit que comme un reflet net dans la laque. Placée à 5 m dans la direction de réflexion R."""
    import mathutils
    bpy.ops.mesh.primitive_plane_add(size=1, location=vise + R * 5.0)
    o = bpy.context.active_object; o.name = nom; o.scale = (lg, ht, 1)
    q = (-R).to_track_quat('Z', 'Y')   # la normale de la carte (+Z) regarde la cible
    q = q @ mathutils.Quaternion((0, 0, 1), math.radians(ang))
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q
    o.visible_camera = False; o.visible_shadow = False; o.visible_diffuse = False; o.visible_transmission = False; o.visible_volume_scatter = False
    m = bpy.data.materials.new(nom); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    em = nt.nodes.new("ShaderNodeEmission"); lp = nt.nodes.new("ShaderNodeLightPath"); mul = nt.nodes.new("ShaderNodeMath"); mul.operation = 'MULTIPLY'
    sortie = nt.nodes.new("ShaderNodeOutputMaterial")
    em.inputs["Color"].default_value = (0.96, 0.97, 1.0, 1.0)
    mul.inputs[1].default_value = force
    nt.links.new(lp.outputs["Is Glossy Ray"], mul.inputs[0]); nt.links.new(mul.outputs[0], em.inputs["Strength"]); nt.links.new(em.outputs[0], sortie.inputs["Surface"])
    o.data.materials.append(m)
    return o

def scene_neuve(cfg, centre, largeur, hauteur, ppe):
    """Ajoute rendu, monde, caméra et lumières à la scène qui contient déjà la géométrie."""
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    cy = sc.cycles
    cy.device = 'CPU'; cy.samples = ECHANTILLONS; cy.use_adaptive_sampling = False
    cy.seed = 7; cy.use_animated_seed = False
    cy.use_denoising = True
    try: cy.denoiser = 'OPENIMAGEDENOISE'
    except Exception: pass
    cy.max_bounces = 8; cy.glossy_bounces = 5; cy.diffuse_bounces = 2; cy.transmission_bounces = 2
    cy.sample_clamp_indirect = 10.0
    sc.render.film_transparent = True; sc.render.filter_size = 1.2
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '16'
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    sc.render.resolution_percentage = 100
    # monde : éclairage de studio fourni avec Blender (studio.exr, CC0) ; invisible dans l'image (fond transparent), il ne sert qu'aux reflets
    w = bpy.data.worlds.new("monde"); sc.world = w; w.use_nodes = True
    nt = w.node_tree; bg = nt.nodes.get("Background")
    env = nt.nodes.new("ShaderNodeTexEnvironment"); env.image = bpy.data.images.load(HDRI)
    mp = nt.nodes.new("ShaderNodeMapping"); tc = nt.nodes.new("ShaderNodeTexCoord")
    mp.inputs["Rotation"].default_value = (0, 0, math.radians(cfg.get("hdri_rot", 200)))
    nt.links.new(tc.outputs["Generated"], mp.inputs[0]); nt.links.new(mp.outputs[0], env.inputs[0]); nt.links.new(env.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = cfg.get("hdri_force", 0.35)
    # cadre généreux (le recadrage serré se fait après le rendu)
    mg = 0.5
    larg, haut = largeur + 2 * mg, hauteur + 2 * mg
    sc.render.resolution_x = int(round(larg * ppe * SS)); sc.render.resolution_y = int(round(haut * ppe * SS))
    cam = bpy.data.cameras.new("cam"); cam.type = 'ORTHO'; cam.ortho_scale = sc.render.resolution_x / (ppe * SS)
    co = bpy.data.objects.new("cam", cam); sc.collection.objects.link(co); sc.camera = co
    rx, ry = (math.radians(a) for a in cfg["cam"])
    d = Vector((math.sin(ry), -math.sin(rx), math.cos(rx) * math.cos(ry))).normalized()
    cible = Vector((centre[0], centre[1], 0.0))
    co.location = cible + d * 12
    zc = d; xc = Vector((0, 1, 0)).cross(zc).normalized(); yc = zc.cross(xc)
    from mathutils import Matrix
    co.rotation_euler = Matrix(((xc.x, yc.x, zc.x), (xc.y, yc.y, zc.y), (xc.z, yc.z, zc.z))).to_euler()
    # boîtes à lumière : reflets rectangulaires nets qui glissent sur les biseaux
    cx, cy_ = centre
    boite(sc, "cle", (cx - 0.55 * larg, cy_ + 1.8, 3.4), cible, (largeur * 1.0, 2.2), cfg.get("cle", 420))
    boite(sc, "bande", (cx + 0.7 * larg, cy_ + 0.2, 2.6), cible, (0.5, haut * 1.8), cfg.get("bande", 200), (0.92, 0.95, 1.0))
    boite(sc, "contre", (cx, cy_ - 1.9, 2.2), cible, (largeur * 0.8, 0.5), cfg.get("contre", 120), (0.9, 0.85, 1.0))
    # balayages : bandes étroites placées dans la direction de réflexion des faces planes (en caméra orthographique, toutes les faces planes
    # reflètent la même direction) ; chacune dessine sur les faces une bande de reflet nette et oblique, comme le reflet d'une fenêtre sur un vernis
    R = Vector((-d.x, -d.y, d.z)).normalized()
    for k, (dx, dy, lg, ang, force) in enumerate(cfg.get("balayages", [])):
        carte_reflet(sc, f"balayage{k}", Vector((cx + dx, cy_ + dy, 0.0)), R, lg, 4.0, ang, force)
    # soleil étroit : ombre portée franche (réglage `soleil` = (ouverture en degrés, force)) ; absent pour une ombre douce seule
    if cfg.get("soleil"):
        so = bpy.data.lights.new("soleil", 'SUN'); so.energy = cfg["soleil"][1]; so.angle = math.radians(cfg["soleil"][0])
        os_ = bpy.data.objects.new("soleil", so); sc.collection.objects.link(os_)
        os_.rotation_euler = Vector((0.55, -0.6, -0.58)).to_track_quat('-Z', 'Y').to_euler()   # vient d'en haut à gauche, l'ombre tombe en bas à droite
    # plan qui ne reçoit que l'ombre portée (invisible), derrière
    bpy.ops.mesh.primitive_plane_add(size=1, location=(cx, cy_, cfg.get("plan_z", -0.08)))
    pl = bpy.context.active_object; pl.scale = (larg * 3 + 6, haut * 3 + 6, 1); pl.is_shadow_catcher = True
    return sc

# ---------------------------------------------------------------- images (copiées de bubble.py : cadre serré, alpha quantifié, PNG maison, WebP)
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

def recadrer(a, marge=10):
    """Cadre serré sur les pixels nets (alpha > 12 %), avec `marge` pixels : le voile d'ombre très faible, qui s'étale loin, ne compte pas dans le cadre ;
    alpha < 8/255 (3 %, invisible sur fond sombre) mis à zéro (RGB aussi : moins de poids)."""
    al = a[..., 3].copy(); al[al < 8 / 255] = 0
    a = a.copy(); a[..., 3] = al; a[al == 0, :3] = 0
    ys, xs = np.where(al > 0.12)
    h, w = al.shape
    y0, y1, x0, x1 = max(ys.min() - marge, 0), min(ys.max() + 1 + marge, h), max(xs.min() - marge, 0), min(xs.max() + 1 + marge, w)
    if (y1 - y0) % 2: y1 += 1
    if (x1 - x0) % 2: x1 += 1
    return a[y0:y1, x0:x1]

def bornes(a, marge=10):
    """Même cadre que recadrer()."""
    al = a[..., 3].copy(); al[al < 8 / 255] = 0
    ys, xs = np.where(al > 0.12); h, w = al.shape
    y0, y1, x0, x1 = max(ys.min() - marge, 0), min(ys.max() + 1 + marge, h), max(xs.min() - marge, 0), min(xs.max() + 1 + marge, w)
    if (y1 - y0) % 2: y1 += 1
    if (x1 - x0) % 2: x1 += 1
    return y0, y1, x0, x1

def masque_face(sc, objs, tmp):
    """Face plate seule en blanc (triangles du plan avant, au-delà du chanfrein), le reste en noir, sans lumière : sert aux mesures."""
    def plate(v):
        m = bpy.data.materials.new("masque"); m.use_nodes = True
        nt = m.node_tree; nt.nodes.clear()
        em = nt.nodes.new("ShaderNodeEmission"); so = nt.nodes.new("ShaderNodeOutputMaterial")
        em.inputs["Color"].default_value = (v, v, v, 1); nt.links.new(em.outputs[0], so.inputs[0])
        return m
    blanc, noir = plate(1.0), plate(0.0)
    for o in objs:
        me = o.data
        zmax = max(v.co.z for v in me.vertices)
        me.materials.clear(); me.materials.append(blanc); me.materials.append(noir)
        for f in me.polygons: f.material_index = 0 if min(me.vertices[i].co.z for i in f.vertices) > zmax - 2e-3 else 1
    for o in list(sc.collection.objects):
        if o.type == 'MESH' and o not in objs: bpy.data.objects.remove(o)
    sc.world.node_tree.nodes.clear(); sc.cycles.samples = 4; sc.cycles.use_denoising = False
    bpy.ops.render.render(write_still=True)
    return reduire(lire(tmp), SS)

def quantifier_ombre(arr, niv):
    a = arr.copy(); ombre = (a[..., :3].max(axis=2) <= 12) & (a[..., 3] < 255)
    al = a[..., 3].astype(np.float32)
    a[..., 3] = np.where(ombre, np.round(al / 255 * niv) / niv * 255, al).astype(np.uint8)
    a[a[..., 3] == 0, :3] = 0
    return a

def u8(a): return np.clip(np.round(a * 255), 0, 255).astype(np.uint8)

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
    data = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)) \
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

# ---------------------------------------------------------------- construction d'un titre
def construire(cfg, texte, cle_police, ppe=None):
    """Crée la géométrie et les matières dans la scène courante (vide) ; renvoie (objets, centre, largeur, hauteur)."""
    police = police_charger(cle_police); ESPACEMENT[0] = cfg.get("esp", 1.0)
    # bornes d'abord (matière de dégradé sur la largeur du mot) : on construit un objet de mesure
    mesure = objet_texte(texte, police, 0.0, 0.0, 0.0, 1, 0, "mesure")
    mn, mx = limites(mesure); bpy.data.objects.remove(mesure)
    xmin, xmax = float(mn[0]), float(mx[0])
    objs = []
    bvh = tache_plate(texte, police)
    mface = laque("face", COULEURS, 1.0, xmin, xmax, rug=0.05)
    laque("flanc", cfg["flanc_couleurs"], 1.0, xmin, xmax, rug=0.45, vernis=0.0, spec=0.25, emis=cfg.get("flanc_emis", 0.7))   # créée comme en B3D-5
    o = objet_texte(texte, police, cfg["offset"], cfg["ep"], cfg["bord"], cfg["bord_res"], 0.0, "bloc")
    objs.append(vers_maillage(o, mface, laque("cote", cfg["flanc_couleurs"], 1.0, xmin, xmax, rug=0.25, vernis=0.3, spec=0.5, emis=cfg.get("flanc_emis", 0.25)), bvh, max(cfg["bord"] + cfg["offset"], 0.006), cfg["ep"]))
    ys = [limites(o) for o in objs]
    mn = np.min([a for a, b in ys], axis=0); mx = np.max([b for a, b in ys], axis=0)
    return objs, ((mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2), float(mx[0] - mn[0]), float(mx[1] - mn[1])

def main():
    t0 = time.time()
    os.makedirs(SORTIE, exist_ok=True)
    tmp = os.path.join(SORTIE, "_brut.png")
    manif = {"qualite": QUALITE, "hdri": "studio.exr (Blender 5.3, CC0, Poly Haven / Greg Zaal)", "apercu": APERCU, "variantes": []}
    for cle_v, cfg in VARIANTES.items():
        if SEUL_V and cle_v not in SEUL_V: continue
        cle_police = cfg["police"]
        # échelle : « Vue d'ensemble » à ~LARGEUR_CIBLE px à 2x. Mesure sans rendu.
        bpy.ops.wm.read_factory_settings(use_empty=True)
        objs, centre, larg, haut = construire(cfg, TITRES[0][1], cle_police)
        ppe = (LARGEUR_CIBLE if not APERCU else int(os.environ.get("TL_LARGEUR") or 900)) / larg
        ventry = {"id": cle_v, "nom": cfg["nom"], "police": POLICES[cle_police][1], "licence": POLICES[cle_police][2], "ppe": round(ppe, 1), "titres": []}
        for slug, texte in TITRES:
            if SEUL_T and slug not in SEUL_T: continue
            bpy.ops.wm.read_factory_settings(use_empty=True)
            objs, centre, larg, haut = construire(cfg, texte, cle_police)
            print(f"[titres] {cle_v} {slug} geometrie {larg:.2f} x {haut:.2f} em, ppe {ppe:.1f}, {sum(len(o.data.vertices) if o.type=='MESH' else 0 for o in objs)} sommets maillage", flush=True)
            sc = scene_neuve(cfg, centre, larg, haut, ppe)
            print(f"[titres] rendu {sc.render.resolution_x} x {sc.render.resolution_y}", flush=True)
            sc.render.filepath = tmp
            bpy.ops.render.render(write_still=True)
            brut = reduire(lire(tmp), SS)
            masque = masque_face(sc, objs, tmp)
            a = recadrer(brut)
            arr = quantifier_ombre(u8(a), cfg["niv_ombre"]); H, W_ = arr.shape[:2]
            base = os.path.join(SORTIE, f"{cle_v}-{slug}-2x")
            y0, y1, x0, x1 = bornes(brut)
            m8 = u8(masque[y0:y1, x0:x1, 0] * masque[y0:y1, x0:x1, 3])
            png(base + "-masque.png", np.dstack([m8, m8, m8, np.full_like(m8, 255)]))
            e = {"slug": slug, "texte": texte, "w": W_, "h": H, "png": png(base + ".png", arr)}
            if APERCU:      # aperçu à plat sur le fond sombre de l'application, pour la lecture en essai
                import OpenImageIO as oiio
                f = u8(sur_fond(arr.astype(np.float32) / 255)); sp = oiio.ImageSpec(W_, H, 3, "uint8")
                o_ = oiio.ImageOutput.create(base + "-fond.png"); o_.open(base + "-fond.png", sp); o_.write_image(f); o_.close()
            else:
                e["webp"] = {}
                for q in (60, 70, 80):
                    p = base + ".webp" if q == QUALITE else os.path.join(SORTIE, f"{cle_v}-{slug}-2x-q{q}.webp")
                    octets = webp(p, arr, q)
                    e["webp"][str(q)] = {"octets": octets, "psnr": round(psnr(arr.astype(np.float32) / 255, lire(p)), 2)}
            ventry["titres"].append(e)
            print(f"[titres] {cle_v} {slug} {W_}x{H} png {e['png']} o" + (f" webp q80 {e['webp']['80']['octets']} o" if not APERCU else "") + f" ({time.time() - t0:.0f} s)", flush=True)
        manif["variantes"].append(ventry)
    if os.path.exists(tmp): os.remove(tmp)
    chemin = os.path.join(SORTIE, "manifeste.json")
    if SEUL_V and os.path.exists(chemin):      # rendu partiel : on garde les variantes déjà rendues et on remplace seulement celles de cette passe
        with open(chemin, encoding="utf-8") as f: ancien = json.load(f)
        refaites = {v["id"] for v in manif["variantes"]}
        manif["variantes"] = sorted([v for v in ancien["variantes"] if v["id"] not in refaites] + manif["variantes"], key=lambda v: list(VARIANTES).index(v["id"]))
    with open(chemin, "w", encoding="utf-8") as f: json.dump(manif, f, ensure_ascii=False, indent=1)
    print(f"[titres] fini en {time.time() - t0:.0f} s", flush=True)

main()
