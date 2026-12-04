import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { PALETTE } from '../../config/theme'
import { atriumRuntime, useAtrium } from '../../state/atrium'
import { director } from '../../state/director'
import { beamFrag, beamVert } from '../earth'
import { ATRIUM_LAYOUT as LAY } from '../layout'
import type { AtriumMaterials } from '../materials'
import { textTexture } from '../textures'
import { buildNour } from './body'
import { createHoloShared } from './hologram'
import { POSES, type E3 } from './poses'

const N = LAY.nour
const SCALE = 0.95
const PH = N.platformH
/** NOUR faces the conversation spot by default. */
const BASE_YAW = Math.atan2(LAY.talk.x - N.x, LAY.talk.z - N.z)

const _q = new THREE.Quaternion()
const _e = new THREE.Euler()
const _v = new THREE.Vector3()
const _w = new THREE.Vector3()
const _m = new THREE.Matrix4()
const DOWN = new THREE.Vector3(0, -1, 0)

function toward(o: THREE.Object3D, e: E3, k: number) {
  _e.set(e[0], e[1], e[2])
  _q.setFromEuler(_e)
  o.quaternion.slerp(_q, k)
}

interface Props {
  M: Pick<AtriumMaterials, 'obsidian'>
  onSelect: () => void
  /** Where the platform stands and which way NOUR faces by default (the atrium spot if omitted). */
  at?: { x: number; z: number; yaw: number }
}

/**
 * NOUR on her projection platform. The platform ignites first, then the body
 * resolves from the floor up. Animation states come from the atrium store; the
 * continuous values (materialisation, speech energy) from atriumRuntime.
 */
