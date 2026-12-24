"""Download raw sources into pipeline/cache (skips anything already there)."""
import json, pathlib, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

CACHE = pathlib.Path(__file__).parent / "cache"
UA = {"User-Agent": "ww2-atlas-pipeline/2.0"}
OVERPASS = "https://overpass-api.openhistoricalmap.org/api/interpreter"
FIRST, LAST = "1938-03-01", "1941-12-31"


def get(url, data=None, timeout=120, tries=3):
    for i in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, data, UA), timeout=timeout).read()
        except Exception as e:
            if i == tries - 1:
                raise
            print("retry", e, file=sys.stderr)
            time.sleep(20 * (i + 1))


def overpass(q):
    return json.loads(get(OVERPASS, urllib.parse.urlencode({"data": q}).encode()))


def borders():
    out = CACHE / "ohm"
    out.mkdir(parents=True, exist_ok=True)
    idx = CACHE / "ohm_index.json"
    if not idx.exists():
        r = overpass('[out:json][timeout:100];relation["boundary"="administrative"]["admin_level"="2"](29,-12,71,50);out tags;')
        keep = [e for e in r["elements"]
                if e["tags"].get("start_date", "0") <= LAST and e["tags"].get("end_date", "9999") >= FIRST]
        idx.write_text(json.dumps(keep))
    todo = [e["id"] for e in json.loads(idx.read_text()) if not (out / f"{e['id']}.json").exists()]
    print("border relations to fetch:", len(todo))

    def one(i):
        r = overpass(f"[out:json][timeout:100];relation({i});out geom;")
        (out / f"{i}.json").write_text(json.dumps(r["elements"][0]))
    with ThreadPoolExecutor(2) as ex:  # keep load on the public server low
        list(ex.map(one, todo))


# administrations too small or too far away to matter on the Asia map, and duplicates of the Soviet Union
ASIA_SKIP = {2906073, 2831873, 2848182, 2965458, 2961649, 2901216, 2901231, 2694462, 2822863, 2874803, 2889933,
             2848248, 2848241, 2848256, 2848258, 2848811, 2851878}


def asia_borders():
    idx = CACHE / "ohm_asia_index.json"
    if not idx.exists():
        r = overpass('[out:json][timeout:50];relation["boundary"="administrative"]["admin_level"="2"](-11,72,54,150);out tags;')
        idx.write_text(json.dumps([e for e in r["elements"] if e["tags"].get("start_date", "0") <= LAST and e["tags"].get("end_date", "9999") >= "1939-08-01"]))
    for e in json.loads(idx.read_text()):
        f = CACHE / "ohm" / f"{e['id']}.json"
        if e["id"] not in ASIA_SKIP and not f.exists():
            f.write_text(json.dumps(overpass(f"[out:json][timeout:100];relation({e['id']});out geom;")["elements"][0]))


def control_maps():
    out = CACHE / "control"
    out.mkdir(parents=True, exist_ok=True)
    months = [(m, 1939) for m in range(8, 13)] + [(m, 1940) for m in range(1, 13)]
    for m, y in months:
        f = out / f"{y}-{m:02}.svg"
        if not f.exists():
            f.write_bytes(get(f"https://commons.wikimedia.org/wiki/Special:FilePath/Second_World_War_Europe_{m:02}_{y}_de.svg"))
            time.sleep(12)  # Wikimedia rate-limits faster clients


def natural_earth():
    for n in ("ne_10m_land", "ne_10m_minor_islands", "ne_10m_lakes"):
        f = CACHE / f"{n}.geojson"
        if not f.exists():
            f.write_bytes(get(f"https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/{n}.geojson"))


if __name__ == "__main__":
    CACHE.mkdir(exist_ok=True)
    with ThreadPoolExecutor(3) as ex:
        for f in [ex.submit(fn) for fn in (borders, control_maps, natural_earth)]:
            f.result()
    asia_borders()
