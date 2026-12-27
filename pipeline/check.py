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
    **{n: (N, F, F) for n in ("Helsinki", "Vyborg", "Sortavala")}, "Suomussalmi": (N, F, None),  # fought over in December
    **{n: (N, F, SO) for n in ("Petsamo", "Terijoki")},
}
TOWNS |= {n: (lo, la) + (N,) * 6 for n, lo, la in [
    ("Petsamo", 31.17, 69.55), ("Suomussalmi", 28.91, 64.89), ("Sortavala", 30.69, 61.70), ("Terijoki", 29.70, 60.20), ("Tromsø", 18.95, 69.65), ("Narvik", 17.43, 68.44)]}
TOWNS |= {"Murmansk": (33.08, 68.97) + (S,) * 6, "Petrozavodsk": (34.35, 61.79) + (S,) * 6, "Kronstadt": (29.77, 59.99) + (S,) * 6,
          "Kirkwall": (-2.96, 58.98, AA) + (A,) * 5, "Augustów": (22.98, 53.84, A, A, A, None, None, None), "Suwałki": (22.93, 54.10, A, A, A, None, None, None)}
TOWNS = {n: (*v, *LATER.get(n, (v[-1],) * 3)) for n, v in TOWNS.items()}

# 1940:       13 Mar 9 Apr 10 May 21 May 26 May 14 Jun 25 Jun. Towns not listed keep their December holder.
_nl, _low, _fr = (N, N, A, XO, XO, XO, XO), (N, N, A, XO, XO, XO, XO), (A,) * 6
Y1940 = {
    "Helsinki": (N,) * 7, "Petsamo": (N,) * 7, "Suomussalmi": (N,) * 7,
    **{n: (S,) * 7 for n in ("Vyborg", "Sortavala", "Terijoki")},  # ceded by the Moscow treaty
    "Copenhagen": (N,) + (XO,) * 6, "Oslo": (N,) + (XO,) * 6, "Tromsø": (N, A, A, A, A, XO, XO), "Narvik": (N, XO, XO, XO, XO, XO, XO),
    "Amsterdam": _nl, "Brussels": _low, "Paris": (A, A, A, A, A, XO, XO), "Strasbourg": (A, A, A, A, A, A, XO),
    "Rome": (XA,) * 5 + (X, X), "Tirana": (XA,) * 5 + (X, X),
    "Tallinn": (N,) * 6 + (SO,), "Riga": (N,) * 6 + (SO,), "Kaunas": (N,) * 6 + (SO,), "Wilno": (N,) * 6 + (SO,),
}
TOWNS |= {n: (lo, la) + b * 9 + w for n, lo, la, b, w in [
    ("Aalborg", 9.92, 57.05, (N,), (N,) + (XO,) * 6), ("Bergen", 5.33, 60.39, (N,), (N,) + (XO,) * 6), ("Trondheim", 10.40, 63.43, (N,), (N,) + (XO,) * 6),
    ("Stavanger", 5.73, 58.97, (N,), (N,) + (XO,) * 6), ("Lillehammer", 10.47, 61.12, (N,), (N, A, XO, XO, XO, XO, XO)), ("Åndalsnes", 7.69, 62.57, (N,), (N, A, XO, XO, XO, XO, XO)),
    ("Namsos", 11.50, 64.47, (N,), (N, A, XO, XO, XO, XO, XO)), ("Mosjøen", 13.19, 65.84, (N,), (N, A, A, XO, XO, XO, XO)), ("Bodø", 14.40, 67.28, (N,), (N, A, A, A, A, XO, XO)),
    ("Rotterdam", 4.48, 51.92, (N,), _nl), ("Middelburg", 3.61, 51.50, (N,), _nl), ("Luxembourg", 6.13, 49.61, (N,), _low), ("Antwerp", 4.40, 51.22, (N,), _low), ("Liège", 5.57, 50.63, (N,), _low),
    ("Ostend", 2.92, 51.22, (N,), (N, N, A, A, A, XO, XO)), ("Ypres", 2.89, 50.85, (N,), (N, N, A, A, A, XO, XO)),
]}
_w = lambda *v: (A,) * 3 + v  # 21 May, 26 May, 14 June, 25 June
FRANCE = [("Dunkirk", 2.38, 51.03, _w(A, A, XO, XO)), ("Lille", 3.06, 50.63, _w(A, A, XO, XO)), ("Boulogne", 1.62, 50.72, _w(A, XO, XO, XO)), ("Saint-Omer", 2.26, 50.75, _w(A, None, XO, XO)),
    ("Abbeville", 1.83, 50.11, _w(XO, XO, XO, XO)), ("Cambrai", 3.23, 50.17, _w(XO, XO, XO, XO)), ("Saint-Quentin", 3.29, 49.85, _w(XO, XO, XO, XO)), ("Laon", 3.62, 49.56, _w(XO, XO, XO, XO)),
    ("Sedan", 4.94, 49.70, _w(XO, XO, XO, XO)), ("Rouen", 1.10, 49.44, _w(A, A, XO, XO)), ("Reims", 4.03, 49.25, _w(A, A, XO, XO)), ("Le Havre", 0.13, 49.50, _w(A, A, XO, XO)),
    ("Versailles", 2.13, 48.80, _w(A, A, XO, XO)), ("Verdun", 5.38, 49.16, _w(A, A, A, XO)), ("Metz", 6.18, 49.12, _w(A, A, A, XO)), ("Orléans", 1.91, 47.90, _w(A, A, A, XO)),
    ("Dijon", 5.04, 47.32, _w(A, A, A, XO)), ("Brest", -4.49, 48.39, _w(A, A, A, XO)), ("Cherbourg", -1.62, 49.63, _w(A, A, A, XO)), ("Bordeaux", -0.58, 44.84, _w(A, A, A, XO)),
    ("Angoulême", 0.16, 45.65, _w(A, A, A, XO)), ("Poitiers", 0.34, 46.58, _w(A, A, A, XO)), ("Bourges", 2.40, 47.08, _w(A, A, A, XO)), ("Biarritz", -1.55, 43.47, _w(A, A, A, XO)),
    ("Vichy", 3.43, 46.13, _w(A, A, A, N)), ("Lyon", 4.84, 45.76, _w(A, A, A, N)), ("Marseille", 5.37, 43.30, _w(A, A, A, N)), ("Toulouse", 1.44, 43.60, _w(A, A, A, N)),
    ("Limoges", 1.26, 45.83, _w(A, A, A, N)), ("Châteauroux", 1.69, 46.81, _w(A, A, A, N)), ("Pau", -0.37, 43.30, _w(A, A, A, N)), ("Algiers", 3.06, 36.74, _w(A, A, A, N))]
