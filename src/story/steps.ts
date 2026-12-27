import { WALL_MARKERS } from './ghetto.ts'
import type { Side } from '../sides'
import type { PlaneKind } from '../three/planes'
import type { ShipKind } from '../three/ships'

export interface Army { id: string; name: string; side: Side; at: [number, number]; men: number; facing: number }
/** A memorial on the map. */
export interface Mark { at: [number, number]; name: string; text: string; photo?: Photo }
export interface Photo { file: string; size: [number, number]; alt: string; caption: string; credit: string; /** file name on Wikimedia Commons */ page: string; /** part to keep when cropped, as a CSS object-position */ focus?: string }
/** One line of advance: a smooth curve through the points, tail first. */
export interface Thrust { side: Side; path: [number, number][]; /** starts at sea, on nobody's ground */ sea?: boolean; /** larger arrowhead, for maps of whole continents */ size?: number }
/** A ship. px enlarges it to that many pixels at the step's own zoom, fixed to the map from there; without it the ship is true to size. */
export interface Vessel { name: string; /** put its name above it, clear of the ship moored alongside */ above?: boolean; kind: ShipKind; side: Side; at: [number, number]; heading: number; px?: number; moving?: boolean; burning?: boolean; sinking?: boolean; /** compass bearing of its target */ firing?: number }
export interface Fleet { anchor: [number, number]; /** in an inlet, or too near the shore, for the border data, which counts it as land */ inshore?: boolean; ships: Vessel[]; torpedoes?: { from: [number, number]; to: [number, number] }[] }
/** Troops queuing off a beach, with small boats shuttling to the fleet. Metres along the shore, except where noted. */
export interface Beach { shore: [number, number]; /** compass bearing straight out to sea */ sea: number; queues: number[]; /** which ship of the fleet serves each queue */ ships: number[] }
/** Aircraft following a path of [lon, lat, height in metres]. */
export interface Flight {
  kind: PlaneKind; side: Side; count: number; path: [number, number, number][]
  /** seconds for one trip along the path */ period: number
  /** goes round and round; otherwise each trip starts again from the beginning */ loop?: boolean
  phase?: number; /** true size times this */ scale?: number; /** or this many pixels long at the step's own zoom */ px?: number
  /** distance between aircraft, in their own lengths */ gap?: number; /** one behind another instead of in a V */ trail?: boolean
  vapour?: boolean; burning?: boolean; firing?: boolean; bank?: number
}
export interface Air {
  at: [number, number]; flights?: Flight[]
  /** darkness from 0 to 1 */ night?: number
  /** [lon, lat, size in metres] */ fires?: [number, number, number][]
  /** searchlights: [lon, lat, length in metres] */ lights?: [number, number, number][]
  /** parachutists; sizes in metres, period in seconds */ drop?: { side: Side; at: [number, number]; reach: number; high: number; n: number; size: number; period: number }
  flak?: { at: [number, number]; reach: number; low: number; high: number; n: number; size: number }
}
/** A landscape close up: woods, snow and troops on the real terrain. Sizes in metres. */
export interface Wild {
  at: [number, number]; trees: { kind?: 'olive'; n: number; reach: number; tall: number; /** none grow above this height */ line: number }
  /** snow cover from 0 to 1 */ snow?: number; /** height of a soldier, much enlarged */ tall: number
  groups: { side: Side; at: [number, number]; n: number; wide: number; facing: number }[]
  /** troops on the march; every so many of them is a pack mule, or all of them are tanks */ columns: { side: Side; path: [number, number][]; n: number; mules?: number; tanks?: boolean }[]
}
export interface Step {
  id: string
  /** which map state to show; must exist in control.json */
  state: string
  date: string
  title: string
  body: string[]
  camera: { center: [number, number]; zoom: number; pitch: number; bearing: number; /** zoom on narrow screens, if the usual step back is not enough */ phoneZoom?: number }
  armies: Army[]
  attacks?: Thrust[]
  fleet?: Fleet
  beach?: Beach
  air?: Air
  wild?: Wild
  /** dots on the map that open a short text and photo: used for memorials */
  marks?: Mark[]
  /** related events worth a line but not a step of their own: [when, what] */
  also?: [string, string][]
  /** short caution shown over the map */
  note?: string
  /** which part of the world the reader can roam at this step */
  region?: 'plate' | 'asia' | 'hawaii'
  photos?: Photo[]
  /** gives a step its own button beside its date */
  button?: string
  /** look of the Royal Castle at this moment */
  castle: 'intact' | 'burning' | 'burned'
  sources: { label: string; url?: string }[]
}

const KENNEDY = { label: 'Kennedy, The German Campaign in Poland (US Army, 1956)', url: 'https://www.ibiblio.org/hyperwar/USA/DAP-Poland/index.html' }
const ATLAS = { label: 'US Military Academy campaign map', url: 'https://commons.wikimedia.org/wiki/File:Poland2.jpg' }
const WEST_MAPS: Record<number, string> = { 11: '10May 16May Battle of Belgium.PNG', 12: '1940FranceBlitz.jpg', 13: '21May-4June1940-Fall Gelb.jpg', 14: '4June-12June1940-Fall Rot.jpg', 15: '13June-25June Battle of France.PNG' }
const WEST = (n: number) => ({ label: `US Military Academy campaign map ${n}`, url: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(WEST_MAPS[n]) })
const wiki = (t: string) => ({ label: t.replaceAll('_', ' '), url: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(t) })

const a = (id: string, name: string, side: Side, lon: number, lat: number, men: number, facing: number): Army => ({ id, name, side, at: [lon, lat], men, facing })

