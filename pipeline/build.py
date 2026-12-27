"""Build public/data/control-YEAR.json and lines-YEAR.json: one map state per story date.
A shape goes in the file of the year it first appears, so a date needs the files up to its own year and nothing is sent twice.
With dates as arguments, only those are worked out again; run it without any before publishing."""
import json, math, pathlib, pickle, sys
from multiprocessing import Pool
from shapely import affinity, coverage_simplify, make_valid, set_precision, to_geojson
from shapely.geometry import MultiLineString, Point, Polygon, box, shape
from shapely.ops import linemerge, unary_union
import fronts, geo

OUT = geo.ROOT.parent / "public" / "data"
STEPS = ["1939-09-01", "1939-09-03", "1939-09-09", "1939-09-16", "1939-09-17", "1939-09-28", "1939-10-06",
         "1939-10-14", "1939-11-30", "1939-12-13",
         "1940-02-11", "1940-02-16", "1940-03-13", "1940-04-09", "1940-05-10", "1940-05-21", "1940-05-26", "1940-06-14", "1940-06-25",
         "1940-07-10", "1940-08-13", "1940-09-07", "1940-09-27", "1940-10-28", "1940-11-03", "1940-11-11", "1940-11-14", "1940-11-16", "1940-12-09",
         "1941-01-22", "1941-04-06", "1941-04-14", "1941-05-20", "1941-05-27",
         "1941-06-22", "1941-07-08", "1941-07-16", "1941-07-28", "1941-09-08", "1941-09-16", "1941-09-29",
         "1941-10-14", "1941-12-05", "1941-12-07", "1941-12-08", "1941-12-25"]
# The story looks elsewhere on these dates (Asia, Hawaii, the Warsaw Ghetto, Chełmno), so Europe keeps an earlier picture.
EUROPE_AS_ON = {"1939-09-16": "1939-09-09", "1940-11-16": "1940-11-14", "1941-07-28": "1941-07-16", **dict.fromkeys(["1941-12-07", "1941-12-08", "1941-12-25"], "1941-12-05")}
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
YUGOSLAVIA = {"Kingdom of Yugoslavia", "Independent State of Croatia", "Territory of the Military Commander in Serbia", "Governorate of Montenegro"}