TOWNS |= {n: (lo, la, AA) + (A,) * 8 + w for n, lo, la, w in FRANCE}
TOWNS = {n: v if len(v) == 18 else (*v, *Y1940.get(n, (v[-1],) * 7)) for n, v in TOWNS.items()}
assert all(len(v) == 18 for v in TOWNS.values())
# 11 and 16 February 1940. Only Finland changed hands since December, and Suomussalmi was won back in January.
FEB = {"Suomussalmi": (F, F)}
TOWNS = {n: (*v[:11], *FEB.get(n, (v[10],) * 2), *v[11:]) for n, v in TOWNS.items()}
TOWNS |= {n: (lo, la) + (N,) * 7 + (F, w, w, w, after) + (after,) * 6 for n, lo, la, w, after in [
    ("Pitkäranta", 31.47, 61.57, SO, S), ("Koivisto", 28.62, 60.36, F, S), ("Käkisalmi", 30.13, 61.03, F, S), ("Kemijärvi", 27.43, 66.71, F, N), ("Rovaniemi", 25.72, 66.50, F, N)]}

# From here on, by date instead of by column. The dates above, in order:
DATES = ["1939-09-01", "1939-09-03", "1939-09-09", "1939-09-17", "1939-09-28", "1939-10-06", "1939-10-14", "1939-11-30", "1939-12-13", "1940-02-11", "1940-02-16",
         "1940-03-13", "1940-04-09", "1940-05-10", "1940-05-21", "1940-05-26", "1940-06-14", "1940-06-25"]
