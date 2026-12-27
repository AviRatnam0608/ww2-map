import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** Real length in metres. Models are 1 unit long, nose towards +z, wings along x. */
export const PLANE = { spitfire: 9.1, messerschmitt: 8.6, heinkel: 16.4, swordfish: 10.9, junkers: 18.9, zero: 9.1, val: 10.2, kate: 10.3 } as const
export type PlaneKind = keyof typeof PLANE

const paint = (g: THREE.BufferGeometry, shade: number) => {
  const q = g.index ? g.toNonIndexed() : g
  q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 3).fill(shade), 3))
  q.deleteAttribute('uv'); q.deleteAttribute('normal')
  return q
}
/** Both halves of a wing seen from above: [distance from the centre, leading edge z, trailing edge z], root first. */
const wing = (rows: [number, number, number][], thick: number, y: number, rise = 0) => [1, -1].map((s) => {
  const shape = new THREE.Shape()
  rows.forEach(([x, z], i) => (i ? shape.lineTo(x * s, z) : shape.moveTo(x * s, z)))
  for (const [x, , z] of [...rows].reverse()) shape.lineTo(x * s, z)
  return new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).rotateX(Math.PI / 2).rotateZ(s * rise).translate(0, y, 0)
})
/** A round body from [z, radius] pairs, nose first. */
const body = (rows: [number, number][], tall = 1.15) => new THREE.LatheGeometry(rows.map(([z, r]) => new THREE.Vector2(r, z)).reverse(), 10).rotateX(Math.PI / 2).scale(1, tall, 1)
const fin = (z0: number, z1: number, h: number, y = 0.02, x = 0) => {
  const s = new THREE.Shape(); s.moveTo(-z0, y); s.lineTo(-z1, y); s.lineTo(-z1, y + h * 0.8); s.lineTo(-(z0 + z1) / 2, y + h); s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x - 0.007, 0, 0)
}

