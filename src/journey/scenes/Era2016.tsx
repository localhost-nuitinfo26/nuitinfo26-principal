import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { arcFrag, arcVert, atmoFrag, cityFrag, cityVert, earthVert, landMask, lonLatToVec } from '../../atrium/earth'
import { director } from '../../state/director'
import { journeyRuntime } from '../../state/journey'
import { useStore } from '../../state/store'
import { ERAS } from '../content'
import { JOURNEY_UI } from '../content/strings'
import { tube } from '../kit/builder'
import type { Palette } from '../kit/palette'
import { canvasTex, FONT, rand, tileTex, windowsTex } from '../kit/textures'
import { uiTex } from '../models/screens'
import { glassWall, SkyDome, turbine, useTurbines } from './common'
import { clickable, Dust, noCast, PlaceReady, Sign, Station, TimeDoor, useBuilt, usePalette, usePlaceLayout } from './kit'

/**
 * 2016 — The Connected World. A bright mid-2010s technology hall (≈ 26 × 24 m):
 * polished concrete, brushed-aluminium columns, glass partitions and a window
 * wall onto solar panels and wind turbines. At its centre, the Connected Planet:
 * a 4 m globe whose terminals send an (illustrative) message around the world.
 */
const X = 13
const ZF = 3.2
const ZB = -21
const H = 6.4
const GLOBE = { x: 0, y: 3.25, z: -9, r: 2 }
const rbox = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 3, r)

/** Major cities (approximate coordinates) for lights and the decorative network. */
const CITY_LL: [number, number][] = [
  [-15.98, 18.09], [-17.45, 14.69], [3.38, 6.52], [31.24, 30.04], [36.82, -1.29], [2.35, 48.86], [-0.13, 51.51], [55.27, 25.2], [72.88, 19.08], [103.82, 1.35],
  [139.69, 35.69], [151.21, -33.87], [-74.0, 40.71], [-46.63, -23.55], [-118.24, 34.05], [-87.63, 41.88], [-99.13, 19.43], [-58.38, -34.6], [-77.04, -12.05], [-43.17, -22.9],
  [13.4, 52.52], [12.5, 41.9], [-3.7, 40.42], [37.62, 55.75], [28.98, 41.01], [18.42, -33.92], [28.05, -26.2], [-7.59, 33.57], [10.18, 36.8], [3.06, 36.75],
  [116.4, 39.9], [121.47, 31.23], [114.17, 22.32], [126.98, 37.57], [77.21, 28.61], [88.36, 22.57], [106.85, -6.21], [100.5, 13.75], [144.96, -37.81], [174.76, -36.85],
  [-79.38, 43.65], [-123.12, 49.28], [46.68, 24.71], [51.39, 35.69], [44.37, 33.31], [32.58, 0.35], [38.75, 9.03], [-0.19, 5.6], [-4.03, 5.35], [15.32, -4.32],
]

/** Painted Earth (Natural Earth land mask, public domain) and a city-lights map. */
function earthTextures(P: Palette) {
  const W = 1024
  const { tex: mask, isLand } = landMask(W)
  mask.dispose()
  const r = rand(9)
  const day = canvasTex(W, W / 2, (ctx, w, h) => {
    const img = ctx.createImageData(w, h)
    for (let y = 0; y < h; y++) {
      const lat = 90 - ((y + 0.5) / h) * 180
      const a = Math.abs(lat)
      for (let x = 0; x < w; x++) {
        const lon = ((x + 0.5) / w) * 360 - 180
        let c: number[]
        if (isLand(lon, lat)) {
          if (a > 64) c = [232, 238, 242]
          else if (a > 15 && a < 33) c = [198, 174, 118]
          else if (a < 12) c = [70, 116, 62]
          else c = [104, 134, 80]
          const n = (r() - 0.5) * 16
          c = c.map((v) => v + n)
        } else {
          const d = 0.75 + 0.25 * Math.cos((lat * Math.PI) / 180)
          c = a > 74 ? [214, 226, 236] : [16 * d, 64 * d, 122 * d]
        }
        const i = (y * w + x) * 4
        img.data[i] = c[0]
        img.data[i + 1] = c[1]
        img.data[i + 2] = c[2]
        img.data[i + 3] = 255
      }
    }
    ctx.putImageData(img, 0, 0)
  })
  const night = canvasTex(W, W / 2, (ctx, w, h) => {
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, w, h)
    for (const [lon, lat] of CITY_LL) {
      const x = ((lon + 180) / 360) * w
      const y = ((90 - lat) / 180) * h
      const g = ctx.createRadialGradient(x, y, 0, x, y, 7)
      g.addColorStop(0, 'rgba(255,214,140,1)')
      g.addColorStop(1, 'rgba(255,190,90,0)')
      ctx.fillStyle = g
      ctx.fillRect(x - 7, y - 7, 14, 14)
      for (let k = 0; k < 8; k++) {
        const dx = (r() - 0.5) * 22
        const dy = (r() - 0.5) * 12
        if (!isLand(lon + (dx / w) * 360, lat - (dy / h) * 180)) continue
        ctx.fillStyle = 'rgba(255,205,120,0.8)'
        ctx.fillRect(x + dx, y + dy, 1.5, 1.5)
      }
    }
  })
  return { day: P.tex(day), night: P.tex(night) }
}

/** A great-circle arc lifted above the sphere, as points. */
function arcPoints(a: [number, number], b: [number, number], R: number, n = 28, lift = 0.16) {
  const va = lonLatToVec(a[0], a[1], 1)
  const vb = lonLatToVec(b[0], b[1], 1)
  const ang = va.angleTo(vb)
  const out: THREE.Vector3[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const v = new THREE.Vector3().copy(va).lerp(vb, t).normalize()
    out.push(v.multiplyScalar(R * (1 + Math.sin(Math.PI * t) * lift * Math.min(1, ang))))
  }
  return out
}

