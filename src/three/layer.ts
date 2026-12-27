import * as maplibregl from 'maplibre-gl'
import type { CustomLayerInterface, Map } from 'maplibre-gl'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { SIDE, mix, type Side } from '../sides'
import type { Air, Army, Beach, Fleet, Step, Vessel, Wild } from '../story/steps'
import { AirScene } from './air'
import { BeachScene } from './beach'
import { soldier } from './figures'
import { MODELS, type Landmark } from './models'
import { SHIP, ship, wake, type ShipKind } from './ships'
import { WildScene } from './wild'

export const CASTLE: [number, number] = [21.0149, 52.2479]
export const MEN_PER_FIGURE = 10_000
const ANCHOR: [number, number] = [20, 52] // figures are placed relative to this, to keep numbers small
const TINT: Record<string, number> = { wall: 0.22, roof: 0.88, detail: 0.06 }
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

interface Hull { v: Vessel; size: number; body: THREE.Mesh; foam?: THREE.Mesh }
interface Block { army: Army; mesh: THREE.InstancedMesh; spots: [number, number][]; size: number; target: number }

export class AtlasLayer implements CustomLayerInterface {
  id = 'models'; type = 'custom' as const; renderingMode = '3d' as const
  private map!: Map
  private renderer!: THREE.WebGLRenderer
  private camera = new THREE.Camera()
  private town = new THREE.Scene()
  private field = new THREE.Scene()
  private models: Record<string, THREE.Object3D> = {}
  private smoke!: THREE.InstancedMesh
  private flames!: THREE.InstancedMesh
  private blocks: Block[] = []
  private figure = soldier()
  private castle: Step['castle'] = 'intact'
  private side: Side = 'allied'
  private last = 0
  private sea = new THREE.Scene()
  private marks = Object.values(MODELS).map((m): { m: Landmark; side: Side; scene: THREE.Scene; mesh?: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial> } => ({ m, side: 'neutral', scene: new THREE.Scene() }))
  private fleet?: Fleet
  private hulls: Hull[] = []
  private shapes: Partial<Record<ShipKind, THREE.BufferGeometry>> = {}
  private foamShape = wake()
  private fumes!: THREE.InstancedMesh
  private fire!: THREE.InstancedMesh
  private tracks!: THREE.InstancedMesh