export function Nour({ M, onSelect, at }: Props) {
  const px = at?.x ?? N.x
  const pz = at?.z ?? N.z
  const baseYaw = at?.yaw ?? BASE_YAW
  const nourState = useAtrium((s) => s.nour)
  const pointTarget = useAtrium((s) => s.pointTarget)
  const stateRef = useRef(nourState)
  stateRef.current = nourState
  const pointRef = useRef(pointTarget)
  pointRef.current = pointTarget

  const shared = useMemo(() => createHoloShared(PH, 1.8), [])
  const rig = useMemo(() => buildNour(shared), [shared])
  const blink = useRef({ next: 2.5, t: -1 })
  const yaw = useRef(0)
  const stateTime = useRef(0)
  const lastState = useRef(nourState)
  const light = useRef<THREE.PointLight>(null)

  const plat = useMemo(() => {
    const geos: THREE.BufferGeometry[] = []
    const mats: THREE.Material[] = []
    const disc = new THREE.LatheGeometry(
      (
        [
          [0, PH],
          [N.platformR - 0.14, PH],
          [N.platformR - 0.06, PH - 0.04],
          [N.platformR, PH - 0.1],
          [N.platformR, 0],
        ] as const
      ).map(([r, y]) => new THREE.Vector2(r, y)),
      64,
    )
    const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.cyan).multiplyScalar(2), toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    const goldRingMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.gold).multiplyScalar(2), toneMapped: false })
    const rings = [0.42, 0.72, 1.0].map((r, i) => {
      const geo = new THREE.RingGeometry(r - 0.012, r + 0.012, 64, 1, 0, Math.PI * (i === 1 ? 1.6 : 2))
      geo.rotateX(-Math.PI / 2)
      geos.push(geo)
      return geo
    })
    const edgeGeo = new THREE.TorusGeometry(N.platformR - 0.1, 0.012, 6, 64)
    edgeGeo.rotateX(Math.PI / 2)
    // "NOUR" engraved on the front riser, facing the visitor
    const { tex, aspect } = textTexture('NOUR', { size: 120, spacing: 0.5, padding: 0.3 })
    const textH = 0.13
    const arc = (textH * aspect) / N.platformR
    const textGeo = new THREE.CylinderGeometry(N.platformR + 0.004, N.platformR + 0.004, textH, 32, 1, true, baseYaw - arc / 2, arc)
    textGeo.translate(0, PH * 0.42, 0)
    const textMat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(PALETTE.gold).multiplyScalar(1.8), transparent: true, toneMapped: false, depthWrite: false })
    // projection column
    const beamGeo = new THREE.CylinderGeometry(0.62, 0.95, 2.3, 48, 1, true)
    beamGeo.translate(0, PH + 1.15, 0)
    const beamMat = new THREE.ShaderMaterial({
      vertexShader: beamVert,
      fragmentShader: beamFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
      uniforms: { uColor: { value: new THREE.Color(PALETTE.cyan).multiplyScalar(0.7) }, uPower: { value: 0 }, uTime: { value: 0 }, uBottom: { value: 0.05 }, uTop: { value: 0.7 } },
    })
    // converging motes
    const count = 260
    const from = new Float32Array(count * 3)
    const to = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2
      const r = 0.6 + Math.random() * 1.2
      from[i * 3] = Math.cos(a) * r
      from[i * 3 + 1] = PH + Math.random() * 2.4
      from[i * 3 + 2] = Math.sin(a) * r
      const h = Math.random()
      const br = 0.05 + (1 - h) * 0.22
      to[i * 3] = Math.cos(a) * br
      to[i * 3 + 1] = PH + 0.05 + h * 1.65
      to[i * 3 + 2] = Math.sin(a) * br * 0.8
    }
    const motesGeo = new THREE.BufferGeometry()
    motesGeo.setAttribute('position', new THREE.BufferAttribute(from, 3))
    motesGeo.setAttribute('aTo', new THREE.BufferAttribute(to, 3))
    motesGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 3)
    const motesMat = new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        attribute vec3 aTo;
        uniform float uM, uPixelRatio;
        varying float vA;
        void main(){
          float k = smoothstep(0., 1., clamp(uM * 1.4 - fract(aTo.y * 7.) * .4, 0., 1.));
          vec3 p = mix(position, aTo, k);
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          vA = sin(k * 3.14159) * step(.001, uM);
          gl_PointSize = 18. * uPixelRatio / -mv.z;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        varying float vA;
        void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, 0., d); gl_FragColor = vec4(uColor * a * a * vA * 2., 1.); }`,
      uniforms: { uM: { value: 0 }, uPixelRatio: { value: 1 }, uColor: { value: new THREE.Color('#9ff3ff') } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
    geos.push(disc, edgeGeo, textGeo, beamGeo, motesGeo)
    mats.push(ringMat, goldRingMat, textMat, beamMat, motesMat)
    return { disc, rings, ringMat, goldRingMat, edgeGeo, textGeo, textMat, tex, beamGeo, beamMat, motesGeo, motesMat, geos, mats }
  }, [baseYaw])

  useEffect(
    () => () => {
      rig.geometries.forEach((g) => g.dispose())
      rig.materials.forEach((m) => m.dispose())
      plat.geos.forEach((g) => g.dispose())
      plat.mats.forEach((m) => m.dispose())
      plat.tex.dispose()
    },
    [rig, plat],
  )

  const ringGroup = useRef<THREE.Group>(null)

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const d = Math.min(dt, 0.1)
    const rt = atriumRuntime
    const reduced = director.reduced
    const st = stateRef.current
    if (st !== lastState.current) {
      lastState.current = st
      stateTime.current = 0
    }
    stateTime.current += d
    const st_t = stateTime.current

    // platform and materialisation
    shared.uTime.value = t
    shared.uReveal.value = rt.materialize
    shared.uGlitch.value = reduced ? 0 : 1
    const p = rt.platform
    plat.ringMat.opacity = Math.min(1, p * 1.2)
    plat.goldRingMat.color.set(PALETTE.gold).multiplyScalar(0.4 + p * 1.8)
    plat.textMat.opacity = 0.35 + p * 0.65
    plat.beamMat.uniforms.uPower.value = p * (1 - rt.materialize * 0.75) * (0.85 + 0.15 * Math.sin(t * 3))
    plat.beamMat.uniforms.uTime.value = t
    plat.motesMat.uniforms.uM.value = rt.materialize > 0 && rt.materialize < 1 ? rt.materialize : 0
    plat.motesMat.uniforms.uPixelRatio.value = state.gl.getPixelRatio()
    if (ringGroup.current) {
      const rs = ringGroup.current.children
      rs.forEach((r, i) => (r.rotation.y += d * (reduced ? 0.05 : 0.25) * (i % 2 ? -1 : 1) * (1 + p)))
    }
    if (light.current) light.current.intensity = 3 + rt.materialize * 9 + p * 3
    rig.root.visible = rt.materialize > 0.001

    if (!rig.root.visible) return
    const k = 1 - Math.exp(-d * (st === 'greeting' || st === 'farewell' ? 7 : 5))

    // body turns toward the visitor (bounded), head follows further (bounded)
    const cam = state.camera.position
    const toCam = Math.atan2(cam.x - px, cam.z - pz)
    let rel = toCam - baseYaw
    rel = Math.atan2(Math.sin(rel), Math.cos(rel))
    const bodyRel = THREE.MathUtils.clamp(rel, -0.85, 0.85)
    yaw.current += (bodyRel - yaw.current) * (1 - Math.exp(-d * 1.6))
    rig.root.rotation.y = baseYaw + yaw.current

    // breathing and weight shift
    const breath = Math.sin(t * 1.55)
    rig.chest.scale.set(1 + breath * 0.008, 1 + breath * 0.012, 1 + breath * 0.012)
    rig.hips.position.x = reduced ? 0 : Math.sin(t * 0.42) * 0.012
    rig.hips.rotation.z = reduced ? 0 : Math.sin(t * 0.42) * 0.018

    // base pose + state-specific motion
    const pose = POSES[st]
    const e = rt.speechEnergy
    const osc = (f: number, a: number, ph = 0) => (reduced ? 0 : Math.sin(t * f + ph) * a)
    const sL: E3 = [...pose.shoulderL]
    const sR: E3 = [...pose.shoulderR]
    const eL: E3 = [...pose.elbowL]
    const eR: E3 = [...pose.elbowR]
    const chest: E3 = [...pose.chest]
    if (st === 'greeting' || st === 'farewell') {
      eR[2] += osc(7.5, 0.32)
    } else if (st === 'speaking' || st === 'explaining') {
      const amp = 0.08 + e * 0.22
      eL[0] += osc(2.1, amp)
      eR[0] += osc(2.4, amp, 1.7)
      sL[2] += osc(1.3, amp * 0.4)
      sR[2] -= osc(1.5, amp * 0.4, 0.8)
      chest[1] += osc(0.9, 0.04)
    } else if (st === 'thinking') {
      chest[0] += 0.02
    } else if (st === 'materializing') {
      const lift = Math.min(1, st_t / 1.5)
      sL[2] += lift * 0.15
      sR[2] -= lift * 0.15
    }
    toward(rig.shoulderL, sL, k)
    toward(rig.elbowL, eL, k)
    toward(rig.wristL, pose.wristL, k)
    toward(rig.chest, chest, k)
    toward(rig.wristR, pose.wristR, k)

    // pointing: aim the right arm at the target in the shoulder's parent space
    const target = pointRef.current
    if (st === 'pointing' && target) {
      rig.chest.updateWorldMatrix(true, false)
      rig.shoulderR.getWorldPosition(_v)
      _w.set(target[0], target[1], target[2]).sub(_v).normalize()
      _m.copy(rig.chest.matrixWorld).invert()
      _w.transformDirection(_m)
      _q.setFromUnitVectors(DOWN, _w)
      rig.shoulderR.quaternion.slerp(_q, k)
      toward(rig.elbowR, [-0.08, 0, 0], k)
    } else {
      toward(rig.shoulderR, sR, k)
      toward(rig.elbowR, eR, k)
    }

    // head: look at the visitor within limits, plus the pose's tilt
    const headRel = THREE.MathUtils.clamp(rel - yaw.current, -0.55, 0.55)
    const headPos = _v.setFromMatrixPosition(rig.head.matrixWorld)
    const pitch = THREE.MathUtils.clamp(Math.atan2(headPos.y - cam.y, Math.hypot(cam.x - headPos.x, cam.z - headPos.z)), -0.3, 0.35)
    const nod = st === 'listening' ? osc(1.1, 0.04) : st === 'speaking' ? osc(2.6, 0.02 + e * 0.03) : 0
    toward(rig.head, [pose.head[0] + pitch * 0.6 + nod, headRel * 0.8, pose.head[2]], 1 - Math.exp(-d * 4))

    // blinking (natural random interval), voice glow
    const b = blink.current
    if (b.t < 0 && t > b.next) b.t = 0
    let lid = 1
    if (b.t >= 0) {
      b.t += d
      lid = Math.abs(b.t / 0.075 - 1)
      if (b.t > 0.15) {
        b.t = -1
        b.next = t + 2.2 + Math.random() * 3.6
        lid = 1
      }
    }
    rig.eyes.forEach((m) => (m.scale.y = 0.0055 * Math.max(0.08, lid)))
    rig.mouthMat.opacity = 0.15 + e * 0.75
  })

  const click = (ev: ThreeEvent<MouseEvent>) => {
    ev.stopPropagation()
    onSelect()
  }

  return (
    <group position={[px, 0, pz]}>
      <mesh
        geometry={plat.disc}
        material={M.obsidian}
        receiveShadow
        onClick={click}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = '')}
      />
      <mesh geometry={plat.edgeGeo} material={plat.goldRingMat} position-y={PH + 0.003} />
      <group ref={ringGroup} position-y={PH + 0.004}>
        {plat.rings.map((g, i) => (
          <mesh key={i} geometry={g} material={plat.ringMat} renderOrder={6} />
        ))}
      </group>
      <mesh geometry={plat.textGeo} material={plat.textMat} />
      <mesh geometry={plat.beamGeo} material={plat.beamMat} renderOrder={8} />
      <points geometry={plat.motesGeo} material={plat.motesMat} renderOrder={9} />
      <group position-y={PH} scale={SCALE}>
        <primitive object={rig.root} />
        {/* invisible hit volume so the visitor can click her */}
        <mesh position-y={0.9} onClick={click} onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}>
          <cylinderGeometry args={[0.32, 0.36, 1.8, 12]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      </group>
      <pointLight ref={light} position={[0.4, 1.7, 0.6]} color="#7fe9ff" intensity={3} distance={9} decay={2} />
    </group>
  )
}