/** The Connected Planet: 4 m globe, city lights, a decorative network and the visitor's message route. */
function ConnectedPlanet({ P }: { P: Palette }) {
  const tilt = useRef<THREE.Group>(null)
  const spin = useRef<THREE.Group>(null)
  const built = useMemo(() => {
    const { day, night } = earthTextures(P)
    const R = GLOBE.r
    const earth = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), P.std('#ffffff', 0.62, 0, { map: day, emissiveMap: night, emissive: new THREE.Color('#ffcf85'), emissiveIntensity: 0.9 }))
    earth.castShadow = true
    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(R * 1.06, 64, 40),
      P.track(new THREE.ShaderMaterial({ vertexShader: earthVert, fragmentShader: atmoFrag, uniforms: { uCyan: { value: new THREE.Color('#7fc8ff') }, uPower: { value: 0.55 } }, side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })),
    )
    // city lights
    const cp: number[] = []
    const seeds: number[] = []
    const r = rand(4)
    for (const [lon, lat] of CITY_LL) {
      const v = lonLatToVec(lon, lat, R * 1.004)
      cp.push(v.x, v.y, v.z)
      seeds.push(r())
    }
    const cg = new THREE.BufferGeometry()
    cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3))
    cg.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1))
    const cityMat = P.track(new THREE.ShaderMaterial({ vertexShader: cityVert, fragmentShader: cityFrag, uniforms: { uTime: { value: 0 }, uSize: { value: 7 }, uPixelRatio: { value: 1 }, uGold: { value: new THREE.Color('#ffd27a') }, uPower: { value: 1 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))
    const cities = new THREE.Points(cg, cityMat)
    // decorative network (illustrative)
    const ap: number[] = []
    const at: number[] = []
    const as: number[] = []
    for (let i = 0; i < 26; i++) {
      const a = CITY_LL[Math.floor(r() * CITY_LL.length)]
      const b = CITY_LL[Math.floor(r() * CITY_LL.length)]
      if (a === b) continue
      const pts = arcPoints(a, b, R * 1.005, 32, 0.12)
      const s = r()
      for (let k = 0; k < pts.length - 1; k++) {
        ap.push(pts[k].x, pts[k].y, pts[k].z, pts[k + 1].x, pts[k + 1].y, pts[k + 1].z)
        at.push(k / (pts.length - 1), (k + 1) / (pts.length - 1))
        as.push(s, s)
      }
    }
    const ag = new THREE.BufferGeometry()
    ag.setAttribute('position', new THREE.Float32BufferAttribute(ap, 3))
    ag.setAttribute('aT', new THREE.Float32BufferAttribute(at, 1))
    ag.setAttribute('aSeed', new THREE.Float32BufferAttribute(as, 1))
    const arcMat = P.track(new THREE.ShaderMaterial({ vertexShader: arcVert, fragmentShader: arcFrag, uniforms: { uTime: { value: 0 }, uPower: { value: 0.75 }, uCyan: { value: new THREE.Color('#5fd0ff') }, uGold: { value: new THREE.Color('#ffd27a') } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))
    const arcs = new THREE.LineSegments(ag, arcMat)
    const routeMat = P.glow('#ffd27a', 2.6)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), P.glow('#ffffff', 3))
    const ringGeo = new THREE.RingGeometry(0.08, 0.13, 32)
    const ringMat = P.holo('#ffe2a0', 0.95)
    const ends = [new THREE.Mesh(ringGeo, ringMat), new THREE.Mesh(ringGeo, ringMat)]
    return { earth, atmo, cities, cityMat, arcs, arcMat, routeMat, head, ends, ringGeo }
  }, [P])
  useEffect(
    () => () => {
      for (const o of [built.earth, built.atmo, built.cities, built.arcs, built.head]) o.geometry.dispose()
      built.ringGeo.dispose()
    },
    [built],
  )
  const route = useRef<{ src: unknown; mesh: THREE.Mesh | null; curve: THREE.CatmullRomCurve3 | null; count: number; target: number }>({ src: null, mesh: null, curve: null, count: 0, target: 0 })
  const pr = useStore((s) => s.dpr)
  useFrame((state, dt) => {
    const d = Math.min(dt, 0.1)
    const t = state.clock.elapsedTime
    const motion = director.reduced ? 0.2 : 1
    built.cityMat.uniforms.uTime.value = t
    built.cityMat.uniforms.uPixelRatio.value = pr
    built.arcMat.uniforms.uTime.value = t * motion
    const rt = journeyRuntime
    const rr = route.current
    const sp = spin.current
    if (!sp) return
    // rebuild the message route when the terminal sends a new one
    if (rt.route !== rr.src) {
      rr.src = rt.route
      if (rr.mesh) {
        sp.remove(rr.mesh)
        rr.mesh.geometry.dispose()
        rr.mesh = null
        rr.curve = null
      }
      const p = rt.route.points
      if (p.length > 1) {
        const pts: THREE.Vector3[] = []
        for (let i = 0; i < p.length - 1; i++) {
          const seg = arcPoints(p[i], p[i + 1], GLOBE.r * 1.01, 24, 0.22)
          pts.push(...(i ? seg.slice(1) : seg))
        }
        rr.curve = new THREE.CatmullRomCurve3(pts)
        const g = new THREE.TubeGeometry(rr.curve, pts.length * 3, 0.026, 8, false)
        rr.count = g.index ? g.index.count : 0
        rr.mesh = new THREE.Mesh(g, built.routeMat)
        sp.add(rr.mesh)
        const a = lonLatToVec(p[0][0], p[0][1], GLOBE.r * 1.012)
        const b = lonLatToVec(p[p.length - 1][0], p[p.length - 1][1], GLOBE.r * 1.012)
        built.ends[0].position.copy(a)
        built.ends[0].lookAt(a.clone().multiplyScalar(2))
        built.ends[1].position.copy(b)
        built.ends[1].lookAt(b.clone().multiplyScalar(2))
        // turn the route's middle toward the visitor
        const mid = rr.curve.getPointAt(0.5)
        const camAng = Math.atan2(rt.cam.x - GLOBE.x, rt.cam.z - GLOBE.z)
        rr.target = camAng - Math.atan2(mid.x, mid.z)
      }
    }
    const active = !!rr.mesh
    for (const e of built.ends) e.visible = active
    built.head.visible = active && rt.route.t < 1
    if (active && rr.curve && rr.mesh) {
      const k = THREE.MathUtils.clamp(rt.route.t, 0, 1)
      rr.mesh.geometry.setDrawRange(0, Math.floor((k * rr.count) / 3) * 3)
      built.head.position.copy(rr.curve.getPointAt(Math.min(0.999, k)))
      // ease the globe so the route faces the visitor
      let diff = rr.target - sp.rotation.y
      diff = Math.atan2(Math.sin(diff), Math.cos(diff))
      sp.rotation.y += diff * Math.min(1, d * 1.6)
    } else sp.rotation.y += d * 0.06 * motion
  })
  return (
    <group position={[GLOBE.x, GLOBE.y, GLOBE.z]} {...clickable('installation')}>
      <group ref={tilt} rotation-z={0.2}>
        <group ref={spin}>
          <primitive object={built.earth} />
          <primitive object={built.cities} />
          <primitive object={built.arcs} />
          <primitive object={built.head} />
          <primitive object={built.ends[0]} />
          <primitive object={built.ends[1]} />
        </group>
      </group>
      <primitive object={built.atmo} />
    </group>
  )
}

