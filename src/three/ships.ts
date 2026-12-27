import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** Real length in metres. Models are 1 unit long, bow towards +z, waterline at y = 0. */
export const SHIP = {
  royalOak: { length: 189, beam: 0.165, turrets: [0.3, 0.215, -0.23, -0.315], barrels: 2, funnels: [-0.02], bridge: 0.1 },
  grafSpee: { length: 186, beam: 0.115, turrets: [0.24, -0.25], barrels: 3, funnels: [-0.03], bridge: 0.1 },
  exeter: { length: 175, beam: 0.1, turrets: [0.31, 0.235, -0.27], barrels: 2, funnels: [0.03, -0.07], bridge: 0.13 },
  leander: { length: 169, beam: 0.1, turrets: [0.32, 0.25, -0.23, -0.3], barrels: 2, funnels: [0], bridge: 0.12 },
  hipper: { length: 203, beam: 0.108, turrets: [0.31, 0.24, -0.25, -0.32], barrels: 2, funnels: [-0.01], bridge: 0.12 },
  renown: { length: 242, beam: 0.113, turrets: [0.31, 0.24, -0.29], barrels: 2, funnels: [0.03, -0.05], bridge: 0.13 },
  littorio: { length: 238, beam: 0.138, turrets: [0.27, 0.19, -0.25], barrels: 3, funnels: [0.02, -0.06], bridge: 0.11 },
  cavour: { length: 186, beam: 0.15, turrets: [0.3, 0.23, -0.24, -0.31], barrels: 3, funnels: [0.04, -0.06], bridge: 0.13 },
  bismarck: { length: 251, beam: 0.143, turrets: [0.28, 0.2, -0.21, -0.29], barrels: 2, funnels: [0], bridge: 0.11 },
  kingGeorge: { length: 227, beam: 0.138, turrets: [0.3, 0.22, -0.27], barrels: 3, funnels: [0.03, -0.07], bridge: 0.13 },
  rodney: { length: 216, beam: 0.15, turrets: [0.36, 0.28, 0.2], barrels: 3, funnels: [-0.12], bridge: 0.02 },
  county: { length: 193, beam: 0.105, turrets: [0.31, 0.24, -0.25, -0.32], barrels: 2, funnels: [0.06, 0, -0.06], bridge: 0.13 },
  arizona: { length: 185, beam: 0.16, turrets: [0.31, 0.235, -0.24, -0.315], barrels: 3, funnels: [-0.01], bridge: 0.12 },
  nevada: { length: 178, beam: 0.163, turrets: [0.31, 0.235, -0.24, -0.315], barrels: 3, funnels: [-0.01], bridge: 0.12 },
  tennessee: { length: 190, beam: 0.156, turrets: [0.31, 0.235, -0.24, -0.315], barrels: 3, funnels: [0.03, -0.05], bridge: 0.13 },
  maryland: { length: 190, beam: 0.156, turrets: [0.31, 0.235, -0.24, -0.315], barrels: 2, funnels: [0.03, -0.05], bridge: 0.13 },
  repair: { length: 142, beam: 0.13, turrets: [], barrels: 0, funnels: [-0.02], bridge: 0.12 },
  destroyer: { length: 119, beam: 0.095, turrets: [0.33, 0.26, -0.27, -0.34], barrels: 1, funnels: [0.05, -0.08], bridge: 0.16 },
  tanker: { length: 178, beam: 0.124, turrets: [], barrels: 0, funnels: [-0.33], bridge: 0.06 },
  ferry: { length: 100, beam: 0.145, turrets: [], barrels: 0, funnels: [0.06, -0.06], bridge: 0.2 },
  boat: { length: 15, beam: 0.26, turrets: [], barrels: 0, funnels: [], bridge: 0 },
  submarine: { length: 66.5, beam: 0.09, turrets: [], barrels: 0, funnels: [], bridge: 0 },
} as const
export type ShipKind = keyof typeof SHIP

const paint = (g: THREE.BufferGeometry, shade: number) => {
  const q = g.index ? g.toNonIndexed() : g
  q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 3).fill(shade), 3))
  q.deleteAttribute('uv'); q.deleteAttribute('normal')
  return q
}
/** Hull outline seen from above, extruded from below the waterline up to the deck. */
function hull(beam: number, deck: number, sharp: number) {
  const b = beam / 2, s = new THREE.Shape()
  s.moveTo(0, 0.5); s.quadraticCurveTo(b, 0.5 - sharp, b, 0.12); s.lineTo(b, -0.3); s.quadraticCurveTo(b * 0.95, -0.47, 0, -0.5)
  s.quadraticCurveTo(-b * 0.95, -0.47, -b, -0.3); s.lineTo(-b, 0.12); s.quadraticCurveTo(-b, 0.5 - sharp, 0, 0.5)
  // the shape is drawn in x/y, so turn it to lie flat with the bow at +z
  return new THREE.ExtrudeGeometry(s, { depth: deck + 0.05, bevelEnabled: false, curveSegments: 8 }).rotateX(Math.PI / 2).translate(0, deck, 0)
}

