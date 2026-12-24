"""Shared geometry: OHM relation assembly and Wikimedia SVG -> lon/lat conversion."""
import json, math, pathlib, re
import xml.etree.ElementTree as ET
import numpy as np
from pyproj import Transformer
from shapely import from_wkb, make_valid, to_wkb
from shapely.geometry import LineString, Polygon, box, shape
from shapely.ops import linemerge, polygonize, transform, unary_union

ROOT = pathlib.Path(__file__).parent
CACHE = ROOT / "cache"
FRAME = box(-12, 29, 50, 71)
ASIA = box(70, -12, 155, 56)
LCC = "+proj=lcc +lat_0=0 +lon_0=15 +lat_1=45 +lat_2=60 +a=6378137 +rf=298.257223563"

# The 14 cities drawn on every map, in the order their circles appear.
CITIES = [("Barcelona", 2.17, 41.38), ("Berlin", 13.40, 52.52), ("Budapest", 19.05, 47.50), ("Glasgow", -4.25, 55.86),
          ("Hamburg", 10.0, 53.55), ("Leningrad", 30.32, 59.94), ("London", -0.12, 51.51), ("Madrid", -3.70, 40.42),
          ("Milan", 9.19, 45.46), ("Moscow", 37.62, 55.75), ("Paris", 2.35, 48.86), ("Rome", 12.48, 41.90),
          ("Warsaw", 21.01, 52.23), ("Vienna", 16.37, 48.21)]
FILLS = {"#496EB8": ("axis", "home"), "#6787C7": ("axis", "occupied"), "#C44F4F": ("allied", "home"),
         "#D16D6D": ("allied", "occupied"), "#3D9956": ("soviet", "home"), "#5AAD70": ("soviet", "occupied")}


def polys(g):
    """Only the polygonal part of a geometry."""
    if g.is_empty:
        return Polygon()
    if g.geom_type in ("Polygon", "MultiPolygon"):
        return g
    return unary_union([p for p in getattr(g, "geoms", []) if p.geom_type in ("Polygon", "MultiPolygon")])


def assemble(i, frame=FRAME):
    """OHM relation -> polygon clipped to the map frame. Cached as WKB."""
    out = CACHE / ("wkb" if frame is FRAME else "wkb_asia") / f"{i}.wkb"
    if out.exists():
        return from_wkb(out.read_bytes())
    el = json.loads((CACHE / "ohm" / f"{i}.json").read_text())
    ways = {"outer": [], "inner": []}
    for m in el.get("members", []):
        if m["type"] == "way" and m.get("geometry"):
            pts = [(p["lon"], p["lat"]) for p in m["geometry"] if p]
            if len(pts) > 1:
                ways["inner" if m["role"] == "inner" else "outer"].append(LineString(pts))

    def area(ls):
        return unary_union([make_valid(p) for p in polygonize(unary_union(ls))]) if ls else Polygon()
    g = polys(make_valid(area(ways["outer"]).difference(area(ways["inner"]))))
    g = polys(make_valid(g.intersection(frame)))
    out.parent.mkdir(exist_ok=True)
    out.write_bytes(to_wkb(g))
    return g


def land(frame=FRAME):
    out = CACHE / ("land.wkb" if frame is FRAME else "land_asia.wkb")
    if out.exists():
        return from_wkb(out.read_bytes())
    gs = []
    for n in ("ne_10m_land", "ne_10m_minor_islands"):
        for f in json.loads((CACHE / f"{n}.geojson").read_text())["features"]:
            g = shape(f["geometry"])
            if g.intersects(frame):
                gs.append(make_valid(g).intersection(frame))
    g = polys(unary_union(gs))
    out.write_bytes(to_wkb(g))
    return g


TOK = re.compile(r"([MmLlHhVvCcSsZz])|(-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?)")