/** Mid-2010s devices for the mobile gallery (original models). */
function tablet(P: Palette) {
  const g = new THREE.Group()
  const body = new THREE.Mesh(rbox(0.17, 0.24, 0.0075, 0.012), P.std('#1a1c20', 0.3, 0.5))
  body.position.y = 0.12
  g.add(body)
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.2), P.track(new THREE.MeshBasicMaterial({ map: P.tex(uiTex('lesson')), toneMapped: false })))
  s.position.set(0, 0.122, 0.0039)
  g.add(s)
  const btn = new THREE.Mesh(new THREE.CircleGeometry(0.006, 20), P.std('#33363c', 0.4))
  btn.position.set(0, 0.0105, 0.0039)
  g.add(btn)
  const cam = new THREE.Mesh(new THREE.CircleGeometry(0.002, 12), P.std('#08090b', 0.2))
  cam.position.set(0, 0.232, 0.0039)
  g.add(cam)
  g.rotation.x = -0.25
  return g
}
function laptop(P: Palette) {
  const g = new THREE.Group()
  const alu = P.std('#c9ccd1', 0.32, 0.85)
  const base = new THREE.Mesh(rbox(0.32, 0.016, 0.22, 0.006), alu)
  base.position.y = 0.008
  g.add(base)
  const kb = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.11), P.track(new THREE.MeshStandardMaterial({ map: P.tex(uiTex('keyboard')), roughness: 0.6 })))
  kb.rotation.x = -Math.PI / 2
  kb.position.set(0, 0.0165, -0.02)
  g.add(kb)
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.06), P.std('#b7bbc1', 0.4, 0.7))
  pad.rotation.x = -Math.PI / 2
  pad.position.set(0, 0.0166, 0.07)
  g.add(pad)
  const lid = new THREE.Group()
  lid.position.set(0, 0.016, -0.108)
  lid.rotation.x = -0.32
  const shell = new THREE.Mesh(rbox(0.32, 0.21, 0.008, 0.006), alu)
  shell.position.y = 0.105
  lid.add(shell)
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.18), P.track(new THREE.MeshBasicMaterial({ map: P.tex(uiTex('social')), toneMapped: false })))
  scr.position.set(0, 0.108, 0.0042)
  lid.add(scr)
  g.add(lid)
  return g
}
function smartwatch(P: Palette) {
  const g = new THREE.Group()
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.07, 24), P.std('#f2f2f0', 0.5))
  stand.rotation.z = Math.PI / 2
  stand.position.y = 0.035
  g.add(stand)
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.006, 8, 32, Math.PI * 1.6), P.std('#2b3340', 0.7))
  band.rotation.set(0, Math.PI / 2, -Math.PI * 0.3)
  band.position.y = 0.035
  g.add(band)
  const cse = new THREE.Mesh(rbox(0.012, 0.044, 0.038, 0.006), P.std('#9aa0a8', 0.25, 0.9))
  cse.position.set(0, 0.072, 0)
  cse.rotation.z = Math.PI / 2
  g.add(cse)
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.032, 0.038), P.track(new THREE.MeshBasicMaterial({ map: P.tex(uiTex('health')), toneMapped: false })))
  s.rotation.x = -Math.PI / 2
  s.position.set(0, 0.0785, 0)
  g.add(s)
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.006, 12), P.std('#9aa0a8', 0.25, 0.9))
  crown.rotation.z = Math.PI / 2
  crown.position.set(0.023, 0.072, 0.008)
  g.add(crown)
  return g
}
function vrHeadset(P: Palette) {
  const g = new THREE.Group()
  const skin = P.std('#e6e2dc', 0.7)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 18), skin)
  head.scale.set(0.9, 1.15, 1)
  head.position.y = 0.2
  g.add(head)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.1, 16), skin)
  neck.position.y = 0.06
  g.add(neck)
  const visor = new THREE.Mesh(rbox(0.19, 0.105, 0.09, 0.03), P.std('#f4f5f6', 0.35, 0.05))
  visor.position.set(0, 0.215, 0.1)
  g.add(visor)
  const face = new THREE.Mesh(rbox(0.17, 0.09, 0.02, 0.01), P.std('#2a2d33', 0.9))
  face.position.set(0, 0.215, 0.05)
  g.add(face)
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 8, 40), P.std('#30343a', 0.8))
  strap.rotation.x = Math.PI / 2
  strap.scale.set(1.05, 1.15, 1)
  strap.position.set(0, 0.215, 0.0)
  g.add(strap)
  const top = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.01, 8, 32, Math.PI), P.std('#30343a', 0.8))
  top.position.set(0, 0.215, 0.0)
  top.rotation.y = Math.PI / 2
  g.add(top)
  return g
}

