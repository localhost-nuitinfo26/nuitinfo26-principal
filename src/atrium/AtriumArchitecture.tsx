import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { buildInstances, type BoxInstance } from '../scene/geometry'
import { ATRIUM_LAYOUT as L, GATES, polar } from './layout'
import type { AtriumMaterials } from './materials'
import { bandTextures } from './textures'

const BAYS = L.pillarCount
const APO = L.wallR // apothem of the 16-sided hall
const BAY_W = 2 * APO * Math.tan(L.bay / 2) + 0.02
/** Bays with openings: 0 = arrival portal (south), then one bay per journey gate. */
const OPEN_BAYS = new Set([0, ...GATES.map((g) => Math.round(g.phi / L.bay) % 16)])

/** Transform a box given in a bay's local frame (x along the wall, +z toward the hall centre). */
function bayBox(bay: number, lx: number, ly: number, lz: number, w: number, h: number, d: number): BoxInstance {
  const phi = bay * L.bay
  const th = phi + Math.PI
  const [ox, oz] = polar(APO, phi)
  return {
    p: [ox + lx * Math.cos(th) + lz * Math.sin(th), ly, oz - lx * Math.sin(th) + lz * Math.cos(th)],
    s: [w, h, d],
    r: [0, th, 0],
  }
}

/** Revolve a profile (r, y) around the vertical axis. */
function lathe(points: [number, number][], segments: number) {
  return new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
  )
}

/** Thin horizontal ring of light. */
function lightRing(r: number, y: number, h: number, segments: number) {
  const g = new THREE.CylinderGeometry(r, r, h, segments, 1, true)
  g.translate(0, y, 0)
  return g
}

interface Props {
  M: AtriumMaterials
  shadows: boolean
  segments: number
}

/**
 * The hall: sixteen bays of layered walls behind a freestanding colonnade, a
 * balcony ring, the inscription band, the ring beam and a stepped dome of
 * concentric rings around the oculus.
 */
