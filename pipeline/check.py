"""Fail if the built map disagrees with who actually held a town on a date."""
import json, pathlib, sys
from shapely import STRtree
from shapely.geometry import Point, shape
import geo

DATA = geo.ROOT.parent / "public" / "data"
N, X, XO, A, AO, S, SO, XA, AA, F = ("neutral", None), ("axis", "home"), ("axis", "occupied"), ("allied", "home"), ("allied", "occupied"), \
    ("soviet", "home"), ("soviet", "occupied"), ("axis", "aligned"), ("allied", "aligned"), ("finland", "home")
# steps:        1 Sep 3 Sep 9 Sep 17 Sep 28 Sep 6 Oct 14 Oct 30 Nov 13 Dec. None = contested that day, not asserted
TOWNS = {
    "Warsaw": (21.01, 52.23, A, A, A, A, XO, XO), "Modlin": (20.68, 52.44, A, A, A, A, A, XO),
    "Hel": (18.80, 54.61, A, A, A, A, A, XO), "Gdynia": (18.53, 54.50, A, A, A, XO, XO, XO),
    "Danzig": (18.65, 54.35, X, X, X, X, X, X), "Bydgoszcz": (18.0, 53.12, A, A, XO, XO, XO, XO),
    "Częstochowa": (19.12, 50.81, A, XO, XO, XO, XO, XO), "Katowice": (19.02, 50.26, A, None, XO, XO, XO, XO),
    "Kraków": (19.94, 50.06, A, A, XO, XO, XO, XO), "Łódź": (19.46, 51.77, A, A, XO, XO, XO, XO),
    "Poznań": (16.93, 52.41, A, A, A, XO, XO, XO), "Radom": (21.15, 51.40, A, A, XO, XO, XO, XO),
    "Rzeszów": (22.0, 50.04, A, A, XO, XO, XO, XO), "Kutno": (19.36, 52.23, A, A, A, XO, XO, XO),
    "Białystok": (23.16, 53.13, A, A, A, XO, None, SO), "Lublin": (22.57, 51.25, A, A, A, A, None, XO),
    "Lwów": (24.03, 49.84, A, A, A, A, SO, SO), "Wilno": (25.28, 54.69, A, A, A, A, SO, SO),
    "Grodno": (23.83, 53.68, A, A, A, A, SO, SO), "Baranowicze": (26.01, 53.13, A, A, A, SO, SO, SO),
    "Równe": (26.25, 50.62, A, A, A, SO, SO, SO), "Tarnopol": (25.59, 49.55, A, A, A, SO, SO, SO),
    # from Kennedy's maps and text, by date
    "Tczew": (18.78, 54.09, A, XO, XO, XO, XO, XO), "Chojnice": (17.56, 53.70, A, XO, XO, XO, XO, XO),
    "Mława": (20.38, 53.11, A, XO, XO, XO, XO, XO), "Przasnysz": (20.88, 53.02, A, XO, XO, XO, XO, XO),
    "Toruń": (18.60, 53.01, A, A, XO, XO, XO, XO), "Wejherowo": (18.23, 54.60, A, A, XO, XO, XO, XO),
    "Kielce": (20.63, 50.87, A, A, XO, XO, XO, XO), "Przemyśl": (22.77, 49.78, A, A, A, XO, None, None),
    "Brześć": (23.70, 52.10, A, A, A, XO, None, SO), "Kraśnik": (22.22, 50.92, A, A, A, XO, XO, XO),
    "Siedlce": (22.27, 52.17, A, A, A, XO, None, XO), "Tomaszów Lubelski": (23.42, 50.45, A, A, A, XO, None, XO),
    "Oksywie": (18.53, 54.57, A, A, A, A, XO, XO), "Sochaczew side of the Bzura pocket": (20.0, 52.3, A, A, A, A, XO, XO),
    "Berlin": (13.40, 52.52) + (X,) * 6, "Königsberg": (20.5, 54.71) + (X,) * 6, "Vienna": (16.37, 48.21) + (X,) * 6,
    "Prague": (14.43, 50.08) + (X,) * 6, "Bratislava": (17.11, 48.15) + (X,) * 6, "Memel": (21.15, 55.71) + (X,) * 6,
    "Rome": (12.48, 41.90) + (XA,) * 6, "Tirana": (19.82, 41.33) + (XA,) * 6,
    "London": (-0.12, 51.51, AA, A, A, A, A, A), "Paris": (2.35, 48.86, AA, A, A, A, A, A), "Strasbourg": (7.75, 48.58, AA, A, A, A, A, A),
    "Minsk": (27.56, 53.9) + (S,) * 6, "Kiev": (30.52, 50.45) + (S,) * 6, "Leningrad": (30.32, 59.94) + (S,) * 6, "Moscow": (37.62, 55.75) + (S,) * 6,
    **{n: (lo, la) + (N,) * 6 for n, lo, la in [
        ("Bern", 7.45, 46.95), ("Stockholm", 18.07, 59.33), ("Madrid", -3.70, 40.42), ("Lisbon", -9.14, 38.72), ("Dublin", -6.26, 53.35),
        ("Oslo", 10.75, 59.91), ("Copenhagen", 12.55, 55.67), ("Amsterdam", 4.90, 52.37), ("Brussels", 4.35, 50.85), ("Helsinki", 24.94, 60.18),
        ("Vyborg", 28.75, 60.71), ("Tallinn", 24.75, 59.43), ("Riga", 24.11, 56.95), ("Kaunas", 23.90, 54.90), ("Budapest", 19.05, 47.50),
        ("Košice", 21.26, 48.72), ("Bucharest", 26.10, 44.43), ("Chișinău", 28.83, 47.01), ("Belgrade", 20.46, 44.80), ("Sofia", 23.32, 42.70),
        ("Athens", 23.73, 37.98), ("Ankara", 32.86, 39.93)]},
}
LATER = {"Augustów": (SO,) * 3, "Suwałki": (XO,) * 3,  # the last three dates where they differ from 6 October
    "Wilno": (SO, N, N),  # handed to Lithuania on 28 October
    **{n: (N, F, F) for n in ("Helsinki", "Vyborg", "Petsamo", "Suomussalmi", "Sortavala", "Terijoki")},
}
TOWNS |= {n: (lo, la) + (N,) * 6 for n, lo, la in [
    ("Petsamo", 31.17, 69.55), ("Suomussalmi", 28.91, 64.89), ("Sortavala", 30.69, 61.70), ("Terijoki", 29.70, 60.20), ("Tromsø", 18.95, 69.65), ("Narvik", 17.43, 68.44)]}
