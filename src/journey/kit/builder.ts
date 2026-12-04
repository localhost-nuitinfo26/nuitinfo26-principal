import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { BoxCollider, CircleCollider } from '../../state/journey'

const _m = new THREE.Matrix4()
const _q = new THREE.Quaternion()
const _e = new THREE.Euler()
const _p = new THREE.Vector3()
const _s = new THREE.Vector3()

/** Make a geometry mergeable with any other: indexed, with position / normal / uv only. */
function normalise(g: THREE.BufferGeometry) {
  for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name)
  if (!g.attributes.normal) g.computeVertexNormals()
  const n = g.attributes.position.count
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2))
  if (!g.index) {
    const idx = new (n > 65535 ? Uint32Array : Uint16Array)(n)
    for (let i = 0; i < n; i++) idx[i] = i
    g.setIndex(new THREE.BufferAttribute(idx, 1))
  }
  g.morphAttributes = {}
  return g
}

/**
 * Builds a static environment out of simple shapes, merged into one mesh per
 * material (few draw calls), and collects the colliders the visitor walks
 * around. Positions of `block` and `cyl` are given at their base (y0).
 */
export class Builder {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>()
  boxes: BoxCollider[] = []
  circles: CircleCollider[] = []

  /** Add a geometry (consumed) with a transform. */
  add(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    _e.set(rx, ry, rz, 'YXZ')
    _q.setFromEuler(_e)
    _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz))
    geo.applyMatrix4(_m)
    const list = this.parts.get(mat) ?? []
    list.push(normalise(geo))
    this.parts.set(mat, list)
    return this
  }

  /** Box resting on y0. */
  block(mat: THREE.Material, w: number, h: number, d: number, x: number, y0: number, z: number, ry = 0, collide = false) {
    this.add(new THREE.BoxGeometry(w, h, d), mat, x, y0 + h / 2, z, ry)
    if (collide) this.collideBox(x, z, w, d, ry)
    return this
  }

  /** Cylinder (or cone) resting on y0. */
  cyl(mat: THREE.Material, rTop: number, rBot: number, h: number, x: number, y0: number, z: number, seg = 16, collide = false) {
    this.add(new THREE.CylinderGeometry(rTop, rBot, h, seg), mat, x, y0 + h / 2, z)
    if (collide) this.collideCircle(x, z, Math.max(rTop, rBot))
    return this
  }

  ball(mat: THREE.Material, r: number, x: number, y: number, z: number, seg = 12, sx = 1, sy = 1, sz = 1) {
    return this.add(new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.6))), mat, x, y, z, 0, 0, 0, sx, sy, sz)
  }

  /** A flat panel facing +z (before rotation). */
  plane(mat: THREE.Material, w: number, h: number, x: number, y: number, z: number, ry = 0, rx = 0) {
    return this.add(new THREE.PlaneGeometry(w, h), mat, x, y, z, ry, rx)
  }

  collideBox(x: number, z: number, w: number, d: number, ry = 0) {
    this.boxes.push({ x, z, hx: w / 2, hz: d / 2, rot: ry })
    return this
  }

  collideCircle(x: number, z: number, r: number) {
    this.circles.push({ x, z, r })
    return this
  }

  /** Merge everything; the returned group owns the merged geometries (see disposeGroup). */
  build(opts: { shadows?: boolean } = {}) {
    const group = new THREE.Group()
    for (const [mat, list] of this.parts) {
      const merged = list.length === 1 ? list[0] : mergeGeometries(list, false)
      if (!merged) continue
      if (list.length > 1) list.forEach((g) => g.dispose())
      merged.computeBoundingSphere()
      const mesh = new THREE.Mesh(merged, mat)
      // shells (walls, ceilings, floors) receive shadows but never cast them: the sun enters through openings
      mesh.castShadow = !!opts.shadows && !(mat as THREE.MeshBasicMaterial).transparent && !mat.userData.noCast
      mesh.receiveShadow = !!opts.shadows
      group.add(mesh)
    }
    this.parts.clear()
    return group
  }
}

/** Dispose every geometry under a group (materials are owned by their palette). */
export function disposeGroup(o: THREE.Object3D) {
  o.traverse((c) => {
    const m = c as THREE.Mesh
    if (m.geometry) m.geometry.dispose()
  })
}

/** A curved tube along points (for branches, cables, roots). */
export function tube(points: THREE.Vector3[], r: number, seg = 24, radial = 6, taper = 1) {
  const curve = new THREE.CatmullRomCurve3(points)
  const g = new THREE.TubeGeometry(curve, seg, r, radial, false)
  if (taper !== 1) {
    // narrow toward the end
    const pos = g.attributes.position as THREE.BufferAttribute
    const ring = radial + 1
    const c = new THREE.Vector3()
    const v = new THREE.Vector3()
    for (let i = 0; i <= seg; i++) {
      const t = i / seg
      curve.getPointAt(t, c)
      const k = 1 + (taper - 1) * t
      for (let j = 0; j < ring; j++) {
        const idx = i * ring + j
        v.fromBufferAttribute(pos, idx).sub(c).multiplyScalar(k).add(c)
        pos.setXYZ(idx, v.x, v.y, v.z)
      }
    }
    g.computeVertexNormals()
  }
  return g
}
