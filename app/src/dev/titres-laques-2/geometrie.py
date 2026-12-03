# B3D-6 : géométrie des titres « C1+ ». Le mot est construit comme UNE seule forme : union exacte des contours des lettres (soudure franche des liaisons du
# script, une seule tranche commune, aucun biseau interne), puis un solide à champ de distance (chanfrein étroit en quart de cercle, sans les pointes ni les
# croisements du biseau de courbe de Blender). Unités : em de la police ; y = 0 est la ligne de base ; la ligne 0 des grilles numpy est en BAS.
import bpy, math
import numpy as np
from mathutils import Vector, geometry

# ---------------------------------------------------------------- contours des lettres
def _splines(texte, police, interlettre=1.0):
    cu = bpy.data.curves.new("mesure", 'FONT')
    cu.body = texte; cu.font = police
    for a in ("font_bold", "font_italic", "font_bold_italic"): setattr(cu, a, police)
    cu.size = 1.0; cu.align_x = 'LEFT'; cu.align_y = 'TOP_BASELINE'; cu.space_character = interlettre
    o = bpy.data.objects.new("mesure", cu); bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    c = o.to_curve(bpy.context.evaluated_depsgraph_get())
    res = [[(Vector(p.co[:2]), Vector(p.handle_left[:2]), Vector(p.handle_right[:2])) for p in s.bezier_points] for s in c.splines]
    o.to_curve_clear(); bpy.data.objects.remove(o); bpy.data.curves.remove(cu)
    return res

def _echantillonner(spline, pas=0.006):
    pts = []
    n = len(spline)
    for i in range(n):
        p0, _, h0 = spline[i]; p1, h1, _ = spline[(i + 1) % n]
        lg = (h0 - p0).length + (h1 - h0).length + (p1 - h1).length
        k = max(2, int(lg / pas) + 1)
        t = np.arange(k) / k
        u = 1 - t
        c = np.array([p0[:], h0[:], h1[:], p1[:]], float)
        pts.append((u ** 3)[:, None] * c[0] + (3 * u * u * t)[:, None] * c[1] + (3 * u * t * t)[:, None] * c[2] + (t ** 3)[:, None] * c[3])
    return np.vstack(pts)

def lettres(texte, police, interlettre=1.0, paires=None, espace=0.0):
    """Liste des lettres visibles : (caractère, [contours]). Les positions viennent de la mise en page de Blender (crénage de la police compris) ;
    `paires` {"ns": 0.01} écarte (em) les deux lettres d'une paire (et tout ce qui suit) ; `espace` s'ajoute à chaque blanc."""
    complet = _splines(texte, police, interlettre)
    i, res, decal, prec = 0, [], 0.0, None
    for ch in texte:
        if ch == " ":
            decal += espace; prec = None; continue
        n = len(_splines(ch, police))
        assert n > 0, f"caractère sans contour : {ch!r}"
        if prec is not None and paires: decal += paires.get(prec + ch, 0.0)
        res.append((ch, [_echantillonner(s) + (decal, 0.0) for s in complet[i:i + n]]))
        i += n; prec = ch
    assert i == len(complet), f"contours non attribués ({i} sur {len(complet)}) pour {texte!r}"
    return res

# ---------------------------------------------------------------- grilles : intérieur, distance, contours
class Grille:
    def __init__(self, x0, y0, x1, y1, g):
        self.g = g; self.x0 = x0; self.y0 = y0
        self.w = int(math.ceil((x1 - x0) * g)) + 1; self.h = int(math.ceil((y1 - y0) * g)) + 1
    def xs(self): return self.x0 + np.arange(self.w) / self.g
    def ys(self): return self.y0 + np.arange(self.h) / self.g
    def lire(self, champ, p):
        """Lecture bilinéaire du champ aux points p (n, 2) en em."""
        fx = np.clip((p[:, 0] - self.x0) * self.g, 0, self.w - 1.001); fy = np.clip((p[:, 1] - self.y0) * self.g, 0, self.h - 1.001)
        ix, iy = fx.astype(int), fy.astype(int); tx, ty = fx - ix, fy - iy
        return (champ[iy, ix] * (1 - tx) * (1 - ty) + champ[iy, ix + 1] * tx * (1 - ty) + champ[iy + 1, ix] * (1 - tx) * ty + champ[iy + 1, ix + 1] * tx * ty)

