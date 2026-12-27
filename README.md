# Europe at War: a 3D atlas

A scroll-driven 3D map of the Second World War in Europe. It currently covers September 1939 to December 1941: Poland, the Winter War, Norway, the fall of France, the Battle of Britain, the Blitz, the Balkans, Crete, the Western Desert, the invasion of the Soviet Union, the battle for Moscow, the mass shootings of the Holocaust and the first extermination camp, with steps on Pearl Harbor and the war in Asia.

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

The borders are written as one file per year, and the app loads 1939 first and the rest in the background. While working on a few dates, name them to rebuild only those: `pipeline/.venv/bin/python pipeline/build.py 1941-09-08`. Run `npm run data` once at the end.

After adding a photo to `public/photos/`, run `npm run photos` to make the small copy shown in the side panel.

The finished 3D models are included. Rebuilding them needs Blender 5.3 and a Warsaw building-outline file from OpenStreetMap (`pipeline/cache/warsaw_osm.json`), which `fetch.py` does not download yet.

`node --test tests/*.test.mjs` runs the story checks alone, without Python.

## How accurate is it?

- **Borders and month-end control** come from published datasets.
- **Front lines within a month** are estimates, drawn against the maps in Kennedy's history and the US Military Academy atlas. They appear dashed.
- **Army sizes:** German figures are Kennedy's for 1 September 1939. Polish and Soviet figures are estimates, except the Lwów garrison. For the Winter War, the Karelian Isthmus totals are published figures and the rest are estimates.
- **Winter War:** the line on the Karelian Isthmus follows a published map. Soviet-held areas further north are rough estimates.
- **Norway and France, 1940:** the 21 May and 26 May lines are traced from US Military Academy maps. The German-held areas in Norway, the 14 June line and France's demarcation line are drawn by hand from town positions. Army sizes are estimates from division counts.
- **Ships** are simple models. At Scapa Flow, in Jøssingfjord and in the Oslofjord they are true to size but closer together than they were. In the River Plate, Norway and Dunkirk scenes they are greatly enlarged and their positions are simplified.
- **The Dunkirk beach scene** is an illustration. Soldiers and small boats are enlarged and far fewer than there were, the waiting ships are moved closer to shore, and the beach is drawn at a simplified width.
- **China, 1939 to 1941:** the occupied area is a rough outline drawn from the dates cities were captured. Japan really controlled mostly cities and railways inside it. Japan is coloured as Axis throughout, although it only signed the pact in September 1940.
- **Greece, Albania and Egypt, 1940:** the lines are traced from published campaign maps, and army sizes are estimates.
- **Libya and the Balkans, 1941:** the lines are rough, drawn from the dates towns changed hands. Occupied Yugoslavia and Greece keep their pre-war outlines, whoever annexed the land. Army sizes are estimates.
- **The Eastern Front, 1941:** the lines are estimates joined from the dates towns changed hands, not traced from a published map. Army sizes are estimates, the German ones from division counts.
- **Babyn Yar and the mass shootings:** the memorials at Babyn Yar are placed from the coordinates of photos taken there. The places marked on the wider map are a few of many hundreds.
- **The Warsaw Ghetto step** shows today's memorials on the line of the wall, with positions from OpenStreetMap (the Palace of Culture one from its photo's coordinates). It is not a complete outline. Each dot opens a text and, for 13 of 18, a photo; authors and licences are shown under each photo.
- **Chełmno:** the memorials are placed from OpenStreetMap. The death toll of at least 156,300 is the US Holocaust Memorial Museum's minimum; the camp museum thinks about 200,000 most likely.
- **Pearl Harbor:** the ships are true to size, and their berths are placed from today's mooring quays. Smaller ships are left out. Aircraft are enlarged and their routes simplified.
- **The snow scene near Yakhroma** uses real terrain, but the trees, soldiers and tanks are much enlarged and placed by eye.
- **Southeast Asia, December 1941:** the areas held by Japan are rough outlines drawn from landing places and the dates towns fell.
- **Crete and the Bismarck** are illustrations: planes, parachutes, soldiers and trees are enlarged, and the ships are true to size but were kilometres apart.
- **Aircraft** are simple models, greatly enlarged and flying lower and closer together than they did. Their routes are invented to show what happened.
- **The night raids on London and Coventry** are illustrations. Fires and searchlights are placed by eye. Westminster and Coventry Cathedral are simplified models built in code.
- **The Pindus scene** uses real terrain, but the trees, soldiers and mules are much enlarged and placed by eye.
- **Plain buildings** follow today's streets, not 1939's.

## Credits

- Borders: [OpenHistoricalMap](https://www.openhistoricalmap.org/) (CC0)
- Monthly control maps: San Jose, Wikimedia Commons (public domain)
- Base map and Warsaw building outlines: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL), served by [OpenFreeMap](https://openfreemap.org/), © OpenMapTiles
- Terrain: Mapzen terrain tiles, AWS Open Data
- Coastlines: Natural Earth (public domain)
- Fronts and strengths: R. M. Kennedy, [*The German Campaign in Poland (1939)*](https://www.ibiblio.org/hyperwar/USA/DAP-Poland/index.html), US Army, 1956
- 1940 fronts: US Military Academy campaign maps 11 to 15 (public domain)
- Photos: Wikimedia Commons, public domain, except the Danish position at Åbenrå (Thy Christensen / National Museum of Denmark, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)), the ghetto wall marker (Samotny Wędrowiec, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)), and photos of Greece, Crete and the invasion of the Soviet Union (German Federal Archives; Moosdorf for the last, [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/deed.en)). Each photo links to its source when enlarged. The ghetto wall marker photos are by Adrian Grycuk, Panek and Wistula (CC BY-SA 3.0/4.0), Monikoska (CC BY 3.0) and Cybularny (CC0), and were made smaller. For June to September 1941: Paneriai by Avishai Teicher ([CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)), upyernoz ([CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)) and Adam Jones (CC BY-SA 2.0); Babyn Yar by Сарапулов (CC BY-SA 4.0, cropped) and Adam Jones (CC BY-SA 2.0); Leningrad by Boris Kudoyarov / RIA Novosti (CC BY-SA 3.0); the border crossing colourised by Cassowary Colorizations (CC BY 2.0). For October to December 1941: Moscow by Anatoliy Garanin, Oleg Knorring, Ivan Shagin and Olga Ignatovich / RIA Novosti (CC BY-SA 3.0); Vyazma from Fotoafdrukken Koninklijke Landmacht (CC BY-SA 4.0); Chełmno by Lestat (Jan Mehlich) (CC BY-SA 3.0) and PaulinaŻabikowo (CC BY-SA 4.0).