assert all(len(v) == 2 + len(DATES) for v in TOWNS.values())
WANT = {n: (v[0], v[1], dict(zip(DATES, v[2:]))) for n, v in TOWNS.items()}
# July to December 1940. Towns not listed keep their 25 June holder.
AUTUMN = ["1940-07-10", "1940-08-13", "1940-09-07", "1940-09-27", "1940-10-28", "1940-11-03", "1940-11-11", "1940-11-14", "1940-12-09"]
C, _hu = ("china", "home"), (N,) * 8 + (XA,)
LATE = {"Athens": (N,) * 4 + (A,) * 5, "Budapest": _hu, "Bucharest": _hu, "Košice": _hu, "Chișinău": (S,) * 9}
for n, (lo, la, w) in WANT.items():
    w |= dict(zip(AUTUMN, LATE.get(n, (w["1940-06-25"],) * 9)))
_eg, _al = (AA,) * 9, (X,) * 8
for n, lo, la, v in [
    ("Cluj", 23.59, 46.77, (N,) * 8 + (XA,)), ("Oradea", 21.92, 47.05, (N,) * 8 + (XA,)), ("Timișoara", 21.23, 45.75, _hu), ("Cernăuți", 25.94, 48.29, (S,) * 9),
    ("Saint Helier", -2.11, 49.19, (XO,) * 9), ("Cairo", 31.24, 30.04, _eg), ("Alexandria", 29.92, 31.2, _eg), ("Mersa Matruh", 27.24, 31.35, _eg), ("Siwa", 25.52, 29.2, _eg),
    ("Sidi Barrani", 25.93, 31.6, (AA,) * 3 + (XO,) * 6), ("Sollum", 25.16, 31.55, (AA,) * 3 + (XO,) * 6), ("Nibeiwa", 25.86, 31.39, (AA,) * 3 + (XO,) * 6),
    ("Bardia", 25.09, 31.76, (X,) * 9), ("Tobruk", 23.96, 32.08, (X,) * 9), ("Taranto", 17.23, 40.47, (X,) * 9), ("Valletta", 14.51, 35.9, (A,) * 9), ("Rhodes", 28.22, 36.44, (X,) * 9),
    *[(n, lo, la, (N,) * 4 + (A,) * 5) for n, lo, la in [("Ioannina", 20.85, 39.66), ("Metsovo", 21.18, 39.77), ("Kastoria", 21.27, 40.52), ("Florina", 21.41, 40.78), ("Salonika", 22.94, 40.64), ("Corfu", 19.92, 39.62), ("Heraklion", 25.14, 35.33), ("Kalpaki", 20.63, 39.885)]],
    ("Konitsa", 20.75, 40.045, (N,) * 4 + (A, XO, None, None, A)), ("Samarina", 21.02, 40.09, (N,) * 4 + (A, XO, A, A, A)), ("Vovousa", 21.05, 39.94, (N,) * 4 + (A, None, A, A, A)), ("Igoumenitsa", 20.265, 39.505, (N,) * 4 + (A, None, A, A, A)),
    *[(n, lo, la, _al + (AO,)) for n, lo, la in [("Korçë", 20.78, 40.62), ("Gjirokastër", 20.14, 40.075), ("Sarandë", 20.02, 39.88), ("Përmet", 20.35, 40.235), ("Ersekë", 20.68, 40.337)]],
    *[(n, lo, la, _al + (X,)) for n, lo, la in [("Vlorë", 19.49, 40.47), ("Berat", 19.95, 40.705), ("Himarë", 19.745, 40.11), ("Elbasan", 20.08, 41.11), ("Këlcyrë", 20.19, 40.313)]],
]:
    WANT[n] = (lo, la, dict(zip(AUTUMN, v)))
