# Prototype R5 : planètes low-poly pré-rendues (prototype isolé et jetable, rien de l'application n'en dépend).
#
# Rendu des modèles NEUTRES (gris, fond transparent) de trois pistes de style, A, B et C. La couleur de la chaîne est posée
# plus tard, une seule fois par (modèle, couleur), dans le navigateur (gabarit.html). Formes et reliefs ne portent aucune
# donnée : ils ne servent qu'à varier.
#
# Lancer (depuis n'importe où ; graines fixes, donc rejouable à l'identique) :
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --factory-startup --python planetes.py
#
# Chaque image est un PNG de RES px. Deux rendus par modèle :
#   1. « lumière » : toutes les matières en gris clair, éclairées (clé en haut à gauche, appoint derrière à droite) ;
#   2. « masque »  : émission pure, une couleur par matière (0 = sol de base, 1 = seconde matière, 2 = matière vive).
# Ils sont fusionnés en un seul PNG : R = lumière, G = seconde matière, B = matière vive, A = couverture.
# Un modèle à une seule matière (piste A) est écrit en gris + alpha (plus léger) : manifeste « packed: false ».
# Le manifeste (rendus/manifeste.json) donne pour chaque image sa demi-largeur de cadre en rayons de la planète (« half »),
# pour que le navigateur dessine toutes les planètes au même rayon, anneaux compris.

import bpy, bmesh, math, os, random, struct, sys, zlib, json, tempfile
import numpy as np
from mathutils import Vector, noise

ICI = os.path.dirname(os.path.abspath(__file__))
SORTIE = os.path.join(ICI, "rendus")
RES = 160      # taille finale (px) ; couvre 80 px de diamètre en densité 2 sur la Carte
SS = 3         # sur-échantillonnage (rendu à RES*SS puis réduction en boîte : bords propres)
TMP = tempfile.mkdtemp(prefix="planetes_")

# ---------------------------------------------------------------- outils
def bruit(p, seed, scale=1.0, octaves=3):
    """Bruit fractal déterministe (Perlin d'origine) : la graine décale l'espace."""
    off = Vector(((seed * 12.9898) % 97.0, (seed * 78.233) % 89.0, (seed * 37.719) % 83.0))
    v, a, f, tot = 0.0, 1.0, 1.0, 0.0
    for _ in range(octaves):
        v += a * noise.noise((p * scale * f) + off * f, noise_basis='PERLIN_ORIGINAL')
        tot += a; a *= 0.5; f *= 2.0
    return v / tot

def icosphere(sub):
    bm = bmesh.new()
    try:
        bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0)
    except TypeError:
        bmesh.ops.create_icosphere(bm, subdivisions=sub, diameter=1.0)
    return bm

def anneau(bm, rin, rout, tilt_deg, rot_deg, n, rng, mat, ep=0.035):
    """Anneau à facettes (segments un peu irréguliers), incliné vers la caméra."""
    tilt, rot = math.radians(tilt_deg), math.radians(rot_deg)
    def tr(x, y, z):
        # rotation autour de X (inclinaison) puis autour de Y (pente dans l'image)
        y2, z2 = y * math.cos(tilt) - z * math.sin(tilt), y * math.sin(tilt) + z * math.cos(tilt)
        x3, z3 = x * math.cos(rot) + z2 * math.sin(rot), -x * math.sin(rot) + z2 * math.cos(rot)
        return Vector((x3, y2, z3))
    rings = []
    for k in range(n):
        a = 2 * math.pi * k / n
        ri, ro = rin * (1 + (rng.random() - .5) * .06), rout * (1 + (rng.random() - .5) * .08)
        rings.append([bm.verts.new(tr(math.cos(a) * r, math.sin(a) * r, h)) for r, h in ((ri, ep), (ro, ep), (ro, -ep), (ri, -ep))])
    for k in range(n):
        A, B = rings[k], rings[(k + 1) % n]
        for j in range(4):
            f = bm.faces.new((A[j], A[(j + 1) % 4], B[(j + 1) % 4], B[j]))
            f.material_index = mat