export function plane(kind: PlaneKind) {
  const p: THREE.BufferGeometry[] = [], add = (g: THREE.BufferGeometry | THREE.BufferGeometry[], shade: number) => { for (const x of [g].flat()) p.push(paint(x, shade)) }
  if (kind === 'spitfire') { // elliptical wing
    add(body([[0.5, 0.004], [0.46, 0.04], [0.3, 0.056], [0.05, 0.062], [-0.2, 0.045], [-0.5, 0.008]]), 1)
    add(wing([[0, 0.17, -0.13], [0.22, 0.16, -0.12], [0.4, 0.13, -0.07], [0.52, 0.085, -0.02], [0.6, 0.035, 0.02]], 0.022, -0.025, 0.09), 0.88)
    add(wing([[0, -0.36, -0.49], [0.13, -0.38, -0.48], [0.2, -0.42, -0.455]], 0.012, 0.015), 0.88); add(fin(-0.36, -0.52, 0.16), 0.8)
    add(new THREE.SphereGeometry(0.045, 8, 6).scale(0.75, 1, 2).translate(0, 0.065, 0.02), 1.7)
  } else if (kind === 'messerschmitt') { // straight, clipped wing
    add(body([[0.5, 0.012], [0.45, 0.045], [0.25, 0.056], [0, 0.056], [-0.2, 0.04], [-0.5, 0.01]]), 1)
    add(wing([[0, 0.2, -0.08], [0.5, 0.12, -0.05], [0.565, 0.08, -0.03]], 0.022, -0.03, 0.1), 0.85)
    add(wing([[0, -0.36, -0.48], [0.17, -0.38, -0.46]], 0.012, 0.05), 0.85); add(fin(-0.36, -0.5, 0.14), 0.78)
    add(new THREE.BoxGeometry(0.06, 0.05, 0.17).translate(0, 0.075, 0), 1.6)
  } else if (kind === 'heinkel') { // twin-engined bomber with a glazed nose
    add(body([[0.42, 0.03], [0.3, 0.05], [0, 0.054], [-0.25, 0.036], [-0.52, 0.008]], 1.2), 1); add(new THREE.SphereGeometry(0.05, 10, 8).scale(1, 1.1, 1.9).translate(0, 0, 0.41), 1.7)
    add(wing([[0, 0.24, -0.06], [0.14, 0.24, -0.09], [0.4, 0.15, -0.04], [0.6, 0.075, 0.0], [0.69, 0.03, 0.02]], 0.022, -0.02, 0.09), 0.88)
    add(wing([[0, -0.36, -0.49], [0.13, -0.375, -0.485], [0.235, -0.42, -0.46]], 0.012, 0.03), 0.88); add(fin(-0.37, -0.52, 0.17), 0.8)
    for (const s of [-1, 1]) add(body([[0.36, 0.01], [0.33, 0.034], [0.1, 0.036], [-0.1, 0.012]]).translate(s * 0.165, 0, 0), 0.72)
  } else if (kind === 'junkers') { // Ju 52 transport: three engines, square body, fixed wheels
    add(new THREE.BoxGeometry(0.1, 0.13, 0.62).translate(0, 0, 0.08), 1); add(new THREE.CylinderGeometry(0.02, 0.068, 0.34, 4).rotateY(Math.PI / 4).rotateX(-Math.PI / 2).scale(1, 1.2, 1).translate(0, 0.01, -0.36), 0.95)
    add(body([[0.5, 0.02], [0.47, 0.05], [0.38, 0.055]]).translate(0, 0, 0), 0.7)
    add(wing([[0, 0.24, -0.06], [0.4, 0.14, -0.05], [0.78, 0.05, -0.05]], 0.025, -0.05, 0.07), 0.88); add(wing([[0, -0.36, -0.5], [0.24, -0.38, -0.48]], 0.012, 0.05), 0.88); add(fin(-0.34, -0.52, 0.17), 0.8)
    for (const s of [-1, 1]) { add(body([[0.36, 0.012], [0.33, 0.04], [0.1, 0.035], [0, 0.01]]).translate(s * 0.23, -0.035, 0), 0.72); add(new THREE.CylinderGeometry(0.035, 0.035, 0.022, 10).rotateZ(Math.PI / 2).translate(s * 0.11, -0.16, 0.16), 0.35); add(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 4).translate(s * 0.1, -0.1, 0.16), 0.5) }
    for (let k = -2; k <= 3; k++) add(new THREE.BoxGeometry(0.104, 0.03, 0.035).translate(0, 0.025, k * 0.08), 0.45)
  } else if (kind === 'zero') { // round engine, long rounded wings
    add(body([[0.5, 0.05], [0.42, 0.066], [0.2, 0.06], [-0.1, 0.045], [-0.52, 0.006]]), 1)
    add(wing([[0, 0.2, -0.1], [0.5, 0.13, -0.05], [0.62, 0.09, -0.01], [0.66, 0.045, 0.02]], 0.022, -0.03, 0.09), 0.88)
    add(wing([[0, -0.34, -0.46], [0.17, -0.36, -0.45], [0.23, -0.39, -0.43]], 0.012, 0.02), 0.88); add(fin(-0.33, -0.5, 0.17), 0.8)
    add(new THREE.SphereGeometry(0.045, 8, 6).scale(0.8, 1, 3.2).translate(0, 0.07, 0.06), 1.7)
  } else if (kind === 'val' || kind === 'kate') { // carrier bombers: long glazed cockpit; the dive bomber has fixed wheels, the other carries a torpedo
    add(body([[0.5, 0.055], [0.42, 0.072], [0.15, 0.066], [-0.15, 0.048], [-0.52, 0.007]]), 1)
    const w = kind === 'kate' ? 0.75 : 0.7
    add(wing([[0, 0.23, -0.1], [w * 0.55, 0.19, -0.06], [w * 0.86, 0.13, 0], [w, 0.07, 0.04]], 0.022, -0.045, 0.09), 0.88)
    add(wing([[0, -0.34, -0.48], [0.18, -0.36, -0.47], [0.25, -0.4, -0.45]], 0.012, 0.02), 0.88); add(fin(-0.33, -0.52, 0.17), 0.8)
    add(new THREE.SphereGeometry(0.045, 8, 6).scale(0.8, 1, 4.6).translate(0, 0.075, 0.02), 1.7)
    if (kind === 'val') for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.03, 8, 6).scale(0.8, 1.5, 2.2).translate(s * 0.17, -0.12, 0.14), 0.7)
    else add(new THREE.CylinderGeometry(0.022, 0.022, 0.5, 8).rotateX(Math.PI / 2).translate(0, -0.105, 0.06), 0.45)
  } else { // Swordfish: an open biplane with fixed wheels and a torpedo slung below
    add(body([[0.5, 0.045], [0.36, 0.06], [0.1, 0.055], [-0.5, 0.014]], 1.2), 1)
    for (const y of [0.17, -0.05]) add(wing([[0, 0.29, 0.12], [0.58, 0.27, 0.1], [0.63, 0.23, 0.12]], 0.012, y, 0.03), y > 0 ? 0.95 : 0.85)
    for (const s of [-1, 1]) for (const x of [0.12, 0.5]) for (const z of [0.25, 0.13]) add(new THREE.CylinderGeometry(0.005, 0.005, 0.22, 4).translate(s * x, 0.06 + x * 0.03, z), 0.5)
    add(wing([[0, -0.36, -0.49], [0.2, -0.38, -0.48]], 0.01, 0.02), 0.88); add(fin(-0.35, -0.5, 0.17), 0.8)
    for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(0.042, 0.042, 0.018, 10).rotateZ(Math.PI / 2).translate(s * 0.13, -0.2, 0.26), 0.35); add(new THREE.CylinderGeometry(0.007, 0.007, 0.16, 4).translate(s * 0.12, -0.12, 0.26), 0.5) }
    add(new THREE.CylinderGeometry(0.022, 0.022, 0.46, 8).rotateX(Math.PI / 2).translate(0, -0.12, 0.08), 0.45)
  }
  add(new THREE.CylinderGeometry(0.16, 0.16, 0.002, 14).rotateX(Math.PI / 2).translate(kind === 'heinkel' ? 0.165 : 0, 0, kind === 'heinkel' ? 0.365 : 0.505).scale(1, 1, 1), 1.5)
  if (kind === 'heinkel') add(new THREE.CylinderGeometry(0.16, 0.16, 0.002, 14).rotateX(Math.PI / 2).translate(-0.165, 0, 0.365), 1.5)
  return mergeGeometries(p)!
}
