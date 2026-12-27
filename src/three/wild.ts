import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SIDE } from '../sides'
import type { Wild } from '../story/steps'
import type { ToMetres } from './air'
import { soldier } from './figures'

const rnd = (i: number) => { const r = Math.sin(i * 91.7 + 4.1) * 43758.5453; return r - Math.floor(r) }
const colour = (g: THREE.BufferGeometry, c: string) => {
  const q = g.index ? g.toNonIndexed() : g, k = new THREE.Color(c), n = q.attributes.position.count
  q.deleteAttribute('uv'); q.deleteAttribute('normal')
  q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Array.from({ length: n }, () => [k.r, k.g, k.b]).flat()), 3))
  return q
}
/** A conifer 1 unit tall; snow lies on its branches in winter scenes. */
function fir(snow: boolean) {
  const parts = [colour(new THREE.CylinderGeometry(0.025, 0.035, 0.2, 5).translate(0, 0.1, 0), '#6b4e35')]
  for (const [y, r, h] of [[0.14, 0.24, 0.4], [0.36, 0.185, 0.36], [0.58, 0.125, 0.42]]) {
    parts.push(colour(new THREE.ConeGeometry(r, h, 7, 1).translate(0, y + h / 2, 0), '#3f6046'))
    if (snow) parts.push(colour(new THREE.ConeGeometry(r * 0.66, h * 0.66, 7, 1).translate(0, y + h * 0.69, 0), '#f4f7f8'))
  }
  return mergeGeometries(parts)!
}
/** An olive tree, 1 unit tall. */
function olive() {
  const blob = (r: number, x: number, y: number, z: number, c: string) => colour(new THREE.IcosahedronGeometry(r, 0).scale(1, 0.8, 1).translate(x, y, z), c)
  return mergeGeometries([colour(new THREE.CylinderGeometry(0.05, 0.09, 0.45, 5).translate(0, 0.22, 0), '#75614a'), blob(0.36, 0, 0.66, 0, '#7f8f63'), blob(0.26, 0.24, 0.56, 0.08, '#74855a'), blob(0.25, -0.2, 0.58, -0.14, '#8a9a6d')])!
}
/** A pack mule, 1 unit from ground to pack, facing +z. */
function mule() {
  const b = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => colour(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c)
  return mergeGeometries([
    b(0.24, 0.26, 0.72, 0, 0.62, 0, '#7a5c43'), b(0.13, 0.34, 0.15, 0, 0.86, 0.4, '#7a5c43'), b(0.13, 0.14, 0.3, 0, 1.02, 0.52, '#6d5039'), b(0.03, 0.13, 0.03, 0.045, 1.15, 0.42, '#6d5039'), b(0.03, 0.13, 0.03, -0.045, 1.15, 0.42, '#6d5039'),
    ...[[-0.08, 0.28], [0.08, 0.28], [-0.08, -0.28], [0.08, -0.28]].map(([x, z]) => b(0.06, 0.5, 0.07, x, 0.25, z, '#5b4431')),
    b(0.17, 0.26, 0.4, 0.2, 0.68, 0, '#c9b88f'), b(0.17, 0.26, 0.4, -0.2, 0.68, 0, '#c9b88f'), b(0.3, 0.12, 0.36, 0, 0.83, 0, '#a8966f'),
  ])!
}

/** A T-34 tank, sized against a soldier 1 unit tall, facing +z. */
function tank() {
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => colour(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c)
  const hull = new THREE.CylinderGeometry(0.72, 1.06, 0.42, 4).rotateY(Math.PI / 4).scale(1, 1, 1.75).translate(0, 0.72, 0)
  return mergeGeometries([
    colour(hull, '#e9ece6'), box(1.05, 0.4, 3.1, 0, 0.42, 0, '#aab09c'),
    ...[-1, 1].flatMap((s) => [box(0.32, 0.5, 3.4, s * 0.68, 0.3, 0, '#55584e'), ...[-1.2, -0.6, 0, 0.6, 1.2].map((z) => colour(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 10).rotateZ(Math.PI / 2).translate(s * 0.86, 0.27, z), '#8a8f80'))]),
    colour(new THREE.CylinderGeometry(0.42, 0.62, 0.42, 6).scale(1, 1, 1.25).translate(0, 1.13, 0.2), '#f3f5f1'), colour(new THREE.CylinderGeometry(0.055, 0.065, 1.7, 6).rotateX(Math.PI / 2 - 0.05).translate(0, 1.16, 1.6), '#7b8072'),
  ])!
}

