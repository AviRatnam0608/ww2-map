import type { Feature, Polygon } from 'geojson'
import type { GeoJSONSource, Map } from 'maplibre-gl'
import type { Thrust } from '../story/steps'

type P = [number, number]
/** A tapering arrow, in degrees, following a smooth curve through the given points. */
function arrow({ side, path, size = 1 }: Thrust): Feature<Polygon> {
  const k = Math.cos((path[0][1] * Math.PI) / 180) // make east-west and north-south distances equal
  const q = path.map(([x, y]): P => [x * k, y])
  const at = (i: number) => q[Math.max(0, Math.min(q.length - 1, i))]
  const line: P[] = []
  for (let i = 0; i < q.length - 1; i++) for (let t = 0; t < 1; t += 1 / 14) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    line.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)) as P)
  }
  const tip = at(q.length - 1)
  const long = q.slice(1).reduce((d, p, i) => d + Math.hypot(p[0] - q[i][0], p[1] - q[i][1]), 0)
  const head = Math.min(0.2 * size, long * 0.32), wide = head * 0.6
  const body = line.filter((p) => Math.hypot(p[0] - tip[0], p[1] - tip[1]) > head)
  const left: P[] = [], right: P[] = []
  body.forEach((p, i) => {
    const n = body[i + 1] ?? tip, d = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1, ux = (n[0] - p[0]) / d, uy = (n[1] - p[1]) / d
    const off = (w: number) => { left.push([p[0] - uy * w, p[1] + ux * w]); right.push([p[0] + uy * w, p[1] - ux * w]) }
    off(wide * (0.15 + (0.33 * i) / body.length))
    if (i === body.length - 1) off(wide)
  })
  const ring = [...left, tip, ...right.reverse()].map(([x, y]): P => [x / k, y])
  return { type: 'Feature', properties: { side }, geometry: { type: 'Polygon', coordinates: [[...ring, ring[0]]] } }
}

let timer = 0
/** Fade out the old arrows, then fade in the new ones once the camera is on its way. */
export function showAttacks(map: Map, thrusts: Thrust[]) {
  clearTimeout(timer)
  map.setPaintProperty('attacks', 'fill-opacity', 0)
  timer = window.setTimeout(() => {
    ;(map.getSource('attacks') as GeoJSONSource).setData({ type: 'FeatureCollection', features: thrusts.map(arrow) })
    map.setPaintProperty('attacks', 'fill-opacity', thrusts.length ? 0.6 : 0)
  }, 900)
}
