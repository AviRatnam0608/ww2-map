import type { Side } from '../sides'
import type { ShipKind } from '../three/ships'

export interface Army { id: string; name: string; side: Side; at: [number, number]; men: number; facing: number }
export interface Photo { file: string; size: [number, number]; alt: string; caption: string; credit: string; /** file name on Wikimedia Commons */ page: string }
/** One line of advance: a smooth curve through the points, tail first. */
export interface Thrust { side: Side; path: [number, number][]; /** starts at sea, on nobody's ground */ sea?: boolean }
/** A ship. px enlarges it to that many pixels at the step's own zoom, fixed to the map from there; without it the ship is true to size. */
export interface Vessel { name: string; kind: ShipKind; side: Side; at: [number, number]; heading: number; px?: number; moving?: boolean; burning?: boolean; sinking?: boolean; /** compass bearing of its target */ firing?: number }
export interface Fleet { anchor: [number, number]; ships: Vessel[]; torpedoes?: { from: [number, number]; to: [number, number] }[] }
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
]
