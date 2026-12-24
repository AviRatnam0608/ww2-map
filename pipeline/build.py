"""Build public/data/control.json and fronts.json: one map state per story step."""
import json, math, pathlib
from multiprocessing import Pool
from shapely import affinity, coverage_simplify, get_num_coordinates, set_precision, to_geojson
from shapely.geometry import MultiLineString, Point, Polygon, box
from shapely.ops import linemerge, unary_union
import fronts, geo

OUT = geo.ROOT.parent / "public" / "data"
STEPS = ["1939-09-01", "1939-09-03", "1939-09-09", "1939-09-17", "1939-09-28", "1939-10-06",
         "1939-10-14", "1939-11-30", "1939-12-13",
         "1940-02-11", "1940-02-16", "1940-03-13", "1940-04-09", "1940-05-10", "1940-05-21", "1940-05-26", "1940-06-14", "1940-06-25"]
MONTH = {"1939-09-28": "1939-09", "1939-10-06": "1939-10"}
OVERLAPS = {2839234, 2694422, 2694430}  # border lines and a mis-dated duplicate

AXIS = {"German Reich", "Slovak Republic", "Slovak State"}
OCCUPIED_1940 = {"Military Administration in Belgium and Northern France", "Alsace-Lorraine", "Occupied France"}
AXIS_ALIGNED = {"Italy", "Italian protectorate of Albania", "Italian Libya", "Italian Islands of the Aegean"}
WEST = {"United Kingdom", "French Republic", "French protectorate in Morocco", "French protectorate of Tunisia",
        "British Cyprus", "Crown Colony of Malta", "Palestine Mandate", "Emirate of Transjordan", "Gibraltar",
        "Lebanese Republic", "Syrian Republic", "Guernsey", "Jersey", "Isle of Man"}


LOW = {"Belgium", "Kingdom of the Netherlands", "Luxembourg"}
VICHY = {"French protectorate in Morocco", "French protectorate of Tunisia", "Lebanese Republic", "Syrian Republic", "French State"}
BALTIC = {"Estonia", "Latvia", "Lithuania"}


def side(name, d):
    """(side, status). 'aligned' = committed to a side but not at war yet."""
    if name in AXIS: return "axis", "home"
    if d >= "1940-04-09" and name == "Denmark": return "axis", "occupied"
    if d >= "1940-04-09" and name == "Norway": return ("allied", "home") if d < "1940-06-10" else ("axis", "occupied")
    if d >= "1940-05-10" and name in LOW: return ("allied", "home") if d < "1940-05-28" else ("axis", "occupied")
    if d >= "1940-06-25" and name in VICHY: return "neutral", "home"  # Vichy France and its empire left the war
    if name in OCCUPIED_1940: return "axis", "occupied"
    if d >= "1940-06-17" and name in BALTIC: return "soviet", "occupied"
    if name in AXIS_ALIGNED: return "axis", "home" if d >= "1940-06-10" else "aligned"
    if name in WEST: return "allied", "home" if d >= "1939-09-03" else "aligned"
    if name == "Poland": return "allied", "home"
    if name == "Soviet Union": return "soviet", "home"
    if name == "Finland" and "1939-11-30" <= d < "1940-03-13": return "finland", "home"  # at war, but with neither side
    return "neutral", "home"


def polities(d):
    idx = json.loads((geo.CACHE / "ohm_index.json").read_text())
    out = {}
    for e in idx:
        t = e["tags"]
        # Poland is kept on its last day so the final partition can be drawn over it
        end_ok = t.get("end_date", "9999") > d or (t.get("name:en") == "Poland" and t.get("end_date") == d)
        if e["id"] in OVERLAPS or not (t.get("start_date", "0") <= d and end_ok):
            continue
        g = geo.assemble(e["id"])
        if not g.is_empty:
            out[t.get("name:en") or t["name"]] = g
    return out


def lines(g):
    if g.is_empty: return MultiLineString()
    parts = [p for p in getattr(g, "geoms", [g]) if p.geom_type in ("LineString", "MultiLineString", "LinearRing")]
    m = unary_union(parts)
    return linemerge(m) if m.geom_type == "MultiLineString" else m


