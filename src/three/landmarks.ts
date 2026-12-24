import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

function kit() {
  const parts: THREE.BufferGeometry[] = []
  const add = (g: THREE.BufferGeometry, color: string) => {
    const q = g.index ? g.toNonIndexed() : g, c = new THREE.Color(color), n = q.attributes.position.count
    q.deleteAttribute('uv'); q.deleteAttribute('normal')
    q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat()), 3)); parts.push(q)
  }
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => add(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c)
  const spire = (r: number, h: number, x: number, y: number, z: number, c: string, sides = 4) => add(new THREE.ConeGeometry(r, h, sides).rotateY(sides === 4 ? Math.PI / 4 : 0).translate(x, y + h / 2, z), c)
  /** A pitched roof with its ridge along z. */
  const roof = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => {
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(0, h); s.lineTo(w / 2, 0); s.closePath()
    add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(x, y, z - d / 2), c)
  }
  return { add, box, spire, roof, done: () => mergeGeometries(parts)! }
}
const STONE = '#d8c69c', PALE = '#e6d8b4', SHADE = '#bfa97c', SLATE = '#66757a', GLASS = '#8b8268'

/** The Palace of Westminster in metres, river to +x, clock tower to -z. Simplified from its plan and published heights. */
export function westminster() {
  const { add, box, spire, roof, done } = kit()
  /** A long range with buttresses, windows, parapet pinnacles and a pitched roof, running along z. */
  const range = (w: number, h: number, d: number, x: number, z: number) => {
    box(w, h, d, x, 0, z, STONE); box(w + 0.8, 1.2, d + 0.8, x, h, z, PALE); roof(w - 2, w * 0.42, d - 1, x, h + 0.8, z, SLATE)
    for (let k = -d / 2 + 3; k <= d / 2 - 2; k += 6) for (const s of [-1, 1]) {
      box(1.1, h + 1, 1.4, x + s * (w / 2 + 0.3), 0, z + k, PALE); spire(0.9, 4.5, x + s * (w / 2 + 0.3), h + 1, z + k, PALE)
      if (k + 3 < d / 2) for (const y of [h * 0.14, h * 0.55]) box(0.5, h * 0.3, 3, x + s * (w / 2 + 0.05), y, z + k + 3, GLASS)
    }
  }
  const cross = (w: number, h: number, d: number, x: number, z: number) => { box(w, h, d, x, 0, z, STONE); box(w + 0.6, 1.2, d + 0.6, x, h, z, PALE); const r = d * 0.42, s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(0, r); s.lineTo(d / 2, 0); s.closePath(); add(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x - w / 2, h + 1, z), SLATE) }
  range(17, 21, 262, 38, 2) // the river front
  range(14, 20, 205, 6, 18); range(12, 18, 118, -22, 62) // chambers and the Old Palace Yard side
  for (const z of [-92, -48, 0, 46, 92, 118]) cross(46, 18, 12, 16, z)
  for (const z of [-126, -70, 74, 130]) { box(19, 30, 13, 38, 0, z, STONE); for (const a of [-1, 1]) for (const b of [-1, 1]) spire(1.8, 9, 38 + a * 8.5, 30, z + b * 5.5, PALE); spire(9, 9, 38, 30, z, SLATE) }
  box(21, 15, 73, -22, 0, -44, SHADE); roof(24, 15, 74, -22, 14.5, -44, SLATE) // Westminster Hall, from the 1390s
  // Central Tower
  add(new THREE.CylinderGeometry(9, 10, 32, 8).translate(8, 33, 6), STONE); spire(9.5, 42, 8, 49, 6, STONE, 8)
  for (let i = 0; i < 8; i++) spire(1.2, 9, 8 + Math.cos((i * Math.PI) / 4) * 9, 48, 6 + Math.sin((i * Math.PI) / 4) * 9, PALE)
  /** A square tower with corner turrets and tall windows. */
  const tower = (x: number, z: number, w: number, h: number, t: number) => {
    box(w, h, w, x, 0, z, STONE)
    for (let y = h * 0.2; y < h - 6; y += h * 0.2) { box(w + 0.8, 0.9, w + 0.8, x, y, z, PALE); for (let k = -1; k <= 1; k++) { box(w * 0.16, h * 0.13, w + 0.35, x + k * w * 0.26, y + 2, z, GLASS); box(w + 0.35, h * 0.13, w * 0.16, x, y + 2, z + k * w * 0.26, GLASS) } }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { add(new THREE.CylinderGeometry(t, t, h + 6, 8).translate(x + a * w * 0.5, (h + 6) / 2, z + b * w * 0.5), PALE); spire(t * 1.2, t * 4, x + a * w * 0.5, h + 6, z + b * w * 0.5, SLATE, 8) }
  }
  tower(-24, 124, 21, 84, 2.6); spire(11, 9, -24, 84, 124, SLATE); add(new THREE.CylinderGeometry(0.25, 0.4, 20, 5).translate(-24, 98, 124), '#4c4a45') // Victoria Tower
  // the clock tower, home of Big Ben
  const cx = 14, cz = -138
  tower(cx, cz, 11.4, 50, 0.7); box(13.6, 13, 13.6, cx, 50, cz, PALE)
  for (const s of [-1, 1]) for (const turn of [0, Math.PI / 2]) { // faces, unlit in the blackout
    const face = (r: number, off: number, c: string) => add(new THREE.CylinderGeometry(r, r, 0.4, 28).rotateX(Math.PI / 2).translate(0, 56.5, s * off).rotateY(turn).translate(cx, 0, cz), c)
    face(4.4, 6.9, '#4c4738'); face(3.8, 7.05, '#f3efe2')
    add(new THREE.BoxGeometry(0.5, 3.4, 0.3).translate(0, 58, s * 7.35).rotateY(turn).translate(cx, 0, cz), '#2b2822'); add(new THREE.BoxGeometry(2.4, 0.5, 0.3).translate(1.1, 56.5, s * 7.35).rotateY(turn).translate(cx, 0, cz), '#2b2822')
  }
  box(12, 6, 12, cx, 63, cz, SHADE); add(new THREE.CylinderGeometry(4.2, 9, 9, 4).rotateY(Math.PI / 4).translate(cx, 73.5, cz), SLATE); box(6, 5, 6, cx, 78, cz, PALE); spire(4.8, 13, cx, 83, cz, SLATE)
  for (const a of [-1, 1]) for (const b of [-1, 1]) spire(1, 6, cx + a * 6.4, 63, cz + b * 6.4, PALE)
  return done().rotateY(-0.28) // the building stands about 16 degrees off north
}

