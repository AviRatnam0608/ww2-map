import type { Side } from '../sides'
import type { ShipKind } from '../three/ships'

export interface Army { id: string; name: string; side: Side; at: [number, number]; men: number; facing: number }
export interface Photo { file: string; size: [number, number]; alt: string; caption: string; credit: string; /** file name on Wikimedia Commons */ page: string; /** part to keep when cropped, as a CSS object-position */ focus?: string }
/** One line of advance: a smooth curve through the points, tail first. */
export interface Thrust { side: Side; path: [number, number][]; /** starts at sea, on nobody's ground */ sea?: boolean }
/** A ship. px enlarges it to that many pixels at the step's own zoom, fixed to the map from there; without it the ship is true to size. */
export interface Vessel { name: string; kind: ShipKind; side: Side; at: [number, number]; heading: number; px?: number; moving?: boolean; burning?: boolean; sinking?: boolean; /** compass bearing of its target */ firing?: number }
export interface Fleet { anchor: [number, number]; /** in an inlet, or too near the shore, for the border data, which counts it as land */ inshore?: boolean; ships: Vessel[]; torpedoes?: { from: [number, number]; to: [number, number] }[] }
/** Troops queuing off a beach, with small boats shuttling to the fleet. Metres along the shore, except where noted. */
export interface Beach { shore: [number, number]; /** compass bearing straight out to sea */ sea: number; queues: number[]; /** which ship of the fleet serves each queue */ ships: number[] }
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
  /** related events worth a line but not a step of their own: [when, what] */
  also?: [string, string][]
  /** short caution shown over the map */
  note?: string
  /** which part of the world the reader can roam at this step */
  region?: 'plate'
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
]
