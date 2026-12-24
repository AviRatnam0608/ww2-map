import * as THREE from 'three'
import { SIDE, mix } from '../sides'
import type { Air, Flight } from '../story/steps'
import { soldier } from './figures'
import { PLANE, plane, type PlaneKind } from './planes'

export type ToMetres = (p: [number, number]) => [number, number]
const SAMPLES = 500
const rnd = (i: number) => { const r = Math.sin(i * 127.1 + 1.7) * 43758.5453; return r - Math.floor(r) }
const smooth = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }

let glowMap: THREE.CanvasTexture | undefined
function glowTexture() {
  if (glowMap) return glowMap
  const c = document.createElement('canvas'); c.width = c.height = 64
  const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r; g.fillRect(0, 0, 64, 64)
  return (glowMap = new THREE.CanvasTexture(c))
}

interface Squadron { f: Flight; size: number; line: THREE.Vector3[]; mesh: THREE.InstancedMesh }
const shapes: Partial<Record<PlaneKind, THREE.BufferGeometry>> = {}

/** Aircraft flying set paths, with vapour trails, fires, searchlights and bursting shells. In metres from `air.at`. */
export class AirScene {
  readonly scene = new THREE.Scene()
  private squads: Squadron[]
  private puffs: THREE.InstancedMesh
  private soot: THREE.InstancedMesh
  private flames: THREE.InstancedMesh
  private glows: THREE.InstancedMesh
  private beams: THREE.InstancedMesh
  private jumpers?: { canopy: THREE.InstancedMesh; man: THREE.InstancedMesh; spots: { x: number; z: number; ll: [number, number] }[] }
  private m = new THREE.Matrix4()
  private none = new THREE.Quaternion()
  private air: Air
  private xz: ToMetres

