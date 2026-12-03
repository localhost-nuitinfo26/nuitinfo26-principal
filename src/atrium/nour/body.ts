import * as THREE from 'three'
import { hologramMaterial, type HoloShared } from './hologram'

/**
 * NOUR's body: an original, stylised humanoid built from lathe and capsule
 * primitives (no third-party model). A real joint hierarchy so it can be posed:
 * root → hips → chest → neck → head, and shoulder → elbow → wrist for each arm.
 */
export interface NourRig {
  root: THREE.Group
  hips: THREE.Group
  chest: THREE.Group
  neck: THREE.Group
  head: THREE.Group
  shoulderL: THREE.Group
  shoulderR: THREE.Group
  elbowL: THREE.Group
  elbowR: THREE.Group
  wristL: THREE.Group
  wristR: THREE.Group
  eyes: THREE.Mesh[]
  mouth: THREE.Mesh
  mouthMat: THREE.MeshBasicMaterial
  materials: THREE.Material[]
  geometries: THREE.BufferGeometry[]
}

const v2 = (pts: [number, number][]) => pts.map(([x, y]) => new THREE.Vector2(x, y))

/** Coat profile radius at height y (for placing the gold piping on its surface). */
const COAT: [number, number][] = [
  [0.0, 0.035],
  [0.31, 0.04],
  [0.3, 0.2],
  [0.255, 0.48],
  [0.205, 0.74],
  [0.16, 0.94],
  [0.132, 1.03],
]
const TORSO: [number, number][] = [
  [0.128, 1.0],
  [0.142, 1.1],
  [0.16, 1.22],
  [0.158, 1.3],
  [0.172, 1.37],
  [0.165, 1.41],
  [0.11, 1.45],
  [0.05, 1.47],
  [0.0, 1.475],
]
const radiusAt = (prof: [number, number][], y: number) => {
  for (let i = 0; i < prof.length - 1; i++) {
    const [r0, y0] = prof[i]
    const [r1, y1] = prof[i + 1]
    if (y >= Math.min(y0, y1) && y <= Math.max(y0, y1)) return r0 + ((y - y0) / (y1 - y0 || 1)) * (r1 - r0)
  }
  return prof[prof.length - 1][0]
}

