import * as THREE from 'three'
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { atriumRuntime, useAtrium } from '../../state/atrium'
import { director } from '../../state/director'
import { journeyRuntime, useJourney, type BoxCollider, type CircleCollider, type Interactable, type Place } from '../../state/journey'
import type { ModelId } from '../content/types'
import { Builder, disposeGroup } from '../kit/builder'
import { Palette } from '../kit/palette'
import { labelTex } from '../kit/textures'
import { buildModel, DISPLAY_SCALE, modelAnimator } from '../models'
import { PLACES } from '../places'
import { QUALITY } from '../../config/quality'
import { useStore } from '../../state/store'

/** One palette per scene, disposed with it. */
export function usePalette() {
  const P = useMemo(() => new Palette(), [])
  useEffect(() => () => P.dispose(), [P])
  return P
}

/** Marks a material as part of a building shell: it receives shadows but does not cast them. */
export function noCast<T extends THREE.Material>(m: T) {
  m.userData.noCast = true
  return m
}

/** A static group built once (geometries disposed on unmount). */
export function useStatic<T extends THREE.Object3D>(build: () => T, deps: unknown[] = []) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(build, deps)
  useEffect(() => () => disposeGroup(g), [g])
  return g
}

/** Build a static environment with a Builder: merged meshes plus its colliders (geometries disposed on unmount). */
/** Builds a merged environment; objects returned by `fn` (animated parts) are added to the group. */
export function useBuilt(fn: (b: Builder) => void | THREE.Object3D[], deps: unknown[] = []) {
  const built = useMemo(() => {
    const b = new Builder()
    const extra = fn(b)
    const boxes = b.boxes
    const circles = b.circles
    const group = b.build({ shadows: QUALITY[useStore.getState().tier].shadows > 0 })
    if (Array.isArray(extra)) extra.forEach((o) => group.add(o))
    return { group, boxes, circles }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => () => disposeGroup(built.group), [built])
  return built
}

export interface PlaceLayout {
  walk: { minX: number; maxX: number; minZ: number; maxZ: number }
  boxes: BoxCollider[]
  circles: CircleCollider[]
  interactables: Interactable[]
}

/** NOUR's platform is part of every place: collider and interactable. */
function withNour(place: Place, l: PlaceLayout): PlaceLayout {
  const n = PLACES[place].nour
  return {
    ...l,
    circles: [...l.circles, { x: n.x, z: n.z, r: 0.62 }],
    interactables: [...l.interactables, { id: 'nour', x: n.x, y: 1.4, z: n.z, range: 3.2, facing: 0.55 }],
  }
}

/** Registers the walkable area, colliders and interactables of the active place. */
export function usePlaceLayout(place: Place, active: boolean, layout: () => PlaceLayout) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const l = useMemo(() => withNour(place, layout()), [place])
  useLayoutEffect(() => {
    if (!active) return
    const rt = journeyRuntime
    Object.assign(rt.walk, l.walk)
    rt.boxes = l.boxes
    rt.circles = l.circles
    rt.interactables = l.interactables
    return () => {
      if (rt.interactables === l.interactables) {
        rt.boxes = []
        rt.circles = []
        rt.interactables = []
      }
    }
  }, [l, active])
  return l
}

/**
 * Behind the veil, rendering pauses while the place's shaders compile
 * asynchronously against an offscreen target (frames are drawn into the
 * post-processing buffer, and three keys programs by render target). Then three
 * real frames, then the place is reported ready.
 */
export function PlaceReady({ place }: { place: Place }) {
  const { gl, scene, camera, setFrameloop } = useThree()
  useLayoutEffect(() => {
    setFrameloop('never')
    return () => setFrameloop('always')
  }, [setFrameloop])
  useEffect(() => {
    let cancelled = false
    const t0 = performance.now()
    const done = () => {
      if (cancelled) return
      setFrameloop('always')
      let n = 0
      const tick = () => {
        if (cancelled) return
        if (++n >= 3) {
          const w = window as unknown as { __m2046Journey?: Record<string, unknown> }
          w.__m2046Journey = { ...(w.__m2046Journey ?? {}), [place]: { compileMs: Math.round(performance.now() - t0), programs: gl.info.programs?.length, geometries: gl.info.memory.geometries, textures: gl.info.memory.textures } }
          if (useJourney.getState().place === place) useJourney.getState().setReady(true)
        } else requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    }
    const prev = gl.getRenderTarget()
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType })
    gl.setRenderTarget(rt)
    const compiling = gl.compileAsync(scene, camera)
    gl.setRenderTarget(prev)
    compiling.then(done, done).finally(() => rt.dispose())
    return () => {
      cancelled = true
    }
  }, [gl, scene, camera, setFrameloop, place])
  return null
}

