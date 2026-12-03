import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { PALETTE, WORLD } from '../config/theme'
import { director } from '../state/director'
import { buildInstances, machinedRing, type BoxInstance } from './geometry'
import type { Materials } from './materials'
import { glowFrag, glowVert, swirlFrag, swirlVert, tunnelFrag, tunnelVert } from './shaders'
import { chronoTexture } from './textures'
import { PortalEnergy } from './PortalEnergy'

const { portalCenterY: PCY, portalOuterRadius: R_OUT, portalHoleRadius: R_HOLE, portalInnerRadius: R_IN } = WORLD
const YEARS = 41

interface Props {
  materials: Materials
  segments: number
  texSize: number
  swirlCount: number
  shadows: boolean
}

const ss = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function TimePortal({ materials: M, segments, texSize, swirlCount, shadows }: Props) {
  const dial = useRef<THREE.Group>(null)
  const ringA = useRef<THREE.Group>(null)
  const ringB = useRef<THREE.Group>(null)
  const light = useRef<THREE.PointLight>(null)
  const pool = useRef<THREE.PointLight>(null)
  const gl = useThree((s) => s.gl)
  const spin = useRef({ a: 0, b: 0, flow: 0 })

  const parts = useMemo(() => {
    const ringMetal = M.ringMetal.clone()
    ringMetal.side = THREE.DoubleSide
    const frameMetal = M.pillar.clone()
    frameMetal.side = THREE.DoubleSide

    const frame = machinedRing(R_HOLE, R_OUT, -0.4, 1.7, 0.28, segments)
    const frameInner = machinedRing(R_HOLE - 0.25, R_HOLE + 0.1, -2.2, 0.6, 0.08, segments)
    const dialR0 = 10.95
    const dialR1 = R_HOLE - 0.08
    const dialGeo = new THREE.RingGeometry(dialR0, dialR1, segments, 1)
    const chrono = chronoTexture(texSize * 2, dialR0, dialR1)
    const dialMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1c2631'),
      metalness: 0.9,
      roughness: 0.34,
      bumpMap: chrono,
      bumpScale: -3,
      emissive: new THREE.Color(PALETTE.gold),
      emissiveMap: chrono,
      emissiveIntensity: 0,
      envMapIntensity: 1.2,
    })
    const ringAGeo = machinedRing(10.2, 10.88, -0.6, 1.0, 0.12, segments)
    const ringBArcs: THREE.TorusGeometry[] = []
    const arcCount = 12
    for (let i = 0; i < arcCount; i++) {
      const g = new THREE.TorusGeometry(9.86, 0.2, 10, Math.max(8, Math.round(segments / arcCount)), ((Math.PI * 2) / arcCount) * 0.82)
      g.rotateZ((i / arcCount) * Math.PI * 2)
      ringBArcs.push(g)
    }

    // Teeth around ring A
    const teeth: BoxInstance[] = []
    const nT = 120
    for (let i = 0; i < nT; i++) {
      const a = (i / nT) * Math.PI * 2
      teeth.push({ p: [Math.cos(a) * 10.95, Math.sin(a) * 10.95, 0.55], s: [0.16, 0.34, 0.5], r: [0, 0, a] })
    }
    const teethMesh = buildInstances(new THREE.BoxGeometry(1, 1, 1), M.goldMetal, teeth)

    // Heavy clamps on the frame
    const clamps: BoxInstance[] = []
    const indicators: BoxInstance[] = []
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8
      clamps.push({ p: [Math.cos(a) * 13.65, Math.sin(a) * 13.65, 1.75], s: [1, 1, 1], r: [0, 0, a] })
      indicators.push({ p: [Math.cos(a) * 14.05, Math.sin(a) * 14.05, 2.28], s: [0.14, 0.5, 0.04], r: [0, 0, a + Math.PI / 2] })
    }
    const clampMesh = buildInstances(new RoundedBoxGeometry(1.9, 0.9, 1.1, 2, 0.1), M.titanium, clamps, false)
    const indicatorMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.cyan), toneMapped: false })
    const indicatorMesh = buildInstances(new THREE.BoxGeometry(1, 1, 1), indicatorMat, indicators)

    // Index marker at the top pointing at the present year
    const marker = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.9, 4), M.goldMetal)
    marker.position.set(0, R_HOLE - 0.35, 0.9)
    marker.rotation.z = Math.PI

    // Gold light edges
    const goldEdgeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.gold), toneMapped: false })
    const innerEdgeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.gold), toneMapped: false })
    const edgeOuter = new THREE.TorusGeometry(R_OUT + 0.04, 0.055, 6, segments)
    const edgeHole = new THREE.TorusGeometry(R_HOLE + 0.2, 0.045, 6, segments)
    const edgeInner = new THREE.TorusGeometry(R_IN + 0.06, 0.07, 6, segments)

    // Tunnel
    const tunnelGeo = new THREE.CylinderGeometry(R_HOLE - 0.3, R_HOLE - 0.3, 80, Math.max(48, segments / 2), 1, true)
    tunnelGeo.rotateX(Math.PI / 2)
    const tunnelMat = new THREE.ShaderMaterial({
      vertexShader: tunnelVert,
      fragmentShader: tunnelFrag,
      side: THREE.BackSide,
      uniforms: {
        uTime: { value: 0 },
        uPower: { value: 0 },
        uEnter: { value: 0 },
        uFlow: { value: 0 },
        uCyan: { value: new THREE.Color(PALETTE.cyan) },
        uGold: { value: new THREE.Color(PALETTE.gold) },
        uIvory: { value: new THREE.Color(PALETTE.ivory) },
      },
      toneMapped: false,
    })
    // Tunnel end cap (keeps the far end dark, glows on entrance)
    const capMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#010205'), toneMapped: false })
    const cap = new THREE.Mesh(new THREE.CircleGeometry(R_HOLE, 48), capMat)
    cap.position.z = -80.5

    // Halo and ground pool (soft volumetric impression)
    const glowMat = (color: string, inner: number, falloff: number) =>
      new THREE.ShaderMaterial({
        vertexShader: glowVert,
        fragmentShader: glowFrag,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uIntensity: { value: 0 },
          uInner: { value: inner },
          uFalloff: { value: falloff },
        },
        toneMapped: false,
      })
    const haloMat = glowMat(PALETTE.cyan, 0.25, 2.2)
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), haloMat)
    halo.position.z = 2.4
    const poolMat = glowMat(PALETTE.cyan, 0, 2.4)
    const poolGeo = new THREE.PlaneGeometry(1, 1)
    poolGeo.rotateX(-Math.PI / 2)
    const poolMesh = new THREE.Mesh(poolGeo, poolMat)
    poolMesh.scale.set(34, 1, 22)
    poolMesh.position.set(0, WORLD.platformHeight + 0.03 - PCY, 4.5)

    // Particles spiralling inward
    const sp = new Float32Array(swirlCount * 3)
    const params = new Float32Array(swirlCount * 3)
    for (let i = 0; i < swirlCount; i++) {
      params[i * 3] = Math.random()
      params[i * 3 + 1] = Math.random()
      params[i * 3 + 2] = Math.random()
    }
    const swirlGeo = new THREE.BufferGeometry()
    swirlGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3))
    swirlGeo.setAttribute('aParams', new THREE.BufferAttribute(params, 3))
    swirlGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 12)
    const swirlMat = new THREE.ShaderMaterial({
      vertexShader: swirlVert,
      fragmentShader: swirlFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uRadius: { value: R_IN * 0.98 },
        uSize: { value: 1.4 },
        uPower: { value: 0 },
        uSpeed: { value: 1 },
        uPixelRatio: { value: 1 },
        uCyan: { value: new THREE.Color(PALETTE.cyan) },
      },
    })

    return {
      ringMetal,
      frameMetal,
      frame,
      frameInner,
      dialGeo,
      dialMat,
      ringAGeo,
      ringBArcs,
      teethMesh,
      clampMesh,
      indicatorMesh,
      indicatorMat,
      marker,
      goldEdgeMat,
      innerEdgeMat,
      edgeOuter,
      edgeHole,
      edgeInner,
      tunnelGeo,
      tunnelMat,
      cap,
      capMat,
      halo,
      haloMat,
      poolMesh,
      poolMat,
      swirlGeo,
      swirlMat,
    }
  }, [M, segments, texSize, swirlCount])

  useEffect(
    () => () => {
      const p = parts
      ;[p.frame, p.frameInner, p.dialGeo, p.ringAGeo, p.edgeOuter, p.edgeHole, p.edgeInner, p.tunnelGeo, p.swirlGeo, ...p.ringBArcs].forEach((g) => g.dispose())
      ;[p.ringMetal, p.frameMetal, p.dialMat, p.indicatorMat, p.goldEdgeMat, p.innerEdgeMat, p.tunnelMat, p.capMat, p.haloMat, p.poolMat, p.swirlMat].forEach((m) => m.dispose())
      ;[p.teethMesh, p.clampMesh, p.indicatorMesh, p.marker, p.cap, p.halo, p.poolMesh].forEach((o) => (o as THREE.Mesh).geometry.dispose())
    },
    [parts],
  )

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const d = Math.min(dt, 1 / 20)
    const power = director.portal
    const hover = director.hover
    const enter = director.enter
    const motion = director.reduced ? 0.25 : 1
    const speed = (0.6 + hover * 0.9 + enter * enter * 14) * motion
    spin.current.a += d * 0.018 * speed
    spin.current.b += d * 0.04 * speed
    spin.current.flow += d * (0.25 + hover * 0.3 + enter * enter * 9) * motion
    if (ringA.current) ringA.current.rotation.z = -spin.current.a
    if (ringB.current) ringB.current.rotation.z = spin.current.b
    // The dial winds forward from 2006 to 2046 as the portal activates, then rests on the present.
    if (dial.current) {
      // Years increase clockwise on the dial; turning it counter-clockwise brings 2006, 2007 … 2046 under the marker.
      const step = (Math.PI * 2) / YEARS
      const wound = ss(0, 1, power)
      dial.current.rotation.z = (1 + (YEARS - 1) * wound) * step + Math.sin(t * 0.21) * 0.0025 * motion + enter * enter * 6
    }

    const p = parts
    p.dialMat.emissiveIntensity = (0.25 + power * 1.6 + hover * 0.4) * (0.94 + 0.06 * Math.sin(t * 1.3))
    p.goldEdgeMat.color.set(PALETTE.gold).multiplyScalar(ss(0.45, 1, director.arch) * 3.2 + enter * 3)
    p.innerEdgeMat.color.set(PALETTE.gold).multiplyScalar(power * (3.4 + hover * 1.6) + enter * 6)
    p.indicatorMat.color.set(PALETTE.cyan).multiplyScalar(power * (2 + Math.sin(t * 2.2 + 1) * 0.6))

    const tu = p.tunnelMat.uniforms
    tu.uTime.value = t
    tu.uPower.value = power
    tu.uEnter.value = enter
    tu.uFlow.value = spin.current.flow

    p.haloMat.uniforms.uIntensity.value = power * (0.07 + hover * 0.06) + enter * 0.8
    p.poolMat.uniforms.uIntensity.value = power * (0.22 + hover * 0.1) + enter * 0.3

    const su = p.swirlMat.uniforms
    su.uTime.value = t
    su.uPower.value = power * (0.55 + hover * 0.5) + enter * 2
    su.uSpeed.value = (1 + hover * 0.8 + enter * 10) * motion
    su.uPixelRatio.value = gl.getPixelRatio()

    if (light.current) light.current.intensity = power * (900 + hover * 450) + enter * 5000
    if (pool.current) pool.current.intensity = power * (260 + hover * 120) + enter * 800
  })

  const cast = shadows
  return (
    <group position={[0, PCY, 0]}>
      <mesh geometry={parts.frame} material={parts.frameMetal} castShadow={cast} receiveShadow={cast} />
      <mesh geometry={parts.frameInner} material={parts.frameMetal} />
      <mesh geometry={parts.edgeOuter} material={parts.goldEdgeMat} position-z={1.25} />
      <mesh geometry={parts.edgeHole} material={parts.goldEdgeMat} position-z={1.72} />
      <primitive object={parts.clampMesh} />
      <primitive object={parts.indicatorMesh} />

      <group ref={dial} position-z={0.25}>
        <mesh geometry={parts.dialGeo} material={parts.dialMat} />
      </group>
      <primitive object={parts.marker} />

      <group ref={ringA}>
        <mesh geometry={parts.ringAGeo} material={parts.ringMetal} castShadow={cast} />
        <primitive object={parts.teethMesh} />
      </group>
      <group ref={ringB} position-z={0.7}>
        {parts.ringBArcs.map((g, i) => (
          <mesh key={i} geometry={g} material={parts.ringMetal} />
        ))}
      </group>
      <mesh geometry={parts.edgeInner} material={parts.innerEdgeMat} position-z={0.35} />

      <PortalEnergy radius={R_IN} segments={segments} />
      <mesh geometry={parts.tunnelGeo} material={parts.tunnelMat} position-z={-40.4} />
      <primitive object={parts.cap} />
      <points geometry={parts.swirlGeo} material={parts.swirlMat} position-z={-0.6} frustumCulled={false} />
      <primitive object={parts.halo} />
      <primitive object={parts.poolMesh} />

      <pointLight ref={light} color={PALETTE.cyan} position={[0, -2, 7]} intensity={0} distance={0} decay={2} />
      <pointLight ref={pool} color={PALETTE.cyan} position={[0, WORLD.platformHeight + 2.2 - PCY, 8]} intensity={0} distance={0} decay={2} />
    </group>
  )
}
