import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshReflectorMaterial } from '@react-three/drei'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { PALETTE } from '../config/theme'
import { director } from '../state/director'
import { buildInstances, buildStrips, type BoxInstance, type StripDef } from './geometry'
import { createStripMaterial, type Materials } from './materials'
import { mistFrag, mistVert } from './shaders'
import { floorTextures } from './textures'
import { STAIRS_FRONT } from './MuseumArchitecture'

const FLOOR = 700
const TILE_WORLD = 18 // metres covered by one floor texture (4 × 4.5 m tiles)

const ss = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

interface Props {
  materials: Materials
  reflector: number
  texSize: number
  mistLayers: number
  shadows: boolean
}

export function MuseumPlaza({ materials: M, reflector, texSize, mistLayers, shadows }: Props) {
  const tex = useMemo(() => {
    const { map, rough } = floorTextures(texSize)
    const m = map.clone()
    const r = rough.clone()
    for (const t of [m, r]) {
      t.repeat.set(FLOOR / TILE_WORLD, FLOOR / TILE_WORLD)
      t.needsUpdate = true
    }
    return { map: m, rough: r }
  }, [texSize])

  const built = useMemo(() => {
    const group = new THREE.Group()
    const z0 = STAIRS_FRONT + 1.2
    const z1 = 260
    // Long lines converging on the portal; ignite from the visitor toward the museum.
    const lines: StripDef[] = []
    for (const x of [10.5, 21.6])
      for (const s of [-1, 1]) lines.push({ a: [s * x, 0.012, z1], b: [s * x, 0.012, z0], width: x > 15 ? 0.26 : 0.2, normal: [0, 1, 0], delay: x > 15 ? 0.15 : 0 })
    const lineMat = createStripMaterial(PALETTE.gold, 1.5, 0, 1, 1)
    const lineMesh = buildStrips(lines, lineMat)
    group.add(lineMesh)

    // Cross bands, dimmer, ignite outward from the axis
    const cross: StripDef[] = []
    for (let z = z0 + 10; z < 200; z += 22)
      for (const s of [-1, 1]) cross.push({ a: [0, 0.011, z], b: [s * 21.6, 0.011, z], width: 0.12, normal: [0, 1, 0], delay: Math.min(1, (z - z0) / 200) })
    const crossMat = createStripMaterial(PALETTE.gold, 0.55)
    const crossMesh = buildStrips(cross, crossMat)
    group.add(crossMesh)

    // Light pylons lining the approach (give scale and lead the eye)
    const pylons: BoxInstance[] = []
    const caps: BoxInstance[] = []
    for (let k = 0; k < 9; k++)
      for (const s of [-1, 1]) {
        const z = z0 + 6 + k * 19
        pylons.push({ p: [s * 30, 1.75, z], s: [1, 1, 1] })
        caps.push({ p: [s * 30, 3.56, z], s: [0.52, 0.09, 0.52] })
      }
    const pylonMesh = buildInstances(new RoundedBoxGeometry(0.62, 3.5, 0.62, 2, 0.06), M.pillar, pylons, false)
    pylonMesh.castShadow = shadows
    group.add(pylonMesh)
    const capMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.gold), toneMapped: false })
    group.add(buildInstances(new THREE.BoxGeometry(1, 1, 1), capMat, caps))

    // Low mist sheets
    const mistMats: THREE.ShaderMaterial[] = []
    const mistGeo = new THREE.PlaneGeometry(1, 1)
    mistGeo.rotateX(-Math.PI / 2)
    for (let i = 0; i < mistLayers; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: mistVert,
        fragmentShader: mistFrag,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0 },
          uMotion: { value: 1 },
          uColor: { value: new THREE.Color('#3a4f6e') },
          uCyan: { value: new THREE.Color(PALETTE.cyan) },
        },
      })
      mistMats.push(mat)
      const m = new THREE.Mesh(mistGeo, mat)
      m.scale.set(320, 1, 280)
      m.position.set(i * 37 - 40, 0.5 + i * 0.9, 70 - i * 12)
      m.renderOrder = 5
      group.add(m)
    }
    return { group, lineMat, crossMat, capMat, mistMats, mistGeo }
  }, [M, mistLayers, shadows])

  useEffect(
    () => () => {
      built.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose())
      ;[built.lineMat, built.crossMat, built.capMat, ...built.mistMats].forEach((m) => m.dispose())
      tex.map.dispose()
      tex.rough.dispose()
    },
    [built, tex],
  )

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const a = director.arch
    const lu = built.lineMat.uniforms
    lu.uReveal.value = ss(0, 0.5, a)
    lu.uTime.value = t * (director.reduced ? 0 : 1)
    lu.uIntensity.value = 1.5 + director.hover * 0.5 + director.enter * 2
    const cu = built.crossMat.uniforms
    cu.uReveal.value = ss(0.1, 0.6, a)
    cu.uTime.value = t
    built.capMat.color.set(PALETTE.gold).multiplyScalar(ss(0.05, 0.5, a) * 2.4)
    built.mistMats.forEach((m, i) => {
      m.uniforms.uTime.value = t + i * 40
      m.uniforms.uOpacity.value = (0.1 + 0.05 * director.reveal) * (i === 0 ? 1.3 : 1) * (1 - director.enter * 0.8)
      m.uniforms.uMotion.value = director.reduced ? 0.15 : 1
    })
  })

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]} receiveShadow={shadows}>
        <planeGeometry args={[FLOOR, FLOOR]} />
        {reflector > 0 ? (
          <MeshReflectorMaterial
            resolution={reflector}
            blur={[600, 180]}
            mixBlur={1.4}
            mixStrength={1.5}
            mixContrast={1.1}
            mirror={0.85}
            depthScale={0.9}
            minDepthThreshold={0.35}
            maxDepthThreshold={1.3}
            color="#090d14"
            map={tex.map}
            roughnessMap={tex.rough}
            roughness={0.8}
            metalness={0.2}
            envMapIntensity={0.22}
          />
        ) : (
          <meshStandardMaterial color="#0b1019" map={tex.map} roughnessMap={tex.rough} roughness={0.66} metalness={0.2} envMapIntensity={0.25} />
        )}
      </mesh>
      <primitive object={built.group} />
    </group>
  )
}
