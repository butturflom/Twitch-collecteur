# B3D-9a (essai isolé) : titres C1 avec une face d'UNE seule couleur (Dream Cyan) et des bords d'un bleu uni, trois bleus à comparer.
# reference_c1.py et serie_c1.py ne sont pas modifiés : serie_c1.py est chargé sans son appel final main(), et sa fonction rendre() sert telle quelle
# (mêmes police, géométrie, caméra, échelle, graine, ombre, échantillons, recadrage, export). Seules les matières et les teintes des lampes changent.
#
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --factory-startup --python couleurs_cyan.py
# Sorties dans rendus/couleurs/ (non versionné). TL_TITRES=a,b, TL_VARIANTES=a,b,c, TL_APERCU=1 (24 échantillons),
# TL_CHANFREIN=bleu|cyan (couleur du chanfrein avant, « bleu » par défaut), TL_SORTIE=<dossier>.

import bpy, os, sys, json, time

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
sys.dont_write_bytecode = True

_chemin = os.path.join(ICI, "serie_c1.py")
with open(_chemin, encoding="utf-8") as f: _src = f.read().rstrip()
assert _src.endswith("\nmain()"), "serie_c1.py ne se termine plus par main()"
S = {"__file__": _chemin, "__name__": "serie_c1"}
exec(compile(_src[:-len("main()")], _chemin, "exec"), S)
C1 = S["C1"]

CYAN = "#75DFF5"                                   # Dream Cyan (DESIGN.md §4)
VARIANTES = {
    "a": ("A bleu canard", "#1B7EA8"),             # flanc droit du dégradé actuel
    "b": ("B bleu indigo", "#3A22A8"),             # flanc gauche actuel
    "c": ("C bleu pervenche", "#969EFA"),          # milieu sRGB entre #B65CFF et #75DFF5
}
TITRES = [s for s in (os.environ.get("TL_TITRES") or "vue-densemble,par-jeu").split(",") if s]
CHOIX = [s for s in (os.environ.get("TL_VARIANTES") or "a,b,c").split(",") if s]
CHANFREIN = os.environ.get("TL_CHANFREIN") or "bleu"
SORTIE = os.path.join(os.environ.get("TL_SORTIE") or os.path.join(ICI, "rendus"), "couleurs")
# La face n'est plus éclairée : sa couleur est émise telle quelle, sous le vernis (là où rien ne se reflète, l'image donne #74DEF3 pour #75DFF5).
FORCE_FACE = float(os.environ.get("TL_FORCE_FACE") or 1.0)

_construire, _scene_neuve = C1["construire"], C1["scene_neuve"]
COURANT = {"bleu": VARIANTES["a"][1]}
# matière de la tranche (C1 : vernis 0,3, spéculaire 0,5, émission 0,25)
COTE = dict(zip(("vernis", "spec", "emis"), map(float, (os.environ.get("TL_COTE") or "0.0,0.15,0.45").split(","))))

# reflets de la face plate : avec le spéculaire et le vernis pleins de C1, les lampes et les cartes blanchissaient la plus grande partie de la face
# des titres larges (médiane #EAFFFF sur « Vue d'ensemble ») : la couleur unique disparaissait. Le chanfrein et la tranche gardent leurs reflets.
FACE = dict(zip(("spec", "vernis"), map(float, (os.environ.get("TL_FACE") or "0.0,0.35").split(","))))

def pour_la_camera(mat):
    """L'émission d'une lettre n'existe que pour la caméra : elle ne doit pas éclairer le plan d'ombre (l'ombre de C1 pâlirait et le cadre changerait)."""
    nt = mat.node_tree; b = nt.nodes.get("Principled BSDF")
    lp = nt.nodes.new("ShaderNodeLightPath"); mul = nt.nodes.new("ShaderNodeMath"); mul.operation = 'MULTIPLY'
    mul.inputs[1].default_value = b.inputs["Emission Strength"].default_value
    nt.links.new(lp.outputs["Is Camera Ray"], mul.inputs[0]); nt.links.new(mul.outputs[0], b.inputs["Emission Strength"])