def interieur(gr, contours):
    """Remplissage « non nul » des contours d'UNE lettre (les contours superposés des polices script restent pleins)."""
    d = np.zeros((gr.h, gr.w + 1), np.int32)
    ys = gr.ys()
    for c in contours:
        a = c; b = np.roll(c, -1, axis=0)
        for (xa, ya), (xb, yb) in zip(a, b):
            if ya == yb: continue
            lo, hi = (ya, yb) if ya < yb else (yb, ya)
            i0 = np.searchsorted(ys, lo, 'left'); i1 = np.searchsorted(ys, hi, 'left')
            if i1 <= i0: continue
            x = xa + (xb - xa) * (ys[i0:i1] - ya) / (yb - ya)
            col = np.clip(np.ceil((x - gr.x0) * gr.g).astype(int), 0, gr.w)
            np.add.at(d, (np.arange(i0, i1), col), 1 if yb > ya else -1)
    return np.cumsum(d, axis=1)[:, :gr.w] != 0

def distance(gr, contours, portee):
    """Distance exacte (em) de chaque point de la grille aux segments des contours, plafonnée à `portee`."""
    D = np.full((gr.h, gr.w), portee, np.float64)
    xs, ys = gr.xs(), gr.ys()
    for c in contours:
        b = np.roll(c, -1, axis=0)
        for (ax, ay), (bx, by) in zip(c, b):
            j0 = np.searchsorted(xs, min(ax, bx) - portee); j1 = np.searchsorted(xs, max(ax, bx) + portee)
            i0 = np.searchsorted(ys, min(ay, by) - portee); i1 = np.searchsorted(ys, max(ay, by) + portee)
            if i1 <= i0 or j1 <= j0: continue
            px = xs[j0:j1][None, :] - ax; py = ys[i0:i1][:, None] - ay
            ux, uy = bx - ax, by - ay; l2 = ux * ux + uy * uy
            t = np.clip((px * ux + py * uy) / l2, 0, 1) if l2 > 0 else 0.0
            dx = px - t * ux; dy = py - t * uy
            np.minimum(D[i0:i1, j0:j1], np.sqrt(dx * dx + dy * dy), out=D[i0:i1, j0:j1])
    return D

def isolignes(gr, champ, niveau, pas=0.0065, mini=0.012):
    """Carrés marcheurs : boucles fermées du niveau donné, rééchantillonnées à `pas` (em). L'intérieur (champ > niveau) est à gauche du sens de parcours."""
    v = champ - niveau
    v = np.where(v == 0, 1e-12, v)
    v[0, :] = v[-1, :] = -1; v[:, 0] = v[:, -1] = -1
    s = v > 0
    cas = s[:-1, :-1] * 1 + s[:-1, 1:] * 2 + s[1:, 1:] * 4 + s[1:, :-1] * 8      # bas-gauche, bas-droite, haut-droite, haut-gauche
    ii, jj = np.nonzero((cas > 0) & (cas < 15))
    W = gr.w
    # arêtes de la cellule : 0 bas, 1 droite, 2 haut, 3 gauche
    table = {1: [(0, 3)], 2: [(1, 0)], 3: [(1, 3)], 4: [(2, 1)], 6: [(2, 0)], 7: [(2, 3)], 8: [(3, 2)], 9: [(0, 2)], 11: [(1, 2)], 12: [(3, 1)], 13: [(0, 1)], 14: [(3, 0)]}
    suivant = {}
    for i, j in zip(ii.tolist(), jj.tolist()):
        k = int(cas[i, j])
        if k in (5, 10):
            centre = (v[i, j] + v[i, j + 1] + v[i + 1, j] + v[i + 1, j + 1]) > 0
            if k == 5: segs = [(0, 1), (2, 3)] if centre else [(0, 3), (2, 1)]
            else: segs = [(3, 0), (1, 2)] if centre else [(1, 0), (3, 2)]
        else: segs = table[k]
        ids = (2 * (i * W + j), 2 * (i * W + j + 1) + 1, 2 * ((i + 1) * W + j), 2 * (i * W + j) + 1)
        for a, b in segs: suivant[ids[a]] = ids[b]
    def point(e):
        n, vertical = e >> 1, e & 1
        i, j = divmod(n, W)
        a = v[i, j]; b = v[i + 1, j] if vertical else v[i, j + 1]
        t = a / (a - b)
        return (gr.x0 + (j + (0 if vertical else t)) / gr.g, gr.y0 + (i + (t if vertical else 0)) / gr.g)
    boucles, vus = [], set()
    for dep in list(suivant):
        if dep in vus: continue
        e, pts = dep, []
        while e not in vus and e in suivant:
            vus.add(e); pts.append(point(e)); e = suivant[e]
        if len(pts) < 4: continue
        p = np.array(pts)
        q = np.vstack([p, p[:1]])
        l = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(q, axis=0).T))])
        if l[-1] < mini: continue
        n = max(6, int(round(l[-1] / pas)))
        t = np.linspace(0, l[-1], n, endpoint=False)
        r = np.stack([np.interp(t, l, q[:, 0]), np.interp(t, l, q[:, 1])], axis=1)
        r = 0.25 * np.roll(r, 1, axis=0) + 0.5 * r + 0.25 * np.roll(r, -1, axis=0)
        boucles.append(r)
    return boucles