/** The hall: shell, ceiling, window wall, galleries, server room, terminals. */
function useHall(P: Palette) {
  return useBuilt((b) => {
    const conc = P.tex(tileTex('concrete', 5))
    conc.repeat.set(7, 7)
    const floor = noCast(P.std('#9ea4aa', 0.24, 0, { map: conc, envMapIntensity: 1.0 }))
    const wall = noCast(P.std('#d4d9de', 0.85))
    const feature = noCast(P.std('#2a323d', 0.7, 0.1))
    const slab = noCast(P.std('#3a3f46', 0.9))
    const panel = noCast(P.std('#e4e7ea', 0.8))
    const light = noCast(P.glow('#f4f9ff', 1.6))
    const alu = P.std('#c3c8ce', 0.3, 0.9, { envMapIntensity: 1.1 })
    const darkAlu = P.std('#5a6068', 0.35, 0.8)
    const glass = P.glass('#dcecf8', 0.14)
    const white = P.std('#f4f5f6', 0.45, 0.05)
    const dark = P.std('#24282e', 0.5, 0.3)
    const D = ZF - ZB
    const cz = (ZF + ZB) / 2
    b.add(new THREE.PlaneGeometry(X * 2, D), floor, 0, 0, cz, 0, -Math.PI / 2)
    b.add(new THREE.PlaneGeometry(X * 2, D), slab, 0, H, cz, 0, Math.PI / 2)
    // left wall (solid) with a skirting
    b.add(new THREE.PlaneGeometry(D, H), wall, -X, H / 2, cz, Math.PI / 2)
    b.block(darkAlu, 0.04, 0.12, D, -X + 0.02, 0, cz)
    // front and back walls with portal openings
    for (const [z, ry, m] of [
      [ZB, 0, feature],
      [ZF, Math.PI, wall],
    ] as const) {
      b.add(new THREE.PlaneGeometry(X - 1.4, H), m, -(X + 1.4) / 2, H / 2, z, ry)
      b.add(new THREE.PlaneGeometry(X - 1.4, H), m, (X + 1.4) / 2, H / 2, z, ry)
      b.add(new THREE.PlaneGeometry(2.8, H - 3.1), m, 0, (H + 3.1) / 2, z, ry)
    }
    // light lines framing the exit on the graphite back wall
    for (const s of [-1, 1]) b.block(light, 0.05, H - 1.2, 0.02, s * 2.2, 0.3, ZB + 0.02)
    // right wall: solid front half, window wall behind (−8 → back)
    const WZ = -8
    b.add(new THREE.PlaneGeometry(ZF - WZ, H), wall, X, H / 2, (ZF + WZ) / 2, -Math.PI / 2)
    b.add(new THREE.PlaneGeometry(WZ - ZB, 0.45), wall, X, 0.225, (WZ + ZB) / 2, -Math.PI / 2)
    b.add(new THREE.PlaneGeometry(WZ - ZB, H - 4.9), wall, X, (H + 4.9) / 2, (WZ + ZB) / 2, -Math.PI / 2)
    b.add(new THREE.PlaneGeometry(WZ - ZB, 4.45), glass, X, 0.45 + 4.45 / 2, (WZ + ZB) / 2, -Math.PI / 2)
    for (let z = WZ; z >= ZB - 0.01; z -= 2.6) b.block(alu, 0.12, 4.45, 0.1, X - 0.05, 0.45, z)
    b.block(alu, 0.12, 0.08, WZ - ZB, X - 0.05, 2.6, (WZ + ZB) / 2)
    b.block(alu, 0.3, 0.06, WZ - ZB, X - 0.15, 0.45, (WZ + ZB) / 2)
    // suspended ceiling: panels with recessed lights, open over the globe (a light cove)
    for (let x = -X + 1.3; x < X; x += 2.6)
      for (let z = ZF - 1.3; z > ZB; z -= 2.6) {
        if (Math.hypot(x - GLOBE.x, z - GLOBE.z) < 4.6) continue
        b.block(panel, 2.45, 0.05, 2.45, x, H - 0.75, z)
        const k = Math.round((x + z) / 2.6)
        if (k % 2 === 0) b.block(light, 0.6, 0.012, 0.6, x, H - 0.762, z)
        else b.block(light, 2.0, 0.012, 0.12, x, H - 0.762, z)
      }
    b.add(new THREE.TorusGeometry(4.3, 0.06, 8, 96), light, GLOBE.x, H - 0.78, GLOBE.z, 0, Math.PI / 2)
    b.add(new THREE.CylinderGeometry(4.5, 4.5, 0.5, 64, 1, true), panel, GLOBE.x, H - 0.55, GLOBE.z)
    // brushed-aluminium columns
    for (const [x, z] of [
      [-5.4, -1.4],
      [5.4, -1.4],
      [-5.4, -16.6],
      [5.4, -16.6],
      [-10.4, -9.5],
      [10.4, -9.5],
    ]) {
      b.cyl(alu, 0.22, 0.22, H - 0.75, x, 0, z, 24, true)
      b.cyl(darkAlu, 0.3, 0.3, 0.1, x, 0, z, 24)
    }
    // glass partitions between the front and back galleries
    glassWall(b, glass, alu, -X, -9.5, -6.4, -9.5, 2.8)
    glassWall(b, glass, alu, 6.4, -9.5, X, -9.5, 2.8)

    // ---- the Connected Planet: pedestal, railing, terminals
    b.cyl(P.std('#2a2f36', 0.35, 0.6), 2.5, 2.7, 0.42, GLOBE.x, 0, GLOBE.z, 64)
    b.cyl(P.std('#d4b477', 0.3, 1), 2.52, 2.52, 0.02, GLOBE.x, 0.42, GLOBE.z, 64)
    b.cyl(P.glow('#7fc8ff', 1.4), 2.2, 2.2, 0.012, GLOBE.x, 0.432, GLOBE.z, 64)
    b.cyl(alu, 0.32, 0.5, GLOBE.y - GLOBE.r - 0.38, GLOBE.x, 0.42, GLOBE.z, 32)
    b.collideCircle(GLOBE.x, GLOBE.z, 3.35)
    const rail = P.std('#b9bfc6', 0.25, 0.9)
    b.add(new THREE.TorusGeometry(3.15, 0.03, 8, 96), rail, GLOBE.x, 0.95, GLOBE.z, 0, Math.PI / 2)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      b.cyl(rail, 0.02, 0.02, 0.95, GLOBE.x + Math.sin(a) * 3.15, 0, GLOBE.z + Math.cos(a) * 3.15, 8)
    }
    const kioskScreen = P.track(new THREE.MeshBasicMaterial({ map: P.tex(terminalTex()), toneMapped: false }))
    for (const s of [-1, 1]) {
      const x = s * 2.9
      const z = -5.3
      const ry = s * 0.35
      b.block(white, 0.6, 0.95, 0.45, x, 0, z, ry, true)
      b.add(new THREE.BoxGeometry(0.66, 0.44, 0.05), dark, x + Math.sin(ry) * 0.05, 1.12, z + Math.cos(ry) * 0.05, ry, -0.6)
      b.add(new THREE.PlaneGeometry(0.6, 0.38), kioskScreen, x + Math.sin(ry) * 0.075, 1.135, z + Math.cos(ry) * 0.075, ry, -0.6)
    }

    // ---- mobile gallery (front left): pedestals with glass covers
    for (const [x, z] of [
      [-9.0, -3.2],
      [-11.0, -3.2],
      [-8.0, -6.4],
      [-10.2, -6.4],
    ]) {
      b.block(white, 0.52, 1.0, 0.52, x, 0, z, 0, true)
      b.block(darkAlu, 0.54, 0.03, 0.54, x, 1.0, z)
      b.add(new THREE.BoxGeometry(0.48, 0.48, 0.48), glass, x, 1.27, z)
    }
    // printed wall graphic band
    b.block(P.std('#1d4f86', 0.7), 0.03, 1.4, 7.6, -X + 0.03, 2.1, -4.8)

    // ---- learning and communication (front right): table, laptops, stools, video wall
    b.block(P.std('#e8e2d6', 0.55), 3.2, 0.05, 1.0, 9.6, 0.74, -6.6, 0, true)
    for (const x of [8.3, 10.9]) b.block(darkAlu, 0.06, 0.74, 0.9, x, 0, -6.6)
    for (const x of [8.6, 9.6, 10.6]) {
      b.cyl(P.std('#d9573e', 0.6), 0.2, 0.2, 0.05, x, 0.62, -5.75, 20)
      b.cyl(darkAlu, 0.025, 0.025, 0.62, x, 0, -5.75, 8)
      b.cyl(P.std('#3f8fd0', 0.6), 0.2, 0.2, 0.05, x, 0.62, -7.45, 20)
      b.cyl(darkAlu, 0.025, 0.025, 0.62, x, 0, -7.45, 8)
    }
    const videoWall = P.track(new THREE.MeshBasicMaterial({ map: P.tex(uiTex('lesson')), toneMapped: false, color: new THREE.Color(1.05, 1.05, 1.05) }))
    b.block(dark, 0.08, 2.0, 3.6, X - 0.05, 1.3, -3.6)
    b.add(new THREE.PlaneGeometry(3.4, 1.85), videoWall, X - 0.1, 2.3, -3.6, -Math.PI / 2)
    // benches facing the video wall
    for (const z of [-2.6, -4.6]) b.block(P.std('#6b5a48', 0.6), 0.5, 0.45, 1.6, 10.6, 0, z, 0, true)

    // ---- renewable energy (back right): low platform for the exhibit, info stand
    b.cyl(P.std('#dfe4e8', 0.5), 1.7, 1.75, 0.12, 8.4, 0, -14.6, 48, true)
    b.block(white, 0.08, 1.3, 0.9, 11.2, 0, -12.2, -0.4, true)

    // ---- cloud gallery (back left): the server room behind glass
    const RX0 = -X
    const RX1 = -6.6
    const RZ0 = -11.2
    const RZ1 = ZB
    b.block(P.std('#30353c', 0.6, 0.3, { map: P.tex(tileTex('ceiling', 3)) }), RX1 - RX0, 0.1, RZ0 - RZ1, (RX0 + RX1) / 2, 0, (RZ0 + RZ1) / 2)
    glassWall(b, glass, alu, RX1, RZ0, RX1, RZ1, 3.4, false)
    glassWall(b, glass, alu, RX0, RZ0, RX1, RZ0, 3.4, false)
    b.block(darkAlu, RX1 - RX0, 0.1, RZ0 - RZ1, (RX0 + RX1) / 2, 3.4, (RZ0 + RZ1) / 2)
    b.collideBox((RX0 + RX1) / 2, (RZ0 + RZ1) / 2, RX1 - RX0 + 0.3, RZ0 - RZ1 + 0.3)
    const rack = P.std('#1d2026', 0.45, 0.6)
    const ledTex = P.tex(uiTex('servers'))
    const ledFace = P.track(new THREE.MeshStandardMaterial({ map: ledTex, emissiveMap: ledTex, emissive: '#ffffff', emissiveIntensity: 0.8, roughness: 0.5, metalness: 0.4 }))
    ledFace.userData.led = true
    for (const x of [-11.9, -9.9, -7.9]) {
      for (let z = -12.6; z > -20.3; z -= 0.64) {
        b.block(rack, 0.95, 2.1, 0.6, x, 0.1, z)
        b.add(new THREE.PlaneGeometry(0.56, 1.95), ledFace, x + 0.476, 1.15, z, Math.PI / 2)
      }
      // overhead cable tray
      b.block(P.std('#e3b23c', 0.5, 0.4), 0.4, 0.06, 7.8, x, 2.55, -16.3)
    }
    const cable = P.std('#2f6fc0', 0.6)
    for (let i = 0; i < 5; i++) b.add(tube([new THREE.Vector3(-11.9, 2.6, -13 - i * 1.4), new THREE.Vector3(-10.9, 2.95, -13.2 - i * 1.4), new THREE.Vector3(-9.9, 2.6, -13 - i * 1.4)], 0.022, 16, 5), cable)
    for (let i = 0; i < 5; i++) b.add(tube([new THREE.Vector3(-9.9, 2.6, -13.4 - i * 1.4), new THREE.Vector3(-8.9, 2.9, -13.6 - i * 1.4), new THREE.Vector3(-7.9, 2.6, -13.4 - i * 1.4)], 0.022, 16, 5), P.std('#e0e3e6', 0.6))
    // cooling unit and network switch cabinet
    b.block(P.std('#dfe3e7', 0.5, 0.2), 1.6, 2.2, 0.8, -10.0, 0.1, -20.4)
    b.block(P.std('#9aa2ab', 0.5, 0.5), 1.4, 0.04, 0.02, -10.0, 1.6, -19.99)
    // "how the cloud works" kiosk outside the glass
    b.block(white, 0.5, 1.0, 0.4, -5.8, 0, -16.6, Math.PI / 2, true)
    b.add(new THREE.PlaneGeometry(0.44, 0.3), P.track(new THREE.MeshBasicMaterial({ map: P.tex(uiTex('servers')), toneMapped: false })), -5.58, 1.15, -16.6, Math.PI / 2, -0.5)
  }, [P])
}

