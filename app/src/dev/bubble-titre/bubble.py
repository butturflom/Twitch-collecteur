# Prototype B3D-1 : titre « Bubble 3D » rendu dans Blender (prototype isolé et jetable, rien de l'application n'en dépend).
#
# Rend trois titres en lettres gonflées (texte -> maillage fin -> gonflement par distance au contour, lissé), matière « bulle »
# en dégradé Nebula Dream (#7045FF -> #B65CFF -> #F17BD7 de gauche à droite), reflet de boîtes à lumière de studio,
# ombre douce portée sur un plan qui ne reçoit que l'ombre, fond transparent (RGBA), aucune lueur.
#
# Lancer (depuis n'importe où ; sans argument, graine fixe, rejouable à l'identique) :
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --factory-startup --python bubble.py
#
# Sorties dans rendus/ à côté du script (non versionné) : <slug>-2x.webp|png, <slug>-1x.webp|png, et rendus/essais/ (autres qualités WebP),
# plus rendus/manifeste.json (dimensions et poids) lu par construire.mjs.
# Aucune installation : Blender, son Python, numpy et OpenImageIO (fournis avec Blender) suffisent.

import bpy, bmesh, math, os, sys, json, time, struct, zlib, hashlib
import numpy as np
from mathutils import Vector

ICI = os.path.dirname(os.path.abspath(__file__))
SORTIE = os.environ.get("BUBBLE_SORTIE") or os.path.join(ICI, "rendus")   # (l'environnement ne sert qu'aux essais)
SEUL = [s for s in (os.environ.get("BUBBLE_SEUL") or "").split(",") if s]   # essais : ne rendre que ces titres (slugs)

# ---------------------------------------------------------------- réglages
# Police : Inter 900 (woff2) n'est pas lisible par Blender et fontTools/brotli sont absents de la machine ; repli système (voir LISEZMOI.md).
POLICES = [r"C:\Windows\Fonts\seguibl.ttf", r"C:\Windows\Fonts\ariblk.ttf"]
TITRES = [("vue-densemble", "Vue d'ensemble"), ("audiences", "Audiences"), ("par-chaine", "Par cha\u00eene")]
PPE2 = 180          # pixels par em au rendu final 2x : à cette échelle la hauteur des lettres égale celle du titre SVG en Inter 64 px
SS = 2              # sur-échantillonnage : rendu à PPE2*SS puis réduction en boîte (bords alpha propres)
ECHANTILLONS = 96   # échantillons Cycles
PAS = 0.008         # longueur d'arête maximale du maillage plat (em)
HAUTEUR = 2.6       # facteur de hauteur
LISSAGE = 8         # passes de lissage du relief (grain des triangles irréguliers)
EPS = 0.10          # arrondi du bord : z = sqrt(2u + EPS^2) - EPS ; plus EPS est petit, plus le bord est vertical
NIV_OMBRE = 12      # l'alpha de l'ombre portée est quantifié en NIV_OMBRE niveaux (invisible sur fond sombre, ~40 % de poids en moins)
DECALAGE = 0.01     # le contour est élargi de cette valeur (em) : lettres un peu plus grasses, bien « gonflées »
QUALITES = [60, 70, 80, 90]   # essais de qualité WebP
QUALITE = 80              # qualité retenue (voir LISEZMOI.md)
BG = (0x09, 0x09, 0x14)   # fond sombre de l'application, pour mesurer l'erreur d'une compression
COULEURS = ["#7045FF", "#B65CFF", "#F17BD7"]   # Nebula Dream (DESIGN.md §4)

def lin(h):
    """#RRGGBB -> couleur linéaire (Blender)."""
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c) + (1.0,)

