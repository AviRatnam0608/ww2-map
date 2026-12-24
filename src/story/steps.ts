import type { Side } from '../sides'

export interface Army { id: string; name: string; side: Side; at: [number, number]; men: number; facing: number }
export interface Photo { file: string; size: [number, number]; alt: string; caption: string; credit: string; /** file name on Wikimedia Commons */ page: string }
/** One line of advance: a smooth curve through the points, tail first. */
export interface Thrust { side: Side; path: [number, number][] }
export interface Step {
  id: string
  /** which map state to show; must exist in control.json */
  state: string
  date: string
  title: string
  body: string[]
  camera: { center: [number, number]; zoom: number; pitch: number; bearing: number }
  armies: Army[]
  attacks?: Thrust[]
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
    photos: [PHOTO.crowd],
    sources: [wiki('Declarations_of_war_during_World_War_II')],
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
]