def side(name, d):
    """(side, status). 'aligned' = committed to a side but not at war yet."""
    if name in AXIS: return "axis", "home"
    if d >= "1940-04-09" and name == "Denmark": return "axis", "occupied"
    if d >= "1940-04-09" and name == "Norway": return ("allied", "home") if d < "1940-06-10" else ("axis", "occupied")
    if d >= "1940-05-10" and name in LOW: return ("allied", "home") if d < "1940-05-28" else ("axis", "occupied")
    if name in {"Lebanese Republic", "Syrian Republic"} and d >= "1941-07-14": return "allied", "occupied"  # taken from Vichy
    if d >= "1940-06-25" and name in VICHY: return "neutral", "home"  # Vichy France and its empire left the war
    if name in OCCUPIED_1940: return "axis", "occupied"
    if d >= "1940-06-17" and name in BALTIC: return "soviet", "occupied"
    if name in AXIS_ALIGNED: return "axis", "home" if d >= "1940-06-10" else "aligned"
    if name in {"Guernsey", "Jersey"} and d >= "1940-07-10": return "axis", "occupied"
    if name == "Kingdom of Hungary" and d >= "1941-04-11": return "axis", "home"  # joined the attack on Yugoslavia
    if name == "Tsardom of Bulgaria" and d >= "1941-03-01": return "axis", "aligned"
    if name in YUGOSLAVIA and d >= "1941-04-06": return ("allied", "home") if d < "1941-04-18" else ("axis", "occupied")
    if name == "Hashemite Kingdom of Iraq" and "1941-05-02" <= d < "1941-05-31": return "axis", "aligned"  # Rashid Ali's government, at war with Britain
    if name == "Kingdom of Romania" and d >= "1941-06-22": return "axis", "home"
    if name in {"Hashemite Kingdom of Iraq", "Iran"} and d >= ("1941-05-31" if name != "Iran" else "1941-08-31"): return "allied", "aligned"
    if name == "Finland" and d >= "1941-06-25": return "finland", "home"
    if name == "Kingdom of Hungary" and d >= "1940-11-20" or name == "Kingdom of Romania" and d >= "1940-11-23": return "axis", "aligned"
    if name == "Greece" and d >= "1940-10-28": return ("allied", "home") if d < "1941-06-01" else ("axis", "occupied")
    if name == "Kingdom of Egypt" and d >= "1940-06-10": return "allied", "aligned"  # officially neutral, but defended by British troops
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
    if d in fronts.EAST_TAKEN:
        area = lambda ps: unary_union([Polygon(p).buffer(0) for p in ps])
        west, finns = area(fronts.EAST_TAKEN[d]).difference(area(fronts.EAST_HOLDS.get(d, []))), area([fronts.FINNS_TAKEN[d]] if d in fronts.FINNS_TAKEN else [])
        rest = []
        for g, s, st, name in cells:
            if s != "soviet": rest.append([g, s, st, name]); continue
            for part, a, b in ((g.intersection(finns), "finland", "occupied"), (g.intersection(west).difference(finns), "axis", "occupied"), (g.difference(west).difference(finns), s, st)):
                rest.append([geo.polys(part), a, b, name])
        cells = [c for c in rest if not c[0].is_empty]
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
        elif name == "Kingdom of Yugoslavia" and d in fronts.YUGOSLAVIA_HELD:
            held = geo.polys(g.intersection(Polygon(fronts.YUGOSLAVIA_HELD[d])))
        elif name == "Greece" and d in fronts.GREECE_HELD:
            held = geo.polys(g.intersection(unary_union([Polygon(p).buffer(0) for p in fronts.GREECE_HELD[d]])))
        elif name == "Italian Libya" and d in fronts.LIBYA_TAKEN:
            own = fronts.LIBYA_TAKEN[d]
            gone = geo.polys(g.intersection(unary_union([Polygon(p).buffer(0) for p in (own if isinstance(own[0], list) else [own])])))
            out += [[geo.polys(g.difference(gone)), s, st, name], [gone, "allied", "occupied", name]]
            continue
        elif name == "Greece" and d in fronts.GREECE_TAKEN:
            held = geo.polys(g.difference(Polygon(fronts.GREECE_TAKEN[d]).buffer(0)))
        elif name == "Kingdom of Egypt" and "1940-09-16" <= d <= "1940-12-09":
            gone = Polygon(fronts.EGYPT_TAKEN)
            out += [[geo.polys(g.difference(gone)), s, st, name], [geo.polys(g.intersection(gone)), "axis", "occupied", name]]
            continue
        elif name == "Italian protectorate of Albania" and d in fronts.ALBANIA_TAKEN:
            gone = Polygon(fronts.ALBANIA_TAKEN[d]).buffer(0)
            out += [[geo.polys(g.difference(gone)), s, st, name], [geo.polys(g.intersection(gone)), "allied", "occupied", name]]
            continue
        if held is None: out.append([g, s, st, name])
        else: out += [[held, "allied", "home", name], [geo.polys(g.difference(held)), "axis", "occupied", name]]
    return out


def state(d):
    land, P = geo.land(), polities(d)
    if d >= "1940-06-17":  # still drawn as occupied after the USSR annexed them in August, like eastern Poland
        baltic = polities("1940-06-14"); P |= {n: baltic[n] for n in BALTIC | {"Luxembourg"}}  # Luxembourg: OHM merges it into Germany too early
    if d >= "1941-04-06":  # conquered land in the Balkans keeps its old outline, drawn as occupied, whoever annexed it
        before = polities("1941-04-05")
        P |= {n: before[n] for n in ("Kingdom of Yugoslavia", "Greece", "Tsardom of Bulgaria", "Italy", "German Reich", "Italian protectorate of Albania")}
        for n in YUGOSLAVIA - {"Kingdom of Yugoslavia"}:  # its successors, once the country has been broken up
            if d < "1941-04-22": P.pop(n, None)
            elif n in P: P[n] = geo.polys(P[n].intersection(P["Kingdom of Yugoslavia"]))
    if d > "1941-06-22":  # land taken from the USSR is drawn as occupied, not as part of Romania or Germany
        before = polities("1941-06-22"); P |= {n: before[n] for n in ("Soviet Union", "Kingdom of Romania", "Kingdom of Hungary")}
    P.setdefault("Free City of Danzig", geo.assemble(2691478))  # annexed 1 Sep; OHM leaves a gap until 26 Oct
    if "Poland" not in P:  # after the partition: 1939 Poland, less what its neutral neighbours were given
        P["Poland"] = geo.polys(polities("1939-10-06")["Poland"].difference(unary_union([P["Lithuania"], P["Slovak Republic"]])))
    poland = P["Poland"]
    if d >= "1939-10-06":  # OHM already gives the east to the USSR on this date
        P["Soviet Union"] = P["Soviet Union"].difference(poland)
    if d >= "1940-06-25":  # the armistice: Germany holds the north and west, Vichy the rest
        before = polities("1940-06-14")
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
        west = pick(lambda c: c[1] == "allied" and (c[2] != "aligned" or c[3] == "Kingdom of Egypt"))
        ln = lines(west.boundary.intersection(enemy_axis))
        north, main_front, south = box(0, 57, 40, 72), box(-10, 36.5, 19 if d < "1941" else 13, 57), box(19 if d < "1941" else 13, 29, 36, 41.5 if d < "1941" else 47)
        front.append(("axis", lines(ln.intersection(north)), "estimated"))
        if d >= "1940-05-10":  # on 10 May the attack is only just crossing the border
            front.append(("axis", lines(ln.intersection(main_front)), "documented" if d == "1940-05-10" else "estimated"))
        if d >= "1940-09-16":  # Egypt, and from 28 October Greece. On the first day the Greek front is the border itself
            front.append(("axis", lines(ln.intersection(south)), "documented" if d in ("1940-10-28", "1941-04-06") else "estimated"))
    if d >= "1941-06-22":  # on the first day the front is the border itself; Hungary joined on 27 June
        foe = pick(lambda c: c[1] == "axis" and c[2] != "aligned" and (d > "1941-06-22" or c[3] != "Kingdom of Hungary") or c[1] == "finland").buffer(0.004)
        front.append(("axis", lines(pick(lambda c: c[1] == "soviet").boundary.intersection(foe)), "documented" if d == "1941-06-22" else "estimated"))
    demarc = lines(pick(lambda c: c[1:] == ["axis", "occupied", "Poland"]).boundary.intersection(
        pick(lambda c: c[1:] == ["soviet", "occupied", "Poland"]).buffer(0.004))) if d < "1941-06-22" else MultiLineString()
    if d >= "1940-06-25":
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