# ---------------------------------------------------------------- maillage gonflé
def maillage_plat(texte, police):
    """Texte -> maillage plat régulier : contour rééchantillonné (pas <= PAS), points intérieurs en réseau hexagonal,
    triangulation de Delaunay contrainte (mathutils), triangles hors du texte écartés. Renvoie (bmesh, segments du contour)."""
    from mathutils import geometry
    cu = bpy.data.curves.new("t", 'FONT')
    cu.body = texte; cu.font = police
    for a in ("font_bold", "font_italic", "font_bold_italic"): setattr(cu, a, police)
    cu.size = 1.0; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    cu.extrude = 0.0; cu.fill_mode = 'BOTH'; cu.resolution_u = 20; cu.offset = DECALAGE
    ob = bpy.data.objects.new("t", cu); bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob); bpy.data.curves.remove(cu)
    bm = bmesh.new(); bm.from_mesh(me); bpy.data.meshes.remove(me)
    for v in bm.verts: v.co.z = 0.0
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
    bm.verts.ensure_lookup_table()
    pts = [(v.co.x, v.co.y) for v in bm.verts]
    bord = [(e.verts[0].index, e.verts[1].index) for e in bm.edges if e.is_boundary]
    bm.free()
    # contour : chaque segment est découpé en pièces de longueur <= PAS * 0.9
    arêtes = []
    for i, j in bord:
        (x0, y0), (x1, y1) = pts[i], pts[j]
        n = max(1, math.ceil(math.hypot(x1 - x0, y1 - y0) / (PAS * 0.9)))
        prev = i
        for k in range(1, n):
            pts.append((x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n)); arêtes.append((prev, len(pts) - 1)); prev = len(pts) - 1
        arêtes.append((prev, j))
    P0 = np.array(pts); segs = np.array([[*P0[i], *P0[j]] for i, j in arêtes])
    # points intérieurs : réseau hexagonal, à plus de 0,6 PAS du contour
    x0, y0 = P0.min(0) - PAS; x1, y1 = P0.max(0) + PAS
    ny = int((y1 - y0) / (PAS * 0.866)) + 1; nx = int((x1 - x0) / PAS) + 1
    gy, gx = np.mgrid[0:ny, 0:nx]
    G = np.stack([x0 + (gx + 0.5 * (gy % 2)) * PAS, y0 + gy * PAS * 0.866], axis=-1).reshape(-1, 2)
    G = G[dedans(G, segs)]
    G = G[distance_contour(G, segs) > 0.6 * PAS]
    allp = np.vstack([P0, G])
    vs, es, fs, _, _, _ = geometry.delaunay_2d_cdt([Vector((float(x), float(y))) for x, y in allp], arêtes, [], 0, 1e-7)
    V = np.array([[v.x, v.y] for v in vs]); F = np.array([f for f in fs if len(f) == 3])
    C = V[F].mean(1)
    F = F[dedans(C, segs)]
    bm = bmesh.new()
    bv = {}
    for f in F:
        for i in f:
            if i not in bv: bv[i] = bm.verts.new((V[i][0], V[i][1], 0.0))
    for f in F: bm.faces.new([bv[i] for i in f])
    return bm, segs

def dedans(P, segs, morceau=3000):
    """Test pair/impair (rayon vers +x) : P (N,2) est-il dans le texte (trous compris) ?"""
    ax, ay, bx, by = segs[:, 0], segs[:, 1], segs[:, 2], segs[:, 3]
    r = np.empty(len(P), bool)
    for i in range(0, len(P), morceau):
        px = P[i:i + morceau, 0:1]; py = P[i:i + morceau, 1:2]
        cr = (ay > py) != (by > py)
        xi = ax + (py - ay) * (bx - ax) / np.where(by == ay, 1, by - ay)
        r[i:i + morceau] = ((cr & (px < xi)).sum(1) % 2) == 1
    return r

def distance_contour(P, segs, morceau=1500):
    """Distance de chaque point (N,2) au contour (segments (M,4))."""
    a, b = segs[:, 0:2], segs[:, 2:4]
    ab = b - a; l2 = np.maximum((ab ** 2).sum(1), 1e-18)
    d = np.empty(len(P))
    for i in range(0, len(P), morceau):
        p = P[i:i + morceau][:, None, :]
        t = np.clip(((p - a) * ab).sum(2) / l2, 0, 1)
        q = a + t[..., None] * ab
        d[i:i + morceau] = np.sqrt(((p - q) ** 2).sum(2).min(1))
    return d

