import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { PALETTE } from '../config/theme'
import { atriumRuntime } from '../state/atrium'
import { director } from '../state/director'
import { ATRIUM_LAYOUT as L } from './layout'
import type { AtriumMaterials } from './materials'
import { textTexture } from './textures'
import { arcFrag, arcVert, atmoFrag, beamFrag, beamVert, cityFrag, cityVert, earthFrag, earthVert, landMask, lonLatToVec, riseFrag, riseVert, seeded } from './earth'

const R = L.core.globeR
const GY = L.core.globeY
const BASE = L.dais.h

interface Props {
  M: AtriumMaterials
  particles: number
  segments: number
  shadows: boolean
  onSelect: () => void
}

const additive = (opts: THREE.ShaderMaterialParameters) =>
  new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, ...opts })

/**
 * The Humanity Core: a holographic Earth above a pedestal. Continents in dots of
 * light (Natural Earth land mask), a graticule, city lights, animated connection
 * arcs, three orbiting year rings and particles rising from the projector.
 */
export function HumanityCore({ M, particles, segments, shadows, onSelect }: Props) {
  const gl = useThree((s) => s.gl)
  const globe = useRef<THREE.Group>(null)
  const rings = useRef<THREE.Group[]>([])
  const light = useRef<THREE.PointLight>(null)
  const hover = useRef(0)

  const built = useMemo(() => {
    const { tex: land, isLand } = landMask(1024)
    const cyan = new THREE.Color(PALETTE.cyan)
    const ivory = new THREE.Color(PALETTE.ivory)
    const gold = new THREE.Color(PALETTE.gold)
    const geos: THREE.BufferGeometry[] = []
    const mats: THREE.Material[] = []
    const texs: THREE.Texture[] = [land]

    const earthGeo = new THREE.SphereGeometry(R, Math.max(64, segments / 2), Math.max(40, segments / 3))
    const earthMat = additive({
      vertexShader: earthVert,
      fragmentShader: earthFrag,
      side: THREE.DoubleSide,
      uniforms: { uLand: { value: land }, uTime: { value: 0 }, uPower: { value: 1 }, uScan: { value: 0 }, uCyan: { value: cyan }, uIvory: { value: ivory }, uDeep: { value: new THREE.Color('#0a3a66') } },
    })
    const atmoGeo = new THREE.SphereGeometry(R * 1.1, 48, 32)
    const atmoMat = additive({ vertexShader: earthVert, fragmentShader: atmoFrag, side: THREE.BackSide, uniforms: { uCyan: { value: cyan }, uPower: { value: 1 } } })
    geos.push(earthGeo, atmoGeo)
    mats.push(earthMat, atmoMat)

    // city lights: sample the land mask (denser in temperate latitudes)
    const rnd = seeded(2046)
    const cities: THREE.Vector3[] = []
    let guard = 0
    while (cities.length < 520 && guard++ < 40000) {
      const lon = rnd() * 360 - 180
      const lat = Math.asin(rnd() * 2 - 1) * (180 / Math.PI)
      if (Math.abs(lat) > 70 || !isLand(lon, lat)) continue
      if (Math.abs(lat) < 15 && rnd() < 0.5) continue
      cities.push(lonLatToVec(lon, lat, R * 1.006))
    }
    const cityGeo = new THREE.BufferGeometry().setFromPoints(cities)
    cityGeo.setAttribute('aSeed', new THREE.BufferAttribute(Float32Array.from(cities, () => rnd()), 1))
    const cityMat = additive({ vertexShader: cityVert, fragmentShader: cityFrag, uniforms: { uTime: { value: 0 }, uSize: { value: 26 }, uPixelRatio: { value: 1 }, uGold: { value: gold }, uPower: { value: 1 } } })
    geos.push(cityGeo)
    mats.push(cityMat)

    // connection arcs between cities (great circles lifted above the surface)
    const pos: number[] = []
    const ts: number[] = []
    const seeds: number[] = []
    const a = new THREE.Vector3()
    const b = new THREE.Vector3()
    const p = new THREE.Vector3()
    const q = new THREE.Vector3()
    const SEG = 40
    for (let k = 0; k < 30; k++) {
      a.copy(cities[Math.floor(rnd() * 80)]).normalize()
      b.copy(cities[Math.floor(rnd() * cities.length)]).normalize()
      const ang = a.angleTo(b)
      if (ang < 0.35) continue
      const lift = 0.06 + ang * 0.12
      const s = rnd()
      for (let i = 0; i < SEG; i++) {
        for (const t of [i / SEG, (i + 1) / SEG]) {
          // slerp between the two directions
          const sinA = Math.sin(ang)
          p.copy(a).multiplyScalar(Math.sin((1 - t) * ang) / sinA)
          q.copy(b).multiplyScalar(Math.sin(t * ang) / sinA)
          p.add(q).normalize().multiplyScalar(R * (1.01 + Math.sin(t * Math.PI) * lift))
          pos.push(p.x, p.y, p.z)
          ts.push(t)
          seeds.push(s)
        }
      }
    }
    const arcGeo = new THREE.BufferGeometry()
    arcGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    arcGeo.setAttribute('aT', new THREE.Float32BufferAttribute(ts, 1))
    arcGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1))
    const arcMat = additive({ vertexShader: arcVert, fragmentShader: arcFrag, uniforms: { uTime: { value: 0 }, uPower: { value: 1 }, uCyan: { value: cyan }, uGold: { value: gold } } })
    geos.push(arcGeo)
    mats.push(arcMat)

    // orbiting year rings
    const ringDefs = [
      { r: 3.35, tilt: [0.42, 0, 0.18], speed: 0.07, years: ['2006', '2026'], color: PALETTE.cyan },
      { r: 3.78, tilt: [-0.28, 0, -0.34], speed: -0.05, years: ['2016', '2036'], color: PALETTE.gold },
      { r: 4.2, tilt: [0.12, 0, 0.5], speed: 0.035, years: ['2046'], color: PALETTE.ivory },
    ]
    const ringMats = ringDefs.map((d) => new THREE.MeshBasicMaterial({ color: new THREE.Color(d.color).multiplyScalar(1.6), toneMapped: false, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }))
    const ringGeos = ringDefs.map((d) => new THREE.TorusGeometry(d.r, 0.014, 6, segments))
    const tickGeo = new THREE.SphereGeometry(0.05, 10, 8)
    geos.push(...ringGeos, tickGeo)
    mats.push(...ringMats)
    const labels = ringDefs.map((d) =>
      d.years.map((y) => {
        const { tex, aspect } = textTexture(y, { size: 96, spacing: 0.1, padding: 0.3, glow: 12 })
        texs.push(tex)
        const m = new THREE.SpriteMaterial({ map: tex, color: new THREE.Color(d.color).multiplyScalar(1.8), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
        mats.push(m)
        return { m, aspect }
      }),
    )

    // rising particles
    const pp = new Float32Array(particles * 3)
    for (let i = 0; i < particles; i++) {
      pp[i * 3] = rnd() * Math.PI * 2
      pp[i * 3 + 1] = 0.3 + Math.sqrt(rnd()) * 1.9
      pp[i * 3 + 2] = rnd()
    }
    const riseGeo = new THREE.BufferGeometry()
    riseGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(particles * 3), 3))
    riseGeo.setAttribute('aP', new THREE.BufferAttribute(pp, 3))
    riseGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 6, 0), 8)
    const riseMat = additive({ vertexShader: riseVert, fragmentShader: riseFrag, uniforms: { uTime: { value: 0 }, uSize: { value: 22 }, uPixelRatio: { value: 1 }, uMotion: { value: 1 }, uCyan: { value: cyan }, uPower: { value: 1 } } })
    geos.push(riseGeo)
    mats.push(riseMat)

    // pedestal
    const ped = new THREE.LatheGeometry(
      (
        [
          [0, 0],
          [2.6, 0],
          [2.6, 0.3],
          [2.25, 0.36],
          [1.8, 1.22],
          [2.12, 1.36],
          [2.12, 1.58],
          [1.5, 1.66],
          [0, 1.66],
        ] as const
      ).map(([r, y]) => new THREE.Vector2(r, y)),
      segments,
    )
    const pedRing = new THREE.CylinderGeometry(2.125, 2.125, 0.05, segments, 1, true)
    pedRing.translate(0, 1.47, 0)
    const lens = new THREE.CircleGeometry(1.4, segments)
    lens.rotateX(-Math.PI / 2)
    lens.translate(0, 1.665, 0)
    const lensMat = new THREE.MeshBasicMaterial({ color: cyan.clone().multiplyScalar(1.4), toneMapped: false })
    geos.push(ped, pedRing, lens)
    mats.push(lensMat)

    // projector cone from the pedestal to the globe
    const coneGeo = new THREE.CylinderGeometry(1.9, 1.1, GY - R - 1.66 - BASE + 0.6, 48, 1, true)
    coneGeo.translate(0, BASE + 1.66 + (GY - R - 1.66 - BASE + 0.6) / 2, 0)
    const coneMat = additive({ vertexShader: beamVert, fragmentShader: beamFrag, side: THREE.DoubleSide, uniforms: { uColor: { value: cyan.clone().multiplyScalar(0.55) }, uPower: { value: 1 }, uTime: { value: 0 }, uBottom: { value: 0.15 }, uTop: { value: 0.6 } } })
    // skylight shaft from the oculus down to the globe
    const shaftH = L.oculusY - (GY + R * 0.4)
    const shaftGeo = new THREE.CylinderGeometry(L.oculusR - 0.2, R * 0.9, shaftH, 48, 1, true)
    shaftGeo.translate(0, GY + R * 0.4 + shaftH / 2, 0)
    const shaftMat = additive({ vertexShader: beamVert, fragmentShader: beamFrag, side: THREE.DoubleSide, uniforms: { uColor: { value: new THREE.Color('#9fc4ff').multiplyScalar(0.22) }, uPower: { value: 1 }, uTime: { value: 0 }, uBottom: { value: 0.5 }, uTop: { value: 0.08 } } })
    geos.push(coneGeo, shaftGeo)
    mats.push(coneMat, shaftMat)

    return { earthGeo, earthMat, atmoGeo, atmoMat, cityGeo, cityMat, arcGeo, arcMat, ringDefs, ringGeos, ringMats, tickGeo, labels, riseGeo, riseMat, ped, pedRing, lens, lensMat, coneGeo, coneMat, shaftGeo, shaftMat, geos, mats, texs }
  }, [particles, segments])

  useEffect(
    () => () => {
      built.geos.forEach((g) => g.dispose())
      built.mats.forEach((m) => m.dispose())
      built.texs.forEach((t) => t.dispose())
    },
    [built],
  )

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const motion = director.reduced ? 0.25 : 1
    const near = atriumRuntime.coreNear
    hover.current += ((atriumRuntime.coreFocus ? 1 : 0) - hover.current) * Math.min(1, dt * 4)
    const power = (0.35 + 0.65 * atriumRuntime.lights) * (1 + hover.current * 0.35 + near * 0.15)
    const pr = gl.getPixelRatio()
    if (globe.current) globe.current.rotation.y += dt * 0.05 * motion
    const eu = built.earthMat.uniforms
    eu.uTime.value = t
    eu.uPower.value = power
    eu.uScan.value = (t * 0.06 * motion) % 1.3 - 0.15
    built.atmoMat.uniforms.uPower.value = power
    built.cityMat.uniforms.uTime.value = t * motion
    built.cityMat.uniforms.uPower.value = power
    built.cityMat.uniforms.uPixelRatio.value = pr
    built.arcMat.uniforms.uTime.value = t * motion
    built.arcMat.uniforms.uPower.value = power
    built.riseMat.uniforms.uTime.value = t
    built.riseMat.uniforms.uMotion.value = motion
    built.riseMat.uniforms.uPixelRatio.value = pr
    built.riseMat.uniforms.uPower.value = power
    built.coneMat.uniforms.uTime.value = t * motion
    built.coneMat.uniforms.uPower.value = power
    built.shaftMat.uniforms.uTime.value = t * motion
    built.shaftMat.uniforms.uPower.value = 0.6 + 0.4 * atriumRuntime.lights
    rings.current.forEach((g, i) => {
      if (g) g.rotation.y += dt * built.ringDefs[i].speed * motion * 2
    })
    if (light.current) light.current.intensity = (40 + hover.current * 30) * atriumRuntime.lights
  })

  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    onSelect()
  }

  return (
    <group position={[L.core.x, 0, L.core.z]}>
      {/* pedestal */}
      <group position-y={BASE}>
        <mesh geometry={built.ped} material={M.obsidian} castShadow={shadows} receiveShadow={shadows} />
        <mesh geometry={built.pedRing} material={M.goldGlow} />
        <mesh geometry={built.lens} material={built.lensMat} />
      </group>
      <mesh geometry={built.coneGeo} material={built.coneMat} renderOrder={3} />
      <mesh geometry={built.shaftGeo} material={built.shaftMat} renderOrder={3} />
      <points geometry={built.riseGeo} material={built.riseMat} renderOrder={4} />

      {/* the globe (axial tilt 23.4°) */}
      <group position-y={GY} rotation-z={0.41}>
        <group ref={globe}>
          <mesh
            geometry={built.earthGeo}
            material={built.earthMat}
            renderOrder={4}
            onClick={click}
            onPointerOver={() => {
              atriumRuntime.coreFocus = true
              document.body.style.cursor = 'pointer'
            }}
            onPointerOut={() => {
              atriumRuntime.coreFocus = false
              document.body.style.cursor = ''
            }}
          />
          <points geometry={built.cityGeo} material={built.cityMat} renderOrder={5} />
          <lineSegments geometry={built.arcGeo} material={built.arcMat} renderOrder={5} />
        </group>
        <mesh geometry={built.atmoGeo} material={built.atmoMat} renderOrder={3} />
      </group>

      {/* year rings */}
      {built.ringDefs.map((d, i) => (
        <group key={i} position-y={GY} rotation={d.tilt as unknown as [number, number, number]}>
          <group
            ref={(g: THREE.Group | null) => {
              if (g) rings.current[i] = g
            }}
          >
            <mesh geometry={built.ringGeos[i]} material={built.ringMats[i]} rotation-x={Math.PI / 2} renderOrder={5} />
            {built.labels[i].map((lab, k) => {
              const a = (k / built.labels[i].length) * Math.PI * 2 + i
              return (
                <group key={k} position={[Math.cos(a) * d.r, 0, Math.sin(a) * d.r]}>
                  <sprite material={lab.m} scale={[0.34 * lab.aspect, 0.34, 1]} position-y={0.24} renderOrder={6} />
                  <mesh geometry={built.tickGeo} material={built.ringMats[i]} />
                </group>
              )
            })}
          </group>
        </group>
      ))}
      <pointLight ref={light} position-y={GY} color={PALETTE.cyan} intensity={40} distance={0} decay={2} />
    </group>
  )
}