const go = (side: Side, ...path: [number, number][]): Thrust => ({ side, path })
const PHOTO = {
  infantry: { file: 'polish-infantry', size: [616, 800], alt: 'A long column of helmeted soldiers marching along a road', caption: 'Polish infantry on the march, 1939.', credit: 'Unknown photographer, public domain', page: 'Polish infantry marching -2 1939.jpg' },
  westerplatte: { file: 'westerplatte', size: [900, 670], alt: 'The side of a battleship, with smoke rising over a wooded shore', caption: 'The battleship Schleswig-Holstein fires on the Polish post at Westerplatte, September 1939.', credit: 'Associated Press / Imperial War Museums, public domain', page: 'The Nazi-soviet Invasion of Poland, 1939 HU106374.jpg' },
  square: { file: 'castle-1937', size: [900, 592], alt: 'Castle Square in Warsaw with the Royal Castle and its clock tower', caption: 'Castle Square in 1937, two years before the attack.', credit: 'Postcard, public domain', page: 'Warszawa - Plac Zamkowy 1937 (75184076).jpg' },
  crowd: { file: 'warsaw-crowd', size: [800, 547], alt: 'A smiling crowd fills a street under a banner', caption: 'Warsaw celebrates Britain’s declaration of war, 3 September. The banner reads “Long live England”.', credit: 'Associated Press / Imperial War Museums, public domain', page: 'The German-soviet Invasion of Poland, 1939 HU83158.jpg' },
  plane: { file: 'red-army-rowne', size: [900, 594], alt: 'A soldier with a rifle stands guard in front of a wrecked biplane', caption: 'A Red Army soldier guards a downed Polish trainer near Równe, 18 September.', credit: 'Press agency / Imperial War Museums, public domain', page: 'The German-soviet Invasion of Poland, 1939 HU87205.jpg' },
  burning: { file: 'castle-burning', size: [900, 716], alt: 'Smoke and flame pour from the clock tower and roof of the Royal Castle', caption: 'The Royal Castle on 17 September 1939, after German shelling.', credit: 'Unknown photographer, public domain', page: 'The Royal Castle in Warsaw - burning 17.09.1939.jpg' },
  refugees: { file: 'warsaw-refugees', size: [900, 652], alt: 'A family with children sits against a wall beside a soldier', caption: 'A family shelters by Warsaw’s opera house during the siege.', credit: 'Julien Bryan, public domain', page: 'Warsaw 1939 refugees and soldier.jpg' },
  prisoners: { file: 'warsaw-prisoners', size: [900, 624], alt: 'Large groups of Polish soldiers in a city street', caption: 'Polish soldiers leave Warsaw after the surrender.', credit: 'Press agency / Imperial War Museums, public domain', page: 'Warsaw 1939 Polish POWs.jpg' },
  shell: { file: 'castle-1941', size: [900, 606], alt: 'The castle courtyard with empty windows and no roofs', caption: 'The castle courtyard in 1941, its roofs gone.', credit: 'Unknown photographer, public domain', page: 'Castle Warsaw 1941.JPG' },
  handshake: { file: 'demarcation', size: [900, 673], alt: 'A German and a Soviet officer shake hands', caption: 'German and Soviet officers meet on the demarcation line, 20 September.', credit: 'TASS, public domain', page: 'Spotkanie Sojuszników.jpg' },
  treaty: { file: 'treaty', size: [732, 900], alt: 'Molotov signs at a desk while Ribbentrop and Stalin stand behind', caption: 'Molotov signs the treaty dividing Poland, Moscow, 28 September. Ribbentrop and Stalin stand behind.', credit: 'Unknown photographer, public domain', page: 'MolotovRibbentropStalin.jpg' },
  athenia: { file: 'athenia-lifeboat', size: [900, 645], alt: 'A crowded lifeboat seen from the deck of a ship above', caption: 'Athenia survivors in a lifeboat beside the rescue ship City of Flint, September 1939.', credit: 'Press agency / Imperial War Museums, public domain', page: 'Sinking of Ss Athenia, September 1939 HU51008.jpg' },
  royalOak: { file: 'royal-oak', size: [800, 600], alt: 'A battleship with two pairs of heavy guns forward', caption: 'HMS Royal Oak in 1937.', credit: 'Royal Navy photographer, public domain', page: 'HMS Royal Oak (08).jpg' },
  survivors: { file: 'royal-oak-list', size: [595, 800], alt: 'Women with a pram crowd around a notice in a doorway', caption: 'Relatives read the list of Royal Oak survivors, October 1939.', credit: 'Press agency / Imperial War Museums, public domain', page: 'Ministry of Information Second World War Press Agency Print Collection HU2687.jpg' },
  courageous: { file: 'courageous', size: [900, 577], alt: 'An aircraft carrier low in the water, trailing smoke', caption: 'HMS Courageous sinking, 17 September.', credit: 'Royal Navy official photographer, public domain', page: 'HMS Courageous sinking.jpg' },
  evacuation: { file: 'karelia-evacuation', size: [900, 650], alt: 'A family with children sits on a loaded sledge in the snow', caption: 'A family leaves the Karelian Isthmus, 2 December 1939.', credit: 'SA-kuva, public domain', page: 'Evakointia-karjalan-kannaksella-1939-12-02.jpg' },
  gunners: { file: 'finnish-machine-gun', size: [900, 590], alt: 'Soldiers in white snow clothing behind a machine gun in a snowy trench', caption: 'A Finnish machine-gun crew near Lemetti, later in the war, February 1940.', credit: 'SA-kuva, public domain', page: 'A Finnish Maxim M-32 machine gun nest during the Winter War.jpg' },
  spee: { file: 'graf-spee', size: [900, 595], alt: 'A warship low in the water, burning, under thick smoke', caption: 'Admiral Graf Spee burns off Montevideo, 17 December 1939.', credit: 'Royal Navy official photographer, public domain', page: 'Admiral Graf Spee Flames.jpg' },
  achilles: { file: 'achilles', size: [900, 682], alt: 'A cruiser at sea, seen past the guns of another ship', caption: 'HMS Achilles seen from HMS Ajax during the battle.', credit: 'Royal Navy official photographer, public domain', page: 'HMS Achilles (70).jpg' },
  exeter: { file: 'exeter-damage', size: [900, 674], alt: 'Splinter holes in a gun turret and bridge', caption: 'Damage to HMS Exeter after the battle.', credit: 'Commander R. D. Ross, public domain', page: "Exeter'sDamage1939.jpg" },
  raate: { file: 'raate-march', size: [900, 548], alt: 'Soldiers in white snow clothing march along a snowy forest road with skis', caption: 'Finnish troops on the way to the Raate road.', credit: 'Unknown photographer, public domain', page: 'Marching to Raate-road.jpg' },
  tank: { file: 'raate-tank', size: [576, 360], alt: 'Soldiers in snow clothing climb over an abandoned tank', caption: 'Finnish soldiers inspect an abandoned Soviet tank after the Raate road battle, January 1940.', credit: 'Finnish Defence Forces, public domain', page: 'Raattentie T-26.jpg' },
  altmark: { file: 'altmark-fjord', size: [800, 618], alt: 'A long ship lies in a narrow inlet between snowy cliffs, seen from the air', caption: 'Altmark hiding in Jøssingfjord, photographed by a British aircraft before the raid.', credit: 'Royal Air Force official photographer, public domain', page: 'Altmark in Jøssingfjord.jpg' },
  leith: { file: 'cossack-leith', size: [900, 669], alt: 'A crowd on a quay beside a destroyer, with a Royal Navy ambulance in front', caption: 'HMS Cossack brings the freed prisoners to Leith, 17 February.', credit: 'Royal Navy official photographer, public domain', page: 'HMS-Cossack-returns-to-Leith-17-February-1940.jpg' },
  finns: { file: 'finland-evacuees', size: [900, 571], alt: 'Children in thick coats and hoods, one holding a wrapped baby', caption: 'Finnish civilians leave the ceded land near Parikkala, 15 March 1940.', credit: 'Unknown photographer, public domain', page: 'Evacuation at the end of Winter War.jpg' },
  danes: { file: 'denmark-position', size: [900, 563], alt: 'Four helmeted soldiers at a gun beside a road', caption: 'A Danish position outside Åbenrå on the morning of 9 April.', credit: 'Thy Christensen / National Museum of Denmark, CC BY-SA 2.0', page: 'Dansk stilling i den sydlige udkant af Åbenrå (6510754457).jpg' },
  kunne: { file: 'narvik-destroyer', size: [675, 900], alt: 'A tall column of smoke rises from a ship below snowy hills', caption: 'The German destroyer Hermann Künne burns near Narvik, 13 April.', credit: 'Royal Navy official photographer, public domain', page: 'Hermann kunne on fire 13apr1940.jpg' },
  blucher: { file: 'blucher-smoke', size: [900, 631], alt: 'A large warship leans over in a fjord under black smoke', caption: 'Blücher sinking in the Oslofjord, 9 April.', credit: 'National Archives of Norway, no known copyright restrictions', page: 'Senkingen av Blücher (5654566265).jpg' },
  capsized: { file: 'blucher-list', size: [650, 367], alt: 'The hull of a warship lying almost on its side in the water', caption: 'Blücher shortly before it went under.', credit: 'Unknown photographer, public domain', page: 'German cruiser Blücher sinking.jpg' },
  carriers: { file: 'bef-belgium', size: [800, 604], alt: 'Small tracked vehicles pass a crowd at a level crossing', caption: 'British carriers cross into Belgium, 10 May.', credit: 'War Office official photographers, public domain', page: 'The British Army in France and Belgium 1940 F4348.jpg' },
  rotterdam: { file: 'rotterdam', size: [900, 681], alt: 'A ruined church stands among cleared city blocks', caption: 'Rotterdam’s Laurenskerk after the bombing.', credit: 'Unknown photographer, public domain', page: 'Rotterdam, Laurenskerk, na bombardement van mei 1940.jpg' },
  belgians: { file: 'belgian-refugees', size: [900, 693], alt: 'Soldiers march one way as civilians with loaded bicycles walk the other', caption: 'British troops pass Belgian refugees on the Brussels–Louvain road, 12 May.', credit: 'Lt L. A. Puttnam, War Office, public domain', page: 'The British Army in France and Belgium 1940 F4410.jpg' },
  beach: { file: 'dunkirk-beach', size: [900, 650], alt: 'Long lines of soldiers stretch across a beach to the water', caption: 'British troops queue on the beach at Dunkirk, 26–29 May.', credit: 'Unknown photographer, public domain', page: 'Dunkirk 26-29 May 1940 NYP68075.jpg' },
  dover: { file: 'dunkirk-dover', size: [900, 673], alt: 'The deck of a destroyer packed with soldiers', caption: 'A destroyer full of rescued troops reaches Dover, 31 May.', credit: 'War Office official photographers, public domain', page: 'Troops evacuated from Dunkirk on a destroyer about to berth at Dover, 31 May 1940. H1637.jpg' },
  mona: { file: 'monas-queen', size: [900, 636], alt: 'A steamer sinks by the stern, trailing smoke', caption: 'The ferry Mona’s Queen sinks after hitting a mine off Dunkirk, 29 May.', credit: 'Unknown photographer, public domain', page: 'Dunkirk 1940 HU1145.jpg' },
  leaving: { file: 'france-embark', size: [900, 671], alt: 'A crowd of soldiers with packs and rifles on a quayside', caption: 'British troops board ships to leave France, June 1940.', credit: 'Press agency / Imperial War Museums, public domain', page: 'Dunkirk and the Retreat From France 1940 HU104600.jpg' },
  tour: { file: 'hitler-paris', size: [615, 900], alt: 'Three men in uniform stand on a terrace with the Eiffel Tower behind them', caption: 'Hitler in Paris, 23 June 1940, with Albert Speer (left) and Arno Breker (right).', credit: 'Attributed to Heinrich Hoffmann, public domain', page: 'Hitler in Paris, 23 June 1940.jpg', focus: '50% 88%' },
  carriage: { file: 'armistice-carriage', size: [900, 675], alt: 'Soldiers work around a wooden railway carriage among trees', caption: 'The 1918 railway carriage is moved into place for the signing, June 1940.', credit: 'From a German wartime magazine, public domain', page: 'Fochs Railway Car Second Time Around 1940.jpg' },
  wuhan: { file: 'wuhan-1938', size: [592, 371], alt: 'Three soldiers crouch around a machine gun on stony ground', caption: 'Chinese machine gunners defend Wuhan in 1938. The city fell that October.', credit: 'Tang Guqiao, public domain', page: 'Wuhan 1938.jpg' },
  khalkhin: { file: 'khalkhin-gol', size: [900, 559], alt: 'Four tanks on a grassy slope', caption: 'Soviet tanks at Khalkhin Gol, 1939.', credit: 'Unknown Soviet photographer, public domain', page: 'Khalkhin Gol Soviet tanks 1939.jpg' },
  observer: { file: 'air-observer', size: [900, 668], alt: 'A man in a helmet looks through binoculars from a rooftop, with St Paul’s Cathedral behind him', caption: 'A spotter watches for aircraft from a London roof during the Battle of Britain.', credit: 'US National Archives, public domain', page: 'Battle of britain air observer.jpg' },
  contrails: { file: 'contrails', size: [900, 648], alt: 'White vapour trails twist across a dark sky', caption: 'Vapour trails left by a dogfight, 18 September 1940.', credit: 'Lt L. A. Puttnam, War Office, public domain', page: 'British and German aircraft a dog fight.jpg' },
  polish: { file: 'squadron-303', size: [900, 656], alt: 'Pilots in life jackets walk away from a fighter plane', caption: 'Pilots of No. 303 (Polish) Squadron with one of their Hurricanes, October 1940.', credit: 'S. A. Devon, Royal Air Force, public domain', page: 'Pilots of No. 303 (Polish) Squadron RAF with one of their Hawker Hurricanes, October 1940. CH1535.jpg' },
  docks: { file: 'london-docks', size: [900, 584], alt: 'A huge cloud of smoke rises behind Tower Bridge', caption: 'Smoke rises from the London docks, 7 September.', credit: 'New York Times Paris Bureau, public domain', page: 'London Blitz 791940.jpg' },
  aldwych: { file: 'aldwych', size: [800, 534], alt: 'People sleep under blankets along the platform and tracks of a station', caption: 'Londoners shelter in Aldwych Underground station, 1940.', credit: 'Ministry of Information, public domain', page: 'The London Underground As Air Raid Shelter, London, England, 1940 D1675.jpg' },
  signing: { file: 'tripartite-pact', size: [900, 623], alt: 'Men in uniform and dark suits around a long table in a grand hall', caption: 'The pact is signed in Berlin. Seated from left: Saburō Kurusu of Japan, Galeazzo Ciano of Italy, and Hitler.', credit: 'Heinrich Hoffmann, public domain', page: 'Signing ceremony for the Axis Powers Tripartite Pact.jpg' },
  langson: { file: 'lang-son', size: [900, 635], alt: 'Soldiers with Japanese flags ride in the back of a truck', caption: 'Japanese troops advance towards Lạng Sơn, September 1940.', credit: 'Unknown photographer, public domain', page: 'Japanese advance to Lang Son1940.jpg' },
  kalpaki: { file: 'kalpaki', size: [700, 496], alt: 'A soldier with a rifle sits on a small wrecked tank', caption: 'A Greek soldier on a captured Italian light tank, early November 1940.', credit: 'Unknown photographer, Athens War Museum, public domain', page: 'Greek soldier Kalpaki 1940.jpg' },
  cavour: { file: 'cavour', size: [800, 542], alt: 'The masts and funnels of a warship stand above calm water', caption: 'Conte di Cavour after the attack, resting on the harbour floor.', credit: 'Unknown photographer, Imperial War Museums, public domain', page: 'The Italian battleship CONTE DI CAVOUR after the attack. Only her funnels and super-structure remain above the water.jpg' },
  ruins: { file: 'coventry-cathedral', size: [800, 768], alt: 'A drawing of roofless church walls, a tower and heaps of rubble', caption: 'Inside the ruined cathedral, drawn by the war artist Randolph Schwabe.', credit: 'Randolph Schwabe, public domain', page: 'Coventry Cathedral, November 1940.jpg' },
  matilda: { file: 'matilda', size: [900, 815], alt: 'A heavy tank crosses flat, stony desert', caption: 'A British Matilda tank in the desert, 19 December 1940.', credit: 'Capt G. Keating, War Office, public domain', page: 'Matilda Compass.jpg' },
  captives: { file: 'compass-prisoners', size: [900, 681], alt: 'A column of prisoners stretches to the horizon', caption: 'Italian prisoners captured at Bardia in Libya, 6 January 1941.', credit: 'Capt G. Keating, War Office, public domain', page: 'Italian soldiers taken prisoner during Operation Compass.jpg' },
  ghettoChildren: { file: 'ghetto-children', size: [900, 661], alt: 'Two children in ragged clothes sit against a wall in the sun, a third lying beside them', caption: 'Homeless children in the Warsaw Ghetto, 1941.', credit: 'Unknown photographer, public domain', page: 'Homeless children Warsaw Ghetto.jpg' },
  ghettoWall: { file: 'ghetto-marker', size: [900, 332], alt: 'A strip of metal letters set into a pavement: Mur Getta, Ghetto Wall, 1940, 1943', caption: 'The line of the wall is marked in Warsaw’s pavements today.', credit: 'Samotny Wędrowiec, CC BY-SA 4.0', page: 'Mur getta warszawskiego.jpg' },
  harbour: { file: 'tobruk-harbour', size: [850, 535], alt: 'A floating crane in a wide, calm harbour', caption: 'Tobruk harbour in 1941, in a hand-coloured picture.', credit: 'P. W. Kendall, Australian Army, public domain', page: 'Tobruk harbour in 1941.jpg' },
  piraeus: { file: 'piraeus', size: [640, 461], alt: 'People clear a wide field of rubble between wrecked buildings', caption: 'Damage from the German bombing of Piraeus, the port of Athens, on 6 April.', credit: 'Unknown photographer, public domain', page: 'German bombing of Piraeus.jpg' },
  march: { file: 'greece-march', size: [798, 513], alt: 'Tired soldiers with rifles walk along a dusty road below snowy mountains', caption: 'German infantry on the march in Greece, April 1941.', credit: 'Bauer, German Federal Archives, CC BY-SA 3.0 DE', page: 'Bundesarchiv Bild 101I-163-0319-03A, Griechenland, deutsche Infanterie auf dem Marsch.jpg' },
  rats: { file: 'tobruk-line', size: [881, 900], alt: 'Soldiers in helmets lie behind a low wall of stones in the desert', caption: 'Australian troops in the front line at Tobruk, 13 August 1941.', credit: 'Lt N. Smith, War Office, public domain', page: 'AustraliansAtTobruk.jpg' },
  indians: { file: 'tobruk-indians', size: [900, 665], alt: 'Five laughing soldiers in shirtsleeves', caption: 'Indian soldiers of the Tobruk garrison, October 1941.', credit: 'Unknown photographer, public domain', page: 'Smiling Indian Soldiers in Tobruk 1941.jpg' },
  drop: { file: 'crete-drop', size: [798, 496], alt: 'Parachutes fill the sky above a field where two soldiers have landed', caption: 'German paratroopers land on Crete, May 1941.', credit: 'German Federal Archives, CC BY-SA 3.0 DE', page: 'Bundesarchiv Bild 141-0864, Kreta, Landung von Fallschirmjägern.jpg' },
  maleme: { file: 'maleme', size: [762, 605], alt: 'An airfield by the sea, seen from above, scattered with dozens of aircraft', caption: 'Wrecked and landed transport planes crowd Maleme airfield.', credit: 'Unknown photographer, public domain', page: 'Maleme airfield after the Battle of Crete.jpg' },
  hood: { file: 'hood', size: [701, 900], alt: 'A distant warship on a grey sea, seen past the guns of another ship', caption: 'The last photograph of HMS Hood, taken from HMS Prince of Wales on 24 May.', credit: 'Imperial War Museums, public domain', page: 'HOOD023.jpg' },
  bismarckFire: { file: 'bismarck-fire', size: [900, 324], alt: 'Smoke and shell splashes on the horizon of a rough sea', caption: 'Bismarck burns on the horizon, 27 May.', credit: 'Lt J. H. Smith, Royal Navy, public domain', page: 'Battleship Bismarck burning and sinking 1941.jpg' },
  border: { file: 'barbarossa-border', size: [666, 900], alt: 'Soldiers with packs walk past a striped border post into an open field, smoke rising ahead', caption: 'German troops pass a Soviet border marker, 22 June 1941. The colour was added later.', credit: 'Unknown photographer, colourised by Cassowary Colorizations, CC BY 2.0', page: 'Operation Barbarossa (35405078072).png' },
  motorcycles: { file: 'barbarossa-motorcycles', size: [800, 512], alt: 'Four helmeted soldiers beside motorcycles on a dirt road', caption: 'German motorcycle troops in the Soviet Union, June 1941.', credit: 'Moosdorf, German Federal Archives, CC BY-SA 3.0 DE', page: 'Bundesarchiv Bild 101I-265-0006-29, Russland, "Unternehmen Barbarossa".jpg' },
  paneriaiStone: { file: 'paneriai-monument', size: [675, 900], alt: 'A tall stone with a Star of David, Hebrew writing and a metal menorah, with candles at its foot', caption: 'The memorial to the Jewish victims at Paneriai, near Vilnius.', credit: 'Avishai Teicher, CC BY-SA 3.0', page: 'Ponar jewish memorial.JPG' },
  paneriaiPit: { file: 'paneriai-pit', size: [900, 675], alt: 'A wide round hollow of grass, ringed with stone, in a pine forest', caption: 'One of the killing pits at Paneriai today.', credit: 'upyernoz, CC BY 2.0', page: 'Paneriai pits.jpg' },
  names: { file: 'paneriai-names', size: [900, 675], alt: 'Small stones on the forest floor with handwritten names: Golda, Leon, Sonia, Isaak', caption: 'Stones left by visitors at Paneriai: Golda, Leon, Sonia, Isaak.', credit: 'Adam Jones, CC BY-SA 2.0', page: "Memorial Stones with Victims' Names - Paneriai - Outside Vilnius - Lithuania (27228629773).jpg" },
  smolenskStreet: { file: 'smolensk-street', size: [900, 621], alt: 'A gutted building behind a square with an abandoned tank, lorries and a horse cart', caption: 'Smolensk in August 1941, with a wrecked Soviet tank.', credit: 'Buttner, public domain', page: 'Smoleńsk. Widok jednej ze zniszczonych ulic (2-1886).jpg' },
  smolenskReturn: { file: 'smolensk-return', size: [638, 900], alt: 'Three women walk past burnt-out houses below a domed cathedral', caption: 'Women return to the ruined city, 12 August.', credit: 'Unknown photographer, public domain', page: 'Smoleńsk. Powrót ludności do zniszczonego miasta (2-1883).jpg' },
  saigon: { file: 'saigon', size: [900, 642], alt: 'Soldiers on horseback and loaded carts pass along a city street lined with onlookers', caption: 'Japanese troops enter Saigon, 1941.', credit: 'Japanese Army, public domain', page: 'Japanese troops entering Saigon in 1941.jpg' },
  atlantic: { file: 'atlantic-meeting', size: [900, 728], alt: 'Roosevelt and Churchill sit side by side on a ship’s deck, officers standing behind them', caption: 'Roosevelt and Churchill aboard HMS Prince of Wales, 10 August 1941.', credit: 'US Navy, public domain', page: 'Prince of Wales-5.jpg' },
  leningradRaid: { file: 'leningrad-raid', size: [900, 708], alt: 'People push a tram along a street beside a smoking, collapsed building', caption: 'A Leningrad street after a German air raid.', credit: 'Boris Kudoyarov / RIA Novosti, CC BY-SA 3.0', page: 'RIAN archive 601181 In a street of Leningrad after German air raid.jpg' },
  leningradWater: { file: 'leningrad-water', size: [900, 653], alt: 'People in thick winter clothes scoop water from a hole in a snowy avenue', caption: 'Residents collect water from shell holes in the first winter of the siege.', credit: 'Boris Kudoyarov / RIA Novosti, CC BY-SA 3.0', page: 'RIAN archive 907 Leningradians queueing up for water.jpg' },
  kyivPrisoners: { file: 'kyiv-prisoners', size: [900, 559], alt: 'A column of prisoners several men wide stretches back to the horizon', caption: 'Soviet soldiers captured in the Kyiv pocket, September 1941.', credit: 'Unknown photographer, public domain', page: 'Prigionieri Armata Rossa sacca di Kiev.jpg' },
  kyivBurning: { file: 'kyiv-burning', size: [500, 315], alt: 'Smoke hangs over a street of shattered buildings and fallen wires', caption: 'The centre of Kyiv burns, 24 September.', credit: 'Unknown photographer, public domain', page: 'Kyiv-Prorizna 1941.jpg' },
  menorah: { file: 'babyn-menorah', size: [900, 488], alt: 'A large bronze menorah on black steps between bare trees at dusk', caption: 'The Menorah memorial at Babyn Yar, unveiled on 29 September 1991, fifty years after the massacre.', credit: 'Сарапулов, CC BY-SA 4.0', page: 'Пам\'ятний знак «Менора».jpg' },
  order: { file: 'babyn-order', size: [500, 342], alt: 'A printed notice in Russian, Ukrainian and German', caption: 'The order posted in Kyiv on 28 September, in Russian, Ukrainian and German. Anyone who disobeys, it says, will be shot.', credit: 'Unknown author, public domain', page: 'Big-babijar14.jpg' },
  digging: { file: 'moscow-digging', size: [900, 627], alt: 'Hundreds of women with shovels dig a deep, wide trench', caption: 'Women and older men of Moscow dig an anti-tank ditch, autumn 1941.', credit: 'United States Information Agency, public domain', page: 'Battle of Moscow.jpg' },
  vyazmaTanks: { file: 'vyazma-tanks', size: [900, 627], alt: 'Tanks drive along a rutted dirt road, with smoke rising behind a wood', caption: 'German tanks near Vyazma, October 1941.', credit: 'Fotoafdrukken Koninklijke Landmacht, CC BY-SA 4.0', page: 'Duitse tanks rukken op tijdens de Kesselschlacht bij Wjasma (2155 078762b).jpg' },
  redSquare: { file: 'red-square-parade', size: [900, 594], alt: 'Teams of horses pull guns across a snowy Red Square', caption: 'Guns leave the parade on Red Square for the front, 7 November 1941.', credit: 'Anatoliy Garanin, RIA Novosti, CC BY-SA 3.0', page: 'RIAN archive 669659 Soviet troops head to front lines after 1941 Red Square parade.jpg' },
  winterWood: { file: 'moscow-winter', size: [900, 624], alt: 'Soldiers in white camouflage lie in the snow among tree stumps at the edge of a wood', caption: 'Soviet soldiers in snow camouflage at the edge of a wood near Moscow, December 1941.', credit: 'Oleg Knorring, RIA Novosti, CC BY-SA 3.0', page: 'RIAN archive 284 The war in winter.jpg' },
  abandoned: { file: 'moscow-abandoned', size: [900, 570], alt: 'A line of empty army lorries stands in the snow beside a road', caption: 'German vehicles abandoned on the Volokolamsk road, December 1941.', credit: 'Ivan Shagin, RIA Novosti, CC BY-SA 3.0', page: 'RIAN archive 697 Nazi vehicles abandoned near Moscow.jpg' },
  marching: { file: 'moscow-marching', size: [900, 683], alt: 'Long columns of soldiers in winter coats march down a city street', caption: 'Fresh troops march through Moscow to the front, December 1941.', credit: 'Olga Ignatovich, RIA Novosti, CC BY-SA 3.0', page: 'RIAN archive 429 Fresh forces going to the front.jpg' },
  pearl: { file: 'pearl-attack', size: [900, 634], alt: 'Aerial view of a harbour with a row of large ships beside an island and smoke rising beyond', caption: 'The attack seen from a Japanese aircraft, 7 December 1941. Battleship Row lies beside Ford Island.', credit: 'Japanese aviator, public domain', page: 'Pearl harbor 12-7-41 from attacking plane Nara 80-G-30550.png' },
  arizona: { file: 'arizona-burning', size: [900, 473], alt: 'A sunken battleship burns under thick black smoke, its mast leaning', caption: 'USS Arizona burning after the explosion.', credit: 'US Navy, public domain', page: 'USS Arizona sinking 2.jpg' },
  arizonaMemorial: { file: 'arizona-memorial', size: [900, 689], alt: 'A long white memorial building stands in the water across the outline of a sunken ship', caption: 'The memorial built across the wreck of USS Arizona, seen in 1991.', credit: 'US Department of Defense, public domain', page: 'An aerial view of the USS ARIZONA Memorial at the northeast end of Ford Island, with markers in the background indicating battleships lost during the Japanese attack on Pearl Harbor - DPLA - 8281a173fc711d229a9c1ccc4160c50e.jpeg' },
  pamietamy: { file: 'kulmhof-monument', size: [900, 675], alt: 'A long concrete monument in a forest clearing, with carved figures and the word Pamiętamy', caption: 'The monument in the forest where the victims were buried. “Pamiętamy” means “We remember”.', credit: 'Kolanin, public domain', page: 'Kulmhof - pomnik.jpg' },
  lodzChildren: { file: 'lodz-children', size: [816, 537], alt: 'A long column of small children in coats and hats walks past a guard', caption: 'Children of the Łódź ghetto on their way to be deported to Chełmno, September 1942.', credit: 'Unknown photographer, public domain', page: 'Lodz Ghetto children deportation to Chelmno.jpg' },
  podchlebnik: { file: 'podchlebnik', size: [384, 500], alt: 'Portrait of a man in a flat cap, jacket and tie', caption: 'Michał Podchlebnik in 1945. He escaped from the forest camp and testified against those who ran it.', credit: 'Unknown photographer, public domain', page: 'Michal Podchlebnik (Chelmno survivor).jpg' },
  kulmhofForest: { file: 'kulmhof-forest', size: [900, 675], alt: 'A wide forest clearing with a long concrete monument covered in raised lettering', caption: 'The clearing and the back of the monument, with its inscription.', credit: 'Lestat (Jan Mehlich), CC BY-SA 3.0', page: 'Chełmno - Pomnik 01.JPG' },
  kulmhofManor: { file: 'kulmhof-manor', size: [900, 675], alt: 'Low brick foundations in the ground, with a walkway and a small white museum building behind', caption: 'The foundations of the manor house and the museum.', credit: 'PaulinaŻabikowo, CC BY-SA 4.0', page: 'Chełmno Muzeum.jpg' },
  hongKong: { file: 'hong-kong-parade', size: [900, 541], alt: 'Mounted officers ride down a city street lined with soldiers', caption: 'The Japanese army’s victory parade in Hong Kong, December 1941.', credit: 'Mainichi Newspapers, public domain', page: 'Battle of HK 06.jpg' },
  princeSinking: { file: 'prince-of-wales-sinking', size: [640, 216], alt: 'A battleship lies low in the water, trailing smoke', caption: 'HMS Prince of Wales sinking off Malaya, 10 December 1941.', credit: 'Unknown photographer, public domain', page: 'HMS Prince of Wales sinking.jpg' },
  penang: { file: 'penang-refugees', size: [900, 676], alt: 'A dense crowd of men, women and children at a railway station', caption: 'Refugees from Penang at Ipoh station, on their way to Singapore.', credit: 'US Office of War Information, public domain', page: 'War In Malaya, Refugees from Penang at IPOH Station, Berak, on way to Singapore (23916867524).jpg' },
  babynChildren: { file: 'babyn-children', size: [900, 675], alt: 'Bronze figures of a girl with outstretched arms and a slumped toy clown, with flowers at their feet', caption: 'The memorial to the children murdered at Babyn Yar.', credit: 'Adam Jones, CC BY-SA 2.0', page: "Children's Memorial - Babi Yar - Kiev - Ukraine - 01 (26937553692).jpg" },
} satisfies Record<string, Photo>