def gonfler(bm, segs):
    """Gonflement : on résout l'équation de Poisson (laplacien de u = -1, u = 0 au contour) sur le maillage, avec les poids
    cotangente des éléments finis, par gradient conjugué. Puis z = sqrt(2u + e^2) - e : un dôme lisse, sans arête médiane,
    plus haut là où le trait est épais (comme un ballon), et de pente finie au bord (liseré doux, pas de paroi verticale)."""
    bm.verts.ensure_lookup_table(); bm.verts.index_update()
    P = np.array([v.co[:2] for v in bm.verts], dtype=np.float64); n = len(P)
    F = np.array([[v.index for v in f.verts] for f in bm.faces])
    p = P[F]
    ea, eb, w = [], [], []
    aire = np.zeros(n)
    for c in range(3):
        i, j, k = F[:, c], F[:, (c + 1) % 3], F[:, (c + 2) % 3]
        e1, e2 = p[:, (c + 1) % 3] - p[:, c], p[:, (c + 2) % 3] - p[:, c]
        croix = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0])
        cot = (e1 * e2).sum(1) / np.maximum(croix, 1e-12)
        ea.append(j); eb.append(k); w.append(0.5 * cot)
        aire += np.bincount(i, croix / 2 / 3, n)
    ea, eb, w = np.concatenate(ea), np.concatenate(eb), np.concatenate(w)
    bord = np.zeros(n, bool)
    for e in bm.edges:
        if e.is_boundary: bord[e.verts[0].index] = bord[e.verts[1].index] = True
    libre = ~bord
    def A(u):
        d = w * (u[ea] - u[eb])
        r = np.bincount(ea, d, n) - np.bincount(eb, d, n)
        return np.where(libre, r, 0.0)
    diag = np.bincount(ea, w, n) + np.bincount(eb, w, n)
    diag = np.where(libre & (diag > 1e-9), diag, 1.0)
    b = np.where(libre, aire, 0.0)
    u = np.zeros(n); r = b - A(u); z = r / diag; q = z.copy(); rz = r @ z
    for it in range(4000):
        Aq = A(q); al = rz / (q @ Aq)
        u += al * q; r -= al * Aq
        if np.sqrt(r @ r) < 1e-10 * np.sqrt(b @ b): break
        z = r / diag; rz2 = r @ z; q = z + (rz2 / rz) * q; rz = rz2
    u = np.maximum(u, 0.0)
    h = HAUTEUR * (np.sqrt(2 * u + EPS ** 2) - EPS)
    h[bord] = 0.0
    n_a, n_b = np.concatenate([ea, eb]), np.concatenate([eb, ea])
    deg = np.maximum(np.bincount(n_a, minlength=n), 1)
    for _ in range(LISSAGE):      # quelques passes : efface le grain laissé par les triangles irréguliers
        h = np.where(bord, 0.0, 0.5 * h + 0.5 * np.bincount(n_a, h[n_b], n) / deg)
    for v, zz in zip(bm.verts, h): v.co.z = float(zz)
    print(f"[bubble] gradient conjugue : {it + 1} iterations", flush=True)
    return P, h

# ---------------------------------------------------------------- scène
def boite(sc, nom, loc, cible, taille, force, couleur=(1, 1, 1), forme='RECTANGLE'):
    l = bpy.data.lights.new(nom, 'AREA'); l.energy = force; l.color = couleur
    l.shape = forme; l.size = taille[0]
    if forme == 'RECTANGLE': l.size_y = taille[1]
    o = bpy.data.objects.new(nom, l); sc.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(cible) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False     # la boîte se reflète dans la bulle mais n'apparaît pas dans l'image
    return o

