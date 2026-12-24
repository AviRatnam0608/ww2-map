import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

type V = [number, number, number]
/** Values between the given (height, value) pairs. */
const between = (t: [number, number][]) => (h: number) => {
  const i = Math.max(0, t.slice(0, -1).findLastIndex(([x]) => x <= h)), [a, b] = [t[i], t[i + 1]]
  return a[1] + ((b[1] - a[1]) * Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0]))))
}
// Distance from the centre line to the outer edge, and how thick each leg is, in metres.
const outer = between([[0, 62], [20, 50], [40, 40.5], [57, 34], [85, 25.5], [115, 19], [150, 13.5], [190, 9.8], [235, 7], [276, 5]])
const thick = between([[0, 25], [57, 15], [115, 10.5]])

/** The tower as it stood in 1940: 312 m with its flagpole, before the television mast. In metres, base at y = 0. */
export function eiffel() {
  const parts: THREE.BufferGeometry[] = []
  const add = (g: THREE.BufferGeometry, shade: number) => {
    const q = g.index ? g.toNonIndexed() : g
    q.deleteAttribute('uv'); q.deleteAttribute('normal')
    const c = new THREE.Color('#b08a68').multiplyScalar(shade), n = q.attributes.position.count
    q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat()), 3)); parts.push(q)
  }
  const up = new THREE.Vector3(0, 1, 0)
  const beam = (a: V, b: V, w: number, shade = 1) => {
    const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p)
    add(new THREE.BoxGeometry(w, d.length(), w).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize())).translate(p.x + d.x / 2, p.y + d.y / 2, p.z + d.z / 2), shade)
  }
  /** One storey of a square lattice column: corner posts, a ring at the top and crossed braces. */
  const cage = (low: V[], high: V[], post: number) => low.forEach((p, i) => {
    const j = (i + 1) % 4
    beam(p, high[i], post, 1.1); beam(high[i], high[j], post * 0.6); beam(p, high[j], post * 0.5, 0.85); beam(low[j], high[i], post * 0.5, 0.85)
  })
  const legs = [0, 9, 18, 28, 38, 48, 57, 67, 77, 87, 97, 106, 115]
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const at = (h: number): V[] => { const o = outer(h), i = o - thick(h); return [[sx * o, h, sz * o], [sx * i, h, sz * o], [sx * i, h, sz * i], [sx * o, h, sz * i]] }
    for (let k = 1; k < legs.length; k++) cage(at(legs[k - 1]), at(legs[k]), k < 7 ? 2.2 : 1.7)
    add(new THREE.BoxGeometry(29, 5, 29).translate(sx * 49.5, 1, sz * 49.5), 1.5) // masonry footing
  }
  const ring = (h: number): V[] => { const o = outer(h); return [[-o, h, -o], [o, h, -o], [o, h, o], [-o, h, o]] }
  for (let h = 115; h < 275; h += 11.5) cage(ring(h), ring(Math.min(276, h + 11.5)), h < 190 ? 1.7 : 1.3)
  const slab = (h: number, w: number, t: number, shade: number) => add(new THREE.BoxGeometry(w * 2, t, w * 2).translate(0, h, 0), shade)
  slab(57, 36, 4, 0.95); slab(60.5, 35, 2, 1.25); slab(115, 21, 3.5, 0.95); slab(118, 20, 2, 1.25)
  slab(276, 8, 3, 0.95); slab(280, 6, 5, 1.2); add(new THREE.CylinderGeometry(1.5, 4.5, 14, 8).translate(0, 289.5, 0), 1); add(new THREE.CylinderGeometry(0.5, 0.9, 16, 6).translate(0, 304, 0), 0.8)
  // the decorative arches between the legs
  for (let side = 0; side < 4; side++) for (let i = 0; i < 18; i++) {
    const pt = (k: number, r: number): V => { const t = Math.PI * (k / 18), x = Math.cos(t) * r, y = 13 + Math.sin(t) * (r + 2), o = outer(y) - 1; return ([[x, y, o], [o, y, -x], [-x, y, -o], [-o, y, x]] as V[])[side] }
    beam(pt(i, 37), pt(i + 1, 37), 1.6, 1.1); beam(pt(i, 33), pt(i + 1, 33), 1.3, 1.1); beam(pt(i, 33), pt(i + 1, 37), 0.8, 0.85)
  }
  return mergeGeometries(parts)!.rotateY(Math.PI / 4) // its corners point north, east, south and west
}
