# Europe at War: a 3D atlas

A scroll-driven 3D map of the Second World War in Europe. It currently covers September to December 1939: the invasion of Poland, the first battles at sea and the start of the Winter War.

Scroll to follow the story, or use the timeline. Drag, pinch or Ctrl/⌘ + scroll to explore, then press **Resume story** to return.

## Run it

Needs Node 24 or later.

```bash
npm install
npm run dev
```

`npm run build` writes the finished site to `dist/`. Every push to `main` builds and publishes it to https://aviratnam0608.github.io/ww2-map/.

## Layout

| Folder | Contents |
|---|---|
| `src/` | The app: story steps, map style, 3D layer, interface |
| `public/` | Map data, 3D models and photos the app loads |
| `pipeline/` | Python scripts that download, build and check the map data |
| `blender/` | Scripts that build the 3D models |
| `tests/` | Story checks |
| `legacy/` | The first version of the site, covering 1939–45 |

## Rebuild the map data

Only needed if you change the borders or fronts. Needs Python 3.12.

```bash
python3 -m venv pipeline/.venv
pipeline/.venv/bin/pip install -r pipeline/requirements.txt
pipeline/.venv/bin/python pipeline/fetch.py
npm run data
npm run check
```

The finished 3D models are included. Rebuilding them needs Blender 5.3 and a Warsaw building-outline file from OpenStreetMap (`pipeline/cache/warsaw_osm.json`), which `fetch.py` does not download yet.

`node --test tests/*.test.mjs` runs the story checks alone, without Python.

## How accurate is it?

- **Borders and month-end control** come from published datasets.
- **Front lines within a month** are estimates, drawn against the maps in Kennedy's history and the US Military Academy atlas. They appear dashed.
- **Army sizes:** German figures are Kennedy's for 1 September 1939. Polish and Soviet figures are estimates, except the Lwów garrison. For the Winter War, the Karelian Isthmus totals are published figures and the rest are estimates.
- **Ships** are simple models. At Scapa Flow they are true to size but closer together than they were. In the River Plate scene they are greatly enlarged and their positions are simplified.
- **Plain buildings** follow today's streets, not 1939's.

## Credits

- Borders: [OpenHistoricalMap](https://www.openhistoricalmap.org/) (CC0)
- Monthly control maps: San Jose, Wikimedia Commons (public domain)
- Base map and Warsaw building outlines: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL), served by [OpenFreeMap](https://openfreemap.org/), © OpenMapTiles
- Terrain: Mapzen terrain tiles, AWS Open Data
- Coastlines: Natural Earth (public domain)
- Fronts and strengths: R. M. Kennedy, [*The German Campaign in Poland (1939)*](https://www.ibiblio.org/hyperwar/USA/DAP-Poland/index.html), US Army, 1956
- Photos: Wikimedia Commons, public domain. Each photo links to its source when enlarged.