def scene_neuve(largeur_em, hauteur_em, cx, cy):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    cy_ = sc.cycles
    cy_.device = 'CPU'; cy_.samples = ECHANTILLONS; cy_.use_adaptive_sampling = False
    cy_.seed = 7; cy_.use_animated_seed = False
    cy_.use_denoising = True
    try: cy_.denoiser = 'OPENIMAGEDENOISE'
    except Exception: pass
    cy_.max_bounces = 6; cy_.glossy_bounces = 4; cy_.diffuse_bounces = 2
    sc.render.film_transparent = True
    sc.render.filter_size = 1.2
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.image_settings.color_depth = '16'
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    sc.render.resolution_percentage = 100
    # monde : faible dégradé sombre (la bulle reflète surtout les boîtes à lumière)
    w = bpy.data.worlds.new("monde"); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes.get("Background"); bg.inputs[0].default_value = (0.05, 0.045, 0.09, 1); bg.inputs[1].default_value = 1.0
    # cadre : marge à gauche et en haut faible, large à droite et en bas (ombre portée)
    mg, md, mh, mb = 0.10, 0.34, 0.10, 0.44
    larg = largeur_em + mg + md; haut = hauteur_em + mh + mb
    ox, oy = cx - largeur_em / 2 - mg + larg / 2, cy - hauteur_em / 2 - mb + haut / 2
    sc.render.resolution_x = int(round(larg * PPE2 * SS)); sc.render.resolution_y = int(round(haut * PPE2 * SS))
    cam = bpy.data.cameras.new("cam"); cam.type = 'ORTHO'
    cam.ortho_scale = sc.render.resolution_x / (PPE2 * SS)
    co = bpy.data.objects.new("cam", cam); sc.collection.objects.link(co); sc.camera = co
    co.location = (ox, oy, 8); co.rotation_euler = (0, 0, 0)
    # éclairage de studio : grande boîte clé en haut à gauche, appoint rose à droite, contre-jour haut
    cible = (cx, cy, 0.05)
    boite(sc, "cle", (cx - 2.2 * larg / 3, cy + 1.6, 4.2), cible, (3.6, 2.2), 450)
    boite(sc, "appoint", (cx + 2.4 * larg / 3, cy - 1.0, 3.0), cible, (3.0, 1.6), 130, (1.0, 0.82, 0.95))
    boite(sc, "contre", (cx, cy + 2.4, 1.8), cible, (4.5, 0.8), 190, (0.9, 0.9, 1.0))
    # plan qui ne reçoit que l'ombre (invisible), légèrement derrière
    bpy.ops.mesh.primitive_plane_add(size=1, location=(cx, cy, -0.1))
    pl = bpy.context.active_object; pl.scale = (larg * 2 + 4, haut * 2 + 4, 1)
    pl.is_shadow_catcher = True
    return sc

def matiere():
    m = bpy.data.materials.new("bulle"); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes.get("Principled BSDF")
    tc = nt.nodes.new("ShaderNodeTexCoord"); sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    rp = nt.nodes.new("ShaderNodeValToRGB")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0]); nt.links.new(sep.outputs["X"], rp.inputs["Fac"])
    cs = rp.color_ramp.elements
    cs[0].position = 0.0; cs[0].color = lin(COULEURS[0]); cs[1].position = 1.0; cs[1].color = lin(COULEURS[2])
    e = cs.new(0.5); e.color = lin(COULEURS[1])
    nt.links.new(rp.outputs["Color"], b.inputs["Base Color"])
    def reg(nom, v):
        try: b.inputs[nom].default_value = v
        except KeyError: pass
    reg("Roughness", 0.30); reg("Metallic", 0.0); reg("IOR", 1.45)
    reg("Coat Weight", 1.0); reg("Coat Roughness", 0.04)
    reg("Subsurface Weight", 0.25); reg("Subsurface Radius", (0.25, 0.1, 0.2))
    return m

def objet(bm, mat):
    bm.normal_update()
    me = bpy.data.meshes.new("titre"); bm.to_mesh(me)
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.materials.append(mat)
    o = bpy.data.objects.new("titre", me); bpy.context.scene.collection.objects.link(o)
    return o

# ---------------------------------------------------------------- images
def lire(path):
    import OpenImageIO as oiio
    inp = oiio.ImageInput.open(path); a = inp.read_image("float"); inp.close()
    return np.asarray(a, dtype=np.float32)   # (h, w, 4), alpha droit (non prémultiplié)