def split_1940(cells, d):
    """Divide Finland, Norway, the Low Countries and France between the two armies."""
    out = []
    for g, s, st, name in cells:
        held = None
        if name == "Finland" and d in fronts.FINLAND_TAKEN:
            gone = geo.polys(g.intersection(unary_union([Polygon(p).buffer(0) for p in fronts.FINLAND_TAKEN[d]])))
            out += [[geo.polys(g.difference(gone)), s, st, name], [gone, "soviet", "occupied", name]]
            continue
        if name == "Norway" and d in fronts.NORWAY_TAKEN:
            spots, south = fronts.NORWAY_TAKEN[d]
            km = lambda lo, la, r: affinity.scale(Point(lo, la).buffer(r / 111.2), 1 / math.cos(math.radians(la)), 1)
            taken = [km(*p) for p in spots] + ([box(-20, 40, 50, south)] if south else [])
            held = geo.polys(g.difference(unary_union(taken)))
        elif d in fronts.WEST_HELD and name in LOW | {"French Republic"}:
            north, south = fronts.WEST_HELD[d]
            areas = [Polygon(p).buffer(0) for p in north if name != "Luxembourg"] + ([Polygon(south).buffer(0)] if name == "French Republic" else [])
            held = geo.polys(g.intersection(unary_union(areas))) if areas else Polygon()
        if held is None: out.append([g, s, st, name])
        else: out += [[held, "allied", "home", name], [geo.polys(g.difference(held)), "axis", "occupied", name]]
    return out