# January to May 1941. Towns not listed keep their December holder.
SPRING = ["1941-01-22", "1941-04-06", "1941-04-14", "1941-05-20", "1941-05-27"]
_yu, _bg, _gr = (N, A, XO, XO, XO), (N, XA, XA, XA, XA), (A, A, XO, XO, XO)
NEW = {"Budapest": (XA, XA, X, X, X), "Košice": (XA, XA, X, X, X), "Cluj": (XA, XA, X, X, X), "Oradea": (XA, XA, X, X, X), "Belgrade": _yu, "Zagreb": _yu, "Sofia": _bg,
       "Athens": (A, A, A, XO, XO), "Ioannina": (A, A, A, XO, XO), "Metsovo": (A, A, A, XO, XO), "Corfu": (A, A, A, XO, XO), "Kalpaki": (A, A, A, XO, XO), "Konitsa": (A, A, A, XO, XO), "Samarina": (A, A, A, XO, XO),
       "Vovousa": (A, A, A, XO, XO), "Igoumenitsa": (A, A, A, XO, XO), "Kastoria": (A, A, None, XO, XO), "Florina": _gr, "Salonika": _gr, "Heraklion": (A,) * 5,
       "Korçë": (AO, AO, None, X, X), "Gjirokastër": (AO, AO, AO, X, X), "Sarandë": (AO, AO, AO, X, X), "Përmet": (AO, AO, None, X, X), "Ersekë": (AO, AO, None, X, X), "Këlcyrë": (AO, AO, None, X, X), "Himarë": (AO, AO, None, X, X),
       "Sidi Barrani": (AA,) * 5, "Sollum": (AA, AA, None, None, None), "Nibeiwa": (AA,) * 5, "Bardia": (AO, AO, X, X, X), "Tobruk": (AO,) * 5}
for n, (lo, la, w) in WANT.items():
    w |= dict(zip(SPRING, NEW.get(n, (w["1940-12-09"],) * 5)))
for n, lo, la, v in [
    ("Ljubljana", 14.51, 46.06, _yu), ("Skopje", 21.43, 42.0, _yu), ("Niš", 21.9, 43.32, _yu), ("Novi Sad", 19.84, 45.25, _yu), ("Bitola", 21.33, 41.03, _yu), ("Maribor", 15.65, 46.56, _yu),
    *[(n, lo, la, (N, A, A, XO, XO)) for n, lo, la in [("Sarajevo", 18.41, 43.86), ("Podgorica", 19.26, 42.44), ("Split", 16.44, 43.52), ("Mostar", 17.81, 43.34)]],
    ("Plovdiv", 24.75, 42.15, _bg), ("Varna", 27.91, 43.21, _bg), ("Istanbul", 28.95, 41.02, (N,) * 5), ("Kavala", 24.41, 40.94, _gr), ("Larissa", 22.42, 39.64, (A, A, A, XO, XO)), ("Patras", 21.73, 38.25, (A, A, A, XO, XO)),
    ("Lamia", 22.43, 38.9, (A, A, A, XO, XO)), ("Kalamata", 22.11, 37.04, (A, A, A, XO, XO)), ("Maleme", 23.83, 35.52, (A, A, A, None, XO)), ("Canea", 24.02, 35.51, (A, A, A, A, XO)), ("Rethymno", 24.47, 35.36, (A,) * 5),
    ("Sfakia", 24.14, 35.2, (A,) * 5), ("Sitia", 26.1, 35.2, (A,) * 5), ("Tepelenë", 20.02, 40.3, (X, X, X, X, X)),
    ("Benghazi", 20.07, 32.12, (X,) * 5), ("Derna", 22.64, 32.76, (X, None, X, X, X)), ("El Agheila", 19.2, 30.26, (X,) * 5), ("Tripoli", 13.18, 32.89, (X,) * 5), ("Gazala", 23.36, 32.14, (AO, AO, X, X, X)),
    ("Baghdad", 44.37, 33.31, (N, N, N, XA, XA)), ("Beirut", 35.5, 33.89, (N,) * 5), ("Nicosia", 33.36, 35.17, (A,) * 5),
]:
    WANT[n] = (lo, la, dict(zip(SPRING, v)))