// German strengths on 1 September are Kennedy's (p. 77). He counts another 276,000 men held back
// by the army groups, who are not drawn. Later steps reuse the opening figures. Every Polish and
// Soviet figure is an estimate from division counts, except the Lwów garrison (Kennedy, p. 107).
const SEP1: Army[] = [
  a('g3', 'German 3rd Army', 'axis', 20.9, 53.85, 320_000, 200),
  a('g4', 'German 4th Army', 'axis', 16.35, 53.6, 230_000, 90),
  a('g8', 'German 8th Army', 'axis', 16.35, 51.6, 180_000, 70),
  a('g10', 'German 10th Army', 'axis', 17.85, 50.6, 300_000, 45),
  a('g14', 'German 14th Army', 'axis', 18.8, 49.2, 210_000, 45),
  a('pNar', 'Narew Group', 'allied', 22.6, 53.2, 40_000, 300),
  a('pMod', 'Army Modlin', 'allied', 20.6, 52.75, 60_000, 0),
  a('pPom', 'Army Pomorze', 'allied', 18.3, 53.2, 100_000, 290),
  a('pPoz', 'Army Poznań', 'allied', 17.4, 52.35, 80_000, 260),
  a('pLod', 'Army Łódź', 'allied', 18.9, 51.65, 80_000, 240),
  a('pPru', 'Army Prusy (reserve)', 'allied', 20.5, 51.3, 90_000, 240),
  a('pKra', 'Army Kraków', 'allied', 19.75, 50.35, 100_000, 230),
]
// Strengths in 1940 are estimates: German army groups from their division counts, at about 15,000 men each.
const WARSAW = { center: [21.0149, 52.2476] as [number, number], zoom: 16.3, pitch: 62, bearing: 38 }

