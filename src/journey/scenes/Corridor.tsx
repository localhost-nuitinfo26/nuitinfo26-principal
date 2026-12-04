import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { director } from '../../state/director'
import { journeyRuntime, useJourney } from '../../state/journey'
import { useStore } from '../../state/store'
import { ERAS } from '../content'
import { ERA_IDS, type EraId } from '../content/types'
import { JOURNEY_UI } from '../content/strings'
import { Builder, tube } from '../kit/builder'
import { canvasTex, FONT, rand } from '../kit/textures'
import { CORRIDOR as C, MARKERS, THRESHOLD_Z } from '../places'
import { clickable, Dust, noCast, Sign, TimeDoor, usePalette, usePlaceLayout, useStatic } from './kit'
import { glyphAtlas, previewTex } from './previews'

const LEN = C.start - C.end
const MID = (C.start + C.end) / 2
const AXIS_Y = 1.9
const SHELL_R = 3.65
const RING_Z = Array.from({ length: 19 }, (_, i) => 4 - i * 4)

/** Where a year sits along the corridor (the gap before 2036 is the threshold). */
export function yearZ(y: number) {
  if (y <= 2026) return MARKERS['2006'].z - (y - 2006) * ((MARKERS['2006'].z - MARKERS['2026'].z) / 20)
  if (y <= 2036) return MARKERS['2026'].z - (y - 2026) * ((MARKERS['2026'].z - MARKERS['2036'].z) / 10)
  return MARKERS['2036'].z - (y - 2036) * ((MARKERS['2036'].z - MARKERS['2046'].z) / 10)
}

