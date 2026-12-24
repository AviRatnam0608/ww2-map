import * as THREE from 'three'
import { SIDE } from '../sides'
import type { Beach } from '../story/steps'
import { soldier } from './figures'
import { ship, wake } from './ships'

const MAN = 11, BOAT = 38 // metres; both enlarged so they can be seen beside the true-size ships
const GAP = 8.5, BACK = -100, WADE = 46 // spacing in a queue, and how far it runs from the back of the beach into the water
const SEATS = 8
const EDGE = 118 // width of the sand at low tide
/** Height of the sand above the sea. */
const ground = (v: number) => Math.max(0, -v / EDGE) * 6
const smooth = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }
const rnd = (i: number) => { const r = Math.sin(i * 127.1 + 3.3) * 43758.5453; return r - Math.floor(r) }

/**
 * Soldiers queuing off a beach while small boats shuttle them to the ships.
 * Positions are metres from a point on the shoreline: u along the beach, v out to sea.
 */
export class BeachScene {
  readonly scene = new THREE.Scene()
  private men: THREE.InstancedMesh
  private boats: THREE.InstancedMesh
  private foam: THREE.InstancedMesh
  private flat: THREE.Mesh[] = []
  private inland: [number, number, number][] = []
  private m = new THREE.Matrix4()
  private turn = new THREE.Quaternion()
  private up = new THREE.Vector3(0, 1, 0)
  private b: Beach
  private ships: [number, number][]