/** 3D clicks (ignored while the pointer is locked: the centre prompt is used instead). */
export function select(id: string) {
  atriumRuntime.hit = true
  if (useJourney.getState().pointerLocked || atriumRuntime.dragged) return
  window.dispatchEvent(new CustomEvent('journey:interact', { detail: id }))
}
export const clickable = (id: string) => ({
  onClick: (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    select(id)
  },
  onPointerOver: () => (document.body.style.cursor = 'pointer'),
  onPointerOut: () => (document.body.style.cursor = ''),
})

/** Model objects shown at stations, by artifact id (the inspector rotates them). */
export const stationObjects = new Map<string, { pivot: THREE.Object3D; radius: number }>()

/**
 * An artifact on display: plinth, model and a subtle illumination ring that
 * brightens when the visitor faces it. Click / tap opens it.
 */
export function Station({
  id,
  model,
  P,
  x,
  z,
  y = 0,
  ry = 0,
  scale,
  plinth = 'round',
  color = '#d4b477',
  plinthColor = '#1b2028',
  screen,
  children,
}: {
  id: string
  model: ModelId
  P: Palette
  x: number
  z: number
  y?: number
  ry?: number
  scale?: number
  plinth?: 'round' | 'square' | 'none'
  color?: string
  plinthColor?: string
  screen?: THREE.Texture
  children?: ReactNode
}) {
  const s = scale ?? DISPLAY_SCALE[model] ?? 1
  const built = useMemo(() => {
    const g = buildModel(model, P, { screen })
    g.scale.setScalar(s)
    g.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.isMesh && !(m.material as THREE.Material).transparent) m.castShadow = true
    })
    const box = new THREE.Box3().setFromObject(g)
    const c = box.getCenter(new THREE.Vector3())
    const size = box.getSize(new THREE.Vector3())
    g.position.set(-c.x, -c.y, -c.z)
    const pivot = new THREE.Group()
    pivot.add(g)
    pivot.position.set(c.x, c.y, c.z)
    return { g, pivot, radius: Math.max(size.x, size.y, size.z) * 0.5, height: size.y }
  }, [model, P, s, screen])
  const animate = useMemo(() => modelAnimator(built.g), [built])
  useEffect(() => () => disposeGroup(built.g), [built])
  const plinthH = plinth === 'none' ? 0 : 0.9
  const ring = useMemo(() => P.holo(color, 0.12), [P, color])
  const top = useRef<THREE.Group>(null)

  useEffect(() => {
    stationObjects.set(id, { pivot: built.pivot, radius: built.radius })
    return () => {
      if (stationObjects.get(id)?.pivot === built.pivot) stationObjects.delete(id)
    }
  }, [id, built])

  useFrame((state, dt) => {
    const d = Math.min(dt, 0.1)
    const rt = journeyRuntime
    const lit = rt.highlight === `artifact:${id}`
    const st = useJourney.getState()
    const inspected = st.inspecting && (st.artifact === id || rt.inspectTarget === id)
    ring.opacity += ((lit || inspected ? 0.75 : 0.14) - ring.opacity) * Math.min(1, d * 5)
    animate(state.clock.elapsedTime, d, director.reduced ? 0.25 : 1)
    const p = built.pivot
    if (inspected) {
      p.rotation.y += (rt.inspect.rotY - p.rotation.y) * Math.min(1, d * 10)
      p.rotation.x += (rt.inspect.rotX - p.rotation.x) * Math.min(1, d * 10)
    } else {
      p.rotation.y *= Math.exp(-d * 4)
      p.rotation.x *= Math.exp(-d * 4)
    }
  })

  const geo = useMemo(() => {
    if (plinth === 'none') return null
    const w = Math.max(0.5, built.radius * 1.5)
    return {
      body: plinth === 'round' ? new THREE.CylinderGeometry(w * 0.5, w * 0.56, plinthH, 40) : new THREE.BoxGeometry(w, plinthH, w),
      cap: plinth === 'round' ? new THREE.CylinderGeometry(w * 0.52, w * 0.52, 0.03, 40) : new THREE.BoxGeometry(w * 1.04, 0.03, w * 1.04),
      ring: new THREE.RingGeometry(w * 0.62, w * 0.7, 48),
    }
  }, [plinth, built.radius, plinthH])
  useEffect(
    () => () => {
      if (geo) Object.values(geo).forEach((g) => g.dispose())
    },
    [geo],
  )
  const mats = useMemo(() => ({ body: P.std(plinthColor, 0.4, plinthColor === '#1b2028' ? 0.5 : 0.05), cap: P.std('#d4b477', 0.28, 1) }), [P, plinthColor])

  return (
    <group position={[x, y, z]} rotation-y={ry} {...clickable(`artifact:${id}`)}>
      {geo && (
        <>
          <mesh geometry={geo.body} material={mats.body} position-y={plinthH / 2} />
          <mesh geometry={geo.cap} material={mats.cap} position-y={plinthH + 0.015} />
        </>
      )}
      {geo && <mesh geometry={geo.ring} material={ring} rotation-x={-Math.PI / 2} position-y={0.01} />}
      <group ref={top} position-y={plinthH + 0.03}>
        <primitive object={built.pivot} />
      </group>
      {children}
    </group>
  )
}