def path_rings(d):
    """Flatten an SVG path (the commands used in these files) to rings."""
    t = [m.group(1) or float(m.group(2)) for m in TOK.finditer(d)]
    rings, cur, x, y, i, cmd, last = [], [], 0.0, 0.0, 0, None, None

    def n():
        nonlocal i
        i += 1
        return t[i - 1]
    while i < len(t):
        if isinstance(t[i], str):
            cmd = n()
            if cmd in "Zz":
                if cur:
                    rings.append(cur); x, y = cur[0]
                cur = []
                continue
        r = cmd.islower(); c = cmd.lower(); ox, oy = (x, y) if r else (0, 0)
        if c == "m":
            if cur:
                rings.append(cur)
            x, y = ox + n(), oy + n(); cur = [(x, y)]; cmd = "l" if r else "L"; continue
        if not cur:
            cur = [(x, y)]
        if c == "l": x, y = ox + n(), oy + n()
        elif c == "h": x = ox + n()
        elif c == "v": y = oy + n()
        else:
            if c == "c": c1 = (ox + n(), oy + n())
            else: c1 = (2 * x - last[0], 2 * y - last[1]) if last else (x, y)
            c2 = (ox + n(), oy + n()); e = (ox + n(), oy + n())
            for k in (0.25, 0.5, 0.75):
                a, b, cc, dd = (1-k)**3, 3*k*(1-k)**2, 3*k*k*(1-k), k**3
                cur.append((a*x + b*c1[0] + cc*c2[0] + dd*e[0], a*y + b*c1[1] + cc*c2[1] + dd*e[1]))
            x, y = e; last = c2; cur.append(e); continue
        last = None; cur.append((x, y))
    if cur:
        rings.append(cur)
    return rings


def rings_area(rings):
    g = Polygon()
    for r in rings:  # even-odd, matching how the maps draw holes
        if len(r) > 3:
            g = g.symmetric_difference(make_valid(Polygon(r)))
    return polys(make_valid(g))


def control_map(month):
    """Return ({(side, status): polygon in lon/lat}, worst city error km, all errors)."""
    root = ET.parse(CACHE / "control" / f"{month}.svg").getroot()
    tag = lambda e: e.tag.split("}")[-1]
    group = lambda name: next(e for e in root.iter() if e.get("id") == name)
    circles = [(float(c.get("cx")), float(c.get("cy"))) for c in group("L_Constant").iter() if tag(c) == "circle"][:14]
    fwd = Transformer.from_crs("EPSG:4326", LCC, always_xy=True)
    P = np.array([fwd.transform(lo, la) for _, lo, la in CITIES]); C = np.array(circles)
    A = np.zeros((28, 4)); A[:14, 0] = P[:, 0]; A[:14, 2] = 1; A[14:, 1] = P[:, 1]; A[14:, 3] = 1
    sx, sy, tx, ty = np.linalg.lstsq(A, np.r_[C[:, 0], C[:, 1]], rcond=None)[0]
    inv = Transformer.from_crs(LCC, "EPSG:4326", always_xy=True)
    back = lambda x, y: inv.transform((np.asarray(x) - tx) / sx, (np.asarray(y) - ty) / sy)
    errs = {}
    for (name, lo, la), (cx, cy) in zip(CITIES, circles):
        a, b = back(cx, cy)
        errs[name] = math.hypot((a - lo) * math.cos(math.radians(la)), b - la) * 111.2
    out = {}
    for e in group("Countries").iter():
        key = FILLS.get((e.get("fill") or "").upper())
        if not key:
            continue
        if tag(e) == "path":
            g = rings_area(path_rings(e.get("d")))
        elif tag(e) == "polygon":
            v = [float(q) for q in re.findall(r"-?[\d.]+", e.get("points"))]
            g = rings_area([list(zip(v[::2], v[1::2]))])
        else:
            continue
        out.setdefault(key, []).append(polys(make_valid(transform(back, g))))
    return {k: unary_union(v) for k, v in out.items()}, errs
