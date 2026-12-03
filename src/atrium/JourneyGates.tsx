import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { ATRIUM, type Journey } from '../config/atriumI18n'
import { PALETTE } from '../config/theme'
import { atriumRuntime, useAtrium } from '../state/atrium'
import { director } from '../state/director'
import { GATES, GATE_R, ATRIUM_LAYOUT as L, polar, type GateDef } from './layout'
import type { AtriumMaterials } from './materials'
import { textTexture } from './textures'

const IN_W = 2.1 // inner half-width of the opening
const SPRING = 4.8 // height where the arch springs
const OUT_W = 2.9
const DEPTH = 0.9

function archShape() {
  const s = new THREE.Shape()
  s.moveTo(-OUT_W, 0)
  s.lineTo(-OUT_W, SPRING)
  s.absarc(0, SPRING, OUT_W, Math.PI, 0, true)
  s.lineTo(OUT_W, 0)
  s.lineTo(-OUT_W, 0)
  const hole = new THREE.Path()
  hole.moveTo(-IN_W, 0)
  hole.lineTo(IN_W, 0)
  hole.lineTo(IN_W, SPRING)
  hole.absarc(0, SPRING, IN_W, 0, Math.PI, false)
  hole.lineTo(-IN_W, 0)
  s.holes.push(hole)
  return s
}

function archOutline(w: number, z: number) {
  const pts: THREE.Vector3[] = []
  for (let y = 0; y < SPRING; y += 0.6) pts.push(new THREE.Vector3(-w, y, z))
  for (let i = 0; i <= 32; i++) {
    const a = Math.PI - (i / 32) * Math.PI
    pts.push(new THREE.Vector3(Math.cos(a) * w, SPRING + Math.sin(a) * w, z))
  }
  for (let y = SPRING - 0.6; y >= 0; y -= 0.6) pts.push(new THREE.Vector3(w, y, z))
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal')
}

