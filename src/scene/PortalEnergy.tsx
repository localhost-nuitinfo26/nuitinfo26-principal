import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { PALETTE } from '../config/theme'
import { director } from '../state/director'
import { portalEnergyFrag, portalEnergyVert } from './shaders'

/** The cyan energy field inside the portal's inner ring. */
export function PortalEnergy({ radius, segments }: { radius: number; segments: number }) {
  const { geo, mat } = useMemo(() => {
    const geo = new THREE.CircleGeometry(radius, segments)
    const mat = new THREE.ShaderMaterial({
      vertexShader: portalEnergyVert,
      fragmentShader: portalEnergyFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPower: { value: 0 },
        uBoost: { value: 0 },
        uEnter: { value: 0 },
        uCyan: { value: new THREE.Color(PALETTE.cyan) },
        uGold: { value: new THREE.Color(PALETTE.gold) },
        uIvory: { value: new THREE.Color(PALETTE.ivory) },
      },
      toneMapped: false,
    })
    return { geo, mat }
  }, [radius, segments])

  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
    },
    [geo, mat],
  )

  useFrame((state) => {
    const u = mat.uniforms
    u.uTime.value = state.clock.elapsedTime * (director.reduced ? 0.3 : 1)
    u.uPower.value = director.portal
    u.uBoost.value = director.hover
    u.uEnter.value = director.enter
  })

  return <mesh geometry={geo} material={mat} position-z={-0.8} renderOrder={2} />
}