# The Eastern Front, from the date each town was taken. None = fought over that day, or taken within a day or two of it
EAST = ["1941-06-22", "1941-07-08", "1941-07-16", "1941-09-08", "1941-09-16", "1941-09-29"]
_was = {n: w.get("1941-05-27") for n, (_, _, w) in WANT.items()}
_so, _s = (SO, XO, XO, XO, XO, XO), (S, XO, XO, XO, XO, XO)
_held, FO = (S,) * 6, ("finland", "occupied")
ROWS = {
    "Białystok": _so, "Lwów": _so, "Wilno": _so, "Grodno": _so, "Baranowicze": _so, "Równe": _so, "Tarnopol": _so, "Brześć": _so,
    "Kaunas": (23.9, 54.9, _so), "Riga": (24.11, 56.95, _so), "Daugavpils": (26.53, 55.87, _so), "Tallinn": (24.75, 59.43, (SO, SO, SO, XO, XO, XO)), "Tartu": (26.72, 58.38, (SO, None, None, XO, XO, XO)),
    "Narva": (28.19, 59.37, (SO, SO, SO, XO, XO, XO)), "Kuressaare": (22.48, 58.25, (SO,) * 3 + (SO, None, None)), "Minsk": (27.56, 53.9, _s), "Bobruisk": (29.22, 53.14, _s), "Ostrov": (28.35, 57.34, _s),
    "Pskov": (28.33, 57.82, (S, None, XO, XO, XO, XO)), "Vitebsk": (30.2, 55.19, (S, None, XO, XO, XO, XO)), "Smolensk": (32.05, 54.78, (S, S, XO, XO, XO, XO)), "Mogilev": (30.33, 53.9, (S, S, None, XO, XO, XO)),
    "Zhytomyr": (28.66, 50.25, (S, None, XO, XO, XO, XO)), "Vinnytsia": (28.47, 49.23, (S, S, S, XO, XO, XO)), "Kamianets-Podilskyi": (26.58, 48.68, (S, S, XO, XO, XO, XO)), "Uman": (30.22, 48.75, (S, S, S, XO, XO, XO)),
    "Chișinău": (28.86, 47.02, (S, S, None, XO, XO, XO)), "Bălți": (27.93, 47.76, (S, None, XO, XO, XO, XO)), "Mykolaiv": (32.0, 46.97, (S, S, S, XO, XO, XO)), "Kherson": (32.6, 46.64, (S, S, S, XO, XO, XO)), "Odessa": (30.73, 46.48, _held),
    "Kyiv": (30.52, 50.45, (S, S, S, S, S, XO)), "Chernihiv": (31.3, 51.5, (S, S, S, None, XO, XO)), "Konotop": (33.2, 51.24, (S, S, S, None, XO, XO)), "Romny": (33.47, 50.75, (S, S, S, S, XO, XO)), "Lokhvytsia": (33.27, 50.36, (S, S, S, S, XO, XO)),
    "Lubny": (33.0, 50.02, (S, S, S, S, XO, XO)), "Pyriatyn": (32.51, 50.24, (S, S, S, S, S, XO)), "Cherkasy": (32.06, 49.44, (S, S, S, XO, XO, XO)), "Kremenchuk": (33.42, 49.07, (S, S, S, None, XO, XO)), "Poltava": (34.55, 49.59, (S, S, S, S, S, XO)),
    "Dnipropetrovsk": (35.05, 48.46, (S, S, S, XO, XO, XO)), "Zaporizhzhia": (35.2, 47.84, _held), "Kharkiv": (36.23, 49.99, _held), "Sevastopol": (33.52, 44.6, _held), "Simferopol": (34.1, 44.95, _held), "Rostov-on-Don": (39.7, 47.23, _held),
    "Leningrad": (30.32, 59.94, _held), "Kronstadt": (29.77, 59.99, _held), "Oranienbaum": (29.77, 59.91, _held), "Shlisselburg": (31.03, 59.94, (S, S, S, None, XO, XO)), "Mga": (31.06, 59.75, (S, S, S, XO, XO, XO)), "Volkhov": (32.32, 59.92, _held),
    "Gatchina": (30.13, 59.57, (S, S, S, S, XO, XO)), "Novgorod": (31.28, 58.52, (S, S, S, XO, XO, XO)), "Staraya Russa": (31.35, 57.99, (S, S, S, XO, XO, XO)), "Luga": (29.85, 58.74, (S, S, S, XO, XO, XO)), "Tikhvin": (33.54, 59.64, _held),
    "Velikiye Luki": (30.53, 56.34, (S, S, S, XO, XO, XO)), "Yelnya": (33.18, 54.58, (S, S, S, S, S, S)), "Roslavl": (32.86, 53.95, (S, S, S, XO, XO, XO)), "Vyazma": (34.3, 55.21, _held), "Bryansk": (34.36, 53.25, _held), "Oryol": (36.06, 52.97, _held),
    "Gomel": (30.99, 52.44, (S, S, S, XO, XO, XO)), "Moscow": (37.62, 55.75, _held), "Kalinin": (35.9, 56.86, _held), "Tula": (37.62, 54.19, _held), "Murmansk": (33.08, 68.97, _held), "Petrozavodsk": (34.35, 61.78, _held),
    "Vyborg": (S, S, S, FO, FO, FO), "Sortavala": (30.69, 61.7, (S, S, None, FO, FO, FO)), "Olonets": (32.97, 60.98, (S, S, S, FO, FO, FO)),
    "Damascus": (36.3, 33.51, (N, N, AO, AO, AO, AO)), "Beirut": (N, N, AO, AO, AO, AO), "Baghdad": (AA,) * 6,
}
for n, r in ROWS.items():
    if len(r) == 3: WANT[n] = (*r[:2], dict(zip(EAST, r[2])))
    else: WANT[n][2].update(zip(EAST, r))
