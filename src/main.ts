import 'maplibre-gl/dist/maplibre-gl.css'
import '@fontsource/barlow/400.css'
import '@fontsource/barlow/600.css'
import '@fontsource/barlow-condensed/600.css'
import '@fontsource/barlow-condensed/700.css'
import './ui/style.css'
import * as maplibregl from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { SIDE } from './sides'
import { STEPS } from './story/steps'
import { makeStyle } from './map/style'
import { addHatching, controller, hasYear, loadYear, showState, stateIndex, tintBlocks } from './map/control'
import { showAttacks } from './map/arrows'
import { AtlasLayer, CASTLE } from './three/layer'
import { drawTimeline, drawLegend, drawStory, markButton, markDate } from './ui/panels'

maplibregl.setWorkerUrl(workerUrl)

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const story = $('story'), resume = $<HTMLButtonElement>('resume'), note = $('note')
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const phone = matchMedia('(max-width: 760px)')

drawLegend($('legend'), !phone.matches)
const cards = drawStory(story)
drawTimeline($('timeline'), goTo)

const room = () => (phone.matches ? { top: 0, bottom: Math.round(innerHeight * 0.4) + 84, left: 0, right: 0 } : { top: 0, bottom: 80, left: 420, right: 0 })
/** Small screens need to stand further back to show the same area. */
const cam = (i: number) => {
  const { phoneZoom, ...c } = STEPS[i].camera
  return { ...c, zoom: phone.matches ? phoneZoom ?? c.zoom - (c.zoom > 12 ? 0.7 : 1.1) : c.zoom, padding: room() }
}

const EUROPE: maplibregl.LngLatBoundsLike = [[-32, 25], [66, 73]]
const REGION: Record<string, maplibregl.LngLatBoundsLike> = { europe: EUROPE, plate: [[-76, -52], [-32, -18]], asia: [[62, -14], [162, 60]], hawaii: [[-172, 10], [-144, 32]] }
const region = (i: number) => STEPS[i].region ?? 'europe'
const CLOSEST = 18.5
/** Any nearer and the camera would be inside the enlarged ships. */
const closest = (i: number) => (STEPS[i].fleet?.ships.some((v) => v.px) ? STEPS[i].camera.zoom + 3 : CLOSEST)
let roaming = 'europe' // the region the map is currently held to, or '' while flying between two

let active = 0
let exploring = false
/** Step a click or key press is heading for. Steps scrolled past on the way there are ignored. */
let heading: number | null = null
/** The map has loaded; until then a chosen date only moves the text, and the map starts there. */
let marks: maplibregl.Marker[] = []
let ready = false, first = 0

const map = new maplibregl.Map({
  ...(devicePixelRatio > 2 ? { pixelRatio: 2 } : {}), // sharper than this only costs battery
  container: 'map', style: makeStyle(), center: STEPS[0].camera.center, zoom: 3.6, pitch: 18, maxPitch: 75, minZoom: 2.8, maxZoom: CLOSEST,
  maxBounds: EUROPE, attributionControl: false, canvasContextAttributes: { antialias: true },
})
map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right')
map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right')
const layer = new AtlasLayer()

function setExploring(on: boolean) { exploring = on; resume.hidden = !on }

