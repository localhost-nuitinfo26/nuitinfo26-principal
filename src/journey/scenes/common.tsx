import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { director } from '../../state/director'
import type { Builder } from '../kit/builder'
import type { Palette } from '../kit/palette'
import { canvasTex, rand } from '../kit/textures'

/**
 * Shared pieces of the 2016 – 2046 environments: sky dome, wind turbines,
 * instanced trees and glass partitions. Everything is procedural and original.
 */

/** A gradient sky (no image): drawn behind everything, unaffected by fog. */
export function SkyDome({ top, horizon, bottom = horizon, radius = 160, sun }: { top: string; horizon: string; bottom?: string; radius?: number; sun?: { dir: [number, number, number]; color: string } }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTop: { value: new THREE.Color(top) },
          uHorizon: { value: new THREE.Color(horizon) },
          uBottom: { value: new THREE.Color(bottom) },
          uSunDir: { value: new THREE.Vector3(...(sun?.dir ?? [0, 1, 0])).normalize() },
          uSun: { value: new THREE.Color(sun?.color ?? '#000000') },
        },
        vertexShader: /* glsl */ `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
        fragmentShader: /* glsl */ `uniform vec3 uTop, uHorizon, uBottom, uSunDir, uSun; varying vec3 vDir;
          void main(){
            float y = vDir.y;
            vec3 c = y > 0. ? mix(uHorizon, uTop, pow(clamp(y, 0., 1.), .55)) : mix(uHorizon, uBottom, clamp(-y * 4., 0., 1.));
            float s = max(dot(normalize(vDir), uSunDir), 0.);
            c += uSun * (pow(s, 600.) * 4. + pow(s, 12.) * .35);
            gl_FragColor = vec4(c, 1.);
          }`,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    [top, horizon, bottom, sun?.color, sun?.dir],
  )
  useEffect(() => () => mat.dispose(), [mat])
  return (
    <mesh material={mat} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[radius, 32, 16]} />
    </mesh>
  )
}

/** A three-bladed wind turbine; the tower goes into the builder, the rotor is returned (animate its z rotation). */
export function turbine(b: Builder, P: Palette, mat: THREE.Material, x: number, z: number, h: number, ry = 0) {
  b.cyl(mat, h * 0.018, h * 0.032, h, x, 0, z, 14)
  const c = Math.cos(ry)
  const s = Math.sin(ry)
  b.add(new THREE.CapsuleGeometry(h * 0.03, h * 0.09, 4, 10), mat, x - s * h * 0.02, h + h * 0.01, z - c * h * 0.02, ry, Math.PI / 2)
  const rotor = new THREE.Group()
  rotor.position.set(x + s * h * 0.07, h + h * 0.01, z + c * h * 0.07)
  rotor.rotation.y = ry
  const spin = new THREE.Group()
  rotor.add(spin)
  const blade = new THREE.BufferGeometry()
  // a tapered, slightly twisted blade
  const L = h * 0.48
  const pts = [
    [-0.035, 0, 0],
    [0.04, 0, 0.004],
    [0.022, 1, 0],
    [-0.01, 1, 0],
  ].map(([px, py, pz]) => [px * L * (1 - py * 0.6), py * L, pz * L])
  blade.setAttribute('position', new THREE.Float32BufferAttribute([...pts[0], ...pts[1], ...pts[2], ...pts[0], ...pts[2], ...pts[3]], 3))
  blade.computeVertexNormals()
  const bm = P.std('#f4f6f8', 0.35, 0.05, { side: THREE.DoubleSide })
  // three blades and the hub merged into one mesh (one draw call per rotor)
  const parts = [0, 1, 2].map((i) => blade.clone().rotateZ((i / 3) * Math.PI * 2))
  const hub = new THREE.SphereGeometry(h * 0.028, 12, 8).scale(1, 1, 1.6)
  hub.deleteAttribute('uv')
  parts.forEach((p) => p.deleteAttribute('uv'))
  const hubFlat = hub.toNonIndexed()
  const rotorGeo = mergeGeometries([...parts, hubFlat])
  hubFlat.dispose()
  blade.dispose()
  parts.forEach((p) => p.dispose())
  hub.dispose()
  const m = new THREE.Mesh(rotorGeo, bm)
  m.castShadow = true
  spin.add(m)
  spin.userData.turbine = 0.6 + ((x * 13.1 + z * 7.7) % 1 + 1) % 1 * 0.6
  return rotor
}

/** Spins every turbine rotor under `root` (speed multiplies the base rate). */
export function useTurbines(root: THREE.Object3D | null, speed: () => number = () => 1) {
  const list = useRef<THREE.Object3D[]>([])
  useEffect(() => {
    const l: THREE.Object3D[] = []
    root?.traverse((o) => {
      if (o.userData.turbine) l.push(o)
    })
    list.current = l
  }, [root])
  useFrame((_, dt) => {
    const k = speed() * (director.reduced ? 0.25 : 1) * Math.min(dt, 0.1)
    for (const o of list.current) o.rotation.z += o.userData.turbine * k
  })
}

/** Low-poly trees as three instanced meshes (trunk + two canopy masses). */
export function Trees({ P, items, canopy = '#5f9a4e', canopy2 = '#77ad5c', trunk = '#6b4f37' }: { P: Palette; items: [number, number, number][]; canopy?: string; canopy2?: string; trunk?: string }) {
  const meshes = useMemo(() => {
    const r = rand(items.length * 7 + 3)
    const trunkGeo = new THREE.CylinderGeometry(0.07, 0.11, 1, 7)
    trunkGeo.translate(0, 0.5, 0)
    const crown = new THREE.IcosahedronGeometry(1, 1)
    const tm = P.std(trunk, 0.85)
    const cm = P.std(canopy, 0.8, 0, { flatShading: true })
    const cm2 = P.std(canopy2, 0.8, 0, { flatShading: true })
    const a = new THREE.InstancedMesh(trunkGeo, tm, items.length)
    const b = new THREE.InstancedMesh(crown, cm, items.length)
    const c = new THREE.InstancedMesh(crown, cm2, items.length)
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    items.forEach(([x, z, s], i) => {
      const h = 2.2 * s
      m.compose(new THREE.Vector3(x, 0, z), q.identity(), new THREE.Vector3(s, h, s))
      a.setMatrixAt(i, m)
      e.set(r() * 0.4, r() * 6, r() * 0.4)
      q.setFromEuler(e)
      m.compose(new THREE.Vector3(x, h + 0.55 * s, z), q, new THREE.Vector3(1.05 * s, 0.9 * s, 1.05 * s))
      b.setMatrixAt(i, m)
      m.compose(new THREE.Vector3(x + 0.35 * s * (r() - 0.5), h + 1.25 * s, z + 0.35 * s * (r() - 0.5)), q, new THREE.Vector3(0.7 * s, 0.65 * s, 0.7 * s))
      c.setMatrixAt(i, m)
    })
    for (const im of [a, b, c]) {
      im.castShadow = true
      im.receiveShadow = true
      im.computeBoundingSphere()
    }
    return { a, b, c, geos: [trunkGeo, crown] }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [P])
  useEffect(() => () => meshes.geos.forEach((g) => g.dispose()), [meshes])
  return (
    <group>
      <primitive object={meshes.a} />
      <primitive object={meshes.b} />
      <primitive object={meshes.c} />
    </group>
  )
}

/** A framed glass partition from (x0, z0) to (x1, z1), with its collider. */
export function glassWall(b: Builder, glass: THREE.Material, frame: THREE.Material, x0: number, z0: number, x1: number, z1: number, h: number, collide = true) {
  const dx = x1 - x0
  const dz = z1 - z0
  const len = Math.hypot(dx, dz)
  const ry = Math.atan2(-dz, dx)
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  b.add(new THREE.PlaneGeometry(len, h - 0.12), glass, cx, h / 2, cz, ry)
  b.add(new THREE.BoxGeometry(len, 0.06, 0.06), frame, cx, h - 0.03, cz, ry)
  b.add(new THREE.BoxGeometry(len, 0.08, 0.07), frame, cx, 0.04, cz, ry)
  const n = Math.max(1, Math.round(len / 1.6))
  for (let i = 0; i <= n; i++) {
    const t = i / n
    b.add(new THREE.BoxGeometry(0.05, h, 0.06), frame, x0 + dx * t, h / 2, z0 + dz * t, ry)
  }
  if (collide) b.collideBox(cx, cz, len, 0.2, ry)
}

/* ------------------------------------------------------------------ */
/* shared builders and textures of the outdoor eras (2036, 2046)        */

const _up = new THREE.Vector3(0, 1, 0)

/** A cylinder between two points. */
export function rod(b: Builder, mat: THREE.Material, a: THREE.Vector3, c: THREE.Vector3, r: number, seg = 6) {
  const d = new THREE.Vector3().subVectors(c, a)
  const len = d.length()
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(_up, d.normalize()), 'YXZ')
  b.add(new THREE.CylinderGeometry(r, r, len, seg), mat, (a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2, e.y, e.x, e.z)
}

/** Place parts in a local frame (origin ox/oz, turned by yaw) — for benches, bikes, chairs. */
export function at(b: Builder, ox: number, oz: number, yaw: number) {
  const c = Math.cos(yaw)
  const s = Math.sin(yaw)
  const P = (x: number, z: number): [number, number] => [ox + x * c + z * s, oz - x * s + z * c]
  return {
    add(geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
      const [wx, wz] = P(x, z)
      b.add(geo, mat, wx, y, wz, ry + yaw, rx, rz, sx, sy, sz)
    },
    block(mat: THREE.Material, w: number, h: number, d: number, x: number, y0: number, z: number, ry = 0) {
      const [wx, wz] = P(x, z)
      b.add(new THREE.BoxGeometry(w, h, d), mat, wx, y0 + h / 2, wz, ry + yaw)
    },
    rod(mat: THREE.Material, a: [number, number, number], e: [number, number, number], r: number) {
      const [ax, az] = P(a[0], a[2])
      const [ex, ez] = P(e[0], e[2])
      rod(b, mat, new THREE.Vector3(ax, a[1], az), new THREE.Vector3(ex, e[1], ez), r)
    },
    box(x: number, z: number, w: number, d: number) {
      const [wx, wz] = P(x, z)
      b.collideBox(wx, wz, w, d, yaw)
    },
  }
}

export function roundRect(w: number, d: number, r: number) {
  const s = new THREE.Shape()
  const x0 = -w / 2
  const y0 = -d / 2
  r = Math.max(0.05, Math.min(r, w / 2 - 0.01, d / 2 - 0.01))
  s.moveTo(x0 + r, y0)
  s.lineTo(x0 + w - r, y0)
  s.absarc(x0 + w - r, y0 + r, r, -Math.PI / 2, 0, false)
  s.lineTo(x0 + w, y0 + d - r)
  s.absarc(x0 + w - r, y0 + d - r, r, 0, Math.PI / 2, false)
  s.lineTo(x0 + r, y0 + d)
  s.absarc(x0 + r, y0 + d - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(x0, y0 + r)
  s.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false)
  return s
}

/** A shape extruded upward (footprint in x / z, from y = 0 to h). */
export function slab(shape: THREE.Shape, h: number, seg = 5) {
  return new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: seg }).rotateX(-Math.PI / 2)
}

/** Scale a geometry's UVs (so a tiling texture keeps its real-world size). */
export function uvScale<T extends THREE.BufferGeometry>(g: T, su: number, sv: number) {
  const uv = g.attributes.uv as THREE.BufferAttribute
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv)
  return g
}


/** A curved wall piece (part of a cylinder around cx/cz) with colliders along its chord. */
export function arcWall(b: Builder, mat: THREE.Material, cx: number, cz: number, r: number, th0: number, th1: number, h: number, y0 = 0, collide = true) {
  b.add(new THREE.CylinderGeometry(r, r, h, 24, 1, true, th0, th1 - th0), mat, cx, y0 + h / 2, cz)
  if (!collide) return
  const n = 4
  for (let i = 0; i < n; i++) {
    const a0 = th0 + ((th1 - th0) * i) / n
    const a1 = th0 + ((th1 - th0) * (i + 1)) / n
    const x0 = cx + Math.sin(a0) * r
    const z0 = cz + Math.cos(a0) * r
    const x1 = cx + Math.sin(a1) * r
    const z1 = cz + Math.cos(a1) * r
    b.collideBox((x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0), 0.5, Math.atan2(-(z1 - z0), x1 - x0))
  }
}

/** The dashed, glowing flow shader (energy or water moving through a pipe). */
export function flowMat(P: Palette, color: string) {
  return P.track(
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uBoost: { value: 0 }, uColor: { value: new THREE.Color(color) } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: /* glsl */ `uniform float uTime, uBoost; uniform vec3 uColor; varying vec2 vUv;
        void main(){ float d = fract(vUv.x * 12. - uTime * (.5 + uBoost * 1.5)); float dash = smoothstep(.0, .2, d) * smoothstep(.55, .3, d);
          gl_FragColor = vec4(uColor * (.2 + dash * (1. + uBoost * 1.6)) * (.25 + uBoost), .6); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  )
}


