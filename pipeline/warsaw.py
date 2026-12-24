"""Turn Old Town outlines (OpenStreetMap, ODbL) into coloured triangles for blender/warsaw.py.

The Old Town was rebuilt to its pre-war plan, so today's outlines are a fair guide to 1939 here.
Units are metres; x east, y north, z up, origin at the Royal Castle.
"""
import json, math, random
from shapely import STRtree, constrained_delaunay_triangles, make_valid
from shapely.geometry import LineString, Point, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import polygonize, unary_union
import geo

LON, LAT = 21.0149, 52.2479
CENTER, RADIUS = Point((21.0128 - LON) * 68160, (52.2486 - LAT) * 111320), 380
CASTLE, CATHEDRAL = 64436, 404052334
NOT_IN_1939 = {249395313}  # the Barbican was rebuilt in the 1950s
xy = lambda p: ((p["lon"] - LON) * 111320 * math.cos(math.radians(LAT)), (p["lat"] - LAT) * 111320)
rnd = random.Random(1939)

PLASTER = ["#efe3c8", "#ead6b4", "#e6cda8", "#f1e9d8", "#dfc7a6", "#e9d9c4", "#d9c3a5"]
TILE = ["#e2dacb", "#d6cdbd", "#ebe4d6", "#cfc6b6"]  # pale on purpose: the app colours roofs by who holds the city
GLASS, STONE, SOOT, CHAR = "#4b5358", "#d9d2c0", "#5d554b", "#2c2723"


class Mesh:
    """Triangles with one colour per vertex, grouped by how strongly the app tints them."""
    def __init__(self): self.parts = {"wall": ([], []), "roof": ([], []), "detail": ([], [])}

    def tri(self, part, pts, cols):
        v, c = self.parts[part]
        v += [[round(q, 2) for q in p] for p in pts]; c += cols if isinstance(cols, list) else [cols] * 3

    def quad(self, part, a, b, c, d, low, high=None):
        high = high or low
        self.tri(part, (a, b, c), [low, low, high]); self.tri(part, (a, c, d), [low, high, high])

    def box(self, part, cx, cy, z0, z1, w, col, w1=None, turn=0.0, d=None):
        w1 = w if w1 is None else w1; d = d or w; k = w1 / w if w else 1
        def ring(s, z): return [(cx + (x * math.cos(turn) - y * math.sin(turn)) * s, cy + (x * math.sin(turn) + y * math.cos(turn)) * s, z)
                                for x, y in ((-w/2, -d/2), (w/2, -d/2), (w/2, d/2), (-w/2, d/2))]
        lo, hi = ring(1, z0), ring(k, z1)
        for i in range(4): self.quad(part, lo[i], lo[(i+1) % 4], hi[(i+1) % 4], hi[i], col)
        if w1 > 0.05: self.quad(part, *hi, col)

    def lathe(self, part, cx, cy, profile, col, n=10):
        for (r0, z0), (r1, z1) in zip(profile, profile[1:]):
            for i in range(n):
                a, b = 2*math.pi*i/n, 2*math.pi*(i+1)/n
                p = lambda r, t, z: (cx + r*math.cos(t), cy + r*math.sin(t), z)
                if r0 < 0.02: self.tri(part, (p(r0, a, z0), p(r1, b, z1), p(r1, a, z1)), col)
                elif r1 < 0.02: self.tri(part, (p(r0, a, z0), p(r0, b, z0), p(r1, a, z1)), col)
                else: self.quad(part, p(r0, a, z0), p(r0, b, z0), p(r1, b, z1), p(r1, a, z1), col)


def outline(e):
    if e["type"] == "way": return Polygon([xy(p) for p in e["geometry"]]) if len(e.get("geometry", [])) > 3 else Polygon()
    g = {"outer": [], "inner": []}
    for m in e["members"]:
        if m.get("geometry"): g["inner" if m["role"] == "inner" else "outer"].append(LineString([xy(p) for p in m["geometry"]]))
    area = lambda ls: unary_union(list(polygonize(unary_union(ls)))) if ls else Polygon()
    return area(g["outer"]).difference(area(g["inner"]))


def dark(col, k): return "#" + "".join(f"{int(int(col[i:i+2], 16) * k):02x}" for i in (1, 3, 5))


def rings(p):
    p = orient(p); return [list(p.exterior.coords)] + [list(r.coords) for r in p.interiors]


