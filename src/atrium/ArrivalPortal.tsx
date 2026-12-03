import { useEffect, useMemo } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { PALETTE } from '../config/theme'
import { machinedRing } from '../scene/geometry'
import { portalEnergyFrag, portalEnergyVert } from '../scene/shaders'
import { atriumRuntime } from '../state/atrium'
import { director } from '../state/director'
import { ATRIUM_LAYOUT as L, polar } from './layout'
import type { AtriumMaterials } from './materials'
import { textTexture } from './textures'

const P = L.portal

/** The interior side of the time portal, in the south bay. The visitor emerges from it. */
export function ArrivalPortal({ M, segments, onSelect }: { M: AtriumMaterials; segments: number; onSelect: () => void }) {
  const b = useMemo(() => {
    const ring = machinedRing(P.radius, P.radius + 0.55, -0.35, 0.35, 0.06, segments)
    const ring2 = machinedRing(P.radius + 0.62, P.radius + 0.78, -0.2, 0.2, 0.03, segments)
    const edge = new THREE.TorusGeometry(P.radius + 0.01, 0.025, 6, segments)
    const disc = new THREE.CircleGeometry(P.radius, segments)
    const back = new THREE.CircleGeometry(P.radius + 0.1, segments)
    const energy = new THREE.ShaderMaterial({
      vertexShader: portalEnergyVert,
      fragmentShader: portalEnergyFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      uniforms: {
        uTime: { value: 0 },
        uPower: { value: 0.7 },
        uBoost: { value: 0 },
        uEnter: { value: 0 },
        uCyan: { value: new THREE.Color(PALETTE.cyan) },
        uGold: { value: new THREE.Color(PALETTE.gold) },
        uIvory: { value: new THREE.Color(PALETTE.ivory) },
      },
    })
    const backMat = new THREE.MeshBasicMaterial({ color: '#02060c' })
    const edgeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.gold).multiplyScalar(2.2), toneMapped: false })
    const cradle = new THREE.BoxGeometry(1.2, 0.5, 1.1)
    const { tex, aspect } = textTexture('THE TIME PORTAL  ·  2006 — 2046', { size: 110, spacing: 0.22, padding: 0.4 })
    tex.wrapS = THREE.RepeatWrapping
    tex.repeat.x = -1
    const insH = 0.32
    const arc = (insH * aspect) / 15.68
    const insGeo = new THREE.CylinderGeometry(15.68, 15.68, insH, 48, 1, true, P.phi - arc / 2, arc)
    insGeo.translate(0, L.balconyY + 0.3, 0)
    const insMat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(PALETTE.cyan).multiplyScalar(1.3), transparent: true, depthWrite: false, toneMapped: false })
    return { ring, ring2, edge, disc, back, energy, backMat, edgeMat, cradle, tex, insGeo, insMat }
  }, [segments])

  useEffect(
    () => () => {
      ;[b.ring, b.ring2, b.edge, b.disc, b.back, b.cradle, b.insGeo].forEach((g) => g.dispose())
      ;[b.energy, b.backMat, b.edgeMat, b.insMat].forEach((m) => m.dispose())
      b.tex.dispose()
    },
    [b],
  )

  useFrame((state) => {
    const u = b.energy.uniforms
    u.uTime.value = state.clock.elapsedTime * (director.reduced ? 0.3 : 1)
    u.uPower.value = 0.55 + atriumRuntime.exitNear * 0.4
    u.uEnter.value = Math.min(1, director.warp * 0.8)
    u.uBoost.value = atriumRuntime.exitNear
  })

  const [x, z] = polar(P.r, P.phi)
  return (
    <>
      <group position={[x, P.y, z]} rotation-y={P.phi + Math.PI}>
        <mesh geometry={b.ring} material={M.pillar} castShadow />
        <mesh geometry={b.ring2} material={M.gold} />
        <mesh geometry={b.edge} material={b.edgeMat} position-z={0.36} />
        <mesh
          geometry={b.disc}
          material={b.energy}
          position-z={-0.05}
          renderOrder={2}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation()
            onSelect()
          }}
          onPointerOver={() => (document.body.style.cursor = 'pointer')}
          onPointerOut={() => (document.body.style.cursor = '')}
        />
        <mesh geometry={b.back} material={b.backMat} position-z={-0.3} />
        {[-1, 1].map((s) => (
          <mesh key={s} geometry={b.cradle} material={M.wallDark} position={[s * 2.1, -P.y + 0.25, 0]} />
        ))}
      </group>
      <mesh geometry={b.insGeo} material={b.insMat} />
    </>
  )
}