/** The kiosk screen: an (original) message-sending interface over a world map. */
function terminalTex() {
  return canvasTex(512, 320, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#0d2a4a')
    g.addColorStop(1, '#09182c')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#1e4e7e'
    for (let y = 70; y < h - 40; y += 8) for (let x = 20; x < w - 20; x += 8) if (Math.sin(x * 0.03) * Math.cos(y * 0.05) + Math.sin(x * 0.011 + y * 0.02) > 0.4) ctx.fillRect(x, y, 5, 5)
    // envelope icon (no text: the screen reads the same in every language)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 3
    ctx.strokeRect(24, 18, 52, 34)
    ctx.beginPath()
    ctx.moveTo(24, 18)
    ctx.lineTo(50, 40)
    ctx.lineTo(76, 18)
    ctx.stroke()
    ctx.fillStyle = '#ffd27a'
    ctx.beginPath()
    ctx.arc(150, 170, 7, 0, Math.PI * 2)
    ctx.arc(400, 140, 7, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#ffd27a'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(150, 170)
    ctx.quadraticCurveTo(275, 60, 400, 140)
    ctx.stroke()
    ctx.fillStyle = '#5fd0ff'
    ctx.fillRect(22, h - 52, 150, 34)
    ctx.fillStyle = '#04121f'
    ctx.beginPath()
    ctx.moveTo(86, h - 45)
    ctx.lineTo(106, h - 35)
    ctx.lineTo(86, h - 25)
    ctx.fill()
  })
}

