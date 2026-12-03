import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { PALETTE, WORLD } from '../config/theme'
import { director } from '../state/director'
import { dustFrag, dustVert } from './shaders'

/** Slow floating dust, lit gold/ivory by the architecture and cyan near the portal. */
export function AtmosphericParticles({ count }: { count: number }) {
  const gl = useThree((s) => s.gl)
  const { geo, mat } = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const seed = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      // denser near the portal and along the approach
      const near = Math.random() < 0.35
      pos[i * 3] = (Math.random() - 0.5) * (near ? 40 : 130)
      pos[i * 3 + 1] = Math.pow(Math.random(), 1.8) * 34
      pos[i * 3 + 2] = near ? 2 + Math.random() * 30 : -5 + Math.random() * 150
      seed[i] = Math.random()
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    const mat = new THREE.ShaderMaterial({
      vertexShader: dustVert,
      fragmentShader: dustFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: 1.25 },
        uMotion: { value: 1 },
        uPixelRatio: { value: 1 },
        uOpacity: { value: 0 },
        uPortal: { value: new THREE.Vector3(0, WORLD.portalCenterY, 0) },
        uGold: { value: new THREE.Color(PALETTE.gold) },
        uCyan: { value: new THREE.Color(PALETTE.cyan) },
        uIvory: { value: new THREE.Color(PALETTE.ivory) },
      },
    })
    return { geo, mat }
  }, [count])

  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
    },
    [geo, mat],
  )

  useFrame((state) => {
    const u = mat.uniforms
    u.uTime.value = state.clock.elapsedTime
    u.uMotion.value = director.reduced ? 0.12 : 1 + director.enter * 6
    u.uPixelRatio.value = gl.getPixelRatio()
    u.uOpacity.value = (0.12 + director.arch * 0.28 + director.hover * 0.1) * (1 - director.enter * 0.6)
  })

  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={6} />
}
