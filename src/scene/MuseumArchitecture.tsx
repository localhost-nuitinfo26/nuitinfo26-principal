import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { PALETTE, WORLD } from '../config/theme'
import { director } from '../state/director'
import { buildInstances, buildStrips, worldBox, type BoxInstance, type StripDef } from './geometry'
import { createStripMaterial, type Materials } from './materials'

const { platformHeight: PH, portalCenterY: PCY, portalHoleRadius: HOLE } = WORLD

/** Layout constants of the building (metres). */
export const LAYOUT = {
  centralHalf: 27,
  centralTop: 40,
  podiumFront: 9,
  stepCount: 16,
  stepRise: PH / 16,
  stepTread: 0.62,
  stairsHalf: 21,
  pillarX0: 34,
  pillarStep: 6.6,
  pillarCount: 9,
  pillarZ: -3,
  pillarH: 30,
  wallZ: -8,
  wingEnd: 94,
}
export const STAIRS_FRONT = LAYOUT.podiumFront + LAYOUT.stepCount * LAYOUT.stepTread

const ss = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

interface Props {
  materials: Materials
  shadows: boolean
}

export function MuseumArchitecture({ materials: M, shadows }: Props) {
  const built = useMemo(() => {
    const group = new THREE.Group()
    const add = (o: THREE.Object3D, cast = true, receive = true) => {
      o.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          c.castShadow = cast && shadows
          c.receiveShadow = receive && shadows
        }
      })
      group.add(o)
      return o
    }
    const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number]) => {
      const o = new THREE.Mesh(g, m)
      o.position.set(...p)
      return o
    }

    /* ---------------- Central block with the circular opening ---------------- */
    const L = LAYOUT
    const shape = new THREE.Shape()
    const ch = 3
    shape.moveTo(-L.centralHalf, 0)
    shape.lineTo(L.centralHalf, 0)
    shape.lineTo(L.centralHalf, L.centralTop - ch)
    shape.lineTo(L.centralHalf - ch, L.centralTop)
    shape.lineTo(-L.centralHalf + ch, L.centralTop)
    shape.lineTo(-L.centralHalf, L.centralTop - ch)
    shape.closePath()
    const hole = new THREE.Path()
    hole.absarc(0, PCY, HOLE, 0, Math.PI * 2, true)
    shape.holes.push(hole)
    const centralGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 46,
      bevelEnabled: true,
      bevelThickness: 0.35,
      bevelSize: 0.35,
      bevelSegments: 2,
      curveSegments: 96,
    })
    add(mesh(centralGeo, M.titanium, [0, 0, -46.35]))

    // Layered cladding panels flanking the portal, slightly proud of the face
    const cladGeo = new RoundedBoxGeometry(9.2, L.centralTop - PH - 7.5, 1, 2, 0.14)
    for (const s of [-1, 1]) add(mesh(cladGeo, M.titaniumDark, [s * 20.9, PH + (L.centralTop - PH - 7.5) / 2, 0.5]))
    // Deep vertical reveals between cladding and buttress
    const revealGeo = worldBox(0.7, L.centralTop - PH - 6, 0.6)
    for (const s of [-1, 1]) add(mesh(revealGeo, M.obsidian, [s * 26.1, PH + (L.centralTop - PH - 6) / 2, 0.1]))

    // Engraved frieze lintel above the portal
    const friezeGeo = new RoundedBoxGeometry(32, 3, 1.4, 2, 0.12)
    add(mesh(friezeGeo, M.frieze, [0, L.centralTop - 6.7, 0.75]))
    // Cornice band at the top of the central block
    const corniceGeo = new RoundedBoxGeometry(L.centralHalf * 2 + 2.4, 1.4, 3.2, 2, 0.12)
    add(mesh(corniceGeo, M.pillar, [0, L.centralTop - 4.2, 0.9]))

    // Crown: two setback tiers
    add(mesh(new RoundedBoxGeometry(38, 4.6, 12, 2, 0.2), M.titaniumDark, [0, L.centralTop + 2.3, -9]))
    add(mesh(new RoundedBoxGeometry(24, 2.4, 9, 2, 0.16), M.pillar, [0, L.centralTop + 5.8, -10]))

    // Buttresses joining the central block to the wings
    const buttGeo = new RoundedBoxGeometry(4.6, L.centralTop - 4, 9, 3, 0.22)
    for (const s of [-1, 1]) add(mesh(buttGeo, M.pillar, [s * 29.3, (L.centralTop - 4) / 2, -2.9]))

    /* ---------------- Podium, stairs, cheek walls ---------------- */
    const podiumDepth = L.podiumFront + 14
    add(mesh(worldBox(L.wingEnd * 2 + 6, PH, podiumDepth), M.obsidianMatte, [0, PH / 2, L.podiumFront - podiumDepth / 2]))
    const steps: BoxInstance[] = []
    for (let i = 0; i < L.stepCount; i++) {
      const top = PH - i * L.stepRise
      const zFront = L.podiumFront + (i + 1) * L.stepTread
      steps.push({ p: [0, top / 2, zFront - L.stepTread / 2], s: [L.stairsHalf * 2, top, L.stepTread] })
    }
    add(buildInstances(new THREE.BoxGeometry(1, 1, 1), M.obsidian, steps))

    const cheek = new THREE.Shape()
    cheek.moveTo(L.podiumFront - 0.01, 0)
    cheek.lineTo(STAIRS_FRONT + 0.4, 0)
    cheek.lineTo(STAIRS_FRONT + 0.4, 1.1)
    cheek.lineTo(L.podiumFront, PH + 1.1)
    cheek.closePath()
    const cheekGeo = new THREE.ExtrudeGeometry(cheek, { depth: 2.4, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 1 })
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(cheekGeo, M.pillar)
      m.rotation.y = -Math.PI / 2
      m.position.set(s > 0 ? L.stairsHalf + 2.4 : -L.stairsHalf, 0, 0)
      add(m)
    }
    // Low parapet along the podium edge either side of the stairs
    const parapetW = L.wingEnd + 3 - (L.stairsHalf + 2.4)
    for (const s of [-1, 1])
      add(mesh(worldBox(parapetW, 1.1, 0.9), M.pillar, [s * (L.stairsHalf + 2.4 + parapetW / 2), PH + 0.55, L.podiumFront - 0.45]))

    // Small recessed lights at both ends of every step
    const stepLights: BoxInstance[] = []
    for (let i = 0; i < L.stepCount; i++) {
      const top = PH - i * L.stepRise
      const zFront = L.podiumFront + (i + 1) * L.stepTread
      for (const s of [-1, 1]) stepLights.push({ p: [s * (L.stairsHalf - 0.35), top - 0.07, zFront + 0.005], s: [0.32, 0.04, 0.02] })
    }
    const stepLightMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.gold), toneMapped: false })
    group.add(buildInstances(new THREE.BoxGeometry(1, 1, 1), stepLightMat, stepLights))

    /* ---------------- Colonnade and wings ---------------- */
    const wallW = L.wingEnd - 31
    for (const s of [-1, 1]) {
      add(mesh(worldBox(wallW, L.pillarH + 1, 34), M.titaniumDark, [s * (31 + wallW / 2), PH + (L.pillarH + 1) / 2, L.wallZ - 17]))
      // attic above the entablature
      add(mesh(worldBox(wallW, 3, 24), M.titaniumDark, [s * (31 + wallW / 2), PH + L.pillarH + 4.2, L.wallZ - 12]))
      // end tower
      add(mesh(new RoundedBoxGeometry(8, L.pillarH + 10, 40, 2, 0.3), M.pillar, [s * (L.wingEnd + 4), PH + (L.pillarH + 10) / 2, -16]))
    }

    const pillarGeo = new RoundedBoxGeometry(2.5, L.pillarH, 2.5, 3, 0.2)
    const baseGeo = new RoundedBoxGeometry(3.4, 1.2, 3.4, 2, 0.12)
    const capGeo = new RoundedBoxGeometry(3.2, 0.9, 3.2, 2, 0.12)
    const pillars: BoxInstance[] = []
    const bases: BoxInstance[] = []
    const caps: BoxInstance[] = []
    const pillarXs: number[] = []
    for (const s of [-1, 1])
      for (let k = 0; k < L.pillarCount; k++) {
        const x = s * (L.pillarX0 + k * L.pillarStep)
        pillarXs.push(x)
        pillars.push({ p: [x, PH + L.pillarH / 2, L.pillarZ], s: [1, 1, 1] })
        bases.push({ p: [x, PH + 0.6, L.pillarZ], s: [1, 1, 1] })
        caps.push({ p: [x, PH + L.pillarH - 0.45, L.pillarZ], s: [1, 1, 1] })
      }
    add(buildInstances(pillarGeo, M.pillar, pillars, false))
    add(buildInstances(baseGeo, M.obsidian, bases, false))
    add(buildInstances(capGeo, M.titanium, caps, false))

    // Entablature carried by the colonnade
    const entW = L.wingEnd + 2 - 27
    for (const s of [-1, 1]) add(mesh(new RoundedBoxGeometry(entW, 2.8, 9, 2, 0.16), M.pillar, [s * (27 + entW / 2), PH + L.pillarH + 1.4, L.pillarZ - 1.5]))

    // Recessed illuminated bays between the columns
    const bays: BoxInstance[] = []
    const jambs: BoxInstance[] = []
    const mullions: BoxInstance[] = []
    const bayH = L.pillarH - 7
    const bayY = PH + 2.4 + bayH / 2
    for (const s of [-1, 1])
      for (let k = 0; k < L.pillarCount - 1; k++) {
        const x = s * (L.pillarX0 + (k + 0.5) * L.pillarStep)
        bays.push({ p: [x, bayY, L.wallZ + 0.02], s: [3.4, bayH, 1] })
        for (const j of [-1, 1]) jambs.push({ p: [x + j * 1.95, bayY, L.wallZ + 0.45], s: [0.5, bayH + 0.9, 0.9] })
        jambs.push({ p: [x, bayY + bayH / 2 + 0.2, L.wallZ + 0.45], s: [4.4, 0.45, 0.9] })
        jambs.push({ p: [x, bayY - bayH / 2 - 0.2, L.wallZ + 0.45], s: [4.4, 0.45, 0.9] })
        for (let m = 1; m < 6; m++) mullions.push({ p: [x, bayY - bayH / 2 + (m * bayH) / 6, L.wallZ + 0.15], s: [3.4, 0.09, 0.25] })
        mullions.push({ p: [x, bayY, L.wallZ + 0.15], s: [0.07, bayH, 0.25] })
      }
    group.add(buildInstances(new THREE.PlaneGeometry(1, 1), M.warmGlass, bays))
    add(buildInstances(new THREE.BoxGeometry(1, 1, 1), M.obsidian, jambs))
    add(buildInstances(new THREE.BoxGeometry(1, 1, 1), M.obsidianMatte, mullions), false)

    /* ---------------- Gold light lines ---------------- */
    const gold = PALETTE.gold
    const matStairs = createStripMaterial(gold, 2.6)
    const matVert = createStripMaterial(gold, 3.2)
    const matHoriz = createStripMaterial(gold, 3)
    const matCrown = createStripMaterial(gold, 3.4)

    const stairStrips: StripDef[] = []
    for (const s of [-1, 1]) {
      const x = s * (L.stairsHalf + 1.2)
      const up = new THREE.Vector3(0, STAIRS_FRONT + 0.4 - L.podiumFront, PH).normalize()
      stairStrips.push({ a: [x, 1.13, STAIRS_FRONT + 0.4], b: [x, PH + 1.13, L.podiumFront], width: 0.07, normal: [0, up.y, up.z], delay: 0 })
      // podium edge line, outward from the stairs
      stairStrips.push({ a: [s * (L.stairsHalf + 2.5), PH - 0.25, L.podiumFront + 0.005], b: [s * (L.wingEnd + 3), PH - 0.25, L.podiumFront + 0.005], width: 0.06, delay: 0.3 })
      stairStrips.push({ a: [s * (L.stairsHalf + 2.5), PH + 1.13, L.podiumFront - 0.45], b: [s * (L.wingEnd + 3), PH + 1.13, L.podiumFront - 0.45], width: 0.05, normal: [0, 1, 0], delay: 0.5 })
    }

    const vert: StripDef[] = []
    for (const s of [-1, 1]) {
      vert.push({ a: [s * 16.1, PH + 0.6, 1.02], b: [s * 16.1, L.centralTop - 7.8, 1.02], width: 0.08, delay: 0 })
      vert.push({ a: [s * 25.7, PH + 0.6, 1.02], b: [s * 25.7, L.centralTop - 7.8, 1.02], width: 0.05, delay: 0.15 })
      vert.push({ a: [s * 29.3, PH + 0.4, 1.62], b: [s * 29.3, L.centralTop - 4.6, 1.62], width: 0.1, delay: 0.1 })
    }
    pillarXs.forEach((x) => {
      const k = Math.round((Math.abs(x) - L.pillarX0) / L.pillarStep)
      vert.push({ a: [x, PH + 1.4, L.pillarZ + 1.262], b: [x, PH + L.pillarH - 1.2, L.pillarZ + 1.262], width: 0.07, delay: 0.2 + k * 0.09 })
    })

    const horiz: StripDef[] = []
    for (const s of [-1, 1]) {
      // entablature underside line, outward from the centre
      horiz.push({ a: [s * 31.6, PH + L.pillarH + 0.08, L.pillarZ + 3.01], b: [s * (L.wingEnd + 2), PH + L.pillarH + 0.08, L.pillarZ + 3.01], width: 0.08, delay: 0.1 })
      horiz.push({ a: [s * 31.6, PH + L.pillarH + 2.72, L.pillarZ + 3.01], b: [s * (L.wingEnd + 2), PH + L.pillarH + 2.72, L.pillarZ + 3.01], width: 0.04, delay: 0.3 })
      // frieze lines, outward from the centre
      horiz.push({ a: [0, L.centralTop - 8.35, 1.47], b: [s * 16, L.centralTop - 8.35, 1.47], width: 0.07, delay: 0 })
      horiz.push({ a: [0, L.centralTop - 5.05, 1.47], b: [s * 16, L.centralTop - 5.05, 1.47], width: 0.05, delay: 0.1 })
    }
    const crown: StripDef[] = []
    for (const s of [-1, 1]) {
      crown.push({ a: [0, L.centralTop - 3.48, 2.52], b: [s * (L.centralHalf + 1.2), L.centralTop - 3.48, 2.52], width: 0.07, delay: 0 })
      crown.push({ a: [0, L.centralTop + 4.5, -2.98], b: [s * 19, L.centralTop + 4.5, -2.98], width: 0.06, delay: 0.3 })
      crown.push({ a: [0, L.centralTop + 6.9, -5.48], b: [s * 12, L.centralTop + 6.9, -5.48], width: 0.05, delay: 0.6 })
    }

    const strips = [
      { mesh: buildStrips(stairStrips, matStairs), range: [0.12, 0.55] as const },
      { mesh: buildStrips(vert, matVert), range: [0.3, 0.82] as const },
      { mesh: buildStrips(horiz, matHoriz), range: [0.5, 0.95] as const },
      { mesh: buildStrips(crown, matCrown), range: [0.62, 1] as const },
    ]
    strips.forEach((s) => group.add(s.mesh))

    return { group, strips, stepLightMat, bayBase: M.warmGlass.color.clone() }
  }, [M, shadows])

  useEffect(
    () => () => {
      built.group.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.geometry) m.geometry.dispose()
      })
      built.strips.forEach((s) => (s.mesh.material as THREE.Material).dispose())
      built.stepLightMat.dispose()
    },
    [built],
  )

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const arch = director.arch
    for (const s of built.strips) {
      const u = (s.mesh.material as THREE.ShaderMaterial).uniforms
      u.uReveal.value = ss(s.range[0], s.range[1], arch)
      u.uTime.value = t
    }
    const stairs = ss(0.15, 0.6, arch)
    built.stepLightMat.color.set(PALETTE.gold).multiplyScalar(1.6 * stairs + director.enter * 2)
    M.warmGlass.color.copy(built.bayBase).multiplyScalar(ss(0.35, 1, arch) * (0.9 + 0.1 * Math.sin(t * 0.3)))
  })

  return <primitive object={built.group} />
}