# ---------------------------------------------------------------- formes (graines fixes)
def forme_facettes(o):
    """Piste A : sphère à grandes facettes, une seule matière, relief doux à fort."""
    bm = icosphere(o.get("sub", 2))
    s = o["seed"]
    for v in bm.verts:
        d = v.co.normalized()
        r = 1 + o.get("amp", .08) * bruit(d, s, o.get("scale", 1.6))
        for (cx, cy, cz, rr, dp) in o.get("craters", []):
            c = Vector((cx, cy, cz)).normalized(); t = (d - c).length
            if t < rr: r -= dp * (1 - (t / rr) ** 2)
        d2 = Vector((d.x, d.y, d.z * o.get("squash", 1.0)))
        v.co = d2 * r
    if o.get("ring"): anneau(bm, *o["ring"], rng=random.Random(s), mat=0)
    return bm

def forme_terrasses(o):
    """Piste B (« low 2 ») : mer basse à facettes et terres en paliers (seconde matière), calottes ou bandes selon le mode."""
    bm = icosphere(o.get("sub", 3))
    s, mode, steps = o["seed"], o.get("mode", "noise"), o.get("steps", [0.0, .05, .09])
    lvl = {}
    for v in bm.verts:
        d = v.co.normalized()
        if mode == "noise": h = bruit(d, s, o.get("scale", 1.4), 4) - o.get("thr", 0.0)
        elif mode == "caps": h = abs(d.z) - o.get("thr", .55) + .25 * bruit(d, s, 2.2)
        elif mode == "bands": h = math.sin(d.z * o.get("freq", 7.0) + 1.6 * bruit(d, s, 1.3)) - o.get("thr", .2)
        elif mode == "craters":
            h = .15 + .2 * bruit(d, s, 2.0)
            for (cx, cy, cz, rr) in o["craters"]:
                c = Vector((cx, cy, cz)).normalized(); t = (d - c).length
                if t < rr: h -= .5 * (1 - t / rr)
                elif t < rr * 1.25: h += .12
        n = 0
        for k, th in enumerate(o.get("thr_steps", [0.0, .16])):
            if h > th: n = k + 1
        lvl[v] = n
        v.co = d * (1 + steps[n] + .012 * bruit(d, s + 7, 6.0))
    for f in bm.faces:
        f.material_index = 1 if sum(lvl[v] for v in f.verts) / len(f.verts) >= .5 else 0
    if o.get("ring"): anneau(bm, *o["ring"], rng=random.Random(s), mat=1)
    return bm

def forme_eclats(o):
    """Piste C (rocher « lave ») : plaques de roche à des hauteurs différentes (cellules de Voronoï sur la sphère),
    séparées par des failles en matière vive. Quelques plaques prennent la seconde matière."""
    bm = icosphere(o.get("sub", 4))   # subdivision 4 : failles d'une facette de large, donc fines
    s, rng = o["seed"], random.Random(o["seed"])
    K = o.get("plates", 14)
    graines = [Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized() for _ in range(K)]
    haut = [o.get("amp", .12) * rng.random() for _ in range(K)]
    mat = [1 if rng.random() < o.get("p2", .3) else 0 for _ in range(K)]
    plaque = {}
    for v in bm.verts:
        d = v.co.normalized()
        k = max(range(K), key=lambda i: d.dot(graines[i]))
        plaque[v] = k
        v.co = d * (1 + haut[k] + .025 * bruit(d, s, 5.0, 2))
    for f in bm.faces:
        ks = {plaque[v] for v in f.verts}
        f.material_index = 2 if len(ks) > 1 else mat[next(iter(ks))]
    # les failles s'enfoncent : elles se lisent comme des fentes lumineuses entre les plaques
    for v in set(v for f in bm.faces if f.material_index == 2 for v in f.verts):
        v.co = v.co.normalized() * (v.co.length - o.get("sink", .03))
    if o.get("ring"): anneau(bm, *o["ring"], rng=random.Random(s), mat=1)
    return bm

