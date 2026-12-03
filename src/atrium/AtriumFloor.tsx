import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshReflectorMaterial } from '@react-three/drei'
import * as THREE from 'three'
import { PALETTE } from '../config/theme'
import { atriumRuntime } from '../state/atrium'
import { ATRIUM_LAYOUT as L } from './layout'
import type { AtriumMaterials } from './materials'
import { FLOOR_SPAN, TIMELINE_YEARS, TIMELINE_Z, floorTextures, inlayTexture, textTexture } from './textures'

interface Props {
  M: AtriumMaterials
  reflector: number
  texSize: number
  shadows: boolean
  segments: number
}

/**
 * Polished obsidian floor laid in rings, light inlays (the engraved timeline from
 * the portal to the dais, guide lines to the gates) and the central dais.
 */
export function AtriumFloor({ M, reflector, texSize, shadows, segments }: Props) {
  const size = reflector >= 1024 ? 2048 : 1024
  const tex = useMemo(() => floorTextures(size), [size])
  const inlay = useMemo(() => inlayTexture(Math.max(1024, Math.min(2048, texSize * 2))), [texSize])

  const built = useMemo(() => {
    const group = new THREE.Group()
    const geos: THREE.BufferGeometry[] = []
    const mats: THREE.Material[] = []
    const texs: THREE.Texture[] = []

    // light inlays (additive, just above the stone)
    const inlayGeo = new THREE.PlaneGeometry(FLOOR_SPAN, FLOOR_SPAN)
    inlayGeo.rotateX(-Math.PI / 2)
    const inlayMat = new THREE.MeshBasicMaterial({
      map: inlay,
      color: new THREE.Color(PALETTE.gold).multiplyScalar(1.5),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
    const inlayMesh = new THREE.Mesh(inlayGeo, inlayMat)
    inlayMesh.position.y = 0.006
    inlayMesh.renderOrder = 1
    group.add(inlayMesh)
    geos.push(inlayGeo)
    mats.push(inlayMat)

    // engraved years along the timeline (read from the arrival side)
    TIMELINE_YEARS.forEach((year, i) => {
      const { tex: t, aspect } = textTexture(String(year), { size: 110, spacing: 0.12, padding: 0.2 })
      const w = 0.95
      const g = new THREE.PlaneGeometry(w, w / aspect)
      g.rotateX(-Math.PI / 2)
      const m = new THREE.MeshBasicMaterial({
        map: t,
        color: new THREE.Color(PALETTE.gold).multiplyScalar(i === 4 ? 2.2 : 1.4),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
      const mesh = new THREE.Mesh(g, m)
      mesh.position.set(1.42, 0.008, TIMELINE_Z[i])
      mesh.renderOrder = 1
      group.add(mesh)
      geos.push(g)
      mats.push(m)
      texs.push(t)
    })

    // central dais: low stepped disc of polished stone with a gold edge
    const dais = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0, L.dais.h),
        new THREE.Vector2(L.dais.r - 0.25, L.dais.h),
        new THREE.Vector2(L.dais.r - 0.18, L.dais.h - 0.04),
        new THREE.Vector2(L.dais.r - 0.18, L.dais.h * 0.55),
        new THREE.Vector2(L.dais.r, L.dais.h * 0.45),
        new THREE.Vector2(L.dais.r, 0),
      ],
      segments,
    )
    const daisMesh = new THREE.Mesh(dais, M.obsidian)
    daisMesh.receiveShadow = shadows
    group.add(daisMesh)
    geos.push(dais)
    for (const [r, w] of [
      [L.dais.r - 0.22, 0.03],
      [3.2, 0.04],
    ] as const) {
      const ring = new THREE.RingGeometry(r - w, r + w, segments)
      ring.rotateX(-Math.PI / 2)
      ring.translate(0, L.dais.h + 0.003, 0)
      group.add(new THREE.Mesh(ring, M.goldGlow))
      geos.push(ring)
    }
    const edge = new THREE.CylinderGeometry(L.dais.r + 0.004, L.dais.r + 0.004, 0.025, segments, 1, true)
    edge.translate(0, L.dais.h * 0.45 - 0.02, 0)
    group.add(new THREE.Mesh(edge, M.goldSoft))
    geos.push(edge)
    return { group, geos, mats, texs }
  }, [M, inlay, shadows, segments])

  useEffect(
    () => () => {
      built.geos.forEach((g) => g.dispose())
      built.mats.forEach((m) => m.dispose())
      built.texs.forEach((t) => t.dispose())
    },
    [built],
  )
  // the floor textures are cached for re-entry (GPU copies are freed and re-uploaded on demand)
  useEffect(
    () => () => {
      tex.map.dispose()
      tex.rough.dispose()
      inlay.dispose()
    },
    [tex, inlay],
  )

  useFrame(() => {
    const inlayMat = (built.group.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial
    inlayMat.opacity = 0.25 + 0.75 * atriumRuntime.lights
  })

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow={shadows}>
        <circleGeometry args={[FLOOR_SPAN / 2, segments]} />
        {reflector > 0 ? (
          <MeshReflectorMaterial
            resolution={reflector}
            blur={[400, 120]}
            mixBlur={1.2}
            mixStrength={2.2}
            mixContrast={1.05}
            mirror={0.8}
            depthScale={0.6}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.2}
            color="#0d121b"
            map={tex.map}
            roughnessMap={tex.rough}
            roughness={0.75}
            metalness={0.2}
            envMapIntensity={0.3}
          />
        ) : (
          // roughness × roughness map ≈ 0.4–0.6: polished, without mirroring the warm niches
          <meshStandardMaterial color="#121821" map={tex.map} roughnessMap={tex.rough} roughness={0.8} metalness={0.2} envMapIntensity={0.35} />
        )}
      </mesh>
      <primitive object={built.group} />
    </group>
  )
}