def reduire(a, k):
    """Réduction en boîte k x k, en alpha prémultiplié."""
    h, w, _ = a.shape; pm = a.copy(); pm[..., :3] *= pm[..., 3:4]
    pm = pm[:h // k * k, :w // k * k].reshape(h // k, k, w // k, k, 4).mean(axis=(1, 3))
    out = pm.copy(); al = np.maximum(pm[..., 3:4], 1e-6)
    out[..., :3] = np.where(pm[..., 3:4] > 0, pm[..., :3] / al, 0)
    return out

def recadrer(a, pair=True):
    """Cadre serré : supprime les bords transparents ; alpha < 8/255 (3 %, invisible sur fond sombre) mis à zéro (RGB aussi : moins de poids)."""
    al = a[..., 3].copy(); al[al < 8 / 255] = 0
    a = a.copy(); a[..., 3] = al; a[al == 0, :3] = 0
    ys, xs = np.where(al > 0)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    if pair:
        if (y1 - y0) % 2: y1 += 1
        if (x1 - x0) % 2: x1 += 1
    return a[y0:y1, x0:x1]

def quantifier_ombre(arr):
    """L'alpha de l'ombre (pixels quasi noirs) est ramené à NIV_OMBRE niveaux : la lettre et ses bords gardent leur alpha exact.
    C'est l'alpha, codé sans perte par WebP, qui pesait les deux tiers du fichier."""
    a = arr.copy(); ombre = (a[..., :3].max(axis=2) <= 12) & (a[..., 3] < 255)
    al = a[..., 3].astype(np.float32)
    a[..., 3] = np.where(ombre, np.round(al / 255 * NIV_OMBRE) / NIV_OMBRE * 255, al).astype(np.uint8)
    a[a[..., 3] == 0, :3] = 0
    return a

def u8(a): return np.clip(np.round(a * 255), 0, 255).astype(np.uint8)

def png(path, arr):
    """PNG RGBA maison (zlib 9, meilleur filtre par ligne), mêmes octets à chaque rejeu."""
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
    """RGBA 0..1 non prémultiplié -> RGB 0..1 posé sur le fond sombre de l'application."""
    bg = np.array(BG, np.float32) / 255
    return a[..., :3] * a[..., 3:4] + bg * (1 - a[..., 3:4])

def psnr(ref, x):
    mse = float(((sur_fond(ref) - sur_fond(x)) ** 2).mean())
    return 99.0 if mse <= 0 else -10 * math.log10(mse)

# ---------------------------------------------------------------- principal
def main():
    t0 = time.time()
    os.makedirs(os.path.join(SORTIE, "essais"), exist_ok=True)
    chemin = next(p for p in POLICES if os.path.exists(p))
    police = bpy.data.fonts.load(chemin)
    manif = {"police": os.path.basename(chemin), "ppe2": PPE2, "qualite": QUALITE, "qualites": QUALITES, "nivOmbre": NIV_OMBRE, "titres": []}
    tmp = os.path.join(SORTIE, "_brut.png")
    for slug, texte in TITRES:
        if SEUL and slug not in SEUL: continue
        bpy.ops.wm.read_factory_settings(use_empty=True)
        police = bpy.data.fonts.load(chemin)
        bm, segs = maillage_plat(texte, police)
        P, h = gonfler(bm, segs)
        xs, ys = P[:, 0], P[:, 1]
        larg, haut = float(xs.max() - xs.min()), float(ys.max() - ys.min())
        cx, cy = float((xs.max() + xs.min()) / 2), float((ys.max() + ys.min()) / 2)
        print(f"[bubble] {slug} : {len(P)} sommets, {larg:.2f} x {haut:.2f} em, hauteur max {h.max():.3f}", flush=True)
        # la scène neuve efface tout : on garde le maillage dans bmesh, qui vit hors de la scène
        sc = scene_neuve(larg, haut, cx, cy)
        o = objet(bm, matiere()); bm.free()
        sc.render.filepath = tmp
        bpy.ops.render.render(write_still=True)
        a = recadrer(reduire(lire(tmp), SS))          # rendu final 2x
        b = recadrer(reduire(a, 2), pair=False)       # 1x : moitié, recadré de nouveau
        entree = {"slug": slug, "texte": texte, "tailles": {}}
        for nom, img in (("2x", a), ("1x", b)):
            arr = quantifier_ombre(u8(img)); H, W = arr.shape[:2]
            e = {"w": W, "h": H, "png": png(os.path.join(SORTIE, f"{slug}-{nom}.png"), arr), "webp": {}}
            ref = arr.astype(np.float32) / 255
            for q in QUALITES:
                p = os.path.join(SORTIE, f"{slug}-{nom}.webp" if q == QUALITE else os.path.join("essais", f"{slug}-{nom}-q{q}.webp"))
                octets = webp(p, arr, q)
                e["webp"][str(q)] = {"octets": octets, "psnr": round(psnr(ref, lire(p)), 2)}
            entree["tailles"][nom] = e
            print(f"[bubble] {slug}-{nom} {W}x{H} png {e['png']} o, webp " + ", ".join(f"q{q}={v['octets']} o ({v['psnr']} dB)" for q, v in e["webp"].items()), flush=True)
        manif["titres"].append(entree)
    if os.path.exists(tmp): os.remove(tmp)
    with open(os.path.join(SORTIE, "manifeste.json"), "w", encoding="utf-8") as f: json.dump(manif, f, ensure_ascii=False, indent=1)
    print(f"[bubble] fini en {time.time() - t0:.0f} s", flush=True)

main()