def asia(d):
    """China, Japan and their neighbours, on the dates the story goes there."""
    on = min(d, "1940-09-27")  # the index of borders is only complete to 1940, and nothing here moved in 1941 but the armies
    land, P = geo.land(geo.ASIA), {}
    for e in json.loads((geo.CACHE / "ohm_asia_index.json").read_text()):
        t = e["tags"]
        if (geo.CACHE / "ohm" / f"{e['id']}.json").exists() and t.get("start_date", "0") <= on < t.get("end_date", "9999"):
            P[t.get("name:en") or t["name"]] = geo.assemble(e["id"], geo.ASIA)
    british = {"Australia", "Colony of the Straits Settlement", "Federated Malay States", "North Borneo"}
    late, cells, taken, war = d >= "1940-06-25", [], Polygon(), d >= "1941-12-08"
    lost = {"Commonwealth of the Philippines": fronts.PHILIPPINES_TAKEN, "British Burma": [fronts.BURMA_TAKEN], **dict.fromkeys(
        ["Federated Malay States", "Kelantan Protectorate", "Trengganu Protectorate", "Kedah Protectorate", "Perlis Protectorate", "Colony of the Straits Settlement"], [fronts.MALAYA_TAKEN])}
    for name, g in sorted(P.items(), key=lambda kv: kv[1].area):
        g, taken = geo.polys(g.difference(taken).intersection(land)), taken.union(g)
        if g.is_empty: continue
        if name == "China":
            gone = geo.polys(g.intersection(unary_union([Polygon(p).buffer(0) for p in fronts.CHINA_TAKEN[d]])))
            cells += [[geo.polys(g.difference(gone)), "china", "home", name], [gone, "axis", "occupied", name]]
        elif war and name in lost:
            gone = geo.polys(g.intersection(unary_union([Polygon(p).buffer(0) for p in lost[name]])))
            cells += [c for c in ([geo.polys(g.difference(gone)), "allied", "home", name], [gone, "axis", "occupied", name]) if not c[0].is_empty]
        elif war and name in {"British Hong Kong", "British concession in Tianjin", "British Protectorate of Sarawak", "British Protectorate of Brunei", "United States"}:
            cells.append([g, "axis", "occupied", name])  # of the United States only Guam is on this map
        elif war and name == "Thailand": cells.append([g, "axis", "aligned", name])  # let Japan's army through on 8 December, allied with it from the 21st
        elif name == "Empire of Japan": cells.append([g, "axis", "home", name])
        elif name == "Manchukuo": cells.append([g, "axis", "occupied", name])
        elif name == "Soviet Union": cells.append([g, "soviet", "home", name])
        elif name in {"Mongolian People's Republic", "Tuvan People's Republic"}: cells.append([g, "soviet", "aligned", name])
        elif name.startswith("British") or name in british or name.endswith("Protectorate"): cells.append([g, "allied", "home", name])
        elif name == "Indochinese Union" and d >= "1941-07-28": cells.append([g, "axis", "occupied", name])
        elif name == "Indochinese Union": cells.append([g, "neutral" if late else "allied", "home", name])  # answers to Vichy from June 1940
        elif name == "Dutch East Indies": cells.append([g, "allied" if late else "neutral", "home", name])
        else: cells.append([g, "neutral", "home", name])
    for c, g in zip(cells, coverage_simplify([c[0] for c in cells], 0.035)):
        ps = [p for p in getattr(g, "geoms", [g]) if p.area > 0.02] or [max(getattr(g, "geoms", [g]), key=lambda p: p.area)]
        c[0] = geo.polys(set_precision(unary_union(ps), 0.001))
    pick = lambda f: geo.polys(unary_union([c[0] for c in cells if f(c)]))
    held = pick(lambda c: c[1:] == ["axis", "occupied", "China"]).union(pick(lambda c: c[3] == "Manchukuo"))
    front = [("axis", lines(pick(lambda c: c[1] == "china").boundary.intersection(held.buffer(0.004))), "estimated")]
    if war:  # Malaya and the Philippines
        ln = lines(pick(lambda c: c[1] == "allied").boundary.intersection(pick(lambda c: c[1] == "axis").buffer(0.004)))
        front += [("axis", lines(ln.intersection(b)), "estimated") for b in (box(99.5, 4, 104, 6.2), box(119, 5, 127, 20))]
    names = sorted({c[3] for c in cells})
    whole = {n: pick(lambda c, n=n: c[3] == n) for n in names}
    border = [(f"{a} / {b}", ln) for i, a in enumerate(names) for b in names[i + 1:] if whole[a].distance(whole[b]) < 0.002
              for ln in [lines(whole[a].boundary.intersection(whole[b].boundary.buffer(0.004)))] if ln.length > 0.05]
    return d, cells, front, MultiLineString(), border, "estimated"