/** Coventry's St Michael after the raid: tower and spire standing, walls roofless. West end at -x. */
export function coventry() {
  const { add, box, spire, done } = kit(), RED = '#b98a72', DARK = '#8d6655'
  for (const s of [-1, 1]) for (let x = -34; x <= 42; x += 7.6) { box(1.8, 15 + ((x * 7) % 5) * 0.7, 2.4, x, 0, s * 18, RED); box(5.8, 4, 1.4, x + 3.8, 0, s * 18, RED); if ((x + 34) % 3 < 2) box(5.8, 2.2, 1.4, x + 3.8, 12, s * 18, DARK) }
  for (const z of [-15, -8, 0, 8, 15]) { box(2, z ? 15 : 17, 2.4, 46, 0, z, RED); box(1.4, 4, 6, 46, 0, z, DARK) }
  for (const [x, z, w] of [[-10, 3, 9], [8, -6, 12], [26, 5, 10], [34, -9, 7]]) add(new THREE.ConeGeometry(w, 2.6, 7).translate(x, 1, z), DARK) // rubble
  box(14, 41, 14, -44, 0, 0, RED); for (const y of [13, 27]) box(14.7, 0.9, 14.7, -44, y, 0, DARK)
  for (const y of [16, 30]) for (const k of [-1, 1]) { box(2.2, 8, 14.3, -44 + k * 2.8, y, 0, DARK); box(14.3, 8, 2.2, -44, y, k * 2.8, DARK) }
  for (const a of [-1, 1]) for (const b of [-1, 1]) spire(1.4, 7, -44 + a * 6.4, 41, b * 6.4, RED)
  add(new THREE.CylinderGeometry(4.6, 5, 10, 8).translate(-44, 46, 0), RED); spire(4.8, 40, -44, 51, 0, RED, 8)
  return done().rotateY(0.22)
}