/** The view through the window wall: plaza, solar field, turbines and a skyline. */
function useOutside(P: Palette) {
  return useBuilt((b) => {
    b.add(new THREE.PlaneGeometry(140, 140), noCast(P.std('#b9b4a6', 0.9)), X + 70, -0.02, -10, 0, -Math.PI / 2)
    b.add(new THREE.PlaneGeometry(10, 40), noCast(P.std('#7a9a5a', 0.9)), X + 9, -0.01, -10, 0, -Math.PI / 2)
    const cells = P.track(new THREE.MeshStandardMaterial({ map: P.tex(uiTex('cells')), roughness: 0.25, metalness: 0.4 }))
    const metal = P.std('#a9b1ba', 0.35, 0.8)
    for (let row = 0; row < 6; row++)
      for (let k = 0; k < 4; k++) {
        const x = X + 5 + row * 2.2
        const z = -10 - k * 3.2
        b.add(new THREE.BoxGeometry(1.4, 0.04, 2.9), cells, x, 0.9, z, 0, 0, 0.5)
        b.block(metal, 0.06, 0.8, 0.06, x - 0.3, 0, z)
      }
    const facades = [windowsTex({ cols: 6, rows: 14, frame: '#c9d2da', lit: '#f2f6fa', dark: '#6d8aa6', seed: 3 }), windowsTex({ cols: 5, rows: 12, frame: '#a9b6c3', lit: '#e6edf3', dark: '#56708c', seed: 8 })].map((t) => P.tex(t))
    const fm = facades.map((t) => P.std('#ffffff', 0.4, 0.3, { map: t }))
    const r = rand(5)
    for (let i = 0; i < 14; i++) {
      const w = 6 + r() * 8
      const h = 14 + r() * 40
      b.block(fm[i % 2], w, h, w, X + 45 + r() * 45, 0, -50 + i * 7 + r() * 3)
    }
    const tower = P.std('#eef1f3', 0.4, 0.1)
    const rotors = [
      [X + 28, -2, 24],
      [X + 36, -16, 28],
      [X + 30, -30, 22],
      [X + 44, 8, 30],
    ].map(([x, z, h]) => turbine(b, P, tower, x, z, h, -Math.PI / 2))
    return rotors
  }, [P])
}