def hawaii(d):
    """The Hawaiian Islands, for Pearl Harbor. They lie far outside the other two maps."""
    frame = box(-161, 18, -154, 23)
    land = [make_valid(shape(f["geometry"])).intersection(frame) for f in json.loads((geo.CACHE / "ne_10m_land.geojson").read_text())["features"] if shape(f["geometry"]).intersects(frame)]
    return d, [[geo.polys(set_precision(unary_union(land), 0.001)), "allied", "home", "Hawaii"]], [], MultiLineString(), [], "documented"


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with Pool(8) as p:
        only, kept = sys.argv[1:], geo.CACHE / "states"
        kept.mkdir(exist_ok=True)

        def work(fn, dates):
            todo = [d for d in dates if not only or d in only or not (kept / f"{fn.__name__}-{d}.pkl").exists()]
            job = p.map_async(fn, todo, chunksize=1)

            def result():
                for s in job.get(): (kept / f"{fn.__name__}-{s[0]}.pkl").write_bytes(pickle.dumps(s))
                return [pickle.loads((kept / f"{fn.__name__}-{d}.pkl").read_bytes()) for d in dates]
            return result
        europe, east = work(state, [d for d in STEPS if d not in EUROPE_AS_ON]), work(asia, list(fronts.CHINA_TAKEN))
        east, got = east(), {s[0]: s for s in europe()}
    states = [(i, got[EUROPE_AS_ON.get(d, d)]) for i, d in enumerate(STEPS)] + [(STEPS.index(s[0]), s) for s in [*east, hawaii("1941-12-07")]]
    feats, lfeats = {}, {}

    def put(store, geom, props, i):
        if geom.is_empty: return
        k = to_geojson(geom) + json.dumps(props, sort_keys=True)
        f = store.setdefault(k, {"type": "Feature", "properties": {**props, "steps": []}, "geometry": json.loads(to_geojson(geom))})
        f["properties"]["steps"].append(i)
    for i, (d, cells, front, demarc, border, cert) in states:
        for g, s, st, name in cells:
            put(feats, g, {"side": s, "status": st, "name": name}, i)
        for s, g, *own in front:
            put(lfeats, set_precision(g, 0.001), {"kind": "front", "against": s, "certainty": own[0] if own else cert}, i)
        put(lfeats, set_precision(demarc, 0.001), {"kind": "demarcation", "certainty": cert}, i)
        for pair, ln in border:
            put(lfeats, set_precision(ln, 0.001), {"kind": "border", "pair": pair, "certainty": "documented"}, i)
    for name, store in (("control", feats), ("lines", lfeats)):
        for n, f in enumerate(store.values()): f["id"] = n
        for year in sorted({d[:4] for d in STEPS}):
            f, own = OUT / f"{name}-{year}.json", [x for x in store.values() if STEPS[min(x["properties"]["steps"])][:4] == year]
            f.write_text(json.dumps({"type": "FeatureCollection", "steps": STEPS, "features": own}, separators=(",", ":"), ensure_ascii=False))
            print(f.name, len(own), "features", f.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