def forme_blocs(o):
    """Jeu : planète « en blocs » (cube arrondi aux faces en gradins), aucune référence à un jeu réel."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=o.get("cuts", 3), use_grid_fill=True)
    s, rng = o["seed"], random.Random(o["seed"])
    for v in bm.verts:
        d = v.co.normalized()
        v.co = (v.co * (1 - o.get("round", .55)) + d * 1.25 * o.get("round", .55)) * .82
    bmesh.ops.split_edges(bm, edges=bm.edges[:])
    for f in bm.faces:
        c = f.calc_center_median(); n = f.normal
        up = .08 * rng.choice([0, 0, 1, 2])
        for v in f.verts: v.co += n * up
        f.material_index = 1 if up > 0 else 0
    return bm

def forme_polyedre(o):
    """Jeu : polyèdre taillé (20 faces) entouré d'un anneau d'éclats."""
    bm = icosphere(o.get("sub", 0))
    for v in bm.verts: v.co *= 1.04
    for i, f in enumerate(bm.faces): f.material_index = 1 if i % 3 == 0 else 0
    if o.get("ring"): anneau(bm, *o["ring"], rng=random.Random(o["seed"]), mat=2)
    return bm

FORMES = dict(facettes=forme_facettes, terrasses=forme_terrasses, eclats=forme_eclats, blocs=forme_blocs, polyedre=forme_polyedre)

# Pistes : 6 formes de chaîne, la planète Twitch et 2 jeux. « half » : demi-cadre en rayons de planète.
# anneau : (rayon intérieur, rayon extérieur, inclinaison, pente dans l'image, segments)
PISTES = {
  "A": dict(nom="Facettes", desc="Sphère à grandes facettes, une seule matière ; relief et facettes seulement.", modeles=[
    dict(id="c1", forme="facettes", sub=2, amp=.06, seed=11),
    dict(id="c2", forme="facettes", sub=2, amp=.16, scale=2.2, seed=12),
    dict(id="c3", forme="facettes", sub=2, amp=.05, squash=.86, seed=13, ring=(1.3, 1.56, 19, -16, 28)),
    dict(id="c4", forme="facettes", sub=1, amp=.10, seed=14),
    dict(id="c5", forme="facettes", sub=2, amp=.05, seed=15, craters=[(-.4, -.7, .5, .45, .14), (.5, -.6, -.3, .35, .12), (.1, -.9, -.6, .3, .1)]),
    dict(id="c6", forme="facettes", sub=3, amp=.12, scale=1.2, seed=16),
    dict(id="tw", forme="facettes", sub=3, amp=.07, scale=1.4, seed=17, role="twitch"),
    dict(id="j1", forme="blocs", seed=18, role="jeu"),
    dict(id="j2", forme="polyedre", seed=19, role="jeu", ring=(1.32, 1.56, 22, 14, 22)),
  ]),
  "B": dict(nom="Terrasses", desc="Mer basse et terres en paliers, deux tons de la couleur de la chaîne (proche de la référence).", modeles=[
    dict(id="c1", forme="terrasses", seed=21, thr=.02),
    dict(id="c2", forme="terrasses", seed=22, thr=.12, scale=2.4),
    dict(id="c3", forme="terrasses", seed=23, mode="caps", thr=.5),
    dict(id="c4", forme="terrasses", seed=24, mode="bands", freq=6.0, thr=.25, steps=[0, .04, .07]),
    dict(id="c5", forme="terrasses", seed=25, mode="craters", craters=[(-.5, -.7, .4, .42), (.55, -.6, -.35, .34), (0, -.8, -.75, .3), (.2, .9, .2, .4)]),
    dict(id="c6", forme="terrasses", seed=26, thr=-.05, scale=1.1, ring=(1.3, 1.56, 19, -16, 30)),
    dict(id="tw", forme="terrasses", seed=27, thr=-.02, scale=1.6, role="twitch", thr_steps=[0.0, .14]),
    dict(id="j1", forme="blocs", seed=28, role="jeu", cuts=4),
    dict(id="j2", forme="polyedre", seed=29, role="jeu", sub=1, ring=(1.32, 1.56, 22, 14, 22)),
  ]),
  "C": dict(nom="Éclats", desc="Plaques de roche sombre séparées par des failles vives à la couleur de la chaîne ; plus dramatique, plus chargé.", modeles=[
    dict(id="c1", forme="eclats", seed=31, plates=12),
    dict(id="c2", forme="eclats", seed=32, plates=9, amp=.2),
    dict(id="c3", forme="eclats", seed=33, plates=16, amp=.08, ring=(1.3, 1.56, 19, -16, 26)),
    dict(id="c4", forme="eclats", seed=34, sub=3, plates=7, amp=.14, p2=.45),
    dict(id="c5", forme="eclats", seed=35, plates=22, amp=.1, p2=.15),
    dict(id="c6", forme="eclats", seed=36, sub=4, plates=26, amp=.09, sink=.02),
    dict(id="tw", forme="eclats", seed=37, plates=15, amp=.1, role="twitch"),
    dict(id="j1", forme="blocs", seed=38, role="jeu"),
    dict(id="j2", forme="polyedre", seed=39, role="jeu", ring=(1.32, 1.56, 22, 14, 22)),
  ]),
}

# ---------------------------------------------------------------- scène
def scene_neuve():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    sc.render.resolution_x = sc.render.resolution_y = RES * SS
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    try: sc.eevee.taa_render_samples = 16
    except Exception: pass
    for vt in ('Standard', 'AgX', 'Filmic'):
        try: sc.view_settings.view_transform = vt; break
        except Exception: continue
    sc.view_settings.look = 'None'
    w = bpy.data.worlds.new("monde"); sc.world = w
    bg = w.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = .22
    cam = bpy.data.cameras.new("cam"); cam.type = 'ORTHO'
    co = bpy.data.objects.new("cam", cam); sc.collection.objects.link(co); sc.camera = co
    co.location = (0, -10, 0); co.rotation_euler = (math.radians(90), 0, 0)
    def soleil(nom, direction, force, angle):
        l = bpy.data.lights.new(nom, 'SUN'); l.energy = force; l.angle = math.radians(angle)
        o = bpy.data.objects.new(nom, l); sc.collection.objects.link(o)
        o.rotation_euler = Vector(direction).to_track_quat('-Z', 'Y').to_euler()
    soleil("cle", (1.0, 1.1, -0.9), 4.2, 3)      # lumière venue d'en haut à gauche, devant
    soleil("appoint", (-1.0, -0.4, 0.25), 1.1, 10)  # contre-jour faible de droite : le bord garde ses facettes
    return sc, cam

def materiaux():
    lum, msk = [], []
    for i, col in enumerate([(0, 0, 0), (0, 1, 0), (0, 0, 1)]):
        m = bpy.data.materials.new(f"lum{i}")
        nt = m.node_tree; b = nt.nodes.get("Principled BSDF")
        att = nt.nodes.new("ShaderNodeAttribute"); att.attribute_name = "jit"
        mul = nt.nodes.new("ShaderNodeMath"); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = .82
        nt.links.new(att.outputs["Fac"], mul.inputs[0])
        nt.links.new(mul.outputs[0], b.inputs["Base Color"])
        b.inputs["Roughness"].default_value = .62
        try: b.inputs["Specular IOR Level"].default_value = .35
        except Exception: pass
        lum.append(m)
        e = bpy.data.materials.new(f"msk{i}")
        nt = e.node_tree; nt.nodes.clear()
        em = nt.nodes.new("ShaderNodeEmission"); em.inputs[0].default_value = (*col, 1); em.inputs[1].default_value = 1
        out = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(em.outputs[0], out.inputs["Surface"])
        msk.append(e)
    return lum, msk

def objet(bm, seed):
    bm.normal_update()
    me = bpy.data.meshes.new("planete"); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = False
    # légère variation de teinte par facette (comme la référence) : 0.88 à 1
    rng = random.Random(seed * 7 + 1)
    attr = me.attributes.new("jit", 'FLOAT', 'FACE')
    attr.data.foreach_set("value", [0.88 + 0.12 * rng.random() for _ in me.polygons])
    o = bpy.data.objects.new("planete", me); bpy.context.scene.collection.objects.link(o)
    return o

def rendu(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(path)
    a = np.empty(len(im.pixels), dtype=np.float32); im.pixels.foreach_get(a)
    w, h = im.size; bpy.data.images.remove(im)
    return a.reshape(h, w, 4)[::-1]  # Blender : origine en bas

def reduire(a):
    """Réduction en boîte SS×SS, en alpha prémultiplié."""
    h, w, _ = a.shape; pm = a.copy(); pm[..., :3] *= pm[..., 3:4]
    pm = pm.reshape(h // SS, SS, w // SS, SS, 4).mean(axis=(1, 3))
    out = pm.copy(); al = np.maximum(pm[..., 3:4], 1e-6); out[..., :3] = np.where(pm[..., 3:4] > 0, pm[..., :3] / al, 0)
    return out

# ---------------------------------------------------------------- PNG maison (zlib 9, meilleur filtre par ligne)
def png(path, arr):
    """arr : uint8 (h, w, c), c = 2 (gris + alpha) ou 4 (RGBA)."""
    h, w, c = arr.shape; ct = {2: 4, 4: 6}[c]; bpp = c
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
    data = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, ct, 0, 0, 0)) \
        + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")
    with open(path, "wb") as f: f.write(data)
    return len(data)

# ---------------------------------------------------------------- passe UV (photo collée sur la planète, piste B)
def passe_uv(o, pid, m):
    """Troisième rendu, pour les formes de chaîne de la piste B : chaque pixel dit où lire la photo.
    R, G = (u, v) : projection orthographique de la DIRECTION du point de la surface (x et z de la normale radiale).
    Un palier surélevé se voit plus loin du centre qu'il ne lit la photo : la photo « suit » le relief, en marches.
    B = 1 sur la planète, 0 sur l'anneau (l'anneau ne reçoit pas de photo). A = couverture.
    Rendu en émission, transformation de vue « Raw » : les valeurs sont écrites telles quelles."""
    me = o.data
    attr = me.color_attributes.new("uvp", 'FLOAT_COLOR', 'POINT')
    vals = []
    for v in me.vertices:
        n = v.co.normalized(); anneau_ = v.co.length > 1.22
        vals += [0.0, 0.0, 0.0, 1.0] if anneau_ else [.5 + n.x * .5, .5 + n.z * .5, 1.0, 1.0]
    attr.data.foreach_set("color", vals)
    mat = bpy.data.materials.new("uv"); nt = mat.node_tree; nt.nodes.clear()
    at = nt.nodes.new("ShaderNodeAttribute"); at.attribute_name = "uvp"
    em = nt.nodes.new("ShaderNodeEmission"); em.inputs[1].default_value = 1
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(at.outputs["Color"], em.inputs[0]); nt.links.new(em.outputs[0], out.inputs["Surface"])
    for i in range(len(me.materials)): me.materials[i] = mat
    vs = bpy.context.scene.view_settings; avant = vs.view_transform
    try: vs.view_transform = 'Raw'; brut = True
    except Exception: brut = False
    U = reduire(rendu(os.path.join(TMP, "u.png")))
    vs.view_transform = avant
    if not brut:  # repli : la vue a encodé en sRGB, on revient au linéaire
        c = U[..., :3]; U[..., :3] = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    q = lambda x: np.clip(np.round(x * 255), 0, 255).astype(np.uint8)
    nom = f"{pid}-{m['id']}-uv.png"
    taille = png(os.path.join(SORTIE, nom), np.stack([q(U[..., 0]), q(U[..., 1]), q(U[..., 2]), q(U[..., 3])], axis=2))
    print(f"[planetes] {nom} {taille} o (vue brute : {brut})", flush=True)
    return nom, taille

# ---------------------------------------------------------------- principal
def main():
    os.makedirs(SORTIE, exist_ok=True)
    manif = {"res": RES, "pistes": {}}
    for pid, piste in PISTES.items():
        entrees = []
        for m in piste["modeles"]:
            sc, cam = scene_neuve()
            lum, msk = materiaux()
            bm = FORMES[m["forme"]](m)
            o = objet(bm, m["seed"])
            # cadre : la planète garde toujours le même rayon (1) ; un anneau élargit le cadre
            half = 1.62 if m.get("ring") else 1.2
            cam.ortho_scale = 2 * half
            for i in range(3): o.data.materials.append(lum[i])
            L = reduire(rendu(os.path.join(TMP, "l.png")))
            for i in range(3): o.data.materials[i] = msk[i]
            M = reduire(rendu(os.path.join(TMP, "m.png")))
            lumi = L[..., :3].mean(axis=2)
            alpha = L[..., 3]
            packed = bool((M[..., 1] > .02).any() or (M[..., 2] > .02).any())
            q = lambda x: np.clip(np.round(x * 255), 0, 255).astype(np.uint8)
            if packed: arr = np.stack([q(lumi), q(M[..., 1]), q(M[..., 2]), q(alpha)], axis=2)
            else: arr = np.stack([q(lumi), q(alpha)], axis=2)
            nom = f"{pid}-{m['id']}.png"
            taille = png(os.path.join(SORTIE, nom), arr)
            e = dict(id=m["id"], fichier=nom, half=half, packed=packed, role=m.get("role", "chaine"), forme=m["forme"], octets=taille)
            if pid == "B" and m.get("role", "chaine") == "chaine":
                e["uv"], e["octets_uv"] = passe_uv(o, pid, m)
            entrees.append(e)
            print(f"[planetes] {nom} {taille} o packed={packed}", flush=True)
        manif["pistes"][pid] = dict(nom=piste["nom"], desc=piste["desc"], modeles=entrees)
    with open(os.path.join(SORTIE, "manifeste.json"), "w", encoding="utf-8") as f:
        json.dump(manif, f, ensure_ascii=False, indent=1)
    print("[planetes] fini", flush=True)

main()