def forme(liste, g, decalage=0.0, soudure=0.008, portee=0.16):
    """Union des lettres -> (grille, distance signée exacte (positive dedans), boucles du contour).
    `decalage` > 0 amincit le trait (em) ; `soudure` : les fentes plus étroites que 2 x soudure sont fermées et les angles rentrants adoucis."""
    tous = np.vstack([c for _, cs in liste for c in cs])
    mg = portee + 0.06
    gr = Grille(tous[:, 0].min() - mg, tous[:, 1].min() - mg, tous[:, 0].max() + mg, tous[:, 1].max() + mg, g)
    court = soudure + abs(decalage) + 0.012
    phi = np.full((gr.h, gr.w), -court)
    for _, cs in liste:
        dedans = interieur(gr, cs); d = distance(gr, cs, court)
        np.maximum(phi, np.where(dedans, d, -d), out=phi)
    def signee(masque_champ, niveau, p):
        boucles = isolignes(gr, masque_champ, niveau)
        d = distance(gr, boucles, p)
        return np.where(masque_champ > niveau, d, -d), boucles
    phi, _ = signee(phi, 0.0, soudure + abs(decalage) + 0.012)
    gonfle, _ = signee(phi, -soudure, soudure + abs(decalage) + 0.012)          # fermeture : dilatation de `soudure`...
    final, boucles = signee(gonfle, soudure + decalage, portee)                 # ... puis érosion d'autant (plus le décalage voulu)
    return gr, final, boucles

def flou(a, s):
    """Flou gaussien séparable (écart type `s` en points de grille)."""
    r = int(3 * s) + 1
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum()
    for axe in (0, 1):
        pad = [(r, r) if i == axe else (0, 0) for i in range(a.ndim)]
        b = np.pad(a, pad, mode='edge'); out = np.zeros_like(a)
        for i, w in enumerate(k):
            sl = [slice(None)] * a.ndim; sl[axe] = slice(i, i + a.shape[axe])
            out += w * b[tuple(sl)]
        a = out
    return a

def normales_sortantes(gr, phi, sigma):
    """Champs (nx, ny) : direction unitaire vers le bord le plus proche, prise sur la distance lissée (écart type `sigma` em)."""
    gy, gx = np.gradient(flou(phi, sigma * gr.g))
    n = np.hypot(gx, gy) + 1e-12
    return -gx / n, -gy / n, np.clip(n * gr.g, 0, 1)