def state(d):
    land, P = geo.land(), polities(d)
    P.setdefault("Free City of Danzig", geo.assemble(2691478))  # annexed 1 Sep; OHM leaves a gap until 26 Oct
    if "Poland" not in P:  # after the partition: 1939 Poland, less what its neutral neighbours were given
        P["Poland"] = geo.polys(polities("1939-10-06")["Poland"].difference(unary_union([P["Lithuania"], P["Slovak Republic"]])))
    poland = P["Poland"]
    if d >= "1939-10-06":  # OHM already gives the east to the USSR on this date
        P["Soviet Union"] = P["Soviet Union"].difference(poland)
    if d == "1940-06-25":  # the armistice: Germany holds the north and west, Vichy the rest
        before = polities("1940-06-14")
        P["Latvia"] = before["Latvia"]  # OHM has no entry between the Soviet occupation and annexation
        fr, free = P["French State"], Polygon(fronts.FREE_ZONE).buffer(0)
        P["Alsace-Lorraine"] = geo.polys(before["French Republic"].difference(unary_union([fr, P["Military Administration in Belgium and Northern France"]]).buffer(0.003)))
        P["Occupied France"], P["French State"] = geo.polys(fr.difference(free)), geo.polys(fr.intersection(free))
    cells, certain = [], True
    small_first = sorted(P.items(), key=lambda kv: kv[1].area)
    taken = Polygon()
    for name, g in small_first:
        g = geo.polys(g.difference(taken)); taken = taken.union(g)
        if name == "Poland" or (name == "Free City of Danzig"):
            continue
        s, st = side(name, d)
        cells.append([geo.polys(g.intersection(land)), s, st, name])
    if "Free City of Danzig" in P:
        cells.append([geo.polys(P["Free City of Danzig"].intersection(land)), "axis", "home", "Danzig"])
    pl = geo.polys(poland.intersection(land))
    held = pl
    if d in fronts.POLISH_HELD:
        held = geo.polys(pl.intersection(unary_union([Polygon(r).buffer(0) for r in fronts.POLISH_HELD[d]])))
        rest = geo.polys(pl.difference(held)); certain = False
        ussr = geo.polys(rest.intersection(Polygon(fronts.SOVIET_17))) if d == "1939-09-17" else Polygon()
        cells += [[geo.polys(rest.difference(ussr)), "axis", "occupied", "Poland"], [ussr, "soviet", "occupied", "Poland"]]
    elif d in MONTH:
        m, _ = geo.control_map(MONTH[d])
        # Soviet share = whatever the map does not give the Axis. (The end-of-October map already
        # shows Wilno as Lithuanian, which only happened on 28 October.)
        ax = unary_union([g for (sd, _), g in m.items() if sd == "axis"]).buffer(0.05)
        rest = geo.polys(pl.difference(ax))
        ussr = unary_union([p for p in getattr(rest, "geoms", [rest]) if p.area > 0.3])
        held = geo.polys(unary_union([Polygon(fronts.HEL), Polygon(fronts.MODLIN)]).intersection(pl)) if d == "1939-09-28" else Polygon()
        cells += [[geo.polys(pl.difference(ussr).difference(held)), "axis", "occupied", "Poland"], [ussr, "soviet", "occupied", "Poland"]]
    elif d >= "1939-10-14":  # the agreed line, from OHM. Wilno is Soviet-held until Lithuania gets it on 28 October
        ussr = geo.polys(pl.difference(polities("1939-11-30")["German Reich"].buffer(0.002))); held = Polygon()
        cells += [[geo.polys(pl.difference(ussr)), "axis", "occupied", "Poland"], [ussr, "soviet", "occupied", "Poland"]]
    cells.append([held, "allied", "home", "Poland"])
    cells = [c for c in split_1940(cells, d) if not c[0].is_empty]

    simp = coverage_simplify([c[0] for c in cells], 0.012)
    for c, g in zip(cells, simp):
        # drop specks that only add file size, but never drop a whole feature
        ps = [p for p in getattr(g, "geoms", [g]) if p.area > 0.0012] or [max(getattr(g, "geoms", [g]), key=lambda p: p.area)]
        c[0] = geo.polys(set_precision(unary_union(ps), 0.001))

    pick = lambda f: geo.polys(unary_union([c[0] for c in cells if f(c)]))
    enemy_axis = pick(lambda c: c[1] == "axis" and c[2] != "aligned").buffer(0.004)
    enemy_sov = pick(lambda c: c[1] == "soviet" and d >= "1939-09-17").buffer(0.004)
    pol = pick(lambda c: c[1] == "allied" and c[3] == "Poland")
    front = [("axis", lines(pol.boundary.intersection(enemy_axis))), ("soviet", lines(pol.boundary.intersection(enemy_sov)))]
    finn = pick(lambda c: c[1] == "finland")
    if not finn.is_empty:  # on the first day of the Winter War the front is the border itself
        front.append(("soviet", lines(finn.boundary.intersection(enemy_sov).difference(Polygon(fronts.LADOGA))), "estimated" if d in fronts.FINLAND_TAKEN else "documented"))
    if d >= "1940-04-09":
        west = pick(lambda c: c[1] == "allied" and c[2] == "home")
        ln = lines(west.boundary.intersection(enemy_axis))
        north, main_front = box(0, 57, 40, 72), box(-10, 36.5, 20, 57)
        front.append(("axis", lines(ln.intersection(north)), "estimated"))
        if d >= "1940-05-10":  # on 10 May the attack is only just crossing the border
            front.append(("axis", lines(ln.intersection(main_front)), "documented" if d == "1940-05-10" else "estimated"))
    demarc = lines(pick(lambda c: c[1:] == ["axis", "occupied", "Poland"]).boundary.intersection(
        pick(lambda c: c[1:] == ["soviet", "occupied", "Poland"]).buffer(0.004)))
    if d == "1940-06-25":
        demarc = lines(unary_union([demarc, lines(pick(lambda c: c[3] == "Occupied France").boundary.intersection(pick(lambda c: c[3] == "French State").buffer(0.004)))]))
    whole = {n: geo.polys(unary_union([c[0] for c in cells if c[3] == n])) for n in sorted({c[3] for c in cells})}
    names = list(whole)
    border = []  # one line per pair of neighbours, so unchanged borders are stored once
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            if whole[a].distance(whole[b]) < 0.002:
                ln = lines(whole[a].boundary.intersection(whole[b].boundary.buffer(0.004)))
                if ln.length > 0.02:
                    border.append((f"{a} / {b}", ln))
    return d, cells, front, demarc, border, "documented" if certain else "estimated"


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with Pool(8) as p:
        states = p.map(state, STEPS, chunksize=1)
    feats, lfeats = {}, {}

    def put(store, geom, props, i):
        if geom.is_empty: return
        k = to_geojson(geom) + json.dumps(props, sort_keys=True)
        f = store.setdefault(k, {"type": "Feature", "properties": {**props, "steps": []}, "geometry": json.loads(to_geojson(geom))})
        f["properties"]["steps"].append(i)
    for i, (d, cells, front, demarc, border, cert) in enumerate(states):
        for g, s, st, name in cells:
            put(feats, g, {"side": s, "status": st, "name": name}, i)
        for s, g, *own in front:
            put(lfeats, set_precision(g, 0.001), {"kind": "front", "against": s, "certainty": own[0] if own else cert}, i)
        put(lfeats, set_precision(demarc, 0.001), {"kind": "demarcation", "certainty": cert}, i)
        for pair, ln in border:
            put(lfeats, set_precision(ln, 0.001), {"kind": "border", "pair": pair, "certainty": "documented"}, i)
    for name, store in (("control", feats), ("lines", lfeats)):
        f = OUT / f"{name}.json"
        f.write_text(json.dumps({"type": "FeatureCollection", "steps": STEPS, "features": list(store.values())}, separators=(",", ":"), ensure_ascii=False))
        print(f.name, len(store), "features", f.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