export default function Era2016() {
  const P = usePalette()
  const lang = useStore((s) => s.lang)
  const t = JOURNEY_UI[lang]
  const g = t.scene.galleries
  const hall = useHall(P)
  const outside = useOutside(P)
  const props = useMemo(
    () => ({
      tablet: tablet(P),
      laptop: laptop(P),
      watch: smartwatch(P),
      vr: vrHeadset(P),
    }),
    [P],
  )
  // LEDs of the server room blink; faster during the cloud demonstration
  const leds = useMemo(() => {
    const l: THREE.MeshStandardMaterial[] = []
    hall.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
      if (m?.userData?.led && !l.includes(m)) l.push(m)
    })
    return l
  }, [hall])
  const flow = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-5.6, 1.2, -16.6),
      new THREE.Vector3(-6.2, 3.0, -16.0),
      new THREE.Vector3(-7.9, 2.75, -15.2),
      new THREE.Vector3(-9.9, 2.75, -14.4),
      new THREE.Vector3(-11.9, 2.75, -13.6),
      new THREE.Vector3(-11.4, 1.6, -13.3),
      new THREE.Vector3(-9.4, 1.4, -14.0),
      new THREE.Vector3(-7.4, 1.4, -16.0),
      new THREE.Vector3(-5.6, 1.2, -16.6),
    ])
    const n = 48
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3))
    const mat = P.track(new THREE.PointsMaterial({ color: new THREE.Color('#7fd8ff').multiplyScalar(2.2), size: 0.08, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
    return { curve, n, pts: new THREE.Points(geo, mat), mat }
  }, [P])
  useEffect(() => () => flow.pts.geometry.dispose(), [flow])
  useTurbines(outside.group)
  useFrame((state) => {
    const now = performance.now() / 1000
    const since = now - (journeyRuntime.demos.servers ?? -99)
    const boost = since < 12 ? 1 : 0
    const tt = state.clock.elapsedTime
    for (const m of leds) m.emissiveIntensity = 0.55 + 0.35 * Math.max(0, Math.sin(tt * (boost ? 22 : 5))) + boost * 0.4
    const pos = flow.pts.geometry.attributes.position as THREE.BufferAttribute
    const speed = boost ? 0.12 : 0.03
    for (let i = 0; i < flow.n; i++) {
      const u = (tt * speed + i / flow.n) % 1
      const p = flow.curve.getPointAt(u)
      pos.setXYZ(i, p.x, p.y, p.z)
    }
    pos.needsUpdate = true
    flow.mat.opacity = boost ? 0.95 : 0.35
    // props turn slowly in their cases
    const k = director.reduced ? 0.1 : 0.4
    props.tablet.rotation.y = Math.sin(tt * k) * 0.6
    props.laptop.rotation.y = tt * k * 0.5
    props.watch.rotation.y = tt * k
    props.vr.rotation.y = Math.sin(tt * k * 0.7) * 0.8
  })

  usePlaceLayout('2016', true, () => ({
    walk: { minX: -X + 0.4, maxX: X - 0.4, minZ: ZB + 0.4, maxZ: ZF - 0.4 },
    boxes: [...hall.boxes, { x: -7.0, z: -3.2, hx: 0.34, hz: 0.34, rot: 0 }, { x: -5.4, z: -13.4, hx: 0.6, hz: 0.75, rot: 0 }, { x: 8.0, z: -3.4, hx: 0.75, hz: 0.35, rot: -0.5 }],
    circles: [...hall.circles],
    interactables: [
      { id: 'installation', x: GLOBE.x, y: 2.2, z: GLOBE.z, range: 6.2, facing: 0.55, view: 8.5 },
      { id: 'experience', x: -2.9, y: 1.15, z: -5.3, range: 2.6, facing: 0.5, view: 9.5, frame: { x: GLOBE.x, y: GLOBE.y - 0.2, z: GLOBE.z } },
      { id: 'artifact:2016-smartphone', x: -7.0, y: 1.2, z: -3.2, range: 2.6, facing: 0.55 },
      { id: 'artifact:2016-smartphone', x: -9.0, y: 1.2, z: -3.2, range: 2.2, facing: 0.6 },
      { id: 'artifact:2016-smartphone', x: -11.0, y: 1.2, z: -3.2, range: 2.2, facing: 0.6 },
      { id: 'artifact:2016-smartphone', x: -8.0, y: 1.2, z: -6.4, range: 2.2, facing: 0.6 },
      { id: 'artifact:2016-smartphone', x: -10.2, y: 1.2, z: -6.4, range: 2.2, facing: 0.6 },
      { id: 'artifact:2016-cloud', x: -5.4, y: 1.2, z: -13.4, range: 2.8, facing: 0.55 },
      { id: 'demo:servers', x: -5.8, y: 1.2, z: -16.6, range: 2.4, facing: 0.55 },
      { id: 'artifact:2016-communities', x: 8.0, y: 1.3, z: -3.4, range: 2.8, facing: 0.55 },
      { id: 'artifact:2016-energy', x: 8.4, y: 1.0, z: -14.6, range: 3.2, facing: 0.55 },
      { id: 'next', x: 0, y: 1.4, z: ZB + 0.2, range: 3.4, facing: 0.55 },
      { id: 'door', x: 0, y: 1.4, z: ZF - 0.2, range: 3.4, facing: 0.55 },
    ],
  }))

  const signOpts = { bg: '#ffffff', fg: '#16324f', font: FONT.sans, weight: '700' }
  return (
    <group>
      <SkyDome top="#7fb2e0" horizon="#e3eef6" bottom="#c9c6bc" sun={{ dir: [14, 9, 3], color: '#fff2d8' }} />
      <primitive object={hall.group} />
      <primitive object={outside.group} />
      <ConnectedPlanet P={P} />
      <primitive object={flow.pts} />
      {/* artifacts */}
      <Station id="2016-smartphone" model="smartphone2016" P={P} x={-7.0} z={-3.2} plinth="square" color="#8fc8ff" />
      <Station id="2016-cloud" model="servers2016" P={P} x={-5.4} z={-13.4} ry={Math.PI / 2} plinth="none" color="#8fc8ff" />
      <Station id="2016-communities" model="social2016" P={P} x={8.0} z={-3.4} ry={-0.5} plinth="none" color="#8fc8ff" />
      <Station id="2016-energy" model="solar2016" P={P} x={8.4} z={-14.6} y={0.12} ry={-0.7} plinth="none" color="#8fc8ff" />
      {/* the rest of the mobile gallery: tablet, laptop, smartwatch, VR headset (part of the mobile exhibit) */}
      <group position={[-9.0, 1.06, -3.2]} scale={2} {...clickable('artifact:2016-smartphone')}>
        <primitive object={props.tablet} />
      </group>
      <group position={[-11.0, 1.04, -3.2]} scale={1.3} {...clickable('artifact:2016-smartphone')}>
        <primitive object={props.laptop} />
      </group>
      <group position={[-8.0, 1.04, -6.4]} scale={3} {...clickable('artifact:2016-smartphone')}>
        <primitive object={props.watch} />
      </group>
      <group position={[-10.2, 1.03, -6.4]} scale={1.15} {...clickable('artifact:2016-smartphone')}>
        <primitive object={props.vr} />
      </group>
      {/* signage */}
      <Sign key={`m-${lang}`} P={P} lines={[g.mobile]} w={4.2} h={0.5} pos={[-X + 0.06, 3.4, -4.8]} ry={Math.PI / 2} opts={{ ...signOpts, bg: '#1d4f86', fg: '#ffffff' }} />
      <Sign key={`c-${lang}`} P={P} lines={[g.cloud]} w={3.2} h={0.42} pos={[-6.55, 3.75, -14.0]} ry={Math.PI / 2} opts={signOpts} />
      <Sign key={`l-${lang}`} P={P} lines={[g.learning]} w={4.2} h={0.46} pos={[X - 0.12, 3.75, -3.6]} ry={-Math.PI / 2} opts={signOpts} />
      <Sign key={`r-${lang}`} P={P} lines={[g.renewables]} w={4} h={0.5} pos={[X - 0.12, 5.15, -14.6]} ry={-Math.PI / 2} opts={{ ...signOpts, bg: '#2f6b3a', fg: '#ffffff' }} />
      <Sign key={`p-${lang}`} P={P} lines={[g.planet]} w={3.4} h={0.42} pos={[0, 1.55, -5.62]} opts={{ ...signOpts, bg: '#0d2a4a', fg: '#ffd27a', font: FONT.display }} />
      <Sign key={`i-${lang}`} P={P} lines={[t.scene.illustrative]} w={2.4} h={0.16} pos={[0, 0.3, -6.23]} rx={-0.25} opts={{ bg: '#0d2a4a', fg: '#cfe6ff', font: FONT.sans }} />
      <Sign key={`e-${lang}`} P={P} lines={[ERAS['2016'].text[lang].experience.title]} w={1.2} h={0.15} pos={[-2.82, 1.5, -5.1]} ry={0.35} opts={{ ...signOpts, bg: '#5fd0ff', fg: '#04121f' }} />
      {/* portals: on to 2026, back to the corridor */}
      <TimeDoor id="next" P={P} pos={[0, 0, ZB + 0.08]} color="#3fd0ff" label={`2026 — ${ERAS['2026'].text[lang].title}`} w={2.4} h={2.95} />
      <TimeDoor id="door" P={P} pos={[0, 0, ZF - 0.08]} ry={Math.PI} color="#d4b477" label={t.hud.corridor} w={2.4} h={2.95} />
      <Dust count={140} box={[-X + 0.5, X - 0.5, 0.3, 5, ZB + 0.5, ZF - 0.5]} color="#e8f2ff" size={2.2} />
      <PlaceReady place="2016" />
    </group>
  )
}