def construire(cfg, texte, cle_police, ppe=None):
    bleu = COURANT["bleu"]
    cfg = dict(cfg, flanc_couleurs=(bleu, bleu, bleu))          # tranche, flanc et chanfrein arrière : un seul bleu
    objs, centre, larg, haut = _construire(cfg, texte, cle_police, ppe)
    me = objs[0].data
    face = me.materials[0]
    # face : couleur de base noire (aucun éclairage diffus, donc aucun dégradé dû à la position des lampes) et couleur émise unie ;
    # le spéculaire et le vernis de C1 restent : ce sont les reflets blancs
    nt = face.node_tree; b = nt.nodes.get("Principled BSDF")
    for entree in ("Base Color", "Emission Color"):
        for l in list(b.inputs[entree].links): nt.links.remove(l)
    b.inputs["Base Color"].default_value = (0, 0, 0, 1)
    b.inputs["Emission Color"].default_value = C1["lin"](CYAN)
    b.inputs["Emission Strength"].default_value = FORCE_FACE
    b.inputs["Specular IOR Level"].default_value = FACE["spec"]; b.inputs["Coat Weight"].default_value = FACE["vernis"]
    # tranche : moins de vernis et de spéculaire qu'en C1 (vus de biais, ils couvraient le bleu d'un voile gris), un peu plus d'émission
    cote = me.materials[1].node_tree.nodes.get("Principled BSDF")
    cote.inputs["Coat Weight"].default_value = COTE["vernis"]; cote.inputs["Specular IOR Level"].default_value = COTE["spec"]
    cote.inputs["Emission Strength"].default_value = COTE["emis"]
    if CHANFREIN == "bleu":      # chanfrein avant : même laque brillante que la face de C1, en bleu uni (même coupure que le masque de face)
        laque = C1["laque"]("chanfrein", (bleu, bleu, bleu), 1.0, 0.0, 1.0, rug=0.05, emis=cfg.get("flanc_emis", 0.25))
        me.materials.append(laque)
        zmax = max(v.co.z for v in me.vertices)
        for f in me.polygons:
            if f.material_index == 0 and min(me.vertices[i].co.z for i in f.vertices) <= zmax - 2e-3: f.material_index = 2
    for m in me.materials: pour_la_camera(m)
    return objs, centre, larg, haut

def scene_neuve(cfg, centre, largeur, hauteur, ppe):
    sc = _scene_neuve(cfg, centre, largeur, hauteur, ppe)
    # lampes et cartes de reflet blanches : dans C1, « contre » est violacée et « bande » et les cartes bleutées
    for o in sc.collection.objects:
        if o.type == 'LIGHT': o.data.color = (1.0, 1.0, 1.0)
        elif o.type == 'MESH' and o.name.startswith("balayage"):
            for n in o.data.materials[0].node_tree.nodes:
                if n.type == 'EMISSION': n.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1.0)
    # environnement studio.exr désaturé : il garde sa lumière et ses reflets, sans teinte
    nt = sc.world.node_tree
    env = next(n for n in nt.nodes if n.type == 'TEX_ENVIRONMENT'); bg = nt.nodes.get("Background")
    gris = nt.nodes.new("ShaderNodeRGBToBW")
    nt.links.new(env.outputs[0], gris.inputs[0]); nt.links.new(gris.outputs[0], bg.inputs[0])
    return sc

C1["construire"], C1["scene_neuve"] = construire, scene_neuve

def main():
    t0 = time.time()
    os.makedirs(SORTIE, exist_ok=True)
    S["SORTIE"] = SORTIE
    cfg = C1["VARIANTES"]["c1"]
    # échelle : exactement le calcul de reference_c1.py et serie_c1.py
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _, _, larg, _ = _construire(cfg, S["REFERENCE"][1], cfg["police"])
    ppe = C1["LARGEUR_CIBLE"] / larg
    textes = dict(S["TITRES"])
    chemin = os.path.join(SORTIE, "manifeste.json")
    manif = {"qualite": S["QUALITE"], "echelle": 2, "ppe": round(ppe, 3), "face": CYAN, "variantes": {}}
    if os.path.exists(chemin):
        with open(chemin, encoding="utf-8") as f: manif["variantes"] = json.load(f).get("variantes", {})
    for v in CHOIX:
        nom, bleu = VARIANTES[v]; COURANT["bleu"] = bleu
        entree = manif["variantes"].setdefault(v, {"nom": nom, "bord": bleu, "titres": {}})
        for slug in TITRES:
            e = S["rendre"](cfg, slug, textes[slug], ppe, None, f"{v}-{slug}-2x")
            e.pop("lettres", None)
            e.update(chanfrein=CHANFREIN, apercu=S["APERCU"])
            entree["titres"][slug] = e
            print(f"[couleurs] {v} {slug} {e['w']}x{e['h']} webp {e['webp'][str(S['QUALITE'])]['octets']} o ({time.time() - t0:.0f} s)", flush=True)
            with open(chemin, "w", encoding="utf-8", newline="\n") as f: json.dump(manif, f, ensure_ascii=False, indent=1)
    print(f"[couleurs] fini en {time.time() - t0:.0f} s", flush=True)

main()