for n, (lo, la, w) in WANT.items():
    if n in ROWS or _was.get(n) is None: continue
    if _was[n] == XA and 20.2 < lo < 30 and 43.6 < la < 48.3 and n not in ("Sofia", "Varna", "Plovdiv") : w.update(dict.fromkeys(EAST, X))  # Romania
    elif _was[n][0] == "soviet": continue  # only the towns listed above are known by date
    else: w.update(dict.fromkeys(EAST, _was[n]))
for n, (lo, la, w) in WANT.items():  # Finland went to war on 25 June
    if n in ("Petsamo", "Suomussalmi") or w.get("1939-12-13") == F and _was.get(n) == N: w.update(zip(EAST, (N, F, F, F, F, F)))
for n in ("Heraklion", "Rethymno", "Sfakia", "Sitia"): WANT[n][2].update(dict.fromkeys(EAST, XO))  # Crete fell on 1 June
# October to December 1941. Towns not listed keep their 29 September holder. Dates of capture: Oryol 3 October, Bryansk 6th, Vyazma 7th, Mariupol 8th, Kaluga 13th, Kalinin 14th,
# Odessa 16th, Taganrog 17th, Volokolamsk 27th; Kursk and Simferopol early November, Tikhvin 8 November, Klin 23rd, Istra by the 27th; Rostov held for a week in November
WINTER = ["1941-10-14", "1941-12-05"]
for n, w in {
    "Oryol": (XO, XO), "Bryansk": (XO, XO), "Vyazma": (XO, XO), "Kalinin": (None, XO), "Odessa": (S, XO), "Zaporizhzhia": (XO, XO), "Kharkiv": (S, XO), "Simferopol": (S, XO), "Sevastopol": (S, S), "Rostov-on-Don": (S, S), "Yelnya": (XO, XO),
    "Tikhvin": (S, XO), "Volkhov": (S, S), "Leningrad": (S, S), "Moscow": (S, S), "Tula": (S, S), "Murmansk": (S, S), "Petrozavodsk": (FO, FO), "Kuressaare": (XO, XO), "Bardia": (X, X), "Tobruk": (AO, AO), "Gazala": (X, X),
    "Kaluga": (36.26, 54.51, None, XO), "Rzhev": (34.33, 56.26, None, XO), "Gzhatsk": (35.0, 55.55, XO, XO), "Mozhaisk": (36.02, 55.51, S, XO), "Volokolamsk": (35.96, 56.04, S, XO), "Klin": (36.73, 56.33, S, XO), "Solnechnogorsk": (36.98, 56.18, S, XO),
    "Istra": (36.86, 55.92, S, XO), "Zvenigorod": (36.86, 55.73, S, S), "Dmitrov": (37.52, 56.35, S, S), "Serpukhov": (37.41, 54.92, S, S), "Kashira": (38.17, 54.84, S, S), "Stalinogorsk": (38.29, 54.01, S, XO), "Venev": (38.27, 54.35, S, XO), "Ryazan": (39.74, 54.63, S, S),
    "Kursk": (36.19, 51.73, S, XO), "Voronezh": (39.2, 51.67, S, S), "Belgorod": (36.59, 50.6, S, XO), "Izyum": (37.25, 49.2, S, S), "Stalino": (37.8, 48.0, S, XO), "Mariupol": (37.55, 47.1, XO, XO), "Taganrog": (38.9, 47.24, S, XO), "Melitopol": (35.37, 46.85, XO, XO),
    "Kerch": (36.47, 45.35, S, XO), "Yalta": (34.16, 44.5, S, XO), "Malaya Vishera": (32.23, 58.85, S, S), "Vologda": (39.88, 59.22, S, S), "Sidi Omar": (24.97, 31.36, None, AA),
}.items():
    if len(w) == 2: WANT[n][2].update(zip(WINTER, w))
    else: WANT[n] = (*w[:2], dict(zip(WINTER, w[2:])))