/** A flat sign (signage, plaques, chalkboard writing). */
export function Sign({ lines, w, h, pos, ry = 0, rx = 0, P, opts = {} }: { lines: string[]; w: number; h: number; pos: [number, number, number]; ry?: number; rx?: number; P: Palette; opts?: Parameters<typeof labelTex>[1] & { glow?: boolean } }) {
  const mat = useMemo(() => {
    const ch = Math.min(512, 128 * lines.length)
    const cw = Math.min(2048, Math.max(128, Math.round((ch * w) / h)))
    const t = P.tex(labelTex(lines, { w: cw, h: Math.round((cw * h) / w), ...opts }))
    return opts.glow
      ? P.track(new THREE.MeshBasicMaterial({ map: t, transparent: !opts.bg, toneMapped: false }))
      : P.track(new THREE.MeshStandardMaterial({ map: t, transparent: !opts.bg, roughness: 0.7 }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [P, lines.join('|'), w, h])
  return (
    <mesh position={pos} rotation={[rx, ry, 0]} material={mat}>
      <planeGeometry args={[w, h]} />
    </mesh>
  )
}

/**
 * A doorway of light: back to the Time Corridor, or on to the next era. Its
 * membrane shimmers in the destination's colour.
 */
export function TimeDoor({ id, P, pos, ry = 0, color, label, w = 1.8, h = 2.6 }: { id: string; P: Palette; pos: [number, number, number]; ry?: number; color: string; label: string; w?: number; h?: number }) {
  const mat = useMemo(
    () =>
      P.track(
        new THREE.ShaderMaterial({
          uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uLit: { value: 0 } },
          vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
          fragmentShader: /* glsl */ `uniform float uTime; uniform vec3 uColor; uniform float uLit; varying vec2 vUv;
            void main(){
              vec2 c = vUv - .5;
              float r = length(c * vec2(1., .7));
              float bands = .5 + .5 * sin(r * 28. - uTime * 2.2);
              float edge = smoothstep(.5, .3, max(abs(c.x) * 1.0, abs(c.y)));
              float k = (.35 + .25 * bands + uLit * .5) * edge;
              gl_FragColor = vec4(uColor * k * 1.6, k);
            }`,
          transparent: true,
          depthWrite: false,
          toneMapped: false,
        }),
      ),
    [P, color],
  )
  const frame = useMemo(() => ({ m: P.std('#d4b477', 0.3, 1), g: P.glow(color, 1.6) }), [P, color])
  useFrame((s) => {
    mat.uniforms.uTime.value = director.reduced ? 0 : s.clock.elapsedTime
    const lit = journeyRuntime.highlight === id ? 1 : 0
    mat.uniforms.uLit.value += (lit - mat.uniforms.uLit.value) * 0.1
  })
  return (
    <group position={pos} rotation-y={ry} {...clickable(id)}>
      <mesh material={mat} position-y={h / 2}>
        <planeGeometry args={[w, h]} />
      </mesh>
      <mesh material={frame.m} position={[-w / 2 - 0.06, h / 2, 0]}>
        <boxGeometry args={[0.12, h + 0.12, 0.2]} />
      </mesh>
      <mesh material={frame.m} position={[w / 2 + 0.06, h / 2, 0]}>
        <boxGeometry args={[0.12, h + 0.12, 0.2]} />
      </mesh>
      <mesh material={frame.m} position={[0, h + 0.06, 0]}>
        <boxGeometry args={[w + 0.24, 0.12, 0.2]} />
      </mesh>
      <mesh material={frame.g} position={[0, h + 0.13, 0.04]}>
        <boxGeometry args={[w + 0.1, 0.012, 0.14]} />
      </mesh>
      <Sign P={P} lines={[label]} w={w + 0.6} h={0.32} pos={[0, h + 0.4, 0.02]} opts={{ fg: '#f3e6c8', glow: true, weight: '600', font: '"Cinzel", serif' }} />
    </group>
  )
}

/** Slow floating dust in the light (one draw call). */
export function Dust({ count, box, color = '#fff2d8', size = 3 }: { count: number; box: [number, number, number, number, number, number]; color?: string; size?: number }) {
  const gl = useThree((s) => s.gl)
  const { geo, mat } = useMemo(() => {
    const [x0, x1, y0, y1, z0, z1] = box
    const pos = new Float32Array(count * 3)
    const seed = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = x0 + Math.random() * (x1 - x0)
      pos[i * 3 + 1] = y0 + Math.random() * (y1 - y0)
      pos[i * 3 + 2] = z0 + Math.random() * (z1 - z0)
      seed[i] = Math.random()
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2)
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uPR: { value: 1 }, uColor: { value: new THREE.Color(color) }, uSize: { value: size }, uY: { value: new THREE.Vector2(y0, y1) } },
      vertexShader: /* glsl */ `attribute float aSeed; uniform float uTime, uPR, uSize; uniform vec2 uY; varying float vA;
        void main(){ vec3 p = position; float t = uTime;
          p.x += sin(t*.13 + aSeed*40.)*.5; p.z += cos(t*.11 + aSeed*23.)*.5;
          p.y = uY.x + mod(p.y - uY.x + t*(.03 + aSeed*.05), uY.y - uY.x);
          vec4 mv = modelViewMatrix * vec4(p,1.); gl_Position = projectionMatrix * mv;
          vA = .35 + .65 * sin(t*.5 + aSeed*50.) * sin(t*.5 + aSeed*50.);
          gl_PointSize = (1. + aSeed*uSize) * uPR * (4. / -mv.z); }`,
      fragmentShader: /* glsl */ `uniform vec3 uColor; varying float vA; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(uColor, smoothstep(.5, 0., d) * vA * .5); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
    return { geo, mat }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, color, size, ...box])
  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
    },
    [geo, mat],
  )
  useFrame((s) => {
    mat.uniforms.uTime.value = director.reduced ? 0 : s.clock.elapsedTime
    mat.uniforms.uPR.value = gl.getPixelRatio()
  })
  return <points geometry={geo} material={mat} />
}

/** Applies the arrival light-up (journeyRuntime.lights) to a set of emissive materials. */
export function useLightUp(mats: { m: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial; base: THREE.Color }[]) {
  const last = useRef(-1)
  useFrame(() => {
    const k = journeyRuntime.lights
    if (Math.abs(k - last.current) < 0.003) return
    last.current = k
    for (const { m, base } of mats) {
      if (m instanceof THREE.MeshStandardMaterial) m.emissive.copy(base).multiplyScalar(0.2 + 0.8 * k)
      else m.color.copy(base).multiplyScalar(0.25 + 0.75 * k)
    }
  })
}

/** Is NOUR speaking (for scenes that react to her)? */
export const nourSpeaking = () => useAtrium.getState().dialogue !== null