TOWNS |= {"Murmansk": (33.08, 68.97) + (S,) * 6, "Petrozavodsk": (34.35, 61.79) + (S,) * 6, "Kronstadt": (29.77, 59.99) + (S,) * 6,
          "Kirkwall": (-2.96, 58.98, AA) + (A,) * 5, "Augustów": (22.98, 53.84, A, A, A, None, None, None), "Suwałki": (22.93, 54.10, A, A, A, None, None, None)}
TOWNS = {n: (*v, *LATER.get(n, (v[-1],) * 3)) for n, v in TOWNS.items()}


def main():
    d = json.loads((DATA / "control.json").read_text())
    bad = []
    fs = [(shape(f["geometry"]), f["properties"]) for f in d["features"]]
    n = 0
    for i, step in enumerate(d["steps"]):
        here = [(g, p) for g, p in fs if i in p["steps"]]
        tree = STRtree([g for g, _ in here])
        for name, (lo, la, *want) in TOWNS.items():
            if want[i] is None: continue
            pt = Point(lo, la)
            hit = [here[k][1] for k in tree.query(pt.buffer(0.03), predicate="intersects")]  # 0.03° forgives a simplified coast
            exact = [here[k][1] for k in tree.query(pt, predicate="intersects")] or hit
            got = {(p["side"], p["status"] if p["side"] != "neutral" else None) for p in exact}
            n += 1
            if got != {want[i]}: bad.append(f"{step} {name}: expected {want[i]}, map says {got or 'nothing'}")
        a, b = tree.query([g for g, _ in here], predicate="overlaps")
        for x, y in zip(a, b):
            if x < y:
                area = here[x][0].intersection(here[y][0]).area
                if area > 0.02: bad.append(f"{step} overlap {here[x][1]['name']}/{here[y][1]['name']}: {area:.3f} sq deg")
    for f in sorted((geo.CACHE / "control").glob("*.svg")):
        if f.stem not in {"1939-09", "1939-10"}: continue
        worst = max(geo.control_map(f.stem)[1].items(), key=lambda kv: kv[1])
        n += 1
        if worst[1] > 5: bad.append(f"{f.stem} map conversion off by {worst[1]:.1f} km at {worst[0]}")
    print(f"{n} checks, {len(bad)} failed"); print("\n".join(bad))
    sys.exit(bool(bad))


if __name__ == "__main__":
    main()
