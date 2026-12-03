# B3D-7bis : le « o » de Leckerli One (un « C » ouvert suivi d'une petite boucle) se lisait « œ » dans « Rosters ». Seul ce glyphe, dans ce titre, est
# redessiné : le texte est construit comme en C1, les pièces du « o » sont retirées du maillage, et un « o » tracé en courbes de Bézier est extrudé à leur
# place avec les mêmes réglages (offset, biseau, extrusion, matières, écrasement des pointes). La police n'a aucun « o » de rechange (aucune substitution
# GSUB, tous les glyphes sont atteints par la table des caractères).
#
# Coordonnées : celles du glyphe « o » seul (em, y = 0 sur la ligne de base). Un nombre n désigne le point n du contour extérieur de la police, repris tel
# quel ; un triplet (point, poignée avant le point, poignée après) est un point redessiné. Le bas, le flanc gauche, le sommet et l'attache vers le « s »
# (points 19 à 26) sont ceux de la police : même encombrement, même chasse.
import bpy, bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import geometrie as G

SOMMET = ((.222, .357), (.161, .357), (.318, .357))          # point 5, poignée droite allongée
FLANC = ((.381, .205), (.381, .298), (.381, .181))           # point 18 : le flanc droit descend du sommet jusqu'à l'attache
BAS = [0, 1, 2, 3, 4]
ATTACHE = [19, 20, 21, 22, 23, 24, 25, 26]
# contre-forme (sens inverse du contour extérieur) : bas, droite, haut, gauche
OVALE = [((.198, .074), (.158, .074), (.243, .075)), ((.282, .193), (.282, .126), (.282, .252)),
         ((.230, .291), (.264, .291), (.172, .289)), ((.128, .152), (.128, .231), (.128, .107))]

FORMES = {
    # boucle fermée simple : une seule contre-forme ovale, penchée comme le reste du script
    "ovale": (BAS + [SOMMET, FLANC] + ATTACHE, OVALE),
    # boucle fermée dont le trait se termine par une petite langue rentrant en haut à droite de la contre-forme (« o » cursif noué)
    "noue": (BAS + [SOMMET, FLANC] + ATTACHE,
             [OVALE[0], ((.284, .178), (.280, .120), (.284, .190)), ((.226, .216), (.268, .203), (.246, .238)),
              ((.250, .284), (.266, .262), (.236, .292)), ((.215, .291), (.226, .293), (.164, .285)), OVALE[3]]),
    # boucle fermée qui garde le bec de la police en haut à droite : le bout du trait dépasse, séparé du flanc par un cran
    "bec": (BAS + [5, 6, 7, ((.318, .298), (.326, .303), (.356, .282)), ((.384, .196), (.384, .256), (.382, .172))] + ATTACHE,
            [OVALE[0], ((.276, .183), (.276, .122), (.276, .238)), ((.222, .281), (.253, .281), (.172, .279)), OVALE[3]]),
}

def _points(contour, police_o, d):
    res = []
    for p in contour:
        co, hg, hd = (Vector(police_o[p][k]) for k in range(3)) if isinstance(p, int) else (Vector(v) for v in p)
        res.append((co + d, hg + d, hd + d))
    return res

def _courbe(contours, offset, ep, bord, bord_res, nom):
    cu = bpy.data.curves.new(nom, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.resolution_u = 24
    cu.offset = offset; cu.extrude = ep; cu.bevel_depth = bord; cu.bevel_resolution = bord_res
    for pts in contours:
        s = cu.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1); s.resolution_u = 24; s.use_cyclic_u = True
        for b, (co, hg, hd) in zip(s.bezier_points, pts):
            b.handle_left_type = b.handle_right_type = 'FREE'
            b.co = (co.x, co.y, 0); b.handle_left = (hg.x, hg.y, 0); b.handle_right = (hd.x, hd.y, 0)
        # les segments droits de la police (poignées au tiers) sont des segments « vecteur » : Blender ne les subdivise pas, le texte non plus
        for k, (co, _, hd) in enumerate(pts):
            n = (k + 1) % len(pts); co2, hg2 = pts[n][0], pts[n][1]
            if (hd - co.lerp(co2, 1 / 3)).length < 1e-5 and (hg2 - co.lerp(co2, 2 / 3)).length < 1e-5:
                s.bezier_points[k].handle_right_type = s.bezier_points[n].handle_left_type = 'VECTOR'
    o = bpy.data.objects.new(nom, cu); bpy.context.scene.collection.objects.link(o)
    return o

def _maillage(o):
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    v = [Vector(x.co) for x in me.vertices]; p = [tuple(f.vertices) for f in me.polygons]
    bpy.data.meshes.remove(me)
    return v, p