/** Chronological markings along one wall: ticks and years, less certain after 2026. */
function markingTex(side: 1 | -1, part: 0 | 1) {
  const W = 4096
  const H = 72
  const z0 = part === 0 ? C.start : MID
  const z1 = part === 0 ? MID : C.end
  return canvasTex(W, H, (ctx) => {
    ctx.clearRect(0, 0, W, H)
    // u runs toward −z on the left wall and toward +z on the right wall
    const uOf = (z: number) => (side === -1 ? (z0 - z) / (z0 - z1) : (z - z1) / (z0 - z1)) * W
    ctx.fillStyle = 'rgba(212,180,119,0.35)'
    ctx.fillRect(0, H - 6, W, 2)
    for (let q = 2006 * 4; q <= 2046 * 4; q++) {
      const y = q / 4
      const z = yearZ(y)
      if (z > z0 || z < z1) continue
      const u = uOf(z)
      const spec = y > 2026
      const major = q % 4 === 0
      ctx.globalAlpha = spec ? 0.35 + 0.3 * Math.abs(Math.sin(q * 1.7)) : 0.9
      ctx.fillStyle = spec ? '#9fe8d0' : '#e9cf96'
      ctx.fillRect(u - (major ? 1.5 : 0.75), major ? H - 30 : H - 16, major ? 3 : 1.5, major ? 26 : 12)
      if (major) {
        ctx.font = `600 30px ${FONT.display}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'alphabetic'
        if (spec) {
          // the future is not fixed: ghosted, slightly displaced numerals
          ctx.globalAlpha = 0.22
          ctx.fillText(String(y), u + 3, H - 36)
          ctx.fillText(String(y), u - 2, H - 38)
          ctx.globalAlpha = 0.5
        }
        ctx.fillText(String(y), u, H - 37)
      }
    }
    ctx.globalAlpha = 1
  })
}

/** The corridor's static architecture: shell, walkway, recessed light, mechanical structures. */
function useShell(P: ReturnType<typeof usePalette>) {
  return useStatic(() => {
    const b = new Builder()
    const panel = canvasTex(
      512,
      512,
      (ctx, w, h) => {
        ctx.fillStyle = '#2a3038'
        ctx.fillRect(0, 0, w, h)
        const r = rand(7)
        for (let i = 0; i < 2600; i++) {
          ctx.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.035)'
          ctx.fillRect(r() * w, r() * h, 2, 2)
        }
        ctx.strokeStyle = 'rgba(8,10,14,0.9)'
        ctx.lineWidth = 6
        ctx.strokeRect(0, 0, w, h)
        ctx.strokeStyle = 'rgba(150,160,175,0.18)'
        ctx.lineWidth = 2
        ctx.strokeRect(8, 8, w - 16, h - 16)
        ctx.fillStyle = 'rgba(8,10,14,0.8)'
        for (const [x, y] of [
          [24, 24],
          [w - 24, 24],
          [24, h - 24],
          [w - 24, h - 24],
        ]) {
          ctx.beginPath()
          ctx.arc(x, y, 5, 0, Math.PI * 2)
          ctx.fill()
        }
      },
      { repeat: [18, 30] },
    )
    P.tex(panel)
    const shellMat = noCast(P.std('#9aa3ae', 0.42, 0.75, { map: panel, side: THREE.BackSide, envMapIntensity: 0.9 }))
    b.add(new THREE.CylinderGeometry(SHELL_R, SHELL_R, LEN, 48, 1, true), shellMat, 0, AXIS_Y, MID, 0, Math.PI / 2)
    // walkway: titanium plates with a gold inlay
    const plates = P.tex(
      canvasTex(
        512,
        512,
        (ctx, w, h) => {
          ctx.fillStyle = '#3a4048'
          ctx.fillRect(0, 0, w, h)
          const r = rand(3)
          for (let i = 0; i < 3000; i++) {
            ctx.fillStyle = `rgba(255,255,255,${r() * 0.04})`
            ctx.fillRect(r() * w, r() * h, 3, 1)
          }
          ctx.fillStyle = '#15191e'
          ctx.fillRect(0, 0, w, 5)
          ctx.fillRect(0, 0, 5, h)
          ctx.fillRect(w / 2, 0, 3, h)
        },
        { repeat: [2, 36] },
      ),
    )
    b.block(P.std('#c7ccd3', 0.32, 0.8, { map: plates, envMapIntensity: 0.8 }), C.halfWidth * 2 + 0.3, 0.3, LEN, 0, -0.3, MID)
    const gold = P.std('#d4b477', 0.25, 1, { envMapIntensity: 1.3 })
    b.block(gold, 0.06, 0.012, LEN, 0, 0, MID)
    // recessed edge light: warm before the threshold, green-gold after
    const pre = P.glow('#ffd59a', 2.2)
    const post = P.glow('#a8ffd8', 1.8)
    for (const s of [-1, 1]) {
      const preLen = C.start - THRESHOLD_Z
      b.block(pre, 0.05, 0.02, preLen, s * (C.halfWidth + 0.08), -0.01, C.start - preLen / 2)
      b.block(post, 0.05, 0.02, THRESHOLD_Z - C.end, s * (C.halfWidth + 0.08), -0.01, (THRESHOLD_Z + C.end) / 2)
      b.block(gold, 0.08, 0.04, LEN, s * (C.halfWidth + 0.17), -0.02, MID)
      // under-floor trench light
      b.block(P.glow('#4fbfe0', 0.9), 0.04, 0.04, LEN, s * 2.9, -1.05, MID)
      // longitudinal mechanical ribs and cable trays
      for (const a of [0.9, 2.2]) {
        const x = Math.cos(a) * (SHELL_R - 0.12) * s
        const y = AXIS_Y + Math.sin(a) * (SHELL_R - 0.12)
        b.block(P.std('#1a1e24', 0.4, 0.7), 0.16, 0.12, LEN, x, y - 0.06, MID, 0)
        b.add(new THREE.CylinderGeometry(0.035, 0.035, LEN, 8), P.std('#5b4631', 0.5, 0.6), x * 0.97, y - 0.18, MID, 0, Math.PI / 2)
      }
    }
    // ceiling light line
    b.block(P.glow('#e9f2ff', 1.4), 0.08, 0.02, LEN, 0, AXIS_Y + SHELL_R - 0.05, MID)
    // end wall with the Chronos emblem; entrance wall around the door
    b.add(new THREE.CircleGeometry(SHELL_R, 48), noCast(P.std('#1d2228', 0.4, 0.7)), 0, AXIS_Y, C.end + 0.01)
    b.add(new THREE.TorusGeometry(1.3, 0.05, 8, 64), gold, 0, 2.2, C.end + 0.05)
    b.add(new THREE.TorusGeometry(0.9, 0.02, 8, 64), P.glow('#ffd27a', 1.8), 0, 2.2, C.end + 0.06)
    const ent = new THREE.Shape()
    ent.absarc(0, 0, SHELL_R, 0, Math.PI * 2, false)
    const hole = new THREE.Path()
    hole.moveTo(-1.2, -AXIS_Y)
    hole.lineTo(1.2, -AXIS_Y)
    hole.lineTo(1.2, 1.25)
    hole.lineTo(-1.2, 1.25)
    hole.lineTo(-1.2, -AXIS_Y)
    ent.holes.push(hole)
    b.add(new THREE.ShapeGeometry(ent, 32), noCast(P.std('#1d2228', 0.4, 0.7, { side: THREE.DoubleSide })), 0, AXIS_Y, C.start + 0.75)
    return b.build()
  })
}

/** Concentric mechanical rings: titanium body, gold inner ring, brackets and luminous ticks (instanced, they turn during travel). */
function Rings({ P }: { P: ReturnType<typeof usePalette> }) {
  const parts = useMemo(() => {
    const bodyGeo = new THREE.TorusGeometry(C.ringR, 0.15, 10, 96)
    const goldGeo = new THREE.TorusGeometry(C.ringR - 0.2, 0.03, 6, 96)
    // brackets + ticks merged into one geometry each
    const br = new Builder()
    const tk = new Builder()
    const bMat = P.std('#20252c', 0.35, 0.8)
    const tMat = P.glow('#8fe9ff', 1.6)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      br.add(new THREE.BoxGeometry(0.34, 0.22, 0.42), bMat, Math.cos(a) * (C.ringR + 0.05), Math.sin(a) * (C.ringR + 0.05), 0, 0, 0, a)
    }
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2
      const major = i % 4 === 0
      tk.add(new THREE.BoxGeometry(major ? 0.1 : 0.05, 0.012, 0.02), tMat, Math.cos(a) * (C.ringR - 0.12), Math.sin(a) * (C.ringR - 0.12), 0.16, 0, 0, a)
    }
    const bg = br.build().children[0] as THREE.Mesh
    const tg = tk.build().children[0] as THREE.Mesh
    const n = RING_Z.length
    const mk = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
      const m = new THREE.InstancedMesh(geo, mat, n)
      m.frustumCulled = false
      return m
    }
    return {
      meshes: [mk(bodyGeo, P.std('#59616c', 0.3, 0.85, { envMapIntensity: 1.1 })), mk(goldGeo, P.std('#d4b477', 0.25, 1, { envMapIntensity: 1.3 })), mk(bg.geometry, bMat), mk(tg.geometry, tMat)],
      angle: RING_Z.map((_, i) => (i * 0.37) % (Math.PI * 2)),
    }
  }, [P])
  useEffect(() => () => parts.meshes.forEach((m) => m.geometry.dispose()), [parts])
  const m4 = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const e = useMemo(() => new THREE.Euler(), [])
  const v = useMemo(() => new THREE.Vector3(), [])
  const one = useMemo(() => new THREE.Vector3(1, 1, 1), [])
  const last = useRef(-1)
  useFrame((_, dt) => {
    const rt = journeyRuntime
    const speed = (director.reduced ? 0 : 0.03) + rt.ringSpin * (director.reduced ? 0.2 : 1.6)
    if (speed === 0 && last.current === 0) return
    last.current = speed
    RING_Z.forEach((z, i) => {
      parts.angle[i] += dt * speed * (i % 2 ? -1 : 1) * (1 + (i % 3) * 0.25)
      e.set(0, 0, parts.angle[i])
      q.setFromEuler(e)
      m4.compose(v.set(0, AXIS_Y, z), q, one)
      for (const m of parts.meshes) m.setMatrixAt(i, m4)
    })
    for (const m of parts.meshes) m.instanceMatrix.needsUpdate = true
  })
  // initial placement
  useEffect(() => {
    RING_Z.forEach((z, i) => {
      e.set(0, 0, parts.angle[i])
      q.setFromEuler(e)
      m4.compose(v.set(0, AXIS_Y, z), q, one)
      for (const m of parts.meshes) m.setMatrixAt(i, m4)
    })
    for (const m of parts.meshes) {
      m.instanceMatrix.needsUpdate = true
      m.computeBoundingSphere()
    }
  }, [parts, e, q, m4, v, one])
  return (
    <>
      {parts.meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </>
  )
}

/** A year marker: a framed window onto the era, its year in light, a console to choose it. */
function Marker({ era, P, lang }: { era: EraId; P: ReturnType<typeof usePalette>; lang: 'en' | 'fr' | 'ar' }) {
  const m = MARKERS[era]
  const e = ERAS[era]
  const x = m.side * 2.5
  const mats = useMemo(() => {
    const prev = P.tex(previewTex(era))
    return {
      preview: P.track(new THREE.MeshBasicMaterial({ map: prev, toneMapped: false, color: new THREE.Color(0.55, 0.55, 0.55) })),
      frame: P.std('#2b3139', 0.35, 0.8),
      gold: P.std('#d4b477', 0.25, 1),
      glow: P.track(new THREE.MeshBasicMaterial({ color: new THREE.Color(e.color).multiplyScalar(0.8), toneMapped: false })),
      base: new THREE.Color(e.color),
    }
  }, [P, era, e.color])
  const lit = useRef(0)
  useFrame((_, dt) => {
    const rt = journeyRuntime
    const target = rt.litMarker === era ? 1 : rt.highlight === `marker:${era}` ? 0.6 : 0
    lit.current += (target - lit.current) * Math.min(1, dt * 4)
    const k = 0.5 + lit.current * 0.75
    mats.preview.color.setScalar(k)
    mats.glow.color.copy(mats.base).multiplyScalar(0.8 + lit.current * 2.2)
  })
  const title = e.text[lang].title
  return (
    <group position={[x, 0, m.z]} rotation-y={m.side === -1 ? Math.PI / 2 : -Math.PI / 2} {...clickable(`marker:${era}`)}>
      <mesh material={mats.preview} position={[0, 1.7, 0.02]}>
        <planeGeometry args={[1.5, 2.25]} />
      </mesh>
      {/* frame */}
      <mesh material={mats.frame} position={[0, 1.7, -0.06]}>
        <boxGeometry args={[1.9, 2.7, 0.1]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} material={mats.gold} position={[s * 0.8, 1.7, 0.04]}>
          <boxGeometry args={[0.06, 2.4, 0.06]} />
        </mesh>
      ))}
      <mesh material={mats.glow} position={[0, 0.5, 0.05]}>
        <boxGeometry args={[1.6, 0.03, 0.03]} />
      </mesh>
      <mesh material={mats.glow} position={[0, 2.86, 0.05]}>
        <boxGeometry args={[1.6, 0.03, 0.03]} />
      </mesh>
      <Sign P={P} lines={[era]} w={1.7} h={0.6} pos={[0, 3.35, 0.04]} opts={{ fg: e.color, glow: true, font: FONT.display, weight: '600' }} />
      <Sign key={lang} P={P} lines={[title]} w={2.2} h={0.24} pos={[0, 0.26, 0.06]} opts={{ fg: '#efe3c6', glow: true, font: lang === 'ar' ? FONT.sans : FONT.display }} />
      {/* console at the walkway's edge */}
      <group position={[0, 0, 0.62]}>
        <mesh material={mats.frame} position-y={0.5}>
          <cylinderGeometry args={[0.16, 0.22, 1, 16]} />
        </mesh>
        <mesh material={mats.glow} position-y={1.02} rotation-x={-0.4}>
          <cylinderGeometry args={[0.2, 0.2, 0.03, 24]} />
        </mesh>
      </group>
      {e.kind === 'speculative' && <Sign P={P} lines={['◇']} w={0.3} h={0.3} pos={[0.95, 3.35, 0.04]} opts={{ fg: '#a8ffd8', glow: true }} />}
    </group>
  )
}

/** The threshold between documented history and imagined futures: branching paths of light. */
function Threshold({ P }: { P: ReturnType<typeof usePalette> }) {
  const { group, mat, floorMat } = useMemo(() => {
    const r = rand(42)
    const lines: THREE.BufferGeometry[] = []
    // branching paths climbing the ring from the floor on both sides
    const grow = (p: THREE.Vector3, dir: THREE.Vector3, len: number, depth: number) => {
      const pts = [p.clone()]
      const q = p.clone()
      for (let i = 0; i < 4; i++) {
        q.addScaledVector(dir, len / 4)
        q.x += (r() - 0.5) * 0.12
        q.y += (r() - 0.5) * 0.12
        pts.push(q.clone())
      }
      lines.push(tube(pts, 0.012 + depth * 0.004, 12, 4))
      if (depth > 0) {
        for (const s of [-1, 1]) {
          const d2 = dir.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), s * (0.35 + r() * 0.3))
          grow(q, d2, len * 0.72, depth - 1)
        }
      }
    }
    for (const s of [-1, 1]) for (const zo of [-0.4, 0, 0.4]) grow(new THREE.Vector3(s * 1.6, 0, zo), new THREE.Vector3(s * 0.35, 1, 0).normalize(), 1.3, 3)
    const group = new THREE.Group()
    const mat = P.holo('#9ff3dc', 0.5)
    const b = new Builder()
    lines.forEach((g) => b.add(g, mat))
    const built = b.build()
    group.add(built)
    // diverging paths on the floor
    const floorMat = P.track(
      new THREE.MeshBasicMaterial({
        map: P.tex(
          canvasTex(256, 1024, (ctx, w, h) => {
            ctx.clearRect(0, 0, w, h)
            ctx.strokeStyle = 'rgba(170,255,225,0.9)'
            ctx.lineWidth = 3
            const path = (x: number, y: number, a: number, depth: number) => {
              const x2 = x + Math.sin(a) * 120
              const y2 = y - 220
              ctx.beginPath()
              ctx.moveTo(x, y)
              ctx.bezierCurveTo(x, y - 90, x2, y2 + 90, x2, y2)
              ctx.stroke()
              if (depth > 0 && y2 > 0) {
                path(x2, y2, a - 0.5, depth - 1)
                path(x2, y2, a + 0.5, depth - 1)
              }
            }
            path(w / 2, h, 0, 4)
          }),
        ),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        opacity: 0.4,
      }),
    )
    return { group, mat, floorMat }
  }, [P])
  useEffect(() => () => group.traverse((o) => (o as THREE.Mesh).geometry?.dispose()), [group])
  useFrame((s) => {
    const k = journeyRuntime.branches
    const pulse = director.reduced ? 1 : 0.85 + 0.15 * Math.sin(s.clock.elapsedTime * 1.3)
    mat.opacity = (0.18 + 0.7 * k) * pulse
    floorMat.opacity = (0.15 + 0.6 * k) * pulse
  })
  return (
    <group position={[0, 0, THRESHOLD_Z]}>
      <primitive object={group} />
      <mesh material={floorMat} rotation-x={-Math.PI / 2} position={[0, 0.012, -4.2]}>
        <planeGeometry args={[3.6, 8]} />
      </mesh>
    </group>
  )
}

/** Holographic fragments of history drifting around the visitor (one draw call). */
function Fragments() {
  const gl = useThree((s) => s.gl)
  const { geo, mat } = useMemo(() => {
    const n = 220
    const r = rand(9)
    const pos = new Float32Array(n * 3)
    const glyph = new Float32Array(n)
    const col = new Float32Array(n * 3)
    const glyphFor: Record<EraId, number[]> = { '2006': [0, 2, 6], '2016': [1, 0, 3], '2026': [3, 7, 1], '2036': [4, 5, 6], '2046': [4, 7, 1] }
    for (let i = 0; i < n; i++) {
      const z = C.start - r() * LEN
      const a = r() * Math.PI * 2
      const rad = 1.4 + r() * 1.5
      pos[i * 3] = Math.cos(a) * rad
      pos[i * 3 + 1] = Math.max(0.4, AXIS_Y + Math.sin(a) * rad * 0.7)
      pos[i * 3 + 2] = z
      // the era section this fragment belongs to
      let era: EraId = '2006'
      for (const id of ERA_IDS) if (z < MARKERS[id].z + 5.5) era = id
      const g = glyphFor[era]
      glyph[i] = g[Math.floor(r() * g.length)]
      const c = new THREE.Color(ERAS[era].color)
      col.set([c.r, c.g, c.b], i * 3)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aGlyph', new THREE.BufferAttribute(glyph, 1))
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, AXIS_Y, MID), LEN)
    const mat = new THREE.ShaderMaterial({
      uniforms: { uAtlas: { value: glyphAtlas() }, uTime: { value: 0 }, uPR: { value: 1 }, uVis: { value: 0.25 }, uCamZ: { value: 0 } },
      vertexShader: /* glsl */ `attribute float aGlyph; attribute vec3 aColor; uniform float uTime, uPR, uVis, uCamZ;
        varying float vGlyph; varying vec3 vColor; varying float vA;
        void main(){ vec3 p = position; p.y += sin(uTime*.4 + p.z)*.08; p.x += cos(uTime*.3 + p.z*1.3)*.06;
          vec4 mv = modelViewMatrix * vec4(p,1.); gl_Position = projectionMatrix * mv;
          vGlyph = aGlyph; vColor = aColor;
          float near = smoothstep(14., 3., abs(p.z - uCamZ));
          vA = uVis * near * (.55 + .45*sin(uTime*.8 + p.z*2.1));
          gl_PointSize = 26. * uPR * (3.2 / -mv.z); }`,
      fragmentShader: /* glsl */ `uniform sampler2D uAtlas; varying float vGlyph; varying vec3 vColor; varying float vA;
        void main(){ vec2 cell = vec2(mod(vGlyph, 4.), floor(vGlyph / 4.)); vec2 uv = (cell + vec2(gl_PointCoord.x, gl_PointCoord.y)) / vec2(4., 2.);
          float a = texture2D(uAtlas, uv).a * vA; if (a < .01) discard; gl_FragColor = vec4(vColor * 1.6, a); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
    return { geo, mat }
  }, [])
  useEffect(
    () => () => {
      geo.dispose()
      ;(mat.uniforms.uAtlas.value as THREE.Texture).dispose()
      mat.dispose()
    },
    [geo, mat],
  )
  useFrame((s) => {
    const u = mat.uniforms
    u.uTime.value = director.reduced ? 0 : s.clock.elapsedTime
    u.uPR.value = gl.getPixelRatio()
    u.uVis.value += (journeyRuntime.fragments - u.uVis.value) * 0.08
    u.uCamZ.value = journeyRuntime.cam.z
  })
  return <points geometry={geo} material={mat} />
}

/**
 * The Time Corridor: a long instrument of titanium rings and gold, its walls
 * engraved with forty years, five year markers opening onto the eras, and a
 * threshold of branching light where documented history ends.
 */
export function Corridor({ active }: { active: boolean }) {
  const P = usePalette()
  const lang = useStore((s) => s.lang)
  const t = JOURNEY_UI[lang]
  const shell = useShell(P)
  const marks = useMemo(() => {
    const out: { tex: THREE.Texture; x: number; z: number; ry: number }[] = []
    for (const side of [-1, 1] as const)
      for (const part of [0, 1] as const) {
        const z0 = part === 0 ? C.start : MID
        const z1 = part === 0 ? MID : C.end
        out.push({ tex: P.tex(markingTex(side, part)), x: side * 3.5, z: (z0 + z1) / 2, ry: side === -1 ? Math.PI / 2 : -Math.PI / 2 })
      }
    return out.map((o) => ({ ...o, mat: P.track(new THREE.MeshBasicMaterial({ map: o.tex, transparent: true, toneMapped: false, depthWrite: false })) }))
  }, [P])

  usePlaceLayout('corridor', active, () => ({
    walk: { minX: -C.halfWidth, maxX: C.halfWidth, minZ: C.end + 1.5, maxZ: C.start + 0.2 },
    boxes: [],
    circles: ERA_IDS.map((id) => ({ x: MARKERS[id].side * 1.9, z: MARKERS[id].z, r: 0.25 })),
    interactables: [
      ...ERA_IDS.map((id) => ({ id: `marker:${id}`, x: MARKERS[id].side * 1.9, y: 1, z: MARKERS[id].z, range: 3.4, facing: 0.45 })),
      { id: 'atrium', x: 0, y: 1.3, z: C.start + 0.6, range: 3.2, facing: 0.6 },
    ],
  }))

  const visible = useJourney((s) => s.place === 'corridor')
  return (
    <group visible={visible && active}>
      <primitive object={shell} />
      <Rings P={P} />
      {marks.map((m, i) => (
        <mesh key={i} material={m.mat} position={[m.x, 2.45, m.z]} rotation-y={m.ry}>
          <planeGeometry args={[LEN / 2, (LEN / 2) * (72 / 4096)]} />
        </mesh>
      ))}
      {ERA_IDS.map((id) => (
        <Marker key={id} era={id} P={P} lang={lang} />
      ))}
      <Threshold P={P} />
      <TimeDoor id="atrium" P={P} pos={[0, 0, C.start + 0.7]} ry={Math.PI} color="#ffc978" label={t.hud.atrium} w={2.2} h={3} />
      <Sign key={lang} P={P} lines={[t.corridor.toUpperCase()]} w={3.2} h={0.32} pos={[0, 4.2, C.end + 0.08]} opts={{ fg: '#e9cf96', glow: true, font: lang === 'ar' ? FONT.sans : FONT.display }} />
      <Fragments />
      <Dust count={260} box={[-2.6, 2.6, 0.2, 4.6, C.end, C.start]} color="#ffe6b8" />
    </group>
  )
}
