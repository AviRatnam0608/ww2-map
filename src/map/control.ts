import type { FeatureCollection, MultiPolygon, Polygon, Position } from 'geojson'
import type { GeoJSONSource, Map } from 'maplibre-gl'
import { SIDE, mix, type Side } from '../sides'
import { FILL_OPACITY, SLOTS, type Status } from './style'

type Props = { side: Side; status: Status; name: string; steps: number[] }
type Control = FeatureCollection<Polygon | MultiPolygon, Props> & { steps: string[] }

let steps: string[] = []
const features: Control['features'] = []
let slot = 0
let current = -1

const get = async (file: string) => {
  const r = await fetch(`data/${file}.json`)
  if (!r.ok) throw new Error('Could not load the map data')
  return (await r.json()) as Control
}
export const FIRST_YEAR = '1939'
let have = '' // the last year loaded
let queue: Promise<void> = Promise.resolve()
export const hasYear = (state: string) => state.slice(0, 4) <= have
/** Fetch the borders up to and including a year. Each year's file holds only what the years before it did not. */
export function loadYear(map: Map, state: string) {
  const want = state.slice(0, 4)
  const job = queue.then(async () => {
    for (let y = have ? String(+have + 1) : FIRST_YEAR; y <= want; y = String(+y + 1)) {
      const [control, lines] = await Promise.all([get(`control-${y}`), get(`lines-${y}`)])
      steps = control.steps
      features.push(...control.features)
      const [a, b] = ['control', 'lines'].map((k) => map.getSource(k) as GeoJSONSource)
      if (y === FIRST_YEAR) { a.setData(control); b.setData(lines) }
      else { a.updateData({ add: control.features }); b.updateData({ add: lines.features }) }
      have = y
    }
  })
  queue = job.catch(() => {}) // a failed year can be asked for again
  return job
}
export const stateIndex = (id: string) => {
  const i = steps.indexOf(id)
  if (i < 0) throw new Error(`No map state for ${id}`)
  return i
}

export function addHatching(map: Map) {
  for (const s of Object.keys(SIDE) as Side[]) {
    const n = 16, c = document.createElement('canvas')
    c.width = c.height = n
    const g = c.getContext('2d')!
    g.strokeStyle = SIDE[s].deep; g.lineWidth = 2.6
    for (const o of [-n, 0, n]) { g.beginPath(); g.moveTo(o - 2, n + 2); g.lineTo(o + n + 2, -2); g.stroke() }
    map.addImage(`hatch-${s}`, g.getImageData(0, 0, n, n), { pixelRatio: 2 })
  }
}

/** Fade the map to one of the dated states. */
export function showState(map: Map, i: number) {
  if (i === current) return
  current = i
  const set = (k: string, on: boolean) => {
    for (const s of Object.keys(FILL_OPACITY) as Status[]) map.setPaintProperty(`fill-${s}-${k}`, 'fill-opacity', on ? FILL_OPACITY[s] : 0)
    map.setPaintProperty(`hatch-${k}`, 'fill-opacity', on ? 0.4 : 0)
    for (const [l, o] of [['border', 0.95], ['demarcation', 0.9], ['front-halo', 0.85], ['front', 1], ['front-est', 1]] as const)
      map.setPaintProperty(`${l}-${k}`, 'line-opacity', on ? o : 0)
  }
  set(SLOTS[slot], false)
  slot = 1 - slot
  const k = SLOTS[slot], here: any = ['in', i, ['get', 'steps']]
  for (const s of Object.keys(FILL_OPACITY)) map.setFilter(`fill-${s}-${k}`, ['all', here, ['==', ['get', 'status'], s], ['!=', ['get', 'side'], 'neutral']] as any)
  map.setFilter(`hatch-${k}`, ['all', here, ['==', ['get', 'status'], 'occupied']] as any)
  const kind = (v: string, more: any[] = []): any => ['all', here, ['==', ['get', 'kind'], v], ...more]
  map.setFilter(`border-${k}`, kind('border'))
  map.setFilter(`demarcation-${k}`, kind('demarcation'))
  map.setFilter(`front-halo-${k}`, kind('front'))
  map.setFilter(`front-${k}`, kind('front', [['==', ['get', 'certainty'], 'documented']]))
  map.setFilter(`front-est-${k}`, kind('front', [['==', ['get', 'certainty'], 'estimated']]))
  set(k, true)
}

const inRing = ([x, y]: Position, r: Position[]) => {
  let hit = false
  for (let i = 0, j = r.length - 1; i < r.length; j = i++)
    if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit
  return hit
}
/** Who controls a point in a given state. The same data colours the map, the buildings and the landmarks. */
export function controller(at: Position, i = current): { side: Side; status: Status; name: string } | null {
  for (const f of features) {
    if (!f.properties.steps.includes(i)) continue
    const ps = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
    if (ps.some((p) => p.reduce((h, r) => h !== inRing(at, r), false))) return f.properties
  }
  return null
}

/** Tint the plain buildings by whoever holds the place in view. */
export function tintBlocks(map: Map) {
  if (map.getZoom() < 12.5) return
  const c = map.getCenter(), who = controller([c.lng, c.lat])
  const color = who && who.side !== 'neutral' ? mix('#fffaf0', SIDE[who.side].color, 0.42) : '#f1ece0'
  if (map.getPaintProperty('blocks', 'fill-extrusion-color') !== color) map.setPaintProperty('blocks', 'fill-extrusion-color', color)
}