export function leafTex(seed: number) {
  const r = rand(seed)
  return canvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#2f5a2a'
      ctx.fillRect(0, 0, w, h)
      const greens = ['#3f7a35', '#4e8c3f', '#5f9d4a', '#2f6a30', '#77ad5c', '#86b86a']
      for (let i = 0; i < 900; i++) {
        ctx.fillStyle = greens[Math.floor(r() * greens.length)]
        ctx.beginPath()
        ctx.ellipse(r() * w, r() * h, 3 + r() * 7, 2 + r() * 4, r() * Math.PI, 0, Math.PI * 2)
        ctx.fill()
      }
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = r() < 0.5 ? '#f2e3a0' : '#e9a9c0'
        ctx.beginPath()
        ctx.arc(r() * w, r() * h, 1.6 + r() * 1.6, 0, Math.PI * 2)
        ctx.fill()
      }
    },
    { repeat: [1, 1] },
  )
}

export function solarTex() {
  return canvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#c9ced4'
      ctx.fillRect(0, 0, w, h)
      const n = 6
      const m = 10
      for (let y = 0; y < m; y++)
        for (let x = 0; x < n; x++) {
          const g = ctx.createLinearGradient(0, 0, w, h)
          g.addColorStop(0, '#22468a')
          g.addColorStop(1, '#152c58')
          ctx.fillStyle = g
          ctx.fillRect(x * (w / n) + 2, y * (h / m) + 2, w / n - 4, h / m - 4)
        }
      ctx.strokeStyle = 'rgba(200,220,255,0.25)'
      for (let x = 0; x < n; x++) {
        ctx.beginPath()
        ctx.moveTo(x * (w / n) + w / n / 2, 0)
        ctx.lineTo(x * (w / n) + w / n / 2, h)
        ctx.stroke()
      }
    },
    { repeat: [1, 1] },
  )
}


/** A normal map of soft ripples (tiles seamlessly; offset it to make water move). */
export function rippleNormalTex() {
  return canvasTex(
    256,
    256,
    (ctx, w, h) => {
      const img = ctx.createImageData(w, h)
      const T = Math.PI * 2
      const H = (x: number, y: number) =>
        Math.sin((x / w) * T * 3 + Math.sin((y / h) * T * 2) * 1.2) * 0.5 + Math.sin((y / h) * T * 4 + (x / w) * T) * 0.35 + Math.sin(((x + y) / w) * T * 5) * 0.15
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const nx = -(H(x + 1, y) - H(x - 1, y)) * 2.4
          const ny = -(H(x, y + 1) - H(x, y - 1)) * 2.4
          const l = Math.hypot(nx, ny, 1)
          const i = (y * w + x) * 4
          img.data[i] = (nx / l / 2 + 0.5) * 255
          img.data[i + 1] = (ny / l / 2 + 0.5) * 255
          img.data[i + 2] = (1 / l / 2 + 0.5) * 255
          img.data[i + 3] = 255
        }
      ctx.putImageData(img, 0, 0)
    },
    { srgb: false, repeat: [1, 1] },
  )
}