  onAdd(map: Map, gl: WebGLRenderingContext | WebGL2RenderingContext) {
    this.map = map
    this.renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl as WebGL2RenderingContext, antialias: true })
    this.renderer.autoClear = false
    for (const s of [this.town, this.field, this.sea, ...this.marks.map((k) => k.scene)]) this.light(s)
    this.dark.frustumCulled = false; this.veil.add(this.dark)
    const puff = new THREE.IcosahedronGeometry(1, 1)
    this.smoke = new THREE.InstancedMesh(puff, new THREE.MeshLambertMaterial({ color: '#6d665f', transparent: true, opacity: 0.55, depthWrite: false }), 60)
    this.flames = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 3.4, 6), new THREE.MeshBasicMaterial({ color: '#ff8a2b' }), 26)
    this.fumes = new THREE.InstancedMesh(puff, new THREE.MeshLambertMaterial({ color: '#5f5a55', transparent: true, opacity: 0.5, depthWrite: false }), 200)
    this.fire = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 3.4, 6), new THREE.MeshBasicMaterial({ color: '#ff8a2b' }), 80)
    this.tracks = new THREE.InstancedMesh(puff, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false }), 160)
    for (const m of [this.fumes, this.fire, this.tracks]) { m.frustumCulled = false; m.visible = false; this.sea.add(m) }
    for (const m of [this.smoke, this.flames]) { m.frustumCulled = false; m.visible = false; this.town.add(m) }
  }

  private light(s: THREE.Scene) {
    s.add(new THREE.HemisphereLight('#f4f8ff', '#cfc4ae', 2.7))
    const sun = new THREE.DirectionalLight('#fff0d6', 2.5)
    sun.position.set(-0.8, 1.1, 0.75); s.add(sun)
  }

  /** Put a step's ships on the water, or clear them away. Enlarged ships get their size from the step's own zoom, then keep it on the map. */
  sail(fleet: Fleet | undefined, zoom: number) {
    if (!this.map) return // not on the map yet
    for (const h of this.hulls) for (const m of [h.body, h.foam]) if (m) { this.sea.remove(m); (m.material as THREE.Material).dispose() }
    this.fleet = fleet
    const wide = THREE.MathUtils.clamp(this.map.getContainer().clientWidth / 1000, 0.6, 1)
    this.hulls = (fleet?.ships ?? []).map((v) => {
      const metres = 1 / (512 * 2 ** zoom * maplibregl.MercatorCoordinate.fromLngLat(v.at).meterInMercatorCoordinateUnits()) // per screen pixel
      const size = Math.max(SHIP[v.kind].length, (v.px ?? 0) * wide * metres)
      const body = new THREE.Mesh((this.shapes[v.kind] ??= ship(v.kind)), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, color: new THREE.Color(mix('#ffffff', SIDE[v.side].color, 0.8)).multiplyScalar(0.62) }))
      const foam = v.moving ? new THREE.Mesh(this.foamShape, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false })) : undefined
      for (const m of [body, foam]) if (m) { m.frustumCulled = false; this.sea.add(m) }
      return { v, size, body, foam }
    })
    this.map.triggerRepaint()
  }

  private shore?: { b: Beach; view: BeachScene }
  /** Set out the beach of a step that has one. Call after sail(), which places the ships its boats go to. */
  land(b: Beach | undefined, fleet: Fleet | undefined) {
    if (this.shore?.b === b) return
    this.shore?.view.dispose(); this.shore = undefined
    if (!b) return
    const sea = (b.sea * Math.PI) / 180, [cos, sin] = [Math.cos(sea), Math.sin(sea)]
    const ships = b.ships.map((i): [number, number] => { const [x, z] = this.metres(b.shore, fleet!.ships[i].at); return [-cos * x - sin * z, sin * x - cos * z] })
    const view = new BeachScene(b, ships)
    this.light(view.scene); this.shore = { b, view }
  }
  /** Metres east and south of a point. */
  private metres(from: [number, number], to: [number, number]): [number, number] {
    const o = maplibregl.MercatorCoordinate.fromLngLat(from), c = maplibregl.MercatorCoordinate.fromLngLat(to), s = o.meterInMercatorCoordinateUnits()
    return [(c.x - o.x) / s, (c.y - o.y) / s]
  }
  /** The beach brings its own flat sea and sand, so it is drawn over the terrain, which is bumpy there. */
  private drawBeach(matrix: THREE.Matrix4) {
    const { b, view } = this.shore!
    view.update(calm ? 9 : performance.now() / 1000)
    this.place(b.shore, 0, matrix)
    this.renderer.clearDepth()
    this.renderer.render(view.scene, this.camera)
    return !calm
  }

  /** Smoke, fire, gun flashes and torpedo tracks, all placed in ship lengths. Returns true while anything moves. */
  private drawFleet(matrix: THREE.Matrix4, height: (p: [number, number]) => number) {
    const f = this.fleet!, t = calm ? 3 : performance.now() / 1000, o = maplibregl.MercatorCoordinate.fromLngLat(f.anchor), s = o.meterInMercatorCoordinateUnits()
    const y0 = height(f.anchor), up = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4(), q = new THREE.Quaternion(), still = new THREE.Quaternion()
    const rnd = (i: number) => { const r = Math.sin(i * 127.1) * 43758.5453; return r - Math.floor(r) }
    let puffs = 0, flares = 0, dots = 0
    const put = (mesh: THREE.InstancedMesh, n: number, p: THREE.Vector3, sx: number, sy = sx, sz = sx, turn = still) => mesh.setMatrixAt(n, m.compose(p, turn, new THREE.Vector3(sx, sy, sz)))
    for (const { v, size, body, foam } of this.hulls) {
      const c = maplibregl.MercatorCoordinate.fromLngLat(v.at)
      const base = new THREE.Vector3((c.x - o.x) / s, height(v.at), (c.y - o.y) / s)
      q.setFromAxisAngle(up, Math.PI - (v.heading * Math.PI) / 180)
      const spot = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).multiplyScalar(size).applyQuaternion(q).add(base)
      body.position.copy(base); body.scale.setScalar(size)
      body.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(v.sinking ? -0.035 : 0, 0, v.sinking ? 0.2 : v.moving ? Math.sin(t * 0.9 + v.heading) * 0.03 : 0)))
      if (v.sinking) body.position.y -= size * 0.012
      if (foam) { foam.position.copy(base); foam.position.y += size * 0.002; foam.scale.setScalar(size); foam.quaternion.copy(q) }
      if (v.burning) {
        for (let i = 0; i < 56; i++) {
          const life = (t * 0.06 + rnd(i + 1)) % 1, r = size * (0.03 + life * 0.085) * Math.min(1, (1 - life) * 2.4)
          const p = spot((rnd(i + 9) - 0.5) * 0.05, 0.08, (rnd(i + 5) - 0.5) * (v.sinking ? 0.5 : 0.35))
          p.x += size * life * 0.28; p.y += size * life * 0.62; put(this.fumes, puffs++, p, r)
        }
        for (let i = 0; i < 12; i++) { const k = 0.7 + 0.5 * Math.abs(Math.sin(t * 5 + i * 1.9)); put(this.fire, flares++, spot((rnd(i) - 0.5) * 0.06, 0.07, (rnd(i + 3) - 0.5) * 0.45), size * 0.013 * k) }
      }
      if (v.firing !== undefined) for (const z of SHIP[v.kind].turrets) {
        const beat = (t * 0.33 + rnd(v.heading + z * 10)) % 1, k = Math.max(0, 1 - beat * 7) // a short flash every few seconds
        const a = (v.firing * Math.PI) / 180, p = spot(0, 0.085, z); p.x += Math.sin(a) * size * 0.09; p.z -= Math.cos(a) * size * 0.09
        if (k > 0) put(this.fire, flares++, p, size * 0.02 * k)
        const drift = Math.min(1, beat * 1.6); if (drift < 1) { p.x += Math.sin(a) * size * drift * 0.1; p.z -= Math.cos(a) * size * drift * 0.1; put(this.fumes, puffs++, p, size * (0.012 + drift * 0.03) * (1 - drift)) }
      }
    }
    for (const { from, to } of f.torpedoes ?? []) {
      const [a, b] = [from, to].map((p) => { const c = maplibregl.MercatorCoordinate.fromLngLat(p); return new THREE.Vector3((c.x - o.x) / s, y0 + 0.6, (c.y - o.y) / s) })
      const run = calm ? 1 : Math.min(1, ((t * 0.12) % 1) * 1.35), n = 46
      for (let i = 0; i < n; i++) { const k = i / n; if (k <= run) put(this.tracks, dots++, a.clone().lerp(b, k), 3.4 * (0.45 + 0.55 * (k / Math.max(run, 0.01))), 0.4, 3.4) }
    }
    for (const [mesh, n] of [[this.fumes, puffs], [this.fire, flares], [this.tracks, dots]] as const) { mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true }
    this.place(f.anchor, 0, matrix)
    this.renderer.render(this.sea, this.camera)
    return !calm
  }

  /** Landmark files load only when the reader gets near them. */
  private loading?: Promise<void>
  load() {
    return (this.loading ??= (async () => {
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
      await Promise.all(['castle_intact', 'castle_burned', 'old_town'].map(async (n) => {
        const o = (await loader.loadAsync(`models/${n}.glb`)).scene
        o.traverse((c) => {
          if (!(c instanceof THREE.Mesh)) return
          const name = (c.material as THREE.Material).name
          c.material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, name })
          c.frustumCulled = false
        })
        this.models[n] = o; this.town.add(o)
      }))
      this.dress(this.castle, this.side)
    })())
  }

  /** Set the castle's condition and tint everything by who holds the city. */
  dress(castle: Step['castle'], side: Side) {
    this.castle = castle; this.side = side
    for (const [n, o] of Object.entries(this.models)) {
      o.visible = n === 'old_town' || (n === 'castle_burned') === (castle === 'burned')
      o.traverse((c) => {
        if (!(c instanceof THREE.Mesh)) return
        const m = c.material as THREE.MeshLambertMaterial
        m.color.set(side === 'neutral' ? '#ffffff' : mix('#ffffff', SIDE[side].color, TINT[m.name] ?? 0.2)).multiplyScalar(1.15)
      })
    }
    this.smoke.visible = this.flames.visible = castle === 'burning'
    this.map.triggerRepaint()
  }

  /** Colour each landmark by who holds the ground it stands on. */
  tintMarks(holder: (at: [number, number]) => Side) {
    for (const k of this.marks) { k.side = holder(k.m.at); this.tintMark(k) }
  }
  private tintMark(k: (typeof this.marks)[number]) {
    k.mesh?.material.color.set(k.side === 'neutral' ? '#ffffff' : mix('#ffffff', SIDE[k.side].color, k.m.tint)).multiplyScalar(1.25)
  }

  private sky?: { spec: Air; view: AirScene; reach: number; wide: boolean }
  /** Send up a step's aircraft, or clear them away. Enlarged ones get their size from the step's own zoom. */
  fly(spec: Air | undefined, zoom: number) {
    if (!this.map) return
    this.gloom = spec?.night ?? 0
    if (this.sky?.spec === spec) return
    this.sky?.view.dispose(); this.sky = undefined
    if (spec) {
      const wide = THREE.MathUtils.clamp(this.map.getContainer().clientWidth / 1000, 0.6, 1)
      const metres = 1 / (512 * 2 ** zoom * maplibregl.MercatorCoordinate.fromLngLat(spec.at).meterInMercatorCoordinateUnits())
      this.sky = { spec, view: new AirScene(spec, (p) => this.metres(spec.at, p), (px) => px * wide * metres), reach: Math.max(0.5, 900 / 2 ** zoom), wide: zoom < 9.5 }
    }
    this.map.triggerRepaint()
  }

  private woods?: { spec: Wild; view: WildScene }
  /** Plant the woods and troops of a nature scene, or clear them away. */
  grow(spec: Wild | undefined) {
    if (this.woods?.spec === spec) return
    this.woods?.view.dispose(); this.woods = undefined
    if (!spec) return
    const view = new WildScene(spec, (p) => this.metres(spec.at, p))
    this.light(view.scene); this.woods = { spec, view }
  }

  // Night is a dark sheet laid over the finished picture, before anything that glows is drawn.
  private gloom = 0
  private veil = new THREE.Scene()
  private dark = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { k: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform float k; void main() { gl_FragColor = vec4(.035, .06, .15, k); }',
  }))

  muster(armies: Army[]) {
    for (const b of this.blocks) b.target = 0
    for (const army of armies) {
      const n = Math.max(1, Math.round(army.men / MEN_PER_FIGURE)), cols = Math.ceil(Math.sqrt(n * 1.7)), rows = Math.ceil(n / cols)
      const mesh = new THREE.InstancedMesh(this.figure, new THREE.MeshLambertMaterial({ vertexColors: true, color: SIDE[army.side].color }), n)
      mesh.frustumCulled = false
      const spots = Array.from({ length: n }, (_, i): [number, number] => {
        const r = Math.floor(i / cols), inRow = r === rows - 1 ? n - r * cols : cols
        return [(i % cols) - (inRow - 1) / 2, (rows - 1) / 2 - r]
      })
      this.blocks.push({ army, mesh, spots, size: calm ? 1 : 0, target: 1 }); this.field.add(mesh)
    }
    this.map.triggerRepaint()
  }

  /** Skip the fleet (and its constant redrawing) when it is far off screen or too small to see. */
  private near(zoom: number) {
    const c = this.map.getCenter()
    return this.hulls.some(({ v, size }) => {
      const reach = 1500 / 2 ** zoom + size / 60_000 // degrees: what the screen shows, plus the ship and its smoke
      return (zoom > 11 || v.px) && Math.abs(c.lng - v.at[0]) < reach && Math.abs(c.lat - v.at[1]) < reach
    })
  }

  private within(at: [number, number], reach = 0.4) {
    const c = this.map.getCenter()
    return Math.hypot(c.lng - at[0], c.lat - at[1]) < reach
  }

  private place(origin: [number, number], alt: number, matrix: THREE.Matrix4) {
    const c = maplibregl.MercatorCoordinate.fromLngLat(origin, alt), s = c.meterInMercatorCoordinateUnits()
    const model = new THREE.Matrix4().makeTranslation(c.x, c.y, c.z).scale(new THREE.Vector3(s, -s, s)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))
    this.camera.projectionMatrix = matrix.clone().multiply(model)
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert()
  }

  private burn(t: number) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), rnd = (i: number) => (Math.sin(i * 127.1) * 43758.5453) % 1
    for (let i = 0; i < 60; i++) {
      const life = (t * 0.07 + Math.abs(rnd(i))) % 1, src = i % 3
      const [x, y, z] = src === 0 ? [-48, 46, 17] : src === 1 ? [-48, 24, 34] : [-50, 24, -8]
      const grow = 4 + life * 16, r = grow * Math.min(1, (1 - life) * 2.4)
      m.compose(new THREE.Vector3(x + rnd(i + 9) * 7 + life * 48, y + life * 78, z + rnd(i + 5) * 7 - life * 20), q, new THREE.Vector3(r, r, r)); this.smoke.setMatrixAt(i, m)
    }
    for (let i = 0; i < 26; i++) {
      const f = 0.7 + 0.5 * Math.abs(Math.sin(t * 5 + i * 1.9)), top = i < 8
      const p = top ? new THREE.Vector3(-48 + rnd(i) * 5, 42, 17.6 + rnd(i + 3) * 5) : new THREE.Vector3(-46 + rnd(i) * 4, 22, -26 + ((i - 8) / 17) * 86)
      m.compose(p, q, new THREE.Vector3(2.3 * f, 2.4 * f, 2.3 * f)); this.flames.setMatrixAt(i, m)
    }
    this.smoke.instanceMatrix.needsUpdate = this.flames.instanceMatrix.needsUpdate = true
  }

  render(_gl: WebGLRenderingContext | WebGL2RenderingContext, args: any) {
    const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000), zoom = this.map.getZoom()
    this.last = now
    const matrix = new THREE.Matrix4().fromArray(args.defaultProjectionData.mainMatrix)
    const height = (p: [number, number]) => this.map.queryTerrainElevation(p) ?? 0
    let moving = false
    this.renderer.resetState()

    if (zoom > 12 && this.models.old_town && this.within(CASTLE)) {
      if (this.castle === 'burning') { this.burn(calm ? 6 : now / 1000); moving = !calm }
      this.place(CASTLE, height(CASTLE), matrix)
      this.renderer.render(this.town, this.camera)
    }

    for (const k of this.marks) if (zoom > 12 && this.within(k.m.at)) {
      if (!k.mesh) {
        k.mesh = new THREE.Mesh(k.m.make(), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }))
        k.mesh.frustumCulled = false; k.scene.add(k.mesh); this.tintMark(k)
      }
      this.place(k.m.at, height(k.m.at), matrix)
      this.renderer.render(k.scene, this.camera)
    }

    if (this.woods && zoom > 11 && this.within(this.woods.spec.at)) {
      this.woods.view.update(calm ? 9 : now / 1000, height)
      this.place(this.woods.spec.at, 0, matrix); this.renderer.render(this.woods.view.scene, this.camera)
      moving = !calm || moving
    }

    const beach = this.shore && zoom > 12.5 && this.within(this.shore.b.shore)
    if (beach) moving = this.drawBeach(matrix) || moving
    if (this.fleet && this.near(zoom)) moving = this.drawFleet(matrix, beach ? () => 0 : height) || moving

    // Figures keep roughly the same size on screen, and give way to towns close up.
    const near = THREE.MathUtils.clamp((10.5 - zoom) / 1.2, 0, 1)
    for (const b of this.blocks) {
      if (b.size !== b.target) { b.size = calm ? b.target : THREE.MathUtils.clamp(b.size + Math.sign(b.target - b.size) * dt * 2.4, 0, 1); moving = true }
    }
    this.blocks = this.blocks.filter((b) => {
      if (b.size > 0 || b.target > 0) return true
      this.field.remove(b.mesh); (b.mesh.material as THREE.Material).dispose(); b.mesh.dispose(); return false
    })
    if (near > 0 && this.blocks.length) {
      const o = maplibregl.MercatorCoordinate.fromLngLat(ANCHOR), s = o.meterInMercatorCoordinateUnits()
      const px = 1 / (512 * 2 ** zoom * s) // metres (at the anchor) per screen pixel
      const tall = 26 * THREE.MathUtils.clamp(this.map.getContainer().clientWidth / 1000, 0.5, 1) * px * near, m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
      for (const b of this.blocks) {
        const c = maplibregl.MercatorCoordinate.fromLngLat(b.army.at), x0 = (c.x - o.x) / s, z0 = (c.y - o.y) / s, y0 = height(b.army.at)
        const yaw = Math.PI - (b.army.facing * Math.PI) / 180
        q.setFromAxisAngle(up, yaw)
        const e = b.size * b.size * (3 - 2 * b.size), gap = tall * 0.5
        b.spots.forEach(([sx, sz], i) => {
          m.compose(new THREE.Vector3(sx * gap, 0, sz * gap * 1.15).applyQuaternion(q).add(new THREE.Vector3(x0, y0, z0)), q, new THREE.Vector3(tall, tall, tall).multiplyScalar(e))
          b.mesh.setMatrixAt(i, m)
        })
        b.mesh.instanceMatrix.needsUpdate = true
      }
      this.place(ANCHOR, 0, matrix)
      this.renderer.render(this.field, this.camera)
    }
    // Darkness only falls on the scene itself, not on the country seen from far off, unless the step itself is about the whole country.
    const at = this.sky?.spec.at, there = at ? this.within(at, this.sky!.reach) : false
    const u = (this.dark.material as THREE.ShaderMaterial).uniforms.k, want = there ? this.gloom * (this.sky!.wide ? 1 : THREE.MathUtils.clamp((zoom - 9.5) / 2.5, 0, 1)) : 0
    if (Math.abs(u.value - want) > 0.004) { u.value = calm ? want : u.value + THREE.MathUtils.clamp(want - u.value, -dt * 1.1, dt * 1.1); moving = true }
    if (u.value > 0.004) this.renderer.render(this.veil, this.camera)
    if (this.sky && there) {
      this.sky.view.update(calm ? 11 : now / 1000, height)
      this.place(this.sky.spec.at, 0, matrix); this.renderer.render(this.sky.view.scene, this.camera)
      moving = !calm || moving
    }
    if (moving) this.again()
  }
  private nap = 0
  /** Ask for the next frame of an animation: at full speed while the map moves, else about 30 a second, since each one redraws the whole map. */
  private again() {
    if (this.map.isMoving()) return this.map.triggerRepaint()
    if (!this.nap) this.nap = window.setTimeout(() => { this.nap = 0; this.map.triggerRepaint() }, 26)
  }
}