export const STEPS: Step[] = [
  {
    id: 'eve', state: '1939-09-01', date: '1 September 1939', title: 'The war begins',
    body: ['At dawn, Germany attacks Poland. Slovakia joins in. Britain and France have promised to defend Poland, but have not yet declared war.',
      'Nine days earlier, Germany and the Soviet Union secretly agreed to divide the country between them.'],
    camera: { center: [16, 50.5], zoom: 3.9, pitch: 18, bearing: 0 }, armies: [], castle: 'intact',
    photos: [PHOTO.infantry],
    sources: [wiki('Invasion_of_Poland'), wiki('Molotov–Ribbentrop_Pact')],
  },
  {
    id: 'invasion', state: '1939-09-01', date: '1 September 1939', title: 'Germany invades Poland',
    body: ['About 1.5 million German troops attack from the north, west and south. At 4:45 a.m. a battleship opens fire on the Polish post at Westerplatte, in Danzig.',
      'Poland’s armies are strung out along a very long border, with Germany on three sides.'],
    camera: { center: [19.4, 51.9], zoom: 5.7, pitch: 48, bearing: 0 }, armies: SEP1, castle: 'intact',
    attacks: [
      go('axis', [17.0, 53.62], [17.7, 53.58], [18.45, 53.42]), go('axis', [19.75, 53.62], [19.3, 53.56], [18.95, 53.45]),
      go('axis', [20.75, 53.45], [20.85, 53.1], [20.95, 52.65]), go('axis', [17.15, 51.55], [18.1, 51.62], [19.0, 51.72]),
      go('axis', [18.5, 50.85], [19.3, 51.15], [20.3, 51.75]), go('axis', [18.5, 50.2], [19.05, 50.03], [19.7, 50.03]),
      go('axis', [20.0, 49.15], [20.25, 49.5], [20.6, 49.8]),
    ],
    photos: [PHOTO.westerplatte],
    sources: [KENNEDY, ATLAS, wiki('Battle_of_Westerplatte')],
  },
  {
    id: 'castle', state: '1939-09-01', date: '1 September 1939', title: 'Warsaw’s Royal Castle',
    body: ['The first bombs fall on Warsaw the same day. Above the Vistula stands the Royal Castle, once the seat of Poland’s kings and parliament, and now the president’s residence.'],
    camera: WARSAW, armies: [], castle: 'intact',
    button: 'Warsaw', photos: [PHOTO.square],
    sources: [wiki('Royal_Castle,_Warsaw')],
  },
  {
    id: 'declaration', state: '1939-09-03', date: '3 September 1939', title: 'Britain and France declare war',
    body: ['Germany ignores an ultimatum to withdraw. Britain declares war at 11 a.m. and France at 5 p.m.',
      'Neither launches a major attack in the west. In Poland, German forces have already cut the corridor to the sea.'],
    camera: { center: [10, 51], zoom: 4.3, pitch: 30, bearing: 0 }, armies: [], castle: 'intact',
    also: [
      ['3 September', 'Australia and New Zealand also declare war. That evening the German submarine U-30 sinks the liner Athenia, killing 117 passengers and crew. Germany denies it.'],
      ['5 September', 'The United States proclaims its neutrality.'],
      ['6 and 10 September', 'South Africa, then Canada, declare war on Germany.'],
    ],
    photos: [PHOTO.crowd, PHOTO.athenia],
    sources: [wiki('Declarations_of_war_during_World_War_II'), wiki('SS_Athenia_(1922)'), wiki('Neutrality_Acts_of_the_1930s')],
  },
  {
    id: 'bzura', state: '1939-09-09', date: '9 September 1939', title: 'Poland strikes back at the Bzura',
    body: ['German tanks reached the edge of Warsaw the day before. But the armies of Poznań and Pomorze are still intact, far to the west.',
      'They turn and attack the German flank along the river Bzura. It is the largest battle of the campaign. It buys time for Warsaw, but by 19 September both armies are destroyed.'],
    camera: { center: [19.9, 52.1], zoom: 6.5, pitch: 52, bearing: 12 }, castle: 'intact',
    armies: [
      a('g3', 'German 3rd Army', 'axis', 21.3, 53.1, 320_000, 160), a('g4', 'German 4th Army', 'axis', 18.3, 53.4, 230_000, 140),
      a('g8', 'German 8th Army', 'axis', 18.9, 51.6, 180_000, 20), a('g10', 'German 10th Army', 'axis', 20.6, 51.5, 300_000, 20),
      a('g14', 'German 14th Army', 'axis', 21.3, 50.2, 210_000, 70),
      a('pPoz', 'Army Poznań', 'allied', 18.8, 52.42, 100_000, 160), a('pPom', 'Army Pomorze', 'allied', 17.9, 52.5, 90_000, 160),
      a('pWar', 'Warsaw garrison', 'allied', 21.35, 52.35, 80_000, 230), a('pLub', 'Army Lublin', 'allied', 22.5, 51.3, 50_000, 260),
    ],
    attacks: [
      go('allied', [19.2, 52.42], [19.24, 52.15], [19.22, 51.85]), go('allied', [19.72, 52.42], [19.85, 52.15], [20.0, 51.87]),
      go('axis', [20.6, 51.75], [20.72, 51.95], [20.92, 52.12]), go('axis', [21.45, 52.95], [21.75, 52.65], [21.95, 52.3]),
      go('axis', [21.8, 53.35], [22.35, 53.1], [22.75, 52.65]), go('axis', [21.75, 50.0], [22.3, 49.95], [23.1, 49.9]),
    ],
    sources: [KENNEDY, ATLAS, wiki('Battle_of_the_Bzura')],
  },
  {
    id: 'asia', state: '1939-09-16', date: '16 September 1939', title: 'Meanwhile in Asia',
    body: ['Europe’s war is two weeks old. China’s has lasted more than two years. Japan took Manchuria in 1931 and launched a full invasion in July 1937. It now holds Beijing, Shanghai, Nanjing and most of the coast. After taking Nanjing, its troops murdered at least 100,000 people, and by many estimates more than 200,000.',
      'China fights on from Chongqing, deep inland, under heavy bombing. Inside the occupied area Japan mostly controls the cities and railways, and guerrillas are active in much of the countryside.',
      'Today a ceasefire also ends an undeclared war on the Mongolian border, where the Red Army under Georgy Zhukov has crushed a Japanese force at Khalkhin Gol. Japan will later look south for new conquests instead. The next day, Soviet troops march into Poland.'],
    camera: { center: [116.5, 35.5], zoom: 3.75, pitch: 22, bearing: 0, phoneZoom: 2.9 }, armies: [], castle: 'burning', region: 'asia',
    attacks: [
      { side: 'axis', size: 9, path: [[115.6, 28.75], [114.5, 28.75], [113.4, 28.35]] }, { side: 'axis', size: 9, path: [[113.5, 29.75], [113.2, 29.0], [113.0, 28.35]] },
      { side: 'soviet', size: 9, path: [[114.4, 48.6], [116.6, 48.1], [118.6, 47.75]] },
    ],
    note: 'Front lines in China are rough estimates.',
    photos: [PHOTO.wuhan, PHOTO.khalkhin],
    sources: [wiki('Second_Sino-Japanese_War'), wiki('Nanjing_Massacre'), wiki('Bombing_of_Chongqing'), wiki('Battles_of_Khalkhin_Gol')],
  },
  {
    id: 'soviets', state: '1939-09-17', date: '17 September 1939', title: 'The Soviet Union invades from the east',
    body: ['The Red Army crosses Poland’s eastern border with around 600,000 troops. Most Polish forces are already committed against Germany.',
      'That night the Polish government crosses into Romania. Poland never formally surrenders.'],
    camera: { center: [24.6, 51.6], zoom: 5.6, pitch: 48, bearing: 0 }, castle: 'burning',
    armies: [
      a('sB', 'Soviet Belorussian Front', 'soviet', 27.4, 53.6, 300_000, 270), a('sU', 'Soviet Ukrainian Front', 'soviet', 26.9, 50.1, 300_000, 270),
      a('g3', 'German 3rd Army', 'axis', 22.3, 52.15, 320_000, 200), a('g4', 'German 4th Army', 'axis', 22.75, 53.25, 230_000, 120),
      a('g10', 'German 10th Army', 'axis', 21.1, 51.1, 300_000, 60), a('g14', 'German 14th Army', 'axis', 22.7, 49.95, 210_000, 60),
      a('g8', 'German 8th Army', 'axis', 19.0, 51.75, 180_000, 45), a('pPoz', 'Bzura pocket', 'allied', 20.0, 52.3, 40_000, 90),
      a('pLub', 'Armies Lublin and Kraków', 'allied', 23.1, 51.25, 60_000, 230), a('pWar', 'Warsaw garrison', 'allied', 21.03, 52.24, 120_000, 230),
      a('pLw', 'Lwów garrison', 'allied', 24.03, 49.84, 12_000, 270), a('pWil', 'Wilno and Grodno groups', 'allied', 25.0, 54.3, 20_000, 90),
    ],
    attacks: [
      go('soviet', [27.9, 54.75], [26.9, 54.72], [25.7, 54.68]), go('soviet', [27.0, 53.3], [25.9, 53.25], [24.6, 53.5]),
      go('soviet', [27.9, 52.6], [26.8, 52.35], [25.6, 52.2]), go('soviet', [26.6, 50.75], [25.7, 50.75], [24.8, 50.75]),
      go('soviet', [26.4, 49.5], [25.5, 49.55], [24.55, 49.75]), go('axis', [23.5, 52.45], [23.6, 52.0], [23.55, 51.5]),
      go('axis', [21.85, 51.05], [22.15, 51.1], [22.5, 51.22]),
    ],
    photos: [PHOTO.plane],
    sources: [KENNEDY, wiki('Soviet_invasion_of_Poland')],
  },
  {
    id: 'fire', state: '1939-09-17', date: '17 September 1939', title: 'The castle burns',
    body: ['The same day, German shells set the Royal Castle alight. The roof and the clock tower burn. Staff and volunteers carry paintings and furniture out of the building under fire.'],
    camera: { ...WARSAW, zoom: 16.7, bearing: 52 }, armies: [], castle: 'burning',
    button: 'Warsaw burns', photos: [PHOTO.burning],
    sources: [wiki('Royal_Castle,_Warsaw')],
  },
  {
    id: 'surrender', state: '1939-09-28', date: '28 September 1939', title: 'Warsaw surrenders',
    body: ['After three weeks of siege, with water and food running out, the city capitulates. Thousands of civilians are dead. German troops march in on 1 October.',
      'The burned castle is looted. It will be blown up in 1944, and rebuilt in the 1970s and 80s.'],
    camera: { ...WARSAW, bearing: 20 }, armies: [], castle: 'burned',
    photos: [PHOTO.refugees, PHOTO.prisoners, PHOTO.shell],
    sources: [wiki('Siege_of_Warsaw_(1939)'), wiki('Royal_Castle,_Warsaw')],
  },
  {
    id: 'partition', state: '1939-10-06', date: '6 October 1939', title: 'Poland is divided',
    body: ['The last large Polish unit gives up near Kock. Germany and the Soviet Union have split the country along a line agreed on 28 September.',
      'Tens of thousands of Polish soldiers escape through Romania and Hungary to go on fighting from the west.'],
    camera: { center: [21, 51.9], zoom: 5.5, pitch: 38, bearing: 0 }, armies: [], castle: 'burned',
    photos: [PHOTO.handshake, PHOTO.treaty],
    sources: [wiki('Battle_of_Kock_(1939)'), wiki('German–Soviet_Boundary_and_Friendship_Treaty')],
  },
  {
    id: 'scapa', state: '1939-10-14', date: '14 October 1939', title: 'A U-boat inside Scapa Flow',
    body: ['Just after midnight, U-47 slips through a gap in the defences of Britain’s main naval base, in Orkney. Its first torpedoes do little damage, and the crew of the battleship Royal Oak suspect an accident on board.',
      'At 1:16 a.m. three more torpedoes hit. The ship sinks in 13 minutes. Of the 835 men who die, 134 are boys under 18.'],
    camera: { center: [-2.9862, 58.9293], zoom: 16, pitch: 62, bearing: 14 }, armies: [], castle: 'burned',
    fleet: {
      anchor: [-2.9858, 58.9305],
      ships: [
        { name: 'HMS Royal Oak', kind: 'royalOak', side: 'allied', at: [-2.9858, 58.9305], heading: 108, burning: true, sinking: true },
        { name: 'U-47', kind: 'submarine', side: 'axis', at: [-2.98745, 58.9279], heading: 14, moving: true },
      ],
      torpedoes: [{ from: [-2.98725, 58.9283], to: [-2.98655, 58.9305] }, { from: [-2.98718, 58.9283], to: [-2.9859, 58.93038] }, { from: [-2.98711, 58.9283], to: [-2.98525, 58.93026] }],
    },
    note: 'Ships are true to size. U-47 fired from further away, and at night.',
    also: [
      ['17 September', 'U-29 had already sunk the aircraft carrier HMS Courageous off Ireland, with the loss of 519 lives.'],
      ['17 October', 'French troops finish withdrawing from a small advance into the Saar, on the German border. Little happens on that front until spring. People call it the “Phoney War”.'],
    ],
    photos: [PHOTO.royalOak, PHOTO.survivors, PHOTO.courageous],
    sources: [wiki('HMS_Royal_Oak_(08)'), wiki('HMS_Courageous_(50)'), wiki('Saar_Offensive')],
  },
  {
    id: 'winter', state: '1939-11-30', date: '30 November 1939', title: 'The Soviet Union invades Finland',
    body: ['Finland has refused Soviet demands for land near Leningrad. The Red Army attacks along the whole border without declaring war, and bombs Helsinki.',
      'About 450,000 Soviet troops take part. On the Karelian Isthmus they outnumber the Finns by roughly two to one. The Finns hold them there through December. The Winter War will last until March 1940.'],
    camera: { center: [30.4, 63.6], zoom: 4.7, pitch: 42, bearing: 0 }, castle: 'burned',
    // Isthmus totals and the Soviet total are from the source below. The split of the rest is estimated from division counts.
    armies: [
      a('s7', 'Soviet 7th Army', 'soviet', 31.0, 59.75, 250_000, 310), a('s8', 'Soviet 8th Army', 'soviet', 33.6, 62.2, 110_000, 270),
      a('s9', 'Soviet 9th Army', 'soviet', 32.6, 65.2, 50_000, 270), a('s14', 'Soviet 14th Army', 'soviet', 34.0, 68.3, 40_000, 300),
      a('fI', 'Finnish Army of the Isthmus', 'finland', 26.7, 61.7, 130_000, 130), a('f4', 'Finnish IV Corps', 'finland', 30.1, 62.5, 40_000, 90),
      a('fN', 'North Finland Group', 'finland', 27.6, 65.3, 20_000, 90),
    ],
    attacks: [
      go('soviet', [30.3, 60.12], [29.6, 60.35], [28.9, 60.6]), go('soviet', [33.0, 61.6], [32.1, 61.6], [31.1, 61.75]),
      go('soviet', [31.3, 64.95], [30.2, 64.95], [28.9, 64.9]), go('soviet', [31.2, 66.7], [30.0, 66.8], [28.7, 66.75]),
      go('soviet', [33.0, 69.25], [32.0, 69.4], [30.8, 69.3]),
    ],
    also: [
      ['14 December', 'The League of Nations expels the Soviet Union for the attack.'],
    ],
    photos: [PHOTO.evacuation, PHOTO.gunners],
    sources: [wiki('Winter_War')],
  },
  {
    id: 'plate', state: '1939-12-13', date: '13 December 1939', title: 'The Battle of the River Plate',
    body: ['The German warship Admiral Graf Spee has been sinking merchant ships across the southern oceans. Off Uruguay, three smaller cruisers find it: Exeter, Ajax and Achilles, which serves with the New Zealand Division.',
      'Exeter is badly damaged, but a shell also wrecks Graf Spee’s fuel system. It makes for neutral Montevideo, with Ajax and Achilles following. In all, 108 sailors are killed.',
      'Captain Langsdorff comes to believe, wrongly, that a far stronger British force is waiting. On 17 December he has his ship blown up outside the harbour.'],
    camera: { center: [-52.6, -35.7], zoom: 5.95, pitch: 42, bearing: 0, phoneZoom: 4.45 }, armies: [], castle: 'burned',
    fleet: {
      anchor: [-52, -35],
      ships: [
        { name: 'Admiral Graf Spee', kind: 'grafSpee', side: 'axis', at: [-50.9, -34.9], heading: 285, px: 105, moving: true, firing: 190 },
        { name: 'HMS Exeter', kind: 'exeter', side: 'allied', at: [-51.9, -36.9], heading: 320, px: 98, moving: true, burning: true, firing: 10 },
        { name: 'HMS Ajax', kind: 'leander', side: 'allied', at: [-49.3, -34.1], heading: 290, px: 94, moving: true, firing: 245 },
        { name: 'HMS Achilles', kind: 'leander', side: 'allied', at: [-49.0, -35.6], heading: 290, px: 94, moving: true, firing: 285 },
        { name: 'Graf Spee scuttled, 17 December', kind: 'grafSpee', side: 'axis', at: [-56.4, -35.35], heading: 250, px: 105, burning: true, sinking: true },
      ],
    },
    attacks: [{ side: 'axis', sea: true, path: [[-52.1, -35.0], [-53.6, -35.4], [-55.2, -35.45]] }],
    region: 'plate', note: 'Ships are hugely enlarged, and their positions simplified.',
    also: [
      ['4 November', 'The United States lets Britain and France buy American weapons, if they pay in cash and carry them in their own ships. That makes control of the Atlantic matter even more.'],
    ],
    photos: [PHOTO.spee, PHOTO.achilles, PHOTO.exeter],
    sources: [wiki('Battle_of_the_River_Plate'), wiki('German_cruiser_Admiral_Graf_Spee'), wiki('Neutrality_Acts_of_the_1930s')],
  },
  {
    id: 'summa', state: '1940-02-11', date: '11 February 1940', title: 'The Red Army breaks through in Finland',
    body: ['Finland has held off a far larger army for ten weeks. In early January the Finns destroyed a whole Soviet division on the Raate road, near Suomussalmi.',
      'The Soviet Union regroups under a new commander, Semyon Timoshenko. About 460,000 soldiers and 3,000 tanks now face the Karelian Isthmus. After ten days of shelling they break the main Finnish defences, the Mannerheim Line, near Summa. The Finns begin to fall back towards Viipuri.'],
    camera: { center: [29.7, 60.9], zoom: 6.9, pitch: 48, bearing: 0, phoneZoom: 6 }, castle: 'burned',
    armies: [
      a('s7', 'Soviet armies on the Isthmus', 'soviet', 29.75, 60.33, 460_000, 320), a('s8', 'Soviet forces north of Ladoga', 'soviet', 32.6, 61.6, 120_000, 290),
      a('fI', 'Finnish Army of the Isthmus', 'finland', 29.2, 60.88, 130_000, 160), a('f4', 'Finnish IV Corps', 'finland', 30.9, 62.1, 40_000, 110),
    ],
    attacks: [go('soviet', [29.2, 60.38], [29.08, 60.5], [28.9, 60.64]), go('soviet', [29.75, 60.5], [29.72, 60.62], [29.62, 60.76]), go('soviet', [30.4, 60.5], [30.38, 60.64], [30.3, 60.78])],
    also: [
      ['8 January', 'Britain starts food rationing with bacon, butter and sugar.'],
      ['10 January', 'A German plane carrying plans for the attack in the west crash-lands in neutral Belgium. Weeks later Hitler backs a bolder plan, through the Ardennes.'],
    ],
    photos: [PHOTO.raate, PHOTO.tank],
    sources: [wiki('Winter_War'), wiki('Battle_of_Summa'), wiki('Battle_of_Raate_Road'), wiki('Mechelen_incident'), wiki('Rationing_in_the_United_Kingdom')],
  },
  {
    id: 'altmark', state: '1940-02-16', date: '16 February 1940', title: 'The Altmark incident',
    body: ['The German tanker Altmark supplied Graf Spee. Now it is heading home through neutral Norwegian waters with 299 captured British sailors in its hold. British ships force it to shelter in the narrow Jøssingfjord.',
      'That night the destroyer HMS Cossack goes in after it, despite Norwegian protests. Sailors board the tanker and free the prisoners. Eight Germans are killed.',
      'Hitler decides that Norway cannot keep the British out. Two weeks later he orders an invasion.'],
    camera: { center: [6.3438, 58.3207], zoom: 15.7, pitch: 62, bearing: 20 }, armies: [], castle: 'burned',
    fleet: {
      anchor: [6.3435, 58.3205], inshore: true,
      ships: [
        { name: 'Altmark', kind: 'tanker', side: 'axis', at: [6.3437, 58.3206], heading: 40 },
        { name: 'HMS Cossack', kind: 'destroyer', side: 'allied', at: [6.3443, 58.3202], heading: 40, moving: true },
      ],
    },
    note: 'Ships are about true to size. The boarding took place at night.',
    photos: [PHOTO.altmark, PHOTO.leith],
    sources: [wiki('Altmark_incident'), wiki('Norwegian_campaign')],
  },
  {
    id: 'moscow', state: '1940-03-13', date: '13 March 1940', title: 'The Winter War ends',
    body: ['After 105 days, Finland accepts the Soviet terms. The peace signed in Moscow takes effect today.',
      'Finland stays independent, but gives up about 9% of its land, including Viipuri, one of its largest cities. It must also lease the port of Hanko to the Soviet navy. Some 422,000 people leave the lost areas, 12% of the population.'],
    camera: { center: [29.2, 62.6], zoom: 5, pitch: 38, bearing: 0 }, armies: [], castle: 'burned',
    also: [
      ['5 March', 'Stalin and the Soviet leadership order the killing of Polish officers, police and other prisoners held since 1939. About 22,000 are shot in April and May. It becomes known as the Katyn massacre.'],
      ['21 March', 'Paul Reynaud replaces Édouard Daladier as prime minister of France.'],
    ],
    photos: [PHOTO.finns],
    sources: [wiki('Moscow_Peace_Treaty'), wiki('Winter_War'), wiki('Katyn_massacre'), wiki('Paul_Reynaud')],
  },
  {
    id: 'norway', state: '1940-04-09', date: '9 April 1940', title: 'Germany invades Denmark and Norway',
    body: ['Germany depends on Swedish iron ore, much of it shipped through the Norwegian port of Narvik. Before dawn it attacks both countries, landing at Norway’s main ports in a single day.',
      'Denmark stops fighting within hours. Norway fights on, and British, French and Polish troops come to help. The campaign lasts two months.'],
    camera: { center: [9.5, 61.2], zoom: 4.45, pitch: 36, bearing: 0 }, armies: [], castle: 'burned',
    fleet: {
      anchor: [8, 62],
      ships: [
        { name: 'Narvik group: 10 destroyers', kind: 'destroyer', side: 'axis', at: [12.4, 67.75], heading: 60, px: 58, moving: true },
        { name: 'HMS Renown', kind: 'renown', side: 'allied', at: [5.2, 67.0], heading: 20, px: 92, moving: true, firing: 45 },
        { name: 'Trondheim group: Admiral Hipper', kind: 'hipper', side: 'axis', at: [6.6, 64.2], heading: 110, px: 82, moving: true },
        { name: 'Bergen group: Königsberg and Köln', kind: 'destroyer', side: 'axis', at: [2.6, 60.4], heading: 85, px: 72, moving: true },
        { name: 'Oslo group: Blücher', kind: 'hipper', side: 'axis', at: [10.3, 58.1], heading: 10, px: 82, moving: true },
      ],
    },
    attacks: [
      { side: 'axis', sea: true, path: [[13.3, 67.85], [14.8, 68.1], [16.4, 68.35]] }, { side: 'axis', sea: true, path: [[7.3, 64.05], [8.2, 63.85], [9.6, 63.6]] },
      { side: 'axis', sea: true, path: [[3.4, 60.4], [4.1, 60.42], [5.0, 60.4]] }, { side: 'axis', sea: true, path: [[7.6, 57.0], [7.8, 57.4], [8.0, 58.0]] },
      { side: 'axis', sea: true, path: [[10.55, 58.55], [10.6, 58.95], [10.6, 59.45]] }, go('axis', [9.2, 54.6], [9.25, 55.2], [9.3, 56.2]),
    ],
    note: 'Ships are hugely enlarged, and their positions simplified.',
    also: [
      ['9 April', 'With the government in flight, the Norwegian Nazi leader Vidkun Quisling declares himself prime minister on the radio.'],
      ['10 April', 'British dive bombers sink the cruiser Königsberg at Bergen.'],
      ['10 and 13 April', 'British warships enter the fjords around Narvik twice. All ten German destroyers sent there are lost.'],
      ['28 May', 'Allied troops retake Narvik, but the disaster in France soon forces them to leave. The fighting in Norway ends on 10 June. King Haakon VII escapes to Britain.'],
      ['8 June', 'The German battleships Scharnhorst and Gneisenau sink the aircraft carrier HMS Glorious as it leaves Norway. More than 1,200 men are lost.'],
    ],
    photos: [PHOTO.danes, PHOTO.kunne],
    sources: [wiki('Norwegian_campaign'), wiki('German_invasion_of_Denmark_(1940)'), wiki('Battles_of_Narvik'), wiki('HMS_Glorious'), wiki('German_cruiser_Königsberg')],
  },
  {
    id: 'drobak', state: '1940-04-09', date: '9 April 1940', title: 'An old fortress sinks a new cruiser',
    body: ['The heavy cruiser Blücher leads the force sent to seize Oslo. In the narrow Drøbak Sound it passes Oscarsborg, a fortress whose main guns date from the 1890s. Two shells set the ship on fire. Then two torpedoes, fired from a hidden battery on an islet, hit it.',
      'Blücher sinks at 6:22 a.m. Between 650 and 800 Germans die. The delay gives Norway’s king and government time to escape from the capital.'],
    camera: { center: [10.6149, 59.6766], zoom: 15.9, pitch: 62, bearing: -18 }, armies: [], castle: 'burned',
    fleet: {
      anchor: [10.6155, 59.6765],
      ships: [{ name: 'Blücher', kind: 'hipper', side: 'axis', at: [10.6155, 59.6772], heading: 350, burning: true, moving: true }],
      torpedoes: [{ from: [10.6095, 59.6757], to: [10.6148, 59.6769] }, { from: [10.6095, 59.6759], to: [10.6144, 59.6777] }],
    },
    note: 'Blücher is true to size. Its exact position is approximate.',
    button: 'Oslofjord', photos: [PHOTO.blucher, PHOTO.capsized],
    sources: [wiki('Battle_of_Drøbak_Sound')],
  },
  {
    id: 'west', state: '1940-05-10', date: '10 May 1940', title: 'Germany attacks in the west',
    body: ['Germany invades the Netherlands, Belgium and Luxembourg, all neutral until now. The best Allied troops hurry north into Belgium to meet the attack.',
      'It is what Germany hoped for. The main blow falls further south. Most of its tanks come through the wooded Ardennes hills, and on 13 May they start crossing the river Meuse at Sedan.'],
    camera: { center: [5.0, 50.6], zoom: 6.2, pitch: 46, bearing: 0 }, castle: 'burned',
    armies: [
      a('gB', 'German Army Group B', 'axis', 7.2, 51.9, 440_000, 260), a('gA', 'German Army Group A', 'axis', 7.2, 50.25, 680_000, 260), a('gC', 'German Army Group C', 'axis', 8.1, 49.0, 270_000, 230),
      a('nl', 'Dutch army', 'allied', 5.2, 52.15, 280_000, 90), a('be', 'Belgian army', 'allied', 4.6, 51.0, 550_000, 90),
      a('bef', 'British Expeditionary Force', 'allied', 2.9, 50.5, 390_000, 60), a('f1', 'French 1st Army Group', 'allied', 3.9, 49.75, 400_000, 45), a('f2', 'French 2nd Army Group', 'allied', 6.0, 48.75, 500_000, 60),
    ],
    attacks: [
      go('axis', [6.6, 51.65], [5.7, 51.7], [4.75, 51.72]), go('axis', [6.2, 51.0], [5.5, 50.88], [4.85, 50.85]),
      go('axis', [6.55, 50.38], [5.6, 50.3], [5.0, 50.25]), go('axis', [6.35, 49.95], [5.6, 49.9], [4.95, 49.75]),
      go('allied', [3.3, 50.62], [3.8, 50.78], [4.4, 50.78]),
    ],
    also: [
      ['10 May', 'Winston Churchill becomes Britain’s prime minister. The same day, British troops occupy neutral Iceland to keep Germany out.'],
      ['14 May', 'German bombers destroy the centre of Rotterdam, killing more than 800 people and leaving almost 80,000 homeless. The main Dutch forces surrender that evening.'],
      ['15 May', 'In response, British bombers begin attacking industry inside Germany.'],
    ],
    photos: [PHOTO.carriers, PHOTO.rotterdam],
    sources: [WEST(11), wiki('Battle_of_France'), wiki('Battle_of_the_Netherlands'), wiki('German_bombing_of_Rotterdam'), wiki('British_occupation_of_Iceland'), wiki('Strategic_bombing_during_World_War_II')],
  },
  {
    id: 'channel', state: '1940-05-21', date: '21 May 1940', title: 'The Germans reach the sea',
    body: ['German tanks have crossed northern France in a week. On the evening of 20 May they reach the Channel coast near Abbeville.',
      'The Belgian army, the British and the best of the French are now cut off in the north. On 21 May British tanks counter-attack at Arras. It alarms the German command, but does not break through.'],
    camera: { center: [3.2, 50.25], zoom: 7.1, pitch: 48, bearing: 0 }, castle: 'burned',
    armies: [
      a('be', 'Belgian army', 'allied', 3.25, 51.05, 450_000, 90), a('bef', 'British Expeditionary Force', 'allied', 2.4, 50.78, 300_000, 150), a('f1', 'French First Army', 'allied', 3.1, 50.47, 200_000, 170),
      a('gB', 'German Army Group B', 'axis', 4.6, 50.95, 400_000, 270), a('gA', 'German Army Group A', 'axis', 4.1, 50.0, 680_000, 290), a('f3', 'New French front', 'allied', 2.7, 49.45, 300_000, 20),
    ],
    attacks: [
      go('axis', [3.6, 49.95], [2.9, 50.08], [1.95, 50.14]), go('axis', [3.6, 50.17], [3.1, 50.2], [2.6, 50.25]), go('axis', [4.2, 50.72], [3.8, 50.78], [3.45, 50.72]),
      go('allied', [2.72, 50.45], [2.74, 50.34], [2.76, 50.2]),
    ],
    photos: [PHOTO.belgians],
    sources: [WEST(12), wiki('Battle_of_France'), wiki('Battle_of_Arras_(1940)')],
  },
  {
    id: 'dunkirk', state: '1940-05-26', date: '26 May 1940', title: 'Escape from Dunkirk',
    body: ['The trapped armies fall back on one last port. The German tanks had been ordered to halt for two days, which gave the Allies time to build a defence around it.',
      'Britain expects to save perhaps 45,000 men. By 4 June more than 800 vessels, from destroyers to fishing boats, have carried away 338,226 British, French and other Allied soldiers. Nearly all their heavy equipment stays behind.'],
    camera: { center: [2.2, 50.95], zoom: 8.15, pitch: 50, bearing: 0, phoneZoom: 7.3 }, castle: 'burned',
    armies: [
      a('pocket', 'Allied forces in the pocket', 'allied', 2.72, 50.85, 400_000, 330), a('gB', 'German Army Group B', 'axis', 3.75, 50.75, 300_000, 290), a('gA', 'German Army Group A', 'axis', 2.0, 50.45, 300_000, 45),
    ],
    fleet: {
      anchor: [2.0, 51.2],
      ships: [
        { name: 'Destroyers', kind: 'destroyer', side: 'allied', at: [1.72, 51.24], heading: 290, px: 74, moving: true },
        { name: '', kind: 'destroyer', side: 'allied', at: [2.28, 51.2], heading: 120, px: 74, moving: true },
        { name: 'Ferries', kind: 'ferry', side: 'allied', at: [1.98, 51.36], heading: 280, px: 66, moving: true },
        { name: 'Mona’s Queen, mined 29 May', kind: 'ferry', side: 'allied', at: [2.62, 51.33], heading: 130, px: 66, burning: true, sinking: true },
        { name: 'Little ships', kind: 'boat', side: 'allied', at: [2.12, 51.12], heading: 110, px: 30, moving: true },
        { name: '', kind: 'boat', side: 'allied', at: [2.0, 51.17], heading: 115, px: 30, moving: true }, { name: '', kind: 'boat', side: 'allied', at: [1.87, 51.13], heading: 105, px: 30, moving: true },
      ],
    },
    attacks: [
      go('axis', [2.0, 50.75], [2.15, 50.82], [2.4, 50.88]), go('axis', [3.35, 50.82], [3.15, 50.9], [2.9, 50.98]), go('axis', [2.75, 50.42], [2.8, 50.52], [2.88, 50.64]),
    ],
    note: 'Ships are hugely enlarged, and their positions simplified.',
    also: [
      ['28 May', 'King Leopold III surrenders the Belgian army.'],
      ['31 May', 'At Lille, the last of the French First Army gives up after holding off seven German divisions for four days.'],
      ['4 June', 'Churchill tells Parliament that Britain will fight on, whatever happens in France.'],
    ],
    photos: [PHOTO.dover, PHOTO.mona],
    sources: [WEST(13), wiki('Dunkirk_evacuation'), wiki('Battle_of_Dunkirk')],
  },
  {
    id: 'beaches', state: '1940-05-26', date: '26 May 1940', title: 'Waiting on the beaches',
    body: ['Bombing has wrecked Dunkirk’s docks and set its oil tanks on fire. Soldiers gather on the wide sands east of the town. They wade out in long queues, and many wait for hours in water up to their shoulders.',
      'Large ships cannot come close to the shore. From 28 May the “little ships”, among them fishing boats, yachts and lifeboats, ferry men from the shallows to the ships waiting further out.',
      'Most of the rescued leave from the harbour’s long breakwaters. Almost 200,000 board from the eastern one alone.'],
    camera: { center: [2.49257, 51.07500], zoom: 16.1, pitch: 71, bearing: 266, phoneZoom: 15.4 }, armies: [], castle: 'burned',
    fleet: {
      anchor: [2.49093, 51.07647], inshore: true,
      ships: [
        { name: 'Destroyer', kind: 'destroyer', side: 'allied', at: [2.49212, 51.07655], heading: 238 },
        { name: 'Ferry', kind: 'ferry', side: 'allied', at: [2.48893, 51.07621], heading: 72 },
        { name: 'Destroyer', kind: 'destroyer', side: 'allied', at: [2.48629, 51.07529], heading: 244 },
      ],
    },
    beach: { shore: [2.4945, 51.0747], sea: 336.4, queues: [-60, 50, 160, 270, 390, 510], ships: [0, 0, 1, 1, 2, 2] },
    note: 'Soldiers and small boats are enlarged, and there were far more of them.',
    button: 'Beaches', photos: [PHOTO.beach],
    sources: [wiki('Dunkirk_evacuation'), wiki('Little_Ships_of_Dunkirk')],
  },
  {
    id: 'france', state: '1940-06-14', date: '14 June 1940', title: 'France collapses',
    body: ['On 5 June the Germans attack again, now to the south. The French fight hard on the Somme and the Aisne, but they are badly outnumbered. Within days the line breaks.',
      'The government declares Paris an open city, one that will not be defended. Millions of people are on the roads, fleeing south. On 14 June German troops enter Paris.'],
    camera: { center: [3.4, 48.7], zoom: 6.1, pitch: 46, bearing: 0 }, castle: 'burned',
    armies: [
      a('gB', 'German Army Group B', 'axis', 1.9, 49.75, 750_000, 180), a('gA', 'German Army Group A', 'axis', 4.4, 49.5, 680_000, 160), a('gC', 'German Army Group C', 'axis', 7.6, 49.4, 270_000, 200),
      a('f3', 'French armies in retreat', 'allied', 2.2, 47.85, 400_000, 200), a('f2', 'French 2nd Army Group', 'allied', 6.2, 48.55, 400_000, 30),
    ],
    attacks: [
      go('axis', [1.3, 49.35], [0.9, 48.95], [0.2, 48.6]), go('axis', [2.7, 49.0], [2.75, 48.6], [2.6, 48.15]), go('axis', [4.3, 49.0], [4.7, 48.4], [5.0, 47.8]), go('axis', [7.2, 49.35], [7.0, 49.05], [6.8, 48.8]),
    ],
    also: [
      ['10 June', 'Italy declares war on France and Britain. The map now shows it as a full member of the Axis.'],
      ['12 June', 'Allied troops cut off at Saint-Valery-en-Caux surrender. They include more than 6,000 men of the 51st Highland Division.'],
      ['17 June', 'Marshal Philippe Pétain, France’s new prime minister, asks for an armistice. The same day, German aircraft sink the liner Lancastria off Saint-Nazaire as it carries away troops and civilians. About 4,000 people die.'],
    ],
    photos: [PHOTO.leaving],
    sources: [WEST(14), wiki('Battle_of_France'), wiki('RMS_Lancastria'), wiki('Operation_Cycle')],
  },
  {
    id: 'paris', state: '1940-06-14', date: '14 June 1940', title: 'Paris is occupied',
    body: ['The city falls without a battle, and its landmarks survive. By then about two-thirds of Parisians have fled.',
      'On 23 June Hitler makes a short early-morning tour. He views the Eiffel Tower from across the river. He does not go up it.'],
    camera: { center: [2.2953, 48.8590], zoom: 15.3, pitch: 66, bearing: 128 }, armies: [], castle: 'burned',
    button: 'Paris', photos: [PHOTO.tour],
    sources: [wiki('Paris_in_World_War_II')],
  },
  {
    id: 'armistice', state: '1940-06-25', date: '25 June 1940', title: 'France is out of the war',
    body: ['The armistice was signed on 22 June, in the same railway carriage where Germany admitted defeat in 1918. The guns stop on 25 June.',
      'Germany occupies three-fifths of France, including the whole Atlantic coast. Marshal Pétain’s government will rule the rest from the town of Vichy. About 85,000 French soldiers have been killed and 1.5 million taken prisoner. Britain fights on.'],
    camera: { center: [3, 47.2], zoom: 5.2, pitch: 34, bearing: 0 }, armies: [], castle: 'burned',
    also: [
      ['17 June', 'Soviet troops have moved into Lithuania, Latvia and Estonia. All three will be annexed in August.'],
      ['18 June', 'From London, General Charles de Gaulle calls on the French to keep fighting.'],
      ['30 June', 'German troops start occupying the Channel Islands, the only part of the British Isles they will ever hold.'],
    ],
    photos: [PHOTO.carriage],
    sources: [WEST(15), wiki('Armistice_of_22_June_1940'), wiki('Appeal_of_18_June'), wiki('Occupation_of_the_Baltic_states'), wiki('German_occupation_of_the_Channel_Islands')],
  },
  {
    id: 'britain', state: '1940-07-10', date: '10 July 1940', title: 'The Battle of Britain begins',
    body: ['Britain now faces Germany without a major ally in Europe. To invade, Hitler first needs control of the air. The German air force, the Luftwaffe, starts by attacking ships in the Channel.',
      'Radar stations along the coast spot raids as they form up over France. Controllers on the ground then send fighters to meet them, so the smaller Royal Air Force wastes little effort searching.',
      'Of almost 3,000 airmen who fly for the RAF in this battle, about one in five comes from abroad. The largest group is Polish.'],
    camera: { center: [0.7, 50.6], zoom: 6.7, pitch: 50, bearing: 0, phoneZoom: 5.6 }, armies: [], castle: 'burned',
    air: {
      at: [0.7, 50.7],
      flights: [
        { kind: 'heinkel', side: 'axis', count: 5, px: 52, period: 34, gap: 1.35, path: [[2.7, 50.2, 16000], [1.7, 50.75, 17000], [1.0, 51.1, 17000], [0.2, 51.45, 17000]] },
        { kind: 'heinkel', side: 'axis', count: 3, px: 52, period: 38, phase: 0.45, gap: 1.35, path: [[-1.0, 49.2, 16000], [-1.1, 50.0, 17000], [-1.2, 50.6, 17000], [-1.35, 51.1, 17000]] },
        { kind: 'messerschmitt', side: 'axis', count: 4, px: 38, period: 30, phase: 0.2, trail: true, gap: 2.2, path: [[2.6, 50.6, 27000], [1.9, 51.0, 28000], [1.2, 51.35, 27000], [0.9, 51.0, 26000], [1.5, 50.4, 26000]] },
        { kind: 'spitfire', side: 'allied', count: 4, px: 38, period: 22, loop: true, trail: true, gap: 2.4, path: [[0.1, 51.35, 24000], [0.9, 51.25, 26000], [1.5, 50.95, 24000], [0.9, 50.7, 22000], [0.2, 50.95, 23000]] },
        { kind: 'spitfire', side: 'allied', count: 3, px: 38, period: 24, phase: 0.4, loop: true, trail: true, gap: 2.4, path: [[-1.7, 51.0, 23000], [-1.0, 50.85, 26000], [-0.7, 50.45, 23000], [-1.4, 50.3, 22000]] },
      ],
    },
    note: 'Aircraft are hugely enlarged, and their routes simplified.',
    also: [
      ['3 July', 'Britain attacks the French fleet at Mers-el-Kébir in Algeria, to keep it out of German hands. Almost 1,300 French sailors are killed by their former allies.'],
      ['16 July', 'Hitler orders plans for an invasion of Britain, codenamed Sea Lion.'],
      ['3–6 August', 'The Soviet Union annexes Lithuania, Latvia and Estonia.'],
    ],
    photos: [PHOTO.observer],
    sources: [wiki('Battle_of_Britain'), wiki('Attack_on_Mers-el-Kébir')],
  },
  {
    id: 'dogfight', state: '1940-08-13', date: '13 August 1940', title: 'Eagle Day over Kent',
    body: ['The Luftwaffe launches its main attack on the RAF itself: its airfields, radar stations and factories. Bad weather and poor information spoil the first day.',
      'For weeks, fighters twist and turn over southern England while people watch from the ground. The German Messerschmitts have fuel for only a short time over England. British pilots who bail out can be back in the air the same day.',
      'By mid-September both sides have lost heavily, but the RAF has not been beaten.'],
    camera: { center: [1.362, 51.140], zoom: 13.7, pitch: 72, bearing: 58, phoneZoom: 13.1 }, armies: [], castle: 'burned',
    air: {
      at: [1.365, 51.142],
      flights: [
        { kind: 'heinkel', side: 'axis', count: 5, scale: 16, period: 46, gap: 1.35, path: [[1.3735, 51.1233, 1090], [1.3643, 51.1335, 1090], [1.3530, 51.1439, 1090], [1.3424, 51.1546, 1090]] },
        { kind: 'heinkel', side: 'axis', count: 1, scale: 16, period: 34, phase: 0.55, burning: true, path: [[1.3546, 51.1424, 910], [1.3582, 51.1353, 830], [1.3617, 51.1293, 540], [1.3649, 51.1252, 30]] },
        { kind: 'messerschmitt', side: 'axis', count: 1, scale: 18, period: 17, loop: true, vapour: true, path: [[1.3358, 51.1409, 740], [1.3458, 51.1384, 1040], [1.3461, 51.1322, 890], [1.3370, 51.1312, 570], [1.3314, 51.1360, 570]] },
        { kind: 'spitfire', side: 'allied', count: 1, scale: 18, period: 17, phase: -0.1, loop: true, vapour: true, firing: true, path: [[1.3358, 51.1409, 740], [1.3458, 51.1384, 1040], [1.3461, 51.1322, 890], [1.3370, 51.1312, 570], [1.3314, 51.1360, 570]] },
        { kind: 'spitfire', side: 'allied', count: 1, scale: 18, period: 19, phase: 0.4, loop: true, vapour: true, path: [[1.3506, 51.1345, 590], [1.3594, 51.1316, 910], [1.3568, 51.1258, 790], [1.3472, 51.1252, 510], [1.3445, 51.1305, 450]] },
        { kind: 'messerschmitt', side: 'axis', count: 1, scale: 18, period: 19, phase: 0.3, loop: true, vapour: true, firing: true, path: [[1.3506, 51.1345, 590], [1.3594, 51.1316, 910], [1.3568, 51.1258, 790], [1.3472, 51.1252, 510], [1.3445, 51.1305, 450]] },
        { kind: 'spitfire', side: 'allied', count: 3, scale: 18, period: 38, phase: 0.2, gap: 1.8, vapour: true, path: [[1.3521, 51.1584, 710], [1.3584, 51.1471, 790], [1.3710, 51.1361, 910], [1.3855, 51.1248, 990]] },
      ],
    },
    note: 'Aircraft are enlarged and fly closer together than they did.',
    also: [
      ['20 August', 'Churchill praises the airmen in Parliament: never, he says, was “so much owed by so many to so few”.'],
      ['25 August', 'British bombers attack Berlin after bombs fall on London.'],
      ['30 August', 'Germany and Italy make Romania hand northern Transylvania to Hungary, a decision known as the Second Vienna Award.'],
    ],
    photos: [PHOTO.contrails, PHOTO.polish],
    sources: [wiki('Adlertag'), wiki('Battle_of_Britain'), wiki('Second_Vienna_Award')],
  },
  {
    id: 'blitz', state: '1940-09-07', date: '7 September 1940', title: 'The Blitz',
    body: ['Late in the afternoon the Luftwaffe turns on London. The docks in the East End burn, and the fires guide more bombers in after dark. London is bombed on 56 of the next 57 days and nights.',
      'People sleep in cellars, garden shelters and Underground stations. By late September about 177,000 spend a night in the Underground. All street lights are out, and Big Ben’s clock faces go unlit.',
      'The raids on British cities last until May 1941 and kill more than 40,000 civilians. But turning on London has given the RAF’s airfields time to recover. On 17 September Hitler puts off the invasion indefinitely.'],
    camera: { center: [-0.1222, 51.5002], zoom: 15.5, pitch: 70, bearing: 52, phoneZoom: 14.5 }, armies: [], castle: 'burned',
    air: {
      at: [-0.122, 51.501], night: 0.7,
      flights: [
        { kind: 'heinkel', side: 'axis', count: 5, scale: 6, period: 44, gap: 1.5, path: [[-0.1096, 51.4938, 290], [-0.1152, 51.4990, 290], [-0.1215, 51.5040, 290], [-0.1271, 51.5092, 290]] },
        { kind: 'heinkel', side: 'axis', count: 3, scale: 6, period: 48, phase: 0.5, gap: 1.5, path: [[-0.0986, 51.4946, 330], [-0.1066, 51.5009, 330], [-0.1155, 51.5080, 330], [-0.1244, 51.5151, 330]] },
      ],
      fires: [[-0.1118, 51.5040, 20], [-0.1065, 51.5012, 24], [-0.099, 51.5075, 34], [-0.093, 51.511, 42], [-0.088, 51.506, 38], [-0.079, 51.5085, 50], [-0.07, 51.504, 58], [-0.062, 51.508, 64], [-0.1035, 51.503, 24], [-0.052, 51.503, 75], [-0.0465, 51.508, 75]],
      lights: [[-0.1175, 51.5075, 1100], [-0.111, 51.5005, 1100], [-0.1215, 51.4955, 1000], [-0.105, 51.509, 1100], [-0.128, 51.508, 1000]],
      flak: { at: [-0.108, 51.509], reach: 650, low: 190, high: 390, n: 26, size: 12 },
    },
    note: 'Fires and aircraft are illustrations. Most buildings shown are modern.',
    also: [['15 September', 'The RAF breaks up the largest daylight raids on London. Britain still marks the date as Battle of Britain Day.']],
    photos: [PHOTO.docks, PHOTO.aldwych],
    sources: [wiki('The_Blitz'), wiki('Battle_of_Britain_Day')],
  },
  {
    id: 'pact', state: '1940-09-27', date: '27 September 1940', title: 'Meanwhile in Asia: Japan joins the Axis',
    body: ['Germany’s victories have left the French and Dutch colonies in Asia almost undefended. Japan moves in. After a short fight at Lạng Sơn, its troops enter the north of French Indochina, cutting the railway that carried supplies to China.',
      'In Berlin, Japan signs the Tripartite Pact with Germany and Italy. Each promises to help the others if they are attacked by a country not yet in the war. The warning is aimed at the United States.',
      'Washington answers by ending exports of scrap iron and steel to Japan. The two countries are on a path that leads to Pearl Harbor.'],
    camera: { center: [113.5, 28.5], zoom: 3.95, pitch: 22, bearing: 0, phoneZoom: 3 }, armies: [], castle: 'burned', region: 'asia',
    attacks: [{ side: 'axis', size: 8, path: [[108.3, 22.7], [107.3, 22.2], [106.0, 21.3]] }, { side: 'axis', size: 8, sea: true, path: [[108.3, 20.1], [107.5, 20.35], [106.75, 20.75]] }],
    note: 'Front lines in China are rough estimates.',
    also: [
      ['June', 'Japan takes Yichang, on the Yangtze, and uses it as a base for bombing Chongqing.'],
      ['20 August', 'Chinese Communist forces open the Hundred Regiments Offensive against railways and garrisons in the north.'],
    ],
    photos: [PHOTO.signing, PHOTO.langson],
    sources: [wiki('Japanese_invasion_of_French_Indochina'), wiki('Tripartite_Pact'), wiki('Hundred_Regiments_Offensive')],
  },
  {
    id: 'greece', state: '1940-10-28', date: '28 October 1940', title: 'Italy invades Greece',
    body: ['Mussolini wants a victory of his own. Before dawn, Italy’s ambassador hands the Greek leader, Ioannis Metaxas, an ultimatum. Metaxas replies: “Then it is war.”',
      'Italian troops cross from Albania, which Italy has held since 1939. They expect an easy campaign. Rain, mud, steep mountains and a determined Greek army are waiting for them.'],
    camera: { center: [20.9, 40.0], zoom: 7.5, pitch: 52, bearing: 0, phoneZoom: 6.6 }, castle: 'burned',
    armies: [
      a('iE', 'Italian Ciamuria Corps', 'axis', 20.15, 40.02, 40_000, 140), a('iJ', 'Julia Alpine Division', 'axis', 20.5, 40.25, 10_000, 130), a('iK', 'Italian Corizza Corps', 'axis', 20.75, 40.62, 40_000, 110),
      a('gE', 'Greek 8th Division', 'allied', 20.72, 39.78, 20_000, 320), a('gM', 'Greek troops in Macedonia', 'allied', 21.4, 40.45, 30_000, 280),
    ],
    attacks: [go('axis', [20.25, 39.85], [20.42, 39.8], [20.55, 39.86]), go('axis', [20.6, 40.2], [20.8, 40.1], [21.0, 39.98]), go('axis', [20.05, 39.72], [20.2, 39.64], [20.3, 39.52])],
    also: [
      ['12 October', 'German troops have begun arriving in Romania, whose oilfields supply Hitler’s armies.'],
      ['23 October', 'Hitler meets Spain’s dictator, Francisco Franco, but cannot bring him into the war.'],
    ],
    photos: [PHOTO.kalpaki],
    sources: [wiki('Greco-Italian_War')],
  },
  {
    id: 'pindus', state: '1940-11-03', date: '3 November 1940', title: 'Battle in the Pindus Mountains',
    body: ['The Julia Division, Italy’s elite mountain troops, pushes 40 kilometres through the Pindus in icy rain and snow. Its goal is the pass at Metsovo, which would split the Greek army in two. It gets as far as the village of Vovousa.',
      'Then Greek troops close in from the heights on every side. The Italians have outrun their supplies. They fight their way out, but lose about a fifth of their men.',
      'No truck can reach this front. Women from the mountain villages carry food and ammunition up to the Greek lines, alongside pack mules. By 13 November the whole area is back in Greek hands.'],
    camera: { center: [21.044, 39.951], zoom: 13.3, pitch: 68, bearing: 335, phoneZoom: 12.7 }, armies: [], castle: 'burned',
    wild: {
      at: [21.044, 39.955], snow: 0.62, tall: 62, trees: { n: 2600, reach: 3600, tall: 95, line: 2000 },
      groups: [
        { side: 'axis', at: [21.043, 39.953], n: 34, wide: 9, facing: 160 }, { side: 'allied', at: [21.026, 39.958], n: 26, wide: 9, facing: 95 }, { side: 'allied', at: [21.066, 39.958], n: 26, wide: 9, facing: 265 },
      ],
      columns: [
        { side: 'allied', n: 22, mules: 3, path: [[21.062, 39.935], [21.066, 39.941], [21.064, 39.947], [21.068, 39.953], [21.067, 39.957]] },
        { side: 'axis', n: 18, path: [[21.041, 39.956], [21.037, 39.962], [21.031, 39.968], [21.028, 39.976]] },
      ],
    },
    note: 'Soldiers, mules and trees are much enlarged. Positions are simplified.',
    sources: [wiki('Battle_of_Pindus'), wiki('Greco-Italian_War')],
  },
  {
    id: 'taranto', state: '1940-11-11', date: '11 November 1940', title: 'Taranto: a fleet hit from the air',
    body: ['Italy’s six battleships lie at anchor in Taranto. After dark, 21 slow Swordfish biplanes fly 270 kilometres from the British aircraft carrier HMS Illustrious.',
      'Flying low over the water through heavy fire, they drop torpedoes adapted for the shallow harbour. Three battleships are hit: Littorio, Caio Duilio and Conte di Cavour. Two aircraft are lost.',
      'It is the first time that ship-borne aircraft alone have crippled a fleet in harbour. Japanese officers study the raid closely before Pearl Harbor.'],
    camera: { center: [17.2125, 40.4555], zoom: 15.1, pitch: 66, bearing: 48, phoneZoom: 14.2 }, armies: [], castle: 'burned',
    fleet: {
      anchor: [17.206, 40.455], inshore: true,
      ships: [
        { name: 'Littorio', kind: 'littorio', side: 'axis', at: [17.2085, 40.4535], heading: 330 }, { name: 'Vittorio Veneto', kind: 'littorio', side: 'axis', at: [17.2125, 40.4500], heading: 330 },
        { name: 'Conte di Cavour', kind: 'cavour', side: 'axis', at: [17.2130, 40.4610], heading: 320, sinking: true, burning: true }, { name: 'Caio Duilio', kind: 'cavour', side: 'axis', at: [17.2175, 40.4570], heading: 330 },
        { name: 'Giulio Cesare', kind: 'cavour', side: 'axis', at: [17.2215, 40.4535], heading: 330 }, { name: 'Andrea Doria', kind: 'cavour', side: 'axis', at: [17.2180, 40.4500], heading: 330 },
      ],
      torpedoes: [{ from: [17.2005, 40.4515], to: [17.2080, 40.4534] }, { from: [17.2035, 40.4575], to: [17.2125, 40.4608] }],
    },
    air: {
      at: [17.206, 40.455], night: 0.62,
      flights: [
        { kind: 'swordfish', side: 'allied', count: 3, scale: 8, period: 24, gap: 2.6, trail: true, path: [[17.1907, 40.4538, 330], [17.1953, 40.4522, 130], [17.2005, 40.4515, 45], [17.2087, 40.4531, 110], [17.2157, 40.4541, 210], [17.2248, 40.4518, 380]] },
        { kind: 'swordfish', side: 'allied', count: 3, scale: 8, period: 26, phase: 0.5, gap: 2.6, trail: true, path: [[17.1908, 40.4564, 360], [17.1975, 40.4567, 140], [17.2035, 40.4575, 45], [17.2113, 40.4603, 130], [17.2191, 40.4600, 280], [17.2275, 40.4549, 420]] },
      ],
      lights: [[17.2275, 40.4725, 900], [17.2235, 40.4655, 900], [17.2305, 40.4605, 900], [17.2320, 40.4530, 900]],
      flak: { at: [17.209, 40.459], reach: 700, low: 150, high: 520, n: 30, size: 11 },
    },
    note: 'Ships are true to size. Aircraft are enlarged, and mooring places approximate.',
    photos: [PHOTO.cavour],
    sources: [wiki('Battle_of_Taranto')],
  },
  {
    id: 'coventry', state: '1940-11-14', date: '14 November 1940', title: 'Coventry burns',
    body: ['On a clear moonlit night, 515 German bombers are sent against Coventry, a centre of the arms industry. Aircraft guided by radio beams mark the target with fires.',
      'The attack goes on until morning. It kills an estimated 568 people, destroys more than 4,300 homes and damages about two-thirds of the city’s buildings.',
      'The medieval cathedral burns out, but its tower and spire still stand. Its ruins are kept today as a memorial.'],
    camera: { center: [-1.5078, 52.4083], zoom: 16.4, pitch: 64, bearing: 35, phoneZoom: 15.7 }, armies: [], castle: 'burned',
    air: {
      at: [-1.5077, 52.408], night: 0.62,
      flights: [
        { kind: 'heinkel', side: 'axis', count: 5, scale: 3.2, period: 40, gap: 1.5, path: [[-1.5145, 52.4127, 250], [-1.5092, 52.4102, 250], [-1.5038, 52.4079, 250], [-1.4976, 52.4055, 250]] },
      ],
      fires: [[-1.5074, 52.40802, 9], [-1.5103, 52.4091, 15], [-1.5120, 52.4076, 18], [-1.5095, 52.4070, 13], [-1.5051, 52.4096, 17], [-1.5030, 52.4080, 18], [-1.5085, 52.4112, 21], [-1.5016, 52.4103, 24], [-1.5125, 52.4110, 24], [-1.5058, 52.4122, 26], [-1.4990, 52.4120, 30]],
      lights: [[-1.4985, 52.4105, 600], [-1.5135, 52.4125, 600], [-1.5045, 52.4140, 600]],
    },
    note: 'Fires are illustrations. Most buildings shown are modern.',
    also: [
      ['5 November', 'Franklin Roosevelt wins a third term as US president.'],
      ['20–24 November', 'Hungary, Romania and Slovakia join the Tripartite Pact.'],
    ],
    photos: [PHOTO.ruins],
    sources: [wiki('Coventry_Blitz'), wiki('Tripartite_Pact')],
  },
  {
    id: 'ghetto', state: '1940-11-16', date: '16 November 1940', title: 'The Warsaw Ghetto is sealed',
    body: ['The German occupiers wall off part of Warsaw and shut the city’s Jews inside. From October 1941, leaving without permission is punished by death. At its fullest the ghetto holds as many as 460,000 people, in about three square kilometres.',
      'Hunger is deliberate policy. In 1941 the official food ration for Jews here averages 184 calories a day. Families share single rooms, and children smuggle food through gaps in the wall. Tens of thousands die of starvation and disease.',
      'The historian Emanuel Ringelblum and dozens of helpers secretly record it all and bury their papers, so that the world will know. In the summer of 1942 the Germans deport at least 254,000 people from here to be murdered in the gas chambers of Treblinka.'],
    camera: { center: [20.9935, 52.2415], zoom: 13.7, pitch: 38, bearing: 0, phoneZoom: 12.7 }, armies: [], castle: 'burned',
    marks: WALL_MARKERS,
    air: { at: [20.9935, 52.2415], night: 0.55 },
    note: 'Each dot is a plaque marking where the ghetto wall stood. Select one to see it. Buildings are modern.',
    photos: [PHOTO.ghettoChildren, PHOTO.ghettoWall],
    sources: [wiki('Warsaw_Ghetto'), wiki('Warsaw_Ghetto_boundary_markers'), wiki('Ringelblum_Archive')],
  },
  {
    id: 'compass', state: '1940-12-09', date: '9 December 1940', title: 'Britain strikes back in the desert',
    body: ['In September Italy sent an army from Libya into Egypt, aiming for the Suez Canal. It stopped after 95 kilometres and built a chain of fortified camps around Sidi Barrani.',
      'Now about 36,000 British, Indian and other Commonwealth troops slip through a gap between the camps and attack from behind. Italian guns cannot stop their heavy Matilda tanks.',
      'A raid planned to last five days becomes a two-month advance. By February 1941 the Italian army in eastern Libya has been destroyed, with more than 130,000 men taken prisoner. As the year ends, Italy is losing on two fronts, and Hitler will soon send help.'],
    camera: { center: [25.9, 31.15], zoom: 7.7, pitch: 50, bearing: 0, phoneZoom: 6.7 }, castle: 'burned',
    armies: [
      a('i10', 'Italian 10th Army in the camps', 'axis', 25.62, 31.44, 50_000, 110), a('iL', 'Italian forces in Libya', 'axis', 24.45, 31.7, 100_000, 110),
      a('wdf', 'Western Desert Force', 'allied', 26.55, 31.05, 36_000, 300),
    ],
    attacks: [go('allied', [26.3, 31.08], [25.9, 31.2], [25.75, 31.42]), go('allied', [26.25, 30.9], [25.65, 31.05], [25.4, 31.42]), go('allied', [26.65, 31.3], [26.45, 31.42], [26.22, 31.51])],
    also: [
      ['8 December', 'In Albania, Greek troops take Gjirokastër. They have pushed the Italians back across the border and hold the south of the country.'],
      ['18 December', 'Hitler signs the order to prepare an invasion of the Soviet Union, codenamed Barbarossa.'],
      ['29 December', 'A great fire raid burns much of the old City of London. The same day Roosevelt calls on the United States to be “the great arsenal of democracy”.'],
    ],
    photos: [PHOTO.matilda, PHOTO.captives],
    sources: [wiki('Operation_Compass'), wiki('Greco-Italian_War'), wiki('Operation_Barbarossa')],
  },
  {
    id: 'tobruk', state: '1941-01-22', date: '22 January 1941', title: 'Tobruk falls to the Allies',
    body: ['The British advance from Egypt has swept on into Libya. Australian infantry and British tanks break into Tobruk, the best harbour for hundreds of kilometres. About 25,000 Italians surrender.',
      'Two weeks later a small force races across the desert and cuts off the rest of the retreating army at Beda Fomm. In two months, more than 130,000 Italians have been captured.',
      'Then the advance stops. Many of the best troops are sent to help Greece. On 12 February a German general lands in Tripoli to rescue the Italians: Erwin Rommel.'],
    camera: { center: [23.3, 31.6], zoom: 6.9, pitch: 48, bearing: 0, phoneZoom: 5.9 }, castle: 'burned',
    armies: [a('xiii', 'British and Australian troops', 'allied', 23.95, 31.35, 40_000, 290), a('it10', 'Italian 10th Army', 'axis', 21.9, 32.25, 50_000, 110)],
    attacks: [go('allied', [25.0, 31.6], [24.65, 31.75], [24.2, 31.93]), go('allied', [23.5, 32.1], [23.05, 32.4], [22.72, 32.68]), go('allied', [23.3, 31.75], [22.8, 31.95], [22.35, 32.12])],
    also: [
      ['21–23 January', 'In Romania’s capital, Bucharest, the fascist Iron Guard rebels against the government and attacks the city’s Jews, killing 125 people.'],
      ['1 March', 'Bulgaria joins the Axis, opening the way for German troops to reach Greece.'],
      ['11 March', 'The United States passes the Lend-Lease Act. It can now supply arms to Britain without being paid first.'],
    ],
    photos: [PHOTO.harbour],
    sources: [wiki('Operation_Compass'), wiki('Bucharest_pogrom'), wiki('Lend-Lease')],
  },
  {
    id: 'balkans', state: '1941-04-06', date: '6 April 1941', title: 'Germany invades Yugoslavia and Greece',
    body: ['In March, Yugoslavia’s government agreed to join the Axis. Two days later, officers overthrew it and crowds cheered in the streets. Furious, Hitler ordered the country destroyed.',
      'The attack begins with the bombing of Belgrade, which kills thousands of civilians. German, Italian and Hungarian troops overrun Yugoslavia in eleven days.',
      'In Greece, German tanks go around the border forts and get behind the army that had held off Italy. Athens falls on 27 April. About 50,000 British, Australian, New Zealand and other Commonwealth troops escape by sea, many of them to Crete.'],
    camera: { center: [20.0, 42.2], zoom: 5.75, pitch: 45, bearing: 0, phoneZoom: 4.8 }, castle: 'burned',
    armies: [
      a('g12', 'German 12th Army', 'axis', 23.9, 42.2, 150_000, 230), a('g2', 'German 2nd Army', 'axis', 15.4, 47.1, 120_000, 150), a('i2', 'Italian 2nd Army', 'axis', 13.6, 45.95, 80_000, 110),
      a('yug', 'Yugoslav Army', 'allied', 19.3, 43.9, 150_000, 40), a('grA', 'Greek army in Albania', 'allied', 20.45, 40.15, 100_000, 330), a('grM', 'Greek and Commonwealth troops', 'allied', 22.5, 39.6, 80_000, 20),
    ],
    attacks: [go('axis', [23.0, 42.1], [22.2, 42.1], [21.5, 42.0]), go('axis', [23.35, 41.65], [22.95, 41.2], [22.85, 40.75]), go('axis', [23.1, 42.95], [22.2, 43.2], [21.0, 44.2]),
      go('axis', [22.0, 45.6], [21.3, 45.3], [20.6, 44.95]), go('axis', [16.2, 46.95], [16.6, 46.3], [17.9, 45.4])],
    also: [
      ['27 March', 'In East Africa, Indian and British troops win the battle of Keren in Eritrea. On 5 May Emperor Haile Selassie returns to Ethiopia’s capital, five years after Italy drove him out.'],
      ['10 April', 'Croatia is declared independent under the fascist Ustaše. The new regime persecutes and murders Serbs, Jews and Roma.'],
    ],
    photos: [PHOTO.march, PHOTO.piraeus],
    sources: [wiki('Invasion_of_Yugoslavia'), wiki('Battle_of_Greece'), wiki('Independent_State_of_Croatia')],
  },
  {
    id: 'siege', state: '1941-04-14', date: '14 April 1941', title: 'Rommel strikes, but Tobruk holds',
    body: ['Rommel was told to defend. Instead he attacks, and in about three weeks drives the thinned-out British back across Libya to the Egyptian border.',
      'Only Tobruk holds out behind him, defended mostly by Australians. Today German tanks break through the outer defences. The infantry let them pass, stop the troops following behind, and the attack collapses.',
      'The siege lasts almost eight months. Ships bring in supplies and fresh troops by night: British, Indian, Polish and Czechoslovak soldiers all serve here. The defenders proudly call themselves the Rats of Tobruk.'],
    camera: { center: [23.6, 31.75], zoom: 7.3, pitch: 50, bearing: 0, phoneZoom: 6.3 }, castle: 'burned',
    armies: [a('rats', 'Tobruk garrison', 'allied', 23.97, 32.05, 30_000, 200), a('dak', 'Afrika Korps and Italian divisions', 'axis', 23.3, 31.7, 40_000, 70), a('bor', 'British border force', 'allied', 25.6, 31.2, 10_000, 290)],
    attacks: [go('axis', [21.6, 31.6], [22.4, 31.75], [23.1, 31.95]), go('axis', [23.72, 31.72], [23.82, 31.82], [23.9, 31.95]), go('axis', [24.15, 31.72], [24.6, 31.68], [25.05, 31.58])],
    note: 'The front line is an estimate.',
    photos: [PHOTO.rats, PHOTO.indians],
    sources: [wiki('Siege_of_Tobruk'), wiki('Operation_Sonnenblume')],
  },
  {
    id: 'crete', state: '1941-05-20', date: '20 May 1941', title: 'Crete: invasion from the sky',
    body: ['Thousands of German paratroopers drop onto Crete, in history’s first invasion carried out mainly from the air. Codebreaking has told the British they are coming. New Zealanders, Greeks and armed villagers shoot many of them before they reach the ground.',
      'By nightfall the attack is close to failure. But in the confusion the defenders pull back from Maleme airfield, and the next day transport planes begin landing reinforcements there.',
      'After twelve days the island falls. More than half the Allied force gets away by sea. Germany’s losses are so heavy that Hitler avoids another airborne attack on this scale. The occupiers take revenge on villagers who resisted, burning Kandanos and killing about 180 people there.'],
    camera: { center: [23.832, 35.522], zoom: 13.6, pitch: 68, bearing: 205, phoneZoom: 12.9 }, armies: [], castle: 'burned',
    air: {
      at: [23.832, 35.522],
      flights: [
        { kind: 'junkers', side: 'axis', count: 5, scale: 15, period: 48, gap: 1.7, path: [[23.8034, 35.5358, 1150], [23.8243, 35.5299, 1100], [23.8443, 35.5223, 1100], [23.8634, 35.513, 1150]] },
        { kind: 'junkers', side: 'axis', count: 3, scale: 15, period: 52, phase: 0.5, gap: 1.7, path: [[23.7938, 35.5276, 1350], [23.8177, 35.5205, 1300], [23.8397, 35.5121, 1300], [23.8618, 35.5018, 1350]] },
        { kind: 'junkers', side: 'axis', count: 1, scale: 15, period: 44, phase: 0.25, burning: true, path: [[23.8151, 35.5413, 950], [23.8291, 35.536, 850], [23.844, 35.5323, 500], [23.8559, 35.5318, -40]] },
      ],
      drop: { side: 'axis', at: [23.8313, 35.5208], reach: 1350, high: 1000, n: 85, size: 125, period: 26 },
    },
    wild: {
      at: [23.832, 35.522], tall: 80, trees: { kind: 'olive', n: 1500, reach: 3300, tall: 70, line: 450 },
      groups: [{ side: 'allied', at: [23.8288, 35.5133], n: 28, wide: 10, facing: 25 }, { side: 'allied', at: [23.8443, 35.5148], n: 22, wide: 8, facing: 300 }],
      columns: [],
    },
    note: 'Planes, parachutes, soldiers and trees are much enlarged. Positions are simplified.',
    also: [
      ['10 May', 'Hitler’s deputy, Rudolf Hess, flies to Scotland alone, hoping to arrange peace. He is locked up. That night London suffers one of the last great raids of the Blitz.'],
      ['2–31 May', 'Britain defeats a pro-German government in Iraq. In the power vacuum, a mob attacks Baghdad’s Jews on 1–2 June, killing more than 180 people.'],
    ],
    photos: [PHOTO.drop, PHOTO.maleme],
    sources: [wiki('Battle_of_Crete'), wiki('Anglo-Iraqi_War'), wiki('Farhud')],
  },
  {
    id: 'bismarck', state: '1941-05-27', date: '27 May 1941', title: 'The sinking of the Bismarck',
    body: ['The huge German battleship Bismarck has broken out into the Atlantic to hunt convoys. On 24 May it sinks HMS Hood, the pride of the Royal Navy, in minutes. Of more than 1,400 men aboard, three survive.',
      'Dozens of British ships join the chase. On the evening of 26 May, Swordfish biplanes from HMS Ark Royal hit Bismarck with torpedoes and jam its rudders. It can only steam in circles.',
      'In the morning the battleships Rodney and King George V close in. After about 100 minutes Bismarck goes down, wrecked by shells and torpedoes and scuttled by its own crew. Only 114 of more than 2,200 men are saved.'],
    camera: { center: [-16.2, 48.167], zoom: 14.9, pitch: 66, bearing: 40, phoneZoom: 13.75 }, armies: [], castle: 'burned',
    fleet: {
      anchor: [-16.2, 48.167],
      ships: [
        { name: 'Bismarck', kind: 'bismarck', side: 'axis', at: [-16.1996, 48.1686], heading: 330, burning: true, sinking: true },
        { name: 'HMS Rodney', kind: 'rodney', side: 'allied', at: [-16.2027, 48.1646], heading: 350, moving: true, firing: 355 },
        { name: 'HMS King George V', kind: 'kingGeorge', side: 'allied', at: [-16.1931, 48.1652], heading: 335, moving: true, firing: 300 },
        { name: 'HMS Dorsetshire', kind: 'county', side: 'allied', at: [-16.1965, 48.1756], heading: 150, moving: true, firing: 190 },
        { name: 'HMS Norfolk', kind: 'county', side: 'allied', at: [-16.1866, 48.1718], heading: 200, moving: true, firing: 240 },
      ],
      torpedoes: [{ from: [-16.1969, 48.1749], to: [-16.1995, 48.1689] }],
    },
    note: 'Ships are true to size, but were kilometres apart.',
    photos: [PHOTO.bismarckFire, PHOTO.hood],
    sources: [wiki('Last_battle_of_Bismarck'), wiki('Battle_of_the_Denmark_Strait')],
  },
  {
    id: 'barbarossa', state: '1941-06-22', date: '22 June 1941', title: 'Germany invades the Soviet Union',
    body: ['Before dawn, Germany and its allies attack along a front of 2,900 kilometres. More than 3.8 million troops take part. It is the largest invasion in history, and it breaks the pact Hitler signed with Stalin less than two years earlier.',
      'Stalin had been warned many times, and did not believe it. Soviet units are caught unready, and the Luftwaffe reports about 1,500 aircraft destroyed on the first day, most of them on the ground.',
      'Hitler does not intend an ordinary war. German plans foresee starving millions of people, enslaving others and clearing the land for German settlers. Of the Soviet soldiers taken prisoner in 1941, about two million will die, most of them of hunger.'],
    camera: { center: [26.0, 51.6], zoom: 5.2, pitch: 32, bearing: 0, phoneZoom: 4 }, castle: 'burned',
    armies: [
      a('agn', 'Army Group North', 'axis', 21.3, 54.35, 430_000, 45), a('agc', 'Army Group Centre', 'axis', 20.4, 52.6, 750_000, 80), a('ags', 'Army Group South', 'axis', 22.8, 50.45, 600_000, 90), a('rom', 'Romanian and German armies', 'axis', 26.5, 46.6, 300_000, 60),
      a('snw', 'Soviet Northwestern Front', 'soviet', 24.6, 56.0, 370_000, 230), a('sw', 'Soviet Western Front', 'soviet', 26.0, 53.6, 630_000, 260), a('ssw', 'Soviet Southwestern Front', 'soviet', 27.0, 50.4, 860_000, 270), a('ss', 'Soviet Southern Front', 'soviet', 29.0, 47.4, 360_000, 240),
    ],
    attacks: [go('axis', [22.3, 54.95], [23.7, 55.4], [25.6, 55.8]), go('axis', [22.7, 54.3], [24.2, 54.4], [26.4, 54.1]), go('axis', [23.3, 52.0], [24.8, 52.5], [26.6, 53.2]), go('axis', [23.6, 50.75], [25.2, 50.75], [26.8, 50.9])],
    note: 'Troop numbers are estimates.',
    also: [['25 June', 'After Soviet air raids on its cities, Finland declares war and fights alongside Germany to win back the land it lost in 1940.']],
    photos: [PHOTO.border, PHOTO.motorcycles],
    sources: [wiki('Operation_Barbarossa'), wiki('Continuation_War'), wiki('Hunger_Plan')],
  },
  {
    id: 'shootings', state: '1941-07-08', date: '8 July 1941', title: 'The mass shootings begin',
    body: ['Behind the advancing army come the Einsatzgruppen, about 3,000 men of the SS and police sent to kill. With other German police, soldiers and local helpers, they round up Jews in town after town, march them to pits and ravines, and shoot them.',
      'At first most of the victims are men. By August they murder women, children and the old as well: whole communities, in a day or two. Roma, Communist officials and patients in psychiatric hospitals are killed too.',
      'In the Paneriai forest outside Vilnius the shootings start in July and go on for three years. About 70,000 Jews are murdered there. Across the occupied Soviet Union, between 500,000 and 800,000 Jews are killed by the end of 1941.'],
    camera: { center: [28.0, 53.0], zoom: 5.15, pitch: 20, bearing: 0, phoneZoom: 3.6 }, armies: [], castle: 'burned',
    air: { at: [28.0, 53.0], night: 0.55 },
    marks: [
      { at: [23.8706, 54.9447], name: 'Kaunas, Lithuania', text: 'About 4,000 Jews were murdered in the streets and in nearby pits between 23 and 27 June 1941. The city’s Ninth Fort then became a place of mass execution.' },
      { at: [25.1612, 54.6264], name: 'Paneriai, near Vilnius', text: 'From July 1941 to August 1944 up to 100,000 people were murdered in this forest: about 70,000 Jews, along with Poles and Soviet prisoners of war.', photo: PHOTO.paneriaiPit },
      { at: [26.5833, 48.6833], name: 'Kamianets-Podilskyi, Ukraine', text: 'On 27 and 28 August 1941, 23,600 Jews were murdered here. About 16,000 of them had been expelled from Hungary only weeks before.' },
      { at: [30.4489, 50.4714], name: 'Babyn Yar, Kyiv', text: 'On 29 and 30 September 1941, 33,771 Jews were murdered in this ravine. The story returns here.', photo: PHOTO.menorah },
      { at: [24.2458, 56.8856], name: 'Rumbula, near Riga', text: 'On 30 November and 8 December 1941 about 25,000 Jews, most of them from the Riga ghetto, were murdered here.' },
    ],
    note: 'Each dot is a place of mass murder in 1941. Select one to read about it. There were many hundreds more.',
    also: [['31 July', 'Hermann Göring authorises Reinhard Heydrich to plan a “total solution of the Jewish question”. Within months, behind those words, stands a plan to murder every Jew in Europe.']],
    photos: [PHOTO.names, PHOTO.paneriaiStone],
    sources: [wiki('Einsatzgruppen'), wiki('Ponary_massacre'), wiki('Kamianets-Podilskyi_massacre'), wiki('Rumbula_massacre'), wiki('Auschwitz_concentration_camp')],
  },
  {
    id: 'smolensk', state: '1941-07-16', date: '16 July 1941', title: 'Smolensk: the road to Moscow',
    body: ['In little more than three weeks German tanks have advanced over 600 kilometres. At Minsk they reported capturing 324,000 men. Now they break into Smolensk, on the main road to Moscow.',
      'Two armoured forces try to close a ring around three Soviet armies. The defenders fight their way in and out of the trap for weeks, and it closes only on 5 August. About 300,000 are captured, but many others escape to fight again.',
      'The Soviet counterattacks fail, yet they cost the Germans men, machines and time. Hitler decides to turn his tanks away from Moscow, north to Leningrad and south to Ukraine.'],
    camera: { center: [31.4, 54.5], zoom: 6.6, pitch: 48, bearing: 0, phoneZoom: 5.7 }, castle: 'burned',
    armies: [a('pz3', '3rd Panzer Group', 'axis', 30.2, 55.5, 150_000, 110), a('pz2', '2nd Panzer Group', 'axis', 30.7, 54.25, 170_000, 70), a('inf', 'German infantry, following on foot', 'axis', 29.1, 54.75, 400_000, 80), a('res', 'Soviet Western Front', 'soviet', 33.9, 54.9, 450_000, 270)],
    attacks: [go('axis', [30.7, 55.65], [31.4, 55.4], [32.3, 55.2]), go('axis', [31.0, 54.25], [31.5, 54.5], [32.0, 54.72]), go('soviet', [33.9, 54.4], [33.3, 54.6], [32.7, 54.75])],
    note: 'Front lines and troop numbers are estimates.',
    also: [
      ['12 July', 'Britain and the Soviet Union sign an agreement to help each other. Neither will make a separate peace.'],
      ['14 July', 'British, Australian, Indian and Free French troops complete the capture of Syria and Lebanon from Vichy France.'],
    ],
    photos: [PHOTO.smolenskStreet, PHOTO.smolenskReturn],
    sources: [wiki('Battle_of_Smolensk_(1941)'), wiki('Operation_Barbarossa'), wiki('Syria–Lebanon_campaign')],
  },
  {
    id: 'saigon', state: '1941-07-28', date: '28 July 1941', title: 'Meanwhile in Asia: Japan moves south',
    body: ['With the Soviet Union fighting for its life, Japan no longer fears an attack from the north. It turns south. Some 140,000 troops move into the southern half of French Indochina, and Vichy France gives way.',
      'From the airfields and harbours around Saigon, Japan can reach British Malaya, the Philippines and the oil of the Dutch East Indies.',
      'The United States freezes Japan’s money, and Britain and the Dutch do the same. Japan can no longer pay for American oil, which is most of what it uses. Its leaders must choose: withdraw, or take the oil by force before their reserves run dry.'],
    camera: { center: [113.0, 15.5], zoom: 4, pitch: 22, bearing: 0, phoneZoom: 3.1 }, armies: [], castle: 'burned', region: 'asia',
    attacks: [{ side: 'axis', size: 8, sea: true, path: [[111.6, 17.4], [111.0, 13.2], [107.9, 10.2]] }],
    note: 'Front lines in China are rough estimates.',
    also: [['14 August', 'Meeting on warships off Newfoundland, Roosevelt and Churchill set out their hopes for the world after the war. The Atlantic Charter becomes a foundation of the United Nations. The United States is still not at war.']],
    photos: [PHOTO.saigon, PHOTO.atlantic],
    sources: [wiki('Japanese_invasion_of_French_Indochina'), wiki('Japanese_occupation_of_French_Indochina'), wiki('Atlantic_Charter')],
  },
  {
    id: 'leningrad', state: '1941-09-08', date: '8 September 1941', title: 'Leningrad is cut off',
    body: ['German troops reach the shore of Lake Ladoga at Shlisselburg. The last road and railway to Leningrad are gone. To the north, Finnish troops have retaken the land they lost in 1940. More than two million people are trapped.',
      'Hitler does not want the city’s surrender. He orders it bombed, shelled and starved. That winter most people’s ration falls to 125 grams of bread a day, half of it sawdust and other fillers.',
      'Food can come only across the lake, by boat, and then by lorry over the ice. The siege lasts 872 days. About a million civilians die, most of them of hunger, and the city never falls.'],
    camera: { center: [30.95, 59.85], zoom: 7.7, pitch: 50, bearing: 0, phoneZoom: 6.7 }, castle: 'burned',
    armies: [a('gn', 'German 18th Army', 'axis', 29.9, 59.1, 200_000, 20), a('g16', 'German 16th Army', 'axis', 30.75, 59.3, 120_000, 0), a('len', 'Leningrad’s defenders', 'soviet', 30.4, 59.83, 300_000, 190), a('s54', 'Soviet 54th Army', 'soviet', 32.5, 59.8, 70_000, 270), a('fin', 'Finnish army', 'finland', 29.3, 60.65, 120_000, 150)],
    attacks: [go('axis', [31.25, 59.5], [31.1, 59.68], [31.03, 59.9]), go('axis', [29.5, 59.25], [29.9, 59.5], [30.15, 59.68])],
    note: 'Front lines and troop numbers are estimates.',
    also: [['25 August', 'British and Soviet troops invade neutral Iran to secure its oil and open a supply route to the Soviet Union. The shah gives up his throne in September.']],
    photos: [PHOTO.leningradRaid, PHOTO.leningradWater],
    sources: [wiki('Siege_of_Leningrad'), wiki('Continuation_War'), wiki('Anglo-Soviet_invasion_of_Iran')],
  },
  {
    id: 'kyiv', state: '1941-09-16', date: '16 September 1941', title: 'Kyiv: the largest encirclement in history',
    body: ['One German tank force drives south from near Smolensk, another north from the Dnipro river. They meet near Lokhvytsia, about 200 kilometres east of Kyiv. Behind them is almost the whole Soviet Southwestern Front.',
      'General Zhukov had urged Stalin to give up the city and save the army. Stalin refused. More than 450,000 soldiers are trapped, and only about 15,000 break out. The front’s commander, Mikhail Kirponos, is killed trying to escape.',
      'German troops enter Kyiv on 19 September. Days later, bombs left behind by the Soviet secret police destroy much of the city centre. The occupiers use this as an excuse for a crime they are already preparing.'],
    camera: { center: [32.3, 50.2], zoom: 6.8, pitch: 48, bearing: 0, phoneZoom: 5.8 }, castle: 'burned',
    armies: [a('g6', 'German 6th Army', 'axis', 29.5, 50.4, 200_000, 90), a('gud', '2nd Panzer Group', 'axis', 33.3, 51.6, 100_000, 180), a('kle', '1st Panzer Group', 'axis', 32.6, 49.15, 100_000, 350), a('swf', 'Soviet armies in the pocket', 'soviet', 31.6, 50.4, 450_000, 90), a('out', 'Soviet troops outside the ring', 'soviet', 35.0, 51.3, 100_000, 270)],
    attacks: [go('axis', [33.0, 52.3], [33.4, 51.2], [33.25, 50.45]), go('axis', [33.35, 49.0], [33.0, 49.6], [33.15, 50.25]), go('axis', [29.6, 50.9], [30.0, 50.7], [30.4, 50.5])],
    note: 'Front lines and troop numbers are estimates.',
    photos: [PHOTO.kyivPrisoners, PHOTO.kyivBurning],
    sources: [wiki('Battle_of_Kiev_(1941)'), wiki('Babi_Yar')],
  },
  {
    id: 'babyn-yar', state: '1941-09-29', date: '29 September 1941', title: 'Babyn Yar',
    body: ['Notices appear across occupied Kyiv, ordering every Jew in the city to gather at a street corner near the cemeteries, with documents, money and warm clothes. Most believe they are to be resettled. Many are women, children and old people.',
      'They are led to a ravine called Babyn Yar. Their belongings and clothes are taken from them, and they are shot. In two days, on 29 and 30 September, German SS and police units, with local auxiliary police, murder 33,771 people.',
      'The killing goes on here for two years. Jews, Roma, Soviet prisoners of war, Ukrainian nationalists and other civilians are murdered: 100,000 or more in all. Dina Pronicheva, an actress at the city’s puppet theatre, was among the very few who escaped. She lived to testify.'],
    camera: { center: [30.4525, 50.4733], zoom: 14.7, pitch: 30, bearing: 0, phoneZoom: 13.7 }, armies: [], castle: 'burned',
    air: { at: [30.4525, 50.4733], night: 0.55 },
    marks: [
      { at: [30.45759, 50.47574], name: 'Menorah memorial', text: 'Unveiled on 29 September 1991, fifty years after the massacre. It was the first memorial here to the Jewish victims.', photo: PHOTO.menorah },
      { at: [30.44986, 50.47426], name: 'Children’s memorial', text: 'Opened in 2001, in memory of the children who were murdered here.', photo: PHOTO.babynChildren },
      { at: [30.44916, 50.47139], name: 'Soviet monument', text: 'Built in 1976 for the “Soviet citizens and prisoners of war” shot here. It did not say that most of those murdered in September 1941 were killed because they were Jews.' },
    ],
    note: 'Each dot is a memorial. Select one to see it. Much of the ravine was later filled in, and the buildings are modern.',
    also: [['August–September', 'At Auschwitz, in occupied Poland, the SS first uses poison gas to murder prisoners. Most of the victims are Soviet prisoners of war.']],
    photos: [PHOTO.menorah, PHOTO.order],
    sources: [wiki('Babi_Yar'), wiki('Babi_Yar_memorials'), wiki('Auschwitz_concentration_camp')],
  },
  {
    id: 'typhoon', state: '1941-10-14', date: '14 October 1941', title: 'The drive on Moscow',
    body: ['Hitler turns his armies back towards Moscow. In two weeks they surround most of the Soviet troops guarding it, near Vyazma and Bryansk. Germany claims 673,000 prisoners; recent research says about 514,000. Now Kaluga and Kalinin have fallen, and only about 90,000 men hold the main line in front of the capital.',
      'The government is ordered out to Kuibyshev, far to the east, and for two days there is panic in the streets. Stalin stays. By General Zhukov’s count, 250,000 women and teenagers dig trenches and anti-tank ditches by hand.',
      'Autumn rain and melting snow turn the roads to deep mud, and the German advance slows to a crawl. On 7 November Soviet troops parade on Red Square, then march straight to the front.'],
    camera: { center: [35.6, 54.85], zoom: 6.2, pitch: 48, bearing: 0, phoneZoom: 5.2 }, castle: 'burned',
    armies: [a('t9', 'German 9th Army and 3rd Panzer Group', 'axis', 33.6, 56.1, 300_000, 70), a('t4', 'German 4th Army and 4th Panzer Group', 'axis', 34.4, 55.0, 400_000, 80), a('t2', '2nd Panzer Army', 'axis', 35.2, 53.55, 250_000, 40), a('wf', 'Soviet Western Front', 'soviet', 37.2, 55.45, 90_000, 260), a('bf', 'Soviet Bryansk Front', 'soviet', 37.5, 53.4, 60_000, 250)],
    attacks: [go('axis', [34.2, 56.35], [35.0, 56.45], [35.8, 56.85]), go('axis', [35.2, 55.35], [36.2, 55.4], [36.9, 55.6]), go('axis', [35.9, 52.95], [36.6, 53.4], [37.4, 53.95])],
    note: 'Front lines and troop numbers are estimates.',
    also: [
      ['17 October', 'General Hideki Tōjō is chosen as Japan’s prime minister. Talks with the United States go on, while the army and navy prepare for war.'],
      ['22–24 October', 'In Odessa, Romanian troops and German units murder about 25,000 to 34,000 Jews. Many are shot. Others are locked in buildings and burned alive.'],
      ['31 October', 'A U-boat sinks the American destroyer Reuben James in the Atlantic. More than 100 sailors die, though the United States is still neutral.'],
    ],
    photos: [PHOTO.digging, PHOTO.vyazmaTanks, PHOTO.redSquare],
    sources: [wiki('Battle_of_Moscow'), wiki('Operation_Typhoon'), wiki('1941_Odessa_massacre'), wiki('USS_Reuben_James_(DD-245)')],
  },
  {
    id: 'counterattack', state: '1941-12-05', date: '5 December 1941', title: 'Moscow strikes back',
    body: ['By early December the Germans are 30 kilometres from the Kremlin. They can get no further. Temperatures have dropped far below freezing, engines will not start, and most of the men have no winter clothing.',
      'On 5 December the Red Army attacks, with fresh divisions that include troops from Siberia and the Far East. The Germans have been told that the Soviet Union has no reserves left.',
      'Within a month they are driven back 100 to 250 kilometres. Hitler dismisses his army commander and takes command himself. Germany’s plan for a quick victory in the east is finished.'],
    camera: { center: [36.9, 54.95], zoom: 6.4, pitch: 48, bearing: 0, phoneZoom: 5.5 }, castle: 'burned',
    armies: [a('c3', '3rd and 4th Panzer Groups', 'axis', 35.9, 56.3, 200_000, 100), a('c4', 'German 4th Army', 'axis', 35.8, 55.05, 250_000, 80), a('c2', '2nd Panzer Army', 'axis', 38.1, 53.4, 150_000, 30), a('kf', 'Soviet Kalinin Front', 'soviet', 36.3, 57.25, 190_000, 200), a('cw', 'Soviet Western Front', 'soviet', 38.6, 55.6, 550_000, 260)],
    attacks: [go('soviet', [36.7, 57.1], [36.2, 56.75], [35.4, 56.55]), go('soviet', [37.7, 56.5], [37.0, 56.45], [36.4, 56.2]), go('soviet', [38.1, 54.95], [38.2, 54.4], [37.9, 53.85])],
    note: 'Front lines and troop numbers are estimates.',
    also: [
      ['28 November', 'The Red Army retakes Rostov-on-Don a week after losing it. It is the first big German retreat of the war.'],
      ['6 December', 'Britain goes to war with Finland, Hungary and Romania, Germany’s partners against the Soviet Union.'],
      ['7 December', 'In Libya, Rommel gives up the siege of Tobruk and retreats. The garrison has held out for eight months.'],
    ],
    photos: [PHOTO.marching, PHOTO.abandoned],
    sources: [wiki('Battle_of_Moscow'), wiki('Battle_of_Rostov_(1941)'), wiki('Operation_Crusader')],
  },
  {
    id: 'snow', state: '1941-12-05', date: '5 December 1941', title: 'In the woods north of Moscow', button: 'In the snow',
    body: ['Near the small town of Yakhroma, German tanks had crossed the Moscow–Volga Canal a week before. It was the last big obstacle on their way round the city. Soviet troops soon threw them back.',
      'Now it is the Soviets who move west, through forest and deep snow. Many wear white camouflage, and some are on skis. Their T-34 tanks have wide tracks that cope with snow far better than the German ones.',
      'Along the roads the Germans leave behind guns, lorries and tanks that will not move in the cold.'],
    camera: { center: [37.462, 56.283], zoom: 13.5, pitch: 66, bearing: 285, phoneZoom: 12.8 }, armies: [], castle: 'burned',
    wild: {
      at: [37.455, 56.285], snow: 0.93, tall: 55, trees: { n: 2800, reach: 3400, tall: 95, line: 2000 },
      groups: [
        { side: 'soviet', at: [37.468, 56.280], n: 30, wide: 10, facing: 285 }, { side: 'soviet', at: [37.464, 56.289], n: 24, wide: 8, facing: 270 }, { side: 'axis', at: [37.437, 56.286], n: 20, wide: 7, facing: 100 },
      ],
      columns: [
        { side: 'soviet', n: 5, tanks: true, path: [[37.478, 56.2835], [37.468, 56.2845], [37.458, 56.2838], [37.447, 56.2848]] },
        { side: 'soviet', n: 26, path: [[37.476, 56.2905], [37.466, 56.2925], [37.455, 56.2915], [37.444, 56.2935]] },
        { side: 'axis', n: 16, path: [[37.439, 56.2820], [37.430, 56.2815], [37.420, 56.2835], [37.411, 56.2830]] },
      ],
    },
    note: 'Soldiers, tanks and trees are much enlarged. Positions are simplified.',
    photos: [PHOTO.winterWood],
    sources: [wiki('Battle_of_Moscow'), wiki('Yakhroma')],
  },
  {
    id: 'pearl-harbor', state: '1941-12-07', date: '7 December 1941', title: 'Pearl Harbor',
    body: ['It is a quiet Sunday morning in Hawaii. The United States is at peace. Just before eight o’clock, Japanese aircraft come in over the harbour where its Pacific Fleet lies at anchor. Six aircraft carriers have crossed the ocean unseen to launch them.',
      'Torpedo bombers fly low across the water at Battleship Row. A bomb sets off the ammunition in USS Arizona, and 1,177 of her crew die. Oklahoma rolls over with men trapped inside.',
      'In about ninety minutes 353 aircraft, in two waves, damage all eight battleships and sink four. They kill 2,403 Americans. But the fleet’s aircraft carriers are at sea, and the fuel tanks and repair yards are untouched. The next day the United States declares war on Japan.'],
    camera: { center: [-157.9510, 21.3631], zoom: 15.85, pitch: 64, bearing: 321, phoneZoom: 14.7 }, armies: [], castle: 'burned', region: 'hawaii',
    fleet: {
      anchor: [-157.9508, 21.3630], inshore: true,
      ships: [
        { name: 'USS Nevada', kind: 'nevada', side: 'allied', at: [-157.94861, 21.36603], heading: 231 },
        { name: 'USS Arizona', kind: 'arizona', side: 'allied', at: [-157.95023, 21.36483], heading: 231, above: true, burning: true, sinking: true }, { name: 'Vestal', kind: 'repair', side: 'allied', at: [-157.94998, 21.36455], heading: 51 },
        { name: 'Tennessee', kind: 'tennessee', side: 'allied', at: [-157.95185, 21.36362], heading: 231, above: true }, { name: 'West Virginia', kind: 'maryland', side: 'allied', at: [-157.95160, 21.36334], heading: 231, burning: true, sinking: true },
        { name: 'Maryland', kind: 'maryland', side: 'allied', at: [-157.95347, 21.36241], heading: 231, above: true }, { name: 'Oklahoma', kind: 'nevada', side: 'allied', at: [-157.95322, 21.36213], heading: 231, sinking: true },
        { name: 'California', kind: 'tennessee', side: 'allied', at: [-157.95671, 21.35999], heading: 231 },
      ],
      torpedoes: [{ from: [-157.9482, 21.3592], to: [-157.9530, 21.3620] }, { from: [-157.9466, 21.3604], to: [-157.9514, 21.3632] }],
    },
    air: {
      at: [-157.9508, 21.3630],
      flights: [
        { kind: 'kate', side: 'axis', count: 3, scale: 6, period: 20, gap: 3, trail: true, path: [[-157.9395, 21.3530, 260], [-157.9440, 21.3563, 90], [-157.9482, 21.3592, 40], [-157.9530, 21.3622, 95], [-157.9580, 21.3660, 230], [-157.9640, 21.3700, 380]] },
        { kind: 'kate', side: 'axis', count: 3, scale: 6, period: 22, phase: 0.5, gap: 3, trail: true, path: [[-157.9365, 21.3550, 280], [-157.9420, 21.3578, 95], [-157.9466, 21.3604, 40], [-157.9516, 21.3634, 100], [-157.9560, 21.3672, 240], [-157.9610, 21.3720, 400]] },
        { kind: 'val', side: 'axis', count: 3, scale: 6, period: 26, phase: 0.3, gap: 3, trail: true, loop: true, path: [[-157.9450, 21.3680, 420], [-157.9500, 21.3650, 190], [-157.9560, 21.3610, 260], [-157.9590, 21.3640, 430], [-157.9530, 21.3690, 520]] },
        { kind: 'zero', side: 'axis', count: 3, scale: 6, period: 30, phase: 0.7, gap: 2.4, loop: true, path: [[-157.9440, 21.3620, 380], [-157.9500, 21.3580, 330], [-157.9570, 21.3600, 380], [-157.9560, 21.3660, 440], [-157.9490, 21.3670, 430]] },
      ],
      flak: { at: [-157.9508, 21.3640], reach: 650, low: 220, high: 520, n: 22, size: 10 },
    },
    marks: [{ at: [-157.96268, 21.36893], name: 'USS Utah Memorial', text: 'The old battleship Utah, by then a target ship, was hit by two torpedoes and rolled over. 58 men were killed. Her wreck is still here, and is treated as a war grave.' }, { at: [-157.94992, 21.36482], name: 'USS Arizona Memorial', text: 'The white memorial stands across the sunken ship without touching it. Most of the 1,177 men who died still lie inside.', photo: PHOTO.arizonaMemorial }],
    note: 'Ships are true to size. Aircraft are enlarged. The buildings are modern.',
    photos: [PHOTO.pearl, PHOTO.arizona],
    sources: [wiki('Attack_on_Pearl_Harbor'), wiki('USS_Arizona_Memorial'), wiki('Battleship_Row')],
  },
  {
    id: 'chelmno', state: '1941-12-08', date: '8 December 1941', title: 'Chełmno: the first extermination camp',
    body: ['While the world’s eyes are on the Pacific, the SS begins something new near this village in occupied Poland. Chełmno, which the Germans call Kulmhof, is not a prison or a labour camp. It exists only to murder people.',
      'The first victims are the Jews of Koło, a town close by. They are driven to an old manor house and told that they will be sent to work, and must first wash. Instead they are forced into sealed lorries and killed with exhaust gas. Their bodies are buried in the forest.',
      'Families from the towns around follow, then more than 70,000 people from the Łódź ghetto. Among them are Jews deported from Germany, Austria, Prague and Luxembourg, and about 4,300 Roma. At least 156,300 people are murdered here. Only a handful of prisoners escape.',
      'One of them, Szlama Ber Winer, reaches the Warsaw ghetto early in 1942 and tells what he has seen. His account is smuggled out. He is caught that spring and murdered at another camp, Bełżec.'],
    camera: { center: [18.694, 52.153], zoom: 11.7, pitch: 20, bearing: 0, phoneZoom: 10.3 }, armies: [], castle: 'burned',
    air: { at: [18.694, 52.153], night: 0.55 },
    marks: [
      { at: [18.6298, 52.19405], name: 'Koło: memorial to the town’s Jews', text: 'The town’s synagogues stood here. The Germans destroyed the larger one in 1939 and used the smaller as an assembly point for deportations. The Jews of Koło were the first to be murdered at Chełmno.' },
      { at: [18.74838, 52.11402], name: 'The manor house', text: 'Victims were brought here first. The SS blew the house up in 1943 to hide what had been done. Its foundations have been uncovered, and there is now a museum beside them.', photo: PHOTO.kulmhofManor },
      { at: [18.7230, 52.15403], name: 'The forest cemetery', text: 'The dead were buried, and later burned, in clearings in this forest. The inscription on the monument speaks for the victims. All were taken, it says, from the old to the infants, and it asks that their murderers be punished.', photo: PHOTO.kulmhofForest },
    ],
    note: 'Each dot is a memorial. Select one to read about it.',
    photos: [PHOTO.pamietamy, PHOTO.lodzChildren, PHOTO.podchlebnik],
    sources: [{ label: 'Holocaust Encyclopedia: Chelmno', url: 'https://encyclopedia.ushmm.org/content/en/article/chelmno' }, wiki('Chełmno_extermination_camp'), wiki('Łódź_Ghetto'), wiki('Grojanowski_Report'), { label: 'Museum of the former German Kulmhof death camp', url: 'https://chelmno-muzeum.eu/' }],
  },
  {
    id: 'southeast-asia', state: '1941-12-25', date: '25 December 1941', title: 'A world war',
    body: ['Within hours of Pearl Harbor, Japan attacks across Southeast Asia. Its troops land in Thailand and British Malaya, and its aircraft destroy much of the American air force in the Philippines on the ground. Guam falls on 10 December.',
      'The same day Japanese aircraft sink the battleship Prince of Wales and the battlecruiser Repulse off Malaya. Some 840 sailors die. On Christmas Day Hong Kong surrenders, after 18 days of fighting by British, Indian, Canadian and local troops.',
      'On 11 December Germany and Italy declare war on the United States. The war in Europe and the war in Asia are now one. Against the Axis stand the British Empire, the Soviet Union, China and the United States.'],
    camera: { center: [112.5, 9.5], zoom: 4.1, pitch: 22, bearing: 0, phoneZoom: 3.1 }, armies: [], castle: 'burned', region: 'asia',
    attacks: [
      { side: 'axis', size: 6, sea: true, path: [[108.2, 9.2], [105.6, 7.6], [102.6, 6.5]] }, { side: 'axis', size: 6, sea: true, path: [[119.3, 21.4], [118.9, 18.9], [120.1, 16.6]] },
      { side: 'axis', size: 6, sea: true, path: [[132.5, 7.6], [129.5, 6.6], [126.4, 6.8]] }, { side: 'axis', size: 6, sea: true, path: [[110.2, 10.6], [111.6, 6.8], [110.6, 2.2]] },
    ],
    note: 'Front lines are rough estimates.',
    also: [
      ['8 December', 'The United States and Britain declare war on Japan. China, at war with Japan since 1937, declares war on Japan, Germany and Italy the next day.'],
      ['22 December', 'Churchill and Roosevelt meet in Washington. They agree to defeat Germany first.'],
      ['23 December', 'Japan captures Wake Island at the second attempt.'],
    ],
    photos: [PHOTO.hongKong, PHOTO.princeSinking, PHOTO.penang],
    sources: [wiki('Malayan_campaign'), wiki('Philippines_campaign_(1941–1942)'), wiki('Battle_of_Hong_Kong'), wiki('Sinking_of_Prince_of_Wales_and_Repulse'), wiki('German_declaration_of_war_against_the_United_States')],
  },
]
