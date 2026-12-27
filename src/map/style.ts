import type { LayerSpecification, StyleSpecification } from 'maplibre-gl'
import { SIDE } from '../sides'
import { CITIES } from './places'
import { MODELS } from '../three/models'

const TERRAIN = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
const sideColor = (k: 'color' | 'deep'): any => ['match', ['get', 'side'], 'axis', SIDE.axis[k], 'allied', SIDE.allied[k], 'soviet', SIDE.soviet[k], 'finland', SIDE.finland[k], 'china', SIDE.china[k], SIDE.neutral[k]]
const none: any = ['==', ['get', 'side'], 'nobody'] // matches nothing until a date is shown

/** Two copies ("a" and "b") of every dated layer, so one can fade in while the other fades out. */
export const SLOTS = ['a', 'b'] as const
export const FILL_OPACITY = { home: 0.62, occupied: 0.42, aligned: 0.26 } as const
export type Status = keyof typeof FILL_OPACITY

const fade = { duration: 900 }
const farOnly = (o: number): any => o // opacity is constant so MapLibre can animate it

function dated(slot: string): LayerSpecification[] {
  const fills = (Object.keys(FILL_OPACITY) as Status[]).map((s) => ({
    id: `fill-${s}-${slot}`, type: 'fill', source: 'control', filter: none, maxzoom: 13,
    paint: { 'fill-color': sideColor('color'), 'fill-opacity': farOnly(0), 'fill-opacity-transition': fade, 'fill-antialias': false },
  })) as LayerSpecification[]
  return [...fills, {
    id: `hatch-${slot}`, type: 'fill', source: 'control', filter: none, maxzoom: 12,
    paint: { 'fill-pattern': ['concat', 'hatch-', ['get', 'side']], 'fill-opacity': 0, 'fill-opacity-transition': fade },
  } as LayerSpecification]
}
function datedLines(slot: string): LayerSpecification[] {
  const width = (z4: number, z8: number): any => ['interpolate', ['linear'], ['zoom'], 4, z4, 8, z8]
  const line = (id: string, paint: any): any => ({
    id: `${id}-${slot}`, type: 'line', source: 'lines', filter: none, maxzoom: 12, layout: { 'line-join': 'round', 'line-cap': 'butt' },
    paint: { 'line-opacity': 0, 'line-opacity-transition': fade, ...paint },
  })
  return [
    line('border', { 'line-color': '#fffdf6', 'line-width': width(0.8, 2) }),
    line('demarcation', { 'line-color': '#3a352c', 'line-width': width(1.4, 3) }),
    line('front-halo', { 'line-color': '#fffdf6', 'line-width': width(3.5, 9), 'line-blur': 1 }),
    line('front', { 'line-color': '#2b2822', 'line-width': width(1.6, 4) }),
    line('front-est', { 'line-color': '#2b2822', 'line-width': width(1.6, 4), 'line-dasharray': [2.2, 1.1] }),
  ]
}