export function ship(kind: ShipKind) {
  const { beam, turrets, barrels, funnels, bridge } = SHIP[kind], parts: THREE.BufferGeometry[] = []
  const box = (w: number, h: number, d: number, y: number, z: number, shade: number, x = 0) => parts.push(paint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), shade))
  const tube = (r: number, h: number, y: number, z: number, shade: number, top = r, x = 0) => parts.push(paint(new THREE.CylinderGeometry(top, r, h, 10).translate(x, y + h / 2, z), shade))
  if (kind === 'submarine') {
    parts.push(paint(hull(beam, 0.028, 0.3), 0.7))
    box(0.035, 0.008, 0.8, 0.028, 0, 1); box(0.05, 0.055, 0.12, 0.03, 0.03, 0.95); box(0.036, 0.02, 0.05, 0.085, 0.045, 0.8)
    tube(0.004, 0.06, 0.08, 0.02, 0.6); box(0.01, 0.01, 0.09, 0.05, 0.17, 0.5); box(0.02, 0.022, 0.03, 0.03, 0.14, 0.7)
    return mergeGeometries(parts)!
  }
  if (kind === 'boat') {
    parts.push(paint(hull(beam, 0.09, 0.3), 1)); box(0.15, 0.1, 0.2, 0.09, 0.05, 1.25); box(0.17, 0.015, 0.23, 0.19, 0.05, 0.7); tube(0.008, 0.3, 0.09, -0.12, 0.6)
    return mergeGeometries(parts)!
  }
  const deck = 0.042
  parts.push(paint(hull(beam, deck, 0.26), 0.86))
  parts.push(paint(hull(beam * 0.93, 0.003, 0.26).scale(1, 0.1, 0.975).translate(0, deck + 0.001, 0), 1.25)) // planked deck
  if (kind === 'ferry') { box(beam * 0.86, 0.03, 0.62, deck, 0, 1.3); box(beam * 0.74, 0.022, 0.5, deck + 0.03, 0, 1.2) }
  if (kind === 'tanker') { box(beam * 0.7, 0.03, 0.2, deck, -0.34, 1.15); box(beam * 0.7, 0.03, 0.09, deck, 0.05, 1.15); box(beam * 0.12, 0.012, 0.6, deck, 0.02, 0.8) }
  else { box(beam * 0.66, 0.024, 0.34, deck, 0.0, 1.0); box(beam * 0.5, 0.02, 0.24, deck + 0.024, 0.01, 0.95) }
  box(beam * 0.46, 0.05, 0.05, deck + 0.02, bridge, 1.05); box(beam * 0.34, 0.03, 0.036, deck + 0.07, bridge, 0.9)
  tube(0.006, 0.12, deck + 0.05, bridge - 0.03, 0.7, 0.003); tube(0.005, 0.1, deck + 0.03, -0.15, 0.7, 0.003)
  box(0.05, 0.004, 0.006, deck + 0.13, bridge - 0.03, 0.7)
  for (const z of funnels) { tube(0.021, 0.068, deck + 0.035, z, 0.95, 0.019); tube(0.02, 0.006, deck + 0.103, z, 0.3) }
  turrets.forEach((z: number) => {
    const fore = z > 0 ? 1 : -1, near = turrets.some((o) => o * fore > z * fore) // the inner turret of a pair sits higher
    const y = deck + (near ? 0.026 : 0.002), w = beam * (barrels === 3 ? 0.56 : 0.44)
    tube(w * 0.44, near ? 0.026 : 0.004, deck, z, 0.8)
    box(w, 0.024, 0.05, y, z, 1.08)
    for (let k = 0; k < barrels; k++) {
      const x = (k - (barrels - 1) / 2) * w * 0.32
      parts.push(paint(new THREE.CylinderGeometry(0.0035, 0.0045, 0.075, 6).rotateX(Math.PI / 2 - 0.1 * fore).translate(x, y + 0.017, z + fore * 0.058), 0.6))
    }
  })
  for (const x of [-1, 1]) for (const z of [0.07, 0, -0.08]) box(0.014, 0.014, 0.022, deck + 0.004, z, 0.75, x * beam * 0.42)
  return mergeGeometries(parts)!
}

/** Foam trailing behind a moving ship: two spreading arms and churned water astern. */
export function wake() {
  const v: number[] = [], tri = (...p: number[]) => v.push(...p)
  for (const s of [-1, 1]) tri(s * 0.012, 0, 0.47, s * 0.3, 0, -0.95, s * 0.24, 0, -0.95)
  tri(-0.035, 0, -0.47, 0.035, 0, -0.47, 0.1, 0, -1.25); tri(-0.035, 0, -0.47, 0.1, 0, -1.25, -0.1, 0, -1.25)
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
}