# ---------------------------------------------------------------- solide
def solide(gr, phi, boucles, b, ep, crans=7, nom="titre"):
    """Face PLATE à z = ep, chanfrein étroit en quart de cercle de rayon b (champ de hauteur sur la distance au contour) et tranche droite de z = ep - b
    à z = -ep. Matières : 0 face plate, 1 chanfrein, 2 tranche. Renvoie (objet, sommets)."""
    niveaux = [0.0] + [b * (1 - math.cos(math.pi / 2 * k / crans)) for k in range(1, crans + 1)]
    niveaux += [b + x for x in (0.007, 0.018, 0.034, 0.056)]
    co, ar, niv = [], [], []
    n = 0
    for k, d in enumerate(niveaux):
        ls = boucles if k == 0 else isolignes(gr, phi, d, pas=0.0065 if d <= b + 0.008 else 0.012)
        for l in ls:
            m = len(l)
            co.append(l); niv.append(np.full(m, d))
            ar += [(n + i, n + (i + 1) % m) for i in range(m)]
            n += m
    # points intérieurs réguliers (en quinconce) pour les aplats larges
    pas = 0.022
    ys = np.arange(gr.y0, gr.y0 + gr.h / gr.g, pas); xs = np.arange(gr.x0, gr.x0 + gr.w / gr.g, pas)
    P = np.array([(x + (pas / 2 if i % 2 else 0), y) for i, y in enumerate(ys) for x in xs])
    P = P[gr.lire(phi, P) > niveaux[-1] + 0.012]
    co.append(P); niv.append(np.full(len(P), -1.0))
    co = np.vstack(co); niv = np.concatenate(niv)
    V, _, F, ov, _, _ = geometry.delaunay_2d_cdt([Vector(p) for p in co.tolist()], ar, [], 0, 1e-7)
    V = np.array([v[:] for v in V])
    d = gr.lire(phi, V)
    for i, src in enumerate(ov):
        if src and niv[src[0]] >= 0: d[i] = niv[src[0]]
    F = np.array([f for f in F if len(f) == 3])
    cen = V[F].mean(axis=1)
    F = F[gr.lire(phi, cen) > 0.0004]
    a = V[F[:, 1]] - V[F[:, 0]]; c = V[F[:, 2]] - V[F[:, 0]]
    aire = a[:, 0] * c[:, 1] - a[:, 1] * c[:, 0]
    F = F[np.abs(aire) > 1e-10]; aire = aire[np.abs(aire) > 1e-10]
    F[aire < 0] = F[aire < 0][:, ::-1]
    utiles = np.unique(F); renum = -np.ones(len(V), int); renum[utiles] = np.arange(len(utiles))
    V, d, F = V[utiles], d[utiles], renum[F]
    dc = np.clip(d, 0, b)
    z = ep - b + np.sqrt(np.maximum(b * b - (b - dc) ** 2, 0))
    sommets = [tuple(p) for p in np.column_stack([V, z]).tolist()]
    faces = F.tolist()
    matiere = np.where(d[F].mean(axis=1) >= b - 1e-5, 0, 1).tolist()
    # bord : arêtes utilisées par un seul triangle, dans le sens du triangle (intérieur à gauche)
    dir_ = set()
    for t in faces:
        for i in range(3): dir_.add((t[i], t[(i + 1) % 3]))
    bord = sorted(e for e in dir_ if (e[1], e[0]) not in dir_)
    etages = 5
    rang = {}
    def sommet(i, k):
        if k == 0: return i
        if (i, k) not in rang:
            f = k / etages
            x, y, zz = sommets[i]
            rang[(i, k)] = len(sommets)
            sommets.append((x, y, zz + (-ep - zz) * f))
        return rang[(i, k)]
    for i, j in bord:
        for k in range(etages):
            faces.append([sommet(j, k), sommet(i, k), sommet(i, k + 1), sommet(j, k + 1)]); matiere.append(2)
    me = bpy.data.meshes.new(nom)
    me.from_pydata(sommets, [], faces)
    me.polygons.foreach_set("material_index", matiere)
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.update()
    uv = me.uv_layers.new(name="plan")
    boucle_v = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", boucle_v)
    S = np.array(sommets)
    uvs = np.column_stack([(S[boucle_v, 0] - gr.x0) * gr.g / gr.w, (S[boucle_v, 1] - gr.y0) * gr.g / gr.h])
    uv.data.foreach_set("uv", uvs.astype(np.float32).ravel())
    # normales analytiques (profil en quart de cercle, direction tirée de la distance lissée) : les reflets du chanfrein sont des filets continus. Les
    # normales tirées des triangles, irrégulières entre deux crans, y semaient des points clairs.
    nx, ny, franc = normales_sortantes(gr, phi, 0.0045)
    ex, ey = gr.lire(nx, S[:, :2]), gr.lire(ny, S[:, :2]); f = gr.lire(franc, S[:, :2])
    l = np.hypot(ex, ey) + 1e-12; ex, ey = ex / l, ey / l
    dS = np.zeros(len(S)); dS[:len(d)] = d
    inclinaison = np.arcsin(np.clip((b - dS) / b, 0, 1)) * np.clip((f - 0.15) / 0.5, 0, 1)
    N = np.column_stack([ex * np.sin(inclinaison), ey * np.sin(inclinaison), np.cos(inclinaison)])
    NL = N[boucle_v]
    debut = np.empty(len(me.polygons), int); me.polygons.foreach_get("loop_start", debut)
    total = np.empty(len(me.polygons), int); me.polygons.foreach_get("loop_total", total)
    mat = np.array(matiere)
    cote = np.repeat(mat == 2, total)
    H = np.column_stack([ex, ey, np.zeros(len(S))])[boucle_v]
    NL[cote] = H[cote]
    me.normals_split_custom_set([tuple(v) for v in NL.tolist()])
    o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o)
    return o, S
