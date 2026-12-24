import * as maplibregl from 'maplibre-gl'
import type { CustomLayerInterface, Map } from 'maplibre-gl'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { SIDE, mix, type Side } from '../sides'
import type { Army, Step } from '../story/steps'
import { soldier } from './figures'

export const CASTLE: [number, number] = [21.0149, 52.2479]
export const MEN_PER_FIGURE = 10_000
const ANCHOR: [number, number] = [20, 52] // figures are placed relative to this, to keep numbers small
const TINT: Record<string, number> = { wall: 0.22, roof: 0.88, detail: 0.06 }
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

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

  onAdd(map: Map, gl: WebGLRenderingContext | WebGL2RenderingContext) {
    this.map = map
    this.renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl as WebGL2RenderingContext, antialias: true })
    this.renderer.autoClear = false
    for (const s of [this.town, this.field]) {
      s.add(new THREE.HemisphereLight('#f4f8ff', '#cfc4ae', 2.7))
      const sun = new THREE.DirectionalLight('#fff0d6', 2.5)
      sun.position.set(-0.8, 1.1, 0.75); s.add(sun)
    }
    const puff = new THREE.IcosahedronGeometry(1, 1)
    this.smoke = new THREE.InstancedMesh(puff, new THREE.MeshLambertMaterial({ color: '#6d665f', transparent: true, opacity: 0.55, depthWrite: false }), 60)
    this.flames = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 3.4, 6), new THREE.MeshBasicMaterial({ color: '#ff8a2b' }), 26)
    for (const m of [this.smoke, this.flames]) { m.frustumCulled = false; m.visible = false; this.town.add(m) }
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

    if (zoom > 12 && this.models.old_town) {
      if (this.castle === 'burning') { this.burn(calm ? 6 : now / 1000); moving = !calm }
      this.place(CASTLE, height(CASTLE), matrix)
      this.renderer.render(this.town, this.camera)
    }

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
    if (moving) this.map.triggerRepaint()
  }
}