for n, (lo, la, w) in WANT.items():
    if w.get("1941-09-29"): w.update({d: w["1941-09-29"] for d in WINTER if d not in w})
    if w.get("1941-12-05"): w.update(dict.fromkeys(["1941-12-07", "1941-12-08", "1941-12-25"], w["1941-12-05"]))  # Europe is not redrawn while the story is in the Pacific
WANT["Honolulu"] = (-157.85, 21.33, {"1941-12-07": A})
# Asia on 16 September 1939 and 27 September 1940, from the dates each city was taken
for w, names in {
    (XO, XO): [("Beiping", 116.4, 39.9), ("Tientsin", 117.2, 39.13), ("Taiyuan", 112.55, 37.87), ("Baotou", 109.84, 40.65), ("Kalgan", 114.88, 40.82), ("Linfen", 111.52, 36.08), ("Tsinan", 117.0, 36.65), ("Tsingtao", 120.35, 36.1),
               ("Kaifeng", 114.35, 34.8), ("Süchow", 117.2, 34.27), ("Hefei", 117.23, 31.85), ("Sinyang", 114.07, 32.13), ("Nanking", 118.78, 32.05), ("Shanghai", 121.45, 31.23), ("Hangchow", 120.16, 30.27), ("Wuhan", 114.29, 30.58),
               ("Yochow", 113.1, 29.37), ("Nanchang", 115.88, 28.68), ("Anking", 117.05, 30.53), ("Canton", 113.26, 23.13), ("Swatow", 116.7, 23.37), ("Haikou", 110.35, 20.0), ("Mukden", 123.43, 41.8), ("Harbin", 126.63, 45.75), ("Hsinking", 125.32, 43.88)],
    (C, C): [("Chungking", 106.55, 29.56), ("Chengtu", 104.07, 30.66), ("Kunming", 102.71, 25.04), ("Changsha", 112.97, 28.2), ("Sian", 108.94, 34.26), ("Loyang", 112.45, 34.62), ("Chengchow", 113.65, 34.75), ("Yenan", 109.49, 36.6), ("Lanchow", 103.83, 36.06),
             ("Kweilin", 110.29, 25.27), ("Kweiyang", 106.71, 26.58), ("Hengyang", 112.6, 26.9), ("Foochow", 119.3, 26.08), ("Wenchow", 120.67, 28.0), ("Ningpo", 121.55, 29.87), ("Laohekou", 111.67, 32.38), ("Urumqi", 87.6, 43.8)],
    (C, XO): [("Ichang", 111.29, 30.7), ("Nanning", 108.32, 22.82)],
    (X, X): [("Tokyo", 139.75, 35.68), ("Keijo", 126.98, 37.57), ("Taihoku", 121.52, 25.04), ("Hiroshima", 132.45, 34.4)],
    (S, S): [("Chita", 113.5, 52.03), ("Khabarovsk", 135.07, 48.48), ("Vladivostok", 131.93, 43.13)], (("soviet", "aligned"),) * 2: [("Ulan Bator", 106.92, 47.92)],
    (A, A): [("Hong Kong", 114.17, 22.38), ("Singapore", 103.82, 1.35), ("Kuala Lumpur", 101.69, 3.14), ("Rangoon", 96.16, 16.85), ("Calcutta", 88.36, 22.57)],
    (A, N): [("Hanoi", 105.85, 21.03), ("Saigon", 106.66, 10.78)], (N, A): [("Batavia", 106.85, -6.21)],
    (N, N): [("Manila", 121.0, 14.6), ("Bangkok", 100.5, 13.75), ("Lhasa", 91.12, 29.65)],
}.items():
    for n, lo, la in names:
        WANT[n] = (lo, la, dict(zip(("1939-09-16", "1940-09-27"), w)))


