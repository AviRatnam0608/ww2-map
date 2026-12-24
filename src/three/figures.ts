import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** A toy-soldier figure, 1 unit tall, facing +z. Greys are multiplied by the side colour. */
export function soldier() {
  const part = (g: THREE.BufferGeometry, shade: number, x = 0, y = 0, z = 0, rx = 0, rz = 0) => {
    const q = g.index ? g.toNonIndexed() : g
    q.rotateX(rx).rotateZ(rz).translate(x, y, z)
    const n = q.attributes.position.count
    q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(shade), 3))
    q.deleteAttribute('uv')
    return q
  }
  return mergeGeometries([
    part(new THREE.CylinderGeometry(0.25, 0.27, 0.05, 12), 0.62, 0, 0.025),
    part(new THREE.CylinderGeometry(0.07, 0.055, 0.36, 6), 0.7, -0.085, 0.23),
    part(new THREE.CylinderGeometry(0.07, 0.055, 0.36, 6), 0.7, 0.085, 0.23),
    part(new THREE.CylinderGeometry(0.15, 0.17, 0.36, 8), 1, 0, 0.56),
    part(new THREE.BoxGeometry(0.2, 0.22, 0.1), 0.72, 0, 0.6, -0.17),
    part(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 6), 0.92, -0.19, 0.58, 0.04, -0.3, -0.25),
    part(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 6), 0.92, 0.19, 0.58, 0.04, -0.3, 0.25),
    part(new THREE.SphereGeometry(0.085, 8, 6), 1.25, 0, 0.82, 0.01),
    part(new THREE.SphereGeometry(0.125, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0.8, 0, 0.84),
    part(new THREE.CylinderGeometry(0.018, 0.024, 0.8, 5), 0.4, 0.23, 0.72, 0.1, -0.12),
  ])!
}