function show(i: number, fly = true) {
  active = i
  cards.forEach((c, k) => c.classList.toggle('active', k === i))
  markDate(i)
  for (const im of cards[i + 1]?.querySelectorAll('img') ?? []) im.loading = 'eager' // have the next step's photos ready
  const s = STEPS[i]
  if (!hasYear(s.state)) { // its borders are still on their way
    if (fly) flyHere()
    loadYear(map, s.state).then(() => { if (active === i) show(i, false) }, () => { if (active === i) { note.textContent = 'The borders for this date could not load. Check your connection, then choose the date again.'; note.hidden = false } })
    return
  }
  const state = stateIndex(s.state)
  showState(map, state)
  layer.muster(s.armies)
  layer.sail(s.fleet, cam(i).zoom)
  layer.land(s.beach, s.fleet)
  layer.fly(s.air, cam(i).zoom)
  layer.grow(s.wild)
  map.setPaintProperty('snow', 'background-opacity', s.wild?.snow ?? 0)
  showAttacks(map, s.attacks ?? [])
  marks.forEach((m) => m.remove())
  marks = (s.marks ?? []).map((m) => new maplibregl.Marker({ element: markButton(m) }).setLngLat(m.at).addTo(map))
  ;(map.getSource('armies') as maplibregl.GeoJSONSource).setData({
    type: 'FeatureCollection',
    features: [
      ...s.armies.map((a) => ({ type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: a.at }, properties: { kind: 'army', side: a.side, text: `${a.name}\n~${a.men.toLocaleString('en')}` } })),
      ...(s.fleet?.ships ?? []).map((v) => ({ type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: v.at }, properties: { kind: 'ship', side: v.side, text: v.name, above: !!v.above } })),
    ],
  })
  layer.tintMarks((at) => controller(at, state)?.side ?? 'neutral')
  layer.dress(s.castle, controller(CASTLE, state)?.side ?? 'neutral')
  tintBlocks(map)
  if ([s, STEPS[i + 1]].some((x) => x && x.camera.zoom > 12 && Math.abs(x.camera.center[0] - CASTLE[0]) < 0.3)) void layer.load()
  caution()
  if (fly) flyHere()
}
const NOTE = note.textContent!
/** The step's own caution, or the general one about modern streets when close to a town. */
function caution() {
  const own = STEPS[active].note
  note.textContent = own ?? NOTE
  note.hidden = own ? exploring && map.getZoom() < 4 : map.getZoom() <= 13.2
}
/** Hold the map to the region of the current step, once it has arrived there. */
function settle() {
  const want = region(active), box = maplibregl.LngLatBounds.convert(REGION[want])
  if (roaming !== want && box.contains(map.getCenter())) { roaming = want; map.setMaxBounds(box) }
  if (map.getZoom() <= closest(active) && map.getMaxZoom() !== closest(active)) map.setMaxZoom(closest(active))
}
function flyHere() {
  setExploring(false)
  const far = roaming !== region(active)
  map.setMaxZoom(CLOSEST)
  if (far) { roaming = ''; map.setMaxBounds(null) }
  if (calm) map.jumpTo(cam(active))
  else map.flyTo({ ...cam(active), duration: far ? 4200 : 2600, essential: true })
}
function goTo(i: number) {
  const k = Math.max(0, Math.min(STEPS.length - 1, i)), c = cards[k]
  // centre the card, or start at its top if it is taller than the panel
  story.scrollTo({ top: c.offsetTop + Math.min(0, (c.offsetHeight - story.clientHeight) / 2), behavior: calm ? 'auto' : 'smooth' })
  if (!ready) { first = active = heading = k; markDate(k); return }
  if (k !== active) { heading = k; show(k) } else if (exploring) flyHere()
}

function followScroll() {
  const mid = story.scrollTop + story.clientHeight / 2
  const best = Math.max(0, cards.findLastIndex((c) => c.offsetTop <= mid))
  if (heading !== null) { if (best === heading) heading = null; return }
  if (best !== active) show(best)
}

// A plain scroll over the map moves the story; pinch or Ctrl/Cmd + scroll zooms.
$('map').addEventListener('wheel', (e) => {
  if (e.ctrlKey || e.metaKey) return
  e.preventDefault(); e.stopPropagation()
  heading = null
  story.scrollBy({ top: e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY })
}, { capture: true, passive: false })