for n, (lo, la, w) in WANT.items():  # Japan's army moved into the rest of Indochina in July 1941; the cities of China and beyond stayed as they were
    if "1940-09-27" in w and lo > 70: w["1941-07-28"] = XO if n in ("Hanoi", "Saigon", "Ningpo") else C if n == "Nanning" else w["1940-09-27"]
# Southeast Asia on 25 December 1941: Penang given up 17 December, Kuching taken on the 24th, Hong Kong on the 25th. Ipoh fell on the 28th, Kuantan around the 31st, Manila on 2 January
for n, (lo, la, w) in WANT.items():
    if "1941-07-28" in w and lo > 70: w["1941-12-25"] = {"Hong Kong": XO, "Manila": A, "Bangkok": XA}.get(n, w["1941-07-28"])
for n, lo, la, who in [("Kota Bharu", 102.24, 6.12, XO), ("Alor Setar", 100.37, 6.12, XO), ("George Town", 100.32, 5.4, XO), ("Kuala Terengganu", 103.1, 5.3, XO), ("Ipoh", 101.08, 4.6, A), ("Kuantan", 103.3, 3.8, A), ("Malacca", 102.25, 2.2, A), ("Kuching", 110.34, 1.55, XO), ("Miri", 114.0, 4.38, XO),
    ("Jesselton", 116.08, 5.97, A), ("Vigan", 120.4, 17.57, XO), ("Aparri", 121.65, 18.33, XO), ("Lingayen landing (Agoo)", 120.4, 16.33, XO), ("Legazpi", 123.7, 13.14, XO), ("Davao", 125.55, 7.08, XO), ("Cebu", 123.88, 10.33, A), ("Iloilo", 122.55, 10.72, A), ("Victoria Point", 98.6, 10.05, XO),
    ("Moulmein", 97.63, 16.48, A), ("Palembang", 104.75, -2.98, A), ("Balikpapan", 116.85, -1.24, A)]:
    WANT[n] = (lo, la, {"1941-12-25": who})


def main():
    parts = [json.loads(f.read_text()) for f in sorted(DATA.glob("control-*.json"))]
    d = {"steps": parts[0]["steps"], "features": [x for p in parts for x in p["features"]]}
    bad = []
    fs = [(shape(f["geometry"]), f["properties"]) for f in d["features"]]
    n = 0
    for i, step in enumerate(d["steps"]):
        here = [(g, p) for g, p in fs if i in p["steps"]]
        tree = STRtree([g for g, _ in here])
        for name, (lo, la, want) in WANT.items():
            if want.get(step) is None: continue
            pt = Point(lo, la)
            hit = [here[k][1] for k in tree.query(pt.buffer(0.03), predicate="intersects")]  # 0.03° forgives a simplified coast
            exact = [here[k][1] for k in tree.query(pt, predicate="intersects")] or hit
            got = {(p["side"], p["status"] if p["side"] != "neutral" else None) for p in exact}
            n += 1
            if got != {want[step]}: bad.append(f"{step} {name}: expected {want[step]}, map says {got or 'nothing'}")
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
