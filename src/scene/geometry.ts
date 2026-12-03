import * as THREE from 'three'

export type V3 = [number, number, number]

/** Box whose UVs are in world metres, so tiled materials keep a constant scale. */
export function worldBox(w: number, h: number, d: number) {
  const g = new THREE.BoxGeometry(w, h, d)
  const uv = g.getAttribute('uv') as THREE.BufferAttribute
  // face order: +x, -x, +y, -y, +z, -z (4 vertices each)
  const dims: [number, number][] = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ]
  for (let f = 0; f < 6; f++)
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i
      uv.setXY(k, uv.getX(k) * dims[f][0], uv.getY(k) * dims[f][1])
    }
  uv.needsUpdate = true
  return g
}

export interface StripDef {
  a: V3
  b: V3
  width: number
  normal?: V3
  delay?: number
}

const _x = new THREE.Vector3()
const _y = new THREE.Vector3()
const _z = new THREE.Vector3()
const _m = new THREE.Matrix4()

/** Instanced unit-plane strips laid from point a to point b, facing `normal`. uv.x runs a → b. */
export function buildStrips(defs: StripDef[], material: THREE.Material) {
  const geo = new THREE.PlaneGeometry(1, 1)
  geo.translate(0.5, 0, 0)
  const delays = new Float32Array(defs.length)
  const mesh = new THREE.InstancedMesh(geo, material, defs.length)
  defs.forEach((d, i) => {
    const a = new THREE.Vector3(...d.a)
    const b = new THREE.Vector3(...d.b)
    const len = a.distanceTo(b)
    _x.subVectors(b, a).normalize()
    _z.set(...(d.normal ?? [0, 0, 1])).normalize()
    _y.crossVectors(_z, _x).normalize()
    _z.crossVectors(_x, _y).normalize()
    _m.makeBasis(_x.clone().multiplyScalar(len), _y.clone().multiplyScalar(d.width), _z)
    _m.setPosition(a)
    mesh.setMatrixAt(i, _m)
    delays[i] = d.delay ?? 0
  })
  geo.setAttribute('aDelay', new THREE.InstancedBufferAttribute(delays, 1))
  mesh.instanceMatrix.needsUpdate = true
  mesh.frustumCulled = false
  return mesh
}

export interface BoxInstance {
  p: V3
  s: V3
  r?: V3
}

/** Instanced boxes from one geometry (unit or fixed size) and per-instance transforms. */
export function buildInstances(geo: THREE.BufferGeometry, material: THREE.Material, items: BoxInstance[], unit = true) {
  const mesh = new THREE.InstancedMesh(geo, material, items.length)
  const o = new THREE.Object3D()
  items.forEach((it, i) => {
    o.position.set(...it.p)
    o.rotation.set(...(it.r ?? [0, 0, 0]))
    if (unit) o.scale.set(...it.s)
    else o.scale.set(1, 1, 1)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
  })
  mesh.instanceMatrix.needsUpdate = true
  mesh.computeBoundingSphere()
  return mesh
}

/**
 * A machined ring: a chamfered rectangular profile revolved around the axis.
 * Lies in the XY plane, depth along +Z (from z0 to z1).
 */
export function machinedRing(rIn: number, rOut: number, z0: number, z1: number, chamfer: number, segments: number) {
  const c = Math.min(chamfer, (rOut - rIn) / 3, (z1 - z0) / 3)
  const pts = [
    new THREE.Vector2(rIn, z0),
    new THREE.Vector2(rIn, z1 - c),
    new THREE.Vector2(rIn + c, z1),
    new THREE.Vector2(rOut - c, z1),
    new THREE.Vector2(rOut, z1 - c),
    new THREE.Vector2(rOut, z0),
  ]
  const g = new THREE.LatheGeometry(pts, segments)
  // LatheGeometry revolves around +Y; rotating +90° about X maps the profile height onto +Z.
  g.rotateX(Math.PI / 2)
  return g
}

export function disposeObject(o: THREE.Object3D) {
  o.traverse((c) => {
    const m = c as THREE.Mesh
    if (m.geometry) m.geometry.dispose()
  })
}