export function buildNour(shared: HoloShared, segments = 40): NourRig {
  const geometries: THREE.BufferGeometry[] = []
  const g = <T extends THREE.BufferGeometry>(geo: T) => (geometries.push(geo), geo)

  const coatMat = hologramMaterial(shared, '#2a6fb8', 0.86, 0.95)
  const skinMat = hologramMaterial(shared, '#bfeeff', 0.8, 1)
  // hair: deeper blue and a low rim glow, so overlapping locks don't draw bright outlines
  const hairMat = hologramMaterial(shared, '#2b6fae', 0.92, 0.4)
  const goldMat = hologramMaterial(shared, '#f2c983', 0.95, 1.25)
  const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#e9fdff').multiplyScalar(1.3), toneMapped: false })
  const mouthMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#9ff3ff'), toneMapped: false, transparent: true, opacity: 0.2, depthWrite: false })
  const materials: THREE.Material[] = [coatMat, skinMat, hairMat, goldMat, eyeMat, mouthMat]

  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D, pos?: [number, number, number], scale?: [number, number, number]) => {
    const m = new THREE.Mesh(geo, mat)
    if (pos) m.position.set(...pos)
    if (scale) m.scale.set(...scale)
    m.renderOrder = 7
    parent.add(m)
    return m
  }

  const root = new THREE.Group()
  const hips = new THREE.Group()
  root.add(hips)

  // long coat (elliptical section)
  const coat = mesh(g(new THREE.LatheGeometry(v2(COAT), segments)), coatMat, hips)
  coat.scale.set(1, 1, 0.82)
  // gold piping down the coat's front opening
  for (const s of [-1, 1]) {
    const pts: THREE.Vector3[] = []
    for (let y = 1.0; y >= 0.06; y -= 0.08) pts.push(new THREE.Vector3(s * 0.028 * (1 + (1 - y) * 0.6), y, radiusAt(COAT, y) * 0.82 + 0.004))
    mesh(g(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.005, 5)), goldMat, hips)
  }
  // belt
  const belt = mesh(g(new THREE.TorusGeometry(0.132, 0.011, 6, segments)), goldMat, hips, [0, 1.03, 0])
  belt.rotation.x = Math.PI / 2
  belt.scale.set(1, 0.82, 1)

  const chest = new THREE.Group()
  chest.position.y = 1.0
  hips.add(chest)
  const torso = mesh(g(new THREE.LatheGeometry(v2(TORSO.map(([r, y]) => [r, y - 1] as [number, number])), segments)), coatMat, chest)
  torso.scale.set(1, 1, 0.7)
  for (const s of [-1, 1]) {
    const pts: THREE.Vector3[] = []
    for (let y = 1.44; y >= 1.0; y -= 0.04) pts.push(new THREE.Vector3(s * (0.03 + (1.44 - y) * 0.02), y - 1, radiusAt(TORSO, y) * 0.7 + 0.004))
    mesh(g(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.005, 5)), goldMat, chest)
  }
  // high gold collar
  const collar = mesh(g(new THREE.CylinderGeometry(0.06, 0.082, 0.07, segments, 1, true)), goldMat, chest, [0, 0.475, 0])
  collar.scale.set(1, 1, 0.9)

  const neck = new THREE.Group()
  neck.position.y = 0.47
  chest.add(neck)
  mesh(g(new THREE.CylinderGeometry(0.036, 0.042, 0.11, 16)), skinMat, neck, [0, 0.05, 0])

  const head = new THREE.Group()
  head.position.y = 0.095
  neck.add(head)
  const sphere = g(new THREE.SphereGeometry(1, 32, 24))
  mesh(sphere, skinMat, head, [0, 0.1, 0.004], [0.084, 0.108, 0.096])
  mesh(sphere, skinMat, head, [0, 0.052, 0.022], [0.066, 0.066, 0.07]) // jaw and chin
  mesh(sphere, skinMat, head, [0, 0.086, 0.094], [0.009, 0.02, 0.012]) // nose
  // hair: a cap over the top and back, swept into a low bun
  // the cap's rim sits on the hairline at the front and the nape at the back
  const capGeo = g(new THREE.SphereGeometry(1, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.5))
  const cap = mesh(capGeo, hairMat, head, [0, 0.106, -0.01], [0.09, 0.11, 0.102])
  cap.rotation.x = -0.72
  // one side-swept fringe, and strands framing the face down to the jaw
  const fringe = mesh(sphere, hairMat, head, [-0.022, 0.15, 0.048], [0.072, 0.026, 0.056])
  fringe.rotation.z = 0.32
  for (const s of [-1, 1]) {
    const strand = mesh(sphere, hairMat, head, [s * 0.079, 0.078, 0.018], [0.02, 0.068, 0.042])
    strand.rotation.z = s * 0.1
  }
  mesh(sphere, hairMat, head, [0, 0.07, -0.098], [0.05, 0.046, 0.044]) // bun
  mesh(sphere, hairMat, head, [0, 0.105, -0.075], [0.07, 0.07, 0.05]) // volume at the back
  const bunBand = mesh(g(new THREE.TorusGeometry(0.036, 0.006, 6, 20)), goldMat, head, [0, 0.074, -0.074])
  bunBand.rotation.x = 0.35
  // eyes (blink by scaling y) and the voice glow (not lip sync)
  const eyeGeo = g(new THREE.SphereGeometry(1, 12, 8))
  const eyes = [-1, 1].map((s) => mesh(eyeGeo, eyeMat, head, [s * 0.029, 0.1, 0.088], [0.0085, 0.0045, 0.004]))
  // brows, a faint line of light
  for (const s of [-1, 1]) {
    const brow = mesh(eyeGeo, hairMat, head, [s * 0.03, 0.116, 0.088], [0.014, 0.0028, 0.004])
    brow.rotation.z = s * -0.12
  }
  const mouth = mesh(eyeGeo, mouthMat, head, [0, 0.05, 0.088], [0.016, 0.0035, 0.004])

  // arms
  const upperGeo = g(new THREE.CapsuleGeometry(0.036, 0.22, 4, 12))
  upperGeo.translate(0, -0.14, 0)
  const sleeveGeo = g(new THREE.CapsuleGeometry(0.034, 0.17, 4, 12))
  sleeveGeo.translate(0, -0.11, 0)
  const cuffGeo = g(new THREE.TorusGeometry(0.034, 0.007, 6, 16))
  const forearmGeo = g(new THREE.CapsuleGeometry(0.026, 0.06, 4, 10))
  forearmGeo.translate(0, -0.23, 0)
  const palmGeo = g(new THREE.CapsuleGeometry(0.024, 0.04, 4, 10))
  palmGeo.translate(0, -0.05, 0)
  const fingerGeo = g(new THREE.CapsuleGeometry(0.0075, 0.045, 3, 6))
  fingerGeo.translate(0, -0.03, 0)
  const shoulderGeo = g(new THREE.SphereGeometry(0.042, 16, 12))

  const arm = (side: 1 | -1) => {
    const shoulder = new THREE.Group()
    shoulder.position.set(side * 0.172, 0.39, 0)
    chest.add(shoulder)
    mesh(shoulderGeo, coatMat, shoulder, [side * -0.008, -0.016, 0], [1, 0.85, 0.85])
    mesh(upperGeo, coatMat, shoulder)
    const elbow = new THREE.Group()
    elbow.position.y = -0.285
    shoulder.add(elbow)
    mesh(sleeveGeo, coatMat, elbow)
    const cuff = mesh(cuffGeo, goldMat, elbow, [0, -0.215, 0])
    cuff.rotation.x = Math.PI / 2
    mesh(forearmGeo, skinMat, elbow)
    const wrist = new THREE.Group()
    wrist.position.y = -0.27
    elbow.add(wrist)
    const palm = mesh(palmGeo, skinMat, wrist)
    palm.scale.set(1.25, 1, 0.5)
    for (let f = 0; f < 4; f++) {
      const fm = mesh(fingerGeo, skinMat, wrist, [(f - 1.5) * 0.0105 * side, -0.085, 0.002])
      fm.rotation.z = (f - 1.5) * 0.06 * side
      fm.scale.y = f === 0 || f === 3 ? 0.85 : 1
    }
    const thumb = mesh(fingerGeo, skinMat, wrist, [side * -0.022, -0.045, 0.012])
    thumb.rotation.set(-0.5, 0, side * 0.6)
    thumb.scale.y = 0.8
    return { shoulder, elbow, wrist }
  }
  const L = arm(1)
  const R = arm(-1)

  return {
    root,
    hips,
    chest,
    neck,
    head,
    shoulderL: L.shoulder,
    shoulderR: R.shoulder,
    elbowL: L.elbow,
    elbowR: R.elbow,
    wristL: L.wrist,
    wristR: R.wrist,
    eyes,
    mouth,
    mouthMat,
    materials,
    geometries,
  }
}
