# Lecture directe des tables TrueType (stdlib seule) : é, î, apostrophe, minuscules (propres ou petites capitales), tables utiles. Rien n'est exécuté depuis les dossiers des polices.
#   python -I inspecter.py <fichier.ttf> [...]
import struct, sys, hashlib, os

def tables(d):
    n = struct.unpack_from(">H", d, 4)[0]
    return {d[12 + 16 * i:16 + 16 * i].decode("latin1"): struct.unpack_from(">II", d, 20 + 16 * i) for i in range(n)}

def cmap(d, t):
    base = t["cmap"][0]; res = {}
    for i in range(struct.unpack_from(">H", d, base + 2)[0]):
        o = base + struct.unpack_from(">I", d, base + 8 + 8 * i)[0]
        f = struct.unpack_from(">H", d, o)[0]
        if f == 4:
            s = struct.unpack_from(">H", d, o + 6)[0] // 2
            e, b = o + 14, o + 16 + 2 * s; dl, ro = b + 2 * s, b + 4 * s
            for k in range(s):
                fin, deb = struct.unpack_from(">H", d, e + 2 * k)[0], struct.unpack_from(">H", d, b + 2 * k)[0]
                delta, r = struct.unpack_from(">H", d, dl + 2 * k)[0], struct.unpack_from(">H", d, ro + 2 * k)[0]
                for c in range(deb, min(fin, 0xfffe) + 1):
                    if r: g = struct.unpack_from(">H", d, ro + 2 * k + r + 2 * (c - deb))[0]; g = (g + delta) & 0xffff if g else 0
                    else: g = (c + delta) & 0xffff
                    if g: res.setdefault(c, g)
        elif f == 12:
            for k in range(struct.unpack_from(">I", d, o + 12)[0]):
                a, z, g = struct.unpack_from(">III", d, o + 16 + 12 * k)
                for c in range(a, z + 1): res.setdefault(c, g + c - a)
    return res

def glyphe(d, t, g):
    """(boîte, nombre de contours ; -1 = composite) ou None si vide ou absent de glyf."""
    if "glyf" not in t: return None
    long = struct.unpack_from(">h", d, t["head"][0] + 50)[0]
    l = t["loca"][0]
    a, b = (struct.unpack_from(">II", d, l + 4 * g) if long else tuple(2 * x for x in struct.unpack_from(">HH", d, l + 2 * g)))
    if a == b: return None
    n, x0, y0, x1, y1 = struct.unpack_from(">5h", d, t["glyf"][0] + a)
    return (x0, y0, x1, y1), n

def traits(d, t):
    if "GSUB" not in t: return []
    o = t["GSUB"][0]; fl = o + struct.unpack_from(">H", d, o + 6)[0]
    return sorted({d[fl + 2 + 6 * i:fl + 6 + 6 * i].decode("latin1") for i in range(struct.unpack_from(">H", d, fl)[0])})

for p in sys.argv[1:]:
    d = open(p, "rb").read(); t = tables(d); c = cmap(d, t)
    g = lambda ch: glyphe(d, t, c[ord(ch)]) if ord(ch) in c else None
    H, x, X = g("H"), g("x"), g("X")
    f = traits(d, t)
    print(os.path.basename(p), len(d), hashlib.sha256(d).hexdigest())
    print("  é", "oui" if g("é") else "NON", "| î", "oui" if g("î") else "NON", "| É", "oui" if g("É") else "NON", "| Î", "oui" if g("Î") else "NON",
          "| ’", "oui" if g("’") else "NON", "| upm", struct.unpack_from(">H", d, t["head"][0] + 18)[0],
          "| capitale", H and H[0][3], "| x", x and x[0][3], "| x/H", round(x[0][3] / H[0][3], 3) if H and x else None)
    print("  variable", "fvar" in t, "| smcp", "smcp" in f, "| traits", " ".join(f))