  /** ships: where the boats unload, as (u, v) */
  constructor(b: Beach, ships: [number, number][]) {
    this.b = b; this.ships = ships
    // men waiting in loose groups on the sand, between the queues
    b.queues.forEach((q, i) => {
      for (let k = 0; k < 34; k++) this.inland.push([q + 48 + (k % 7) * 10 + (rnd(k + i * 50) - 0.5) * 6, -34 - Math.floor(k / 7) * 11 + (rnd(k + i * 50 + 9) - 0.5) * 6, rnd(k + i * 9) * 0.8 - 0.4])
    })
    const perQueue = Math.floor((WADE - BACK) / GAP) * 2, fleet = b.queues.length * 2
    const solid = (g: THREE.BufferGeometry, color: string, n: number) => new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, color }), n)
    this.men = solid(soldier(), SIDE.allied.color, this.inland.length + perQueue * b.queues.length + fleet * SEATS)
    this.boats = solid(ship('boat'), '#d8cbb2', fleet)
    this.foam = new THREE.InstancedMesh(wake(), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }), fleet)
    // the sea hides what is under water but is not painted itself; then dry sand, wet sand and a line of foam
    const strip = (from: (u: number) => number, to: (u: number) => number, height: (v: number) => number, mat: THREE.Material, order: number) => {
      const pts: number[] = [], idx: number[] = [], N = 400
      for (let i = 0; i <= N; i++) { const u = -1500 + (i / N) * 3000; for (const v of [from(u), to(u)]) { const p = this.at(u, v, height(v)); pts.push(p.x, p.y, p.z) } if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) }
      const mesh = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)).setIndex(idx), mat)
      mesh.renderOrder = order; mesh.frustumCulled = false; this.flat.push(mesh); this.scene.add(mesh)
    }
    const wave = (u: number) => Math.sin(u / 47) * 5 + Math.sin(u / 19 + 1) * 2.5, taper = (u: number) => smooth((1500 - Math.abs(u)) / 500)
    const paint = (color: string, order: number, more = {}) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -order, polygonOffsetUnits: -order, ...more })
    const back = (u: number) => -EDGE - Math.sin(u / 60) * 5
    strip(() => -40, () => 2500, () => -0.1, paint('#000000', 0, { colorWrite: false }), -4)
    strip(back, (u) => back(u) + (EDGE + 5 + wave(u) - Math.sin(u / 60) * -5) * taper(u), ground, paint('#e6d3a3', 1), -3)
    strip((u) => back(u) + (EDGE - 16 + wave(u + 30)) * taper(u), (u) => back(u) + (EDGE + 5 + wave(u)) * taper(u), ground, paint('#cdb888', 2), -2)
    strip((u) => back(u) + (EDGE + 5 + wave(u)) * taper(u), (u) => back(u) + (EDGE + 9 + wave(u)) * taper(u), () => 0.1, paint('#ffffff', 3, { transparent: true, opacity: 0.75 }), -1)
    for (const x of [this.men, this.boats, this.foam]) { x.frustumCulled = false; this.scene.add(x) }
  }

  private at(u: number, v: number, y: number) {
    const sea = (this.b.sea * Math.PI) / 180, along = sea - Math.PI / 2
    return new THREE.Vector3(Math.sin(along) * u + Math.sin(sea) * v, y, -Math.cos(along) * u - Math.cos(sea) * v)
  }

  dispose() {
    for (const x of [this.men, this.boats, this.foam, ...this.flat]) { x.geometry.dispose(); (x.material as THREE.Material).dispose(); if (x instanceof THREE.InstancedMesh) x.dispose() }
  }

  update(t: number) {
    const sea = (this.b.sea * Math.PI) / 180, along = sea - Math.PI / 2
    const put = (mesh: THREE.InstancedMesh, n: number, p: THREE.Vector3, size: number, bearing: number) =>
      mesh.setMatrixAt(n, this.m.compose(p, this.turn.setFromAxisAngle(this.up, Math.PI - bearing), new THREE.Vector3(size, size, size)))
    let n = 0
    for (const [u, v, a] of this.inland) put(this.men, n++, this.at(u, v, ground(v)), MAN, sea + a)

    // the queues shuffle forward: a man fades in at the back as another is picked up at the front
    const long = Math.floor((WADE - BACK) / GAP) * GAP
    this.b.queues.forEach((q, j) => {
      for (let i = 0; i < long / GAP; i++) for (const file of [-1, 1]) {
        const s = (i * GAP + t * 1.6 + j * 3) % long, v = BACK + s
        const u = q + Math.sin(v / 34 + j) * 9 + file * 3.6 + (rnd(i * 2 + file + j * 40) - 0.5) * 2
        const y = v < 0 ? ground(v) : -MAN * 0.62 * smooth(v / WADE) // deeper the further they wade
        put(this.men, n++, this.at(u, v, y), MAN * Math.min(1, s / GAP, (long - s) / GAP), sea)
      }
    })

    // each boat: load at the queue, run out full, unload at the ship, come back empty
    let k = 0
    this.b.queues.forEach((q, j) => {
      for (const half of [0, 0.5]) {
        const [su, sv] = this.ships[j % this.ships.length], start: [number, number] = [q + (half ? 16 : -12), WADE + 24], end: [number, number] = [su + (half ? 32 : -32), sv - 26]
        const phase = (t / (34 + j * 2.3) + half + rnd(j + 5) * 0.4) % 1
        const out = phase < 0.5, run = out ? smooth((phase - 0.12) / 0.34) : 1 - smooth((phase - 0.6) / 0.38)
        const bow = Math.sin(run * Math.PI) * (out ? 22 : -22) // keeps boats going out clear of those coming in
        const u = start[0] + (end[0] - start[0]) * run + bow, v = start[1] + (end[1] - start[1]) * run
        const course = along + Math.PI / 2 - Math.atan2(end[1] - start[1], end[0] - start[0])
        const swing = out ? smooth(phase / 0.12) : 1 - smooth((phase - 0.5) / 0.1) // turns round while stopped
        const heading = course + Math.PI * (1 - swing), moving = out ? phase > 0.13 && phase < 0.45 : phase > 0.61 && phase < 0.97
        const p = this.at(u, v, Math.sin(t * 1.3 + k * 2) * 0.5)
        put(this.boats, k, p, BOAT, heading)
        put(this.foam, k, p.clone().setY(0.5), moving ? BOAT : 0, heading)
        const aboard = out ? Math.ceil(smooth(phase / 0.12) * SEATS) : Math.floor((1 - smooth((phase - 0.5) / 0.1)) * SEATS)
        for (let i = 0; i < SEATS; i++) {
          const side = (i % 2 ? 1 : -1) * BOAT * 0.055, fore = BOAT * (0.3 - Math.floor(i / 2) * 0.19)
          const seat = p.clone().add(new THREE.Vector3(Math.sin(heading) * fore + Math.cos(heading) * side, BOAT * 0.05, -Math.cos(heading) * fore + Math.sin(heading) * side))
          put(this.men, n++, seat, i < aboard ? MAN * 0.8 : 0, heading)
        }
        k++
      }
    })
    this.men.count = n
    for (const x of [this.men, this.boats, this.foam]) x.instanceMatrix.needsUpdate = true
  }
}