/** Line-art symbols for Gate II: science, medicine, technology, education, environment. */
function symbolTexture(kind: number) {
  const s = 128
  const c = document.createElement('canvas')
  c.width = c.height = s
  const x = c.getContext('2d')!
  x.strokeStyle = '#fff'
  x.fillStyle = '#fff'
  x.lineWidth = 6
  x.lineCap = 'round'
  x.lineJoin = 'round'
  x.shadowColor = '#fff'
  x.shadowBlur = 8
  const m = s / 2
  x.beginPath()
  if (kind === 0) {
    for (const r of [0, Math.PI / 3, -Math.PI / 3]) {
      x.save()
      x.translate(m, m)
      x.rotate(r)
      x.beginPath()
      x.ellipse(0, 0, 46, 17, 0, 0, Math.PI * 2)
      x.stroke()
      x.restore()
    }
    x.beginPath()
    x.arc(m, m, 8, 0, Math.PI * 2)
    x.fill()
  } else if (kind === 1) {
    x.rect(m - 14, m - 44, 28, 88)
    x.rect(m - 44, m - 14, 88, 28)
    x.stroke()
  } else if (kind === 2) {
    x.rect(m - 30, m - 30, 60, 60)
    x.rect(m - 14, m - 14, 28, 28)
    for (let i = -1; i <= 1; i++) {
      x.moveTo(m + i * 16, m - 30)
      x.lineTo(m + i * 16, m - 46)
      x.moveTo(m + i * 16, m + 30)
      x.lineTo(m + i * 16, m + 46)
      x.moveTo(m - 30, m + i * 16)
      x.lineTo(m - 46, m + i * 16)
      x.moveTo(m + 30, m + i * 16)
      x.lineTo(m + 46, m + i * 16)
    }
    x.stroke()
  } else if (kind === 3) {
    x.moveTo(m, m - 26)
    x.quadraticCurveTo(m - 24, m - 36, m - 48, m - 30)
    x.lineTo(m - 48, m + 30)
    x.quadraticCurveTo(m - 24, m + 24, m, m + 36)
    x.quadraticCurveTo(m + 24, m + 24, m + 48, m + 30)
    x.lineTo(m + 48, m - 30)
    x.quadraticCurveTo(m + 24, m - 36, m, m - 26)
    x.lineTo(m, m + 36)
    x.stroke()
  } else {
    x.moveTo(m - 34, m + 40)
    x.quadraticCurveTo(m - 40, m - 30, m + 40, m - 42)
    x.quadraticCurveTo(m + 34, m + 30, m - 34, m + 40)
    x.moveTo(m - 34, m + 40)
    x.lineTo(m + 18, m - 14)
    x.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.needsUpdate = true
  return t
}

function compassTexture() {
  const s = 1024
  const c = document.createElement('canvas')
  c.width = c.height = s
  const x = c.getContext('2d')!
  const m = s / 2
  x.strokeStyle = '#fff'
  x.fillStyle = '#fff'
  x.lineWidth = 4
  for (const r of [0.48, 0.44, 0.2]) {
    x.beginPath()
    x.arc(m, m, r * s, 0, Math.PI * 2)
    x.stroke()
  }
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2
    const r0 = i % 8 === 0 ? 0.4 : 0.44
    x.beginPath()
    x.moveTo(m + Math.cos(a) * r0 * s, m + Math.sin(a) * r0 * s)
    x.lineTo(m + Math.cos(a) * 0.48 * s, m + Math.sin(a) * 0.48 * s)
    x.stroke()
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2
    const len = (i % 2 === 0 ? 0.42 : 0.26) * s
    const w = (i % 2 === 0 ? 0.05 : 0.035) * s
    x.globalAlpha = i % 2 === 0 ? 0.95 : 0.6
    x.beginPath()
    x.moveTo(m + Math.cos(a) * len, m + Math.sin(a) * len)
    x.lineTo(m + Math.cos(a + Math.PI / 2) * w, m + Math.sin(a + Math.PI / 2) * w)
    x.lineTo(m, m)
    x.closePath()
    x.fill()
    x.globalAlpha = 0.35
    x.beginPath()
    x.moveTo(m + Math.cos(a) * len, m + Math.sin(a) * len)
    x.lineTo(m + Math.cos(a - Math.PI / 2) * w, m + Math.sin(a - Math.PI / 2) * w)
    x.lineTo(m, m)
    x.closePath()
    x.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.anisotropy = 8
  t.needsUpdate = true
  return t
}

const endGlowFrag = /* glsl */ `
uniform vec3 uColor;
uniform float uPower, uTime;
varying vec2 vUv;
void main(){
  vec2 p = vUv * 2. - 1.;
  float r = length(p * vec2(1., .8));
  float g = smoothstep(1.1, 0., r);
  float lines = .9 + .1 * sin(vUv.y * 80. - uTime * 1.5);
  gl_FragColor = vec4(uColor * (g * g * 1.6 + .25) * lines * uPower, 1.);
}
`
const endGlowVert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
`

interface GateProps {
  def: GateDef
  M: AtriumMaterials
  shadows: boolean
  lights: boolean
  onSelect: (id: Journey) => void
}

function Gate({ def, M, shadows, lights, onSelect }: GateProps) {
  const spin = useRef<THREE.Group>(null)
  const spin2 = useRef<THREE.Group>(null)
  const net = useRef<THREE.Group>(null)
  const orbit = useRef<THREE.Group>(null)
  const timeline = useRef<THREE.Group>(null)
  const light = useRef<THREE.PointLight>(null)
  const id = def.id
  const corridorLen = id === 'free' ? 16 : 8

  const b = useMemo(() => {
    const geos: THREE.BufferGeometry[] = []
    const mats: THREE.Material[] = []
    const texs: THREE.Texture[] = []
    const glowColor = new THREE.Color(def.glow)
    const frameGeo = new THREE.ExtrudeGeometry(archShape(), { depth: DEPTH, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 40 })
    frameGeo.translate(0, 0, -DEPTH / 2)
    const outlineGeo = new THREE.TubeGeometry(archOutline(IN_W + 0.02, DEPTH / 2 + 0.05), 120, 0.03, 6)
    const outline2Geo = new THREE.TubeGeometry(archOutline(OUT_W - 0.12, DEPTH / 2 + 0.05), 120, 0.016, 5)
    const outlineMat = new THREE.MeshBasicMaterial({ color: glowColor.clone().multiplyScalar(2), toneMapped: false })
    geos.push(frameGeo, outlineGeo, outline2Geo)
    mats.push(outlineMat)

    // corridor beyond the opening
    const W = IN_W * 2
    const H = SPRING + IN_W
    const corr = new THREE.Group()
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) => {
      const g = new THREE.BoxGeometry(w, h, d)
      geos.push(g)
      const m = new THREE.Mesh(g, mat)
      m.position.set(x, y, z)
      m.receiveShadow = shadows
      corr.add(m)
      return m
    }
    const zc = -DEPTH / 2 - corridorLen / 2
    const floorMat = new THREE.MeshStandardMaterial({ color: '#080b11', roughness: 0.45, metalness: 0.3, envMapIntensity: 0.25, polygonOffset: true, polygonOffsetFactor: -1 })
    mats.push(floorMat)
    box(W + 0.4, 0.04, corridorLen, 0, 0.0, zc, floorMat)
    box(0.3, H + 0.4, corridorLen, -W / 2 - 0.15, H / 2, zc, id === 'free' ? M.ivory : M.wallDark)
    box(0.3, H + 0.4, corridorLen, W / 2 + 0.15, H / 2, zc, id === 'free' ? M.ivory : M.wallDark)
    box(W + 0.6, 0.3, corridorLen, 0, H + 0.15, zc, M.wallDark)
    const stripMat = new THREE.MeshBasicMaterial({ color: glowColor.clone().multiplyScalar(1.6), toneMapped: false })
    mats.push(stripMat)
    for (const s of [-1, 1]) {
      box(0.05, 0.02, corridorLen, s * (W / 2 - 0.12), 0.03, zc, stripMat)
      box(0.05, 0.05, corridorLen, s * (W / 2 - 0.05), H - 0.05, zc, stripMat)
    }
    // receding frames of light
    for (let z = -DEPTH / 2 - 1.6; z > -DEPTH / 2 - corridorLen + 0.5; z -= id === 'free' ? 2.2 : 1.8) {
      box(0.06, H, 0.06, -W / 2 + 0.03, H / 2, z, stripMat)
      box(0.06, H, 0.06, W / 2 - 0.03, H / 2, z, stripMat)
      box(W, 0.06, 0.06, 0, H - 0.03, z, stripMat)
    }
    const endGeo = new THREE.PlaneGeometry(W, H)
    const endMat = new THREE.ShaderMaterial({ vertexShader: endGlowVert, fragmentShader: endGlowFrag, uniforms: { uColor: { value: glowColor.clone() }, uPower: { value: 0.4 }, uTime: { value: 0 } }, toneMapped: false })
    geos.push(endGeo)
    mats.push(endMat)
    const end = new THREE.Mesh(endGeo, endMat)
    end.position.set(0, H / 2, -DEPTH / 2 - corridorLen + 0.02)
    corr.add(end)

    // numeral on the keystone
    const { tex: numTex, aspect: numAspect } = textTexture(ATRIUM.en.gates[id].numeral, { size: 140, spacing: 0.1, padding: 0.3 })
    const numGeo = new THREE.PlaneGeometry(0.5 * numAspect, 0.5)
    const numMat = new THREE.MeshBasicMaterial({ map: numTex, color: glowColor.clone().multiplyScalar(2.2), transparent: true, depthWrite: false, toneMapped: false })
    geos.push(numGeo)
    mats.push(numMat)
    texs.push(numTex)

    // inscription on the balcony fascia above
    const label = `${ATRIUM.en.gates[id].numeral}  ·  ${ATRIUM.en.gates[id].inscription.toUpperCase()}`
    const { tex: insTex, aspect: insAspect } = textTexture(label, { size: 110, spacing: 0.22, padding: 0.4 })
    const insH = 0.36
    const insArc = (insH * insAspect) / 15.68
    const insGeo = new THREE.CylinderGeometry(15.68, 15.68, insH, 48, 1, true, def.phi - insArc / 2, insArc)
    insGeo.translate(0, L.balconyY + 0.3, 0)
    const insMat = new THREE.MeshBasicMaterial({ map: insTex, color: glowColor.clone().multiplyScalar(1.5), transparent: true, depthWrite: false, toneMapped: false })
    insTex.wrapS = THREE.RepeatWrapping
    insTex.repeat.x = -1 // read from inside the hall
    geos.push(insGeo)
    mats.push(insMat)
    texs.push(insTex)

    // identity elements
    const extra: Record<string, unknown> = {}
    if (id === 'guided') {
      const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.gold).multiplyScalar(1.8), toneMapped: false })
      const r1 = new THREE.TorusGeometry(1.55, 0.03, 6, 96)
      const r2 = new THREE.TorusGeometry(1.15, 0.02, 6, 96)
      const tick = new THREE.BoxGeometry(0.03, 0.16, 0.03)
      const ticks = new THREE.InstancedMesh(tick, ringMat, 60)
      const o = new THREE.Object3D()
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2
        o.position.set(Math.cos(a) * 1.4, Math.sin(a) * 1.4, 0)
        o.rotation.set(0, 0, a - Math.PI / 2)
        o.scale.set(1, i % 5 === 0 ? 1.8 : 1, 1)
        o.updateMatrix()
        ticks.setMatrixAt(i, o.matrix)
      }
      const lineGeo = new THREE.BoxGeometry(3.6, 0.025, 0.025)
      const nodeGeo = new THREE.SphereGeometry(0.06, 12, 8)
      const years = ['2006', '2016', '2026', '2036', '2046'].map((y) => {
        const { tex, aspect } = textTexture(y, { size: 80, spacing: 0.1, padding: 0.2 })
        texs.push(tex)
        const m = new THREE.SpriteMaterial({ map: tex, color: new THREE.Color(PALETTE.gold).multiplyScalar(1.8), transparent: true, depthWrite: false, toneMapped: false })
        mats.push(m)
        return { m, aspect }
      })
      geos.push(r1, r2, tick, lineGeo, nodeGeo)
      mats.push(ringMat)
      Object.assign(extra, { ringMat, r1, r2, ticks, lineGeo, nodeGeo, years })
    } else if (id === 'personal') {
      const ico = new THREE.IcosahedronGeometry(1.25, 1)
      const edges = new THREE.EdgesGeometry(ico)
      const netMat = new THREE.LineBasicMaterial({ color: new THREE.Color(PALETTE.cyan).multiplyScalar(1.4), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
      const nodeMat = new THREE.PointsMaterial({ color: new THREE.Color(PALETTE.cyan).multiplyScalar(2.2), size: 0.12, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
      const symbols = [0, 1, 2, 3, 4].map((k) => {
        const t = symbolTexture(k)
        texs.push(t)
        const m = new THREE.SpriteMaterial({ map: t, color: new THREE.Color(PALETTE.cyan).multiplyScalar(1.8), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })
        mats.push(m)
        return m
      })
      geos.push(ico, edges)
      mats.push(netMat, nodeMat)
      Object.assign(extra, { ico, edges, netMat, nodeMat, symbols })
    } else {
      const ct = compassTexture()
      const cg = new THREE.PlaneGeometry(3.4, 3.4)
      cg.rotateX(-Math.PI / 2)
      const cm = new THREE.MeshBasicMaterial({ map: ct, color: new THREE.Color(PALETTE.ivory).multiplyScalar(0.9), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
      texs.push(ct)
      geos.push(cg)
      mats.push(cm)
      Object.assign(extra, { cg, cm })
    }
    return { frameGeo, outlineGeo, outline2Geo, outlineMat, corr, stripMat, endMat, numGeo, numMat, insGeo, insMat, glowColor, geos, mats, texs, extra }
  }, [def, M, shadows, id, corridorLen])

  useEffect(
    () => () => {
      b.geos.forEach((g) => g.dispose())
      b.mats.forEach((m) => m.dispose())
      b.texs.forEach((t) => t.dispose())
    },
    [b],
  )

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const motion = director.reduced ? 0.15 : 1
    const sel = useAtrium.getState().gate === id ? 1 : 0
    const near = Math.max(atriumRuntime.gateNear[id], sel)
    const lit = atriumRuntime.lights
    const k = (0.55 + near * 1.3) * lit
    b.outlineMat.color.copy(b.glowColor).multiplyScalar(1.4 * k + 0.2)
    b.stripMat.color.copy(b.glowColor).multiplyScalar(0.7 * k + 0.1)
    b.endMat.uniforms.uPower.value = (0.35 + near * 0.9 + atriumRuntime.journeyMove * 2) * lit
    b.endMat.uniforms.uTime.value = t
    b.numMat.color.copy(b.glowColor).multiplyScalar(1.4 + near * 1.4)
    b.insMat.color.copy(b.glowColor).multiplyScalar((1.0 + near * 1.2) * lit)
    if (light.current) light.current.intensity = (6 + near * 26) * lit
    if (spin.current) spin.current.rotation.z += dt * 0.12 * motion * (1 + near)
    if (spin2.current) spin2.current.rotation.z -= dt * 0.2 * motion * (1 + near)
    if (net.current) {
      net.current.rotation.y += dt * 0.18 * motion * (1 + near)
      net.current.rotation.x = Math.sin(t * 0.2) * 0.2 * motion
    }
    if (orbit.current) orbit.current.rotation.z += dt * 0.1 * motion
    if (timeline.current) timeline.current.position.y = 2.7 + Math.sin(t * 0.8) * 0.06 * motion
  })

  const [x, z] = polar(GATE_R, def.phi)
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    onSelect(id)
  }
  const over = () => (document.body.style.cursor = 'pointer')
  const out = () => (document.body.style.cursor = '')
  const ex = b.extra as Record<string, never>
  const frameMat = id === 'guided' ? M.gold : id === 'personal' ? M.pillar : M.ivory

  return (
    <>
      <group position={[x, 0, z]} rotation-y={def.phi + Math.PI}>
        <mesh geometry={b.frameGeo} material={frameMat} castShadow={shadows} receiveShadow={shadows} onClick={click} onPointerOver={over} onPointerOut={out} />
        <mesh geometry={b.outlineGeo} material={b.outlineMat} />
        <mesh geometry={b.outline2Geo} material={b.outlineMat} />
        <mesh geometry={b.numGeo} material={b.numMat} position={[0, SPRING + IN_W + 0.42, DEPTH / 2 + 0.06]} />
        <primitive object={b.corr} />
        {/* invisible hit area over the opening */}
        <mesh position={[0, SPRING / 2 + 0.6, 0.2]} onClick={click} onPointerOver={over} onPointerOut={out}>
          <planeGeometry args={[IN_W * 2, SPRING + 1.2]} />
          <meshBasicMaterial visible={false} />
        </mesh>

        {id === 'guided' && (
          <>
            <group position={[0, SPRING + 0.1, 0.25]}>
              <group ref={spin}>
                <mesh geometry={ex.r1} material={ex.ringMat} />
                <primitive object={ex.ticks} />
              </group>
              <group ref={spin2}>
                <mesh geometry={ex.r2} material={ex.ringMat} />
              </group>
            </group>
            <group ref={timeline} position={[0, 2.7, 0.75]}>
              <mesh geometry={ex.lineGeo} material={ex.ringMat} />
              {(ex.years as unknown as { m: THREE.SpriteMaterial; aspect: number }[]).map((y, i) => (
                <group key={i} position-x={-1.6 + i * 0.8}>
                  <mesh geometry={ex.nodeGeo} material={ex.ringMat} />
                  <sprite material={y.m} scale={[0.2 * y.aspect, 0.2, 1]} position-y={0.24} />
                </group>
              ))}
            </group>
          </>
        )}
        {id === 'personal' && (
          <group position={[0, 3.5, 0.1]}>
            <group ref={net}>
              <lineSegments geometry={ex.edges} material={ex.netMat} />
              <points geometry={ex.ico} material={ex.nodeMat} />
            </group>
            <group ref={orbit}>
              {(ex.symbols as unknown as THREE.SpriteMaterial[]).map((m, i) => {
                const a = (i / 5) * Math.PI * 2 + Math.PI / 2
                return <sprite key={i} material={m} position={[Math.cos(a) * 1.85, Math.sin(a) * 1.85, 0.3]} scale={[0.55, 0.55, 1]} />
              })}
            </group>
          </group>
        )}
        {id === 'free' && <mesh geometry={ex.cg} material={ex.cm} position={[0, 0.009, 3.6]} renderOrder={1} />}
        {lights && <pointLight ref={light} position={[0, 3.2, 1.8]} color={def.glow} intensity={6} distance={16} decay={2} />}
      </group>
      <mesh geometry={b.insGeo} material={b.insMat} />
    </>
  )
}

export function JourneyGates(props: Omit<GateProps, 'def'>) {
  return (
    <>
      {GATES.map((g) => (
        <Gate key={g.id} def={g} {...props} />
      ))}
    </>
  )
}
