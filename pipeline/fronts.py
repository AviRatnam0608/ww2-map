"""Hand-drawn positions inside a month, where no open dataset exists.

Still ESTIMATED, but drawn against published maps and checked by overlaying them:
  3 Sep   Kennedy, map 8 (Army Group North, 3 September) and pp. 79-85 for the south
  9 Sep   Kennedy, map 9 (Army Group South, 6 September) and pp. 92-107; US Military Academy
          atlas, "Operations, 1-14 September"
  17 Sep  Kennedy, map 10 (German situation, early morning 17 September) and pp. 98-107; US Military
          Academy atlas map for after 14 September, which shows the Soviet advance to 20 September
Kennedy = R. M. Kennedy, "The German Campaign in Poland (1939)", US Army Pamphlet 20-255 (public
domain), https://www.ibiblio.org/hyperwar/USA/DAP-Poland/. Coordinates are (lon, lat).
Areas are clipped to Poland's 1939 border, so outer edges may overshoot freely.
"""
KENNEDY = "Generalised from Kennedy, The German Campaign in Poland (1939), and town capture dates"

CORRIDOR_NORTH = [(17.8, 54.95), (17.85, 54.32), (18.2, 54.22), (18.42, 54.3), (18.56, 54.42), (18.95, 54.5), (18.95, 54.95)]
GDYNIA = [(18.33, 54.43), (18.6, 54.43), (18.62, 54.67), (18.35, 54.67)]  # Wejherowo and Puck fell on 9 September
OKSYWIE = [(18.4, 54.545), (18.62, 54.545), (18.62, 54.67), (18.4, 54.67)]  # held until 19 September
RADOM = [(21.22, 51.43), (21.45, 51.52), (21.75, 51.46), (21.72, 51.26), (21.35, 51.22)]  # surrounded, destroyed 11 September
LWOW = [(23.92, 49.79), (24.12, 49.78), (24.13, 49.88), (23.95, 49.9)]  # surrounded from 14 September
HEL = [(18.3, 54.95), (18.45, 54.77), (18.75, 54.55), (18.95, 54.55), (18.95, 54.95)]
MODLIN = [(20.55, 52.52), (20.55, 52.39), (20.8, 52.38), (20.83, 52.5)]
WARSAW = [(20.86, 52.33), (20.87, 52.17), (21.0, 52.12), (21.2, 52.15), (21.2, 52.32), (21.02, 52.37)]

# date -> areas of 1939 Poland still held by Polish forces
POLISH_HELD = {
    "1939-09-03": [[  # corridor cut, southern border breached
        (16.6, 53.02), (17.35, 53.05), (17.68, 53.1), (17.95, 53.2), (18.25, 53.32), (18.55, 53.42), (18.8, 53.42), (19.3, 53.4), (20.15, 53.15), (20.42, 53.06),
        (20.75, 52.98), (21.05, 52.94), (21.3, 53.28), (22.5, 54.6), (30, 57), (30, 44), (20.35, 47.5), (20.1, 49.45),
        (19.75, 49.7), (19.25, 49.85), (19.1, 50.08), (19.12, 50.35), (19.4, 50.7), (19.25, 50.95), (18.75, 51.2),
        (18.45, 51.45), (17.9, 51.5), (16.0, 51.4), (15.0, 52.4), (16.3, 53.1)], CORRIDOR_NORTH],
    "1939-09-09": [[  # Germans at the edge of Warsaw; Army Poznań still far to the west
        (21.7, 53.6), (22.0, 53.2), (21.85, 53.0), (22.05, 52.85), (21.95, 52.62), (21.45, 52.6), (21.0, 52.6),
        (20.5, 52.55), (19.75, 52.6), (19.1, 52.72), (18.5, 52.76), (17.6, 52.86), (16.7, 52.75), (15.0, 52.7),
        (15.0, 52.0), (16.6, 52.0), (17.3, 51.98), (18.1, 51.95), (18.7, 52.08), (19.2, 52.13), (19.9, 52.17),
        (20.4, 52.27), (20.85, 52.22), (20.95, 52.15), (21.15, 52.02), (21.45, 51.7), (21.85, 51.4), (21.75, 51.05),
        (21.8, 50.72), (22.2, 50.45), (22.5, 50.1), (22.45, 49.6), (22.2, 47.5), (30, 44), (30, 57), (22.5, 54.8)],
        GDYNIA, HEL, RADOM],
    "1939-09-17": [WARSAW, MODLIN, HEL, OKSYWIE, LWOW,
        [(19.65, 52.34), (19.75, 52.2), (20.15, 52.16), (20.45, 52.24), (20.55, 52.37), (20.2, 52.43), (19.85, 52.44)],  # Bzura pocket
        [  # the shrinking east, squeezed from both sides on the first day of the Soviet attack
        (22.4, 54.6), (22.75, 53.85), (23.2, 53.4), (23.55, 53.15), (23.85, 52.7), (23.85, 52.05), (23.7, 51.6),
        (22.9, 51.5), (22.3, 51.5), (22.2, 51.15), (22.65, 50.95), (23.1, 50.95), (23.75, 51.0), (24.2, 50.65),
        (24.3, 50.2), (24.32, 49.9), (24.25, 49.68), (23.9, 49.5), (23.7, 49.3), (23.5, 46.5), (25.2, 46.5), (25.2, 48.9),
        (25.3, 49.5), (25.5, 50.1), (26.05, 50.75), (26.9, 51.6), (26.8, 52.4), (25.9, 52.95), (25.85, 53.5),
        (26.6, 54.3), (27.1, 55.1), (27.2, 56.5), (24.0, 56.0)]],
}

# west of this line German, east of it Soviet, on 17 September only
SOVIET_17 = [(25.2, 46.5), (25.2, 48.9), (25.3, 49.5), (25.5, 50.1), (26.05, 50.75), (26.9, 51.6), (26.8, 52.4),
             (25.9, 52.95), (25.85, 53.5), (26.6, 54.3), (27.1, 55.1), (27.2, 57), (31, 57), (31, 46.5)]