def _iles(bm):
    vus = set()
    for v in bm.verts:
        if v in vus: continue
        ile, pile = [], [v]; vus.add(v)
        while pile:
            x = pile.pop(); ile.append(x)
            for e in x.link_edges:
                y = e.other_vert(x)
                if y not in vus: vus.add(y); pile.append(y)
        yield ile

def remplacer(C1, cfg, objs, texte, forme, dx, dy):
    """Remplace, dans le maillage du titre `texte` (déjà construit par C1), le « o » de la police par FORMES[forme]. (dx, dy) : calage des contours posés
    sur la ligne de base vers la scène. Renvoie le compte rendu des contrôles."""
    police = C1["police_charger"](cfg["police"]); esp = cfg["esp"]
    assert texte.count("o") == 1
    avant = texte.index("o")
    i0 = sum(len(G._splines(c, police)) for c in texte[:avant] if c != " ")
    seul = G._splines("o", police)
    complet = G._splines(texte, police, esp)[i0:i0 + len(seul)]
    d = complet[0][0][0] - seul[0][0][0] + Vector((dx, dy))
    origine = [[(co + Vector((dx, dy)), hg + Vector((dx, dy)), hd + Vector((dx, dy))) for co, hg, hd in s] for s in complet]
    ob = objs[0]; me = ob.data
    r = max(cfg["bord"] + cfg["offset"], 0.006)
    # emprise du « o » de la police dans la scène (le biseau net déborde du contour de 0,01 em)
    pts = np.vstack([G._echantillonner(s) for s in origine]); lo, hi = pts.min(0) - 0.016, pts.max(0) + 0.016
    bm = bmesh.new(); bm.from_mesh(me)
    retires = []
    for ile in list(_iles(bm)):
        p = np.array([v.co[:2] for v in ile])
        if (p.min(0) >= lo).all() and (p.max(0) <= hi).all(): retires += ile
    anciens = np.array([v.co[:] for v in retires])
    assert len(retires), "pièces du « o » introuvables"
    boite = lambda b: np.array([v.co[:] for v in b.verts])
    cadre0 = np.concatenate([boite(bm).min(0), boite(bm).max(0)])
    bmesh.ops.delete(bm, geom=retires, context='VERTS')
    bm.to_mesh(me); bm.free()
    mats = [me.materials[0], me.materials[1]]
    # surface pleine à plat des AUTRES lettres : avec le nouveau « o », elle sert à écraser les pointes comme en C1
    t = C1["objet_texte"](texte, police, 0.0, 0.0, 0.0, 1, 0.0, "autres")
    tv, tp = _maillage(t); bpy.data.objects.remove(t)
    tp = [f for f in tp if not all(lo[0] <= tv[i].x <= hi[0] and lo[1] <= tv[i].y <= hi[1] for i in f)]
    def construire_o(contours, nom):
        plat = _courbe(contours, 0.0, 0.0, 0.0, 1, nom + "-plat"); pv, pp = _maillage(plat); bpy.data.objects.remove(plat)
        n = len(tv)
        bvh = BVHTree.FromPolygons([Vector((v.x, v.y, 0.0)) for v in tv + pv], tp + [tuple(i + n for i in f) for f in pp])
        o = _courbe(contours, cfg["offset"], cfg["ep"], cfg["bord"], cfg["bord_res"], nom)
        return C1["vers_maillage"](o, mats[0], mats[1], bvh, r, cfg["ep"])
    # témoin : le « o » de la police reconstruit par ce chemin doit redonner les sommets retirés
    tem = construire_o(origine, "temoin")
    nv = np.array([v.co[:] for v in tem.data.vertices]); bpy.data.objects.remove(tem)
    ecart = float(max(np.sqrt(((anciens - p) ** 2).sum(1)).min() for p in nv))
    retour = float(max(np.sqrt(((nv - p) ** 2).sum(1)).min() for p in anciens))
    exterieur, contre = FORMES[forme]
    neuf = construire_o([_points(exterieur, seul[0], d), _points(contre, seul[0], d)], "o-neuf")
    bm = bmesh.new(); bm.from_mesh(me); bm.from_mesh(neuf.data)
    cadre1 = np.concatenate([boite(bm).min(0), boite(bm).max(0)])
    bm.to_mesh(me); bm.free()
    n_neuf = len(neuf.data.vertices); bpy.data.objects.remove(neuf)
    return {"forme": forme, "sommets_retires": len(anciens), "sommets_neufs": n_neuf,
            "temoin": {"sommets": len(nv), "ecart_max_em": round(max(ecart, retour), 6)},
            "ecart_encombrement_titre_em": round(float(np.abs(cadre1 - cadre0).max()), 6),
            "zone_o_em": [round(float(x), 4) for x in (lo[0], lo[1], hi[0], hi[1])]}