/** Woods, snowfall, and troops standing on or marching across real terrain. In metres from `wild.at`. */
export class WildScene {
  readonly scene = new THREE.Scene()
  private trees: THREE.InstancedMesh
  private spots: { x: number; z: number; ll: [number, number]; s: number; a: number }[] = []
  private men: { mesh: THREE.InstancedMesh; spots: { ll: [number, number]; x: number; z: number; y: number }[]; facing: number }[]
  private lines: { mesh: THREE.InstancedMesh; mules?: THREE.InstancedMesh; path: { x: number; z: number; y: number; ll: [number, number] }[]; n: number; pace: number }[]
  private flakes?: THREE.Points
  private next = 0
  private w: Wild

  constructor(w: Wild, xz: ToMetres) {
    this.w = w
    const kx = 111_320 * Math.cos((w.at[1] * Math.PI) / 180), ll = (x: number, z: number): [number, number] => [w.at[0] + x / kx, w.at[1] - z / 111_250]
    const inst = (g: THREE.BufferGeometry, n: number, color = '#ffffff') => { const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, color }), n); m.frustumCulled = false; this.scene.add(m); return m }
    const paths = w.columns.map((c) => new THREE.CatmullRomCurve3(c.path.map((p) => { const [x, z] = xz(p); return new THREE.Vector3(x, 0, z) })).getSpacedPoints(160))
    const open = [...paths.flat(), ...w.groups.map((g) => { const [x, z] = xz(g.at); return new THREE.Vector3(x, 0, z) })]
    const { n, reach, tall } = w.trees
    for (let i = 0; this.spots.length < n && i < n * 4; i++) {
      const a = rnd(i) * Math.PI * 2, r = Math.sqrt(rnd(i + 5000)) * reach, x = Math.cos(a) * r, z = Math.sin(a) * r
      if (Math.sin(x / 310 + 1) + Math.cos(z / 270) + Math.sin((x + z) / 520) < -0.35) continue // leaves clearings
      if (open.some((p, k) => Math.hypot(p.x - x, p.z - z) < (k < paths.length * 161 ? w.tall * 0.9 : w.tall * 5))) continue
      this.spots.push({ x, z, ll: ll(x, z), s: tall * (0.65 + rnd(i + 900) * 0.6), a: rnd(i + 77) * 6 })
    }
    this.trees = inst(w.trees.kind === 'olive' ? olive() : fir(!!w.snow), this.spots.length)
    const figure = soldier()
    this.men = w.groups.map((g) => {
      const [cx, cz] = xz(g.at), f = (g.facing * Math.PI) / 180, spots = Array.from({ length: g.n }, (_, i) => {
        const u = ((i % g.wide) - (g.wide - 1) / 2) * w.tall * 0.75 + (rnd(i) - 0.5) * w.tall * 0.4, v = Math.floor(i / g.wide) * w.tall * 0.9 + (rnd(i + 40) - 0.5) * w.tall * 0.4
        const x = cx + Math.cos(f) * u - Math.sin(f) * v, z = cz + Math.sin(f) * u + Math.cos(f) * v
        return { x, z, y: 0, ll: ll(x, z) }
      })
      return { mesh: inst(figure, g.n, SIDE[g.side].color), spots, facing: g.facing }
    })
    this.lines = w.columns.map((c, i) => ({ n: c.n, pace: c.tanks ? 0.035 : 0.16, mesh: inst(figure, c.n, SIDE[c.side].color), mules: c.tanks ? inst(tank(), c.n) : c.mules ? inst(mule(), Math.ceil(c.n / c.mules)) : undefined, path: paths[i].map((p) => ({ x: p.x, z: p.z, y: 0, ll: ll(p.x, p.z) })) }))
    if (w.snow) {
      const p = new Float32Array(1800 * 3)
      this.flakes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)), new THREE.PointsMaterial({ color: '#ffffff', size: 3.2 * Math.min(2, devicePixelRatio), sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false }))
      this.flakes.frustumCulled = false; this.scene.add(this.flakes)
    }
  }

  dispose() {
    for (const m of [this.trees, ...this.men.map((x) => x.mesh), ...this.lines.flatMap((x) => (x.mules ? [x.mesh, x.mules] : [x.mesh]))]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.dispose() }
    this.flakes?.geometry.dispose(); (this.flakes?.material as THREE.Material | undefined)?.dispose()
  }

  update(t: number, height: (p: [number, number]) => number) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), { tall } = this.w
    const put = (mesh: THREE.InstancedMesh, n: number, x: number, y: number, z: number, s: number, bearing: number) => mesh.setMatrixAt(n, m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, Math.PI - bearing), new THREE.Vector3(s, s, s)))
    if (t > this.next) { // ground heights are read again now and then, as sharper terrain arrives
      this.next = t + 1.5
      this.spots.forEach((s, i) => { const y = height(s.ll); put(this.trees, i, s.x, y - 2, s.z, y > this.w.trees.line || (this.w.trees.kind === 'olive' && y < 6) ? 0.001 : s.s, s.a) })
      this.trees.instanceMatrix.needsUpdate = true
      for (const g of this.men) { g.spots.forEach((s, i) => { s.y = height(s.ll); put(g.mesh, i, s.x, s.y, s.z, tall, (g.facing * Math.PI) / 180) }); g.mesh.instanceMatrix.needsUpdate = true }
      for (const l of this.lines) for (const p of l.path) p.y = height(p.ll)
    }
    for (const l of this.lines) {
      const last = l.path.length - 1
      let mules = 0
      for (let i = 0; i < l.n; i++) {
        const k = (((i + (t * l.pace) % l.n) / l.n) % 1) * last, a = Math.min(last - 1, Math.floor(k)), f = k - a, p = l.path[a], n = l.path[a + 1]
        const edge = Math.min(1, k / 4, (last - k) / 4), x = p.x + (n.x - p.x) * f, z = p.z + (n.z - p.z) * f, y = p.y + (n.y - p.y) * f, bearing = Math.atan2(n.x - p.x, -(n.z - p.z))
        const animal = l.mules && i % Math.round(l.n / l.mules.instanceMatrix.count) === 0 && mules < l.mules.instanceMatrix.count
        const tanks = l.pace < 0.1, bob = Math.abs(Math.sin(t * 3 + i * 1.7)) * tall * 0.04
        if (animal) put(l.mules!, mules++, x, y, z, tall * (tanks ? 1 : 0.85) * edge, bearing)
        put(l.mesh, i, x, y + bob, z, animal ? 0 : tall * edge, bearing)
      }
      l.mesh.instanceMatrix.needsUpdate = true; if (l.mules) { l.mules.count = mules; l.mules.instanceMatrix.needsUpdate = true }
    }
    if (this.flakes) {
      const p = this.flakes.geometry.attributes.position as THREE.BufferAttribute, R = this.w.trees.reach * 1.1, base = height(this.w.at) - 200, H = 1700
      for (let i = 0; i < p.count; i++) p.setXYZ(i, (rnd(i) - 0.5) * 2 * R + Math.sin(t * 0.5 + i) * 25, base + H * (1 - ((t * 0.035 * (0.7 + rnd(i + 11) * 0.6) + rnd(i + 3)) % 1)), (rnd(i + 7) - 0.5) * 2 * R)
      p.needsUpdate = true
    }
  }
}