  /** enlarge(px) gives the size in metres of something that many pixels long at the step's own zoom. */
  constructor(air: Air, xz: ToMetres, enlarge: (px: number) => number) {
    this.air = air; this.xz = xz
    const dim = air.night ? 0.42 : 1
    this.scene.add(new THREE.HemisphereLight('#f4f8ff', '#cfc4ae', 2.7 * dim))
    const sun = new THREE.DirectionalLight('#fff0d6', 2.5 * dim); sun.position.set(-0.8, 1.1, 0.75); this.scene.add(sun)
    const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number) => { const x = new THREE.InstancedMesh(g, m, Math.max(1, n)); x.frustumCulled = false; this.scene.add(x); return x }
    this.squads = (air.flights ?? []).map((f) => {
      const size = f.px ? Math.max(PLANE[f.kind], enlarge(f.px)) : PLANE[f.kind] * (f.scale ?? 1)
      const pts = f.path.map(([lo, la, h]) => { const [x, z] = xz([lo, la]); return new THREE.Vector3(x, h, z) })
      const line = new THREE.CatmullRomCurve3(pts, !!f.loop, 'centripetal').getSpacedPoints(SAMPLES)
      const mesh = inst((shapes[f.kind] ??= plane(f.kind)), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, color: f.px ? SIDE[f.side].deep : mix('#ffffff', SIDE[f.side].color, 0.8) }), f.count)
      return { f, size, line, mesh }
    })
    const puff = new THREE.IcosahedronGeometry(1, 1), night = !!air.night
    this.puffs = inst(puff, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }), 1500)
    this.soot = inst(puff, new THREE.MeshLambertMaterial({ color: night ? '#83706a' : '#4f4a46', transparent: true, opacity: night ? 0.3 : 0.5, depthWrite: false }), 1200)
    this.flames = inst(new THREE.ConeGeometry(1, 3.4, 6).translate(0, 1.5, 0), new THREE.MeshBasicMaterial({ color: '#ff9a3c' }), 900)
    this.glows = inst(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff7a24', map: glowTexture(), transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }), 200)
    this.beams = inst(new THREE.ConeGeometry(0.035, 1, 20, 1, true).rotateX(Math.PI).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: '#cfdcff', transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }), air.lights?.length ?? 0)
    if (air.drop) {
      const { at, reach, n, side } = air.drop, [cx, cz] = xz(at), kx = 111_320 * Math.cos((at[1] * Math.PI) / 180)
      const canopy = new THREE.SphereGeometry(0.5, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2.3).scale(1, 0.8, 1)
      this.jumpers = {
        canopy: inst(canopy, new THREE.MeshLambertMaterial({ color: '#f3ecda', flatShading: true, side: THREE.DoubleSide }), n),
        man: inst(soldier(), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, color: SIDE[side].color }), n),
        spots: Array.from({ length: n }, (_, i) => {
          const a = rnd(i + 3) * Math.PI * 2, r = Math.sqrt(rnd(i + 60)) * reach, x = Math.cos(a) * r, z = Math.sin(a) * r
          return { x: cx + x, z: cz + z, ll: [at[0] + x / kx, at[1] - z / 111_250] }
        }),
      }
    }
    this.glows.renderOrder = 1; this.beams.renderOrder = 3
  }

  dispose() {
    for (const { mesh } of this.squads) { (mesh.material as THREE.Material).dispose(); mesh.dispose() }
    for (const x of [this.puffs, this.soot, this.flames, this.glows, this.beams, ...(this.jumpers ? [this.jumpers.canopy, this.jumpers.man] : [])]) { x.geometry.dispose(); (x.material as THREE.Material).dispose(); x.dispose() }
  }

  update(t: number, height: (p: [number, number]) => number) {
    let puffs = 0, soot = 0, flames = 0, glows = 0
    const put = (mesh: THREE.InstancedMesh, n: number, p: THREE.Vector3, sx: number, sy = sx, sz = sx, q = this.none) => { if (n < mesh.instanceMatrix.count) mesh.setMatrixAt(n, this.m.compose(p, q, new THREE.Vector3(sx, sy, sz))) }
    const up = new THREE.Vector3(0, 1, 0), basis = new THREE.Matrix4()

    for (const { f, size, line, mesh } of this.squads) {
      const on = (k: number, out = new THREE.Vector3()) => {
        const s = (f.loop ? ((k % 1) + 1) % 1 : Math.min(1, Math.max(0, k))) * SAMPLES, i = Math.min(SAMPLES - 1, Math.floor(s))
        return out.copy(line[i]).lerp(line[i + 1], s - i)
      }
      const pace = t / f.period + (f.phase ?? 0), gap = (f.gap ?? 1.6) * size
      const heading = (k: number) => { const a = on(k - 0.004), b = on(k + 0.004); return Math.atan2(b.x - a.x, b.z - a.z) }
      for (let i = 0; i < f.count; i++) {
        const rank = Math.ceil(i / 2), flank = i % 2 ? 1 : -1
        const k0 = f.loop ? pace : pace % 1, ahead = f.trail ? 0 : (rank * gap) / this.long(line)
        const k = k0 - (f.trail ? (i * gap) / this.long(line) : 0)
        const p = on(k), fwd = on(k + 0.006).sub(on(k - 0.006)).normalize()
        if (!fwd.lengthSq()) fwd.set(0, 0, 1)
        const right = new THREE.Vector3().crossVectors(up, fwd).normalize()
        if (!f.trail) p.addScaledVector(right, flank * rank * gap * 0.9).addScaledVector(fwd, -ahead * this.long(line) * 0.8)
        let turn = heading(k + 0.012) - heading(k - 0.012); turn = Math.atan2(Math.sin(turn), Math.cos(turn))
        const bank = THREE.MathUtils.clamp(-turn * (f.bank ?? 2.2), -1.25, 1.25) + Math.sin(t * 0.8 + i * 2) * 0.03
        const y = new THREE.Vector3().crossVectors(fwd, right)
        const q = new THREE.Quaternion().setFromRotationMatrix(basis.makeBasis(right, y, fwd)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), bank))
        const show = f.loop ? 1 : smooth(k0 / 0.06) * smooth((1 - k0) / 0.06) // passes fade in and out at their ends
        put(mesh, i, p, size * show, size * show, size * show, q)
        if (f.vapour) for (let j = 1; j < 26; j++) {
          const w = on(k - j * 0.0055); if (!f.trail) w.addScaledVector(right, flank * rank * gap * 0.9).addScaledVector(fwd, -ahead * this.long(line) * 0.8)
          put(this.puffs, puffs++, w, size * 0.045 * (1 + j * 0.05) * (1 - j / 26) * show)
        }
        if (f.burning && i === 0) for (let j = 0; j < 34; j++) {
          const w = on(k - 0.004 - j * 0.0085); w.x += (rnd(j) - 0.5) * size * 0.012 * j; w.y += j * size * 0.012 + (rnd(j + 50) - 0.5) * size * 0.012 * j
          put(this.soot, soot++, w, size * (0.05 + j * 0.0065) * Math.min(1, (34 - j) / 14) * show); if (j < 3) put(this.flames, flames++, w, size * 0.05 * show)
        }
        if (f.firing && (t * 1.1 + i * 0.37) % 1 < 0.3) for (let j = 0; j < 5; j++) {
          const w = p.clone().addScaledVector(fwd, size * (1 + ((t * 9 + j * 0.8) % 4))); put(this.flames, flames++, w, size * 0.012, size * 0.1, size * 0.012, new THREE.Quaternion().setFromUnitVectors(up, fwd))
        }
      }
      mesh.instanceMatrix.needsUpdate = true
    }

    for (const [n, [lo, la, r]] of (this.air.fires ?? []).entries()) {
      const [x, z] = this.xz([lo, la]), y = height([lo, la])
      put(this.glows, glows++, new THREE.Vector3(x, y + r * 0.5, z), r * (4.4 + Math.sin(t * 3 + n) * 0.25))
      for (let i = 0; i < 9; i++) {
        const k = 0.65 + 0.5 * Math.abs(Math.sin(t * 4.5 + i * 1.9 + n)); put(this.flames, flames++, new THREE.Vector3(x + (rnd(i + n * 20) - 0.5) * r * 1.7, y, z + (rnd(i + n * 20 + 7) - 0.5) * r * 1.7), r * 0.17 * k, r * 0.24 * k, r * 0.17 * k)
      }
      for (let i = 0; i < 44; i++) {
        const life = (t * 0.03 + rnd(i + n * 31)) % 1
        put(this.soot, soot++, new THREE.Vector3(x + (rnd(i + n) - 0.5) * r + life * r * 2.8, y + r * 0.6 + life * r * 5.5, z + (rnd(i + n + 4) - 0.5) * r - life * r), r * (0.35 + life * 1.05) * Math.min(1, (1 - life) * 2.2, life * 8))
      }
    }
    for (const [n, [lo, la, long]] of (this.air.lights ?? []).entries()) {
      const [x, z] = this.xz([lo, la]), a = Math.sin(t * 0.16 + n * 2.1) * 0.42, b = Math.cos(t * 0.13 + n * 1.3) * 0.36
      put(this.beams, n, new THREE.Vector3(x, height([lo, la]), z), long, long, long, new THREE.Quaternion().setFromEuler(new THREE.Euler(a, 0, b)))
    }
    if (this.jumpers) {
      const { high, size, period } = this.air.drop!, { canopy, man, spots } = this.jumpers
      spots.forEach(({ x, z, ll }, i) => { // each floats down, stands a while with the parachute gone, then jumps again
        const life = ((t / period + rnd(i + 9)) % 1) / 0.8, land = Math.max(0, height(ll)), up = Math.max(0, 1 - life) * (high - land), sway = Math.sin(t * 1.1 + i) * size * 0.12 * Math.min(1, up / size)
        const p = new THREE.Vector3(x + sway, land + up, z), open = smooth(life / 0.06) * (life > 1 ? 0 : 1), gone = smooth(life / 0.04) * smooth((1.25 - life) / 0.05)
        put(man, i, p, size * 0.62 * gone); put(canopy, i, new THREE.Vector3(p.x, p.y + size * 0.95, p.z), size * open)
      })
      canopy.instanceMatrix.needsUpdate = man.instanceMatrix.needsUpdate = true
    }
    if (this.air.flak) {
      const { at, reach, low, high, n, size } = this.air.flak, [cx, cz] = this.xz(at)
      for (let i = 0; i < n; i++) {
        const beat = t * 0.4 + rnd(i) * 7, life = beat % 1, seed = i * 13 + Math.floor(beat) * 7
        const p = new THREE.Vector3(cx + (rnd(seed) - 0.5) * 2 * reach, low + rnd(seed + 1) * (high - low), cz + (rnd(seed + 2) - 0.5) * 2 * reach)
        if (life < 0.1) { put(this.flames, flames++, p, size * 0.5); put(this.glows, glows++, p, size * 5) } else put(this.soot, soot++, p, size * (0.6 + life) * (1 - life))
      }
    }
    for (const [mesh, n] of [[this.puffs, puffs], [this.soot, soot], [this.flames, flames], [this.glows, glows], [this.beams, this.air.lights?.length ?? 0]] as const) {
      mesh.count = Math.min(n, mesh.instanceMatrix.count); mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true
    }
  }

  private lengths = new Map<THREE.Vector3[], number>()
  private long(line: THREE.Vector3[]) {
    let d = this.lengths.get(line)
    if (d === undefined) { d = line.reduce((s, p, i) => (i ? s + p.distanceTo(line[i - 1]) : 0), 0); this.lengths.set(line, d) }
    return d
  }
}