def windows(m, a, b, z0, floors, storey, glass, trim=None, step=3.4, size=(1.15, 1.7)):
    L = math.dist(a[:2], b[:2]); n = int((L - 1.2) / step)
    if n < 1: return
    ux, uy = (b[0]-a[0]) / L, (b[1]-a[1]) / L; nx, ny = uy, -ux
    for f in range(floors):
        zc = z0 + (f + 0.55) * storey
        for i in range(n):
            s = (i + 0.5) * L / n
            def q(w, h, o, dz=0.0):
                return [(a[0]+ux*(s+k*w/2)+nx*o, a[1]+uy*(s+k*w/2)+ny*o, zc+dz+j*h/2) for k, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            if trim: m.quad("detail", *q(size[0]+0.5, size[1]+0.55, 0.08, 0.1), trim)
            m.quad("detail", *q(*size, 0.16), glass)


def walls(m, p, z0, z1, col, floors=0, free=lambda mid, n: True, glass=GLASS, trim=None, base=0.72, top=None, **kw):
    for r in rings(p):
        for a, b in zip(r, r[1:]):
            L = math.dist(a, b)
            if L < 0.05: continue
            n = ((b[1]-a[1]) / L, -(b[0]-a[0]) / L)
            open_side = free(((a[0]+b[0])/2, (a[1]+b[1])/2), n)
            # darker at the foot: a cheap stand-in for ambient occlusion
            if z0 == 0: m.quad("wall", (*a, -14), (*b, -14), (*b, 0), (*a, 0), dark(col, base))  # footing, for sloping ground
            m.quad("wall", (*a, z0), (*b, z0), (*b, z1), (*a, z1), dark(col, base), top or col)
            if floors and open_side: windows(m, a, b, z0, floors, (z1 - z0) / floors, glass, trim, **kw)


def flat(m, part, p, z, col):
    for t in constrained_delaunay_triangles(p).geoms:
        c = list(orient(t).exterior.coords)[:3]; m.tri(part, [(*q, z) for q in c], col)


def roof(m, p, z, pitch, col, dmax=99.0, hmax=99.0):
    """Hipped roof: slope in from the eaves, then a small flat ridge."""
    lo, hi = 0.0, 30.0
    for _ in range(18):
        mid = (lo + hi) / 2
        lo, hi = (lo, mid) if p.buffer(-mid, join_style="mitre").is_empty else (mid, hi)
    d = min(lo * 0.94, dmax)
    inner = p.buffer(-d, join_style="mitre")
    if d < 0.4 or inner.is_empty: return flat(m, "roof", p, z, col)
    h = min(d * pitch, hmax); edge = p.boundary
    slope = p.difference(inner)
    for g in getattr(slope, "geoms", [slope]):
        if g.geom_type != "Polygon": continue
        for t in constrained_delaunay_triangles(g).geoms:
            c = list(orient(t).exterior.coords)[:3]
            up = [edge.distance(Point(q)) > 0.02 for q in c]
            m.tri("roof", [(*q, z + (h if u else 0)) for q, u in zip(c, up)], [col if u else dark(col, 0.86) for u in up])
    for g in getattr(inner, "geoms", [inner]): flat(m, "roof", g, z + h, col)


def gable(m, p, z, rise, col, wall):
    """One long pitched roof over the nave, with flat aisles around it."""
    flat(m, "roof", p, z, col)
    r = list(orient(p.minimum_rotated_rectangle).exterior.coords)[:4]
    if math.dist(r[0], r[1]) < math.dist(r[1], r[2]): r = r[1:] + r[:1]  # r0-r1 is a long side
    c = p.centroid; k = lambda q: (c.x + (q[0]-c.x)*0.86, c.y + (q[1]-c.y)*0.66)
    a, b, d, e = map(k, r); mid = lambda u, v: ((u[0]+v[0])/2, (u[1]+v[1])/2, z + rise)
    s, t = mid(a, e), mid(b, d); a, b, d, e = [(*q, z) for q in (a, b, d, e)]
    m.quad("roof", a, b, t, s, dark(col, .85), col); m.quad("roof", d, e, s, t, dark(col, .85), col)
    m.tri("wall", (b, d, t), wall); m.tri("wall", (e, a, s), wall)


def conifer(m, x, y, h):
    m.lathe("detail", x, y, [(0.25, 0), (0.25, h * 0.2)], "#5a4634", 5)
    for i in range(3): m.lathe("detail", x, y, [(h * (0.24 - i * 0.055), h * (0.15 + i * 0.25)), (0.0, h * (0.52 + i * 0.24))], ["#4e6b45", "#587750", "#63845a"][i], 7)


def castle(p, burned):
    m = Mesh(); eave = 17.0; col = "#ece4d1"
    tower = (-48.0, -17.6); t = math.radians(3)
    if not burned:
        walls(m, p, 0, eave, col, 3, trim="#f6f0e2", step=4.6, size=(1.5, 2.3))
        m_c = p.buffer(0.45, join_style="mitre").difference(p.buffer(-0.3, join_style="mitre"))
        flat(m, "detail", m_c, eave + 0.02, "#d6ccb6")
        roof(m, p, eave, 0.95, "#e4dccd", dmax=7.6)
        ridge = p.buffer(-6.2, join_style="mitre")
        for g in getattr(ridge, "geoms", [ridge]):  # chimneys
            for r in rings(g):
                ln = LineString(r)
                for k in range(int(ln.length // 24)):
                    c = ln.interpolate(12 + 24 * k); m.box("detail", c.x, c.y, eave + 3, eave + 9.2, 1.7, "#e4dac4")
    else:
        sooty = "#ddd2bd"
        walls(m, p, 0, eave, sooty, 3, glass=CHAR, trim=SOOT, step=4.6, size=(1.6, 2.6), top="#a89c86")
        inner = p.buffer(-1.0, join_style="mitre")
        flat(m, "detail", p.difference(inner), eave, "#a89c86")
        for r in rings(inner):
            for a, b in zip(r, r[1:]): m.quad("detail", (*b, 9.5), (*a, 9.5), (*a, eave), (*b, eave), CHAR, SOOT)
        flat(m, "detail", inner, 9.5, "#5a5148")
        # charred rafters spanning the wings
        for r in (rings(p)[0],):
            ln = LineString(r)
            for k in range(int(ln.length // 5)):
                if rnd.random() < 0.38: continue
                a, b = ln.interpolate(5*k), ln.interpolate(5*k + 0.5); L = math.dist((a.x, a.y), (b.x, b.y)) or 1
                nx, ny = -(b.y-a.y)/L, (b.x-a.x)/L; reach = 5.5 + rnd.random() * 2.5; e = (a.x+nx*reach, a.y+ny*reach)
                if not p.contains(Point(e)): continue
                w = 0.22; o = ((b.x-a.x)/L*w, (b.y-a.y)/L*w); h = reach * 0.85
                m.quad("detail", (a.x-o[0], a.y-o[1], eave), (a.x+o[0], a.y+o[1], eave), (e[0]+o[0], e[1]+o[1], eave+h), (e[0]-o[0], e[1]-o[1], eave+h), CHAR)
        for _ in range(26):  # rubble along the walls
            q = LineString(rings(p)[0]).interpolate(rnd.random(), normalized=True); s = 1.5 + rnd.random() * 2.5
            m.box("detail", q.x + rnd.uniform(-2, 2), q.y + rnd.uniform(-2, 2), 0, s * 0.4, s, "#a4977f", s * 0.4, rnd.random() * 3)
    # Sigismund's clock tower
    wall, trim = ("#ece4d1", "#d6ccb6") if not burned else ("#c2b69f", "#877c6a")
    m.box("wall", *tower, 0, 28, 10.4, wall, turn=t); m.box("detail", *tower, 28, 29, 11.6, trim, turn=t)
    m.box("wall", *tower, 29, 39, 9.0, wall, turn=t); m.box("detail", *tower, 39, 40.2, 10.6, trim, turn=t)
    for k in range(4):
        a = t + k * math.pi / 2; c, s = math.cos(a), math.sin(a)
        P = lambda u, z, o: (tower[0] + c*o - s*u, tower[1] + s*o + c*u, z)
        def face(w, z0, z1, o, q): m.quad("detail", P(-w/2, z0, o), P(w/2, z0, o), P(w/2, z1, o), P(-w/2, z1, o), q)
        for z in (20.5, 24.5): face(1.5, z, z + 2.4, 5.3, GLASS if not burned else CHAR)
        face(1.8, 29.8, 32.6, 4.62, GLASS if not burned else CHAR)
        face(3.8, 33.6, 37.6, 4.62, "#34424c" if not burned else CHAR)  # clock face
        if not burned: face(0.3, 35.4, 37.2, 4.72, "#e6c46a"); face(1.5, 35.4, 35.7, 4.72, "#e6c46a")
        for u in (-3.9, 3.9): face(0.9, 29, 39, 4.64, trim)
    if not burned:
        G = "#6f9a86"
        m.lathe("detail", *tower, [(5.0, 40.2), (4.6, 41.5), (4.9, 43.2), (4.1, 45.6), (2.4, 47.6), (1.9, 49.4), (2.2, 50.4), (1.5, 52.6), (0.8, 54.2), (1.1, 55), (0.45, 56.4), (0.25, 59.5), (0.0, 62)], G, 12)
    # Ladislaus's tower in the courtyard corner
    lad = (18.2, -19.2)
    m.lathe("wall", *lad, [(4.1, 0), (4.1, 25)], wall, 12); m.lathe("detail", *lad, [(4.1, 25), (4.7, 25.2), (4.7, 25.9), (0.0, 26)], trim, 12)
    if not burned: m.lathe("detail", *lad, [(4.3, 25.9), (4.4, 27.2), (3.2, 29.2), (1.5, 30.6), (1.7, 31.8), (0.8, 33.4), (0.2, 35), (0.0, 37)], "#6f9a86", 12)
    return m


def town(items):
    m = Mesh(); tree = STRtree([p for _, p in items])
    for i, (e, p) in enumerate(items):
        if e["id"] == CASTLE: continue
        tags = e["tags"]; kind = tags.get("building")
        church = kind in ("church", "cathedral") or e["id"] == CATHEDRAL
        try: levels = int(float(tags.get("building:levels", 0)))
        except ValueError: levels = 0
        levels = min(levels or (1 if p.area < 45 else 3 if p.area < 120 else 4), 5)
        h = levels * 3.3 + 1.2
        col, tile, pitch, floors = rnd.choice(PLASTER), rnd.choice(TILE), 0.8, levels
        if church: h, col, tile, pitch, floors = 14, "#e9dfc9", "#d3d6c8", 1.15, 1
        if e["id"] == CATHEDRAL: h, col, tile, pitch = 19, "#cf9a80", "#dcdccc", 1.3
        def free(mid, n):  # no windows in walls that touch a neighbour
            pt = Point(mid[0] + n[0]*0.5, mid[1] + n[1]*0.5)
            return not any(j != i and items[j][0]["id"] != CASTLE for j in tree.query(pt, predicate="within"))
        big = dict(step=6.5, size=(2.2, 7.5)) if church else {}
        walls(m, p, 0, h, col, floors, free, **big)
        if e["id"] == CATHEDRAL: gable(m, p, h, 15, tile, col)
        else: roof(m, p, h, pitch, tile, hmax=11 if church else 5.5)
        if not church and p.area > 90 and rnd.random() < 0.7:
            c = p.representative_point(); m.box("detail", c.x + rnd.uniform(-1, 1), c.y + rnd.uniform(-1, 1), h, h + 6, 1.1, "#c9b395")
    # Sigismund's Column
    m.box("detail", -106, -68, 0, 1.2, 7, STONE); m.box("detail", -106, -68, 1.2, 6, 3, STONE, 2.6)
    m.lathe("detail", -106, -68, [(0.75, 6), (0.65, 16.5), (1.1, 17.2), (1.1, 18)], "#b9b2a3", 10); m.lathe("detail", -106, -68, [(0.7, 18), (0.5, 20.5), (0.35, 21.2), (0.0, 22)], "#59665c", 6)
    for x, y, h in [(-64, -58, 11), (-65, -48, 13), (-64, -39, 12), (-65, -32, 10), (-64, -4, 11), (-65, 5, 12), (-64, 14, 10), (-50, -72, 11), (-39, -73, 12), (-28, -72, 10), (-6, -73, 11), (5, -72, 12)]:
        conifer(m, x, y, h)
    return m


def main():
    els = json.loads((geo.CACHE / "warsaw_osm.json").read_text())["elements"]
    items = []
    for e in els:
        if e["id"] in NOT_IN_1939 or e["tags"].get("barrier") or e["tags"].get("building") in ("boat", "roof"): continue
        g = make_valid(outline(e))
        if not g.is_empty and g.distance(CENTER) <= RADIUS:
            g = geo.polys(g.simplify(1.2 if e["id"] == CASTLE else 0.7))
            items += [(e, p) for p in getattr(g, "geoms", [g]) if p.area > 14 and p.centroid.x < 235]  # the riverbank lies far below the castle
    castle_poly = max((p for e, p in items if e["id"] == CASTLE), key=lambda p: p.area)
    # drop footprints nested inside another (building parts, the castle's own pieces)
    items = [(e, p) for e, p in items if p is castle_poly or not castle_poly.buffer(1).contains(p)]
    out = {"castle_intact": castle(castle_poly, False), "castle_burned": castle(castle_poly, True), "old_town": town(items)}
    f = geo.CACHE / "warsaw_mesh.json"
    f.write_text(json.dumps({k: m.parts for k, m in out.items()}))
    for k, m in out.items(): print(k, {n: len(v[0]) // 3 for n, v in m.parts.items()}, "triangles")


if __name__ == "__main__": main()