export function AtriumArchitecture({ M, shadows, segments }: Props) {
  const band = useMemo(() => bandTextures(4096), [])

  const built = useMemo(() => {
    const group = new THREE.Group()
    const unit = new THREE.BoxGeometry(1, 1, 1)
    const geos: THREE.BufferGeometry[] = [unit]
    const add = (mesh: THREE.Mesh, cast = false) => {
      mesh.castShadow = shadows && cast
      mesh.receiveShadow = shadows
      group.add(mesh)
      return mesh
    }

    // ---------- walls ----------
    const walls: BoxInstance[] = []
    const fronts: BoxInstance[] = []
    const plinths: BoxInstance[] = []
    const panels: BoxInstance[] = []
    const darks: BoxInstance[] = []
    const strips: BoxInstance[] = []
    for (let b = 0; b < BAYS; b++) {
      const open = OPEN_BAYS.has(b)
      // upper wall (balcony to beam) in every bay
      walls.push(bayBox(b, 0, 12.9, -0.4, BAY_W, 8.2, 0.8))
      if (!open) {
        // lower back wall, recessed warm niche, front layer
        walls.push(bayBox(b, 0, 4.4, -0.4, BAY_W, 8.8, 0.8))
        panels.push(bayBox(b, 0, 3.9, 0.02, 3.4, 5.6, 0.04))
        darks.push(bayBox(b, 0, 3.9, -0.01, 4.2, 6.6, 0.06))
        for (const s of [-1, 1]) {
          fronts.push(bayBox(b, s * (BAY_W / 2 - 0.85), 4.1, 0.3, 1.7, 8.2, 0.6))
          strips.push(bayBox(b, s * (BAY_W / 2 - 1.72), 3.9, 0.62, 0.05, 6.4, 0.04))
        }
        fronts.push(bayBox(b, 0, 7.6, 0.3, BAY_W - 3.4, 1.2, 0.6))
        plinths.push(bayBox(b, 0, 0.18, 0.2, BAY_W, 0.36, 0.5))
      } else {
        // around the opening: lintel above the gate, narrow jambs
        walls.push(bayBox(b, 0, 8.05, -0.4, BAY_W, 0.5, 0.8))
        for (const s of [-1, 1]) {
          fronts.push(bayBox(b, s * (BAY_W / 2 - 0.4), 3.9, 0.15, 0.8, 7.8, 0.5))
          plinths.push(bayBox(b, s * (BAY_W / 2 - 0.4), 0.18, 0.45, 0.8, 0.36, 0.3))
        }
      }
      // upper gallery: a lit opening per bay
      panels.push(bayBox(b, 0, 11.1, -0.02, 2.6, 2.6, 0.04))
      darks.push(bayBox(b, 0, 11.1, 0.0, 3.2, 3.2, 0.06))
      // panel above the band
      darks.push(bayBox(b, 0, 15.75, 0.02, BAY_W - 0.8, 1.9, 0.06))
      strips.push(bayBox(b, 0, 16.82, 0.08, BAY_W - 0.8, 0.05, 0.05))
    }
    add(buildInstances(unit, M.wall, walls), true)
    add(buildInstances(unit, M.wall, fronts), true)
    add(buildInstances(unit, M.wallDark, plinths))
    add(buildInstances(unit, M.wallDark, darks))
    add(buildInstances(unit, M.warmPanel, panels))
    add(buildInstances(unit, M.goldSoft, strips))

    // ---------- colonnade ----------
    const shaftGeo = new RoundedBoxGeometry(0.95, 1, 0.95, 2, 0.12)
    geos.push(shaftGeo)
    const shafts: BoxInstance[] = []
    const caps: BoxInstance[] = []
    const pStrips: BoxInstance[] = []
    for (let i = 0; i < BAYS; i++) {
      const phi = L.pillarOffset + i * L.bay
      const [x, z] = polar(L.pillarR, phi)
      shafts.push({ p: [x, 8.5, z], s: [1, 17, 1], r: [0, phi, 0] })
      caps.push({ p: [x, 0.22, z], s: [1.35, 0.44, 1.35], r: [0, phi, 0] })
      caps.push({ p: [x, 16.7, z], s: [1.3, 0.6, 1.3], r: [0, phi, 0] })
      const [ix, iz] = polar(L.pillarR - 0.49, phi)
      pStrips.push({ p: [ix, 4.2, iz], s: [0.06, 7, 0.02], r: [0, phi, 0] })
      pStrips.push({ p: [ix, 12.8, iz], s: [0.06, 6.8, 0.02], r: [0, phi, 0] })
    }
    add(buildInstances(shaftGeo, M.pillar, shafts), true)
    add(buildInstances(unit, M.wallDark, caps), true)
    add(buildInstances(unit, M.goldGlow, pStrips))

    // ---------- balcony ----------
    const balc = lathe(
      [
        [19.5, L.balconyTop],
        [15.9, L.balconyTop],
        [15.7, L.balconyTop - 0.12],
        [15.7, L.balconyY + 0.1],
        [15.85, L.balconyY],
        [19.5, L.balconyY],
      ],
      segments,
    )
    geos.push(balc)
    add(new THREE.Mesh(balc, M.wallDark), true)
    const rail = new THREE.CylinderGeometry(15.8, 15.8, 1.05, segments, 1, true)
    rail.translate(0, L.balconyTop + 0.52, 0)
    geos.push(rail)
    group.add(new THREE.Mesh(rail, M.glass))
    const handrail = new THREE.TorusGeometry(15.8, 0.04, 6, segments)
    handrail.rotateX(Math.PI / 2)
    handrail.translate(0, L.balconyTop + 1.07, 0)
    geos.push(handrail)
    group.add(new THREE.Mesh(handrail, M.gold))
    const underGlow = lightRing(15.72, L.balconyY + 0.05, 0.07, segments)
    geos.push(underGlow)
    group.add(new THREE.Mesh(underGlow, M.goldGlow))

    // ---------- inscription band ----------
    const bandGeo = new THREE.CylinderGeometry(18.45, 18.45, L.bandH, segments, 1, true)
    bandGeo.translate(0, L.bandY, 0)
    geos.push(bandGeo)
    const bandMat = new THREE.MeshStandardMaterial({
      map: band.map,
      emissiveMap: band.emissive,
      emissive: new THREE.Color('#e0b874'),
      emissiveIntensity: 1.25,
      roughness: 0.5,
      metalness: 0.3,
      side: THREE.BackSide,
    })
    group.add(new THREE.Mesh(bandGeo, bandMat))
    for (const y of [L.bandY - L.bandH / 2 - 0.06, L.bandY + L.bandH / 2 + 0.06]) {
      const t = new THREE.TorusGeometry(18.4, 0.07, 6, segments)
      t.rotateX(Math.PI / 2)
      t.translate(0, y, 0)
      geos.push(t)
      group.add(new THREE.Mesh(t, M.gold))
    }

    // ---------- ring beam ----------
    const beam = lathe(
      [
        [19.6, L.beamY1],
        [15.2, L.beamY1],
        [15.2, L.beamY0 + 0.25],
        [15.45, L.beamY0],
        [19.6, L.beamY0],
      ],
      segments,
    )
    geos.push(beam)
    add(new THREE.Mesh(beam, M.wallDark), true)
    const beamGlow = lightRing(15.24, L.beamY0 + 0.55, 0.08, segments)
    geos.push(beamGlow)
    group.add(new THREE.Mesh(beamGlow, M.goldGlow))

    // ---------- stepped dome ----------
    const steps = 6
    const prof: [number, number][] = []
    const risers: THREE.BufferGeometry[] = []
    for (let i = 0; i <= steps; i++) {
      const r = 15.2 - i * ((15.2 - L.oculusR) / steps)
      const y = L.beamY1 + i * ((L.oculusY - L.beamY1) / steps)
      if (i > 0) {
        prof.push([r, y - (L.oculusY - L.beamY1) / steps])
        prof.push([r, y])
        risers.push(lightRing(r - 0.02, y - 0.18, 0.06, segments))
        const nose = new THREE.TorusGeometry(r, 0.045, 6, segments)
        nose.rotateX(Math.PI / 2)
        nose.translate(0, y - (L.oculusY - L.beamY1) / steps, 0)
        risers.push(nose)
      } else prof.push([r, y])
    }
    prof.push([L.oculusR, L.oculusY + 0.6])
    prof.push([L.oculusR + 1.2, L.oculusY + 0.6])
    const dome = lathe(prof, segments)
    geos.push(dome)
    add(new THREE.Mesh(dome, M.ceiling))
    risers.forEach((g) => {
      geos.push(g)
      group.add(new THREE.Mesh(g, M.goldGlow))
    })
    // radial ribs
    const ribs: BoxInstance[] = []
    const ribStrips: BoxInstance[] = []
    const r0 = 15.2
    const r1 = L.oculusR + 0.2
    const y0 = L.beamY1 - 0.2
    const y1 = L.oculusY - 0.15
    const len = Math.hypot(r0 - r1, y1 - y0)
    const tilt = Math.atan2(y1 - y0, r0 - r1)
    for (let i = 0; i < 16; i++) {
      const phi = L.pillarOffset + i * L.bay
      const [x, z] = polar((r0 + r1) / 2, phi)
      // local x of the box runs radially; rotate so it points inward and climbs
      const e = new THREE.Euler(0, phi + Math.PI / 2, tilt, 'YXZ')
      ribs.push({ p: [x, (y0 + y1) / 2, z], s: [len, 0.5, 0.36], r: [e.x, e.y, e.z] })
      if (i % 2 === 0) {
        const [sx, sz] = polar((r0 + r1) / 2 - 0.09, phi)
        ribStrips.push({ p: [sx, (y0 + y1) / 2 - 0.27, sz], s: [len * 0.96, 0.03, 0.06], r: [e.x, e.y, e.z] })
      }
    }
    const ribMesh = buildInstances(unit, M.wallDark, ribs)
    // Euler order matters for these instances: rebuild with YXZ
    const o = new THREE.Object3D()
    o.rotation.order = 'YXZ'
    ribs.forEach((it, i) => {
      o.position.set(...it.p)
      o.rotation.set(...(it.r ?? [0, 0, 0]))
      o.scale.set(...it.s)
      o.updateMatrix()
      ribMesh.setMatrixAt(i, o.matrix)
    })
    add(ribMesh)
    const ribGlow = buildInstances(unit, M.goldGlow, ribStrips)
    ribStrips.forEach((it, i) => {
      o.position.set(...it.p)
      o.rotation.set(...(it.r ?? [0, 0, 0]))
      o.scale.set(...it.s)
      o.updateMatrix()
      ribGlow.setMatrixAt(i, o.matrix)
    })
    group.add(ribGlow)

    // oculus rim (gold) and its halo
    const rim = new THREE.TorusGeometry(L.oculusR, 0.12, 8, segments)
    rim.rotateX(Math.PI / 2)
    rim.translate(0, L.oculusY, 0)
    geos.push(rim)
    group.add(new THREE.Mesh(rim, M.gold))
    const rimGlow = lightRing(L.oculusR - 0.03, L.oculusY + 0.3, 0.1, segments)
    geos.push(rimGlow)
    group.add(new THREE.Mesh(rimGlow, M.goldGlow))

    return { group, geos, bandMat }
  }, [M, shadows, segments, band])

  useEffect(
    () => () => {
      built.geos.forEach((g) => g.dispose())
      built.bandMat.dispose()
      band.map.dispose()
      band.emissive.dispose()
    },
    [built, band],
  )

  return <primitive object={built.group} />
}

export { BAY_W, OPEN_BAYS }