export function makeStyle(): StyleSpecification {
  const osm = (id: string, layer: string, rest: any): any => ({ id, source: 'osm', 'source-layer': layer, ...rest })
  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sky: { 'sky-color': '#9fc3de', 'horizon-color': '#e9eef0', 'fog-color': '#e4e9e6', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.85 },
    light: { anchor: 'map', position: [1.3, 215, 38], intensity: 0.22, color: '#fff6e6' },
    sources: {
      osm: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
      dem: { type: 'raster-dem', tiles: [TERRAIN], encoding: 'terrarium', tileSize: 256, maxzoom: 12, attribution: 'Terrain: Mapzen, AWS Open Data' },
      shade: { type: 'raster-dem', tiles: [TERRAIN], encoding: 'terrarium', tileSize: 256, maxzoom: 12 },
      control: { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, tolerance: 0.3, attribution: 'Borders: OpenHistoricalMap (CC0) · Control: San Jose, Wikimedia Commons (PD)' },
      lines: { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, tolerance: 0.3 },
      cities: { type: 'geojson', data: CITIES },
      attacks: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    },
    layers: [
      { id: 'ground', type: 'background', paint: { 'background-color': '#eceadf' } },
      osm('wood', 'landcover', { type: 'fill', filter: ['==', ['get', 'class'], 'wood'], paint: { 'fill-color': '#b9c9a0', 'fill-opacity': 0.55 } }),
      osm('grass', 'landcover', { type: 'fill', minzoom: 9, filter: ['==', ['get', 'class'], 'grass'], paint: { 'fill-color': '#cbd8b0', 'fill-opacity': 0.8 } }),
      osm('sand', 'landcover', { type: 'fill', minzoom: 10, filter: ['==', ['get', 'class'], 'sand'], paint: { 'fill-color': '#ead9ae' } }),
      ...SLOTS.flatMap(dated),
      { id: 'snow', type: 'background', minzoom: 9, paint: { 'background-color': '#f3f6f7', 'background-opacity': 0, 'background-opacity-transition': fade } },
      { id: 'hills', type: 'hillshade', source: 'shade', maxzoom: 14, paint: { 'hillshade-exaggeration': 0.42, 'hillshade-shadow-color': '#4d4636', 'hillshade-highlight-color': '#fffaf0', 'hillshade-accent-color': '#6b6350', 'hillshade-illumination-direction': 325 } },
      osm('water', 'water', { type: 'fill', paint: { 'fill-color': '#a4c8dc' } }),
      osm('rivers', 'waterway', { type: 'line', minzoom: 5, filter: ['==', ['get', 'class'], 'river'], paint: { 'line-color': '#a4c8dc', 'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.8, 10, 3] } }),
      osm('streets-minor', 'transportation', { type: 'line', minzoom: 13, filter: ['in', ['get', 'class'], ['literal', ['minor', 'service', 'pedestrian', 'path']]], paint: { 'line-color': '#fbfaf4', 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 13, 0.6, 17, 8] } }),
      osm('streets', 'transportation', { type: 'line', minzoom: 11, filter: ['in', ['get', 'class'], ['literal', ['primary', 'secondary', 'tertiary', 'trunk']]], paint: { 'line-color': '#fdfcf8', 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 11, 1, 17, 16] } }),
      ...SLOTS.flatMap(datedLines),
      { id: 'attacks', type: 'fill', source: 'attacks', maxzoom: 10, paint: { 'fill-color': sideColor('deep'), 'fill-opacity': 0, 'fill-opacity-transition': fade } },
      osm('blocks', 'building', {
        type: 'fill-extrusion', minzoom: 13.2,
        // hand-made models replace these blocks
        filter: ['all', ['!', ['has', 'hide_3d']], ['>', ['distance', { type: 'Point', coordinates: [21.0128, 52.2486] }], 380],
          ...Object.values(MODELS).map((m): any => ['>', ['distance', m.replaces], m.clear])],
        paint: {
          'fill-extrusion-color': '#e6e0d3', 'fill-extrusion-color-transition': fade, 'fill-extrusion-vertical-gradient': true,
          'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 13.2, 0, 14.2, ['min', 25, ['coalesce', ['get', 'render_height'], 8]]],
          'fill-extrusion-base': 0, 'fill-extrusion-opacity': 1,
        },
      }),
      {
        id: 'city-dots', type: 'circle', source: 'cities', maxzoom: 11, filter: ['<=', ['get', 'rank'], ['step', ['zoom'], 1, 4.6, 2, 6.2, 3]],
        paint: { 'circle-radius': ['match', ['get', 'rank'], 1, 3.6, 2.8], 'circle-color': '#fffdf6', 'circle-stroke-color': '#2b2822', 'circle-stroke-width': 1.4 },
      },
      {
        id: 'city-names', type: 'symbol', source: 'cities', maxzoom: 11, filter: ['<=', ['get', 'rank'], ['step', ['zoom'], 1, 4.6, 2, 6.2, 3]],
        layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': ['match', ['get', 'rank'], 1, 14, 12], 'text-variable-anchor': ['left', 'right', 'top', 'bottom'], 'text-radial-offset': 0.6, 'symbol-sort-key': ['get', 'rank'] },
        paint: { 'text-color': '#2b2822', 'text-halo-color': 'rgba(255,253,246,.9)', 'text-halo-width': 1.6 },
      },
    ],
  }
}