// The reader taking over the scroll cancels a jump in progress.
for (const ev of ['wheel', 'touchstart', 'pointerdown'] as const) story.addEventListener(ev, () => { heading = null }, { passive: true })

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
  if ((e.target as Element).closest?.('.wheel') && /^Arrow(Up|Down)$/.test(e.key)) return // the year wheel turns itself
  const step = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key]
  if (step) { e.preventDefault(); e.stopPropagation(); goTo(active + step) }
}, { capture: true })

resume.addEventListener('click', flyHere)
phone.addEventListener('change', () => { layer.sail(STEPS[active].fleet, cam(active).zoom); layer.fly(undefined, 0); layer.fly(STEPS[active].air, cam(active).zoom); if (!exploring) flyHere() })

// Cards change height with the window's width (turning a phone, say), so keep the text on the step the map shows.
let width = innerWidth
addEventListener('resize', () => {
  if (innerWidth === width) return
  width = innerWidth
  const c = cards[active]
  heading = active
  story.scrollTo({ top: c.offsetTop + Math.min(0, (c.offsetHeight - story.clientHeight) / 2), behavior: 'instant' })
})

map.once('style.load').then(() => loadYear(map, STEPS[0].state)).then(() => {
  addHatching(map)
  map.setTerrain({ source: 'dem', exaggeration: 1 })
  map.addLayer(layer, 'city-dots')
  map.addSource('armies', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
  map.addLayer({
    id: 'army-names', type: 'symbol', source: 'armies', maxzoom: 10, filter: ['==', ['get', 'kind'], 'army'],
    layout: { 'text-field': ['get', 'text'], 'text-font': ['Noto Sans Bold'], 'text-size': 11.5, 'text-anchor': 'top', 'text-offset': [0, 1.7], 'text-optional': true },
    paint: { 'text-color': ['match', ['get', 'side'], 'axis', SIDE.axis.deep, 'allied', SIDE.allied.deep, 'soviet', '#7a5006', 'finland', SIDE.finland.deep, 'china', SIDE.china.deep, '#333'], 'text-halo-color': 'rgba(255,253,246,.95)', 'text-halo-width': 1.8 },
  })
  map.addLayer({
    id: 'ship-names', type: 'symbol', source: 'armies', filter: ['==', ['get', 'kind'], 'ship'],
    layout: { 'text-field': ['get', 'text'], 'text-font': ['Noto Sans Bold'], 'text-size': 12.5, 'text-anchor': ['case', ['get', 'above'], 'bottom', 'top'], 'text-offset': ['case', ['get', 'above'], ['literal', [0, -2]], ['literal', [0, 2]]], 'text-max-width': 9, 'text-allow-overlap': true },
    paint: { 'text-color': ['match', ['get', 'side'], 'axis', SIDE.axis.deep, SIDE.allied.deep], 'text-halo-color': 'rgba(255,253,246,.95)', 'text-halo-width': 1.8 },
  })
  for (const ev of ['dragstart', 'zoomstart', 'rotatestart', 'pitchstart'] as const)
    map.on(ev, (e: any) => { if (e.originalEvent) setExploring(true) })
  map.on('move', () => {
    caution()
    if (map.getZoom() > 12 && Math.hypot(map.getCenter().lng - CASTLE[0], map.getCenter().lat - CASTLE[1]) < 0.3) void layer.load()
  })
  map.on('moveend', () => { settle(); tintBlocks(map) })
  story.addEventListener('scroll', followScroll, { passive: true })
  ready = true
  show(first); if (!first && story.scrollTop) followScroll()
  map.once('idle', () => { performance.mark('first-view'); loadYear(map, STEPS.at(-1)!.state).catch(() => {}) }) // the later years follow quietly
  // credits start open, then fold into the (i) button
  setTimeout(() => document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'), 6000)
}).catch((e) => {
  console.error(e)
  note.textContent = 'The map could not load. Check your connection and refresh.'; note.hidden = false
})

Object.assign(window, { // handy in the browser console
  atlas: { map, layer, goTo, STEPS, get ready() { return ready } } })
